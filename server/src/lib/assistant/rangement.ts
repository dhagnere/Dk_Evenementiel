import { requete } from '../../db.js';
import type { ReglagesOutlook } from './outlook.js';

/**
 * Rangement du courrier traité, sur le modèle de l'assistant de bureau d'origine (D:\Evenementiel_Assistant) :
 *
 *   00_Entrants                 mails repris en dépôt brut, pas encore analysés (le sas)
 *   01_Evenements/<événement>   dossiers rattachés à un événement
 *   02_Branches/<branche>       dossiers sans événement, rangés par branche
 *   03_Non_classes              ni événement ni branche
 *   99_Index                    copie de l'index (registre des mails et données), déposée à chaque mise à jour
 *
 * La même arborescence sert dans OneDrive (Mes fichiers → Assistant → …) et dans Outlook (DKEVENTS → …).
 * C'est le seul endroit où elle se calcule : dépôts, pièces jointes, déplacements et écran passent par ici.
 */

export const RACINE_ONEDRIVE = 'Mes fichiers/Assistant';
export const NIVEAUX = {
  entrants: '00_Entrants',
  evenements: '01_Evenements',
  branches: '02_Branches',
  nonClasses: '03_Non_classes',
  index: '99_Index',
} as const;

/**
 * Anciens pseudo-événements de l'index : ce ne sont pas des événements mais des branches.
 * « Fonctionnement du service (hors événement) » → Pilotage du service ; « Vie de la collectivité » → Informations générales.
 */
const PSEUDO_EVENEMENTS: [RegExp, string][] = [
  [/^\s*fonctionnement du service/i, 'Pilotage du service'],
  [/^\s*vie du service/i, 'Pilotage du service'],
  [/^\s*budget\s*$/i, 'Pilotage du service'],
  [/^\s*subventions?\s*$/i, 'Pilotage du service'],
  [/^\s*cadeaux? (protocolaires?|goodies)/i, 'Protocole'],
  [/^\s*carton d.invitation/i, 'Protocole'],
  [/^\s*conseils? munic/i, 'Informations générales'],
  [/^\s*copil animation/i, 'Animation'],
  [/^\s*vie de la collectivit/i, 'Informations générales'],
];
export function brancheDuPseudoEvenement(nom: string | null | undefined): string | null {
  if (!nom) return null;
  return PSEUDO_EVENEMENTS.find(([re]) => re.test(nom))?.[1] ?? null;
}

/** Nom utilisable comme dossier OneDrive et Outlook : caractères interdits retirés, longueur bornée. */
export function nomDeDossier(texte: string): string {
  return texte.replace(/[\\/:*?"<>|#%]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}

/** « La Féerique 2026 – Marché de Noël et château du Père Noël » → « La Féerique 2026 » (ou le nom réglé). */
export function dossierEvenement(e: { nom: string; dossierOnedrive?: string | null }): string {
  if (e.dossierOnedrive?.trim()) return e.dossierOnedrive.trim();
  return nomDeDossier(e.nom.split(/\s+[–—-]\s+/)[0]);
}

export interface SituationDossier {
  /** Événement du dossier (null ou absent : sans événement). */
  evenement?: { nom: string; dossierOnedrive?: string | null } | null;
  branche?: string | null;
  /** Dossier repris en dépôt brut, pas encore analysé : il attend dans le sas. */
  brut?: boolean;
}

/** Chemin de rangement, relatif à la racine (Assistant dans OneDrive, DKEVENTS dans Outlook). */
export function cheminRangement(s: SituationDossier): string {
  if (s.brut) return NIVEAUX.entrants;
  const pseudo = brancheDuPseudoEvenement(s.evenement?.nom);
  if (s.evenement && !pseudo) return `${NIVEAUX.evenements}/${dossierEvenement(s.evenement)}`;
  const branche = (s.branche ?? '').trim() || pseudo;
  if (branche) return `${NIVEAUX.branches}/${nomDeDossier(branche)}`;
  return NIVEAUX.nonClasses;
}

/** Dossier Outlook complet (« DKEVENTS/01_Evenements/La Féerique 2026 »), vide si les mails restent dans la boîte. */
export function cheminOutlook(chemin: string, reglages: Pick<ReglagesOutlook, 'deplacerVers' | 'sousDossiers'>): string {
  if (!reglages.deplacerVers) return '';
  return reglages.sousDossiers ? `${reglages.deplacerVers}/${chemin}` : reglages.deplacerVers;
}

/** Chemin OneDrive affiché (« Mes fichiers/Assistant/02_Branches/Logistique »). */
export const cheminOneDrive = (chemin: string) => `${RACINE_ONEDRIVE}/${chemin}`;

/** Dossier OneDrive (relatif à Assistant) d'une pièce déjà rangée : « Mes fichiers/Assistant/a/b/x.pdf » → « a/b ». */
export function dossierDeLaPiece(cheminPiece: string): string {
  const rel = cheminPiece.startsWith(RACINE_ONEDRIVE + '/') ? cheminPiece.slice(RACINE_ONEDRIVE.length + 1) : cheminPiece;
  return rel.split('/').slice(0, -1).join('/');
}

/** Chemin de rangement de chaque dossier (code → chemin), lu en base. */
export async function cheminsDesDossiers(codes?: string[]): Promise<Map<string, string>> {
  const lignes = await requete<{ code: string; branche: string; niveau: string | null; nom: string | null; dossierOnedrive: string | null }>(
    `SELECT d.code, d.branche, d.donnees->>'niveau' AS niveau, e.nom, e.dossier_onedrive
       FROM assistant_dossiers d LEFT JOIN assistant_evenements e ON e.code = d.evenement_code AND d.evenement_code <> ''
      ${codes ? 'WHERE d.code = ANY($1)' : ''}`,
    codes ? [codes] : []
  );
  return new Map(
    lignes.map((l) => [
      l.code,
      cheminRangement({ evenement: l.nom ? { nom: l.nom, dossierOnedrive: l.dossierOnedrive } : null, branche: l.branche, brut: l.niveau === 'brut' }),
    ])
  );
}

/** Chemin d'un dossier de l'assistant (un mail sans dossier va dans les non classés). */
export const cheminDuCode = (chemins: Map<string, string>, code: string | null | undefined) =>
  (code && chemins.get(code)) || NIVEAUX.nonClasses;
