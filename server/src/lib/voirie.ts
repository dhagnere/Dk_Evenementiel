import { config } from '../config.js';
import { executer, requeteUne } from '../db.js';

/**
 * Voirie et mobilier urbain relevés dans OpenStreetMap (licence ODbL, © les contributeurs d'OpenStreetMap) : voies de bus,
 * pistes cyclables, trottoirs, passages piétons, feux, stationnements, massifs. Le relevé est lu une fois par carreau auprès
 * d'Overpass, allégé, puis gardé dans la table voirie_tuiles. Un carreau de plus de quatre mois est relu quand on le demande.
 */
const PAS_LON = 0.02;
const PAS_LAT = 0.01;
const PEREMPTION_MS = 120 * 24 * 3600 * 1000;
const AGENT = 'DkEvenementiel/1.0 (Ville de Dunkerque, usage interne ; +https://github.com/dhagnere/Dk_Evenementiel)';
/**
 * Serveur public d'Overpass, tenu par des bénévoles. Ses règles : une application identifiée, peu de requêtes, et un arrêt d'au
 * moins trente secondes quand il se dit saturé (429, 502, 504). S'il refuse l'application (403, 406), on n'insiste pas de la journée.
 */
const SERVEUR = 'https://overpass-api.de/api/interpreter';
let pauseJusqua = 0;
let raisonPause = '';
/** Dunkerque, Malo-les-Bains, Rosendaël, Saint-Pol-sur-Mer et Petite-Synthe : relevés d'avance. */
const AGGLOMERATION = { i0: 114, i1: 122, j0: 5100, j1: 5106 };

/** Ce que la vue 3D sait dessiner ; le reste des étiquettes est laissé de côté. */
const ETIQUETTES = /^(highway|footway|service|surface|lanes|oneway|width|access|bus|psv|bicycle|foot|segregated|covered|tunnel|maxheight|layer|bridge|area|amenity|parking|orientation|capacity|landuse|leisure|natural|barrier|height|crossing|crossing:markings|crossing:island|direction|traffic_signals:direction|shelter|name|historic|tourism|busway(:.*)?|cycleway(:.*)?|sidewalk(:.*)?|oneway:bicycle|indoor|motor_vehicle)$/;

interface Point { lat: number; lon: number }
interface Element {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  tags?: Record<string, string>;
  geometry?: (Point | null)[];
  members?: { type: string; role: string; geometry?: (Point | null)[] }[];
}
/** Objet allégé : identifiant, étiquettes utiles, et points en millionièmes de degré depuis le coin du carreau. */
interface Objet { id: number; t: Record<string, string>; p?: number[]; r?: number[][] }
export interface Tuile { lon: number; lat: number; n: Objet[]; l: Objet[]; s: Objet[] }

const requeteDe = (b: number[]) => `[out:json][timeout:50][bbox:${b.map((v) => v.toFixed(4)).join()}];(
way[highway];
node[highway~"^(traffic_signals|crossing|bus_stop|stop|give_way)$"];
way[amenity~"^(parking|parking_space|bicycle_parking)$"];
way[landuse~"^(grass|flowerbed|village_green|recreation_ground)$"];
way[leisure~"^(garden|park|playground)$"];
way[natural~"^(tree_row|scrub|shrubbery|sand)$"];
way[barrier~"^(hedge|fence|wall|guard_rail)$"];
node[barrier~"^(bollard|gate|lift_gate|swing_gate|block)$"];
node[amenity~"^(bench|bicycle_parking|waste_basket|bicycle_rental)$"];
relation[type=multipolygon][highway];
relation[type=multipolygon][amenity=parking];
relation[type=multipolygon][landuse=grass];
);out geom;`;

const contourFerme = (g: (Point | null)[] | undefined) => {
  const p = g?.filter((q): q is Point => !!q) ?? [];
  return p.length > 3 && p[0].lat === p[p.length - 1].lat && p[0].lon === p[p.length - 1].lon;
};

/** Assemble les morceaux d'un multipolygone en contours fermés. */
function raccorder(morceaux: Point[][]): Point[][] {
  const meme = (a: Point, b: Point) => a.lat === b.lat && a.lon === b.lon;
  const reste = morceaux.filter((m) => m.length > 1).map((m) => [...m]);
  const finis: Point[][] = [];
  while (reste.length) {
    const c = reste.pop()!;
    for (let suite = true; suite && !meme(c[0], c[c.length - 1]); ) {
      suite = false;
      for (let i = 0; i < reste.length; i++) {
        const m = reste[i];
        const bout = c[c.length - 1];
        if (!meme(m[0], bout) && !meme(m[m.length - 1], bout)) continue;
        c.push(...(meme(m[0], bout) ? m : [...m].reverse()).slice(1));
        reste.splice(i, 1);
        suite = true;
        break;
      }
    }
    if (c.length > 3) finis.push(c);
  }
  return finis;
}

