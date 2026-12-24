// Prépare un quartier voisin à l'écart de la page, pour que la vue 3D reste fluide pendant le calcul.
// Un quartier préparé est gardé sur le poste : trois secondes de calcul la première fois, une lecture ensuite.
self.window = self;
const FICHIERS = ['toits3d.js', 'edifices.js', 'tunnels.js', 'lieux.js', 'voirie.js', 'facades-relevees.js', 'releves-digue.js', 'releves-ville.js', 'releves-equipements.js', 'commerces-releves.js', 'habillage.js'];
importScripts(...FICHIERS);

const JOUR = 86400000, MAX = 240;
/** Empreinte des scripts de préparation : dès que l'un d'eux change, les quartiers gardés ne servent plus. */
const empreinte = (async () => {
  const t = await Promise.all([...FICHIERS, 'ville-atelier.js'].map((f) => fetch(f).then((r) => (r.ok ? r.text() : Promise.reject(new Error(f))))));
  const h = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(t.join('\n')));
  return [...new Uint8Array(h)].slice(0, 8).map((o) => o.toString(16).padStart(2, '0')).join('');
})().catch(() => null);
const promettre = (r) => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const base = new Promise((ok) => {
  try {
    const r = indexedDB.open('plan-quartiers', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('q').createIndex('le', 'le');
    r.onsuccess = () => ok(r.result);
    r.onerror = r.onblocked = () => ok(null);
  } catch { ok(null); } // navigation privée ou stockage refusé : tout se recalcule, comme avant
});
const magasin = async (mode) => { const b = await base; return b && b.transaction('q', mode).objectStore('q'); };
const cleDe = async (s, i, j) => { const e = await empreinte; return e && [s.x, s.y, i, j, e].join(); };

const lire = async (cle) => {
  const m = cle && (await magasin('readonly')), g = m && (await promettre(m.get(cle)));
  if (!g || Date.now() > g.fin) return null;
  const [photo, herbe] = await Promise.all([createImageBitmap(g.photo), createImageBitmap(g.herbe)]), q = g.q;
  if (g.relief) q.relief.d = new Uint8ClampedArray(await new Response(g.relief.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  q.env.photo = photo;
  q.env.herbe = herbe;
  return q;
};
const garder = async (cle, q, photo, herbe, d) => {
  const [p, h, r] = await Promise.all([
    photo.convertToBlob({ type: 'image/jpeg', quality: 0.93 }), herbe.convertToBlob(),
    d && new Response(new Blob([d]).stream().pipeThrough(new CompressionStream('gzip'))).blob(),
  ]);
  // Sans les relevés de voirie, le quartier attend mieux : on ne le garde qu'une heure
  const le = Date.now(), m = await magasin('readwrite');
  if (!m) return;
  await promettre(m.put({ le, fin: le + (q.env.voi ? 14 * JOUR : JOUR / 24), q, photo: p, herbe: h, relief: r || null }, cle));
};
/** Une fois par ouverture : ôte les quartiers périmés ou d'une version passée, puis les plus anciens. */
const ranger = async () => {
  const e = await empreinte, m = e && (await magasin('readwrite'));
  if (!m) return;
  const cles = [], limite = Date.now() - 14 * JOUR;
  await new Promise((ok) => { const r = m.index('le').openKeyCursor(); r.onsuccess = () => { const c = r.result; if (!c) return ok(); if (c.key < limite || !String(c.primaryKey).endsWith(e)) m.delete(c.primaryKey); else cles.push(c.primaryKey); c.continue(); }; r.onerror = () => ok(); });
  for (const c of cles.slice(0, Math.max(0, cles.length - MAX))) m.delete(c);
};
setTimeout(() => ranger().catch(() => null), 20000);

/** Relief et bâtiments du quartier de départ, envoyés une fois, pour modéliser ses toits ici plutôt que dans la page. */
let socle = null;
self.onmessage = async ({ data: { n, site, i, j, socle: s, B, toits, seul } }) => {
  if (s) { socle = { rel: s, B }; return; }
  try {
    if (toits) {
      const l = toits.map((k) => socle.B[k]);
      Toits3D.poser(l, socle.rel, socle.B);
      return self.postMessage({ n, q: l.map((b) => [b.toit, b.verre]) });
    }
    const cle = await cleDe(site, i, j).catch(() => null), garde = await lire(cle).catch(() => null);
    if (seul && garde) return self.postMessage({ n, q: true }); // préparation d'avance : seule la mise en réserve compte
    if (garde) return self.postMessage({ n, q: garde }, [garde.env.photo, garde.env.herbe, ...(garde.relief ? [garde.relief.d.buffer] : [])]);
    const q = await LieuxIGN.voisin(site, i, j), { photo, herbe } = q.env, d = q.relief?.d;
    [q.env.photo, q.env.herbe] = await Promise.all([createImageBitmap(photo), createImageBitmap(herbe)]);
    if (!seul) self.postMessage({ n, q }, [q.env.photo, q.env.herbe]);
    if (!cle || !q.entier) return seul && self.postMessage({ n, q: true });
    q.env.photo = q.env.herbe = null;
    if (d) q.relief.d = null;
    await garder(cle, q, photo, herbe, d).catch((e) => console.warn('Quartier non gardé', e));
    if (seul) self.postMessage({ n, q: true });
  } catch (e) {
    self.postMessage({ n, erreur: String(e?.message || e) });
  }
};
