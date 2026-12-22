import { Router, type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { clauseSet, executer, insererUn, requete, requeteUne, transaction, type NomTable } from '../db.js';
import { peut, requireModule } from '../middleware/auth.js';
import { consigner, identiteDeRequete } from '../lib/journal.js';
import { queryString } from '../lib/queryString.js';
import { envoyerEmail } from '../lib/email.js';
import { config } from '../config.js';
import { enregistrerFichier, stockageActif } from '../lib/stockage.js';
import type { Niveau } from '../lib/droits.js';
import { cleDeLigne, inscrireAuCalendrier, jourCivil } from '../lib/liaisons.js';
import { demandesStockDuProjet, evenementDuProjet } from './liaisons.routes.js';
import {
  CODES_TYPES,
  DELAI_INSCRIPTION_JOURS,
  TYPES,
  THEMES_MATERIEL,
  aujourdhui,
  brancheDuRole,
  branchesDuReferentiel,
  BRANCHE_PILOTAGE,
  conflitsMateriel,
  controlerReferentiel,
  ecrireReferentiel,
  genererProjet,
  indicateursProjets,
  lireReferentiel,
  pilotage,
  roleTenu,
  schemaReferentiel,
  simuler,
  synchroniserProjet,
  calculerNiveau,
  jalonsActifs,
  jalonDeRattachement,
  type Personne,
  type TacheProjet,
} from '../lib/projets.js';
import { REFERENTIEL_DEFAUT } from '../lib/referentielProjets.js';
import { ETAPES, MODES, avisPilotage, progressionDe, progressions } from '../lib/formation.js';

export const projetsRouter = Router();

const lecture = requireModule('projets', 'lecture');
const contribution = requireModule('projets', 'contribution');
const validation = requireModule('projets', 'validation');
const administration = requireModule('projets', 'administration');

export class ErreurMetier extends Error {}

function traiter(fn: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch((err) => {
      if (err instanceof ErreurMetier) res.json({ ok: false, message: err.message });
      else next(err);
    });
  };
}

function invalide(res: Response, message = 'Données invalides'): void {
  res.status(400).json({ ok: false, message });
}

const jour = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const texte = (max = 300) => z.string().trim().max(max);
const PIECES = [
  ['devis', 'Devis signé'],
  ['assurance', "Attestation d'assurance"],
  ['urssaf', 'Attestation URSSAF / Kbis'],
  ['conformite', 'Certificats de conformité'],
] as const;

/** Le projet existe-t-il ? Sinon 404. */
async function projetExiste(id: string, res: Response): Promise<boolean> {
  if (await requeteUne('SELECT 1 FROM projets WHERE id = $1', [id])) return true;
  res.status(404).json({ ok: false, message: 'Projet introuvable' });
  return false;
}

// --- Référentiels et modèles ---------------------------------------------------------------------

projetsRouter.get(
  '/referentiels',
  lecture,
  traiter(async (_req, res) => {
    const referentiel = await lireReferentiel();
    res.json({
      referentiel,
      types: Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [k, v.libelle])),
      budgetPostes: referentiel.budgetPostes,
      pieces: PIECES.map(([code, libelle]) => ({ code, libelle })),
      delaiInscriptionJours: DELAI_INSCRIPTION_JOURS,
      stockageActif: stockageActif(),
      themesMateriel: THEMES_MATERIEL,
    });
  })
);

/** Référentiel du rétroplanning (jalons, niveaux, critères, modules, tâches types). */
projetsRouter.get(
  '/referentiel',
  administration,
  traiter(async (_req, res) => {
    res.json({ referentiel: await lireReferentiel(), defaut: REFERENTIEL_DEFAUT });
  })
);

projetsRouter.put(
  '/referentiel',
  administration,
  traiter(async (req, res) => {
    const parsed = schemaReferentiel.safeParse(req.body);
    if (!parsed.success) {
      const premiers = parsed.error.issues.slice(0, 3).map((e) => `${e.path.join('.')} : ${e.message}`);
      throw new ErreurMetier(`Référentiel invalide — ${premiers.join(' ; ')}`);
    }
    const erreurs = controlerReferentiel(parsed.data);
    if (erreurs.length) throw new ErreurMetier(`Référentiel incohérent — ${erreurs.slice(0, 5).join(' ; ')}`);
    await ecrireReferentiel(parsed.data);
    await consigner(identiteDeRequete(req), 'projets_referentiel', '', { taches: parsed.data.taches.length, modules: parsed.data.modules.length });
    res.json({
      ok: true,
      message: "Référentiel enregistré. Il s'applique aux nouveaux projets, et à un projet existant dès que sa jauge ou ses caractéristiques changent.",
    });
  })
);

/** Ce que donnerait un projet (niveau, modules, dates de non-retour, tâches infaisables), sans rien enregistrer. */
projetsRouter.post(
  '/simulation',
  lecture,
  traiter(async (req, res) => {
    const parsed = z
      .object({ dateJour: jour, jauge: z.number().int().min(0).max(10_000_000).nullable().default(null), criteres: z.array(z.string().max(40)).max(40).default([]) })
      .safeParse(req.body);
    if (!parsed.success) return invalide(res);
    res.json({ simulation: simuler(await lireReferentiel(), parsed.data.dateJour, parsed.data.jauge, parsed.data.criteres) });
  })
);

/** Comptes pouvant tenir un rôle dans un projet (accès au module Projets). */
projetsRouter.get(
  '/intervenants',
  lecture,
  traiter(async (_req, res) => {
    const intervenants = await requete(
      `SELECT DISTINCT u.id, u.nom FROM utilisateurs u LEFT JOIN droits_modules d ON d.utilisateur_id = u.id AND d.module = 'projets'
        WHERE u.statut <> 'Suspendu' AND (u.super_admin OR d.utilisateur_id IS NOT NULL) ORDER BY u.nom`
    );
    res.json({ intervenants });
  })
);

// --- Formation des pilotes -------------------------------------------------------------------------

/** Progression de tous les pilotes (comptes ayant piloté un projet, ou suivis en formation). */
projetsRouter.get(
  '/formation',
  validation,
  traiter(async (_req, res) => {
    res.json({ pilotes: await progressions(null), etapes: ETAPES, modes: MODES });
  })
);

