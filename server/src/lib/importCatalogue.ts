import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import { z } from 'zod';
import { executer, insererUn, pool, requete, transaction, type Executant } from '../db.js';
import { detecterDelimiteur, parseBoolFr } from './csv.js';
import { creerMouvement, ecrireParametresStock, lireParametresStock, prochaineReference, schemaTauxTva, type Article } from './stock.js';

/**
 * Reprise d'un catalogue d'articles dans le module Stock, depuis un CSV (écran d'import du
 * catalogue, réservé aux super-administrateurs) ou un JSON (script import-catalogue).
 *
 * Toujours en deux temps : l'analyse contrôle tout le fichier sans rien écrire ; l'application
 * n'est possible que si l'analyse ne relève aucune anomalie, et se fait en une seule transaction.
 * Exception : l'import forcé (option `forcer`, super-administrateur) importe malgré les anomalies, en
 * remplaçant chaque valeur inutilisable par une valeur par défaut (voir reparerLigne) ; les anomalies
 * restent dans le rapport, et le mouvement « Création » de chaque article corrigé d'office les rappelle.
 *
 * Option `majPrix` : un article déjà au catalogue reste inchangé, sauf s'il est encore « à valoriser » et que le
 * fichier lui donne un prix. Il reçoit alors ce prix comme prix d'achat et PMP, exactement comme lorsqu'on saisit
 * le prix dans sa fiche. Un article déjà valorisé n'est jamais touché : son PMP vient des réceptions.
 * Une référence déjà au catalogue est laissée telle quelle : réimporter ne crée pas de doublon.
 *
 * Colonne « prix » : prix d'achat unitaire TTC, qui fixe aussi le PMP de départ. Colonne « pmp » (facultative,
 * remplie par l'export) : PMP à reprendre tel quel, pour transférer un catalogue d'une base à l'autre.
 * Colonne « tva » : taux en % (20, 10, 5,5, 2,1 ou 0), 20 si vide.
 */

export const ligneArticle = z.object({
  reference: z.string().trim().min(1).max(30),
  libelle: z.string().trim().min(1).max(200),
  famille: z.string().trim().min(1).max(100),
  categorie: z.enum(['Goodies', 'Protocole']),
  emplacement: z.string().trim().min(1).max(100),
  stockInitial: z.number().int().min(0),
  prix: z.number().min(0).nullable(),
  pmp: z.number().min(0).nullable().default(null),
  tauxTva: schemaTauxTva.default(20),
  seuil: z.number().int().min(0).default(0),
  fournisseur: z.string().trim().max(200).default(''),
  delaiJours: z.number().int().min(0).max(365).default(0),
  actif: z.boolean().default(true),
  historique: z.string().trim().max(300).default(''),
});
export type LigneArticle = z.infer<typeof ligneArticle>;

export interface Anomalie {
  ligne: number;
  reference: string;
  message: string;
}

export interface Analyse {
  articles: (LigneArticle & { ligne: number; aVerifier?: string[] })[];
  /** Lignes du fichier prises en compte (hors lignes vides et lignes « Écarter »). */
  lignesLues: number;
  /** Import forcé : les anomalies ont été corrigées d'office et n'empêchent plus l'import. */
  force: boolean;
  anomalies: Anomalie[];
  ecartes: { ligne: number; reference: string }[];
  existants: string[];
  aCreer: number;
  valeur: number;
  protocole: number;
  retires: number;
  aValoriser: number;
  emplacementsInconnus: string[];
  /** Option majPrix : articles déjà au catalogue, encore à valoriser, qui reçoivent le prix du fichier. */
  aRevaloriser: { reference: string; libelle: string; prix: number | null; pmp: number; stock: number }[];
  /** Valeur de stock apportée par ces mises à jour de prix. */
  valeurRevalorisee: number;
}

// --- Lecture du CSV ------------------------------------------------------------------------------

/** Colonnes du modèle d'import et de l'export du catalogue. */
export const COLONNES_CATALOGUE = [
  'reference',
  'libelle',
  'famille',
  'categorie',
  'emplacement',
  'stock',
  'prix',
  'pmp',
  'tva',
  'seuil',
  'actif',
  'fournisseur',
  'delai',
  'historique',
] as const;

