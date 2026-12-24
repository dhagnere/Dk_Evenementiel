import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { executer, insererUn, requete, requeteUne, transaction } from '../db.js';
import { requireSuperAdmin } from '../middleware/auth.js';
import { consigner, identiteDeRequete } from '../lib/journal.js';
import { aujourdhui } from '../lib/projets.js';
import { creerProjet, ErreurMetier, jalonDuDecalage, schemaInfos } from './projets.routes.js';
import { mots, nettoyerTexteOutlook, resumeDe } from '../lib/assistant/texte.js';
import { BRANCHES } from '../lib/assistant/classement.js';
import { brancheDuPseudoEvenement, cheminDuCode, cheminOutlook, cheminRangement, cheminsDesDossiers, dossierDeLaPiece, NIVEAUX, RACINE_ONEDRIVE } from '../lib/assistant/rangement.js';
import { dernierIndexDepose, FICHIERS_INDEX, indexJson, noterIndexDepose, registreCsv } from '../lib/assistant/indexExport.js';
import { fileDuSas, LIBELLES_PRIORITE, type PrioriteSas } from '../lib/assistant/sas.js';
import { analyserDossier, appliquerAnalyseFournie, contexteDepot, deposerBrut, deposerConversation, marquerAnalyse, etatReleve, relever, ReleveImpossible } from '../lib/assistant/releve.js';
import { AnalyseImpossible, schemaReponse, testerCleAnalyse } from '../lib/assistant/analyse.js';
import { actualiserPrestataires } from '../lib/assistant/prestataires.js';
import { appliquerLot, archiverEvenementsTermines, calculerCycles, JOURS_AVANT_ARCHIVAGE } from '../lib/assistant/cycle.js';
import { LancementImpossible, annulerDemande, enregistrerPassage, lancementImmediatConfigure, lancerMaintenant, lireReglagesOutlook, miseAJourActive, modifierReglagesOutlook, noterProgression } from '../lib/assistant/outlook.js';
import {
  ConnexionImpossible,
  enregistrerCleAnalyse,
  enregistrerConfiguration,
  listeAdresses,
  lireConfiguration,
  motDePasseEnregistre,
  supprimerConfiguration,
  testerConnexion,
} from '../lib/assistant/configuration.js';
import { lireObjet, stockageActif, supprimerFichier } from '../lib/stockage.js';

/**
 * Onglet Assistant, réservé aux super-administrateurs.
 *
 * Le serveur relève lui-même la boîte Gmail du service, où le chef de service transfère les mails utiles
 * (lib/assistant/releve.ts) : chaque mail rejoint le registre et un dossier, existant ou nouveau. L'ancien
 * mode reste possible : import d'un index complet (`donnees.json`) produit par l'assistant de messagerie.
 * L'onglet relie ensuite dossiers et projets : rattachement d'un événement à un projet (ou création du
 * projet), transformation d'une échéance ou d'une action en tâche du rétroplanning.
 */
export const assistantRouter = Router();
assistantRouter.use(requireSuperAdmin);

function traiter(fn: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch((err) => {
      if (err instanceof ErreurMetier) res.json({ ok: false, message: err.message });
      else next(err);
    });
  };
}
const invalide = (res: Response, message = 'Données invalides') => void res.status(400).json({ ok: false, message });

/** Au-delà de ce délai sans import, l'onglet signale que les dossiers ne sont peut-être plus à jour. */
export const JOURS_AVANT_ALERTE = 7;

/** Branche de l'assistant → rôle qui porte la tâche dans le rétroplanning. */
const ROLE_PAR_BRANCHE: Record<string, string> = {
  Protocole: 'ref_protocole',
  Animation: 'ref_animation',
  Logistique: 'ref_logistique',
  Affichage: 'ref_affichage',
  KIOSC: 'ref_kiosc',
  VSL: 'ref_vsl',
  'Pilotage du service': 'chef_service',
};
export const roleDeBranche = (branche: string) => ROLE_PAR_BRANCHE[branche] ?? 'pilote';

// --- Format de l'index produit par l'assistant ---------------------------------------------------
// Souple à dessein : l'assistant enrichit ses fiches au fil des versions (historique, budget…). Seuls les
// champs qui servent aux liens sont exigés ; le reste de chaque fiche est conservé tel quel.

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}/)
  .transform((v) => v.slice(0, 10))
  .nullable()
  .optional();
const libre = z.string().nullable().optional().transform((v) => v ?? '');

const schemaIndex = z.object({
  genere_le: libre,
  periode: libre,
  branches: z.array(z.string()).optional(),
  evenements: z.array(z.object({ id: z.string().min(1).max(60), nom: libre, date, lieu: libre }).passthrough()).max(2000),
  dossiers: z
    .array(
      z
        .object({
          id: z.string().min(1).max(60),
          evenement: libre,
          branche: libre,
          titre: libre,
          statut: libre,
          priorite: libre,
          echeances: z.array(z.object({ date: date, libelle: libre }).passthrough()).optional().default([]),
          actions: z.array(z.string()).optional().default([]),
        })
        .passthrough()
    )
    .max(20000),
  mails: z
    .array(z.object({ n: z.number().int().optional(), date: libre, de: libre, objet: libre, dossier: libre }).passthrough())
    .max(200000)
    .optional()
    .default([]),
  prestataires: z.array(z.object({ nom: z.string().min(1).max(300), domaine: libre }).passthrough()).max(5000).optional().default([]),
});
export type IndexAssistant = z.infer<typeof schemaIndex>;

interface LigneDossier {
  code: string;
  evenementCode: string;
  branche: string;
  titre: string;
  statut: string;
  priorite: string;
  donnees: Record<string, unknown> & { echeances?: { date?: string | null; libelle?: string }[]; actions?: string[] };
  converties: Record<string, { tacheId: string; projetId: string; le: string }>;
  corrections: { statut?: string; note?: string; maj?: string; par?: string };
}

/** Remplace l'index par celui fourni, en conservant rattachements et tâches déjà créées. */
export async function importerIndex(brut: IndexAssistant, par: string) {
  const codesEv0 = new Set(brut.evenements.map((e) => e.id));
  const codesDos = new Set(brut.dossiers.map((d) => d.id));
  if (codesEv0.size !== brut.evenements.length) throw new ErreurMetier("L'index contient deux événements de même identifiant");
  if (codesDos.size !== brut.dossiers.length) throw new ErreurMetier("L'index contient deux dossiers de même identifiant");
  // « Fonctionnement du service » et « Vie de la collectivité » ne sont pas des événements mais des branches.
  const pseudo = new Map(brut.evenements.flatMap((e) => (brancheDuPseudoEvenement(e.nom) ? [[e.id, brancheDuPseudoEvenement(e.nom)!]] : [])));
  const index: IndexAssistant = {
    ...brut,
    evenements: brut.evenements.filter((e) => !pseudo.has(e.id)),
    dossiers: brut.dossiers.map((d) =>
      pseudo.has(d.evenement) ? { ...d, evenement: '', branche: d.branche || pseudo.get(d.evenement)! } : d
    ),
  };
  const codesEv = new Set(index.evenements.map((e) => e.id));

  return transaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['assistant-import']);
    const avant = await requete<{ code: string; projetId: string | null }>('SELECT code, projet_id FROM assistant_evenements', [], client);
    const retires = avant.filter((e) => !codesEv.has(e.code));
    const rattachementsPerdus = retires.filter((e) => e.projetId).length;

    for (const e of index.evenements) {
      await executer(
        `INSERT INTO assistant_evenements (code, nom, date_jour, lieu) VALUES ($1, $2, $3, $4)
         ON CONFLICT (code) DO UPDATE SET nom = EXCLUDED.nom, date_jour = EXCLUDED.date_jour, lieu = EXCLUDED.lieu, updated_at = now()`,
        [e.id, e.nom, e.date ?? null, e.lieu],
        client
      );
    }
    if (retires.length > 0) {
      await executer('DELETE FROM assistant_evenements WHERE code = ANY($1)', [retires.map((e) => e.code)], client);
    }

    for (const d of index.dossiers) {
      await executer(
        `INSERT INTO assistant_dossiers (code, evenement_code, branche, titre, statut, priorite, donnees) VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (code) DO UPDATE SET source = 'index', evenement_code = EXCLUDED.evenement_code, branche = EXCLUDED.branche, titre = EXCLUDED.titre,
           statut = EXCLUDED.statut, priorite = EXCLUDED.priorite, donnees = EXCLUDED.donnees, updated_at = now()`,
        [d.id, d.evenement, d.branche, d.titre, d.statut, d.priorite, JSON.stringify(d)],
        client
      );
    }
    // Les dossiers ouverts par le relevé Gmail (M001…) ne viennent pas de l'index : ils restent.
    const dossiersRetires = await executer("DELETE FROM assistant_dossiers WHERE source = 'index' AND NOT (code = ANY($1))", [[...codesDos]], client);
    // Un statut corrigé que l'assistant a repris dans son nouvel index n'est plus une correction.
    await executer(
      "UPDATE assistant_dossiers SET corrections = corrections - 'statut' WHERE corrections->>'statut' = statut",
      [],
      client
    );

    await executer("DELETE FROM assistant_mails WHERE source = 'index'", [], client);
    for (let i = 0; i < index.mails.length; i += 500) {
      const lot = index.mails.slice(i, i + 500);
      const valeurs: unknown[] = [];
      const lignes = lot.map((m, j) => {
        valeurs.push(m.n ?? i + j + 1, m.date, m.de, m.objet, m.dossier);
        const b = j * 5;
        return `($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, $${b + 5})`;
      });
      await executer(`INSERT INTO assistant_mails (numero, date, expediteur, objet, dossier_code) VALUES ${lignes.join(', ')}`, valeurs, client);
    }

    // Les mails de la mise à jour automatique restent : on les raccroche aux fiches que l'index vient de réécrire.
    await executer(
      `UPDATE assistant_mails SET dossier_code = '' WHERE source = 'releve' AND dossier_code <> ''
          AND dossier_code NOT IN (SELECT code FROM assistant_dossiers)`,
      [],
      client
    );
    await executer(
      `UPDATE assistant_dossiers d SET donnees = jsonb_set(d.donnees, '{mails}', coalesce(d.donnees->'mails', '[]'::jsonb) || r.numeros)
         FROM (SELECT dossier_code, jsonb_agg(numero ORDER BY numero) AS numeros FROM assistant_mails
                WHERE source = 'releve' GROUP BY dossier_code) r
        WHERE r.dossier_code = d.code AND d.source = 'index'`,
      [],
      client
    );

    await executer('DELETE FROM assistant_prestataires', [], client);
    const vus = new Set<string>();
    for (const p of index.prestataires) {
      if (vus.has(p.nom)) continue;
      vus.add(p.nom);
      await executer('INSERT INTO assistant_prestataires (nom, domaine, donnees) VALUES ($1, $2, $3)', [p.nom, p.domaine, JSON.stringify(p)], client);
    }

    const compte = {
      evenements: index.evenements.length,
      dossiers: index.dossiers.length,
      mails: index.mails.length,
      prestataires: vus.size,
      evenementsRetires: retires.length,
      rattachementsPerdus,
      dossiersRetires,
    };
    await insererUn('assistant_imports', { genereLe: index.genere_le, periode: index.periode, compte, par }, client);
    return compte;
  });
}

