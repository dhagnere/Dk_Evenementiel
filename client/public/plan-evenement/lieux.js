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
      return { nom, lat, lon, site: siteDe(versLambert(lat, lon)) };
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

  /**
   * L'IGN laisse parfois une requête sans réponse alors que la même, redemandée, aboutit en une seconde.
   * Sans résultat après 4 s, on redemande, trois fois en tout, et la première réponse l'emporte.
   * f reçoit le suffixe à ajouter à l'adresse, pour que le navigateur ne rattache pas la relance à la requête bloquée.
   */
  const relance = (f, delai = 4000) => new Promise((ok, ko) => {
    let lances = 0, rates = 0, t = 0;
    const essai = () => {
      clearTimeout(t);
      const n = ++lances;
      if (n < 3) t = setTimeout(essai, delai);
      f(n > 1 ? `&essai=${n}` : '').then((r) => { clearTimeout(t); ok(r); }, (e) => { if (++rates === 3) ko(e); else if (lances === rates) essai(); });
    };
    essai();
  });

  /** Ce que la BD TOPO sait d'un bâtiment : étages et, logements lg, codes des murs mm et du toit mt, année an. Un champ vide est laissé de côté. */
  const fiche = (q) => { const o = {}, an = +String(q.date_d_apparition || '').slice(0, 4); if (q.nombre_d_etages) o.et = q.nombre_d_etages; if (q.nombre_de_logements) o.lg = q.nombre_de_logements; if (q.materiaux_des_murs) o.mm = q.materiaux_des_murs; if (q.materiaux_de_la_toiture) o.mt = q.materiaux_de_la_toiture; if (an > 1000) o.an = an; return o; };

  /** Lecture d'une couche de la BD TOPO dans la zone Z = [x0, y0, x1, y1], en mètres depuis le coin nord-ouest de la carte. */
  const topo = (s, Z) => {
    const X0 = s.x - W / 2, Y1 = s.y + H / 2;
    const zone = [X0 + Z[0], Y1 - Z[3], X0 + Z[2], Y1 - Z[1]].join(',');
    const loc = (l) => l.map((p) => [Math.round((p[0] - X0) * 10) / 10, Math.round((Y1 - p[1]) * 10) / 10]).filter((p, i, t) => !i || p[0] !== t[i - 1][0] || p[1] !== t[i - 1][1]);
    const parties = (g, simple) => (g.type === simple ? [g.coordinates] : g.coordinates);
    const surfaces = (F) => F.flatMap((f) => parties(f.geometry, 'Polygon').map((p) => p.map(loc)));
    return {
      couche: async (nom, champs) =>
        (await relance((bis) => lire(`${SERVEUR}/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&OUTPUTFORMAT=application/json&SRSNAME=EPSG:2154&TYPENAMES=BDTOPO_V3:${nom}${champs ? '&PROPERTYNAME=geometrie,' + champs : ''}&BBOX=${zone},EPSG:2154${bis}`))).features,
      surfaces,
      point: (c) => loc([c])[0],
      /** Tracés d'un objet avec leur altitude. */
      hautes: (f) => parties(f.geometry, 'LineString').map((l) => l.map((p) => [p[0] - X0, Y1 - p[1], p[2] ?? -1000])),
      lignes: (F, f) => F.flatMap((q) => parties(q.geometry, 'LineString').map((l) => ({ ...f(q.properties), p: loc(l) }))),
      batiments: (F) => F.flatMap((f) => surfaces([f]).map((p) => ({ h: f.properties.hauteur || 4, p, ...(f.properties.nature && f.properties.nature !== 'Indifférenciée' ? { n: f.properties.nature } : {}), ...(f.properties.usage_1 ? { u: f.properties.usage_1 } : {}), ...fiche(f.properties) }))),
    };
  };
  const enBas = (f) => +f.properties.position_par_rapport_au_sol < 0;
  const enHaut = (f) => +f.properties.position_par_rapport_au_sol > 0;
  const auSol = (f) => [null, undefined, '0'].includes(f.properties.position_par_rapport_au_sol);
  /** Route : nom n, largeur l, nature t, ouverte aux voitures a, double sens d. */
  const route = (q) => ({
    n: q.nom_voie_ban_gauche || q.nom_voie_ban_droite || '',
    l: q.largeur_de_chaussee || 0,
    t: q.nature,
    a: q.nature.startsWith('Route') && q.acces_vehicule_leger !== 'Physiquement impossible' ? 1 : 0,
    d: q.sens_de_circulation === 'Double sens' ? 1 : 0,
  });
  /** Ajoute à chaque bâtiment son emprise x0, y0, x1, y1. */
  const emprises = (l) => {
    for (const b of l) {
      const x = b.p[0].map((p) => p[0]), y = b.p[0].map((p) => p[1]);
      b.x0 = Math.min(...x);
      b.x1 = Math.max(...x);
      b.y0 = Math.min(...y);
      b.y1 = Math.max(...y);
      // Un édicule de quelques mètres carrés n'a pas trois étages : l'IGN lui a donné la hauteur de l'arbre qui le couvre
      if (!b.n && b.h > 4 && Math.abs(b.p[0].reduce((s, p, i) => { const q = b.p[0][(i + 1) % b.p[0].length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2 < 14) { b.h = 2.8; b.bas = 1; }
    }
    return l;
  };

  /** Bâtiments (b), routes (r), eau (e), végétation (v) et arbres (a), en mètres depuis le coin nord-ouest de la carte. */
  const quartier = async (s, base) => {
    if (estCentre(s)) return lire(base + 'quartier.json');
    const T = topo(s, [0, 0, W, H]);
    const [bat, rou, eau, veg] = await Promise.all(['batiment', 'troncon_de_route', 'surface_hydrographique', 'zone_de_vegetation'].map((n) => T.couche(n)));
    return { b: T.batiments(bat), r: T.lignes(rou.filter(auSol), route), e: T.surfaces(eau), v: T.surfaces(veg), a: [] };
  };

  /** La vue 3D déborde de la carte : BORD mètres traités en détail, AUTOUR mètres de décor pour que rien ne s'arrête net. */
  const BORD = 80, AUTOUR = 400, LL = W + 2 * AUTOUR, LH = H + 2 * AUTOUR;
  // Ce fichier sert aussi hors de la page, dans ville-atelier.js, où il n'y a ni document ni Image
  const toileDe = (l, h) => {
    const c = typeof document === 'undefined' ? new OffscreenCanvas(l, h) : document.createElement('canvas');
    c.width = l;
    c.height = h;
    return [c, c.getContext('2d', { willReadFrequently: true })];
  };
  const tracer = (c, b, k, dx, dy) => {
    for (const r of b.p) { r.forEach((p, i) => (i ? c.lineTo((p[0] + dx) * k, (p[1] + dy) * k) : c.moveTo((p[0] + dx) * k, (p[1] + dy) * k))); c.closePath(); }
  };
  const charger = (u) => typeof document === 'undefined' ? fetch(u).then((r) => { if (!r.ok) throw new Error(`IGN : ${r.status}`); return r.blob(); }).then(createImageBitmap) : new Promise((ok, ko) => {
    const m = new Image();
    m.crossOrigin = 'anonymous';
    m.onload = () => ok(m);
    m.onerror = ko;
    m.src = u;
  });

  const dansContour = (x, y, l) => { let k = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < ((l[j][0] - l[i][0]) * (y - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) k = !k; return k; };
  /** Altitudes du sol relevées par le LiDAR HD dans la zone Z, un point par mètre ; null si le relevé manque. */
  const altitudes = (s, Z) => {
    const l = Z[2] - Z[0], h = Z[3] - Z[1], x = s.x - W / 2 + Z[0], y = s.y + H / 2 - Z[3];
    const lu = relance((bis) => fetch(`${SERVEUR}/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2154&FORMAT=${encodeURIComponent('image/x-bil;bits=32')}&WIDTH=${l}&HEIGHT=${h}&LAYERS=IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93&BBOX=${x},${y},${x + l},${y + h}${bis}`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`IGN : ${r.status}`)))), 5000);
    return Promise.race([lu.then((t) => (t.byteLength === l * h * 4 ? new Float32Array(t) : null)), new Promise((r) => setTimeout(r, 11000, null))]).catch(() => null);
  };

  /**
   * Ponts au-dessus d'une rue ou d'une voie ferrée : le terrain de la vue est plat, il faut donc dire qui bouge. Marque haut les ponts à
   * lever (le tablier dépasse le sol des environs), et rend les passages où c'est la rue du dessous qui plonge. hauts, bas : objets de
   * l'IGN avec leur altitude ; M : sol du LiDAR dans la zone Z ; mouille(x, y) : vrai sur l'eau.
   */
  const franchir = (T, hauts, bas, M, Z, mouille) => {
    const alt = (x, y) => { const i = Math.floor(x - Z[0]), j = Math.floor(y - Z[1]), w = Z[2] - Z[0]; return M && i >= 0 && j >= 0 && i < w && j < Z[3] - Z[1] ? M[j * w + i] : NaN; };
    const cadre = (l) => l.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
    const dessous = bas.flatMap((f) => T.hautes(f).map((p) => ({ f, p, b: cadre(p) }))), plonge = [];
    for (const f of hauts) for (const p of T.hautes(f)) {
      const b = cadre(p), eau = p.some((q, i) => i && mouille((q[0] + p[i - 1][0]) / 2, (q[1] + p[i - 1][1]) / 2));
      for (const d of dessous) {
        if (d.b[0] > b[2] || d.b[2] < b[0] || d.b[1] > b[3] || d.b[3] < b[1]) continue;
        const n = d.f.properties.nature, fer = 'nombre_de_voies' in d.f.properties && !('largeur_de_chaussee' in d.f.properties), petit = /^(Sentier|Escalier|Piste|Chemin)|empierr/.test(n);
        if (petit && (eau || !/^(Sentier|Escalier|Piste|Chemin)|empierr/.test(f.properties.nature || 'Sentier'))) continue; // une rue ne s'élève pas pour un sentier de berge
        for (let i = 1; i < p.length; i++) for (let j = 1; j < d.p.length; j++) {
          const A = p[i - 1], B = p[i], C = d.p[j - 1], E = d.p[j], u = [B[0] - A[0], B[1] - A[1]], v = [E[0] - C[0], E[1] - C[1]], k = u[0] * v[1] - u[1] * v[0];
          if (Math.abs(k) < 1e-6) continue;
          const t = ((C[0] - A[0]) * v[1] - (C[1] - A[1]) * v[0]) / k, s = ((C[0] - A[0]) * u[1] - (C[1] - A[1]) * u[0]) / k;
          if (t < 0 || t > 1 || s < 0 || s > 1) continue;
          const x = A[0] + u[0] * t, y = A[1] + u[1] * t, zh = A[2] > -90 && B[2] > -90 ? A[2] + (B[2] - A[2]) * t : NaN, bouts = [d.p[0][2], d.p[d.p.length - 1][2]].filter((z) => z > -90);
          let zb = C[2] > -90 && E[2] > -90 ? C[2] + (E[2] - C[2]) * s : NaN;
          if (zh - zb < 2.5 && bouts.length) zb = Math.min(...bouts); // sous un tablier, l'altitude relevée est parfois celle du pont
          if (Math.min(Math.hypot(x - p[0][0], y - p[0][1]), Math.hypot(x - p[p.length - 1][0], y - p[p.length - 1][1])) < 0.6 || zh - zb < 2.5) continue;
          // Sol des environs : altitude des rues entre 40 et 130 m, connue partout ; à défaut, celle du LiDAR
          const autour = [];
          for (const r of dessous) { if (r === d || r.b[0] > x + 130 || r.b[2] < x - 130 || r.b[1] > y + 130 || r.b[3] < y - 130) continue; for (const q of r.p) { const e = Math.hypot(q[0] - x, q[1] - y); if (e > 40 && e < 130 && q[2] > -90) autour.push(q[2]); } }
          if (autour.length < 6) for (let a = 0; a < 16; a++) for (const R of [45, 80]) { const q = [x + Math.cos((a * Math.PI) / 8) * R, y + Math.sin((a * Math.PI) / 8) * R], z = alt(...q); if (z > -90 && !mouille(...q)) autour.push(z); }
          const sol = autour.length > 5 ? autour.sort((q, w) => q - w)[autour.length >> 1] : NaN, monte = zh - sol, creux = sol - (Number.isNaN(zb) ? alt(x, y) : zb);
          if (!fer && !petit && creux > 1.8 && monte < 4 && creux > monte - 1.2) plonge.push({ x, y, e: (Math.hypot(...u) * Math.hypot(...v)) / Math.abs(k), l: f.properties.largeur_de_chaussee || 4, f });
          else f.properties.haut = 1;
        }
      }
    }
    return plonge.filter((c) => !c.f.properties.haut);
  };
  /** Coupe les rues qui plongent sous un pont : la partie couverte passe avec les voies souterraines, tunnels3d.js dessine les rampes. */
  const plonger = (q, plonge) => {
    const cle = (p) => `${Math.round(p[0])},${Math.round(p[1])}`, dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), long = (l) => l.reduce((s, p, i) => (i ? s + dist(l[i - 1], p) : 0), 0);
    const noeuds = new Map();
    for (const r of q.r) for (const p of [r.p[0], r.p[r.p.length - 1]]) noeuds.set(cle(p), [...(noeuds.get(cle(p)) || []), r]);
    /** Longueur de rue sans carrefour à partir d'un bout, 80 m au plus : de quoi loger la rampe. */
    const suite = (r, p) => { let L = 0, k = cle(p), avant = r; for (let n = 0; n < 6 && L < 80; n++) { const s = (noeuds.get(k) || []).filter((o) => o !== avant); if (s.length !== 1) break; avant = s[0]; L += long(avant.p); k = cle(avant.p[0]) === k ? cle(avant.p[avant.p.length - 1]) : cle(avant.p[0]); } return L; };
    const garde = [];
    for (const r of q.r) {
      const S = [0], T = [];
      for (let i = 1; i < r.p.length; i++) S.push(S[i - 1] + dist(r.p[i - 1], r.p[i]));
      const fin = S[S.length - 1];
      for (const c of plonge) for (let i = 1; i < r.p.length; i++) {
        const a = r.p[i - 1], b = r.p[i], u = [b[0] - a[0], b[1] - a[1]], l = u[0] ** 2 + u[1] ** 2, t = ((c.x - a[0]) * u[0] + (c.y - a[1]) * u[1]) / (l || 1);
        if (t < -0.02 || t > 1.02 || Math.hypot(c.x - a[0] - u[0] * t, c.y - a[1] - u[1] * t) > 0.35) continue;
        const d = Math.min(16, ((c.l + 5.5) / 2 + 0.6) * c.e);
        T.push([S[i - 1] + t * Math.sqrt(l) - d, S[i - 1] + t * Math.sqrt(l) + d]);
      }
      const m = T.length && [Math.max(1, Math.min(...T.map((t) => t[0]))), Math.min(fin - 1, Math.max(...T.map((t) => t[1])))];
      if (!m || m[1] - m[0] > 70 || m[0] + suite(r, r.p[0]) < 38 || fin - m[1] + suite(r, r.p[r.p.length - 1]) < 38) { garde.push(r); continue; }
      const en = (s) => { let i = 1; while (i < S.length - 1 && s > S[i]) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), a = r.p[i - 1], b = r.p[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }, part = (a, b) => [en(a), ...r.p.filter((_, i) => S[i] > a + 0.05 && S[i] < b - 0.05), en(b)];
      garde.push({ ...r, p: part(0, m[0]) }, { ...r, p: part(m[1], fin) });
      q.tunnels.push({ ...r, p: part(...m), plonge: 1 });
    }
    q.r = garde;
  };

  /**
   * Couches de la BD TOPO utiles à la vue 3D. Une couche qui ne répond pas est laissée vide : la 3D s'ouvre quand même.
   * r routes, ponts voies portées par un pont, e eau, v végétation, bois, parc stationnements, sport terrains, fer voies ferrées,
   * lin quais, murs, barrages et grues, ecl écluses, pts petits ouvrages et monuments, noms lieux nommés.
   */
  const couches = async (T, s, Z) => {
    const sol = altitudes(s, Z);
    let manque = false; // une couche restée sans réponse : le quartier s'affiche, mais ne sera pas gardé tel quel
    const lit = (n, champs, delai = 12000) => Promise.race([T.couche(n, champs), new Promise((r) => setTimeout(r, delai, null))]).catch(() => null).then((l) => l ?? ((manque = true), []));
    const [bat, rou, eau, veg, equ, spo, fer, lin, sur, pon, hyd, zon] = await Promise.all([
      lit('batiment', 'hauteur,nature,usage_1,nombre_d_etages,nombre_de_logements,materiaux_des_murs,materiaux_de_la_toiture,date_d_apparition', 26000), lit('troncon_de_route', undefined, 20000), lit('surface_hydrographique'), lit('zone_de_vegetation'),
      lit('equipement_de_transport'), lit('terrain_de_sport'), lit('troncon_de_voie_ferree'),
      lit('construction_lineaire', 'nature,nature_detaillee,toponyme'), lit('construction_surfacique', 'nature,nature_detaillee,toponyme'),
      lit('construction_ponctuelle', 'nature,nature_detaillee,toponyme,hauteur'), lit('detail_hydrographique', 'nature,nature_detaillee,toponyme'),
      lit('zone_d_activite_ou_d_interet', 'nature,nature_detaillee,toponyme,importance,fictif'),
    ]);
    const centre = (l) => { const x = l.map((p) => p[0]), y = l.map((p) => p[1]); return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2]; };
    const points = (F) => F.flatMap((f) => (f.geometry?.type === 'Point' ? [{ g: T.point(f.geometry.coordinates), q: f.properties }] : []));
    const nature = (q) => ({ k: q.nature, d: q.nature_detaillee || '', n: (q.toponyme || '').trim() });
    const zones = zon.flatMap((f) => T.surfaces([f]).slice(0, 1).map((p) => { const [x, y] = centre(p[0]); return { ...nature(f.properties), i: +f.properties.importance || 6, ...(f.properties.fictif ? { f: 1 } : {}), p, x, y }; }));
    const M = window.Tunnels && (await sol), plans = T.surfaces(eau), mouille = (x, y) => plans.some((s) => dansContour(x, y, s[0]) && !s.slice(1).some((t) => dansContour(x, y, t)));
    const plonge = franchir(T, [...rou, ...fer].filter(enHaut), [...rou, ...fer].filter((f) => auSol(f)), M, Z, mouille), portee = (p) => ({ ...route(p), ...(p.haut ? { haut: 1 } : {}) });
    const q = {
      zones, b: emprises(T.batiments(bat)), r: T.lignes(rou.filter(auSol), route), e: T.surfaces(eau), v: T.surfaces(veg),
      ponts: [...T.lignes(rou.filter(enHaut), portee), ...T.lignes(fer.filter(enHaut), (p) => ({ n: '', l: 0, t: 'Voie ferrée', a: 0, d: 0, ...(p.haut ? { haut: 1 } : {}) }))],
      parc: T.surfaces(equ.filter((f) => /Parking|Service dédié/.test(f.properties.nature))),
      sport: spo.flatMap((f) => T.surfaces([f]).map((p) => ({ p, n: f.properties.nature, d: f.properties.nature_detaillee }))).sort((a, b) => /Piste/.test(b.n) - /Piste/.test(a.n)),
      bois: T.surfaces(veg.filter((f) => /Bois|Forêt|Zone arborée|Peupleraie/.test(f.properties.nature))),
      fer: T.lignes(fer.filter(auSol), () => ({})),
      lin: T.lignes(lin.filter((f) => /^(Quai|Mur$|Barrage|Portique)/.test(f.properties.nature)), nature),
      ecl: T.surfaces(sur.filter((f) => f.properties.nature === 'Ecluse')),
      pts: [...points([...pon, ...hyd]).map(({ g, q }) => ({ ...nature(q), h: q.hauteur || 0, x: g[0], y: g[1] })), ...zones.filter((z) => z.k === 'Monument').map((z) => ({ k: z.k, d: z.d, n: z.n, h: 0, x: z.x, y: z.y }))],
      // Les ponts et les quais portent aussi un nom, au milieu de leur tracé
      noms: [...zones.filter((z) => z.n && !/^(Divers|Autre établissement)/.test(z.k)), ...T.lignes(lin.filter((f) => f.properties.toponyme && /^(Pont|Barrage)/.test(f.properties.nature)), nature).map((l) => { const m = l.p[l.p.length >> 1], q = l.p[(l.p.length >> 1) - 1] || m; return { ...l, p: null, i: 5, x: (m[0] + q[0]) / 2, y: (m[1] + q[1]) / 2 }; })],
    };
    // Ouvrages sous le niveau de la rue : tunnels relevés comme tels, et dalles que seul le LiDAR révèle
    q.tunnels = [...T.lignes(rou.filter(enBas), route), ...T.lignes(fer.filter(enBas), () => ({ n: '', l: 0, t: 'Voie ferrée', a: 0, d: 0 }))];
    plonger(q, plonge);
    q.dalles = M ? window.Tunnels.couvertures(rou.filter(auSol).flatMap((f) => T.hautes(f).map((p) => ({ p, r: route(f.properties) }))), M, Z, (x, y) => q.b.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && dansContour(x, y, b.p[0]))) : [];
    window.Tunnels?.amenager(q.dalles, s.x - W / 2, s.y + H / 2, Z);
    q.descentes = window.Tunnels?.descentes(s.x - W / 2, s.y + H / 2, Z) || [];
    if (window.Tunnels?.passerelleDans(s.x - W / 2, s.y + H / 2, Z)) q.passerelle = [s.x - W / 2, s.y + H / 2];
    window.Edifices?.typer(q.b, q, s);
    // Des rues et pas un bâtiment : c'est la réponse qui manque, pas la ville
    if (manque || (!q.b.length && q.r.length > 12)) q.manque = true;
    return q;
  };

  /** Photo d'une zone L à deux points par mètre, et ses pelouses : points verts, lissés pour ne garder que les surfaces d'un seul tenant. */
  const tapis = (L, large, photo, rues = []) => {
    const w = (L[2] - L[0]) * 2, h = (L[3] - L[1]) * 2, [vue, vc] = toileDe(w, h);
    vc.fillStyle = '#77736b';
    vc.fillRect(0, 0, w, h);
    if (large) vc.drawImage(large, 0, 0, w, h);
    if (photo?.naturalWidth) { vc.imageSmoothingQuality = 'high'; vc.drawImage(photo, -L[0] * 2, -L[1] * 2, W * 2, H * 2); }
    const d = vc.getImageData(0, 0, w, h).data;
    // Rue dallée ou pavée de clair : la photo la montre nettement plus claire qu'un enrobé (150 sur 255), ombres et voitures sombres mises à part
    for (const r of rues) {
      const t = [];
      for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.ceil(l / 1.5); for (let k = 0; k <= n; k++) for (const e of [-1.6, 0, 1.6]) { const x = Math.floor((a[0] + ((b[0] - a[0]) * k) / n - ((b[1] - a[1]) / l) * e - L[0]) * 2), y = Math.floor((a[1] + ((b[1] - a[1]) * k) / n + ((b[0] - a[0]) / l) * e - L[1]) * 2); if (x < 0 || y < 0 || x >= w || y >= h) continue; const o = (y * w + x) * 4, c = (d[o] + d[o + 1] + d[o + 2]) / 3; if (c > 118) t.push(c); } }
      if (t.length > 11 && t.sort((a, b) => a - b)[t.length >> 1] > 187) r.clair = 1;
    }
    const v = new Uint8Array(w * h), li = new Uint8Array(w * h);
    for (let i = 0, k = 0; i < v.length; i++, k += 4) v[i] = d[k + 1] > d[k] * 1.02 && d[k + 1] > d[k + 2] * 1.04 ? 1 : 0;
    const R = 4, N = 2 * R + 1;
    for (let y = 0; y < h; y++) for (let x = 0, t = 0, o = y * w; x < w; x++) { t += v[o + x] - (x >= N ? v[o + x - N] : 0); if (x >= R) li[o + x - R] = t; }
    const [herbe, hc] = toileDe(w, h), hd = hc.createImageData(w, h);
    for (let x = 0; x < w; x++) for (let y = 0, t = 0; y < h; y++) { t += li[y * w + x] - (y >= N ? li[(y - N) * w + x] : 0); if (y >= R && t > (N * N) / 2) hd.data[((y - R) * w + x) * 4 + 3] = 255; }
    hc.putImageData(hd, 0, 0);
    return { photo: vue, herbe };
  };
  const vueLarge = (s, L, n = 1) =>
    `${SERVEUR}/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2154&FORMAT=image/jpeg&WIDTH=${(L[2] - L[0]) * n}&HEIGHT=${(L[3] - L[1]) * n}&LAYERS=HR.ORTHOIMAGERY.ORTHOPHOTOS&BBOX=${s.x - W / 2 + L[0]},${s.y + H / 2 - L[3]},${s.x - W / 2 + L[2]},${s.y + H / 2 - L[1]}`;

  /** Largeur dessinée d'une chaussée : la même que lg() dans vue3d.js. */
  const LARGEUR = (r) => Math.max(4, r.l || 0) + 3.7;
  /** Environs du lieu pour la 3D : les couches ci-dessus, où b ne garde que les bâtiments absents de la carte, avec la photo et les pelouses. */
  const environs = async (s, G, attente) => {
    const L = [-AUTOUR, -AUTOUR, W + AUTOUR, H + AUTOUR];
    window.Voirie?.charger(s, L).catch(() => null); // demandé tout de suite, relu plus bas quand les bâtiments sont là
    const [q, large, photo] = await Promise.all([
      couches(topo(s, L), s, CADRE), Promise.race([relance((bis) => charger(vueLarge(s, L) + bis)), new Promise((r) => setTimeout(r, 12000))]).catch(() => null), attente,
    ]);
    const meme = (a, b) => Math.abs(a.x0 - b.x0) + Math.abs(a.x1 - b.x1) + Math.abs(a.y0 - b.y0) + Math.abs(a.y1 - b.y1) < 1;
    const bord = G.b.filter((b) => b.x0 < 1 || b.y0 < 1 || b.x1 > W - 1 || b.y1 > H - 1);
    const b = q.b.filter((o) => !(o.x0 >= 0 && o.y0 >= 0 && o.x1 <= W && o.y1 <= H) && !bord.some((r) => meme(r, o)));
    const voi = await window.Voirie?.relever(s, L, q, LARGEUR);
    window.Habillage?.vetir(q.b, voi, q, s);
    window.Habillage?.jardins(q, voi, s);
    q.descentes = window.Tunnels?.descentes(s.x - W / 2, s.y + H / 2, L) || []; // au-delà du cadre détaillé aussi
    if (window.Habillage) { await window.Habillage.lireCorrections(); window.Habillage.corrigerTous(q.b, s); }
    // Les bâtiments de la carte reçoivent la nature et le nom trouvés dans les couches détaillées
    for (const r of G.b) { const o = q.b.find((e) => meme(r, e)); if (o) for (const c of ['n', 'u', 'g', 's', 'k', 'kd', 'nom', 'tour', 'vers', 'site', 'mon', 'terrain', 'nu', 'teinte', 'digue', 'rel', 'et', 'lg', 'mm', 'mt', 'an', 'mat', 'st', 'com', 'libre', 'vu', 'cor', 'cle', 'origine']) if (o[c] !== undefined) r[c] ??= o[c]; if (o?.mon) r.h = o.h; }
    return { ...q, L, b, voi, ...tapis(L, large, photo, q.r) };
  };

  /** Zone relevée en détail autour de la carte. */
  const CADRE = [-BORD, -BORD, W + BORD, H + BORD];

  /** Hauteurs du LiDAR HD au-dessus du sol dans la zone C, un point tous les 50 cm ; null si le relevé manque. */
  const lidar = async (s, C = CADRE) => {
    const l = (C[2] - C[0]) * 2, h = (C[3] - C[1]) * 2, m = new Float32Array(l * h), nx = Math.max(1, Math.round(l / 400)), ny = 2, cl = l / nx, ch = h / ny;
    const morceau = async (n, bis) => {
      const i = n % nx, j = Math.floor(n / nx), x = s.x - W / 2 + C[0] + (i * cl) / 2, y = s.y + H / 2 - C[1] - ((j + 1) * ch) / 2;
      const r = await fetch(`${SERVEUR}/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2154&FORMAT=${encodeURIComponent('image/x-bil;bits=32')}&WIDTH=${cl}&HEIGHT=${ch}&LAYERS=IGNF_LIDAR-HD_MNH_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93&BBOX=${x},${y},${x + cl / 2},${y + ch / 2}${bis}`, { signal: AbortSignal.timeout(14000) });
      const t = r.ok ? await r.arrayBuffer() : null;
      if (t?.byteLength !== cl * ch * 4) throw new Error('Relevé LiDAR incomplet');
      const v = new Float32Array(t);
      for (let k = 0; k < ch; k++) m.set(v.subarray(k * cl, (k + 1) * cl), (j * ch + k) * l + i * cl);
    };
    try {
      // Un morceau qui manque reste à zéro : ses bâtiments prennent la hauteur de la BD TOPO.
      let recus = 0;
      const tous = Promise.all(Array.from({ length: nx * ny }, (_, n) => relance((bis) => morceau(n, bis)).then(() => recus++, () => 0)));
      await Promise.race([tous, new Promise((r) => setTimeout(r, 13000))]);
      m.complet = recus === nx * ny;
      return m.some((v) => v > 0.5 && v < 100) ? m : null;
    } catch {
      return null;
    }
  };

  /**
   * Relief de la vue 3D hors du quartier préparé, au même codage que hauteurs.png (hauteur en cm sur deux octets).
   * Avec le LiDAR, les toits ont leur vraie forme ; un toit presque plat est aplani. Sinon, toits plats à la hauteur de la BD TOPO.
   */
  const relief = (bats, m, C = CADRE) => {
    const w = (C[2] - C[0]) * 2, h = (C[3] - C[1]) * 2, n = w * h, [, c] = toileDe(w, h);
    const l = bats.filter((b) => b.x1 > C[0] && b.y1 > C[1] && b.x0 < C[2] && b.y0 < C[3]);
    const haut = new Float32Array(n), qui = new Int32Array(n).fill(-1), coeur = new Uint8Array(n);
    c.lineWidth = 4; // le toit déborde d'un mètre pour que les murs trouvent leur hauteur
    l.forEach((b, id) => {
      const x0 = Math.max(0, Math.floor((b.x0 - C[0]) * 2) - 3), y0 = Math.max(0, Math.floor((b.y0 - C[1]) * 2) - 3), x1 = Math.min(w, Math.ceil((b.x1 - C[0]) * 2) + 3), y1 = Math.min(h, Math.ceil((b.y1 - C[1]) * 2) + 3);
      if (x1 <= x0 || y1 <= y0) return;
      c.clearRect(x0, y0, x1 - x0, y1 - y0);
      c.beginPath();
      tracer(c, b, 2, -C[0], -C[1]);
      c.strokeStyle = 'rgba(0,0,0,.4)';
      c.stroke();
      c.fill('evenodd');
      const d = c.getImageData(x0, y0, x1 - x0, y1 - y0).data;
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
        const a = d[((j - y0) * (x1 - x0) + i - x0) * 4 + 3], k = j * w + i, t = a > 200 ? 1 : 0;
        if (a > 60 && (t > coeur[k] || (t === coeur[k] && b.h > haut[k]))) { haut[k] = b.h; qui[k] = id; coeur[k] = t; }
      }
    });
    if (m) {
      // Mesures sûres : à un mètre du bord du bâtiment, médiane de neuf points.
      const val = l.map(() => []), place = l.map(() => []), taille = new Uint32Array(l.length), t9 = new Float32Array(9);
      for (let j = 2; j < h - 2; j++) for (let i = 2; i < w - 2; i++) {
        const k = j * w + i, q = qui[k];
        if (q < 0 || !coeur[k]) continue;
        taille[q]++;
        if (!(coeur[k - 2] && coeur[k + 2] && coeur[k - 2 * w] && coeur[k + 2 * w] && coeur[k - w - 1] && coeur[k - w + 1] && coeur[k + w - 1] && coeur[k + w + 1])) continue;
        for (let v = 0; v < 9; v++) t9[v] = m[k + (((v / 3) | 0) - 1) * w + (v % 3) - 1];
        const z = t9.sort()[4];
        if (z > 1.5 && z < 300) { val[q].push(z); place[q].push(k); }
      }
      const file = [], fait = new Uint8Array(n);
      l.forEach((b, q) => {
        const V = val[q];
        if (b.bas || V.length < 6 || V.length < taille[q] * 0.15) return; // trop petit, ou construit après le relevé
        const o = Float32Array.from(V).sort(), g = (p) => o[Math.floor((o.length - 1) * p)], plat = g(0.9) - g(0.1) < 1.2, max = g(0.95) + (b.n || b.tour || b.g === 'eglise' || b.g === 'chapelle' || b.g === 'beffroi' ? 60 : 3);
        place[q].forEach((k, i) => { haut[k] = plat ? g(0.5) : Math.min(max, V[i]); fait[k] = 1; file.push(k); });
      });
      for (let i = 0; i < file.length; i++) for (const v of [-1, 1, -w, w]) {
        const k = file[i], u = k + v;
        if (u >= 0 && u < n && !fait[u] && qui[u] === qui[k]) { haut[u] = haut[k]; fait[u] = 1; file.push(u); }
      }
    }
    const d = new Uint8ClampedArray(n * 4);
    for (let k = 0; k < n; k++) {
      const v = Math.round(haut[k] * 100);
      d[k * 4] = v >> 8;
      d[k * 4 + 1] = v & 255;
      d[k * 4 + 3] = 255;
    }
    return { d, x: C[0], y: C[1], l: w, h };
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
   * Végétation du lieu : arbres [x, y, hauteur, rayon] et buissons ou haies [x, y, hauteur], en mètres.
   * Sur la carte et son bord, les hauteurs viennent du LiDAR HD, hors bâtiments ; la photo écarte ce qui n'est pas vert
   * (grues, mâts, bateaux, camions). Plus loin, ou sans LiDAR, des arbres types occupent les bois et haies de la BD TOPO.
   */
  const relever = (G, env, mesures, prepare, C = CADRE) => {
    const w = (C[2] - C[0]) * 2, h = (C[3] - C[1]) * 2, n = w * h, L = env.L, LL = L[2] - L[0], LH = L[3] - L[1];
    const [, pc] = toileDe(LL, LH);
    pc.imageSmoothingQuality = 'high';
    pc.drawImage(env.photo, 0, 0, LL, LH);
    const pix = pc.getImageData(0, 0, LL, LH).data;
    /** Part de points verts dans un rayon r (en mètres). */
    const vert = (x, y, r) => {
      let v = 0, t = 0;
      x -= L[0];
      y -= L[1];
      for (let j = Math.max(0, Math.round(y - r)); j <= Math.min(LH - 1, y + r); j++) for (let i = Math.max(0, Math.round(x - r)); i <= Math.min(LL - 1, x + r); i++) {
        const k = (j * LL + i) * 4;
        t++;
        if (pix[k + 1] > pix[k] * 1.03 && pix[k + 1] > pix[k + 2] * 1.03) v++;
      }
      return t ? v / t : 0;
    };
    const tous = [...G.b, ...env.b];
    /** Emprise des bâtiments, élargie d'un mètre et demi. */
    const masque = (l, t, k, o) => {
      const [, c] = toileDe(l, t);
      c.lineWidth = 3 * k;
      c.lineJoin = 'round';
      for (const b of tous) { c.beginPath(); tracer(c, b, k, -o[0], -o[1]); c.fill('evenodd'); c.stroke(); }
      return c.getImageData(0, 0, l, t).data;
    };
    /** Arbres types dans les bois et haies, hors du rectangle « sauf ». */
    const semis = (sauf, max) => {
      const occupe = masque(LL, LH, 1, L), a = [];
      const dans = (x, y, l) => { let k = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < ((l[j][0] - l[i][0]) * (y - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) k = !k; return k; };
      for (const z of env.v.length ? env.v : G.v ?? []) {
        const X = z[0].map((p) => p[0]), Y = z[0].map((p) => p[1]);
        for (let y = Math.max(3 + L[1], Math.min(...Y)); y < Math.min(L[3] - 3, Math.max(...Y)); y += 6) for (let x = Math.max(3 + L[0], Math.min(...X)); x < Math.min(L[2] - 3, Math.max(...X)); x += 6) {
          const px = x + Math.sin(x * 7 + y * 3) * 2, py = y + Math.sin(x * 5 + y * 11) * 2;
          if (sauf && px > sauf[0] && py > sauf[1] && px < sauf[2] && py < sauf[3]) continue;
          if (dans(px, py, z[0]) && !z.slice(1).some((t) => dans(px, py, t)) && !occupe[(((py - L[1]) | 0) * LL + ((px - L[0]) | 0)) * 4 + 3] && vert(px, py, 2) > 0.4) a.push([px, py, 8 + Math.sin(x * y) * 2.5, 3.3]);
        }
      }
      // Les plus proches de la carte d'abord
      const loin = (t) => Math.hypot(t[0] - W / 2, t[1] - H / 2);
      return a.length > max ? a.sort((p, q) => loin(p) - loin(q)).slice(0, max) : a;
    };
    if (prepare) return { a: [...G.a, ...semis([0, 0, W, H], 1500)], b: [], releve: true };
    if (!mesures) return { a: semis(null, 3500), b: [], releve: false };
    const m = Float32Array.from(mesures), bati = masque(w, h, 2, C);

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
      if (!haut || vert(x / 2 + C[0], y / 2 + C[1], 2) < 0.35) continue;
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
        if (moy > 0.5 && vert(x / 2 + C[0], y / 2 + C[1], 1) > 0.5) buissons.push([x / 2 + C[0], y / 2 + C[1], Math.min(3.5, v)]);
      }
    }
    const a = [];
    for (const p of pics) {
      if (p.n < 12) continue;
      const v = [];
      for (let j = Math.max(0, p.y - 4); j <= Math.min(h - 1, p.y + 4); j++) for (let i = Math.max(0, p.x - 4); i <= Math.min(w - 1, p.x + 4); i++) v.push(m[j * w + i]);
      v.sort((q, r) => q - r);
      const haut = v[Math.floor(v.length * 0.9)], r = Math.sqrt((p.n * 0.25) / Math.PI) * 1.1;
      if (haut > 2.5 && r > 1) a.push([p.x / 2 + C[0], p.y / 2 + C[1], haut, Math.min(r, 6.5)]);
    }
    return { a: [...a, ...semis(C, 1500)], b: buissons, releve: true };
  };

  /** Vrai pour un point hors de l'eau : bassins, canaux et plans d'eau de la BD TOPO, îles comprises comme terre ferme. */
  const horsEau = (eaux) => {
    const dans = (x, y, l) => { let k = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < ((l[j][0] - l[i][0]) * (y - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) k = !k; return k; };
    const cadres = eaux.map((q) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of q[0]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return { q, x0, y0, x1, y1 }; });
    return ([x, y]) => !cadres.some((c) => x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1 && dans(x, y, c.q[0]) && !c.q.slice(1).some((t) => dans(x, y, t)));
  };
  /** Rien ne pousse dans l'eau : un bateau ou un ponton verdâtre passait pour une haie. La mer est écartée à part (littoral.js). */
  const vegetation = (G, env, mesures, prepare, C, s) => {
    const r = relever(G, env, mesures, prepare, C), sec = horsEau([...(env.e ?? []), ...(G.e ?? [])]);
    return rideaux({ ...r, a: r.a.filter(sec), b: r.b.filter(sec) }, env, s);
  };
  /** Rideaux d'arbres taillés, que le relevé confond en quelques gros houppiers : début et fin en Lambert 93, hauteur, rayon, un arbre tous les p mètres. */
  const RIDEAUX = [
    [656081.8, 7104239.5, 656096.2, 7104193.5, 8, 1.9, 3.3], [656122.6, 7104238, 656131, 7104224, 8.6, 1.9, 3.3], [656133.8, 7104218.5, 656141.6, 7104206.5, 8, 1.9, 3.3], // place de la République
  ];
  const rideaux = (r, env, s) => {
    if (!s) return r;
    for (const [X0, Y0, X1, Y1, h, ray, pas] of RIDEAUX) {
      const a = [X0 - s.x + W / 2, s.y + H / 2 - Y0], b = [X1 - s.x + W / 2, s.y + H / 2 - Y1], L = env.L ?? CADRE; if ((a[0] + b[0]) / 2 < L[0] || (a[0] + b[0]) / 2 >= L[2] || (a[1] + b[1]) / 2 < L[1] || (a[1] + b[1]) / 2 >= L[3]) continue;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / pas), pres = (t) => { const k = Math.max(0, Math.min(1, ((t[0] - a[0]) * (b[0] - a[0]) + (t[1] - a[1]) * (b[1] - a[1])) / (l * l))); return Math.hypot(t[0] - a[0] - k * (b[0] - a[0]), t[1] - a[1] - k * (b[1] - a[1])) < 3.4; };
      r.a = r.a.filter((t) => !pres(t)); r.b = r.b.filter((t) => !pres(t));
      for (let i = 0; i <= n; i++) r.a.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, h - 0.4 * Math.abs(Math.sin(i * 5)), ray]);
    }
    return r;
  };


  /** Alignements taillés, moins hauts sur les photos de rue que dans le relevé LiDAR : X, Y (Lambert 93), rayon, hauteur la plus grande, en mètres. */
  const TAILLES = [[656238.7, 7104507.5, 58, 13.4]]; // place Jean-Bart : la statue, socle compris, mesure 9,8 m
  /** Hauteur à donner à un arbre [x, y, hauteur, rayon] de la carte. */
  const hauteurArbre = (s, t) => { for (const [X, Y, r, h] of TAILLES) if (t[2] > h && Math.hypot(t[0] - X + s.x - W / 2, t[1] + Y - s.y - H / 2) < r) return h - 0.9 * Math.abs(Math.sin(t[0] * 3 + t[1])); return t[2]; };

  /**
   * Quartier voisin, chargé quand on s'en approche : mêmes données que les environs, avec ses toits et ses arbres du LiDAR.
   * b garde tous les bâtiments qui touchent la zone (pour les murs mitoyens) ; m marque ceux que ce quartier doit dessiner.
   */
  const AUTRE = { l: 480, h: 640 };
  const voisin = async (s, i, j) => {
    const L = [-AUTOUR + i * AUTRE.l, -AUTOUR + j * AUTRE.h, -AUTOUR + (i + 1) * AUTRE.l, -AUTOUR + (j + 1) * AUTRE.h];
    const [q, large, m] = await Promise.all([couches(topo(s, L), s, L), Promise.race([relance((bis) => charger(vueLarge(s, L, 2) + bis)), new Promise((r) => setTimeout(r, 14000))]).catch(() => null), lidar(s, L)]);
    // Un quartier sans ses bâtiments ne se montre pas : on le redemande (ville3d.js)
    if (q.manque && !q.b.length && q.r.length > 12) throw new Error('Bâtiments du quartier non reçus');
    for (const b of q.b) {
      const x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2;
      b.m = x >= L[0] && x < L[2] && y >= L[1] && y < L[3] && !(b.x1 > -AUTOUR && b.x0 < W + AUTOUR && b.y1 > -AUTOUR && b.y0 < H + AUTOUR);
    }
    const voi = await window.Voirie?.relever(s, L, q, LARGEUR);
    window.Habillage?.vetir(q.b, voi, q, s);
    window.Habillage?.jardins(q, voi, s);
    const env = { ...q, L, voi, ...tapis(L, large, null, q.r) }, veg = vegetation({ b: [], a: [] }, env, m, false, L, s);
    if (!large) env.manque = true; // sol sans photo : à redemander aussi
    const rel = m ? relief(q.b, m, L) : null;
    window.Edifices?.mesurer(q.b.filter((b) => b.m), rel);
    if (rel) { self.Toits3D?.poser(q.b.filter((b) => b.m), rel); delete rel.brut; }
    return { env, relief: rel, a: veg.a, buissons: veg.b, vide: !q.b.length && !q.r.length && !q.e.length && !large, entier: !q.manque && !!large && !!m?.complet };
  };

  return { relance, carreaux, eclaircir, vegetation, W, H, CENTRE, estCentre, versLambert, siteDe, chercher, fonds, quartier, emprises, environs, lidar, relief, voisin, vueLarge, hauteurArbre, AUTRE, AUTOUR };
})();
