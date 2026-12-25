/*
 * Sanitaires publics de l'angle des rues Thévenet et des Chaudronniers, derrière l'église Saint-Éloi. L'IGN n'en donne que le contour, sans
 * hauteur : le toit clair à 2,60 m, son avancée en pointe vers la rue et le tambour rond à 3,50 m viennent du LiDAR et de quatre vues
 * aériennes (2009 à 2021). Aucune photo des murs n'a été trouvée : façade, portes et fenêtres sont supposées.
 * Repère : x vers l'est, z vers le sud, mètres, depuis le centre du tambour.
 */
(() => {
  const { X, O, PI, Dessin, matiere, MAT, m, deux, bloc, lettres } = Monuments3D.outils, { MODELES } = Monuments3D;
  Object.assign(MAT, {
    toitSanitaire: () => m('#dcdad2', { ...deux, roughness: 0.95 }), riveSanitaire: () => m('#efeee9', { ...deux, roughness: 0.7 }), murSanitaire: () => m('#d9d2c2', { ...deux, roughness: 0.92 }), dallageSanitaire: () => m('#b9b2a5', { ...deux, roughness: 0.96 }), soubassement: () => m('#8d8a83', { ...deux, roughness: 0.95 }),
    opaline: () => m('#cfe0e2', { ...deux, roughness: 0.25, emi: '#fff2d2', emissiveIntensity: 0.6 }), porteSanitaire: () => m('#2f5f73', { ...deux, roughness: 0.5 }), sousToit: () => m('#f3f1ea', { ...deux, roughness: 0.85, emi: '#fff0cf', emissiveIntensity: 0.35 }),
  });
  const plat = (D, l, y, mat) => { const s = new X.Shape(l.map((p) => new X.Vector2(p[0], -p[1]))); D.k.add(new X.ShapeGeometry(s), matiere(mat), 0, y, 0, -PI / 2); };
  const pan = (D, A, B, d = 0) => { const ry = Math.atan2(-(B[1] - A[1]), B[0] - A[0]), E = D.sous((A[0] + B[0]) / 2 + Math.sin(ry) * d, (A[1] + B[1]) / 2 + Math.cos(ry) * d, ry); E.w = Math.hypot(B[0] - A[0], B[1] - A[1]); return E; };
  /** Arc de rayon r, d'un angle à l'autre en degrés depuis l'est, dans le sens inverse des aiguilles. */
  const arc = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * PI) / 180; return [Math.cos(t) * r, -Math.sin(t) * r]; });
  // Du sud-ouest au nord-ouest par l'est, vu de dessus
  const TOIT = [...arc(5.4, 236, 302, 7), [6, 2.6], [7.5, 0.4], [6.4, -2.4], ...arc(5.4, 52, 146, 10), [-6.9, -2.9], [-7.6, 0.3], [-6.4, 3.4]];
  const MURS = [...arc(4.8, 238, 318, 7), ...arc(4.8, 42, 144, 9), [-6.4, -2.4], [-7, 0.3], [-6, 2.9]];
  const tour = (l, f) => l.forEach((p, i) => f(p, l[(i + 1) % l.length], i));

  MODELES['sanitaires-thevenet'] = (loin) => {
    const D = new Dessin(), H = 2.62, S = H - 0.3;
    // Dallage au pied des murs : il enveloppe tout le contour IGN, que la vue 3D laisse sombre au sol
    bloc(D, [[-8, 0.5], [-6.7, 3.6], [-6.1, 4.3], [-1.5, 5.5], [-0.6, 5.6], [0.8, 5.8], [2.2, 5.2], [3, 4.8], [4.9, 3.8], [6.3, 2.7], [7.9, 0.4], [6.7, -2.5], [3.7, -4.5], [2.7, -5], [1.9, -5.4], [0.4, -5.9], [-2.1, -6], [-4.9, -4.9], [-7.2, -3], [-8, 0.3]], -0.4, 0.05, 'dallageSanitaire', 'dallageSanitaire');
    // Murs, soubassement et bandeau vitré sous la toiture
    bloc(D, MURS, -0.4, S, 'murSanitaire', 'murSanitaire');
    tour(MURS, (a, b, i) => {
      const E = pan(D, a, b); E.boite('soubassement', E.w + 0.04, 0.55, 0.08, 0, -0.3, 0.01);
      if (i === 7) return; // façade d'entrée
      if (E.w > 0.7) { E.boite('riveSanitaire', E.w - 0.1, 0.46, 0.1, 0, S - 0.52, 0); E.boite('opaline', E.w - 0.24, 0.32, 0.12, 0, S - 0.45, 0.01); if (!loin) for (const u of [-1, 0, 1]) E.boite('soubassement', 0.03, S - 0.8, 0.03, (u * E.w) / 3, 0.25, 0.02); }
    });
    // Toiture : dalle claire débordante, sous-face éclairée
    plat(D, TOIT, H, 'toitSanitaire'); plat(D, TOIT, S, 'sousToit'); tour(TOIT, (a, b) => D.mur('riveSanitaire', a, b, S, H + 0.05));
    // Tambour central, son relevé et sa cuvette
    { const n = loin ? 20 : 36, E = arc(3.1, 0, 360, n), I = arc(2.82, 0, 360, n);
      for (let i = 0; i < n; i++) { const [a, b, c, d] = [E[i], E[i + 1], I[i + 1], I[i]]; D.mur('riveSanitaire', a, b, H, 3.5); D.mur('riveSanitaire', d, c, 3.18, 3.5); D.face('riveSanitaire', [a[0], 3.5, a[1]], [b[0], 3.5, b[1]], [c[0], 3.5, c[1]], [d[0], 3.5, d[1]]); if (!loin && i % 3 === 1) { const P = pan(D, a, b, 0.01); P.boite('opaline', P.w * 0.86, 0.42, 0.03, 0, H + 0.24, 0); } }
      plat(D, I.slice(0, n), 3.2, 'toitSanitaire'); D.k.cyl(0.3, 0.24, matiere('riveSanitaire'), 0, 3.32, 0, 'y', 0.22, 14); D.k.cyl(0.09, 0.5, MAT.metal(), 1.3, 3.45, -0.9, 'y', 0.09, 8); }
    // Entrée à l'est, sous l'avancée : femmes, accès PMR, hommes
    { const A = MURS[7], B = MURS[8], E = pan(D, A, B, 0.02), y = 2.08;
      for (const [x, l, t] of [[-2.05, 1, 'FEMMES'], [0, 1.15, 'PMR'], [2.05, 1, 'HOMMES']]) { E.boite('riveSanitaire', l + 0.16, y + 0.08, 0.08, x, 0, 0); E.boite('porteSanitaire', l, y, 0.1, x, 0, 0.01); E.boite('metal', 0.04, 0.5, 0.06, x + l * 0.36, 0.85, 0.05); if (!loin) lettres(E, t, l * 0.86, 0.17, x, 1.62, 0.07, '#ffffff'); }
      if (!loin) { E.boite('porteSanitaire', 0.42, 0.56, 0.03, 1.03, 1.2, 0.01); lettres(E, 'LUN – SAM', 0.36, 0.09, 1.03, 1.58, 0.04, '#ffffff'); lettres(E, '9 h – 19 h', 0.36, 0.09, 1.03, 1.38, 0.04, '#ffffff'); }
      for (const [x, z] of [[6.3, 1.6], [6.5, -1.5]]) D.k.cyl(0.07, S, MAT.blanc(), x, S / 2, z, 'y', 0.07, 10);
      for (const [a, b] of [[[6, 2.6], [7.5, 0.4]], [[7.5, 0.4], [6.4, -2.4]]]) { const P = pan(D, a, b, 0.03); lettres(P, 'TOILETTES', 1.7, 0.24, 0, H - 0.13, 0, '#2f5f73'); } }
    return O.fusion(D.fin());
  };
})();