// --- Import ---------------------------------------------------------------------------------------

assistantRouter.post(
  '/import',
  traiter(async (req, res) => {
    const parsed = schemaIndex.safeParse(req.body);
    if (!parsed.success) {
      const premier = parsed.error.issues[0];
      return invalide(res, `Ce fichier n'est pas un index de l'assistant (${premier.path.join('.') || 'racine'} : ${premier.message})`);
    }
    const compte = await importerIndex(parsed.data, req.session!.nom);
    // L'import remplace l'annuaire : on y remet les prestataires relevés dans les documents des dossiers.
    await actualiserPrestataires().catch(() => undefined);
    await consigner(identiteDeRequete(req), 'assistant_import', parsed.data.periode, compte);
    const pertes = compte.rattachementsPerdus
      ? ` Attention : ${compte.rattachementsPerdus} événement(s) rattaché(s) à un projet ne figurent plus dans l'index.`
      : '';
    res.json({
      ok: true,
      message: `Index importé : ${compte.evenements} événements, ${compte.dossiers} dossiers, ${compte.mails} mails, ${compte.prestataires} prestataires.${pertes}`,
      compte,
    });
  })
);

// --- Synthèse -------------------------------------------------------------------------------------

assistantRouter.get(
  '/synthese',
  traiter(async (_req, res) => {
    const dernier = await requeteUne<{ genereLe: string; periode: string; compte: Record<string, number>; par: string; createdAt: Date }>(
      'SELECT * FROM assistant_imports ORDER BY created_at DESC LIMIT 1'
    );
    const joursDepuis = dernier ? Math.floor((Date.now() - new Date(dernier.createdAt).getTime()) / 86_400_000) : null;
    const dossiers = await requete<LigneDossier>('SELECT * FROM assistant_dossiers');
    const evenements = await requete<{ code: string; projetId: string | null }>('SELECT code, projet_id FROM assistant_evenements');
    const projetDe = new Map(evenements.map((e) => [e.code, e.projetId]));

    const jour = aujourdhui();
    const limite = new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10);
    const echeances = dossiers
      .flatMap((d) =>
        (d.donnees.echeances ?? []).map((e, i) => ({
          dossier: d.code,
          titre: d.titre,
          branche: d.branche,
          evenement: d.evenementCode,
          date: (e.date ?? '').slice(0, 10),
          libelle: e.libelle ?? '',
          convertie: !!d.converties[`echeance:${i}`],
        }))
      )
      .filter((e) => e.date && e.date <= limite && !['Clos'].includes(dossiers.find((d) => d.code === e.dossier)!.statut))
      .sort((a, b) => a.date.localeCompare(b.date));

    const parStatut: Record<string, number> = {};
    for (const d of dossiers) parStatut[d.statut || 'Sans statut'] = (parStatut[d.statut || 'Sans statut'] ?? 0) + 1;
    res.json({
      dernierImport: dernier,
      joursDepuis,
      alerte: joursDepuis === null || joursDepuis > JOURS_AVANT_ALERTE,
      joursAvantAlerte: JOURS_AVANT_ALERTE,
      dossiers: dossiers.length,
      aTraiter: dossiers.filter((d) => d.statut === 'À traiter').length,
      prioriteHaute: dossiers.filter((d) => d.priorite === 'Haute' && d.statut !== 'Clos').length,
      parStatut,
      evenementsSansProjet: evenements.filter((e) => !e.projetId).length,
      echeancesEnRetard: echeances.filter((e) => e.date < jour).length,
      echeances: echeances.map((e) => ({ ...e, enRetard: e.date < jour, avecProjet: !!projetDe.get(e.evenement) })),
    });
  })
);

// --- Dossiers -------------------------------------------------------------------------------------

assistantRouter.get(
  '/dossiers',
  traiter(async (_req, res) => {
    const dossiers = await requete<LigneDossier & { updatedAt: Date }>(
      `SELECT d.*, (SELECT count(*) FROM assistant_mails m WHERE m.dossier_code = d.code) AS nombre_mails
         FROM assistant_dossiers d ORDER BY d.code`
    );
    const evenements = await requete<{ code: string; nom: string; projetId: string | null }>('SELECT code, nom, projet_id FROM assistant_evenements');
    const ev = new Map(evenements.map((e) => [e.code, e]));
    res.json({
      dossiers: dossiers.map((d) => ({
        ...d,
        evenementNom: ev.get(d.evenementCode)?.nom ?? d.evenementCode,
        projetId: ev.get(d.evenementCode)?.projetId ?? null,
      })),
    });
  })
);

assistantRouter.get(
  '/dossiers/:code/mails',
  traiter(async (req, res) => {
    const mails = await requete('SELECT * FROM assistant_mails WHERE dossier_code = $1 ORDER BY date DESC, numero', [req.params.code]);
    res.json({ mails });
  })
);

/**
 * Transforme une échéance ou une action d'un dossier en tâche du rétroplanning du projet rattaché.
 * L'échéance garde sa date ; une action sans date tombe à la date du jour (ou au jour J s'il est passé).
 * La tâche est portée par le rôle de la branche du dossier.
 */
assistantRouter.post(
  '/dossiers/:code/tache',
  traiter(async (req, res) => {
    const parsed = z.object({ type: z.enum(['echeance', 'action']), index: z.number().int().min(0) }).safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const { type, index } = parsed.data;
    const cle = `${type}:${index}`;

    const resultat = await transaction(async (client) => {
      const d = await requeteUne<LigneDossier>('SELECT * FROM assistant_dossiers WHERE code = $1 FOR UPDATE', [req.params.code], client);
      if (!d) throw new ErreurMetier('Dossier introuvable');
      if (d.converties[cle]) throw new ErreurMetier('Cette ligne est déjà une tâche du rétroplanning');
      const ev = await requeteUne<{ projetId: string | null }>('SELECT projet_id FROM assistant_evenements WHERE code = $1', [d.evenementCode], client);
      if (!ev?.projetId) throw new ErreurMetier("Rattachez d'abord l'événement de ce dossier à un projet");
      const projet = await requeteUne<{ _id: string; titre: string; dateJour: string }>('SELECT id, titre, date_jour FROM projets WHERE id = $1', [ev.projetId], client);
      if (!projet) throw new ErreurMetier('Le projet rattaché a été supprimé');

      let libelle: string;
      let echeance: string;
      if (type === 'echeance') {
        const e = (d.donnees.echeances ?? [])[index];
        if (!e) throw new ErreurMetier('Échéance introuvable');
        libelle = e.libelle ?? '';
        echeance = (e.date ?? '').slice(0, 10) || aujourdhui();
      } else {
        const a = (d.donnees.actions ?? [])[index];
        if (!a) throw new ErreurMetier('Action introuvable');
        libelle = a;
        echeance = aujourdhui() < projet.dateJour ? aujourdhui() : projet.dateJour;
      }
      const decalage = Math.round((Date.parse(echeance) - Date.parse(projet.dateJour)) / 86_400_000);
      if (decalage < -730 || decalage > 365) throw new ErreurMetier("L'échéance est trop éloignée du jour J du projet");
      const tache = await insererUn<{ _id: string }>(
        'projet_taches',
        {
          projetId: projet._id,
          decalage,
          libelle: `${libelle.slice(0, 280)} (${d.code})`,
          porte: roleDeBranche(d.branche),
          branche: d.branche,
          livrable: '',
          jalon: await jalonDuDecalage(decalage),
        },
        client
      );
      const converties = { ...d.converties, [cle]: { tacheId: tache._id, projetId: projet._id, le: new Date().toISOString() } };
      await executer('UPDATE assistant_dossiers SET converties = $2, updated_at = now() WHERE code = $1', [d.code, JSON.stringify(converties)], client);
      return { projet, libelle };
    });
    await consigner(identiteDeRequete(req), 'assistant_tache', resultat.projet.titre, { dossier: req.params.code, cle });
    res.json({ ok: true, message: `Tâche ajoutée au rétroplanning de « ${resultat.projet.titre} »`, projetId: resultat.projet._id });
  })
);

// --- Événements et projets ------------------------------------------------------------------------

/** Projet le plus proche d'un événement de l'assistant : mots communs du titre, bonifiés par une date proche. */
export function proposerProjet(
  ev: { nom: string; dateJour: string | null },
  projets: { _id: string; titre: string; dateJour: string }[]
): { projetId: string; titre: string; score: number } | null {
  const a = mots(ev.nom);
  let meilleur: { projetId: string; titre: string; score: number } | null = null;
  for (const p of projets) {
    const b = mots(p.titre);
    const communs = [...a].filter((m) => b.has(m)).length;
    if (communs === 0) continue;
    let score = communs / Math.max(1, Math.min(a.size, b.size));
    if (ev.dateJour) {
      const ecart = Math.abs(Date.parse(ev.dateJour) - Date.parse(p.dateJour)) / 86_400_000;
      score += ecart <= 3 ? 0.5 : ecart <= 31 ? 0.2 : ecart > 200 ? -0.5 : 0;
    }
    if (score >= 0.75 && (!meilleur || score > meilleur.score)) meilleur = { projetId: p._id, titre: p.titre, score: Math.round(score * 100) / 100 };
  }
  return meilleur;
}

assistantRouter.get(
  '/evenements',
  traiter(async (_req, res) => {
    const evenements = await requete<{ code: string; nom: string; dateJour: string | null; lieu: string; projetId: string | null }>(
      `SELECT e.*, p.titre AS projet_titre, p.date_jour AS projet_date,
              (SELECT count(*) FROM assistant_dossiers d WHERE d.evenement_code = e.code) AS nombre_dossiers
         FROM assistant_evenements e LEFT JOIN projets p ON p.id = e.projet_id
        ORDER BY e.date_jour NULLS LAST, e.nom`
    );
    const projets = await requete<{ _id: string; titre: string; dateJour: string }>("SELECT id, titre, date_jour FROM projets WHERE statut <> 'annule'");
    res.json({
      evenements: evenements.map((e) => ({ ...e, proposition: e.projetId ? null : proposerProjet(e, projets) })),
      projets: projets.sort((a, b) => a.dateJour.localeCompare(b.dateJour)),
    });
  })
);

