// Mer et rivage d'un lieu, d'après les laisses de mer et l'estran de la BD TOPO : l'IGN relève ces lignes, pas la surface de la mer.
window.Littoral = (() => {
  const { W, H, relance } = LieuxIGN, SERVEUR = 'https://data.geopf.fr';
  /** Grille de N × N cases de M mètres, centrée sur le lieu. */
  const M = 8, N = 1200, COTE = N * M, OX = W / 2 - COTE / 2, OY = H / 2 - COTE / 2;
  /** Niveau de la mer sous la digue, largeur de la pente jusqu'à l'eau, et bande où le sable se voit encore sous l'eau. */
  const EAU = -1.8, PENTE = 70, FOND = 45;
  const toile = (l, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(l)); c.height = Math.max(1, Math.round(h)); return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const borne = (v, a, b) => Math.max(a, Math.min(b, v));

  const couche = async (s, nom, champs) => {
    const z = [s.x - COTE / 2, s.y - COTE / 2, s.x + COTE / 2, s.y + COTE / 2].join(',');
    const r = await relance((bis) => fetch(`${SERVEUR}/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&OUTPUTFORMAT=application/json&SRSNAME=EPSG:2154&TYPENAMES=BDTOPO_V3:${nom}&PROPERTYNAME=geometrie,${champs}&BBOX=${z},EPSG:2154${bis}`).then((q) => (q.ok ? q.json() : Promise.reject(new Error(`IGN : ${q.status}`)))), 6000);
    return r.features.filter((f) => f.geometry);
  };
  /** Altitudes du sol, un point tous les 12 m : elles disent de quel côté d'une laisse se trouve la mer. */
  const altitudes = async (s) => {
    const n = COTE / 12, z = [s.x - COTE / 2, s.y - COTE / 2, s.x + COTE / 2, s.y + COTE / 2].join(',');
    const t = await relance((bis) => fetch(`${SERVEUR}/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2154&FORMAT=${encodeURIComponent('image/x-bil;bits=32')}&WIDTH=${n}&HEIGHT=${n}&LAYERS=ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES&BBOX=${z}${bis}`).then((q) => (q.ok ? q.arrayBuffer() : Promise.reject(new Error(`IGN : ${q.status}`)))), 7000);
    if (t.byteLength !== n * n * 4) throw new Error('Altitudes incomplètes');
    const v = new Float32Array(t);
    return (x, y) => { const i = Math.floor((x - OX) / 12), j = Math.floor((y - OY) / 12); return i < 0 || j < 0 || i >= n || j >= n ? null : Math.max(-20, v[j * n + i]); };
  };

  /** Distance, en mètres, de chaque case à la plus proche case marquée. */
  const distances = (vrai) => {
    const d = new Float32Array(N * N).fill(1e6), D = M * Math.SQRT2;
    for (let k = 0; k < d.length; k++) if (vrai(k)) d[k] = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i;
      let v = d[k];
      if (i) v = Math.min(v, d[k - 1] + M);
      if (j) { v = Math.min(v, d[k - N] + M); if (i) v = Math.min(v, d[k - N - 1] + D); if (i < N - 1) v = Math.min(v, d[k - N + 1] + D); }
      d[k] = v;
    }
    for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) {
      const k = j * N + i;
      let v = d[k];
      if (i < N - 1) v = Math.min(v, d[k + 1] + M);
      if (j < N - 1) { v = Math.min(v, d[k + N] + M); if (i) v = Math.min(v, d[k + N - 1] + D); if (i < N - 1) v = Math.min(v, d[k + N + 1] + D); }
      d[k] = v;
    }
    return d;
  };
  /** Moyenne sur 3 × 3 cases : efface les marches de la grille. */
  const lisser = (d) => {
    const r = new Float32Array(d);
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; r[k] = (d[k - N - 1] + d[k - N] + d[k - N + 1] + d[k - 1] + d[k] + d[k + 1] + d[k + N - 1] + d[k + N] + d[k + N + 1]) / 9; }
    return r;
  };
  const lecteur = (d) => (x, y) => {
    const u = borne((x - OX) / M - 0.5, 0, N - 1.001), v = borne((y - OY) / M - 0.5, 0, N - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i;
    return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + N] * (1 - a) + d[k + N + 1] * a) * b;
  };
  const chemin = (c, polys) => { c.beginPath(); for (const s of polys) for (const r of s) { r.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); } };
  const aire = (l) => Math.abs(l.reduce((a, p, i) => { const q = l[(i + 1) % l.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  const tour = (l) => l.reduce((a, p, i) => { const q = l[(i + 1) % l.length]; return a + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);

  const calculer = async (s) => {
    const laisses = await couche(s, 'limite_terre_mer', 'niveau');
    if (!laisses.length) return null;
    const [estran, alt] = await Promise.all([couche(s, 'zone_d_estran', 'nature'), altitudes(s)]);
    const loc = (l) => l.map((p) => [p[0] - s.x + W / 2, s.y - p[1] + H / 2]);
    const parties = (g, simple) => (g.type === simple ? [g.coordinates] : g.coordinates);
    const surfaces = (test) => estran.filter((f) => test(f.properties.nature || '')).flatMap((f) => parties(f.geometry, 'Polygon').map((p) => p.map(loc)));
    const lignes = laisses.flatMap((f) => parties(f.geometry, 'LineString').map(loc));
    const roches = surfaces((n) => /Rocher/.test(n)), etroit = (p) => (2 * aire(p[0])) / tour(p[0]) < 14;
    // Un rocher long et étroit au large est un brise-lames : l'eau l'entoure. Les platiers rocheux se parcourent à pied, comme le sable.
    const digues = roches.filter(etroit), platiers = roches.filter((p) => !etroit(p)), galets = surfaces((n) => /alet|ravier/.test(n)), sable = surfaces((n) => !/Rocher|alet|ravier/.test(n));
    const plage = [...sable, ...galets, ...platiers];

    // Estran et laisses sur la grille, puis régions qu'ils séparent
    const [, g] = toile(N, N);
    g.setTransform(1 / M, 0, 0, 1 / M, -OX / M, -OY / M);
    for (const p of plage) { chemin(g, [p]); g.fill('evenodd'); }
    const im = g.getImageData(0, 0, N, N).data, seche = new Uint8Array(N * N), barre = new Uint8Array(N * N);
    for (let k = 0; k < seche.length; k++) seche[k] = im[k * 4 + 3] > 127 ? 1 : 0;
    const caseDe = (x, y) => { const i = Math.floor((x - OX) / M), j = Math.floor((y - OY) / M); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
    const segments = (f) => { for (const l of lignes) for (let i = 1; i < l.length; i++) f(l[i - 1], l[i], Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); };
    segments((a, b, d) => { const n = Math.max(1, Math.ceil(d / (M / 2))); for (let t = 0; t <= n; t++) { const k = caseDe(a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n); if (k >= 0) barre[k] = 1; } });
    const region = new Int32Array(N * N), voix = [0], taille = [0], file = new Int32Array(N * N);
    for (let k0 = 0; k0 < region.length; k0++) {
      if (region[k0] || seche[k0] || barre[k0]) continue;
      const id = voix.push(0) - 1;
      let n = 0;
      file[n++] = k0;
      region[k0] = id;
      for (let t = 0; t < n; t++) { const k = file[t], i = k % N; for (const u of [i ? k - 1 : -1, i < N - 1 ? k + 1 : -1, k - N, k + N]) if (u >= 0 && u < region.length && !region[u] && !seche[u] && !barre[u]) { region[u] = id; file[n++] = u; } }
      taille[id] = n;
    }
    // Le sens des laisses varie d'une côte à l'autre : le côté le plus bas l'emporte, à la longueur
    segments((a, b, d) => {
      if (d < 1) return;
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = [(-(b[1] - a[1]) / d) * 18, ((b[0] - a[0]) / d) * 18];
      const c = [1, -1].map((e) => [m[0] + n[0] * e, m[1] + n[1] * e]), h = c.map((p) => alt(...p)), r = c.map((p) => { const k = caseDe(...p); return k < 0 ? 0 : region[k]; });
      if (h[0] === null || h[1] === null || Math.abs(h[0] - h[1]) < 0.3) return;
      const bas = h[0] < h[1] ? 0 : 1;
      voix[r[bas]] += d;
      voix[r[1 - bas]] -= d;
    });
    const mer = new Uint8Array(N * N);
    let n = 0;
    for (let k = 0; k < mer.length; k++) if (region[k] && voix[region[k]] > 0) { mer[k] = 1; n++; }
    if (n < 40) return null;
    // La laisse et le contour de l'estran ne coïncident pas toujours : les lambeaux pris entre les deux sont du sable
    const lambeau = (k) => !mer[k] && !seche[k] && (barre[k] || taille[region[k]] < 400);
    for (let passe = 0; passe < 4; passe++) for (let k = N; k < mer.length - N; k++) if (lambeau(k) && (seche[k - 1] || seche[k + 1] || seche[k - N] || seche[k + N])) seche[k] = 1;
    // Une laisse sans estran suit un quai ou une jetée ; ailleurs, elle appartient à l'eau
    const dMer = distances((k) => mer[k]), dTerre = distances((k) => !mer[k]), signe = new Float32Array(N * N);
    for (let k = 0; k < signe.length; k++) signe[k] = mer[k] ? M / 2 - dTerre[k] : dMer[k] - M / 2;
    const ds = lecteur(lisser(signe)), dFerme = lecteur(distances((k) => !mer[k] && !seche[k])), dSable = lecteur(distances((k) => seche[k]));

    /** Altitude du sol : la plage descend vers la mer, le reste est à zéro. */
    const altitude = (x, y) => {
      const q = dSable(x, y);
      if (q > FOND + M) return 0;
      const d = ds(x, y);
      if (d >= PENTE) return 0;
      if (d < 0) return EAU + d * 0.038;
      if (q > M) return 0;
      const f = dFerme(x, y), t = borne(d / Math.min(PENTE, d + f + 0.01), 0, 1);
      return EAU * Math.pow(1 - t, 1.5);
    };
    /** Vrai là où l'on n'a plus pied : au large d'une plage, ou au pied d'un quai. */
    const profond = (x, y) => { const d = ds(x, y); return d < -2 && (d < -14 || dSable(x, y) > FOND); };

    /** Rivage pour la carte graphique : rouge, distance au bord de l'eau ; vert, proximité d'une plage. */
    const [image, ic] = toile(N, N), id = ic.createImageData(N, N);
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const x = OX + (i + 0.5) * M, y = OY + (j + 0.5) * M; id.data[k * 4] = 127.5 + borne(ds(x, y), -127, 127); id.data[k * 4 + 1] = borne(255 - dSable(x, y) * 1.6, 0, 255); id.data[k * 4 + 3] = 255; }
    ic.putImageData(id, 0, 0);

    const faits = new Map();
    /**
     * Mer et sable d'une zone L, à deux points par mètre. mer : surface de l'eau ; coupe : eau où le sol disparaît ;
     * sable, galets, platiers : estran, prolongé sous l'eau ; humide : sable mouillé. null si la zone est loin de la côte.
     */
    const zone = (L) => {
      const cle = L.join();
      if (faits.has(cle)) return faits.get(cle);
      const w = (L[2] - L[0]) * 2, h = (L[3] - L[1]) * 2;
      let eau = false, sec = false;
      for (let x = L[0]; x <= L[2]; x += M) for (let y = L[1]; y <= L[3]; y += M) { const k = caseDe(x, y); if (k >= 0) { eau ||= !!mer[k]; sec ||= !!seche[k]; } }
      if (!eau && !sec) { faits.set(cle, null); return null; }
      const plan = (c) => c.setTransform(2, 0, 0, 2, -L[0] * 2, -L[1] * 2);
      // La grille situe la mer ; les laisses, tracées ici au demi-mètre, en donnent le bord exact
      const [m, mc] = toile(w, h);
      plan(mc);
      mc.lineWidth = 0.9;
      for (const p of plage) { chemin(mc, [p]); mc.fill('evenodd'); }
      for (const l of lignes) { mc.beginPath(); l.forEach((p, i) => (i ? mc.lineTo(...p) : mc.moveTo(...p))); mc.stroke(); }
      const bd = mc.getImageData(0, 0, w, h), plein = new Uint8Array(w * h), f = new Int32Array(w * h);
      let q = 0;
      const pris = (k) => { if (!plein[k] && bd.data[k * 4 + 3] < 90) { plein[k] = 1; f[q++] = k; } };
      if (eau) {
        for (let j = 4; j < h; j += 8) for (let i = 4; i < w; i += 8) if (ds(L[0] + i / 2, L[1] + j / 2) < -14) pris(j * w + i);
        for (let t = 0; t < q; t++) { const k = f[t], i = k % w, j = (k / w) | 0; if (!(i & 7) && !(j & 7) && ds(L[0] + i / 2, L[1] + j / 2) > 14) continue; if (i) pris(k - 1); if (i < w - 1) pris(k + 1); if (j) pris(k - w); if (j < h - 1) pris(k + w); }
      }
      for (let k = 0; k < plein.length; k++) bd.data[k * 4 + 3] = plein[k] ? 255 : 0;
      mc.putImageData(bd, 0, 0);
      const masque = (polys) => { if (!polys.length) return null; const [c, g] = toile(w, h); plan(g); for (const p of polys) { chemin(g, [p]); g.fill('evenodd'); } return c; };
      /** Voile lu sur la grille, un point tous les deux mètres. */
      const voile = (v) => { const a = w / 4, b = h / 4, [c, g] = toile(a, b), t = g.createImageData(a, b); for (let j = 0, k = 3; j < b; j++) for (let i = 0; i < a; i++, k += 4) t.data[k] = 255 * borne(v(L[0] + i * 2 + 1, L[1] + j * 2 + 1), 0, 1); g.putImageData(t, 0, 0); return c; };
      const [sous, sg] = toile(w, h), [coupe, cg] = toile(w, h);
      const bord = voile((x, y) => (FOND - dSable(x, y)) / 3 + 0.5);
      sg.drawImage(voile((x, y) => Math.min((FOND + 4 - dSable(x, y)) / 3, (16 - ds(x, y)) / 3, (dFerme(x, y) - 3) / 3)), 0, 0, w, h);
      cg.drawImage(m, 0, 0);
      cg.globalCompositeOperation = 'destination-out';
      cg.drawImage(bord, 0, 0, w, h);
      const r = { mer: m, coupe, sous, sable: masque(sable), galets: masque(galets), platiers: masque(platiers), humide: voile((x, y) => { if (dSable(x, y) > FOND + M) return 0; const d = ds(x, y) + 5 * Math.sin(x / 23 + y / 31) + 3 * Math.sin(x / 9 - y / 13); return d < 9 ? 1 : d < 24 ? 1 - (d - 9) / 25 : 0.4 - (d - 24) / 130; }), eau, sec };
      faits.set(cle, r);
      if (faits.size > 12) faits.delete(faits.keys().next().value);
      return r;
    };
    /** Mer et estran de la carte, aux couleurs du plan clair. */
    let claire;
    const plan = () => {
      if (claire !== undefined) return claire;
      const z = zone([0, 0, W, H]);
      if (!z) return (claire = null);
      const [c, g] = toile(W * 2, H * 2);
      for (const [m, teinte] of [[z.mer, '#bcd9ea'], [z.sable, '#f1e4c1'], [z.galets, '#dcd5c8'], [z.platiers, '#cdc3ae']]) if (m) { const [t, h] = toile(W * 2, H * 2); h.drawImage(m, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = teinte; h.fillRect(0, 0, W * 2, H * 2); g.drawImage(t, 0, 0); }
      return (claire = c);
    };
    /** Vrai là où rien ne pousse : la mer et l'estran. */
    const nu = (x, y) => ds(x, y) < 0 || dSable(x, y) < 1;
    return { zone, plan, altitude, nu, profond, ds, mer: (x, y) => ds(x, y) < 0, image, OX, OY, COTE, lignes, digues, platiers, sable, galets };
  };

  /** Un seul calcul par lieu ; null loin des côtes ou si l'IGN ne répond pas. */
  let garde = null;
  const charger = (s) => {
    const cle = `${s.x},${s.y}`;
    if (garde?.cle !== cle) garde = { cle, p: calculer(s).catch(() => { if (garde?.cle === cle) garde = null; return null; }) };
    return garde.p;
  };
  return { charger, EAU };
})();
