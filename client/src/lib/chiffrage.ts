import { CONTRATS, MATERIELS, MOMENTS, PLAN, PROFILS, RECETTES, ROLES, SANS_COUT } from './coutsReference';

/**
 * Chiffrage d'un événement, d'après le tableur « Coût complet ».
 *
 * Deux montants, jamais mélangés : « à payer » sort du budget (location, achat, contrat, heures majorées payées) ; « interne » est ce que
 * l'événement consomme sans facture (heures normales des agents, usure du matériel de la régie). Le coût complet est leur somme.
 *
 * La fiche enregistrée ne garde que ce qui a été saisi. Tout le reste vient du référentiel, puis des tarifs du service : un prix mis à jour
 * se retrouve donc dans les fiches où personne ne l'a corrigé à la main.
 */

export interface RefMateriel {
  id: string;
  theme: string;
  nom: string;
  unite: string;
  /** Prix au jour ; sinon forfait pour tout l'événement. */
  jour: boolean;
  prix: number;
  minutes: number;
  profil: string;
  equipe: number;
  types: [number, number, number];
  stock: number;
  fiabilite: string;
  repere: string;
  /** Article correspondant du matériel de la régie (Projets → Matériel). */
  code?: string;
}
export interface RefRole { id: string; phase: string; nom: string; profil: string; moment: string; nb: [number, number, number]; heures: [number, number, number]; repere: string }
export interface RefContrat { id: string; famille: string; nom: string; unite: string; prix: number; tva: number; types: [number, number, number] | null; fiabilite: string; repere: string }

export type Taille = 'Petit' | 'Moyen' | 'Gros';
export const TAILLES: { nom: Taille; visiteurs: number; jours: number }[] = [
  { nom: 'Petit', visiteurs: 200, jours: 1 },
  { nom: 'Moyen', visiteurs: 1500, jours: 1 },
  { nom: 'Gros', visiteurs: 40000, jours: 3 },
];
/** Taille déduite de la jauge : à mi-chemin (en ordre de grandeur) entre deux tailles types. */
export const tailleDe = (jauge: number): Taille => (jauge > 7500 ? 'Gros' : jauge > 550 ? 'Moyen' : 'Petit');

/** D'où vient un objet. auto : le stock de la régie d'abord, le manque sous contrat. */
export type Fourniture = 'auto' | 'regie' | 'contrat';
export const FOURNITURES: { value: Fourniture; label: string; aide: string }[] = [
  { value: 'auto', label: 'Auto', aide: 'Le stock de la régie d’abord, le manque en location' },
  { value: 'regie', label: 'Régie', aide: 'Notre matériel, posé par nos agents' },
  { value: 'contrat', label: 'Contrat', aide: 'Loué, acheté ou confié à un prestataire' },
];

export interface Regles { tva: number; jourSup: number; usure: number; partMajoree: number; coefMajoree: number; partPayee: number; aleas: number }
export const REGLES: Regles = { tva: 0.2, jourSup: 0.5, usure: 0.3, partMajoree: 0.25, coefMajoree: 1.6, partPayee: 0.5, aleas: 0.08 };
export const LIBELLES_REGLES: { cle: keyof Regles; nom: string; aide: string; pourcent: boolean }[] = [
  { cle: 'tva', nom: 'TVA sur les locations', aide: 'Une collectivité supporte en général la TVA de ses dépenses de fonctionnement', pourcent: true },
  { cle: 'jourSup', nom: 'Jour de location supplémentaire, en part du premier jour', aide: 'Saint-Brieuc : 33 % pour une barrière ; loueurs privés : 40 à 60 %', pourcent: true },
  { cle: 'usure', nom: 'Usage du matériel de la régie, en part du prix de location', aide: 'Amortissement, entretien, stockage. À caler sur le prix d’achat et la durée de vie', pourcent: true },
  { cle: 'partMajoree', nom: 'Part de la pose et dépose faite le soir ou le week-end', aide: 'S’applique à toutes les heures de pose', pourcent: true },
  { cle: 'coefMajoree', nom: 'Coefficient de ces heures', aide: '1,6 : coefficient de Saint-Brieuc', pourcent: false },
  { cle: 'partPayee', nom: 'Part des heures majorées payées', aide: 'Le reste est récupéré, et vide le planning suivant', pourcent: true },
  { cle: 'aleas', nom: 'Aléas', aide: '5 % pour un événement rodé, 10 à 12 % pour une première', pourcent: true },
];