/** Ajoute un compte au suivi, le déclare autonome (ou revient sur l'autonomie), note le suivi. */
projetsRouter.put(
  '/formation/:utilisateurId',
  validation,
  traiter(async (req, res) => {
    const parsed = z.object({ autonome: z.boolean().optional(), notes: texte(5000).optional() }).safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const compte = await requeteUne<{ nom: string }>('SELECT nom FROM utilisateurs WHERE id = $1', [req.params.utilisateurId]);
    if (!compte) return void res.status(404).json({ ok: false, message: 'Compte introuvable' });
    const d = parsed.data;
    await executer(
      `INSERT INTO pilotes_formation (utilisateur_id, autonome, autonome_le, decide_par, notes)
       VALUES ($1, COALESCE($2, false), CASE WHEN $2 THEN CURRENT_DATE END, CASE WHEN $2 IS NOT NULL THEN $3 ELSE '' END, COALESCE($4, ''))
       ON CONFLICT (utilisateur_id) DO UPDATE SET
         autonome = COALESCE($2, pilotes_formation.autonome),
         autonome_le = CASE WHEN $2 IS NULL THEN pilotes_formation.autonome_le WHEN $2 THEN CURRENT_DATE END,
         decide_par = CASE WHEN $2 IS NULL THEN pilotes_formation.decide_par ELSE $3 END,
         notes = COALESCE($4, pilotes_formation.notes)`,
      [req.params.utilisateurId, d.autonome ?? null, req.session!.nom, d.notes ?? null]
    );
    if (d.autonome !== undefined) {
      await consigner(identiteDeRequete(req), 'projets_formation_autonomie', compte.nom, { autonome: d.autonome });
    }
    res.json({
      ok: true,
      message: d.autonome === true ? `Autonomie déclarée pour ${compte.nom}` : d.autonome === false ? `${compte.nom} reprend le parcours de formation` : 'Enregistré',
    });
  })
);

// --- Matériel logistique -------------------------------------------------------------------------

/** Catalogue du matériel, avec le pic d'utilisation sur les projets à venir. */
projetsRouter.get(
  '/materiel',
  lecture,
  traiter(async (_req, res) => {
    const articles = await requete(
      `WITH res AS (
         SELECT m.article_id, m.quantite, p.date_jour - 1 AS debut, COALESCE(p.date_fin, p.date_jour) + 1 AS fin
           FROM projet_materiel m JOIN projets p ON p.id = m.projet_id
          WHERE m.quantite > 0 AND p.statut <> 'annule' AND COALESCE(p.date_fin, p.date_jour) >= CURRENT_DATE
       ), pics AS (
         SELECT a.article_id, max((SELECT sum(b.quantite) FROM res b WHERE b.article_id = a.article_id AND b.debut <= a.fin AND a.debut <= b.fin)) AS pic
           FROM res a GROUP BY a.article_id
       )
       SELECT art.*, COALESCE(pics.pic, 0) AS pic FROM materiel_articles art LEFT JOIN pics ON pics.article_id = art.id
        ORDER BY art.theme, art.nom`
    );
    res.json({ articles });
  })
);

const schemaArticle = z.object({
  nom: texte(200).min(1),
  unite: texte(20).min(1),
  total: z.number().int().min(0).max(1_000_000),
  actif: z.boolean().default(true),
  theme: texte(100).min(1).default('Divers'),
  usage: z.enum(['interieur', 'exterieur', 'mixte']).default('mixte'),
});

projetsRouter.post(
  '/materiel',
  administration,
  traiter(async (req, res) => {
    const parsed = schemaArticle.safeParse(req.body);
    if (!parsed.success) return invalide(res);
    await insererUn('materiel_articles', parsed.data);
    await consigner(identiteDeRequete(req), 'projets_creation_materiel', parsed.data.nom);
    res.json({ ok: true, message: 'Article ajouté' });
  })
);

projetsRouter.put(
  '/materiel/:id',
  administration,
  traiter(async (req, res) => {
    const parsed = schemaArticle.safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const { texte: set, params } = clauseSet('materiel_articles', parsed.data, 2);
    if ((await executer(`UPDATE materiel_articles SET ${set} WHERE id = $1`, [req.params.id, ...params])) === 0) {
      return void res.status(404).json({ ok: false, message: 'Article introuvable' });
    }
    res.json({ ok: true, message: 'Article mis à jour' });
  })
);

// --- Tableau de bord -----------------------------------------------------------------------------

projetsRouter.get(
  '/tableau-de-bord',
  lecture,
  traiter(async (req, res) => {
    const actifs = await avecMeteo(
      await indicateursProjets("p.statut IN ('preparation', 'realise') AND COALESCE(p.date_fin, p.date_jour) >= CURRENT_DATE - 7")
    );
    const echeances = await requete(
      `SELECT t.id, t.libelle, t.porte, t.bloquante, p.date_jour + t.decalage AS echeance, p.id AS projet_id, p.titre
         FROM projet_taches t JOIN projets p ON p.id = t.projet_id
        WHERE NOT t.fait AND p.statut IN ('preparation', 'realise')
          AND COALESCE(p.date_fin, p.date_jour) >= CURRENT_DATE - 7
          AND p.date_jour + t.decalage <= CURRENT_DATE + 14
        ORDER BY echeance, p.titre LIMIT 50`
    );
    const calendrier = await requete(
      `SELECT id, titre, type, niveau, date_jour FROM projets
        WHERE statut <> 'annule' AND date_jour >= date_trunc('month', CURRENT_DATE)
          AND date_jour < date_trunc('month', CURRENT_DATE) + interval '12 months'
        ORDER BY date_jour`
    );
    const [{ demandes }] = await requete<{ demandes: number }>(
      "SELECT count(*) AS demandes FROM projet_demandes WHERE statut IN ('nouvelle', 'instruction')"
    );
    res.json({
      actifs,
      echeances,
      calendrier,
      conflits: await conflitsMateriel(),
      demandesAInstruire: peut(req.session, 'projets', 'validation') ? demandes : null,
    });
  })
);

// --- Calendrier opérationnel -----------------------------------------------------------------------

/**
 * Événements suivis (un projet = un suivi) avec l'échéance de chacune de leurs étapes, pour le
 * calendrier opérationnel. Les événements du calendrier général sans suivi n'y figurent pas ; les
 * suivis annulés non plus. Avec `taches=oui`, ajoute les échéances de détail (tâches et démarches).
 * Réservé aux super-administrateurs et aux comptes ayant reçu l'accès « Calendrier opérationnel ».
 */
