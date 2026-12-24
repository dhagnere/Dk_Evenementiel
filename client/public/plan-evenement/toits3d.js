// Toits de la vue 3D : le relevé LiDAR est ramené à des pans plans, orientés comme les murs, puis redessiné
// avec des arêtes nettes, de la tuile, de l'ardoise ou une étanchéité. La première partie ne dépend pas de three.js :
// elle sert aussi dans ville-atelier.js.
self.Toits3D = (() => {
  const X = self.THREE; // absent dans l'atelier, qui ne fait que les calculs
  const VIDE = 255, DROIT = Math.PI / 2;

  // ————— Du relevé aux pans —————
  /** Orientations des murs, entre 0 et 90°, la principale d'abord : un immeuble en courbe en a plusieurs. */
  const orientations = (rings) => {
    const n = 45, s = new Float64Array(n), aretes = [];
    for (const r of rings) for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l < 0.3) continue;
      let a = Math.atan2(q[1] - p[1], q[0] - p[0]) % DROIT;
      if (a < 0) a += DROIT;
      aretes.push([a, l]);
      s[Math.min(n - 1, Math.floor((a / DROIT) * n))] += l;
    }
    const total = aretes.reduce((x, e) => x + e[1], 0), pris = [];
    for (let tour = 0; tour < 4; tour++) {
      let k = 0, m = -1;
      for (let i = 0; i < n; i++) { const v = s[i] + 0.6 * (s[(i + 1) % n] + s[(i + n - 1) % n]); if (v > m) { m = v; k = i; } }
      if (tour && m < total * 0.1) break;
      const c = ((k + 0.5) / n) * DROIT;
      let x = 0, t = 0;
      for (const [a, l] of aretes) { let d = a - c; if (d > DROIT / 2) d -= DROIT; if (d < -DROIT / 2) d += DROIT; if (Math.abs(d) < 0.07) { x += d * l; t += l; } }
      pris.push(c + (t ? x / t : 0));
      for (let i = -4; i < 5; i++) s[(k + i + n) % n] = 0;
    }
    return pris;
  };

  /** Grille d'un bâtiment, tournée dans l'axe de ses murs : in vaut 1 dans l'emprise. */
  const grille = (b) => {
    const axes = orientations(b.p), a = axes[0], ca = Math.cos(a), sa = Math.sin(a), R = b.p.map((r) => r.map((p) => [p[0] * ca + p[1] * sa, -p[0] * sa + p[1] * ca]));
    let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9;
    for (const p of R[0]) { u0 = Math.min(u0, p[0]); u1 = Math.max(u1, p[0]); v0 = Math.min(v0, p[1]); v1 = Math.max(v1, p[1]); }
    const pas = (u1 - u0) * (v1 - v0) > 24000 ? 1 : 0.5;
    u0 -= 2 * pas; v0 -= 2 * pas;
    const l = Math.ceil((u1 - u0) / pas) + 2, h = Math.ceil((v1 - v0) / pas) + 2, dans = new Uint8Array(l * h);
    for (let j = 0; j < h; j++) {
      const y = v0 + (j + 0.5) * pas, X = [];
      for (const r of R) for (let i = 0, k = r.length - 1; i < r.length; k = i++) if (r[i][1] > y !== r[k][1] > y) X.push(r[i][0] + ((r[k][0] - r[i][0]) * (y - r[i][1])) / (r[k][1] - r[i][1]));
      X.sort((p, q) => p - q);
      for (let i = 0; i + 1 < X.length; i += 2) for (let k = Math.max(0, Math.ceil((X[i] - u0) / pas - 0.5)); k < l && u0 + (k + 0.5) * pas < X[i + 1]; k++) dans[j * l + k] = 1;
    }
    return { axes: axes.map((x) => x - a), ca, sa, u0, v0, pas, l, h, dans, R, lab: new Uint8Array(l * h).fill(VIDE), pans: [], aretes: {}, chiens: [] };
  };
  const cote = (p, u, v) => p[0] * u + p[1] * v + p[2];
  const local = (t, x, y) => [x * t.ca + y * t.sa, -x * t.sa + y * t.ca];
  const monde = (t, u, v) => [u * t.ca - v * t.sa, u * t.sa + v * t.ca];
  const V8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 0.7], [-1, 1, 0.7], [1, -1, 0.7], [-1, -1, 0.7]];

  /** Étend les étiquettes aux cases voisines, n fois. */
  const etendre = (t, n, sauf) => {
    for (let k = 0; k < n; k++) {
      const s = t.lab.slice();
      let fini = true;
      for (let j = 0; j < t.h; j++) for (let i = 0; i < t.l; i++) {
        const c = j * t.l + i;
        if (s[c] !== VIDE || (sauf && !t.dans[c])) continue;
        for (const [a, b] of V8) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < t.l && y < t.h && s[y * t.l + x] !== VIDE) { t.lab[c] = s[y * t.l + x]; fini = false; break; } }
      }
      if (fini) return;
    }
  };

  const plat = (b, h = b.h) => { const t = grille(b); t.pans.push([0, 0, h]); t.lab.fill(0); return t; };

  /** Morceaux d'un seul tenant parmi les cases où f vaut la même chose que la case de départ. */
  const morceaux = (t, f) => {
    const vu = new Uint8Array(t.l * t.h), r = [];
    for (let c = 0; c < vu.length; c++) {
      const e = f(c);
      if (vu[c] || e === VIDE) continue;
      const p = [c];
      vu[c] = 1;
      for (let i = 0; i < p.length; i++) { const x = p[i] % t.l; for (const n of [x ? p[i] - 1 : -1, x < t.l - 1 ? p[i] + 1 : -1, p[i] - t.l, p[i] + t.l]) if (n >= 0 && n < vu.length && !vu[n] && f(n) === e) { vu[n] = 1; p.push(n); } }
      r.push({ e, p });
    }
    return r;
  };

  /** Au-delà, seul un vitrage explique un relevé aussi brouillé sur un grand bâtiment. */
  const TROUBLE = 12;
  /** Longueur des ressauts d'un toit, en mètres : très grande quand le relevé est brouillé, comme sous une verrière. */
  const ressauts = (t) => {
    const { l, h, pas, dans, lab, pans } = t;
    let s = 0;
    for (let c = 0; c < l * h; c++) if (dans[c]) for (const x of [c + 1, c + l]) if (dans[x] && lab[x] !== lab[c]) { const u = t.u0 + ((c % l) + 0.5) * pas, v = t.v0 + (((c / l) | 0) + 0.5) * pas; if (Math.abs(cote(pans[lab[c]], u, v) - cote(pans[lab[x]], u, v)) > 0.7) s += pas; }
    return s;
  };

  /** Meilleure coupure de 0..n en morceaux d'au moins m éléments ; cout(a, b) est le coût du morceau [a, b[. */
  const morceler = (n, m, cout) => {
    const f = new Float64Array(n + 1).fill(1e18), d = new Int32Array(n + 1);
    f[0] = 0;
    for (let b = m; b <= n; b++) for (let a = 0; a <= b - m; a++) if (f[a] < 1e17) { const s = f[a] + cout(a, b); if (s < f[b]) { f[b] = s; d[b] = a; } }
    const r = [];
    for (let b = n; b > 0; b = d[b]) r.unshift([d[b], b]);
    return r;
  };

  /**
   * Corps central couvert d'une voûte vitrée, entre deux terrasses : le laser ne rend que le faîte et le plancher sous le verre.
   * On garde les hauteurs de chaque corps, et les mêmes lignes de bout en bout. Rend null si le bâtiment n'a pas cette forme.
   */
  const voute = (profils, corps, m, pas) => {
    const med = (L) => { const l = L.flatMap(([v, w]) => (v === v ? Array(w).fill(v) : [])).sort((p, q) => p - q); return l.length ? l[l.length >> 1] : NaN; };
    const C = profils.map((P, i) => {
      const A = [];
      for (const e of P) for (let c = e.u; c < e.v; c++) A.push(e.h[0] + ((e.h[1] - e.h[0]) * (c + 0.5 - e.u)) / (e.v - e.u));
      const H = Math.max(...A), k = A.indexOf(H), bas = Math.min(...A), autour = (f) => { let a = k, z = k + 1; while (a > 0 && f(A[a - 1])) a--; while (z < m && f(A[z])) z++; return [a, z]; };
      const [k0, k1] = autour((v) => v > H - 1.6), [b0, b1] = autour((v) => v > (H + bas) / 2), w = corps[i][1] - corps[i][0], moy = (a, z) => med(A.slice(a, z).map((v) => [v, 1]));
      return { w, H: moy(k0, k1), k: (k0 + k1) / 2, l: k1 - k0, b0, b1, s: med([...A.slice(b0, k0), ...A.slice(k1, b1)].map((v) => [v, 1])), g: moy(0, b0), d: moy(b1, m) };
    });
    const M = (f) => med(C.map((e) => [f(e), e.w])), long = C.reduce((s, e) => s + e.w, 0), net = C.reduce((s, e) => s + (e.H - e.s > 2 ? e.w : 0), 0);
    const b0 = Math.round(M((e) => e.b0)), b1 = Math.round(M((e) => e.b1)), k = M((e) => e.k), r = M((e) => e.l) / 2 + 0.22 * Math.max(0, b1 - b0 - M((e) => e.l)), g = M((e) => e.g), d = M((e) => e.d), s0 = M((e) => e.s);
    if (net < long * 0.5 || r * pas < 2.5 || k - r < b0 || k + r > b1 || long < 25) return null;
    return C.map((e) => {
      const s = e.s === e.s ? e.s : s0, H = Math.max(e.H, s + 1.2), P = [], n = 10, traverse = H - s > 4, pose = (u, v, a, z, arc) => { if (v > u) P.push({ u, v, h: [a, z], arc, verre: arc && traverse }); }; // le laser a traversé la voûte : elle est en verre
      if (b0 > 1) pose(0, b0, g, g);
      const arc = (i) => s + 0.35 + (H - s - 0.35) * Math.sqrt(Math.max(0, 1 - ((2 * i) / n - 1) ** 2)), x = (i) => Math.round(k - r + (2 * r * i) / n);
      pose(b0 > 1 ? b0 : 0, x(0), s, s);
      for (let i = 0; i < n; i++) pose(x(i), x(i + 1), arc(i), arc(i + 1), true);
      pose(x(n), b1 < m - 1 ? b1 : m, s, s);
      if (b1 < m - 1) pose(b1, m, d, d);
      return P;
    });
  };

  /**
   * Le laser traverse le vitrage : sous une verrière, le relevé est troué et les pans sortent en lambeaux. Un grand bâtiment régulier est alors
   * redessiné comme une suite de corps, chacun avec un même profil en travers sur toute sa longueur : terrasse, mur, voûte...
   * Rend le nouveau toit, ou rien quand le premier était meilleur.
   */
  const reprofiler = (b, t, z, sur, tous, voisin) => {
    const { l, h, pas } = t, S = tous.length * pas * pas;
    if (S < 150 || S > 12000 || /^(eglise|chapelle|culte|beffroi|tour|chateau)$/.test(b.g || '') || /^(Eglise|Chapelle|Tour|Château)/.test(b.n || '')) return null;
    let i0 = l, i1 = 0, j0 = h, j1 = 0;
    for (const c of tous) { const i = c % l, j = (c / l) | 0; i0 = Math.min(i0, i); i1 = Math.max(i1, i + 1); j0 = Math.min(j0, j); j1 = Math.max(j1, j + 1); }
    const r0 = ressauts(t);
    if (tous.length < 0.78 * (i1 - i0) * (j1 - j0) || r0 < (voisin ? 0.5 : 5) * Math.sqrt(S)) return null;
    const ecart = (e) => tous.reduce((s, c) => (sur[c] ? s + Math.min(6, Math.abs(z[c] - cote(e.pans[e.lab[c]], e.u0 + ((c % l) + 0.5) * pas, e.v0 + (((c / l) | 0) + 0.5) * pas))) : s), 0) / tous.length;
    const essai = (long) => { // long : l'axe des corps suit u
      const k = 1 / pas, [a0, a1, c0, c1] = long ? [i0, i1, j0, j1] : [j0, j1, i0, i1], n = Math.round((a1 - a0) / k), m = c1 - c0, C = (a, c) => (long ? c * l + a : a * l + c);
      if (n < 6 || m < 6) return null;
      const med = (L) => { L.sort((p, q) => p - q); return L[L.length >> 1]; };
      // Une tranche par mètre : hauteur médiane à chaque pas en travers
      const T = Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, c) => { const L = []; for (let e = 0; e < k; e++) { const x = C(a0 + i * k + e, c0 + c); if (sur[x]) L.push(z[x]); } return L.length ? med(L) : NaN; }));
      const s1 = T[0].map(() => [0]), s2 = T[0].map(() => [0]), s0 = T[0].map(() => [0]);
      for (let c = 0; c < m; c++) for (let i = 0; i < n; i++) { const v = T[i][c], o = v === v; s0[c].push(s0[c][i] + (o ? 1 : 0)); s1[c].push(s1[c][i] + (o ? v : 0)); s2[c].push(s2[c][i] + (o ? v * v : 0)); }
      const corps = morceler(n, 4, (a, e) => { let s = 0; for (let c = 0; c < m; c++) { const q = s0[c][e] - s0[c][a], x = s1[c][e] - s1[c][a]; if (q) s += s2[c][e] - s2[c][a] - (x * x) / q; } return s * pas + 60 + m * pas * 6; });
      let profils = corps.map(([a, e]) => {
        const p = Array.from({ length: m }, (_, c) => { const L = []; for (let i = a; i < e; i++) if (T[i][c] === T[i][c]) L.push(T[i][c]); return L.length ? med(L) : NaN; });
        for (let c = 1; c < m; c++) if (p[c] !== p[c]) p[c] = p[c - 1];
        for (let c = m - 2; c >= 0; c--) if (p[c] !== p[c]) p[c] = p[c + 1];
        const X = [0], Y = [0], XX = [0], XY = [0], YY = [0];
        p.forEach((y, x) => { X.push(X[x] + x); Y.push(Y[x] + y); XX.push(XX[x] + x * x); XY.push(XY[x] + x * y); YY.push(YY[x] + y * y); });
        const droite = (u, v) => { const N = v - u, sx = X[v] - X[u], sy = Y[v] - Y[u], D = N * (XX[v] - XX[u]) - sx * sx, g = D ? (N * (XY[v] - XY[u]) - sx * sy) / D : 0; return [g, (sy - g * sx) / N]; };
        let M = morceler(m, Math.min(3, m), (u, v) => { const [g, o] = droite(u, v); return Math.max(0, YY[v] - YY[u] - g * (XY[v] - XY[u]) - o * (Y[v] - Y[u])) + 1.6; }).map(([u, v]) => { const [g, o] = droite(u, v); return Math.abs(g / pas) < 0.12 ? { u, v, g: 0, o: (Y[v] - Y[u]) / (v - u) } : { u, v, g, o }; });
        // Une rampe raide est un mur que le relevé a étalé : elle disparaît au profit de ses voisins
        for (let i = 0; i < M.length && M.length > 1; ) {
          const e = M[i];
          if (Math.abs(e.g / pas) < 1.35) { i++; continue; }
          const x = (e.u + e.v) >> 1, A = M[i - 1], B = M[i + 1];
          if (A) A.v = B ? x : e.v;
          if (B) B.u = A ? x : e.u;
          M.splice(i, 1);
        }
        for (const e of M) { const f = Math.max(-1.2 * pas, Math.min(1.2 * pas, e.g)); if (f !== e.g) { const x = (e.u + e.v) / 2; e.o += (e.g - f) * x; e.g = f; } }
        // Deux morceaux qui se touchent presque se rejoignent exactement
        const H = M.map((e) => [e.o + e.g * (e.u - 0.5), e.o + e.g * (e.v - 0.5)]);
        for (let i = 1; i < M.length; i++) if (Math.abs(H[i][0] - H[i - 1][1]) < 1.3) { const y = M[i].g && M[i - 1].g ? (H[i][0] + H[i - 1][1]) / 2 : M[i].g ? H[i - 1][1] : H[i][0]; if (M[i].g) H[i][0] = y; if (M[i - 1].g) H[i - 1][1] = y; if (!M[i].g && !M[i - 1].g && Math.abs(H[i][0] - H[i - 1][1]) < 0.5) H[i][0] = H[i][1] = H[i - 1][1]; }
        return M.map((e, i) => ({ u: e.u, v: e.v, h: H[i] }));
      });
      const V = r0 > TROUBLE * Math.sqrt(S) && b.u !== 'Résidentiel' ? voute(profils, corps, m, pas) : null;
      if (V) profils = V;
      // Les murs intérieurs s'alignent d'un corps à l'autre
      const bords = profils.flatMap((P, i) => P.slice(1).map((e) => [e.u, corps[i][1] - corps[i][0]])).sort((p, q) => p[0] - q[0]), aligne = new Map();
      for (let i = 0; i < bords.length; ) { let e = i, x = 0, w = 0; while (e < bords.length && bords[e][0] - bords[i][0] <= 1.5 / pas) { x += bords[e][0] * bords[e][1]; w += bords[e][1]; e++; } for (let q = i; q < e; q++) aligne.set(bords[q][0], Math.round(x / w)); i = e; }
      const r = { ...t, lab: new Uint8Array(l * h).fill(VIDE), pans: [], aretes: {}, chiens: [], suites: [], voute: !!V }, base = long ? t.v0 : t.u0;
      let suite = 0;
      profils.forEach((P, i) => {
        let avant = null;
        for (const e of P) {
          const u = !e.u || V ? e.u : aligne.get(e.u), v = e.v === m || V ? e.v : aligne.get(e.v);
          if (v <= u || r.pans.length > 240) continue;
          const x0 = base + (c0 + u) * pas, g = (e.h[1] - e.h[0]) / ((v - u) * pas), id = r.pans.push(long ? [0, g, e.h[0] - g * x0] : [g, 0, e.h[0] - g * x0]) - 1;
          if (avant === null || Math.abs(avant - e.h[0]) > 0.7) suite++;
          r.suites[id] = suite; // pans d'une même voûte
          if (e.arc) (r.arcs ||= []).push(id);
          if (e.verre) (r.verres ||= []).push(id);
          avant = e.h[1];
          for (let a = a0 + corps[i][0] * k; a < (i === corps.length - 1 ? a1 : a0 + corps[i][1] * k); a++) for (let c = c0 + u; c < c0 + v; c++) { const q = C(a, c); if (t.dans[q]) r.lab[q] = id; }
        }
      });
      if (!r.pans.length || tous.some((c) => r.lab[c] === VIDE)) return null;
      return r;
    };
    const e0 = ecart(t);
    let mieux = null;
    for (const r of [essai(true), essai(false)]) if (r) { r.r = ressauts(r); r.e = ecart(r); if (!mieux || r.voute > mieux.voute || (r.voute === mieux.voute && r.e + (r.r / S) * 4 < mieux.e + (mieux.r / S) * 4)) mieux = r; }
    if (!mieux || mieux.r > r0 * (voisin ? 1 : 0.75) || mieux.e > e0 + (mieux.voute ? 2.5 : 1.1)) return null;
    etendre(mieux, 4, false);
    mieux.trouble = r0 / Math.sqrt(S);
    return mieux;
  };

  /** Cherche les pans d'un bâtiment. lire(x, y) donne la hauteur relevée en mètres. */
  const modeler = (b, lire, voisin) => {
    const t = grille(b), { l, h, pas, dans, lab } = t, n = l * h, z = new Float32Array(n), sur = new Uint8Array(n), U = (c) => t.u0 + ((c % l) + 0.5) * pas, V = (c) => t.v0 + (((c / l) | 0) + 0.5) * pas;
    const tous = [];
    for (let c = 0; c < n; c++) if (dans[c]) { z[c] = lire(...monde(t, U(c), V(c))); tous.push(c); }
    if (!tous.length) return plat(b);
    // À moins d'un mètre du bord, le relevé mélange le toit et la rue
    const m = pas < 1 ? 2 : 1;
    let bon = tous.filter((c) => dans[c - m] && dans[c + m] && dans[c - m * l] && dans[c + m * l] && dans[c - l - 1] && dans[c - l + 1] && dans[c + l - 1] && dans[c + l + 1] && z[c] > 1);
    if (bon.length < Math.max(12, tous.length * 0.12)) bon = tous.filter((c) => z[c] > 1);
    const tri = (L) => Float32Array.from(L, (c) => z[c]).sort(), S = tri(bon), q = (p) => S[Math.floor((S.length - 1) * p)];
    if (S.length < 12 || q(0.92) - q(0.08) < 0.9) return plat(b, S.length ? q(0.5) : b.h);
    for (const c of bon) sur[c] = 1;

    // Pente en chaque point, ajustée sur 2,5 m
    const gu = new Float32Array(n), gv = new Float32Array(n), sens = new Uint8Array(n).fill(VIDE), r = pas < 1 ? 2 : 1;
    const DIR = [[0, 0], ...t.axes.flatMap((a) => [0, 1, 2, 3].map((k) => [Math.cos(a + k * DROIT), Math.sin(a + k * DROIT)]))];
    for (const c of bon) {
      let k = 0, su = 0, sv = 0, sz = 0, uu = 0, vv = 0, uv = 0, uz = 0, vz = 0;
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const e = c + y * l + x; if (!sur[e]) continue; const d = z[e]; k++; su += x; sv += y; sz += d; uu += x * x; vv += y * y; uv += x * y; uz += x * d; vz += y * d; }
      if (k < 6) continue;
      const a = uu - (su * su) / k, d = vv - (sv * sv) / k, e = uv - (su * sv) / k, f = uz - (su * sz) / k, g = vz - (sv * sz) / k, D = a * d - e * e;
      if (D < 1e-3) continue;
      const pu = (f * d - g * e) / D / pas, pv = (g * a - f * e) / D / pas, p = Math.hypot(pu, pv);
      gu[c] = pu; gv[c] = pv;
      sens[c] = 0; // 0 : terrasse, sinon la direction de mur la plus proche de la pente
      if (p >= 0.16) for (let e = 1, x = -1; e < DIR.length; e++) { const s = pu * DIR[e][0] + pv * DIR[e][1]; if (s > x) { x = s; sens[c] = e; } }
    }
    let libre = bon.slice(), sd = 7;
    const hasard = () => (sd = (sd * 16807) % 2147483647) / 2147483647, min = Math.max(20 * (0.25 / (pas * pas)), tous.length * 0.012);
    const compte = (P, L, e, w = 0.28) => { const o = []; for (const c of L) if (Math.abs(z[c] - cote(P, U(c), V(c))) < w * (1 + 0.6 * Math.hypot(P[0], P[1])) && (e === null || sens[c] === e || (e && !sens[c]))) o.push(c); return o; };
    /** Meilleur pan dans la direction e pour ces points : pente et hauteur par moindres carrés. */
    const ajuster = (L, e) => {
      const [dx, dy] = DIR[e];
      if (!e) { const s = tri(L); return [0, 0, s[s.length >> 1]]; }
      let k = 0, st = 0, sz = 0, tt = 0, tz = 0;
      for (const c of L) { const a = dx * U(c) + dy * V(c); k++; st += a; sz += z[c]; tt += a * a; tz += a * z[c]; }
      const D = tt - (st * st) / k, p = D > 1e-6 ? Math.max(0.12, Math.min(3.5, (tz - (st * sz) / k) / D)) : 0.8;
      return [dx * p, dy * p, (sz - p * st) / k];
    };
    for (let essai = 0; essai < 120 && libre.length >= min && t.pans.length < 60; essai++) {
      let mieux = null;
      const saut = Math.max(1, Math.floor(libre.length / 700)), pris = saut > 1 ? libre.filter((_, i) => i % saut === 0) : libre;
      for (let k = 0; k < 45; k++) {
        const c = libre[(hasard() * libre.length) | 0], e = sens[c];
        if (e === VIDE) continue;
        const [dx, dy] = DIR[e], p = gu[c] * dx + gv[c] * dy, P = [dx * p, dy * p, z[c] - (dx * U(c) + dy * V(c)) * p], o = compte(P, pris, e);
        if (!mieux || o.length > mieux.n) mieux = { n: o.length, P, e };
      }
      if (!mieux || mieux.n * saut < min) break;
      let P = mieux.P, o = [];
      for (let k = 0; k < 3; k++) { o = compte(P, libre, mieux.e); if (o.length < 6) break; P = ajuster(o, mieux.e); }
      o = compte(P, libre, mieux.e, 0.35);
      if (o.length < min * 0.8) { const x = new Set(o); for (const c of o) sens[c] = VIDE; libre = libre.filter((c) => !x.has(c)); if (!o.length) break; continue; }
      // Une petite pente de quelques décimètres de haut n'est qu'un accident du relevé
      if (mieux.e) { const k = tri(o); if (k[Math.floor(k.length * 0.95)] - k[Math.floor(k.length * 0.05)] < 0.7 || (o.length * pas * pas < 9 && S.length * pas * pas > 80)) { const x = new Set(o); for (const c of o) sens[c] = 0; libre = libre.filter((c) => !x.has(c) || hasard() < 0.5); continue; } }
      P.e = mieux.e;
      const id = t.pans.push(P) - 1;
      for (const c of o) lab[c] = id;
      libre = libre.filter((c) => lab[c] === VIDE);
    }
    if (!t.pans.length) return plat(b, q(0.5));

    // Chaque case rejoint le pan qui lui va le mieux, en évitant les frontières déchiquetées
    etendre(t, l + h, true);
    const cout = (c, e) => (sur[c] ? Math.min(1.3, Math.abs(z[c] - cote(t.pans[e], U(c), V(c)))) * 4 : 0);
    const lisser = (tours, force) => {
      for (let k = 0; k < tours; k++) {
        let bouge = 0;
        for (const c of tous) {
          const i = c % l, N = [];
          for (const [a, d, w] of V8) { const x = c + a + d * l; if (i + a >= 0 && i + a < l && x >= 0 && x < n && dans[x]) N.push(lab[x], w); }
          if (N.every((e, x) => x % 2 || e === lab[c])) continue;
          let me = lab[c], mc = 1e9;
          for (const e of new Set([lab[c], ...N.filter((_, x) => x % 2 === 0)])) { let s = cout(c, e); for (let x = 0; x < N.length; x += 2) if (N[x] !== e) s += force * N[x + 1]; if (s < mc - 1e-6) { mc = s; me = e; } }
          if (me !== lab[c]) { lab[c] = me; bouge++; }
        }
        if (!bouge) break;
      }
    };
    const nettoyer = (mini) => {
      for (const { p } of morceaux(t, (c) => (dans[c] ? lab[c] : VIDE)).filter((g) => g.p.length * pas * pas < mini)) {
        const vote = {}, moi = lab[p[0]];
        for (const c of p) for (const x of [c - 1, c + 1, c - l, c + l]) if (dans[x] && lab[x] !== moi) vote[lab[x]] = (vote[lab[x]] || 0) + 1;
        const [e] = Object.entries(vote).sort((a, d) => d[1] - a[1])[0] || [];
        if (e !== undefined) for (const c of p) lab[c] = +e;
      }
    };
    /** Redresse les frontières : chaque case suit la majorité nette autour d'elle. */
    const redresser = (tours) => {
      for (let k = 0; k < tours; k++) {
        const s = lab.slice(), vote = new Uint8Array(256);
        for (const c of tous) {
          const i = c % l, j = (c / l) | 0;
          let tot = 0, me = lab[c], mv = 0;
          const vus = [];
          for (let y = -3; y < 4; y++) for (let x = -3; x < 4; x++) { if (i + x < 0 || i + x >= l || j + y < 0 || j + y >= h) continue; const d = c + y * l + x; if (!dans[d]) continue; const e = s[d]; if (!vote[e]) vus.push(e); vote[e]++; tot++; }
          for (const e of vus) { if (vote[e] > mv) { mv = vote[e]; me = e; } vote[e] = 0; }
          if (me !== s[c] && mv > tot * 0.54) lab[c] = me;
        }
      }
    };
    lisser(8, 0.8);
    redresser(2);
    nettoyer(5);
    // Deux pans voisins que le relevé ne distingue pas vraiment n'en font qu'un
    for (let tour = 0; tour < 30; tour++) {
      const pts = {}, paires = new Set();
      for (const c of tous) { if (sur[c]) (pts[lab[c]] ||= []).push(c); for (const x of [c + 1, c + l]) if (dans[x] && lab[x] !== lab[c]) paires.add(Math.min(lab[c], lab[x]) * 256 + Math.max(lab[c], lab[x])); }
      let fait = false;
      for (const k of paires) {
        const A = k >> 8, B = k & 255, pa = pts[A] || [], pb = pts[B] || [], [g, f] = pa.length >= pb.length ? [A, B] : [B, A], pf = pts[f] || [], pg = pts[g] || [];
        const ecart = (P, L) => L.reduce((s, c) => s + Math.min(1.5, Math.abs(z[c] - cote(P, U(c), V(c)))), 0) / (L.length || 1);
        if (pf.length && ecart(t.pans[g], pf) > 0.42) {
          const P = pg.length ? ajuster([...pa, ...pb], t.pans[g].e) : null;
          if (!P || t.pans[g].e !== t.pans[f].e || ecart(P, pf) > 0.3 || ecart(P, pg) > 0.3) continue;
          P.e = t.pans[g].e;
          t.pans[g] = P;
        }
        for (const c of tous) if (lab[c] === f) lab[c] = g;
        fait = true;
        break;
      }
      if (!fait) break;
    }
    lisser(4, 1);
    redresser(3);
    nettoyer(8);

    // Arêtes : là où deux pans se rejoignent à la même hauteur, la frontière suit leur intersection exacte
    const bords = {};
    for (const c of tous) for (const [d, a, e] of [[1, 0.5, 0], [l, 0, 0.5]]) if (dans[c + d] && lab[c + d] !== lab[c]) { const A = Math.min(lab[c], lab[c + d]), B = Math.max(lab[c], lab[c + d]); (bords[A * 256 + B] ||= []).push([U(c) + a * pas, V(c) + e * pas, lab[c] === A ? c : c + d]); }
    for (const [k, pts] of Object.entries(bords)) {
      const A = k >> 8, B = k & 255, P = t.pans[A], Q = t.pans[B], f = [P[0] - Q[0], P[1] - Q[1], P[2] - Q[2]], g = Math.hypot(f[0], f[1]);
      if (g < 0.1) continue;
      const e = pts.map(([u, v]) => Math.abs(cote(f, u, v)) / g).sort((a, d) => a - d)[pts.length >> 1];
      if (e > 1.1) continue;
      const s = tous.reduce((x, c) => { const d = cote(f, U(c), V(c)) / g; return Math.abs(d) < 4 && (lab[c] === A || lab[c] === B) ? x + (lab[c] === A ? 1 : -1) * Math.sign(d) : x; }, 0) >= 0 ? 1 : -1;
      t.aretes[k] = f.map((x) => (x * s) / g); // positif du côté de A
      t.aretes[k].faite = s < 0; // A en dessous de son plan voisin : un faîtage, sinon une noue
    }
    for (let tour = 0; tour < 3; tour++) for (const c of tous) for (const x of [c - 1, c + 1, c - l, c + l, c - 2, c + 2, c - 2 * l, c + 2 * l]) {
      if (!dans[x] || lab[x] === lab[c]) continue;
      const A = Math.min(lab[c], lab[x]), B = Math.max(lab[c], lab[x]), f = t.aretes[A * 256 + B];
      if (!f) continue;
      const d = cote(f, U(c), V(c));
      if (Math.abs(d) < 1.6) lab[c] = d > 0 ? A : B;
    }

    const net = reprofiler(b, t, z, sur, tous, voisin);
    if (net) return net;

    // Cheminées et lucarnes : petits volumes qui dépassent d'un pan incliné
    const haut = (c) => (sur[c] && t.pans[lab[c]].e && z[c] - cote(t.pans[lab[c]], U(c), V(c)) > 0.55 ? lab[c] : VIDE);
    for (const { e, p } of morceaux(t, haut)) {
      if (p.length * pas * pas < 1.5 || p.length * pas * pas > 16) continue;
      let i0 = 1e9, j0 = 1e9, i1 = -1, j1 = -1;
      for (const c of p) { const i = c % l, j = (c / l) | 0; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
      const w = (i1 - i0 + 1) * pas, d = (j1 - j0 + 1) * pas, s = tri(p);
      if (p.length < 0.55 * (i1 - i0 + 1) * (j1 - j0 + 1) || w > 6 || d > 6 || Math.min(w, d) < 1) continue;
      const r = [t.u0 + i0 * pas, t.v0 + j0 * pas, t.u0 + (i1 + 1) * pas, t.v0 + (j1 + 1) * pas], coins = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].map((q) => cote(t.pans[e], ...q)), top = s[Math.floor(s.length * 0.7)];
      const souche = Math.min(w, d) < 1.6 || top > Math.max(...coins) + 0.5;
      if (b.n || (souche && w * d > 5) || top - Math.min(...coins) > (souche ? 4.5 : 3.2)) continue;
      t.chiens.push({ p: e, r, z: top, souche });
    }
    etendre(t, 4, false);
    return t;
  };

  /** Pan d'un point, en tenant compte des arêtes qui traversent la case. */
  const panDe = (t, u, v) => {
    const i = Math.max(0, Math.min(t.l - 1, Math.floor((u - t.u0) / t.pas))), j = Math.max(0, Math.min(t.h - 1, Math.floor((v - t.v0) / t.pas))), c = j * t.l + i;
    let e = t.lab[c];
    if (e === VIDE) return 0;
    for (const x of [i ? c - 1 : c, i < t.l - 1 ? c + 1 : c, j ? c - t.l : c, j < t.h - 1 ? c + t.l : c]) {
      const o = t.lab[x];
      if (o === e || o === VIDE) continue;
      const A = Math.min(e, o), B = Math.max(e, o), f = t.aretes[A * 256 + B];
      if (f) e = cote(f, u, v) > 0 ? A : B;
    }
    return e;
  };
  const hauteur = (t, x, y) => { const [u, v] = local(t, x, y); return Math.max(0.5, cote(t.pans[panDe(t, u, v)], u, v)); };

  /** Distance d'un point à un contour. */
  const bord = (p, r) => r.reduce((m, a, i) => { const c = r[(i + 1) % r.length], u = c[0] - a[0], v = c[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * u + (p[1] - a[1]) * v) / (u * u + v * v || 1))); return Math.min(m, Math.hypot(p[0] - a[0] - k * u, p[1] - a[1] - k * v)); }, 1e9);

  /**
   * Modélise les toits qui ne le sont pas encore et réécrit le relief (hauteurs en cm sur deux octets) :
   * les murs, les noms et les voisins lisent ainsi la même hauteur que le toit dessiné. alentour : bâtiments où chercher un voisin vitré.
   */
  /** Étapes de la pose des toits : une par bâtiment, pour pouvoir rendre la main à la page entre deux (voir poserParPas). */
  function* etapesPose(bats, rel, alentour = bats) {
    const { d, l, h } = rel;
    const contigu = (b, q) => b.x0 < q.x1 + 0.6 && b.x1 > q.x0 - 0.6 && b.y0 < q.y1 + 0.6 && b.y1 > q.y0 - 0.6 && b.p[0].some((p) => bord(p, q.p[0]) < 0.6);
    const lire = (x, y) => rel.brut[Math.max(0, Math.min(h - 1, Math.floor((y - rel.y) * 2))) * l + Math.max(0, Math.min(l - 1, Math.floor((x - rel.x) * 2)))];
    // Un bâtiment vitré d'abord, puis les corps qui lui sont accolés : ils sont vitrés aussi
    const suite = bats.filter((b) => !b.toit && b.x0 >= rel.x && b.y0 >= rel.y && b.x1 <= rel.x + l / 2 && b.y1 <= rel.y + h / 2);
    for (const b of suite) {
      if (!rel.brut) { rel.brut = new Float32Array(l * h); for (let k = 0; k < l * h; k++) rel.brut[k] = (d[k * 4] * 256 + d[k * 4 + 1]) / 100; }
      const t = (b.toit = b.digue?.f?.k || b.digue?.f?.plat ? plat(b) : modeler(b, lire)); // une véranda relevée est plate et opaque : le LiDAR traverse ses vitres
      if (t.trouble > TROUBLE && b.u !== 'Résidentiel') b.verre = true;
      yield;
    }
    for (const b of suite) if (!b.verre && b.u !== 'Résidentiel' && !/^(eglise|chapelle|culte|beffroi|tour)$/.test(b.g || '') && alentour.some((q) => q.verre && q.toit?.trouble > TROUBLE && contigu(b, q))) { b.verre = true; b.toit = modeler(b, lire, true); yield; }
    relever(suite, rel);
  }
  /** Reporte la hauteur des toits modélisés dans le relief. */
  const relever = (suite, rel) => {
    const { d, l, h } = rel;
    for (const b of suite) {
      const t = b.toit;
      for (let j = Math.max(0, Math.floor((b.y0 - rel.y) * 2)); j < Math.min(h, (b.y1 - rel.y) * 2); j++) for (let i = Math.max(0, Math.floor((b.x0 - rel.x) * 2)); i < Math.min(l, (b.x1 - rel.x) * 2); i++) {
        const [u, v] = local(t, rel.x + (i + 0.5) / 2, rel.y + (j + 0.5) / 2), a = Math.floor((u - t.u0) / t.pas), c = Math.floor((v - t.v0) / t.pas);
        if (a < 0 || c < 0 || a >= t.l || c >= t.h || !t.dans[c * t.l + a]) continue;
        const z = Math.round(Math.max(0.5, cote(t.pans[panDe(t, u, v)], u, v)) * 100), k = (j * l + i) * 4;
        d[k] = z >> 8;
        d[k + 1] = z & 255;
      }
    }
  };
  const poser = (bats, rel, alentour = bats) => { for (const _ of etapesPose(bats, rel, alentour)); };
  /**
   * Même pose, par tranches d'une douzaine de millisecondes : la page garde la main pendant le calcul des toits
   * (sinon, sur un quartier dense, le navigateur la croit bloquée et propose de la quitter).
   */
  /**
   * Rend la main à la page sans minuteur : un minuteur n'est appelé qu'une fois par seconde, voire par minute, dès que la page
   * n'est plus au premier plan, et la construction ne finissait plus. Page cachée : on enchaîne, personne n'attend la main.
   */
  const ceder = () => (typeof document !== 'undefined' && document.hidden) ? Promise.resolve() : self.scheduler?.yield ? self.scheduler.yield() : new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  const poserParPas = async (bats, rel, alentour = bats) => {
    let t = performance.now();
    for (const _ of etapesPose(bats, rel, alentour)) if (performance.now() - t > 12) { await ceder(); t = performance.now(); }
  };

  // ————— Des pans aux surfaces —————
  /** Garde la partie du polygone où f est positif. */
  const couper = (P, f) => {
    const r = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], x = f(a), y = f(b);
      if (x >= 0) r.push(a);
      if (x > 0 !== y > 0 && Math.abs(x - y) > 1e-9 && x !== 0 && y !== 0) { const k = x / (x - y); r.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
    }
    return r.length > 2 ? r : [];
  };
  const caser = (r, a, b, c, d) => { let P = r; for (const f of [(p) => p[0] - a, (p) => c - p[0], (p) => p[1] - b, (p) => d - p[1]]) { P = couper(P, f); if (!P.length) break; } return P; };

  /**
   * Découpe un toit en polygones, passés à recevoir(genre, points [x, y, hauteur], uv, normale, pan, trou) ;
   * genres : pan, mur (ressaut entre deux toits), faite (tuiles faîtières), lucarne, vitre.
   */
  const tailler = (t, recevoir) => {
    const { l, h, pas, dans, lab, R, pans } = t, n = l * h, bord = new Uint8Array(n), troue = new Uint8Array(n);
    R.forEach((r, k) => r.forEach((p, i) => {
      const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.ceil(L / 0.1));
      for (let s = 0; s <= m; s++) { const c = Math.floor((p[1] + ((q[1] - p[1]) * s) / m - t.v0) / pas) * l + Math.floor((p[0] + ((q[0] - p[0]) * s) / m - t.u0) / pas); bord[c] = 1; if (k) troue[c] = k; }
    }));
    let trou = null; // cour intérieure dans la case en cours
    const pan = (P, e) => {
      if (P.length < 3 || !pans[e]) return;
      const a = pans[e], g = Math.hypot(a[0], a[1]), N = Math.hypot(1, g), dx = g > 0.01 ? a[0] / g : 0, dy = g > 0.01 ? a[1] / g : 1;
      recevoir('pan', P.map((p) => [...monde(t, p[0], p[1]), cote(a, p[0], p[1])]), P.map((p) => [p[0] * dy - p[1] * dx, (p[0] * dx + p[1] * dy) * N]), [...monde(t, -a[0] / N, -a[1] / N), 1 / N], e, trou);
    };
    const mur = (a, b, A, B, vers) => { // entre les pans A et B, le long de a-b ; vers : 1 si la normale de a-b va de A à B, sinon -1
      const h0 = [cote(pans[A], ...a), cote(pans[A], ...b)], h1 = [cote(pans[B], ...a), cote(pans[B], ...b)];
      if (Math.max(Math.abs(h0[0] - h1[0]), Math.abs(h0[1] - h1[1])) < 0.06) return;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ma = monde(t, ...a), mb = monde(t, ...b), s = a[0] + a[1], w = ((h0[0] + h0[1] > h1[0] + h1[1] ? 1 : -1) * vers) / (L || 1);
      recevoir('mur', [[...ma, h0[0]], [...mb, h0[1]], [...mb, h1[1]], [...ma, h1[0]]], [[s, h0[0]], [s + L, h0[1]], [s + L, h1[1]], [s, h1[0]]], [...monde(t, (b[1] - a[1]) * w, -(b[0] - a[0]) * w), 0], A);
    };
    const faite = (a, b, A) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.02) return;
      const nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L, z = (p) => cote(pans[A], ...p) + 0.07;
      for (const s of [-1, 1]) { const o = (p) => [p[0] + nx * 0.16 * s, p[1] + ny * 0.16 * s]; recevoir('faite', [[...monde(t, ...a), z(a)], [...monde(t, ...b), z(b)], [...monde(t, ...o(b)), z(b) - 0.1], [...monde(t, ...o(a)), z(a) - 0.1]], [[0, 0], [L, 0], [L, 0.2], [0, 0.2]], [...monde(t, nx * 0.5 * s, ny * 0.5 * s), 0.85], A); }
    };
    for (let j = 1; j < h - 1; j++) {
      const v0 = t.v0 + j * pas, v1 = v0 + pas;
      let file = -1; // cases pleines d'un même pan, fondues en un seul rectangle
      const vider = (i) => { if (file >= 0) { const a = t.u0 + file * pas, b = t.u0 + i * pas; pan([[a, v0], [b, v0], [b, v1], [a, v1]], lab[j * l + file]); file = -1; } };
      for (let i = 1; i < l - 1; i++) {
        const c = j * l + i;
        let e = lab[c];
        if (e === VIDE && bord[c]) e = lab[c] = [1, -1, l, -l, l + 1, l - 1, 1 - l, -1 - l].map((d) => lab[c + d]).find((v) => v !== VIDE) ?? 0;
        if (!dans[c] && !bord[c]) { vider(i); continue; }
        const u0 = t.u0 + i * pas, u1 = u0 + pas, autour = new Set();
        for (const [a, b] of V8) { const o = lab[c + a + b * l]; if (o !== e && o !== VIDE && t.aretes[Math.min(e, o) * 256 + Math.max(e, o)]) autour.add(o); }
        const carre = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], coupes = [];
        for (const o of autour) { const A = Math.min(e, o), f = t.aretes[A * 256 + Math.max(e, o)], s = e === A ? 1 : -1, k = carre.map((p) => cote(f, ...p) * s); if (Math.min(...k) < -1e-6 && Math.max(...k) > 1e-6) coupes.push([o, (p) => cote(f, ...p) * s, f.faite]); }
        let P = carre;
        if (bord[c]) P = caser(R[0], u0, v0, u1, v1);
        // Ressauts avec la case de droite et celle du dessous
        for (const [o, a, b, k] of [[c + 1, [u1, v0], [u1, v1], 0], [c + l, [u0, v1], [u1, v1], 1]]) {
          const g = lab[o];
          if (g === e || g === VIDE || e === VIDE || !(dans[c] || dans[o])) continue;
          const f = t.aretes[Math.min(e, g) * 256 + Math.max(e, g)], x = (p) => Math.abs(cote(pans[e], ...p) - cote(pans[g], ...p));
          if (f && Math.max(x(a), x(b)) < 0.7 * Math.max(1, Math.hypot(pans[e][0], pans[e][1]))) continue;
          let A = a, B = b;
          if (bord[c]) { const s = P.filter((p) => Math.abs(p[k] - a[k]) < 1e-6).map((p) => p[1 - k]); if (s.length < 2) continue; A = [...a]; B = [...b]; A[1 - k] = Math.min(...s); B[1 - k] = Math.max(...s); if (B[1 - k] - A[1 - k] < 0.02) continue; }
          mur(A, B, e, g, k ? -1 : 1);
        }
        if (!bord[c] && !coupes.length) { if (file >= 0 && lab[j * l + file] !== e) vider(i); if (file < 0) file = i; continue; }
        vider(i);
        if (!P.length) continue;
        if (troue[c]) { const T = caser(R[troue[c]], u0, v0, u1, v1); if (T.length) { trou = T.map((p) => monde(t, ...p)); coupes.length = 0; } }
        for (const [o, f, arete] of coupes) {
          if (P.length < 3) break;
          const reste = couper(P, (p) => -f(p));
          P = couper(P, f);
          pan(reste, o);
          if (arete) { const s = P.filter((p) => Math.abs(f(p)) < 1e-6); if (s.length === 2) faite(s[0], s[1], e); }
        }
        pan(P, e);
        trou = null;
      }
      vider(l - 1);
    }
    // Lucarnes : façade vitrée vers le bas de la pente, joues et toit plat
    for (const { p, r, z, souche } of t.chiens) {
      const a = pans[p], C = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]], bas = C.map((q) => cote(a, ...q)), g = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
      if (z < Math.min(...bas) + 0.8) continue;
      for (let i = 0; i < 4; i++) {
        const q = C[i], s = C[(i + 1) % 4], b0 = bas[i], b1 = bas[(i + 1) % 4], L = Math.hypot(s[0] - q[0], s[1] - q[1]), no = [(s[1] - q[1]) / L, -(s[0] - q[0]) / L], face = no[0] * a[0] + no[1] * a[1] < -0.1, N = [...monde(t, ...no), 0];
        if (Math.min(b0, b1) > z) continue;
        const Q = (x, y, y0, y1, o, genre) => { const w = (k) => monde(t, q[0] + (s[0] - q[0]) * k + no[0] * o, q[1] + (s[1] - q[1]) * k + no[1] * o); recevoir(genre, [[...w(x), y0(x)], [...w(y), y0(y)], [...w(y), y1], [...w(x), y1]], [[x * L, y0(x)], [y * L, y0(y)], [y * L, y1], [x * L, y1]], N, p); };
        const pied = (k) => Math.min(z, b0 + (b1 - b0) * k) - 0.05;
        Q(0, 1, pied, z, 0, souche ? 'mur' : 'lucarne');
        if (face && !souche && z - Math.max(b0, b1) > 0.7) { const m = Math.max(1, Math.round(L / 1.3)); for (let k = 0; k < m; k++) Q((k + 0.14) / m, (k + 0.86) / m, (x) => pied(x) + 0.25, z - 0.15, 0.03, 'vitre'); }
      }
      const o = C.map((q) => [q[0] + Math.sign(q[0] - g[0]) * 0.12, q[1] + Math.sign(q[1] - g[1]) * 0.12]);
      recevoir('dessus', o.map((q) => [...monde(t, ...q), z + 0.06]), o, [0, 0, 1], p);
    }
  };

  // ————— Des surfaces à la scène —————
  const alea = (g) => () => (g = (g * 16807) % 2147483647) / 2147483647;
  /** Pannes flamandes : ondulation, recouvrement et petites différences de cuisson. La teinte vient de chaque toit. */
  const tuiles = (g, w, h) => {
    const r = alea(5), nx = 8, ny = 4, a = w / nx, b = h / ny;
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const v = 178 + r() * 52, X = x * a, Y = y * b, q = g.createLinearGradient(X, 0, X + a, 0), c = (k) => `rgb(${v * k | 0},${v * k * 0.97 | 0},${v * k * 0.94 | 0})`;
      q.addColorStop(0, c(0.5)); q.addColorStop(0.12, c(0.72)); q.addColorStop(0.45, c(1.12)); q.addColorStop(0.75, c(0.9)); q.addColorStop(1, c(0.6));
      g.fillStyle = q;
      g.fillRect(X, Y, a + 1, b);
      const o = g.createLinearGradient(0, Y, 0, Y + b);
      o.addColorStop(0, 'rgba(20,10,5,.55)'); o.addColorStop(0.14, 'rgba(20,10,5,.08)'); o.addColorStop(0.9, 'rgba(255,255,255,.06)'); o.addColorStop(1, 'rgba(20,10,5,.35)');
      g.fillStyle = o;
      g.fillRect(X, Y, a + 1, b);
    }
  };
  const ardoises = (g, w, h) => {
    const r = alea(9), nx = 8, ny = 8, a = w / nx, b = h / ny;
    for (let y = 0; y < ny; y++) for (let x = -1; x < nx; x++) {
      const v = 176 + r() * 60 | 0, X = x * a + (y % 2 ? a / 2 : 0);
      g.fillStyle = `rgb(${v},${v},${v + 4})`;
      g.fillRect(X, y * b, a, b);
      if (x === -1 && y % 2) g.fillRect(X + w, y * b, a, b);
      g.fillStyle = 'rgba(15,18,24,.5)';
      for (const Z of [X, X + w]) { g.fillRect(Z, y * b, 1.6, b); }
      g.fillRect(X, y * b, a, 2.6);
    }
  };
  const etancheite = (g, w, h) => {
    const r = alea(3);
    g.fillStyle = '#d6d5d2';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 170 + r() * 85 | 0; g.fillStyle = `rgba(${v},${v},${v - 3},.5)`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h, k = 60 + r() * 120, q = g.createRadialGradient(x, y, 0, x, y, k); q.addColorStop(0, 'rgba(90,88,84,.06)'); q.addColorStop(1, 'rgba(90,88,84,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
    g.fillStyle = 'rgba(60,60,58,.22)';
    for (let x = 0; x < 4; x++) g.fillRect((x * w) / 4, 0, 2, h);
  };
  let mats = null;
  const matieres = (texture) => mats ||= (() => {
    const m = (nom, f, l, h, relief, rugosite) => {
      const t = texture(nom, 512, 512, f, 1);
      t.repeat.set(1 / l, 1 / h);
      return new X.MeshStandardMaterial({ map: t, bumpMap: relief ? t : null, bumpScale: relief, vertexColors: true, roughness: rugosite, side: X.DoubleSide });
    };
    return { tuile: m('toit-tuile', tuiles, 1.76, 1.32, 0.03, 0.82), ardoise: m('toit-ardoise', ardoises, 1.76, 1.44, 0.008, 0.6), terrasse: m('toit-terrasse', etancheite, 4, 4, 0, 0.95), uni: new X.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: X.DoubleSide }) };
  })();

  /** Pans d'une même voûte, ou pan seul. */
  const groupe = (t, e) => (t.suites ? (Math.hypot(t.pans[e][0], t.pans[e][1]) > 0.1 ? 'v' : 'p') + t.suites[e] : e);
  /** Matière et teinte d'un bâtiment, d'après la photo aérienne : roux pour la tuile, gris pour l'ardoise. */
  const teintes = (l, env) => {
    const B = l.reduce((s, b) => [Math.min(s[0], b.x0), Math.min(s[1], b.y0), Math.max(s[2], b.x1), Math.max(s[3], b.y1)], [1e9, 1e9, -1e9, -1e9]).map((v, i) => (i < 2 ? Math.floor(v) : Math.ceil(v)));
    const w = B[2] - B[0], h = B[3] - B[1], c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(env.photo, (B[0] - env.L[0]) * 2, (B[1] - env.L[1]) * 2, w * 2, h * 2, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, lin = (r, v, b) => { const k = new X.Color(r, v, b).convertSRGBToLinear(); return [k.r, k.g, k.b]; };
    return (b) => {
      const t = b.toit, S = [[], []], G = {};
      for (let y = Math.max(0, Math.floor(b.y0 - B[1])); y < Math.min(h, b.y1 - B[1]); y++) for (let x = Math.max(0, Math.floor(b.x0 - B[0])); x < Math.min(w, b.x1 - B[0]); x++) {
        const [u, v] = local(t, B[0] + x + 0.5, B[1] + y + 0.5), i = Math.floor((u - t.u0) / t.pas), j = Math.floor((v - t.v0) / t.pas);
        if (i < 0 || j < 0 || i >= t.l || j >= t.h || !t.dans[j * t.l + i]) continue;
        const k = (y * w + x) * 4, p = t.pans[t.lab[j * t.l + i]];
        S[p && Math.hypot(p[0], p[1]) > 0.16 ? 0 : 1].push([d[k], d[k + 1], d[k + 2]]);
        if (b.verre && p) { const q = (G[groupe(t, t.lab[j * t.l + i])] ||= [0, 0, 0, 0]); for (let e = 0; e < 3; e++) q[e] += d[k + e]; q[3]++; }
      }
      // La moitié la plus claire : le versant au soleil donne la vraie couleur
      const moy = (L) => { L.sort((p, q) => q[0] + q[1] + q[2] - p[0] - p[1] - p[2]); const n = Math.max(1, L.length >> 1), s = [0, 0, 0]; for (let i = 0; i < n && i < L.length; i++) for (let e = 0; e < 3; e++) s[e] += L[i][e] / n / 255; return L.length ? s : [0.5, 0.5, 0.5]; };
      const a = moy(S[0]), q = moy(S[1]), clair = (a[0] + a[1] + a[2]) / 3 || 0.5, roux = (a[0] - a[2]) / clair, f = 0.92 + ((b.x0 * 7 + b.y0 * 3) % 1 + 1) % 1 * 0.16;
      const vers = (c, base, k, lum) => { const m = (c[0] + c[1] + c[2]) / 3 || 0.5; return lin(...base.map((v, e) => Math.min(1, (v * (1 - k) + (c[e] / m) * lum * k) * f))); };
      // Un vitrage tire vers le bleu-vert ; le zinc et le béton restent neutres
      const verre = (e) => { const q = G[groupe(t, e)], m = q && (q[0] + q[1] + q[2]) / 3; return !!t.verres?.includes(e) || (!!q && m / q[3] > 70 && (q[1] - q[0]) / m > (Math.hypot(t.pans[e][0], t.pans[e][1]) > 0.1 ? 0.03 : 0.055) && q[2] > q[0]); };
      return { verre, roux, genre: roux > SEUIL ? 'tuile' : 'ardoise', pente: roux > SEUIL ? vers(a, [0.66, 0.36, 0.26], 0.3, 0.42) : vers(a, [0.38, 0.39, 0.41], 0.25, Math.min(0.46, Math.max(0.32, clair * 0.65))), plate: vers(q, [0.6, 0.59, 0.57], 0.5, Math.min(0.78, Math.max(0.4, (q[0] + q[1] + q[2]) / 3))) };
    };
  };
  const SEUIL = 0.2;

  /**
   * Toits d'un groupe de bâtiments. o : P (plan vers scène), env (photo et emprise), texture, mur, vitre, verriere et rideau (matières des façades et des vitrages),
   * brique(b) teinte des murs. Rend un groupe three.js, une surface par matière.
   */
  const construire = (l, o) => { const e = etapes(l, o); for (;;) { const r = e.next(); if (r.done) return r.value; } };
  /** Même dessin, en rendant la main à la page entre deux bâtiments. */
  const construireParPas = async (l, o, souffle) => { const e = etapes(l, o); for (;;) { const r = e.next(); if (r.done) return r.value; await souffle(); } };
  function* etapes(l, o) {
    const G = new X.Group(), M = matieres(o.texture), lots = {}, teinte = teintes(l, o.env), V2 = (p) => new X.Vector2(p[0], p[1]);
    const matiere = { ...M, mur: o.mur, vitre: o.vitre, verriere: o.verriere, rideau: o.rideau };
    for (const b of l) {
      const t = (b.toit ||= plat(b)), c = teinte(b), brique = o.brique(b), zinc = [0.3, 0.32, 0.34], blanc = [1, 1, 1];
      const poser = (genre, P, uv, N, e, trou) => {
        const t = b.toit, a = t.pans[e], pente = Math.hypot(a[0], a[1]);
        const [k, col] = b.verre && genre === 'pan' && c.verre(e) ? ['verriere', blanc] : b.verre && genre === 'mur' && Math.abs(P[0][2] - P[3][2]) > 2.2 ? ['rideau', blanc] : b.verre && genre === 'pan' && (pente > 0.1 || t.arcs?.includes(e)) ? ['uni', [0.13, 0.14, 0.155]] : b.verre && genre === 'mur' ? ['uni', [0.62, 0.6, 0.55]] : genre === 'pan' ? (pente < 0.16 ? ['terrasse', c.plate] : pente > 1.5 ? ['ardoise', c.genre === 'ardoise' ? c.pente : zinc] : [c.genre, c.pente]) : genre === 'mur' ? ['mur', brique] : genre === 'vitre' ? ['vitre', blanc] : ['uni', genre === 'faite' ? c.pente.map((v) => v * 0.8) : zinc];
        const s = (lots[k] ||= { p: [], n: [], u: [], c: [] }), kuv = k === 'mur' ? 1 / 1.76 : 1;
        const tri = P.length === 3 && !trou ? [[0, 1, 2]] : P.length === 4 && !trou && genre !== 'pan' ? [[0, 1, 2], [0, 2, 3]] : X.ShapeUtils.triangulateShape(P.map(V2), trou ? [trou.map(V2)] : []);
        const pts = trou ? [...P, ...trou.map(([x, y]) => { const [u, v] = local(t, x, y); return [x, y, cote(a, u, v)]; })] : P, tex = trou ? [...uv, ...trou.map(() => uv[0])] : uv;
        const S = pts.map((p) => o.P(p[0], p[1], p[2] + (b.base || 0))), n = [N[0], N[2], N[1]];
        for (const f of tri) {
          const [A, B, C] = f.map((i) => S[i]), x = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], y = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
          const sens = (x[1] * y[2] - x[2] * y[1]) * n[0] + (x[2] * y[0] - x[0] * y[2]) * n[1] + (x[0] * y[1] - x[1] * y[0]) * n[2];
          for (const i of sens < 0 ? [f[0], f[2], f[1]] : f) { s.p.push(...S[i]); s.n.push(...n); s.u.push(tex[i][0] * kuv, tex[i][1] * kuv); s.c.push(...col); }
        }
      };
      // Un contour imprévu ne doit pas empêcher la vue de s'ouvrir
      try { tailler(t, poser); } catch (e) { console.warn('Toit simplifié', e); tailler((b.toit = plat(b)), poser); }
      yield;
    }
    for (const [k, s] of Object.entries(lots)) {
      const g = new X.BufferGeometry();
      for (const [n, v, i] of [['position', s.p, 3], ['normal', s.n, 3], ['uv', s.u, 2], ['color', s.c, 3]]) g.setAttribute(n, new X.Float32BufferAttribute(v, i));
      window.Appareil?.alleger(g);
      const m = new X.Mesh(g, matiere[k]);
      m.castShadow = m.receiveShadow = true;
      G.add(m);
    }
    return G;
  }

  return { modeler, plat, hauteur, poser, poserParPas, relever, tailler, construire, construireParPas, local };
})();
