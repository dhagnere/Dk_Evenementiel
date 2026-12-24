import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { config } from './config.js';
import { connectDb } from './db.js';
import { exigerMotDePasseDefini, readSession } from './middleware/auth.js';
import { authRouter } from './routes/auth.routes.js';
import { eventsRouter } from './routes/events.routes.js';
import { accountsRouter } from './routes/accounts.routes.js';
import { importRouter } from './routes/import.routes.js';
import { accessRequestsRouter } from './routes/access-requests.routes.js';
import { backupsRouter } from './routes/backups.routes.js';
import { journalRouter } from './routes/journal.routes.js';
import { directionsRouter } from './routes/directions.routes.js';
import { rgpdRouter } from './routes/rgpd.routes.js';
import { systemeRouter } from './routes/systeme.routes.js';
import { stockRouter } from './routes/stock.routes.js';
import { projetsRouter } from './routes/projets.routes.js';
import { fichiersRouter } from './routes/fichiers.routes.js';
import { liaisonsRouter } from './routes/liaisons.routes.js';
import { plansRouter } from './routes/plans.routes.js';
import { voirieRouter } from './routes/voirie.routes.js';
import { facadesRouter } from './routes/facades.routes.js';
import { interieursRouter } from './routes/interieurs.routes.js';
import { assistantRouter } from './routes/assistant.routes.js';
import { demarrerReleveAutomatique } from './lib/assistant/releve.js';
import { demarrerSauvegardeQuotidienne } from './lib/backup.js';
import { demarrerPurgeQuotidienne } from './lib/rgpd.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  await connectDb();

  const app = express();
  if (config.trustProxy > 0) app.set('trust proxy', config.trustProxy);
  // La politique de sécurité de contenu (CSP) n'est pas activée ici : la mettre en place correctement
  // pour une appli servie en statique (scripts/styles Vite avec hash) demande un réglage dédié, hors
  // périmètre de ce durcissement. Les autres en-têtes de helmet (X-Content-Type-Options,
  // X-Frame-Options, HSTS, retrait de X-Powered-By…) sont sans risque de régression et actifs.
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({ origin: config.clientOrigin, credentials: true }));
  // 5 Mo : un plan d'implantation détaillé (centaines de chaises) dépasse la limite par défaut de 100 Ko.
  app.use(express.json({ limit: '5mb' }));
  app.use(cookieParser());
  app.use(readSession);

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRouter);
  app.use('/api', exigerMotDePasseDefini);
  app.use('/api/evenements', eventsRouter);
  app.use('/api/comptes', accountsRouter);
  app.use('/api/import', importRouter);
  app.use('/api/demandes-acces', accessRequestsRouter);
  app.use('/api/sauvegardes', backupsRouter);
  app.use('/api/journal', journalRouter);
  app.use('/api/directions', directionsRouter);
  app.use('/api/rgpd', rgpdRouter);
  app.use('/api/systeme', systemeRouter);
  app.use('/api/stock', stockRouter);
  app.use('/api/projets', projetsRouter);
  app.use('/api/fichiers', fichiersRouter);
  app.use('/api/liaisons', liaisonsRouter);
  app.use('/api/plans', plansRouter);
  app.use('/api/voirie', voirieRouter);
  app.use('/api/facades', facadesRouter);
  app.use('/api/interieurs', interieursRouter);
  app.use('/api/assistant', assistantRouter);

  demarrerSauvegardeQuotidienne();
  demarrerPurgeQuotidienne();
  demarrerReleveAutomatique();

  // En production, le build du client (client/dist) est servi directement par ce serveur.
  const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
  if (existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      // Récepteur de la reprise de l'historique : il doit pouvoir échanger avec la fenêtre de la messagerie
      // qui l'a ouvert. Seule cette page (réservée au super-admin) lève l'isolement entre fenêtres.
      if (req.path === '/admin/assistant' && req.query.reception === 'outlook') res.setHeader('Cross-Origin-Opener-Policy', 'unsafe-none');
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.listen(config.port, () => {
    console.log(`[server] En écoute sur http://localhost:${config.port}`);
  });
}

main().catch((err) => {
  console.error('[server] Échec du démarrage :', err);
  process.exit(1);
});
