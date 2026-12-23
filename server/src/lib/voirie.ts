import { z } from 'zod';
import { executer, requeteUne } from '../db.js';

/**
 * Voirie et mobilier urbain d'OpenStreetMap (licence ODbL, © les contributeurs d'OpenStreetMap), gardés par carreaux de
 * 0,02 degré de longitude sur 0,01 de latitude. Le navigateur lit un carreau manquant auprès d'Overpass, l'allège
 * (client/public/plan-evenement/voirie.js) et le confie au serveur : il ne sera plus demandé pendant quatre mois.
 * Le serveur n'interroge pas Overpass lui-même : l'adresse de l'hébergeur, partagée, y est refusée.
 */
const PEREMPTION = "interval '120 days'";

const etiquettes = z.record(z.string().max(40), z.string().max(80));
const plat = z.array(z.number().int().min(-2_000_000).max(2_000_000)).min(2).max(20_000);
export const schemaTuile = z.object({
  n: z.array(z.object({ id: z.number().int(), t: etiquettes, p: plat })).max(20_000),
  l: z.array(z.object({ id: z.number().int(), t: etiquettes, p: plat })).max(20_000),
  s: z.array(z.object({ id: z.number().int(), t: etiquettes, r: z.array(plat).min(1).max(200) })).max(10_000),
});
export type Tuile = z.infer<typeof schemaTuile>;

/** France métropolitaine : longitudes de -5,5 à 10 degrés, latitudes de 41 à 51,5. */
export function cleValide(cle: string): boolean {
  const m = /^(-?\d{1,4})_(\d{4})$/.exec(cle);
  return !!m && Number(m[1]) >= -275 && Number(m[1]) <= 500 && Number(m[2]) >= 4100 && Number(m[2]) <= 5150;
}

/** Le carreau, ou null s'il n'a jamais été relevé ; perime : il date de plus de quatre mois. */
export const lireTuile = (cle: string) =>
  requeteUne<{ donnees: Tuile; perime: boolean }>(`SELECT donnees, releve_le < now() - ${PEREMPTION} AS perime FROM voirie_tuiles WHERE cle = $1`, [cle]);

/** Garde un carreau absent ou périmé ; un carreau récent n'est jamais remplacé. */
export const garderTuile = (cle: string, t: Tuile) =>
  executer(
    `INSERT INTO voirie_tuiles (cle, donnees) VALUES ($1, $2)
     ON CONFLICT (cle) DO UPDATE SET donnees = EXCLUDED.donnees, releve_le = now()
     WHERE voirie_tuiles.releve_le < now() - ${PEREMPTION}`,
    [cle, JSON.stringify(t)]
  );
