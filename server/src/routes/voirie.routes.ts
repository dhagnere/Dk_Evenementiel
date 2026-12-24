import { Router } from 'express';
import { peut, requireAuth } from '../middleware/auth.js';
import { VERSION, cleValide, clesAJour, garderTuile, lireTuile, schemaTuile } from '../lib/voirie.js';

/** Relevé de voirie OpenStreetMap pour la vue 3D des plans (voir lib/voirie.ts). */
export const voirieRouter = Router();

voirieRouter.use(requireAuth);
voirieRouter.use('/tuiles/:cle', (req, res, next) => {
  if (cleValide(req.params.cle)) return next();
  res.status(400).json({ ok: false, message: 'Carreau hors de la zone couverte' });
});

voirieRouter.get('/tuiles', (_req, res, next) => {
  clesAJour(VERSION)
    .then((l) => res.json({ cles: l.map((t) => t.cle) }))
    .catch(next);
});

voirieRouter.get('/tuiles/:cle', (req, res, next) => {
  lireTuile(req.params.cle)
    .then((t) => res.json(t ? { ...t.donnees, perime: t.perime } : { absent: true }))
    .catch(next);
});

voirieRouter.put('/tuiles/:cle', (req, res, next) => {
  if (!peut(req.session, 'projets', 'lecture') && !peut(req.session, 'calendrier', 'lecture')) {
    res.status(403).json({ ok: false, message: 'Action non autorisée avec vos droits' });
    return;
  }
  const lu = schemaTuile.safeParse(req.body);
  if (!lu.success) {
    res.status(400).json({ ok: false, message: 'Relevé de voirie illisible' });
    return;
  }
  garderTuile(req.params.cle, lu.data)
    .then((n) => res.json({ ok: true, garde: n > 0 }))
    .catch(next);
});
