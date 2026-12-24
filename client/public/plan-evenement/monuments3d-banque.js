/*
 * Ancienne succursale de la Banque de France, 12 place Jean-Bart (Paul Tournon, 1952-1957). Façade d'après l'élévation de 1953 et les photos
 * de l'Inventaire général des Hauts-de-France (dossier IA00075049, 2025) ; portail de la rue Nationale d'après les mêmes photos. Volumes
 * arrière lus sur la vue aérienne, hauteurs estimées. Repère : x vers la droite de qui regarde la façade, z vers la place ; mètres.
 */
(() => {
  const { X, O, PI, Dessin, matiere, MAT, m, deux, bloc, lettres } = Monuments3D.outils, { MODELES } = Monuments3D;
  Object.assign(MAT, {
    briqueBanque: () => m('#a04934', { ...deux, roughness: 0.92, map: MAT.brique().map }), pierreBanque: () => m('#c9c3b4', { ...deux, roughness: 0.9 }), pierreSale: () => m('#a39c8b', { ...deux, roughness: 0.95 }),
    cuivreVert: () => m('#a9bfb0', { ...deux, roughness: 0.85 }), voletBois: () => m('#6f5648', { roughness: 0.85 }), bronze: () => m('#6a5f49', { roughness: 0.55, metalness: 0.4 }), grille: () => m('#e4e2da', { roughness: 0.6 }),
    fauveNational: () => m('#cdbf9f', { ...deux, roughness: 0.92 }), porteAcajou: () => m('#7a3324', { roughness: 0.6 }), dalleBrune: () => m('#93867a', { ...deux, roughness: 0.95 }), verreToit: () => m('#8fa3a6', { ...deux, roughness: 0.25, metalness: 0.3 }),
  });
  const B = 'briqueBanque', S = 'pierreBanque', L = 17.65, AXES = [-14.5, -10.65, -7.14, -3.55, 0, 3.55, 7.14, 10.65, 14.5], PILES = [-12.33, -8.9, -5.34, -1.76, 1.76, 5.34, 8.9, 12.33], NU = -0.38, HAUT = 13.8;

  /** Fenêtre à linteau et appui de pierre, volet de bois plus ou moins baissé. */
  const fenetre = (D, x, y0, y1, z, n, loin) => {
    const h = y1 - y0, v = h * [1, 0.7, 1, 0.35, 1][n % 5];
    D.boite('ombre', 1.5, h, 0.04, x, y0, z + 0.01); D.boite('verre', 1.36, h - 0.08, 0.04, x, y0 + 0.04, z + 0.03); D.boite('voletBois', 1.34, v, 0.05, x, y1 - v, z + 0.05);
    D.boite(S, 1.74, 0.2, 0.2, x, y1, z + 0.05); D.boite(S, 1.74, 0.16, 0.26, x, y0 - 0.16, z + 0.08);
    if (loin) return;
    for (const u of [-0.72, 0.72]) D.boite(S, 0.1, h, 0.14, x + u, y0, z + 0.04);
    if (v < h - 0.1) D.boite('grille', 0.06, h - v, 0.05, x, y0, z + 0.06);
  };

  const facade = (D, loin) => {
    const z0 = 0;
    // Murs : pleins aux deux bouts, en retrait entre les piles, puis frise d'un seul tenant
    for (const s of [-1, 1]) D.mur(B, s < 0 ? [-L, z0] : [12.33, z0], s < 0 ? [-12.33, z0] : [L, z0], 0, 12.1);
    D.mur(B, [-12.4, NU], [12.4, NU], 0, 12.1); D.mur(B, [-L, z0], [L, z0], 12.1, HAUT);
    D.boite(S, 25.6, 0.2, 0.5, 0, 11.95, -0.17); // bandeau qui relie les chapiteaux
    // Piles à cannelures, flancs biais
    for (const p of PILES) {
      const g = p > -12, d = p < 12;
      D.mur(B, [p - 0.36, z0 + 0.02], [p + 0.36, z0 + 0.02], 0, 11.95);
      if (g) D.mur(B, [p - 0.92, NU], [p - 0.36, z0 + 0.02], 0, 11.95);
      if (d) D.mur(B, [p + 0.36, z0 + 0.02], [p + 0.92, NU], 0, 11.95);
      if (!loin) for (const u of [-0.27, -0.09, 0.09, 0.27]) D.k.cyl(0.085, 11.2, MAT.briqueBanque(), p + u, 6.35, z0 + 0.02, 'y', 0.085, 8);
    }
    // Soubassement, soupiraux
    D.boite('pierreSale', 2 * L, 0.72, 0.5, 0, 0, -0.19);
    AXES.forEach((x, i) => {
      const z = i === 0 || i === 8 ? z0 : NU;
      fenetre(D, x, 9.7, 11.6, z, i * 3 + 1, loin); fenetre(D, x, i === 4 ? 6 : 5.65, 8.1, z, i * 2, loin);
      if (i === 4) return;
      fenetre(D, x, 1.05, 4.3, z, 1, loin);
      if (loin) return;
      for (let k = 0; k < 8; k++) D.boite('grille', 0.045, 3.1, 0.045, x - 0.6 + k * 0.171, 1.1, z + 0.17); for (const y of [1.5, 2.7, 3.9]) D.boite('grille', 1.34, 0.05, 0.05, x, y, z + 0.17);
      for (let k = 0; k < 7; k++) D.boite('grille', 0.035, 0.5, 0.035, x - 0.54 + k * 0.18, 5.7, z + 0.15); D.boite('grille', 1.24, 0.04, 0.04, x, 6.18, z + 0.15);
      D.boite('ombre', 0.85, 0.24, 0.04, x, 0.22, 0.07);
    });
    // Portail de pierre et porte de bronze à deux vantaux
    for (const s of [-1, 1]) { D.boite(S, 0.55, 4.85, 0.62, s * 1.6, 0, 0.02); D.boite(S, 0.4, 4.4, 0.45, s * 1.14, 0, -0.06); }
    D.boite(S, 3.75, 0.62, 0.62, 0, 4.55, 0.02); D.boite(S, 2.72, 0.36, 0.45, 0, 4.27, -0.06); D.boite('pierreSale', 4.05, 0.16, 0.8, 0, 5.17, 0.06);
    D.boite('bronze', 1.9, 4.15, 0.08, 0, 0.18, -0.18); D.boite('pierreSale', 2.6, 0.18, 0.9, 0, 0, 0.25);
    if (!loin) { D.boite('ombre', 0.03, 4.15, 0.02, 0, 0.18, -0.13); for (let k = 0; k < 5; k++) { D.boite('ombre', 1.9, 0.03, 0.02, 0, 0.95 + k * 0.72, -0.13); if (k < 4) D.boite('bronze', 0.4, 0.3, 0.1, 0, 1.2 + k * 0.72, -0.12); } }
    // Frise : lettres dorées, puis corniche sur consoles
    lettres(D, 'B A N Q U E    D E    F R A N C E', 10.2, 0.7, 0, 13, 0.06, '#d8b65c', 'bold');
    if (!loin) for (let x = -L + 0.35; x < L; x += 0.86) D.boite(S, 0.5, 0.3, 0.6, x, HAUT, 0.3);
    D.boite('pierreSale', 2 * L + 0.5, 0.34, 1.05, 0, HAUT + 0.3, 0.35); D.boite(S, 2 * L + 0.6, 0.26, 1.2, 0, HAUT + 0.64, 0.38); D.boite('pierreSale', 2 * L + 0.3, 0.12, 0.9, 0, HAUT + 0.9, 0.25);
  };

  /** Rue Nationale : pavillon de pierre d'un seul niveau, reste de la première banque ; porte en plein cintre entre deux fenêtres grillées. */
  const nationale = (D, w, loin) => {
    const P = 'fauveNational';
    D.boite(P, w, 6.3, 0.3, 0, 0, -0.14); D.boite('pierreSale', w, 1.35, 0.42, 0, 0, -0.1); D.boite(P, w + 0.3, 0.3, 0.75, 0, 6.2, 0.05); D.boite('pierreSale', w + 0.4, 0.16, 0.95, 0, 6.5, 0.1);
    D.boite(P, w, 0.85, 0.35, 0, 6.66, -0.1); D.boite(P, 5, 1.1, 0.5, 0, 6.66, -0.05); D.boite('pierreSale', w + 0.1, 0.12, 0.5, 0, 7.5, -0.1); D.boite('pierreSale', 5.2, 0.12, 0.62, 0, 7.76, -0.05);
    D.boite('porteAcajou', 2.5, 3.5, 0.06, 0, 0.2, 0.05); D.demi('porteAcajou', 0, 3.7, 1.25, 0.08, 18); D.arc(P, 0, 3.7, 1.25, 1.75, 0.22, 0.02, 18); for (const s of [-1, 1]) D.boite(P, 0.5, 3.6, 0.24, s * 1.5, 0.1, 0.1);
    for (const s of [-1, 1]) {
      const x = s * 4.05; D.boite('ombre', 1.4, 2.8, 0.05, x, 2, 0.03); D.boite(P, 1.9, 0.3, 0.24, x, 4.8, 0.08); D.boite(P, 1.9, 0.22, 0.3, x, 1.8, 0.08);
      for (const u of [-0.85, 0.85]) D.boite(P, 0.26, 2.8, 0.2, x + u, 2, 0.06);
      if (!loin) for (let k = 0; k < 8; k++) D.boite('anthracite', 0.04, 2.8, 0.04, x - 0.6 + k * 0.17, 2, 0.12);
      for (const u of [2.35, w / 2 - 0.5]) for (let k = 0; k < (loin ? 0 : 7); k++) D.boite('pierreSale', 0.75, 0.05, 0.05, s * u, 1.9 + k * 0.62, 0.06);
    }
    if (!loin) { D.boite('ombre', 0.03, 3.4, 0.02, 0, 0.2, 0.09); for (const s of [-1, 1]) for (const [y, h] of [[0.5, 1], [1.8, 1.5]]) D.boite('#8d4030', 0.8, h, 0.03, s * 0.6, y, 0.09); }
  };

  MODELES['banque-de-france'] = (loin, b) => {
    const D = new Dessin(), c = Math.cos(b.mon.ry), s = Math.sin(b.mon.ry);
    /** Emprise de l'IGN dans le repère de la façade. */
    let R = b.p[0].map(([x, y]) => { const u = x - b.mon.x, v = y - b.mon.y; return [u * c - v * s, u * s + v * c]; });
    if (Math.hypot(R[0][0] - R[R.length - 1][0], R[0][1] - R[R.length - 1][1]) < 0.05) R = R.slice(0, -1);
    bloc(D, R.map(([x, z]) => [x, Math.min(z, -0.5)]), 0, 5.4, B, 'cuivreVert');
    // Corps principal, puis ailes arrière, un peu plus basses
    const corps = (x0, x1, z0, z1, h) => bloc(D, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], 0, h, B, 'cuivreVert');
    corps(-L, L, -8.4, -0.45, HAUT + 0.5); for (const q of [-1, 1]) { D.mur(B, [q * L, 0], [q * L, -0.5], 0, HAUT + 0.5); }
    corps(-L + 0.1, -5.6, -14.2, -8.4, 11); corps(4.8, L - 0.1, -14.2, -8.4, 11); corps(-5.6, 4.8, -10, -8.4, 11);
    for (const [x0, x1, z] of [[-L, L, -8.4], [-L, -5.5, -14.2], [4.7, L, -14.2], [-5.6, 4.8, -10]]) D.boite(S, x1 - x0 + 0.3, 0.3, 0.6, (x0 + x1) / 2, z === -8.4 ? HAUT + 0.35 : 10.85, z - 0.1);
    if (!loin) for (const [y0, y1] of [[6.2, 7.9], [8.9, 10.3]]) for (const x of [-15, -11.5, -8, 7.5, 11, 14.6]) { const E = D.sous(x, -14.2, PI); E.boite('ombre', 1.3, y1 - y0, 0.05, 0, y0, 0.03); E.boite('voletBois', 1.2, (y1 - y0) * 0.8, 0.05, 0, y0 + (y1 - y0) * 0.2, 0.06); E.boite(S, 1.6, 0.15, 0.2, 0, y0 - 0.15, 0.06); }
    for (const [x, z] of [[-14.2, -2.6], [-6.4, -2.4], [4.4, -2.6], [10.8, -2.6], [15.8, -6.6], [-15.6, -7.4]]) { D.boite(B, 1.3, 1.7, 0.6, x, HAUT + 0.5, z); D.boite(S, 1.45, 0.14, 0.75, x, HAUT + 2.2, z); }
    // Hall du public et salles basses sous verrière, au-dessus du rez-de-chaussée
    for (const [x, z, w, d, h] of [[-0.1, -16.2, 10.4, 12, 1.7], [-12.2, -18, 7, 5.4, 0.5], [9.4, -18, 6.4, 5, 0.5]]) {
      D.boite(S, w + 0.4, h, d + 0.4, x, 5.4, z); D.boite('dalleBrune', w, 0.08, d, x, 5.4 + h, z);
      const y = 5.5 + h, f = 0.55; D.face('verreToit', [x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y + f, z], [x - w / 2, y + f, z]); D.face('verreToit', [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], [x - w / 2, y + f, z], [x + w / 2, y + f, z]);
      if (!loin) for (let k = 0; k <= Math.round(w / 0.9); k++) { const u = x - w / 2 + (w * k) / Math.round(w / 0.9); for (const q of [-1, 1]) D.k.bar([u, y + 0.03, z + (q * d) / 2], [u, y + f + 0.03, z], 0.03, MAT.grille(), 4); }
    }
    // Pavillon de la rue Nationale : façade sur le mur qui regarde la rue, verrière en long sur le toit
    if (R.some((p) => p[0] > 28)) { // l'emprise va bien jusqu'à la rue
      const A = [30.73, -27.6], C = [24.1, -39.4], w = Math.hypot(A[0] - C[0], A[1] - C[1]), n = [A[1] - C[1], C[0] - A[0]].map((v) => v / w), E = D.sous((A[0] + C[0]) / 2 + Math.abs(n[0]) * 0.3, (A[1] + C[1]) / 2 + n[1] * 0.3, Math.atan2(Math.abs(n[0]), n[1]));
      nationale(E, w - 0.1, loin);
      const V = D.sous(17.4, -27.6, Math.atan2(C[0] - A[0], C[1] - A[1])); // verrière, son faîte perpendiculaire à la rue
      for (const q of [-1, 1]) V.face('verreToit', [q * 3.2, 5.6, -6.2], [q * 3.2, 5.6, 6.2], [0, 7, 6.2], [0, 7, -6.2]);
      for (const z of [-6.2, 6.2]) V.plaque('grille', [[-3.2, 5.5], [3.2, 5.5], [0, 7]], z); if (!loin) for (let k = 0; k <= 13; k++) for (const q of [-1, 1]) V.k.bar([q * 3.2, 5.63, -6.2 + k * 0.954], [0, 7.03, -6.2 + k * 0.954], 0.04, MAT.grille(), 4);
    }
    facade(D, loin);
    return O.fusion(D.fin());
  };
})();
