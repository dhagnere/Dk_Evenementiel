/*
 * Immeuble arrondi entre la rue Jean-Jaurès et le quai des Hollandais, place du Minck. D'après les photos de rue de Panoramax (2015, 2020
 * et avril 2025), les emprises de l'IGN et le LiDAR HD : le rez-de-chaussée s'avance en rotonde, les étages de brique se creusent derrière.
 * Repère : x vers l'est, z vers le sud, en mètres depuis le point donné dans edifices.js. Chaque façade se parcourt de sa gauche à sa droite, vue de la rue.
 */
(() => {
  const { X, O, Dessin, matiere, MAT, m, deux, bloc, lettres } = Monuments3D.outils, { MODELES } = Monuments3D;
  Object.assign(MAT, {
    briqueMinck: () => m('#8a5c49', { ...deux, roughness: 0.92, map: matiere('brique').map }), betonMinck: () => m('#a39a8c', { ...deux, roughness: 0.95 }), peintMinck: () => m('#e9e6de', { ...deux, roughness: 0.85 }),
    panneauMinck: () => m('#4d5257', { ...deux, roughness: 0.7 }), bandeauVert: () => m('#d9d3bf', { ...deux, roughness: 0.8 }), croix: () => m('#0f7a4c', { roughness: 0.4, emi: '#17c777', emissiveIntensity: 0.9 }), gravier: () => m('#8d8a84', { ...deux, roughness: 1 }),
  });
  const lire = (s) => s.split(',').map((p) => { const [e, n] = p.trim().split(' ').map(Number); return [e - 30, 48 - n]; });
  const REZ = 3.6, BANDEAU = 4.15, HAUT = 10.8, TOIT = 9.4;

  MODELES['angle-minck'] = (loin) => {
    const D = new Dessin(), B = 'briqueMinck', C = 'betonMinck';
    /** Repère d'un pan de mur de a vers b : x le long du mur, z vers la rue. */
    const pan = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [D.sous((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])), l]; };
    const fenetre = (E, x, y, w, h, garde) => { E.boite('ombre', w + 0.12, h + 0.1, 0.06, x, y - 0.05, 0); E.boite('verre', w, h, 0.08, x, y, 0.01); if (loin) return; for (const u of [-w / 2, 0, w / 2]) E.boite('blanc', 0.09, h, 0.1, x + u, y, 0.03); for (const v of [0, h - 0.08]) E.boite('blanc', w, 0.09, 0.1, x, y + v, 0.03); if (garde) { E.boite('blanc', w + 0.05, 0.5, 0.12, x, y, 0.05); for (let u = -w / 2; u <= w / 2 + 0.01; u += w / 9) E.boite('blanc', 0.03, 0.95, 0.03, x + u, y, 0.14); E.boite('blanc', w + 0.05, 0.05, 0.05, x, y + 0.95, 0.14); } };

    // Étages : rue Jean-Jaurès, creux au-dessus de la rotonde, pan court de l'angle, quai des Hollandais
    const A = [12.8, 3.4], Z = [0.7, -6], n = 6, creux = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, f = 1.4 * (1 - (2 * t - 1) ** 2), d = Math.hypot(Z[0] - A[0], Z[1] - A[1]), u = [(Z[0] - A[0]) / d, (Z[1] - A[1]) / d]; return [A[0] + (Z[0] - A[0]) * t + u[1] * f, A[1] + (Z[1] - A[1]) * t - u[0] * f]; });
    const est = lire('39.9 28.1, 41.8 36.4, 43 43.3'), quai = lire('25.6 53.3, 24.7 54.5, 16.8 49.9'), arriere = lire('18.1 47.7, 21.3 41.9, 27 42.5, 30 41, 32 38, 31.3 30');
    const tour = [...est, ...creux, ...quai, ...arriere];
    for (let i = 0; i < tour.length; i++) { const a = tour[i], b = tour[(i + 1) % tour.length], [E, l] = pan(a, b); if (l < 0.05) continue; E.mur(B, [-l / 2, 0], [l / 2, 0], -0.6, HAUT); E.mur(B, [-l / 2, -0.22], [l / 2, -0.22], TOIT, HAUT); E.boite(C, l + 0.1, 0.22, 0.42, 0, HAUT - 0.1, -0.05); }
    D.k.add(new X.ShapeGeometry(new X.Shape(tour.map(([x, z]) => new X.Vector2(x, -z)))), matiere('gravier'), 0, TOIT, 0).rotation.x = -Math.PI / 2;
    for (const [x, z, h] of [[7, 13, 1.7], [-2.5, 3.6, 1.7], [0.3, 7, 1.5]]) { D.boite(B, 1.5, h + 0.9, 0.7, x, TOIT, z); D.boite(C, 1.7, 0.14, 0.9, x, TOIT + h + 0.9, z); }

    // Creux : six travées entre pilastres de béton, les quatre du milieu percées
    creux.forEach(([x, z], i) => { const a = creux[Math.max(0, i - 1)], b = creux[Math.min(n, i + 1)], [E] = pan(a, b), F = D.sous(x, z, E.g.rotation.y); F.boite(C, 0.42, HAUT - REZ, 0.34, 0, REZ, 0.05); if (i === n - 1) F.boite('croix', 0.01, 0.01, 0.01, 0, REZ, 0); });
    for (let i = 0; i < n; i++) { const [E] = pan(creux[i], creux[i + 1]); if (i === 0 || i === n - 1) continue; fenetre(E, 0, REZ + 0.05, 1.35, 2.05); E.boite('panneauMinck', 1.45, 0.75, 0.08, 0, 5.7, 0.01); fenetre(E, 0, 6.45, 1.35, 2.35, true); }
    { const [E] = pan(creux[0], creux[2]), F = D.sous(creux[1][0], creux[1][1], E.g.rotation.y); for (const [w, h] of [[1.25, 0.42], [0.42, 1.25]]) F.boite('croix', w, h, 0.16, 0, 9 - h / 2, 0.4); }
    // Pan court de l'angle, puis façade du quai : fenêtres par deux, réunies par des panneaux sombres
    { const [E, l] = pan(creux[n], quai[0]); for (const y of [4.1, 7.1]) fenetre(E, -0.2, y, 1.5, 1.6); E.boite(C, 0.4, HAUT - REZ, 0.3, l / 2 - 0.2, REZ, 0.05); }
    const rangees = (E, l, pas) => {
      const k = Math.max(1, Math.round(l / pas)), t = l / k; E.boite(C, l, 1.35, 0.1, 0, HAUT - 1.55, 0.02); for (const y of [REZ + 0.5, 6.35]) E.boite(C, l, 0.16, 0.14, 0, y, 0.03);
      for (const y of [4.75, 7.35]) for (let i = 0; i < k; i++) { const x = -l / 2 + t * (i + 0.5); fenetre(E, x, y, 1.2, 1.5); if (i < k - 1 && i % 2 === 0) E.boite('panneauMinck', t - 1.32, 1.6, 0.07, x + t / 2, y - 0.05, 0.01); }
    };
    { const [E, l] = pan(quai[1], quai[2]); rangees(E, l, 2.25); E.boite('peintMinck', l, REZ + 0.35, 0.12, 0, 0, 0.02); for (const x of [-2.5, 0.9]) { E.boite('ombre', 2.6, 2.1, 0.08, x, 0.85, 0.06); E.boite('vitrage', 2.5, 2, 0.1, x, 0.9, 0.06); if (!loin) for (const u of [-1.25, -0.42, 0.42, 1.25]) E.boite('blanc', 0.09, 2, 0.12, x + u, 0.9, 0.07); } E.boite('panneauMinck', 1, 2.15, 0.1, 3.4, 0.02, 0.06); E.boite('peintMinck', 0.16, 3.4, 0.75, -l / 2 + 0.5, 4.7, 0.5); }
    for (let i = 0; i < 2; i++) { const [E, l] = pan(est[i], est[i + 1]); rangees(E, l, 2.3); E.boite('peintMinck', l, REZ + 0.35, 0.12, 0, 0, 0.02); const k = Math.round(l / 3.4); for (let j = 0; j < k; j++) { const x = -l / 2 + (l / k) * (j + 0.5); E.boite('ombre', l / k - 0.6, 2.7, 0.08, x, 0.2, 0.06); E.boite('vitrage', l / k - 0.7, 2.6, 0.1, x, 0.25, 0.06); if (!loin) E.boite('anthracite', 0.08, 2.6, 0.12, x + 0.5, 0.25, 0.07); } }

    // Rotonde : contour de l'IGN, en verre sous un bandeau clair ; pharmacie côté rue, hôtel-restaurant côté quai
    const arc = lire('43 43.3, 43 44.2, 42.8 46, 42.3 47.7, 41.6 49.3, 40.6 50.8, 39.5 52.1, 38.1 53.3, 36.7 54.2, 35.1 55, 33.4 55.7, 31.6 56, 29.9 56.1, 28.1 55.7, 26.4 55.3, 24.7 54.5'), PHARMACIE = 6;
    D.k.add(new X.ShapeGeometry(new X.Shape([...arc, quai[0], ...[...creux].reverse()].map(([x, z]) => new X.Vector2(x, -z)))), matiere('gravier'), 0, REZ + 0.05, 0).rotation.x = -Math.PI / 2;
    const S = [0];
    for (let i = 1; i < arc.length; i++) {
      const a = arc[i - 1], b = arc[i], [E, l] = pan(a, b), ph = i <= PHARMACIE; S.push(S[i - 1] + l);
      E.boite(ph ? 'bandeauVert' : 'peintMinck', l + 0.08, BANDEAU - 2.95, 0.26, 0, 2.95, 0.02); E.boite(ph ? C : 'peintMinck', l + 0.1, 0.12, 0.42, 0, 2.86, 0.05); E.boite(C, l + 0.08, 0.14, 0.34, 0, BANDEAU, 0);
      E.boite('peintMinck', l + 0.04, 0.42, 0.24, 0, 0, 0); E.boite('vitrage', l, 2.45, 0.06, 0, 0.42, 0); E.boite(ph ? 'anthracite' : 'peintMinck', ph ? 0.1 : 0.34, 2.9, 0.28, -l / 2, 0, 0.02);
      if (!loin) { E.boite('anthracite', l, 0.07, 0.1, 0, 2.2, 0.02); for (const y of [0.45, 0.75, 1.02]) E.boite('metal', l + 0.03, 0.035, 0.035, 0, BANDEAU + y, 0); E.boite('metal', 0.04, 1.02, 0.04, -l / 2, BANDEAU, 0); }
    }
    // Séparation des deux commerces, croix de la pharmacie sur le bandeau
    { const [E] = pan(arc[PHARMACIE - 1], arc[PHARMACIE + 1]), F = D.sous(arc[PHARMACIE][0], arc[PHARMACIE][1], E.g.rotation.y); F.boite('peintMinck', 0.6, BANDEAU, 0.4, 0, 0, 0.05); for (const [w, h] of [[0.8, 0.27], [0.27, 0.8]]) F.boite('croix', w, h, 0.18, 0, 3.6 - h / 2, 0.4); }
    /** Enseigne posée lettre à lettre sur le bandeau. s : abscisse du milieu du texte le long du contour. */
    const enseigne = (t, s, h, pas, c, police) => { [...t].forEach((q, i) => { if (q === ' ') return; const d = s + (i - (t.length - 1) / 2) * pas; let k = 1; while (k < S.length - 1 && d > S[k]) k++; const a = arc[k - 1], b = arc[k], f = (d - S[k - 1]) / (S[k] - S[k - 1]), [E] = pan(a, b); lettres(D.sous(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, E.g.rotation.y), q, h * 0.75, h, 0, 3.58, 0.2, c, police); }); };
    if (!loin) { enseigne('Pharmacie du Port', S[PHARMACIE] / 2 - 0.3, 0.85, 0.46, '#1c6b45', 'italic 600'); enseigne('HÔTEL', S[PHARMACIE] + 3.6, 0.6, 0.42, '#5a5f63'); enseigne('RESTAURANT', S[PHARMACIE] + 10, 0.6, 0.42, '#5a5f63'); }
    // Haies en bac devant la terrasse du restaurant
    if (!loin) for (let i = PHARMACIE + 2; i < arc.length - 1; i += 2) { const [E, l] = pan(arc[i], arc[i + 1]); E.boite('anthracite', l * 1.1, 0.5, 0.6, 0, 0, 3.1); E.boite('#4d6b38', l * 1.08, 0.85, 0.55, 0, 0.5, 3.1); }
    // Annexe basse sur la cour
    bloc(D, lire('25.3 31.4, 31.3 30, 32 38, 30 41, 27.3 40.3'), 0, 3.9, 'peintMinck', 'gravier');
    return O.fusion(D.fin());
  };
})();
