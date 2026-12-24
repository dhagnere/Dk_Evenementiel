import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { executer, pool, requete, requeteUne, transaction, type Executant } from '../db.js';
import { peut, requireAuth, requireModule } from '../middleware/auth.js';
import { consigner, identiteDeRequete } from '../lib/journal.js';
import { cleDeLigne, conditionLienSerie, lignesSerie, resoudre, resumeSerie, type CleSerie } from '../lib/liaisons.js';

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

/** Un événement de test s'adresse par « test:<identifiant> », partout où un événement du calendrier s'adresse par le sien. */
const TEST = 'test:';
/** Un projet du calendrier opérationnel, par « projet:<identifiant> ». */
const PROJET = 'projet:';

interface EvenementTest {
  _id: string;
  nom: string;
  debut: string | null;
  fin: string | null;
  lieu: string;
  latitude: number | null;
  longitude: number | null;
  jauge: number;
  auteurNom: string;
  updatedAt: Date;
}
const COLONNES_TEST = "id, nom, to_char(debut, 'YYYY-MM-DD') AS debut, to_char(fin, 'YYYY-MM-DD') AS fin, lieu, latitude, longitude, jauge, auteur_nom, updated_at";

/** L'événement demandé et son plan ; répond 404 et renvoie null si l'événement n'existe pas. */
async function charger(req: Request, res: Response, executant: Executant = pool) {
  if (req.params.id.startsWith(TEST)) {
    const t = await requeteUne<EvenementTest>(`SELECT ${COLONNES_TEST} FROM evenements_test WHERE id = $1`, [req.params.id.slice(TEST.length)], executant);
    if (!t) {
      res.status(404).json({ ok: false, message: 'Événement de test introuvable' });
      return null;
    }
    const plan = await requeteUne<Plan>('SELECT * FROM evenement_plans WHERE test_id = $1', [t._id], executant);
    const cle: CleSerie = { evenementId: null, evenementNom: TEST + t._id, evenementDebut: null, evenementFin: null };
    return {
      serie: { _id: TEST + t._id, nom: t.nom, dateDeDebut: t.debut as string | Date | null, dateDeFin: t.fin as string | Date | null, lieu: t.lieu },
      point: t.latitude !== null && t.longitude !== null ? { lat: t.latitude, lon: t.longitude } : null,
      cle,
      testId: t._id as string | null,
      projetId: null as string | null,
      jauge: t.jauge as number | null,
      plan,
    };
  }
  if (req.params.id.startsWith(PROJET)) {
    const p = await requeteUne<{ _id: string; titre: string; dateJour: string; dateFin: string | null; lieu: string; jauge: number | null } & CleSerie>(
      'SELECT id, titre, date_jour, date_fin, lieu, jauge, evenement_id, evenement_nom, evenement_debut, evenement_fin FROM projets WHERE id = $1',
      [req.params.id.slice(PROJET.length)],
      executant
    );
    if (!p) {
      res.status(404).json({ ok: false, message: 'Projet introuvable' });
      return null;
    }
    // Un plan dessiné quand le projet passait par le calendrier général reste le sien
    const serie = await resoudre(p, executant);
    const lignes = serie ? await lignesSerie(serie._id, executant) : [];
    const lien = serie && conditionLienSerie(serie, lignes.map((l) => l._id));
    const plan =
      (await requeteUne<Plan>('SELECT * FROM evenement_plans WHERE projet_id = $1', [p._id], executant)) ??
      (lien && (await requeteUne<Plan>(`SELECT * FROM evenement_plans WHERE ${lien.texte} ORDER BY updated_at DESC LIMIT 1`, lien.params, executant)));
    const place = lignes.find((l) => l.latitude !== null && l.longitude !== null);
    const cle: CleSerie = { evenementId: null, evenementNom: PROJET + p._id, evenementDebut: null, evenementFin: null };
    return {
      serie: { _id: PROJET + p._id, nom: p.titre, dateDeDebut: p.dateJour as string | Date | null, dateDeFin: p.dateFin as string | Date | null, lieu: p.lieu },
      point: place ? { lat: place.latitude, lon: place.longitude } : null,
      cle,
      testId: null as string | null,
      projetId: p._id as string | null,
      jauge: p.jauge,
      plan,
    };
  }
  const lignes = await lignesSerie(req.params.id, executant);
  const serie = await resumeSerie(req.params.id, executant);
  if (!serie) {
    res.status(404).json({ ok: false, message: 'Événement introuvable dans le calendrier' });
    return null;
  }
  const lien = conditionLienSerie(serie, lignes.map((l) => l._id));
  const projet = await requeteUne<{ _id: string }>(`SELECT id FROM projets WHERE ${lien.texte} ORDER BY created_at LIMIT 1`, lien.params, executant);
  const plan = await requeteUne<Plan>(`SELECT * FROM evenement_plans WHERE projet_id = $5 OR ${lien.texte} ORDER BY projet_id IS NULL, updated_at DESC LIMIT 1`, [...lien.params, projet?._id ?? null], executant);
  const place = lignes.find((l) => l.latitude !== null && l.longitude !== null);
  return {
    serie: { _id: serie._id, nom: serie.nom, dateDeDebut: serie.dateDeDebut as string | Date | null, dateDeFin: serie.dateDeFin as string | Date | null, lieu: serie.lieu },
    point: place ? { lat: place.latitude, lon: place.longitude } : null,
    cle: cleDeLigne(lignes[0]),
    testId: null as string | null,
    projetId: projet?._id ?? null,
    jauge: null as number | null,
    plan,
  };
}

