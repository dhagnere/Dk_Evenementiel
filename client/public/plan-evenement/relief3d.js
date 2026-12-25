/*
 * Relief de la vue 3D : altitude du sol relevée par le LiDAR HD de l'IGN, un point tous les 2 m. Le zéro de la scène est la laisse de haute
 * mer du lieu, ou l'altitude courante du site loin des côtes. Rues, places, quais, digue, dunes, mobilier, arbres et promeneur se posent dessus.
 *
 * La surface est faite de triangles, les mêmes pour tous les sols qui se superposent (zone ouverte, quartier, parcelle vue de près) : ils ne
 * se traversent donc jamais. Un pavé de 8 m presque plan n'en compte que deux.
 */
window.Relief = (() => {
  const X = THREE, { W, H, relance, AUTRE, AUTOUR } = LieuxIGN, SERVEUR = 'https://data.geopf.fr';
  /** Pas des points, points par pavé, marge lue autour d'une zone (en points), pas et côté du relevé large. */
  const G = 2, N = 4, M = 8, GL = 24, CL = 9600;
  /** Écart, en mètres, sous lequel un pavé est dit plan. */
  const PLAN = 0.035;
  /**
   * Sols dont l'altitude est fixée, là où le relevé montre un ouvrage dessiné à part : contour en Lambert 93, altitude NGF.
   * Parvis haut de la Communauté urbaine : la dalle est dessinée par tunnels3d.js, le sol est celui de la rue qu'elle couvre.
   */
  const FIXES = [
    { z: 5.15, p: [[655796, 7104688.5], [655858.5, 7104629], [655843.5, 7104613], [655781.5, 7104672.5]] },
    { z: 6.2, p: [[655878.0, 7104641.0], [655886.7, 7104632.7], [655876.4, 7104621.9], [655867.7, 7104630.1]] }, // perron de l'entrée, dessiné avec le bâtiment
    // Poste de secours des Alliés, posé sur la plage au bout de sa terrasse ; pied et palier de l'escalier du stationnement haut
    { z: 5.3, p: [[656637, 7106085.6], [656650.6, 7106089], [656652.7, 7106080.6], [656639, 7106077.4]] },
    { z: 5.75, p: [[656712.8, 7106071], [656721.2, 7106073.2], [656722.2, 7106068.2], [656713.6, 7106066.2]] }, { z: 6.7, p: [[656713.6, 7106066], [656721, 7106067.6], [656722.2, 7106060.4], [656715.8, 7106059]] },
    // Marches du parvis de la gare : la place, en contrebas du hall
    { z: 4.6, p: [[655643, 7104018.6], [655648.8, 7104020.4], [655638.4, 7104053.6], [655632.6, 7104051.6]] }, { z: 5.85, p: [[655634.5, 7104017.6], [655642.8, 7104020.2], [655633, 7104051.6], [655624.4, 7104048.6]] },
  ];
  const FORMAT = encodeURIComponent('image/x-bil;bits=32');
  const grille = async (couche, x0, y0, x1, y1, w, h) => {
    const t = await relance((bis) => fetch(`${SERVEUR}/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2154&FORMAT=${FORMAT}&WIDTH=${w}&HEIGHT=${h}&LAYERS=${couche}&BBOX=${x0},${y0},${x1},${y1}${bis}`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`IGN : ${r.status}`)))), 6000);
    if (t.byteLength !== w * h * 4) throw new Error('Altitudes incomplètes');
    return new Float32Array(t);
  };
  const LIDAR = 'IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93', RGE = 'ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES';
  const delai = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms, null))]);

  /** Lieu en cours : { cle, s, mer, zero, large, zones, eaux }. */
  let lieu = null;

  const surface = (t, x, y) => {
    const u = Math.max(0, Math.min(t.nx - 1.0001, (x - t.L[0]) / G)), v = Math.max(0, Math.min(t.ny - 1.0001, (y - t.L[1]) / G)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * t.nx + i;
    const z = t.z, A = z[k], D = z[k + 1], B = z[k + t.nx], C = z[k + t.nx + 1];
    return a + b <= 1 ? A + (D - A) * a + (B - A) * b : C + (B - C) * (1 - a) + (D - C) * (1 - b);
  };
  const cleDe = (x, y) => (x >= -AUTOUR && y >= -AUTOUR && x < W + AUTOUR && y < H + AUTOUR ? '0' : Math.floor((x + AUTOUR) / AUTRE.l) + ',' + Math.floor((y + AUTOUR) / AUTRE.h));
  /** Relevé large, pour les endroits dont le quartier n'est pas encore là. */
  const loin = (x, y) => {
    const g = lieu?.large;
    if (!g) return lieu?.mer ? lieu.mer.altitude(x, y) : 0;
    const n = CL / GL, i = Math.max(0, Math.min(n - 1, Math.floor((x - W / 2 + CL / 2) / GL))), j = Math.max(0, Math.min(n - 1, Math.floor((y - H / 2 + CL / 2) / GL)));
    return cote(g[j * n + i], x, y);
  };
  /** Hauteur du sol au-dessus du zéro de la scène, plage comprise. */
  const alt = (x, y) => {
    if (!lieu) return 0;
    const t = lieu.zones.get(cleDe(x, y));
    return t ? surface(t, x, y) : loin(x, y);
  };
  /** Altitude NGF ramenée au zéro de la scène. L'estran garde la pente de littoral.js, qui s'accorde avec le niveau de la mer ; sa part sèche suit le relevé. */
  const cote = (z, x, y) => {
    const m = lieu.mer;
    if (!(z > -60)) return m ? m.altitude(x, y) : 0;
    const h = z - lieu.zero;
    if (!m) return h;
    const q = m.dSable(x, y);
    if (q > 60) return h;
    const d = m.ds(x, y), e = m.altitude(x, y);
    if (d < 0) return e;
    const lisse = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    return q < 1 ? e + (Math.max(e, h) - e) * lisse(-0.35, 0.5, h) : Math.max(h, e) + (h - Math.max(h, e)) * lisse(0, 14, q);
  };

  /** Prépare un lieu : zéro de la scène et relevé large. */
  const preparer = async (s, mer) => {
    const cle = `${s.x},${s.y}`;
    if (lieu?.cle === cle && (lieu.mer || !mer)) return;
    const l = (lieu = { cle, s, mer, zero: 4, large: null, zones: new Map(), eaux: [], cases: new Map(), encours: new Map() });
    const n = CL / GL;
    l.large = await delai(grille(RGE, s.x - CL / 2, s.y - CL / 2, s.x + CL / 2, s.y + CL / 2, n, n), 9000).catch(() => null);
    if (!l.large) return;
    const lu = (x, y) => l.large[Math.max(0, Math.min(n - 1, Math.floor((y - H / 2 + CL / 2) / GL))) * n + Math.max(0, Math.min(n - 1, Math.floor((x - W / 2 + CL / 2) / GL)))];
    const med = (t) => t.sort((a, b) => a - b)[t.length >> 1], c = [];
    // Laisse de haute mer au contact du sable : c'est là que la plage de littoral.js est à zéro
    if (mer) for (const h of mer.hautes) for (const p of h) if (Math.hypot(p[0] - W / 2, p[1] - H / 2) < 4000 && mer.dSable(...p) < 9 && mer.ds(...p) > 60) { const z = lu(...p); if (z > 1 && z < 9) c.push(z); }
    if (c.length > 8) l.zero = Math.round(med(c) * 10) / 10;
    else if (!mer) { const t = []; for (let x = -200; x < W + 200; x += GL) for (let y = -200; y < H + 200; y += GL) { const z = lu(x, y); if (z > -60) t.push(z); } if (t.length) l.zero = Math.round(med(t) * 10) / 10; }
  };

  /** Bouche les points inconnus d'après leurs voisins : moyennes de plus en plus larges, puis lissage. */
  const boucher = (z, su, w, h) => {
    const niv = [];
    let a = Float32Array.from(z, (v, i) => (su[i] ? v : 0)), p = Float32Array.from(su), l = w, c = h;
    while (l > 1 || c > 1) {
      niv.push([a, p, l, c]);
      const L = Math.ceil(l / 2), C = Math.ceil(c / 2), A = new Float32Array(L * C), Q = new Float32Array(L * C);
      for (let j = 0; j < c; j++) for (let i = 0; i < l; i++) { const k = j * l + i, K = (j >> 1) * L + (i >> 1); A[K] += a[k] * p[k]; Q[K] += p[k]; }
      for (let k = 0; k < A.length; k++) if (Q[k]) { A[k] /= Q[k]; Q[k] = 1; }
      [a, p, l, c] = [A, Q, L, C];
    }
    let r = a, rl = l, rc = c;
    for (let n = niv.length - 1; n >= 0; n--) {
      const [b, q, L, C] = niv[n], o = new Float32Array(L * C);
      for (let j = 0; j < C; j++) for (let i = 0; i < L; i++) {
        const k = j * L + i;
        if (q[k]) { o[k] = b[k]; continue; }
        const u = Math.max(0, Math.min(rl - 1, i / 2 - 0.25)), v = Math.max(0, Math.min(rc - 1, j / 2 - 0.25)), i0 = Math.floor(u), j0 = Math.floor(v), i1 = Math.min(rl - 1, i0 + 1), j1 = Math.min(rc - 1, j0 + 1), f = u - i0, g = v - j0;
        o[k] = (r[j0 * rl + i0] * (1 - f) + r[j0 * rl + i1] * f) * (1 - g) + (r[j1 * rl + i0] * (1 - f) + r[j1 * rl + i1] * f) * g;
      }
      [r, rl, rc] = [o, L, C];
    }
    for (let n = 0; n < 24; n++) for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; if (!su[k]) r[k] = (r[k - 1] + r[k + 1] + r[k - w] + r[k + w]) / 4; }
    return r;
  };

  /** Relève le sol d'une zone L (repère de la carte) ; env : ses couches. Un seul calcul par zone. */
  const relever = (cle, L, env, larg) => {
    const l = lieu;
    if (!l) return Promise.resolve();
    if (l.zones.has(cle)) { eaux(l, env, l.zones.get(cle)); return Promise.resolve(); }
    if (!l.encours.has(cle)) l.encours.set(cle, calculer(l, cle, L, env, larg).catch((e) => console.warn('Relief', cle, e)).finally(() => l.encours.delete(cle)));
    return l.encours.get(cle);
  };
  const calculer = async (l, cle, L, env, larg) => {
    const w = (L[2] - L[0]) / G + 1 + 2 * M, h = (L[3] - L[1]) / G + 1 + 2 * M, X0 = L[0] - M * G, Y0 = L[1] - M * G, bx = l.s.x - W / 2 + X0 - G / 2, by = l.s.y + H / 2 - Y0 + G / 2, lire = (c) => grille(c, bx, by - h * G, bx + w * G, by, w, h);
    const brut = (await delai(lire(LIDAR), 9000).catch(() => null)) || (await delai(lire(RGE), 9000).catch(() => null));
    if (!brut || l !== lieu) return;
    const z = Float32Array.from(brut), su = new Uint8Array(w * h);
    for (let k = 0; k < z.length; k++) su[k] = z[k] > -20 && z[k] < 400 ? 1 : 0;
    // Dessins au point près : eau d'un côté, ouvrages à effacer de l'autre
    const toile = (f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(1 / G, 0, 0, 1 / G, 0.5 - X0 / G, 0.5 - Y0 / G); g.lineJoin = 'round'; f(g); const d = g.getImageData(0, 0, w, h).data; return (k) => d[k * 4 + 3] > 110; };
    const contour = (g, s) => { g.beginPath(); for (const r of s) { r.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); } };
    const eau = toile((g) => { for (const s of env.e || []) { contour(g, s); g.fill('evenodd'); } });
    const trou = toile((g) => {
      for (const d of env.dalles || []) { contour(g, [d.c]); g.fill(); g.lineWidth = 5; g.stroke(); }
      for (const d of env.descentes || []) { g.lineWidth = d.l + 5; g.beginPath(); g.moveTo(...d.a); g.lineTo(...d.b); g.stroke(); }
      // Une rue qui descend dans un tunnel : la tranchée est dessinée par tunnels3d.js, le sol autour reste à sa hauteur
      const pres = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1;
      for (const t of env.tunnels || []) {
        const e = larg(t) + 9;
        g.lineWidth = e; g.beginPath(); t.p.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke();
        for (const b of [t.p[0], t.p[t.p.length - 1]]) for (const r of [...(env.r || []), ...(env.fer || [])]) {
          const p = pres(r.p[0], b) ? r.p : pres(r.p[r.p.length - 1], b) ? [...r.p].reverse() : null;
          if (!p) continue;
          g.beginPath(); g.moveTo(...p[0]);
          let s = 0;
          for (let i = 1; i < p.length && s < 62; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), k = Math.min(1, (62 - s) / (d || 1)); g.lineTo(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k); s += d; }
          g.stroke();
        }
      }
    });
    const mouille = new Uint8Array(w * h);
    for (let k = 0; k < su.length; k++) if (eau(k) || (l.mer && l.mer.ds(X0 + (k % w) * G, Y0 + Math.floor(k / w) * G) < 0)) mouille[k] = 1;
    // Au bord de l'eau, un point relevé tombe à moitié dans le vide : seul compte le haut du quai
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = j * w + i;
      if (mouille[k] || trou(k)) { su[k] = 0; continue; }
      let bord = false, haut = -99;
      for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= w || J >= h) continue; const q = J * w + I; if (mouille[q]) bord ||= Math.abs(a) < 2 && Math.abs(b) < 2; else if (brut[q] > -20) haut = Math.max(haut, brut[q]); }
      if (bord && brut[k] < haut - 0.6) su[k] = 0;
    }
    for (const f of FIXES) { const p = f.p.map(([X, Y]) => [X - l.s.x + W / 2, l.s.y + H / 2 - Y]); if (!p.some((q) => q[0] > X0 && q[0] < X0 + w * G && q[1] > Y0 && q[1] < Y0 + h * G)) continue; const d = toile((g) => { contour(g, [p]); g.fill(); }); for (let k = 0; k < z.length; k++) if (d(k) && !mouille[k]) { z[k] = f.z; su[k] = 1; } }
    if (!su.some((v) => v)) return;
    const p = boucher(z, su, w, h), nx = (L[2] - L[0]) / G + 1, ny = (L[3] - L[1]) / G + 1, r = new Float32Array(nx * ny);
    // Le grain du relevé s'efface sur un sol régulier ; une marche, un quai ou un talus gardent leur arête
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = (j + M) * w + i + M;
      let a = 99, b = -99, s = 0;
      for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const q = p[k + v * w + u]; a = Math.min(a, q); b = Math.max(b, q); s += q * (2 - Math.abs(u)) * (2 - Math.abs(v)); }
      r[j * nx + i] = cote(b - a < 0.55 ? s / 16 : p[k], L[0] + i * G, L[1] + j * G);
    }
    if (l !== lieu) return;
    const t = { L, nx, ny, z: r, plans: null, brut, w, h, X0, Y0 };
    accorder(l, t);
    l.zones.set(cle, t);
    eaux(l, env, t);
    delete t.brut;
  };

  /** Reprend le bord des zones déjà posées, puis aplanit les pavés presque plans. */
  const accorder = (l, t) => {
    const { L, nx, ny, z } = t, fixe = new Uint8Array(nx * ny);
    const suivre = (i, j, dx, dy) => { const x = L[0] + i * G, y = L[1] + j * G, v = l.zones.get(cleDe(x + dx, y + dy)); if (!v) return; const a = Math.round((x - v.L[0]) / G), b = Math.round((y - v.L[1]) / G); if (a < 0 || b < 0 || a >= v.nx || b >= v.ny) return; z[j * nx + i] = v.z[b * v.nx + a]; fixe[j * nx + i] = 1; };
    for (let i = 0; i < nx; i++) for (const d of [-0.5, 0.5]) { suivre(i, 0, d, -1); suivre(i, ny - 1, d, 1); }
    for (let j = 0; j < ny; j++) for (const d of [-0.5, 0.5]) { suivre(0, j, -1, d); suivre(nx - 1, j, 1, d); }
    const bx = (nx - 1) / N, by = (ny - 1) / N, plans = (t.plans = new Uint8Array(bx * by));
    const a4 = (k) => { const A = z[k], D = z[k + N], B = z[k + N * nx], C = z[k + N * nx + N]; return (u, v) => (u + v <= 1 ? A + (D - A) * u + (B - A) * v : C + (B - C) * (1 - u) + (D - C) * (1 - v)); };
    for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) {
      const k = j * N * nx + i * N, f = a4(k);
      let ok = 1;
      for (let v = 0; v <= N && ok; v++) for (let u = 0; u <= N; u++) { const q = k + v * nx + u; if (Math.abs(z[q] - f(u / N, v / N)) > (fixe[q] ? 0.002 : PLAN)) { ok = 0; break; } }
      plans[j * bx + i] = ok;
    }
    const pose = Float32Array.from(z);
    for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) if (plans[j * bx + i]) { const k = j * N * nx + i * N, f = a4(k); for (let v = 0; v <= N; v++) for (let u = 0; u <= N; u++) { const q = k + v * nx + u; if (!fixe[q]) pose[q] = f(u / N, v / N); } }
    t.z = pose;
  };

  /** Niveau de chaque plan d'eau : l'IGN l'aplanit dans son relevé. Deux morceaux d'un même bassin gardent le même. */
  const eaux = (l, env, t) => {
    for (const s of env.e || []) {
      if (s.niv !== undefined) continue;
      const x = s[0].map((p) => p[0]), y = s[0].map((p) => p[1]), b = [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
      const c = l.eaux.find((e) => e.b[0] <= b[2] + 2 && e.b[2] >= b[0] - 2 && e.b[1] <= b[3] + 2 && e.b[3] >= b[1] - 2 && e.s[0].some((p) => s[0].some((q) => Math.abs(p[0] - q[0]) < 0.6 && Math.abs(p[1] - q[1]) < 0.6)));
      if (c) { s.niv = c.niv; continue; }
      if (!t.brut) continue;
      const v = [];
      for (let j = Math.max(1, Math.floor((b[1] - t.Y0) / G)); j < Math.min(t.h - 1, (b[3] - t.Y0) / G); j++) for (let i = Math.max(1, Math.floor((b[0] - t.X0) / G)); i < Math.min(t.w - 1, (b[2] - t.X0) / G); i++) { const z = t.brut[j * t.w + i]; if (z > -20 && dans(t.X0 + i * G, t.Y0 + j * G, s)) v.push(z); }
      if (!v.length) continue;
      v.sort((p, q) => p - q);
      s.niv = Math.round((v[Math.floor(v.length * 0.3)] - l.zero) * 10) / 10;
      if (v.length > 12) l.eaux.push({ b, s, niv: s.niv });
    }
  };
  const dans1 = (x, y, l) => { let k = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < ((l[j][0] - l[i][0]) * (y - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) k = !k; return k; };
  const dans = (x, y, s) => dans1(x, y, s[0]) && !s.slice(1).some((t) => dans1(x, y, t));
  /** Niveau du plan d'eau le plus proche de ce point, à moins de 14 m ; sinon la profondeur d'usage sous le sol. */
  const eauPres = (env, x, y) => {
    let d = 14, n = null;
    for (const s of env.e || []) {
      if (s.niv === undefined) continue;
      if (dans1(x, y, s[0])) return s.niv;
      for (let i = 1; i < s[0].length; i++) { const p = s[0][i - 1], q = s[0][i], u = q[0] - p[0], v = q[1] - p[1], k = Math.max(0, Math.min(1, ((x - p[0]) * u + (y - p[1]) * v) / (u * u + v * v || 1))), e = Math.hypot(x - p[0] - u * k, y - p[1] - v * k); if (e < d) { d = e; n = s.niv; } }
    }
    return n ?? alt(x, y) + Littoral.EAU;
  };

  /** Surface d'un rectangle calé sur les pavés de 8 m : mêmes sommets que toutes les autres. Positions depuis son centre, comme un plan. */
  const geometrie = (x0, y0, l, h) => {
    const t = lieu?.zones.get(cleDe(x0 + 1, y0 + 1)), c = N * G, nb = Math.round(l / c), mb = Math.round(h / c), po = [], uv = [], no = [], id = [], vus = new Map();
    const at = (x, y) => (t ? surface(t, x, y) : alt(x, y));
    const som = (x, y) => {
      const k = Math.round((y - y0) / G) * 100003 + Math.round((x - x0) / G);
      let n = vus.get(k);
      if (n === undefined) {
        vus.set(k, (n = po.length / 3));
        po.push(x - x0 - l / 2, at(x, y), y - y0 - h / 2);
        uv.push((x - x0) / l, 1 - (y - y0) / h);
        const a = (at(x - G, y) - at(x + G, y)) / (2 * G), b = (at(x, y - G) - at(x, y + G)) / (2 * G), d = Math.hypot(a, 1, b);
        no.push(a / d, 1 / d, b / d);
      }
      return n;
    };
    const quad = (x, y, e) => { const a = som(x, y), b = som(x, y + e), g = som(x + e, y + e), d = som(x + e, y); id.push(a, b, d, b, g, d); };
    for (let j = 0; j < mb; j++) for (let i = 0; i < nb; i++) {
      const x = x0 + i * c, y = y0 + j * c, plan = t && t.plans[Math.round((y - t.L[1]) / c) * ((t.nx - 1) / N) + Math.round((x - t.L[0]) / c)];
      if (plan || !t) quad(x, y, c);
      else for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) quad(x + u * G, y + v * G, G);
    }
    const g = new X.BufferGeometry();
    g.setAttribute('position', new X.Float32BufferAttribute(po, 3));
    g.setAttribute('normal', new X.Float32BufferAttribute(no, 3));
    g.setAttribute('uv', new X.Float32BufferAttribute(uv, 2));
    g.setIndex(id);
    return g;
  };

  // ————— Bâtiments —————
  /** Pied de quelques monuments, en altitude NGF : ils sont bâtis sur deux niveaux. */
  const PIEDS = { cud: 4.4, gare: 6, 'parc-ecluse': 4.7, 'sanitaires-thevenet': 6.68 };
  const KASE = 16, ranger = (b) => { for (let i = Math.floor(b.x0 / KASE); i <= Math.floor(b.x1 / KASE); i++) for (let j = Math.floor(b.y0 / KASE); j <= Math.floor(b.y1 / KASE); j++) { const k = i * 100003 + j; lieu.cases.has(k) ? lieu.cases.get(k).push(b) : lieu.cases.set(k, [b]); } };
  /**
   * Donne à chaque bâtiment le niveau de son rez-de-chaussée (b.base) et le point le plus bas de son pourtour (b.pied). Un immeuble reste
   * de niveau : sur un terrain presque plat, il prend la hauteur courante de son pourtour ; sur une pente, celle du côté bas, où il est posé.
   */
  const asseoir = (bats) => {
    if (!lieu) return;
    for (const b of bats) {
      if (b.base !== undefined && b.lieu === lieu.cle) continue;
      b.lieu = lieu.cle;
      const l = b.p[0], t = [], f = [], v = b.digue?.v;
      for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3)); for (let k = 0; k < n; k++) { const x = p[0] + ((q[0] - p[0]) * (k + 0.5)) / n, y = p[1] + ((q[1] - p[1]) * (k + 0.5)) / n, z = alt(x, y); t.push(z); if (v) f.push([x * v[0] + y * v[1], z]); } }
      const s = [...t].sort((a, c) => a - c), de = (r) => s[Math.floor((s.length - 1) * r)];
      b.pied = s[0];
      b.base = de(0.9) - de(0.1) > 1.3 ? de(0.15) : de(0.5);
      // Façade relevée ou tournée vers la mer : c'est son trottoir qui compte
      if (v) { const m = Math.max(...f.map((q) => q[0])), a = f.filter((q) => q[0] > m - 1.6).map((q) => q[1]).sort((p, q) => p - q); if (a.length) b.base = a[a.length >> 1]; }
      if (PIEDS[b.mon?.k] !== undefined) b.base = PIEDS[b.mon.k] - lieu.zero;
      ranger(b);
    }
  };
  const baseEn = (x, y) => { for (const b of lieu?.cases.get(Math.floor(x / KASE) * 100003 + Math.floor(y / KASE)) || []) if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && dans1(x, y, b.p[0])) return b.base; return alt(x, y); };
  /** Soubassement : là où le sol passe sous le rez-de-chaussée, le mur descend jusqu'à lui. pan(a, b, y0, y1) dessine un morceau. */
  const socle = (b, pan) => {
    if (b.mon?.sol || !(b.pied < b.base - 0.04)) return;
    for (const ring of b.p) {
      let ar = 0;
      ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; ar += p[0] * q[1] - q[0] * p[1]; });
      const l = ar > 0 === (ring === b.p[0]) ? [...ring].reverse() : ring;
      for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(d / 4)); if (d < 0.05) continue; for (let k = 0; k < n; k++) { const a = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n], c = [p[0] + ((q[0] - p[0]) * (k + 1)) / n, p[1] + ((q[1] - p[1]) * (k + 1)) / n], y = Math.min(alt(...a), alt(...c)) - 0.12; if (y < b.base - 0.03) pan(a, c, y - b.base, 0); } }
    }
  };

  /** Fait suivre le sol à une forme posée à plat, découpée en morceaux de 4 m au plus. ox, oy : place de son origine sur la carte. */
  const draper = (geo, ox = 0, oy = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo, noms = Object.keys(g.attributes), S = noms.map((n) => g.attributes[n].itemSize), D = noms.map((n) => g.attributes[n].array), ip = noms.indexOf('position'), out = noms.map(() => []);
    let reste = 60000;
    const couper = (T, n) => {
      const p = T.map((v) => v[ip]), L = [0, 1, 2].map((i) => Math.hypot(p[i][0] - p[(i + 1) % 3][0], p[i][2] - p[(i + 1) % 3][2])), m = L.indexOf(Math.max(...L));
      if (L[m] < 4 || n > 16 || reste <= 0) { reste--; for (const v of T) v.forEach((a, k) => { if (k === ip) out[k].push(a[0], a[1] + alt(a[0] + ox, a[2] + oy), a[2]); else out[k].push(...a); }); return; }
      const A = T[m], B = T[(m + 1) % 3], C = T[(m + 2) % 3], I = A.map((a, k) => a.map((v, i) => (v + B[k][i]) / 2));
      couper([A, I, C], n + 1); couper([I, B, C], n + 1);
    };
    for (let i = 0; i + 2 < g.attributes.position.count; i += 3) couper([0, 1, 2].map((k) => noms.map((_, a) => Array.from(D[a].slice((i + k) * S[a], (i + k + 1) * S[a])))), 0);
    noms.forEach((n, k) => geo.setAttribute(n, new X.Float32BufferAttribute(out[k], S[k])));
    geo.setIndex(null);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  };

  return { preparer, relever, alt, eauPres, geometrie, asseoir, baseEn, socle, draper, get zero() { return lieu?.zero ?? 0; }, get lieu() { return lieu; }, PAVE: N * G };
})();
