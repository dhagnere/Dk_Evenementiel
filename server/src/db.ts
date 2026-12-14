import pg from 'pg';
import path from 'node:path';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// server/migrations, que le code tourne depuis src/ (tsx) ou dist/ (build).
const DOSSIER_MIGRATIONS = path.join(__dirname, '..', 'migrations');

// COUNT(*) et autres bigint arrivent en texte par défaut (pour ne pas perdre de précision au-delà de
// 2^53) : aucun compteur de l'appli n'approche cette limite, on les convertit en nombre.
pg.types.setTypeParser(pg.types.builtins.INT8, (valeur) => parseInt(valeur, 10));
// Idem pour numeric (montants et prix du module Stock) : deux décimales suffisent largement à
// la précision d'un nombre JavaScript.
pg.types.setTypeParser(pg.types.builtins.NUMERIC, (valeur) => parseFloat(valeur));
// Une colonne date (jour civil, sans heure) reste une chaîne AAAA-MM-JJ : la convertir en Date
// la décalerait selon le fuseau du serveur.
pg.types.setTypeParser(pg.types.builtins.DATE, (valeur) => valeur);

/**
 * Paramètres de connexion. Chiffrement :
 * - DATABASE_CA_CERT (contenu PEM du certificat de l'autorité de l'hébergeur) : connexion chiffrée et
 *   certificat vérifié avec cette autorité, la configuration recommandée en production ;
 * - DATABASE_SSL=no-verify : chiffrée sans vérification du certificat, en dépannage seulement ;
 * - sinon, ce que dit l'URL (sslmode). Avec la bibliothèque pg, sslmode=require ou prefer vérifie
 *   le certificat avec les autorités publiques.
 * Quand l'un des deux réglages est présent, il remplace le sslmode de l'URL (qui sinon l'emporterait).
 */
function parametresConnexion(): pg.PoolConfig {
  const { databaseCaCert, databaseSsl } = config;
  if (!databaseCaCert && databaseSsl !== 'no-verify') return { connectionString: config.databaseUrl };
  const url = new URL(config.databaseUrl);
  for (const cle of ['sslmode', 'sslrootcert', 'uselibpqcompat']) url.searchParams.delete(cle);
  return {
    connectionString: url.toString(),
    ssl: databaseCaCert ? { ca: databaseCaCert.replace(/\\n/g, '\n'), rejectUnauthorized: true } : { rejectUnauthorized: false },
  };
}

export const pool = new pg.Pool(parametresConnexion());

/** Le pool, ou un client déjà engagé dans une transaction : les deux exposent `query`. */
export type Executant = pg.Pool | pg.PoolClient;

/** Ligne telle que renvoyée par l'API : clés en camelCase, clé primaire sous `_id`. */
export type Ligne = Record<string, unknown>;

const versCamel = (nom: string) => nom.replace(/_([a-z])/g, (_, lettre: string) => lettre.toUpperCase());
const versSnake = (nom: string) => nom.replace(/[A-Z]/g, (lettre) => `_${lettre.toLowerCase()}`);

/**
 * Convertit une ligne SQL au format attendu par le client (hérité de MongoDB) : `date_clef` devient
 * `dateClef`, `id` devient `_id`.
 */
export function enObjet(ligne: Record<string, unknown>): Ligne {
  const objet: Ligne = {};
  for (const [cle, valeur] of Object.entries(ligne)) {
    objet[cle === 'id' ? '_id' : versCamel(cle)] = valeur;
  }
  return objet;
}

/** Exécute une requête paramétrée et renvoie les lignes converties par `enObjet`. */
export async function requete<T = Ligne>(texte: string, params: unknown[] = [], executant: Executant = pool): Promise<T[]> {
  const resultat = await executant.query(texte, params);
  return resultat.rows.map(enObjet) as T[];
}