projetsRouter.get(
  '/calendrier-operationnel',
  requireModule('operationnel', 'lecture'),
  traiter(async (req, res) => {
    const detail = queryString(req.query.taches) === 'oui';
    const projets = await requete<{
      _id: string;
      titre: string;
      dateJour: string;
      dateFin: string | null;
      lieu: string;
      jauge: number | null;
      criteres: string[];
      roles: Record<string, Personne>;
      statut: string;
      evenementDebut: Date | null;
    }>(
      `SELECT id, titre, date_jour, date_fin, lieu, jauge, criteres, roles, statut, evenement_debut
         FROM projets WHERE statut <> 'annule' ORDER BY created_at, id`
    );
    const ids = projets.map((p) => p._id);
    const [ref, taches, franchis, demarches] = await Promise.all([
      lireReferentiel(),
      requete<TacheProjet & { projetId: string }>('SELECT * FROM projet_taches WHERE projet_id = ANY($1) ORDER BY decalage, created_at', [ids]),
      requete<{ projetId: string; code: string; decidePar: string; commentaire: string; createdAt: Date }>(
        'SELECT * FROM projet_jalons WHERE projet_id = ANY($1)',
        [ids]
      ),
      detail
        ? requete<{ _id: string; projetId: string; libelle: string; statut: string; echeance: string }>(
            `SELECT d.id, d.projet_id, d.libelle, d.statut, p.date_jour + d.decalage AS echeance
               FROM projet_demarches d JOIN projets p ON p.id = d.projet_id
              WHERE d.projet_id = ANY($1) AND d.statut <> 'na' ORDER BY d.decalage`,
            [ids]
          )
        : [],
    ]);
    const parProjet = <T extends { projetId: string }>(lignes: T[]) => {
      const index = new Map<string, T[]>();
      for (const l of lignes) index.set(l.projetId, [...(index.get(l.projetId) ?? []), l]);
      return index;
    };
    const [tachesDe, franchisDe, demarchesDe] = [parProjet(taches), parProjet(franchis), parProjet(demarches)];
    const jourCourant = aujourdhui();
    const libelleRole = (code: string) => ref.roles.find((r) => r.code === code)?.libelle ?? code;

    res.json({
      branches: branchesDuReferentiel(ref),
      suivis: projets.map((p) => {
        const vue = pilotage(ref, p, tachesDe.get(p._id) ?? [], franchisDe.get(p._id) ?? []);
        // Un suivi clôturé n'a plus de retard à signaler.
        const ouvert = p.statut !== 'cloture';
        const dateCalendrier = jourCivil(p.evenementDebut);
        return {
          _id: p._id,
          titre: p.titre,
          niveau: vue.niveau,
          dateJour: p.dateJour,
          dateFin: p.dateFin,
          lieu: p.lieu,
          statut: p.statut,
          // Date du calendrier général, seulement si elle ne correspond plus au jour J du suivi.
          dateCalendrier: dateCalendrier && dateCalendrier !== p.dateJour ? dateCalendrier : null,
          etapes: vue.jalons.map((j) => ({
            code: j.code,
            libelle: j.libelle,
            question: j.question,
            livrable: j.livrable,
            date: j.date,
            franchie: !!j.franchi,
            enRetard: ouvert && !j.franchi && j.date < jourCourant,
            meteo: j.meteo,
            total: j.total,
            faites: j.faites,
          })),
          ...(detail && {
            taches: vue.taches.map((t) => ({
              _id: t._id,
              libelle: t.libelle,
              date: t.echeance,
              faite: t.fait,
              enRetard: ouvert && t.enRetard,
              bloquante: t.bloquante,
              etape: t.jalonActif,
              livrable: t.livrable,
              porte: libelleRole(t.porteTenu),
              // Branche responsable de la tâche, et branche qui la réalise si ce n'est pas la même.
              branche: brancheDuRole(ref, t.porteTenu) ?? BRANCHE_PILOTAGE,
              brancheRealise: brancheDuRole(ref, t.faitRole ? roleTenu(ref, vue.niveau, t.faitRole) : ''),
            })),
            demarches: (demarchesDe.get(p._id) ?? []).map((d) => ({
              _id: d._id,
              libelle: d.libelle,
              date: d.echeance,
              faite: d.statut === 'obtenu',
              enRetard: ouvert && d.statut !== 'obtenu' && d.echeance < jourCourant,
              branche: BRANCHE_PILOTAGE,
            })),
          }),
        };
      }),
    });
  })
);

// --- Projets -------------------------------------------------------------------------------------

projetsRouter.get(
  '/',
  lecture,
  traiter(async (req, res) => {
    const filtre = queryString(req.query.filtre) ?? 'actifs';
    const condition =
      filtre === 'tous' ? 'TRUE' : filtre === 'archives' ? "p.statut IN ('cloture', 'annule')" : "p.statut IN ('preparation', 'realise')";
    res.json({ projets: await avecMeteo(await indicateursProjets(condition)) });
  })
);

/** Ajoute à chaque projet son prochain jalon, sa météo et le nombre de tâches bloquantes en souffrance. */
async function avecMeteo<T extends { _id: string; dateJour: string; jauge: number | null; criteres: string[] }>(projets: T[]) {
  if (projets.length === 0) return [];
  const ref = await lireReferentiel();
  const ids = projets.map((p) => p._id);
  const taches = await requete<TacheProjet & { projetId: string }>('SELECT * FROM projet_taches WHERE projet_id = ANY($1)', [ids]);
  const franchis = await requete<{ projetId: string; code: string; decidePar: string; commentaire: string; createdAt: Date }>(
    'SELECT * FROM projet_jalons WHERE projet_id = ANY($1)',
    [ids]
  );
  return projets.map((p) => {
    const v = pilotage(
      ref,
      { ...p, roles: {} },
      taches.filter((t) => t.projetId === p._id),
      franchis.filter((f) => f.projetId === p._id)
    );
    return {
      ...p,
      prochainJalon: v.prochain ? { code: v.prochain.code, libelle: v.prochain.libelle, date: v.prochain.date } : null,
      meteo: v.meteo,
      bloquants: v.bloquants.length,
      infaisables: v.infaisables,
    };
  });
}

export const schemaInfos = z.object({
  titre: texte(300).min(1),
  type: z.enum(CODES_TYPES).nullable().default(null),
  criteres: z.array(z.string().max(40)).max(40).default([]),
  dateJour: jour,
  dateFin: jour.nullable().default(null),
  lieu: texte().default(''),
  jauge: z.number().int().min(0).max(10_000_000).nullable().default(null),
  referent: texte().default(''),
  demandeur: texte().default(''),
  description: texte(5000).default(''),
});

/** Crée un projet et génère son rétroplanning d'après son niveau et ses modules. */
export async function creerProjet(donnees: z.infer<typeof schemaInfos> & { inscritLe?: string; demandeId?: string }) {
  if (donnees.dateFin && donnees.dateFin < donnees.dateJour) throw new ErreurMetier('La date de fin précède le jour J');
  return transaction(async (client) => {
    const projet = await insererUn<{ _id: string; titre: string }>('projets', donnees, client);
    await genererProjet(projet._id, client);
    return projet;
  });
}

/** Inscrit la manifestation d'un projet au calendrier (statut « À valider ») et y relie le projet. */
async function inscrireEtRelier(projetId: string, donnees: Parameters<typeof inscrireAuCalendrier>[0]) {
  await transaction(async (client) => {
    const cle = cleDeLigne(await inscrireAuCalendrier(donnees, client));
    await executer(
      'UPDATE projets SET evenement_id = $2, evenement_nom = $3, evenement_debut = $4, evenement_fin = $5 WHERE id = $1',
      [projetId, cle.evenementId, cle.evenementNom, cle.evenementDebut, cle.evenementFin],
      client
    );
  });
}

