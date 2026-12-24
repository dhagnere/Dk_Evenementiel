import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { executer, requete, requeteUne } from '../db.js';
import { peut, requireAuth, requireModule } from '../middleware/auth.js';
import { consigner, identiteDeRequete } from '../lib/journal.js';

/** Intérieur des bâtiments, ouvert depuis la vue 3D (client/public/plan-evenement/interieur3d.js). */
export const interieursRouter = Router();

interieursRouter.use(requireAuth);

interface Lieu {
  cle: string;
  nom: string;
  mon?: string;
  point?: [number, number];
  niveaux: { nom: string }[];
}

// Plans repris des documents d'architecte (outils/interieurs/construire.py). Servis ici, et non avec les fichiers publics
// du client : ils ne regardent que les comptes de l'application.
const FICHIER = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'donnees', 'interieurs.json');
const LIEUX = new Map((JSON.parse(readFileSync(FICHIER, 'utf8')) as { lieux: Lieu[] }).lieux.map((l) => [l.cle, l]));

const nombre = z.number().finite().min(-2000).max(2000);
const point = z.tuple([nombre, nombre]);
const schemaInterieur = z.object({
  nom: z.string().trim().max(120),
  /** Emprise du bâtiment dans le repère de l'intérieur, figée au premier enregistrement. */
  coque: z.array(z.array(point).min(3).max(2000)).max(60).optional(),
  niveaux: z
    .array(
      z.object({
        k: z.string().regex(/^[a-z0-9-]{1,12}$/),
        nom: z.string().trim().min(1).max(40),
        h: z.number().min(1.8).max(60).optional(),
        lignes: z
          .array(
            z.object({
              t: z.enum(['m', 'c', 'v', 'g', 'p']),
              e: z.number().min(0.02).max(2),
              h: z.number().min(0.2).max(60).optional(),
              p: z.array(point).min(2).max(200),
            })
          )
          .max(3000),
        /** Plan importé : taille de l'image en points, place, points par mètre, rotation, opacité. */
        fond: z
          .object({ l: z.number().positive().max(10_000), d: z.number().positive().max(10_000), x: nombre, y: nombre, k: z.number().min(0.01).max(5000), r: z.number().min(-360).max(360), o: z.number().min(0).max(1), v: z.number() })
          .nullish(),
      })
    )
    .max(40),
});

const CLE = /^(?:[a-z][a-z0-9-]{1,39}|\d{5,7}_\d{7})$/;
const NIVEAU = /^[a-z0-9-]{1,12}$/;