/** Exécute une requête sans lignes à renvoyer (UPDATE, DELETE…) et renvoie le nombre de lignes touchées. */
export async function executer(texte: string, params: unknown[] = [], executant: Executant = pool): Promise<number> {
  const resultat = await executant.query(texte, params);
  return resultat.rowCount ?? 0;
}

/** Variante de `requete` pour une seule ligne attendue (ou aucune). */
export async function requeteUne<T = Ligne>(texte: string, params: unknown[] = [], executant: Executant = pool): Promise<T | null> {
  const lignes = await requete<T>(texte, params, executant);
  return lignes[0] ?? null;
}

/** Exécute `fn` dans une transaction : tout est validé ensemble, ou rien en cas d'erreur. */
export async function transaction<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const resultat = await fn(client);
    await client.query('COMMIT');
    return resultat;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Colonnes modifiables de chaque table, en camelCase (`_id` = clé primaire). Sert de liste blanche :
 * seuls ces noms peuvent finir dans le texte SQL généré par `inserer` et `clauseSet`, les valeurs
 * passant toujours en paramètres.
 */
const TABLES = {
  evenements: {
    colonnes: [
      '_id', 'eventId', 'nom', 'dateClef', 'dateDeDebut', 'dateDeFin', 'lieu', 'latitude', 'longitude',
      'statutGeocodage', 'quartier', 'pilote', 'directionPilote', 'organisateur', 'nature', 'niveau', 'type',
      'statut', 'tardive', 'reprog', 'validationTechnique', 'validationPolitique', 'validParDateClef',
      'statutDimport', 'createdAt', 'updatedAt',
    ],
    json: [],
  },
  utilisateurs: {
    colonnes: [
      '_id', 'nom', 'email', 'superAdmin', 'directionId', 'statut', 'hash', 'sel', 'derniereConnexion', 'createdAt',
      'updatedAt',
    ],
    json: [],
  },
  droits_modules: {
    colonnes: ['utilisateurId', 'module', 'niveau', 'createdAt', 'updatedAt'],
    json: [],
  },
  directions: {
    colonnes: ['_id', 'nom', 'actif', 'createdAt', 'updatedAt'],
    json: [],
  },
  parametres: {
    colonnes: ['cle', 'valeur', 'createdAt', 'updatedAt'],
    json: ['valeur'],
  },
  stock_articles: {
    colonnes: [
      '_id', 'reference', 'libelle', 'famille', 'categorie', 'emplacement', 'fournisseur', 'delaiJours',
      'stockPhysique', 'stockReserve', 'seuil', 'pmp', 'prixAchat', 'tauxTva', 'aValoriser', 'actif', 'createdAt', 'updatedAt',
    ],
    json: [],
  },
  stock_depots: {
    colonnes: ['_id', 'directionId', 'referentId', 'derniereDeclaration', 'derniereRelance', 'actif', 'createdAt', 'updatedAt'],
    json: [],
  },
  stock_demandes: {
    colonnes: [
      '_id', 'numero', 'directionId', 'directionNom', 'evenement', 'evenementId', 'articleId', 'quantite', 'dateBesoin',
      'motifTardif', 'beneficiaire', 'occasion', 'elu', 'valeur', 'circuit', 'statut', 'motifRefus', 'demandeurId',
      'demandeurNom', 'historique', 'projetId', 'evenementNom', 'evenementDebut', 'evenementFin', 'prixUnitaireLivre',
      'valeurLivree', 'remiseLe', 'tauxTvaLivre', 'createdAt', 'updatedAt',
    ],
    json: ['historique'],
  },
  stock_receptions: {
    colonnes: ['_id', 'origine', 'fournisseur', 'reference', 'date', 'lignes', 'auteurId', 'auteurNom', 'createdAt', 'updatedAt'],
    json: ['lignes'],
  },
  stock_mouvements: {
    colonnes: [
      '_id', 'numero', 'type', 'articleId', 'quantite', 'valeur', 'detail', 'motif', 'statut', 'demandeId', 'receptionId',
      'depotId', 'auteurId', 'auteurNom', 'decideurNom', 'decideLe', 'createdAt', 'updatedAt',
    ],
    json: [],
  },
  stock_registre: {
    colonnes: [
      '_id', 'dateRemise', 'beneficiaire', 'organisme', 'occasion', 'elu', 'articleId', 'quantite', 'valeur', 'demandeId',
      'anonymise', 'createdAt', 'updatedAt',
    ],
    json: [],
  },
  materiel_articles: {
    colonnes: ['_id', 'code', 'nom', 'unite', 'total', 'actif', 'theme', 'usage', 'createdAt', 'updatedAt'],
    json: [],
  },
  projet_demandes: {
    colonnes: [
      '_id', 'intitule', 'demandeurId', 'demandeurNom', 'structure', 'contact', 'dateSouhaitee', 'lieu', 'type', 'jauge',
      'besoins', 'description', 'statut', 'reponse', 'projetId', 'criteres', 'createdAt', 'updatedAt',
    ],
    json: ['besoins', 'criteres'],
  },
  projets: {
    colonnes: [
      '_id', 'titre', 'type', 'dateJour', 'dateFin', 'lieu', 'jauge', 'demandeur', 'referent', 'description', 'statut',
      'inscritLe', 'demandeId', 'evenementId', 'evenementNom', 'evenementDebut', 'evenementFin', 'montage', 'ouverture', 'fermeture', 'demontage', 'implantation', 'bilan',
      'criteres', 'niveau', 'roles', 'formationMode', 'formateur', 'createdAt', 'updatedAt',
    ],
    json: ['bilan', 'criteres', 'roles', 'formateur'],
  },
  projet_taches: {
    colonnes: [
      '_id', 'projetId', 'decalage', 'branche', 'libelle', 'fait', 'faitPar', 'faitLe', 'code', 'module', 'jalon', 'porte',
      'faitRole', 'valideRole', 'informe', 'livrable', 'bloquante', 'incompressibleJours', 'relanceLe', 'createdAt', 'updatedAt',
    ],
    json: ['informe'],
  },
  projet_jalons: {
    colonnes: ['projetId', 'code', 'decidePar', 'commentaire', 'createdAt', 'updatedAt'],
    json: [],
  },
  projet_demarches: {
    colonnes: ['_id', 'projetId', 'decalage', 'libelle', 'statut', 'note', 'createdAt', 'updatedAt'],
    json: [],
  },
  projet_prestataires: {
    colonnes: [
      '_id', 'projetId', 'nom', 'prestation', 'contact', 'arrivee', 'depart', 'montant', 'lien', 'pieces', 'createdAt',
      'updatedAt',
    ],
    json: ['pieces'],
  },
  projet_budget: {
    colonnes: ['_id', 'projetId', 'poste', 'prevu', 'realise', 'createdAt', 'updatedAt'],
    json: [],
  },
  projet_materiel: {
    colonnes: ['projetId', 'articleId', 'quantite', 'createdAt', 'updatedAt'],
    json: [],
  },
  projet_plans: {
    colonnes: ['_id', 'projetId', 'libelle', 'document', 'auteurNom', 'createdAt', 'updatedAt'],
    json: ['document'],
  },
  fichiers: {
    colonnes: [
      '_id', 'cleStockage', 'nomOrigine', 'typeMime', 'taille', 'module', 'rattachement', 'deposePar', 'createdAt',
      'updatedAt',
    ],
    json: [],
  },
  demandes_acces: {
    colonnes: ['_id', 'nom', 'email', 'organisation', 'motif', 'statut', 'motifRejet', 'createdAt', 'updatedAt'],
    json: [],
  },
  sauvegardes: {
    colonnes: ['_id', 'type', 'nombreEvenements', 'nombreUtilisateurs', 'evenements', 'utilisateurs', 'createdAt', 'updatedAt'],
    json: ['evenements', 'utilisateurs'],
  },
  assistant_imports: {
    colonnes: ['_id', 'genereLe', 'periode', 'compte', 'par', 'createdAt', 'updatedAt'],
    json: ['compte'],
  },
  assistant_evenements: {
    colonnes: ['code', 'nom', 'dateJour', 'lieu', 'projetId', 'createdAt', 'updatedAt', 'dossierOnedrive'],
    json: [],
  },
  assistant_dossiers: {
    colonnes: [
      'code', 'evenementCode', 'branche', 'titre', 'statut', 'priorite', 'donnees', 'converties', 'corrections', 'source', 'createdAt',
      'updatedAt',
    ],
    json: ['donnees', 'converties', 'corrections'],
  },
  assistant_mails: {
    colonnes: [
      '_id', 'numero', 'date', 'expediteur', 'objet', 'dossierCode', 'source', 'empreinte', 'sens', 'destinataires', 'dateEnvoi', 'corps',
      'consigne', 'piecesJointes', 'lien', 'classement', 'createdAt', 'updatedAt', 'rangementOutlook',
    ],
    json: ['piecesJointes'],
  },
  assistant_releve_etat: {
    colonnes: ['cle', 'uidValidity', 'dernierUid', 'createdAt', 'updatedAt'],
    json: [],
  },
  assistant_mails_supprimes: {
    colonnes: ['empreinte', 'objet', 'par', 'createdAt', 'updatedAt'],
    json: [],
  },
  assistant_config: {
    colonnes: ['cle', 'valeur', 'par', 'createdAt', 'updatedAt'],
    json: ['valeur'],
  },
  assistant_releves: {
    colonnes: [
      '_id', 'debut', 'fin', 'lus', 'nouveaux', 'doublons', 'dossiersCrees', 'analyses', 'ignores', 'pieces', 'deplaces', 'erreur', 'par',
      'createdAt', 'updatedAt',
    ],
    json: [],
  },
  assistant_prestataires: {
    colonnes: ['nom', 'domaine', 'donnees', 'createdAt', 'updatedAt'],
    json: ['donnees'],
  },
  journal_actions: {
    colonnes: ['_id', 'utilisateurId', 'utilisateurNom', 'utilisateurEmail', 'action', 'cible', 'details', 'createdAt', 'updatedAt'],
    json: ['details'],
  },
} satisfies Record<string, { colonnes: string[]; json: string[] }>;