projetsRouter.post(
  '/',
  administration,
  traiter(async (req, res) => {
    const parsed = schemaInfos.safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const inscrire = req.body?.inscrireCalendrier === true;
    const projet = await creerProjet(parsed.data);
    if (inscrire) {
      const { titre, dateJour, dateFin, lieu } = parsed.data;
      await inscrireEtRelier(projet._id, { nom: titre, debut: dateJour, fin: dateFin, lieu });
    }
    await consigner(identiteDeRequete(req), 'projets_creation', projet.titre, inscrire ? { inscritAuCalendrier: true } : undefined);
    const niveau = (await requeteUne<{ niveau: number }>('SELECT niveau FROM projets WHERE id = $1', [projet._id]))!.niveau;
    res.json({
      ok: true,
      message: `Projet créé au niveau N${niveau}, rétroplanning généré${inscrire ? ', événement inscrit au calendrier (à valider)' : ''}`,
      projet,
    });
  })
);

/** Fiche complète d'un projet. */
projetsRouter.get(
  '/:id',
  lecture,
  traiter(async (req, res) => {
    const projet = await requeteUne<{
      _id: string;
      dateJour: string;
      jauge: number | null;
      criteres: string[];
      roles: Record<string, Personne>;
      evenementId: string | null;
      evenementNom: string | null;
      evenementDebut: Date | null;
      evenementFin: Date | null;
    }>(
      'SELECT * FROM projets WHERE id = $1',
      [req.params.id]
    );
    if (!projet) return void res.status(404).json({ ok: false, message: 'Projet introuvable' });
    const [taches, demarches, prestataires, budget, materiel, conflits, franchis, ref] = await Promise.all([
      requete<TacheProjet>('SELECT * FROM projet_taches WHERE projet_id = $1 ORDER BY decalage, created_at', [req.params.id]),
      requete('SELECT * FROM projet_demarches WHERE projet_id = $1 ORDER BY decalage, created_at', [req.params.id]),
      requete('SELECT * FROM projet_prestataires WHERE projet_id = $1 ORDER BY created_at', [req.params.id]),
      requete('SELECT * FROM projet_budget WHERE projet_id = $1 ORDER BY created_at', [req.params.id]),
      requete(
        `SELECT m.article_id, m.quantite, a.code, a.nom, a.unite, a.total, a.theme FROM projet_materiel m
           JOIN materiel_articles a ON a.id = m.article_id WHERE m.projet_id = $1 ORDER BY a.code NULLS LAST, a.nom`,
        [req.params.id]
      ),
      conflitsMateriel(req.params.id),
      requete<{ code: string; decidePar: string; commentaire: string; createdAt: Date }>('SELECT * FROM projet_jalons WHERE projet_id = $1', [req.params.id]),
      lireReferentiel(),
    ]);
    const vue = pilotage(ref, projet, taches, franchis);
    const progression = await progressionDe(projet.roles.pilote?.utilisateurId);
    const p = projet as typeof projet & { formationMode: 'binome' | 'seul' | 'copilote' | null; formateur: Personne | null };
    res.json({
      formation: progression && {
        autonome: progression.autonome,
        prochaine: progression.prochaine,
        etapes: progression.etapes.map((e) => ({ code: e.code, libelle: e.libelle, acquise: e.acquise })),
        avis: avisPilotage(progression, vue.niveau, p.formationMode, !!p.formateur?.nom),
      },
      projet,
      pilotage: vue,
      taches: vue.taches,
      demarches,
      prestataires,
      budget,
      materiel,
      conflits,
      evenement: await evenementDuProjet(projet),
      demandesStock: await demandesStockDuProjet(req, projet),
    });
  })
);

// Champs modifiables d'un projet et niveau requis pour chacun.
const CHAMPS_PROJET: Record<string, { niveau: Niveau; schema: z.ZodTypeAny }> = {
  titre: { niveau: 'administration', schema: texte(300).min(1) },
  type: { niveau: 'administration', schema: z.enum(CODES_TYPES).nullable() },
  criteres: { niveau: 'administration', schema: z.array(z.string().max(40)).max(40) },
  formationMode: { niveau: 'validation', schema: z.enum(['binome', 'seul', 'copilote']).nullable() },
  formateur: { niveau: 'validation', schema: z.object({ utilisateurId: z.string().max(60).nullable().optional(), nom: texte(200) }).nullable() },
  roles: {
    niveau: 'validation',
    schema: z.record(
      z.string().max(40),
      z.object({ utilisateurId: z.string().max(60).nullable().optional(), nom: texte(200) })
    ),
  },
  dateJour: { niveau: 'administration', schema: jour },
  dateFin: { niveau: 'administration', schema: jour.nullable() },
  lieu: { niveau: 'administration', schema: texte() },
  jauge: { niveau: 'administration', schema: z.number().int().min(0).max(10_000_000).nullable() },
  referent: { niveau: 'administration', schema: texte() },
  demandeur: { niveau: 'administration', schema: texte() },
  description: { niveau: 'administration', schema: texte(5000) },
  montage: { niveau: 'contribution', schema: texte(40) },
  ouverture: { niveau: 'contribution', schema: texte(40) },
  fermeture: { niveau: 'contribution', schema: texte(40) },
  demontage: { niveau: 'contribution', schema: texte(40) },
  implantation: { niveau: 'contribution', schema: texte(5000) },
  statut: { niveau: 'validation', schema: z.enum(['preparation', 'realise', 'cloture', 'annule']) },
  bilan: {
    niveau: 'validation',
    schema: z.object({
      frequentation: z.number().int().min(0).nullable().optional(),
      forts: texte(5000).optional(),
      ameliorer: texte(5000).optional(),
      incidents: texte(5000).optional(),
    }),
  },
};

/** Mise à jour partielle : chaque champ exige son propre niveau (logistique, bilan, informations). */
projetsRouter.put(
  '/:id',
  lecture,
  traiter(async (req, res) => {
    if (!req.body || typeof req.body !== 'object') return invalide(res);
    const champs: Record<string, unknown> = {};
    for (const [cle, valeur] of Object.entries(req.body)) {
      const def = CHAMPS_PROJET[cle];
      if (!def) return invalide(res, `Champ inconnu : ${cle}`);
      if (!peut(req.session, 'projets', def.niveau)) {
        return void res.status(403).json({ ok: false, message: 'Action non autorisée avec vos droits sur ce module' });
      }
      const lu = def.schema.safeParse(valeur);
      if (!lu.success) return invalide(res);
      champs[cle] = lu.data;
    }
    if (Object.keys(champs).length === 0) return invalide(res);
    const avant = await requeteUne<{ titre: string; dateJour: string; dateFin: string | null; statut: string }>(
      'SELECT titre, date_jour, date_fin, statut FROM projets WHERE id = $1',
      [req.params.id]
    );
    if (!avant) return void res.status(404).json({ ok: false, message: 'Projet introuvable' });
    const dateJour = (champs.dateJour as string | undefined) ?? avant.dateJour;
    const dateFin = 'dateFin' in champs ? (champs.dateFin as string | null) : avant.dateFin;
    if (dateFin && dateFin < dateJour) throw new ErreurMetier('La date de fin précède le jour J');
    if (champs.bilan) {
      const actuel = await requeteUne<{ bilan: object }>('SELECT bilan FROM projets WHERE id = $1', [req.params.id]);
      champs.bilan = { ...actuel!.bilan, ...(champs.bilan as object) };
    }
    const { texte: set, params } = clauseSet('projets', champs, 2);
    await executer(`UPDATE projets SET ${set} WHERE id = $1`, [req.params.id, ...params]);
    // Jauge ou caractéristiques modifiées : niveau recalculé, rétroplanning réaligné.
    let synchro: { niveau: number; ajoutees: number; retirees: number } | null = null;
    if ('jauge' in champs || 'criteres' in champs) synchro = await transaction((client) => synchroniserProjet(req.params.id, client));
    if (champs.dateJour || champs.statut) {
      await consigner(identiteDeRequete(req), 'projets_modification', avant.titre, {
        avant: { dateJour: avant.dateJour, statut: avant.statut },
        apres: { dateJour: champs.dateJour, statut: champs.statut },
      });
    }
    res.json({
      ok: true,
      message: synchro
        ? `Niveau N${synchro.niveau} : ${synchro.ajoutees} tâche(s) ajoutée(s), ${synchro.retirees} retirée(s).`
        : champs.dateJour
          ? 'Date modifiée : toutes les échéances sont recalculées.'
          : 'Enregistré',
    });
  })
);