const normaliser = (nom: string) =>
  nom
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** En-têtes reconnus : colonnes du modèle, et colonnes du classeur de propositions de reprise. */
const ALIAS: Record<string, string> = {
  reference: 'reference',
  'code article': 'reference',
  libelle: 'libelle',
  'libelle propose': 'libelle',
  'libelle article': 'libelle',
  famille: 'famille',
  categorie: 'categorie',
  emplacement: 'emplacement',
  stock: 'stock',
  'stock a reprendre': 'stock',
  'quantite en stock': 'stock',
  prix: 'prix',
  'prix unitaire': 'prix',
  'prix d achat': 'prix',
  'prix achat': 'prix',
  'prix d achat ttc': 'prix',
  pmp: 'pmp',
  tva: 'tva',
  'taux de tva': 'tva',
  'taux tva': 'tva',
  'prix moyen pondere': 'pmp',
  seuil: 'seuil',
  'seuil d alerte': 'seuil',
  actif: 'actif',
  fournisseur: 'fournisseur',
  delai: 'delai',
  'delai reappro': 'delai',
  historique: 'historique',
  'achats': 'achats',
  'sorties': 'sorties',
  decision: 'decision',
};

/** Texte d'un fichier : UTF-8, ou Windows-1252 (« CSV séparateur point-virgule » d'Excel). */
export function decoderFichier(contenu: Buffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(contenu).replace(/^﻿/, '');
  } catch {
    return new TextDecoder('windows-1252').decode(contenu);
  }
}

/** Nombre écrit à la française ou non : « 1 234,50 », « 1234.5 », « 2,65 € ». Vide → null. */
function nombre(valeur: string | undefined): number | null {
  const propre = (valeur ?? '').replace(/[€\s  ]/g, '').replace(',', '.');
  if (propre === '') return null;
  const n = Number(propre);
  return Number.isFinite(n) ? n : NaN;
}

function categorie(valeur: string | undefined): string {
  const v = normaliser(valeur ?? '');
  if (v.startsWith('proto') || v === 'cadeau protocolaire') return 'Protocole';
  if (v.startsWith('good') || v === '') return 'Goodies';
  return valeur ?? '';
}

/** Lit un CSV de catalogue. Les lignes « Écarter » du classeur de reprise sont mises de côté. */
export function lireCsvCatalogue(texte: string): { lignes: { ligne: number; brut: Record<string, unknown> }[]; ecartes: { ligne: number; reference: string }[]; erreurs: Anomalie[] } {
  const enregistrements = parse<Record<string, string>>(texte, {
    columns: (entetes: string[]) => entetes.map((e) => ALIAS[normaliser(e)] ?? `ignore:${e}`),
    delimiter: detecterDelimiteur(texte),
    skip_empty_lines: true,
    trim: true,
    relax_quotes: true,
    relax_column_count: true,
  });
  const lignes: { ligne: number; brut: Record<string, unknown> }[] = [];
  const ecartes: { ligne: number; reference: string }[] = [];
  const erreurs: Anomalie[] = [];
  enregistrements.forEach((r, i) => {
    const ligne = i + 2;
    if (!Object.entries(r).some(([cle, v]) => !cle.startsWith('ignore:') && v)) return;
    if (normaliser(r.decision ?? '').startsWith('ecart')) {
      ecartes.push({ ligne, reference: r.reference ?? '' });
      return;
    }
    const stock = nombre(r.stock);
    const prix = nombre(r.prix);
    const pmp = nombre(r.pmp);
    const tva = nombre((r.tva ?? '').replace('%', ''));
    const seuil = nombre(r.seuil);
    const delai = nombre(r.delai);
    for (const [champ, v] of [['stock', stock], ['prix', prix], ['pmp', pmp], ['TVA', tva], ['seuil', seuil], ['délai', delai]] as const) {
      if (Number.isNaN(v)) erreurs.push({ ligne, reference: r.reference ?? '', message: `${champ} illisible` });
    }
    const historique =
      r.historique || (r.achats || r.sorties ? `achats cumulés ${r.achats || 0}, sorties cumulées ${r.sorties || 0}` : '');
    lignes.push({
      ligne,
      brut: {
        reference: r.reference,
        libelle: r.libelle,
        famille: r.famille,
        categorie: categorie(r.categorie),
        emplacement: r.emplacement,
        stockInitial: stock ?? 0,
        prix: prix === 0 ? null : prix,
        pmp: pmp === 0 ? null : pmp,
        tauxTva: tva ?? undefined,
        seuil: seuil ?? 0,
        fournisseur: r.fournisseur ?? '',
        delaiJours: delai ?? 0,
        actif: r.actif === undefined || r.actif === '' ? true : parseBoolFr(r.actif),
        historique,
      },
    });
  });
  return { lignes, ecartes, erreurs };
}

