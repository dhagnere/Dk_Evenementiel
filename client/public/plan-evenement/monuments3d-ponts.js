/*
 * Ponts de Dunkerque reconnaissables, dessinés d'après photos. Le tablier vient d'ouvrages3d.js ; ici, ce qui fait leur silhouette :
 * poutres en treillis de Rosendaël, Carnot et des Quatre Écluses, ponts-levis de la Citadelle, pont tournant du môle 2, pont basculant
 * de l'écluse Trystram, mâts du pont de la Bataille du Texel, arcs du pont Ghesquière. Repère : x vers l'est, z vers le sud, en mètres ;
 * les points au sol se lisent sur la photo aérienne, les hauteurs sont estimées. edifices.js (OUVRAGES, PONTS) dit où ils se posent.
 */
(() => {
  const { X, O, PI, Dessin, MAT, m, deux } = Monuments3D.outils, { STATUES } = Monuments3D;
  Object.assign(MAT, {
    bordeaux: () => m('#7b2430', { ...deux, roughness: 0.55, metalness: 0.15 }), grisTreillis: () => m('#b7bfc1', { ...deux, roughness: 0.6, metalness: 0.15 }),
    vertPasserelle: () => m('#1f7a5e', { ...deux, roughness: 0.55, metalness: 0.15 }), vertSaintMartin: () => m('#24594e', { ...deux, roughness: 0.55, metalness: 0.2 }), rougePont: () => m('#b93440', { ...deux, roughness: 0.5, metalness: 0.15 }),
    noirPont: () => m('#22262a', { ...deux, roughness: 0.5, metalness: 0.3 }), rouillePont: () => m('#8b6148', { ...deux, roughness: 0.9 }), betonPont: () => m('#cfcbc0', { ...deux, roughness: 0.9 }),
    betonUse: () => m('#8d8b80', { ...deux, roughness: 0.95 }), macadamPont: () => m('#5d5f61', { ...deux, roughness: 0.95 }), rougeSol: () => m('#8f5c50', { ...deux, roughness: 0.95 }), bleuPale: () => m('#a9c3c6', { ...deux, roughness: 0.6 }),
    acierPale: () => m('#c3c8c9', { ...deux, roughness: 0.45, metalness: 0.3 }),
  });
  const SOL = 0.24, mat = (n) => MAT[n]();
  /** Point relevé [est, nord] : sa place dans le modèle, à la hauteur y. */
  const pt = (p, y = 0) => [p[0], y, -p[1]];
  const mi = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const repere = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; plan = u; return { l, u, n: [-u[1], u[0]], ry: Math.atan2(u[1], u[0]) }; };
  const decale = (p, n, d) => [p[0] + n[0] * d, p[1] + n[1] * d];
  /** Direction [est, nord] de la dernière poutre commencée : un montant vertical présente sa grande face dans ce plan. */
  let plan = [1, 0];
  /** Barre plate entre deux points du modèle, dans le plan de la poutre : h de haut, e d'épaisseur. */
  const fer = (D, a, b, h, e, k) => { const A = new X.Vector3(...a), B = new X.Vector3(...b), d = B.clone().sub(A), g = D.k.add(new X.BoxGeometry(d.length(), h, e), mat(k), 0, 0, 0); g.position.copy(A).add(B).multiplyScalar(0.5); const x = d.normalize(), z = (Math.abs(x.y) > 0.99 ? new X.Vector3(plan[1], 0, plan[0]) : new X.Vector3(-x.z, 0, x.x)).normalize(), y = new X.Vector3().crossVectors(z, x).normalize(); z.crossVectors(x, y); g.quaternion.setFromRotationMatrix(new X.Matrix4().makeBasis(x, y, z)); return g; };
  /** Tablier plein : contour [est, nord], dessus et sous-face. */
  const tablier = (D, c, k = 'macadamPont', y = SOL - 0.02, ep = 0.7) => { D.face(k, ...c.map((p) => pt(p, y))); D.face('betonUse', ...c.map((p) => pt(p, y - ep))); c.forEach((p, i) => { const q = c[(i + 1) % c.length]; D.face('betonUse', pt(p, y - ep), pt(q, y - ep), pt(q, y), pt(p, y)); }); };
  /** Garde-corps à barreaux entre deux points. */
  const balustrade = (D, a, b, k, y = SOL, h = 1.1, pas = 0.32) => { const { l } = repere(a, b), n = Math.round(l / pas); for (const v of [0.12, h]) fer(D, pt(a, y + v), pt(b, y + v), v > 1 ? 0.09 : 0.05, 0.07, k); for (let i = 0; i <= n; i++) { const p = mi(a, b, i / n), g = i % 6 === 0; D.boite(k, g ? 0.08 : 0.025, h, g ? 0.08 : 0.025, p[0], y, -p[1]); } };
  /**
   * Poutre en treillis de a à b : montants, diagonales et membrure haute, droite ou en arc. h0 hauteur aux bouts, h1 au milieu, n panneaux.
   * Rend la hauteur de la membrure à la part t du trajet.
   */
  const treillis = (D, a, b, { h0, h1 = h0, n, k, y = SOL, w = 0.42, croix = 0, plein = 0.9 }) => {
    const haut = (t) => h0 + (h1 - h0) * 4 * t * (1 - t), at = (t, v) => pt(mi(a, b, t), y + v), { n: N } = repere(a, b), semelle = (t, v, s) => pt(decale(mi(a, b, t), N, (s * w) / 2), y + v);
    for (let i = 0; i < n; i++) {
      const t = i / n, q = (i + 1) / n;
      fer(D, at(t, haut(t)), at(q, haut(q)), 0.34, w, k); // membrure haute
      fer(D, at(t, 0.14), at(q, 0.14), 0.28, w, k);
      const g = t < 0.5, bas = g ? q : t, cime = g ? t : q; // diagonales montant vers les bouts
      for (const s of [-1, 1]) fer(D, semelle(cime, haut(cime) - 0.15, s * 0.7), semelle(bas, 0.25, s * 0.7), 0.2, 0.07, k);
      if (croix) for (const s of [-1, 1]) fer(D, semelle(bas, haut(bas) - 0.15, s * 0.7), semelle(cime, 0.25, s * 0.7), 0.14, 0.05, k);
    }
    for (let i = 0; i <= n; i++) { const t = i / n, bout = i === 0 || i === n; for (const s of [-1, 1]) fer(D, semelle(t, 0, s * 0.72), semelle(t, haut(t), s * 0.72), bout ? 0.5 : 0.26, 0.08, k); if (bout && plein) fer(D, at(t, 0), at(t, haut(t) + 0.12), 0.62, w, k); else for (let v = 0.5; v < haut(t) - 0.4; v += 0.7) fer(D, semelle(t, v, -0.7), semelle(t, v + 0.35, 0.7), 0.05, 0.05, k); }
    return haut;
  };
  /** Passerelle droite à côté d'un pont : platelage et deux garde-corps. */
  const passerelle = (D, a, b, w, sol, k, y = SOL) => { const { n } = repere(a, b), c = [decale(a, n, w / 2), decale(b, n, w / 2), decale(b, n, -w / 2), decale(a, n, -w / 2)]; tablier(D, c, sol, y, 0.5); balustrade(D, c[0], c[1], k, y); balustrade(D, c[3], c[2], k, y); };

  // ————— Pont de Rosendaël : deux grandes poutres bordeaux, chaussée élargie au sud —————
  STATUES['pont-rosendael'] = () => {
    const D = new Dessin();
    tablier(D, [[-27, 23.4], [34.7, 10.4], [26, -17.4], [-27, -8]]);
    treillis(D, [-18, 19.8], [34.1, 9], { h0: 2, h1: 4.2, n: 14, k: 'bordeaux', w: 0.55, croix: 1 });
    treillis(D, [-24.5, 7.5], [26.6, -2.6], { h0: 2, h1: 4.2, n: 14, k: 'bordeaux', w: 0.55, croix: 1 });
    balustrade(D, [-18.5, 22], [34.3, 11], 'bordeaux'); balustrade(D, [-25.8, -7.5], [25.6, -16.7], 'bleuPale');
    for (const p of [[-19.5, 20], [-26, 7.8], [35.4, 8.7], [28, -2.9]]) D.boite('betonPont', 1.5, 1.15, 0.8, p[0], SOL, -p[1], 0.2);
    return O.fusion(D.fin());
  };
  // ————— Pont Carnot : poutres bordeaux en arc bas, une passerelle à sol rouge de chaque côté —————
  STATUES['pont-carnot'] = () => {
    const D = new Dessin();
    tablier(D, [[-21.6, 3.2], [29, 6.6], [29.6, -8], [-20, -11.4]]);
    treillis(D, [-20.9, 1.7], [28.4, 5.2], { h0: 1.9, h1: 3.3, n: 12, k: 'bordeaux', w: 0.7 });
    treillis(D, [-19.5, -9.8], [29.1, -6.4], { h0: 1.9, h1: 3.3, n: 12, k: 'bordeaux', w: 0.7 });
    passerelle(D, [-31.5, 6.9], [35, 11.4], 2.3, 'rougeSol', 'noirPont'); passerelle(D, [-29.8, -14.5], [35, -11.5], 3, 'rougeSol', 'noirPont');
    for (const s of [0, 0.7]) D.k.bar(pt([-18, -20.6 - s], 0.1), pt([34, -17.6 - s], 0.1), 0.2, mat('bleuPale'), 8); // conduites le long du pont
    return O.fusion(D.fin());
  };
  // ————— Pont des Quatre Écluses, route de Furnes : poutres grises en arc, passerelle verte au sud —————
  STATUES['pont-furnes'] = () => {
    const D = new Dessin();
    tablier(D, [[-19, 9.2], [20.6, 11.1], [21, -2.2], [-17.8, -3.9]]);
    treillis(D, [-18.3, 7.6], [19.9, 9.5], { h0: 1.1, h1: 3.4, n: 10, k: 'grisTreillis', w: 0.55 });
    treillis(D, [-17, -2.2], [20, -0.6], { h0: 1.1, h1: 3.4, n: 10, k: 'grisTreillis', w: 0.55 });
    const a = [-20.2, -9], b = [19.2, -6.2], { n } = repere(a, b);
    tablier(D, [decale(a, n, 1.3), decale(b, n, 1.3), decale(b, n, -1.3), decale(a, n, -1.3)], 'rougeSol', 0.1, 0.25);
    for (const s of [-1.35, 1.35]) treillis(D, decale(a, n, s), decale(b, n, s), { h0: 2.1, n: 20, k: 'vertPasserelle', y: -0.9, w: 0.16, croix: 1, plein: 0 });
    return O.fusion(D.fin());
  };
  // ————— Pont Ghesquière, Saint-Pol : deux arcs de béton blanc et leurs suspentes, au-dessus du boulevard Simone-Veil —————
  STATUES['pont-ghesquiere'] = () => {
    const D = new Dessin(), y = Ouvrages3D.HAUT, H = 6.2, n = 18, arcs = [[[-12.1, 18.3], [-2.2, -9.3]], [[-2.6, 19.1], [7.6, -7.6]]], h = (t) => H * 4 * t * (1 - t);
    for (const [a, b] of arcs) {
      for (let i = 0; i < n; i++) fer(D, pt(mi(a, b, i / n), y + h(i / n)), pt(mi(a, b, (i + 1) / n), y + h((i + 1) / n)), 0.75, 0.55, 'betonPont');
      fer(D, pt(a, y - 0.15), pt(b, y - 0.15), 1.15, 0.6, 'betonPont');
      for (let i = 2; i < n - 1; i += 2) fer(D, pt(mi(a, b, i / n), y), pt(mi(a, b, i / n), y + h(i / n)), 0.42, 0.3, 'betonPont');
      balustrade(D, a, b, 'grisTreillis', y + 0.4, 0.75);
      for (const e of [a, b]) D.boite('betonPont', 1, y + 0.9, 1, e[0], 0, -e[1], 0.35);
    }
    for (const t of [0.36, 0.45, 0.55, 0.64]) fer(D, pt(mi(...arcs[0], t), y + h(t)), pt(mi(...arcs[1], t), y + h(t)), 0.4, 0.4, 'betonPont'); // entretoises
    return O.fusion(D.fin());
  };
  // ————— Pont tournant du môle 2 : membrures rouges, montants gris en chevalet —————
  STATUES['pont-mole2'] = () => {
    const D = new Dessin(), N = [[-28.8, -6.2], [20.5, 7.4]], S = [[-25.5, -13.3], [22.9, 0]], H = 3.6;
    tablier(D, [[-29.4, -4.7], [20.3, 9], [23.4, -1.5], [-25, -14.9]]);
    for (const [[a, b], s] of [[N, 1], [S, -1]]) {
      const { n } = repere(a, b), k = 6, haut = (t, v) => pt(mi(a, b, t), SOL + v);
      fer(D, haut(0.07, H), haut(0.93, H), 0.5, 0.5, 'rougePont');
      for (const [t, q] of [[0, 0.07], [1, 0.93]]) for (const v of [-0.22, 0.22]) fer(D, pt(decale(mi(a, b, t), n, v), SOL), pt(decale(mi(a, b, q), n, v), SOL + H), 0.42, 0.09, 'rougePont');
      fer(D, haut(0, 0.2), haut(1, 0.2), 0.35, 0.4, 'rougePont');
      for (let i = 0; i <= k; i++) { const t = 0.07 + (0.86 * i) / k, w = 0.86 / k; for (const v of [-0.2, 0.2]) fer(D, pt(decale(mi(a, b, t), n, v), SOL), pt(decale(mi(a, b, t), n, v), SOL + H), 0.3, 0.07, 'grisTreillis');
        if (i < k) for (const [u, o] of [[t, t + w / 2], [t + w, t + w / 2]]) for (const v of [-0.2, 0.2]) fer(D, pt(decale(mi(a, b, u), n, v), SOL + H - 0.2), pt(decale(mi(a, b, o), n, v), SOL + 0.3), 0.24, 0.07, 'grisTreillis');
        fer(D, pt(decale(mi(a, b, t), n, s * 1.7), SOL + 0.1), pt(mi(a, b, t), SOL + H - 0.3), 0.2, 0.2, 'grisTreillis'); // chevalets, vers l'extérieur
      }
      balustrade(D, decale(a, n, s * 1.8), decale(b, n, s * 1.8), 'rougePont');
    }
    return O.fusion(D.fin());
  };
  // ————— Pont basculant de l'écluse Trystram : garde-corps pleins, portique et contrepoids de béton —————
  STATUES['pont-trystram'] = () => {
    const D = new Dessin();
    tablier(D, [[-20.6, 5.2], [6, 6.3], [6.2, -6], [-20.6, -7.2]]);
    for (const [a, b] of [[[-20.3, 3.8], [5.5, 4.8]], [[-20.3, -5.9], [5.5, -4.5]]]) {
      const { ry } = repere(a, b), k = 13; fer(D, pt(a, SOL + 0.85), pt(b, SOL + 0.85), 1.5, 0.14, 'acierPale'); fer(D, pt(a, SOL + 1.65), pt(b, SOL + 1.65), 0.14, 0.4, 'acierPale');
      for (let i = 0; i <= k; i++) { const p = mi(a, b, i / k); D.boite(i % k ? 'acierPale' : 'rougePont', i % k ? 0.1 : 0.5, i % k ? 1.6 : 1.9, i % k ? 0.36 : 0.5, p[0], SOL, -p[1], ry); }
      const c = mi(a, b, 0.02); // jambe rouge qui monte au portique
      for (const v of [-0.3, 0.3]) fer(D, pt([c[0] + 5.5, c[1] + v], SOL + 0.6), pt([c[0] - 1.2, c[1] + v], 6), 0.4, 0.12, 'rougePont');
    }
    for (const z of [5.6, -7.4]) { D.boite('noirPont', 1.3, 6.4, 1, -23, 0, -z); D.boite('noirPont', 3.6, 0.7, 1.1, -23.4, 5.6, -z); balustrade(D, [-25.2, z + (z > 0 ? 0.8 : -0.8)], [-21, z + (z > 0 ? 0.8 : -0.8)], 'noirPont', 6.3, 1, 0.6); }
    D.boite('noirPont', 1.6, 1.1, 14, -23, 5.7, 0.9);
    D.boite('betonUse', 4.8, 4.6, 10.8, -24.8, 7, 0.9, 0, 0, -0.14); D.boite('betonPont', 5.1, 0.3, 11.1, -25.2, 11.5, 0.9, 0, 0, -0.14);
    for (const z of [9, -10.5]) { D.k.cyl(0.09, 9, mat('noirPont'), 9, 4.5, -z); D.boite('noirPont', 0.6, 1.4, 0.4, 9, 6.4, -z); } // feux
    return O.fusion(D.fin());
  };
  // ————— Pont de la Samaritaine, rue du Magasin-Général : grandes poutres pleines rouillées, piliers de brique —————
  STATUES['pont-samaritaine'] = () => {
    const D = new Dessin();
    for (const [a, b] of [[[-14.3, 4.8], [2.6, -17]], [[-6, 10.5], [9.5, -11]]]) {
      const { l, ry } = repere(a, b), k = Math.round(l / 1.3); fer(D, pt(a, SOL + 0.95), pt(b, SOL + 0.95), 1.9, 0.12, 'rouillePont'); fer(D, pt(a, SOL + 1.95), pt(b, SOL + 1.95), 0.1, 0.55, 'rouillePont');
      for (let i = 0; i <= k; i++) { const p = mi(a, b, i / k); D.boite('rouillePont', 0.09, 1.9, 0.42, p[0], SOL, -p[1], ry); }
      for (const e of [mi(a, b, -0.03), mi(a, b, 1.03)]) { D.boite('briqueLegere', 1.1, 2.2, 1.1, e[0], 0, -e[1], ry); D.boite('betonPont', 1.3, 0.22, 1.3, e[0], 2.2, -e[1], ry); }
    }
    balustrade(D, [4.5, 16.5], [22, -7.5], 'vertPasserelle');
    return O.fusion(D.fin());
  };
  MAT.briqueLegere ||= () => MAT.brique();
  /**
   * Pont-levis à balancier : de chaque côté, un poteau noir, un long fléau rouge effilé et son tirant. fleaux : talon et pointe au sol ;
   * t : place du poteau le long du fléau.
   */
  const levis = (fleaux, t) => {
    const D = new Dessin(), H = 12.4;
    for (const [a, b] of fleaux) {
      const { l, ry } = repere(a, b), p = mi(a, b, t), y = (u) => H - 0.4 + (u - t) * 3.4, B = D.sous(a[0], -a[1], ry), dy = Math.atan2(y(1) - y(0), l);
      D.boite('noirPont', 1.15, H - 0.9, 0.85, p[0], 0, -p[1], ry); D.boite('betonPont', 2.4, 0.5, 2, p[0], 0, -p[1], ry);
      // Fléau : caisson haut au talon, effilé vers la pointe
      const s = new X.Shape([[0, -0.9], [0.4, -1.5], [l * 0.18, -1.35], [l * t, -0.85], [l, -0.22], [l, 0.12], [l * t, 0.65], [0.3, 0.75], [0, 0.4]].map((q) => new X.Vector2(...q))), f = B.k.add(new X.ExtrudeGeometry(s, { depth: 1.05, bevelEnabled: false }), mat('rougePont'), 0, y(0), -0.525);
      f.rotation.z = dy;
      // Vérins rouges au dos du poteau, tirant noir près de la pointe
      for (const v of [-0.62, 0.62]) B.k.bar([l * t - 0.95, 1.2, v], [l * t - 0.95, y(t - 0.04) - 0.8, v], 0.15, mat('rougePont'), 8);
      B.k.bar([l * 0.9, y(0.9) - 0.2, 0], [l * 1.02, SOL + 0.1, 0], 0.13, mat('noirPont'), 8);
      B.k.cyl(0.55, 1.5, mat('noirPont'), l * t, H - 0.55, 0, 'z', 0.55, 16);
    }
    return O.fusion(D.fin());
  };
  STATUES['pont-universite'] = () => levis([[[4.6, 12.1], [-19.8, -0.7]], [[11.3, 0.1], [-13.7, -14]]], 0.46);
  STATUES['pont-pertuis'] = () => levis([[[-12.4, 9.4], [1.8, -9.7]], [[-2.8, 17], [10.7, -1.5]]], 0.36);
  // ————— Pont de la Bataille du Texel : quatre mâts effilés, inclinés vers le large —————
  STATUES['pont-texel'] = () => {
    const D = new Dessin(), c = [1.5, 0.2];
    for (const p of [[-12.6, -1.9], [9, 14.5], [15.4, 1.6], [-5.7, -13.4]]) {
      const d = [p[0] - c[0], p[1] - c[1]], A = pt(p, -0.6), B = pt([p[0] + Math.sign(d[0] - d[1]) * -1.1, p[1] + Math.sign(d[1] - d[0]) * 1.4], 13), v = new X.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), L = v.length(), e = D.k.add(new X.CylinderGeometry(0.14, 0.62, L, 12), mat('acierPale'), (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2);
      e.quaternion.setFromUnitVectors(new X.Vector3(0, 1, 0), v.clone().normalize());
      D.k.add(new X.ConeGeometry(0.16, 0.7, 10), mat('rougePont'), B[0], B[1] + 0.3, B[2]); D.boite('betonPont', 1.9, 0.9, 1.9, p[0], -0.6, -p[1], 0.7);
    }
    return O.fusion(D.fin());
  };
  // ————— Passerelle Saint-Martin, du palais de justice à la Basse Ville : deux poutres vertes en arc, platelage de bitume —————
  STATUES['passerelle-saint-martin'] = () => {
    const D = new Dessin(), A = 19, k = 'vertSaintMartin';
    tablier(D, [[-1.9, A], [1.9, A], [1.9, -A], [-1.9, -A]], 'macadamPont', SOL + 0.12, 0.45);
    for (const s of [-2.05, 2.05]) { treillis(D, [s, A], [s, -A], { h0: 1.5, h1: 4.3, n: 16, k, w: 0.3, plein: 0.6 }); fer(D, pt([s, A], SOL - 0.25), pt([s, -A], SOL - 0.25), 0.6, 0.26, k); for (const v of [0.45, 0.75, 1.1]) fer(D, pt([s * 0.9, A], SOL + v), pt([s * 0.9, -A], SOL + v), 0.05, 0.05, k); }
    for (let i = -8; i <= 8; i++) D.boite(k, 4.2, 0.25, 0.16, 0, SOL - 0.6, i * 2.35);
    for (const s of [-1, 1]) { D.boite('betonUse', 6.4, 2.6, 1.6, 0, SOL - 2.7, s * (A + 0.4)); for (const u of [-1, 1]) balustrade(D, [u * 2.3, s * A], [u * 9, s * (A + 0.6)], k); }
    // Lanterne à l'entrée sud, au milieu du passage
    D.k.cyl(0.13, 2.9, mat('noirPont'), 0, SOL + 1.45, A + 1.6, 'y', 0.07, 10); D.k.cyl(0.26, 0.5, mat('noirPont'), 0, SOL + 0.25, A + 1.6, 'y', 0.18, 10); D.k.cyl(0.14, 0.5, MAT.verriere(), 0, SOL + 3.15, A + 1.6, 'y', 0.2, 6); D.k.add(new X.ConeGeometry(0.26, 0.28, 6), mat('noirPont'), 0, SOL + 3.52, A + 1.6);
    return O.fusion(D.fin());
  };
  // ————— Pont des Bains : mâts de pavoisement penchés vers l'eau —————
  STATUES['pont-bains'] = () => {
    const D = new Dessin(), T = ['#e9e9e4', '#c43a35', '#d9d9d4', '#d98a35', '#e9e9e4', '#c43a35', '#4a78b0'];
    const N = [[16.1, 5.1], [10.8, 0.4], [4.7, -4.7], [-1, -9.4], [-6.5, -14], [-12.4, -18.5], [-17.9, -23.2]], S = [[25, -11], [20.1, -17.9], [14.2, -22.8], [8.3, -27.8]];
    [...N.map((p) => [p, [-0.62, 0.78]]), ...S.map((p) => [p, [0.62, -0.78]])].forEach(([p, n], i) => {
      const A = pt(p, 0), B = pt([p[0] + n[0] * 2.4, p[1] + n[1] * 2.4], 9.5), C = (t) => A.map((v, j) => v + (B[j] - v) * t);
      D.k.bar(A, B, 0.07, mat('acierPale'), 6);
      const h = C(0.98), b = C(0.72), w = [-0.78 * 1.15, 0, -0.62 * 1.15]; D.face(T[i % T.length], b, [b[0] + w[0], b[1] - 0.15, b[2] + w[2]], [h[0] + w[0], h[1] - 0.15, h[2] + w[2]], h);
    });
    return O.fusion(D.fin());
  };
})();