/** Tarifs et stocks propres au service, gardés d'une fiche à l'autre. */
export interface TarifsService {
  materiels?: Record<string, { prix?: number; stock?: number; minutes?: number }>;
  contrats?: Record<string, { prix?: number }>;
  profils?: Record<string, number>;
  regles?: Partial<Regles>;
}

/** Ce que l'éditeur du plan annonce, par type d'objet et par fourniture demandée. */
export interface ObjetPlan { t: string; n: string; c: string; og: '' | 'r' | 'c'; nb: number; pieces: number; l: number; s: number; f: number; w: number; h: number }

type QuantitesPlan = { auto: number; regie: number; contrat: number; detail: string };
export interface LigneMateriel {
  /** Identifiant du référentiel, « plan:type » pour un objet sans tarif connu, « libre:… » pour un ajout. */
  id: string;
  nom?: string;
  unite?: string;
  theme?: string;
  /** Quantités lues sur le plan ; absent : la ligne n'y figure pas. */
  plan?: QuantitesPlan;
  qte?: number;
  fourniture?: Fourniture;
  prix?: number;
  stock?: number;
  minutes?: number;
  equipe?: number;
  profil?: string;
  jour?: boolean;
  /** Le prestataire pose et dépose : aucune heure d'agent sur la part sous contrat. */
  poseComprise?: boolean;
  /** Montant TTC du devis ou du marché : il remplace quantité × prix. */
  montant?: number;
  fournisseur?: string;
  reference?: string;
  retire?: boolean;
}
export interface LigneRole { id: string; nom?: string; phase?: string; profil?: string; moment?: string; nb?: number; heures?: number; plan?: number; retire?: boolean }
export interface LigneContrat { id: string; nom?: string; famille?: string; unite?: string; qte?: number; prix?: number; tva?: number; montant?: number; fournisseur?: string; reference?: string; plan?: number; retire?: boolean }

export interface Chiffrage {
  v: 1;
  taille?: Taille;
  jours?: number;
  visiteurs?: number;
  base: 'reel' | 'tarif';
  /** Ajoute au plan les quantités types du tableur (talkies, équipes, assurances…). */
  types: boolean;
  materiels: LigneMateriel[];
  roles: LigneRole[];
  contrats: LigneContrat[];
  recettes: { id: string; nom?: string; montant?: number }[];
  regles?: Partial<Regles>;
  profils?: Record<string, number>;
  /** Montants réglés, par poste, saisis au bilan. */
  realise?: Record<string, number>;
  accepte?: { le: string; par: string };
}

const REF_M = new Map(MATERIELS.map((m) => [m.id, m]));
const REF_R = new Map(ROLES.map((r) => [r.id, r]));
const REF_C = new Map(CONTRATS.map((c) => [c.id, c]));
/** Matériels qu'on sait dessiner : hors du plan, ils ne sont pas proposés d'office. */
const DESSINABLES = new Set(Object.values(PLAN).filter(([k]) => k === 'm').map(([, id]) => id));
const POSE_COMPRISE = 'Pose comprise';
const VACATAIRE = 'Vacataire ou saisonnier';
const EN_JOURNEE = 'Semaine, en journée';

export const chiffrageVide = (): Chiffrage => ({ v: 1, base: 'reel', types: true, materiels: [], roles: [], contrats: [], recettes: [] });

/** Quantité facturable d'un objet du plan, dans l'unité de son tarif. */
const mesurer = (o: ObjetPlan): number => {
  const [, , mesure, facteur] = PLAN[o.t];
  return ({ n: o.nb, p: o.pieces, l: o.l, s: o.s, f: o.f, w: o.w, h: o.h }[mesure] ?? o.nb) * facteur;
};
const arrondi = (q: number) => Math.ceil(q - 1e-6);