/** Préfixe d'une référence à attribuer à l'import (absente, trop longue ou en double dans le fichier). */
export const REFERENCE_A_ATTRIBUER = '__auto__';

const texte = (v: unknown, max: number, defaut: string): string => {
  const t = String(v ?? '').trim();
  return t === '' ? defaut : t.slice(0, max);
};
const entier = (v: unknown, max: number): number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(Math.round(v), max) : 0;
const montant = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);

/**
 * Import forcé : rend une ligne importable coûte que coûte. Chaque valeur inutilisable est remplacée
 * par une valeur par défaut, à rectifier ensuite dans la fiche de l'article :
 * libellé « À compléter », famille « À classer », emplacement « À ranger », catégorie Goodies, TVA 20 %,
 * quantités illisibles à 0, prix illisible → article « à valoriser ». Sans référence utilisable, la
 * numérotation de l'application en attribue une à l'import.
 */
function reparerLigne(brut: Record<string, unknown>, ligne: number): Record<string, unknown> {
  const reference = String(brut.reference ?? '').trim();
  const tva = schemaTauxTva.safeParse(brut.tauxTva ?? 20);
  return {
    reference: reference && reference.length <= 30 ? reference : `${REFERENCE_A_ATTRIBUER}${ligne}`,
    libelle: texte(brut.libelle, 200, `À compléter (ligne ${ligne})`),
    famille: texte(brut.famille, 100, 'À classer'),
    categorie: brut.categorie === 'Protocole' ? 'Protocole' : 'Goodies',
    emplacement: texte(brut.emplacement, 100, 'À ranger'),
    stockInitial: entier(brut.stockInitial, 1_000_000),
    prix: montant(brut.prix),
    pmp: montant(brut.pmp),
    tauxTva: tva.success ? tva.data : 20,
    seuil: entier(brut.seuil, 1_000_000),
    fournisseur: String(brut.fournisseur ?? '').trim().slice(0, 200),
    delaiJours: entier(brut.delaiJours, 365),
    actif: typeof brut.actif === 'boolean' ? brut.actif : true,
    historique: String(brut.historique ?? '').trim().slice(0, 300),
  };
}

/** Valorisation de départ : le PMP du fichier (export d'une autre base), sinon le prix d'achat. */
export const valorisation = (a: LigneArticle): number | null => a.pmp ?? a.prix;

// --- Analyse et application -----------------------------------------------------------------------

/**
 * Contrôle complet, sans écriture. Avec ajouterEmplacements, un emplacement inconnu n'est pas une anomalie.
 * Avec forcer, les anomalies sont relevées puis corrigées d'office (emplacements inconnus ajoutés compris).
 */
