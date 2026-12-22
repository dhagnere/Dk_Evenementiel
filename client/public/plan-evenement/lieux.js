// Carte d'un lieu quelconque : photo aérienne, plan, bâtiments, routes et eau de l'IGN (Géoplateforme, Licence Ouverte 2.0).
// Le quartier de la rue des Chaudronniers (CENTRE) garde ses fichiers préparés : toits et arbres du LiDAR, façades relevées sur photos.
window.LieuxIGN = (() => {
  const W = 640, H = 480; // emprise de la carte, en mètres
  const CENTRE = { x: 656226, y: 7104660 }; // Lambert 93, milieu du quartier préparé
  const SERVEUR = 'https://data.geopf.fr';
  const estCentre = (s) => s.x === CENTRE.x && s.y === CENTRE.y;

  /** Latitude et longitude (WGS 84) vers Lambert 93. */
  const versLambert = (lat, lon) => {
    const n = 0.725607765053267, c = 11754255.426096, e = 0.0818191910428158, rad = Math.PI / 180;
    const s = Math.sin(lat * rad), l = Math.atanh(s) - e * Math.atanh(e * s), r = c * Math.exp(-n * l), t = n * (lon - 3) * rad;
    return { x: 700000 + r * Math.sin(t), y: 12655612.049876 - r * Math.cos(t) };
  };

  /** Carte à ouvrir pour un point : le quartier préparé s'il s'y trouve, sinon une carte centrée sur ce point. */
  const siteDe = (p) =>
    Math.abs(p.x - CENTRE.x) < 220 && Math.abs(p.y - CENTRE.y) < 140 ? { ...CENTRE } : { x: Math.round(p.x), y: Math.round(p.y) };

  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  const lire = async (url) => {
    for (let essai = 0; ; essai++) {
      const r = await fetch(url);
      if (r.ok) return r.json();
      if (essai >= 2 || (r.status !== 429 && r.status < 500)) throw new Error(`IGN : ${r.status}`);
      await attendre(1200 * (essai + 1));
    }
  };

  /** Recherche d'une adresse ou d'un lieu connu, au plus près de Dunkerque. */
  const chercher = async (texte) => {
    const p = new URLSearchParams({ q: texte.slice(0, 200), limit: '6', index: 'address,poi', lat: '51.035', lon: '2.377' });
    const { features = [] } = await lire(`${SERVEUR}/geocodage/search?${p}`);
    return features.map((f) => {
      const q = f.properties, premier = (v) => String((Array.isArray(v) ? v[0] : v) ?? ''), [lon, lat] = f.geometry.coordinates;
      const nom = q.label || [premier(q.name) || premier(q.toponym), [premier(q.postcode), premier(q.city)].filter(Boolean).join(' ')].filter(Boolean).join(', ');
      return { nom, site: siteDe(versLambert(lat, lon)) };
    });
  };

  const bbox = (s) => [s.x - W / 2, s.y - H / 2, s.x + W / 2, s.y + H / 2].join(',');
  const image = (couche, s, l = 3200) =>
    `${SERVEUR}/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2154&FORMAT=image/jpeg&WIDTH=${l}&HEIGHT=${l * 0.75}&LAYERS=${couche}&BBOX=${bbox(s)}`;
  /**
   * Photo complète en 12 carreaux de 160 m, du centre vers les bords. L'IGN sert ces carreaux deux fois plus vite
   * qu'une image d'un seul tenant, et chacun s'affiche dès son arrivée. x, y, c : place du carreau en pixels.
   */
  const carreaux = (s) =>
    Array.from({ length: 12 }, (_, n) => {
      const i = n % 4, j = Math.floor(n / 4), x = s.x - W / 2 + i * 160, y = s.y + H / 2 - (j + 1) * 160;
      return {
        u: `${SERVEUR}/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2154&FORMAT=image/jpeg&WIDTH=800&HEIGHT=800&LAYERS=HR.ORTHOIMAGERY.ORTHOPHOTOS&BBOX=${x},${y},${x + 160},${y + 160}`,
        x: i * 800, y: j * 800, c: 800, d: Math.hypot(i - 1.5, j - 1),
      };
    }).sort((a, b) => a.d - b.d);
  /** Adresses des fonds de carte, de la plus légère à la plus nette : l'IGN met plusieurs secondes à fournir l'image complète. */
  const fonds = (s, base) =>
    estCentre(s)
      ? { photo: [base + 'photo.jpg'], ign: [base + 'plan-ign.jpg'] }
      : Object.fromEntries([['photo', 'HR.ORTHOIMAGERY.ORTHOPHOTOS'], ['ign', 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2']].map(([k, c]) => [k, [image(c, s, 800), image(c, s)]]));

  /** Bâtiments (b), routes (r), eau (e), végétation (v) et arbres (a), en mètres depuis le coin nord-ouest de la carte. */
  const quartier = async (s, base) => {
    if (estCentre(s)) return lire(base + 'quartier.json');
    const X0 = s.x - W / 2, Y1 = s.y + H / 2;
    const couche = async (nom) =>
      (await lire(`${SERVEUR}/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&OUTPUTFORMAT=application/json&SRSNAME=EPSG:2154&TYPENAMES=BDTOPO_V3:${nom}&BBOX=${bbox(s)},EPSG:2154`)).features;
    const loc = (l) => l.map((p) => [Math.round((p[0] - X0) * 10) / 10, Math.round((Y1 - p[1]) * 10) / 10]).filter((p, i, t) => !i || p[0] !== t[i - 1][0] || p[1] !== t[i - 1][1]);
    const parties = (g, simple) => (g.type === simple ? [g.coordinates] : g.coordinates);
    const surfaces = (F) => F.flatMap((f) => parties(f.geometry, 'Polygon').map((p) => p.map(loc)));
    const [bat, rou, eau, veg] = await Promise.all(['batiment', 'troncon_de_route', 'surface_hydrographique', 'zone_de_vegetation'].map(couche));
    return {
      b: bat.flatMap((f) => surfaces([f]).map((p) => ({ h: f.properties.hauteur || 4, p, ...(f.properties.nature === 'Eglise' ? { n: 'Eglise' } : {}) }))),
      r: rou
        .filter((f) => [null, undefined, '0'].includes(f.properties.position_par_rapport_au_sol))
        .flatMap((f) => {
          const q = f.properties;
          return parties(f.geometry, 'LineString').map((l) => ({
            n: q.nom_voie_ban_gauche || q.nom_voie_ban_droite || '',
            l: q.largeur_de_chaussee || 0,
            t: q.nature,
            a: q.nature.startsWith('Route') && q.acces_vehicule_leger !== 'Physiquement impossible' ? 1 : 0,
            p: loc(l),
          }));
        }),
      e: surfaces(eau),
      v: surfaces(veg),
      a: [],
    };
  };

  /**
   * Relief de la vue 3D hors du quartier préparé, au même format que hauteurs.png (hauteur en cm sur deux octets,
   * puis pelouse) : toits plats à la hauteur de la BD TOPO. Le sol est alors la photo aérienne.
   */
  const relief = (G) => {
    const w = W * 2, h = H * 2, toile = document.createElement('canvas');
    toile.width = w;
    toile.height = h;
    const c = toile.getContext('2d', { willReadFrequently: true }), haut = new Float32Array(w * h);
    for (const b of G.b) {
      const x0 = Math.max(0, Math.floor(b.x0 * 2) - 3), y0 = Math.max(0, Math.floor(b.y0 * 2) - 3), x1 = Math.min(w, Math.ceil(b.x1 * 2) + 3), y1 = Math.min(h, Math.ceil(b.y1 * 2) + 3);
      if (x1 <= x0 || y1 <= y0) continue;
      c.clearRect(x0, y0, x1 - x0, y1 - y0);
      c.beginPath();
      for (const r of b.p) { r.forEach((p, i) => (i ? c.lineTo(p[0] * 2, p[1] * 2) : c.moveTo(p[0] * 2, p[1] * 2))); c.closePath(); }
      c.fill('evenodd');
      c.lineWidth = 4; // le toit déborde d'un mètre pour que les murs trouvent leur hauteur
      c.stroke();
      const d = c.getImageData(x0, y0, x1 - x0, y1 - y0).data;
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
        const a = d[((j - y0) * (x1 - x0) + i - x0) * 4 + 3];
        if (a > 127 && b.h > haut[j * w + i]) haut[j * w + i] = b.h;
      }
    }
    const out = new Uint8ClampedArray(w * h * 4);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = j * w + i, v = Math.round(haut[k] * 100);
      out[k * 4] = v >> 8;
      out[k * 4 + 1] = v & 255;
      out[k * 4 + 3] = 255;
    }
    return out;
  };

  /** Photo éclaircie : les ombres remontent, les tons clairs bougent peu. Rend une toile utilisable comme une image. */
  const eclaircir = (m) => {
    const c = document.createElement('canvas');
    c.width = m.naturalWidth;
    c.height = m.naturalHeight;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(m, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
    const gain = Float32Array.from({ length: 256 }, (_, v) => (v ? (255 * (v / 255) ** 0.72) / v : 1));
    for (let i = 0; i < p.length; i += 4) {
      // Le gain dépend de la luminosité : les couleurs restent justes.
      const k = gain[(p[i] * 77 + p[i + 1] * 151 + p[i + 2] * 28) >> 8];
      p[i] *= k;
      p[i + 1] *= k;
      p[i + 2] *= k;
    }
    g.putImageData(d, 0, 0);
    c.naturalWidth = c.width;
    c.complete = true;
    c.origine = m; // la 3D a son propre éclairage : elle repart de la photo brute
    return c;
  };

  /**
   * Végétation relevée par l'IGN : arbres [x, y, hauteur, rayon] et buissons ou haies [x, y, hauteur], en mètres.
   * Les hauteurs viennent du LiDAR HD (un point tous les 50 cm), hors bâtiments ; la photo écarte ce qui n'est pas vert
   * (grues, mâts, bateaux, camions). Sans LiDAR, des arbres types sont répartis dans les bois et haies de la BD TOPO.
   */
  const vegetation = async (s, G, photo) => {
    const w = W * 2, h = H * 2, n = w * h;
    const petite = document.createElement('canvas');
    petite.width = W;
    petite.height = H;
    const pc = petite.getContext('2d', { willReadFrequently: true });
    let pix = null;
    if (photo?.naturalWidth) {
      pc.imageSmoothingQuality = 'high';
      pc.drawImage(photo, 0, 0, W, H);
      pix = pc.getImageData(0, 0, W, H).data;
    }
    /** Part de points verts dans un rayon r (en mètres). */
    const vert = (x, y, r) => {
      if (!pix) return 1;
      let v = 0, t = 0;
      for (let j = Math.max(0, Math.round(y - r)); j <= Math.min(H - 1, y + r); j++) for (let i = Math.max(0, Math.round(x - r)); i <= Math.min(W - 1, x + r); i++) {
        const k = (j * W + i) * 4;
        t++;
        if (pix[k + 1] > pix[k] * 1.03 && pix[k + 1] > pix[k + 2] * 1.03) v++;
      }
      return t ? v / t : 0;
    };
    // Emprise des bâtiments, élargie de 1,5 m.
    const toile = document.createElement('canvas');
    toile.width = w;
    toile.height = h;
    const c = toile.getContext('2d', { willReadFrequently: true });
    c.lineWidth = 6;
    c.lineJoin = 'round';
    for (const b of G.b) {
      c.beginPath();
      for (const r of b.p) { r.forEach((p, i) => (i ? c.lineTo(p[0] * 2, p[1] * 2) : c.moveTo(p[0] * 2, p[1] * 2))); c.closePath(); }
      c.fill('evenodd');
      c.stroke();
    }
    const bati = c.getImageData(0, 0, w, h).data;

    let m = null;
    try {
      const r = await fetch(`${SERVEUR}/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2154&FORMAT=${encodeURIComponent('image/x-bil;bits=32')}&WIDTH=${w}&HEIGHT=${h}&LAYERS=IGNF_LIDAR-HD_MNH_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93&BBOX=${bbox(s)}`);
      const b = r.ok ? await r.arrayBuffer() : null;
      if (b?.byteLength === n * 4) m = new Float32Array(b);
    } catch { /* repli ci-dessous */ }
    if (!m || !m.some((v) => v > 0.5 && v < 100)) {
      const a = [];
      const dans = (x, y, l) => { let k = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < ((l[j][0] - l[i][0]) * (y - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) k = !k; return k; };
      for (const z of G.v) {
        const X = z[0].map((p) => p[0]), Y = z[0].map((p) => p[1]);
        for (let y = Math.max(3, Math.min(...Y)); y < Math.min(H - 3, Math.max(...Y)); y += 6) for (let x = Math.max(3, Math.min(...X)); x < Math.min(W - 3, Math.max(...X)); x += 6) {
          const px = x + Math.sin(x * 7 + y * 3) * 2, py = y + Math.sin(x * 5 + y * 11) * 2;
          if (dans(px, py, z[0]) && !z.slice(1).some((t) => dans(px, py, t)) && !bati[((py * 2 | 0) * w + (px * 2 | 0)) * 4 + 3] && vert(px, py, 2) > 0.4) a.push([px, py, 7 + Math.sin(x * y) * 2, 3]);
        }
      }
      return { a: a.slice(0, 6000), b: [], releve: false };
    }

    for (let i = 0; i < n; i++) if (bati[i * 4 + 3] > 60 || !(m[i] > 0 && m[i] < 60)) m[i] = 0;
    // Lissage, puis un arbre par sommet local de plus de 3,2 m.
    const noy = Array.from({ length: 13 }, (_, k) => Math.exp(-((k - 6) ** 2) / (2 * 2.2 ** 2))), som = noy.reduce((a, b) => a + b, 0);
    const t1 = new Float32Array(n), l = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let k = -6; k < 7; k++) v += noy[k + 6] * m[y * w + Math.max(0, Math.min(w - 1, x + k))]; t1[y * w + x] = v / som; }
    for (let y = 0; y < h; y++) for (let k = -6; k < 7; k++) { const o = Math.max(0, Math.min(h - 1, y + k)) * w, q = noy[k + 6] / som; for (let x = 0; x < w; x++) l[y * w + x] += q * t1[o + x]; }
    const pics = [], cases = new Map(), cle = (x, y) => (y >> 4) * 1000 + (x >> 4);
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
      const v = l[y * w + x];
      if (v < 3.2) continue;
      let haut = true;
      for (let j = Math.max(0, y - 5); haut && j <= Math.min(h - 1, y + 5); j++) for (let i = Math.max(0, x - 5); i <= Math.min(w - 1, x + 5); i++) if (l[j * w + i] > v || (l[j * w + i] === v && j * w + i < y * w + x)) { haut = false; break; }
      if (!haut || vert(x / 2, y / 2, 2) < 0.35) continue;
      const p = { x, y, n: 0 }, k = cle(x, y);
      pics.push(p);
      if (cases.has(k)) cases.get(k).push(p);
      else cases.set(k, [p]);
    }
    // Chaque point haut revient à l'arbre le plus proche, à 7 m au plus : sa surface donne le rayon du houppier.
    const buissons = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = m[y * w + x];
      if (v < 0.7) continue;
      let best = null, d2 = 196;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const p of cases.get(cle(x, y) + j * 1000 + i) ?? []) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < d2) { d2 = d; best = p; } }
      if (v > 2.5 && best) best.n++;
      else if (x % 3 === 1 && y % 3 === 1 && v < 4 && (!best || d2 > 36)) {
        // Haies et massifs : un buisson tous les 1,5 m, si les points voisins sont hauts eux aussi.
        const moy = (m[y * w + x - 1] + m[y * w + x + 1] + (m[(y - 1) * w + x] || 0) + (m[(y + 1) * w + x] || 0)) / 4;
        if (moy > 0.5 && vert(x / 2, y / 2, 1) > 0.5) buissons.push([x / 2, y / 2, Math.min(3.5, v)]);
      }
    }
    const a = [];
    for (const p of pics) {
      if (p.n < 12) continue;
      const v = [];
      for (let j = Math.max(0, p.y - 4); j <= Math.min(h - 1, p.y + 4); j++) for (let i = Math.max(0, p.x - 4); i <= Math.min(w - 1, p.x + 4); i++) v.push(m[j * w + i]);
      v.sort((q, r) => q - r);
      const haut = v[Math.floor(v.length * 0.9)], r = Math.sqrt((p.n * 0.25) / Math.PI) * 1.1;
      if (haut > 2.5 && r > 1) a.push([p.x / 2, p.y / 2, haut, Math.min(r, 6.5)]);
    }
    return { a, b: buissons, releve: true };
  };

  return { carreaux, eclaircir, vegetation, W, H, CENTRE, estCentre, versLambert, siteDe, chercher, fonds, quartier, relief };
})();
