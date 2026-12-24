/*
 * Môle et Citadelle, d'après photos : maison des Voiles de Légende, bâtiment MREI 1 de l'université, stèles du parc de la Marine.
 * Contours de l'IGN en mètres depuis le point donné dans edifices.js : x vers l'est, z vers le sud.
 */
(() => {
  const { X, O, Dessin, matiere, MAT, m, deux, bloc, lettres } = Monuments3D.outils, { MODELES, STATUES } = Monuments3D;
  Object.assign(MAT, {
    corail: () => m('#b8492f', { ...deux, roughness: 0.6 }), bardageGris: () => m('#9aa0a3', { ...deux, roughness: 0.55, metalness: 0.3 }),
    zincClair: () => m('#c6cbcd', { ...deux, roughness: 0.45, metalness: 0.4 }), noirSocle: () => m('#3b3f43', { ...deux, roughness: 0.9 }),
    pierreGrise: () => m('#8b8a84', { ...deux, roughness: 1 }),
  });
  const lire = (s) => s.split(',').map((p) => { const [e, n] = p.trim().split(' ').map(Number); return [e, -n]; });
  /** Chaque côté d'un contour, dans un repère où x le suit et z regarde dehors. */
  const cotes = (D, P, f) => P.forEach((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 0.05) f(D.sous(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])), l, i, a, b); });
  /** Baie filante : vitre, cadre et montants. */
  const bande = (E, l, y, h, pas, cadre, z = 0.03, traverse = false) => { if (l < 0.35) { E.boite('vitrage', l + 0.02, h, 0.05, l / 2, y, z); return; } E.boite(cadre, l, h + 0.16, 0.06, l / 2, y - 0.08, z - 0.02); E.boite('vitrage', l - 0.08, h, 0.08, l / 2, y, z); const n = Math.max(1, Math.round(l / pas)); for (let i = 1; i < n; i++) E.boite(cadre, 0.07, h, 0.13, (l * i) / n, y, z); if (traverse) E.boite(cadre, l, 0.06, 0.13, l / 2, y + h * 0.55, z); };

  const VOILES = lire('10.2 4.6, 6.9 6, 6.5 6.6, 5.9 7.5, 5 8.7, 4 9.7, 2.9 10.7, 1.7 11.7, 0.2 12.7, -1.1 13.4, -2.4 14.1, -3.2 14.4, -4.7 11.1, -5.6 11.1, -9.3 2.6, -3.2 -0.5, -1.8 -1.1, -1 -2.6, 0.2 -3.2, 1.2 -3.2, 2.1 -2.8, 6.2 -4.6');
  MODELES['voiles-legende'] = (loin) => {
    const D = new Dessin(), R = 3.1, H = 6.5, n = VOILES.length, est = (i) => i === n - 1 || i === n - 2; // côtés du bassin, vitrés au rez-de-chaussée
    bloc(D, VOILES, 0, R, 'corail', 'blanc'); bloc(D, VOILES, R, H, 'blanc', 'plinthe');
    cotes(D, VOILES, (E, l, i) => {
      E.boite('noirSocle', l, 0.35, 0.06, l / 2, 0, 0.02);
      E.boite('blanc', l + 0.3, 0.28, 0.5, l / 2, R - 0.1, 0.2); E.boite('blanc', l + 0.16, 0.24, 0.3, l / 2, H - 0.04, 0.05); // étage en légère saillie, bandeau de toit
      if (est(i)) { bande(E, l - 0.3, 0.35, 2.3, 1.15, 'blanc', 0.03, true); E.boite('corail', l, 0.3, 0.55, l / 2, R - 0.42, 0.2); }
      else if (!loin && l > 2.4) { for (let x = 1; x < l; x += 1) E.boite('noirSocle', 0.025, R - 0.5, 0.02, x, 0.35, 0.02); E.boite('blanc', 1, 2.1, 0.08, l * 0.3, 0.05, 0.03); for (const u of [0.55, 0.8]) E.boite('vitrage', 0.9, 0.55, 0.08, l * u, 2.05, 0.03); }
      if (l > 1.2) bande(E, l - 0.5, R + 0.95, 1.65, 0.85, 'blanc', 0.05, true); else bande(E, l, R + 0.95, 1.65, 0.85, 'blanc', 0.05);
      if (!loin) for (const y of [0.45, 0.95]) E.boite('blanc', l, 0.05, 0.05, l / 2, H + y, -0.15);
      if (!loin) for (let k = 0; k <= Math.round(l / 1.4); k++) E.boite('blanc', 0.05, 0.95, 0.05, Math.min(l, k * 1.4), H + 0.1, -0.15);
    });
    // Mât incliné et portique blanc à l'angle du bassin, pergola sur la terrasse
    D.k.bar([7.6, 0, 6.4], [4.4, 10.8, 2.6], 0.13, matiere('blanc'), 8); D.k.bar([7.6, 0, 6.4], [9.6, 5.8, 1.2], 0.09, matiere('blanc'), 8);
    for (const [x, z] of [[6.6, 5], [10.6, -4]]) D.boite('blanc', 0.2, H, 0.2, x, 0, z);
    for (const [x, z] of [[-6.5, -5], [-2, -7], [-4.6, -9.6], [-0.4, -11.2]]) D.boite('blanc', 0.14, 2.4, 0.14, x, H, z); for (let i = 0; i < 9; i++) D.boite('blanc', 0.08, 0.12, 5, -6.3 + i * 0.78, H + 2.35, -7.2 - i * 0.22, 0.42);
    cotes(D, VOILES, (E, l, i) => { if (i === n - 1) lettres(E, 'THE TALL SHIPS', 4.6, 0.5, l / 2, H - 0.42, 0.24, '#2d3b52'); if (i === 13) { lettres(E, 'VOILES DE LÉGENDE', 5.4, 0.5, l / 2, H - 0.42, 0.24, '#2d3b52'); } });
    return O.fusion(D.fin());
  };

  const MREI = lire('-29.8 -4.2, -18.8 -8.9, -19.7 -10.9, -17.4 -12.4, -15.1 -13.7, -13.3 -11, -11.4 -11.8, -12.1 -15, -9.7 -15.8, -7 -16.5, -6.1 -14.5, 4.9 -19.2, 13.8 1.3, 15.4 4.9, 16.3 7.1, 17.2 10.5, 17.4 13, 17.4 14.7, 17 17.3, 15.7 21.4, 14.4 23.7, 12.5 26.2, 9.1 29.2, 5.7 31, 1.7 32.1, -2.7 32.4, -6.7 31.6, -9.4 30.6, -14.7 27, -17 24.3, -18.8 21.1');
  MODELES.mrei = (loin) => {
    const D = new Dessin(), H = 7.3;
    bloc(D, MREI, 0, H, 'bardageGris', 'blanc');
    cotes(D, MREI, (E, l, i) => {
      E.boite('noirSocle', l + 0.02, 0.75, 0.08, l / 2, 0, 0.02); if (l > 1.1) for (const y of [1.35, 4.55]) bande(E, l > 6 ? l - 0.8 : l, y, 1.65, 1.35, 'grisSombre' in MAT ? 'grisSombre' : 'noirSocle', 0.03);
      if (!loin) for (let y = 0.95; y < H; y += 0.42) E.boite('zincClair', l, 0.025, 0.03, l / 2, y, 0.005);
      E.boite('zincClair', l + 0.5, 0.3, 0.95, l / 2, H - 0.12, 0.25); // rive de toit débordante
      if (i === MREI.length - 1) { lettres(E, 'ULCO', 3.2, 0.95, l * 0.36, 3.75, 0.12, '#1f5fae'); lettres(E, 'MREI 1', 3.4, 0.8, l * 0.7, 3.75, 0.12, '#1f5fae'); E.boite('noirSocle', 2.4, 2.6, 0.12, l * 0.53, 0, 0.05); E.boite('vitrage', 2.1, 2.4, 0.16, l * 0.53, 0.05, 0.05); }
    });
    // Ligne sombre en fer à cheval sur le toit clair
    const c = [-0.6, -6.8], p = []; for (let i = 0; i <= 18; i++) { const a = -0.25 + ((Math.PI + 0.5) * i) / 18; p.push([c[0] + Math.cos(a) * 9.5, c[1] - 6 - Math.sin(a) * 9.5]); }
    for (let i = 1; i < p.length; i++) D.k.bar([p[i - 1][0], H + 0.03, p[i - 1][1]], [p[i][0], H + 0.03, p[i][1]], 0.16, matiere('noirSocle'), 4);
    return O.fusion(D.fin());
  };

  /** Six stèles de pierre brute, par paires en travers de l'allée du parc de la Marine. */
  STATUES.steles = () => {
    const D = new Dessin(), al = (n) => { const v = Math.sin(n * 91.7) * 4375.5; return v - Math.floor(v); };
    [[0, -0.55], [0, 0.55], [25, -0.55], [25.2, 0.55], [-23.6, -0.05], [-23.5, 1.05]].forEach(([x, z], n) => {
      const g = new X.BoxGeometry(0.42, 2.5, 0.74, 2, 9, 3), p = g.attributes.position; // faces taillées à coups irréguliers
      for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = Math.round(p.getX(i) * 50) * 7 + Math.round(y * 50) * 13 + Math.round(p.getZ(i) * 50) * 31 + n * 101; p.setX(i, p.getX(i) + (al(k) - 0.5) * 0.09); p.setZ(i, p.getZ(i) + (al(k + 5) - 0.5) * 0.1); if (y > 1.2) p.setY(i, y - al(k + 9) * 0.16); }
      const q = g.toNonIndexed(); q.computeVertexNormals(); D.k.add(q, matiere('pierreGrise'), x, 1.24, z, 0, (al(n + 40) - 0.5) * 0.12, 0); D.boite('socle', 0.8, 0.06, 1.1, x, 0, z);
    });
    return O.fusion(D.fin());
  };
})();