export async function analyserCatalogue(
  lignes: { ligne: number; brut: Record<string, unknown> }[],
  options: {
    emplacements?: string[];
    emplacementProtocole?: string;
    ajouterEmplacements?: boolean;
    forcer?: boolean;
    majPrix?: boolean;
    ecartes?: { ligne: number; reference: string }[];
    erreurs?: Anomalie[];
  },
  executant: Executant = pool
): Promise<Analyse> {
  const parametres = await lireParametresStock(executant);
  const emplacements = options.emplacements ?? parametres.emplacements;
  const emplacementProtocole = options.emplacementProtocole ?? parametres.emplacementProtocole;
  const anomalies: Anomalie[] = [...(options.erreurs ?? [])];
  const articles: Analyse['articles'] = [];
  const vues = new Map<string, number>();
  const inconnus = new Set<string>();

  const forcer = !!options.forcer;
  const ajouterEmplacements = forcer || !!options.ajouterEmplacements;
  const signaler = (anomalie: Anomalie, aVerifier: string[]) => {
    anomalies.push(anomalie);
    aVerifier.push(anomalie.message);
  };

  for (const { ligne, brut } of lignes) {
    const aVerifier = (options.erreurs ?? []).filter((e) => e.ligne === ligne).map((e) => e.message);
    let lu = ligneArticle.safeParse(brut);
    if (!lu.success) {
      const nomChamp = (c: string) => (c === 'tauxTva' ? 'TVA (20, 10, 5,5, 2,1 ou 0)' : c);
      const champs = [...new Set(lu.error.issues.map((e) => nomChamp(String(e.path[0]))))];
      signaler({ ligne, reference: String(brut.reference ?? ''), message: `à compléter ou corriger : ${champs.join(', ')}` }, aVerifier);
      if (!forcer) continue;
      lu = ligneArticle.safeParse(reparerLigne(brut, ligne));
      if (!lu.success) continue; // ne devrait pas arriver : reparerLigne produit une ligne valide
    }
    let a = lu.data;
    if (vues.has(a.reference)) {
      signaler({ ligne, reference: a.reference, message: `référence déjà présente ligne ${vues.get(a.reference)}` }, aVerifier);
      if (forcer) a = { ...a, reference: `${REFERENCE_A_ATTRIBUER}${ligne}`, historique: [`référence du fichier : ${a.reference}`, a.historique].filter(Boolean).join(' — ').slice(0, 300) };
    }
    vues.set(a.reference, ligne);
    if (!emplacements.includes(a.emplacement)) {
      if (ajouterEmplacements) inconnus.add(a.emplacement);
      else signaler({ ligne, reference: a.reference, message: `emplacement « ${a.emplacement} » absent de la liste (Stock → Paramètres)` }, aVerifier);
    }
    if (a.categorie === 'Protocole' && a.emplacement !== emplacementProtocole) {
      signaler(
        {
          ligne,
          reference: a.reference,
          message: `un cadeau protocolaire se range en « ${emplacementProtocole} » (emplacement protocole défini dans Stock → Paramètres)`,
        },
        aVerifier
      );
    }
    articles.push({ ...a, ligne, ...(aVerifier.length ? { aVerifier } : {}) });
  }

  const enBase = await requete<{ reference: string; libelle: string; aValoriser: boolean; stockPhysique: number }>(
    'SELECT reference, libelle, a_valoriser, stock_physique FROM stock_articles WHERE reference = ANY($1)',
    [[...vues.keys()]],
    executant
  );
  const existants = enBase.map((r) => r.reference);
  const aCreer = articles.filter((a) => !existants.includes(a.reference));
  const aRevaloriser: Analyse['aRevaloriser'] = [];
  if (options.majPrix) {
    const parReference = new Map(articles.map((a) => [a.reference, a]));
    for (const b of enBase) {
      const a = parReference.get(b.reference);
      const v = a ? valorisation(a) : null;
      if (b.aValoriser && a && v !== null && v > 0) {
        aRevaloriser.push({ reference: b.reference, libelle: b.libelle, prix: a.prix ?? v, pmp: v, stock: Number(b.stockPhysique) });
      }
    }
  }
  return {
    articles,
    lignesLues: lignes.length,
    force: forcer,
    anomalies,
    ecartes: options.ecartes ?? [],
    existants,
    aCreer: aCreer.length,
    valeur: Math.round(aCreer.reduce((t, a) => t + a.stockInitial * (valorisation(a) ?? 0), 0) * 100) / 100,
    protocole: aCreer.filter((a) => a.categorie === 'Protocole').length,
    retires: aCreer.filter((a) => !a.actif).length,
    aValoriser: aCreer.filter((a) => valorisation(a) === null).length,
    emplacementsInconnus: [...inconnus],
    aRevaloriser,
    valeurRevalorisee: Math.round(aRevaloriser.reduce((t, r) => t + r.stock * r.pmp, 0) * 100) / 100,
  };
}

/**
 * Écrit les articles nouveaux (et, s'il y a lieu, les emplacements ajoutés), puis les prix des articles encore à
 * valoriser relevés par l'option majPrix, en une seule transaction.
 */
