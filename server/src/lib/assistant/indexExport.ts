import { stringify } from 'csv-stringify/sync';
import { executer, requete, requeteUne } from '../../db.js';
import { BRANCHES } from './classement.js';
import { cheminDuCode, cheminsDesDossiers, NIVEAUX } from './rangement.js';

/**
 * Copie de l'index pour OneDrive → Assistant → 99_Index, au format de l'assistant de bureau d'origine :
 * `donnees.json` (événements, dossiers, mails, prestataires) et `registre_mails.csv` (s'ouvre dans Excel).
 * Une archive lisible sans l'application. Le texte des mails n'y figure pas : seulement le registre.
 */

export const FICHIERS_INDEX = { donnees: 'donnees.json', registre: 'registre_mails.csv' } as const;

interface Contenu {
  evenements: { code: string; nom: string; dateJour: string | null; lieu: string }[];
  dossiers: {
    code: string;
    evenementCode: string;
    branche: string;
    titre: string;
    statut: string;
    priorite: string;
    donnees: Record<string, unknown>;
    corrections: { statut?: string; note?: string };
  }[];
  mails: { numero: number; date: string; expediteur: string; objet: string; dossierCode: string; sens: string; rangementOutlook: string | null }[];
  prestataires: { nom: string; domaine: string; donnees: Record<string, unknown> }[];
  chemins: Map<string, string>;
}

async function lireContenu(): Promise<Contenu> {
  const [evenements, dossiers, mails, prestataires, chemins] = await Promise.all([
    requete<Contenu['evenements'][number]>('SELECT code, nom, date_jour, lieu FROM assistant_evenements ORDER BY date_jour NULLS LAST, nom'),
    requete<Contenu['dossiers'][number]>(
      'SELECT code, evenement_code, branche, titre, statut, priorite, donnees, corrections FROM assistant_dossiers ORDER BY code'
    ),
    requete<Contenu['mails'][number]>(
      'SELECT numero, date, expediteur, objet, dossier_code, sens, rangement_outlook FROM assistant_mails ORDER BY date DESC, numero DESC'
    ),
    requete<Contenu['prestataires'][number]>('SELECT nom, domaine, donnees FROM assistant_prestataires ORDER BY nom'),
    cheminsDesDossiers(),
  ]);
  return { evenements, dossiers, mails, prestataires, chemins };
}

const statutDe = (d: Contenu['dossiers'][number]) => d.corrections?.statut || d.statut;

/** `donnees.json` : même forme que l'index d'origine, plus le rangement de chaque dossier. */
export async function indexJson(): Promise<Record<string, unknown>> {
  const c = await lireContenu();
  return {
    genere_le: new Date().toISOString().slice(0, 16),
    periode: `Registre complet de l'application (${c.mails.length} mails)`,
    branches: BRANCHES,
    rangement: NIVEAUX,
    evenements: c.evenements.map((e) => ({ id: e.code, nom: e.nom, date: e.dateJour, lieu: e.lieu })),
    dossiers: c.dossiers.map((d) => {
      // Le texte des mails n'est jamais recopié dans l'archive.
      const { corps: _corps, ...donnees } = d.donnees as Record<string, unknown> & { corps?: unknown };
      void _corps;
      return {
        ...donnees,
        id: d.code,
        evenement: d.evenementCode,
        branche: d.branche,
        titre: d.titre,
        statut: statutDe(d),
        priorite: d.priorite,
        ...(d.corrections?.note ? { note: d.corrections.note } : {}),
        rangement: cheminDuCode(c.chemins, d.code),
      };
    }),
    mails: c.mails.map((m) => ({ n: m.numero, date: m.date, de: m.expediteur, objet: m.objet, dossier: m.dossierCode, sens: m.sens })),
    prestataires: c.prestataires.map((p) => ({ ...p.donnees, nom: p.nom, domaine: p.domaine })),
  };
}

/** `registre_mails.csv` : colonnes de l'assistant d'origine, plus le rangement ; séparateur « ; », pour Excel. */
export async function registreCsv(): Promise<string> {
  const c = await lireContenu();
  const dossiers = new Map(c.dossiers.map((d) => [d.code, d]));
  const evenements = new Map(c.evenements.map((e) => [e.code, e.nom]));
  const lignes = c.mails.map((m) => {
    const d = dossiers.get(m.dossierCode);
    return [
      m.numero,
      m.date,
      m.expediteur,
      m.objet,
      m.dossierCode,
      d?.titre ?? '',
      d ? (evenements.get(d.evenementCode) ?? '') : '',
      d?.branche ?? '',
      d ? statutDe(d) : '',
      m.sens,
      cheminDuCode(c.chemins, m.dossierCode),
    ];
  });
  return stringify(lignes, {
    bom: true,
    delimiter: ';',
    record_delimiter: 'windows',
    header: true,
    columns: ['N°', 'Reçu le', 'Expéditeur', 'Objet', 'Dossier', 'Titre du dossier', 'Événement', 'Branche', 'Statut', 'Sens', 'Rangement'],
  });
}

/** Dernière copie déposée dans OneDrive → Assistant → 99_Index (notée par la lecture). */
export async function noterIndexDepose(chemin: string, par: string): Promise<void> {
  await executer(
    `INSERT INTO assistant_config (cle, valeur, par) VALUES ('index_99', $1, $2)
     ON CONFLICT (cle) DO UPDATE SET valeur = EXCLUDED.valeur, par = EXCLUDED.par, updated_at = now()`,
    [JSON.stringify({ le: new Date().toISOString(), chemin }), par]
  );
}
export async function dernierIndexDepose(): Promise<{ le: string; chemin: string } | null> {
  const l = await requeteUne<{ valeur: { le: string; chemin: string } }>("SELECT valeur FROM assistant_config WHERE cle = 'index_99'");
  return l?.valeur ?? null;
}