/** Reporte le plan dans une fiche : quantités remplacées, saisies conservées. */
export function reporterPlan(fiche: Chiffrage, objets: ObjetPlan[]): Chiffrage {
  const plans = new Map<string, { q: Record<'auto' | 'regie' | 'contrat', number>; noms: Map<string, number>; objet: ObjetPlan }>();
  const roles = new Map<string, number>();
  const contrats = new Map<string, number>();
  for (const o of objets) {
    if (SANS_COUT.has(o.t)) continue;
    const lien = PLAN[o.t];
    if (lien?.[0] === 'r') { roles.set(lien[1], (roles.get(lien[1]) ?? 0) + mesurer(o)); continue; }
    if (lien?.[0] === 'c') { contrats.set(lien[1], (contrats.get(lien[1]) ?? 0) + mesurer(o)); continue; }
    const id = lien?.[1] ?? `plan:${o.t}`, q = lien ? mesurer(o) : o.pieces || o.nb;
    const e = plans.get(id) ?? { q: { auto: 0, regie: 0, contrat: 0 }, noms: new Map(), objet: o };
    e.q[o.og === 'r' ? 'regie' : o.og === 'c' ? 'contrat' : 'auto'] += q;
    e.noms.set(o.n, (e.noms.get(o.n) ?? 0) + (o.pieces || o.nb));
    plans.set(id, e);
  }
  const materiels = fiche.materiels.map((l) => ({ ...l, plan: undefined as QuantitesPlan | undefined }));
  for (const [id, e] of plans) {
    const plan = { auto: arrondi(e.q.auto), regie: arrondi(e.q.regie), contrat: arrondi(e.q.contrat), detail: [...e.noms].map(([n, q]) => `${n} : ${q.toLocaleString('fr-FR')}`).join(', ') };
    const l = materiels.find((m) => m.id === id);
    if (l) { l.plan = plan; l.retire = undefined; }
    else materiels.push({ id, plan, ...(REF_M.has(id) ? {} : { nom: e.objet.n, unite: 'u.', theme: 'À chiffrer' }) });
  }
  const reporter = <T extends { id: string; plan?: number; retire?: boolean }>(lignes: T[], m: Map<string, number>): T[] => {
    const l = lignes.map((x) => ({ ...x, plan: m.get(x.id) }));
    for (const [id, q] of m) if (!l.some((x) => x.id === id)) l.push({ id, plan: q } as (typeof l)[number]);
    return l;
  };
  return {
    ...fiche,
    // Une ligne sortie du plan et jamais retouchée n'a plus de raison d'être
    materiels: materiels.filter((l) => l.plan || l.id.startsWith('libre:') || Object.entries(l).some(([k, v]) => !['id', 'plan', 'nom', 'unite', 'theme'].includes(k) && v !== undefined)),
    roles: reporter(fiche.roles, roles),
    contrats: reporter(fiche.contrats, contrats),
  };
}

/** Le plan a-t-il changé depuis que la fiche l'a repris ? Rend les écarts, en clair. */
export function ecartsAvecPlan(fiche: Chiffrage, objets: ObjetPlan[]): { nom: string; de: number; a: number }[] {
  const neuve = reporterPlan(fiche, objets), somme = (p?: QuantitesPlan) => (p ? p.auto + p.regie + p.contrat : 0), l: { nom: string; de: number; a: number }[] = [];
  for (const id of new Set([...fiche.materiels, ...neuve.materiels].map((m) => m.id))) {
    const a = fiche.materiels.find((m) => m.id === id), b = neuve.materiels.find((m) => m.id === id);
    const bouge = somme(a?.plan) !== somme(b?.plan) || (['auto', 'regie', 'contrat'] as const).some((k) => (a?.plan?.[k] ?? 0) !== (b?.plan?.[k] ?? 0));
    if (bouge) l.push({ nom: REF_M.get(id)?.nom ?? b?.nom ?? a?.nom ?? id, de: somme(a?.plan), a: somme(b?.plan) });
  }
  for (const [x, y, ref] of [[fiche.roles, neuve.roles, REF_R], [fiche.contrats, neuve.contrats, REF_C]] as const)
    for (const id of new Set([...x, ...y].map((m) => m.id))) {
      const a = x.find((m) => m.id === id)?.plan ?? 0, b = y.find((m) => m.id === id)?.plan ?? 0;
      if (a !== b) l.push({ nom: ref.get(id)?.nom ?? id, de: a, a: b });
    }
  return l;
}