const lecture = (req: Request, res: Response, next: NextFunction) => {
  if (peut(req.session, 'calendrier', 'lecture') || peut(req.session, 'projets', 'lecture')) return next();
  res.status(403).json({ ok: false, message: 'Action non autorisée avec vos droits' });
};
const contribution = requireModule('projets', 'contribution');
const cleValide = (req: Request, res: Response, next: NextFunction) => {
  if (CLE.test(req.params.cle) && (req.params.niveau === undefined || NIVEAU.test(req.params.niveau))) return next();
  res.status(400).json({ ok: false, message: 'Bâtiment inconnu' });
};
const traiter = (f: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => {
  f(req, res).catch(next);
};

/** Bâtiments dont l'intérieur est déjà connu : plan d'architecte repris, ou cloisons tracées dans l'application. */
interieursRouter.get(
  '/',
  lecture,
  traiter(async (_req, res) => {
    const traces = await requete<{ cle: string; nom: string }>('SELECT cle, nom FROM interieurs_batiments ORDER BY cle');
    res.json({
      lieux: [...LIEUX.values()].map(({ cle, nom, mon, point: p, niveaux }) => ({ cle, nom, mon, point: p, niveaux: niveaux.map((n) => n.nom) })),
      traces,
    });
  })
);

interieursRouter.get(
  '/:cle',
  lecture,
  cleValide,
  traiter(async (req, res) => {
    const l = await requeteUne<{ donnees: unknown; auteurNom: string; updatedAt: Date }>('SELECT donnees, auteur_nom, updated_at FROM interieurs_batiments WHERE cle = $1', [req.params.cle]);
    res.json({ lieu: LIEUX.get(req.params.cle) ?? null, perso: l?.donnees ?? null, auteur: l?.auteurNom ?? '', modifieLe: l?.updatedAt ?? null });
  })
);

interieursRouter.put(
  '/:cle',
  contribution,
  cleValide,
  traiter(async (req, res) => {
    const lu = schemaInterieur.safeParse(req.body);
    if (!lu.success) {
      res.status(400).json({ ok: false, message: 'Intérieur illisible' });
      return;
    }
    const identite = identiteDeRequete(req);
    const nouveau = await requeteUne<{ cree: boolean }>(
      `INSERT INTO interieurs_batiments (cle, nom, donnees, auteur_nom) VALUES ($1, $2, $3, $4)
       ON CONFLICT (cle) DO UPDATE SET nom = EXCLUDED.nom, donnees = EXCLUDED.donnees, auteur_nom = EXCLUDED.auteur_nom, updated_at = now()
       RETURNING (xmax = 0) AS cree`,
      [req.params.cle, lu.data.nom, JSON.stringify(lu.data), identite.nom]
    );
    // Les enregistrements se suivent pendant le tracé : seul le premier est consigné.
    if (nouveau?.cree) await consigner(identite, 'interieur_batiment_creation', lu.data.nom || req.params.cle);
    res.json({ ok: true });
  })
);

const recevoir = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1 } }).single('image');

/** Image d'un plan importé, déjà convertie en JPEG par le navigateur. */
interieursRouter.post(
  '/:cle/:niveau/fond',
  contribution,
  cleValide,
  (req, res, next) => recevoir(req, res, (err: unknown) => (err ? res.status(400).json({ ok: false, message: 'Plan trop lourd : 8 Mo au plus' }) : next())),
  traiter(async (req, res) => {
    const image = req.file?.buffer;
    if (!image || image[0] !== 0xff || image[1] !== 0xd8) {
      res.status(400).json({ ok: false, message: 'Image illisible' });
      return;
    }
    const identite = identiteDeRequete(req);
    await executer(
      `INSERT INTO interieurs_fonds (cle, niveau, image, auteur_nom) VALUES ($1, $2, $3, $4)
       ON CONFLICT (cle, niveau) DO UPDATE SET image = EXCLUDED.image, auteur_nom = EXCLUDED.auteur_nom, updated_at = now()`,
      [req.params.cle, req.params.niveau, image, identite.nom]
    );
    await consigner(identite, 'interieur_plan_importe', `${req.params.cle}, ${req.params.niveau}`);
    res.json({ ok: true });
  })
);

interieursRouter.get(
  '/:cle/:niveau/fond',
  lecture,
  cleValide,
  traiter(async (req, res) => {
    const l = await requeteUne<{ image: Buffer }>('SELECT image FROM interieurs_fonds WHERE cle = $1 AND niveau = $2', [req.params.cle, req.params.niveau]);
    if (!l) {
      res.status(404).json({ ok: false, message: 'Aucun plan importé' });
      return;
    }
    res.type('image/jpeg').setHeader('Cache-Control', 'private, max-age=86400');
    res.send(l.image);
  })
);

interieursRouter.delete(
  '/:cle/:niveau/fond',
  contribution,
  cleValide,
  traiter(async (req, res) => {
    await executer('DELETE FROM interieurs_fonds WHERE cle = $1 AND niveau = $2', [req.params.cle, req.params.niveau]);
    await consigner(identiteDeRequete(req), 'interieur_plan_retire', `${req.params.cle}, ${req.params.niveau}`);
    res.json({ ok: true });
  })
);