projetsRouter.delete(
  '/:id',
  administration,
  traiter(async (req, res) => {
    const supprime = await requeteUne<{ titre: string }>('DELETE FROM projets WHERE id = $1 RETURNING titre', [req.params.id]);
    if (!supprime) return void res.status(404).json({ ok: false, message: 'Projet introuvable' });
    await consigner(identiteDeRequete(req), 'projets_suppression', supprime.titre);
    res.json({ ok: true, message: 'Projet supprimé' });
  })
);

// --- Lignes d'un projet : tâches, démarches, prestataires, budget --------------------------------

/**
 * Déclare les routes POST / PUT / DELETE d'une liste rattachée à un projet. Les champs passent par
 * la liste blanche de la table (voir db.ts) après validation par le schéma.
 */
function lignesDeProjet(
  chemin: string,
  table: NomTable,
  niveau: Niveau,
  creation: z.ZodObject<z.ZodRawShape>,
  modification: z.ZodObject<z.ZodRawShape>,
  avantEcriture?: (req: Request, champs: Record<string, unknown>, creation: boolean) => void | Promise<void>
) {
  const garde = requireModule('projets', niveau);
  projetsRouter.post(
    `/:id/${chemin}`,
    garde,
    traiter(async (req, res) => {
      const parsed = creation.safeParse(req.body);
      if (!parsed.success) return invalide(res);
      if (!(await projetExiste(req.params.id, res))) return;
      const champs: Record<string, unknown> = { ...parsed.data };
      await avantEcriture?.(req, champs, true);
      const ligne = await insererUn(table, { ...champs, projetId: req.params.id });
      res.json({ ok: true, message: 'Ajouté', ligne });
    })
  );
  projetsRouter.put(
    `/:id/${chemin}/:ligne`,
    garde,
    traiter(async (req, res) => {
      const parsed = modification.partial().safeParse(req.body);
      if (!parsed.success || Object.keys(parsed.data).length === 0) return invalide(res);
      const champs: Record<string, unknown> = { ...parsed.data };
      await avantEcriture?.(req, champs, false);
      const { texte: set, params } = clauseSet(table, champs, 3);
      const n = await executer(`UPDATE ${table} SET ${set} WHERE id = $1 AND projet_id = $2`, [req.params.ligne, req.params.id, ...params]);
      if (n === 0) return void res.status(404).json({ ok: false, message: 'Ligne introuvable' });
      res.json({ ok: true, message: 'Enregistré' });
    })
  );
  projetsRouter.delete(
    `/:id/${chemin}/:ligne`,
    garde,
    traiter(async (req, res) => {
      const n = await executer(`DELETE FROM ${table} WHERE id = $1 AND projet_id = $2`, [req.params.ligne, req.params.id]);
      if (n === 0) return void res.status(404).json({ ok: false, message: 'Ligne introuvable' });
      res.json({ ok: true, message: 'Supprimé' });
    })
  );
}

const role = z.string().trim().max(40);
const schemaTache = z.object({
  decalage: z.number().int().min(-730).max(365),
  libelle: texte(300).min(1),
  porte: role.min(1),
  faitRole: role,
  valideRole: role,
  informe: z.array(role).max(20),
  livrable: texte(300),
  bloquante: z.boolean(),
  incompressibleJours: z.number().int().min(0).max(730).nullable(),
  fait: z.boolean(),
});
lignesDeProjet(
  'taches',
  'projet_taches',
  'contribution',
  schemaTache.pick({ decalage: true, libelle: true, porte: true, bloquante: true, livrable: true }).partial({ bloquante: true, livrable: true }),
  schemaTache,
  async (req, champs) => {
    // Trace de qui a soldé la tâche et quand.
    if (champs.fait === true) Object.assign(champs, { faitPar: req.session!.nom, faitLe: new Date() });
    if (champs.fait === false) Object.assign(champs, { faitPar: '', faitLe: null });
    // Jalon d'origine d'une échéance : premier jalon du squelette qui la suit.
    if (typeof champs.decalage === 'number') champs.jalon = await jalonDuDecalage(champs.decalage);
  }
);

/** Jalon d'origine d'une échéance : premier jalon du squelette qui la suit (même règle que l'ajout d'une tâche). */
export async function jalonDuDecalage(decalage: number): Promise<string> {
  const ref = await lireReferentiel();
  const tries = [...ref.jalons].sort((a, b) => a.offset - b.offset);
  return (tries.find((j) => j.offset >= decalage) ?? tries[tries.length - 1]).code;
}

/** Relance du « P » d'une tâche par courriel. */
projetsRouter.post(
  '/:id/taches/:ligne/relance',
  contribution,
  traiter(async (req, res) => {
    const projet = await requeteUne<{ titre: string; jauge: number | null; criteres: string[]; roles: Record<string, Personne>; dateJour: string }>(
      'SELECT titre, jauge, criteres, roles, date_jour FROM projets WHERE id = $1',
      [req.params.id]
    );
    const tache = await requeteUne<{ libelle: string; porte: string; decalage: number }>('SELECT libelle, porte, decalage FROM projet_taches WHERE id = $1 AND projet_id = $2', [
      req.params.ligne,
      req.params.id,
    ]);
    if (!projet || !tache) return void res.status(404).json({ ok: false, message: 'Tâche introuvable' });
    const ref = await lireReferentiel();
    const { niveau } = calculerNiveau(ref, projet.jauge, projet.criteres);
    const tenu = roleTenu(ref, niveau, tache.porte);
    const personne = projet.roles[tenu];
    const libelleRole = ref.roles.find((r) => r.code === tenu)?.libelle ?? tenu;
    if (!personne?.utilisateurId) {
      throw new ErreurMetier(`Aucun compte n'est désigné pour le rôle « ${libelleRole} » : désignez la personne dans l'onglet Équipe`);
    }
    const compte = await requeteUne<{ email: string; nom: string }>("SELECT email, nom FROM utilisateurs WHERE id = $1 AND statut <> 'Suspendu'", [personne.utilisateurId]);
    if (!compte) throw new ErreurMetier(`Le compte de ${personne.nom} n'est pas actif`);
    const echeance = decalerJour(projet.dateJour, tache.decalage);
    void notifier(
      [compte.email],
      `Relance — ${projet.titre} : ${tache.libelle}`,
      [
        `Bonjour ${compte.nom},`,
        `${req.session!.nom} vous relance sur la tâche « ${tache.libelle} » du projet « ${projet.titre} », dont vous êtes responsable (${libelleRole}).`,
        `Échéance : ${echeance.split('-').reverse().join('/')}.`,
      ],
      `/projets/${req.params.id}?onglet=pilotage`
    );
    await executer('UPDATE projet_taches SET relance_le = now() WHERE id = $1', [req.params.ligne]);
    await consigner(identiteDeRequete(req), 'projets_relance', `${projet.titre} · ${tache.libelle}`, { destinataire: compte.nom });
    res.json({ ok: true, message: `Relance envoyée à ${compte.nom}` });
  })
);