/** Crée ou complète un événement de l'assistant (nom, date, lieu, nom du dossier OneDrive et Outlook). */
assistantRouter.put(
  '/evenements/:code',
  traiter(async (req, res) => {
    const code = req.params.code.toUpperCase();
    if (!/^[A-Z0-9]{2,20}$/.test(code)) return invalide(res, 'Code invalide');
    const parsed = z
      .object({
        nom: z.string().min(2).max(200),
        dateJour: z.union([z.literal(''), dateDuJour]).optional(),
        lieu: z.string().max(200).optional(),
        dossierOnedrive: z.string().max(120).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const { nom, dateJour, lieu, dossierOnedrive } = parsed.data;
    await executer(
      `INSERT INTO assistant_evenements (code, nom, date_jour, lieu, dossier_onedrive) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (code) DO UPDATE SET nom = $2, date_jour = coalesce($3, assistant_evenements.date_jour),
         lieu = CASE WHEN $4 = '' THEN assistant_evenements.lieu ELSE $4 END,
         dossier_onedrive = CASE WHEN $5 = '' THEN assistant_evenements.dossier_onedrive ELSE $5 END, updated_at = now()`,
      [code, nom, dateJour || null, lieu ?? '', dossierOnedrive ?? '']
    );
    await consigner(identiteDeRequete(req), 'assistant_configuration', `événement ${code}`, parsed.data);
    res.json({ ok: true, message: 'Événement enregistré' });
  })
);

assistantRouter.put(
  '/evenements/:code/projet',
  traiter(async (req, res) => {
    const parsed = z.object({ projetId: z.string().min(1).nullable() }).safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const { projetId } = parsed.data;
    if (projetId && !(await requeteUne('SELECT 1 FROM projets WHERE id = $1', [projetId]))) throw new ErreurMetier('Projet introuvable');
    const n = await executer('UPDATE assistant_evenements SET projet_id = $2, updated_at = now() WHERE code = $1', [req.params.code, projetId]);
    if (n === 0) return void res.status(404).json({ ok: false, message: 'Événement introuvable' });
    await consigner(identiteDeRequete(req), 'assistant_rattachement', req.params.code, { projetId });
    res.json({ ok: true, message: projetId ? 'Événement rattaché au projet' : 'Rattachement retiré' });
  })
);

/** Crée le projet d'un événement de l'assistant, puis l'y rattache. */
assistantRouter.post(
  '/evenements/:code/creer-projet',
  traiter(async (req, res) => {
    const ev = await requeteUne<{ code: string; nom: string; dateJour: string | null; lieu: string; projetId: string | null }>(
      'SELECT * FROM assistant_evenements WHERE code = $1',
      [req.params.code]
    );
    if (!ev) return void res.status(404).json({ ok: false, message: 'Événement introuvable' });
    if (ev.projetId) throw new ErreurMetier('Cet événement est déjà rattaché à un projet');
    const parsed = schemaInfos.safeParse({
      titre: ev.nom,
      lieu: ev.lieu,
      ...req.body,
      dateJour: req.body?.dateJour ?? ev.dateJour ?? undefined,
    });
    if (!parsed.success) {
      const manqueDate = parsed.error.issues.some((i) => i.path[0] === 'dateJour');
      return invalide(res, manqueDate ? "L'assistant ne connaît pas la date de cet événement : indiquez le jour J" : 'Données invalides');
    }
    const projet = await creerProjet({ ...parsed.data, description: parsed.data.description || `Créé depuis l'assistant de messagerie (${ev.code}).` });
    await executer('UPDATE assistant_evenements SET projet_id = $2, updated_at = now() WHERE code = $1', [ev.code, projet._id]);
    await consigner(identiteDeRequete(req), 'projets_creation', projet.titre, { depuis: 'assistant', evenement: ev.code });
    const niveau = (await requeteUne<{ niveau: number }>('SELECT niveau FROM projets WHERE id = $1', [projet._id]))!.niveau;
    res.json({ ok: true, message: `Projet « ${projet.titre} » créé au niveau N${niveau} et rattaché`, projetId: projet._id });
  })
);

// --- Vue complète et corrections -------------------------------------------------------------------

/** Tout ce que l'onglet affiche, en un appel : l'index, ses liens aux projets et les corrections. */
assistantRouter.get(
  '/index',
  traiter(async (_req, res) => {
    // Une fois par jour : les dossiers des événements terminés depuis plus de 30 jours partent aux archives.
    try {
      const archives = await archiverEvenementsTermines();
      if (archives.length) await consigner({ userId: null, nom: 'Archivage automatique', email: '' }, 'assistant_archivage_automatique', archives.length + ' dossiers', { codes: archives });
    } catch (err) {
      console.error('[assistant] archivage automatique impossible', err);
    }
    const [dernier, evenements, dossiers, mails, prestataires, projets] = await Promise.all([
      requeteUne('SELECT * FROM assistant_imports ORDER BY created_at DESC LIMIT 1'),
      requete<{ code: string; nom: string; dateJour: string | null; lieu: string; projetId: string | null }>(
        `SELECT e.*, p.titre AS projet_titre FROM assistant_evenements e LEFT JOIN projets p ON p.id = e.projet_id
          ORDER BY e.date_jour NULLS LAST, e.nom`
      ),
      requete<LigneDossier>('SELECT code, source, donnees, converties, corrections FROM assistant_dossiers ORDER BY code'),
      requete(
        `SELECT id, numero, date, expediteur, objet, dossier_code, source, sens, destinataires, consigne, pieces_jointes, classement
           FROM assistant_mails ORDER BY date, numero`
      ),
      requete('SELECT nom, domaine, donnees FROM assistant_prestataires ORDER BY nom'),
      requete<{ _id: string; titre: string; dateJour: string }>("SELECT id, titre, date_jour FROM projets WHERE statut <> 'annule' ORDER BY date_jour"),
    ]);
    res.json({
      dernierImport: dernier,
      releve: await etatReleve(),
      branches: BRANCHES,
      joursAvantAlerte: JOURS_AVANT_ALERTE,
      evenements: evenements.map((e) => ({
        ...e,
        dossierRangement: cheminRangement({ evenement: e as { nom: string; dossierOnedrive?: string } }),
        proposition: e.projetId ? null : proposerProjet(e, projets),
      })),
      dossiers,
      // Chemin de rangement de chaque dossier (OneDrive → Assistant → …, DKEVENTS → …).
      rangement: { niveaux: NIVEAUX, dossiers: Object.fromEntries(await cheminsDesDossiers()) },
      mails,
      prestataires,
      projets,
      joursAvantArchivage: JOURS_AVANT_ARCHIVAGE,
      cycles: Object.fromEntries(
        calculerCycles(
          dossiers.map((d) => ({ code: d.code, statut: String(d.donnees.statut ?? ''), donnees: d.donnees, corrections: d.corrections })),
          mails as { dossierCode: string; expediteur: string; objet: string; date: string }[],
          evenements
        )
      ),
    });
  })
);

/** Corrige le statut d'un dossier ou y note un commentaire. Conservé d'un import à l'autre. */
assistantRouter.put(
  '/dossiers/:code/correction',
  traiter(async (req, res) => {
    const parsed = z
      .object({ statut: z.string().trim().max(120).nullable().optional(), note: z.string().max(5000).optional() })
      .refine((v) => v.statut !== undefined || v.note !== undefined)
      .safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const d = await requeteUne<LigneDossier>('SELECT code, statut, corrections FROM assistant_dossiers WHERE code = $1', [req.params.code]);
    if (!d) return void res.status(404).json({ ok: false, message: 'Dossier introuvable' });
    const c = { ...d.corrections };
    if (parsed.data.statut !== undefined) {
      if (parsed.data.statut === null || parsed.data.statut === d.statut) delete c.statut;
      else c.statut = parsed.data.statut;
    }
    if (parsed.data.note !== undefined) {
      if (parsed.data.note.trim() === '') delete c.note;
      else c.note = parsed.data.note;
    }
    const vide = c.statut === undefined && c.note === undefined;
    const corrections = vide ? {} : { ...c, maj: new Date().toISOString(), par: req.session!.nom };
    await executer('UPDATE assistant_dossiers SET corrections = $2, updated_at = now() WHERE code = $1', [d.code, JSON.stringify(corrections)]);
    // Choisir un statut, c'est avoir relu la fiche : elle n'est plus « brute ».
    if (typeof parsed.data.statut === 'string') await marquerAnalyse(d.code, req.session!.nom, 'manuel');
    res.json({ ok: true, message: 'Enregistré', corrections });
  })
);

/** Corrections à transmettre à l'assistant pour sa prochaine mise à jour (même format que l'application d'origine). */
assistantRouter.get(
  '/corrections/export',
  traiter(async (req, res) => {
    const lignes = await requete<{ code: string; corrections: Record<string, unknown> }>(
      "SELECT code, corrections FROM assistant_dossiers WHERE corrections <> '{}'::jsonb ORDER BY code"
    );
    const corrections = Object.fromEntries(lignes.map((l) => [l.code, l.corrections]));
    const jour = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Disposition', `attachment; filename="corrections_dossiers_${jour}.json"`);
    res.json({ exporte_le: new Date().toISOString(), corrections });
    void consigner(identiteDeRequete(req), 'assistant_export_corrections', `${lignes.length} dossier(s)`);
  })
);

// --- Prestataires ---------------------------------------------------------------------------------

assistantRouter.get(
  '/prestataires',
  traiter(async (_req, res) => {
    const prestataires = await requete('SELECT * FROM assistant_prestataires ORDER BY nom');
    res.json({ prestataires });
  })
);

// --- Relevé de la boîte Gmail ---------------------------------------------------------------------

assistantRouter.get(
  '/releve',
  traiter(async (_req, res) => {
    res.json(await etatReleve());
  })
);

/** Relève la boîte tout de suite (bouton « Mettre à jour l'assistant »). */
assistantRouter.post(
  '/releve',
  traiter(async (req, res) => {
    try {
      const bilan = await relever(req.session!.nom);
      await consigner(identiteDeRequete(req), 'assistant_releve', `${bilan.nouveaux} mail(s)`, bilan);
      if (bilan.erreur && bilan.lus === 0) return void res.json({ ok: false, message: bilan.erreur, bilan });
      const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;
      const message =
        bilan.lus === 0
          ? 'Aucun nouveau mail'
          : `${pluriel(bilan.nouveaux, 'mail')} ajouté${bilan.nouveaux > 1 ? 's' : ''} au registre` +
            (bilan.dossiersCrees ? `, ${pluriel(bilan.dossiersCrees, 'dossier')} ouvert${bilan.dossiersCrees > 1 ? 's' : ''}` : '') +
            (bilan.doublons ? `, ${pluriel(bilan.doublons, 'doublon')} ignoré${bilan.doublons > 1 ? 's' : ''}` : '') +
            (bilan.erreur ? `. Attention : ${bilan.erreur}` : '');
      res.json({ ok: true, message, bilan });
    } catch (e) {
      if (e instanceof ReleveImpossible) return void res.json({ ok: false, message: e.message });
      throw e;
    }
  })
);

/** Un mail relevé, avec son texte complet. */
assistantRouter.get(
  '/mails/:id',
  traiter(async (req, res) => {
    const mail = await requeteUne(
      `SELECT id, numero, date, expediteur, objet, dossier_code, source, sens, destinataires, consigne, pieces_jointes, classement, corps
         FROM assistant_mails WHERE id = $1`,
      [req.params.id]
    );
    if (!mail) return void res.status(404).json({ ok: false, message: 'Mail introuvable' });
    res.json({ mail });
  })
);

/** Déplace un mail vers un autre dossier, ou vers un nouveau dossier. */
assistantRouter.put(
  '/mails/:id/dossier',
  traiter(async (req, res) => {
    const parsed = z.object({ dossier: z.string().min(1).max(60) }).safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const resultat = await transaction(async (client) => {
      const mail = await requeteUne<{ _id: string; numero: number; objet: string; dossierCode: string; expediteur: string; sens: string }>(
        'SELECT * FROM assistant_mails WHERE id = $1 FOR UPDATE',
        [req.params.id],
        client
      );
      if (!mail) throw new ErreurMetier('Mail introuvable');
      let cible = parsed.data.dossier;
      if (cible === mail.dossierCode) throw new ErreurMetier('Le mail est déjà dans ce dossier');
      if (cible === 'nouveau') {
        const r = await requeteUne<{ n: number }>(
          "SELECT coalesce(max(substring(code from 2)::int), 0) + 1 AS n FROM assistant_dossiers WHERE code ~ '^M[0-9]+$'",
          [],
          client
        );
        cible = `M${String(r!.n).padStart(3, '0')}`;
        const titre = mail.objet.replace(/^\s*((re|tr|fw|fwd)\s*:\s*)+/i, '').slice(0, 300) || 'Sans objet';
        const donnees = {
          id: cible, evenement: '', branche: '', titre, demandeur: mail.sens === 'reçu' ? mail.expediteur : '', contacts: [],
          statut: 'À traiter', priorite: 'Normale', echeances: [], resume: '', actions: [], vigilance: [], pieces_jointes: [],
          mails: [], remarques: [], origine: 'releve', classement: 'manuel',
        };
        await insererUn('assistant_dossiers', { code: cible, titre, statut: 'À traiter', priorite: 'Normale', donnees, source: 'releve' }, client);
      } else if (!(await requeteUne('SELECT 1 FROM assistant_dossiers WHERE code = $1', [cible], client))) {
        throw new ErreurMetier('Dossier introuvable');
      }
      // Retire le numéro du dossier d'origine, l'ajoute au dossier cible.
      await executer(
        `UPDATE assistant_dossiers SET donnees = jsonb_set(donnees, '{mails}',
           coalesce((SELECT jsonb_agg(x) FROM jsonb_array_elements(coalesce(donnees->'mails', '[]'::jsonb)) x WHERE x <> to_jsonb($2::int)), '[]'::jsonb)),
           updated_at = now() WHERE code = $1`,
        [mail.dossierCode, mail.numero],
        client
      );
      await executer(
        `UPDATE assistant_dossiers SET donnees = jsonb_set(donnees, '{mails}', coalesce(donnees->'mails', '[]'::jsonb) || to_jsonb($2::int)),
           updated_at = now() WHERE code = $1`,
        [cible, mail.numero],
        client
      );
      await executer("UPDATE assistant_mails SET dossier_code = $2, classement = 'manuel', updated_at = now() WHERE id = $1", [mail._id, cible], client);
      return { de: mail.dossierCode, vers: cible };
    });
    await consigner(identiteDeRequete(req), 'assistant_mail_deplace', req.params.id, resultat);
    res.json({ ok: true, message: `Mail déplacé vers le dossier ${resultat.vers}`, dossier: resultat.vers });
  })
);

/** Reclasse un dossier : événement, branche, titre (dossiers du relevé surtout ; un import d'index réécrit les siens). */
assistantRouter.put(
  '/dossiers/:code/classement',
  traiter(async (req, res) => {
    const parsed = z
      .object({
        evenement: z.string().max(60).optional(),
        branche: z.string().max(60).optional(),
        titre: z.string().trim().min(1).max(300).optional(),
        priorite: z.enum(['Haute', 'Normale', 'Basse']).optional(),
      })
      .refine((v) => Object.keys(v).length > 0)
      .safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const { evenement, branche, titre, priorite } = parsed.data;
    if (evenement && !(await requeteUne('SELECT 1 FROM assistant_evenements WHERE code = $1', [evenement]))) throw new ErreurMetier('Événement inconnu');
    if (branche && !BRANCHES.includes(branche)) throw new ErreurMetier('Branche inconnue');
    const d = await requeteUne<LigneDossier>('SELECT * FROM assistant_dossiers WHERE code = $1', [req.params.code]);
    if (!d) return void res.status(404).json({ ok: false, message: 'Dossier introuvable' });
    const donnees = { ...d.donnees };
    const maj: Record<string, string> = {};
    if (evenement !== undefined) maj.evenement_code = donnees.evenement = evenement;
    if (branche !== undefined) maj.branche = donnees.branche = branche;
    if (titre !== undefined) maj.titre = donnees.titre = titre;
    if (priorite !== undefined) maj.priorite = donnees.priorite = priorite;
    const colonnes = Object.keys(maj);
    await executer(
      `UPDATE assistant_dossiers SET ${colonnes.map((c, i) => `${c} = $${i + 2}`).join(', ')}, donnees = $${colonnes.length + 2}, updated_at = now() WHERE code = $1`,
      [d.code, ...colonnes.map((c) => maj[c]), JSON.stringify(donnees)]
    );
    await consigner(identiteDeRequete(req), 'assistant_reclassement', d.code, parsed.data);
    // Rattacher une fiche à un événement ou une branche, c'est l'avoir relue : elle n'est plus « brute ».
    const releve = (evenement !== undefined || branche !== undefined) && (await marquerAnalyse(d.code, req.session!.nom, 'manuel'));
    res.json({ ok: true, message: releve ? 'Dossier reclassé et marqué comme analysé' : 'Dossier reclassé' });
  })
);

/** Marque une fiche comme analysée (l'étiquette « brut » disparaît) ou la remet à analyser. */
assistantRouter.post(
  '/dossiers/:code/analyse-faite',
  traiter(async (req, res) => {
    const parsed = z.object({ analyse: z.boolean().default(true) }).safeParse(req.body ?? {});
    if (!parsed.success) return invalide(res);
    const ok = await marquerAnalyse(req.params.code, req.session!.nom, 'manuel', parsed.data.analyse);
    if (!ok) throw new ErreurMetier(parsed.data.analyse ? "Cette fiche n'est pas à analyser" : 'Cette fiche ne peut pas être remise à analyser');
    await consigner(identiteDeRequete(req), 'assistant_analyse_manuelle', req.params.code, parsed.data);
    res.json({ ok: true, message: parsed.data.analyse ? 'Fiche marquée comme analysée' : 'Fiche remise à analyser' });
  })
);

/**
 * Annule une fiche : elle sort des listes et du classement mais reste consultable, avec ses mails,
 * et peut être rétablie. Un nouveau mail de la même conversation ne la rouvre pas.
 */
assistantRouter.post(
  '/dossiers/:code/annuler',
  traiter(async (req, res) => {
    const parsed = z.object({ motif: z.string().trim().max(300).optional() }).safeParse(req.body ?? {});
    if (!parsed.success) return invalide(res);
    const d = await requeteUne<LigneDossier>('SELECT * FROM assistant_dossiers WHERE code = $1', [req.params.code]);
    if (!d) return void res.status(404).json({ ok: false, message: 'Fiche introuvable' });
    if (/^annul/i.test(d.statut)) throw new ErreurMetier('Cette fiche est déjà annulée');
    const donnees = { ...d.donnees } as Record<string, unknown>;
    donnees.annulation = { le: new Date().toISOString(), par: req.session!.nom, motif: parsed.data.motif ?? '', statutAvant: d.statut };
    donnees.statut = 'Annulé';
    await executer("UPDATE assistant_dossiers SET statut = 'Annulé', donnees = $2, updated_at = now() WHERE code = $1", [d.code, JSON.stringify(donnees)]);
    await consigner(identiteDeRequete(req), 'assistant_annulation', d.code, { motif: parsed.data.motif ?? '' });
    res.json({ ok: true, message: `Fiche ${d.code} annulée` });
  })
);

assistantRouter.post(
  '/dossiers/:code/retablir',
  traiter(async (req, res) => {
    const d = await requeteUne<LigneDossier>('SELECT * FROM assistant_dossiers WHERE code = $1', [req.params.code]);
    if (!d) return void res.status(404).json({ ok: false, message: 'Fiche introuvable' });
    const donnees = { ...d.donnees } as Record<string, unknown>;
    const a = donnees.annulation as { statutAvant?: string } | undefined;
    if (!a && !/^annul/i.test(d.statut)) throw new ErreurMetier("Cette fiche n'est pas annulée");
    const statut = a?.statutAvant && !/^annul/i.test(a.statutAvant) ? a.statutAvant : 'À traiter';
    delete donnees.annulation;
    donnees.statut = statut;
    await executer('UPDATE assistant_dossiers SET statut = $2, donnees = $3, updated_at = now() WHERE code = $1', [d.code, statut, JSON.stringify(donnees)]);
    await consigner(identiteDeRequete(req), 'assistant_retablissement', d.code, { statut });
    res.json({ ok: true, message: `Fiche ${d.code} rétablie (${statut})` });
  })
);

/**
 * Même action sur plusieurs dossiers à la fois : archiver (« Clos »), rouvrir, annuler ou rétablir.
 * Tout passe ou rien ne passe ; chaque dossier garde son statut d'avant pour pouvoir revenir en arrière.
 */
assistantRouter.post(
  '/dossiers/lot',
  traiter(async (req, res) => {
    const parsed = z
      .object({
        codes: z.array(z.string().min(1).max(40)).min(1).max(3000),
        action: z.enum(['clore', 'rouvrir', 'annuler', 'retablir']),
        motif: z.string().trim().max(300).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const { codes, action, motif } = parsed.data;
    const { faits, ignores } = await appliquerLot([...new Set(codes)], action, req.session!.nom, motif ?? '');
    await consigner(identiteDeRequete(req), `assistant_lot_${action}`, `${faits.length} dossiers`, { motif: motif ?? '', codes: faits });
    const verbe = { clore: 'archivé', rouvrir: 'rouvert', annuler: 'annulé', retablir: 'rétabli' }[action];
    res.json({
      ok: true,
      faits,
      ignores,
      message: `${faits.length} dossier${faits.length > 1 ? 's' : ''} ${verbe}${faits.length > 1 ? 's' : ''}` + (ignores.length ? ` (${ignores.length} déjà dans cet état)` : ''),
    });
  })
);

/** Retire des mails et des résumés les restes de l'interface d'Outlook (icônes, initiales, en-tête). */
assistantRouter.post(
  '/maintenance/nettoyer-outlook',
  traiter(async (req, res) => {
    const parasite = '[\uE000-\uF8FF]';
    const bilan = await transaction(async (client) => {
      const mails = await requete<{ _id: string; objet: string; corps: string }>(
        `SELECT m.id, m.objet, m.corps FROM assistant_mails m JOIN assistant_dossiers d ON d.code = m.dossier_code
          WHERE m.corps ~ $1`,
        [parasite],
        client
      );
      let corps = 0;
      for (const m of mails) {
        const net = nettoyerTexteOutlook(m.corps, m.objet);
        if (net !== m.corps) {
          await executer('UPDATE assistant_mails SET corps = $2 WHERE id = $1', [m._id, net], client);
          corps++;
        }
      }
      const dossiers = await requete<LigneDossier>(
        `SELECT * FROM assistant_dossiers WHERE donnees->>'niveau' = 'brut' OR donnees->>'resume' ~ $1`,
        [parasite],
        client
      );
      let resumes = 0;
      for (const d of dossiers) {
        const donnees = { ...d.donnees } as Record<string, unknown>;
        let resume = typeof donnees.resume === 'string' ? donnees.resume : '';
        if (donnees.niveau === 'brut') {
          // Résumé refait depuis le dernier mail du dossier, une fois nettoyé.
          const dernier = await requeteUne<{ objet: string; corps: string }>(
            'SELECT objet, corps FROM assistant_mails WHERE dossier_code = $1 ORDER BY date_envoi DESC NULLS LAST, numero DESC LIMIT 1',
            [d.code],
            client
          );
          if (dernier) resume = resumeDe(dernier.corps, dernier.objet) || resume;
        }
        resume = resumeDe(resume, String(donnees.titre ?? ''));
        if (resume !== donnees.resume) {
          donnees.resume = resume;
          await executer('UPDATE assistant_dossiers SET donnees = $2, updated_at = now() WHERE code = $1', [d.code, JSON.stringify(donnees)], client);
          resumes++;
        }
      }
      return { corps, resumes };
    });
    await consigner(identiteDeRequete(req), 'assistant_maintenance', 'nettoyage Outlook', bilan);
    res.json({ ok: true, message: `${bilan.corps} mail(s) et ${bilan.resumes} résumé(s) nettoyés`, ...bilan });
  })
);

/**
 * Texte complet d'un mail relu dans Outlook : remplace un corps tronqué (même objet, même jour),
 * puis refait le résumé du dossier s'il est encore « brut ».
 */
assistantRouter.post(
  '/outlook/corps',
  traiter(async (req, res) => {
    const parsed = z.object({ objet: z.string().max(1000), date: z.string().max(40), corps: z.string().max(60_000) }).safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const { objet, date, corps } = parsed.data;
    const jour = date.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(jour)) return invalide(res, 'Date invalide');
    const net = nettoyerTexteOutlook(corps.slice(0, 20_000), objet);
    const mails = await requete<{ _id: string; corps: string; dossierCode: string }>(
      `SELECT id, corps, dossier_code FROM assistant_mails WHERE objet = $1 AND to_char(date_envoi AT TIME ZONE 'Europe/Paris', 'YYYY-MM-DD') = $2`,
      [objet, jour]
    );
    let maj = 0;
    for (const m of mails) {
      if (net.length <= m.corps.length) continue;
      await executer('UPDATE assistant_mails SET corps = $2 WHERE id = $1', [m._id, net]);
      maj++;
      const d = await requeteUne<LigneDossier>('SELECT * FROM assistant_dossiers WHERE code = $1', [m.dossierCode]);
      if (d && d.donnees.niveau === 'brut') {
        const donnees = { ...d.donnees, resume: resumeDe(net, objet) };
        await executer('UPDATE assistant_dossiers SET donnees = $2, updated_at = now() WHERE code = $1', [d.code, JSON.stringify(donnees)]);
      }
    }
    res.json({ ok: true, trouves: mails.length, maj });
  })
);

// --- Réglages de la messagerie de l'assistant -------------------------------------------------------

const schemaConfiguration = z.object({
  adresse: z.string().trim().email().max(200),
  motDePasse: z.string().max(200).optional(),
  minutes: z.number().int().min(0).max(1440),
  adressesService: z.string().max(2000).optional().default(''),
});

/**
 * Enregistre les réglages saisis à l'écran, après un essai de connexion. Le mot de passe n'est jamais
 * renvoyé ; laissé vide, l'ancien est conservé.
 */
assistantRouter.put(
  '/configuration',
  traiter(async (req, res) => {
    const parsed = schemaConfiguration.safeParse(req.body);
    if (!parsed.success) return invalide(res, 'Adresse ou fréquence invalide');
    const { adresse, minutes } = parsed.data;
    const motDePasse = (parsed.data.motDePasse ?? '').replace(/\s+/g, '');
    const actuelle = await lireConfiguration();
    const memeAdresse = actuelle.origine === 'ecran' && actuelle.adresse === adresse.toLowerCase();
    const pourEssai = motDePasse || (memeAdresse ? await motDePasseEnregistre() : '');
    if (!pourEssai) return invalide(res, 'Indiquez le mot de passe');
    try {
      await testerConnexion({ adresse, motDePasse: pourEssai });
    } catch (e) {
      if (e instanceof ConnexionImpossible) return void res.json({ ok: false, message: e.message });
      throw e;
    }
    const adressesService = listeAdresses(parsed.data.adressesService);
    await enregistrerConfiguration({ adresse, motDePasse: motDePasse || undefined, minutes, adressesService }, req.session!.nom);
    await consigner(identiteDeRequete(req), 'assistant_configuration', 'messagerie', { minutes, adressesService: adressesService.length });
    res.json({ ok: true, message: 'Connexion réussie, réglages enregistrés' });
  })
);

assistantRouter.delete(
  '/configuration',
  traiter(async (req, res) => {
    await supprimerConfiguration();
    await consigner(identiteDeRequete(req), 'assistant_configuration', 'messagerie', { supprimee: true });
    res.json({ ok: true, message: 'Réglages supprimés' });
  })
);

/** Pièce jointe copiée par la mise à jour automatique. */
assistantRouter.get(
  '/fichiers/:id',
  traiter(async (req, res) => {
    const f = await requeteUne<{ cleStockage: string; typeMime: string; nomOrigine: string }>(
      "SELECT * FROM fichiers WHERE id = $1 AND module = 'assistant'",
      [req.params.id]
    );
    if (!f) return void res.status(404).json({ ok: false, message: 'Fichier introuvable' });
    if (!stockageActif()) return void res.status(503).json({ ok: false, message: 'Stockage des fichiers non configuré' });
    const flux = await lireObjet(f.cleStockage);
    res.setHeader('Content-Type', f.typeMime);
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(f.nomOrigine)}`);
    await new Promise<void>((ok, ko) => flux.on('error', ko).on('end', () => ok()).pipe(res));
  })
);

// --- Suppression de mails du registre ---------------------------------------------------------------

/**
 * Supprime des mails du registre. Leur empreinte est gardée : transférés à nouveau, ils ne reviennent
 * pas. Les pièces jointes copiées sont effacées ; un dossier ouvert automatiquement qui n'a plus aucun
 * mail (et aucune tâche au rétroplanning) est supprimé avec eux.
 */
assistantRouter.post(
  '/mails/supprimer',
  traiter(async (req, res) => {
    const parsed = z.object({ ids: z.array(z.string().min(1).max(60)).min(1).max(500) }).safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const fichiersAEffacer: string[] = [];
    const bilan = await transaction(async (client) => {
      const mails = await requete<{
        _id: string;
        numero: number;
        objet: string;
        dossierCode: string;
        empreinte: string | null;
        piecesJointes: { fichierId?: string }[];
      }>('SELECT id, numero, objet, dossier_code, empreinte, pieces_jointes FROM assistant_mails WHERE id = ANY($1) FOR UPDATE', [parsed.data.ids], client);
      const parDossier = new Map<string, { numeros: number[]; fichiers: string[] }>();
      for (const m of mails) {
        const f = (m.piecesJointes ?? []).map((p) => p.fichierId).filter((x): x is string => !!x);
        fichiersAEffacer.push(...f);
        const e = parDossier.get(m.dossierCode) ?? { numeros: [], fichiers: [] };
        e.numeros.push(m.numero);
        e.fichiers.push(...f);
        parDossier.set(m.dossierCode, e);
        if (m.empreinte) {
          await executer(
            'INSERT INTO assistant_mails_supprimes (empreinte, objet, par) VALUES ($1, $2, $3) ON CONFLICT (empreinte) DO NOTHING',
            [m.empreinte, m.objet.slice(0, 300), req.session!.nom],
            client
          );
        }
      }
      await executer('DELETE FROM assistant_mails WHERE id = ANY($1)', [mails.map((m) => m._id)], client);
      const dossiersSupprimes: string[] = [];
      for (const [code, { numeros, fichiers }] of parDossier) {
        const d = await requeteUne<LigneDossier & { source: string }>('SELECT * FROM assistant_dossiers WHERE code = $1 FOR UPDATE', [code], client);
        if (!d) continue;
        const donnees = { ...d.donnees } as Record<string, unknown>;
        const restants = (Array.isArray(donnees.mails) ? (donnees.mails as number[]) : []).filter((n) => !numeros.includes(n));
        donnees.mails = restants;
        if (Array.isArray(donnees.pieces_jointes)) {
          donnees.pieces_jointes = (donnees.pieces_jointes as { fichierId?: string }[]).filter((p) => !p.fichierId || !fichiers.includes(p.fichierId));
        }
        if (d.source === 'releve' && restants.length === 0 && Object.keys(d.converties).length === 0) {
          await executer('DELETE FROM assistant_dossiers WHERE code = $1', [code], client);
          dossiersSupprimes.push(code);
        } else {
          await executer('UPDATE assistant_dossiers SET donnees = $2, updated_at = now() WHERE code = $1', [code, JSON.stringify(donnees)], client);
        }
      }
      return { mails: mails.length, dossiersSupprimes };
    });
    for (const id of fichiersAEffacer) await supprimerFichier(id).catch(() => undefined);
    await consigner(identiteDeRequete(req), 'assistant_mails_supprimes', `${bilan.mails} mail(s)`, bilan);
    const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;
    res.json({
      ok: true,
      message:
        `${pluriel(bilan.mails, 'mail')} supprimé${bilan.mails > 1 ? 's' : ''}` +
        (bilan.dossiersSupprimes.length ? `, ${pluriel(bilan.dossiersSupprimes.length, 'dossier')} vide${bilan.dossiersSupprimes.length > 1 ? 's' : ''} retiré${bilan.dossiersSupprimes.length > 1 ? 's' : ''}` : ''),
      ...bilan,
    });
  })
);

// --- Analyse complète ------------------------------------------------------------------------------

/** Enregistre la clé du service d'analyse (essayée d'abord), ou la retire. */
assistantRouter.put(
  '/configuration/analyse',
  traiter(async (req, res) => {
    const parsed = z
      .object({ cle: z.string().trim().max(300).nullable(), modele: z.string().trim().max(100).optional().default('') })
      .safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const { cle, modele } = parsed.data;
    if (cle) {
      try {
        await testerCleAnalyse(cle, modele);
      } catch (e) {
        if (e instanceof AnalyseImpossible) return void res.json({ ok: false, message: e.message });
        throw e;
      }
    }
    await enregistrerCleAnalyse(cle || null, modele, req.session!.nom);
    await consigner(identiteDeRequete(req), 'assistant_configuration', 'analyse', { active: !!cle });
    res.json({ ok: true, message: cle ? 'Clé acceptée : analyse complète activée' : 'Analyse complète désactivée' });
  })
);

/** Analyse (ou réanalyse) un dossier. */
assistantRouter.post(
  '/dossiers/:code/analyser',
  traiter(async (req, res) => {
    try {
      await analyserDossier(req.params.code);
    } catch (e) {
      if (e instanceof AnalyseImpossible) return void res.json({ ok: false, message: e.message });
      throw e;
    }
    await consigner(identiteDeRequete(req), 'assistant_analyse', req.params.code);
    res.json({ ok: true, message: 'Dossier analysé' });
  })
);

/** Applique à un dossier existant une analyse faite par la lecture détaillée (même format que le dépôt Outlook). */
assistantRouter.post(
  '/dossiers/:code/analyse-fournie',
  traiter(async (req, res) => {
    const parsed = schemaReponse.safeParse(req.body);
    if (!parsed.success) return invalide(res, `Analyse invalide : ${parsed.error.issues[0]?.path.join('.')} ${parsed.error.issues[0]?.message}`);
    if (!(await appliquerAnalyseFournie(req.params.code, parsed.data))) return void res.status(404).json({ ok: false, message: 'Dossier introuvable' });
    if (parsed.data.budget?.length) await actualiserPrestataires().catch(() => undefined);
    await consigner(identiteDeRequete(req), 'assistant_analyse', `${req.params.code} (lecture détaillée)`);
    res.json({ ok: true, message: 'Analyse appliquée' });
  })
);

/**
 * Ajoute ou complète les pièces jointes d'un dossier (reprise en masse : noms relevés dans les mails, puis liens
 * OneDrive une fois les fichiers rangés). Une pièce de même nom est mise à jour, jamais doublée.
 */
assistantRouter.post(
  '/dossiers/:code/pieces',
  traiter(async (req, res) => {
    const parsed = z
      .object({
        pieces: z
          .array(
            z.object({
              nom: z.string().trim().min(1).max(300),
              type: z.string().max(60).optional(),
              taille: z.string().max(40).optional(),
              emplacement: z.string().max(300).optional(),
              onedrive: z.string().url().max(1000).optional(),
            })
          )
          .min(1)
          .max(40),
      })
      .safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const d = await requeteUne<LigneDossier>('SELECT code, donnees FROM assistant_dossiers WHERE code = $1', [req.params.code]);
    if (!d) return void res.status(404).json({ ok: false, message: 'Dossier introuvable' });
    const donnees = { ...d.donnees } as Record<string, unknown>;
    const liste = (Array.isArray(donnees.pieces_jointes) ? donnees.pieces_jointes : []) as Record<string, unknown>[];
    let ajoutees = 0;
    for (const p of parsed.data.pieces) {
      const existante = liste.find((x) => String(x.nom ?? '').toLowerCase() === p.nom.toLowerCase());
      const valeurs = Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== ''));
      if (existante) Object.assign(existante, valeurs);
      else {
        liste.push(valeurs);
        ajoutees++;
      }
    }
    donnees.pieces_jointes = liste;
    await executer('UPDATE assistant_dossiers SET donnees = $2, updated_at = now() WHERE code = $1', [d.code, JSON.stringify(donnees)]);
    res.json({ ok: true, message: `${ajoutees} pièce(s) ajoutée(s)`, ajoutees });
  })
);

/** Analyse les dossiers ouverts automatiquement qui ne l'ont pas encore été (20 au plus par appel). */
assistantRouter.post(
  '/analyser-dossiers',
  traiter(async (req, res) => {
    const codes = await requete<{ code: string }>(
      "SELECT code FROM assistant_dossiers WHERE source = 'releve' AND NOT (donnees ? 'analyse') AND statut !~* '^(clos|annul)' ORDER BY code LIMIT 20"
    );
    let faits = 0;
    let erreur = '';
    for (const { code } of codes) {
      try {
        await analyserDossier(code);
        faits++;
      } catch (e) {
        erreur = (e as Error).message;
        if (/refusée|non activée|saturé/.test(erreur)) break;
      }
    }
    await consigner(identiteDeRequete(req), 'assistant_analyse', `${faits} dossier(s)`);
    const reste = await requeteUne<{ n: number }>(
      "SELECT count(*) AS n FROM assistant_dossiers WHERE source = 'releve' AND NOT (donnees ? 'analyse') AND statut !~* '^(clos|annul)'"
    );
    res.json({
      ok: faits > 0 || !erreur,
      message: `${faits} dossier(s) analysé(s)${reste?.n ? `, ${reste.n} restant(s)` : ''}${erreur ? `. ${erreur}` : ''}`,
    });
  })
);

// --- Liens avec l'accueil et la fiche projet --------------------------------------------------------

type DossierResume = { code: string; titre: string; statut: string; priorite: string; branche: string; evenementCode: string; donnees: Record<string, unknown>; corrections: { statut?: string } };
const prochaineDe = (d: DossierResume, jour: string) =>
  ((Array.isArray(d.donnees.echeances) ? d.donnees.echeances : []) as { date?: string; libelle?: string }[])
    .filter((e) => e.date && e.date.slice(0, 10) >= jour)
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))[0] ?? null;

/** Encart de l'accueil : courrier du service en un coup d'œil. */
assistantRouter.get(
  '/accueil',
  traiter(async (_req, res) => {
    const jour = aujourdhui();
    const dans7 = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
    const [etat, dossiers, recents, nouveaux] = await Promise.all([
      etatReleve(),
      requete<DossierResume>('SELECT code, titre, statut, priorite, branche, evenement_code, donnees, corrections FROM assistant_dossiers'),
      requete("SELECT date, sens, expediteur, objet, dossier_code FROM assistant_mails WHERE source = 'releve' ORDER BY date_envoi DESC NULLS LAST LIMIT 5"),
      requeteUne<{ n: number }>("SELECT count(*) AS n FROM assistant_mails WHERE source = 'releve' AND created_at > now() - interval '24 hours'"),
    ]);
    const statut = (d: DossierResume) => d.corrections?.statut ?? d.statut;
    const ouverts = dossiers.filter((d) => !/^clos|^annul|information/i.test(statut(d)));
    const echeances = dossiers
      .flatMap((d) =>
        ((Array.isArray(d.donnees.echeances) ? d.donnees.echeances : []) as { date?: string; libelle?: string }[])
          .filter((e) => e.date && e.date.slice(0, 10) >= jour && e.date.slice(0, 10) <= dans7)
          .map((e) => ({ date: e.date!.slice(0, 10), libelle: e.libelle ?? '', code: d.code, titre: d.titre }))
      )
      .filter((e) => ouverts.some((d) => d.code === e.code))
      .sort((a, b) => a.date.localeCompare(b.date));
    const dernier = (etat.derniers[0] ?? null) as { debut?: Date; erreur?: string } | null;
    res.json({
      configure: etat.configure,
      derniereMaj: dernier?.debut ?? null,
      erreur: dernier?.erreur ?? '',
      nouveauxMails: nouveaux?.n ?? 0,
      ouverts: ouverts.length,
      aTraiter: ouverts.filter((d) => /traiter/i.test(statut(d))).length,
      haute: ouverts.filter((d) => d.priorite === 'Haute').length,
      echeances: echeances.slice(0, 6),
      nombreEcheances: echeances.length,
      recents,
    });
  })
);

/** Dossiers et mails rattachés à un projet (par l'événement de l'assistant relié au projet). */
assistantRouter.get(
  '/projet/:id',
  traiter(async (req, res) => {
    const jour = aujourdhui();
    const dossiers = await requete<DossierResume & { nombreMails: number }>(
      `SELECT d.code, d.titre, d.statut, d.priorite, d.branche, d.evenement_code, d.donnees, d.corrections,
              (SELECT count(*) FROM assistant_mails m WHERE m.dossier_code = d.code) AS nombre_mails
         FROM assistant_dossiers d JOIN assistant_evenements e ON e.code = d.evenement_code
        WHERE e.projet_id = $1 ORDER BY d.code`,
      [req.params.id]
    );
    const mails = await requete(
      `SELECT m.date, m.sens, m.expediteur, m.objet, m.dossier_code FROM assistant_mails m
         JOIN assistant_dossiers d ON d.code = m.dossier_code JOIN assistant_evenements e ON e.code = d.evenement_code
        WHERE e.projet_id = $1 ORDER BY m.date DESC LIMIT 20`,
      [req.params.id]
    );
    res.json({
      dossiers: dossiers.map((d) => ({
        code: d.code,
        titre: d.titre,
        statut: d.corrections?.statut ?? d.statut,
        priorite: d.priorite,
        branche: d.branche,
        nombreMails: d.nombreMails,
        prochaine: prochaineDe(d, jour),
        vigilance: ((Array.isArray(d.donnees.vigilance) ? d.donnees.vigilance : []) as string[])[0] ?? null,
      })),
      mails,
    });
  })
);

// --- Rangement des pièces jointes dans OneDrive -----------------------------------------------------
//
// Le rangement lui-même se fait dans le navigateur du chef de service (Outlook Web → « Enregistrer sur
// OneDrive » → Mes fichiers → Assistant → dossier de l'événement), comme le faisait l'assistant de bureau.
// L'application fournit la liste de ce qui attend et note l'emplacement de chaque pièce rangée.

interface PieceEnBase {
  nom: string;
  type: string;
  taille: number;
  fichierId?: string;
  onedrive?: { chemin: string; lien?: string; le: string };
}

/** Pièces jointes des mails arrivés automatiquement, pas encore rangées dans OneDrive. */
assistantRouter.get(
  '/pieces/a-ranger',
  traiter(async (_req, res) => {
    const lignes = await requete<{
      _id: string; numero: number; date: string; expediteur: string; objet: string; dossierCode: string; piecesJointes: PieceEnBase[];
      titre: string | null; evenementCode: string | null; evenementNom: string | null; dossierOnedrive: string | null;
    }>(
      `SELECT m.id, m.numero, m.date, m.expediteur, m.objet, m.dossier_code, m.pieces_jointes,
              d.titre, d.evenement_code, e.nom AS evenement_nom, e.dossier_onedrive
         FROM assistant_mails m
         LEFT JOIN assistant_dossiers d ON d.code = m.dossier_code
         LEFT JOIN assistant_evenements e ON e.code = d.evenement_code
        WHERE m.source = 'releve' AND jsonb_array_length(m.pieces_jointes) > 0
        ORDER BY m.date`
    );
    const chemins = await cheminsDesDossiers();
    const pieces = lignes.flatMap((l) =>
      (l.piecesJointes ?? [])
        .filter((p) => !p.onedrive && !/\.(vcf|p7s)$|^winmail\.dat$/i.test(p.nom))
        .map((p) => ({
          mailId: l._id,
          date: l.date,
          expediteur: l.expediteur,
          objet: l.objet,
          nom: p.nom,
          taille: p.taille,
          dossier: l.dossierCode,
          titreDossier: l.titre ?? '',
          evenement: l.evenementCode ?? '',
          dossierOneDrive: cheminDuCode(chemins, l.dossierCode),
        }))
    );
    res.json({ racine: RACINE_ONEDRIVE, pieces });
  })
);

/** Note qu'une pièce jointe a été rangée dans OneDrive. */
assistantRouter.post(
  '/pieces/rangement',
  traiter(async (req, res) => {
    const parsed = z
      .object({
        mailId: z.string().min(1).max(60),
        nom: z.string().min(1).max(300),
        chemin: z.string().trim().min(1).max(500),
        lien: z.string().url().max(2000).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const { mailId, nom, chemin, lien } = parsed.data;
    const fait = await transaction(async (client) => {
      const m = await requeteUne<{ dossierCode: string; piecesJointes: PieceEnBase[] }>(
        'SELECT dossier_code, pieces_jointes FROM assistant_mails WHERE id = $1 FOR UPDATE',
        [mailId],
        client
      );
      if (!m) throw new ErreurMetier('Mail introuvable');
      const pj = (m.piecesJointes ?? []).find((p) => p.nom === nom);
      if (!pj) throw new ErreurMetier('Pièce jointe introuvable dans ce mail');
      pj.onedrive = { chemin, ...(lien ? { lien } : {}), le: new Date().toISOString() };
      await executer('UPDATE assistant_mails SET pieces_jointes = $2, updated_at = now() WHERE id = $1', [mailId, JSON.stringify(m.piecesJointes)], client);
      // Fiche du dossier : l'emplacement affiché devient OneDrive.
      const d = await requeteUne<{ donnees: Record<string, unknown> }>('SELECT donnees FROM assistant_dossiers WHERE code = $1 FOR UPDATE', [m.dossierCode], client);
      if (d && Array.isArray(d.donnees.pieces_jointes)) {
        const liste = d.donnees.pieces_jointes as Record<string, unknown>[];
        const cible = liste.find((p) => p.nom === nom && (!pj.fichierId || p.fichierId === pj.fichierId) && !p.onedrive) ?? liste.find((p) => p.nom === nom);
        if (cible) {
          cible.emplacement = `OneDrive › ${chemin.replace(/\//g, ' › ')}`;
          cible.onedrive = lien ?? true;
          await executer('UPDATE assistant_dossiers SET donnees = $2, updated_at = now() WHERE code = $1', [m.dossierCode, JSON.stringify(d.donnees)], client);
        }
      }
      return true;
    });
    if (fait) await consigner(identiteDeRequete(req), 'assistant_piece_rangee', nom, { chemin });
    res.json({ ok: true, message: 'Pièce jointe notée comme rangée' });
  })
);

