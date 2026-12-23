import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { lireTuile } from '../lib/voirie.js';

/** Relevé de voirie OpenStreetMap pour la vue 3D des plans (voir lib/voirie.ts). */
export const voirieRouter = Router();

voirieRouter.use(requireAuth);

voirieRouter.get('/tuiles/:cle', (req, res) => {
  const m = /^(-?\d{1,4})_(\d{4})$/.exec(req.params.cle);
  const i = Number(m?.[1]);
  const j = Number(m?.[2]);
  // France métropolitaine : longitudes de -5,5 à 10 degrés, latitudes de 41 à 51,5
  if (!m || i < -275 || i > 500 || j < 4100 || j > 5150) {
    res.status(400).json({ ok: false, message: 'Carreau hors de la zone couverte' });
    return;
  }
  lireTuile(i, j).then(
    (t) => res.setHeader('Cache-Control', 'private, max-age=86400').json(t),
    (e) => {
      console.warn('[voirie]', e instanceof Error ? e.message : e);
      res.status(503).json({ ok: false, message: e instanceof Error ? e.message : 'Le relevé de voirie ne répond pas pour le moment' });
    }
  );
});