function decalerJour(jourJ: string, jours: number): string {
  const [a, m, j] = jourJ.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, j + jours)).toISOString().slice(0, 10);
}

// --- Jalons : portillons ----------------------------------------------------------------------------

/**
 * Franchit un jalon : la question de passage a reçu un « oui ». Réservé au valideur désigné pour ce
 * jalon (ou à un compte de niveau Validation). Refusé tant qu'une tâche bloquante du jalon n'est pas faite.
 */
projetsRouter.post(
  '/:id/jalons/:code/franchir',
  contribution,
  traiter(async (req, res) => {
    const commentaire = z.string().trim().max(2000).default('').parse(req.body?.commentaire ?? '');
    const projet = await requeteUne<{ titre: string; jauge: number | null; criteres: string[]; roles: Record<string, Personne> }>(
      'SELECT titre, jauge, criteres, roles FROM projets WHERE id = $1',
      [req.params.id]
    );
    if (!projet) return void res.status(404).json({ ok: false, message: 'Projet introuvable' });
    const ref = await lireReferentiel();
    const { niveau } = calculerNiveau(ref, projet.jauge, projet.criteres);
    const jalon = jalonsActifs(ref, niveau).find((j) => j.code === req.params.code);
    if (!jalon) throw new ErreurMetier(`Le jalon ${req.params.code} n'est pas actif au niveau N${niveau}`);
    const valideur = roleTenu(ref, niveau, jalon.valideur);
    const designe = projet.roles[valideur]?.utilisateurId === req.session!.userId;
    if (!designe && !peut(req.session, 'projets', 'validation')) {
      const libelle = ref.roles.find((r) => r.code === valideur)?.libelle ?? valideur;
      throw new ErreurMetier(`Ce jalon est validé par le rôle « ${libelle} »`);
    }
    // Portillons dans l'ordre : le jalon actif précédent doit être franchi.
    const actifs = jalonsActifs(ref, niveau);
    const precedent = actifs[actifs.findIndex((j) => j.code === jalon.code) - 1];
    if (precedent && !(await requeteUne('SELECT 1 FROM projet_jalons WHERE projet_id = $1 AND code = $2', [req.params.id, precedent.code]))) {
      throw new ErreurMetier(`Franchissez d'abord le jalon ${precedent.code} « ${precedent.libelle} »`);
    }
    const taches = await requete<{ libelle: string; jalon: string }>('SELECT libelle, jalon FROM projet_taches WHERE projet_id = $1 AND bloquante AND NOT fait', [
      req.params.id,
    ]);
    const ouvertes = taches.filter((t) => jalonDeRattachement(ref, niveau, t.jalon) === jalon.code);
    if (ouvertes.length) {
      throw new ErreurMetier(`Jalon non franchissable : ${ouvertes.length} tâche(s) bloquante(s) non faite(s) (${ouvertes.map((t) => t.libelle).slice(0, 3).join(' ; ')})`);
    }
    await executer(
      `INSERT INTO projet_jalons (projet_id, code, decide_par, commentaire) VALUES ($1, $2, $3, $4)
       ON CONFLICT (projet_id, code) DO UPDATE SET decide_par = EXCLUDED.decide_par, commentaire = EXCLUDED.commentaire`,
      [req.params.id, jalon.code, req.session!.nom, commentaire]
    );
    await consigner(identiteDeRequete(req), 'projets_jalon', `${projet.titre} · ${jalon.code}`, { commentaire });
    res.json({ ok: true, message: `Jalon ${jalon.code} « ${jalon.libelle} » franchi` });
  })
);

projetsRouter.delete(
  '/:id/jalons/:code',
  validation,
  traiter(async (req, res) => {
    const n = await executer('DELETE FROM projet_jalons WHERE projet_id = $1 AND code = $2', [req.params.id, req.params.code]);
    if (n === 0) return void res.status(404).json({ ok: false, message: 'Jalon non franchi' });
    await consigner(identiteDeRequete(req), 'projets_jalon_rouvert', `${req.params.id} · ${req.params.code}`);
    res.json({ ok: true, message: 'Jalon rouvert' });
  })
);

const schemaDemarche = z.object({
  decalage: z.number().int().min(-730).max(365),
  libelle: texte(300).min(1),
  statut: z.enum(['a_faire', 'depose', 'obtenu', 'na']),
  note: texte(1000),
});
lignesDeProjet('demarches', 'projet_demarches', 'contribution', schemaDemarche.pick({ decalage: true, libelle: true }), schemaDemarche);

const schemaPrestataire = z.object({
  nom: texte(200).min(1),
  prestation: texte(),
  contact: texte(),
  arrivee: texte(40),
  depart: texte(40),
  montant: z.number().min(0).max(100_000_000).nullable(),
  lien: z.union([z.literal(''), z.string().trim().url().max(1000)]),
  pieces: z.object(Object.fromEntries(PIECES.map(([code]) => [code, z.boolean().optional()]))),
});
lignesDeProjet('prestataires', 'projet_prestataires', 'contribution', schemaPrestataire.pick({ nom: true, prestation: true }), schemaPrestataire);

const schemaBudget = z.object({
  poste: texte(200).min(1),
  prevu: z.number().min(-100_000_000).max(100_000_000),
  realise: z.number().min(-100_000_000).max(100_000_000),
});
lignesDeProjet('budget', 'projet_budget', 'validation', schemaBudget.pick({ poste: true }), schemaBudget);

// --- Matériel réservé ----------------------------------------------------------------------------

/** Réserve une quantité d'un article (0 retire la réservation). */
projetsRouter.put(
  '/:id/materiel',
  contribution,
  traiter(async (req, res) => {
    const parsed = z
      .object({ articleId: z.string().min(1), quantite: z.number().int().min(0).max(1_000_000) })
      .safeParse(req.body);
    if (!parsed.success) return invalide(res);
    if (!(await projetExiste(req.params.id, res))) return;
    await reserver(req.params.id, [parsed.data]);
    res.json({ ok: true, message: 'Réservation enregistrée' });
  })
);