// --- Rangement en trois niveaux (00_Entrants, 01_Evenements, 02_Branches, 03_Non_classes, 99_Index) -------
//
// Quand un dossier change de classement (rattaché à un événement, autre branche, fin du « brut »), ses mails et
// ses pièces déjà rangés ne sont plus au bon endroit. L'application ne déplace rien elle-même : elle tient la
// liste, et la mise à jour demandée par le chef de service fait les déplacements dans Outlook et OneDrive.

/** Mails et pièces jointes à déplacer vers leur dossier de rangement. `limite` : nombre de lignes détaillées. */
assistantRouter.get(
  '/rangement/a-deplacer',
  traiter(async (req, res) => {
    const limite = Math.min(500, Math.max(0, Number(req.query.limite ?? 40) || 0));
    const reglages = await lireReglagesOutlook();
    const chemins = await cheminsDesDossiers();
    const lignes = await requete<{
      _id: string; numero: number; date: string; expediteur: string; objet: string; dossierCode: string;
      rangementOutlook: string | null; piecesJointes: PieceEnBase[] | null;
    }>('SELECT id, numero, date, expediteur, objet, dossier_code, rangement_outlook, pieces_jointes FROM assistant_mails ORDER BY date DESC, numero DESC');
    const mails = !reglages.deplacerVers
      ? []
      : lignes
          .map((m) => ({ ...m, cible: cheminOutlook(cheminDuCode(chemins, m.dossierCode), reglages) }))
          .filter((m) => m.rangementOutlook !== m.cible);
    const pieces = lignes.flatMap((m) =>
      (m.piecesJointes ?? [])
        .filter((p) => p.onedrive?.chemin)
        .map((p) => ({
          mailId: m._id,
          objet: m.objet,
          date: m.date,
          nom: p.nom,
          chemin: p.onedrive!.chemin,
          actuel: dossierDeLaPiece(p.onedrive!.chemin),
          cible: cheminDuCode(chemins, m.dossierCode),
        }))
        .filter((p) => p.actuel !== p.cible)
    );
    const parCible: Record<string, number> = {};
    for (const m of mails) parCible[m.cible] = (parCible[m.cible] ?? 0) + 1;
    res.json({
      dossierOutlook: reglages.deplacerVers,
      racineOneDrive: RACINE_ONEDRIVE,
      totaux: { mails: mails.length, inconnus: mails.filter((m) => m.rangementOutlook === null).length, pieces: pieces.length },
      parCible,
      mails: mails.slice(0, limite).map((m) => ({
        id: m._id,
        numero: m.numero,
        date: m.date,
        expediteur: m.expediteur,
        objet: m.objet,
        dossier: m.dossierCode,
        actuel: m.rangementOutlook,
        cible: m.cible,
      })),
      pieces: pieces.slice(0, limite),
    });
  })
);

