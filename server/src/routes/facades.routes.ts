import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { executer, requete, requeteUne } from '../db.js';
import { peut, requireAuth, requireModule } from '../middleware/auth.js';
import { consigner, identiteDeRequete } from '../lib/journal.js';

/** Façades corrigées depuis la vue 3D des plans et de la carte (client/public/plan-evenement/habillage.js). */
export const facadesRouter = Router();

facadesRouter.use(requireAuth);

const nombre = z.number().finite();
const schemaFacade = z
  .object({
    teinte: z.string().regex(/^#[0-9a-f]{6}$/i),
    mat: z.enum(['brique', 'enduit', 'pierre', 'beton', 'bois']),
    st: z.enum(['ville', 'recon', 'barre', 'recent', 'pavillon', 'commerce', 'annexe']),
    et: z.number().int().min(1).max(40),
    /** Rez-de-chaussée peint en clair, bandes claires dans la brique, garde-corps aux fenêtres. */
    pied: z.boolean(),
    raies: z.boolean(),
    fer: z.boolean(),
    /** Style d'une maison de la digue de Malo. */
    digue: z.number().int().min(0).max(7),
    coms: z
      .array(
        z.object({
          n: z.string().trim().max(40),
          g: z.enum(['mode', 'bouche', 'table', 'service', 'pharmacie', 'fleurs', 'hotel', 'bazar', 'vide']),
          x: nombre,
          y: nombre,
          a: nombre.optional(),
          /** Murs occupés : un seul, ou tous ceux qui donnent sur rue ; sinon le dessin décide. */
          e: z.enum(['seul', 'tous']).optional(),
        })
      )
      .max(40),
  })
  .partial()
  .refine((d) => Object.keys(d).length > 0, 'Correction vide');

/** Clé « x_y » en Lambert 93, France métropolitaine. */
function centre(cle: string): [number, number] | null {
  const m = /^(\d{5,7})_(\d{7})$/.exec(cle);
  if (!m) return null;
  const x = Number(m[1]);
  const y = Number(m[2]);
  return x >= 90_000 && x <= 1_260_000 && y >= 6_040_000 && y <= 7_120_000 ? [x, y] : null;
}

facadesRouter.get('/', (req: Request, res: Response, next: NextFunction) => {
  if (!peut(req.session, 'calendrier', 'lecture') && !peut(req.session, 'projets', 'lecture')) {
    res.status(403).json({ ok: false, message: 'Action non autorisée avec vos droits' });
    return;
  }
  requete<{ cle: string; donnees: unknown }>('SELECT cle, donnees FROM facades_corrigees ORDER BY cle')
    .then((l) => res.json({ facades: l.map(({ cle, donnees }) => ({ cle, d: donnees })) }))
    .catch(next);
});

const contribution = requireModule('projets', 'contribution');

facadesRouter.put('/:cle', contribution, (req, res, next) => {
  const c = centre(req.params.cle);
  const lu = schemaFacade.safeParse(req.body);
  if (!c || !lu.success) {
    res.status(400).json({ ok: false, message: 'Correction illisible' });
    return;
  }
  const identite = identiteDeRequete(req);
  executer(
    `INSERT INTO facades_corrigees (cle, x, y, donnees, auteur_nom) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (cle) DO UPDATE SET donnees = EXCLUDED.donnees, auteur_nom = EXCLUDED.auteur_nom, updated_at = now()`,
    [req.params.cle, c[0], c[1], JSON.stringify(lu.data), identite.nom]
  )
    .then(() => consigner(identite, 'facade_corrigee', req.params.cle, lu.data))
    .then(() => res.json({ ok: true }))
    .catch(next);
});

/** Revient au dessin d'origine. La correction retirée reste dans le journal. */
facadesRouter.delete('/:cle', contribution, (req, res, next) => {
  requeteUne<{ donnees: unknown }>('DELETE FROM facades_corrigees WHERE cle = $1 RETURNING donnees', [req.params.cle])
    .then(async (l) => {
      if (l) await consigner(identiteDeRequete(req), 'facade_correction_retiree', req.params.cle, l.donnees);
      res.json({ ok: true });
    })
    .catch(next);
});
