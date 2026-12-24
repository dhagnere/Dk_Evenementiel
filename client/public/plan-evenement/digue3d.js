/*
 * Dessine les maisons, commerces et vérandas de la digue de Mer d'après leur relevé (releves-digue.js, où les signes sont expliqués).
 * Repère d'une façade : x vers la droite de qui la regarde depuis la mer, y vers le haut, z vers la mer. Les faces rejoignent celles
 * du quartier (vue3d.js) : une maison relevée ne coûte pas un objet de plus à l'affichage.
 */
window.Digue3D = (() => {
  const O = Objets, FC = Facades3D, rgb = FC.rgb, PI = Math.PI;
  const mele = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const TONS = { blanc: '#eeeeea', noir: '#2c2f33', gris: '#8d959b', bleu: '#3d6fa8', turquoise: '#62b3b0', vert: '#3f7a63', brun: '#5d3a33', menthe: '#cfe0d6', beige: '#d8caa9', bois: '#6f4630', orange: '#d9692d', rouge: '#a8433f', jaune: '#e3c64f' };
  const BL = '#eeeeea', SOMBRE = '#33383d';
  /** « brique:#… », « carreaux:#… » ou couleur : matière et teinte d'un mur. */
  const mur = (s) => { const m = /^(brique|carreaux):(#\w+)$/.exec(s); return m ? { t: m[1], c: m[2] } : { t: '', c: s }; };
  const teinte = (f) => mur(f.b).c;
  /** Étage ou rez-de-chaussée lu : [{ k, x0, x1, o }] en mètres, et le mur s'il change. */
  const lire = (s, L) => {
    const i = s.indexOf('|'), fond = i < 0 ? null : s.slice(0, i), l = s.slice(i + 1).split(' ').map((t) => { const m = /^([a-zA-Z_])(\d+)(?:\/(\w+))?$/.exec(t); return { k: m[1], w: +m[2] / 100, o: m[3] || '' }; }).filter((e) => e.w);
    const libre = Math.max(0, 1 - l.reduce((t, e) => t + e.w, 0)) / (l.length + 1); let x = -0.5 + libre;
    return { fond, l: l.map((e) => { const r = { ...e, x0: x * L, x1: (x + e.w) * L }; x += e.w + libre; return r; }).filter((e) => e.k !== '_') };
  };

  /**
   * F : lots de faces du quartier ; pt(x, y, z) : point du monde ; pose(x, f) : objet à part (enseigne). f : relevé ; L : largeur ;
   * h : hauteur du mur de façade ; creux : profondeur des décrochements à boucher derrière le plan ; rec : [recul, hauteur] du corps
   * principal quand une terrasse le précède ; noms : enseignes corrigées à la main.
   */
  const dessiner = (f, { F, pt, pose, L, h, creux = 0, rec = null, noms = null }) => {
    const w = L / 2; let Z = 0; // avancée du plan en cours
    const q4 = (Fa, a, b, c, d, col, uv) => Fa.q(pt(a[0], a[1], a[2] + Z), pt(b[0], b[1], b[2] + Z), pt(c[0], c[1], c[2] + Z), pt(d[0], d[1], d[2] + Z), col, uv);
    const pan = (x0, x1, y0, y1, z, col, Fa = F.cad, uv) => { if (x1 - x0 > 0.01 && y1 - y0 > 0.01) q4(Fa, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], col, uv); };
    const uvm = (x0, x1, y0, y1, e = 1.76) => [[x0 / e, y0 / e], [x1 / e, y0 / e], [x1 / e, y1 / e], [x0 / e, y1 / e]];
    const vitre = (x0, x1, y0, y1, z) => pan(x0, x1, y0, y1, z, [Math.abs(Math.sin(x0 * 91.7 + y0 * 37.1)), Math.abs(Math.sin(x0 * 13.3 + y0 * 71.9)), 0], F.lit);
    const V = (x0, x1, y0, y1, z0, z1, c, Fa = F.cad) => { const k = typeof c === 'string' ? rgb(c) : c; pan(x0, x1, y0, y1, z1, k, Fa); q4(Fa, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], k); q4(Fa, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], k); q4(Fa, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], k); q4(Fa, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], k); };
    /** Pan de mur dans sa matière : brique, carreaux ou enduit. */
    const paroi = (x0, x1, y0, y1, z, s) => {
      const m = mur(s), k = rgb(m.c);
      pan(x0, x1, y0, y1, z, k, m.t === 'brique' ? F.mur : F.crep, uvm(x0, x1, y0, y1));
      if (m.t === 'carreaux') { const j = mele(k, [0.2, 0.22, 0.24], 0.28); for (let y = Math.ceil(y0 / 0.6) * 0.6; y < y1; y += 0.6) pan(x0, x1, y, y + 0.014, z + 0.006, j); for (let x = Math.ceil(x0 / 0.42) * 0.42; x < x1; x += 0.42) pan(x, x + 0.012, y0, y1, z + 0.006, j); }
    };
    const poly = (pts, z, k, Fa = F.cad) => { const c = [pts.reduce((t, p) => t + p[0], 0) / pts.length, pts.reduce((t, p) => t + p[1], 0) / pts.length]; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; q4(Fa, [...a, z], [...b, z], [...c, z], [...c, z], k, [a, b, c, c].map((p) => [p[0] / 1.76, p[1] / 1.76])); } };
    const arcPts = (x, y, r, a0 = 0, a1 = PI, n = 14, ky = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [x + r * Math.cos(a), y + r * ky * Math.sin(a)]; });
    const anneau = (x, y, r0, r1, z, k, a0 = 0, a1 = PI, ky = 1) => { const p = arcPts(x, y, r0, a0, a1, 14, ky), q = arcPts(x, y, r1, a0, a1, 14, ky); for (let i = 0; i < 14; i++) { q4(F.cad, [...p[i + 1], z], [...p[i], z], [...q[i], z], [...q[i + 1], z], k); q4(F.cad, [...q[i], z], [...q[i], z - 0.1], [...q[i + 1], z - 0.1], [...q[i + 1], z], k); } };
    const PC = rgb(f.p || BL), M0 = f.m || '#f1f0ec', ton = (o, d) => rgb(TONS[o] || d);
    const grille = (x0, x1, y, z) => { pan(x0, x1, y, y + 0.95, z, [1, 1, 1], F.grl, [[0, 0], [(x1 - x0) / 1.12, 0], [(x1 - x0) / 1.12, 1], [0, 1]]); V(x0, x1, y + 0.93, y + 0.98, z - 0.04, z + 0.01, SOMBRE); };
    const balustres = (x0, x1, y, z, k = PC) => { V(x0, x1, y, y + 0.12, z - 0.2, z, k); V(x0, x1, y + 0.8, y + 0.95, z - 0.22, z + 0.03, k); const n = Math.max(3, Math.round((x1 - x0) / 0.24)); for (let i = 0; i <= n; i++) { const u = x0 + ((x1 - x0 - 0.1) * i) / n; V(u, u + 0.1, y + 0.12, y + 0.8, z - 0.15, z - 0.05, k); } };
    /** Croisée posée sur le mur : cadre, vitre ou volet baissé, meneaux. */
    const croisee = (x0, x1, y0, y1, o, { z = 0.02, cadre = PC, n, haut = 0 } = {}) => {
      const mn = ton(o === 'v' || o === 'a' || o === 'q' ? '' : o, M0), d = 0.1;
      V(x0 - d, x1 + d, y0 - d, y1 + d, z - 0.02, z + 0.03, cadre);
      if (o === 'v') { pan(x0, x1, y0, y1, z + 0.04, rgb('#e6e6e2')); for (let y = y0 + 0.2; y < y1; y += 0.24) pan(x0, x1, y, y + 0.018, z + 0.045, rgb('#bcbcb8')); return; }
      vitre(x0, x1, y0, y1, z + 0.04);
      const k = n ?? Math.max(1, Math.round((x1 - x0) / 0.85)); for (let i = 0; i <= k; i++) { const u = x0 + ((x1 - x0 - 0.07) * i) / k; pan(u, u + 0.07, y0, y1, z + 0.06, mn); }
      for (const y of [y0, y1 - 0.07, ...(haut ? [y1 - (y1 - y0) * haut] : [])]) pan(x0, x1, y, y + 0.07, z + 0.06, mn);
    };
    const cintree = (x0, x1, y0, y1, o, large) => {
      const r = (x1 - x0) / 2, x = (x0 + x1) / 2, ky = large && r > (y1 - y0) * 0.55 ? ((y1 - y0) * 0.55) / r : 1, yn = y1 - r * ky, clos = o === 'v', mn = ton(clos || o === 'q' ? '' : o, M0), e = large ? 0.26 : 0.14;
      V(x0 - e, x0, y0 - 0.08, yn, 0, 0.09, PC); V(x1, x1 + e, y0 - 0.08, yn, 0, 0.09, PC); anneau(x, yn, r, r + e, 0.09, PC, 0, PI, ky); V(x0 - e, x1 + e, y0 - 0.2, y0 - 0.06, 0, 0.16, PC);
      if (clos) { pan(x0, x1, y0, yn, 0.04, rgb('#e6e6e2')); poly(arcPts(x, yn, r, 0, PI, 14, ky), 0.04, rgb('#e6e6e2')); return; }
      vitre(x0, x1, y0, yn, 0.04); { const p = arcPts(x, yn, r, 0, PI, 12, ky), g = [0.4, 0.6, 0]; for (let i = 0; i < 12; i++) q4(F.lit, [...p[i], 0.04], [...p[i + 1], 0.04], [x, yn, 0.04], [x, yn, 0.04], g); }
      const k = Math.max(2, Math.round((x1 - x0) / 0.8)); for (let i = 0; i <= k; i++) { const u = x0 + ((x1 - x0) * i) / k, y = yn + ky * Math.sqrt(Math.max(0, r * r - (u - x) ** 2)); pan(u - 0.035, u + 0.035, y0, y, 0.06, mn); } pan(x0, x1, yn - 0.03, yn + 0.05, 0.06, mn); pan(x0, x1, y0, y0 + 0.07, 0.06, mn);
    };
    /** Avancée vitrée de plan pts, de y0 à y1 : allège, vitrage ou volets, linteau. */
    const avancee = (pts, y0, y1, o, s) => {
      const c = f.bow || s, m = mur(c), k = rgb(m.c), Fa = m.t === 'brique' ? F.mur : F.crep, a = y0 + Math.min(0.85, (y1 - y0) * 0.3), b = y1 - 0.38, mn = ton(o === 'v' ? '' : o, M0), clos = o === 'v'; let s0 = 0;
      for (let i = 1; i < pts.length; i++) {
        const [p, q] = [pts[i - 1], pts[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l], P3 = (t, y, e = 0) => [p[0] + (q[0] - p[0]) * t + n[0] * e, y, p[1] + (q[1] - p[1]) * t + n[1] * e];
        const G = (t0, t1, u, v, e, col, Fb = F.cad, uv) => q4(Fb, P3(t0, u, e), P3(t1, u, e), P3(t1, v, e), P3(t0, v, e), col, uv);
        G(0, 1, y0, a, 0, k, Fa, uvm(s0, s0 + l, y0, a)); G(0, 1, b, y1, 0, k, Fa, uvm(s0, s0 + l, b, y1)); s0 += l;
        if (clos) { G(0, 1, a, b, 0, rgb('#e6e6e2')); for (let y = a + 0.24; y < b; y += 0.26) G(0, 1, y, y + 0.018, 0.006, rgb('#bcbcb8')); } else G(0, 1, a, b, 0, [Math.abs(Math.sin(i * 7.7 + y0 * 3.1)), 0.4, 0], F.lit);
        const j = Math.max(1, Math.round(l / 0.95)), e = 0.07 / l; for (let g = 0; g <= j; g++) G(Math.max(0, g / j - e / 2), Math.min(1, g / j + e / 2), a, b, 0.02, mn); for (const y of [a, b - 0.07]) G(0, 1, y, y + 0.07, 0.022, mn);
        for (const y of [y0, a - 0.1, y1 - 0.14]) G(-0.01, 1.01, y, y + 0.1, 0.05, PC);
      }
      const c0 = pts.reduce((t, p) => [t[0] + p[0] / pts.length, t[1] + p[1] / pts.length], [0, 0]); for (let i = 1; i < pts.length; i++) for (const [y, r] of [[y1, 0], [y0, 1]]) { const p = [pts[i - 1][0], y, pts[i - 1][1]], q = [pts[i][0], y, pts[i][1]], g = [c0[0], y, 0]; r ? q4(F.cad, q, p, g, g, PC) : q4(F.cad, p, q, g, g, PC); }
    };
    const planB = (k, x0, x1) => { const l = x1 - x0, d = k === 'B' ? 0.75 : 0.95; if (k === 'B') return [[x0, 0], [x0, d], [x1, d], [x1, 0]]; if (k === 'P') return [[x0, 0], [x0 + l * 0.22, d], [x1 - l * 0.22, d], [x1, 0]]; return Array.from({ length: 9 }, (_, i) => { const a = PI - (PI * i) / 8; return [(x0 + x1) / 2 + (l / 2) * Math.cos(a), d * Math.sin(a)]; }); };
    const dalle = (x0, x1, y, d) => V(x0, x1, y - 0.16, y + 0.02, 0, d, mele(PC, [0.25, 0.25, 0.25], 0.12));

    const element = (e, y0, y1, s, bas) => {
      const { k, x0, x1, o } = e, H = y1 - y0, x = (x0 + x1) / 2, l = x1 - x0;
      if (k === 'f') return o === 'a' ? cintree(x0, x1, y0 + 0.8, y1 - 0.4, '') : croisee(x0, x1, y0 + (bas ? 1 : 0.85), y1 - 0.42, o, { haut: l < 1.3 ? 0.3 : 0 });
      if (k === 'v') return croisee(x0, x1, y0 + (bas ? 1 : 0.8), y1 - 0.4, 'v');
      if (k === 't') return croisee(x0, x1, y0 + (bas ? 0.95 : 0.75), y1 - 0.4, o, { n: Math.max(3, Math.round(l / 0.95)) });
      if (k === 'a') { if (o === 'q') { cintree(x0, x1, y0 + 0.3, y1 - 0.35, ''); dalle(x0 - 0.2, x1 + 0.2, y0 + 0.16, 0.5); return balustres(x0 - 0.2, x1 + 0.2, y0 + 0.18, 0.5); } if (bas && (o === 'blanc' || o === 'noir')) { cintree(x0, x1, y0 + 0.05, Math.min(y1 - 0.3, y0 + 2.75), 'v'); return pan(x0 + 0.06, x1 - 0.06, y0 + 0.05, y0 + 1.95, 0.05, ton(o)); } return cintree(x0, x1, y0 + (bas ? 0.7 : 0.8), y1 - 0.32, o); }
      if (k === 'A') return cintree(x0, x1, y0 + 0.55, y1 - 0.3, o, true);
      if (k === 'o') { const r = l / 2, y = y0 + H * 0.55; poly(arcPts(x, y, r, 0, 2 * PI, 20), 0.04, rgb(SOMBRE)); return anneau(x, y, r, r + 0.12, 0.09, PC, 0, 2 * PI); }
      if (k === 'F') { croisee(x0, x1, y0 + 0.12, y1 - 0.38, o); if (o === 'gris' || o === 'bleu') { V(x0 - 0.1, x1 + 0.1, y0 + 0.1, y0 + 0.95, 0.04, 0.14, ton(o)); } else if (!bas) grille(x0 - 0.12, x1 + 0.12, y0 + 0.08, 0.16); return; }
      if (k === 'k' || k === 'K' || k === 'q' || k === 'Q') {
        const u0 = x0 + l * 0.12, u1 = x1 - l * 0.12, oc = o === 'v' ? 'v' : o === 'a' ? 'a' : ''; oc === 'a' ? cintree(u0, u1, y0 + 0.12, y1 - 0.35, '') : croisee(u0, u1, y0 + 0.12, y1 - 0.38, oc);
        if (k === 'Q') { const p = planB('R', x0, x1), c = o === 'noir' ? rgb(SOMBRE) : ton(o, f.p || BL); for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], y = y0; q4(F.cad, [a[0], y - 0.15, a[1]], [b[0], y - 0.15, b[1]], [b[0], y + 0.9, b[1]], [a[0], y + 0.9, a[1]], c); q4(F.cad, [a[0], y + 0.02, a[1]], [b[0], y + 0.02, b[1]], [x, y + 0.02, 0], [x, y + 0.02, 0], c); } return; }
        dalle(x0, x1, y0 + 0.08, 0.9); if (k === 'k') { grille(x0, x1, y0 + 0.1, 0.87); } else if (k === 'q') balustres(x0, x1, y0 + 0.1, 0.9, TONS[o] ? ton(o) : PC); else V(x0, x1, y0 + 0.08, y0 + 0.98, 0.8, 0.9, ton(o, f.p || BL)); return;
      }
      if (k === 'l') { pan(x0, x1, y0 + 0.1, y1 - 0.16, 0.012, mele(rgb(mur(s).c), [0.12, 0.13, 0.15], 0.45)); croisee(x0 + l * 0.08, x0 + l * 0.62, y0 + 0.14, y1 - 0.5, ''); croisee(x0 + l * 0.7, x1 - l * 0.06, y0 + 0.14, y1 - 0.5, ''); dalle(x0, x1, y0 + 0.08, 0.95); for (const u of [x0, x1 - 0.1]) V(u, u + 0.1, y0 + 0.1, y1 - 0.08, 0, 0.5, PC); if (o === 'verre' || o === 'noir') { pan(x0, x1, y0 + 0.14, y0 + 0.95, 0.93, [1, 1, 1], F.vit); V(x0, x1, y0 + 0.95, y0 + 1.01, 0.89, 0.96, SOMBRE); } else V(x0, x1, y0 + 0.08, y0 + 0.98, 0.86, 0.95, ton(o, f.p || BL)); return; }
      if (k === 'B' || k === 'P' || k === 'R') return avancee(planB(k, x0, x1), y0 + (bas ? 0.25 : 0.05), y1 - 0.05, o, s);
      if (k === 'X') { croisee(x0 + 0.35, x1 - 0.35, y0 + 0.25, y1 - 0.45, '', { n: 3, haut: 0.35 }); for (const u of [x0 + 0.05, x1 - 0.31]) { V(u, u + 0.26, y0 + 0.2, y1 - 0.5, 0, 0.5, PC); V(u - 0.06, u + 0.32, y1 - 0.62, y1 - 0.42, 0, 0.58, PC); } V(x0 - 0.05, x1 + 0.05, y1 - 0.42, y1 - 0.08, 0, 0.62, PC); dalle(x0 - 0.1, x1 + 0.1, y0 + 0.08, 0.75); return balustres(x0 - 0.05, x1 + 0.05, y0 + 0.1, 0.75); }
      if (k === 'y') { V(x - 0.24, x + 0.24, y0, y1, 0, 0.3, PC); for (const d of [-0.12, 0.12]) pan(x + d - 0.02, x + d + 0.02, y0, y1, 0.305, mele(PC, [0, 0, 0], 0.25)); return V(x - 0.32, x + 0.32, y1 - 0.3, y1, 0, 0.42, PC); }
      if (k === 'p') { const c = ton(o, '#3a4a5c'), yh = Math.min(y1 - 0.35, y0 + 2.6); V(x0 - 0.1, x1 + 0.1, y0, yh + 0.1, 0, 0.05, PC); pan(x0, x1, y0 + 0.06, yh - 0.45, 0.06, c); vitre(x0 + 0.05, x1 - 0.05, yh - 0.38, yh, 0.06); vitre(x0 + l * 0.28, x1 - l * 0.28, y0 + 1.05, yh - 0.7, 0.07); return V(x0 - 0.05, x1 + 0.05, y0, y0 + 0.1, 0, 0.3, '#a9a59b'); }
      if (k === 'g' || k === 's') { const c = ton(o, BL), yh = Math.min(y1 - 0.35, y0 + 2.45); V(x0 - 0.1, x1 + 0.1, y0, yh + 0.1, 0, 0.05, PC); pan(x0, x1, y0, yh, 0.055, c); for (let y = y0 + (k === 'g' ? 0.5 : 0.15); y < yh; y += k === 'g' ? 0.5 : 0.16) pan(x0, x1, y, y + 0.022, 0.06, mele(c, [0.05, 0.05, 0.05], 0.3)); return; }
      if (k === 'c') { const c = ton(o, f.m || SOMBRE), yh = Math.min(y1 - (f.n || noms ? 0.95 : 0.4), y0 + 2.7); V(x0, x1, y0, yh + 0.08, 0, 0.05, c); const n = Math.max(1, Math.round(l / 1.5)); for (let i = 0; i < n; i++) { const u = x0 + (l * i) / n, v = x0 + (l * (i + 1)) / n; pan(u + 0.07, v - 0.07, y0 + (i === n >> 1 ? 0.12 : 0.45), yh, 0.06, [1, 1, 1], F.vit); } }
    };
    /** Enseignes au-dessus d'un rez-de-chaussée, le bas en y. */
    const enseignes = (y, z, haut = 0.62) => {
      const l = noms?.length ? noms.map((n, i) => [n, ...((Array.isArray(f.n?.[0]) ? f.n[i % f.n.length] : f.n)?.slice(1, 3) || ['#33475c', '#ffffff']), (100 * i) / noms.length, (100 * (i + 1)) / noms.length]) : !f.n ? [] : Array.isArray(f.n[0]) ? f.n : [f.n];
      for (const [t, fond, encre, a = 0, b = 100] of l) {
        const x0 = -w + (L * a) / 100 + 0.06, x1 = -w + (L * b) / 100 - 0.06; V(x0, x1, y, y + haut, z - 0.12, z, fond); if (!t || !encre) continue;
        const hl = haut * 0.86, lw = Math.min(x1 - x0 - 0.1, Math.max(1.1, t.length * hl * 0.5)), px = Math.max(96, Math.min(768, Math.round(((lw / hl) * 80) / 32) * 32)); pose((x0 + x1) / 2, z + 0.02 + Z, (k) => k.plane(lw, hl, O.sign(t, fond, encre, px, 80), 0, y + haut / 2, 0));
      }
    };
    /** Store banne ; c : couleur, ou [couleur, de %, à %]. */
    const store = (y, c, z = 0.1) => { const [co, u0 = 0, u1 = 100] = [c].flat(), l0 = (L * (u1 - u0)) / 100, d0 = -w + (L * u0) / 100, n = Math.max(2, Math.round(l0 / 0.5)); for (let i = 0; i < n; i++) { const a = d0 + (l0 * i) / n, b = d0 + (l0 * (i + 1)) / n, k = rgb(co); q4(F.cad, [a, y - 0.5, z + 1.1], [b, y - 0.5, z + 1.1], [b, y, z], [a, y, z], i % 2 ? k : mele(k, [1, 1, 1], 0.14)); pan(a, b, y - 0.72, y - 0.5, z + 1.1, k); } };

    // ————— Véranda ou kiosque —————
    if (f.k) {
      const c = rgb(f.b), c2 = f.bas ? rgb(f.bas) : mele(c, [0, 0, 0], 0.25), y1 = Math.min(h - 0.15, 2.65);
      pan(-w, w, 0, h, 0.02, c); const n = Math.max(2, Math.round(L / 1.6)), cx = f.arc ? n >> 1 : -1;
      for (let i = 0; i < n; i++) {
        const a = -w + (L * i) / n + 0.06, b = -w + (L * (i + 1)) / n - 0.06, porte = i === (cx >= 0 ? cx : n >> 1), bas = porte ? 0.1 : f.plein ? 1 : 0.6;
        if (!porte) { pan(a, b, 0.05, bas, 0.05, c2); if (f.plein) for (let y = 0.15; y < bas; y += 0.16) pan(a, b, y, y + 0.015, 0.055, mele(c2, [0, 0, 0], 0.3)); }
        if (f.ferme && !porte) { pan(a, b, bas, y1, 0.05, rgb('#dcdfe0')); for (let y = bas + 0.12; y < y1; y += 0.14) pan(a, b, y, y + 0.015, 0.055, rgb('#aeb3b5')); } else if (f.vitre) pan(a, b, bas, y1, 0.05, rgb(f.vitre)); else pan(a, b, bas, y1, 0.05, [1, 1, 1], F.vit);
      }
      for (let i = 0; i <= n; i++) { const u = -w + (L * i) / n; V(Math.max(-w, u - 0.06), Math.min(w, u + 0.06), 0, h, 0, 0.1, c); }
      V(-w, w, h - 0.12, h + 0.06, 0, 0.16, c);
      if (f.verriere) { const g = mele(c, [1, 1, 1], 0.1); q4(F.vit, [-w, 2.7, 0.25], [w, 2.7, 0.25], [w, h + 0.7, -1.2], [-w, h + 0.7, -1.2], [1, 1, 1]); for (let i = 0; i <= n * 2; i++) { const u = -w + (L * i) / (n * 2); q4(F.cad, [u - 0.03, 2.72, 0.28], [u + 0.03, 2.72, 0.28], [u + 0.03, h + 0.74, -1.18], [u - 0.03, h + 0.74, -1.18], g); } }
      if (f.arc === 1) { const r = Math.min(1.6, L * 0.3), x = -w + (L * (cx + 0.5)) / n, s = f.n, N = noms?.[0] || s[0]; V(x - r, x + r, 0, 2.55, 0.02, 0.75, c); pan(x - r + 0.15, x + r - 0.15, 0.1, 2.45, 0.77, [1, 1, 1], F.vit); poly(arcPts(x, 2.5, r, 0, PI, 16, 0.8), 0.78, rgb(s[1])); anneau(x, 2.5, r, r + 0.12, 0.82, c, 0, PI, 0.8); const lw = r * 1.6; pose(x, 0.8 + Z, (k) => k.plane(lw, 0.42, O.sign(N, s[1], s[2], 384, 80), 0, 2.88, 0)); return; }
      if (f.arc === 2) { const r = Math.min(2.6, L * 0.32), s = f.n; V(-r, r, 0, 2.7, 0.02, 0.6, c); pan(-r + 0.15, r - 0.15, 0.1, 2.55, 0.62, [1, 1, 1], F.vit); poly([[-r - 0.2, 2.7], [r + 0.2, 2.7], [r + 0.2, 3.3], [0, 3.9], [-r - 0.2, 3.3]], 0.63, rgb(s[1])); pose(0, 0.65 + Z, (k) => k.plane(r * 1.7, 0.5, O.sign(noms?.[0] || s[0], s[1], s[2], 512, 80), 0, 3.02, 0)); return; }
      enseignes(Math.max(2.6, h - 0.35), 0.22, 0.78); if (f.store) store(2.62, f.store, 0.12); return;
    }

    // ————— Maison —————
    const seul = !f.e || h < 5, rz = seul ? h : Math.min(f.n || /[gc]\d/.test(f.r) ? 3.4 : 3.1, h * 0.34), R = lire(f.r || 'c84', L), sb = R.fond || f.b;
    if (creux > 0.2) for (const [x, s] of [[-w, -1], [w, 1]]) { const k = rgb(mur(f.b).c); s < 0 ? q4(F.cad, [x, 0, -creux], [x, 0, 0], [x, h, 0], [x, h, -creux], k) : q4(F.cad, [x, 0, 0], [x, 0, -creux], [x, h, -creux], [x, h, 0], k); }
    if (creux > 0.2) q4(F.cad, [-w, h, 0], [w, h, 0], [w, h, -creux], [-w, h, -creux], PC);
    paroi(-w, w, 0, rz, 0.02, sb); if (f.so) V(-w, w, 0, 0.6, 0, 0.05, f.so);
    if (f.avant) V(-w * 0.95, w * 0.3, rz - 0.25, rz, 0, 0.9, f.avant);
    for (const e of R.l) element(e, 0, rz, sb, true);
    if (f.n || noms) enseignes(rz - 0.86, 0.2, 0.7); if (f.store) store(rz - 0.9, f.store, 0.2);
    if (f.d && !f.d[1] && f.d[0]) pose(-w + L * 0.3, 0.08, (k) => k.plane(Math.min(L * 0.5, f.d[0].length * 0.2), 0.3, O.sign(f.d[0], mur(sb).c, '#3b3a36', 256, 48), 0, rz - 0.32, 0));
    V(-w, w, rz - 0.1, rz + 0.08, 0, 0.14, PC);
    if (seul && !rec) { if (h >= 2.6) { V(-w, w, h - 0.18, h + 0.06, -0.15, 0.12, PC); if (f.c === 'terrasse' || f.rec) pan(-w, w, h + 0.05, h + 1.05, 0, [1, 1, 1], F.vit); } return; }

    const bas = rec ? h : rz, H = rec ? rec[1] : h; if (rec) { Z = -rec[0]; V(-w, w, h - 0.02, h + 0.12, rec[0] - 0.25, rec[0] + 0.1, PC); /* garde-corps vitré de la terrasse */ pan(-w, w, h + 0.1, h + 1.05, rec[0], [1, 1, 1], F.vit); V(-w, w, h + 1.03, h + 1.09, rec[0] - 0.04, rec[0] + 0.02, '#d5dadd'); }
    const ne = f.nv || Math.max(1, f.e ? Math.max(Math.round((H - bas - 0.2) / 3), Math.min(f.e.length, Math.floor((H - bas) / 2.35))) : 1), hf = (H - bas - 0.15) / ne;
    for (let i = 0; i < ne; i++) {
      const E = lire(f.e[Math.min(i, f.e.length - 1)], L), y0 = bas + i * hf, y1 = y0 + hf, s = E.fond || f.b;
      paroi(-w, w, y0, i === ne - 1 ? H : y1, 0.02, s);
      if (!E.fond) for (const [u, v, q] of f.pans || []) paroi(-w + (L * u) / 100, -w + (L * v) / 100, y0, i === ne - 1 ? H : y1, 0.024, q);
      if (f.damier && !E.fond) { const k = rgb(f.damier), n = Math.round(L / 0.5); for (let a = 0; a < n; a++) for (let b = 0; b < Math.floor(hf / 0.42); b++) if ((a + b) % 2) pan(-w + (L * a) / n + 0.05, -w + (L * (a + 1)) / n - 0.05, y0 + b * 0.42 + 0.05, y0 + b * 0.42 + 0.34, 0.026, k); }
      if (f.raies) for (let y = y0 + 0.25; y < y1 - 0.2; y += 0.55) pan(-w, w, y, y + 0.2, 0.03, PC);
      if (f.tr) { const k = rgb(f.tr), l = E.l; for (let a = 0; a <= l.length; a++) { const u = a ? l[a - 1].x1 + 0.12 : -w, v = a < l.length ? l[a].x0 - 0.12 : w; if (v - u > 0.12) pan(u + (a ? 0 : 0.1), v - (a < l.length ? 0 : 0.1), y0 + 0.8, y1 - 0.4, 0.028, k); } }
      if (f.bd) V(-w, w, y0 - 0.02, y0 + 0.7, 0, 0.09, mur(f.bd).c);
      if (i) V(-w, w, y0 - 0.06, y0 + 0.06, 0, 0.08, PC);
      for (const e of E.l) element(e, y0, y1, s, false);
      if (f.d?.[1] === i + 1 && f.d[0]) pose(0, 0.12 + Z + (/^[BPR]/.test(f.e[0].replace(/^[^|]*\|/, '')) ? 0.95 : 0), (k) => k.plane(Math.min(L * 0.6, f.d[0].length * 0.2), 0.3, O.sign(f.d[0], mur(f.bow || f.b).c, '#3b3a36', 256, 48), 0, y0 + 0.45, 0));
    }
    if (f.bd2) { V(-w, w, H - 0.75, H - 0.55, 0, 0.06, f.bd2); V(-w, w, bas + 0.1, bas + 0.22, 0, 0.06, f.bd2); }

    // ————— Couronnement —————
    const [c, tc] = (f.c || 'plat').split(/:(.*)/), TC = rgb(tc || '#8a4a38'), CB = rgb(mur(f.b).c), Fm = /^brique/.test(f.b) ? F.mur : F.crep;
    const toit2 = (hw, y0, y1, d, k) => { q4(F.cad, [-hw - 0.25, y0 - 0.15, 0.35], [0, y1 + 0.12, 0.35], [0, y1 + 0.12, -d], [-hw - 0.25, y0 - 0.15, -d], k); q4(F.cad, [0, y1 + 0.12, 0.35], [hw + 0.25, y0 - 0.15, 0.35], [hw + 0.25, y0 - 0.15, -d], [0, y1 + 0.12, -d], k); for (const u of [-1, 1]) { const a = [u * (hw + 0.28), y0 - 0.3], b = [0, y1 + 0.1], p = [a, b, [b[0], b[1] - 0.34], [a[0], a[1] - 0.18]]; q4(F.cad, ...(u < 0 ? [p[3], p[2], p[1], p[0]] : [p[2], p[3], p[0], p[1]]).map((q) => [...q, 0.36]), k); } };
    const lucarne = (x, l, y, hl, k, d = 1.8, z = -0.35) => { V(x - l / 2, x + l / 2, y, y + hl, z - d, z, k); croisee(x - l / 2 + 0.2, x + l / 2 - 0.2, y + 0.25, y + hl - 0.25, '', { z: z + 0.02 }); V(x - l / 2 - 0.12, x + l / 2 + 0.12, y + hl, y + hl + 0.12, z - d, z + 0.15, PC); };
    const corniche = (o = 0.26) => { V(-w, w, H - 0.22, H + 0.1, -0.2, o, PC); for (let i = 0, n = Math.round(L / 0.55); i < n; i++) V(-w + ((i + 0.35) * L) / n, -w + ((i + 0.65) * L) / n, H - 0.4, H - 0.22, 0, o - 0.06, PC); };
    if (c === 'plat') V(-w, w, H - 0.18, H + 0.14, -0.25, 0.14, PC);
    else if (c === 'corniche') corniche();
    else if (c === 'pierre') { corniche(0.4); balustres(-w + 0.1, w - 0.1, H + 0.12, 0.2); }
    else if (c === 'terrasse') { V(-w, w, H - 0.18, H + 0.1, -0.2, 0.12, PC); pan(-w, w, H + 0.1, H + 1.05, 0.05, [1, 1, 1], F.vit); V(-w, w, H + 1.05, H + 1.1, 0.02, 0.09, '#d5dadd'); }
    else if (c === 'attique') { V(-w, w, H - 0.18, H + 0.12, -0.2, 0.14, PC); const a = w * 0.82; V(-a, a, H + 0.05, H + 2.3, -3, -0.9, mele(CB, [0.4, 0.4, 0.42], 0.4)); croisee(-a + 0.2, a - 0.2, H + 0.3, H + 2, '', { z: -0.88 }); V(-a - 0.2, a + 0.2, H + 2.3, H + 2.45, -3, -0.6, PC); grille(-w + 0.05, w - 0.05, H + 0.1, 0.05); }
    else if (c === 'mansarde') { corniche(0.3); const y = H + 2.5; q4(F.cad, [-w, H + 0.08, 0.05], [w, H + 0.08, 0.05], [w, y, -1.1], [-w, y, -1.1], TC); for (const u of [-w, w]) q4(F.cad, [u, H, 0.05], [u, H, -1.1], [u, y, -1.1], [u, y, -1.1], TC); V(-w, w, y - 0.05, y + 0.1, -1.4, -1, PC); const n = Math.max(1, Math.round(L / 3.4)); for (let i = 0; i < n; i++) lucarne(-w + ((i + 0.5) * L) / n, 1.35, H + 0.15, 1.75, rgb(BL), 1.2, -0.02); }
    else if (c === 'lucarnes' || c === 'lucarne') { corniche(); const n = c === 'lucarne' ? 1 : Math.max(1, Math.round(L / 4.5)); for (let i = 0; i < n; i++) lucarne(-w + ((i + 0.5) * L) / n, c === 'lucarne' ? 1.7 : Math.min(2.4, L * 0.55), H + 0.1, 1.8, c === 'lucarne' ? CB : rgb(BL)); if (c === 'lucarne') { poly([[-0.95, H + 2], [0.95, H + 2], [0.5, H + 2.7], [0.2, H + 2.8], [0.2, H + 3.3], [-0.2, H + 3.3], [-0.2, H + 2.8], [-0.5, H + 2.7]], -0.3, PC); q4(F.cad, [-w, H + 0.1, 0], [w, H + 0.1, 0], [w, H + 2, -2], [-w, H + 2, -2], TC); } }
    else if (c === 'tuile') { corniche(0.3); q4(F.cad, [-w - 0.05, H, 0.35], [w + 0.05, H, 0.35], [w + 0.05, H + 1.9, -3], [-w - 0.05, H + 1.9, -3], TC); }
    else if (c === 'belvedere') { corniche(); const r = Math.min(1.35, w * 0.6); balustres(-w + 0.1, w - 0.1, H + 0.1, 0.12); poly(arcPts(0, H + 0.55, r + 0.16, 0, PI, 16), -0.72, PC); { const p = arcPts(0, H + 0.6, r, 0, PI, 14); for (let i = 0; i < 14; i++) q4(F.lit, [...p[i], -0.7], [...p[i + 1], -0.7], [0, H + 0.6, -0.7], [0, H + 0.6, -0.7], [0.4, 0.5, 0]); } for (let i = 0; i < 14; i++) { const p = arcPts(0, H + 0.55, r + 0.16, 0, PI, 14); q4(F.cad, [...p[i], -0.7], [...p[i], -2.6], [...p[i + 1], -2.6], [...p[i + 1], -0.7], rgb('#59636d')); } }
    else if (c === 'cintre' || c === 'galbe') { const k = c === 'cintre' ? 0.32 : 0.62, r = c === 'cintre' ? w : Math.min(w, 2.4), p = arcPts(0, H - 0.05, r, 0, PI, 18, k); poly(p, 0.03, CB, Fm); poly([...p].reverse(), -0.3, CB); anneau(0, H - 0.05, r - 0.18, r + 0.05, 0.12, PC, 0, PI, k); if (c === 'galbe') { corniche(); croisee(-0.55, 0.55, H + 0.15, H + 1.05, '', { z: 0.04 }); } }
    else if (c === 'creneaux') { corniche(); const n = Math.max(3, Math.round(L / 0.9)); for (let i = 0; i < n; i++) if (i % 2 === 0) V(-w + (L * i) / n, -w + (L * (i + 1)) / n, H + 0.1, H + 0.55, -0.25, 0.1, PC); }
    else if (c === 'pagode') { corniche(0.4); const a = Math.min(w * 0.75, 2.4), y = H + 4.4; V(-w, w, H + 0.1, H + 0.6, -0.4, 0.05, PC); V(-a * 0.8, a * 0.8, H + 0.1, H + 1.3, -2.4, 0, CB, Fm); croisee(-a * 0.55, a * 0.55, H + 0.3, H + 1.15, ''); for (const [u, v] of [[[-a, 0.4], [a, 0.4]], [[a, 0.4], [a, -2.8]], [[-a, -2.8], [-a, 0.4]]]) q4(F.cad, [u[0], H + 1.25, u[1]], [v[0], H + 1.25, v[1]], [0, y, -1.2], [0, y, -1.2], TC); }
    else if (c === 'flamand') { corniche(); const l = Math.min(2.5, L * 0.5), y = H + 2; V(-l / 2, l / 2, H, y, -1.6, 0.04, CB, F.cad); croisee(-l * 0.3, l * 0.3, H + 0.4, H + 1.65, '', { z: 0.06 }); poly([[-l * 0.62, y], [l * 0.62, y], [l * 0.42, y + 0.55], [l * 0.28, y + 0.65], [l * 0.24, y + 1.15], [0, y + 1.5], [-l * 0.24, y + 1.15], [-l * 0.28, y + 0.65], [-l * 0.42, y + 0.55]], 0.08, PC); V(-0.1, 0.1, y + 1.45, y + 1.95, -0.05, 0.12, PC); }
    else if (c === 'gradins' || c === 'chantourne') { const g = Math.min(w, 3.6), hg = Math.min(5, g * 1.35), n = 6, k = CB; if (tc) toit2(g * 0.96, H, H + hg * 0.86, 4, TC); for (let i = 0; i < n; i++) { const a = g * (1 - i / n), y0 = H + (hg * i) / n, y1 = H + (hg * (i + 1)) / n; pan(-a, a, y0, y1, 0.04, k, Fm, uvm(-a, a, y0, y1)); V(-a, a, y0, y1, -0.35, 0.035, k); for (const u of [-1, 1]) { const b = g * (1 - (i + 1) / n), [p, q] = [Math.min(u * a, u * b), Math.max(u * a, u * b)]; V(p - 0.05, q + 0.05, y1, y1 + 0.12, -0.4, 0.12, PC); } } croisee(-0.6, 0.6, H + 0.5, H + 1.9, '', { z: 0.06 }); V(-0.16, 0.16, H + hg, H + hg + 0.75, -0.25, 0.1, PC); }
    else if (c === 'pignon' || c === 'colombage' || c === 'pointe') {
      const g = w, hg = c === 'pointe' ? Math.min(1.5, g * 0.5) : Math.min(4.6, Math.max(2, g * 1.15)); poly([[-g, H], [g, H], [0, H + hg]], 0.03, CB, Fm); toit2(g, H, H + hg, c === 'pointe' ? 2 : 4.5, TC); if (c === 'pointe') return;
      if (c === 'colombage') { const k = rgb(tc || '#6e6a58'), b = mele(k, [0.3, 0.28, 0.24], 0.25); for (let i = -3; i <= 3; i++) { const x = (i * g) / 3.6, y = hg * (1 - Math.abs(x) / g) - 0.25; if (y > 0.3) pan(x - 0.06, x + 0.06, H, H + y, 0.05, b); } for (const v of [0.02, 0.36]) pan(-g * (1 - v) * 0.95, g * (1 - v) * 0.95, H + hg * v, H + hg * v + 0.13, 0.05, b); }
      const l = Math.min(1.5, g * 0.8); croisee(-l / 2, l / 2, H + 0.3, H + Math.min(1.7, hg * 0.5), '', { z: 0.05 }); if (c === 'pignon' && L > 3.6) { dalle(-l * 0.8, l * 0.8, H + 0.15, 0.6); for (let i = 0; i < 4; i++) { const a = -l * 0.8 + (l * 1.6 * i) / 4, b = a + l * 0.4; q4(F.cad, [a, H + 0.2, 0.6], [a + 0.08, H + 0.2, 0.6], [b, H + 0.9, 0.6], [b - 0.08, H + 0.9, 0.6], PC); q4(F.cad, [b - 0.08, H + 0.2, 0.6], [b, H + 0.2, 0.6], [a + 0.08, H + 0.9, 0.6], [a, H + 0.9, 0.6], PC); } V(-l * 0.8, l * 0.8, H + 0.88, H + 0.98, 0.52, 0.62, PC); }
    }
    if (f.tourelle) { const x = -w + 0.95, n = 8, r = 0.95, P = (a, y, q = r) => [x + Math.cos(a) * q, y, -1 + Math.sin(a) * q], y0 = H - 0.3, y1 = H + 2.6; for (let i = 0; i < n; i++) { const a = (2 * PI * i) / n, b = (2 * PI * (i + 1)) / n; q4(F.cad, P(b, y0), P(a, y0), P(a, y0 + 1.1), P(b, y0 + 1.1), CB); q4(F.lit, P(b, y0 + 1.1), P(a, y0 + 1.1), P(a, y1), P(b, y1), [0.3, 0.5, 0]); q4(F.cad, P(b, y1, 1.15), P(a, y1, 1.15), [x, y1 + 0.7, -1], [x, y1 + 0.7, -1], rgb('#5f86a8')); } }
  };

  /** Côté vitré d'une véranda : montants, soubassement et bandeau. */
  const cote = (f, { F, at, L, h }) => {
    const c = rgb(f.b), Q = (a, z, u, v, o, Fa, k, uv) => Fa.q(at(a, u, o), at(z, u, o), at(z, v, o), at(a, v, o), k, uv), n = Math.max(1, Math.round(L / 1.8)); Q(0, L, 0, h, 0.01, F.cad, c);
    for (let i = 0; i < n; i++) { const a = (L * i) / n + 0.1, z = (L * (i + 1)) / n - 0.1; if (f.ferme) Q(a, z, 0.3, h - 0.5, 0.03, F.cad, rgb('#dcdfe0')); else Q(a, z, 0.6, h - 0.45, 0.03, F.vit, [1, 1, 1]); }
  };

  /** Front vers la mer d'un bâtiment relevé : angle gauche, direction, largeur et profondeur des décrochements. pts : contour, tourné pour que l'extérieur soit à gauche de a → b dans le repère de la carte. */
  const front = (b, pts) => {
    const v = b.digue.v; let G = null; const l = [];
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.4) continue; const d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], no = [-d[1], d[0]]; if (no[0] * v[0] + no[1] * v[1] < 0.7) continue; l.push({ p, q, L, d, no }); if (!G || L > G.L) G = { L, d, no }; }
    if (!G) return null;
    const o = (p) => p[0] * G.no[0] + p[1] * G.no[1], s = (p) => p[0] * G.d[0] + p[1] * G.d[1], av = Math.max(...l.filter((e) => e.L > 1.4 || e.L === G.L).map((e) => Math.max(o(e.p), o(e.q)))), pr = l.filter((e) => av - Math.min(o(e.p), o(e.q)) < 3.2);
    const s0 = Math.min(...pr.flatMap((e) => [s(e.p), s(e.q)])), s1 = Math.max(...pr.flatMap((e) => [s(e.p), s(e.q)])), z0 = Math.min(...pr.flatMap((e) => [o(e.p), o(e.q)])), O0 = av + 0.03;
    return { d: G.d, no: G.no, L: s1 - s0, creux: O0 - z0, a: [G.d[0] * s0 + G.no[0] * O0, G.d[1] * s0 + G.no[1] * O0], est: (e) => pr.some((r) => r.p === e) };
  };
  return { dessiner, cote, front, teinte, mur };
})();