export type NomTable = keyof typeof TABLES;

function colonneSql(table: NomTable, champ: string): string {
  if (!(TABLES[table].colonnes as string[]).includes(champ)) {
    throw new Error(`Colonne inconnue pour ${table} : ${champ}`);
  }
  return champ === '_id' ? 'id' : versSnake(champ);
}

// node-postgres transforme un tableau JS en tableau SQL : pour une colonne jsonb, on sérialise soi-même.
function valeurSql(table: NomTable, champ: string, valeur: unknown): unknown {
  return (TABLES[table].json as string[]).includes(champ) && valeur !== null ? JSON.stringify(valeur) : valeur;
}

/**
 * Prépare pour `inserer` un objet venu de l'extérieur (sauvegarde JSON, export MongoDB…) : seules les
 * colonnes connues de la table sont gardées (ce qui écarte par ex. le `__v` de Mongoose) et les
 * valeurs nulles sont retirées, la colonne prenant alors sa valeur par défaut — NULL pour une date,
 * '' ou 'attente' pour un texte obligatoire.
 */
export function preparerLigne(table: NomTable, objet: Record<string, unknown>): Ligne {
  const colonnes = TABLES[table].colonnes as string[];
  return Object.fromEntries(Object.entries(objet).filter(([cle, valeur]) => colonnes.includes(cle) && valeur !== null));
}

