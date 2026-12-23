/*
 * Lieux connus de Malo-les-Bains, dessinés d'après photos et relevés : casino, îlots bleus de la digue des Alliés, poste central de
 * secours, mairie, église et kiosque de la place Turenne, passerelle du Grand Large, portail du parc de Malo.
 * Repère d'un modèle : x vers la droite de qui regarde sa façade, z vers lui. edifices.js dit où chacun se pose.
 */
(() => {
  const { X, O, PI, Dessin, matiere, MAT, m, texture, deux, bloc, rideau, croupesX, croupes, lettres, drapeau, FR, EU, DK } = Monuments3D.outils;
  const { MODELES, STATUES } = Monuments3D, Kit = O.Kit;
  Object.assign(MAT, {
    jauneCasino: () => m('#c9962a', { ...deux, roughness: 0.85 }),
    rougeCasino: () => m('#a51f2b', { ...deux, roughness: 0.75 }),
    grisSombre: () => m('#3b4046', { ...deux, roughness: 0.6 }),
    verreClair: () => m('#8fb0b6', { ...deux, roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.38 }),
    ardoiseBleue: () => m('#59626d', { ...deux, roughness: 0.7 }),
    brunPorte: () => m('#5a3626', { roughness: 0.7 }),
    turquoise: () => m('#6fc3bd', { ...deux, roughness: 0.5 }),
    bleuPale: () => m('#a8cfe2', { ...deux, roughness: 0.6 }),
    bois: () => m('#8d7f6c', { ...deux, roughness: 0.95 }),
    acierBlanc: () => m('#e8ebec', { ...deux, roughness: 0.4, metalness: 0.15 }),
    vertFonte: () => m('#1f4a3a', { ...deux, roughness: 0.45, metalness: 0.35 }),
    or: () => m('#c9973a', { ...deux, roughness: 0.35, metalness: 0.55 }),
    talus: () => m('#66753f', { ...deux, roughness: 1 }),
  });
  /** Contour d'une baie cintrée posée en y0 : droite jusqu'à h, puis un demi-cercle aplati de k. */
  const cintre = (x, y0, w, h, k = 1, n = 14) => { const p = [[x - w / 2, y0], [x + w / 2, y0]]; for (let i = 0; i <= n; i++) { const a = (i * PI) / n; p.push([x + (Math.cos(a) * w) / 2, y0 + h + (Math.sin(a) * w * k) / 2]); } return p; };
  /** Contour d'une baie en arc brisé. */
  const ogive = (x, y0, w, h, f = 0.85) => { const p = [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y0 + h]], n = 7, H = w * f; for (let i = 1; i <= n; i++) { const t = i / n; p.push([x + (w / 2) * (1 - t * t), y0 + h + H * Math.sin((t * PI) / 2)]); } for (let i = n - 1; i >= 0; i--) { const t = i / n; p.push([x - (w / 2) * (1 - t * t), y0 + h + H * Math.sin((t * PI) / 2)]); } return p; };
  /** Fenêtre droite : cadre, vitre, meneaux. */
  const fenetre = (E, x, y, w, h, { cadre = 'blanc', verre = 'verre', n = 1, t = 0, loin = false } = {}) => { E.boite(cadre, w + 0.16, h + 0.16, 0.1, x, y - 0.08, 0.02); E.boite(verre, w, h, 0.12, x, y, 0.03); if (loin) return; for (let i = 1; i < n; i++) E.boite(cadre, 0.07, h, 0.18, x - w / 2 + (w * i) / n, y, 0.03); for (let i = 1; i <= t; i++) E.boite(cadre, w, 0.07, 0.18, x, y + (h * i) / (t + 1), 0.03); };
  /** Garde-corps à lisses entre deux points [x, z], au niveau y. */
  const lisses = (D, a, b, y, mat = 'inox', h = 1.05, n = 4, pas = 1.6) => { const M = matiere(mat), l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let i = 1; i <= n; i++) D.k.bar([a[0], y + (h * i) / n, a[1]], [b[0], y + (h * i) / n, b[1]], i === n ? 0.035 : 0.018, M, 4); const k = Math.max(1, Math.round(l / pas)); for (let i = 0; i <= k; i++) { const x = a[0] + ((b[0] - a[0]) * i) / k, z = a[1] + ((b[1] - a[1]) * i) / k; D.k.bar([x, y, z], [x, y + h, z], 0.028, M, 4); } };
  const pignon = (D, mat, x0, x1, z, y0, y1, faite) => D.plaque(mat, [[x0, y0], [x1, y0], [x1, y1], [(x0 + x1) / 2, faite], [x0, y1]], z);

  // ————— Casino (Reichen et Robert, 2002) —————
  /** Boîte jaune, murs rouges derrière un écrin de verre, auvent sur poteaux côté mer et avenue. z vers la place du Casino, à l'est. */
  const casino = (loin) => {
    const D = new Dessin(), H = 11.2, Z = -44.5, g = 2.4;
    // Boîte jaune, traversante
    { const x0 = -7, x1 = 6.8; for (const x of [x0, x1]) D.mur('jauneCasino', [x, 3.4], [x, -40.5], 0, 14.6); D.mur('jauneCasino', [x0, -40.5], [x1, -40.5], 0, 14.6);
      const e = [[-2.7, 0], [3.4, 0], [3.4, 8.4], [-2.7, 8.4]]; D.plaque('jauneCasino', [[x0, 0], [x1, 0], [x1, 14.6], [x0, 14.6]], 3.4, [e]);
      for (const x of [-2.7, 3.4]) D.mur('jauneCasino', [x, 3.4], [x, 0.4], 0, 8.4); D.face('jauneCasino', [-2.7, 8.4, 3.4], [3.4, 8.4, 3.4], [3.4, 8.4, 0.4], [-2.7, 8.4, 0.4]);
      rideau(D, [-2.7, 0.4], [3.4, 0.4], 0, 8.4, 1.22, 3, loin, 'vitrage', 'grisSombre'); D.boite('grisSombre', 6.1, 0.6, 0.5, 0.35, 3, 0.6);
      D.boite('grisSombre', x1 - x0, 0.05, 43.6, (x0 + x1) / 2, 14.2, -18.6); for (const x of [x0, x1]) D.boite('jauneCasino', 0.3, 0.45, 43.9, x, 14.3, -18.55); for (const z of [3.4, -40.5]) D.boite('jauneCasino', x1 - x0, 0.45, 0.3, (x0 + x1) / 2, 14.3, z);
      lettres(D, 'CASINO', 5, 1.25, -2.6, 12.4, 3.47, '#a9791c'); }
    /** Serre haute devant un mur rouge : verre à trames verticales, traverses, claire-voie en couverture. */
    const serre = (a, b, ma, mb, socle = 0.4) => { // a, b : bouts de la vitre ; ma, mb : ceux du mur rouge
      D.mur('rougeCasino', ma, mb, 0, H + 0.6); const E = rideau(D, a, b, socle, H, 1.45, 3, loin, 'verreClair', 'grisSombre'), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (socle) E.boite('grisSombre', l, socle, 0.35, l / 2, 0, 0); E.boite('grisSombre', l + 0.3, 0.5, 0.6, l / 2, H - 0.1, 0);
      const n = loin ? 4 : Math.round(l / 1.45); for (let i = 0; i <= n; i++) { const t = i / n; D.k.bar([a[0] + (b[0] - a[0]) * t, H + 0.1, a[1] + (b[1] - a[1]) * t], [ma[0] + (mb[0] - ma[0]) * t, H + 0.1, ma[1] + (mb[1] - ma[1]) * t], 0.09, matiere('grisSombre'), 4); } };
    // Côté place, de part et d'autre de la boîte ; retour nord ; angle sud-est
    serre([-25.2, -0.4], [-7, -0.4], [-19.4, -6], [-7, -6]); serre([6.8, -0.4], [25.2, -0.4], [6.8, -6], [19.2, -6]);
    serre([25.2, -0.4], [25.2, Z + 1], [19.2, -6], [19.2, -34], g); serre([-25.2, -14.5], [-25.2, -0.4], [-19.4, -14.5], [-19.4, -6], 0.9);
    if (!loin) { const E = D.sous(19.2, -6, PI / 2); for (let i = 0; i < 9; i++) fenetre(E, 2 + i * 3, 7.6, 1, 1.2, { cadre: 'grisSombre' }); const F = D.sous(0, -5.95); for (const x of [9, 11, 13, 15, 17]) fenetre(F, x, 7.6, 1.1, 1.2, { cadre: 'grisSombre' });
      { const G = D.sous(25.35, -0.4, PI / 2); for (const [x, w, mat] of [[7, 3.4, 'grisSombre'], [11.2, 3.6, 'inox'], [14.6, 2.2, 'grisSombre'], [30, 1.8, 'grisSombre']]) G.boite(mat, w, 2.7, 0.1, x, 0, 0.02); }
      for (const [x, z] of [[21, -3], [-22, -3], [12, -3], [-14, -3]]) { D.k.cyl(0.14, 2.6, MAT.bois(), x, 1.6, z); for (let i = 0; i < 7; i++) D.k.box(1.5, 0.05, 0.28, m('#4c7a35', { roughness: 1 }), x + Math.cos(i * 0.9) * 0.6, 2.9, z + Math.sin(i * 0.9) * 0.6, i * -0.9, 0, 0.5); } }
    // Volumes rouges et toits
    bloc(D, [[6.8, -6], [19.2, -6], [19.2, -34], [6.8, -34]], 0.1, H + 0.6, 'rougeCasino', 'grisSombre'); bloc(D, [[-7, -6], [-19.4, -6], [-19.4, -14.5], [-7, -14.5]], 0.1, H + 0.6, 'rougeCasino', 'grisSombre');
    if (!loin) for (let i = 0; i < 6; i++) D.boite('inox', 2.2, 1.3, 4, 8.6 + (i % 3) * 3.6, H + 0.6, i < 3 ? -13 : -22);
    // Côté sud : grand mur blanc entre deux angles de verre
    { const E = D.sous(-25.2, -48, -PI / 2); E.boite('grisSombre', 33.5, 1.1, 0.3, 16.8, 0, 0.05); E.mur('#c9cbca', [4.6, 0], [33.5, 0], 1.1, H + 0.6); rideau(E, [0, 0], [4.6, 0], 1.1, H, 1.15, 3, loin, 'verreVert', 'grisSombre'); E.boite('inox', 34, 0.6, 0.5, 16.9, H + 0.1, 0.1); lettres(E, 'CASINO', 5.2, 1.5, 15.5, 7.8, 0.2, '#1d4f9c'); if (!loin) { E.boite('rougeCasino', 4.4, 3.6, 0.16, 15.5, 2.9, 0.06); for (const [x, y] of [[14.4, 4.8], [16.6, 4.8], [14.4, 3.1], [16.6, 3.1]]) E.boite('creme', 1.8, 1.4, 0.2, x, y, 0.06); } }
    // Aile de verre au sud-ouest
    bloc(D, [[-24.9, -14.5], [-7, -14.5], [-7, -40.3], [-9.7, -47.7], [-24.9, -47.7]], 0, H + 0.4, 'grisSombre', 'grisSombre'); rideau(D, [-9.5, -48.05], [-25.2, -48.05], 1.1, H, 1.15, 4, loin, 'verreVert', 'grisSombre'); rideau(D, [-7, -40.6], [-9.5, -48.05], 1.1, H, 1.2, 4, loin, 'verreVert', 'grisSombre');
    // À l'ouest : mur rouge en retrait, terrasse, angle de verre
    { D.mur('rougeCasino', [19.2, -42.5], [-7, -42.5], 0, 6.6); D.boite('grisSombre', 26, 0.1, 9, 6.2, 5.6, -38); D.boite('rougeCasino', 7.5, 4.4, 0.4, 15.4, 6.6, -40); rideau(D, [25.2, Z + 1], [19.2, Z + 1], g, H, 1.5, 3, loin, 'verreClair', 'grisSombre'); D.boite('grisSombre', 6, g, 0.3, 22.2, 0, Z + 1); D.mur('rougeCasino', [19.2, -34], [19.2, -42.5], 0, H);
      const E = D.sous(19.2, -42.55, PI); lettres(E, 'CASINO', 4.4, 1.3, 13.5, 4.5, 0.12, '#f4f4f0'); if (!loin) { E.boite('noir', 3.6, 3, 0.16, 6.4, 1.4, 0.03); E.boite('verre', 3.2, 3, 0.16, 22.6, 0, 0.03); lisses(E, [2, 2.6], [22, 2.6], 0.2, 'inox'); E.boite('socle', 21, 0.35, 2.6, 12, 0, 1.3); } }
    // Auvent de l'avenue et ses poteaux blancs
    { const P = [[25.8, -41.8], [25.8, -50.4], [-9.8, -50.8], [-6.6, -42]], s = new X.Shape(P.map((p) => new X.Vector2(p[0], -p[1]))); D.k.add(new X.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: false }), MAT.acierBlanc(), 0, H, 0, -PI / 2); for (const x of [20, 11.6, 3.2, -5.2]) D.k.cyl(0.22, H, MAT.acierBlanc(), x, H / 2, -49, 'y', 0.22, 14); }
    if (!loin) { for (const z of [4.4, 5]) lisses(D, [7.6, z], [22, z], 0, 'inox', 1, 2, 2); for (let i = 0; i < 8; i++) D.k.cyl(0.08, 1, MAT.blanc(), -8 + i * 4.2, 0.5, -53.6); }
    return O.fusion(D.fin());
  };

  // ————— Îlots bleus de la digue des Alliés (Verleyen, Pauwels et Roussel, 1956) —————
  /**
   * Immeuble en L perpendiculaire à la mer, et les commerces à un étage qui le bordent. z vers la mer, x vers l'ouest.
   * t : barre [x0, x1, z du front, z du fond, bout du pied à l'ouest], h : hauteur, c : couleur, rond : centre du pavillon arrondi ;
   * boutiques : [x est, x ouest, z arrière, z avant, style, enseigne] ; verandas : [x est, x ouest, z arrière, z avant, couleur, toit].
   */
  const ilot = ({ t, h, c, rond, boutiques, verandas }) => (loin) => {
    const D = new Dessin(), [x0, x1, zf, zb, xp] = t, S = 3.15, R = 3.6, pan = m(c, { ...deux, roughness: 0.6, map: texture(`panneaux-${c}`, 256, 256, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(60,70,75,.28)'; for (let y = 0; y < 4; y++) { g.fillRect(0, y * 64, 256, 2); for (let x = 0; x < 3; x++) g.fillRect(((x + (y % 2) * 0.5) * 85.3) % 256, y * 64, 2, 64); } }, 1) });
    MAT[`pan${c}`] ||= () => pan; const P = `pan${c}`, H = h - 0.5, zp = zb + 11;
    bloc(D, [[x0, zf], [x1, zf], [x1, zp], [xp, zp], [xp, zb], [x0, zb]], 0, H, P, 'plinthe');
    // Corniche blanche débordante, édicules, rez-de-chaussée clair
    for (const [a, b, z0, z1] of [[x0, x1, zf, zb], [x0, xp, zp, zb]]) D.boite('blanc', b - a + 0.9, 0.35, z0 - z1 + 0.9, (a + b) / 2, H, (z0 + z1) / 2);
    if (!loin) for (const [x, z] of [[(x0 + x1) / 2, zf - 8], [(x0 + x1) / 2, zf - 20], [xp - 8, zp - 5]]) D.boite('plinthe', 1.8, 1.7, 1.2, x, H + 0.3, z);
    /** Travée de loggia et son balcon arrondi, à l'est. */
    const E = D.sous(x0, zf, -PI / 2), L = zf - zb; E.g.position.set(x0, 0, zb); // x local du fond vers la mer
    const n = Math.floor((L - 8) / 4.4), p = (L - 8) / n; E.boite('#c9d3d3', L, R - 0.2, 0.1, L / 2, 0, 0.02);
    for (let i = 0; i < n; i++) { const x = p * (i + 0.5) + 0.4; E.boite('blanc', 0.5, H - R + 0.2, 0.55, x - p / 2, R, 0.25);
      for (let e = 0; e < 3; e++) { const y = R + e * S; E.boite('ombre', p - 0.7, S - 0.35, 0.06, x, y + 0.1, 0.02); fenetre(E, x - 0.5, y + 0.15, p * 0.42, 2.25, { n: 2, loin }); fenetre(E, x + p * 0.26, y + 0.9, p * 0.2, 1.4, { loin }); const o = E.k.cyl(p * 0.4, 0.75, MAT.blanc(), x, y + 0.32, 0.45, 'y', p * 0.4, 18); o.scale.z = 0.62; if (!loin) { const q = E.k.add(new X.TorusGeometry(p * 0.4, 0.03, 4, 14, PI), MAT.grisSombre(), x, y + 1, 0.45, 0, PI / 2); q.scale.y = 0.62; } }
      fenetre(E, x, 0.7, p * 0.6, 1.7, { n: 3, loin }); }
    // Cage d'escalier vitrée près de la mer, puis bout plein à petites fenêtres
    { const x = L - 6; E.boite('blanc', 2.6, H - 3, 0.25, x, 3.2, 0.05); E.boite('vitrage', 2.1, H - 3.8, 0.3, x, 3.6, 0.07); if (!loin) for (let i = 1; i < 6; i++) E.boite('grisSombre', 2.1, 0.08, 0.36, x, 3.6 + (i * (H - 3.8)) / 6, 0.07); for (let e = 0; e < 3; e++) fenetre(E, L - 3, R + e * S + 0.8, 1, 1.4, { loin }); }
    // Vers la mer : balcons filants qui tournent l'angle ouest
    { const F = D.sous(0, zf); for (let e = 1; e < 3; e++) { const y = R + e * S; fenetre(F, x0 + 2.6, y + 0.1, 2.4, 2.2, { n: 2, loin }); fenetre(F, x1 - 2.7, y + 0.1, 3, 2.2, { n: 3, loin }); F.boite('blanc', x1 - x0 + 1.2, 0.8, 1.6, (x0 + x1) / 2 + 0.4, y - 0.3, 0.8); lisses(F, [x0 - 0.2, 1.55], [x1 + 1, 1.55], y + 0.45, 'grisSombre', 0.55, 2); } }
    // À l'ouest et sur le pied, fenêtres régulières et balcons de quelques travées
    const plat = (F, l, k) => { const q = Math.max(2, Math.round(l / 3.6)); for (let i = 0; i < q; i++) for (let e = 0; e < 4; e++) { const x = (l * (i + 0.5)) / q, y = e ? R + (e - 1) * S + 0.7 : 0.8, large = (i + k) % 4 === 1; fenetre(F, x, large && e ? y - 0.6 : y, large ? 2.3 : 1.4, large && e ? 2.1 : 1.45, { n: large ? 3 : 2, loin }); if (large && e) { F.boite('blanc', 3.4, 0.75, 1.1, x, y - 0.95, 0.55); } } };
    plat(D.sous(x1, zf, PI / 2), zf - zp, 0); plat(D.sous(x1, zp), xp - x1, 2); plat(D.sous(xp, zp, PI / 2), zp - zb, 1); plat(D.sous(xp, zb, PI), xp - x0, 1);
    // Pavillon arrondi au bout du pied
    { const F = D.sous(rond[0], rond[1]), r = rond[2]; F.k.add(new X.CylinderGeometry(r, r, 3.4, 36, 1, true), MAT.creme(), 0, 1.7, 0); F.k.add(new X.CylinderGeometry(r + 0.05, r + 0.05, 1.8, 36, 1, true), MAT.vitrage(), 0, 1.7, 0); F.k.cyl(r + 0.5, 0.9, MAT.blanc(), 0, 3.85, 0, 'y', r + 0.5, 36); if (!loin) for (let i = 0; i < 22; i++) { const a = (i * 2 * PI) / 22; F.k.box(0.22, 1.9, 0.2, MAT.blanc(), Math.sin(a) * (r + 0.08), 1.7, Math.cos(a) * (r + 0.08), a); } }
    // Commerces : rez-de-chaussée vitré, étage à longues fenêtres sous un bandeau d'enseigne
    for (const [a, b, za, zv, st, ens] of boutiques) {
      const w = b - a, x = (a + b) / 2, mur = { blanc: 'blanc', gris: '#aeb9bd', ocre: '#c79a35', creme: 'creme', sable: '#cfc3a4' }[st], F = D.sous(0, zv), hc = 6.7;
      bloc(D, [[a, zv], [b, zv], [b, za], [a, za]], 0, hc, mur, 'plinthe'); D.boite(st === 'ocre' ? 'ocre' in MAT ? 'ocre' : '#b48a2c' : 'blanc', w + 0.1, 0.35, 0.4, x, hc - 0.05, zv);
      F.boite('grisSombre', w - 0.3, 2.9, 0.1, x, 0, 0.02); const q = Math.max(2, Math.round(w / 2)); for (let i = 0; i < q; i++) F.boite(i === 1 ? 'verre' : 'vitrage', (w - 0.9) / q - 0.14, 2.3, 0.14, a + 0.45 + ((w - 0.9) * (i + 0.5)) / q, 0.15, 0.03); F.boite(st === 'gris' ? 'noir' : 'grisSombre', w, 0.55, 0.35, x, 2.85, 0.15);
      if (st === 'blanc') { // loggia en creux, garde-corps sombre
        F.boite('grisSombre', w * 0.62, 2.35, 0.08, x, 3.6, 0.02); for (const u of [-0.16, 0.16]) fenetre(F, x + u * w, 3.65, w * 0.24, 2.1, { n: 2, loin }); F.boite('grisSombre', w * 0.7, 0.62, 0.9, x, 3.25, 0.45); lisses(F, [x - w * 0.35, 0.9], [x + w * 0.35, 0.9], 3.8, 'grisSombre', 0.45, 2); for (const u of [-0.42, 0.42]) fenetre(F, x + u * w, 4.1, 0.9, 1.3, { cadre: 'grisSombre', loin });
      } else { const k = Math.max(3, Math.round(w / 1.25)); F.boite('blanc', w - 0.7, 1.75, 0.12, x, 3.55, 0.02); for (let i = 0; i < k; i++) F.boite('vitrage', (w - 0.9) / k - 0.1, 1.5, 0.16, a + 0.45 + ((w - 0.9) * (i + 0.5)) / k, 3.68, 0.03); }
      if (ens) lettres(F, ens, Math.min(w - 1.2, ens.length * (st === 'blanc' ? 0.3 : 0.42)), st === 'blanc' ? 0.46 : 0.72, x, st === 'blanc' ? 6.1 : 5.95, 0.12, st === 'gris' ? '#b0207a' : st === 'ocre' ? '#4a3a1c' : '#5b6468');
      { const Q = D.sous(0, za - 0.02, PI); for (let i = 0; i < Math.floor(w / 2.6); i++) { fenetre(Q, -b + 1.4 + i * 2.6, 3.7, 1.3, 1.5, { n: 2, loin }); if (i % 2) Q.boite('blanc', 1.1, 2.2, 0.1, -b + 1.4 + i * 2.6, 0, 0.02); } }
      if (!loin) { lisses(D, [a, zv - 0.2], [b, zv - 0.2], hc + 0.25, 'inox', 0.9, 3, 2); D.boite('inox', 1.6, 1, 1.6, x, hc, za + 3); }
    }
    // Vérandas des brasseries : verre sur ossature sombre, toit presque plat
    for (const [a, b, za, zv, coul, toit, arr] of verandas) {
      const w = b - a, hv = 3; const pts = arr ? [[b, za], [b, zv], [a + arr, zv], [a + arr * 0.3, zv - arr * 0.35], [a, zv - arr], [a, za]] : [[b, za], [b, zv], [a, zv], [a, za]];
      for (let i = 1; i < pts.length; i++) { const u = pts[i], v = pts[i - 1]; rideau(D, u, v, 0.55, hv, 1.9, 1, loin, 'verreClair', coul); const l = Math.hypot(u[0] - v[0], u[1] - v[1]), F = D.sous(u[0], u[1], Math.atan2(-(v[1] - u[1]), v[0] - u[0])); F.boite(coul, l, 0.55, 0.12, l / 2, 0, 0); F.boite(coul, l + 0.1, 0.5, 0.3, l / 2, hv, 0); }
      const s = new X.Shape(pts.map((q) => new X.Vector2(q[0], -q[1]))); D.k.add(new X.ShapeGeometry(s), matiere(toit), 0, hv + 0.42, 0, -PI / 2);
      if (!loin) for (let i = 0; i < Math.floor(w / 3); i++) { const x = a + 1.6 + i * 3, z = (za + zv) / 2 + 0.5; D.k.cyl(0.42, 0.05, MAT.blanc(), x, 0.74, z, 'y', 0.42, 14); D.k.cyl(0.04, 0.72, MAT.grisSombre(), x, 0.37, z); for (const u of [-0.75, 0.75]) { D.k.box(0.44, 0.06, 0.44, MAT.rouge(), x + u, 0.45, z); D.k.box(0.05, 0.5, 0.44, MAT.rouge(), x + u * 1.28, 0.7, z); } }
    }
    return O.fusion(D.fin());
  };
  MODELES['allies-ouest'] = ilot({ t: [8, 18.2, 0.1, -38.5, 18.3], h: 14, c: '#c3cccb', rond: [4.4, -33.5, 5], boutiques: [[-17, -9, -6, 6, 'blanc', 'WOOD AND BRO'], [-9, -1, -6, 6, 'creme'], [-1, 6.6, -6, 6, 'gris', 'LE PETIT LOCA PLAGE'], [6.6, 15.1, 0.1, 12.3, 'sable', 'SUCRÉ-SALÉ']], verandas: [[-17, -5, 6, 16.8, 'grisSombre', 'grisSombre', 3]] });
  MODELES['allies-centre'] = ilot({ t: [1.8, 11.9, -1.4, -38.2, 32.3], h: 14, c: '#a9cfd0', rond: [34.6, -32.6, 5.4], boutiques: [[-24.2, -16.1, -1.5, 10.6, 'creme'], [-16.1, -8.1, -1.5, 10.6, 'creme'], [-8.1, -0.2, -1.5, 10.6, 'ocre'], [-0.2, 13.8, -1.5, 10.6, 'gris', 'ESTAMINET AUX AÏEUX'], [13.8, 21.9, -1.5, 10.6, 'gris']], verandas: [[-24.2, -8.1, 10.6, 15.4, 'grisSombre', 'inox', 4], [-8, 1.5, 10.6, 16.6, 'grisSombre', 'grisSombre'], [1.5, 13.6, 10.6, 14.8, 'noir', 'grisSombre']] });
  MODELES['allies-est'] = ilot({ t: [3.8, 14, -6.7, -43.6, 34.3], h: 14, c: '#b9c0c0', rond: [36.6, -37.4, 5.4], boutiques: [[-22.1, -13.9, -6.7, 5.3, 'blanc', "L'IGUANE"], [-13.9, -6.1, -6.7, 5.3, 'blanc'], [-6.1, 1.7, -6.7, 5.3, 'blanc', 'LE CURAÇAO'], [1.7, 16, -6.7, 5.3, 'creme', 'ATYPIC'], [16, 24, -6.7, 5.3, 'blanc']], verandas: [[1.9, 10.7, 5.3, 11.6, 'grisSombre', 'inox'], [-13.7, 1.6, 5.3, 16.4, 'grisSombre', 'creme'], [-27, -14.2, 5.3, 15.8, 'grisSombre', 'creme', 3]] });

  // ————— Poste central de secours (Neuville, 1955) —————
  /** Tour à horloge devant une terrasse turquoise, cabine de veille ronde. z vers la ville. */
  const poste = (loin) => {
    const D = new Dessin(), z0 = -3.8, z1 = -10, x0 = -6.8, x1 = 7, H = 3.3, T = MAT.turquoise();
    bloc(D, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0, H, 'creme', 'plinthe'); if (!loin) for (let y = 0.45; y < H; y += 0.45) for (const [a, b] of [[[x0 - 0.01, z0 + 0.02], [x1 + 0.01, z0 + 0.02]], [[x0 - 0.02, z0], [x0 - 0.02, z1]], [[x1 + 0.02, z0], [x1 + 0.02, z1]], [[x0, z1 - 0.02], [x1, z1 - 0.02]]]) D.k.bar([a[0], y, a[1]], [b[0], y, b[1]], 0.018, MAT.socle(), 4);
    D.boite('#a9654c', x1 - x0 + 0.1, 0.14, z0 - z1 + 0.1, (x0 + x1) / 2, H - 0.02, (z0 + z1) / 2);
    // Brise-soleil turquoise tout autour
    for (const [a, b, z] of [[x0 - 1, x1 + 1, z0], [x0 - 1, x1 + 1, z1]]) { const s = z === z0 ? 1 : -1; D.boite('turquoise', b - a, 0.14, 0.1, (a + b) / 2, H + 0.05, z + s * 1); if (!loin) for (let x = a; x <= b; x += 0.5) D.boite('turquoise', 0.06, 0.16, 1, x, H + 0.03, z + s * 0.5); }
    for (const [x, s] of [[x0, -1], [x1, 1]]) { D.boite('turquoise', 0.1, 0.14, z0 - z1 + 2, x + s, H + 0.05, (z0 + z1) / 2); if (!loin) for (let z = z1 - 0.8; z <= z0 + 0.8; z += 0.5) D.boite('turquoise', 1, 0.16, 0.06, x + s * 0.5, H + 0.03, z); }
    // Garde-corps de la terrasse et passerelle vers la tour
    const y = H + 0.12, g = (a, b) => lisses(D, a, b, y, 'turquoise', 1.05, 4, 1.4); g([x0, z1], [x0, z0]); g([x1, z1], [x1, z0]); g([x0, z1], [x1, z1]); g([x0, z0], [-3, z0]); g([3, z0], [x1, z0]);
    D.boite('creme', 6.2, 0.35, 5.6, 0, H - 0.2, -1.1); g([-3, 1.6], [3, 1.6]); for (const s of [-1, 1]) { g([s * 3, z0], [s * 3, -1.6]); D.boite('creme', 0.35, H - 0.2, 0.35, s * 2.8, 0, 1.4); }
    // Escaliers en colimaçon
    for (const s of [-1, 1]) { const E = D.sous(s * 4.2, 0.2), n = loin ? 8 : 18; E.k.cyl(0.07, H + 1.2, T, 0, (H + 1.2) / 2, 0); let q = null; for (let i = 0; i <= n; i++) { const a = -PI / 2 + s * (PI * 1.5) * (1 - i / n) + (s > 0 ? PI : 0) * 0, u = (H * i) / n + 0.05, c = Math.cos(a) * s * -1, d = Math.sin(a); E.k.box(1.25, 0.06, 0.42, T, c * 0.65, u, d * 0.65, -Math.atan2(d, c)); const p = [c * 1.28, u, d * 1.28]; if (q) { for (const k of [0.2, 0.62, 1.05]) E.k.bar([q[0], q[1] + k, q[2]], [p[0], p[1] + k, p[2]], k > 1 ? 0.04 : 0.025, T, 4); E.face('turquoise', [q[0], q[1] - 0.12, q[2]], [p[0], p[1] - 0.12, p[2]], [p[0], p[1] + 0.12, p[2]], [q[0], q[1] + 0.12, q[2]]); } q = p; } }
    // Tour : deux pilastres et une claire-voie, horloge sous un chapeau
    { const h = 11.6, E = D.sous(0, 0); for (const s of [-1, 1]) E.boite('creme', 0.72, h, 2.1, s * 0.74, 0, 0); E.boite('ombre', 0.8, h - 0.4, 1.5, 0, 0, 0); for (const f of [0, PI]) { const F = E.sous(0, 0, f); F.boite('creme', 0.8, 3.4, 0.2, 0, 0, 0.78); if (!loin) for (let i = 0; i < 17; i++) { F.boite('creme', 0.76, 0.09, 0.12, 0, 3.9 + i * 0.44, 0.8); } if (!loin) F.boite('creme', 0.08, 7.6, 0.12, 0, 3.9, 0.8); }
      E.boite('creme', 1.9, 0.3, 1.9, 0, h - 0.1, 0); E.boite('bleuPale', 1.75, 1.75, 1.75, 0, h + 0.2, 0); E.boite('creme', 2.1, 0.24, 2.1, 0, h + 1.95, 0); for (let i = 0; i < 4; i++) { const F = E.sous(0, 0, (i * PI) / 2); F.boite('noir', 1.1, 1.1, 0.05, 0, h + 0.5, 0.88); F.k.add(new X.CircleGeometry(0.47, 24), MAT.blanc(), 0, h + 1.05, 0.92); F.k.box(0.05, 0.4, 0.02, MAT.noir(), 0.09, h + 1.18, 0.93, 0, 0, -0.5); F.k.box(0.04, 0.3, 0.02, MAT.noir(), 0.12, h + 1, 0.93, 0, 0, -1.9); } E.k.cyl(0.03, 1.8, MAT.noir(), 0, h + 3, 0); }
    // Cabine de veille : étrave ronde vers la mer, plateau blanc, pylône
    { const E = D.sous(-0.9, -8.6); const e = E.k.add(new X.CylinderGeometry(2.6, 2.75, 2.4, 32), MAT.bleuPale(), 0, H + 1.25, 0); e.scale.z = 1.05; E.boite('bleuPale', 6.6, 2.4, 3.6, 2.4, H + 0.05, 1.5); E.k.add(new X.CylinderGeometry(2.68, 2.72, 0.75, 32, 1, true), MAT.vitrage(), 0, H + 1.75, 0).scale.z = 1.05;
      E.k.cyl(2.7, 0.18, MAT.blanc(), 0.2, H + 3.25, 0, 'y', 3, 28); E.k.cyl(1.4, 0.8, MAT.blanc(), 0.2, H + 2.8, 0, 'y', 2.9, 16); const n = 18; for (let i = 0; i < n; i++) { const a = (i * 2 * PI) / n, b = ((i + 1) * 2 * PI) / n, p = (t, y0) => [0.2 + Math.cos(t) * 2.7, H + 3.3 + y0, Math.sin(t) * 2.7]; for (const k of [0.45, 0.9]) E.k.bar(p(a, k), p(b, k), 0.03, MAT.blanc(), 4); if (i % 2) E.k.bar(p(a, 0), p(a, 0.9), 0.03, MAT.blanc(), 4); }
      for (const [x, z] of [[-0.25, -0.25], [0.25, -0.25], [0, 0.25]]) E.k.bar([x + 0.2, H + 3.3, z], [x * 0.35 + 0.2, H + 8.6, z * 0.35], 0.035, MAT.blanc(), 4); if (!loin) for (let i = 0; i < 9; i++) { const v = 0.5 * (1 - i * 0.07), Y = H + 3.6 + i * 0.55; E.k.bar([0.2 - v / 2, Y, -v / 2], [0.2 + v / 2, Y + 0.5, -v / 2], 0.02, MAT.blanc(), 4); } E.k.bar([-0.9, H + 7.9, 0], [1.2, H + 7.9, 0], 0.03, MAT.blanc(), 4); E.k.cyl(0.05, 5, MAT.blanc(), 5, H + 2.5, -1);
      lettres(D.sous(0, -5.24), 'POSTE CENTRAL DE SECOURS', 4.2, 0.32, 1.4, H + 2, 0.02, '#9b3b3b'); }
    // Ouvertures
    { const F = D.sous(0, z0); for (const s of [-1, 1]) { F.boite('blanc', 1.1, 2.2, 0.1, s * 4.6, 0, 0.02); F.boite('verre', 1.9, 1.9, 0.1, s * 1.7, 0.7, 0.02); } const W = D.sous(x0, z0, -PI / 2); W.g.position.set(x0, 0, z1); W.boite('verre', 1.7, 1.8, 0.1, 4.4, 0.7, 0.02); W.boite('ombre', 1, 2.2, 0.1, 2, 0, 0.02); const Q = D.sous(x1, z0, PI / 2); Q.boite('verre', 1.7, 1.8, 0.1, 1.9, 0.7, 0.02); for (const x of [3.6, 5]) Q.boite('ombre', 0.35, 0.35, 0.1, x, 1.8, 0.02); const M = D.sous(0, z1, PI); for (let i = 0; i < 5; i++) M.boite('verre', 1.5, 1.2, 0.1, -4.8 + i * 2.4, 1.2, 0.02); }
    return O.fusion(D.fin());
  };

  // ————— Mairie de Malo-les-Bains (Gontier et Honoré, 1899-1903) —————
  /** Cour d'honneur entre deux ailes à pignon sculpté ; corps central à double rang d'arcades. z vers la place Schipman. */
  const mairieMalo = (loin) => {
    const D = new Dessin(), B = 'briqueRouge';
    /** Arcade : arc de brique en saillie, clé de pierre, menuiserie blanche. */
    const arcade = (E, x, y, w, h, { k = 1, n = 4, bas = true, sommier = true } = {}) => {
      const r = w / 2; E.plaque('#7a3427', cintre(x, y + h, w + 0.75, 0, k), 0.07); E.plaque('blanc', cintre(x, y, w, h, k), 0.1); E.plaque('verre', cintre(x, y + 0.12, w - 0.24, h - 0.1, k), 0.12); if (loin) return;
      for (let i = 1; i < n; i++) { const u = -r + (w * i) / n, t = h + Math.sqrt(Math.max(0, r * r - u * u)) * k; E.boite('blanc', 0.09, t, 0.06, x + u, y, 0.13); } if (h > 0.4) E.boite('blanc', w, 0.1, 0.06, x, y + h - 0.05, 0.13); if (bas && h > 1.6) E.boite('blanc', w, 0.08, 0.06, x, y + h * 0.5, 0.13);
      E.boite('pierre', 0.45, 0.75, 0.3, x, y + h + r * k - 0.05, 0.05); if (sommier) for (const s of [-1, 1]) E.boite('pierre', 0.55, 0.3, 0.2, x + s * (r + 0.28), y + h - 0.2, 0.05);
    };
    const frise = (E, a, b, y) => { const l = b - a, c = (a + b) / 2; E.boite('pierre', l, 0.22, 0.4, c, y, 0.1); E.boite('ardoiseBleue', l + 0.2, 0.16, 0.7, c, y + 0.2, 0.2); if (!loin) for (let x = a + 0.3; x < b; x += 0.6) E.boite(B, 0.3, 0.42, 0.26, x, y - 0.42, 0.05); };
    // Corps central
    const X0 = -26.2, X1 = 26.2, zf = -26.2, zb = -41.7, he = 12.6, hf = 19;
    for (const [a, b] of [[[X0, zf], [X1, zf]], [[X1, zf], [X1, zb]], [[X1, zb], [X0, zb]], [[X0, zb], [X0, zf]]]) D.mur(B, a, b, 0, he);
    { const zm = (zf + zb) / 2; D.pan([X0, he, zf + 0.5], [X1, he, zf + 0.5], [X1, hf, zm], [X0, hf, zm]); D.pan([X1, he, zb - 0.5], [X0, he, zb - 0.5], [X0, hf, zm], [X1, hf, zm]); for (const [x, s] of [[X0, -PI / 2], [X1, PI / 2]]) { const E = D.sous(x, zm, s); pignon(E, B, -7.8, 7.8, 0, he, he + 0.6, hf + 0.7); for (const u of [-1, 1]) E.k.bar([u * 7.9, he + 0.5, 0.05], [0, hf + 0.8, 0.05], 0.22, MAT.pierre(), 4); E.boite('pierre', 1, 1.6, 0.7, 0, hf + 0.2, 0); for (let e = 0; e < 2; e++) for (const u of [-4.2, 0, 4.2]) arcade(E, u, 1.2 + e * 5.6, 2.2, 1.9, { n: 3 }); }
      if (!loin) for (let i = 0; i < 6; i++) { const x = -20 + i * 8, E = D.sous(x, zf + 0.6 - 2.6); E.boite('ardoiseBleue', 1.1, 1, 1.6, 0, he + 1.7, -0.6); E.boite('verre', 0.7, 0.6, 0.06, 0, he + 1.9, 0.22); E.k.add(new X.ConeGeometry(0.95, 0.7, 4), MAT.ardoiseBleue(), 0, he + 3, -0.5, 0, PI / 4); }
      for (const x of [-19, 13, 21]) { D.boite(B, 1.7, 2.6, 0.9, x, hf - 1.4, zm); D.boite('pierre', 2, 0.25, 1.2, x, hf + 1.1, zm); } }
    { const E = D.sous(0, zf); for (let i = 0; i < 6; i++) arcade(E, -10.2 + i * 4.08, 7, 2.7, 1.55, { n: 4, bas: false }); E.boite('#7a3427', 25.4, 0.7, 0.08, 0, 11.4, 0.03); if (!loin) for (let i = 0; i < 42; i++) E.boite('pierre', 0.12, 0.12, 0.1, -12.4 + i * 0.6, 11.65, 0.05); frise(E, X0, X1, 12.4); }
    // Galerie du rez-de-chaussée, sous sa terrasse
    { const zg = -22.9; bloc(D, [[-12.4, zg], [12.2, zg], [12.2, zf], [-12.4, zf]], 0, 5.8, B, 'plinthe'); const E = D.sous(0, zg); for (let i = 0; i < 5; i++) arcade(E, -9.7 + i * 4.85, i % 2 || i === 2 ? 0.1 : 0.9, 3.3, i % 2 || i === 2 ? 2.4 : 1.6, { k: 0.8, n: 5, sommier: false }); E.boite('pierre', 25.2, 0.55, 0.9, -0.1, 5.35, 0.3); E.boite('blanc', 25.4, 0.12, 1.2, -0.1, 5.9, 0.4); E.boite('pierre', 24.8, 0.45, 0.3, -0.1, 0, 0.1); lettres(E, 'MAIRIE DE MALO-LES-BAINS', 7.5, 0.42, 0, 5.62, 0.78, '#5b4f3a'); for (const s of [-1, 1]) { D.boite('plinthe', 2.6, 4.2, 3.4, s * 13.7, 0, -24.6); D.boite('verre', 1.6, 2.6, 0.1, s * 13.7, 0.1, -22.85); }
      if (!loin) for (let i = 0; i < 12; i++) { D.boite('grisSombre', 1.5, 0.35, 0.35, -11 + i * 2, 6.02, zg + 0.2); D.k.add(new X.SphereGeometry(0.36, 7, 5), m(i % 3 ? '#4c7a35' : '#b8434f', { roughness: 1 }), -11 + i * 2, 6.5, zg + 0.2).scale.x = 1.8; } }
    // Ailes : sept travées, pignon sculpté sur la place
    for (const [a, b] of [[-25, -14.9], [14.8, 25.1]]) {
      const c = (a + b) / 2, w = b - a, L = 26.4, h = 8.3, f = 13.2, cote = (E) => { E.mur(B, [0, 0], [L, 0], 0, h); E.boite('socle', L, 1, 0.16, L / 2, 0, 0.03); for (let i = 0; i < 7; i++) { const x = 2.1 + i * 3.72; E.boite('blanc', 2, 2.9, 0.1, x, 1.5, 0.03); E.boite('verre', 1.8, 2.7, 0.12, x, 1.6, 0.04); if (!loin) { for (const u of [-0.3, 0.3]) E.boite('blanc', 0.08, 2.7, 0.18, x + u, 1.6, 0.04); E.boite('blanc', 1.9, 0.08, 0.18, x, 3.5, 0.04); E.boite('pierre', 2.3, 0.16, 0.3, x, 1.34, 0.06); } E.boite('plinthe', 2.1, 0.75, 0.1, x, 4.5, 0.02); arcade(E, x, 5.35, 2, 0.15, { n: 3, bas: false }); } if (!loin) for (let i = 0; i <= 7; i++) E.boite(B, 0.7, h - 1, 0.14, Math.min(L - 0.3, 0.35 + i * 3.7), 1, 0.04); frise(E, 0, L, h - 0.1); };
      { const E = D.sous(b, 0, PI / 2); cote(E); } { const E = D.sous(a, -L, -PI / 2); cote(E); }
      D.pan([a - 0.4, h + 0.2, -L - 4], [a - 0.4, h + 0.2, -0.1], [c, f, -0.1], [c, f, -L - 4]); D.pan([b + 0.4, h + 0.2, -0.1], [b + 0.4, h + 0.2, -L - 4], [c, f, -L - 4], [c, f, -0.1]);
      for (const [z, s] of [[-7, -1], [-13.5, 1], [-20.5, -1]]) { D.boite(B, 0.9, 4.2, 1.5, c + s * 1.8, h + 2.2, z); D.boite('pierre', 1.1, 0.25, 1.7, c + s * 1.8, h + 6.4, z); }
      // Pignon
      const E = D.sous(c, 0); pignon(E, B, -w / 2, w / 2, 0.02, 0, h + 0.6, f + 1.2); E.boite('socle', w, 0.9, 0.2, 0, 0, 0.08);
      for (const s of [-1, 1]) { E.k.bar([s * (w / 2 + 0.2), h + 0.5, 0.05], [s * 1.2, f + 0.6, 0.05], 0.28, MAT.pierre(), 4); E.boite('pierre', 0.8, 1.1, 0.8, s * (w / 2 - 0.1), h + 0.1, 0.05); E.k.add(new X.ConeGeometry(0.35, 1, 4), MAT.pierre(), s * (w / 2 - 0.1), h + 1.7, 0.05, 0, PI / 4); if (!loin) for (const y of [1.6, 3.8, 6, 7.6]) E.boite('pierre', 0.9, 0.42, 0.12, s * (w / 2 - 0.4), y, 0.04); }
      E.arc('pierre', 0, 6.6, 2.35, 2.75, 0.2, 0.05, 20); E.arc('#7a3427', 0, 6.6, 1.95, 2.35, 0.12, 0.05, 20); E.plaque('blanc', cintre(0, 5.2, 3.7, 1.4), 0.08); E.plaque('verre', cintre(0, 5.3, 3.4, 1.3), 0.1); if (!loin) { for (const u of [-0.9, 0, 0.9]) E.boite('blanc', 0.1, 3, 0.08, u, 5.2, 0.12); E.boite('blanc', 3.6, 0.1, 0.08, 0, 6.6, 0.12); }
      E.boite('pierre', 5.4, 0.4, 1.4, 0, 4.7, 0.7); lisses(E, [-2.6, 1.3], [2.6, 1.3], 5.1, 'noir', 0.95, 2, 0.35); for (const s of [-1, 1]) { E.boite('pierre', 0.4, 1.2, 0.4, s * 2.6, 5.1, 1.2); E.boite('pierre', 0.5, 1.6, 0.9, s * 2.2, 3.2, 0.4); E.boite('pierre', 0.4, 4.6, 0.25, s * 1.35, 0, 0.1); }
      E.boite('brunPorte', 2.2, 3.7, 0.16, 0, 0, 0.06); E.boite('pierre', 3, 0.6, 0.35, 0, 3.8, 0.12);
      // Couronnement : blason, volutes et pinacle
      { const q = [[-1.9, f - 0.6], [1.9, f - 0.6], [1.7, f + 0.9], [1.1, f + 1.7], [0.9, f + 3], [0.35, f + 3.7], [-0.35, f + 3.7], [-0.9, f + 3], [-1.1, f + 1.7], [-1.7, f + 0.9]]; for (const z of [0.42, -0.3]) E.plaque('pierre', q, z); q.forEach((u, i) => { const v = q[(i + 1) % q.length]; E.face('pierre', [u[0], u[1], 0.42], [v[0], v[1], 0.42], [v[0], v[1], -0.3], [u[0], u[1], -0.3]); }); E.boite('pierre', 0.9, 1.7, 0.5, 0, f - 2.2, 0.1); E.k.add(new X.SphereGeometry(0.62, 12, 8), MAT.socle(), 0, f + 1.5, 0.45).scale.z = 0.4; E.k.cyl(0.3, 0.9, MAT.pierre(), 0, f + 4.1, 0.05, 'y', 0.18, 10); E.k.add(new X.ConeGeometry(0.22, 1.1, 8), MAT.pierre(), 0, f + 5.1, 0.05); }
    }
    // Dépendances arrière
    for (const [a, b] of [[-26.2, -18.5], [18.6, 25.9]]) { bloc(D, [[a, zb], [b, zb], [b, -51.2], [a, -51.2]], 0, 4.4, B, 'ardoiseBleue'); }
    { const E = D.sous(0, zb, PI); for (let i = 0; i < 9; i++) for (let e = 0; e < 2; e++) arcade(E, -16.8 + i * 4.2, 1.2 + e * 5.6, 1.9, 2, { n: 3 }); frise(E, X0, X1, 12.4); }
    // Cour : ovale fleuri, monument, drapeaux
    if (!loin) { const o = D.k.cyl(1, 0.22, MAT.plinthe(), 0, 0.1, -12, 'y', 1, 40); o.scale.set(7.2, 1, 4.6); const h = D.k.cyl(1, 0.3, m('#5c8a3e', { roughness: 1 }), 0, 0.12, -12, 'y', 1, 40); h.scale.set(6.7, 1, 4.2); for (let i = 0; i < 26; i++) { const a = (i * 2 * PI) / 26; D.k.add(new X.SphereGeometry(0.42, 6, 4), m(['#d9b23a', '#b8434f', '#e8e4d8'][i % 3], { roughness: 1 }), Math.cos(a) * 5.4, 0.4, -12 + Math.sin(a) * 3.2); } D.boite('socle', 1.8, 0.7, 1.8, 0, 0.2, -12); D.boite('pierre', 1.1, 2.3, 1.1, 0, 0.9, -12); D.k.add(new X.SphereGeometry(0.6, 10, 8), MAT.pierre(), 0, 3.6, -12);
      for (const [x, z, c] of [[-10.5, -3, FR], [-7.2, -3, DK], [10.5, -3, EU], [7.2, -3, ['#c4161c', '#ffffff', '#c4161c']]]) drapeau(D, x, 0, z, 7.5, c); }
    return O.fusion(D.fin());
  };

  // ————— Notre-Dame du Sacré-Cœur (Paul Destombes, 1903) —————
  const zebre = () => texture('zebre-brique', 256, 512, (g) => { for (let r = 0; r < 32; r++) { const jaune = r % 8 < 5; for (let i = -1; i < 9; i++) { const v = 0.86 + 0.2 * Math.abs(Math.sin(r * 12.9 + i * 78.2) * 43758.5 % 1), c = jaune ? [176, 152, 104] : [158, 66, 48]; g.fillStyle = `rgb(${c.map((q) => Math.round(q * v)).join(',')})`; g.fillRect(i * 32 + (r % 2) * 16, r * 16, 31, 15); } } }, 1);
  Object.assign(MAT, { zebre: () => m('#ffffff', { ...deux, roughness: 0.92, map: zebre() }), briqueOcre: () => m('#b19a6a', { ...deux, roughness: 0.92 }), tuileOrange: () => m('#b0563a', { ...deux, roughness: 0.8, map: texture('tuile-orange', 256, 256, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = 200 + ((x * 53 + y * 97) % 55); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 16, y * 16, 15, 14); } }, 1) }), vitrail: () => m('#22303a', { ...deux, roughness: 0.25, metalness: 0.4, emi: '#ffcf8a', emissiveIntensity: 0.4 }) });
  /** Clocher carré au-dessus du porche, nef de tuile, façades rayées de brique jaune et rouge. z vers la place Turenne, au sud. */
  const eglise = (loin) => {
    const D = new Dessin(), Z = 'zebre';
    const baie = (E, x, y, w, h) => { E.plaque('pierre', ogive(x, y - 0.15, w + 0.55, h + 0.1), 0.06); E.plaque('vitrail', ogive(x, y, w, h), 0.09); if (!loin) { E.boite('pierre', 0.08, h + w * 0.7, 0.06, x, y, 0.1); E.boite('pierre', w + 0.7, 0.2, 0.3, x, y - 0.3, 0.1); } };
    const contrefort = (E, x, h) => { E.boite('briqueOcre', 0.75, h * 0.62, 0.95, x, 0, 0.45); E.boite('briqueOcre', 0.7, h * 0.3, 0.55, x, h * 0.62, 0.27); E.k.box(0.8, 0.14, 0.75, MAT.pierre(), x, h * 0.64, 0.68, 0, 0.7); };
    // Nef, transept et chœur : murs et combles de tuile orange
    const comble = (x0, x1, z0, z1, y0, y1, xf = (x0 + x1) / 2) => { D.pan([x0, y0, z1], [x0, y0, z0], [xf, y1, z0], [xf, y1, z1], 'tuileOrange'); D.pan([x1, y0, z0], [x1, y0, z1], [xf, y1, z1], [xf, y1, z0], 'tuileOrange'); };
    const nef = (s) => { const x = s < 0 ? -10.4 : 11.6, E = s < 0 ? D.sous(x, -19, -PI / 2) : D.sous(x, -2, PI / 2), L = 17; E.mur(Z, [0, 0], [L, 0], 0, 6.2); E.boite('socle', L, 0.8, 0.2, L / 2, 0, 0.06); for (let i = 0; i < 4; i++) { const u = 2.3 + i * 4.1; baie(E, u, 2, 1.5, 1.9); contrefort(E, u + 2.05, 6); } E.boite('pierre', L, 0.3, 0.5, L / 2, 6, 0.1); };
    nef(-1); nef(1); comble(-10.8, 12, -2.6, -20, 6.2, 15.8, 0.4);
    // Lucarnes triangulaires des bas-côtés
    if (!loin) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = -5 - i * 4.1, x = 0.4 + s * 8.4, E = D.sous(x, z, (s * PI) / 2); E.plaque(Z, [[-1.1, 6.9], [1.1, 6.9], [0, 9.5]], 0.5); E.plaque('vitrail', [[-0.55, 7.2], [0.55, 7.2], [0, 8.6]], 0.55); E.face('tuileOrange', [-1.3, 6.8, 0.7], [0, 9.8, 0.7], [0, 9.8, -2.6], [-1.3, 6.8, -0.4]); E.face('tuileOrange', [1.3, 6.8, 0.7], [0, 9.8, 0.7], [0, 9.8, -2.6], [1.3, 6.8, -0.4]); }
    // Transept, rosaces aux deux bouts
    { const z0 = -19.4, z1 = -28.6, zm = (z0 + z1) / 2, h = 8, f = 15; D.pan([-13, h, z0 + 0.3], [14.2, h, z0 + 0.3], [14.2, f, zm], [-13, f, zm], 'tuileOrange'); D.pan([14.2, h, z1 - 0.3], [-13, h, z1 - 0.3], [-13, f, zm], [14.2, f, zm], 'tuileOrange');
      for (const [x, s] of [[-13, -PI / 2], [14.2, PI / 2]]) { const E = D.sous(x, zm, s); pignon(E, Z, -4.6, 4.6, 0, 0, h, f + 0.4); E.boite('socle', 9.2, 0.8, 0.2, 0, 0, 0.06); for (const u of [-1.5, 1.5]) baie(E, u, 2, 1.6, 2.4); E.k.add(new X.TorusGeometry(1.9, 0.28, 8, 28), MAT.pierre(), 0, 9.4, 0.08); E.k.add(new X.CircleGeometry(1.8, 28), MAT.vitrail(), 0, 9.4, 0.06); if (!loin) for (let i = 0; i < 12; i++) E.k.box(0.08, 1.7, 0.08, MAT.pierre(), Math.sin((i * PI) / 6) * 0.9, 9.4 + Math.cos((i * PI) / 6) * 0.9, 0.1, 0, 0, (-i * PI) / 6); for (const u of [-1, 1]) { E.k.bar([u * 4.7, h - 0.1, 0.1], [0, f + 0.6, 0.1], 0.2, MAT.pierre(), 4); contrefort(E, u * 4.4, 8); } }
      for (const z of [z0, z1]) { D.mur(Z, [-13, z], [-8, z], 0, h); D.mur(Z, [9, z], [14.2, z], 0, h); } }
    // Chœur et son abside à pans, sacristies basses
    { const z0 = -28, z1 = -41, a = -5.8, b = 6.6, c = 0.4, h = 8.4, f = 15.8; D.mur(Z, [a, z0], [a, z1], 0, h); D.mur(Z, [b, z0], [b, z1], 0, h); comble(a - 0.4, b + 0.4, z0, z1, h, f); const P = [[a, z1], [a + 1.8, z1 - 4], [c, z1 - 5.6], [b - 1.8, z1 - 4], [b, z1]]; for (let i = 1; i < 5; i++) { const u = P[i], v = P[i - 1]; D.mur(Z, v, u, 0, h); D.pan([u[0], h, u[1] - 0.2], [v[0], h, v[1] - 0.2], [c, f, z1], [c, f, z1], 'tuileOrange'); const l = Math.hypot(u[0] - v[0], u[1] - v[1]), E = D.sous(u[0], u[1], Math.atan2(-(v[1] - u[1]), v[0] - u[0])); baie(E, l / 2, 3, 1.1, 2.8); }
      bloc(D, [[-13.6, -35.2], [-5.8, -35.2], [-5.8, -50.5], [-13.6, -50.5]], 0, 5.4, Z, 'ardoiseBleue'); bloc(D, [[6.6, -35.2], [15.3, -35.2], [15.3, -46.6], [6.6, -46.6]], 0, 5, Z, 'ardoiseBleue'); croupes(D, -13.9, -5.5, -35, -50.7, 5.4, 9, -9.7, 3, 3); }
    // Façade : bas-côtés rampants, chapelles d'angle
    for (const s of [-1, 1]) { const u = (x) => s * x + 0.4, zf = -1.6; D.plaque(Z, [[u(4.4), 0], [u(9), 0], [u(9), 7.4], [u(4.4), 11.4]], zf); D.k.bar([u(4.4), 11.5, zf + 0.05], [u(9.1), 7.5, zf + 0.05], 0.24, MAT.pierre(), 4); const E = D.sous(0, zf); baie(E, u(6.7), 2.7, 1.9, 2); E.boite('socle', 8.6, 1, 0.2, u(8.7), 0, 0.06); contrefort(E, u(9.1), 7);
      bloc(D, [[u(9), zf], [u(12.4), zf - 0.4], [u(13), zf - 2.6], [u(12), zf - 4.4], [u(9), zf - 4.4]], 0, 7, Z, 'ardoiseBleue'); D.boite('ardoiseBleue', 4.4, 0.25, 4.6, u(11), 7, zf - 2.2); baie(D.sous(0, zf - 0.15), u(11), 3, 0.9, 1.8); contrefort(D.sous(0, zf - 0.3), u(12.4), 6); }
    // Travée centrale : grand arc, rosace, porche
    { const E = D.sous(0.4, 0); E.boite('briqueRouge', 8.4, 13.4, 1.6, 0, 0, -0.8); D.mur('briqueRouge', [-3.8, -0.1], [4.6, -0.1], 0, 13.4); for (const s of [-1, 1]) { E.boite('briqueOcre', 1.35, 13.6, 1.5, s * 4.5, 0, 0.3); E.boite('pierre', 1.5, 0.9, 1.7, s * 4.5, 11.4, 0.3); E.boite('pierre', 1.7, 0.35, 1.8, s * 4.5, 13.6, 0.3); E.boite('pierre', 1.1, 2, 1.1, s * 4.5, 13.95, 0.3); if (!loin) for (const u of [0, PI / 2, PI, -PI / 2]) { const F = E.sous(s * 4.5, 0.3, u); F.plaque('ombre', ogive(0, 14.2, 0.45, 0.9), 0.56); } E.boite('pierre', 1.5, 0.2, 1.5, s * 4.5, 15.95, 0.3); E.k.add(new X.ConeGeometry(1, 0.7, 4), MAT.pierre(), s * 4.5, 16.5, 0.3, 0, PI / 4); }
      E.arc('briqueOcre', 0, 9, 2.75, 3.7, 0.3, 0, 26); E.boite('pierre', 0.9, 0.45, 0.45, -3.25, 8.7, 0.1); E.boite('pierre', 0.9, 0.45, 0.45, 3.25, 8.7, 0.1); E.k.add(new X.CircleGeometry(2.7, 32), MAT.vitrail(), 0, 9, 0.06); E.k.add(new X.TorusGeometry(2.65, 0.16, 6, 32), MAT.pierre(), 0, 9, 0.1); if (!loin) { for (let i = 0; i < 10; i++) { const a = (i * PI) / 5; E.k.box(0.1, 2.1, 0.12, MAT.pierre(), Math.sin(a) * 1.45, 9 + Math.cos(a) * 1.45, 0.1, 0, 0, -a); E.k.add(new X.TorusGeometry(0.52, 0.07, 5, 12), MAT.pierre(), Math.sin(a + 0.31) * 1.95, 9 + Math.cos(a + 0.31) * 1.95, 0.1); } }
      E.boite('pierre', 0.9, 2.2, 0.5, 0, 7.6, 0.25); E.plaque('pierre', [[-0.8, 9.6], [0.8, 9.6], [0, 11.2]], 0.5); E.k.cyl(0.24, 1.5, MAT.blanc(), 0, 8.5, 0.62, 'y', 0.14, 8);
      // Porche en arc brisé, porte à caissons
      E.plaque('pierre', ogive(0, 0, 4.6, 4, 0.72), 0.32); E.plaque('briqueOcre', ogive(0, 0, 3.6, 4, 0.72), 0.36); E.boite('pierre', 2.9, 4.2, 0.12, 0, 0, 0.36); E.plaque('#7a2432', cintre(0, 0.5, 2.5, 2.8, 0.55), 0.46); if (!loin) for (let r = 0; r < 5; r++) for (const u of [-0.85, -0.38, 0.38, 0.85]) E.boite('ombre', 0.2, 0.2, 0.03, u, 0.9 + r * 0.55, 0.48); for (let i = 0; i < 3; i++) E.boite('socle', 5 + (2 - i) * 0.7, 0.17, 1.5 - i * 0.4, 0, i * 0.17, 1.1 - i * 0.2); for (const s of [-1, 1]) E.boite('pierre', 0.7, 4.3, 0.7, s * 1.95, 0, 0.35);
      // Clocher
      const T = E.sous(0, -3.4); T.boite('briqueRouge', 5.9, 9.4, 5.9, 0, 13.4, 0); E.plaque('briqueRouge', [[-4, 13.4], [4, 13.4], [2.6, 15.3], [-2.6, 15.3]], 0.02); for (const s of [-1, 1]) E.k.bar([s * 4, 13.5, 0.05], [s * 2.7, 15.4, 0.05], 0.18, MAT.pierre(), 4);
      for (let i = 0; i < 4; i++) { const F = T.sous(0, 0, (i * PI) / 2); F.g.translateZ(2.95); F.plaque('pierre', ogive(0, 15, 1.9, 4.2), 0.03); F.plaque('ombre', ogive(0, 15.2, 1.3, 3.8), 0.06); if (!loin) for (let k = 0; k < 8; k++) F.k.box(1.25, 0.08, 0.3, MAT.ardoiseBleue(), 0, 15.6 + k * 0.5, 0.12, 0, 0.5); F.k.add(new X.TorusGeometry(0.72, 0.12, 6, 20), MAT.pierre(), 0, 20.6, 0.06); F.k.add(new X.CircleGeometry(0.68, 24), MAT.blanc(), 0, 20.6, 0.08); if (!loin) { F.k.box(0.06, 0.5, 0.02, MAT.noir(), 0.1, 20.75, 0.1, 0, 0, -0.45); F.k.box(0.05, 0.38, 0.02, MAT.noir(), -0.12, 20.7, 0.1, 0, 0, 0.8); } F.arc('pierre', 0, 20.6, 1.15, 1.5, 0.2, 0, 14); F.boite('pierre', 6, 0.3, 0.2, 0, 19.7, 0); F.boite('pierre', 6, 0.35, 0.2, 0, 15, 0); for (const s of [-1, 1]) for (let k = 0; k < (loin ? 0 : 10); k++) F.boite('pierre', k % 2 ? 0.55 : 0.85, 0.4, 0.1, s * 2.6, 15.6 + k * 0.72, 0.02); if (!loin) for (let k = 0; k < 9; k++) F.boite('ombre', 0.3, 0.55, 0.06, -2.4 + k * 0.6, 21.9, 0.02); }
      T.boite('pierre', 6.4, 0.45, 6.4, 0, 22.7, 0); T.boite('ardoiseBleue', 6, 0.2, 6, 0, 23.1, 0); T.k.cyl(0.04, 1.6, MAT.noir(), 0, 24, 0); }
    return O.fusion(D.fin());
  };

  /** Kiosque de la place Turenne : dix colonnes blanches à pied rouge, large bandeau, toit vert très plat ; notes de musique au garde-corps. */
  const kiosqueTurenne = (loin) => {
    const D = new Dessin(), n = 10, r = 4.7, pt = (i, q = r) => { const a = ((i + 0.5) * 2 * PI) / n; return [Math.sin(a) * q, Math.cos(a) * q]; }, tour = (q) => Array.from({ length: n }, (_, i) => pt(i, q));
    bloc(D, tour(r), 0, 1.15, 'briqueRouge', 'plinthe'); bloc(D, tour(r + 0.2), 1.1, 1.4, 'creme', 'plinthe');
    for (let i = 0; i < n; i++) { const [x, z] = pt(i, r - 0.25), a = pt(i, r - 0.15), b = pt(i + 1, r - 0.15); D.k.cyl(0.24, 1, m('#a5583f', { roughness: 0.8 }), x, 1.9, z, 'y', 0.24, 14); D.k.cyl(0.21, 2.6, MAT.creme(), x, 3.7, z, 'y', 0.21, 14);
      if (i === 5) continue; lisses(D, a, b, 1.4, 'noir', 0.95, 2, 0.95); if (loin) continue; const E = D.sous((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(a[0] + b[0], a[1] + b[1])); for (const u of [-0.8, 0, 0.8]) { E.k.add(new X.CircleGeometry(0.1, 10), m('#d8d4c4', deux), u, 1.72, 0.02); E.k.box(0.03, 0.42, 0.02, m('#d8d4c4', deux), u + 0.09, 1.93, 0.02); } }
    { const q = r + 1.1; bloc(D, tour(q), 4.95, 5.65, 'creme', 'blanc'); const s = new X.Shape(tour(q).map((p) => new X.Vector2(p[0], -p[1]))); D.k.add(new X.ShapeGeometry(s), MAT.plinthe(), 0, 4.95, 0, -PI / 2); const v = m('#6f8f6a', { ...deux, roughness: 0.7 }); for (let i = 0; i < n; i++) { const a = pt(i, q + 0.12), b = pt(i + 1, q + 0.12); D.face('#6f8f6a', [a[0], 5.6, a[1]], [b[0], 5.6, b[1]], [0, 6.25, 0], [0, 6.25, 0]); D.k.bar([a[0], 5.66, a[1]], [b[0], 5.66, b[1]], 0.07, v, 4); } }
    // Escalier vers le nord
    { const c = [(pt(5)[0] + pt(6)[0]) / 2, (pt(5)[1] + pt(6)[1]) / 2], E = D.sous(c[0], c[1], Math.atan2(c[0], c[1])); for (let i = 0; i < 7; i++) E.boite('creme', 2.2, 1.4 - i * 0.2, 0.32, 0, 0, 0.16 + i * 0.3); for (const s of [-1, 1]) { E.k.bar([s * 1.15, 2.3, 0.1], [s * 1.15, 1, 2.2], 0.035, MAT.noir(), 4); E.k.bar([s * 1.15, 0, 2.2], [s * 1.15, 1, 2.2], 0.03, MAT.noir(), 4); } }
    return O.fusion(D.fin());
  };

  // ————— Passerelle du Grand Large (Brigit de Kosmi, Setec TPI, 2015) —————
  /** Tracé et niveaux dans tunnels.js : le promeneur y marche. Origine et axes : ceux de la carte, x vers l'est, z vers le sud. */
  const passerelle = (loin = false) => {
    const D = new Dessin(), G = Tunnels.PASSERELLE, e = G.l / 2, B = MAT.acierBlanc(), pts = G.p.map(([x, y, h]) => [x - G.o[0], G.o[1] - y, h]);
    const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const en = (s) => { let i = 1; while (i < S.length - 1 && s > S[i]) i++; const a = pts[i - 1], b = pts[i], l = S[i] - S[i - 1], t = Math.max(0, Math.min(1, (s - S[i - 1]) / l)), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, y: a[2] + (b[2] - a[2]) * t, u }; };
    const at = (s, v, y = 0) => { const p = en(s); return [p.x - p.u[1] * v, p.y + y, p.z + p.u[0] * v]; }, L = S[S.length - 1], pas = loin ? 4 : 1.5, n = Math.round(L / pas);
    const planche = m('#8f8474', { ...deux, roughness: 0.95, map: texture('platelage', 64, 256, (g) => { for (let y = 0; y < 16; y++) { const v = 205 + ((y * 37) % 50); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y * 16, 64, 14); g.fillStyle = '#5a5248'; g.fillRect(0, y * 16 + 14, 64, 2); } }, 1) }); MAT.platelage ||= () => planche;
    for (let i = 0; i < n; i++) { const a = (L * i) / n, b = (L * (i + 1)) / n; D.face('platelage', at(a, -e), at(b, -e), at(b, e), at(a, e), [[0, a * 1.76], [0, b * 1.76], [3, b * 1.76], [3, a * 1.76]]);
      for (const s of [-1, 1]) { const o = s * (e + 0.7), k = s * e; D.face('acierBlanc', at(a, k, 0.12), at(b, k, 0.12), at(b, o, 0.05), at(a, o, 0.05)); D.face('acierBlanc', at(a, o, 0.05), at(b, o, 0.05), at(b, s * (e + 0.35), -0.75), at(a, s * (e + 0.35), -0.75)); D.face('acierBlanc', at(a, k, 0.12), at(b, k, 0.12), at(b, k, -0.75), at(a, k, -0.75)); D.k.bar(at(a, k + s * 0.35, 1.2), at(b, k + s * 0.35, 1.2), 0.06, MAT.inox(), 5); if (!loin) for (const y of [0.35, 0.6, 0.85]) D.k.bar(at(a, k + s * y * 0.29, y), at(b, k + s * y * 0.29, y), 0.014, MAT.inox(), 3); if (loin ? 0 : i % 2 === 0) D.k.bar(at(a, k, 0.1), at(a, k + s * 0.35, 1.2), 0.035, MAT.inox(), 4); } }
    // Huit paires de mâts inclinés vers l'extérieur, tirants croisés d'un mât à l'autre
    const M = G.mats.map(([s, h]) => ({ s, h })), tete = (q, s) => at(q.s, s * (e + 0.6 + q.h * 0.085), q.h);
    M.forEach((q, i) => { for (const s of [-1, 1]) { const T = tete(q, s), P = at(q.s, s * (e + 0.45), i % 7 ? -0.75 : -en(q.s).y - 3), gros = q.h > 15 ? 0.46 : 0.26, d = [T[0] - P[0], T[1] - P[1], T[2] - P[2]], k = 0.8, C = [P[0] + d[0] * k, P[1] + d[1] * k, P[2] + d[2] * k]; D.k.bar(P, C, gros, B, loin ? 8 : 14); const l = Math.hypot(...d) * (1 - k), c = D.k.add(new X.CylinderGeometry(gros * 0.45, gros, l, loin ? 8 : 14), B, (C[0] + T[0]) / 2, (C[1] + T[1]) / 2, (C[2] + T[2]) / 2); c.quaternion.setFromUnitVectors(new X.Vector3(0, 1, 0), new X.Vector3(...d).normalize()); 
      for (const o of [-1, 1]) { const v = M[i + o], bout = v ? v.s : q.s + o * 20, nb = v ? 2 : 4; for (let j = 0; j < (loin ? 1 : nb); j++) { const f = (j - (nb - 1) / 2) * (nb > 2 ? 0.28 : 0.16); D.k.bar([T[0] + f, T[1] - 0.5, T[2]], (() => { const w = at(bout, s * (e + 0.6), 0.05); return [w[0] + f, w[1], w[2]]; })(), 0.045, B, 4); } } } });
    // Traverses sous le tablier, piles et butte entre les deux ouvrages
    if (!loin) for (let s = 2; s < L; s += 4) D.k.bar(at(s, -e, -0.45), at(s + 3, e, -0.45), 0.12, B, 4);
    for (const s of G.piles) for (const v of [-1.2, 1.2]) { const a = at(s, v, -0.7); if (a[1] > 0.5) D.k.bar([a[0], -0.2, a[2]], a, 0.24, B, 10); }
    { const b = en(G.butte[0]), h = b.y - 0.06, r = G.butte[1], k = 28; for (let i = 0; i < k; i++) { const a = (i * 2 * PI) / k, c = ((i + 1) * 2 * PI) / k, q = (t, R, y) => [b.x + Math.cos(t) * R, y, b.z + Math.sin(t) * R]; D.face('talus', q(a, r + h * 1.3, 0), q(c, r + h * 1.3, 0), q(c, r, h), q(a, r, h)); D.face('talus', q(a, r, h), q(c, r, h), [b.x, h, b.z], [b.x, h, b.z]); } }
    // Escalier de la butte vers la rue Militaire, au sud
    { const [x0, z0, x1, z1] = G.marches, b = en(G.butte[0]), h = b.y, l = Math.hypot(x1 - x0, z1 - z0), E = D.sous(x0 - G.o[0], G.o[1] - z0, Math.atan2(x1 - x0, -(z1 - z0))), k = Math.round(h / 0.17); for (let i = 0; i < k; i++) E.boite('plinthe', 2.6, 0.18, l / k + 0.05, 0, h - (i + 1) * (h / k), (l * (i + 0.5)) / k); for (const s of [-1.35, 1.35]) { E.k.bar([s, h + 1, 0], [s, 1, l], 0.04, MAT.inox(), 5); E.face('plinthe', [s, h, 0], [s, 0, l], [s, -0.1, l], [s, 0, 0]); } }
    return O.fusion(D.fin());
  };

  /** Portail du parc de Malo, à l'angle de l'avenue Faidherbe : grille verte et or, piliers de pierre à vase. z vers le carrefour. */
  const portailMalo = () => {
    const D = new Dessin(), V = MAT.vertFonte(), Or = MAT.or(), barreaux = (E, x0, x1, h, y0 = 0.25, pas = 0.16) => { for (let x = x0; x <= x1 + 0.01; x += pas) { E.k.box(0.028, h - y0, 0.028, V, x, (h + y0) / 2, 0); E.k.add(new X.ConeGeometry(0.035, 0.13, 4), Or, x, h + 0.06, 0); } for (const y of [y0, y0 + 0.75, h - 0.18]) E.k.box(x1 - x0, 0.05, 0.05, V, (x0 + x1) / 2, y, 0); };
    /** Volute : arc de fer plat enroulé. */
    const volute = (E, x, y, r, a0, sens, mat, ep = 0.045) => { let p = null; for (let i = 0; i <= 14; i++) { const t = i / 14, R = r * (1 - t * 0.78), a = a0 + sens * t * 5.2, q = [x + Math.cos(a) * R, y + Math.sin(a) * R, 0.02]; if (p) E.k.bar(p, q, ep, mat, 4); p = q; } };
    // Piliers et vases
    for (const s of [-1, 1]) { const E = D.sous(s * 7.6, 0); E.boite('socle', 1.5, 0.9, 1.5, 0, 0, 0); E.boite('pierre', 1.15, 3, 1.15, 0, 0.9, 0); E.boite('pierre', 1.35, 0.35, 1.35, 0, 3.75, 0); E.boite('pierre', 1.5, 0.22, 1.5, 0, 4.1, 0); E.boite('pierre', 0.75, 0.35, 0.75, 0, 4.3, 0); E.k.cyl(0.2, 0.25, MAT.pierre(), 0, 4.75, 0, 'y', 0.14, 12); E.k.add(new X.SphereGeometry(0.42, 14, 10), MAT.pierre(), 0, 5.2, 0).scale.y = 0.9; E.k.cyl(0.3, 0.14, MAT.pierre(), 0, 5.58, 0, 'y', 0.36, 12); E.k.add(new X.ConeGeometry(0.22, 0.35, 10), MAT.pierre(), 0, 5.8, 0); }
    // Grilles fixes, petits portillons, poteaux ajourés
    for (const s of [-1, 1]) { const E = D.sous(0, 0); barreaux(E, s > 0 ? 4.7 : -7, s > 0 ? 7 : -4.7, 2.7); barreaux(E, s > 0 ? 2.6 : -4.2, s > 0 ? 4.2 : -2.6, 2.5); E.boite('socle', 2.4, 0.25, 0.35, s * 5.85, 0, 0); for (const u of [-0.22, 0.22]) E.k.box(0.06, 3.1, 0.06, V, s * 4.45 + u, 1.55, 0); for (let y = 0.3; y < 3; y += 0.5) E.k.add(new X.TorusGeometry(0.17, 0.022, 4, 12), V, s * 4.45, y, 0); E.k.add(new X.SphereGeometry(0.13, 8, 6), Or, s * 4.45, 2.6, 0.06); E.k.add(new X.ConeGeometry(0.16, 0.6, 6), V, s * 4.45, 3.4, 0); }
    // Montants du passage central, vantaux ouverts
    for (const s of [-1, 1]) { for (const u of [1.95, 2.45]) D.k.box(0.09, 4.3, 0.09, V, s * u, 2.15, 0); for (let y = 0.4; y < 4.2; y += 0.55) D.k.add(new X.TorusGeometry(0.18, 0.024, 4, 12), V, s * 2.2, y, 0); const E = D.sous(s * 1.95, 0, s * 1.25); E.g.rotation.y = s > 0 ? PI - 1.2 : 1.2; barreaux(E, 0.05, 1.75, 2.6); let p = null; for (let i = 0; i <= 10; i++) { const a = (i / 10) * (PI / 2), q = [0.05 + 1.7 * Math.sin(a), 2.6 + 1.35 * Math.cos(a), 0]; if (p) E.k.bar(p, q, 0.035, V, 4); p = q; } for (const [x, y, r] of [[0.7, 3.1, 0.34], [0.55, 1.6, 0.26]]) { volute(E, x, y, r, 0, 1, Or, 0.028); volute(E, x, y, r, PI, 1, Or, 0.028); } }
    // Couronnement : accolade dorée, blason, feuillages
    { let p = null, q0 = null; for (let i = 0; i <= 30; i++) { const t = i / 15 - 1, x = t * 2.75, y = 4.35 + 0.75 * Math.exp(-(t * t) * 5) + 0.12 * Math.cos(t * PI); const q = [x, y, 0.03]; if (p) { D.k.bar(p, q, 0.06, Or, 5); D.k.bar([p[0], p[1] - 0.22, 0], [q[0], q[1] - 0.22, 0], 0.04, V, 4); } p = q; q0 ||= q; } D.k.bar([-2.5, 4.05, 0], [2.5, 4.05, 0], 0.05, V, 4); let r = null; for (let i = 0; i <= 14; i++) { const a = (i * PI) / 14, q = [Math.cos(a) * 1.95, 3 + Math.sin(a) * 0.95, 0]; if (r) D.k.bar(r, q, 0.045, V, 4); r = q; }
      for (const s of [-1, 1]) { volute(D, s * 0.62, 4.75, 0.42, s > 0 ? PI : 0, -s, Or); volute(D, s * 0.4, 4.35, 0.24, s > 0 ? 0 : PI, s, Or, 0.035); volute(D, s * 0.55, 6.15, 0.3, s > 0 ? PI : 0, -s, Or, 0.04); } D.boite('vertFonte', 0.95, 1, 0.08, 0, 5.05, 0); D.k.box(0.62, 0.36, 0.06, m('#d8a62c'), 0, 5.75, 0.05); D.k.box(0.62, 0.36, 0.06, m('#a5282e'), 0, 5.4, 0.05); D.k.add(new X.ConeGeometry(0.16, 0.5, 6), Or, 0, 6.3, 0); }
    D.g.scale.set(0.76, 0.86, 0.8);
    return O.fusion(D.fin());
  };

  Object.assign(MODELES, { casino, 'poste-secours': poste, 'mairie-malo': mairieMalo, 'sacre-coeur': eglise, 'kiosque-turenne': kiosqueTurenne });
  Object.assign(STATUES, { passerelle, 'portail-malo': portailMalo });

  // ————— LAAC, Lieu d'Art et Action Contemporaine (Jean Willerval, 1982) : huit pavillons de céramique blanche autour d'un carré —————
  MAT.ceramique = () => m('#eceeec', { ...deux, roughness: 0.35, map: texture('ceramique-laac', 256, 256, (g) => { g.fillStyle = '#b9bdbd'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 240 + ((x * 37 + y * 53) % 15); g.fillStyle = `rgb(${v},${v},${v - 1})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } }, 1) });
  const laac = (loin) => {
    const D = new Dessin(), W = 'ceramique';
    /** Quadrilatère de céramique ; les carreaux gardent leur taille d'une face à l'autre. */
    const face = (a, b, c, d, mat = W) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), t = (l - Math.hypot(c[0] - d[0], c[2] - d[2])) / 2; D.face(mat, a, b, c, d, [[0, 0], [l, 0], [l - t, h], [t, h]]); };
    /** Volume à arêtes rabattues : murs de y0 à y1, puis pans inclinés de e mètres jusqu'au toit plat à y2. */
    const volume = (x0, x1, z0, z1, y0, y1, y2, e) => {
      const A = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], B = [[x0 + e, z1 - e], [x1 - e, z1 - e], [x1 - e, z0 + e], [x0 + e, z0 + e]];
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, [a, b, c, d] = [A[i], A[j], B[j], B[i]]; face([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); face([a[0], y1, a[1]], [b[0], y1, b[1]], [c[0], y2, c[1]], [d[0], y2, d[1]]); }
      face([B[0][0], y2, B[0][1]], [B[1][0], y2, B[1][1]], [B[2][0], y2, B[2][1]], [B[3][0], y2, B[3][1]]);
    };
    // Carré central et son toit
    volume(-17.6, 18.8, -17.8, 17.9, 0, 8.9, 10.7, 3);
    for (const [x0, x1, z0, z1] of [[3.5, 16.9, 17.5, 27.5], [-15.5, -2.7, 17.5, 27.6], [-16.1, -3.2, -27.3, -17.5], [2.9, 16.4, -27.5, -17.5], [18.5, 27.8, 2.4, 15.1], [18.5, 27.7, -15.7, -3.7], [-27.4, -17.3, 2.9, 15.7], [-27.5, -17.3, -14.8, -3.5]]) {
      // Pavillon : coque blanche portée par ses angles au-dessus d'un socle vitré en retrait
      volume(x0, x1, z0, z1, 3, 7, 8.4, 1.4);
      face([x0, 3, z0], [x1, 3, z0], [x1, 3, z1], [x0, 3, z1]);
      D.boite('verre', x1 - x0 - 1.6, 3, z1 - z0 - 1.6, (x0 + x1) / 2, 0, (z0 + z1) / 2);
      for (const x of [x0 + 0.45, x1 - 0.45]) for (const z of [z0 + 0.45, z1 - 0.45]) D.boite(W, 0.9, 3, 0.9, x, 0, z);
      if (!loin) { D.boite('grisSombre', 1.9, 0.3, 1.9, (x0 + x1) / 2 + (Math.abs(z0 + z1) > 30 ? 0 : -Math.sign(x0) * 2.4), 8.4, (z0 + z1) / 2 - (Math.abs(z0 + z1) > 30 ? Math.sign(z0 + z1) * 2.6 : 0)); }
    }
    // Entre deux pavillons, un pli de verre en pointe
    for (const [cx, cz, r] of [[0.4, 17.9, 0], [18.8, -0.7, PI / 2], [-0.2, -17.8, PI], [-17.5, -0.3, -PI / 2]]) { const E = D.sous(cx, cz, r); E.face('verre', [-3, 0, 0], [0, 0, 2.6], [0, 6.2, 2.6], [-3, 8.6, 0]); E.face('verre', [0, 0, 2.6], [3, 0, 0], [3, 8.6, 0], [0, 6.2, 2.6]); if (!loin) for (const y of [2.6, 4.6]) for (const s of [-1, 1]) E.k.bar([s * 3, y, 0.05], [0, y, 2.66], 0.05, MAT.grisSombre()); }
    // Lucarnes sombres en biais aux quatre angles du carré
    for (const [x, z, a] of [[17.2, 16.4, PI / 4], [17, -16.6, -PI / 4], [-16.2, -16, PI / 4], [-15.8, 16.6, -PI / 4]]) { D.boite('grisSombre', 2.3, 3.2, 6.2, x, 6.6, z, a); D.boite('verre', 1.9, 3.25, 5.8, x, 6.65, z, a); }
    // Verrière pliée au sommet : deux pans de verre, une lame blanche dressée
    const S = [2.6, 14.6, 0.4];
    for (const [a, b, mat] of [[[-2.6, 10.6, 5.6], [7.6, 10.6, 3.6], 'verre'], [[7.6, 10.6, 3.6], [5.4, 10.6, -4.4], W], [[5.4, 10.6, -4.4], [-1.6, 10.6, -6.4], 'verre'], [[-1.6, 10.6, -6.4], [-2.6, 10.6, 5.6], 'verre']]) D.face(mat, a, b, S, S, [[0, 0], [8, 0], [4, 5], [4, 5]]);
    D.face(W, [-2.2, 10.6, -0.8], [7.9, 10.6, 3.7], [3.2, 14.9, 1], [2.2, 14.9, 0.4], [[0, 0], [11, 0], [6, 4.4], [5, 4.4]]);
    // Passerelle d'entrée au-dessus du bassin, garde-corps à main courante de bois
    D.boite('socle', 3.2, 0.3, 19.5, 0.4, 0.05, 29.6); D.boite('grisSombre', 1.8, 2.3, 0.1, 0.4, 0.3, 20.1);
    if (!loin) for (const s of [-1.45, 1.45]) { D.k.bar([0.4 + s, 1.35, 20.4], [0.4 + s, 1.35, 39.2], 0.07, MAT.bois(), 6); for (let i = 0; i <= 12; i++) D.boite('noir' in MAT ? 'noir' : 'grisSombre', 0.08, 1, 0.12, 0.4 + s, 0.35, 20.4 + i * 1.56); }
    return O.fusion(D.fin());
  };
  MODELES.laac = laac;
})();