/** Reporte dans la réservation les quantités comptées sur le plan d'implantation (par code d'article). */
projetsRouter.post(
  '/:id/materiel/depuis-plan',
  contribution,
  traiter(async (req, res) => {
    const parsed = z.record(z.string(), z.number().int().min(0).max(1_000_000)).safeParse(req.body?.quantites);
    if (!parsed.success) return invalide(res);
    if (!(await projetExiste(req.params.id, res))) return;
    const articles = await requete<{ _id: string; code: string }>('SELECT id, code FROM materiel_articles WHERE code = ANY($1)', [
      Object.keys(parsed.data),
    ]);
    await reserver(
      req.params.id,
      articles.map((a) => ({ articleId: a._id, quantite: parsed.data[a.code] }))
    );
    res.json({ ok: true, message: 'Réservation mise à jour d’après le plan' });
  })
);

async function reserver(projetId: string, lignes: { articleId: string; quantite: number }[]) {
  await transaction(async (client) => {
    for (const l of lignes) {
      if (l.quantite === 0) {
        await executer('DELETE FROM projet_materiel WHERE projet_id = $1 AND article_id = $2', [projetId, l.articleId], client);
      } else {
        // Un article proposé mais encore inactif (stock du parc non saisi) n'est pas réservable.
        const article = await requeteUne<{ nom: string; actif: boolean }>('SELECT nom, actif FROM materiel_articles WHERE id = $1', [l.articleId], client);
        if (!article) throw new ErreurMetier('Article de matériel introuvable');
        if (!article.actif) {
          throw new ErreurMetier(`« ${article.nom} » n'est pas encore réservable : saisissez d'abord son stock dans le catalogue du matériel`);
        }
        await executer(
          `INSERT INTO projet_materiel (projet_id, article_id, quantite) VALUES ($1, $2, $3)
           ON CONFLICT (projet_id, article_id) DO UPDATE SET quantite = EXCLUDED.quantite`,
          [projetId, l.articleId, l.quantite],
          client
        );
      }
    }
  });
}

// --- Plan d'implantation -------------------------------------------------------------------------

projetsRouter.get(
  '/:id/plans',
  lecture,
  traiter(async (req, res) => {
    const plans = await requete<{ _id: string; libelle: string | null; document: object; auteurNom: string; createdAt: Date }>(
      'SELECT * FROM projet_plans WHERE projet_id = $1 ORDER BY created_at DESC',
      [req.params.id]
    );
    res.json({
      courant: plans.find((p) => p.libelle === null)?.document ?? null,
      versions: plans
        .filter((p) => p.libelle !== null)
        .map((p) => ({ ...p.document, _id: p._id, label: p.libelle, creeLe: p.createdAt.toISOString().slice(0, 10), auteur: p.auteurNom })),
    });
  })
);

const schemaPlan = z.object({
  bounds: z.object({ w: z.number().positive().max(100_000), h: z.number().positive().max(100_000) }),
  items: z.array(z.record(z.string(), z.unknown())).max(20_000),
  bg: z.record(z.string(), z.unknown()).nullable(),
  densite: z.number().min(0).max(10),
});

projetsRouter.put(
  '/:id/plans/courant',
  contribution,
  traiter(async (req, res) => {
    const parsed = schemaPlan.passthrough().safeParse(req.body);
    if (!parsed.success) return invalide(res);
    if (!(await projetExiste(req.params.id, res))) return;
    await executer(
      `INSERT INTO projet_plans (projet_id, libelle, document, auteur_nom) VALUES ($1, NULL, $2, $3)
       ON CONFLICT (projet_id) WHERE libelle IS NULL DO UPDATE SET document = EXCLUDED.document, auteur_nom = EXCLUDED.auteur_nom`,
      [req.params.id, JSON.stringify(parsed.data), req.session!.nom]
    );
    res.json({ ok: true });
  })
);

/** Fige une version du plan (à chaque réunion jalon). */
projetsRouter.post(
  '/:id/plans/versions',
  contribution,
  traiter(async (req, res) => {
    const parsed = schemaPlan.passthrough().extend({ label: texte(200).min(1) }).safeParse(req.body);
    if (!parsed.success) return invalide(res);
    if (!(await projetExiste(req.params.id, res))) return;
    const { label, ...document } = parsed.data;
    delete (document as Record<string, unknown>).creeLe;
    await insererUn('projet_plans', { projetId: req.params.id, libelle: label, document, auteurNom: req.session!.nom });
    res.json({ ok: true, message: 'Version figée' });
  })
);

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 40 * 1024 * 1024 } });
const TYPES_FICHIERS = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];

/** Dépôt d'un fichier du projet (fond de plan, pièce) sur le stockage S3. */
projetsRouter.post(
  '/:id/fichiers',
  contribution,
  upload.single('fichier'),
  traiter(async (req, res) => {
    if (!stockageActif()) throw new ErreurMetier('Stockage des fichiers non configuré : contactez un super-administrateur');
    if (!req.file) return invalide(res, 'Aucun fichier reçu');
    if (!TYPES_FICHIERS.includes(req.file.mimetype)) throw new ErreurMetier('Format non pris en charge : PDF, PNG, JPEG ou WebP');
    if (!(await projetExiste(req.params.id, res))) return;
    const fichier = await enregistrerFichier({
      contenu: req.file.buffer,
      nomOrigine: req.file.originalname,
      typeMime: req.file.mimetype,
      module: 'projets',
      rattachement: req.params.id,
      deposePar: req.session!.userId,
    });
    res.json({ ok: true, id: fichier._id, url: `/api/fichiers/${fichier._id}` });
  })
);

// --- Demandes d'événement ------------------------------------------------------------------------

const schemaDemande = z.object({
  intitule: texte(300).min(1),
  structure: texte(300).min(1),
  contact: texte(300).min(1),
  dateSouhaitee: jour,
  lieu: texte().default(''),
  type: z.enum(CODES_TYPES).nullable().default(null),
  criteres: z.array(z.string().max(40)).max(40).default([]),
  jauge: z.number().int().min(0).max(10_000_000).nullable().default(null),
  besoins: z.array(texte(100)).max(20).default([]),
  description: texte(5000).default(''),
});

function lienApp(chemin: string) {
  return `${config.appUrl.replace(/\/$/, '')}${chemin}`;
}

async function notifier(to: string[], sujet: string, lignes: string[], chemin: string) {
  if (to.length === 0) return;
  const echapper = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  await envoyerEmail({
    to,
    subject: sujet,
    text: [...lignes, '', lienApp(chemin)].join('\n'),
    html: `${lignes.map((l) => `<p>${echapper(l)}</p>`).join('')}<p><a href="${lienApp(chemin)}">Ouvrir DK Événementiel</a></p>`,
  }).catch((err) => console.error('[projets] Échec de notification :', err));
}

