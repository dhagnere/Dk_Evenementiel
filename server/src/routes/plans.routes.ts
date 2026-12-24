import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { executer, pool, requete, requeteUne, transaction, type Executant } from '../db.js';
import { peut, requireAuth, requireModule } from '../middleware/auth.js';
import { consigner, identiteDeRequete } from '../lib/journal.js';
import { cleDeLigne, conditionLienSerie, lignesSerie, resumeSerie } from '../lib/liaisons.js';

/** Plan de terrain d'un événement du calendrier (éditeur : client/public/plan-evenement). */
export const plansRouter = Router();

plansRouter.use(requireAuth);

const lecture = (req: Request, res: Response, next: NextFunction) => {
  if (peut(req.session, 'calendrier', 'lecture') || peut(req.session, 'projets', 'lecture')) return next();
  res.status(403).json({ ok: false, message: 'Action non autorisée avec vos droits' });
};
const contribution = requireModule('projets', 'contribution');

const traiter = (f: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => {
  f(req, res).catch(next);
};

const nombre = z.number().finite();
const schemaElements = z.array(z.object({ id: nombre, t: z.string().max(20) }).passthrough()).max(20_000);
const schemaDocument = z.object({
  pas: z.union([z.literal(1), z.literal(2)]),
  items: schemaElements,
  base: z.enum(['photo', 'clair', 'ign']),
  fade: z.number().min(0).max(100),
  noms: z.boolean(),
  /** Noms de bâtiments et de monuments affichés dans la vue 3D. */
  reperes: z.array(z.object({ x: nombre, y: nombre, h: nombre, n: z.string().max(120), k: z.string().max(80) })).max(300).optional(),
  /** Matériel posé dans les bâtiments : clé du bâtiment (voir interieurs.routes.ts), puis niveau. */
  interieurs: z
    .record(z.string().max(40), z.object({ nom: z.string().max(120), niveaux: z.record(z.string().max(12), z.object({ nom: z.string().max(40), items: schemaElements })) }))
    .optional(),
  /** Centre de la carte, en Lambert 93. */
  site: z.object({ x: nombre, y: nombre }),
});

interface Plan {
  _id: string;
  document: object;
  revision: number;
  auteurNom: string;
  updatedAt: Date;
}

/** L'événement demandé et son plan ; répond 404 et renvoie null si l'événement n'existe pas. */
async function charger(req: Request, res: Response, executant: Executant = pool) {
  const lignes = await lignesSerie(req.params.id, executant);
  const serie = await resumeSerie(req.params.id, executant);
  if (!serie) {
    res.status(404).json({ ok: false, message: 'Événement introuvable dans le calendrier' });
    return null;
  }
  const ids = lignes.map((l) => l._id);
  const lien = conditionLienSerie(serie, ids);
  const plan = await requeteUne<Plan>(`SELECT * FROM evenement_plans WHERE ${lien.texte} ORDER BY updated_at DESC LIMIT 1`, lien.params, executant);
  return { serie, lignes, ids, plan };
}

const versionsDe = (planId: string) =>
  requete<{ _id: string; libelle: string; auteurNom: string; createdAt: Date }>(
    'SELECT id, libelle, auteur_nom, created_at FROM evenement_plan_versions WHERE plan_id = $1 ORDER BY created_at DESC',
    [planId]
  );

plansRouter.get(
  '/evenement/:id',
  lecture,
  traiter(async (req, res) => {
    const e = await charger(req, res);
    if (!e) return;
    // Jauge et réservation de matériel viennent du projet de l'événement, pour les comptes qui voient les projets.
    let projet = null;
    if (peut(req.session, 'projets', 'lecture')) {
      const lien = conditionLienSerie(e.serie, e.ids);
      const p = await requeteUne<{ _id: string; jauge: number | null }>(`SELECT id, jauge FROM projets WHERE ${lien.texte} ORDER BY created_at LIMIT 1`, lien.params);
      projet = p && {
        ...p,
        materiel: await requete(
          'SELECT a.code, m.quantite FROM projet_materiel m JOIN materiel_articles a ON a.id = m.article_id WHERE m.projet_id = $1 AND a.code IS NOT NULL',
          [p._id]
        ),
      };
    }
    const place = e.lignes.find((l) => l.latitude !== null && l.longitude !== null);
    res.json({
      evenement: { _id: e.serie._id, nom: e.serie.nom, dateDeDebut: e.serie.dateDeDebut, dateDeFin: e.serie.dateDeFin, lieu: e.serie.lieu },
      point: place ? { lat: place.latitude, lon: place.longitude } : null,
      plan: e.plan && { document: e.plan.document, revision: e.plan.revision, auteurNom: e.plan.auteurNom, updatedAt: e.plan.updatedAt },
      versions: e.plan ? await versionsDe(e.plan._id) : [],
      projet,
    });
  })
);

/** Enregistre le plan courant. « revision » est celle que l'éditeur a lue (0 : aucun plan encore). */
plansRouter.put(
  '/evenement/:id',
  contribution,
  traiter(async (req, res) => {
    const parsed = z.object({ revision: z.number().int().min(0), document: schemaDocument }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: 'Plan invalide' });
      return;
    }
    const auteur = req.session!.nom;
    const resultat = await transaction(async (client) => {
      // Un seul enregistrement à la fois par nom d'événement : deux créations simultanées feraient deux plans.
      const ligne = await requeteUne<{ nom: string }>('SELECT nom FROM evenements WHERE id = $1', [req.params.id], client);
      if (ligne) await executer('SELECT pg_advisory_xact_lock(hashtext($1))', [`plan:${ligne.nom}`], client);
      const e = await charger(req, res, client);
      if (!e) return null;
      if ((e.plan?.revision ?? 0) !== parsed.data.revision) return { conflit: e.plan?.auteurNom ?? '' };
      const document = JSON.stringify(parsed.data.document);
      if (e.plan) {
        await executer('UPDATE evenement_plans SET document = $2, revision = revision + 1, auteur_nom = $3 WHERE id = $1', [e.plan._id, document, auteur], client);
        return { revision: e.plan.revision + 1, cree: null };
      }
      const cle = cleDeLigne(e.lignes[0]);
      await executer(
        `INSERT INTO evenement_plans (evenement_id, evenement_nom, evenement_debut, evenement_fin, document, auteur_nom) VALUES ($1, $2, $3, $4, $5, $6)`,
        [cle.evenementId, cle.evenementNom, cle.evenementDebut, cle.evenementFin, document, auteur],
        client
      );
      return { revision: 1, cree: e.serie.nom };
    });
    if (!resultat) return;
    if ('conflit' in resultat) {
      const par = resultat.conflit && resultat.conflit !== auteur ? ` par ${resultat.conflit}` : ' dans une autre fenêtre';
      res.status(409).json({ ok: false, message: `Ce plan a été modifié${par}. Fermez-le puis rouvrez-le avant de continuer.` });
      return;
    }
    if (resultat.cree) await consigner(identiteDeRequete(req), 'plan_evenement_creation', resultat.cree);
    res.json({ ok: true, revision: resultat.revision });
  })
);