export async function appliquerCatalogue(
  analyse: Analyse,
  options: { source: string; emplacements?: string[]; emplacementProtocole?: string; auteurId: string | null; auteurNom: string }
): Promise<{ crees: number; revalorises: number }> {
  if (analyse.anomalies.length && !analyse.force) throw new Error('Le fichier comporte des anomalies : import refusé');
  return transaction(async (client) => {
    // Même verrou que la création d'un article à l'écran : les références attribuées ne se télescopent pas.
    await executer('SELECT pg_advisory_xact_lock(714231)', [], client);
    const parametres = await lireParametresStock(client);
    const emplacements = [...(options.emplacements ?? parametres.emplacements), ...analyse.emplacementsInconnus];
    const emplacementProtocole = options.emplacementProtocole ?? parametres.emplacementProtocole;
    if (options.emplacements || options.emplacementProtocole || analyse.emplacementsInconnus.length) {
      await ecrireParametresStock({ ...parametres, emplacements: [...new Set(emplacements)], emplacementProtocole }, client);
    }
    let crees = 0;
    // Références du fichier d'abord, numéros attribués ensuite : un numéro attribué ne peut pas prendre la
    // place d'une référence écrite plus bas dans le fichier.
    const auto = (r: string) => r.startsWith(REFERENCE_A_ATTRIBUER);
    const ordre = [...analyse.articles.filter((x) => !auto(x.reference)), ...analyse.articles.filter((x) => auto(x.reference))];
    for (const a of ordre) {
      if (analyse.existants.includes(a.reference)) continue;
      const reference = auto(a.reference) ? await prochaineReference(a.categorie, client) : a.reference;
      const article = await insererUn<{ _id: string }>(
        'stock_articles',
        {
          reference,
          libelle: a.libelle,
          famille: a.famille,
          categorie: a.categorie,
          emplacement: a.emplacement,
          fournisseur: a.fournisseur,
          delaiJours: a.delaiJours,
          stockPhysique: a.stockInitial,
          seuil: a.seuil,
          pmp: valorisation(a) ?? 0,
          prixAchat: a.prix,
          tauxTva: a.tauxTva,
          aValoriser: valorisation(a) === null,
          actif: a.actif,
        },
        client
      );
      await creerMouvement(
        {
          type: 'Création',
          articleId: article._id,
          quantite: a.stockInitial,
          valeur: a.stockInitial * (valorisation(a) ?? 0),
          detail: [
            options.source,
            a.historique,
            analyse.force && a.aVerifier?.length ? `Import forcé, à vérifier : ${a.aVerifier.join(' ; ')}` : '',
          ]
            .filter(Boolean)
            .join(' — '),
          statut: 'Appliqué',
          auteurId: options.auteurId,
          auteurNom: options.auteurNom,
        },
        client
      );
      crees++;
    }
    // La condition « a_valoriser » est relue au moment d'écrire : un article valorisé entre l'analyse et l'import
    // (réception, saisie dans la fiche) garde son PMP.
    let revalorises = 0;
    for (const r of analyse.aRevaloriser) {
      revalorises += await executer(
        'UPDATE stock_articles SET prix_achat = $2, pmp = $3, a_valoriser = false WHERE reference = $1 AND a_valoriser',
        [r.reference, r.prix, r.pmp],
        client
      );
    }
    return { crees, revalorises };
  });
}

// --- Modèle et export ------------------------------------------------------------------------------

const cellulesCsv = (lignes: Record<string, unknown>[]) =>
  `﻿${stringify(lignes, { header: true, columns: [...COLONNES_CATALOGUE], delimiter: ';' })}`;

/** Modèle à remplir, avec deux lignes d'exemple. */
export function modeleCatalogue(): string {
  return cellulesCsv([
    { reference: 'G-001', libelle: 'Stylo bille corps liège', famille: 'Papeterie', categorie: 'Goodies', emplacement: 'Armoire A1', stock: 250, prix: '0,45', pmp: '', tva: 20, seuil: 50, actif: 'Oui', fournisseur: '', delai: 15, historique: '' },
    { reference: 'P-101', libelle: 'Médaille de la Ville (coffret)', famille: 'Médailles', categorie: 'Protocole', emplacement: 'Coffre', stock: 12, prix: '', pmp: '', tva: 20, seuil: 5, actif: 'Oui', fournisseur: '', delai: 30, historique: '' },
  ]);
}

/** Catalogue actuel, au format du modèle (réimportable). */
export function exporterCatalogue(articles: Article[]): string {
  return cellulesCsv(
    articles.map((a) => ({
      reference: a.reference,
      libelle: a.libelle,
      famille: a.famille,
      categorie: a.categorie,
      emplacement: a.emplacement,
      stock: a.stockPhysique,
      prix: a.prixAchat === null ? '' : String(a.prixAchat).replace('.', ','),
      pmp: a.aValoriser ? '' : String(a.pmp).replace('.', ','),
      tva: String(a.tauxTva).replace('.', ','),
      seuil: a.seuil,
      actif: a.actif ? 'Oui' : 'Non',
      fournisseur: a.fournisseur,
      delai: a.delaiJours,
      historique: '',
    }))
  );
}