/** Dépôt d'une demande d'événement : ouvert à tout compte ayant accès au module. */
projetsRouter.post(
  '/demandes',
  lecture,
  traiter(async (req, res) => {
    const parsed = schemaDemande.safeParse(req.body);
    if (!parsed.success) return invalide(res);
    const demande = await insererUn<{ _id: string; intitule: string; dateSouhaitee: string }>('projet_demandes', {
      ...parsed.data,
      demandeurId: req.session!.userId,
      demandeurNom: req.session!.nom,
    });
    await consigner(identiteDeRequete(req), 'projets_demande', demande.intitule);
    const valideurs = await requete<{ email: string }>(
      `SELECT DISTINCT u.email FROM utilisateurs u JOIN droits_modules d ON d.utilisateur_id = u.id
        WHERE d.module = 'projets' AND d.niveau IN ('validation', 'administration') AND u.statut <> 'Suspendu'`
    );
    const destinataires = valideurs.length
      ? valideurs.map((v) => v.email)
      : (await requete<{ email: string }>("SELECT email FROM utilisateurs WHERE super_admin AND statut <> 'Suspendu'")).map((a) => a.email);
    void notifier(
      destinataires,
      `Nouvelle demande d'événement — ${demande.intitule}`,
      [`${req.session!.nom} (${parsed.data.structure}) demande « ${demande.intitule} » pour le ${parsed.data.dateSouhaitee.split('-').reverse().join('/')}.`],
      '/projets/demandes'
    );
    res.json({ ok: true, message: 'Demande envoyée. Vous pouvez suivre son instruction ci-dessous.' });
  })
);

projetsRouter.get(
  '/demandes/miennes',
  lecture,
  traiter(async (req, res) => {
    const demandes = await requete(
      `SELECT d.*, p.titre AS projet_titre,
              (SELECT round(100.0 * count(*) FILTER (WHERE t.fait) / NULLIF(count(*), 0)) FROM projet_taches t WHERE t.projet_id = d.projet_id) AS avancement
         FROM projet_demandes d LEFT JOIN projets p ON p.id = d.projet_id
        WHERE d.demandeur_id = $1 ORDER BY d.created_at DESC`,
      [req.session!.userId]
    );
    res.json({ demandes });
  })
);

projetsRouter.get(
  '/demandes/toutes',
  validation,
  traiter(async (_req, res) => {
    res.json({ demandes: await requete('SELECT * FROM projet_demandes ORDER BY created_at DESC LIMIT 500') });
  })
);

async function demandeEnCours(id: string) {
  const demande = await requeteUne<{
    _id: string;
    intitule: string;
    statut: string;
    demandeurId: string | null;
    demandeurNom: string;
    structure: string;
    dateSouhaitee: string;
    lieu: string;
    type: (typeof CODES_TYPES)[number] | null;
    criteres: string[];
    jauge: number | null;
    description: string;
    besoins: string[];
    createdAt: Date;
  }>('SELECT * FROM projet_demandes WHERE id = $1', [id]);
  if (!demande) throw new ErreurMetier('Demande introuvable');
  if (demande.statut !== 'nouvelle' && demande.statut !== 'instruction') throw new ErreurMetier('Demande déjà traitée');
  return demande;
}

async function notifierDemandeur(demandeurId: string | null, sujet: string, message: string) {
  if (!demandeurId) return;
  const compte = await requeteUne<{ email: string }>("SELECT email FROM utilisateurs WHERE id = $1 AND statut <> 'Suspendu'", [demandeurId]);
  if (compte) void notifier([compte.email], sujet, [message], '/projets/deposer');
}

projetsRouter.post(
  '/demandes/:id/instruction',
  validation,
  traiter(async (req, res) => {
    const demande = await demandeEnCours(req.params.id);
    await executer("UPDATE projet_demandes SET statut = 'instruction' WHERE id = $1", [demande._id]);
    res.json({ ok: true, message: 'Demande passée en instruction' });
  })
);

/**
 * Acceptation : crée le projet et son rétroplanning ; l'inscription date du dépôt de la demande. Sur
 * option, inscrit aussi la manifestation au calendrier (statut « À valider », pour l'arbitrage
 * habituel) et y relie le projet.
 */
projetsRouter.post(
  '/demandes/:id/accepter',
  validation,
  traiter(async (req, res) => {
    const reponse = z.string().trim().max(2000).default('').parse(req.body?.reponse ?? '');
    const inscrire = req.body?.inscrireCalendrier === true;
    const demande = await demandeEnCours(req.params.id);
    const besoins = demande.besoins.length ? `\nBesoins identifiés : ${demande.besoins.join(', ')}.` : '';
    const projet = await creerProjet({
      titre: demande.intitule,
      type: demande.type,
      criteres: demande.criteres,
      dateJour: demande.dateSouhaitee,
      dateFin: null,
      lieu: demande.lieu,
      jauge: demande.jauge,
      referent: '',
      demandeur: `${demande.demandeurNom} (${demande.structure})`,
      description: `${demande.description}${besoins}`.trim(),
      inscritLe: demande.createdAt.toISOString().slice(0, 10),
      demandeId: demande._id,
    });
    if (inscrire) {
      await inscrireEtRelier(projet._id, { nom: demande.intitule, debut: demande.dateSouhaitee, fin: null, lieu: demande.lieu, organisateur: demande.structure });
    }
    await executer("UPDATE projet_demandes SET statut = 'acceptee', reponse = $2, projet_id = $3 WHERE id = $1", [
      demande._id,
      reponse,
      projet._id,
    ]);
    await consigner(identiteDeRequete(req), 'projets_acceptation_demande', demande.intitule, { inscritAuCalendrier: inscrire });
    await notifierDemandeur(demande.demandeurId, `Demande acceptée — ${demande.intitule}`, `Votre demande « ${demande.intitule} » est acceptée.${reponse ? ` ${reponse}` : ''}`);
    res.json({
      ok: true,
      message: inscrire ? 'Projet créé et manifestation inscrite au calendrier (à valider)' : 'Projet créé avec son rétroplanning',
      projetId: projet._id,
    });
  })
);

projetsRouter.post(
  '/demandes/:id/refuser',
  validation,
  traiter(async (req, res) => {
    const reponse = z.string().trim().min(1).max(2000).safeParse(req.body?.reponse);
    if (!reponse.success) throw new ErreurMetier('Indiquez le motif du refus');
    const demande = await demandeEnCours(req.params.id);
    await executer("UPDATE projet_demandes SET statut = 'refusee', reponse = $2 WHERE id = $1", [demande._id, reponse.data]);
    await consigner(identiteDeRequete(req), 'projets_refus_demande', demande.intitule);
    await notifierDemandeur(demande.demandeurId, `Demande refusée — ${demande.intitule}`, `Votre demande « ${demande.intitule} » n'est pas retenue. ${reponse.data}`);
    res.json({ ok: true, message: 'Demande refusée' });
  })
);
