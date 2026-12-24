/*
 * Place Charles-Valentin, d'après photos de rue (2020 à 2025) et vue aérienne : hôtel de police du quai des Hollandais, dessin du parvis de
 * l'hôtel de ville et ses bornes. Points au sol en mètres vers l'est et le nord, comptés depuis 656200, 7104850 (Lambert 93).
 */
(() => {
  const { X, O, PI, Dessin, matiere, MAT, m, deux, lettres, drapeau, FR } = Monuments3D.outils, { MODELES, STATUES } = Monuments3D;
  Object.assign(MAT, {
    enduitPolice: () => m('#dfdcd2', { ...deux, roughness: 0.92 }), enduitVieux: () => m('#cfc6b3', { ...deux, roughness: 0.95 }), briquePolice: () => m('#9a4a36', { ...deux, roughness: 0.92, map: MAT.brique().map }), pierreBleue: () => m('#6d6f72', { ...deux, roughness: 0.8 }),
    bleuPolice: () => m('#23408f', { ...deux, roughness: 0.5 }), rayon: () => m('#d9d2c3', { ...deux, roughness: 0.95 }), borneNoire: () => m('#25282b', { roughness: 0.55, metalness: 0.3 }),
  });

  /** Hôtel de police : trois niveaux d'enduit blanc sur un rez-de-chaussée de brique, porche de verre au carrefour, aile arrière et cour murée. Origine : 656165, 7104905. */
  MODELES.commissariat = (loin) => {
    const D = new Dessin(), G = ([e, n]) => [e + 35, 55 - n], H = 10.2, W = 'enduitPolice';
    /** Repère d'un mur vu du dehors, de sa gauche a à sa droite b ; x part de a. */
    const pose = (a, b) => { const [p, q] = [G(a), G(b)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [D.sous(p[0], p[1], Math.atan2(-(q[1] - p[1]), q[0] - p[0])), l]; };
    const corps = (pts, h, mat, toit = 'plomb') => { const s = new X.Shape(pts.map((q) => { const [x, z] = G(q); return new X.Vector2(x, -z); })), g = new X.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(-PI / 2); D.k.add(g, matiere(mat)); const t = new X.ShapeGeometry(s); t.rotateX(-PI / 2); D.k.add(t, matiere(toit), 0, h + 0.03, 0); };
    /** Fenêtre à cadre de pierre bleue, deux vantaux blancs. */
    const fen = (E, x, y, w = 1.35, h = 1.5, grille) => { E.boite('pierreBleue', w + 0.4, h + 0.4, 0.14, x, y - 0.2, 0.03); E.boite('verre', w, h, 0.1, x, y, 0.07); if (loin) return; for (const u of [-w / 2 + 0.05, 0, w / 2 - 0.05]) E.boite('blanc', 0.08, h, 0.14, x + u, y, 0.07); for (const v of [0, h - 0.08]) E.boite('blanc', w, 0.08, 0.14, x, y + v, 0.07); if (grille) for (let i = 1; i < 8; i++) E.boite('metal', 0.03, h + 0.1, 0.03, x - w / 2 + (w * i) / 8, y - 0.05, 0.24); };
    const acrotere = (E, l, h) => E.boite('pierreBleue', l + 0.2, 0.22, 0.3, l / 2, h - 0.1, 0.02);

    corps([[-16.3, 80.9], [-51.7, 60.7], [-52, 59.2], [-55.1, 45.3], [-44.8, 43], [-43.5, 48.8], [-42, 48.5], [-41.2, 52.5], [-42.6, 52.9], [-42.3, 53.9], [-11.2, 71.8]], H, W);
    // Quai des Hollandais : travées de brique entre pilastres, deux rangs de fenêtres
    { const [E, l] = pose([-16.3, 80.9], [-51.7, 60.7]), n = 11, p = l / n; E.boite('briquePolice', l, 3.35, 0.1, l / 2, 0, 0); E.boite('pierreBleue', l, 0.35, 0.16, l / 2, 0, 0.02); E.boite(W, l + 0.1, 0.22, 0.3, l / 2, 3.35, 0.06); for (let i = 0; i <= n; i++) E.boite(W, 0.34, 3.4, 0.28, i * p, 0, 0.05); for (let i = 0; i < n; i++) { const x = (i + 0.5) * p; fen(E, x, 1.35, 1.75, 1.6, true); fen(E, x, 4.75, 1.3, 1.5); fen(E, x, 7.65, 1.3, 1.5); } acrotere(E, l, H); }
    // Carrefour : enseigne et porche
    { const [E, l] = pose([-52, 59.2], [-55.1, 45.3]); acrotere(E, l, H); for (let i = 0; i < 5; i++) for (const y of [4.75, 7.65]) fen(E, 1.7 + i * 2.75, y, 1.35, 1.5);
      E.boite('briquePolice', l, 3.35, 0.1, l / 2, 0, 0); E.boite(W, l, 0.2, 0.2, l / 2, 3.35, 0.04); fen(E, l - 1.9, 1.3, 2.3, 1.5, true); lettres(E, 'HÔTEL DE POLICE', 7.4, 0.72, l * 0.52, 6.95, 0.12, '#23408f', '600');
      // Rotonde de brique à créneaux de carreaux bleus et blancs, sas vitré à pignon
      const n = 9, cx = l * 0.5 + 0.8, a = (i) => { const t = PI * (0.08 + (0.84 * i) / n); return [cx - 4.3 * Math.cos(t), 2.5 * Math.sin(t)]; }; for (let i = 0; i < n; i++) { const p = a(i), q = a(i + 1), w = Math.hypot(q[0] - p[0], q[1] - p[1]), K = E.sous((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0])); K.boite('briquePolice', w + 0.06, 2.75, 0.2, 0, 0, -0.08); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) K.boite((r + c) % 2 ? 'bleuPolice' : 'blanc', w / 4, 0.24, 0.24, -w / 2 + ((c + 0.5) * w) / 4, 2.75 + r * 0.24 - (c % 2) * 0.05, -0.08); if (i === 5) { K.boite('blanc', 1.1, 1.3, 0.24, 0, 1.2, -0.06); K.boite('verre', 0.95, 1.15, 0.26, 0, 1.28, -0.06); } }
      const T = new X.Shape([new X.Vector2(-4, 0), new X.Vector2(4, 0), new X.Vector2(2.6, 2.3), new X.Vector2(-2.6, 2.3)]), t = new X.ShapeGeometry(T); t.rotateX(PI / 2); E.k.add(t, MAT.plomb(), cx, 3.3, 0);
      const S = E.sous(l * 0.36, 2.6); S.boite('vitrage', 2.1, 3.1, 1.7, 0, 0.35, 0); for (const u of [-1.05, 0, 1.05]) for (const v of [-0.85, 0.85]) S.boite('blanc', 0.09, 3.1, 0.09, u, 0.35, v); S.boite('blanc', 2.2, 0.1, 1.8, 0, 3.4, 0); S.plaque('vitrage', [[-1.15, 3.5], [1.15, 3.5], [0, 4.55]], 0.9); for (const s of [-1, 1]) { S.k.bar([s * 1.2, 3.5, 0.9], [0, 4.6, 0.9], 0.06, MAT.blanc(), 4); S.face('vitrage', [s * 1.2, 3.5, 0.9], [s * 1.2, 3.5, -2.4], [0, 4.6, -2.4], [0, 4.6, 0.9]); }
      for (let i = 0; i < 2; i++) S.boite('socle', 2.6 + i * 0.4, 0.17, 1.6 + i * 0.4, 0, 0.17 - i * 0.17, 1.2); if (!loin) for (const s of [-1.35, 1.35]) { S.k.bar([s, 1.2, 0.9], [s, 1.2, 2.3], 0.035, MAT.blanc(), 5); for (const v of [0.95, 2.25]) S.k.bar([s, 0, v], [s, 1.2, v], 0.035, MAT.blanc(), 5); } }
    // Rue Michel-de-Swaen : pignon, retour sur la cour
    { const [E, l] = pose([-55.1, 45.3], [-44.8, 43]); acrotere(E, l, H); for (const x of [2.2, 5.2, 8.3]) { fen(E, x, 1.3, 1.7, 1.6, true); fen(E, x, 4.75); fen(E, x, 7.65); } }
    { const [E, l] = pose([-44.8, 43], [-43.5, 48.8]); acrotere(E, l, H); for (const y of [4.75, 7.65]) fen(E, 2, y); if (!loin) for (const y of [4.6, 6.2, 7.6, 9]) E.boite('verre', 1.4, 0.45, 0.1, 4.6, y, 0.05); }
    { const [E, l] = pose([-42.3, 53.9], [-11.2, 71.8]), n = 10; acrotere(E, l, H); for (let i = 0; i < n; i++) for (const y of [1.3, 4.75, 7.65]) fen(E, ((i + 0.5) * l) / n, y, 1.15, 1.4); }
    // Aile à deux niveaux et mur de la cour
    corps([[-4, 33.8], [-0.8, 48.4], [-0.2, 51.2], [2.1, 61.9], [-0.7, 66.7], [-6.5, 63.4], [-7.8, 57.2], [-10.5, 57.8], [-15.2, 36.4]], 6.5, 'enduitVieux'); corps([[-15.2, 36.4], [-10.5, 57.8], [-11.4, 58], [-16.2, 36.6]], 3.3, 'enduitVieux');
    { const [E, l] = pose([-15.2, 36.4], [-4, 33.8]); E.boite('enduitVieux', l + 0.3, 0.3, 0.3, l / 2, 6.4, 0.05); for (let i = 0; i < 4; i++) { fen(E, 1.6 + i * 2.75, 4.05, 1.3, 1.5); fen(E, 1.6 + i * 2.75, 1.75, 1.5, 0.65, true); } }
    { const [E, l] = pose([-10.5, 57.8], [-15.2, 36.4]); for (let i = 0; i < 8; i++) fen(E, 1.6 + i * 2.65, 4.05, 1.1, 1.5); E.boite('enduitVieux', l + 0.2, 0.3, 0.3, l / 2, 6.4, 0.05); }
    { const [E, l] = pose([-44.8, 43], [-16.2, 36.6]); E.boite('enduitVieux', l, 2.7, 0.28, l / 2, 0, -0.14); E.boite('pierreBleue', l, 0.4, 0.32, l / 2, 0, -0.13); E.boite('enduitVieux', l + 0.1, 0.14, 0.42, l / 2, 2.7, -0.14); E.boite('ombre', 1.05, 2.1, 0.06, 1.6, 0, 0.02); if (!loin) drapeau(E, l - 9, 0.1, -5, 7, FR); }
    if (!loin) { const [x, z] = G([-46, 57]); D.k.bar([x, H, z], [x, H + 9, z], 0.05, MAT.metal(), 5); for (const y of [4, 5.5, 7]) D.k.bar([x - 0.8, H + y, z], [x + 0.8, H + y, z], 0.025, MAT.metal(), 4); }
    return O.fusion(D.fin());
  };

  /** Parvis de l'hôtel de ville : rayons de pavés clairs depuis le pied du beffroi, arcs de cercle, bornes noires au bord. Origine : 656200, 7104850. */
  STATUES['parvis-mairie'] = () => {
    const D = new Dessin(), C = [-2.5, -10.2], Q = [[7.8, 18.8], [34.6, 12.6], [23.6, -41.2], [-3.4, -36]], P = (e, n, y = 0.03) => [e, y, -n];
    const dedans = (e, n) => Q.every((a, i) => { const b = Q[(i + 1) % 4]; return (b[0] - a[0]) * (n - a[1]) - (b[1] - a[1]) * (e - a[0]) <= 0; });
    /** Longueur d'un rayon parti du beffroi jusqu'au bord du parvis. */
    const portee = (t) => { let r = 0; for (let d = 6; d < 50; d += 0.25) if (dedans(C[0] + d * Math.cos(t), C[1] + d * Math.sin(t))) r = d; return r; };
    const bande = (t, r0, r1, w) => { const u = [Math.cos(t), Math.sin(t)], v = [-u[1] * w, u[0] * w], p = (r, s) => P(C[0] + u[0] * r + v[0] * s, C[1] + u[1] * r + v[1] * s); D.face('rayon', p(r0, -0.5), p(r1, -0.5), p(r1, 0.5), p(r0, 0.5)); };
    for (let i = 0; i <= 12; i++) { const t = -1.42 + (i * 2.72) / 12, r = portee(t); if (r > 8) bande(t, 7, r, 0.42); }
    for (const r of [7, 20]) for (let i = 0; i < 48; i++) { const a = -1.42 + (i * 2.72) / 48, b = -1.42 + ((i + 1) * 2.72) / 48, p = (t, d) => P(C[0] + d * Math.cos(t), C[1] + d * Math.sin(t), 0.032); if (dedans(C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)) && dedans(C[0] + r * Math.cos(b), C[1] + r * Math.sin(b))) D.face('rayon', p(a, r - 0.2), p(a, r + 0.2), p(b, r + 0.2), p(b, r - 0.2)); }
    const g = new X.CylinderGeometry(0.085, 0.1, 0.95, 8); for (const [a, b] of [[Q[0], Q[1]], [Q[1], Q[2]], [Q[2], Q[3]]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.5); for (let i = 0; i <= n; i++) { const e = a[0] + ((b[0] - a[0]) * i) / n, s = a[1] + ((b[1] - a[1]) * i) / n; D.k.add(g.clone(), MAT.borneNoire(), e, 0.47, -s); D.k.add(new X.SphereGeometry(0.1, 8, 6), MAT.borneNoire(), e, 0.96, -s); } }
    return O.fusion(D.fin());
  };
})();
