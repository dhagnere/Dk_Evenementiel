// Rues couvertes : la BD TOPO donne l'altitude de la chaussée, le LiDAR celle du sol. Là où le sol passe d'un coup à plusieurs
// mètres au-dessus de la rue, une dalle la recouvre. Ce fichier sert aussi hors de la page, dans ville-atelier.js.
window.Tunnels = (() => {
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  /** Simplifie un contour fermé (Douglas-Peucker). */
  const simplifier = (l, tol) => {
    const garde = new Uint8Array(l.length), pile = [[0, l.length - 1]];
    garde[0] = garde[l.length - 1] = 1;
    while (pile.length) {
      const [a, b] = pile.pop();
      let m = 0, k = -1;
      const A = l[a], B = l[b], d = dist(A, B);
      for (let i = a + 1; i < b; i++) { const e = d < 0.01 ? dist(A, l[i]) : Math.abs((B[0] - A[0]) * (A[1] - l[i][1]) - (A[0] - l[i][0]) * (B[1] - A[1])) / d; if (e > m) { m = e; k = i; } }
      if (m > tol) { garde[k] = 1; pile.push([a, k], [k, b]); }
    }
    return l.filter((_, i) => garde[i]);
  };
  /** Plus long contour des cases marquées, en coordonnées de la grille. */
  const contour = (v, w, h) => {
    const suite = new Map(), arete = (a, b) => { const k = a[1] * (w + 1) + a[0]; suite.has(k) ? suite.get(k).push(b) : suite.set(k, [b]); };
    const at = (i, j) => i >= 0 && j >= 0 && i < w && j < h && v[j * w + i];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if (!at(i, j)) continue;
      if (!at(i, j - 1)) arete([i, j], [i + 1, j]);
      if (!at(i + 1, j)) arete([i + 1, j], [i + 1, j + 1]);
      if (!at(i, j + 1)) arete([i + 1, j + 1], [i, j + 1]);
      if (!at(i - 1, j)) arete([i, j + 1], [i, j]);
    }
    let long = [];
    for (const [k0, s] of suite) while (s.length) {
      const l = [[k0 % (w + 1), Math.floor(k0 / (w + 1))]];
      for (let p = s.pop(); p; ) { l.push(p); const n = suite.get(p[1] * (w + 1) + p[0]); p = n?.pop(); }
      if (l.length > long.length) long = l;
    }
    return long;
  };

  /**
   * Dalles au-dessus des rues. rues : [{ p: [[x, y, z]…], l }] au niveau du sol ; sol : altitudes, un point par mètre dans la zone C ;
   * bati(x, y) : vrai sous un bâtiment. Rend l'axe couvert (l), la hauteur de la dalle (h) et son contour (c).
   */
  const couvertures = (rues, sol, C, bati) => {
    const W = C[2] - C[0], H = C[3] - C[1], alt = (x, y) => { const i = Math.floor(x - C[0]), j = Math.floor(y - C[1]); return i >= 0 && j >= 0 && i < W && j < H ? sol[j * W + i] : NaN; };
    const r = [];
    for (const rue of rues) {
      const s = [];
      for (let i = 1; i < rue.p.length; i++) { const a = rue.p[i - 1], b = rue.p[i], n = Math.max(1, Math.round(dist(a, b))); if (a[2] < -90 || b[2] < -90) continue; for (let k = 0; k < n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; s.push({ x, y, z, d: alt(x, y) - z }); } }
      for (let i = 0; i < s.length; i++) {
        if (!(s[i].d > 2.2)) continue;
        let j = i;
        while (j + 1 < s.length && s[j + 1].d > 2.2) j++;
        const debut = i, fin = j;
        i = j;
        const n = fin - debut + 1, d = s.slice(debut, fin + 1).map((q) => q.d).sort((a, b) => a - b), h = d[n >> 1];
        // Une vraie dalle commence et finit net, et reste plate
        if (n < 6 || n > 170 || h > 9 || debut < 3 || fin > s.length - 4 || !(Math.abs(s[debut - 3].d) < 0.9) || !(Math.abs(s[fin + 3].d) < 0.9)) continue;
        if (d.filter((v) => Math.abs(v - h) < 0.7).length < n * 0.85) continue;
        const l = s.slice(debut, fin + 1), z = l.reduce((a, q) => a + q.z, 0) / n + h;
        // Étendue de la dalle : le sol à la même altitude, d'un seul tenant, à moins de 40 m de la rue
        const x0 = Math.floor(Math.min(...l.map((q) => q.x)) - C[0]) - 41, y0 = Math.floor(Math.min(...l.map((q) => q.y)) - C[1]) - 41, w = Math.ceil(Math.max(...l.map((q) => q.x)) - C[0]) + 42 - x0, g = Math.ceil(Math.max(...l.map((q) => q.y)) - C[1]) + 42 - y0;
        const v = new Uint8Array(w * g), file = l.map((q) => [Math.floor(q.x - C[0]) - x0, Math.floor(q.y - C[1]) - y0]);
        for (const [a, b] of file) v[b * w + a] = 1;
        for (let k = 0; k < file.length; k++) for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = file[k][0] + da, b = file[k][1] + db, x = a + x0 + C[0] + 0.5, y = b + y0 + C[1] + 0.5;
          if (a < 0 || b < 0 || a >= w || b >= g || v[b * w + a] || !(Math.abs(alt(x, y) - z) < 0.5) || bati(x, y)) continue;
          if (!l.some((q) => (q.x - x) ** 2 + (q.y - y) ** 2 < 1600)) continue;
          v[b * w + a] = 1;
          file.push([a, b]);
        }
        const plein = v.slice();
        for (let b = 1; b < g - 1; b++) for (let a = 1; a < w - 1; a++) { const k = b * w + a; if (v[k] + v[k - 1] + v[k + 1] + v[k - w] + v[k + w] + v[k - w - 1] + v[k - w + 1] + v[k + w - 1] + v[k + w + 1] < 5) plein[k] = 0; else plein[k] = 1; }
        const c = simplifier(contour(plein, w, g).map(([a, b]) => [a + x0 + C[0], b + y0 + C[1]]), 1.7);
        if (c.length > 4) r.push({ l: l.filter((_, k) => k % 3 === 0 || k === n - 1).map((q) => [q.x, q.y]), h, r: rue.r, c });
      }
    }
    return r;
  };

  /**
   * Accès relevés à la main sur la photo aérienne et le LiDAR, là où la BD TOPO ne les donne pas. Repère : o en Lambert 93, u le long
   * de l'immeuble, v vers la rue, en mètres. rampes : montée piétonne du pied (u0) au dessus de la dalle (u1). tremies : descente de
   * voitures de la rue (u0) à la porte sous la dalle (u1), fond mètres plus bas ; p : panneau de parking.
   */
  const CONNUS = [{
    // Parvis de la Communauté urbaine, au-dessus de la rue du Pertuis de la Marine
    o: [655809.4, 7104675.2], u: [0.72443, -0.68935], v: [-0.68935, -0.72443],
    axe: [[1.9, 15.2], [45.5, 15.2]], haut: 2.97, rue: { n: 'Rue du Pertuis de la Marine', l: 4, t: 'Route à 1 chaussée', a: 1, d: 1 },
    contour: [[0.8, 0], [47.5, 0], [47.5, 5.9], [49, 5.9], [49, 9.9], [47, 9.9], [47, 20.9], [1.4, 20.9], [1.4, 9.9], [-1, 9.9], [-1, 5.9], [0.8, 5.9]],
    rampes: [{ u0: -19, u1: -1, v0: 5.9, v1: 9.9 }, { u0: 68, u1: 49, v0: 5.9, v1: 9.9 }],
    tremies: [{ u0: -19, u1: 0.8, v0: 1, v1: 5.7, fond: 1.45 }, { u0: 67, u1: 47.5, v0: 1, v1: 5.7, fond: 1.45, p: true }],
  }];
  /**
   * Accès de parkings souterrains, relevés sur la photo aérienne : pied et tête en Lambert 93 (de la rue vers la porte), largeur, profondeur.
   * marches : escalier pour piétons ; p : panneau de parking. La longueur et la largeur sont relevées, la profondeur est supposée.
   */
  const DESCENTES = [
    { a: [656262.2, 7104485.6], b: [656262.2, 7104506], l: 4.4, fond: 2.75, p: 1 }, // place Jean-Bart, depuis la rue du Président-Poincaré
    { a: [656194.4, 7104529.3], b: [656199.2, 7104529.3], l: 4.2, fond: 2.7, marches: 1 }, // place Jean-Bart, escalier devant Saint-Éloi
    { a: [656366.6, 7104640.6], b: [656366.6, 7104625.7], l: 4.8, fond: 2.5, p: 1 }, // rue du Château
    { a: [655564.3, 7104413.6], b: [655577.2, 7104424.7], l: 5.4, fond: 2.6, p: 1 }, // parvis de l'université
    { a: [656998.5, 7105986], b: [656996.4, 7105999.8], l: 4.4, fond: 2.4, p: 1 }, // casino
  ];
  /** Accès de parkings de la zone Z, dans le repère de la carte. */
  const descentes = (x0, y1, Z) => DESCENTES.map((d) => ({ ...d, a: [d.a[0] - x0, y1 - d.a[1]], b: [d.b[0] - x0, y1 - d.b[1]] })).filter((d) => d.a[0] > Z[0] - 30 && d.a[0] < Z[2] + 30 && d.a[1] > Z[1] - 30 && d.a[1] < Z[3] + 30);

  /**
   * Pose les dalles connues, avec leur contour net et leurs accès, que le relief les ait montrées ou non : au bord d'un quartier, ou
   * quand l'IGN tarde à répondre, il ne les montre pas. x0, y1 : coin nord-ouest de la carte en Lambert 93 ; Z : zone relevée.
   */
  const amenager = (dalles, x0, y1, Z) => {
    for (const k of CONNUS) {
      const o = [k.o[0] - x0, y1 - k.o[1]], U = [k.u[0], -k.u[1]], V = [k.v[0], -k.v[1]], pt = (u, v) => [o[0] + U[0] * u + V[0] * v, o[1] + U[1] * u + V[1] * v], m = pt(24, 11);
      if (m[0] < Z[0] - 60 || m[0] > Z[2] + 60 || m[1] < Z[1] - 60 || m[1] > Z[3] + 60) continue;
      for (let i = dalles.length - 1; i >= 0; i--) if (dalles[i].l.some((a) => dist(a, m) < 25)) dalles.splice(i, 1);
      dalles.push({ l: k.axe.map((q) => pt(...q)), h: k.haut, r: k.rue, c: k.contour.map((q) => pt(...q)), acces: { o, U, V, rampes: k.rampes, tremies: k.tremies } });
    }
    return dalles;
  };
  /**
   * Passerelle du Grand Large, de la digue des Alliés au FRAC. p : axe en Lambert 93 et hauteur du tablier au-dessus de la rue ; mats :
   * distance depuis la digue et hauteur de chaque paire de mâts ; butte : distance et rayon ; marches : haut et pied de l'escalier.
   */
  const PASSERELLE = {
    o: [656279, 7105991], l: 4.1,
    p: [[656459.8, 7106032.9, 0.08], [656316.3, 7105995.2, 5.2], [656304.6, 7105992.6, 5.5], [656281.9, 7105991.4, 5.6], [656275.9, 7105991.1, 5.6], [656169.2, 7105986.5, 5.6]],
    mats: [[20, 23], [36, 16.5], [52, 12], [68, 9.7], [84, 9.7], [100, 12], [116, 16.5], [132, 23]],
    piles: [158, 205, 226, 247, 268, 289], butte: [184, 4], marches: [656279.6, 7105987.4, 656274, 7105973.4],
  };
  /** Hauteur de la passerelle, de sa butte ou de son escalier en ce point de la carte ; null à côté. x0, y1 : coin nord-ouest de la carte. */
  const surPasserelle = (x0, y1) => (x, y) => {
    const G = PASSERELLE, X = x + x0, Y = y1 - y;
    if (X < 656160 || X > 656465 || Y < 7105968 || Y > 7106038) return null;
    let n = null, d0 = G.l / 2;
    for (let i = 1; i < G.p.length; i++) { const a = G.p[i - 1], b = G.p[i], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((X - a[0]) * u + (Y - a[1]) * v) / (u * u + v * v))), d = Math.hypot(X - a[0] - u * t, Y - a[1] - v * t); if (d < d0) { d0 = d; n = a[2] + (b[2] - a[2]) * t; } }
    if (n !== null) return n;
    if (Math.hypot(X - 656280, Y - 7105991.3) < G.butte[1]) return 5.6;
    const [a, b, c, d] = G.marches, u = c - a, v = d - b, t = ((X - a) * u + (Y - b) * v) / (u * u + v * v), e = Math.abs((X - a) * v - (Y - b) * u) / Math.hypot(u, v);
    return t > -0.12 && t < 1 && e < 1.25 ? 5.6 * (1 - Math.max(0, t)) : null;
  };
  /** Vrai si la passerelle touche la zone Z. */
  const passerelleDans = (x0, y1, Z) => 656465 - x0 > Z[0] && 656160 - x0 < Z[2] && y1 - 7105968 > Z[1] && y1 - 7106038 < Z[3];
  return { couvertures, amenager, descentes, PASSERELLE, surPasserelle, passerelleDans };
})();