export interface MaterielCalcule {
  id: string; ligne: LigneMateriel; nom: string; theme: string; unite: string; repere: string; fiabilite: string;
  origine: 'plan' | 'type' | 'ajout';
  /** Quantité qui vaut quand rien n'est saisi. */
  proposee: number; qte: number; fourniture: Fourniture; mixte: boolean;
  enRegie: number; sousContrat: number; stock: number; manque: number;
  prix: number | null; prixRef: number | null; jour: boolean; minutes: number; equipe: number; profil: string; poseComprise: boolean;
  location: number; usage: number; pose: number; heures: number; payer: number; interne: number; total: number;
  /** Même quantité, tout en régie puis tout sous contrat, pour comparer. */
  comparer: { regie: { payer: number; total: number }; contrat: { payer: number; total: number } } | null;
}
export interface RoleCalcule { id: string; ligne: LigneRole; nom: string; phase: string; profil: string; moment: string; nb: number; nbRef: number; heures: number; heuresRef: number; total: number; payer: number; interne: number; heuresTotales: number; repere: string; origine: 'plan' | 'type' | 'ajout' }
export interface ContratCalcule { id: string; ligne: LigneContrat; nom: string; famille: string; unite: string; qte: number; qteRef: number; prix: number; prixRef: number; tva: number; total: number; signe: boolean; repere: string; fiabilite: string; origine: 'plan' | 'type' | 'ajout'; part: boolean }
export interface Poste { nom: string; payer: number; interne: number; total: number }
export interface Resultat {
  taille: Taille; jours: number; visiteurs: number; regles: Regles;
  materiels: MaterielCalcule[]; roles: RoleCalcule[]; contrats: ContratCalcule[]; recettes: { id: string; nom: string; montant: number; propose: number; repere: string }[];
  postes: Poste[]; payer: number; interne: number; total: number; totalRecettes: number; reste: number; parVisiteur: number; heures: number;
  /** Lignes sans prix, stocks dépassés : ce qui empêche de se fier au total. */
  sansPrix: number; manques: number;
}
export interface Contexte { jauge: number; joursCalendrier: number; service: TarifsService; stocks: Record<string, number> }

