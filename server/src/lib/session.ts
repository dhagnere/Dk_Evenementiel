import jwt from 'jsonwebtoken';
import type { Response } from 'express';
import { config } from '../config.js';

/**
 * Contenu du jeton de session : l'identifiant suffit. Les droits sont relus en base à chaque requête
 * (voir middleware/auth.ts), pour qu'un changement de droits ou une suspension s'applique aussitôt.
 */
export interface JetonSession {
  userId: string;
  /** Échéance du jeton (secondes depuis 1970), renseignée à la vérification. */
  exp?: number;
}

const EXPIRES_IN_SECONDS = 8 * 60 * 60; // 8h, comme l'application d'origine

/**
 * Sous ce reste à courir, la session est reconduite pour 8 h à la requête suivante : un compte qui
 * travaille n'est plus coupé en pleine action (import CSV, saisie longue). Seule une inactivité de
 * plus de 4 h fait encore expirer la session.
 */
const RENOUVELLEMENT_SOUS_SECONDES = EXPIRES_IN_SECONDS / 2;

export function signSession(payload: JetonSession): string {
  return jwt.sign({ userId: payload.userId }, config.jwtSecret, { expiresIn: EXPIRES_IN_SECONDS, algorithm: 'HS256' });
}

export function verifySession(token: string): JetonSession | null {
  try {
    // Restreint explicitement l'algorithme accepté : sans cela, jwt.verify accepterait tout
    // algorithme déclaré dans l'en-tête du jeton fourni par le client.
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    if (typeof payload !== 'object' || typeof payload.userId !== 'string') return null;
    return { userId: payload.userId, exp: typeof payload.exp === 'number' ? payload.exp : undefined };
  } catch {
    return null;
  }
}

/** La session approche-t-elle de son échéance au point d'être reconduite ? */
export function sessionARenouveler(jeton: JetonSession): boolean {
  if (jeton.exp === undefined) return false;
  return jeton.exp - Math.floor(Date.now() / 1000) < RENOUVELLEMENT_SOUS_SECONDES;
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(config.cookieName, token, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'lax',
    maxAge: EXPIRES_IN_SECONDS * 1000,
    path: '/',
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(config.cookieName, { path: '/' });
}
