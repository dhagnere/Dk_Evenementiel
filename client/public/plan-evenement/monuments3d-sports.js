/*
 * Stades de Flandres, avenue de Rosendaël, dessinés d'après photos et relevé LiDAR : grande salle à pignon, seconde salle, bâtiments
 * d'accueil en brique sous leur bandeau de cuivre, et salle à voûte bleue. Même repère que monuments3d.js ; edifices.js dit où ils se posent.
 */
(() => {
  const { X, O, PI, Dessin, matiere, MAT, m, texture, deux, bloc, lettres } = Monuments3D.outils, { MODELES } = Monuments3D;
  const nervures = (nom, n, creux) => texture(nom, 128, 32, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 32); g.fillStyle = creux; for (let i = 0; i < n; i++) g.fillRect((i * 128) / n, 0, 3, 32); }, 1);
  Object.assign(MAT, {
    briqueOrange: () => m('#b45c42', { ...deux, roughness: 0.92, map: MAT.brique().map }),
    briqueSombre: () => m('#7c3f36', { ...deux, roughness: 0.92, map: MAT.brique().map }),
    cuivre: () => m('#58a088', { ...deux, roughness: 0.6, metalness: 0.15, map: nervures('joints-cuivre', 3, 'rgba(10,50,40,.45)') }),
    toleClaire: () => m('#cfd3d4', { ...deux, roughness: 0.5, metalness: 0.25, map: nervures('joints-tole', 8, 'rgba(60,70,75,.28)') }),
    toitBlanc: () => m('#dfe2e2', { ...deux, roughness: 0.6, map: nervures('joints-toit', 4, 'rgba(90,100,105,.25)') }),
    toleBleue: () => m('#6d9fc6', { ...deux, roughness: 0.45, metalness: 0.2, map: nervures('joints-bleu', 6, 'rgba(20,50,90,.3)') }),
    etancheite: () => m('#565a5c', { ...deux, roughness: 0.95 }),
    translucide: () => m('#dbe3e4', { ...deux, roughness: 0.35, emi: '#ffeccb', emissiveIntensity: 0.25 }),
  });
  /** Bloc à toit plat bordé d'un acrotère. */
  const caisse = (D, x0, x1, z0, z1, h, mur, toit = 'etancheite') => { bloc(D, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], 0, h, mur, toit); for (const [a, b, c, d] of [[x0, x1, z1, 0], [x0, x1, z0, 0], [z0, z1, x0, 1], [z0, z1, x1, 1]]) D.boite('#c9cccb', d ? 0.24 : b - a, 0.22, d ? b - a : 0.24, d ? c : (a + b) / 2, h - 0.02, d ? (a + b) / 2 : c); };
  /** Façade d'accueil au nu z : soubassement, brique, bandeau vitré, bandeau de cuivre en débord. y : hauteurs successives. */
  const accueil = (D, x0, x1, z, y, fenetres = []) => {
    const l = x1 - x0, x = (x0 + x1) / 2, F = D.sous(0, z);
    F.boite('socle', l, y[0], 0.16, x, 0, 0.02); F.boite('blanc', l, 0.12, 0.2, x, y[1] - 0.06, 0.04);
    F.boite('verre', l - 0.1, y[2] - y[1], 0.12, x, y[1], 0.02); F.boite('#e3e5e3', l, 0.07, 0.18, x, (y[1] + y[2]) / 2 + 0.25, 0.04);
    const n = Math.max(2, Math.round(l / 2.4)); for (let i = 0; i <= n; i++) F.boite('#e3e5e3', i % 4 ? 0.07 : 0.3, y[2] - y[1], 0.18, x0 + (l * i) / n, y[1], 0.04);
    F.face('cuivre', [x0, y[2], 0.45], [x1, y[2], 0.45], [x1, y[3], 0.45], [x0, y[3], 0.45], [[0, 0], [l, 0], [l, y[3] - y[2]], [0, y[3] - y[2]]]); F.boite('#3d7a66', l, 0.14, 0.75, x, y[3] - 0.06, 0.15); F.boite('grisSombre', l, 0.08, 0.5, x, y[2] - 0.04, 0.2);
    for (const u of fenetres) { F.boite('blanc', 1.85, 1.85, 0.1, u, y[0] + 0.62, 0.04); F.boite('verre', 1.6, 1.6, 0.12, u, y[0] + 0.74, 0.05); }
  };

  const flandres = (loin) => {
    const D = new Dessin();
    // Grande salle : murs de tôle, toit à deux pans dont le pignon regarde l'avenue
    { const [x0, x1, z0, z1, h, f, xf] = [-53.6, -2.4, -42.3, 13.3, 14, 17.2, -28];
      for (const [a, b] of [[[x1, z0], [x1, z1]], [[x0, z1], [x0, z0]]]) D.mur('toleClaire', b, a, 0, h);
      for (const [z, s] of [[z1, 1], [z0, -1]]) { D.mur('toleClaire', s > 0 ? [x0, z] : [xf, z], s > 0 ? [xf, z] : [x0, z], 0, s > 0 ? h : f, s > 0 ? f : h); D.mur('toleClaire', s > 0 ? [xf, z] : [x1, z], s > 0 ? [x1, z] : [xf, z], 0, s > 0 ? f : h, s > 0 ? h : f); }
      const l = z1 - z0, p = Math.hypot(xf - x0, f - h), uv = [[0, 0], [l, 0], [l, p], [0, p]];
      D.face('toitBlanc', [x0 - 0.3, h, z0], [x0 - 0.3, h, z1], [xf, f, z1], [xf, f, z0], uv); D.face('toitBlanc', [x1 + 0.3, h, z1], [x1 + 0.3, h, z0], [xf, f, z0], [xf, f, z1], uv);
      if (!loin) { for (const u of [-40.5, -15.5]) for (let i = 0; i < 6; i++) { const z = -36 + i * 8.6, y = h + ((f - h) * (1 - Math.abs(u - xf) / 25.6)), r = (u < xf ? 1 : -1) * Math.atan2(f - h, 25.6); D.k.box(2.6, 0.3, 2.6, matiere('grisSombre'), u, y + 0.12, z, 0, 0, r); D.k.box(2.1, 0.34, 2.1, matiere('translucide'), u, y + 0.14, z, 0, 0, r); } for (const x of [x0 + 0.1, x1 - 0.1]) for (let i = 0; i <= 8; i++) D.boite('#a9afb1', 0.3, h, 0.3, x, 0, z0 + ((z1 - z0) * i) / 8); }
    }
    // Galerie entre les deux salles, seconde salle à toit plat, annexes à l'arrière
    caisse(D, -2.4, 3.2, -42.4, 14, 6, 'briqueSombre'); caisse(D, 3.2, 52, -17.8, 13.8, 11.5, 'toleClaire', 'toitBlanc');
    if (!loin) for (let i = 0; i <= 10; i++) for (const z of [-17.9, 13.9]) D.boite('#a9afb1', 0.35, 11.3, 0.3, 3.4 + i * 4.84, 0, z);
    caisse(D, 3.2, 13.6, -42.4, -17.8, 5.5, 'briqueSombre'); caisse(D, 13.6, 32.5, -38.5, -17.8, 5.5, 'briqueSombre'); caisse(D, 32.5, 44.9, -32.5, -17.8, 4.8, 'briqueSombre');
    if (!loin) { for (let i = 0; i < 9; i++) D.boite('#b7bdc0', 1, 0.9, 1, 7 + (i % 3) * 7.5, 5.5, -36 + Math.floor(i / 3) * 6.5); for (const z of [-28, -24.5]) D.k.bar([34, 5.9, z], [43.5, 5.9, z], 0.45, MAT.metal(), 12); D.boite('#aab0b3', 3, 1.4, 2.4, 37, 4.8, -20.5); }
    // Aile est, basse
    caisse(D, 45.1, 65.1, -0.7, 24.9, 4.2, 'briqueOrange'); { const F = D.sous(0, 24.9); F.face('cuivre', [45.1, 3.1, 0.3], [65.1, 3.1, 0.3], [65.1, 4.3, 0.3], [45.1, 4.3, 0.3], [[0, 0], [20, 0], [20, 1.2], [0, 1.2]]); const E = D.sous(65.1, 0, PI / 2); E.face('cuivre', [-24.9, 3.1, 0.3], [0.7, 3.1, 0.3], [0.7, 4.3, 0.3], [-24.9, 4.3, 0.3], [[0, 0], [25, 0], [25, 1.2], [0, 1.2]]); }
    // Accueil principal sur l'avenue, à gauche de l'entrée
    caisse(D, -43.8, -6.4, 13.3, 28.1, 7.3, 'briqueOrange'); caisse(D, -53.2, -43.8, 13.3, 18.4, 7.3, 'briqueOrange');
    accueil(D, -43.8, -6.4, 28.1, [0.5, 3.8, 5.7, 7.5], [-40.5, -35.5, -30.5, -25.5, -20.5, -15.5]);
    // Angle ouvert sous le même toit : mur blanc à l'enseigne, coursives
    { const F = D.sous(0, 28.1); D.boite('etancheite', 9.4, 0.3, 9.8, -48.5, 7.1, 23.2); F.face('cuivre', [-53.2, 5.7, 0.45], [-43.8, 5.7, 0.45], [-43.8, 7.5, 0.45], [-53.2, 7.5, 0.45], [[0, 0], [9.4, 0], [9.4, 1.8], [0, 1.8]]); const E = D.sous(-53.2, 0, -PI / 2); E.face('cuivre', [13.3, 5.7, 0.1], [28.5, 5.7, 0.1], [28.5, 7.5, 0.1], [13.3, 7.5, 0.1], [[0, 0], [15, 0], [15, 1.8], [0, 1.8]]);
      F.boite('#e6e8e7', 6.4, 5.7, 0.4, -49.9, 0, -0.35); D.boite('#e6e8e7', 0.4, 5.7, 9.6, -53, 0, 23.1);
      F.boite('#24408f', 5.2, 1.9, 0.08, -49.9, 3.55, -0.12); if (!loin) { lettres(F, 'STADES DE', 3.6, 0.62, -49.6, 4.75, -0.06, '#ffffff'); lettres(F, 'FLANDRES', 4.2, 0.8, -49.6, 4.0, -0.06, '#e2574c'); for (const y of [0.05, 3]) { D.boite('socle', 3.2, 0.2, 9, -45.4, y, 22.9); D.k.bar([-46.9, y + 1.15, 27.4], [-43.9, y + 1.15, 27.4], 0.04, MAT.metal(), 5); } } }
    // Entrée en retrait : emmarchement, portes vitrées, panneaux jaunes, mât bleu
    { caisse(D, -6.4, 1.1, 13.8, 24.6, 7.3, 'briqueOrange'); const F = D.sous(0, 24.6); F.boite('verre', 7.2, 2.5, 0.1, -2.6, 1, 0.05); for (let i = 0; i <= 6; i++) F.boite('#dfe2e1', 0.09, 2.5, 0.16, -6.2 + i * 1.2, 1, 0.08); F.boite('#e9b92f', 7.2, 2.1, 0.08, -2.6, 3.7, 0.05); D.boite('#e9b92f', 0.1, 3.1, 3.3, -6.35, 2.7, 26.3); D.boite('etancheite', 7.6, 0.3, 4, -2.6, 7.1, 26.4);
      const G = D.sous(0, 28.1); G.face('cuivre', [-6.4, 5.7, 0.45], [1.1, 5.7, 0.45], [1.1, 7.5, 0.45], [-6.4, 7.5, 0.45], [[0, 0], [7.5, 0], [7.5, 1.8], [0, 1.8]]); for (let i = 0; i < 5; i++) D.boite('socle', 7.6 + (i > 0 ? 0 : 1), 0.2, 5.6 - i * 0.55, -2.6, i * 0.2, 27.4 - i * 0.275); D.boite('#27508f', 0.4, 7.6, 0.5, 1.35, 0, 30.2); }
    // Accueil bas, à droite de l'entrée
    caisse(D, 1.1, 45.1, 13.8, 29.6, 4.9, 'briqueOrange'); accueil(D, 1.7, 45.1, 29.6, [0.3, 2.8, 3.7, 5]);
    if (!loin) { for (let i = 0; i < 6; i++) D.boite('#b7bdc0', 1.1, 0.4, 1.1, 5 + i * 6.8, 4.9, 20); for (const [x, z, w, d, h] of [[-38, 21, 6, 2, 1.1], [-30, 17, 5, 3, 1.6], [-14, 20, 3, 3, 1.3], [-20, 17, 8, 1, 0.8]]) D.boite('#b9bfc2', w, h, d, x, 7.3, z); { const V = D.sous(-24, 21.5, 0, 7.3); V.face('verriere', [-5, 0, 1.6], [5, 0, 1.6], [5, 1.4, 0], [-5, 1.4, 0]); V.face('verriere', [5, 0, -1.6], [-5, 0, -1.6], [-5, 1.4, 0], [5, 1.4, 0]); }
      for (let i = 0; i < 6; i++) { D.k.cyl(0.07, 9, MAT.metal(), -42 + i * 6.4, 4.5, 33.5, 'y', 0.05, 8); } }
    return O.fusion(D.fin());
  };

  /** Salle à voûte : profil relevé au LiDAR, dans le sens de la profondeur. */
  const bleue = (loin) => {
    const D = new Dessin(), x0 = -65.5, x1 = 5.4, P = [[-47.4, 3.2], [-50, 5.1], [-53, 6.7], [-56.5, 8.1], [-61, 9.4], [-65.5, 10.1], [-70, 10.2], [-74.5, 9.6], [-79, 8.4], [-83, 6.6], [-86, 4.8], [-87.8, 3.4]], l = x1 - x0; let s = 0;
    for (let i = 1; i < P.length; i++) { const [a, u] = P[i - 1], [b, v] = P[i], d = Math.hypot(a - b, u - v); D.face('toleBleue', [x0 - 0.4, u, a], [x1 + 0.4, u, a], [x1 + 0.4, v, b], [x0 - 0.4, v, b], [[0, s], [l, s], [l, s + d], [0, s + d]]); if (i > 2 && i < P.length - 2) for (const x of [-58, -43, -28, -13, 0.5]) D.face('translucide', [x - 1.6, u + 0.06, a], [x + 1.6, u + 0.06, a], [x + 1.6, v + 0.06, b], [x - 1.6, v + 0.06, b]); s += d; }
    for (const x of [x0, x1]) for (let i = 1; i < P.length; i++) { const [a, u] = P[i - 1], [b, v] = P[i]; D.face('toleClaire', [x, 0, a], [x, 0, b], [x, v, b], [x, u, a], [[a, 0], [b, 0], [b, v], [a, u]]); const n = Math.sign(x); D.face('#3f78a8', [x + n * 0.42, u - 0.5, a], [x + n * 0.42, v - 0.5, b], [x + n * 0.42, v + 0.02, b], [x + n * 0.42, u + 0.02, a]); }
    D.mur('toleClaire', [x0, P[0][0]], [x1, P[0][0]], 0, 3.2); D.mur('toleClaire', [x1, P[11][0]], [x0, P[11][0]], 0, 3.4);
    if (!loin) for (const x of [-50, -30, -10]) D.boite('grisSombre', 2.2, 2.3, 0.1, x, 0, P[0][0] + 0.06);
    // Tribune arrondie côté stade
    bloc(D, [[-35, -87.8], [-1, -87.8], [-5.4, -90.6], [-12.1, -93.2], [-19, -94.7], [-24.4, -95.3], [-29.6, -95.4], [-32.3, -92.3]], 0, 5.4, 'toleClaire', 'etancheite');
    return O.fusion(D.fin());
  };
  Object.assign(MODELES, { flandres, 'flandres-bleue': bleue });
})();