export function calculer(fiche: Chiffrage, ctx: Contexte): Resultat {
  const visiteurs = fiche.visiteurs ?? (ctx.jauge || TAILLES.find((t) => t.nom === (fiche.taille ?? 'Petit'))!.visiteurs);
  const taille = fiche.taille ?? tailleDe(visiteurs), rang = TAILLES.findIndex((t) => t.nom === taille);
  const jours = Math.max(1, fiche.jours ?? ctx.joursCalendrier ?? 1), regles: Regles = { ...REGLES, ...ctx.service.regles, ...fiche.regles };
  const taux = (profil: string) => fiche.profils?.[profil] ?? ctx.service.profils?.[profil] ?? PROFILS[profil]?.[fiche.base === 'tarif' ? 1 : 0] ?? 0;
  const duree = (jour: boolean) => (jour ? 1 + (jours - 1) * regles.jourSup : 1);

  // ————— Matériel —————
  const unMateriel = (l: LigneMateriel): MaterielCalcule => {
    const ref = REF_M.get(l.id), svc = ctx.service.materiels?.[l.id];
    const prixRef = svc?.prix ?? ref?.prix ?? null, prix = l.prix ?? prixRef, jour = l.jour ?? ref?.jour ?? true, profil = l.profil ?? ref?.profil ?? 'Agent technique';
    const minutes = l.minutes ?? svc?.minutes ?? ref?.minutes ?? 10, stock = l.stock ?? svc?.stock ?? (ref?.code ? ctx.stocks[ref.code] : undefined) ?? ref?.stock ?? 0;
    const plan = l.plan, proposee = plan ? plan.auto + plan.regie + plan.contrat : fiche.types && ref && !DESSINABLES.has(l.id) ? ref.types[rang] : 0;
    const qte = l.retire ? 0 : l.qte ?? proposee, poseComprise = l.poseComprise ?? profil === POSE_COMPRISE;
    // Choix fait sur la fiche, sinon objet par objet sur le plan, sinon automatique
    let voulu = { auto: 0, regie: 0, contrat: 0 };
    if (l.fourniture) voulu[l.fourniture] = qte;
    else if (plan && proposee) {
      const k = qte / proposee;
      voulu = { regie: Math.round(plan.regie * k), contrat: Math.round(plan.contrat * k), auto: 0 };
      voulu.auto = Math.max(0, qte - voulu.regie - voulu.contrat);
    } else voulu.auto = qte;
    const pris = Math.min(voulu.auto, Math.max(0, stock - voulu.regie)), enRegie = voulu.regie + pris, sousContrat = qte - enRegie;
    const chiffrer = (r: number, c: number, montant?: number) => {
      const location = montant ?? (prix === null ? 0 : c * prix * duree(jour) * (1 + regles.tva)), usage = prix === null ? 0 : r * prix * duree(jour) * regles.usure;
      const heures = profil === POSE_COMPRISE ? 0 : ((r + (poseComprise ? 0 : c)) * minutes) / 60, majoration = 1 + regles.partMajoree * (regles.coefMajoree - 1);
      const pose = heures * taux(profil) * majoration, posePayee = ((pose * regles.partMajoree * regles.coefMajoree) / majoration) * regles.partPayee;
      const payer = location + posePayee, interne = usage + pose - posePayee;
      return { location, usage, heures, pose, payer, interne, total: payer + interne };
    };
    const v = chiffrer(enRegie, sousContrat, sousContrat > 0 ? l.montant : undefined), tousModes = [voulu.auto, voulu.regie, voulu.contrat].filter((n) => n > 0).length;
    return {
      id: l.id, ligne: l, nom: l.nom ?? ref?.nom ?? l.id, theme: l.theme ?? ref?.theme ?? 'Ajouts', unite: l.unite ?? ref?.unite ?? 'u.', repere: ref?.repere ?? '', fiabilite: ref?.fiabilite ?? 'À vous',
      origine: plan ? 'plan' : ref && l.qte === undefined ? 'type' : 'ajout', proposee, qte, fourniture: l.fourniture ?? (voulu.regie === qte && qte ? 'regie' : voulu.contrat === qte && qte ? 'contrat' : 'auto'), mixte: !l.fourniture && tousModes > 1,
      enRegie, sousContrat, stock, manque: Math.max(0, enRegie - stock), prix, prixRef, jour, minutes, equipe: l.equipe ?? ref?.equipe ?? 1, profil, poseComprise, ...v,
      comparer: qte && prix !== null ? { regie: chiffrer(qte, 0), contrat: chiffrer(0, qte, l.montant) } : null,
    };
  };
  const connus = new Set(fiche.materiels.map((l) => l.id));
  const materiels = [...fiche.materiels, ...(fiche.types ? MATERIELS.filter((m) => !connus.has(m.id) && !DESSINABLES.has(m.id) && m.types[rang] > 0).map((m) => ({ id: m.id })) : [])].map(unMateriel);

  // ————— Équipes —————
  const connusR = new Set(fiche.roles.map((l) => l.id));
  const roles = [...fiche.roles, ...(fiche.types ? ROLES.filter((r) => !connusR.has(r.id) && r.nb[rang] > 0).map((r) => ({ id: r.id }) as LigneRole) : [])].map((l): RoleCalcule => {
    const ref = REF_R.get(l.id), nbRef = l.plan ?? (fiche.types ? ref?.nb[rang] ?? 0 : 0), heuresRef = ref?.heures[rang] || ref?.heures.find((h) => h > 0) || 0;
    const nb = l.retire ? 0 : l.nb ?? nbRef, heures = l.heures ?? heuresRef, profil = l.profil ?? ref?.profil ?? 'Agent technique', moment = l.moment ?? ref?.moment ?? EN_JOURNEE;
    const heuresTotales = nb * heures, total = heuresTotales * taux(profil) * (MOMENTS[moment] ?? 1), payer = profil === VACATAIRE ? total : moment === EN_JOURNEE ? 0 : total * regles.partPayee;
    return { id: l.id, ligne: l, nom: l.nom ?? ref?.nom ?? l.id, phase: l.phase ?? ref?.phase ?? 'Exploitation', profil, moment, nb, nbRef, heures, heuresRef, total, payer, interne: total - payer, heuresTotales, repere: ref?.repere ?? '', origine: l.plan !== undefined ? 'plan' : ref ? 'type' : 'ajout' };
  });

  // ————— Contrats —————
  const connusC = new Set(fiche.contrats.map((l) => l.id));
  const unContrat = (l: LigneContrat, budgetArtistique: number): ContratCalcule => {
    const ref = REF_C.get(l.id), part = !!ref && ref.types === null, prixRef = ctx.service.contrats?.[l.id]?.prix ?? ref?.prix ?? 0, prix = l.prix ?? prixRef, tva = l.tva ?? ref?.tva ?? 0.2;
    const qteRef = l.plan ?? (part ? (fiche.types ? budgetArtistique : 0) : fiche.types ? ref?.types?.[rang] ?? 0 : 0), qte = l.retire ? 0 : l.qte ?? qteRef, signe = l.montant !== undefined && !l.retire;
    return { id: l.id, ligne: l, nom: l.nom ?? ref?.nom ?? l.id, famille: l.famille ?? ref?.famille ?? 'Prestations techniques', unite: l.unite ?? ref?.unite ?? 'forfait', qte, qteRef, prix, prixRef, tva, total: signe ? l.montant! : qte * prix * (1 + tva), signe, repere: ref?.repere ?? '', fiabilite: ref?.fiabilite ?? 'À vous', origine: l.plan !== undefined ? 'plan' : ref ? 'type' : 'ajout', part };
  };
  const lignesC: LigneContrat[] = [...fiche.contrats, ...(fiche.types ? CONTRATS.filter((c) => !connusC.has(c.id) && (c.types === null || c.types[rang] > 0)).map((c) => ({ id: c.id })) : [])];
  const artistique = lignesC.map((l) => unContrat(l, 0)).filter((c) => c.famille === 'Artistes et animation' && ASSIETTE.has(c.id)).reduce((s, c) => s + c.total / (1 + c.tva), 0);
  const contrats = lignesC.map((l) => unContrat(l, artistique));

  // ————— Synthèse —————
  const somme = <T,>(l: T[], f: (x: T) => number) => l.reduce((s, x) => s + f(x), 0);
  const poste = (nom: string, payer: number, interne: number): Poste => ({ nom, payer, interne, total: payer + interne });
  const posePayee = somme(materiels, (m) => m.payer - m.location);
  const postes = [
    poste('Matériel loué ou acheté', somme(materiels, (m) => m.location), 0),
    poste('Usage du matériel de la régie', 0, somme(materiels, (m) => m.usage)),
    poste('Pose et dépose du matériel', posePayee, somme(materiels, (m) => m.pose) - posePayee),
    ...PHASES.map((p) => { const l = roles.filter((r) => r.phase === p); return poste(`Équipes : ${p.toLowerCase()}`, somme(l, (r) => r.payer), somme(l, (r) => r.interne)); }),
    ...FAMILLES.map((f) => poste(f, somme(contrats.filter((c) => c.famille === f), (c) => c.total), 0)),
  ];
  postes.push(poste('Aléas', somme(postes, (p) => p.payer) * regles.aleas, 0));
  const recettes = [
    ...RECETTES.map((r) => { const propose = fiche.types ? r.types[rang] : 0; return { id: r.id, nom: r.nom, repere: r.repere, propose, montant: fiche.recettes.find((x) => x.id === r.id)?.montant ?? 0 }; }),
    ...fiche.recettes.filter((x) => x.id.startsWith('libre:')).map((x) => ({ id: x.id, nom: x.nom ?? '', repere: '', propose: 0, montant: x.montant ?? 0 })),
  ];
  const payer = somme(postes, (p) => p.payer), interne = somme(postes, (p) => p.interne), totalRecettes = somme(recettes, (r) => r.montant);
  return {
    taille, jours, visiteurs, regles, materiels, roles, contrats, recettes, postes, payer, interne, total: payer + interne, totalRecettes, reste: payer - totalRecettes,
    parVisiteur: visiteurs ? (payer + interne) / visiteurs : 0, heures: somme(materiels, (m) => m.heures) + somme(roles, (r) => r.heuresTotales),
    sansPrix: materiels.filter((m) => m.qte > 0 && m.prix === null && m.ligne.montant === undefined).length, manques: materiels.filter((m) => m.manque > 0).length,
  };
}