/**
 * Emplacement Outlook constaté après déplacement (`outlook`), ou `null` quand le mail n'a pas été retrouvé ou
 * pas déplacé : il reste alors dans la liste des déplacements à faire. Les pièces se notent par /pieces/rangement.
 */
assistantRouter.post(
  '/rangement/deplace',
  traiter(async (req, res) => {
    const parsed = z
      .object({ mails: z.array(z.object({ id: z.string().min(1).max(60), outlook: z.string().trim().min(1).max(300).nullable() })).min(1).max(500) })
      .safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const { mails } = parsed.data;
    const n = await executer(
      `UPDATE assistant_mails m SET rangement_outlook = v.o, updated_at = now()
         FROM (SELECT unnest($1::text[]) AS id, unnest($2::text[]) AS o) v WHERE m.id = v.id`,
      [mails.map((m) => m.id), mails.map((m) => m.outlook)]
    );
    const deplaces = mails.filter((m) => m.outlook).length;
    await consigner(identiteDeRequete(req), 'assistant_rangement', `${deplaces} mail(s) rangé(s)`, { notes: n });
    res.json({ ok: true, message: `${n} emplacement(s) noté(s)` });
  })
);

/** Arborescence de rangement, pour l'écran : chemins par branche, dernière copie de l'index. */
assistantRouter.get(
  '/rangement',
  traiter(async (_req, res) => {
    const reglages = await lireReglagesOutlook();
    res.json({
      niveaux: NIVEAUX,
      racineOneDrive: RACINE_ONEDRIVE,
      dossierOutlook: reglages.deplacerVers,
      branches: BRANCHES.map((b) => ({ branche: b, chemin: cheminRangement({ branche: b }) })),
      index: await dernierIndexDepose(),
    });
  })
);

