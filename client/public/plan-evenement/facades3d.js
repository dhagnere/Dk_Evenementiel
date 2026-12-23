/*
 * Façades des bâtiments ordinaires, d'après leur matière, leurs étages, leur époque et leurs commerces (habillage.js) : maison de ville,
 * immeuble collectif, résidence récente, pavillon, magasin, annexe. L'emprise, la hauteur et la matière sont relevées ; le dessin des
 * baies, des portes et des balcons est imaginé. Les commerces portent leur nom, sans logo.
 */
window.Facades3D = (() => {
  const X = THREE, O = Objets, { lin, texture } = O;
  const teintes = new Map(), rgb = (h) => { if (!teintes.has(h)) { const c = lin(h); teintes.set(h, [c.r, c.g, c.b]); } return teintes.get(h); };
  const mele = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const BLANC = '#e6e4de', PIERRE = '#cfc7b5', GRIS = '#b9b6ae', SOMBRE = '#4a4d50';
  /** Tirage stable de 0 à 1 : le même mur garde le même dessin d'une ouverture à l'autre. */
  const hasard = (n, k) => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

  /** Grain d'enduit, à colorer. */
  const crepi = () => texture('crepi', 256, 256, (g) => {
    g.fillStyle = '#ecebe8'; g.fillRect(0, 0, 256, 256);
    let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { const v = 214 + r() * 41 | 0; g.fillStyle = `rgba(${v},${v},${v - 3},.55)`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2.4, 1 + r() * 2.4); }
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(90,84,74,${0.02 + r() * 0.03})`; g.fillRect(r() * 256, 0, 4 + r() * 16, 256); }
  }, 1);

  // ————— Devantures —————
  /** Couleurs de devanture par genre : [boiserie, fond de l'enseigne, lettres], et rang du motif de vitrine (vue3d.js : 0 rayons, 1 mode, 2 pain, 3 stores). */
  const DEVANTURES = {
    mode: [['#2e3338', '#2e3338', '#f1efe9'], ['#e2e0d9', '#e2e0d9', '#2a2a2a'], ['#27474d', '#27474d', '#f3ead6'], ['#5a2328', '#5a2328', '#f6e9d8']],
    bouche: [['#7a4a26', '#6b3f20', '#ffe9c4'], ['#33564a', '#33564a', '#f4ead2'], ['#a02b22', '#a02b22', '#fff3e0'], ['#d9c9a6', '#5a3a22', '#f7e6c4']],
    table: [['#4b2f22', '#3a241a', '#f4d9a4'], ['#1f3b4d', '#1f3b4d', '#f2efe6'], ['#7d1a1e', '#7d1a1e', '#ffe7cf'], ['#3c4a36', '#3c4a36', '#efe6cd']],
    service: [['#8d9296', '#33475f', '#ffffff'], ['#c9ccce', '#dfe3e6', '#1f3550'], ['#4b5054', '#4b5054', '#ffffff'], ['#33475f', '#e8eaec', '#33475f']],
    pharmacie: [['#dfe5df', '#f1f5f0', '#1c7a45']], fleurs: [['#4f6b3c', '#4f6b3c', '#f7f1dc']], hotel: [['#3a3f45', '#23272c', '#e8d29a']],
    bazar: [['#4b5054', '#4b5054', '#f4f4f1'], ['#8d6a2f', '#8d6a2f', '#fff4d8'], ['#345a6b', '#345a6b', '#ffffff'], ['#6a4b5a', '#6a4b5a', '#fbeee9']], vide: [['#9a978f', '#9a978f', '']],
  };
  /** Couleurs d'une devanture : relevées sur photo, sinon tirées de son genre. */
  const palette = (q, n) => { const l = DEVANTURES[q.g] || DEVANTURES.service; return q.c || l[Math.floor(hasard(n, 3) * l.length)]; };
  const MOTIF = { mode: 1, bouche: 2, table: 2, service: 3, pharmacie: 0, fleurs: 0, hotel: 3, bazar: 0, vide: 3 };
  /**
   * Devanture entre s0 et s1, au pied d'un mur : vitrine, porte, bandeau et enseigne. r0 : retrait sous une arcade.
   * q : { n nom, g genre, c couleurs relevées [boiserie, enseigne, lettres], t toile du store } ; sans genre, un local commercial dont on ne sait pas l'occupant.
   */
  const devanture = (c, s0, s1, rez, q, n, { r0 = 0, marge = 0.12, t } = {}) => {
    const { Q, V, F, at } = c, [bois, fond, encre] = palette(q, n), B = rgb(bois), w0 = s0 + marge, w1 = s1 - marge, w = w1 - w0, o = r0 || 0.03, b0 = 0.42, b1 = Math.min(2.6, rez - 0.75);
    if (!r0) Q(s0, s1, 0, rez, 0, F.pied, t);
    V(w0, w1, 0, rez - 0.05, o - 0.02, o, B);
    const porte = w > 2.6 ? (hasard(n, 5) < 0.5 ? w0 + 0.12 : w1 - 1.12) : null, pans = porte === null ? [[w0 + 0.1, w1 - 0.1]] : [[w0 + 0.12, porte - 0.08], [porte + 1.08, w1 - 0.12]].filter(([a, b]) => b - a > 0.4);
    const vg = (MOTIF[q.g] ?? 3) / 4;
    for (const [a, b] of pans) {
      if (q.g === 'vide') { Q(a, b, b0, b1, o + 0.02, F.cad, rgb('#c9c7c0')); continue; }
      F.vitr.q(at(a, b0, o + 0.02), at(b, b0, o + 0.02), at(b, b1, o + 0.02), at(a, b1, o + 0.02), [1, 1, 1], [[vg, 0], [vg + 0.25, 0], [vg + 0.25, 1], [vg, 1]]);
      const k = Math.max(1, Math.round((b - a) / 1.7)); for (let i = 1; i < k; i++) { const u = a + ((b - a) * i) / k; V(u - 0.03, u + 0.03, b0, b1, o, o + 0.05, B); }
      V(a - 0.05, b + 0.05, b0 - 0.08, b0, o, o + 0.07, B);
    }
    if (porte !== null) { Q(porte + 0.06, porte + 0.94, 0.12, b1, o + 0.03, F.vit, [1, 1, 1]); V(porte, porte + 0.06, 0, b1, o, o + 0.06, B); V(porte + 0.94, porte + 1, 0, b1, o, o + 0.06, B); V(porte + 0.06, porte + 0.94, 0, 0.14, o, o + 0.05, B); }
    // Bandeau et enseigne
    const y0 = b1 + 0.08, y1 = rez - 0.1;
    if (y1 - y0 > 0.25) V(w0, w1, y0, y1, o, o + 0.13, rgb(fond));
    if (q.n && encre && y1 - y0 > 0.25) {
      const h = Math.min(0.62, y1 - y0 - 0.06), lw = Math.min(w - 0.2, Math.max(1.4, q.n.length * h * 0.46)), px = Math.max(96, Math.min(512, Math.round((lw / h) * 64)));
      c.pose((w0 + w1) / 2, (k) => k.plane(lw, h, O.sign(q.n.toUpperCase(), fond, encre, px, 64), 0, (y0 + y1) / 2, o + 0.14));
    }
    if (q.g === 'pharmacie') c.pose(w1 - 0.1, (k) => { const v = O.m('#1f9a55', { emi: '#25c56b', emissiveIntensity: 1.1 }); k.box(0.06, 0.8, 0.26, v, 0, rez + 0.2, 0.62); k.box(0.06, 0.26, 0.8, v, 0, rez + 0.2, 0.62); });
    else if (!r0 && w > 2 && (q.c ? q.t : /bouche|table|mode|fleurs/.test(q.g || '') && hasard(n, 7) < 0.34)) {
      const T = rgb(q.t || [fond, '#7d1a1e', '#33564a', '#c9c2b2'][Math.floor(hasard(n, 8) * 4)]);
      F.cad.q(at(w0, 2.35, 1.2), at(w1, 2.35, 1.2), at(w1, y0 + 0.06, 0.12), at(w0, y0 + 0.06, 0.12), T); V(w0, w1, 2.16, 2.36, 1.17, 1.2, T);
    }
  };
  /** Commerces du mur dont le milieu est (mx, my), avec la portion de façade de chacun. */
  const commercesDe = (b, p, d, L, mx, my) => {
    const l = (b.com || []).filter((q) => Math.hypot(q.m[0] - mx, q.m[1] - my) < 0.15).map((q) => ({ ...q, s: (q.s[0] - p[0]) * d[0] + (q.s[1] - p[1]) * d[1] })).sort((a, z) => a.s - z.s);
    return l.map((q, i) => { const max = q.a > 400 ? 60 : q.a ? 16 : 8, a = i ? (l[i - 1].s + q.s) / 2 : 0, z = i < l.length - 1 ? (l[i + 1].s + q.s) / 2 : L, s0 = Math.max(a, q.s - max / 2, 0), s1 = Math.min(z, Math.max(q.s, s0) + max / 2, L); return { ...q, s0: Math.max(a, Math.min(s0, s1 - Math.min(max, z - a))), s1 }; }).filter((q) => q.s1 - q.s0 > 1.1);
  };

  // ————— Façades —————
  /** Dessine un mur ; rend faux pour laisser faire vue3d.js (immeubles de la Reconstruction, murs percés d'un passage). */
  const facade = (b, c) => {
    if (!b.st || b.st === 'recon') return false;
    const { L, at, profil, V, creux, verre, vois, F, Q, rue } = c, st = b.st, n = Math.abs(Math.round(c.X * 3.1 + c.Y * 1.7)), T = rgb(b.teinte), M = c.mur, ux = 1 / 1.76, BL = rgb(BLANC), PR = rgb(PIERRE), GR = rgb(GRIS), SO = rgb(SOMBRE);
    const pr = profil(0, L), hm = Math.min(...pr.map((q) => q[1])), com = c.com;
    /** Mur plein entre s0 et s1, de y0 jusqu'au toit. */
    const comble = (y0, k = T, Fa = M) => { for (let i = 1; i < pr.length; i++) { const [a, u] = pr[i - 1], [z, v] = pr[i]; if (Math.max(u, v) > y0) Fa.q(at(a, y0), at(z, y0), at(z, Math.max(y0, v)), at(a, Math.max(y0, u)), k, [[a * ux, y0 * ux], [z * ux, y0 * ux], [z * ux, Math.max(y0, v) * ux], [a * ux, Math.max(y0, u) * ux]]); } };
    const egout = (k, o = 0.22, e = 0.18) => { for (let i = 1; i < pr.length; i++) { const [a, u] = pr[i - 1], [z, v] = pr[i]; if (Math.abs(v - u) > (z - a) * 4) continue; F.cad.q(at(a, u - e, o), at(z, v - e, o), at(z, v + 0.05, o), at(a, u + 0.05, o), k); F.cad.q(at(a, u + 0.05, o), at(z, v + 0.05, o), at(z, v + 0.05, -0.15), at(a, u + 0.05, -0.15), k); F.cad.q(at(a, u - e, 0), at(z, v - e, 0), at(z, v - e, o), at(a, u - e, o), k); } };
    const cache = [0.12, 0.31, 0.5, 0.69, 0.88].map((f) => vois(L * f)), mitoyen = cache.filter(Boolean).length;
    if (L < 1.7 || hm < 2.3 || mitoyen > 2) { comble(0); if (hm > 4 && !mitoyen) egout(SO, 0.1); return true; }

    /** Étage de y0 à y1, percé d'ouvertures [x0, x1, b0, b1] rangées de gauche à droite ; le reste est plein. */
    const etage = (y0, y1, trous, k = T, Fa = M, s0 = 0, s1 = L) => {
      let s = s0;
      for (const [a, z, u, v] of trous) { if (a > s) Q(s, a, y0, y1, 0, Fa, k); if (u > y0) Q(a, z, y0, u, 0, Fa, k); if (v < y1) Q(a, z, v, y1, 0, Fa, k); s = z; }
      if (s < s1) Q(s, s1, y0, y1, 0, Fa, k);
    };
    /** Fenêtre dans son trou : tableau, vitre, menuiseries, et volet roulant plus ou moins baissé. */
    const fenetre = ([a, z, u, v], { r = -0.15, k = BL, m = 2, traverse = 0, volet = 0, tableau = PR } = {}) => {
      creux(a, z, u, v, r, tableau); verre(a, z, u, v, r);
      const C = (p, q, y, h) => Q(p, q, y, h, r + 0.04, F.cad, k);
      C(a, a + 0.06, u, v); C(z - 0.06, z, u, v); C(a, z, u, u + 0.06); C(a, z, v - 0.07, v);
      for (let i = 1; i < m; i++) { const x = a + ((z - a) * i) / m; C(x - 0.035, x + 0.035, u, v); }
      if (traverse) C(a, z, v - (v - u) * traverse - 0.03, v - (v - u) * traverse + 0.03);
      if (volet > 0.05) { const y = v - (v - u) * volet; Q(a + 0.03, z - 0.03, y, v, r + 0.07, F.cad, mele(BL, GR, 0.35)); for (let h = y + 0.12; h < v; h += 0.24) Q(a + 0.03, z - 0.03, h, h + 0.02, r + 0.075, F.cad, GR); }
    };
    const volet = (i) => { const v = hasard(n, 31 + i); return v < 0.62 ? 0 : v < 0.8 ? 0.3 : v < 0.93 ? 0.55 : 1; };
    const porte = (a, z, h, k, impost = 0.4) => { creux(a, z, 0.08, h, -0.18, PR); Q(a, z, 0, 0.1, 0.04, F.cad, GR); Q(a, z, 0.08, h - impost, -0.16, F.cad, k); if (impost) verre(a, z, h - impost, h, -0.16); Q(a, z, h - impost - 0.04, h - impost + 0.03, -0.13, F.cad, k); const w = z - a, m = mele(k, [0, 0, 0], 0.35); for (const [f, g] of [[0.14, 0.46], [0.54, 0.86]]) Q(a + w * f, a + w * g, 0.35, (h - impost) * 0.45, -0.15, F.cad, m); Q(a + w * 0.2, z - w * 0.2, (h - impost) * 0.55, (h - impost) * 0.9, -0.15, F.vit, [1, 1, 1]); };
    const garage = (a, z, h, k) => { creux(a, z, 0, h, -0.12, GR); Q(a, z, 0, h, -0.12, F.cad, k); for (let y = 0.45; y < h - 0.1; y += 0.48) Q(a, z, y, y + 0.025, -0.115, F.cad, mele(k, [0, 0, 0], 0.4)); };
    const PORTES = ['#3a4a3c', '#5a2a24', '#2c3a4c', '#6b5136', '#e4e2db', '#3b3b3b', '#7a7f82', '#274a4a'].map(rgb), kp = PORTES[Math.floor(hasard(n, 11) * PORTES.length)];
    const balcon = (a, z, y, o, plein, k = GR) => { V(a, z, y - 0.14, y + 0.02, 0, o, k); if (plein) { V(a, z, y + 0.02, y + 0.95, o - 0.08, o, plein); for (const s of [a, z - 0.07]) V(s, s + 0.07, y + 0.02, y + 0.95, 0, o, plein); } else { c.garde(a, z, y + 0.02, o - 0.03); V(a, z, y + 0.96, y + 1.01, o - 0.07, o, SO); } };
    /** Partie du rez-de-chaussée prise par des commerces, puis le reste confié à f(s0, s1). */
    const pied = (rez, f) => { let s = 0; for (const q of com) { const a = Math.max(s, q.s0); if (a - s > 0.05) f(s, a); devanture(c, a, q.s1, rez, q, n + Math.round(q.s), { t: T }); s = q.s1; } if (L - s > 0.05) f(s, L); };

    if (st === 'annexe') {
      const g = rue && L > 2.6 && L < 9 && hm > 2.3;
      if (g) { const w = Math.min(2.6, L - 0.6), a = (L - w) / 2, h = Math.min(2.2, hm - 0.25); etage(0, h + 0.02, [[a, a + w, 0, h]]); garage(a, a + w, h, rgb(['#d9d8d2', '#8d9296', '#6d5a44', '#4c5a52'][n % 4])); comble(h + 0.02); } else comble(0);
      egout(SO, 0.08, 0.12);
      return true;
    }
    if (st === 'commerce') {
      const ac = rgb(['#5a6670', '#2f5d7c', '#8a2f2a', '#3d6b4f', '#7a7f82'][n % 5]), rez = Math.min(3.4, hm - 0.5);
      if (rue && com.length) {
        pied(rez, (a, z) => { Q(a, z, 0, rez, 0, F.pied, T); });
        comble(rez, mele(T, BL, 0.2), F.bar);
      } else {
        const m = Math.floor(L / 6); Q(0, L, 0, 0.6, 0, F.pied, GR);
        if (rue && m > 0) { const l = L / m, t = []; for (let i = 0; i < m; i++) if (hasard(n, i) < 0.6) t.push([i * l + l * 0.2, i * l + l * 0.8, 1, Math.min(2.4, rez)]); etage(0.6, rez, t, T, F.bar); t.forEach((q) => fenetre(q, { k: SO, m: 3, tableau: SO })); } else Q(0, L, 0.6, rez, 0, F.bar, T);
        comble(rez, T, F.bar);
      }
      egout(ac, 0.14, 0.45);
      return true;
    }

    // Nombre d'étages : celui de l'IGN s'il tient dans la hauteur mesurée, sinon un tous les trois mètres
    const corps = hm - 0.35, et = b.cor?.et ? Math.min(b.et, Math.max(1, Math.floor(corps / 2.1))) : b.et && corps / b.et > 2.35 && corps / b.et < 4 ? b.et : Math.max(1, Math.round(corps / (st === 'ville' && (!b.an || b.an < 1945) ? 3.15 : 2.85)));
    const vieux = st === 'ville' && (!b.an || b.an < 1950), pas = st === 'barre' ? 3.1 : st === 'recent' ? 3 : vieux ? 2.05 : 2.9;
    const rez = et === 1 ? corps : Math.min(com.length ? 3.5 : vieux ? 3.2 : 2.9, corps * 0.62), hf = et > 1 ? (corps - rez) / (et - 1) : 0;
    const nt = Math.max(1, Math.round(L / pas)), l = L / nt, clair = mele(T, BL, 0.55);

    if (st === 'pavillon') {
      const w = Math.min(1.5, l - 0.8), t = [], ga = rue && L > 7 && hasard(n, 2) < 0.6 ? Math.floor(hasard(n, 4) * 2) * (nt - 1) : -1, po = rue && nt > 1 ? (ga === 0 ? 1 : ga > 0 ? nt - 2 : nt >> 1) : -1, h = Math.min(2.15, rez - 0.2), faits = [];
      for (let i = 0; i < nt; i++) { const m = (i + 0.5) * l; if (vois(m)) continue; if (i === ga) { t.push([m - Math.min(1.25, l / 2 - 0.15), m + Math.min(1.25, l / 2 - 0.15), 0, h]); faits.push('g'); } else if (i === po) { t.push([m - 0.5, m + 0.5, 0.08, h]); faits.push('p'); } else if (w > 0.6 && (rue || hasard(n, 20 + i) < 0.7)) { t.push([m - w / 2, m + w / 2, 0.95, h]); faits.push('f'); } }
      etage(0, rez, t);
      t.forEach((q, i) => { if (faits[i] === 'g') garage(q[0], q[1], q[3], BL); else if (faits[i] === 'p') porte(q[0], q[1], q[3], kp, 0); else { fenetre(q, { volet: volet(i) }); V(q[0] - 0.06, q[1] + 0.06, q[2] - 0.08, q[2], 0, 0.1, GR); } });
      if (et > 1 && hf > 2.2) { const u = []; for (let i = 0; i < nt; i++) { const m = (i + 0.5) * l; if (w > 0.6 && !vois(m)) u.push([m - w / 2, m + w / 2, rez + 0.85, rez + Math.min(2.15, hf - 0.15)]); } etage(rez, rez + hf, u); u.forEach((q, i) => fenetre(q, { volet: volet(i + 9) })); comble(rez + hf); } else comble(rez);
      V(0, L, 0, 0.3, 0, 0.03, GR); egout(BL, 0.3, 0.16);
      return true;
    }

    if (st === 'ville') {
      // Une façade large réunit plusieurs maisons de 5 à 6 mètres : chacune a sa porte, et sa nuance sur les anciennes
      const nm = vieux && L > 9.5 ? Math.max(1, Math.round(L / 5.6)) : 1, lm = L / nm, k = Math.max(1, Math.round(lm / (vieux ? 2.05 : 2.7))), lt = lm / k, w = vieux ? Math.min(1.05, lt - 0.7) : Math.min(1.5, lt - 0.9);
      const S = vieux ? rgb(['#cfc7b5', '#d8d3c6', '#b9a98a', '#a9553f'][Math.floor(hasard(n, 13) * 4)]) : BL, nuance = (i) => (nm > 1 && !b.vu ? mele(T, hasard(n, 40 + i) < 0.5 ? [0, 0, 0] : BL, hasard(n, 50 + i) * 0.22) : T), bandes = vieux && hasard(n, 14) < 0.55, fer = vieux && rue && (b.vu?.fer ?? hasard(n, 28) < 0.35), raies = vieux && rue && b.mat === 'brique' && (b.vu?.raies ?? hasard(n, 29) < 0.3), blanc = vieux && rue && b.mat === 'brique' && (b.vu?.pied ?? hasard(n, 30) < 0.32), oriel = vieux && rue && et > 1 && w > 0.7 && hasard(n, 15) < 0.24;
      const encadre = (q, i, tb) => { if (vieux) { V(q[0] - 0.12, q[1] + 0.12, q[3], q[3] + 0.26, 0, 0.05, S); if (hasard(n, 16) < 0.6) V(q[0] + (q[1] - q[0]) / 2 - 0.1, q[0] + (q[1] - q[0]) / 2 + 0.1, q[3], q[3] + 0.33, 0, 0.09, S); } V(q[0] - 0.08, q[1] + 0.08, q[2] - 0.1, q[2], 0, 0.11, vieux ? S : GR); fenetre(q, { m: 2, traverse: vieux ? 0.28 : 0, volet: volet(i), tableau: tb || (vieux ? nuance(0) : PR) }); };
      const logis = (s0, s1) => {
        for (let m = 0; m < nm; m++) {
          const a0 = Math.max(s0, m * lm), a1 = Math.min(s1, (m + 1) * lm), t = [], g = [];
          if (a1 - a0 < 0.02) continue;
          if (a1 - a0 < 1.5) { Q(a0, a1, 0, rez, 0, M, nuance(m)); continue; }
          const ip = rue ? (hasard(n, 17 + m) < 0.5 ? 0 : k - 1) : k >> 1, h = Math.min(2.55, rez - 0.35), auto = rue && !vieux && lt > 2.6 && k > 1 && hasard(n, 18) < 0.5 ? (ip ? 0 : k - 1) : -1;
          for (let i = 0; i < k; i++) {
            const x = (m * lm) + (i + 0.5) * lt;
            if (x - 0.75 < a0 || x + 0.75 > a1 || vois(x)) continue;
            if (i === ip) { t.push([x - 0.48, x + 0.48, 0.08, h]); g.push('p'); } else if (i === auto) { t.push([x - 1.2, x + 1.2, 0, Math.min(2.2, h)]); g.push('g'); } else if (w > 0.5 && (rue || hasard(n, 60 + i + m) < 0.6)) { t.push([x - w / 2, x + w / 2, 0.95, h]); g.push('f'); }
          }
          etage(0, rez, t, blanc ? mele(T, BL, 0.86) : nuance(m), blanc ? F.crep : M, a0, a1);
          t.forEach((q, i) => { if (g[i] === 'p') { porte(q[0], q[1], q[3], PORTES[Math.floor(hasard(n, 70 + m) * PORTES.length)]); if (vieux) V(q[0] - 0.14, q[1] + 0.14, q[3], q[3] + 0.26, 0, 0.06, S); } else if (g[i] === 'g') garage(q[0], q[1], q[3], BL); else encadre(q, i + m * 5, blanc && BL); });
          // Soubassement, interrompu devant les portes
          let s = a0; const ks = vieux ? mele(GR, SO, 0.35) : GR, hs = vieux ? 0.55 : 0.35;
          for (const [q, z] of [...t.filter((_, i) => g[i] !== 'f'), [a1, a1]]) { if (q - s > 0.05) V(s, q, 0, hs, 0, 0.035, ks); s = z; }
        }
      };
      pied(rez, logis);
      for (let f = 0; f < et - 1; f++) {
        const y = rez + f * hf;
        for (let m = 0; m < nm; m++) {
          const t = [], h = Math.min(vieux ? 1.95 : 1.4, hf - 1);
          for (let i = 0; i < k; i++) { const x = m * lm + (i + 0.5) * lt; if (w > 0.5 && h > 0.7 && !vois(x) && (rue || hasard(n, 80 + i + m * 3) < 0.7)) t.push([x - w / 2, x + w / 2, y + (vieux ? 0.62 : 0.88), y + (vieux ? 0.62 : 0.88) + h]); }
          etage(y, y + hf, t, nuance(m), M, m * lm, (m + 1) * lm);
          t.forEach((q, i) => { encadre(q, i + f * 7 + m * 3); if (fer) { c.garde(q[0] - 0.06, q[1] + 0.06, q[2] - 0.02, 0.14); V(q[0] - 0.08, q[1] + 0.08, q[2] + 0.92, q[2] + 0.96, 0.11, 0.16, SO); } });
          // Bandes de pierre ou de brique claire, interrompues par les fenêtres
          if (raies) for (const e of [0.18, 0.5, 0.82]) { let s = m * lm; const u = y + hf * e; for (const [q, z, d, h] of [...t.filter((o) => u + 0.13 > o[2] - 0.12 && u < o[3] + 0.26), [(m + 1) * lm, 0, 0, 0]]) { if (q - 0.13 - s > 0.1) Q(s, Math.min((m + 1) * lm, q - (z ? 0.13 : 0)), u, u + 0.13, 0.012, F.cad, S); s = z + 0.13; } }
          if (oriel && f === 0 && t.length > 1) { const q = t[0], z = t[1]; V(q[0] - 0.15, z[1] + 0.15, y + 0.1, y + 0.62, 0, 0.62, nuance(m)); V(q[0] - 0.22, z[1] + 0.22, y + 0.62 + h + 0.05, y + 0.62 + h + 0.24, 0, 0.72, S); for (const s of [q[0] - 0.15, q[1], z[0] - 0.12, z[1] + 0.03]) V(s, s + 0.12, y + 0.62, y + 0.67 + h, 0.5, 0.62, BL); Q(q[0] - 0.05, z[1] + 0.05, y + 0.62, y + 0.67 + h, 0.55, F.vit, [1, 1, 1]); }
        }
        if (bandes) V(0, L, y - 0.08, y + 0.1, 0, 0.05, S);
      }
      comble(rez + (et - 1) * hf);
      if (rue && vieux) { egout(S, 0.26, 0.24); const q = Math.floor(L / 0.62); if (q < 60 && hasard(n, 19) < 0.5) for (let i = 0; i < q; i++) { const s = ((i + 0.5) * L) / q, h = c.haut(s); V(s - 0.09, s + 0.09, h - 0.46, h - 0.2, 0, 0.16, S); } } else egout(vieux ? SO : BL, 0.2, 0.14);
      for (let m = 1; m < nm; m++) V(m * lm - 0.05, m * lm + 0.05, 0.6, Math.max(1, c.haut(m * lm) - 0.4), 0, 0.09, SO); // descente d'eau entre deux maisons
      return true;
    }

    if (st === 'barre') {
      // Collectif d'après-guerre : trame régulière, allèges claires, loggias empilées une travée sur trois
      const al = mele(T, BL, 0.7), log = 3 + Math.floor(hasard(n, 21) * 2), dec = Math.floor(hasard(n, 22) * log), w = Math.min(1.9, l - 0.9);
      const bas = (s0, s1) => { const t = [], g = [], a = Math.ceil(s0 / l), z = Math.floor(s1 / l); for (let i = a; i < z; i++) { const x = (i + 0.5) * l; if (vois(x)) continue; const p = rue && i % 6 === dec; t.push(p ? [x - 1, x + 1, 0.08, Math.min(2.5, rez - 0.2)] : [x - 0.8, x + 0.8, 1.1, Math.min(2.1, rez - 0.25)]); g.push(p); } etage(0, rez, t, mele(T, GR, 0.4), F.pied, s0, s1); t.forEach((q, i) => { if (g[i]) { creux(...q, -0.5, GR); Q(...q, -0.5, F.vit, [1, 1, 1]); Q((q[0] + q[1]) / 2 - 0.04, (q[0] + q[1]) / 2 + 0.04, q[2], q[3], -0.46, F.cad, SO); V(q[0] - 0.3, q[1] + 0.3, q[3] + 0.06, q[3] + 0.2, 0, 1.1, GR); } else fenetre(q, { m: 2 }); }); };
      pied(rez, bas);
      for (let f = 0; f < et - 1; f++) {
        const y = rez + f * hf, t = [], g = [];
        for (let i = 0; i < nt; i++) { const x = (i + 0.5) * l, lo = L > 8 && i % log === dec; if (vois(x) || w < 0.6) continue; t.push(lo ? [x - l / 2 + 0.12, x + l / 2 - 0.12, y + 0.12, y + hf - 0.2] : [x - w / 2, x + w / 2, y + 0.92, y + Math.min(2.3, hf - 0.25)]); g.push(lo); }
        etage(y, y + hf, t);
        t.forEach((q, i) => { if (g[i]) { creux(...q, -1.1, al); Q(...q, -1.1, F.cad, al); const m = (q[0] + q[1]) / 2; verre(q[0] + 0.25, m + 0.35, q[2] + 0.1, q[3] - 0.15, -1.07); Q(m - 0.35, m - 0.28, q[2] + 0.1, q[3] - 0.15, -1.04, F.cad, BL); if (hasard(n, 23) < 0.5) V(q[0], q[1], q[2], q[2] + 0.92, -0.08, 0.02, al); else { c.garde(q[0], q[1], q[2], 0.01); } } else { fenetre(q, { m: w > 1.5 ? 3 : 2, volet: volet(i + f * 11) }); if (hasard(n, 24) < 0.5) V(q[0], q[1], y + 0.1, y + 0.9, 0, 0.03, al); } });
        V(0, L, y - 0.07, y + 0.07, 0, 0.05, GR);
      }
      comble(rez + (et - 1) * hf); egout(GR, 0.12, 0.35);
      return true;
    }

    // Résidence récente : baies hautes, garde-corps, attique et pans d'une seconde teinte
    const A = hasard(n, 25) < 0.5 ? mele(T, BL, 0.75) : rgb(['#7a5a4a', '#5c5f62', '#8a8f93', '#a5835c'][n % 4]), sec = (i) => hasard(n, 90 + Math.floor(i / 2)) < 0.38, bal = (i) => rue && L > 6 && hasard(n, 110 + i) < 0.4;
    const bas = (s0, s1) => { const t = [], g = [], a = Math.ceil(s0 / l - 0.01), z = Math.floor(s1 / l + 0.01), e = rue ? Math.floor(hasard(n, 26) * nt) : -1; for (let i = a; i < z; i++) { const x = (i + 0.5) * l; if (vois(x) || l < 1.6) continue; const k = i === e ? 'p' : rue && L > 14 && i === (e + 2) % nt ? 'g' : 'f', h = Math.min(2.35, rez - 0.25); t.push(k === 'p' ? [x - 0.8, x + 0.8, 0.08, h] : k === 'g' ? [x - 1.25, x + 1.25, 0, h] : [x - 0.6, x + 0.6, 0.9, h]); g.push(k); } etage(0, rez, t, mele(T, SO, 0.25), F.pied, s0, s1); t.forEach((q, i) => { if (g[i] === 'g') garage(q[0], q[1], q[3], rgb('#8d9296')); else if (g[i] === 'p') { creux(...q, -0.3, SO); Q(...q, -0.3, F.vit, [1, 1, 1]); V(q[0] - 0.2, q[1] + 0.2, q[3] + 0.04, q[3] + 0.16, 0, 0.9, SO); } else fenetre(q, { k: SO, m: 2, tableau: SO, volet: volet(i) }); }); };
    pied(rez, bas);
    for (let f = 0; f < et - 1; f++) {
      const y = rez + f * hf, haut = f === et - 2 && et > 3;
      for (let i = 0; i < nt; i++) {
        const x = (i + 0.5) * l, s0 = i * l, s1 = s0 + l, k = haut ? A : sec(i) ? A : T, Fa = haut || sec(i) ? F.crep : M;
        if (vois(x) || l < 1.6) { Q(s0, s1, y, y + hf, 0, Fa, k); continue; }
        const large = bal(i) ? Math.min(2.2, l - 0.5) : hasard(n, 130 + i + f) < 0.5 ? 0.95 : Math.min(1.5, l - 0.6), q = [x - large / 2, x + large / 2, y + (bal(i) || large < 1 ? 0.1 : 0.75), y + Math.min(2.3, hf - 0.2)];
        etage(y, y + hf, [q], k, Fa, s0, s1);
        fenetre(q, { k: SO, m: large < 1 ? 1 : 2, tableau: SO, volet: volet(i + f * 13) });
        if (bal(i)) balcon(s0 + 0.12, s1 - 0.12, y, 1.25, hasard(n, 27) < 0.4 ? A : null); else if (large < 1) c.garde(q[0], q[1], q[2], 0.06);
      }
    }
    comble(rez + (et - 1) * hf, et > 3 ? A : T, et > 3 ? F.crep : M); egout(SO, 0.08, 0.3);
    return true;
  };
  return { facade, devanture, palette, commercesDe, crepi, rgb };
})();