/** Prestations comptées dans l'assiette de la Sacem : les huit premières lignes de la famille, comme dans le tableur. */
const ASSIETTE = new Set(CONTRATS.slice(0, 8).map((c) => c.id));
export const PHASES = ['Préparation', 'Montage', 'Exploitation', 'Démontage', 'Bilan'];
export const FAMILLES = [...new Set(CONTRATS.map((c) => c.famille))];

/** Coût immédiat des seuls objets du plan, pour le suivi en direct, aux prix déjà corrigés sur la fiche s'il y en a une. */
export function calculerPlan(objets: ObjetPlan[], ctx: Contexte, fiche?: Chiffrage): Resultat {
  const prix = (fiche?.materiels ?? []).map(({ id, nom, theme, unite, prix, minutes, stock, profil, jour, poseComprise }) => ({ id, nom, theme, unite, prix, minutes, stock, profil, jour, poseComprise }));
  const base = reporterPlan({ ...chiffrageVide(), types: false, materiels: prix, regles: fiche?.regles, profils: fiche?.profils, base: fiche?.base ?? 'reel', jours: fiche?.jours }, objets);
  return calculer({ ...base, materiels: base.materiels.filter((m) => m.plan) }, ctx);
}

const formatEuros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
export const euros = (n: number) => formatEuros.format(Math.round(n));
export const nombre = (n: number, d = 0) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