/** Projet de l'événement, pour les comptes qui voient les projets : jauge et matériel réservé. */
async function projetDe(req: Request, e: NonNullable<Awaited<ReturnType<typeof charger>>>) {
  if (!e.projetId || !peut(req.session, 'projets', 'lecture')) return null;
  const p = await requeteUne<{ _id: string; jauge: number | null }>(`SELECT id, jauge FROM projets WHERE id = $1`, [e.projetId]);
  return (
    p && {
      ...p,
      materiel: await requete('SELECT a.code, m.quantite FROM projet_materiel m JOIN materiel_articles a ON a.id = m.article_id WHERE m.projet_id = $1 AND a.code IS NOT NULL', [p._id]),
    }
  );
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
    res.json({
      evenement: e.serie,
      test: e.testId !== null,
      jauge: e.jauge,
      point: e.point,
      plan: e.plan && { document: e.plan.document, revision: e.plan.revision, auteurNom: e.plan.auteurNom, updatedAt: e.plan.updatedAt },
      versions: e.plan ? await versionsDe(e.plan._id) : [],
      projet: await projetDe(req, e),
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
      else if (req.params.id.startsWith(TEST) || req.params.id.startsWith(PROJET)) await executer('SELECT pg_advisory_xact_lock(hashtext($1))', [`plan:${req.params.id}`], client);
      const e = await charger(req, res, client);
      if (!e) return null;
      if ((e.plan?.revision ?? 0) !== parsed.data.revision) return { conflit: e.plan?.auteurNom ?? '' };
      const document = JSON.stringify(parsed.data.document);
      if (e.plan) {
        await executer('UPDATE evenement_plans SET document = $2, revision = revision + 1, auteur_nom = $3 WHERE id = $1', [e.plan._id, document, auteur], client);
        return { revision: e.plan.revision + 1, cree: null };
      }
      await executer(
        `INSERT INTO evenement_plans (evenement_id, evenement_nom, evenement_debut, evenement_fin, test_id, projet_id, document, auteur_nom) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [e.cle.evenementId, e.cle.evenementNom, e.cle.evenementDebut, e.cle.evenementFin, e.testId, req.params.id.startsWith(PROJET) ? e.projetId : null, document, auteur],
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

// ————— Chiffrage —————

const texte = (n: number) => z.string().trim().max(n);
const montant = z.number().finite().min(0).max(100_000_000);
const part = z.number().finite().min(0).max(100);
const quantite = z.number().finite().min(0).max(10_000_000);
const commun = { id: texte(120).min(1), nom: texte(200).optional(), unite: texte(60).optional(), qte: quantite.optional(), prix: montant.optional(), montant: montant.optional(), fournisseur: texte(200).optional(), reference: texte(120).optional(), retire: z.boolean().optional() };
const schemaChiffrage = z.object({
  v: z.literal(1),
  taille: z.enum(['Petit', 'Moyen', 'Gros']).optional(),
  jours: z.number().int().min(1).max(366).optional(),
  visiteurs: z.number().int().min(0).max(5_000_000).optional(),
  base: z.enum(['reel', 'tarif']),
  types: z.boolean(),
  materiels: z
    .array(
      z.object({
        ...commun,
        theme: texte(120).optional(),
        plan: z.object({ auto: quantite, regie: quantite, contrat: quantite, detail: texte(2000) }).optional(),
        fourniture: z.enum(['auto', 'regie', 'contrat']).optional(),
        stock: quantite.optional(),
        minutes: quantite.optional(),
        equipe: z.number().int().min(1).max(500).optional(),
        profil: texte(80).optional(),
        jour: z.boolean().optional(),
        poseComprise: z.boolean().optional(),
      })
    )
    .max(1000),
  roles: z
    .array(z.object({ id: commun.id, nom: commun.nom, phase: texte(60).optional(), profil: texte(80).optional(), moment: texte(60).optional(), nb: quantite.optional(), heures: quantite.optional(), plan: quantite.optional(), retire: z.boolean().optional() }))
    .max(500),
  contrats: z.array(z.object({ ...commun, famille: texte(120).optional(), tva: part.optional(), plan: quantite.optional() })).max(500),
  recettes: z.array(z.object({ id: commun.id, nom: commun.nom, montant: montant.optional() })).max(200),
  regles: z.record(z.enum(['tva', 'jourSup', 'usure', 'partMajoree', 'coefMajoree', 'partPayee', 'aleas']), part).optional(),
  profils: z.record(texte(80), montant).optional(),
  realise: z.record(texte(120), montant).optional(),
  accepte: z.object({ le: texte(40), par: texte(200) }).optional(),
});

const tarifs = async () => (await requeteUne<{ valeur: object }>("SELECT valeur FROM parametres WHERE cle = 'couts'"))?.valeur ?? {};
const stocksRegie = async () => {
  const lignes = await requete<{ code: string; total: number }>('SELECT code, total FROM materiel_articles WHERE code IS NOT NULL AND actif');
  return Object.fromEntries(lignes.map((l) => [l.code, l.total]));
};

/** Prix du service et stock de la régie : le suivi en direct du plan en a besoin avant toute fiche. */
plansRouter.get(
  '/couts',
  lecture,
  traiter(async (_req, res) => {
    res.json({ service: await tarifs(), stocks: await stocksRegie() });
  })
);

const nombreCle = z.record(texte(120), z.object({ prix: montant.optional(), stock: quantite.optional(), minutes: quantite.optional() }));
/** Garde des prix, stocks, temps ou taux pour toutes les fiches. Seules les clés envoyées changent. */
plansRouter.put(
  '/couts',
  requireModule('projets', 'administration'),
  traiter(async (req, res) => {
    const parsed = z
      .object({ materiels: nombreCle.optional(), contrats: z.record(texte(120), z.object({ prix: montant.optional() })).optional(), profils: z.record(texte(80), montant).optional(), regles: schemaChiffrage.shape.regles })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: 'Tarifs invalides' });
      return;
    }
    const service = await transaction(async (client) => {
      const ligne = await requeteUne<{ valeur: Record<string, Record<string, unknown>> }>("SELECT valeur FROM parametres WHERE cle = 'couts' FOR UPDATE", [], client);
      const valeur = ligne?.valeur ?? {};
      for (const [groupe, v] of Object.entries(parsed.data)) {
        const cible = (valeur[groupe] ??= {});
        for (const [k, x] of Object.entries(v ?? {})) cible[k] = x !== null && typeof x === 'object' ? { ...(cible[k] as object), ...x } : x;
      }
      await executer("INSERT INTO parametres (cle, valeur) VALUES ('couts', $1) ON CONFLICT (cle) DO UPDATE SET valeur = excluded.valeur", [JSON.stringify(valeur)], client);
      return valeur;
    });
    await consigner(identiteDeRequete(req), 'chiffrage_tarifs_service', 'Tarifs du service');
    res.json({ ok: true, service });
  })
);

interface LigneChiffrage {
  _id: string;
  document: object;
  revision: number;
  statut: 'brouillon' | 'valide';
  auteurNom: string;
  updatedAt: Date;
}
const chiffrageDe = (planId: string, executant: Executant = pool) => requeteUne<LigneChiffrage>('SELECT * FROM evenement_chiffrages WHERE plan_id = $1', [planId], executant);

plansRouter.get(
  '/evenement/:id/chiffrage',
  lecture,
  traiter(async (req, res) => {
    const e = await charger(req, res);
    if (!e) return;
    const c = e.plan && (await chiffrageDe(e.plan._id));
    const projet = await projetDe(req, e);
    res.json({
      evenement: e.serie,
      test: e.testId !== null,
      jauge: e.jauge ?? projet?.jauge ?? 0,
      planExiste: !!e.plan,
      chiffrage: c && { document: c.document, revision: c.revision, statut: c.statut, auteurNom: c.auteurNom, updatedAt: c.updatedAt },
      service: await tarifs(),
      stocks: await stocksRegie(),
    });
  })
);

plansRouter.put(
  '/evenement/:id/chiffrage',
  contribution,
  traiter(async (req, res) => {
    const parsed = z
      .object({ revision: z.number().int().min(0), document: schemaChiffrage, statut: z.enum(['brouillon', 'valide']).optional(), coutTotal: montant, aPayer: montant })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: 'Fiche de chiffrage invalide' });
      return;
    }
    const auteur = req.session!.nom, { revision, document, statut, coutTotal, aPayer } = parsed.data;
    const resultat = await transaction(async (client) => {
      const e = await charger(req, res, client);
      if (!e) return null;
      if (!e.plan) return { erreur: "Enregistrez d'abord le plan de l'événement" };
      await executer('SELECT 1 FROM evenement_plans WHERE id = $1 FOR UPDATE', [e.plan._id], client);
      const c = await chiffrageDe(e.plan._id, client);
      if ((c?.revision ?? 0) !== revision) return { erreur: `Cette fiche a été modifiée${c && c.auteurNom !== auteur ? ` par ${c.auteurNom}` : ' dans une autre fenêtre'}. Rechargez-la avant de continuer.` };
      if (c)
        await executer('UPDATE evenement_chiffrages SET document = $2, revision = revision + 1, statut = $3, cout_total = $4, a_payer = $5, auteur_nom = $6 WHERE id = $1', [c._id, JSON.stringify(document), statut ?? c.statut, coutTotal, aPayer, auteur], client);
      else
        await executer('INSERT INTO evenement_chiffrages (plan_id, document, statut, cout_total, a_payer, auteur_nom) VALUES ($1, $2, $3, $4, $5, $6)', [e.plan._id, JSON.stringify(document), statut ?? 'brouillon', coutTotal, aPayer, auteur], client);
      return { revision: revision + 1, nom: e.serie.nom, cree: !c, valide: statut === 'valide' && c?.statut !== 'valide' };
    });
    if (!resultat) return;
    if ('erreur' in resultat) {
      res.status(409).json({ ok: false, message: resultat.erreur });
      return;
    }
    if (resultat.cree) await consigner(identiteDeRequete(req), 'chiffrage_creation', resultat.nom);
    if (resultat.valide) await consigner(identiteDeRequete(req), 'chiffrage_validation', resultat.nom, { coutTotal, aPayer });
    res.json({ ok: true, revision: resultat.revision });
  })
);

// ————— Événements de test —————

const jour = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable();
const schemaTest = z
  .object({ nom: texte(200).min(1), debut: jour, fin: jour, lieu: texte(300), latitude: z.number().min(-90).max(90).nullable(), longitude: z.number().min(-180).max(180).nullable(), jauge: z.number().int().min(0).max(5_000_000) })
  .refine((t) => !t.debut || !t.fin || t.fin >= t.debut, 'La fin précède le début');

plansRouter.get(
  '/tests',
  lecture,
  traiter(async (_req, res) => {
    res.json({
      tests: await requete(
        `SELECT t.id, t.nom, to_char(t.debut, 'YYYY-MM-DD') AS debut, to_char(t.fin, 'YYYY-MM-DD') AS fin, t.lieu, t.latitude, t.longitude, t.jauge, t.auteur_nom, t.updated_at,
                p.id IS NOT NULL AS plan, c.statut AS chiffrage, c.cout_total::float8 AS cout_total, c.a_payer::float8 AS a_payer
           FROM evenements_test t LEFT JOIN evenement_plans p ON p.test_id = t.id LEFT JOIN evenement_chiffrages c ON c.plan_id = p.id
          ORDER BY t.created_at DESC`
      ),
    });
  })
);

plansRouter.post(
  '/tests',
  contribution,
  traiter(async (req, res) => {
    const parsed = schemaTest.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message ?? 'Événement de test invalide' });
      return;
    }
    const t = parsed.data;
    const cree = await requeteUne<{ _id: string }>(
      'INSERT INTO evenements_test (nom, debut, fin, lieu, latitude, longitude, jauge, auteur_nom) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id',
      [t.nom, t.debut, t.fin, t.lieu, t.latitude, t.longitude, t.jauge, req.session!.nom]
    );
    await consigner(identiteDeRequete(req), 'evenement_test_creation', t.nom);
    res.json({ ok: true, id: TEST + cree!._id });
  })
);

plansRouter.put(
  '/tests/:id',
  contribution,
  traiter(async (req, res) => {
    const parsed = schemaTest.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message ?? 'Événement de test invalide' });
      return;
    }
    const t = parsed.data;
    const n = await executer('UPDATE evenements_test SET nom = $2, debut = $3, fin = $4, lieu = $5, latitude = $6, longitude = $7, jauge = $8 WHERE id = $1', [req.params.id, t.nom, t.debut, t.fin, t.lieu, t.latitude, t.longitude, t.jauge]);
    if (!n) {
      res.status(404).json({ ok: false, message: 'Événement de test introuvable' });
      return;
    }
    res.json({ ok: true });
  })
);

plansRouter.delete(
  '/tests/:id',
  contribution,
  traiter(async (req, res) => {
    const t = await requeteUne<{ nom: string }>('DELETE FROM evenements_test WHERE id = $1 RETURNING nom', [req.params.id]);
    if (!t) {
      res.status(404).json({ ok: false, message: 'Événement de test introuvable' });
      return;
    }
    await consigner(identiteDeRequete(req), 'evenement_test_suppression', t.nom);
    res.json({ ok: true });
  })
);
