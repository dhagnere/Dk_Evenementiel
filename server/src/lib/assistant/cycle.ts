import type pg from 'pg';
import { executer, requete, transaction } from '../../db.js';
import { aujourdhui } from '../projets.js';

/**
 * Cycle de vie des dossiers de l'assistant : ce qu'il faut garder sous les yeux, ce qui peut partir aux
 * archives, ce qui n'a rien à faire dans l'outil. Le calcul ne décide rien : il propose. Seul l'archivage
 * des dossiers d'un événement terminé depuis plus de 30 jours est appliqué sans intervention.
 *
 * Archiver = passer le dossier en « Clos » (il quitte les listes, reste consultable, et se rouvre tout seul
 * si un nouveau mail arrive). Éliminer = annuler la fiche (réversible, voir « rétablir »).
 */

export type Cycle = 'garder' | 'archiver' | 'eliminer' | 'trier' | 'archive' | 'elimine';
export interface EtatCycle {
  cycle: Cycle;
  motif: string;
}

/** Délai après la date d'un événement au-delà duquel ses dossiers sans suite partent aux archives. */
export const JOURS_AVANT_ARCHIVAGE = 30;
/** Un échange plus récent que ce délai garde un dossier sous les yeux. */
const JOURS_ECHANGE_RECENT = 60;

/** Statuts d'un dossier en cours de traitement : jamais proposé aux archives. */
const STATUT_ACTIF = /cours|attente|copil|bon de commande|paiement|consultation|rendez-vous|confirmer|vérifier|engagement/i;
/** Statuts d'un dossier qui n'appelle plus rien. */
const STATUT_SANS_SUITE = /^(pour information|répondu)$/i;
/** Notifications envoyées par les logiciels RH : la validation se fait dans le logiciel, pas ici. */
const EXPEDITEUR_AUTOMATIQUE = /e-?grh|berger-?levrault|xnetrh|ne-?pas-?r[ée]pondre|no-?reply/i;
/** Arrêts de travail et absences pour maladie : données personnelles sans rapport avec l'événementiel. */
const DONNEE_RH_PERSONNELLE = /arr[eê]ts? de travail|arr[eê]ts? maladie|absence maladie|prolongation d.arr[eê]t/i;

export interface DossierCycle {
  statut: string;
  donnees: Record<string, unknown>;
  corrections?: { statut?: string } | null;
}
export interface MailCycle {
  expediteur: string;
  objet: string;
  date: string;
}
export interface EvenementCycle {
  code: string;
  nom: string;
  dateJour: string | null;
}

