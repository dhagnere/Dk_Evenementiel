/*
 * Équipements des communes associées, d'après photos de rue : mairies de Saint-Pol-sur-Mer, de Petite-Synthe et de Fort-Mardyck, centre
 * Jean-Cocteau, centre Romain-Rolland, piscine Auguste-Delaune, hôtel de ville de Coudekerque-Branche. Repère : x vers la droite de qui regarde la façade, z vers la rue ;
 * les emprises sont celles de l'IGN, tournées dans ce repère.
 */
(() => {
  const { X, O, PI, Dessin, matiere, MAT, m, deux, bloc, lettres, drapeau, FR, EU } = Monuments3D.outils, { MODELES } = Monuments3D;
  const maconnerie = (c) => () => m(c, { ...deux, roughness: 0.92, map: MAT.briqueJaune().map });
  Object.assign(MAT, {
    briqueSable: maconnerie('#957f57'), briqueOrangee: maconnerie('#a56b42'), briqueGrise: maconnerie('#4a4a50'), briqueSang: maconnerie('#8c4033'),
    betonBanche: () => m('#aba397', { ...deux, roughness: 0.95 }), betonOmbre: () => m('#8f887c', { ...deux, roughness: 0.95 }), betonClair: () => m('#c9c1b2', { ...deux, roughness: 0.9 }),
    terreCuite: () => m('#b45f36', { ...deux, roughness: 0.8 }), bruneCuite: () => m('#6b5a4e', { ...deux, roughness: 0.8 }), aileMetal: () => m('#8d959a', { ...deux, roughness: 0.45, metalness: 0.4 }),
    turquoiseMenuiserie: () => m('#4f9a92', { ...deux, roughness: 0.6 }), bardagePale: () => m('#a4aab0', { ...deux, roughness: 0.55, metalness: 0.15 }), jauneAuvent: () => m('#e8b52a', { ...deux, roughness: 0.5 }),
    zincNoir: () => m('#34383c', { ...deux, roughness: 0.65, metalness: 0.15 }), brunToit: () => m('#6b4a3a', { ...deux, roughness: 0.85 }), creme2: () => m('#dccf9f', { ...deux, roughness: 0.85 }), vertPanneau: () => m('#6d8580', { ...deux, roughness: 0.5 }),
  });
  /** Fenêtre rectangulaire à menuiserie : centre x, bas y. */
  const baie = (E, x, y, w, h, { c = 'blanc', v = 'vitrage', n = 2, t = 1, z = 0.05 } = {}) => { E.boite(c, w + 0.14, h + 0.14, 0.08, x, y - 0.07, z - 0.02); E.boite(v, w, h, 0.08, x, y, z); for (let i = 1; i < n; i++) E.boite(c, 0.08, h, 0.12, x - w / 2 + (w * i) / n, y, z); for (let i = 1; i <= t; i++) E.boite(c, w, 0.08, 0.12, x, y + (h * i) / (t + 1), z); };
  /** Baie cintrée : allège, carreaux et arc de brique. */
  const cintree = (E, x, y, w, h, { arc = 'briqueSang', c = 'blanc', v = 'vitrage', z = 0.05, loin } = {}) => { const r = w / 2; E.boite(v, w, h - r * 0.5, 0.08, x, y, z); const o = E.demi(v, x, y + h - r * 0.5, r, z + 0.04, 12); o.scale.y = 0.5; if (loin) return; for (const u of [-0.5, 0, 0.5]) E.boite(c, 0.09, h - r * 0.5 + (u ? 0 : r * 0.45), 0.12, x + u * (w - 0.09), y, z); E.boite(c, w, 0.08, 0.12, x, y + h * 0.66, z); const a = E.arc(arc, x, y + h - r * 0.5, r, r + 0.24, 0.12, 0, 10); a.scale.y = 0.62; E.boite('pierre', w + 0.4, 0.14, 0.24, x, y - 0.14, 0.05); };

  /** Mairie de Saint-Pol-sur-Mer : pavillon central à pignon et clocheton, deux pavillons d'angle à pignon, ailes surélevées d'un étage de verre. */
  MODELES['mairie-saint-pol'] = (loin) => {
    const D = new Dessin(), B = 'briqueSable', R = 'briqueSang', T = 'tuileOrange';
    // Partie arrière, à toit plat
    bloc(D, [[-9.6, -17.3], [11, -17.3], [11, -4.7], [-9.6, -4.7]], 0, 9.4, B, 'plinthe'); { const E = D.sous(11, -17.3, PI); for (let i = 0; i < 6; i++) for (const y of [1, 4.2]) baie(E, 1.8 + i * 3.4, y, 1.5, 1.8); }
    // Pavillons d'angle
    for (const [x0, x1, z0, z1] of [[-23.9, -14.3, -5.7, 4], [16, 26, -5, 4]]) {
      const w = x1 - x0, x = (x0 + x1) / 2, H = 7.4, F = 11.6; bloc(D, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], 0, H, B, 'plinthe');
      for (const [z, r] of [[z1, 0], [z0, PI]]) {
        const E = D.sous(x, z, r); E.plaque(B, [[-w / 2, H], [w / 2, H], [0, F]], 0); E.boite(R, w + 0.1, 0.28, 0.14, 0, 3.85, 0.02); E.boite(R, w + 0.1, 0.2, 0.14, 0, 0.9, 0.02); E.boite('pierre', w + 0.1, 0.16, 0.18, 0, H - 0.5, 0.02);
        for (const s of [-1, 1]) { E.k.bar([s * (w / 2 + 0.25), H - 0.1, 0.1], [0, F + 0.15, 0.1], 0.13, MAT.briqueSang(), 4); for (const d of [-0.75, 0.75]) { cintree(E, s * 2.3 + d, 1.35, 1.1, 2.1, { loin }); cintree(E, s * 2.3 + d, 4.4, 1.05, 2, { loin }); } if (!loin) for (let i = 0; i < 5; i++) E.boite(R, 0.42, 0.42, 0.1, s * (0.5 + i * 0.82), H + 2.7 - i * 0.72, 0.02, 0, 0, PI / 4); }
        E.k.add(new X.CircleGeometry(0.5, 18), MAT.vitrage(), 0, 8.4, 0.05); if (!loin) E.k.add(new X.TorusGeometry(0.58, 0.12, 6, 20), MAT.briqueSang(), 0, 8.4, 0.05);
      }
      for (const [xa, r, l] of [[x1, PI / 2, z1 - z0], [x0, -PI / 2, z1 - z0]]) { const E = D.sous(xa, (z0 + z1) / 2, r); E.boite(R, l, 0.28, 0.12, 0, 3.85, 0.02); for (const u of [-2.6, 0, 2.6]) { cintree(E, u, 1.35, 1.05, 2.1, { loin }); cintree(E, u, 4.4, 1, 2, { loin }); } }
      const y = H - 0.25, a = z1 + 0.4, b = z0 - 0.4, e = w / 2 + 0.45; D.pan([x - e, y, b], [x - e, y, a], [x, F + 0.1, a], [x, F + 0.1, b], T); D.pan([x + e, y, a], [x + e, y, b], [x, F + 0.1, b], [x, F + 0.1, a], T);
    }
    // Ailes : rez-de-chaussée de brique, étage de verre
    for (const [x0, x1] of [[-14.3, -6.6], [8.2, 16]]) {
      const w = x1 - x0, E = D.sous((x0 + x1) / 2, 3.6); bloc(D, [[x0, 3.6], [x1, 3.6], [x1, -4.7], [x0, -4.7]], 0, 4.1, B, 'plinthe'); bloc(D, [[x0, 3.4], [x1, 3.4], [x1, -4.6], [x0, -4.6]], 4.1, 7.5, 'vitreBleue', 'zincNoir');
      E.boite('zincNoir', w, 0.35, 0.3, 0, 4.05, 0); E.boite('zincNoir', w, 0.3, 0.4, 0, 7.4, -0.05); E.boite(R, w, 0.2, 0.1, 0, 0.9, 0.02); for (let i = 0; i < 4; i++) cintree(E, (i - 1.5) * (w / 4), 1.35, 1.1, 2.1, { loin }); if (!loin) for (let i = 0; i <= 5; i++) E.boite('inox', 0.08, 3.1, 0.1, -w / 2 + (w * i) / 5, 4.35, -0.16);
    }
    // Pavillon central
    { const x = 0.9, w = 14.8, H = 8, z = 4.8; bloc(D, [[x - w / 2, 4], [x + w / 2, 4], [x + w / 2, -5], [x - w / 2, -5]], 0, H, B, 'plinthe'); const E = D.sous(x, z), p = 4.6;
      for (const s of [-1, 1]) E.mur(B, [s * p, 0], [s * p, -0.8], 0, H + 1.4); E.plaque(B, [[-p, 0], [p, 0], [p, 8.9], [3.7, 8.9], [3.7, 10], [2.7, 10], [2.7, 11.1], [1.7, 11.1], [1.7, 12.2], [0.8, 12.2], [0.8, 13.1], [-0.8, 13.1], [-0.8, 12.2], [-1.7, 12.2], [-1.7, 11.1], [-2.7, 11.1], [-2.7, 10], [-3.7, 10], [-3.7, 8.9], [-p, 8.9]], 0);
      for (const s of [-1, 1]) [[4.15, 8.9, 0.95], [3.2, 10, 1.05], [2.2, 11.1, 1.05], [1.25, 12.2, 0.95]].forEach(([u, y, l]) => E.boite('pierre', l + 0.1, 0.16, 0.7, s * u, y, -0.25));
      for (const y of [4.3, 8.05]) E.boite(R, p * 2 + 0.1, 0.24, 0.12, 0, y, 0.02);
      for (const u of [-2.5, 0, 2.5]) cintree(E, u, 5, 1.45, 2.7, { loin }); E.k.add(new X.CircleGeometry(0.62, 20), MAT.vitrage(), 0, 9.9, 0.05); if (!loin) E.k.add(new X.TorusGeometry(0.72, 0.13, 6, 22), MAT.pierre(), 0, 9.9, 0.05);
      // Clocheton de pierre
      E.boite('pierre', 1.3, 0.5, 0.9, 0, 13.1, -0.3); for (const s of [-1, 1]) E.boite('pierre', 0.28, 1.4, 0.8, s * 0.48, 13.6, -0.3); E.boite('pierre', 1.4, 0.25, 1, 0, 15, -0.3); { const c = E.k.add(new X.ConeGeometry(0.85, 1.3, 4), MAT.pierre(), 0, 15.9, -0.3); c.rotation.y = PI / 4; } E.k.cyl(0.24, 0.5, MAT.bronze(), 0, 14.2, -0.3, 'y', 0.14, 10);
      for (const s of [-1, 1]) for (const u of [5.3, 6.6]) { cintree(D.sous(x, 4), s * u, 1.35, 0.95, 2.1, { loin }); cintree(D.sous(x, 4), s * u, 4.8, 0.9, 2.2, { loin }); }
      const e = w / 2 + 0.4; D.pan([x - e, H - 0.2, 4.4], [x + e, H - 0.2, 4.4], [x + e - 3, 12, -0.5], [x - e + 3, 12, -0.5], T); D.pan([x + e, H - 0.2, -5.4], [x - e, H - 0.2, -5.4], [x - e + 3, 12, -0.5], [x + e - 3, 12, -0.5], T); for (const s of [-1, 1]) D.pan([x + s * e, H - 0.2, 4.4 * s], [x + s * e, H - 0.2, -5 * s], [x + s * (e - 3), 12, -0.5], [x + s * (e - 3), 12, -0.5], T);
      D.pan([x - 3.9, 8.9, 0], [x - 3.9, 8.9, z - 0.1], [x, 12.8, z - 0.1], [x, 12.8, -0.5], T); D.pan([x + 3.9, 8.9, z - 0.1], [x + 3.9, 8.9, 0], [x, 12.8, -0.5], [x, 12.8, z - 0.1], T);
      // Porche de verre et son bandeau
      const P = D.sous(x, z); P.boite('vitrage', 9.6, 3.2, 2.6, 0, 0.25, 1.4); for (let i = 0; i <= 8; i++) P.boite('zincNoir', 0.1, 3.2, 0.1, -4.8 + i * 1.2, 0.25, 2.72); P.boite('zincNoir', 10.4, 0.85, 3.2, 0, 3.4, 1.55); lettres(P, 'LIBERTÉ - ÉGALITÉ - FRATERNITÉ', 8.6, 0.46, 0, 3.83, 3.17, '#f4f2ea'); P.boite('ombre', 2.2, 2.5, 0.08, 0, 0.25, 2.74); P.boite('socle', 14, 0.15, 6, 0, 0, 2.6); P.boite('socle', 13, 0.12, 5, 0, 0.13, 2.2);
      if (!loin) [[-3.7, FR], [-1.25, EU], [1.25, ['#f0c419', '#1b1a1c', '#f0c419']], [3.7, FR]].forEach(([u, c]) => drapeau(P, u, 4.3, 0.5, 3.4, c)); }
    return O.fusion(D.fin());
  };

  /** Centre Jean-Cocteau : béton banché à nervures diagonales, baies jumelles cintrées de brique ; long toit brun sur un mur de brique à hublots. */
  MODELES['centre-cocteau'] = (loin) => {
    const D = new Dessin(), B = 'betonBanche', H = 8.2;
    const corps = [[15, 4.5], [14.9, -0.5], [15, -5.9], [15.8, -5.9], [16.2, -12], [15.2, -12], [15.2, -16.7], [-16.9, -16.7], [-16.9, -11.5], [-18.4, -11.5], [-17.2, -5.5], [-16.8, -1], [-17, 5], [-17.6, 5], [-18.2, 9.2], [15.6, 9.2]];
    bloc(D, corps, 0, H, B, 'plinthe');
    // Nervures en diagonale, coupées aux bords du panneau
    const nervures = (E, x0, x1, y0, y1, s, pas = 0.85) => { const h = y1 - y0; for (let t = x0 - h; t < x1; t += pas) { const a = Math.max(x0, t), z = Math.min(x1, t + h); if (z - a < 0.3) continue; const p = (x) => [s > 0 ? x : x0 + x1 - x, y0 + (x - t), 0.05]; E.k.bar(p(a), p(z), 0.055, MAT.betonOmbre(), 4); } };
    /** Trois hautes baies cintrées de brique ; haut : ciel ouvert sous l'acrotère. */
    const trio = (E, x, haut, n = 3) => { for (let i = 0; i < n; i++) { const u = x + (i - (n - 1) / 2) * 1.75, r = 0.62, yh = haut ? 7.1 : 6.3; E.boite('briqueOrangee', 1.6, yh - 1, 0.12, u, 1, 0.02); E.arc('briqueOrangee', u, yh, r, 0.8, 0.12, -0.02, 12); E.boite('noir', 1.16, 1.9, 0.1, u, 1.15, 0.06); E.boite(haut ? 'noir' : 'verriere', 1.16, yh - 4.3, 0.1, u, 4.3, 0.06); E.demi(haut ? 'verreClair' : 'verriere', u, yh, r, 0.1, 12); if (!loin) E.boite('blanc', 0.05, 1.9, 0.06, u, 1.15, 0.12); } };
    const cote = (x, r) => { // façades de béton, rue Lamartine et à l'opposé
      const E = D.sous(x, 0, r), s = r > 0 ? 1 : -1; E.g.position.set(x, 0, 0);
      trio(E, s * -7.6, true); trio(E, s * -2, false); if (loin) return;
      nervures(E, s > 0 ? 6.2 : -16.4, s > 0 ? 11 : -11.4, 0.3, H, s); nervures(E, s > 0 ? 11.4 : -11, s > 0 ? 16.4 : -6.2, 0.3, H, -s);
    };
    cote(15.95, PI / 2); cote(-17.3, -PI / 2);
    for (const [x, r, s] of [[16.25, PI / 2, 1], [-18.45, -PI / 2, -1]]) { const E = D.sous(x, 0, r); for (const y of [2.6, 5.4]) E.boite('noir', 1.1, 1.7, 0.1, s * 11, y, 0.04); E.boite('briqueOrangee', 1.6, 1.1, 0.12, s * 11, 4.3, 0.04); E.boite('briqueOrangee', 1.7, 4.6, 0.1, s * 11, 2.55, 0.01); E.demi('noir', s * 11, 7.1, 0.55, 0.1, 12); E.arc('briqueOrangee', s * 11, 7.1, 0.55, 0.85, 0.1, 0.02, 12); }
    // Arrière, boulevard de l'Aurore : baies cintrées et entrée
    { const E = D.sous(-0.8, -16.75, PI); for (const u of [-11.5, -4, 11.5]) trio(E, u, u < 0); if (!loin) { nervures(E, 1, 7.5, 3.6, H, 1); } E.boite('vitrage', 5, 2.7, 0.12, 4.3, 0, 0.05); for (let i = 0; i <= 4; i++) E.boite('briqueOrangee', 0.14, 2.7, 0.16, 1.8 + i * 1.25, 0, 0.07); E.boite('betonClair', 6.4, 0.45, 1.8, 4.3, 2.8, 0.9); lettres(E, 'CENTRE JEAN COCTEAU', 6, 0.55, 4.3, 3.65, 0.12, '#3a2f28'); }
    // Aile au long toit brun, posée sur des consoles de béton, mur de brique à hublots
    { const z = 15.9, x0 = -17, x1 = 15.2, w = x1 - x0, xm = (x0 + x1) / 2; bloc(D, [[x0, z - 1.2], [x1, z - 1.2], [x1, 9], [x0, 9]], 0, 5.4, 'briqueOrangee', 'plinthe'); const E = D.sous(xm, z - 1.2);
      D.pan([x0 - 0.3, 5, z + 0.5], [x1 + 0.3, 5, z + 0.5], [x1 + 0.3, 8, 9], [x0 - 0.3, 8, 9], 'brunToit'); if (!loin) for (let i = 1; i < 9; i++) { const v = i / 9; D.boite('#53392c', w + 0.6, 0.05, 0.05, xm, 5 + 3 * v, z + 0.5 - (z + 0.5 - 9) * v); }
      for (const s of [x0, x1]) D.mur(B, [s, z + 0.3], [s, 9], 4.7, 5.05, 8);
      E.boite('betonClair', w, 0.3, 1.8, 0, 2.95, 0.8); E.boite('betonClair', w, 1, 0.14, 0, 3.4, 1.5); if (!loin) for (let i = 0; i < 6; i++) E.boite('noir', 3.2, 0.24, 0.05, -w / 2 + (w * (i + 0.5)) / 6, 4.65, 1.55);
      const n = 6; for (let i = 0; i <= n; i++) { const x = Math.max(-w / 2 + 0.25, Math.min(w / 2 - 0.25, -w / 2 + (w * i) / n)); E.boite('betonClair', 0.42, 3, 0.5, x, 0, 0.2); E.k.bar([x, 2.6, 0.3], [x, 4.7, 1.7], 0.2, MAT.betonClair(), 4); }
      for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n; E.boite('betonClair', 1.7, 1.7, 0.12, x, 0.95, 0.03); E.k.add(new X.TorusGeometry(0.66, 0.12, 6, 22), MAT.brunToit(), x, 1.8, 0.1); E.k.add(new X.CircleGeometry(0.62, 22), MAT.noir(), x, 1.8, 0.1); if (!loin) for (let q = -2; q <= 2; q++) E.boite('inox', 1.1, 0.05, 0.05, x, 1.78 + q * 0.2, 0.13); } }
    return O.fusion(D.fin());
  };

  /** Auvent en vague : profil sinueux de largeur w, avancée d, liseré jaune. */
  const vague = (E, x, y, w, d, z0, a = 0.45, ep = 0.18) => { const n = 14, h = (u) => y + a * Math.sin(u * 2 * PI + 0.6); for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, xa = x + (u0 - 0.5) * w, xb = x + (u1 - 0.5) * w, ya = h(u0), yb = h(u1), P = (X, Y, Z) => [X, Y, Z]; E.face('jauneAuvent', P(xa, ya - ep, z0 + d), P(xb, yb - ep, z0 + d), P(xb, yb + ep, z0 + d), P(xa, ya + ep, z0 + d)); E.face('bardagePale', P(xa, ya, z0 + d), P(xb, yb, z0 + d), P(xb, yb, z0), P(xa, ya, z0)); } for (const u of [0, 1]) { const X0 = x + (u - 0.5) * w; E.face('jauneAuvent', [X0, h(u) - ep, z0], [X0, h(u) - ep, z0 + d], [X0, h(u) + ep, z0 + d], [X0, h(u) + ep, z0]); } };

  /** Centre Romain-Rolland, avenue Maurice-Berteaux : longue halle au socle de brique noire, travées de verre turquoise, auvents en vague. */
  MODELES['romain-rolland'] = (loin) => {
    const D = new Dessin(), S = 'briqueGrise', T = 'bardagePale', BC = 'betonClair';
    bloc(D, [[-34.2, 20.9], [23.6, 20.9], [23.6, -14.6], [8, -14.6], [8, -15.3], [-34.2, -15.3]], 0, 11.4, T, 'plinthe'); bloc(D, [[23.6, 21], [56, 21], [56, 10], [23.6, 10]], 0, 11.4, T, 'plinthe');
    bloc(D, [[11.6, -15], [36, -15], [36.4, -38.2], [16.8, -38.2], [16.7, -23.8], [12, -23.7]], 0, 6.8, T, 'plinthe'); bloc(D, [[53.4, 16], [75.3, 16], [75.5, -34.9], [53.5, -34.6]], 0, 13.4, T, 'plinthe'); bloc(D, [[56, 23.6], [76.9, 23.6], [76.8, 15.9], [56, 15.9]], 0, 12, 'vitrage', 'plinthe');
    /** Travées d'une façade de la halle : l longueur, z plan. */
    const travees = (E, l, n, portes = []) => {
      const p = l / n; E.boite(S, l, 3.1, 0.24, l / 2, 0, 0.02); E.boite(BC, l, 0.35, 0.5, l / 2, 11.1, 0.1); E.boite('vitrage', l - 0.4, 1.25, 0.1, l / 2, 9.7, 0.04); if (!loin) for (let i = 0; i <= l / 1.6; i++) E.boite('turquoiseMenuiserie', 0.09, 1.25, 0.14, Math.min(l - 0.2, 0.2 + i * 1.6), 9.7, 0.06); E.boite(BC, l, 0.22, 0.3, l / 2, 9.45, 0.06);
      if (!loin) for (let y = 3.6; y < 9.3; y += 0.55) E.boite('#8c939a', l, 0.05, 0.03, l / 2, y, 0.02);
      for (let i = 0; i <= n; i++) E.boite(BC, 0.42, 11.1, 0.34, Math.max(0.2, Math.min(l - 0.2, i * p)), 0, 0.12);
      for (let i = 0; i < n; i++) { const x = (i + 0.5) * p; if (i % 3 !== 1) { E.boite('vitrage', p - 1, 5.4, 0.1, x, 3.7, 0.05); for (let q = 0; q <= 4; q++) E.boite('turquoiseMenuiserie', 0.11, 5.4, 0.16, x - (p - 1) / 2 + ((p - 1) * q) / 4, 3.7, 0.07); for (const y of [3.65, 5.4, 7.2, 9]) E.boite('turquoiseMenuiserie', p - 1, 0.11, 0.16, x, y, 0.07); } if (!loin && !portes.includes(i)) for (const u of [-1.5, 1.5]) { E.boite('turquoiseMenuiserie', 0.95, 0.95, 0.1, x + u, 1.35, 0.12); E.boite('vitrage', 0.72, 0.72, 0.1, x + u, 1.46, 0.15); } }
      for (const i of portes) { const x = (i + 0.5) * p; E.boite('inox', 6.2, 2.7, 0.12, x, 0, 0.14); for (let q = 0; q <= 6; q++) E.boite('noir', 0.08, 2.7, 0.14, x - 3.1 + q * 1.03, 0, 0.18); vague(E, x, 3.5, 11, 2.4, 0.2, 0.4); for (const u of [-4.6, 4.6]) E.k.cyl(0.08, 3.4, MAT.inox(), x + u, 1.7, 2.3, 'y', 0.08, 8); }
    };
    travees(D.sous(-34.2, 20.95), 90, 14, [3, 7]);
    { const E = D.sous(8, -15.35, PI); travees(E, 42, 7); }
    { const E = D.sous(-34.25, -15.3, -PI / 2); travees(E, 36.2, 6); }
    // Hublots cerclés vers le sud de la façade
    if (!loin) [['#e8b52a', 47.5], ['#c43a2f', 49.7], ['#2f62a6', 51.9], ['#e8b52a', 54.1]].forEach(([c, x]) => { D.k.add(new X.TorusGeometry(0.72, 0.13, 6, 24), matiere(c), x, 6.1, 21.35); D.k.add(new X.CircleGeometry(0.7, 24), MAT.vitrage(), x, 6.1, 21.34); });
    // Grande salle : murs sud et arrière
    for (const [x, z, r, l] of [[75.5, 16, PI / 2, 51], [75.5, -34.9, PI, 22], [53.4, -34.6, -PI / 2, 44]]) { const E = D.sous(x, z, r); E.boite(S, l, 3.1, 0.2, l / 2, 0, 0.02); E.boite(BC, l, 0.4, 0.4, l / 2, 13.05, 0.06); E.boite('vitrage', l - 1, 1.3, 0.1, l / 2, 11.4, 0.04); for (let i = 0; i <= Math.round(l / 7); i++) E.boite(BC, 0.4, 13, 0.3, Math.max(0.2, Math.min(l - 0.2, (i * l) / Math.round(l / 7))), 0, 0.1); if (!loin) for (let y = 3.6; y < 11.2; y += 0.55) E.boite('#8c939a', l, 0.05, 0.03, l / 2, y, 0.02); }
    // Entrée sud : hall de verre, marches, deux vagues dont une au-dessus du toit, mur courbe
    { const E = D.sous(56, 23.65); for (let i = 0; i <= 10; i++) E.boite('turquoiseMenuiserie', 0.14, 12, 0.2, i * 2.09, 0, 0.04); for (const y of [0, 3, 6, 9, 11.8]) E.boite('turquoiseMenuiserie', 20.9, 0.16, 0.2, 10.45, y, 0.04); E.boite(BC, 0.8, 12, 0.8, 0.4, 0, 0.1); E.boite(BC, 0.8, 12, 0.8, 20.5, 0, 0.1);
      vague(E, 10, 4, 16, 4.6, 0, 0.6, 0.22); vague(E, 11, 13.4, 24, 7, -4, 0.8, 0.28); for (const u of [3, 8, 13.5, 18.5]) { E.k.cyl(0.13, 13, MAT.inox(), u, 6.5, 2.4, 'y', 0.13, 8); } for (const u of [3.4, 16.6]) E.k.cyl(0.1, 3.8, MAT.inox(), u, 1.9, 4.2, 'y', 0.1, 8);
      for (let i = 0; i < 5; i++) E.boite('socle', 17 - i * 0.5, 0.16, 5.4 - i * 0.7, 10, i * 0.16, 2.8 - i * 0.35); lettres(E, 'CENTRE ROMAIN ROLLAND', 11, 0.95, 10, 5.4, 0.2, '#f4f2ea');
      const c = E.k.add(new X.CylinderGeometry(6, 6, 10, 24, 1, true, PI * 0.15, PI * 0.6), MAT.bardagePale(), 18, 5, -4); c.rotation.y = 0.35; }
    return O.fusion(D.fin());
  };

  /** Piscine Auguste-Delaune : longue toiture basse à une pente, bandes de lanterneaux, murs crème nervurés. */
  MODELES['piscine-delaune'] = (loin) => {
    const D = new Dessin(), x0 = -27.9, x1 = 18.8, za = 8.6, zb = -13.7, ya = 3.1, yb = 6.2, y = (z) => ya + ((za - z) / (za - zb)) * (yb - ya);
    const mur = (a, b) => D.mur('creme2', a, b, 0, y(a[1]) - 0.1, y(b[1]) - 0.1); const P = [[x0, za], [x1, za], [x1, -5.9], [14, -5.9], [14, zb], [-21.3, zb], [-21.3, -5.9], [x0, -5.9]]; P.forEach((p, i) => mur(p, P[(i + 1) % P.length]));
    D.pan([x0 - 0.8, ya, za + 0.9], [x1 + 0.8, ya, za + 0.9], [x1 + 0.8, y(-5.9), -6.2], [x0 - 0.8, y(-5.9), -6.2], 'brunToit'); D.pan([-22, y(-5.9), -6.2], [14.8, y(-5.9), -6.2], [14.8, yb + 0.1, zb - 0.6], [-22, yb + 0.1, zb - 0.6], 'brunToit');
    D.boite('brunToit', x1 - x0 + 1.6, 0.55, 0.12, (x0 + x1) / 2, ya - 0.45, za + 0.9); D.boite('brunToit', 36.8, 0.5, 0.12, -3.6, yb - 0.35, zb - 0.6);
    const inc = Math.atan2(yb - ya, za - zb); if (!loin) for (const z of [4.6, 0, -4.4, -9]) for (let i = 0; i < 11; i++) { const x = (z < -5 ? -19 : -24.5) + i * (z < -5 ? 3.1 : 4); D.boite('blanc', 1.7, 0.22, 1.5, x, y(z) + 0.02, z, 0, inc); D.boite('verriere', 1.45, 0.1, 1.25, x, y(z) + 0.2, z, 0, inc); }
    if (!loin) for (let i = 0; i < 24; i++) { const x = x0 - 0.8 + (i + 0.5) * 2.01; D.k.bar([x, y(za + 0.9) + 0.05, za + 0.9], [x, y(-6.2) + 0.07, -6.2], 0.03, matiere('#53392c'), 4); }
    const E = D.sous(x0, za), l = x1 - x0; E.boite('brunSombre', l, 0.35, 0.12, l / 2, 0, 0.03); for (let i = 0; i < 18; i++) { const x = 1.4 + i * 2.55; if (x > l - 1) break; if (i === 12 || i === 13) { E.boite('briqueSang', 2.4, 2.4, 0.12, x, 0, 0.05); continue; } E.boite('vertPanneau', 2.4, 0.9, 0.08, x, 0.35, 0.04); E.boite('vitrage', 2.4, 1.2, 0.08, x, 1.3, 0.04); E.boite('blanc', 0.1, 2.3, 0.14, x - 1.27, 0.35, 0.06); }
    lettres(E, 'PISCINE AUGUSTE DELAUNE', 9, 0.42, 31.5, 2.72, 0.98, '#f4f2ea'); if (!loin) for (const [x, z, r, n, d] of [[x1, za, PI / 2, 24, 0.6], [14, zb, PI, 58, 0.6], [x0, -5.9, -PI / 2, 24, 0.6]]) { const F = D.sous(x, z, r); for (let i = 0; i < n; i++) F.boite('#c8bb8a', 0.07, 2.7, 0.05, 0.3 + i * d, 0.2, 0.02); }
    { const F = D.sous(14, -13.7, PI); F.boite('brunPorte', 1.8, 2.2, 0.1, 6, 0, 0.05); F.boite('vitrage', 12, 1, 0.1, 20, 3.6, 0.04); for (let i = 0; i <= 8; i++) F.boite('blanc', 0.09, 1, 0.14, 14 + i * 1.5, 3.6, 0.06); }
    return O.fusion(D.fin());
  };

  /** Mairie de Petite-Synthe : bloc de trois niveaux, socle de brique rouge, étages de panneaux clairs, entrée vitrée en retrait. */
  MODELES['mairie-petite-synthe'] = (loin) => {
    const D = new Dessin(), x0 = -4.9, x1 = 23.4, z0 = -11.8, z1 = 11.6, H = 12, G = 3.9, C = '#d4d3cd', xv = 9.2;
    bloc(D, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], G, H, C, 'plinthe'); bloc(D, [[xv, z1 - 0.05], [x1 - 0.05, z1 - 0.05], [x1 - 0.05, z0 + 0.05], [xv, z0 + 0.05]], 0, G, 'briqueSang', 'plinthe'); bloc(D, [[x0 + 0.05, z1 - 2.2], [xv, z1 - 2.2], [xv, z0 + 0.05], [x0 + 0.05, z0 + 0.05]], 0, G, 'zincNoir', 'plinthe');
    bloc(D, [[-8.8, 4.8], [-4.9, 4.8], [-4.9, -10.8], [-8.8, -10.8]], 0, G + 0.3, 'zincNoir', 'plinthe'); { const E = D.sous(-8.8, -10.8, -PI / 2); for (let i = 0; i < 4; i++) baie(E, 2.4 + i * 3.6, 1.1, 1.8, 1.6, { c: 'noir', n: 2, t: 0 }); }
    { const s = new X.Shape([[x0, z1], [xv, z1], [xv, z1 - 2.3], [x0, z1 - 2.3]].map((p) => new X.Vector2(p[0], -p[1]))); D.k.add(new X.ShapeGeometry(s), matiere('blanc'), 0, G, 0, -PI / 2); }
    const etages = (E, l, n, sauf = () => false, rez = true) => { E.boite('blanc', l + 0.1, 0.22, 0.24, l / 2, G - 0.1, 0.04); E.boite('blanc', l + 0.2, 0.4, 0.3, l / 2, H - 0.3, 0.05); const p = l / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * p; if (sauf(i)) continue; if (!loin) for (const u of [-0.5, 0.5]) E.boite('#b9b8b1', 0.04, H - G, 0.03, x + u * p, G, 0.01); baie(E, x, G + 1, 1.35, 1.9, { c: 'zincNoir', v: 'verreVert', n: 1, t: 0 }); baie(E, x, G + 4.9, 1.35, 1.9, { c: 'zincNoir', n: 1, t: 0 }); E.boite('#8f9694', 1.35, 1.9, 0.05, x, G + 2.95, 0.02); if (rez && i % 2 === 0) baie(E, x, 1.1, 1.5, 1.6, { c: 'zincNoir', n: 1, t: 0 }); } };
    etages(D.sous(x0, z1), 28.3, 10, (i) => i < 5, false); etages(D.sous(x1, z1, PI / 2), 23.4, 8); etages(D.sous(x1, z0, PI), 28.3, 10); etages(D.sous(x0, z0, -PI / 2), 23.4, 8, undefined, false); { const E = D.sous(xv, z1); for (const u of [2.4, 6.2, 10, 12.8]) baie(E, u, 1.1, 1.5, 1.6, { c: 'zincNoir', n: 1, t: 0 }); }
    // Entrée : marches, rez-de-chaussée vitré en retrait, grande verrière à l'étage
    { const E = D.sous(x0 + 7.1, z1), w = 11.4; E.boite('vitrage', w, H - G - 1, 0.14, 0, G + 0.4, 0.05); for (let i = 0; i <= 6; i++) E.boite('zincNoir', 0.12, H - G - 1, 0.2, -w / 2 + (i * w) / 6, G + 0.4, 0.08); for (const y of [G + 0.4, G + 2.6, G + 4.8, H - 0.7]) E.boite('zincNoir', w, 0.12, 0.2, 0, y, 0.08);
      E.boite('fume', 12.8, 3.2, 0.1, 0, 0.45, -2.14); for (let i = 0; i <= 9; i++) E.boite('noir', 0.1, 3.4, 0.14, -6.4 + (i * 12.8) / 9, 0.4, -2.1); for (const u of [-6.8, 0, 6.8]) E.boite(C, 0.45, G, 0.45, u, 0, -0.3); lettres(E, 'MAIRIE DE PETITE-SYNTHE', 7.6, 0.42, 0, G + 0.02, 0.2, '#33383c'); for (let i = 0; i < 3; i++) E.boite('socle', 14 - i * 0.4, 0.15, 4.4 - i * 0.6, 0, i * 0.15, 0.2 - i * 0.3);
      if (!loin) { drapeau(E, -9.4, 0, 3, 7, FR); drapeau(E, -8, 0, 3, 7, EU); [['#c8463a', -5.4], ['#d8ab2f', 5.6], ['#2f6f9f', 9.4]].forEach(([c, x]) => { E.k.cyl(0.42, 0.8, matiere(c), x, 0.4, 5.2, 'y', 0.6, 14); E.k.add(new X.SphereGeometry(0.62, 10, 8), MAT.herbe(), x, 1.05, 5.2); }); } }
    return O.fusion(D.fin());
  };

  /** Mairie de Fort-Mardyck : volume de zinc noir en surplomb au toit penché, loge creusée, liaison vitrée, aile blanche et rotonde. */
  MODELES['mairie-fort-mardyck'] = (loin) => {
    const D = new Dessin(), N = 'zincNoir', a = 8.4, b = 19, z1 = 12.8, z0 = -16.3, G = 3.2;
    // Rez-de-chaussée en retrait, étage de zinc, toit qui monte vers la gauche
    bloc(D, [[a + 0.6, z1 - 3.4], [b - 1.6, z1 - 3.4], [b - 1.6, z0 + 0.4], [a + 0.6, z0 + 0.4]], 0, G, N, 'plinthe'); { const c = [[a, z1], [b, z1], [b, z0], [a, z0]]; const h = (x) => (x < 12 ? 7.4 + (x - a) * 0.32 : 8.6 - (x - 12) * 0.2); const s = new X.Shape(c.map((p) => new X.Vector2(p[0], -p[1]))); D.k.add(new X.ShapeGeometry(s), matiere('ombre'), 0, G, 0, -PI / 2);
      D.mur(N, [b, z1], [b, z0], G, h(b)); D.mur(N, [a, z0], [a, z1], G, h(a)); D.plaque(N, [[a, G], [b, G], [b, h(b)], [12, 8.6], [a, h(a)]], z0); D.plaque(N, [[a, G], [b, G], [b, h(b)], [12, 8.6], [a, h(a)]], z1, [[[12.8, 4.3], [18.4, 4.3], [18.4, 6.9], [12.8, 7.9]]]);
      D.pan([a, h(a), z1], [12, 8.6, z1], [12, 8.6, z0], [a, h(a), z0], N); D.pan([12, 8.6, z1], [b, h(b), z1], [b, h(b), z0], [12, 8.6, z0], N);
      // Loge : fond clair vitré, bac de fleurs
      D.boite('blanc', 5.8, 3.8, 0.1, 15.6, 4.2, z1 - 1.9); D.boite('vitrage', 2, 2.2, 0.1, 16.8, 4.7, z1 - 1.8); D.boite('blanc', 0.1, 3.6, 1.9, 12.8, 4.3, z1 - 0.95); D.boite(N, 5.8, 0.1, 1.9, 15.6, 4.2, z1 - 0.95); D.boite(N, 5.7, 0.6, 0.5, 15.6, 4.1, z1 + 0.1); if (!loin) for (let i = 0; i < 9; i++) D.k.add(new X.SphereGeometry(0.33, 7, 5), MAT.herbe(), 13.1 + i * 0.62, 4.78, z1 + 0.12);
      const E = D.sous(0, z1); baie(E, 10, 4.5, 1.7, 1.9, { c: 'noir', n: 1, t: 0 }); 'MAIRIE'.split('').forEach((c, i) => lettres(E, c, 0.5, 0.6, 12, 7.4 - i * 0.62, 0.06, '#e9eaea')); if (!loin) { for (let x = a + 0.45; x < b; x += 0.45) { const y0 = x > 12.6 && x < 18.6 ? null : G; if (y0) E.boite('#24282c', 0.05, h(x) - G - 0.05, 0.05, x, G, 0.01); } for (const [x, r, l] of [[b, PI / 2, 29.1], [a, -PI / 2, 29.1]]) { const F = D.sous(x, r > 0 ? z1 : z0, r); for (let i = 1; i < 64; i++) F.boite('#24282c', 0.05, h(x) - G, 0.05, i * 0.45, G, 0.01); for (let i = 0; i < 6; i++) baie(F, 3.5 + i * 4.5, 4.6, 1.8, 1.7, { c: 'noir', n: 2, t: 0 }); } }
      D.boite('vitrage', b - a - 2.6, 2.3, 0.1, 13.4, 0.5, z1 - 3.34); for (let i = 0; i <= 5; i++) D.boite('noir', 0.09, 2.6, 0.14, 9.3 + i * 1.64, 0.4, z1 - 3.3); for (const x of [a + 0.3, 12.2, 15.6, b - 0.3]) for (const z of [z1 - 0.4, z1 - 14, z0 + 0.5]) D.boite(N, 0.2, G, 0.2, x, 0, z); }
    // Liaison vitrée et sa devise
    bloc(D, [[-1.5, 12.9], [a, 12.6], [a, 2.8], [-1.5, 2.8]], 0, 3.1, 'vitrage', 'plinthe'); { const E = D.sous(3.4, 12.9); for (let i = 0; i <= 6; i++) E.boite('noir', 0.1, 3, 0.16, -4.9 + i * 1.64, 0, 0.05); E.boite(N, 11, 1.1, 1.6, 0.3, 3, 0.5); lettres(E, 'LIBERTÉ ÉGALITÉ FRATERNITÉ', 8.6, 0.46, 0.2, 3.5, 1.33, '#e9eaea'); if (!loin) drapeau(E, 4.4, 4, -1.5, 5, FR); }
    // Aile blanche, sur la gauche
    bloc(D, [[-19.7, 8.6], [-8.5, 11.2], [-8.5, 4.4], [-19.7, 1.8]], 0, 3.2, 'blanc', 'plinthe'); bloc(D, [[-8.5, 11.8], [-1.5, 13.3], [-1.5, 3], [-8.5, 3]], 0, 5.1, 'blanc', 'plinthe'); { const E = D.sous(-19.7, 8.6, -0.228); for (let i = 0; i < 4; i++) baie(E, 1.8 + i * 2.6, 1, 1.6, 1.3, { c: 'noir', n: 2, t: 0 }); }
    // Rotonde, au jardin
    { const c = [-0.9, -3.2], r = 6.6, K = D.k; K.add(new X.CylinderGeometry(r, r, 4.6, 36, 1, true), MAT.blanc(), c[0], 2.3, c[1]); K.cyl(r + 0.35, 0.5, MAT.zincNoir(), c[0], 4.75, c[1], 'y', r + 0.35, 36); K.cyl(r * 0.97, 0.9, MAT.zincNoir(), c[0], 5.4, c[1], 'y', 0.4, 36); if (!loin) for (let i = 0; i < 14; i++) { const t = (i * 2 * PI) / 14; K.box(1.5, 2.2, 0.1, MAT.vitrage(), c[0] + Math.sin(t) * (r + 0.02), 1.9, c[1] + Math.cos(t) * (r + 0.02), t); } bloc(D, [[-4.5, 4.5], [5, 4.5], [5, 1], [-4.5, 1]], 0, 3.1, 'blanc', 'plinthe'); }
    return O.fusion(D.fin());
  };

  /** Hôtel de ville de Coudekerque-Branche : murs plissés de terre cuite, façade de verre sur la place de la République, grande aile de métal en guise de toit. Repère du nord : x vers l'est, z vers le sud. */
  MODELES['mairie-coudekerque'] = (loin) => {
    const D = new Dessin(), H = 13.6, P = '17.4 0.6,18.6 2.8,16 9,16.6 10.2,14.7 15.7,13.7 16.7,14.7 18.5,11.6 26.9,-29.2 10.9,-25.9 2.7,-24 1.9,-21.7 -4.4,-20.4 -5.1,-17.9 -11.7,-15.6 -12.5,-15.2 -13.5,-11.1 -15.3,-3.7 -12.5,-1.4 -13.5,7.6 -10,8.6 -7.7,16 -4.8,17.9 -0.6'.split(',').map((q) => q.split(' ').map(Number)).map(([e, n]) => [e, -n]).reverse();
    let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; }); if (a > 0) P.reverse(); // chaque côté regarde dehors
    bloc(D, P, 0, H, 'terreCuite', 'plinthe');
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), E = D.sous(p[0], p[1], Math.atan2(-(q[1] - p[1]), q[0] - p[0]));
      if (l > 30) { // place de la République
        E.boite('vitrage', l - 8, H - 1.4, 0.2, l / 2 , 1.4, 0.05); E.boite('zincNoir', l - 8, 1.4, 0.5, l / 2, 0, 0.15); const n = 22; for (let k = 0; k <= n; k++) E.boite('inox', 0.1, H - 1.4, 0.3, 4 + ((l - 8) * k) / n, 1.4, 0.1); for (let y = 1.4; y < H; y += 3) E.boite('inox', l - 8, 0.16, 0.34, l / 2, y, 0.1); for (const x of [2, l - 2]) for (const y of [1.2, 4.5, 7.8, 10.8]) baie(E, x, y, 2, 1.7, { c: 'noir', n: 2, t: 0 });
        E.boite('noir', 4.4, 3, 0.2, l / 2, 1.4, 0.2); for (let k = 0; k < 8; k++) E.boite('socle', 9, 0.18, 4.4 - k * 0.5, l / 2, k * 0.18, 2.4 - k * 0.25); lettres(E, 'HÔTEL DE VILLE', 9, 0.95, l / 2, 5.2, 0.4, '#f4f2ea'); if (!loin) [[-9, FR], [-10.6, EU], [-12.2, FR]].forEach(([x, c]) => drapeau(E, l / 2 + x, 0, 7, 9, c)); return;
      }
      if (l < 2.2) return; const n = Math.max(1, Math.round(l / 3.4)), e = l / n; for (let k = 0; k < n; k++) { const x = (k + 0.5) * e, w = Math.min(2.2, e - 0.9); E.boite('bruneCuite', w, H - 0.8, 0.06, x, 0.4, 0.01); for (const y of [1.2, 4.4, 7.6, 10.7]) baie(E, x, y, w - 0.15, 1.75, { c: 'noir', n: 2, t: 0, z: 0.06 }); }
      if (!loin) for (let y = 0.8; y < H; y += 0.8) E.boite('#a4552f', l, 0.03, 0.02, l / 2, y, 0.005);
    });
    // Aile de métal : plan incliné qui monte vers la place et déborde
    const u = [0.931, -0.365], v = [-0.365, -0.931], c = [-5.5, -4.5], pt = (s, t, y) => [c[0] + u[0] * s + v[0] * t, y, c[1] + u[1] * s + v[1] * t], y = (t) => 14.6 + (t + 18) * 0.075;
    { const S = 25, A = -19.5, B = 21, k = [pt(-S, A, y(A)), pt(S, A, y(A)), pt(S, B, y(B)), pt(-S, B, y(B))], b = k.map((q) => [q[0], q[1] - 0.45, q[2]]); D.face('aileMetal', ...k); D.face('aileMetal', b[3], b[2], b[1], b[0]); for (let i = 0; i < 4; i++) D.face('zincNoir', b[i], b[(i + 1) % 4], k[(i + 1) % 4], k[i]);
      if (!loin) for (let i = 0; i <= 16; i++) { const s = -S + (2 * S * i) / 16; D.k.bar(pt(s, A, y(A) - 0.5), pt(s, B, y(B) - 0.5), 0.09, MAT.inox(), 4); }
      for (const s of [-20, -10, 0, 10, 20]) D.k.bar(pt(s, 15, 10.5), pt(s, 19.5, y(19.5) - 0.5), 0.14, MAT.inox(), 6);
      const Q = P.map(([x, z]) => [c[0] + (x - c[0]) * 0.93, c[1] + (z - c[1]) * 0.93]); bloc(D, Q, H, 14.7, 'vitrage', 'plinthe'); }
    return O.fusion(D.fin());
  };
})();