/** Nombre de lignes par INSERT, pour rester loin de la limite de 65 535 paramètres par requête. */
const LOT_INSERTION = 500;

/**
 * Insère des objets (champs en camelCase) et renvoie les lignes créées. Un champ absent ou
 * `undefined` prend la valeur par défaut de la colonne, comme avec Mongoose.
 */
export async function inserer<T = Ligne>(table: NomTable, objets: readonly object[], executant: Executant = pool): Promise<T[]> {
  const creees: T[] = [];
  for (let debut = 0; debut < objets.length; debut += LOT_INSERTION) {
    const lot = objets.slice(debut, debut + LOT_INSERTION) as Ligne[];
    const champs = [...new Set(lot.flatMap((o) => Object.keys(o).filter((c) => o[c] !== undefined)))];
    const params: unknown[] = [];
    const valeurs = lot.map(
      (o) =>
        `(${champs
          .map((c) => {
            if (o[c] === undefined) return 'DEFAULT';
            params.push(valeurSql(table, c, o[c]));
            return `$${params.length}`;
          })
          .join(', ')})`
    );
    const colonnes = champs.map((c) => colonneSql(table, c)).join(', ');
    const texte =
      champs.length === 0
        ? `INSERT INTO ${table} DEFAULT VALUES RETURNING *`
        : `INSERT INTO ${table} (${colonnes}) VALUES ${valeurs.join(', ')} RETURNING *`;
    creees.push(...(await requete<T>(texte, params, executant)));
  }
  return creees;
}