/** Copie de l'index pour 99_Index : donnees.json et registre_mails.csv, au format de l'assistant d'origine. */
assistantRouter.get(
  '/index-export/donnees.json',
  traiter(async (_req, res) => {
    res.setHeader('Content-Disposition', `attachment; filename="${FICHIERS_INDEX.donnees}"`);
    res.json(await indexJson());
  })
);
assistantRouter.get(
  '/index-export/registre_mails.csv',
  traiter(async (_req, res) => {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${FICHIERS_INDEX.registre}"`);
    res.send(await registreCsv());
  })
);
/** La lecture note qu'elle a déposé la copie de l'index dans OneDrive. */
assistantRouter.post(
  '/index-export/depose',
  traiter(async (req, res) => {
    const parsed = z.object({ chemin: z.string().trim().min(1).max(500) }).safeParse(req.body);
    if (!parsed.success) return invalide(res);
    await noterIndexDepose(parsed.data.chemin, req.session!.nom);
    res.json({ ok: true, message: 'Copie de l’index notée' });
  })
);

// --- Lecture du sas (00_Entrants) ----------------------------------------------------------------------

/** Dossiers bruts à lire, par ordre de priorité, avec leurs mails. `limite` : dossiers détaillés (10 par défaut). */
assistantRouter.get(
  '/sas',
  traiter(async (req, res) => {
    const limite = Math.min(100, Math.max(0, Number(req.query.limite ?? 10) || 0));
    const priorite = Number(req.query.priorite ?? 0);
    const file = await fileDuSas();
    const totaux = { 1: 0, 2: 0, 3: 0, 4: 0 } as Record<PrioriteSas, number>;
    for (const d of file) totaux[d.priorite]++;
    const reglages = await lireReglagesOutlook();
    res.json({
      total: file.length,
      totaux,
      libelles: LIBELLES_PRIORITE,
      dossierOutlookSas: cheminOutlook(NIVEAUX.entrants, reglages),
      dossiers: file.filter((d) => !priorite || d.priorite === priorite).slice(0, limite),
    });
  })
);

