import { requete } from '../../db.js';
import { normaliserTexte } from '../identiteEvenement.js';
import { aujourdhui } from '../projets.js';
import { calculerCycles, type EtatCycle, type EvenementCycle } from './cycle.js';
import { brancheDuPseudoEvenement } from './rangement.js';

/**
 * Lecture du sas (00_Entrants) : les dossiers repris en dépôt brut (janvier–août 2026) attendent une lecture
 * détaillée. Elle se fait dans l'ordre de ce qui sert le plus aujourd'hui :
 *
 *   1  éditions qui reviennent : événement à venir, ou édition passée d'une série qui a une édition à venir
 *      (Carnaval 2026 → Carnaval 2027) : devis, prestataires et contacts serviront à l'édition suivante ;
 *   2  fonctionnement du service : dossiers sans événement, rangés dans une branche ;
 *   3  le reste à relire : événement passé sans suite connue, dossiers non classés ;
 *   4  à sortir sans relecture : dossiers que le cycle de vie propose d'archiver ou d'éliminer.
 *
 * Une lecture se dépose par POST /dossiers/:code/analyse-fournie (le dossier quitte le sas) ; la priorité 4
 * se solde par POST /sas/sans-lecture.
 */

export type PrioriteSas = 1 | 2 | 3 | 4;
export const LIBELLES_PRIORITE: Record<PrioriteSas, string> = {
  1: 'Éditions qui reviennent',
  2: 'Fonctionnement du service',
  3: 'Autres dossiers à relire',
  4: 'À sortir sans relecture',
};

/** « Carnaval 2027 – 3 Joyeuses… » → « CARNAVAL » : la série, sans l'année ni le sous-titre. */
export function serieEvenement(nom: string): string {
  return normaliserTexte(nom.split(/\s+[–—-]\s+/)[0])
    .replace(/\b(19|20)\d{2}\b/g, ' ')
    .replace(/\b(DE|DU|DES|LA|LE|LES|L|D|DUNKERQUE)\b/g, ' ')
    .replace(/[^A-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Année d'un événement : sa date, sinon l'année de son nom (« … 2027 ») ou de son code (« DFM27 »). */
function anneeDe(e: EvenementCycle): number | null {
  if (e.dateJour) return Number(String(e.dateJour).slice(0, 4));
  const nom = e.nom.match(/\b(20\d{2})\b/)?.[1];
  if (nom) return Number(nom);
  const code = e.code.match(/(\d{2})$/)?.[1];
  return code ? 2000 + Number(code) : null;
}

export function evenementAVenir(e: EvenementCycle, auj = aujourdhui()): boolean {
  if (e.dateJour) return String(e.dateJour).slice(0, 10) >= auj;
  const a = anneeDe(e);
  return a !== null && a > Number(auj.slice(0, 4));
}

export interface DossierSas {
  code: string;
  evenementCode: string;
  branche: string;
}

/** Priorité de lecture d'un dossier du sas, avec la raison affichée. */
export function prioriteSas(
  d: DossierSas,
  cycle: EtatCycle | undefined,
  evenements: Map<string, EvenementCycle>,
  seriesAVenir: Set<string>,
  auj = aujourdhui()
): { priorite: PrioriteSas; motif: string } {
  if (cycle?.cycle === 'eliminer' || cycle?.cycle === 'elimine') return { priorite: 4, motif: cycle.motif };
  const e = d.evenementCode ? evenements.get(d.evenementCode) : undefined;
  if (e && !brancheDuPseudoEvenement(e.nom)) {
    if (evenementAVenir(e, auj)) return { priorite: 1, motif: `${e.nom} : à venir` };
    const serie = serieEvenement(e.nom);
    if (serie && seriesAVenir.has(serie)) return { priorite: 1, motif: `${e.nom} : une édition suivante est prévue` };
  }
  // Proposé aux archives, ou déjà archivé (clos) : sorti sans relecture, sauf édition qui revient (ci-dessus).
  if (cycle?.cycle === 'archiver' || cycle?.cycle === 'archive') return { priorite: 4, motif: cycle.motif };
  if (!e && d.branche) return { priorite: 2, motif: `Hors événement, branche ${d.branche}` };
  return {
    priorite: 3,
    motif: e
      ? `${e.nom} : événement passé, sans édition suivante connue (créer l'édition suivante fait passer ses dossiers en priorité 1)`
      : 'Ni événement ni branche',
  };
}

export interface LigneSas {
  code: string;
  titre: string;
  evenement: { code: string; nom: string } | null;
  branche: string;
  priorite: PrioriteSas;
  motif: string;
  cycle: string;
  dernierMail: string;
  mails: { id: string; numero: number; date: string; expediteur: string; objet: string; sens: string; rangementOutlook: string | null }[];
}

/** Dossiers du sas, du plus utile au moins utile ; dans une même priorité, le plus récent d'abord. */
export async function fileDuSas(auj = aujourdhui()): Promise<LigneSas[]> {
  const [dossiers, mails, evenements] = await Promise.all([
    requete<{ code: string; titre: string; evenementCode: string; branche: string; statut: string; donnees: Record<string, unknown>; corrections: { statut?: string } | null }>(
      "SELECT code, titre, evenement_code, branche, statut, donnees, corrections FROM assistant_dossiers WHERE donnees->>'niveau' = 'brut'"
    ),
    requete<{ _id: string; numero: number; date: string; expediteur: string; objet: string; sens: string; dossierCode: string; rangementOutlook: string | null }>(
      `SELECT m.id, m.numero, m.date, m.expediteur, m.objet, m.sens, m.dossier_code, m.rangement_outlook
         FROM assistant_mails m JOIN assistant_dossiers d ON d.code = m.dossier_code
        WHERE d.donnees->>'niveau' = 'brut' ORDER BY m.date`
    ),
    requete<EvenementCycle>('SELECT code, nom, date_jour FROM assistant_evenements'),
  ]);
  const ouverts = dossiers.filter((d) => !d.donnees.annulation && !/^annul/i.test(d.statut));
  const cycles = calculerCycles(ouverts, mails, evenements, auj);
  const parCode = new Map(evenements.map((e) => [e.code, e]));
  const seriesAVenir = new Set(evenements.filter((e) => evenementAVenir(e, auj)).map((e) => serieEvenement(e.nom)).filter(Boolean));
  const mailsDe = new Map<string, LigneSas['mails']>();
  for (const m of mails)
    mailsDe.set(m.dossierCode, [
      ...(mailsDe.get(m.dossierCode) ?? []),
      { id: m._id, numero: m.numero, date: m.date, expediteur: m.expediteur, objet: m.objet, sens: m.sens, rangementOutlook: m.rangementOutlook },
    ]);
  return ouverts
    .map((d) => {
      const p = prioriteSas(d, cycles.get(d.code), parCode, seriesAVenir, auj);
      const e = d.evenementCode ? parCode.get(d.evenementCode) : undefined;
      const ms = mailsDe.get(d.code) ?? [];
      return {
        code: d.code,
        titre: d.titre,
        evenement: e ? { code: e.code, nom: e.nom } : null,
        branche: d.branche,
        priorite: p.priorite,
        motif: p.motif,
        cycle: cycles.get(d.code)?.cycle ?? '',
        dernierMail: ms[ms.length - 1]?.date ?? '',
        mails: ms,
      };
    })
    .sort((a, b) => a.priorite - b.priorite || b.dernierMail.localeCompare(a.dernierMail) || a.code.localeCompare(b.code));
}
