/*
 * Autour du rond-point Guillain, d'après photos : siège du Grand Port Maritime, immeuble de bureaux à tour vitrée, pavillon et sa halle
 * bleue, monument à Guillain. Contours de l'IGN en mètres depuis (655900, 7105200) : x vers l'est, z vers le sud.
 */
(() => {
  const { X, O, PI, Dessin, matiere, MAT, m, deux, bloc, lettres } = Monuments3D.outils, { MODELES, STATUES } = Monuments3D;
  Object.assign(MAT, {
    travertin: () => m('#cbbfa8', { ...deux, roughness: 0.85 }), panneauBeige: () => m('#c9c1b4', { ...deux, roughness: 0.8 }), corten: () => m('#6b3a28', { ...deux, roughness: 0.9 }),
    bleuBardage: () => m('#3a62a6', { ...deux, roughness: 0.5, metalness: 0.15 }), brunSombre: () => m('#3a2f2c', { ...deux, roughness: 0.8 }), granitRose: () => m('#b98a78', { ...deux, roughness: 0.7 }),
    vitreBleue: () => m('#5f8fb5', { ...deux, roughness: 0.08, metalness: 0.6, emi: '#ffdca4', emissiveIntensity: 0.4 }), cremePavillon: () => m('#ddd7c9', { ...deux, roughness: 0.9 }),
  });
  /** Contour lu en mètres est nord, tourné pour que chaque côté regarde dehors. */
  const lire = (s) => { const l = s.split(',').map((p) => p.trim().split(' ').map(Number)); let a = 0; l.forEach((p, i) => { const q = l[(i + 1) % l.length]; a += p[0] * q[1] - q[0] * p[1]; }); if (a < 0) l.reverse(); return l.map(([e, n]) => [e, -n]); };
  const cotes = (D, P, f) => P.forEach((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 0.3) f(D.sous(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])), l, i, a, b); });
  const ruban = (E, x0, x1, y, h, pas, cadre = 'blanc', verre = 'vitrage', z = 0.04) => { const l = x1 - x0; if (l < 0.5) return; E.boite(cadre, l + 0.1, h + 0.12, 0.06, (x0 + x1) / 2, y - 0.06, z - 0.02); E.boite(verre, l, h, 0.08, (x0 + x1) / 2, y, z); const n = Math.max(1, Math.round(l / pas)); for (let i = 0; i <= n; i++) E.boite(cadre, 0.09, h, 0.14, x0 + (l * i) / n, y, z); };

  /** Siège du Grand Port Maritime : barre de cinq niveaux aux allèges ocre, aile arrière, auvent d'acier rouillé. */
  MODELES['port-siege'] = (loin) => {
    const D = new Dessin(), A = lire('16.5 97.5, 59.4 73.6, 64.9 83.1, 22 107'), B = lire('45 94.3, 56.9 87.5, 77 124.3, 65.4 130.9'), C = lire('31.4 101.7, 41.5 96.2, 61.1 131.4, 51.5 137.2'), H = 18.2;
    bloc(D, C, 0, 3.9, 'travertin', 'plinthe'); bloc(D, B, 0, 15, 'travertin', 'plinthe'); bloc(D, A, 0, H, 'travertin', 'plinthe');
    const etages = (P, n, y0, hf, large) => cotes(D, P, (E, l, i) => {
      if (l < 13 && !large) { E.boite('travertin', l, 0.4, 0.3, l / 2, y0 + n * hf, 0.05); return; }
      for (let k = 0; k < n; k++) { const y = y0 + k * hf; E.boite('#a88a58', l - 2.4, hf - 2, 0.08, l / 2, y + 0.05, 0.02); if (!loin) for (let q = 0, t = Math.round((l - 2.4) / 1.35); q < t; q++) E.boite(q % 2 ? '#8f7040' : '#c2a871', 0.62, hf - 2.35, 0.05, 1.9 + ((l - 2.4) * q) / t, y + 0.2, 0.07); ruban(E, 1.2, l - 1.2, y + hf - 1.9, 1.75, 1.35); }
      for (let q = 0; q <= Math.round(l / 5.4); q++) E.boite('travertin', 0.28, n * hf, 0.3, Math.min(l - 0.2, Math.max(0.2, (q * l) / Math.round(l / 5.4))), y0, 0.08);
      for (const x of [0.6, l - 0.6]) E.boite('travertin', 1.2, H - 0.4 - (P === B ? 3.2 : 0), 0.4, x, 0, 0.1);
    });
    etages(A, 4, 3.9, 3.5); etages(B, 3, 3.9, 3.5);
    cotes(D, A, (E, l, i, a, b) => {
      if (l < 40) return; const sud = b[0] > a[0] && b[1] > a[1]; if (!sud) return;
      for (let q = 0; q < 14; q++) E.boite('brunSombre', l / 14 - 0.5, 3, 0.1, (l * (q + 0.5)) / 14, 0.3, 0.03);
      E.boite('travertin', l * 0.56, 0.5, 1.5, l * 0.3, 14.2, 0.7); E.boite('travertin', l * 0.56, 0.5, 1.5, l * 0.3, 17.7, 0.7); for (const u of [0.02, 0.58]) E.boite('travertin', 0.5, 3.6, 1.5, l * u + 0.25, 14.4, 0.7); ruban(E, l * 0.03 + 0.4, l * 0.57, 15.1, 2.1, 1.35, 'blanc', 'vitrage', 1.2); // attique en avancée, sur la gauche
      E.boite('brunSombre', 15.5, 0.9, 5.4, l * 0.33, 3.5, 2.7); lettres(E, 'GRAND PORT MARITIME DE DUNKERQUE', 14.4, 0.62, l * 0.33, 3.95, 5.45, '#f2f0ea'); for (const u of [-7.2, 7.2]) E.boite('brunSombre', 0.3, 3.5, 0.3, l * 0.33 + u, 0, 5.1);
      if (!loin) [[0.04, ['#2a3f8a']], [0.27, ['#23408f', '#eeeeee', '#c8323a']], [0.52, ['#2a3f8a']]].forEach(([u, c]) => { E.k.cyl(0.06, 6, MAT.blanc(), l * u, H + 3, -2, 'y', 0.05, 6); c.forEach((q, k) => E.boite(q, 0.6, 1.2, 0.03, l * u + 0.35 + k * 0.6, H + 4.6, -2)); });
    });
    // Palissade basse d'acier rouillé le long de l'allée et stèle d'entrée
    if (!loin) { D.k.bar([7.7, 0.75, -81.8], [50.6, 0.75, -57.9], 0.05, matiere('corten'), 4); for (let i = 0; i <= 60; i++) { const t = i / 60; D.boite('corten', 0.34, 1.5, 0.06, 7.7 + 42.9 * t, 0, -81.8 + 23.9 * t, -0.508); } D.boite('corten', 1.9, 3.4, 0.4, 8.5, 0, -76, -0.508); }
    return O.fusion(D.fin());
  };

  /** Bureaux du rond-point : bandeaux de panneaux beiges, tour ronde de verre bleu à l'angle, hublots au rez-de-chaussée. */
  MODELES['bureaux-guillain'] = (loin) => {
    const D = new Dessin(), H = 14.6, l0 = [
      lire('147 -15.3, 149.9 -9.9, 140.4 -4.7, 142 -1.5, 132.3 3.7, 130.6 0.5, 113.9 9.5, 102 15.8, 95.4 14, 101.1 5.3, 100.5 4.3, 126.8 -9.8, 128 -7.7, 135 -11.5, 133.6 -13.4, 144.8 -19.4'),
      lire('102 15.8, 101.5 21.5, 118.6 35.2, 112.2 43.2, 111.9 43.6, 98 32.6, 86.6 23.6, 93 18'),
      lire('149.9 -9.9, 144.8 -19.4, 159.3 -27.1, 164.4 -26, 182 -1.6, 181.2 -0.9, 184.4 3.4, 186.2 4.2, 203.2 27.6, 203.1 32.6, 195.1 42.7, 186.6 36, 191.4 29.8, 177.4 10.6, 173.3 4.8, 159.1 -14.8'),
      lire('111.9 43.6, 118.6 35.2, 135.5 48.6, 137.8 45.8, 146.3 52.6, 144.1 55.4, 160.6 68.6, 167 60.5, 175.6 67.2, 164.8 81, 159.5 81.6, 136.1 63, 137.5 61.1, 131.4 56.2, 129.9 58'),
    ];
    for (const P of l0) {
      bloc(D, P, 0, H, 'panneauBeige', 'plinthe');
      cotes(D, P, (E, l) => {
        if (l < 1.8) return;
        E.boite('blanc', l, 3.3, 0.06, l / 2, 0, 0.01); for (let e = 0; e < 3; e++) { const y = 3.6 + e * 3.65; E.boite('panneauBeige', l + 0.25, 1.5, 0.45, l / 2, y - 0.15, 0.2); E.boite('#a49b8c', l + 0.27, 0.05, 0.46, l / 2, y + 0.6, 0.21); ruban(E, 0.15, l - 0.15, y + 1.45, 1.85, 1.5, 'blanc', 'vitreBleue', 0.08); } E.boite('panneauBeige', l + 0.25, 1.05, 0.45, l / 2, H - 0.85, 0.2);
        if (loin) return; const n = Math.floor(l / 5.2); for (let k = 0; k < n; k++) { const x = (l * (k + 0.5)) / n; if (k % 4 === 2) ruban(E, x - 1.9, x + 1.9, 0.9, 1.7, 1.2); else { E.k.add(new X.TorusGeometry(0.72, 0.1, 6, 22), MAT.blanc(), x, 1.75, 0.07); E.k.add(new X.CircleGeometry(0.68, 22), MAT.vitreBleue(), x, 1.75, 0.06); } }
      });
    }
    { const c = [95.2, -18.2], r = 6.9, T = 17.2, K = D.k; K.add(new X.CylinderGeometry(r, r, T, 32, 1, true), MAT.vitreBleue(), c[0], T / 2, c[1]); K.cyl(r + 0.3, 0.45, MAT.panneauBeige(), c[0], T + 0.1, c[1], 'y', r + 0.3, 32); if (!loin) { for (let i = 0; i < 24; i++) { const a = (i * PI) / 12; K.box(0.08, T, 0.12, MAT.blanc(), c[0] + Math.sin(a) * r, T / 2, c[1] + Math.cos(a) * r, a); } for (let y = 1.7; y < T; y += 1.75) K.add(new X.TorusGeometry(r + 0.03, 0.05, 4, 40), MAT.blanc(), c[0], y, c[1], PI / 2); }
      for (let i = 0; i < 3; i++) K.cyl(8.6 - i * 0.5, 0.16, MAT.socle(), c[0] - 0.8, 0.08 + i * 0.16, c[1] + 0.6, 'y', 8.6 - i * 0.5, 32); }
    return O.fusion(D.fin());
  };

  /** Pavillon crème au toit débordant, prolongé d'une boîte d'acier rouillé. */
  MODELES['pavillon-guillain'] = (loin) => {
    const D = new Dessin(), P = lire('-9 18.2, -18.1 25.6, -39 30.7, -43 23, -46 15.9, -39.3 11.8, -34.9 9.5, -30.4 7.2, -26 4.9, -18.8 1.8, -14.1 10.8'), C = lire('-39 30.7, -18.1 25.6, -14.8 31.8, -32.5 41'), H = 4.6;
    bloc(D, P, 0, H, 'cremePavillon', 'ardoise'); const cx = -27, cz = -16;
    { const R = P.map(([x, z]) => [cx + (x - cx) * 1.07, cz + (z - cz) * 1.09]); bloc(D, R, H, H + 0.45, 'brunSombre', 'plinthe'); }
    cotes(D, P, (E, l) => { if (l < 4) return; const n = Math.max(1, Math.round(l / 6)); for (let i = 0; i < n; i++) ruban(E, (l * i) / n + l / n * 0.2, (l * (i + 1)) / n - l / n * 0.2, 1.2, 1.9, 1.1, 'anthracite' in MAT ? 'anthracite' : 'grisSombre'); });
    bloc(D, C, 0, 5.4, 'corten', 'corten'); cotes(D, C, (E, l) => { if (l < 10) return; ruban(E, 1, l - 1.2, 0.15, 3.3, 1.7, 'corten', 'vitrage', 0.06); });
    if (!loin) [[-6, -33, ['#23408f', '#eeeeee', '#c8323a']], [-1.5, -27.5, ['#2a3f8a', '#2a3f8a']]].forEach(([x, z, c]) => { D.k.cyl(0.07, 8.5, MAT.blanc(), x, 4.25, z, 'y', 0.05, 8); c.forEach((q, i) => D.boite(q, 0.5, 1.4, 0.03, x + 0.32 + i * 0.5, 6.9, z)); });
    return O.fusion(D.fin());
  };

  /** Halle bleue : deux étages de verre dans une ossature bleue, posés sur un rez-de-chaussée brun en retrait. */
  MODELES['halle-bleue'] = (loin) => {
    const D = new Dessin(), P = lire('-46.5 44.9, -79.4 67.6, -97.4 30.3, -61.2 13.2'), H = 11.6, R = 3.5, cx = P.reduce((t, p) => t + p[0], 0) / 4, cz = P.reduce((t, p) => t + p[1], 0) / 4;
    bloc(D, P.map(([x, z]) => [cx + (x - cx) * 0.94, cz + (z - cz) * 0.94]), 0, R, 'brunSombre', 'brunSombre'); bloc(D, P, R, H, 'vitreBleue', 'zincClair' in MAT ? 'zincClair' : 'plinthe'); { const s = new X.Shape(P.map((p) => new X.Vector2(p[0], -p[1]))); D.k.add(new X.ShapeGeometry(s), matiere('bleuBardage'), 0, R, 0, -PI / 2); }
    cotes(D, P, (E, l) => {
      E.boite('bleuBardage', l + 0.2, 0.9, 0.35, l / 2, R - 0.1, 0.1); E.boite('bleuBardage', l + 0.2, 1.1, 0.35, l / 2, H - 1, 0.1); E.boite('bleuBardage', l, 0.3, 0.2, l / 2, 7.4, 0.06); const n = Math.round(l / 1.7); for (let i = 0; i <= n; i++) E.boite(i % 6 ? 'inox' : 'bleuBardage', i % 6 ? 0.08 : 0.35, H - R, 0.2, (l * i) / n, R, 0.05);
      E.boite('#4a4a4e', l * 0.17, 2.9, 0.16, l * 0.52, 7.7, 0.1); for (const u of [0, 0.25, 0.5, 0.75, 1]) E.boite('bleuBardage', 0.4, R, 0.4, l * (0.03 + u * 0.94), 0, -0.3); if (!loin) ruban(E, l * 0.4, l * 0.62, 0.1, 2.8, 1.5, 'blanc', 'vitrage', -1);
    });
    return O.fusion(D.fin());
  };

  /** Monument à Florent Guillain : homme debout de bronze sur un haut socle de granit rose, figure assise au pied. */
  STATUES.guillain = () => {
    const D = new Dessin(), g = '#4a4a44', K = D.k, b = () => m(g, { roughness: 0.55, metalness: 0.4 });
    D.boite('granitRose', 4.2, 0.4, 4.2, 0, 0, 0); D.boite('granitRose', 3, 0.7, 3, 0, 0.4, 0); D.boite('granitRose', 1.7, 3.7, 1.7, 0, 1.1, 0); D.boite('granitRose', 2, 0.35, 2, 0, 4.8, 0);
    const y = 5.15; for (const s of [-1, 1]) K.cyl(0.15, 1.05, b(), s * 0.17, y + 0.52, 0, 'y', 0.17, 8); K.cyl(0.42, 1.25, b(), 0, y + 1.5, -0.03, 'y', 0.34, 10); K.add(new X.SphereGeometry(0.36, 10, 8), b(), 0, y + 2.1, 0).scale.set(1.15, 0.6, 0.8); K.add(new X.SphereGeometry(0.19, 10, 8), b(), 0, y + 2.52, 0.02); K.bar([0.4, y + 2.1, 0], [0.5, y + 1.3, 0.12], 0.1, b(), 6); K.bar([-0.4, y + 2.1, 0], [-0.3, y + 1.45, 0.34], 0.1, b(), 6);
    { const x = 0.35, z = 1.35, u = 1.1; K.cyl(0.42, 0.7, b(), x, u + 0.35, z, 'y', 0.34, 10); K.cyl(0.24, 0.75, b(), x, u + 1, z - 0.12, 'y', 0.2, 8); K.add(new X.SphereGeometry(0.17, 8, 7), b(), x, u + 1.52, z - 0.08); K.bar([x - 0.2, u + 1.2, z], [x - 0.75, u + 0.85, z + 0.2], 0.08, b(), 6); K.add(new X.SphereGeometry(0.34, 8, 6), b(), x - 0.85, u + 0.3, z + 0.1); }
    return O.fusion(D.fin());
  };
})();