/**
 * Sort du sas, sans relecture, des dossiers que le cycle de vie propose d'archiver ou d'éliminer (priorité 4),
 * ou ceux désignés par `codes`. Ils passent « analysé » et rejoignent leur rangement à la mise à jour suivante.
 */
assistantRouter.post(
  '/sas/sans-lecture',
  traiter(async (req, res) => {
    const parsed = z.object({ codes: z.array(z.string().min(1).max(30)).max(2000).optional() }).safeParse(req.body ?? {});
    if (!parsed.success) return invalide(res);
    const file = await fileDuSas();
    const codes = parsed.data.codes ?? file.filter((d) => d.priorite === 4).map((d) => d.code);
    let sortis = 0;
    for (const code of codes) if (await marquerAnalyse(code, 'tri du sas, sans relecture', 'manuel')) sortis++;
    await consigner(identiteDeRequete(req), 'assistant_sas_sans_lecture', `${sortis} dossier(s)`, { codes });
    res.json({ ok: true, message: `${sortis} dossier(s) sorti(s) du sas sans relecture`, sortis });
  })
);

/** Nom du dossier OneDrive d'un événement (sous Mes fichiers → Assistant). */
assistantRouter.put(
  '/evenements/:code/onedrive',
  traiter(async (req, res) => {
    const parsed = z.object({ dossier: z.string().trim().max(120) }).safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const n = await executer('UPDATE assistant_evenements SET dossier_onedrive = $2, updated_at = now() WHERE code = $1', [req.params.code, parsed.data.dossier]);
    if (!n) return void res.status(404).json({ ok: false, message: 'Événement introuvable' });
    res.json({ ok: true, message: 'Dossier OneDrive enregistré' });
  })
);

