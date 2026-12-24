/*
 * Place de la Gare et alentours : gare de Dunkerque (hall vitré sous un grand auvent, tour de brique) d'après une photo de 2021 (Wikimedia
 * Commons), pavillons de la place d'après la vue aérienne ; parc de stationnement à étages de la rue de l'Écluse-de-Bergues d'après photos de
 * rue (Panoramax, avril 2025) ; kiosque de la place de la mairie de Saint-Pol-sur-Mer d'après la vue aérienne et le LiDAR.
 * Repère : x vers l'est, z vers le sud, mètres ; les points au sol se donnent en Lambert 93.
 */
(() => {
  const { X, O, PI, Dessin, matiere, MAT, m, texture, deux, bloc, rideau, lettres } = Monuments3D.outils, { MODELES } = Monuments3D;
  const toile = (n, w, h, f, o = {}) => m('#ffffff', { ...deux, roughness: 0.8, map: texture(n, w, h, f), ...o });
  Object.assign(MAT, {
    briqueGare: () => m('#9e4c37', { ...deux, roughness: 0.9, map: MAT.brique().map }), pierreGare: () => m('#cfc6b2', { ...deux, roughness: 0.9 }), auventGare: () => m('#eeebe2', { ...deux, roughness: 0.75 }), sousAuvent: () => m('#e2dcc4', { ...deux, roughness: 0.85 }),
    acierGare: () => m('#3e464a', { ...deux, roughness: 0.5, metalness: 0.4 }), verreHall: () => m('#5c7480', { ...deux, roughness: 0.1, metalness: 0.45, transparent: true, opacity: 0.72, emi: '#ffe3b4', emissiveIntensity: 0.3 }), toitGare: () => m('#6b6f72', { ...deux, roughness: 0.95 }),
    toitBleu: () => m('#b9c8cc', { ...deux, roughness: 0.7 }), panneauSolaire: () => toile('solaire', 256, 256, (g) => { g.fillStyle = '#9aa4a8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#27323f'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(i * 64 + 4, j * 64 + 4, 56, 52); }, { roughness: 0.3, metalness: 0.3 }),
    toitSedum: () => m('#8c7456', { ...deux, roughness: 1 }), haieToit: () => m('#7d9079', { roughness: 1 }), betonParc: () => m('#a9a69e', { ...deux, roughness: 0.95 }), blancParc: () => m('#e8e6df', { ...deux, roughness: 0.7 }),
    briquePlisse: () => toile('brique-plisse', 256, 256, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#8b3a2c' : '#a64a37'; g.fillRect(i * 16, 0, 16, 256); g.fillStyle = 'rgba(40,14,10,.55)'; g.fillRect(i * 16, 0, 2, 256); } for (let y = 0; y < 256; y += 8) { g.fillStyle = 'rgba(230,200,180,.16)'; g.fillRect(0, y, 256, 1); } }),
    briqueParc: () => m('#9c4434', { ...deux, roughness: 0.9, map: MAT.brique().map }), ardoiseKiosque: () => m('#4c5159', { ...deux, roughness: 0.6, map: MAT.ardoise().map }), fonteKiosque: () => m('#2f4a44', { roughness: 0.5, metalness: 0.35 }),
  });
  const lieu = (X0, Y0) => (x, y) => [x - X0, Y0 - y], long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  /** Repère d'une façade : de A à B, de gauche à droite pour qui la regarde du dehors. x au milieu, z vers le dehors. */
  const pan = (D, A, B, d = 0) => { const ry = Math.atan2(-(B[1] - A[1]), B[0] - A[0]), E = D.sous((A[0] + B[0]) / 2 + Math.sin(ry) * d, (A[1] + B[1]) / 2 + Math.cos(ry) * d, ry); E.w = long(A, B); return E; };
  const plat = (D, l, y, mat) => { const s = new X.Shape(l.map((p) => new X.Vector2(p[0], -p[1]))); D.k.add(new X.ShapeGeometry(s), matiere(mat), 0, y, 0, -PI / 2); };

  // ————— Gare de Dunkerque —————
  /** y = 0 : niveau du hall et des quais ; la place est 1,30 m plus bas. */
  MODELES.gare = (loin) => {
    const D = new Dessin(), L = lieu(655640, 7104038), Q = (l) => l.map((p) => L(...p));
    // Hall : mur de verre entre deux piles de brique, sous un toit d'un seul pan qui se relève vers la place
    const A = L(655636.8, 7104018.3), B = L(655626.9, 7104048.9), F = pan(D, A, B), w = F.w, prof = 13.6, hv = 7.05, y0 = 5.1, y1 = 7.85, av = 3.7;
    const yT = (z) => y0 + ((z + prof) / (prof + av)) * (y1 - y0);
    { const a = -w / 2 - 0.4, b = w / 2 + 0.4, e = 0.42;
      F.face('toitGare', [a, yT(-prof), -prof], [b, yT(-prof), -prof], [b, y1, av], [a, y1, av]); F.face('sousAuvent', [a, yT(-prof) - e, -prof], [b, yT(-prof) - e, -prof], [b, y1 - e, av], [a, y1 - e, av]);
      F.face('auventGare', [a, y1 - e, av], [b, y1 - e, av], [b, y1 + 0.06, av], [a, y1 + 0.06, av]); for (const x of [a, b]) F.face('auventGare', [x, yT(-prof) - e, -prof], [x, y1 - e, av], [x, y1 + 0.06, av], [x, yT(-prof), -prof]);
      if (!loin) for (let i = 0; i < 16; i++) { const x = a + ((b - a) * (i + 0.5)) / 16, z = av * 0.55; F.k.cyl(0.24, 0.05, matiere('#8f8c80'), x, yT(z) - e - 0.03, z, 'y', 0.24, 12); } }
    for (const [x, l] of [[-w / 2 + 0.7, 1.4], [w / 2 - 0.45, 0.9]]) F.boite('briqueGare', l, hv, 0.5, x, 0, -0.1);
    { const a = -w / 2 + 1.4, b = w / 2 - 0.9, n = 7, p = (b - a) / n;
      F.mur('verreHall', [a, 0], [b, 0], 1, hv); F.boite('briqueGare', b - a, 0.62, 0.3, (a + b) / 2, 0.42, 0); F.boite('pierreGare', b - a, 0.42, 0.36, (a + b) / 2, 0, 0.02);
      for (let i = 0; i <= n; i++) F.boite('acierGare', 0.36, hv, 0.42, a + i * p, 0, 0.08);
      for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * p; for (const y of [2.55, 4.1, 5.65]) F.boite('acierGare', p, 0.09, 0.12, x, y, 0.02); if (!loin) for (const u of [-1, 1]) F.boite('acierGare', 0.07, hv - 1, 0.1, x + (u * p) / 6, 1, 0.02); }
      // Entrées : sas d'acier et de verre
      for (const i of [0, 3, 4, 5]) { const x = a + (i + 0.5) * p; F.boite('acierGare', 2.9, 2.65, 0.75, x, 0, 0.3); F.boite('ombre', 1.25, 2.25, 0.1, x, 0, 0.66); for (const u of [-1, 1]) F.boite('vitrage', 0.62, 2.1, 0.1, x + u * 0.97, 0.1, 0.66); if (!loin && i > 2) for (const u of [-1.55, 1.55]) F.boite('acierGare', 0.08, 2.3, 1.1, x + u, 0, 1.1); }
      lettres(F, 'GARE DE DUNKERQUE', 6.4, 0.55, a + 4.1 * p, 3.35, 0.22, '#f4f3ee'); }
    { const E = D.sous(...A, Math.atan2(-(B[1] - A[1]), B[0] - A[0]) - PI / 2), R = D.sous(...B, Math.atan2(-(B[1] - A[1]), B[0] - A[0]) + PI / 2); for (const [G, s] of [[E, 1], [R, -1]]) G.mur('briqueGare', [0, 0], [s * -prof, 0], 0, yT(0) - 0.4, y0 - 0.4); }
    // Parvis haut et ses marches
    F.boite('pierreGare', w + 5, 1.6, 6.2, 0, -1.62, 3.1); for (let i = 0; i < 8; i++) F.boite(i % 2 ? 'pierreGare' : 'betonParc', w + 5, 1.55 - i * 0.165, 0.42, 0, -1.75, 6.4 + i * 0.4);
    if (!loin) for (const x of [-w / 2 - 2.4, -w / 6, w / 6, w / 2 + 2.4]) { F.k.bar([x, 0.92, 6.1], [x, -0.4, 9.4], 0.03, MAT.acierGare(), 6); for (const [y, z] of [[0, 6.1], [-0.66, 7.75], [-1.3, 9.4]]) F.k.bar([x, y, z], [x, y + 0.92, z], 0.03, MAT.acierGare(), 6); }
    // Ailes basses de brique
    const bandeau = (l, h) => l.forEach((p, i) => { const q = l[(i + 1) % l.length], E = pan(D, p, q); E.boite('pierreGare', E.w + 0.1, 0.24, 0.34, 0, h - 0.1, 0.02); });
    { const l = Q([[655632.6, 7103989.9], [655644.9, 7103988], [655646.1, 7103997.4], [655643.2, 7103997.8], [655636.8, 7104018.3], [655623.3, 7104018.7]]); bloc(D, l, -1.6, 4.7, 'briqueGare', 'toitGare'); bandeau(l, 4.7); const E = pan(D, l[3], l[4], 0.03); for (let i = 0; i < 6; i++) { const x = -E.w / 2 + 2 + i * ((E.w - 4) / 5); E.boite('pierreGare', 2.2, 1.7, 0.14, x, 1.4, 0); E.boite('verre', 1.95, 1.45, 0.14, x, 1.52, 0.03); if (!loin) E.boite('blanc', 0.07, 1.45, 0.16, x, 1.52, 0.04); } }
    { const l = Q([[655631.4, 7104050.4], [655628.2, 7104060.6], [655625.9, 7104067.2], [655617.8, 7104067.6], [655622.4, 7104050.2]]); bloc(D, [...l].reverse(), -1.6, 4.5, 'briqueGare', 'toitGare'); bandeau([...l], 4.5); const E = pan(D, l[0], l[2], 0.05); // relief de pierre et entrée de service sous son petit auvent
      E.boite('pierreGare', 1.3, 2.9, 0.14, -3.6, 0.9, 0); if (!loin) for (const [x, y, a] of [[-4.6, 1.4, 1.1], [-2.7, 2.1, 1], [-4.2, 2.9, 0.8], [-2.9, 0.9, 1.4]]) E.boite('pierreGare', a, 0.45, 0.18, x, y, 0.02); E.boite('ombre', 1.4, 2.3, 0.1, 1.6, 0, 0); E.boite('betonParc', 3.4, 0.22, 1.7, 1.6, 2.75, 0.8); lettres(E, '9', 0.5, 0.45, -6.4, 2.6, 0.1, '#ffffff'); }
    { const l = Q([[655625.9, 7104067.2], [655632.4, 7104069.3], [655628.4, 7104081.9], [655624, 7104086.7], [655615.8, 7104088.2], [655609.5, 7104084.4], [655612.3, 7104070.2], [655615.4, 7104069.3]]); bloc(D, l, -1.6, 3.5, 'pierreGare', 'toitGare'); const E = pan(D, l[1], l[2], 0.05); E.boite('briqueGare', 3.2, 5.1, 0.1, 3.4, -1.6, 0); E.boite('acierGare', 1.8, 2.3, 0.1, -3.4, 0, 0.02); for (const x of [2.6, 4.2]) E.boite('verre', 1.4, 2, 0.12, x, 0.9, 0.03); const G = pan(D, l[2], l[3], 0.05); G.boite('verre', G.w - 0.8, 2.1, 0.1, 0, 0.8, 0); }
    // Tour des services : pignons de brique, façade de béton quadrillée de fenêtres et de loggias, cage d'escalier plus haute
    { const l = Q([[655613.8, 7104056.1], [655615.5, 7104050.4], [655622.4, 7104053], [655617.8, 7104067.6], [655609.6, 7104065]]), H = 15.8; bloc(D, [l[1], l[2], l[3], l[4]], 0, H, 'briqueGare', 'toitGare');
      for (const [a, b] of [[l[2], l[3]], [l[4], l[1]]]) { const E = pan(D, a, b, 0.05), n = 5, p = (E.w - 3.6) / n; E.boite('betonParc', E.w - 2.6, 10.4, 0.16, 0.4, 4.9, 0);
        for (let e = 0; e < 4; e++) { const y = 5.5 + e * 2.55; E.boite('auventGare', E.w - 2.6, 0.2, 0.34, 0.4, y - 0.42, 0.04); for (let i = 0; i < n; i++) { const x = 0.4 - (n * p) / 2 + (i + 0.5) * p; if (i === n - 2) { E.boite('ombre', p - 0.3, 1.95, 0.1, x, y - 0.2, 0.05); E.boite('auventGare', p, 0.75, 0.8, x, y - 0.25, 0.42); } else { E.boite('auventGare', p - 0.35, 1.5, 0.2, x, y, 0.03); E.boite('verre', p - 0.6, 1.28, 0.2, x, y + 0.1, 0.06); if (!loin) E.boite('blanc', 0.07, 1.28, 0.22, x, y + 0.1, 0.07); } } } }
      const [u, v] = L(655613.8, 7104066); D.boite('briqueGare', 3.4, 19, 2.6, u, 0, v, 0.29); for (let i = 0; i < 9; i++) D.boite('pierreGare', 3.5, 0.12, 2.7, u, 9 + i * 1.1, v, 0.29); D.boite('auventGare', 3.7, 0.25, 2.9, u, 19, v, 0.29); }
    // Marquise du quai, le long des voies
    { const l = Q([[655632.6, 7103989.9], [655627.9, 7103989.7], [655605.7, 7104062.3], [655610.7, 7104064.3], [655620.8, 7104027]]); plat(D, l, 5.3, 'toitGare'); plat(D, l, 4.95, 'sousAuvent'); l.forEach((p, i) => D.mur('auventGare', p, l[(i + 1) % l.length], 4.95, 5.34)); const a = L(655629, 7103993), b = L(655608.4, 7104060); for (let i = 0; i <= (loin ? 5 : 11); i++) { const t = i / (loin ? 5 : 11); D.k.cyl(0.12, 4.95, MAT.acierGare(), a[0] + (b[0] - a[0]) * t, 2.47, a[1] + (b[1] - a[1]) * t, 'y', 0.12, 8); } }
    return O.fusion(D.fin());
  };

  // ————— Pavillons de la place : deux barres basses et vitrées, reliées par une verrière —————
  /** Emprises et hauteurs exactes ; la vitrerie est une lecture de la vue aérienne, faute de photo depuis les travaux de 2018. */
  MODELES['pavillons-gare'] = (loin) => {
    const D = new Dessin(), L = lieu(655692, 7104052), H = 4.2;
    for (const c of [[[655681.2, 7104051.7], [655702.8, 7104058.2], [655700.9, 7104065.3], [655678.8, 7104058.6]], [[655684.9, 7104039.4], [655706.8, 7104045.9], [655704.6, 7104052.7], [655682.8, 7104046.2]]]) {
      const l = c.map((p) => L(...p)), g = [l.reduce((s, p) => s + p[0] / 4, 0), l.reduce((s, p) => s + p[1] / 4, 0)], n = l.map((p) => { const d = Math.hypot(p[0] - g[0], p[1] - g[1]); return [p[0] + ((g[0] - p[0]) * 0.9) / d, p[1] + ((g[1] - p[1]) * 0.9) / d]; });
      for (let i = 0; i < 4; i++) { const a = n[i], b = n[(i + 1) % 4]; rideau(D, a, b, 0.25, H - 0.5, 1.75, 1, loin, i === 1 ? 'vitrage' : 'verre', 'acierGare'); D.mur('betonParc', a, b, -0.4, 0.28); const E = pan(D, l[i], l[(i + 1) % 4]); E.boite('blancParc', E.w + 0.1, 0.62, 0.2, 0, H - 0.5, 0); }
      plat(D, l, H - 0.45, 'blancParc'); plat(D, l, H + 0.02, 'toitBleu');
    }
    // Verrière en trois travées, cadre blanc et lames sombres, sur poteaux
    { const E = D.sous(...L(655693.6, 7104053), 0.2914), w = 15.6, d = 6.2, y = 4.35; for (let i = 0; i < 3; i++) { const x = -w / 2 + (w / 3) * (i + 0.5); E.boite('panneauSolaire', w / 3 - 0.6, 0.06, d - 0.7, x, y + 0.06, 0); } for (const z of [-d / 2, d / 2]) E.boite('blancParc', w + 0.3, 0.34, 0.36, 0, y - 0.1, z); for (let i = 0; i < 4; i++) { const x = -w / 2 + (w / 3) * i; E.boite('blancParc', 0.36, 0.34, d + 0.3, x, y - 0.1, 0); for (const z of [-d / 2 + 0.7, d / 2 - 0.7]) E.k.cyl(0.08, y, MAT.blancParc(), x, y / 2, z, 'y', 0.08, 8); } }
    return O.fusion(D.fin());
  };

  // ————— Parc de stationnement et commerces de la rue de l'Écluse-de-Bergues —————
  MODELES['parc-ecluse'] = (loin) => {
    const D = new Dessin(), L = lieu(655816, 7104143), C = [[655826.8, 7104186.9], [655838.1, 7104113.9], [655831, 7104108], [655801.6, 7104099.1], [655794.2, 7104171.9], [655804.3, 7104180.3], [655810.4, 7104181], [655809.9, 7104184.2]].map((p) => L(...p)), [NE, SE, S2, SO, NO, N1, N2, N3] = C, V = 3.45, R = 4.25, H = 11.2;
    // Planchers, dalles hautes, fond sombre des niveaux de stationnement
    const g = C.map((p) => [p[0] * 0.93, p[1] * 0.985]); bloc(D, g, 0, R, 'ombre', 'betonParc'); bloc(D, g, R, H - 0.4, 'ombre', 'betonParc'); for (const y of [R, 7.6]) { plat(D, C, y, 'betonParc'); C.forEach((p, i) => D.mur('betonParc', p, C[(i + 1) % 8], y - 0.3, y + 0.75)); }
    /** Façade : commerces vitrés, bandeau blanc, puis panneaux de brique plissée (b), lames blanches (w) ou niveaux ouverts (o). */
    const facade = (A, B, motif, vitre = 1) => {
      const E = pan(D, A, B), w = E.w, T = motif.reduce((s, q) => s + q[1], 0);
      E.boite('blancParc', w + 0.1, R - V, 0.5, 0, V, 0.05); E.boite('betonParc', w, 0.35, 0.2, 0, -0.2, -0.45);
      if (vitre) { const n = Math.max(1, Math.round(w / 2.4)), p = w / n; E.boite('verre', w - 0.2, V, 0.06, 0, 0, -0.55); for (let i = 0; i <= n; i++) E.boite(i % 4 ? 'blancParc' : 'briqueParc', i % 4 ? 0.08 : 0.5, V, i % 4 ? 0.14 : 0.6, -w / 2 + i * p, 0, i % 4 ? -0.5 : -0.25); E.boite('blancParc', w, 0.08, 0.14, 0, 2.5, -0.5); } else E.boite('briqueParc', w, V, 0.3, 0, 0, -0.1);
      let x = -w / 2;
      for (const [t, q] of motif) { const l = (q / T) * w, c = x + l / 2; x += l; if (t === 'o') continue;
        if (t === 'b') { E.mur('briquePlisse', [c - l / 2, 0.16], [c + l / 2, 0.16], R, H); for (const s of [-1, 1]) E.mur('briquePlisse', [c + (s * l) / 2, -0.3], [c + (s * l) / 2, 0.16], R, H); }
        else { const n = Math.max(2, Math.round(l / (loin ? 1.9 : 0.95))), p = l / n; for (let i = 0; i < n; i++) { const u = c - l / 2 + (i + 0.5) * p; for (const [a, b] of [[R, 7.35], [7.75, H]]) { if ((i * 7) % 5 === 3) { E.boite('blancParc', p, 0.8, 0.12, u, a, 0.05); E.boite('blancParc', p, 0.5, 0.12, u, b - 0.5, 0.05); } else E.boite('blancParc', p * 0.86, b - a, 0.14, u, a, i % 2 ? 0.2 : 0.02, 0, 0, 0); } } E.boite('blancParc', l, 0.42, 0.3, c, 7.34, 0.02); } }
      E.boite('blancParc', w + 0.1, 0.26, 0.42, 0, H - 0.02, 0.05);
    };
    facade(NO, SO, [['w', 6], ['b', 3], ['w', 14], ['b', 3], ['w', 14], ['b', 3], ['w', 14], ['b', 3], ['w', 13]]); facade(N1, NO, [['b', 3.2], ['w', 3], ['b', 2.4], ['w', 3], ['b', 1.6]].reverse());
    facade(SO, S2, [['b', 6], ['w', 6], ['o', 5], ['w', 6], ['b', 7]]); facade(S2, SE, [['b', 9]]); facade(SE, NE, [['b', 5], ['w', 13], ['b', 3], ['w', 13], ['b', 3], ['w', 13], ['b', 3], ['w', 15], ['b', 5]]);
    // Pignon nord : grand mur de brique aveugle dont l'arête monte vers l'ouest, vitrines et bandeau blanc dessous
    { const E = pan(D, NE, N3), w = E.w, a = 11.3, b = 13.6, c = 12.7; E.boite('blancParc', w, R - V, 0.5, 0, V, 0.05); E.boite('verre', w - 0.3, V, 0.06, 0, 0, -0.55); for (let i = 0; i <= 7; i++) E.boite('blancParc', 0.09, V, 0.16, -w / 2 + (w * i) / 7, 0, -0.5);
      E.plaque('briqueParc', [[-w / 2, R], [w / 2, R], [w / 2, c], [w / 2 - 5, b], [-w / 2, a]], 0.18); for (const [u, h] of [[-w / 2, a], [w / 2, c]]) E.mur('briqueParc', [u, 0.18], [u, -5], R, h, h - 0.4); for (const [p, q] of [[[-w / 2, a], [w / 2 - 5, b]], [[w / 2 - 5, b], [w / 2, c]]]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); E.boite('blancParc', l + 0.1, 0.22, 0.5, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.05, 0, 0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])); }
      E.face('betonParc', [-w / 2, a, 0.1], [w / 2 - 5, b, 0.1], [w / 2 - 5, b - 0.5, -7], [-w / 2, a - 0.1, -7]); E.face('betonParc', [w / 2 - 5, b, 0.1], [w / 2, c, 0.1], [w / 2, c - 0.5, -7], [w / 2 - 5, b - 0.5, -7]); }
    // Fente ouverte entre le pignon et l'aile ouest : on y voit les niveaux
    for (const [p, q] of [[N3, N2], [N2, N1]]) { const E = pan(D, p, q); E.boite('verre', E.w, V, 0.08, 0, 0, -0.4); for (const y of [V, 7.2]) E.boite('blancParc', E.w, 0.85, 0.2, 0, y, 0); for (const y of [5.3, 9]) E.boite('acierGare', E.w, 0.06, 0.06, 0, y, 0.05); }
    // Toit : panneaux solaires à l'ouest, fente de jour au milieu, toit planté à l'est et sa haie
    { const E = D.sous(0, 0), q = (pts) => pts.map((p) => L(...p)); plat(D, q([[655798.2, 7104163], [655812, 7104165.2], [655816.6, 7104112], [655803.8, 7104109.5]]), H + 0.35, 'panneauSolaire'); plat(D, q([[655818.2, 7104174.5], [655825.6, 7104175.6], [655834.6, 7104116], [655823, 7104112.5]]), H + 0.3, 'toitSedum'); plat(D, q([[655812.8, 7104166], [655815.4, 7104166.4], [655820.6, 7104112.5], [655817.6, 7104112]]), H + 0.32, 'ombre');
      plat(D, C, H - 0.05, 'betonParc'); if (!loin) { const a = L(655827, 7104174), b = L(655836, 7104115); for (let i = 0; i < 40; i++) { const t = i / 39, r = 0.55 + ((i * 7) % 5) * 0.08; E.k.add(new X.SphereGeometry(r, 7, 5), MAT.haieToit(), a[0] + (b[0] - a[0]) * t - 0.2, H + 0.5, a[1] + (b[1] - a[1]) * t); } } const [u, v] = L(655813, 7104172.5); D.boite('briqueParc', 6, 2.4, 5, u, H - 0.1, v, -0.1); D.boite('blancParc', 6.3, 0.2, 5.3, u, H + 2.3, v, -0.1); }
    return O.fusion(D.fin());
  };

  // ————— Kiosque de la place de la mairie, Saint-Pol-sur-Mer —————
  /** Plan octogonal, toit d'ardoise à huit pans : 6 m à l'égout, 8 m au faîte. Socle et poteaux sont dessinés dans l'esprit du genre. */
  MODELES['kiosque-saint-pol'] = (loin) => {
    const D = new Dessin(), n = 8, a0 = 0.2426 + PI / 8, pt = (i, r) => { const a = a0 + (i * 2 * PI) / n; return [Math.sin(a) * r, Math.cos(a) * r]; }, T = (r) => Array.from({ length: n }, (_, i) => pt(i, r)), F = MAT.fonteKiosque(), S = 1.05, E0 = 5.75;
    bloc(D, T(4.75), -0.4, S - 0.18, 'briqueGare', 'pierreGare'); bloc(D, T(4.95), S - 0.18, S, 'pierreGare', 'pierreGare'); bloc(D, T(4.88), -0.4, 0.28, 'pierreGare', 'pierreGare');
    for (let i = 0; i < n; i++) {
      const [x, z] = pt(i, 4.45), [u, v] = pt(i + 1, 4.45), G = D.sous((x + u) / 2, (z + v) / 2, a0 + ((i + 0.5) * 2 * PI) / n), l = Math.hypot(x - u, z - v);
      D.k.cyl(0.15, 0.8, F, x, S + 0.4, z, 'y', 0.12, 10); D.k.cyl(0.08, E0 - S - 0.8, F, x, (E0 + S + 0.8) / 2, z, 'y', 0.07, 10);
      if (i !== 7) { for (const y of [0.12, 0.95]) G.k.box(l, 0.05, 0.05, F, 0, S + y, 0); if (!loin) for (let k = 0; k < 14; k++) G.k.box(0.025, 0.84, 0.025, F, -l / 2 + (l * (k + 0.5)) / 14, S + 0.54, 0); }
      if (!loin) for (const s of [-1, 1]) { let p = null; for (let k = 0; k <= 5; k++) { const t = (k / 5) * (PI / 2), q = [s * (l / 2 - 0.7 * (1 - Math.cos(t))), E0 - 0.05 - 0.7 * (1 - Math.sin(t)), 0]; if (p) G.k.bar(p, q, 0.022, F, 4); p = q; } }
      const a = pt(i, 5.7), b = pt(i + 1, 5.7), c = pt(i, 0.55), d = pt(i + 1, 0.55); D.pan([a[0], E0 + 0.25, a[1]], [b[0], E0 + 0.25, b[1]], [d[0], 7.75, d[1]], [c[0], 7.75, c[1]], 'ardoiseKiosque'); D.mur('fonteKiosque', a, b, E0, E0 + 0.27); D.k.bar([a[0], E0 + 0.28, a[1]], [c[0], 7.78, c[1]], 0.05, MAT.plomb(), 5);
    }
    plat(D, T(5.7), E0, 'blanc'); D.k.cyl(0.6, 0.35, MAT.plomb(), 0, 7.85, 0, 'y', 0.3, 8); D.k.cyl(0.05, 0.9, MAT.plomb(), 0, 8.4, 0, 'y', 0.02, 6);
    { const a = pt(7, 4.75), b = pt(8, 4.75), E = D.sous((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a0 - PI / 8); for (let i = 0; i < 6; i++) E.boite('pierreGare', 2, S - i * 0.175 + 0.2, 0.7, 0, -0.2, -0.05 + i * 0.3); if (!loin) for (const s of [-1.05, 1.05]) E.k.bar([s, S + 0.92, 0], [s, 0.95, 1.8], 0.03, F, 6); }
    return O.fusion(D.fin());
  };
})();
