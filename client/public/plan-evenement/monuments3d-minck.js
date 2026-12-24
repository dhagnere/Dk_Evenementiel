/*
 * Place du Minck, d'après photos de rue (2024 et 2025) et vue aérienne : restaurant Le Protocole au bord du bassin, La Halle, aubettes à
 * poissons. Repère : x vers la droite de qui regarde la façade, z vers la rue ; les emprises sont celles de l'IGN.
 */
(() => {
  const { X, O, PI, Dessin, matiere, MAT, m, deux, bloc, lettres } = Monuments3D.outils, { MODELES } = Monuments3D;
  Object.assign(MAT, {
    bardageDore: () => m('#b18c3a', { ...deux, roughness: 0.5, metalness: 0.35 }), bardageDoreClair: () => m('#cba750', { ...deux, roughness: 0.45, metalness: 0.35 }), toitZinc: () => m('#dcdcd8', { ...deux, roughness: 0.8 }),
    rougeAubette: () => m('#a5352b', { ...deux, roughness: 0.6 }), rougeOmbre: () => m('#74241d', { ...deux, roughness: 0.7 }), toileAubette: () => m('#c4b79f', { ...deux, roughness: 0.95 }), betonMat: () => m('#9c988e', { ...deux, roughness: 0.95 }),
    stuc: () => m('#ece9e1', { ...deux, roughness: 0.9 }), boisGris: () => m('#a59a88', { ...deux, roughness: 0.95 }), deckGris: () => m('#8f8778', { ...deux, roughness: 0.95 }),
  });

  /** Le Protocole : long pavillon de verre et de bardage doré sous un toit plat qui déborde sur l'eau. Façade vers le parvis ; la route est à gauche, la passerelle à droite. */
  MODELES.protocole = (loin) => {
    const D = new Dessin(), N = 'anthracite', S = 0.45, H = 4.35, T = 4.75, x0 = -19.4, x1 = 13, z0 = -1.4, z1 = -16.4;
    /** Bardage nervuré entre deux abscisses d'un mur. */
    const dore = (E, a, b, y0 = S, y1 = H) => { E.boite('bardageDore', b - a, y1 - y0, 0.1, (a + b) / 2, y0, 0); if (!loin) for (let u = a + 0.12; u < b; u += 0.34) E.boite('bardageDoreClair', 0.09, y1 - y0, 0.06, u, y0, 0.07); };
    /** Mur-rideau : verre du sol au toit, montants et traverse sombres. */
    const rideau = (E, a, b, pas = 1.55) => { E.boite('vitrage', b - a, H - S, 0.08, (a + b) / 2, S, 0); const n = Math.max(1, Math.round((b - a) / pas)); for (let i = 0; i <= n; i++) E.boite(N, 0.09, H - S, 0.16, a + ((b - a) * i) / n, S, 0.03); for (const y of [S, 3.35, H - 0.1]) E.boite(N, b - a, 0.09, 0.14, (a + b) / 2, y, 0.03); };
    const garde = (E, a, b) => { E.boite(N, b - a, 0.05, 0.06, (a + b) / 2, S + 1, 0); const n = Math.max(1, Math.round((b - a) / 1.3)); for (let i = 0; i <= n; i++) E.boite(N, 0.05, 1, 0.05, a + ((b - a) * i) / n, S, 0); if (loin) return; E.boite('vitreClaire', b - a, 0.8, 0.02, (a + b) / 2, S + 0.12, 0); };
    // Plancher, posé sur le quai puis en avant sur l'eau
    D.boite('betonMat', 34, S, 16.6, -3.5, 0, -8.6); D.boite('deckGris', 41, 0.16, 17.4, 0, S - 0.16, -8.8); for (const x of [14.5, 19.6]) for (const z of [-2, -9, -16.4]) D.boite('betonMat', 0.45, 4.6, 0.45, x, -4.3, z); D.boite('noir' in MAT ? 'noir' : '#1d1f21', 31.8, H - S - 0.1, 14.4, -3.2, S, -8.9);
    // Vers le parvis
    { const E = D.sous(0, z0); dore(E, x0, -14.6); rideau(E, -14.6, -8.3); rideau(E, -4.3, 6.6); dore(E, 6.6, x1);
      E.boite(N, 4, H - S, 0.2, -6.3, S, 0.02); E.boite('vitrage', 3.5, 2.35, 0.1, -6.3, S, 0.1); for (const u of [-1.75, 0, 1.75]) E.boite(N, 0.09, 2.35, 0.14, -6.3 + u, S, 0.12); E.boite('bardageDoreClair', 3.7, 1.35, 0.1, -6.3, 2.85, 0.1); lettres(E, 'Protocole', 3.1, 0.95, -6.3, 3.5, 0.18, '#f6f4ec', 'italic 600');
      for (const [i, p] of [[0, 1.6], [1, 2.1], [2, 2.6]]) E.boite('socle', 5.6 + i * 0.5, 0.15, p, -6.3, S - 0.15 * (i + 1), p / 2 - 0.1); }
    // Côté route : bardage plein, écran noir des livraisons, angle vitré sur le bassin
    { const E = D.sous(x0, 0, -PI / 2); dore(E, -14.2, -1.4 + 0.02); rideau(E, z1, -14.2, 1.1); E.boite('ombre', 6.2, 2.1, 0.12, -11, S - 0.2, 0.5); E.boite('bardageDoreClair', 1.1, 2.2, 0.06, -6.6, S, 0.12); }
    // Vers le bassin et vers la passerelle : tout en verre, terrasse sous le toit
    { const E = D.sous(0, z1, PI); rideau(E, -x1, -x0); }
    { const E = D.sous(x1, 0, PI / 2); dore(E, 1.4, 3.4); rideau(E, 3.4, -z1); lettres(E, 'Protocole', 4.6, 1.25, 8.4, 3.1, 0.12, '#f6f4ec', 'italic 600'); }
    { const E = D.sous(20.3, 0, PI / 2); garde(E, 0.5, 17.3); garde(D.sous(0, -0.3), x1, 20.3); garde(D.sous(0, -17.3, PI), -20.3, -x1 + 0.2); }
    for (const z of [-0.7, -6, -11.4, -16.9]) D.boite(N, 0.12, H - S, 0.12, 19.8, S, z);
    // Toit : rive sombre, dessus clair, édicule technique et sa claustra
    D.boite(N, 41.3, 0.42, 18, 0, H, -8.75); D.boite('toitZinc', 40.9, 0.06, 17.6, 0, T + 0.01, -8.75); D.boite('toitZinc', 19.5, 0.75, 9.4, -4.4, T, -9.2); D.boite('toitZinc', 17.5, 0.35, 7.4, -4.4, T + 0.7, -9.2); D.boite('ombre', 4.2, 0.06, 8.6, -16.6, T + 0.06, -8.6);
    if (!loin) { for (let y = 0; y < 5; y++) for (const [w, d, x, z] of [[4.4, 0.05, -16.6, -4.3], [4.4, 0.05, -16.6, -12.9], [0.05, 8.6, -18.8, -8.6]]) D.boite(N, w, 0.1, d, x, T + 0.15 + y * 0.2, z); for (const z of [-6, -7.6, -9.2, -10.8]) D.boite('blanc', 1.5, 0.8, 1.1, -16.2, T + 0.1, z);
      for (let i = 0; i < 6; i++) { const z = -2.6 - i * 2.6; D.k.cyl(0.4, 0.05, matiere('#3a3f43'), 16.8, S + 0.73, z, 'y', 0.4, 12); D.boite(N, 0.07, 0.72, 0.07, 16.8, S, z); for (const s of [-1, 1]) { D.boite('#4a5054', 0.44, 0.05, 0.44, 16.8 + s * 0.72, S + 0.44, z); D.boite('#4a5054', 0.05, 0.45, 0.44, 16.8 + s * 0.93, S + 0.46, z); D.boite('#4a5054', 0.36, 0.44, 0.05, 16.8 + s * 0.72, S, z); } } }
    return O.fusion(D.fin());
  };

  /** La Halle : pavillon de stuc blanc à créneaux, toit de tuile à quatre pans, terrasse à l'abri d'une pergola et d'une palissade à droite. */
  MODELES['la-halle'] = (loin) => {
    const D = new Dessin(), H = 3.75, B = 'stuc', w = 5.1, F = -12.6;
    bloc(D, [[-w, 0], [w, 0], [w, F], [-w, F]], 0, H, B, 'socle'); bloc(D, [[-5, F], [4.9, F], [4.9, -13.9], [0.4, -16.8], [-0.7, -16.9], [-5, -17.4]], 0, 3.3, B, 'zincNoir' in MAT ? 'zincNoir' : 'plomb');
    // Corniche, acrotère et dés
    for (const [x, z, r, l] of [[0, 0, 0, 2 * w], [w, F / 2, PI / 2, -F], [-w, F / 2, -PI / 2, -F], [0, F, PI, 2 * w]]) { const E = D.sous(x, z, r); E.boite(B, l + 0.5, 0.18, 0.36, 0, 3.2, 0.1); E.boite(B, l + 0.3, 0.14, 0.24, 0, 2.98, 0.06); E.boite(B, l, 0.35, 0.22, 0, H, -0.1); const n = Math.round(l / 2.5); for (let i = 0; i <= n; i++) E.boite(B, 0.34, 0.62, 0.34, -l / 2 + 0.17 + ((l - 0.34) * i) / n, H + 0.2, -0.12); if (!loin) E.boite('acier' in MAT ? 'acier' : 'metal', l, 0.05, 0.05, 0, H + 0.68, -0.12); for (const u of [-l / 2 + 0.3, l / 2 - 0.3]) E.boite(B, 0.6, 3, 0.12, u, 0, 0.03); }
    // Toit
    { const a = 0.75, x = w - a, z0 = -a, z1 = -10.6, xf = 0, y0 = H, y1 = 6.9, r = 3.9; Monuments3D.outils.croupes(D, -x, x, z0, z1, y0, y1, xf, r, r); for (const f of Object.keys(D.f)) if (f === 'ardoise') { D.f.tuileOrange = D.f[f]; delete D.f[f]; } }
    // Vers la place : enseigne découpée, porte et deux vitrines sous stores repliés
    { const E = D.sous(0, 0); lettres(E, 'La Halle', 4.7, 1.45, -1.7, 4.35, 0.2, '#ffffff', 'italic 800'); lettres(E, 'La Halle', 4.7, 1.45, -1.67, 4.31, 0.14, '#b9b6ae', 'italic 800');
      for (const [x, l, p] of [[-2.9, 1.5, 0], [1.5, 1.9, 1]]) { E.boite('anthracite', l + 0.2, 2.6, 0.12, x, 0.05, 0.03); E.boite('vitrage', l, 2.4, 0.12, x, 0.1, 0.06); if (p) for (const u of [-0.95, 0, 0.95]) E.boite('anthracite', 0.09, 2.4, 0.14, x + u, 0.1, 0.08); E.boite('anthracite', l + 0.4, 0.22, 0.5, x, 2.68, 0.2); }
      if (!loin) for (const x of [-4.4, -0.9]) { E.k.cyl(0.42, 0.85, matiere('#b3262c'), x, 0.43, 0.85, 'y', 0.55, 14); E.k.add(new X.SphereGeometry(0.62, 9, 7), matiere('#5f7a3f'), x, 1.2, 0.85); } }
    { const E = D.sous(-w, F / 2, -PI / 2); for (const u of [-3.9, 0, 3.9]) { E.boite('anthracite', 1.7, 2.2, 0.1, u, 0.5, 0.03); E.boite('vitrage', 1.5, 2, 0.1, u, 0.6, 0.06); } }
    // Terrasse : grandes baies, pergola blanche, palissade de bois et panneaux de verre
    { const E = D.sous(w, 0, PI / 2), a = 0.9, b = 12.2, P = 4.3; for (const u of [2.4, 5.4, 8.4, 11]) { E.boite('anthracite', 2.1, 2.5, 0.1, u, 0.05, 0.03); E.boite('vitrage', 1.9, 2.35, 0.1, u, 0.1, 0.06); }
      for (let i = 0; i <= 3; i++) { const u = a + ((b - a) * i) / 3; E.boite('blanc', 0.14, 2.75, 0.14, u, 0, P - 0.15); E.boite('blanc', 0.12, 0.16, P, u, 2.72, P / 2); } E.boite('blanc', b - a + 0.2, 0.2, 0.16, (a + b) / 2, 2.74, P - 0.1); E.boite('#e3e0d6', b - a, 0.03, 1.7, (a + b) / 2, 2.92, 0.95);
      const pal = (K, l) => { const n = Math.max(1, Math.round(l / 1.9)); for (let i = 0; i <= n; i++) K.boite('boisGris', 0.16, 2.1, 0.16, (l * i) / n, 0, 0); for (let y = 0; y < 5; y++) K.boite('boisGris', l, 0.19, 0.05, l / 2, 0.08 + y * 0.21, 0); K.boite('vitreClaire', l, 0.85, 0.02, l / 2, 1.18, 0); K.boite('boisGris', l, 0.07, 0.1, l / 2, 2.02, 0); };
      pal(E.sous(a, P), b - a); pal(E.sous(a, 0, -PI / 2), P); pal(E.sous(b, 0, -PI / 2), P);
      if (!loin) for (let i = 0; i < 5; i++) for (const v of [1.3, 3.1]) { const u = a + 1.2 + i * 2.2; E.boite('plateau', 1.1, 0.05, 0.75, u, 0.73, v); E.boite('anthracite', 0.07, 0.72, 0.07, u, 0, v); for (const s of [-1, 1]) { E.boite('#3a3f43', 0.44, 0.05, 0.44, u + s * 0.85, 0.44, v); E.boite('#3a3f43', 0.05, 0.42, 0.44, u + s * 1.05, 0.46, v); E.boite('#3a3f43', 0.34, 0.44, 0.05, u + s * 0.85, 0, v); } } }
    return O.fusion(D.fin());
  };

  /** Aubettes à poissons : deux étals rouges en arc de cercle, dos au bassin, et la toile tendue entre des mâts au-dessus des clients. Origine au centre de l'arc. */
  MODELES.aubettes = (loin) => {
    const D = new Dessin(), H = 2.75, R0 = 43.3, R1 = 47.05, r = PI / 180, P = (R, a) => [R * Math.cos(a * r), -R * Math.sin(a * r)], P3 = (R, a, y) => { const [x, z] = P(R, a); return [x, y, z]; };
    for (const [a0, a1] of [[92.8, 118.6], [54.3, 80.4]]) {
      const n = 14, A = (i) => a0 + ((a1 - a0) * i) / n;
      for (let i = 0; i < n; i++) {
        const a = A(i), b = A(i + 1), mi = (a + b) / 2;
        for (const [R, dv] of [[R0, -1], [R1, 1]]) {
          D.mur('rougeAubette', P(R, a), P(R, b), 0, H); if (loin) continue;
          const l = (R * (a1 - a0) * r) / n, [x, z] = P(R, mi), E = D.sous(x, z, (mi - 90) * r + (dv > 0 ? PI : 0)); // tourné vers le client, ou vers le bassin
          E.boite('rougeOmbre', 0.05, H, 0.04, -l / 2, 0, 0.03);
          if (dv < 0) { for (const y of [0.92, 2.42]) E.boite('rougeOmbre', l, 0.03, 0.04, 0, y, 0.03); if (i % 2) E.boite('rougeOmbre', 0.55, 0.32, 0.05, 0, 0.18, 0.03); } else if (i % 4 === 1) { E.boite('#5d646a', 0.95, 2.1, 0.06, 0, 0.05, 0.03); E.boite('ombre', 0.06, 0.25, 0.06, 0.33, 0.95, 0.07); }
        }
        D.face('plomb', P3(R0 - 0.35, a, H + 0.12), P3(R0 - 0.35, b, H + 0.12), P3(R1 + 0.2, b, H + 0.12), P3(R1 + 0.2, a, H + 0.12)); for (const R of [R0 - 0.35, R1 + 0.2]) D.mur('anthracite', P(R, a), P(R, b), H - 0.06, H + 0.14);
      }
      for (const a of [a0, a1]) { D.mur('rougeAubette', P(R0, a), P(R1, a), 0, H); D.mur('anthracite', P(R0 - 0.35, a), P(R1 + 0.2, a), H - 0.06, H + 0.14); }
    }
    // Mâts et toile : bord avant relevé aux mâts, bord arrière au-dessus des étals
    const N = 8, RA = 39.4, RB = 44.4, a0 = 57, a1 = 116, k = 6, creux = (t) => Math.sin(PI * t);
    for (let i = 0; i <= N; i++) { const a = a0 + ((a1 - a0) * i) / N, [x, z] = P(RA - 0.1, a); D.k.cyl(0.2, 3.1, MAT.betonMat(), x, 1.55, z, 'y', 0.15, 10); D.k.cyl(0.08, 3.4, MAT.metal(), x, 4.7, z, 'y', 0.06, 8); D.k.add(new X.SphereGeometry(0.1, 8, 6), MAT.plomb(), x, 6.42, z); const q = P3(RB, a, 3.05); D.k.bar([x, 4.35, z], q, 0.045, MAT.metal(), 5); D.k.bar([q[0], H + 0.1, q[2]], q, 0.05, MAT.metal(), 5); }
    for (let i = 0; i < N; i++) for (let j = 0; j < k; j++) { const t0 = j / k, t1 = (j + 1) / k, A = (t) => a0 + ((a1 - a0) * (i + t)) / N, av = (t) => P3(RA + 0.1 + creux(t) * 0.45, A(t), 4.3 - creux(t) * 0.22), ar = (t) => P3(RB, A(t), 3.05 - creux(t) * 0.05); D.face('toileAubette', av(t0), av(t1), ar(t1), ar(t0)); }
    // Bancs entre les deux étals, tournés vers le bassin
    if (!loin) for (const a of [84, 89]) { const [x, z] = P(45.4, a), E = D.sous(x, z, (a - 90) * r); E.boite('plateau', 1.7, 0.08, 0.5, 0, 0.42, 0); for (const s of [-0.6, 0.6]) E.boite('anthracite', 0.08, 0.42, 0.42, s, 0, 0); }
    return O.fusion(D.fin());
  };
})();
