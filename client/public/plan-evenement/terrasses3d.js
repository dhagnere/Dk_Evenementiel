/*
 * Terrasses et vérandas posées sur l'espace public devant les cafés et restaurants, d'après photos de rue et vue aérienne (TERRASSES de
 * releves-ville.js) ; Musée maritime et portuaire. Repère : x vers la droite de qui regarde la façade, z vers la rue, origine au centre.
 */
(() => {
  const { X, O, PI, Dessin, matiere, MAT, m, deux, bloc, lettres } = Monuments3D.outils, { MODELES, STATUES } = Monuments3D;
  Object.assign(MAT, {
    vitreClaire: () => m('#a9c0c6', { ...deux, roughness: 0.06, metalness: 0.3, transparent: true, opacity: 0.32 }),
    platelage: () => m('#8a7258', { ...deux, roughness: 0.95 }), plateau: () => m('#a98357', { roughness: 0.7 }), anthracite: () => m('#30353a', { ...deux, roughness: 0.6 }),
    briqueJaune: () => m('#b39a6a', { ...deux, roughness: 0.94, map: MAT.brique().map }), tuileOrange: () => m('#b8613c', { ...deux, roughness: 0.85 }), pierreGrise: () => m('#8b8a84', { ...deux, roughness: 1 }),
  });
  const al = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };

  /** Table et ses chaises. t : plateau, c : chaises, rond : table ronde. */
  const table = (D, x, z, t, c, n, rond) => {
    if (rond) D.k.cyl(0.38, 0.04, matiere(t), x, 0.74, z, 'y', 0.38, 12); else D.boite(t, 0.8, 0.04, 0.8, x, 0.72, z);
    D.boite('anthracite', 0.06, 0.72, 0.06, x, 0, z); D.boite('anthracite', 0.4, 0.03, 0.4, x, 0, z);
    for (const s of [-1, 1]) { if (al(n * 3 + s) < 0.08) continue; const u = x + s * (0.66 + al(n + s) * 0.12); D.boite(c, 0.42, 0.05, 0.42, u, 0.43, z); D.boite(c, 0.05, 0.45, 0.42, u + s * 0.2, 0.45, z); for (const a of [-0.17, 0.17]) for (const b of [-0.17, 0.17]) D.boite(c, 0.03, 0.44, 0.03, u + a, 0, z + b); }
  };
  /** Parasol carré, ouvert ou replié. */
  const parasol = (D, x, z, l, c, ferme) => {
    D.k.cyl(0.035, ferme ? 2.7 : 2.75, MAT.anthracite(), x, 1.38, z, 'y', 0.035, 6); D.boite('anthracite', 0.7, 0.08, 0.7, x, 0, z);
    if (ferme) { D.k.add(new X.ConeGeometry(0.2, 1.9, 7), matiere(c), x, 1.95, z); return; }
    const g = new X.ConeGeometry(l * 0.7071, 0.62, 4, 1, true); g.rotateY(PI / 4); D.k.add(g, matiere(c), x, 2.75, z); D.boite(c, l, 0.2, 0.02, x, 2.26, z + l / 2); D.boite(c, l, 0.2, 0.02, x, 2.26, z - l / 2); for (const s of [-1, 1]) D.boite(c, 0.02, 0.2, l, x + (s * l) / 2, 2.26, z);
  };
  /** Claustra vitré entre deux points : soubassement, verre, montants. */
  const claustra = (D, a, b, h, c, bas) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), E = D.sous(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])), n = Math.max(1, Math.round(l / 1.7));
    if (bas) E.boite(c, l, bas, 0.07, l / 2, 0.04, 0); E.boite('vitreClaire', l, h - bas - 0.06, 0.03, l / 2, bas + 0.04, 0); E.boite(c, l, 0.05, 0.07, l / 2, h, 0); for (let i = 0; i <= n; i++) E.boite(c, 0.07, h + 0.05, 0.09, (l * i) / n, 0, 0);
  };
  const bac = (D, x, z, c, fleurs) => { D.boite(c, 0.9, 0.5, 0.42, x, 0, z); for (let i = 0; i < 5; i++) D.k.add(new X.SphereGeometry(0.17, 6, 5), matiere(fleurs && i % 2 ? fleurs : '#4a6b38'), x - 0.32 + i * 0.16, 0.6 + (i % 2) * 0.08, z); };

  STATUES.terrasse = (p) => {
    const o = p.t, D = new Dessin(), w = o.L / 2, d = o.P / 2, c = o.c || 'anthracite', t = o.t || 'plateau', ch = o.ch || 'anthracite';
    if (o.sol) D.boite(o.sol, o.L, 0.1, o.P, 0, 0, 0);
    if (o.toit) { // véranda fermée : ossature, vitrage, toit débordant, enseigne
      const h = o.h || 2.95, bas = o.bas ?? 0.25;
      for (const [a, b] of [[[-w, d], [w, d]], [[w, d], [w, -d]], [[-w, -d], [-w, d]]]) { claustra(D, a, b, h - 0.35, c, bas); }
      D.boite(c, o.L + 0.1, 0.62, o.P + 0.1, 0, h - 0.35, 0); D.boite(o.toit, o.L + 0.16, 0.06, o.P + 0.16, 0, h + 0.27, 0);
      if (o.n) D.k.plane(Math.min(o.L * 0.8, o.n.length * 0.34), 0.46, O.sign(o.n, o.f || '#3c464d', o.e || '#f3f3f0', 512, 80), 0, h - 0.04, d + 0.07);
    } else if (o.v) { // claustras sur trois côtés, avec un passage devant
      const h = o.v, q = o.L > 5 ? 0.8 : 0.6, bas = o.bas ?? 0.35; claustra(D, [-w, d], [-q, d], h, c, bas); claustra(D, [q, d], [w, d], h, c, bas); claustra(D, [w, d], [w, -d], h, c, bas); claustra(D, [-w, -d], [-w, d], h, c, bas);
    }
    if (o.bande) { const n = Math.max(2, Math.round(o.L / 0.6)); for (let i = 0; i < n; i++) { const a = -w + (o.L * i) / n, b = a + o.L / n; D.face(o.bande, [a, 2.35, d * 0.5], [b, 2.35, d * 0.5], [b, 2.95, -d], [a, 2.95, -d]); D.face(o.bande, [a, 2.12, d * 0.5], [b, 2.12, d * 0.5], [b, 2.35, d * 0.5], [a, 2.35, d * 0.5]); } } // store banne
    const nx = Math.max(1, Math.floor((o.L - 0.7) / 2.15)), nz = Math.max(1, Math.floor((o.P - 0.5) / 1.25));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const n = i * 7 + j * 13 + 3; if (!o.toit && i === nx >> 1 && nx > 2 && j === nz - 1) continue; table(D, -w + ((i + 0.5) * (o.L - 0.3)) / nx + 0.15 + (al(n) - 0.5) * 0.14, -d + ((j + 0.5) * o.P) / nz, t, Array.isArray(ch) ? ch[(i + j) % ch.length] : ch, n, o.rond); }
    if (o.par) { const [k, l, coul, ferme] = o.par, r = o.rangs || 1; for (let j = 0; j < r; j++) for (let i = 0; i < k; i++) parasol(D, -w + ((i + 0.5) * o.L) / k, r > 1 ? -d + ((j + 0.5) * o.P) / r : 0, l, coul, ferme); }
    if (o.fl) for (let i = 0, k = Math.max(2, Math.round(o.L / 3)); i <= k; i++) if (i !== k / 2) bac(D, -w + 0.5 + ((o.L - 1) * i) / k, d - 0.28, c, o.fl === 1 ? '' : o.fl);
    return O.fusion(D.fin());
  };

  /**
   * Véranda du café Au Palais Jean Bart, au coin de la rue Dupouy (photos d'avril 2025) : menuiserie brune, bandeau de bois gravé, toit de
   * tôle brune arrondi qui se prolonge en auvent sur l'entrée, enseigne peinte sur le mur. z vers la place, x vers Chamas Tacos.
   */
  MODELES['veranda-palais'] = () => {
    const D = new Dessin(), B = '#5a4030', T = '#8b7050', V = [[-5.7, 0.05], [-4.9, 2.35], [-4.3, 3], [4.2, 3], [4.2, 2], [5.7, 0.05]], h = 2.75;
    const mots = [['SALON DE THÉ'], ['SNACK'], ['CAFÉ GLACIER', 'SALON DE THÉ', 'PALAIS JEAN BART'], ['BAR'], ['CAFÉ BRASSERIE']];
    for (let i = 1; i < V.length; i++) {
      const a = V[i - 1], b = V[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), E = D.sous(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])), n = Math.max(1, Math.round(l / 1.45));
      E.boite(B, l, 0.42, 0.1, l / 2, 0, 0); E.boite('vitrage', l, 1.95, 0.04, l / 2, 0.42, -0.02); E.boite('#e9ecec', l, 0.34, 0.05, l / 2, 0.44, 0); // bas de vitre dépoli
      E.boite('#6b4c38', l + 0.06, 0.38, 0.14, l / 2, 2.37, 0); for (let k = 0; k <= n; k++) E.boite(B, 0.1, h, 0.13, (l * k) / n, 0, 0);
      mots[i - 1].forEach((t, k, tous) => { const w = Math.min(l / tous.length - 0.2, t.length * 0.17); if (w > 0.4) E.k.plane(w, 0.2, O.sign(t, '#6b4c38', '#e6d9bd', 512, 64), (l * (k + 0.5)) / tous.length, 2.56, 0.08); });
    }
    D.k.plane(1.2, 0.5, O.sign('LE PALAIS JEAN BART', '#2b3a44', '#eef0ee', 512, 200), 0.66, 1.75, 3.05);
    // Toit arrondi : quatre anneaux, du bord jusqu'au mur
    const nor = V.map((p, i) => { const a = V[Math.max(0, i - 1)], b = V[Math.min(V.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const anneau = (d, y) => V.map((p, i) => [p[0] + nor[i][0] * d, y, Math.max(0.04, p[1] + nor[i][1] * d)]);
    const R = [anneau(0.38, 2.78), anneau(0.3, 3.12), anneau(0.05, 3.36), anneau(-0.4, 3.48), anneau(-0.4, 3.62).map((p) => [p[0], 3.62, 0.03])];
    for (let k = 1; k < R.length; k++) for (let i = 1; i < V.length; i++) D.face(T, R[k - 1][i - 1], R[k - 1][i], R[k][i], R[k][i - 1]);
    for (let i = 1; i < V.length; i++) { const a = R[0][i - 1], b = R[0][i]; D.face('#e8e6df', [a[0], 2.72, a[2]], [b[0], 2.72, b[2]], b, a); D.face(B, [a[0], 2.76, a[2]], [V[i - 1][0], 2.76, V[i - 1][1]], [V[i][0], 2.76, V[i][1]], [b[0], 2.76, b[2]]); }
    // Auvent sur l'entrée, enseigne du mur et disque de brasseur
    for (const [z0, y0, z1, y1] of [[1.35, 2.78, 1.28, 3.1], [1.28, 3.1, 0.95, 3.36], [0.95, 3.36, 0.03, 3.6]]) D.face(T, [4.9, y0, z0], [8.7, y0, z0], [8.7, y1, z1], [4.9, y1, z1]);
    D.k.plane(4.8, 0.5, O.sign('CAFÉ AU PALAIS JEAN BART', '#d8cfb4', '#27509a', 1024, 108), 6.1, 3.93, 0.16); D.boite('#8f866c', 4.9, 0.56, 0.08, 6.1, 3.65, 0.08);
    D.k.cyl(0.34, 0.1, matiere('#b3342c'), 8.75, 3.15, 0.75, 'x', 0.34, 18);
    return O.fusion(D.fin());
  };

  // ————— Musée maritime et portuaire, ancien entrepôt des tabacs —————
  /** Brique jaune sur soubassement gris, travées entre contreforts, corniche de brique rouge, huit toits de tuile en travers. z vers le quai. */
  MODELES['musee-portuaire'] = (loin) => {
    const D = new Dessin(), P = [[-25, 0], [25, 0], [25, -30.8], [-25, -28.8]], H = 16.3, B = 'briqueJaune';
    bloc(D, P, 0, H, B, 'plinthe');
    const linteau = (E, x, y, w) => { E.boite('briqueJaune', w + 0.6, 0.3, 0.14, x, y, 0.04); for (const s of [-1, 1]) E.boite('briqueJaune', 0.24, 0.5, 0.18, x + s * (w / 2 + 0.2), y - 0.2, 0.04); };
    /** Fenêtre haute à arc surbaissé : menuiserie blanche. */
    const fen = (E, x, y, w, h) => { E.boite('ombre', w + 0.12, h + 0.12, 0.05, x, y - 0.06, 0.02); E.boite('verre', w, h, 0.08, x, y, 0.03); linteau(E, x, y + h + 0.04, w); E.boite('pierreGrise', w + 0.24, 0.12, 0.2, x, y - 0.16, 0.05); if (loin) return; for (const u of [-w / 2 + 0.05, 0, w / 2 - 0.05]) E.boite('blanc', 0.09, h, 0.12, x + u, y, 0.03); for (const v of [0.02, 0.36, 0.7, 0.98]) E.boite('blanc', w, 0.07, 0.12, x, y + h * v - 0.03, 0.03); };
    /** Grande verrière toute hauteur, à lames de verre. */
    const verriere = (E, x, y, w, h) => { E.boite('anthracite', w + 0.2, h + 0.2, 0.08, x, y - 0.1, 0.02); E.boite('vitrage', w, h, 0.12, x, y, 0.03); if (loin) return; for (let i = 0; i <= 5; i++) E.boite('anthracite', 0.07, h, 0.22, x - w / 2 + (w * i) / 5, y, 0.05); E.boite('rouge' in MAT ? 'rouge' : '#b8323a', 0.14, h, 0.05, x + w * 0.12, y, 0.1); };
    const portail = (E, x, w, h, mat) => { const s = new X.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - 0.5); s.quadraticCurveTo(0, h + 0.35, -w / 2, h - 0.5); s.closePath(); E.k.add(new X.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }), matiere(mat), x, 0.05, 0.03); linteau(E, x, h - 0.05, w); };
    P.forEach((a, i) => {
      const b = P[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), E = D.sous(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])), n = i % 2 ? 7 : 13, p = l / n;
      E.boite('pierreGrise', l + 0.1, 2.05, 0.12, l / 2, 0, 0.02); E.boite(B, l + 0.1, 0.3, 0.2, l / 2, 6.25, 0.05); E.boite('brique', l + 0.3, 0.4, 0.34, l / 2, H - 0.75, 0.1); E.boite(B, l + 0.4, 0.35, 0.5, l / 2, H - 0.35, 0.12); E.boite('brique', l + 0.45, 0.14, 0.6, l / 2, H, 0.12);
      if (!loin) for (let k = 0; k < l / 0.7; k++) E.boite('brique', 0.28, 0.3, 0.3, 0.3 + k * 0.7, H - 1.02, 0.06);
      for (let k = 0; k <= n; k++) { E.boite(B, 0.85, H - 0.7, 0.34, Math.max(0.42, Math.min(l - 0.42, k * p)), 0, 0.14); E.boite('pierreGrise', 0.95, 2.05, 0.4, Math.max(0.47, Math.min(l - 0.47, k * p)), 0, 0.14); }
      for (let k = 0; k < n; k++) {
        const x = (k + 0.5) * p;
        if (i) { fen(E, x, 3, 1.1, 1.9); fen(E, x, 7.2, 1.15, 2.6); fen(E, x, 11, 1.15, 1.7); fen(E, x, 14, 1, 0.9); continue; }
        fen(E, x, 14.05, 1.05, 0.85);
        if (k === 5 || k === 6) { verriere(E, x, 6.9, 2.55, 6.2); lettres(E, k === 5 ? 'PORT' : 'MUSÉE', k === 5 ? 1.2 : 2.1, k === 5 ? 0.42 : 0.6, x - (k === 5 ? 0.4 : 0), k === 5 ? 9.8 : 11.6, 0.24, '#ffffff'); lettres(E, k === 5 ? 'CENTER' : 'MARITIME &', 1.8, 0.4, x, k === 5 ? 9.3 : 11.1, 0.24, '#ffffff'); if (k === 6) lettres(E, 'PORTUAIRE', 1.9, 0.4, x, 10.65, 0.24, '#ffffff'); } else if (k === 4) { E.boite('#eef1f2', 2.5, 6.6, 0.06, x, 6.9, 0.16); E.boite('#3f8fc4', 2.5, 1.9, 0.02, x, 7.4, 0.2); lettres(E, 'DUCHESSE ANNE', 2.2, 0.34, x, 12.8, 0.22, '#23406a'); lettres(E, 'MONUMENT HISTORIQUE', 2.2, 0.26, x, 7.7, 0.24, '#ffffff'); } else { fen(E, x, 7.2, 1.2, 2.7); fen(E, x, 11, 1.2, 1.75); }
        if (k === 3) portail(E, x, 2.75, 4.9, '#8493a3'); else if (k === 11) { portail(E, x, 2.75, 4.9, 'vitrage'); if (!loin) for (const u of [-0.7, 0, 0.7]) E.boite('anthracite', 0.06, 4.6, 0.18, x + u, 0.1, 0.03); }
        else if (k === 4) { E.boite('ombre', 2.7, 4.6, 0.1, x, 0, 0.04); E.boite('vitrage', 1.1, 3.6, 0.14, x - 0.6, 0.1, 0.05); E.boite('#d9d8d2', 1.15, 4.3, 0.12, x + 0.7, 0.1, 0.12); } else if (k === 5) verriere(E, x, 1, 2.55, 3.8); else if (k === 6) { E.boite('ombre', 2.7, 4.6, 0.1, x, 0, 0.04); E.boite('vitrage', 2.3, 2.6, 0.14, x, 0.1, 0.06); if (!loin) for (const u of [-1.15, 0, 1.15]) E.boite('anthracite', 0.08, 4.5, 0.2, x + u, 0, 0.06); } else fen(E, x, 2.9, 1.15, 2.1);
      }
      if (!i && !loin) for (const k of [2, 7, 12]) E.k.cyl(0.07, H - 1, MAT.zinc?.() || matiere('#7d848a'), k * p + 0.5, (H - 1) / 2, 0.42);
    });
    // Huit nefs de tuile, faîtes perpendiculaires au quai, croupes aux deux bouts
    const n = 8, p = 50 / n; for (let i = 0; i < n; i++) { const x0 = -25 + i * p, x1 = x0 + p, xf = (x0 + x1) / 2, z0 = -0.4, z1 = -28.6 - (2 * (xf + 25)) / 50 + 0.4, y0 = H + 0.05, y1 = H + 2.35, r = p * 0.42; D.pan([x0, y0, z1], [x0, y0, z0], [xf, y1, z0 - r], [xf, y1, z1 + r], 'tuileOrange'); D.pan([x1, y0, z0], [x1, y0, z1], [xf, y1, z1 + r], [xf, y1, z0 - r], 'tuileOrange'); D.pan([x0, y0, z0], [x1, y0, z0], [xf, y1, z0 - r], [xf, y1, z0 - r], 'tuileOrange'); D.pan([x1, y0, z1], [x0, y0, z1], [xf, y1, z1 + r], [xf, y1, z1 + r], 'tuileOrange'); if ((i === 2 || i === 4) && !loin) for (const [s, a, b] of [[-1, -13, -19]]) { const u = s * p * 0.25; D.boite('verriere', 0.08, 1.9, 6, xf + u, y0 + 0.25, (a + b) / 2, 0, 0, s * 0.92); } }
    // Devant le musée : ancre, banc, mâts et leurs pavillons, grands pots
    if (!loin) {
      { const E = D.sous(7.6, 2.4, 0.3); E.boite('ombre', 0.32, 3.1, 0.32, 0, 0.1, 0); E.k.cyl(0.11, 2.2, MAT.ombre(), 0, 2.95, 0, 'x', 0.11, 8); for (const s of [-1, 1]) { E.k.bar([0, 0.25, 0], [s * 1.05, 0.8, 0], 0.16, MAT.ombre(), 6); E.k.bar([s * 1.05, 0.8, 0], [s * 1.2, 1.45, 0], 0.13, MAT.ombre(), 6); } }
      D.boite('plateau', 1.8, 0.08, 0.45, 4.6, 0.42, 1.3); for (const u of [-0.7, 0.7]) D.boite('anthracite', 0.08, 0.42, 0.4, 4.6 + u, 0, 1.3);
      [[3.4, ['#2a3a8a', '#2a3a8a']], [12.6, ['#e8c83a', '#e8c83a']], [21.4, ['#23408f', '#eeeeee', '#c8323a']]].forEach(([x, k]) => { D.k.cyl(0.07, 9, MAT.blanc(), x, 4.5, 3.9, 'y', 0.05, 8); k.forEach((q, i) => D.boite(q, 0.45, 1.5, 0.02, x + 0.3 + i * 0.45, 7.3, 3.9)); });
      for (const [x, k, r] of [[-6.2, '#d9b43a', 0.55], [-4.9, '#2f8fa8', 0.36], [-8.3, '#7d8a8e', 0.5], [11, '#d9b43a', 0.5]]) { D.k.cyl(r * 0.75, r * 1.5, matiere(k), x, r * 0.75, 2.2, 'y', r, 14); D.k.add(new X.SphereGeometry(r * 1.05, 8, 7), matiere('#46663a'), x, r * 2.2, 2.2); }
      for (let x = -22; x < 24; x += 2.6) D.k.cyl(0.08, 0.9, matiere('#7d848a'), x, 0.45, 4.9, 'y', 0.07, 8);
    }
    return O.fusion(D.fin());
  };
})();