/** Variante de `inserer` pour un seul objet. */
export async function insererUn<T = Ligne>(table: NomTable, objet: object, executant: Executant = pool): Promise<T> {
  const [ligne] = await inserer<T>(table, [objet], executant);
  return ligne;
}

/**
 * Construit la clause `SET` d'un UPDATE à partir d'un objet (champs `undefined` ignorés). Les
 * paramètres sont numérotés à partir de `premierParam`, pour laisser la place à ceux du WHERE.
 */
export function clauseSet(table: NomTable, champs: Ligne, premierParam = 1): { texte: string; params: unknown[] } {
  const params: unknown[] = [];
  const affectations = Object.entries(champs)
    .filter(([, valeur]) => valeur !== undefined)
    .map(([champ, valeur]) => {
      params.push(valeurSql(table, champ, valeur));
      return `${colonneSql(table, champ)} = $${premierParam + params.length - 1}`;
    });
  if (affectations.length === 0) throw new Error(`Mise à jour de ${table} sans aucun champ`);
  return { texte: affectations.join(', '), params };
}

/**
 * Applique, dans l'ordre alphabétique, les fichiers de server/migrations pas encore passés. Chaque
 * fichier tourne dans sa propre transaction ; un verrou consultatif évite que deux instances du
 * serveur démarrées en même temps ne les jouent en double.
 */
export async function appliquerMigrations(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock(714230)');
    await client.query(
      'CREATE TABLE IF NOT EXISTS migrations_schema (nom text PRIMARY KEY, appliquee_le timestamptz NOT NULL DEFAULT now())'
    );
    const { rows } = await client.query<{ nom: string }>('SELECT nom FROM migrations_schema');
    const dejaFaites = new Set(rows.map((r) => r.nom));
    const fichiers = (await readdir(DOSSIER_MIGRATIONS)).filter((f) => f.endsWith('.sql')).sort();

    for (const fichier of fichiers) {
      if (dejaFaites.has(fichier)) continue;
      const sql = await readFile(path.join(DOSSIER_MIGRATIONS, fichier), 'utf-8');
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO migrations_schema (nom) VALUES ($1)', [fichier]);
        await client.query('COMMIT');
        console.log(`[db] Migration appliquée : ${fichier}`);
      } catch (err) {
        await client.query('ROLLBACK');
        throw new Error(`Échec de la migration ${fichier} : ${(err as Error).message}`);
      }
    }
  } finally {
    await client.query('SELECT pg_advisory_unlock(714230)').catch(() => undefined);
    client.release();
  }
}

let connected = false;

export async function connectDb(): Promise<void> {
  if (connected) return;
  await appliquerMigrations();
  connected = true;
  console.log(`[db] Connecté à PostgreSQL (${config.databaseUrl.replace(/\/\/.*@/, '//***@')})`);
}
