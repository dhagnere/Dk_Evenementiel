/*
 * Front de mer : poste de secours des Alliés (agence Tandem+, 2021) et sa terrasse, escalier et murs du stationnement haut des îlots bleus,
 * passage Devienne. Emprises et hauteurs lues sur la vue aérienne et le LiDAR, aspect d'après photos (Panoramax, mai 2025).
 * Repère : x le long de la digue vers l'est, z vers la ville, mètres ; les points au sol se donnent en Lambert 93.
 */
(() => {
  const { X, O, PI, Dessin, matiere, MAT, m, texture, deux, bloc, lettres } = Monuments3D.outils, { STATUES } = Monuments3D;
  const toile = (n, w, h, f, o = {}) => m('#ffffff', { ...deux, roughness: 0.75, map: texture(n, w, h, f), ...o });
  Object.assign(MAT, {
    betonClair: () => m('#cbc6ba', { ...deux, roughness: 0.92 }),
    betonMarche: () => m('#c4c0b5', { ...deux, roughness: 0.92 }), verreTurquoise: () => toile('verre-marsouin', 256, 64, (g) => { for (let i = 0; i < 32; i++) { g.fillStyle = ['#7cc3c6', '#8fd0d1', '#69b1b6', '#a3dbda'][i % 4]; g.fillRect(i * 8, 0, 8, 64); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(i * 8, 0, 1, 64); } }, { roughness: 0.2, metalness: 0.2 }),
    acierGris: () => m('#5d6468', { roughness: 0.45, metalness: 0.5 }), vitreAllies: () => m('#8fb0ba', { ...deux, roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0.55 }), boisBanc: () => m('#6d4230', { roughness: 0.85 }),
    graminee: () => m('#a8a662', { roughness: 1 }), arbuste: () => m('#6f8150', { roughness: 1 }), plafondClair: () => m('#e9e7e0', { ...deux, roughness: 0.8, emi: '#fff2d8', emissiveIntensity: 0.35 }),
  });
  /** Du Lambert 93 au repère du modèle. */
  const repere = (X0, Y0, ry) => (x, y) => { const a = x - X0, b = Y0 - y, c = Math.cos(ry), s = Math.sin(ry); return [a * c - b * s, a * s + b * c]; };
  /** Hauteur du sol sous un point du modèle, comptée depuis son origine. */
  const solDe = (p) => { const c = Math.cos(p.ry), s = Math.sin(p.ry), z0 = window.Relief ? Relief.alt(p.x, p.y) : 0; return (x, z) => (window.Relief ? Relief.alt(p.x + x * c + z * s, p.y - x * s + z * c) - z0 : 0); };
  const long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), tour = (a, b) => Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  /** Mur d'une épaisseur e entre deux points : pied et tête à des hauteurs données. */
  const muret = (D, a, b, e, y0, y1, mat = 'betonClair') => { const l = long(a, b), E = D.sous((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, tour(a, b)); for (const z of [-e / 2, e / 2]) E.mur(mat, [-l / 2, z], [l / 2, z], y0, y1); for (const x of [-l / 2, l / 2]) E.mur(mat, [x, -e / 2], [x, e / 2], y0, y1); E.boite('betonMarche', l + 0.04, 0.05, e + 0.04, 0, y1, 0); };
  /** Muret qui suit la pente du sol, h mètres au-dessus. */
const rampant = (D, sol, a, b, e, h, mat = 'betonClair') => {
    const n = Math.max(1, Math.round(long(a, b) / 1.4)), l = long(a, b), v = [(-(b[1] - a[1]) / l) * (e / 2), ((b[0] - a[0]) / l) * (e / 2)], P = Array.from({ length: n + 1 }, (_, i) => { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; return [x, z, sol(x, z)]; }), q = ([x, z], s, y) => [x + v[0] * s, y, z + v[1] * s];
    for (let i = 0; i < n; i++) { const A = P[i], B = P[i + 1], y = A[2] + h, w = B[2] + h; for (const s of [-1, 1]) D.face(mat, q(A, s, A[2] - 0.8), q(B, s, B[2] - 0.8), q(B, s, w), q(A, s, y)); D.face('betonMarche', q(A, -1, y), q(B, -1, w), q(B, 1, w), q(A, 1, y)); }
    for (const A of [P[0], P[n]]) D.face(mat, q(A, -1, A[2] - 0.8), q(A, 1, A[2] - 0.8), q(A, 1, A[2] + h), q(A, -1, A[2] + h));
  };
  /** Volée de marches : part de [x, z] au niveau y0 et monte vers +z ; n marches de pas p et de hauteur c. */
  const volee = (D, x, z, w, y0, n, p, c, bas = y0 - 0.6) => { for (let i = 0; i < n; i++) D.boite('betonMarche', w, y0 + c * (i + 1) - bas, p * (n - i), x, bas, z + (p * (n + i)) / 2); };
  const rampe = (D, a, b, h = 0.95, n = 2) => { for (let k = 0; k < n; k++) D.k.bar([a[0], a[1] + h - k * 0.42, a[2]], [b[0], b[1] + h - k * 0.42, b[2]], 0.024, MAT.acierGris(), 5); const c = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.5)); for (let i = 0; i <= c; i++) { const t = i / c, u = a.map((v, j) => v + (b[j] - v) * t); D.k.bar(u, [u[0], u[1] + h, u[2]], 0.024, MAT.acierGris(), 5); } };
  const dans = (x, y, l) => { let k = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < ((l[j][0] - l[i][0]) * (y - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) k = !k; return k; };
  /** Oyats et arbustes du littoral, semés dans un contour. */
  const planter = (D, sol, l, pas = 0.9) => { const xs = l.map((q) => q[0]), zs = l.map((q) => q[1]); let n = 0; for (let x = Math.min(...xs) + 0.4; x < Math.max(...xs); x += pas) for (let z = Math.min(...zs) + 0.4; z < Math.max(...zs); z += pas) { n++; const u = x + Math.sin(n * 12.9) * 0.3, v = z + Math.cos(n * 7.7) * 0.3; if (!dans(u, v, l)) continue; const y = sol(u, v), r = 0.25 + ((n * 13) % 7) * 0.04; if (n % 3) for (let i = 0; i < 6; i++) D.k.bar([u, y - 0.05, v], [u + Math.cos(i * 1.05) * 0.38, y + 0.55 + r, v + Math.sin(i * 1.05) * 0.38], 0.022, MAT.graminee(), 4); else { const q = D.k.add(new X.SphereGeometry(r + 0.12, 7, 5), MAT.arbuste(), u, y + r * 0.7, v); q.scale.y = 0.85; } } };

  // ————— Poste de secours des Alliés : salle de plain-pied sur la plage, gradins, terrasse et vigie turquoise —————
  STATUES['poste-marsouin'] = (p) => {
    const D = new Dessin(), sol = solDe(p), L = repere(656645, 7106083.3, p.ry), T = 3.6, Q = 0.8; // T : terrasse haute ; Q : niveau de la promenade ; 0 : plage au pied du poste
    // Salle vitrée vers la plage, retournée à l'est
    const x0 = -7.6, x1 = 6.2, xg = -1.6, z0 = -4.4, z1 = 4.2;
    bloc(D, [[xg, z0 + 1.1], [x1 - 0.9, z0 + 1.1], [x1 - 0.9, z1], [xg, z1]], -0.6, T - 0.35, 'betonClair', 'betonMarche');
    { const E = D.sous(0, z0 + 1.08, PI); E.boite('verre', 6.4, 2.6, 0.06, -1.7, 0.25, 0.02); for (let i = 0; i <= 5; i++) E.boite('blanc', 0.09, 2.6, 0.14, -4.9 + i * 1.28, 0.25, 0.04); E.boite('blanc', 6.5, 0.12, 0.16, -1.7, 2.82, 0.04); E.boite('blanc', 0.95, 2.15, 0.1, -4.3, 0.2, 0.06); }
    { const E = D.sous(x1 - 0.88, 0, PI / 2); E.boite('verre', 3, 1.5, 0.06, 0.9, 1.25, 0.02); for (const x of [-0.6, 0.9, 2.4]) E.boite('blanc', 0.08, 1.5, 0.12, x, 1.25, 0.04); E.boite('acierGris', 1, 2.1, 0.08, -2.4, 0.1, 0.03); }
    // Dalle haute, portée devant par de fins poteaux
    D.boite('betonClair', x1 - xg, 0.4, z1 - z0, (x0 + x1) / 2 + (xg - x0) / 2, T - 0.4, (z0 + z1) / 2); for (const x of [xg + 0.4, 1.2, 3.6, x1 - 0.3]) D.k.cyl(0.07, T - 0.3, MAT.blanc(), x, (T - 0.4) / 2 - 0.1, z0 + 0.25, 'y', 0.07, 8);
    // Gradins : ils montent de la promenade vers l'est, entre deux joues de béton
    { const n = 8, g = (xg - x0) / n, c = (T - Q) / (n + 1); for (let i = 0; i < n; i++) D.boite(i % 2 ? 'betonMarche' : 'betonClair', g, Q + c * (i + 1) + 0.8, z1 - z0 - 0.5, x0 + g * (i + 0.5), -0.8, (z0 + z1) / 2);
      for (const z of [z0 + 0.1, z1 - 0.1]) { D.face('betonClair', [x0 - 0.2, -0.8, z], [xg, -0.8, z], [xg, T + 0.55, z], [x0 - 0.2, Q + 0.5, z]); const q = z + (z > 0 ? -0.22 : 0.22); D.face('betonClair', [x0 - 0.2, -0.8, q], [xg, -0.8, q], [xg, T + 0.55, q], [x0 - 0.2, Q + 0.5, q]); D.face('betonMarche', [x0 - 0.2, Q + 0.5, z], [xg, T + 0.55, z], [xg, T + 0.55, q], [x0 - 0.2, Q + 0.5, q]); D.face('betonClair', [x0 - 0.2, -0.8, z], [x0 - 0.2, Q + 0.5, z], [x0 - 0.2, Q + 0.5, q], [x0 - 0.2, -0.8, q]); } }
    // Garde-corps de la terrasse
    for (const [a, b] of [[[xg, z0 + 0.1], [x1 - 0.1, z0 + 0.1]], [[x1 - 0.1, z0 + 0.1], [x1 - 0.1, z1 - 0.1]], [[x1 - 0.1, z1 - 0.1], [xg, z1 - 0.1]]]) rampe(D, [a[0], T, a[1]], [b[0], T, b[1]], 1.05, 3);
    // Vigie : caisse de verre cannelé cerclée de blanc, sur des jambes d'acier en V, 9,60 m au-dessus du sable
    { const cx = 3.3, cz = 0.2, l = 4.7, d = 4.7, y0 = 6.5, y1 = 9.6, W = MAT.acierGris();
      for (const s of [-1, 1]) for (const u of [-1, 1]) { D.k.bar([cx + s * 0.55, T, cz + u * 0.75], [cx + s * (l / 2 - 0.25), y0, cz + u * (d / 2 - 0.25)], 0.085, W, 8); D.k.bar([cx + s * 0.55, T, cz + u * 0.75], [cx - s * 0.3, y0, cz + u * (d / 2 - 0.25)], 0.06, W, 8); }
      D.boite('blanc', l + 0.1, 0.32, d + 0.1, cx, y0, cz); D.boite('blanc', l + 0.2, 0.34, d + 0.2, cx, y1 - 0.34, cz); D.boite('verreTurquoise', l - 0.5, 0.06, d - 0.5, cx, y1, cz);
      for (let i = 0; i < 4; i++) { const E = D.sous(cx + Math.sin((i * PI) / 2) * (l / 2 - 0.02), cz + Math.cos((i * PI) / 2) * (d / 2 - 0.02), (i * PI) / 2); E.boite('verreTurquoise', l - 0.06, 0.85, 0.06, 0, y0 + 0.32, 0); E.boite(i === 3 ? 'verreTurquoise' : 'verre', l - 0.1, 1.6, 0.05, 0, y0 + 1.17, 0); for (let k = -2; k <= 2; k++) E.boite('blanc', k % 2 ? 0.07 : 0.12, 2.46, 0.1, k * (l / 4 - 0.03), y0 + 0.32, 0.01); }
      for (let i = 0; i < 9; i++) D.boite('acierGris', 0.8, 0.05, 0.26, cx - 2.7, T + 0.25 + i * 0.32, cz + 2.2 - i * 0.4); // échelle de meunier
      D.k.cyl(0.05, 4.2, MAT.metal(), x1 - 0.5, T + 2.1, z0 + 0.5, 'y', 0.04, 6); D.boite('#2f8f4a', 1.1, 0.75, 0.03, x1 + 0.08, T + 3.35, z0 + 0.5); }
    lettres(D.sous(1.9, z0 - 0.03, PI), 'POSTE DE SECOURS DES ALLIÉS', 6.6, 0.3, 0, T - 0.2, 0, '#1f4e79'); lettres(D.sous(1.9, z1 + 0.03), 'POSTE DE SECOURS DES ALLIÉS', 6.6, 0.3, 0, T - 0.2, 0, '#1f4e79');
    // Perré dallé jusqu'au sable, coupé de murets, et bancs de la promenade
    for (const [a, b] of [[[656591.6, 7106077.5], [656593.1, 7106069]], [[656604.8, 7106081.8], [656606.8, 7106075.4]], [[656614.2, 7106084.4], [656616.2, 7106078.4]], [[656630, 7106088.6], [656632.4, 7106081.7]]]) rampant(D, sol, L(...a), L(...b), 0.28, 0.42);
    for (const [x, y, l] of [[656596.4, 7106070.4, 3.2], [656605.3, 7106072.4, 4.6], [656614.6, 7106074.3, 3.8]]) { const [u, v] = L(x, y), h = sol(u, v); D.boite('betonClair', l, 0.75, 0.75, u, h - 0.32, v); D.boite('boisBanc', l - 0.1, 0.07, 0.68, u, h + 0.43, v); D.boite('betonClair', 0.35, 1.05, 2.6, u + l / 2, h - 0.35, v - 1.3); }
    for (const [x, y] of [[656624.4, 7106076.9], [656631.8, 7106081.6]]) { const [u, v] = L(x, y), h = sol(u, v); D.boite('betonClair', 0.75, 0.75, 4.3, u, h - 0.32, v); D.boite('boisBanc', 0.68, 0.07, 4.2, u, h + 0.43, v); }
    return O.fusion(D.fin());
  };

  // ————— Du front de mer au stationnement haut : 2,40 m d'escalier entre des murs de béton et des talus plantés —————
  STATUES['escalier-allies'] = (p) => {
    const D = new Dessin(), sol = solDe(p), L = repere(656716.7, 7106068.8, p.ry), N = 1.2, H = 2.42; // N : palier ; H : stationnement
    volee(D, 0, 0, 4.7, 0, 8, 0.36, N / 8); { const [u, v] = L(656718.6, 7106062.6); D.boite('betonMarche', 6.6, N + 0.5, v + 0.1 - 2.88, u - 1.1, -0.5, (v + 0.1 + 2.88) / 2); volee(D, u, v, 3.4, N, 8, 0.52, (H - N) / 8, N - 0.7);
      // Joues et mains courantes
      for (const s of [-1, 1]) { const x = s * 2.5; D.face('betonClair', [x, -0.4, 0], [x, -0.4, 2.9], [x, N + 0.45, 2.9], [x, 0.35, 0]); D.boite('betonClair', 0.22, 0.75, 0.22, x, -0.4, 0); rampe(D, [x * 0.97, 0, 0.1], [x * 0.97, N, 2.88]); const w = u + s * 1.82; D.face('betonClair', [w, N - 0.5, v], [w, N - 0.5, v + 4.2], [w, H + 0.4, v + 4.2], [w, N + 0.4, v]); rampe(D, [w, N, v], [w, H, v + 4.2]); } }
    // Mur bas des vélos, légèrement cintré, et ses arceaux
    { const l = [[656709.7, 7106071.4], [656715.6, 7106072.1], [656720.9, 7106074.2]].map((q) => L(...q)); for (let i = 1; i < l.length; i++) { muret(D, l[i - 1], l[i], 0.3, -0.5, 0.78); const n = Math.floor(long(l[i - 1], l[i]) / 1.05); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, z = l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t - 0.75, A = MAT.acierGris(); for (const s of [-0.32, 0.32]) D.k.bar([x, 0, z + s], [x, 0.82, z + s], 0.026, A, 6); D.k.bar([x, 0.82, z - 0.32], [x, 0.82, z + 0.32], 0.026, A, 6); } } }
    // Grand mur à l'est, contre l'îlot bleu ; murs et talus à l'ouest
    muret(D, L(656719.6, 7106066.4), L(656724.9, 7106067.9), 0.3, -0.5, 1.95); rampe(D, [...((q) => [q[0], 1.95, q[1]])(L(656719.6, 7106066.4))], [...((q) => [q[0], 1.95, q[1]])(L(656724.9, 7106067.9))]);
    muret(D, L(656706.4, 7106067.5), L(656712.3, 7106069.8), 0.28, -0.5, 0.62);
    muret(D, L(656707.7, 7106061.9), L(656716, 7106063.2), 0.28, 0, 1.55);
    for (const l of [[[656709, 7106064.5], [656714.2, 7106064.6], [656714.2, 7106067.6], [656711, 7106067.2]], [[656708, 7106061.6], [656715.8, 7106062.9], [656717, 7106057.1], [656709.6, 7106055.6]], [[656720.6, 7106058.6], [656725.3, 7106063], [656724.6, 7106064.6], [656719.9, 7106063.8]]]) planter(D, sol, l.map((q) => L(...q)));
    return O.fusion(D.fin());
  };

  // ————— Passage Devienne : allée couverte entre les commerces de la digue et l'avenue About —————
  /** z descend de la digue vers la ville. Couverture basse, plafond éclairé ; l'habillage exact reste à confirmer par une photo. */
  STATUES['passage-devienne'] = () => {
    const D = new Dessin(), w = 5, l = 22.5, h = 2.75;
    for (const s of [-1, 1]) { D.boite('betonClair', 0.2, h + 0.55, l, s * (w / 2 - 0.1), 0, l / 2); D.boite('#7f8689', 0.04, 0.9, l, s * (w / 2 - 0.22), 0, l / 2); }
    D.boite('plafondClair', w - 0.3, 0.08, l, 0, h, l / 2); D.boite('#6d7275', w, 0.2, l + 0.1, 0, h + 0.36, l / 2);
    for (const [z, r] of [[0, PI], [l, 0]]) { const E = D.sous(0, z, r); E.boite('blanc', w + 0.2, 0.62, 0.22, 0, h, 0.06); for (const s of [-1, 1]) E.boite('blanc', 0.38, h, 0.26, s * (w / 2 - 0.1), 0, 0.05); lettres(E, 'PASSAGE DEVIENNE', 3.2, 0.34, 0, h + 0.31, 0.18, '#1f3f7a'); }
    for (let i = 0; i < 6; i++) D.boite('#fff6e0', 1.2, 0.04, 0.16, 0, h - 0.05, 1.8 + i * 3.8);
    return O.fusion(D.fin());
  };
})();