export function alleger(elements: Element[], lon: number, lat: number): Tuile {
  const T: Tuile = { lon, lat, n: [], l: [], s: [] };
  const plat = (g: (Point | null)[]) => g.flatMap((p) => (p ? [Math.round((p.lon - lon) * 1e6), Math.round((p.lat - lat) * 1e6)] : []));
  for (const e of elements) {
    const t = Object.fromEntries(Object.entries(e.tags ?? {}).filter(([k]) => ETIQUETTES.test(k)).map(([k, v]) => [k, v.slice(0, 80)]));
    if (e.type === 'node' && e.lat !== undefined && e.lon !== undefined) T.n.push({ id: e.id, t, p: plat([{ lat: e.lat, lon: e.lon }]) });
    else if (e.type === 'way' && e.geometry) {
      const surface = contourFerme(e.geometry) && !t.barrier && (t.area === 'yes' || !t.highway) && t.natural !== 'tree_row';
      if (surface) T.s.push({ id: e.id, t, r: [plat(e.geometry)] });
      else T.l.push({ id: e.id, t, p: plat(e.geometry) });
    } else if (e.type === 'relation' && e.members) {
      const role = (r: string) => raccorder(e.members!.filter((m) => m.type === 'way' && (m.role || 'outer') === r).map((m) => (m.geometry ?? []).filter((q): q is Point => !!q)));
      const dehors = role('outer');
      if (dehors.length) T.s.push({ id: e.id, t, r: [...dehors, ...role('inner')].map(plat) });
    }
  }
  return T;
}

async function interroger(i: number, j: number): Promise<Tuile> {
  const lon = i * PAS_LON;
  const lat = j * PAS_LAT;
  const corps = new URLSearchParams({ data: requeteDe([lat, lon, lat + PAS_LAT, lon + PAS_LON]) });
  if (Date.now() < pauseJusqua) throw new Error(raisonPause);
  const arreter = (ms: number, raison: string) => {
    pauseJusqua = Date.now() + ms;
    raisonPause = raison;
    return new Error(raison);
  };
  let res: Response;
  try {
    res = await fetch(SERVEUR, { method: 'POST', body: corps, headers: { 'User-Agent': AGENT, Accept: 'application/json' }, signal: AbortSignal.timeout(60_000) });
  } catch (e) {
    const cause = e instanceof Error ? (e.cause instanceof Error ? e.cause.message : e.message) : String(e);
    throw arreter(60_000, `Overpass injoignable (${cause})`);
  }
  if (res.status === 403 || res.status === 406) throw arreter(24 * 3600_000, `Overpass refuse la demande (${res.status})`);
  if (!res.ok) throw arreter(60_000, `Overpass est saturé (${res.status})`);
  const texte = await res.text();
  // Un serveur en panne répond parfois 200 avec une page d'erreur, ou un relevé interrompu signalé par « remark »
  if (texte[0] !== '{') throw arreter(60_000, 'Overpass est en panne');
  const lu = JSON.parse(texte) as { elements?: Element[]; remark?: string };
  if (!Array.isArray(lu.elements) || lu.remark) throw arreter(60_000, `Overpass a interrompu le relevé (${lu.remark ?? 'réponse incomplète'})`);
  return alleger(lu.elements, lon, lat);
}

const attendre = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Un seul relevé à la fois, espacés de quatre secondes. */
let file: Promise<unknown> = Promise.resolve();
const enCours = new Map<string, Promise<Tuile>>();
function relever(i: number, j: number): Promise<Tuile> {
  const cle = `${i}_${j}`;
  const deja = enCours.get(cle);
  if (deja) return deja;
  const p = file.then(async () => {
    const t = await interroger(i, j);
    await executer('INSERT INTO voirie_tuiles (cle, donnees) VALUES ($1, $2) ON CONFLICT (cle) DO UPDATE SET donnees = EXCLUDED.donnees, releve_le = now()', [cle, JSON.stringify(t)]);
    return t;
  });
  file = p.catch(() => undefined).then(() => attendre(4000));
  enCours.set(cle, p);
  p.catch(() => undefined).finally(() => enCours.delete(cle));
  return p;
}

/** Le carreau demandé, depuis la base s'il s'y trouve. */
export async function lireTuile(i: number, j: number): Promise<Tuile> {
  const t = await requeteUne<{ donnees: Tuile; releveLe: Date }>('SELECT donnees, releve_le FROM voirie_tuiles WHERE cle = $1', [`${i}_${j}`]);
  if (!t) return relever(i, j);
  if (Date.now() - new Date(t.releveLe).getTime() > PEREMPTION_MS) relever(i, j).catch(() => undefined);
  return t.donnees;
}

/** Au premier démarrage, relève l'agglomération une fois pour toutes ; les carreaux déjà en base sont laissés. */
export function preparerVoirie(): void {
  if (!config.isProduction) return;
  setTimeout(() => {
    void (async () => {
      for (let j = AGGLOMERATION.j0; j <= AGGLOMERATION.j1; j++) {
        for (let i = AGGLOMERATION.i0; i <= AGGLOMERATION.i1; i++) {
          if (await requeteUne('SELECT cle FROM voirie_tuiles WHERE cle = $1', [`${i}_${j}`])) continue;
          await relever(i, j);
        }
      }
    })().catch((e) => console.warn('[voirie] relevé de l’agglomération suspendu :', e instanceof Error ? e.message : e)); // le reste viendra à la demande
  }, 20_000);
}