const plusJours = (jour: string, n: number) => {
  const d = new Date(`${jour.slice(0, 10)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const fr = (jour: string) => jour.slice(0, 10).split('-').reverse().join('/');

/** Année portée par un événement sans date (« … 2027 », « DFM27 »), ou null. */
function anneeEvenement(e: EvenementCycle): number | null {
  const nom = e.nom.match(/\b(20\d{2})\b/)?.[1];
  if (nom) return Number(nom);
  const code = e.code.match(/(?:^|[A-Z])(\d{2})$/)?.[1];
  return code ? 2000 + Number(code) : null;
}

export function cycleDe(d: DossierCycle, mails: MailCycle[], evenement: EvenementCycle | undefined, auj = aujourdhui()): EtatCycle {
  const f = d.donnees;
  const statut = String(d.corrections?.statut ?? f.statut ?? d.statut ?? '');
  if (f.annulation || /^annul/i.test(statut)) return { cycle: 'elimine', motif: 'Fiche annulée' };
  if (/^clos/i.test(statut)) {
    const a = f.archivage as { motif?: string } | undefined;
    return { cycle: 'archive', motif: a?.motif || 'Dossier clos' };
  }

  const titre = String(f.titre ?? '');
  if (mails.length && mails.every((m) => EXPEDITEUR_AUTOMATIQUE.test(m.expediteur)))
    return { cycle: 'eliminer', motif: 'Notification automatique du logiciel RH' };
  if (DONNEE_RH_PERSONNELLE.test(titre) || mails.some((m) => DONNEE_RH_PERSONNELLE.test(m.objet)))
    return { cycle: 'eliminer', motif: 'Donnée RH personnelle (arrêt, absence pour maladie)' };

  const prochaine = ((f.echeances as { date?: string | null }[] | undefined) ?? [])
    .map((e) => e.date ?? '')
    .filter((x) => x >= auj)
    .sort()[0];
  if (prochaine) return { cycle: 'garder', motif: `Échéance le ${fr(prochaine)}` };
  if (STATUT_ACTIF.test(statut)) return { cycle: 'garder', motif: `Statut « ${statut} »` };

  const dernier = String(f.dernier_mail ?? '').slice(0, 10) || mails.map((m) => m.date.slice(0, 10)).sort().pop() || '';
  const brut = f.niveau === 'brut';

  if (evenement?.dateJour) {
    const limite = plusJours(evenement.dateJour, JOURS_AVANT_ARCHIVAGE);
    if (limite < auj) {
      // Un échange postérieur à la limite (facture, bilan…) montre que le dossier vit encore.
      if (dernier && dernier > limite) return { cycle: 'trier', motif: `Événement terminé le ${fr(evenement.dateJour)}, mais échange depuis` };
      if (brut || STATUT_SANS_SUITE.test(statut))
        return { cycle: 'archiver', motif: `Événement terminé le ${fr(evenement.dateJour)} (plus de ${JOURS_AVANT_ARCHIVAGE} jours)` };
      return { cycle: 'trier', motif: `Événement terminé le ${fr(evenement.dateJour)}, fiche encore « ${statut} »` };
    }
    return { cycle: 'garder', motif: `Événement du ${fr(evenement.dateJour)}` };
  }

  if (evenement) {
    const annee = anneeEvenement(evenement);
    if (annee && annee > Number(auj.slice(0, 4))) return { cycle: 'garder', motif: `Événement ${annee} à venir` };
  }
  if (STATUT_SANS_SUITE.test(statut) && dernier && dernier < plusJours(auj, -JOURS_AVANT_ARCHIVAGE))
    return { cycle: 'archiver', motif: `« ${statut} », sans échange depuis plus de ${JOURS_AVANT_ARCHIVAGE} jours` };
  if (evenement) {
    const annee = anneeEvenement(evenement);
    if (annee && annee === Number(auj.slice(0, 4))) return { cycle: 'garder', motif: `Événement ${annee} en cours d'année` };
  }
  if (dernier && dernier >= plusJours(auj, -JOURS_ECHANGE_RECENT)) return { cycle: 'garder', motif: 'Échange récent' };
  return { cycle: 'trier', motif: brut ? 'Ancien dossier jamais relu, sans échéance' : 'Sans échéance ni échange récent' };
}

/** Le motif d'archivage vient-il de la règle « événement terminé » (la seule appliquée d'office) ? */
export const archivageEvenement = (e: EtatCycle) => e.cycle === 'archiver' && e.motif.startsWith('Événement terminé');

interface LigneCycle {
  code: string;
  statut: string;
  evenementCode: string;
  donnees: Record<string, unknown>;
  corrections: { statut?: string } | null;
}

/** Calcule le cycle de vie de tous les dossiers. */
export async function cyclesDesDossiers(auj = aujourdhui()): Promise<Map<string, EtatCycle>> {
  const [dossiers, mails, evenements] = await Promise.all([
    requete<LigneCycle>('SELECT code, statut, evenement_code, donnees, corrections FROM assistant_dossiers'),
    requete<MailCycle & { dossierCode: string }>('SELECT dossier_code, expediteur, objet, date FROM assistant_mails'),
    requete<EvenementCycle>('SELECT code, nom, date_jour FROM assistant_evenements'),
  ]);
  return calculerCycles(dossiers, mails, evenements, auj);
}

export function calculerCycles(
  dossiers: (DossierCycle & { code: string })[],
  mails: (MailCycle & { dossierCode: string })[],
  evenements: EvenementCycle[],
  auj = aujourdhui()
): Map<string, EtatCycle> {
  const parDossier = new Map<string, MailCycle[]>();
  mails.forEach((m) => parDossier.set(m.dossierCode, [...(parDossier.get(m.dossierCode) ?? []), m]));
  const ev = new Map(evenements.map((e) => [e.code, e]));
  return new Map(dossiers.map((d) => [d.code, cycleDe(d, parDossier.get(d.code) ?? [], ev.get(String(d.donnees.evenement ?? '')), auj)]));
}