// --- Lecture d'Outlook Web (méthode principale) ---------------------------------------------------

assistantRouter.get(
  '/outlook/contexte',
  traiter(async (_req, res) => {
    res.json(await contexteDepot());
  })
);

const schemaPieceDeposee = z.object({
  nom: z.string().min(1).max(300),
  type: z.string().max(120).optional(),
  taille: z.number().int().min(0).optional(),
  onedrive: z.object({ chemin: z.string().min(1).max(500), lien: z.string().url().max(2000).optional() }).optional(),
});
const schemaConversation = z.object({
  consigne: z.string().max(2000).optional(),
  mails: z
    .array(
      z.object({
        expediteurNom: z.string().min(1).max(200),
        expediteurAdresse: z.string().max(200).optional(),
        destinataires: z.string().max(2000).optional(),
        date: z.string().min(10).max(40),
        objet: z.string().max(500),
        corps: z.string().max(40_000),
        sens: z.enum(['reçu', 'envoyé']),
        piecesJointes: z.array(schemaPieceDeposee).max(30).optional(),
      })
    )
    .min(1)
    .max(40),
  analyse: schemaReponse,
});

/** Dépose des conversations lues et comprises dans Outlook Web ; rien n'est remplacé. */
assistantRouter.post(
  '/outlook/depot',
  traiter(async (req, res) => {
    const parsed = z.object({ conversations: z.array(schemaConversation).min(1).max(50) }).safeParse(req.body);
    if (!parsed.success) return invalide(res, `Dépôt invalide : ${parsed.error.issues[0]?.path.join('.')} ${parsed.error.issues[0]?.message}`);
    // Chaque résultat donne la destination de la conversation : dossierOutlook (où la déplacer) et dossierOnedrive.
    const resultats: { objet: string; dossier: string | null; chemin: string; dossierOutlook: string; dossierOnedrive: string; nouveaux: number; doublons: number }[] = [];
    for (const c of parsed.data.conversations) {
      const r = await deposerConversation(c, req.session!.nom);
      resultats.push({
        objet: c.mails[c.mails.length - 1].objet,
        dossier: r.dossier,
        chemin: r.chemin,
        dossierOutlook: r.dossierOutlook,
        dossierOnedrive: r.dossierOnedrive,
        nouveaux: r.bilan.nouveaux,
        doublons: r.bilan.doublons,
      });
    }
    const nouveaux = resultats.reduce((n, r) => n + r.nouveaux, 0);
    const annuaire = await actualiserPrestataires().catch(() => ({ crees: 0, completes: 0 }));
    await consigner(identiteDeRequete(req), 'assistant_releve', `${nouveaux} mail(s) lus dans Outlook`, { conversations: resultats.length });
    res.json({ ok: true, message: `${nouveaux} mail(s) ajouté(s) au registre`, resultats, annuaire });
  })
);

/** Reprise en masse : conversations déposées sans analyse, classées par les règles (niveau « brut »). */
assistantRouter.post(
  '/outlook/depot-brut',
  traiter(async (req, res) => {
    const schema = z.object({
      conversations: z
        .array(
          z.object({
            objet: z.string().max(1000),
            expediteurNom: z.string().max(300),
            expediteurAdresse: z.string().max(300).optional(),
            destinataires: z.string().max(4000).optional(),
            date: z.string().max(60),
            corps: z.string().max(60_000),
            sens: z.enum(['reçu', 'envoyé']).optional(),
          })
        )
        .min(1)
        .max(20),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return invalide(res, `Dépôt invalide : ${parsed.error.issues[0]?.path.join('.')} ${parsed.error.issues[0]?.message}`);
    const r = await deposerBrut(parsed.data.conversations);
    await consigner(identiteDeRequete(req), 'assistant_releve', `${r.bilan.nouveaux} mail(s) repris en masse`, { conversations: r.resultats.length });
    res.json({ ok: true, ...r });
  })
);

const dateDuJour = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Date invalide');

/** Réglages de la lecture d'Outlook (dossier de rangement, rattrapage) et demande en cours. */
assistantRouter.get(
  '/outlook/reglages',
  traiter(async (_req, res) => {
    const passages = await requete("SELECT * FROM assistant_releves WHERE par LIKE '%lecture Outlook%' ORDER BY debut DESC LIMIT 12");
    res.json({ reglages: await lireReglagesOutlook(), passages });
  })
);

assistantRouter.put(
  '/outlook/reglages',
  traiter(async (req, res) => {
    const parsed = z
      .object({
        deplacerVers: z.string().max(120).optional(),
        sousDossiers: z.boolean().optional(),
        automatique: z.boolean().optional(),
        pageTache: z.union([z.literal(''), z.string().url().max(300).refine((u) => u.startsWith('https://claude.ai/'), 'Adresse claude.ai attendue')]).optional(),
        rattrapageDepuis: z.union([z.literal(''), dateDuJour]).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const r = await modifierReglagesOutlook(parsed.data, req.session!.nom);
    await consigner(identiteDeRequete(req), 'assistant_configuration', 'outlook', parsed.data);
    res.json({ ok: true, message: 'Réglages enregistrés', reglages: r });
  })
);

/** Bouton « Mettre à jour maintenant » : la lecture d'Outlook démarre tout de suite. */
assistantRouter.post(
  '/outlook/demande',
  traiter(async (req, res) => {
    try {
      const r = await lancerMaintenant(req.session!.nom);
      await consigner(identiteDeRequete(req), 'assistant_releve', 'mise à jour lancée');
      res.json(
        lancementImmediatConfigure()
          ? { ok: true, message: 'Mise à jour lancée : la lecture d’Outlook démarre maintenant', reglages: r }
          : { ok: true, message: 'Demande enregistrée : dites « mets à jour l’assistant » pour la lancer', reglages: r }
      );
    } catch (e) {
      if (!(e instanceof LancementImpossible)) throw e;
      res.status(409).json({ ok: false, message: e.message });
    }
  })
);

/** Avancement de la mise à jour, noté par la lecture d'Outlook à chaque étape et affiché dans l'onglet. */
assistantRouter.post(
  '/outlook/progression',
  traiter(async (req, res) => {
    const parsed = z
      .object({
        etape: z.enum(['en attente', 'démarrage', 'lecture', 'terminé', 'erreur']),
        texte: z.string().trim().min(1).max(400),
        fait: z.number().int().min(0).max(10_000).optional(),
        total: z.number().int().min(0).max(10_000).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const r = await noterProgression(parsed.data, req.session!.nom);
    res.json({ ok: true, progression: r.progression, active: miseAJourActive(r) });
  })
);

/** Annule la demande en cours. */
assistantRouter.delete(
  '/outlook/demande',
  traiter(async (req, res) => {
    const r = await annulerDemande(req.session!.nom);
    await consigner(identiteDeRequete(req), 'assistant_releve', 'demande annulée');
    res.json({ ok: true, message: 'Demande annulée', reglages: r });
  })
);

/** Bilan d'un passage de lecture d'Outlook (envoyé par la lecture elle-même). */
assistantRouter.post(
  '/outlook/passage',
  traiter(async (req, res) => {
    const n = z.number().int().min(0).max(100_000);
    const parsed = z
      .object({
        examinees: n,
        deposees: n,
        dossiersCrees: n.optional().default(0),
        pieces: n.optional().default(0),
        deplaces: n.optional().default(0),
        ignores: n.optional().default(0),
        debut: z.string().max(40).optional(),
        rattrapageAtteint: dateDuJour.nullable().optional(),
        rattrapageTermine: z.boolean().optional(),
        remarque: z.string().max(1000).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return invalide(res);
    await enregistrerPassage(parsed.data, req.session!.nom);
    res.json({ ok: true, message: 'Passage enregistré' });
  })
);

/** Recalcule l'annuaire à partir des documents financiers des dossiers (sans rien retirer). */
assistantRouter.post(
  '/prestataires/actualiser',
  traiter(async (req, res) => {
    const r = await actualiserPrestataires();
    await consigner(identiteDeRequete(req), 'assistant_prestataires', 'annuaire actualisé', r);
    res.json({ ok: true, message: `Annuaire actualisé : ${r.crees} prestataire(s) ajouté(s), ${r.completes} complété(s)`, ...r });
  })
);