/** Fige une version du plan, par exemple à chaque réunion jalon. */
plansRouter.post(
  '/evenement/:id/versions',
  contribution,
  traiter(async (req, res) => {
    const parsed = z.object({ libelle: z.string().trim().min(1).max(200), document: schemaDocument }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: 'Version invalide' });
      return;
    }
    const e = await charger(req, res);
    if (!e) return;
    if (!e.plan) {
      res.status(409).json({ ok: false, message: "Enregistrez d'abord le plan" });
      return;
    }
    await executer('INSERT INTO evenement_plan_versions (plan_id, libelle, document, auteur_nom) VALUES ($1, $2, $3, $4)', [
      e.plan._id,
      parsed.data.libelle,
      JSON.stringify(parsed.data.document),
      req.session!.nom,
    ]);
    await consigner(identiteDeRequete(req), 'plan_evenement_version', e.serie.nom, { version: parsed.data.libelle });
    res.json({ ok: true, versions: await versionsDe(e.plan._id) });
  })
);

plansRouter.get(
  '/evenement/:id/versions/:versionId',
  lecture,
  traiter(async (req, res) => {
    const e = await charger(req, res);
    if (!e) return;
    const version =
      e.plan &&
      (await requeteUne<{ document: object }>('SELECT document FROM evenement_plan_versions WHERE id = $1 AND plan_id = $2', [req.params.versionId, e.plan._id]));
    if (!version) {
      res.status(404).json({ ok: false, message: 'Version introuvable' });
      return;
    }
    res.json({ document: version.document });
  })
);