export type ActionLot = 'clore' | 'rouvrir' | 'annuler' | 'retablir';

/**
 * Applique une même action à une liste de dossiers, dans une seule transaction.
 * Renvoie le nombre de dossiers modifiés et ceux laissés tels quels (déjà dans l'état demandé, inconnus).
 */
export async function appliquerLot(
  codes: string[],
  action: ActionLot,
  par: string,
  motif = ''
): Promise<{ faits: string[]; ignores: string[] }> {
  return transaction(async (client) => {
    const lignes = await requete<LigneCycle>(
      'SELECT code, statut, evenement_code, donnees, corrections FROM assistant_dossiers WHERE code = ANY($1) FOR UPDATE',
      [codes],
      client
    );
    const faits: string[] = [];
    for (const d of lignes) if (await appliquerUn(d, action, par, motif, client)) faits.push(d.code);
    return { faits, ignores: codes.filter((c) => !faits.includes(c)) };
  });
}

async function appliquerUn(d: LigneCycle, action: ActionLot, par: string, motif: string, client: pg.PoolClient): Promise<boolean> {
  const donnees = { ...d.donnees };
  const corrections = { ...(d.corrections ?? {}) };
  const statutEffectif = String(corrections.statut ?? d.statut);
  const le = new Date().toISOString();
  let statut: string;
  if (action === 'annuler') {
    if (/^annul/i.test(d.statut)) return false;
    donnees.annulation = { le, par, motif, statutAvant: statutEffectif };
    statut = 'Annulé';
  } else if (action === 'retablir') {
    const a = donnees.annulation as { statutAvant?: string } | undefined;
    if (!a && !/^annul/i.test(d.statut)) return false;
    statut = a?.statutAvant && !/^annul/i.test(a.statutAvant) ? a.statutAvant : 'À traiter';
    delete donnees.annulation;
  } else if (action === 'clore') {
    if (/^(clos|annul)/i.test(d.statut)) return false;
    donnees.archivage = { le, par, motif, statutAvant: statutEffectif };
    statut = 'Clos';
  } else {
    if (!/^clos/i.test(d.statut)) return false;
    const a = donnees.archivage as { statutAvant?: string } | undefined;
    statut = a?.statutAvant && !/^(clos|annul)/i.test(a.statutAvant) ? a.statutAvant : 'À traiter';
    delete donnees.archivage;
  }
  // Le statut corrigé à la main masquerait le nouveau : il est retiré (l'ancien reste dans statutAvant).
  delete corrections.statut;
  donnees.statut = statut;
  await executer(
    'UPDATE assistant_dossiers SET statut = $2, donnees = $3, corrections = $4, updated_at = now() WHERE code = $1',
    [d.code, statut, JSON.stringify(donnees), JSON.stringify(corrections)],
    client
  );
  return true;
}

let dernierArchivage = '';

/**
 * Archivage d'office des dossiers d'un événement terminé depuis plus de 30 jours (dossiers jamais relus ou
 * « pour information », sans échéance à venir ni échange depuis). Une fois par jour au plus, à la première
 * consultation de l'onglet : aucune tâche programmée.
 */
export async function archiverEvenementsTermines(par = 'Archivage automatique'): Promise<string[]> {
  const auj = aujourdhui();
  if (dernierArchivage === auj) return [];
  dernierArchivage = auj;
  const cycles = await cyclesDesDossiers(auj);
  const codes = [...cycles].filter(([, e]) => archivageEvenement(e)).map(([c]) => c);
  if (!codes.length) return [];
  // Le motif nomme l'événement : un lot par motif, donc par événement.
  const parMotif = new Map<string, string[]>();
  codes.forEach((c) => {
    const m = cycles.get(c)!.motif;
    parMotif.set(m, [...(parMotif.get(m) ?? []), c]);
  });
  const faits: string[] = [];
  for (const [motif, lot] of parMotif) faits.push(...(await appliquerLot(lot, 'clore', par, motif)).faits);
  return faits;
}
