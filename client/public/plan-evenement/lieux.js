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

  return { W, H, CENTRE, estCentre, versLambert, siteDe, chercher, fonds, quartier, relief };
})();
