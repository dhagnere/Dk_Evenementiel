/*
 * Quartier de la Marine, dessiné d'après photos et relevés : kiosque du parc, Centre Marine et ancienne Porte de la Marine côté parc,
 * Pôle Marine côté bassin. Même repère que monuments3d.js ; edifices.js dit où chacun se pose.
 */
(() => {
  const { X, O, PI, Dessin, matiere, MAT, m, texture, deux, bloc, rideau, lettres } = Monuments3D.outils, { MODELES } = Monuments3D;
  Object.assign(MAT, {
    bordeaux: () => m('#6d1f2a', { ...deux, roughness: 0.55, metalness: 0.1, map: texture('panneaux-bordeaux', 256, 256, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(20,0,5,.35)'; for (let y = 0; y < 4; y++) { g.fillRect(0, y * 64, 256, 3); for (let x = 0; x < 2; x++) g.fillRect(x * 128 + (y % 2) * 64, y * 64, 2, 64); } }, 1) }),
    vertKiosque: () => m('#23473a', { ...deux, roughness: 0.45, metalness: 0.3 }),
    zincVert: () => m('#9db7a8', { ...deux, roughness: 0.6, metalness: 0.15 }),
    tolePale: () => m('#dfe3e2', { ...deux, roughness: 0.5, metalness: 0.2 }),
    pierreJaune: () => m('#c4ad79', { ...deux, roughness: 0.92 }),
    bleuNuit: () => m('#1c2f5a', { ...deux, roughness: 0.6 }),
    acierBleu: () => m('#8794a0', { ...deux, roughness: 0.4, metalness: 0.45 }),
  });
  const arcs = (x, y, w, h, n = 14) => { const p = [[x - w / 2, y], [x + w / 2, y]]; for (let i = 0; i <= n; i++) { const a = (i * PI) / n; p.push([x + (Math.cos(a) * w) / 2, y + h + (Math.sin(a) * w) / 2]); } return p; };
  const lisses = (D, a, b, y, mat, h = 1, n = 3, pas = 1.6) => { const M = matiere(mat), l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / pas)); for (let i = 1; i <= n; i++) D.k.bar([a[0], y + (h * i) / n, a[1]], [b[0], y + (h * i) / n, b[1]], i === n ? 0.04 : 0.02, M, 4); for (let i = 0; i <= k; i++) { const x = a[0] + ((b[0] - a[0]) * i) / k, z = a[1] + ((b[1] - a[1]) * i) / k; D.k.bar([x, y, z], [x, y + h, z], 0.03, M, 4); } };
  /** Sous-repère d'un côté : x de b vers a, z vers l'extérieur quand le contour tourne dans le sens direct vu du dessus. */
  const cote = (D, a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [D.sous(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])), l]; };
  /** Contour décalé de d vers l'intérieur. */
  const retrait = (P, d) => { const s = Math.sign(P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)); return P.map((p, i) => { const a = P[(i - 1 + P.length) % P.length], b = P[(i + 1) % P.length], n = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(-(v[1] - u[1]) / l) * s, ((v[0] - u[0]) / l) * s]; }, u = n(a, p), v = n(p, b), k = d / Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]); return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]; }); };
  const plat = (D, P, y, mat) => { const s = new X.Shape(P.map((p) => new X.Vector2(p[0], -p[1]))); D.k.add(new X.ShapeGeometry(s), matiere(mat), 0, y, 0, -PI / 2); };

  // ————— Kiosque du parc de la Marine (Jules Lecocq, 1885, rebâti vers 1955) —————
  const kiosque = (loin) => {
    const D = new Dessin(), n = 10, r = 5.6, pt = (i, q) => { const a = ((i + 0.5) * 2 * PI) / n; return [Math.sin(a) * q, Math.cos(a) * q]; }, T = (q) => Array.from({ length: n }, (_, i) => pt(i, q));
    bloc(D, T(r), 0, 1.55, 'briqueRouge', 'plinthe'); bloc(D, T(r + 0.12), 0, 0.35, 'socle', 'socle'); bloc(D, T(r + 0.22), 1.5, 1.8, 'pierre', 'plinthe');
    for (let i = 0; i < n; i++) {
      const [x, z] = pt(i, r), a = ((i + 0.5) * 2 * PI) / n, E = D.sous(x, z, a); E.boite('pierre', 0.75, 1.55, 0.35, 0, 0, 0.02);
      const [u, v] = pt(i, r - 0.35); D.k.cyl(0.14, 0.7, MAT.vertKiosque(), u, 2.15, v, 'y', 0.11, 10); D.k.cyl(0.075, 3.2, MAT.vertKiosque(), u, 3.9, v, 'y', 0.065, 10); D.k.cyl(0.08, 0.35, MAT.vertKiosque(), u, 5.4, v, 'y', 0.17, 10);
      const A = pt(i, r - 0.35), B = pt(i + 1, r - 0.35), G = D.sous((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, Math.atan2(A[0] + B[0], A[1] + B[1])), l = Math.hypot(A[0] - B[0], A[1] - B[1]);
      if (i !== 2) { for (const y of [1.95, 2.75]) G.k.box(l, 0.05, 0.05, MAT.vertKiosque(), 0, y, 0); if (!loin) { for (let k = 0; k < 9; k++) G.k.box(0.025, 0.8, 0.025, MAT.vertKiosque(), -l / 2 + (l * (k + 0.5)) / 9, 2.35, 0); for (let k = 0; k < 4; k++) G.k.add(new X.TorusGeometry(0.17, 0.018, 4, 12), MAT.vertKiosque(), -l / 2 + (l * (k + 0.5)) / 4, 2.35, 0.01); } }
      if (!loin) for (const s of [-1, 1]) { let p = null; for (let k = 0; k <= 6; k++) { const t = (k / 6) * (PI / 2), q = [s * (l / 2 - 0.8 * (1 - Math.cos(t))), 5.5 - 0.8 * (1 - Math.sin(t)), 0]; if (p) G.k.bar(p, q, 0.025, MAT.vertKiosque(), 4); p = q; } }
      if (!loin && i % 3 === 1) G.boite('ombre', 0.5, 0.3, 0.06, 0, 0.75, r * 0.04 + 0.13);
    }
    { const q = 8.1, H = 5.6; plat(D, T(q), H, 'creme'); for (let i = 0; i < n; i++) { const a = pt(i, q), b = pt(i + 1, q), c = [0, H + 1.5, 0]; D.face('vertKiosque', [a[0], H, a[1]], [b[0], H, b[1]], [b[0], H + 0.28, b[1]], [a[0], H + 0.28, a[1]]); D.face('zincVert', [a[0], H + 0.28, a[1]], [b[0], H + 0.28, b[1]], c, c); if (!loin) for (let k = 0; k <= 5; k++) { const t = k / 5; D.k.bar([a[0] + (b[0] - a[0]) * t, H + 0.31, a[1] + (b[1] - a[1]) * t], [0, H + 1.53, 0], 0.03, MAT.zincVert(), 3); } } D.k.cyl(0.35, 0.5, MAT.vertKiosque(), 0, H + 1.7, 0, 'y', 0.15, 10); D.k.add(new X.SphereGeometry(0.2, 10, 8), MAT.vertKiosque(), 0, H + 2.05, 0); }
    // Escalier de pierre à joues pleines
    { const A = pt(2, r), B = pt(3, r), E = D.sous((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, Math.atan2(A[0] + B[0], A[1] + B[1])); for (let i = 0; i < 9; i++) E.boite('pierre', 2, 1.8 - i * 0.2, 0.34, 0, 0, 0.2 + i * 0.32); for (const s of [-1.12, 1.12]) for (let i = 0; i < 7; i++) { const t = i / 6, h = 2.1 * (1 - t) + 0.35; E.boite('socle', 0.26, h, 0.5, s * (1 + t * t * 0.35), 0, 0.2 + i * 0.44); } }
    return O.fusion(D.fin());
  };

  // ————— Centre Marine (Atelier de l'Île, 2001) et Porte de la Marine —————
  /** Axes de la carte : x vers l'est, z vers le sud. p(e, n) : mètres depuis 656 000, 7 104 000. */
  const centre = (loin) => {
    const D = new Dessin(), p = (e, n) => [e - 30, 470 - n], H = 9;
    /** Mur de boutiques : vitrines sombres, étage de brique entre bandes et pilastres de béton blanc. */
    const mur = (a, b, { h = H, vitrines = true, pas = 5.2 } = {}) => {
      const [E, l] = cote(D, a, b); if (l < 0.6) return; const n = Math.max(1, Math.round(l / pas)), w = l / n;
      E.mur('briqueRouge', [0, 0], [l, 0], 0, h); E.boite('blanc', l, 0.6, 0.35, l / 2, 3.7, 0.06); E.boite('blanc', l + 0.2, 0.7, 0.5, l / 2, h - 0.6, 0.08); if (h > 8 && !loin) E.boite('blanc', l, 0.22, 0.24, l / 2, 6.1, 0.05);
      for (let i = 0; i <= n; i++) E.boite('blanc', 0.45, h, 0.4, i * w, 0, 0.05);
      for (let i = 0; i < n; i++) { const x = (i + 0.5) * w; if (vitrines) { E.boite('vitrage', w - 0.6, 3.1, 0.14, x, 0, 0.03); E.boite('noir', w - 0.5, 0.55, 0.3, x, 3.05, 0.1); if (!loin) for (const u of [-0.25, 0, 0.25]) E.boite('noir', 0.08, 3.1, 0.2, x + u * w, 0, 0.05); } for (const u of [-w / 2 + 0.6, w / 2 - 0.6]) E.boite('verre', 0.5, h - 5.4, 0.14, x + u, 4.5, 0.03); }
    };
    const aile = (P, sauf = [], opt = {}) => { P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if (sauf.includes(i)) { const [E, l] = cote(D, a, b); E.mur('blanc', [0, 0], [l, 0], 0, opt.h || H); } else mur(a, b, opt); }); plat(D, P, (opt.h || H) - 0.25, 'plinthe'); };
    // Contours parcourus pour que la façade regarde dehors
    const sud = [p(23.5, 461), p(26, 431), p(67.1, 435.2), p(72.2, 432.6), p(94.7, 455.4), p(93.1, 458), p(92, 464), p(23.4, 464)], nord = [p(92.5, 482), p(93, 487.4), p(69.8, 511.8), p(23.7, 510.6), p(23.2, 482)];
    aile(sud, [6]); aile(nord, [4]);
    // Parking à étage : brique côté parc, toit-terrasse où l'on se gare
    { const h = 6.6, P = [p(23.6, 510.4), p(15.6, 510.4), p(15.3, 522.7), p(11.3, 528.6), p(9.4, 532.4), p(-46.5, 542.8), p(-90.9, 551.2), p(-95.2, 529.7), p(-89.2, 520.1), p(-71.6, 513.3), p(-4.4, 487.5), p(-3.5, 490.2), p(16.3, 485.9), p(23.2, 484.5)];
      P.slice(0, -1).forEach((a, i) => mur(a, P[i + 1], { h: h + 1, vitrines: i > 8 })); plat(D, P, h, '#6f7071'); plat(D, P, h - 0.05, 'plinthe');
      if (!loin) { const u = [0.934, 0.358]; for (let r = 0; r < 3; r++) for (let i = 0; i < 24; i++) { const s = 4 + i * 2.6, v = 6 + r * 11, e = -71 + u[0] * s + u[1] * v, n = 513 - u[1] * s + u[0] * v, [x, z] = p(e, n); if (e > 12 || (i * 7 + r * 5) % 11 < 4) continue; const E = D.sous(x, z, 0.366 + PI / 2, h), c = ['#c9cbcc', '#2c2f33', '#7a8087', '#8b2a2a', '#23415f', '#e8e8e4'][(i * 5 + r * 3) % 6]; E.k.box(4.1, 0.62, 1.7, m(c, { roughness: 0.35, metalness: 0.4 }), 0, 0.62, 0); E.k.box(2.1, 0.5, 1.5, MAT.verre(), -0.2, 1.15, 0); } }
      { const [x, z] = p(-52, 512), E = D.sous(x, z, 0); bloc(E, [[-4, -3], [4, -3], [4, 3], [-4, 3]], h, h + 3, 'vitrage', 'blanc'); } }
    // Grande halle : verre sous un toit pâle à deux pans, débordant, qui monte vers le parc
    { const e0 = 17.5, e1 = 78, n0 = 451, n1 = 491, nm = 471, y = (e) => 14.4 - ((e - e0) / (e1 - e0)) * 3.6, t = (e, n, d = 0) => { const [x, z] = p(e, n); return [x, y(e) + (n === nm ? 1.5 : 0) + d, z]; };
      for (const [a, b] of [[n0, nm], [n1, nm]]) for (const d of [0, 0.45]) { D.face('tolePale', t(e0, a, d), t(e1, a, d), t(e1, b, d), t(e0, b, d)); } for (const n of [n0, n1]) D.face('blanc', t(e0, n), t(e1, n), t(e1, n, 0.45), t(e0, n, 0.45)); for (const e of [e0, e1]) for (const n of [n0, n1]) D.face('blanc', t(e, n), t(e, nm), t(e, nm, 0.45), t(e, n, 0.45));
      { const v = (e, n) => { const k = 1 - Math.abs(n - nm) / 20, [x, z] = p(e, n); return [x, y(e) + 1.5 * k + 0.55, z]; }; for (const s of [-1, 1]) D.face('verriere', v(e0 + 3, nm + s * 2.4), v(e1 - 6, nm + s * 2.4), v(e1 - 6, nm), v(e0 + 3, nm)); if (!loin) for (let e = e0 + 3; e < e1 - 6; e += 2.4) for (const s of [-1, 1]) D.k.bar(v(e, nm + s * 2.4), v(e, nm), 0.06, MAT.blanc(), 4); }
      // Pignon de verre vers le parc
      { const e = 23, a = p(e, 464), b = p(e, 482); rideau(D, p(e, 484.5), p(e, 461), 0, y(e) + 0.1, 2.35, 5, loin, 'vitrage', 'blanc'); const [x] = a, h = y(e); D.face('vitrage', [x, h, a[1]], [x, h, b[1]], [x, h + 1.4, p(e, nm)[1]], [x, h + 1.4, p(e, nm)[1]]); }
      rideau(D, p(74, 464), p(74, 482), 4.6, y(74) + 0.9, 2.2, 3, loin, 'vitrage', 'blanc'); for (const [n, s] of [[464, 1], [482, -1]]) rideau(D, p(24, n), p(74, n), H, 11.6, 3.1, 1, loin, 'vitrage', 'blanc');
      { const [x, z] = p(74.2, 473), E = D.sous(x, z, PI / 2); lettres(E, 'centremarine', 13, 2, 0, 9.4, 0.4, '#f4f4f6'); } }
    // Entrée de la place Bollaert, sous son petit pignon noir et blanc
    { bloc(D, [p(74, 464), p(92, 464), p(92, 482), p(74, 482)], 0, 4.4, 'grisSombre', 'plinthe'); const [x, z] = p(92.1, 473), E = D.sous(x, z, PI / 2); rideau(E, [-9, 0.05], [9, 0.05], 0, 3.6, 1.8, 1, loin, 'vitrage', 'noir'); E.boite('noir', 18.2, 0.9, 0.5, 0, 3.6, 0.2); E.plaque('blanc', [[-4.2, 4.4], [4.2, 4.4], [0, 6.6]], 0.5); E.plaque('vitrage', [[-3.2, 4.6], [3.2, 4.6], [0, 6.2]], 0.55); for (const s of [-1, 1]) E.face('noir', [s * 4.6, 4.3, 1.4], [0, 6.9, 1.4], [0, 6.9, -6], [s * 4.6, 4.3, -6]); lettres(E, 'CENTRE MARINE', 5.4, 0.62, 0, 4.02, 0.5, '#f4f4f0');
      // Angles arrondis, bandeaux blancs et verre
      for (const [e, n] of [[90.4, 486], [92, 457.5]]) { const [u, v] = p(e, n), F = D.sous(u, v), r = 4.4; for (const [y0, y1] of [[0, 3.4], [4.6, 7.9]]) F.k.add(new X.CylinderGeometry(r, r, y1 - y0, 28, 1, true), MAT.vitrage(), 0, (y0 + y1) / 2, 0); for (const [c, h] of [[4, 1.2], [8.7, 1.6]]) F.k.cyl(r + 0.2, h, MAT.blanc(), 0, c, 0, 'y', r + 0.2, 28); if (!loin) for (let i = 0; i < 20; i++) { const a = (i * PI) / 10; for (const [y0, y1] of [[0, 3.4], [4.6, 7.9]]) F.k.box(0.09, y1 - y0, 0.14, MAT.blanc(), Math.sin(a) * r, (y0 + y1) / 2, Math.cos(a) * r, a); } } }
    // Porte de la Marine : arche de pierre jaune remontée devant la halle
    { const [x, z] = p(17, 471), E = D.sous(x, z, -PI / 2), e = 1.7; const c = [[-5, 0], [5, 0], [5, 6.2], [0, 8.6], [-5, 6.2]], trou = arcs(0, 0, 3.6, 3.2); for (const s of [e, -e]) E.plaque('pierreJaune', c, s, [trou]); for (const s of [-5, 5]) E.mur('pierreJaune', [s, e], [s, -e], 0, 6.2); trou.forEach((a, i) => { const b = trou[(i + 1) % trou.length]; if (i) E.face('pierreJaune', [a[0], a[1], e], [b[0], b[1], e], [b[0], b[1], -e], [a[0], a[1], -e]); });
      for (const s of [-1, 1]) { E.face('ardoise', [s * 5.4, 6.05, e + 0.3], [0, 8.85, e + 0.3], [0, 8.85, -e - 0.3], [s * 5.4, 6.05, -e - 0.3]); for (const f of [e, -e]) { for (const u of [3.05, 4.55]) E.boite('pierreJaune', 0.6, 5.3, 0.3, s * u, 0, f + Math.sign(f) * 0.1); E.k.bar([s * 5.2, 6.15, f + Math.sign(f) * 0.12], [0, 8.65, f + Math.sign(f) * 0.12], 0.17, MAT.pierre(), 4); } } for (const f of [e, -e]) { E.boite('pierre', 10.4, 0.45, 0.45, 0, 5.5, f + Math.sign(f) * 0.12); E.boite('pierre', 0.6, 0.9, 0.4, 0, 4.7, f + Math.sign(f) * 0.12); if (!loin) { E.boite('pierre', 1.7, 1, 0.2, 0, 6.4, f + Math.sign(f) * 0.05); } } E.arc('pierre', 0, 3.2, 1.8, 2.25, 0.25, e, 18); E.arc('pierre', 0, 3.2, 1.8, 2.25, 0.25, -e - 0.25, 18); }
    return O.fusion(D.fin());
  };

  // ————— Pôle Marine (Reichen et Robert, 1999) —————
  /** « Paquebot » bordeaux posé sur une galerie blanche. z vers le parc de stationnement, au sud ; le bassin est derrière. */
  const pole = (loin) => {
    const D = new Dessin(), P = [[-90.1, 6.5], [-90.2, -34], [-88.9, -40.8], [-85.5, -46.3], [-78.6, -51.2], [-71.5, -52.7], [34.6, -52.7], [39.4, -50.6], [42.2, -40], [50.1, 2.9], [49.4, 9.4], [46.2, 14.8], [40, 19.2], [33, 20.6], [26, 19.4], [20.5, 15.8], [17.4, 14.4], [-69.2, 14.4], [-69.2, 6.6]];
    const y0 = 4.2, y1 = 7.6, H = 14, I = retrait(P, 3.2), N = P.length;
    plat(D, P, y0, 'blanc'); plat(D, P, y1, 'blanc'); plat(D, retrait(P, 0.6), H - 0.7, 'plinthe');
    P.forEach((a, i) => {
      const b = P[(i + 1) % N], [E, l] = cote(D, b, a), sud = i === 16; // vu du dehors, le contour se lit de b vers a
      E.mur('blanc', [0, 0], [l, 0], 0, y0); E.boite('bleuNuit', l + 0.05, 0.75, 0.12, l / 2, 0, 0.02); E.boite('blanc', l + 0.1, 0.35, 0.3, l / 2, y0 - 0.2, 0.08);
      E.mur('bordeaux', [0, 0], [l, 0], y1 + 0.5, H); E.boite('blanc', l + 0.1, 0.55, 0.22, l / 2, y1 - 0.02, 0.05); E.boite('blanc', l + 0.1, 0.22, 0.3, l / 2, H - 0.1, 0.05);
      const n = Math.max(1, Math.round(l / 6)); for (let k = 0; k < n; k++) { const x = (l * k) / n; E.k.cyl(0.24, y1 - y0, MAT.blanc(), x, (y0 + y1) / 2, -0.4, 'y', 0.24, 12); if (!loin && !sud) { E.k.add(new X.TorusGeometry(0.56, 0.1, 6, 20), MAT.blanc(), x + l / n / 2, 2.4, 0.06); E.k.add(new X.CircleGeometry(0.52, 20), MAT.verre(), x + l / n / 2, 2.4, 0.05); } }
      if (l > 1) lisses(D, a, b, y0 + 0.1, 'blanc', 1.05, 4, 2.4);
    });
    I.forEach((a, i) => { const b = I[(i + 1) % N]; D.mur('vitrage', a, b, y0, y1); if (loin) return; const [E, l] = cote(D, a, b), n = Math.round(l / 2.4); for (let k = 0; k <= n; k++) E.boite('blanc', 0.1, y1 - y0, 0.16, (l * k) / Math.max(1, n), y0, 0); });
    // Sud : enseigne, vitrines, trois avant-corps d'entrée
    { const E = D.sous(0, 14.4); lettres(E, 'PÔLE MARINE', 19, 3, -26, 11, 0.12, '#3b7fd0'); for (let i = 0; i < 9; i++) { const x = -53 + i * 7.6; if ((x > -36 && x < -16) || x > 5) continue; E.boite('verre', 5.8, 2.7, 0.14, x, 0, 0.05); E.boite(['bleu', 'rouge', 'jauneCasino', 'vertMenuiserie'][i % 4], 5.8, 0.75, 0.3, x, 2.9, 0.12); }
      for (const [a, b, z] of [[-69.1, -59.9, 18.8], [-34.2, -18.2, 17.1], [7.6, 16.8, 18.7]]) { bloc(D, [[a, z], [b, z], [b, 14.3], [a, 14.3]], 0, 7.4, 'blanc', 'plinthe'); rideau(D, [a + 0.6, z + 0.05], [b - 0.6, z + 0.05], 0, 5.4, 1.6, 2, loin, 'vitrage', 'acierBleu'); D.boite('blanc', b - a + 1.4, 0.3, 2.6, (a + b) / 2, 3.3, z + 1.1); } lettres(D.sous(0, 17.1), 'CINÉMA', 7, 1.4, -26.2, 6.4, 0.16, '#1c67c2'); }
    // Nord : deux pavillons de verre en biais sur le quai, terrasses au-dessus, entrée centrale
    const pavillon = (Q, faces, ens) => { bloc(D, Q, 0, 4.3, 'blanc', 'plinthe'); for (const i of faces) { const V = retrait(Q, -0.08), a = V[i], b = V[(i + 1) % Q.length]; rideau(D, a, b, 0.25, 3.7, 2, 1, loin, 'vitrage', 'grisSombre'); const [E, l] = cote(D, a, b); E.boite('blanc', l + 0.3, 1, 0.4, l / 2, 4, 0.1); lisses(D, a, b, 5, 'blanc', 0.7, 2, 2.4); if (ens && i === faces[0]) lettres(E, ens, Math.min(l - 4, ens.length * 0.8), 1, l / 2, 4.5, 0.34, '#1c2f5a'); }
      const R = retrait(Q, 5); bloc(D, R, 4.3, 8.4, 'vitrage', 'blanc'); if (!loin) R.forEach((a, i) => { const b = R[(i + 1) % R.length], [E, l] = cote(D, a, b), n = Math.max(1, Math.round(l / 2.4)); for (let k = 0; k <= n; k++) E.boite('acierBleu', 0.12, 4.1, 0.2, (l * k) / n, 4.3, 0); E.boite('blanc', l + 0.4, 0.4, 0.6, l / 2, 8.2, 0.1); }); };
    pavillon([[34.1, -60], [27.9, -98.4], [-15.6, -79.1], [-15.5, -52.8], [34, -52.8]], [1, 0, 2], 'BRASSERIE'); pavillon([[-37, -69.7], [-67.9, -56], [-67.9, -52.8], [-36.9, -52.8]], [0, 3]);
    { bloc(D, [[-18.4, -55.2], [-34.2, -55.3], [-34.2, -52.6], [-18.4, -52.6]], 0, 10.5, 'blanc', 'blanc'); const E = D.sous(-26.3, -55.3, PI); rideau(E, [-7.6, 0.05], [7.6, 0.05], 0, 10, 1.9, 5, loin, 'vitrage', 'acierBleu'); lettres(E, 'CINÉMA', 8, 1.7, 0, 8.2, 0.3, '#f4f4f0'); for (const s of [-1, 1]) { const F = D.sous(-26.3 + s * 6, -58, 0); for (let i = 0; i < 14; i++) F.boite('acierBleu', 1.6, 0.08, 0.34, 0, 0.3 + i * 0.3, -6 + i * 0.36); for (const u of [-0.85, 0.85]) F.k.bar([u, 1.2, -6.1], [u, 5.4, -0.9], 0.04, MAT.acierBleu(), 4); } }
    // Portique du quai et ses réflecteurs, stèles de pierre brute
    { const [E, l] = cote(D, [-70, -63.5], [32, -108.6]); const n = Math.round(l / 8); for (let i = 0; i <= n; i++) { const x = (l * i) / n; for (const z of [0, 1.6]) E.k.cyl(0.13, 9.6, MAT.acierBleu(), x, 4.8, z, 'y', 0.13, 8); E.k.bar([x, 9.5, 1.6], [x, 9.8, -3], 0.09, MAT.acierBleu(), 5); if (i < n && !loin) E.k.bar([x, 9.5, 0], [x + l / n, 8.4, 0], 0.03, MAT.acierBleu(), 4); } for (const [y, z] of [[9.5, 0], [9.5, 1.6], [9.75, -3]]) E.k.bar([0, y, z], [l, y, z], 0.1, MAT.acierBleu(), 5); const q = loin ? 14 : 28; for (let i = 0; i < q; i++) E.k.box((l / q) * 0.78, 0.05, 1.5, MAT.blanc(), (l * (i + 0.5)) / q, 9.1, -2.2, 0, 0.55);
      for (let i = 0; i < 9; i++) for (const s of [-0.75, 0.75]) { const o = E.k.box(0.95, 3.6 + ((i * 7 + (s > 0 ? 3 : 0)) % 5) * 0.16, 0.55, MAT.betonBrut(), 5 + i * 12 + s, 1.8, -6.5, (i % 3) * 0.05); o.material = m('#8b8a85', { roughness: 0.98 }); } }
    return O.fusion(D.fin());
  };

  Object.assign(MODELES, { 'kiosque-marine': kiosque, 'centre-marine': centre, 'pole-marine': pole });
})();
