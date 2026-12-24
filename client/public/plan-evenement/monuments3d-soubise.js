/*
 * Quartier Soubise et place de la République, d'après photos de rue (2016, 2020), Wikimedia Commons, e-monumen, base Mérimée et vue aérienne :
 * Bains dunkerquois (Gilquin, Boidin et Baert, 1896), sous-préfecture (Laurent Fortier, 1897) et son extension, palais de justice
 * (François-Napoléon Develle, 1858-1864), monument aux Fusiliers marins (Desruelles et Morel, 1929), monument aux enfants de Dunkerque
 * (Léopold Morice, 1906), fontaine Wallace. Hauteurs lues sur le LiDAR ; ce que les photos ne montrent pas (arrières) est simplifié.
 * Repère : x vers l'est, z vers le sud, mètres ; les points au sol se donnent en Lambert 93.
 */
(() => {
  const { X, O, PI, Dessin, matiere, MAT, m, texture, deux, bloc, lettres, drapeau, FR, EU, DK } = Monuments3D.outils, { MODELES, STATUES } = Monuments3D;
  const toile = (n, w, h, f, o = {}) => m('#ffffff', { ...deux, roughness: 0.75, map: texture(n, w, h, f), ...o });
  Object.assign(MAT, {
    creme: () => m('#e8dcbb', { ...deux, roughness: 0.85 }), turquoise: () => m('#7dbfb0', { ...deux, roughness: 0.35 }), vertEmail: () => m('#a9bf78', { ...deux, roughness: 0.35 }), terreCuite: () => m('#b4562b', { roughness: 0.6 }),
    zincBulbe: () => m('#565a60', { ...deux, roughness: 0.42, metalness: 0.5 }), zincClair: () => m('#a9b0b4', { ...deux, roughness: 0.6, metalness: 0.2 }), soubassement: () => m('#7d776c', { ...deux, roughness: 0.95 }),
    briqueSoubise: () => m('#94523f', { ...deux, roughness: 0.92, map: MAT.brique().map }), pierreClaire: () => m('#d8ccb0', { ...deux, roughness: 0.9 }), ferNoir: () => m('#1e2224', { ...deux, roughness: 0.5, metalness: 0.4 }),
    enduitOcre: () => m('#c8b186', { ...deux, roughness: 0.92 }), pierrePalais: () => m('#e2d6b8', { ...deux, roughness: 0.9 }), gresRose: () => m('#a9705c', { ...deux, roughness: 0.9 }), gresSombre: () => m('#8d5847', { ...deux, roughness: 0.92 }),
    or: () => m('#d9a93a', { roughness: 0.3, metalness: 0.7 }), soignies: () => m('#a7a9a4', { ...deux, roughness: 0.8 }), panneauRouge: () => m('#9c4634', { ...deux, roughness: 0.55 }), vertWallace: () => m('#1d4a3a', { roughness: 0.45, metalness: 0.3 }),
    verreNoir: () => m('#2c3942', { ...deux, roughness: 0.12, metalness: 0.55, emi: '#ffdca8', emissiveIntensity: 0.5 }), vegetal: () => m('#5f7f3e', { roughness: 1 }), graminee: () => m('#a8a662', { roughness: 1 }), terreau: () => m('#8c7a5c', { roughness: 1 }),
    faience: () => toile('faience-bains', 256, 256, (g) => { g.fillStyle = '#d8c64a'; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { const x = i * 32 + (j % 2) * 16, y = j * 32; g.fillStyle = '#5f8f4a'; g.beginPath(); g.moveTo(x + 16, y + 4); g.lineTo(x + 26, y + 16); g.lineTo(x + 16, y + 28); g.lineTo(x + 6, y + 16); g.fill(); g.fillStyle = '#f0e6a0'; g.fillRect(x + 13, y + 13, 6, 6); } }, { roughness: 0.35 }),
  });
  /** Repère d'une façade : de A à B, de gauche à droite pour qui la regarde du dehors. x au milieu, z vers le dehors. */
  const pan = (D, A, B, d = 0) => { const w = Math.hypot(B[0] - A[0], B[1] - A[1]), ry = Math.atan2(-(B[1] - A[1]), B[0] - A[0]), E = D.sous((A[0] + B[0]) / 2 + Math.sin(ry) * d, (A[1] + B[1]) / 2 + Math.cos(ry) * d, ry); E.w = w; return E; };
  const lieu = (X0, Y0) => (x, y) => [x - X0, Y0 - y];
  const milieu = (l) => l.reduce((a, p) => [a[0] + p[0] / l.length, a[1] + p[1] / l.length], [0, 0]);
  /** Contour ramené vers l'intérieur : chaque point avance vers la droite de ses deux murs de d mètres (contour convexe ou presque). */
  const rentrer = (l, d) => { let s = 0; l.forEach((p, i) => { const q = l[(i + 1) % l.length]; s += p[0] * q[1] - q[0] * p[1]; }); const z = Math.sign(s); return l.map((p, i) => { const a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), n1 = [(-z * u[1]) / lu, (z * u[0]) / lu], n2 = [(-z * v[1]) / lv, (z * v[0]) / lv], k = 1 + n1[0] * n2[0] + n1[1] * n2[1]; return [p[0] + ((n1[0] + n2[0]) * d) / k, p[1] + ((n1[1] + n2[1]) * d) / k]; }); };
  /** Toit à deux pentes tout autour d'un contour : brisis d'ardoise de y0 à y1, rentré de d, puis terrasson de zinc. */
  const mansarde = (D, l, y0, y1, d, haut = 'zincClair', bas = 'ardoise') => { const r = rentrer(l, d); l.forEach((p, i) => { const j = (i + 1) % l.length; D.pan([p[0], y0, p[1]], [l[j][0], y0, l[j][1]], [r[j][0], y1, r[j][1]], [r[i][0], y1, r[i][1]], bas); }); const c = milieu(r); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; D.face(haut, [p[0], y1, p[1]], [q[0], y1, q[1]], [c[0], y1 + 0.55, c[1]], [c[0], y1 + 0.55, c[1]]); }); };
  /** Prisme ou tronc de pyramide à arêtes vives. */
  const prisme = (r0, r1, h, n) => { const e = new X.CylinderGeometry(r1, r0, h, n).toNonIndexed(); e.computeVertexNormals(); return e; };
  const disque = (D, mat, x, y, z, r, n = 18) => D.k.add(new X.CircleGeometry(r, n), matiere(mat), x, y, z);
  const anneau = (D, mat, x, y, z, r0, r1, a0 = -0.22 * PI, a1 = 1.44 * PI, e = 0.14) => { const s = new X.Shape(); s.absarc(0, 0, r1, a0, a0 + a1, false); s.absarc(0, 0, r0, a0 + a1, a0, true); return D.k.add(new X.ExtrudeGeometry(s, { depth: e, bevelEnabled: false, curveSegments: 18 }), matiere(mat), x, y, z); };
  /** Baie outrepassée : pied droit et tête ronde plus large que le pied. */
  const outrepassee = (D, x, y, w, h, z = 0.04, bord = 'creme', e = 0.18) => { const r = w * 0.6, c = y + h - r; D.boite('ombre', w, c - y - r * 0.4, 0.05, x, y, z); disque(D, 'ombre', x, c, z + 0.03, r); if (bord) anneau(D, bord, x, c, z, r, r + e); };
  /** Fenêtre à encadrement, appui et petits bois. */
  const fenetre = (E, x, y, w, h, { p = 'pierreClaire', z = 0.02, cintre = 0, bois = 'blanc', loin, e = 0.2, fronton = 0, garde = 0, n = 3 } = {}) => {
    E.boite('verre', w, h, 0.05, x, y, z); if (cintre) E.demi('verre', x, y + h, w / 2, z + 0.03, 14);
    E.boite(p, w + 2 * e + 0.12, 0.16, 0.26, x, y - 0.16, z + 0.08);
    if (cintre) E.arc(p, x, y + h, w / 2, w / 2 + e, 0.16, z, 16); else E.boite(p, w + 2 * e, e, 0.18, x, y + h, z + 0.05);
    for (const s of [-1, 1]) E.boite(p, e, h, 0.16, x + (s * (w + e)) / 2, y, z + 0.04);
    if (fronton) { E.boite(p, w + 0.9, 0.18, 0.4, x, y + h + 0.3, z + 0.14); if (fronton > 1) E.plaque(p, [[x - w / 2 - 0.45, y + h + 0.48], [x + w / 2 + 0.45, y + h + 0.48], [x, y + h + 1]], z + 0.22); }
    if (garde) { E.boite('ferNoir', w + 0.2, 0.05, 0.05, x, y + 0.85, z + 0.3); if (!loin) for (let k = 0; k <= 8; k++) E.boite('ferNoir', 0.03, 0.85, 0.03, x - w / 2 + (w * k) / 8, y, z + 0.3); }
    if (loin) return;
    E.boite(bois, 0.09, h + (cintre ? w * 0.48 : 0), 0.05, x, y, z + 0.05); for (let k = 1; k < n; k++) E.boite(bois, w, 0.05, 0.05, x, y + (h * k) / n, z + 0.04); if (cintre) E.boite(bois, w, 0.08, 0.05, x, y + h, z + 0.05);
    for (const s of [-1, 1]) E.boite(bois, 0.07, h, 0.05, x + s * (w / 2 - 0.03), y, z + 0.05);
  };
  /** Personnage debout : h de haut, robe ou jambes, bras gauche et droit donnés par leur main [x, y, z] (en part de h). */
  const figure = (D, mat, x, y, z, h, { ry = 0, robe = 1, mains = [], bonnet = 0, incl = 0, plat = 1 } = {}) => {
    const E = D.sous(x, z, ry, y), M = matiere(mat), c = (r0, r1, l, a, b, d = 0) => E.k.cyl(r0 * h, l * h, M, a * h, b * h, d * h, 'y', r1 * h, 10); E.g.rotation.z = incl; E.g.scale.z = plat;
    if (robe) { c(0.17, 0.09, 0.52, 0, 0.26); c(0.125, 0.09, 0.2, 0.05, 0.1, 0.06); } else for (const s of [-1, 1]) c(0.045, 0.06, 0.48, s * 0.06, 0.24, s * 0.04);
    c(0.095, 0.115, 0.3, 0, 0.65); E.k.add(new X.SphereGeometry(0.115 * h, 10, 8), M, 0, 0.79 * h, 0); c(0.035, 0.035, 0.06, 0, 0.86); E.k.add(new X.SphereGeometry(0.068 * h, 12, 10), M, 0, 0.925 * h, 0.01 * h);
    if (bonnet) c(0.07, 0.075, 0.06, 0, 0.98);
    for (const [q, u, v, w] of mains.length ? mains.map((p) => [Math.sign(p[0]) || 1, ...p]) : [[-1, -0.15, 0.45, 0.05], [1, 0.15, 0.45, 0.05]]) { const a = [q * 0.1 * h, 0.78 * h, 0], b = [u * h, v * h, w * h], k = [(a[0] + b[0]) / 2 + q * 0.05 * h, (a[1] + b[1]) / 2 - 0.05 * h, (a[2] + b[2]) / 2]; E.k.bar(a, k, 0.036 * h, M, 7); E.k.bar(k, b, 0.03 * h, M, 7); }
    return E;
  };

  // ————— Bains dunkerquois —————
  const portail = () => toile('portail-bains', 1024, 800, (g, W, H) => {
    g.fillStyle = '#2c6ea6'; g.fillRect(0, 0, W, H); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '10,30,70'},.07)`; g.fillRect((i * 7919) % W, (i * 104729) % H, 4, 4); }
    g.strokeStyle = '#a8462c'; g.lineWidth = 10; g.strokeRect(12, 12, W - 24, H - 24);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 10; i++) { const x = 62 + i * 100 + (j % 2) * 50, y = 60 + j * 104; if (x > W - 30) continue; if ((i + j) % 2) { g.fillStyle = '#e6c35c'; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); g.fillStyle = '#2c6ea6'; g.beginPath(); g.arc(x + 1, y - 8, 14, 0, 7); g.fill(); } else { g.fillStyle = '#f1ead0'; for (let k = 0; k < 4; k++) { g.save(); g.translate(x, y); g.rotate((k * PI) / 4); g.fillRect(-9, -1.6, 18, 3.2); g.restore(); } } }
    const x = W / 2, y = 470, R = 372, r = 190; g.fillStyle = '#e9dcb0'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
    for (let k = 0; k < 26; k++) { const a = (k / 26) * 2 * PI; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = k % 2 ? '#d9a53c' : '#3f78a8'; g.beginPath(); g.moveTo(r + 14, -9); g.lineTo(R - 22, -40); g.lineTo(R - 22, 40); g.lineTo(r + 14, 9); g.fill(); g.strokeStyle = '#7a3222'; g.lineWidth = 6; g.beginPath(); g.moveTo(r + 30, 0); g.lineTo(R - 40, 0); g.moveTo(R - 90, 0); g.quadraticCurveTo(R - 70, 24, R - 48, 18); g.moveTo(R - 90, 0); g.quadraticCurveTo(R - 70, -24, R - 48, -18); g.stroke(); g.fillStyle = '#a8462c'; g.beginPath(); g.arc(R - 36, 0, 9, 0, 7); g.fill(); g.restore(); }
    g.strokeStyle = '#f2ead2'; g.lineWidth = 16; g.beginPath(); g.arc(x, y, r + 6, 0, 7); g.stroke(); g.fillStyle = '#4a4b4a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillRect(x - 158, y + 90, 316, H);
    g.strokeStyle = '#5c5d5b'; g.lineWidth = 3; for (let j = y - 180; j < H; j += 38) { g.beginPath(); g.moveTo(x - 150, j); g.lineTo(x + 150, j); g.stroke(); }
  }, { roughness: 0.4 });
  const lion = (D, x, y, z, s) => {
    const E = D.sous(x, z, 0, y), M = MAT.terreCuite(), b = (r, a, h, d, sx = 1, sy = 1) => { const q = E.k.add(new X.SphereGeometry(r, 12, 9), M, a, h, d); q.scale.set(sx, sy, 1); return q; };
    E.k.cyl(0.24, 0.95, M, -s * 0.15, 0.28, 0, 'x', 0.27, 10); b(0.29, -s * 0.62, 0.26, 0, 1.05, 0.95); b(0.36, s * 0.42, 0.52, 0.02, 0.8, 1.05); b(0.21, s * 0.5, 0.6, 0.2); b(0.12, s * 0.55, 0.54, 0.38);
    for (const u of [-0.12, 0.16]) E.boite('terreCuite', 0.62, 0.14, 0.14, s * 0.6, 0, u + 0.05); E.k.bar([-s * 0.85, 0.2, 0], [-s * 1.05, 0.06, 0.25], 0.05, M, 6);
  };
  MODELES.bains = (loin) => {
    const D = new Dessin(), P = lieu(655880, 7104041), C = 'creme', Q = 'briqueSoubise';
    // 1. Corps d'entrée, rue de l'Écluse de Bergues : 15 m de façade, coin bombé sur le quai
    const A = P(655877.8, 7104049.3), B = P(655880.3, 7104033.6), S0 = P(655882.9, 7104031.5), S1 = P(655889.2, 7104030.8), N1 = P(655885.8, 7104051.4), I = P(655887.4, 7104041), corps = [A, B, S0, S1, I, N1], H = 8.3;
    bloc(D, corps, 0, H, C, 'zincFonce'); D.mur('briqueRose', S1, I, 0, H); D.mur('briqueRose', I, N1, 0, H);
    const F = pan(D, A, B), w = F.w, g = -w / 2, px = (v) => g + (v * w) / 100;
    /** Assises d'émail turquoise et vert entre des assises de pierre. */
    const raies = (E, x0, x1, y0 = 1.3, y1 = 7.3) => { let i = 0; for (let y = y0; y < y1; y += 0.62, i++) E.boite(i % 2 ? 'vertEmail' : 'turquoise', x1 - x0, 0.28, 0.05, (x0 + x1) / 2, y, 0.02); };
    F.boite('soubassement', w, 1.15, 0.35, 0, 0, 0.05); raies(F, px(0.5), px(3.5)); raies(F, px(13), px(16.5)); raies(F, px(88), px(99.5));
    outrepassee(F, px(8.3), 1.25, 0.72, 2.5, 0.05); outrepassee(F, px(8.3), 4.7, 0.8, 2.2, 0.05, C, 0.32);
    // Portail : mosaïque bleue semée de croissants, grand arc outrepassé, lions de terre cuite
    const xp = px(43), wp = 6.7, hp = 5.25; F.boite(C, wp + 0.6, hp + 0.6, 0.12, xp, 1.05, 0.02); F.k.plane(wp, hp, portail(), xp, 1.2 + hp / 2, 0.1);
    const cy = 1.2 + hp * (1 - 470 / 800), R = (372 / 1024) * wp; anneau(F, C, xp, cy, 0.08, R - 0.05, R + 0.2, -0.24 * PI, 1.48 * PI, 0.24); if (!loin) for (let k = 0; k <= 26; k++) { const a = -0.22 * PI + (k / 26) * 1.44 * PI; F.k.add(new X.SphereGeometry(0.2, 8, 6), MAT.creme(), xp + Math.cos(a) * (R + 0.18), cy + Math.sin(a) * (R + 0.18), 0.24); }
    F.boite(C, 1.7, 0.7, 0.35, xp, 6.05, 0.15); disque(F, 'pierreClaire', xp, 6.4, 0.35, 0.28); for (const s of [-1, 1]) { F.k.add(new X.TorusGeometry(0.22, 0.09, 8, 14), MAT.creme(), xp + s * 0.8, 6.35, 0.3); F.k.add(new X.TorusGeometry(0.24, 0.12, 8, 14), MAT.creme(), xp + s * 1.92, 2, 0.3); F.boite('soubassement', 1.95, 1.25, 1.15, xp + s * 2.25, 0, 0.6); lion(F, xp + s * 2.3, 1.25, 0.65, -s); }
    for (let k = 0; k < 7; k++) F.boite('socle', 2.5, 0.17, 1.6 - k * 0.2, xp, k * 0.17, 0.1 + (1.6 - k * 0.2) / 2);
    F.boite('zincClair', 5.6, 0.62, 0.1, xp, 6.75, 0.08); lettres(F, 'BAINS  DUNKERQUOIS', 5.2, 0.46, xp, 7.06, 0.15, '#4a2a22', 'bold');
    // Porte de service sous un arc outrepassé, deux baies jumelles au-dessus
    const xs = px(79); outrepassee(F, xs, 0.9, 1.9, 3.1, 0.06, C, 0.4); for (const s of [-1, 1]) outrepassee(F, xs + s * 0.72, 5, 0.72, 1.9, 0.05, C, 0.3); if (!loin) for (let k = -4; k <= 4; k++) F.boite('zincClair', 0.05, 2.3, 0.05, xs + k * 0.21, 0.9, 0.12);
    // Corniche à modillons, attique crénelé, brisis de tuiles émaillées, lucarnes à colonnettes
    const corniche = (E, l) => { E.boite(C, l + 0.3, 0.24, 0.5, 0, 7.45, 0.12); if (!loin) for (let x = -l / 2 + 0.2; x < l / 2; x += 0.42) E.boite(C, 0.2, 0.24, 0.42, x, 7.68, 0.16); E.boite(C, l + 0.5, 0.26, 0.75, 0, 7.92, 0.2); E.boite(C, l + 0.3, 0.2, 0.55, 0, 8.18, 0.1); };
    corniche(F, w);
    const xa = px(42.5), wa = 7.1; F.boite(C, wa, 2.5, 1.2, xa, 8.35, -0.5); for (let k = -2; k <= 2; k++) outrepassee(F, xa + k * 0.86, 8.65, 0.46, 1.5, 0.12, C, 0.14);
    for (let k = 0; k < 11; k++) { const x = xa - wa / 2 + 0.33 + k * 0.644; F.boite(C, 0.5, 0.26, 0.5, x, 10.85, -0.2); F.boite(C, 0.26, 0.24, 0.5, x, 11.1, -0.2); }
    for (const [x0, x1, y] of [[px(1.5), xa - wa / 2, 1], [xa + wa / 2, px(97), 1]]) { const l = x1 - x0, q = MAT.faience().clone(); q.map = q.map.clone(); q.map.needsUpdate = true; q.map.wrapS = q.map.wrapT = X.RepeatWrapping; q.map.repeat.set(Math.max(1, Math.round(l / 1.6)), 1.4); const a = F.k.plane(l, 2.2, q, (x0 + x1) / 2, 9.35, -0.55); a.rotation.x = -0.35; F.boite('zincFonce', l, 0.18, 0.4, (x0 + x1) / 2, 10.32, -0.95); F.boite(C, l, 0.45, 0.2, (x0 + x1) / 2, 8.3, 0.1); }
    for (const x of [px(8.3), px(76)]) { F.boite(C, 1.15, 2, 0.8, x, 8.35, -0.25); outrepassee(F, x, 8.6, 0.42, 1.45, 0.17, C, 0.1); F.boite(C, 1.4, 0.22, 1, x, 10.35, -0.25); for (const s of [-1, 1]) F.k.cyl(0.09, 1.7, MAT.creme(), x + s * 0.45, 9.3, 0.2, 'y', 0.09, 8); }
    // Toit derrière l'attique, bulbe côtelé
    const r = rentrer(corps, 1); corps.forEach((p, i) => { const j = (i + 1) % 6; D.pan([p[0], H, p[1]], [corps[j][0], H, corps[j][1]], [r[j][0], 10.4, r[j][1]], [r[i][0], 10.4, r[i][1]]); }); bloc(D, r, 10.35, 10.45, 'zincFonce', 'zincFonce');
    const d = P(655882.1, 7104043.9), G = D.sous(d[0], d[1]), prof = [[2.45, 0], [2.5, 0.5], [2.35, 0.75], [2.62, 1.35], [2.72, 2.1], [2.55, 2.95], [2.05, 3.75], [1.25, 4.35], [0.5, 4.7], [0.12, 5.05], [0, 5.1]].map(([a, b]) => new X.Vector2(a, b));
    G.k.cyl(2.45, 1.2, MAT.creme(), 0, 10.6, 0, 'y', 2.45, 24); G.k.add(new X.LatheGeometry(prof, 24), MAT.zincBulbe(), 0, 11, 0); if (!loin) for (let k = 0; k < 20; k++) { const a = (k / 20) * 2 * PI; for (let i = 2; i < 8; i++) { const p = prof[i], q = prof[i + 1]; G.k.bar([Math.cos(a) * (p.x + 0.03), 11 + p.y, Math.sin(a) * (p.x + 0.03)], [Math.cos(a) * (q.x + 0.03), 11 + q.y, Math.sin(a) * (q.x + 0.03)], 0.05, MAT.zincBulbe(), 5); } } G.k.bar([0, 16, 0], [0, 17.3, 0], 0.05, MAT.or(), 6); G.k.add(new X.SphereGeometry(0.14, 8, 6), MAT.or(), 0, 16.4, 0);
    // Coin : bow-window blanc sur deux niveaux, balcon de fer, tourelles
    const K = pan(D, B, S0), k = K.w; K.boite('soubassement', k + 0.6, 1.3, 0.8, 0, 0, 0.1);
    for (const [y, h, n] of [[1.4, 2.5, 3], [4.7, 2.4, 2]]) { K.boite(C, k, 0.4, 1.15, 0, y - 0.25, 0.45); K.boite('verreNoir', k - 0.3, h, 0.9, 0, y + 0.1, 0.4); for (let i = 0; i <= n; i++) K.k.cyl(0.11, h, MAT.blanc(), -k / 2 + 0.2 + ((k - 0.4) * i) / n, y + 0.1 + h / 2, 0.95, 'y', 0.11, 8); if (n === 3) for (let i = 0; i < 3; i++) K.arc('blanc', -k / 2 + 0.2 + ((k - 0.4) * (i + 0.5)) / 3, y + h - 0.35, (k - 0.4) / 6 - 0.06, (k - 0.4) / 6 + 0.12, 0.1, 0.88, 10); K.boite('blanc', k, 0.4, 1.15, 0, y + h + 0.05, 0.45); K.boite('vertEmail', k - 0.4, 0.22, 0.05, 0, y + h + 0.14, 1.05); }
    K.boite(C, k + 0.3, 0.3, 1.4, 0, 7.6, 0.5); K.boite('ferNoir', k + 0.2, 0.07, 0.07, 0, 8.85, 1.15); for (const s of [-1, 1]) K.boite('ferNoir', 0.05, 0.05, 1, s * (k / 2 + 0.1), 8.85, 0.65); if (!loin) for (let i = 0; i <= 18; i++) K.boite('ferNoir', 0.03, 0.95, 0.03, -k / 2 - 0.1 + ((k + 0.2) * i) / 18, 7.9, 1.15);
    K.boite(C, k - 0.4, 2.3, 0.6, 0, 8.2, -0.2); outrepassee(K, 0, 8.3, 0.75, 1.9, 0.14, C, 0.2); for (const s of [-1, 1]) { K.k.cyl(0.36, 3.1, MAT.creme(), s * (k / 2 - 0.1), 9.6, -0.05, 'y', 0.36, 12); K.k.cyl(0.48, 0.3, MAT.creme(), s * (k / 2 - 0.1), 11.1, -0.05, 'y', 0.4, 12); }
    // Retour sur le quai : mêmes assises émaillées, sans fenêtre
    const T = pan(D, S0, S1); T.boite('soubassement', T.w, 1.15, 0.3, 0, 0, 0.05); raies(T, -T.w / 2, T.w / 2); T.boite(C, T.w + 0.2, 0.3, 0.4, 0, 7.6, 0.1); if (!loin) for (let i = 0; i < 9; i++) T.boite(C, 0.32, 0.4, 0.3, -T.w / 2 + 0.35 + i * 0.71, 7.95, 0.08);
    { const q = MAT.faience().clone(); q.map = q.map.clone(); q.map.needsUpdate = true; q.map.wrapS = q.map.wrapT = X.RepeatWrapping; q.map.repeat.set(4, 1.3); const a = T.k.plane(T.w - 0.4, 2.2, q, 0.1, 9.35, -0.5); a.rotation.x = -0.35; T.boite(C, T.w, 0.2, 0.5, 0, 10.35, -0.9); }
    // 2. Bains-douches, quai aux Bois : mur de brique à baies outrepassées, toit en appentis vers la cour
    const E1 = P(655920.2, 7104027.3), E2 = P(655926.4, 7104029.5), W = pan(D, S1, E1), h2 = 6.2, l2 = W.w;
    const quai = (E, l) => { E.mur(Q, [-l / 2, 0], [l / 2, 0], 0, h2); E.boite('soubassement', l, 1.25, 0.2, 0, 0, 0.03); E.boite(C, l, 0.5, 0.1, 0, 1.9, 0.02); E.boite(C, l, 0.3, 0.08, 0, 3.55, 0.02); E.boite(C, l, 0.7, 0.14, 0, h2 - 0.75, 0.03); E.boite(C, l + 0.1, 0.2, 0.45, 0, h2 - 0.05, 0.05); const n = Math.round(l / 2.55); for (let i = 0; i < n; i++) { const x = -l / 2 + ((i + 0.5) * l) / n; outrepassee(E, x, 2.45, 0.85, 2.35, 0.06, C, 0.26); if (!loin) { E.boite(C, 1.2, 0.18, 0.2, x, 2.3, 0.08); E.boite('ombre', 1, 0.45, 0.05, x, 0.45, 0.12); } } };
    quai(W, l2); const Y = pan(D, E1, E2); quai(Y, Y.w);
    const J = (p, q, dd) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; return [[p[0] + n[0] * dd, p[1] + n[1] * dd], [q[0] + n[0] * dd, q[1] + n[1] * dd]]; }, [a, b] = J(S1, E1, 6.2);
    D.pan([S1[0], h2, S1[1]], [E1[0], h2, E1[1]], [b[0], 5, b[1]], [a[0], 5, a[1]], 'zincFonce'); D.mur('briqueRose', b, a, 0, 5); D.face('zincFonce', [E1[0], h2, E1[1]], [E2[0], h2, E2[1]], [b[0] + 5, 5.4, b[1] - 1], [b[0], 5, b[1]]);
    // 3. Piscine : nef de brique, toit à longs pans et lanterneau
    const N = [P(655890.3, 7104052.4), P(655933.2, 7104064), P(655936.7, 7104050.9), P(655893.8, 7104039.3)], u = Math.atan2(-(N[1][1] - N[0][1]), N[1][0] - N[0][0]), M = D.sous(...milieu(N), u), L = 22.2, V = 6.8;
    for (const s of [-1, 1]) { M.mur(Q, s > 0 ? [-L, V] : [L, -V], s > 0 ? [L, V] : [-L, -V], 0, 6); M.pan([-s * L, 6, s * V], [s * L, 6, s * V], [s * L, 9, s * 1.7], [-s * L, 9, s * 1.7], 'zincFonce'); M.boite('creme', 2 * L, 0.18, 0.3, 0, 5.9, s * V); M.plaque(Q, [[-V, 0], [V, 0], [V, 6], [1.7, 9], [-1.7, 9], [-V, 6]], 0).applyMatrix4?.(new X.Matrix4().makeRotationY(PI / 2).setPosition(s * L, 0, 0)); if (!loin) for (let i = 0; i < 10; i++) { const E = M.sous(-s * L + s * (2.2 + i * 4.4), s * V, s > 0 ? 0 : PI); outrepassee(E, 0, 2.4, 1.1, 2.6, 0.03, C, 0.2); } M.mur('verriere', s > 0 ? [-L + 1, 1.7] : [L - 1, -1.7], s > 0 ? [L - 1, 1.7] : [-L + 1, -1.7], 9, 9.7); M.pan([-s * (L - 1), 9.7, s * 1.9], [s * (L - 1), 9.7, s * 1.9], [s * (L - 1), 10.4, 0], [-s * (L - 1), 10.4, 0], 'verriere'); }
    if (!loin) for (let i = 0; i <= 10; i++) M.boite('zincFonce', 0.12, 0.12, 3.6, -L + 1 + i * 4.24, 10, 0);
    // Mur de clôture côté cour des Prud'hommes
    D.mur(Q, E2, P(655921.7, 7104046.6), 0, 4.2); D.mur(Q, P(655921.7, 7104046.6), P(655938.8, 7104051.3), 0, 4);
    return O.fusion(D.fin());
  };
  Object.assign(MAT, { zincFonce: () => m('#63676c', { ...deux, roughness: 0.7, metalness: 0.2 }), briqueRose: MAT.briqueRose || (() => m('#9c5a45', { ...deux, roughness: 0.92, map: MAT.brique().map })) });

  // ————— Sous-préfecture —————
  MODELES['sous-prefecture'] = (loin) => {
    const D = new Dessin(), P = lieu(655900, 7104085), Q = 'briqueSoubise', S = 'pierreClaire';
    /** Mur de brique rayé de pierre, haut soubassement. */
    const mur = (E, h, pas = 0.95, y0 = 1.6) => { const w = E.w; E.mur(Q, [-w / 2, 0], [w / 2, 0], 0, h); E.boite('socle', w, y0, 0.2, 0, 0, 0.04); E.boite(S, w, 0.18, 0.3, 0, y0, 0.05); if (!loin) for (let y = y0 + pas; y < h - 0.6; y += pas) E.boite(S, w, 0.2, 0.07, 0, y, 0.02); E.boite(S, w + 0.2, 0.45, 0.35, 0, h - 0.45, 0.06); };
    /** Fenêtre cintrée des ailes : linteau de pierre à clé, grille de fer. */
    const baie = (E, x, y = 2.35, w = 1.1, h = 2) => { E.boite('verre', w, h, 0.05, x, y, 0.05); E.boite(S, w + 0.7, 0.32, 0.2, x, y + h - 0.02, 0.07); E.boite(S, 0.36, 0.5, 0.26, x, y + h + 0.05, 0.08); E.boite(S, w + 0.4, 0.18, 0.28, x, y - 0.18, 0.08); if (!loin) for (let k = 0; k < 6; k++) E.boite('ferNoir', 0.03, h, 0.03, x - w / 2 + 0.1 + (k * (w - 0.2)) / 5, y, 0.14); E.boite('ombre', 0.7, 0.4, 0.04, x, 0.6, 0.13); };
    const lucarne = (E, x, y, z, w = 1.1, h = 1.6) => { E.boite('blanc', w + 0.5, h + 0.2, 1.3, x, y, z - 0.6); E.boite('verre', w, h, 0.05, x, y + 0.1, z + 0.07); E.plaque('blanc', [[x - w / 2 - 0.45, y + h + 0.2], [x + w / 2 + 0.45, y + h + 0.2], [x, y + h + 0.95]], z + 0.12); for (const s of [-1, 1]) E.pan(s < 0 ? [x - w / 2 - 0.45, y + h + 0.2, z - 1.4] : [x + w / 2 + 0.45, y + h + 0.2, z + 0.12], s < 0 ? [x - w / 2 - 0.45, y + h + 0.2, z + 0.12] : [x + w / 2 + 0.45, y + h + 0.2, z - 1.4], [x, y + h + 0.95, s < 0 ? z + 0.12 : z - 1.4], [x, y + h + 0.95, s < 0 ? z - 1.4 : z + 0.12]); E.boite('blanc', 0.06, h, 0.06, x, y + 0.1, z + 0.1); };
    // Aile des bureaux, le long de la rue de l'Écluse de Bergues, puis petit corps bas contre les Bains
    const aile = [P(655874.4, 7104072.6), P(655876.8, 7104056.2), P(655880.8, 7104056.6), P(655882.5, 7104050.6), P(655890.1, 7104052.5), P(655888.1, 7104063.9), P(655889.3, 7104066), P(655881, 7104073.2)], HA = 5.6;
    aile.forEach((p, i) => { const E = pan(D, p, aile[(i + 1) % aile.length]); mur(E, HA); if (i === 0) for (let k = 0; k < 6; k++) baie(E, -E.w / 2 + ((k + 0.5) * E.w) / 6); if (i === 0) for (const k of [0.5, 2, 3.5, 5]) lucarne(E, -E.w / 2 + ((k + 0.25) * E.w) / 6, 6.2, -0.25); });
    mansarde(D, aile, HA, 8.7, 1.1);
    const bas = [P(655876.8, 7104056.2), P(655877.8, 7104049.3), P(655882.5, 7104050.6), P(655881, 7104056.5)]; bas.forEach((p, i) => { const E = pan(D, p, bas[(i + 1) % 4]); mur(E, 4.2); if (!i) { baie(E, -1.6, 1.9, 1, 1.7); baie(E, 1.6, 1.9, 1, 1.7); } }); mansarde(D, bas, 4.2, 5.6, 1.1);
    // Aile des communs, au nord, coin coupé vers le carrefour
    const nord = [P(655900.4, 7104105.3), P(655899.3, 7104103.3), P(655901.6, 7104094.3), P(655896, 7104092.6), P(655903, 7104087), P(655908.6, 7104090.1), P(655904.2, 7104106.2)];
    nord.forEach((p, i) => { const E = pan(D, p, nord[(i + 1) % nord.length]); mur(E, HA); if (i === 1) { baie(E, -2.4); baie(E, 1.6); lucarne(E, -0.4, 6.2, -0.25); } if (i === 0) baie(E, 0, 2.35, 0.9); }); mansarde(D, nord, HA, 8.6, 1.2);
    // Hôtel du sous-préfet : cinq travées, avant-corps de pierre, brisis d'ardoise
    const A = P(655891.6, 7104093.4), B = P(655879.3, 7104075.1), n = [0.829, 0.559], c = [[...A], [...B], [B[0] + n[0] * 14.2, B[1] + n[1] * 14.2], [A[0] + n[0] * 14.2, A[1] + n[1] * 14.2]], H = 10.9;
    c.forEach((p, i) => {
      const E = pan(D, p, c[(i + 1) % 4]), w = E.w; mur(E, H, 0.82, 1.3); E.boite(S, w + 0.4, 0.3, 0.7, 0, H - 0.1, 0.1); E.boite(S, w, 0.4, 0.2, 0, 5.75, 0.04);
      if (!loin) for (const s of [-1, 1]) for (let y = 1.4, k = 0; y < 10.2; y += 0.55, k++) E.boite(S, k % 2 ? 1 : 0.6, 0.46, 0.12, s * (w / 2 - (k % 2 ? 0.5 : 0.3)), y, 0.04);
      const ax = i % 2 ? [-3.6, 0, 3.6] : [-8.4, -4.9, 4.9, 8.4]; for (const x of ax) { fenetre(E, x, 2, 1.35, 2.9, { p: S, z: 0.05, loin, fronton: 1 }); fenetre(E, x, 6.7, 1.35, 2.7, { p: S, z: 0.05, loin, garde: 1, fronton: 1 }); if (!(i % 2) || !x) lucarne(E, x, 11.7, -0.2, 1, 1.5); }
      for (const s of [-1, 1]) { E.boite(S, 0.9, 0.5, 0.9, s * (w / 2 - 0.35), H + 0.2, -0.3); E.k.add(new X.SphereGeometry(0.42, 10, 8), MAT.pierreClaire(), s * (w / 2 - 0.35), H + 1.1, -0.3); E.k.add(new X.ConeGeometry(0.2, 0.6, 8), MAT.pierreClaire(), s * (w / 2 - 0.35), H + 1.7, -0.3); }
      if (i) return;
      // Avant-corps : porche à colonnes, balcon, fenêtre à fronton, grande lucarne sculptée datée 1897
      E.boite(S, 4.4, H, 0.5, 0, 0, 0.1); for (let k = 0; k < 5; k++) E.boite('socle', 3.8, 0.24, 2.6 - k * 0.32, 0, k * 0.24, 0.35 + (2.6 - k * 0.32) / 2);
      for (const s of [-1, 1]) for (const u of [1.35, 1.95]) { E.k.cyl(0.2, 3.4, MAT.pierreClaire(), s * u, 3, 1.45, 'y', 0.17, 12); E.boite(S, 0.5, 0.25, 0.5, s * u, 1.2, 1.45); E.boite(S, 0.5, 0.2, 0.5, s * u, 4.6, 1.45); }
      E.boite('porte', 1.9, 3.1, 0.08, 0, 1.2, 0.4); E.demi('verre', 0, 4.3, 0.95, 0.44); E.arc(S, 0, 4.3, 0.95, 1.3, 0.3, 0.34); E.boite(S, 4.8, 0.45, 2, 0, 4.8, 0.95); E.boite(S, 4.8, 0.14, 0.24, 0, 6.1, 1.85); for (let k = 0; k <= 14; k++) E.k.cyl(0.07, 0.85, MAT.pierreClaire(), -2.25 + k * 0.32, 5.68, 1.85, 'y', 0.05, 6);
      fenetre(E, 0, 5.8, 1.7, 3.1, { p: S, z: 0.4, loin, fronton: 2, e: 0.32 });
      E.boite(S, 3.2, 3.6, 1, 0, H, 0); E.boite('verre', 1.3, 2, 0.06, 0, H + 0.6, 0.52); E.boite(S, 3.6, 0.3, 1.2, 0, H + 3.1, 0.05); for (const s of [-1, 1]) { E.k.cyl(0.17, 2.4, MAT.pierreClaire(), s * 1.05, H + 1.7, 0.6, 'y', 0.17, 10); E.k.add(new X.TorusGeometry(0.45, 0.17, 8, 14), MAT.pierreClaire(), s * 1.85, H + 0.6, 0.1); }
      E.arc(S, 0, H + 3.35, 0.6, 1.35, 0.6, -0.2); disque(E, S, 0, H + 3.8, 0.3, 0.62); lettres(E, '1897', 1, 0.4, 0, H + 3.95, 0.42, '#5a4a38'); E.k.add(new X.ConeGeometry(0.22, 0.9, 8), MAT.pierreClaire(), 0, H + 5.1, 0);
      drapeau(E, -2.6, 5.8, 1.9, 3.4, FR); drapeau(E, 2.6, 5.8, 1.9, 3.4, EU);
    });
    mansarde(D, c, H + 0.1, 16.3, 1.9); for (const [x, y] of [[655889, 7104086], [655885.5, 7104080.8], [655896.5, 7104080], [655900, 7104085.4]]) { const p = P(x, y); D.boite(Q, 1.7, 2.6, 0.8, p[0], 15.6, p[1], 0.98); D.boite(S, 1.9, 0.2, 1, p[0], 18.1, p[1], 0.98); }
    // Annexe arrière en rez-de-chaussée et garage du jardin
    bloc(D, [P(655891.5, 7104067.4), P(655894.1, 7104071.3), P(655897.1, 7104069.3), P(655903.3, 7104078.7), P(655899, 7104081.5), P(655888, 7104066)], 0, 5, Q, 'zincClair');
    bloc(D, [P(655910.3, 7104082.4), P(655911.6, 7104077.2), P(655916.8, 7104078.5), P(655915.5, 7104083.7)], 0, 3.1, Q, 'zincClair');
    // Grille sur murets, piliers à boules
    const gr = [P(655899.2, 7104103), P(655892.2, 7104100.8), P(655886.8, 7104099.2), P(655880.4, 7104096.2), P(655876.1, 7104091.2), P(655874, 7104084.5), P(655874, 7104078.6), P(655874.4, 7104072.8)];
    for (let i = 0; i < gr.length; i++) { const p = gr[i], q = gr[i + 1]; if (i) { D.boite(Q, 0.85, 2.7, 0.85, p[0], 0, p[1], 0.3); D.boite(S, 1.05, 0.25, 1.05, p[0], 2.7, p[1], 0.3); D.k.add(new X.SphereGeometry(0.34, 10, 8), MAT.pierreClaire(), p[0], 3.25, p[1]); } if (!q) break; const E = pan(D, p, q), w = E.w, porte = i === 2 || i === 5; if (!porte) { E.boite('socle', w, 1, 0.4, 0, 0, 0); E.boite(S, w, 0.12, 0.5, 0, 1, 0); } const y0 = porte ? 0.1 : 1.1, y1 = porte ? 3.4 : 2.7; for (const y of [y0 + 0.1, y1 - 0.25]) E.boite('ferNoir', w - 0.7, 0.06, 0.05, 0, y, 0); const nb = Math.round(w / (loin ? 0.5 : 0.16)); for (let k = 0; k <= nb; k++) E.boite('ferNoir', 0.03, y1 - y0, 0.03, -w / 2 + 0.4 + ((w - 0.8) * k) / nb, y0, 0); }
    // Extension : panneaux rouges au-dessus d'un rez-de-chaussée vitré en retrait, angle de verre noir
    const e = [P(655908.8, 7104112.6), P(655907.5, 7104111.9), P(655908.1, 7104107.2), P(655904.3, 7104106.1), P(655906.9, 7104096.1), P(655946.1, 7104106.4), P(655943.1, 7104118.7)], HE = 12;
    bloc(D, [e[2], P(655907, 7104099.8), P(655946, 7104106.7), e[6], e[0], e[1]].map((p) => p), 3.4, HE, 'panneauRouge', 'zincFonce'); const re = [P(655909.2, 7104108.4), P(655910.6, 7104101.4), P(655945, 7104107.6), P(655942.4, 7104117.4), P(655909.5, 7104111.4)]; bloc(D, re, 0, 3.4, 'verreNoir', 'ferNoir');
    bloc(D, [P(655904.3, 7104106.1), P(655906.9, 7104096.1), P(655909.9, 7104096.9), P(655907.6, 7104107)], 0, 8.4, 'panneauRouge', 'zincFonce');
    const Fn = pan(D, e[6], e[0]); for (let k = 0; k <= 24 && !loin; k++) Fn.boite('#7d3527', 0.05, 8.5, 0.05, -Fn.w / 2 + (k * Fn.w) / 24, 3.45, 0.02); Fn.boite('verreNoir', 9, 1.3, 0.08, -6, 4.2, 0.03); Fn.boite('verreNoir', 3.4, 7.6, 0.08, -9.5, 4.2, 0.04); for (let k = 0; k < 9; k++) Fn.boite('ferNoir', 0.35, 3.4, 0.35, -Fn.w / 2 + 1 + k * 4.1, 0, -0.35); Fn.boite('ferNoir', Fn.w, 0.35, 0.3, 0, 3.2, 0.02);
    for (const [a, b] of [[P(655913.9, 7104113.7), P(655907, 7104112.2)], [P(655907, 7104112.2), P(655908.2, 7104107)]]) { const E = pan(D, a, b, 0.12), w = E.w; E.mur('verreNoir', [-w / 2, 0], [w / 2, 0], 0, HE + 0.3); for (let k = 0; k <= 4; k++) E.boite('ferNoir', 0.1, HE + 0.3, 0.14, -w / 2 + (k * w) / 4, 0, 0.03); for (const y of [0, 3.2, 5.4, 7.6, 9.8, 11.8]) E.boite('ferNoir', w, 0.16, 0.14, 0, y, 0.03); E.boite('ferNoir', w + 0.3, 0.5, 0.7, 0, HE, 0.1); }
    { const E = pan(D, P(655908.2, 7104107), P(655904.3, 7104106.1), 0.1); lettres(E, 'SOUS-PRÉFECTURE', 3.4, 0.42, 0, 3.7, 0.1, '#f0eee8'); E.boite('ferNoir', 3.8, 0.55, 0.12, 0, 3.42, 0.02); for (const y of [1.2, 5]) E.boite('verreNoir', 1.2, 1.9, 0.06, 0.6, y, 0.04); drapeau(E, -1.3, 4.6, 0.6, 2.4, FR); }
    if (!loin) { const E = pan(D, P(655910, 7104099.6), P(655946, 7104106.8), 0.05); for (const y of [4.3, 8]) for (let k = 0; k < 10; k++) E.boite('verreNoir', 1.9, 1.7, 0.08, -E.w / 2 + 2 + k * 3.6, y, 0.05); }
    return O.fusion(D.fin());
  };

  // ————— Palais de justice —————
  MODELES['palais-justice'] = (loin) => {
    const D = new Dessin(), P = lieu(656068, 7104136), M = 'enduitOcre', S = 'pierrePalais', SE = P(656096, 7104126.1), NE = P(656088.4, 7104157.1), NO = P(656039.6, 7104145.4), SO = P(656046.7, 7104114.3), H = 16.6;
    const N1 = [2.1, 2.3], N2 = [7.3, 3.1], N3 = [12.9, 2.4];
    const corps = (E, ax, { bas = 1, pil = 1, saut = [] } = {}) => {
      const w = E.w; E.mur(M, [-w / 2, 0], [w / 2, 0], 0, H); E.boite('socle', w + 0.1, 0.75, 0.24, 0, 0, 0.03);
      if (!loin) for (const y of [1.3, 1.95, 2.6, 3.25, 3.9, 4.55, 5.2]) E.boite('#b7a078', w, 0.05, 0.03, 0, y, 0.012);
      for (const [y, h, s] of [[5.9, 0.28, 0.4], [6.18, 0.24, 0.65], [11.3, 0.3, 0.4], [11.6, 0.26, 0.7], [H - 0.7, 0.4, 0.45], [H - 0.3, 0.34, 1.05]]) E.boite(S, w + s, h, s, 0, y, 0.02);
      for (const x of ax) { if (bas) fenetre(E, x, N1[0], 1.35, N1[1], { p: S, loin, z: 0.03 }); if (!loin && bas) E.boite('ombre', 1.2, 0.4, 0.06, x, 0.9, 0.05); fenetre(E, x, N2[0], 1.45, N2[1], { p: S, loin, z: 0.03, e: 0.28 }); fenetre(E, x, N3[0], 1.35, N3[1], { p: S, loin, z: 0.03 }); }
      if (pil) { const l = [...ax].sort((a, b) => a - b), t = [-w / 2 + 0.35, ...l.slice(1).map((x, i) => (x + l[i]) / 2).filter((x) => !saut.some(([a, b]) => x > a && x < b)), w / 2 - 0.35]; for (const x of t) { E.boite(S, 0.62, 4.85, 0.16, x, 6.42, 0.05); E.boite(S, 0.62, 3.95, 0.16, x, 11.86, 0.05); } }
    };
    // Façade principale, sur la place : trois travées, avant-corps, trois travées
    const F = pan(D, SE, NE); corps(F, [-14.2, -10.7, -7.2, 7.2, 10.7, 14.2], { saut: [[-6, 6]] });
    const z = 0.9, a = 5.5; F.boite(S, 2 * a, H, 1, 0, 0, z - 0.5); for (let k = 0; k < 9 && !loin; k++) F.boite('#cbbd98', 2 * a + 0.04, 0.05, 1.02, 0, 1.1 + k * 0.58, z - 0.5);
    for (const [y, h, s] of [[5.9, 0.3, 0.5], [6.2, 0.26, 0.9], [11.2, 0.4, 0.5], [11.6, 0.3, 0.9], [H - 0.75, 0.45, 0.5], [H - 0.3, 0.36, 1.2]]) for (const s2 of [-1, 1]) F.boite(S, 2.9, h, 1 + s, s2 * 4.15, y, z - 0.1);
    F.boite(S, 2 * a + 0.4, 0.4, 1.4, 0, H - 0.3, z - 0.3);
    for (const s of [-1, 1]) for (const u of [3.35, 4.75]) { F.k.cyl(0.36, 4.6, MAT.pierrePalais(), s * u, 8.8, z + 0.42, 'y', 0.31, 14); F.boite(S, 0.95, 0.35, 0.95, s * u, 6.42, z + 0.4); F.boite(S, 0.9, 0.3, 0.9, s * u, 10.95, z + 0.4); F.k.cyl(0.31, 3.3, MAT.pierrePalais(), s * u, 13.7, z + 0.38, 'y', 0.27, 14); F.boite(S, 0.85, 0.5, 0.85, s * u, 15.35, z + 0.38); }
    for (const s of [-1, 1]) { F.boite(S, 2.5, 1.5, 1.4, s * 4.1, H + 0.1, z - 0.2); F.boite(S, 2.8, 0.25, 1.7, s * 4.1, H + 1.5, z - 0.2); }
    // Porte de bronze, baie triple, grand arc, monogramme
    F.boite('ombre', 2.2, 4, 0.1, 0, 1.7, z + 0.02); for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) F.boite('verre', 0.4, 0.42, 0.05, -0.78 + i * 0.52, 1.85 + j * 0.55, z + 0.08); for (const s of [-1, 1]) F.boite(S, 0.55, 4.2, 0.3, s * 1.4, 1.6, z + 0.1); F.boite(S, 3.6, 0.4, 0.5, 0, 5.7, z + 0.15); F.boite(S, 4.2, 0.25, 0.8, 0, 6.05, z + 0.2);
    F.boite(S, 5.4, 0.2, 0.5, 0, 6.75, z + 0.12); for (const [x, w] of [[-1.95, 0.95], [0, 2.4], [1.95, 0.95]]) { F.boite('verre', w, 3.3, 0.06, x, 6.95, z + 0.03); if (!loin) { for (let k = 0; k <= Math.round(w / 0.6); k++) F.boite('blanc', 0.06, 3.3, 0.05, x - w / 2 + (k * w) / Math.round(w / 0.6), 6.95, z + 0.07); for (let k = 0; k <= 4; k++) F.boite('blanc', w, 0.06, 0.05, x, 6.95 + k * 0.81, z + 0.07); } }
    F.boite(S, 5.2, 0.95, 0.22, 0, 10.35, z + 0.08); lettres(F, 'RF', 0.7, 0.62, 0, 10.85, z + 0.21, '#6a5a3c'); F.boite(S, 5.6, 0.25, 0.4, 0, 11.35, z + 0.1);
    F.demi('ombre', 0, 11.65, 2.75, z + 0.01, 24); F.demi('verre', 0, 11.75, 2.3, z + 0.05, 24); F.arc(S, 0, 11.65, 2.35, 2.95, 0.3, z, 24); for (const x of [-1.1, 1.1]) F.boite(S, 0.3, 2.1, 0.2, x, 11.6, z + 0.06); if (!loin) for (const y of [12.4, 13.1]) F.boite('blanc', 3.8, 0.06, 0.05, 0, y, z + 0.09);
    // Thémis assise sous un couronnement cintré
    F.boite(S, 4.4, 2.6, 0.9, 0, H + 0.1, z - 0.5); F.demi(S, 0, H + 2.7, 1.75, z - 0.02, 20); F.k.cyl(1.75, 0.9, MAT.pierrePalais(), 0, H + 2.7, z - 0.5, 'z', 1.75, 24); F.arc(S, 0, H + 2.7, 1.55, 2, 0.45, z - 0.05, 20); for (const s of [-1, 1]) { F.boite(S, 0.5, 2.5, 0.35, s * 1.75, H + 0.15, z + 0.1); F.boite(S, 0.75, 0.25, 0.5, s * 1.75, H + 2.6, z + 0.12); }
    F.boite(S, 1.5, 0.8, 0.7, 0, H + 0.3, z + 0.2); figure(F, S, 0, H + 0.55, z + 0.25, 2.5, { mains: [[-0.32, 0.55, 0.12], [0.3, 0.8, 0.1]] }); F.k.bar([-0.8, H + 0.6, z + 0.6], [-0.8, H + 2.3, z + 0.6], 0.05, MAT.pierrePalais(), 6);
    lettres(F, 'PALAIS', 1.7, 0.42, -4.1, 4.8, z + 0.06, '#c79a35'); lettres(F, 'DE JUSTICE', 2.2, 0.42, -4.1, 4.15, z + 0.06, '#c79a35');
    // Perron, candélabres à cinq globes, haies
    for (let k = 0; k < 10; k++) F.boite('socle', 7.6, 0.17, 4.2 - k * 0.36, 0, k * 0.17, z + (4.2 - k * 0.36) / 2);
    for (const s of [-1, 1]) { F.boite('pierrePalais', 0.7, 1.4, 4, s * 4.2, 0, z + 2); const x = s * 4.2, y = 1.4, c = z + 3.4; F.k.cyl(0.1, 2.9, MAT.vertWallace(), x, y + 1.45, c, 'y', 0.06, 8); F.k.cyl(0.2, 0.5, MAT.vertWallace(), x, y + 0.25, c, 'y', 0.12, 8); F.k.add(new X.SphereGeometry(0.21, 12, 10), MAT.blanc(), x, y + 3.15, c); for (let k = 0; k < 4; k++) { const t = (k * PI) / 2, u = [x + Math.cos(t) * 0.55, y + 2.55, c + Math.sin(t) * 0.55]; F.k.bar([x, y + 2.3, c], [u[0], u[1] - 0.15, u[2]], 0.035, MAT.vertWallace(), 5); F.k.add(new X.SphereGeometry(0.19, 10, 8), MAT.blanc(), ...u); } F.boite('vegetal', 9.6, 1.1, 1.1, s * 10.2, 0, 1.5); }
    drapeau(F, -6.1, 0, 2.6, 7.2, FR);
    // Côté parvis : deux travées, quatre hautes baies cintrées, la baie triple de la salle d'audience, une travée
    const G = pan(D, SO, SE); corps(G, [-22.6, -18.2, 22], { saut: [[-17, 21]] });
    const petites = [-12.6, -7.2, -1.8, 3.6, 9.6, 13, 16.4]; for (const x of petites) { G.boite('verre', 1.3, 1.1, 0.05, x, 0.9, 0.06); fenetre(G, x, 3, 1.4, 1.9, { p: S, loin }); }
    for (const x of [-12.6, -7.2, -1.8, 3.6]) fenetre(G, x, 7.5, 2.2, 5.4, { p: S, loin, cintre: 1, e: 0.34, n: 5, z: 0.04 }); fenetre(G, 13, 7.5, 3, 5.1, { p: S, loin, cintre: 1, e: 0.36, n: 6, z: 0.05 }); for (const s of [-1, 1]) fenetre(G, 13 + s * 3.4, 7.5, 1, 5.2, { p: S, loin, n: 5 }); for (const x of [-15.4, -9.9, -4.5, 0.9, 7.1, 19]) { G.boite(S, 0.62, 4.85, 0.16, x, 6.42, 0.05); G.boite(S, 0.62, 3.95, 0.16, x, 11.86, 0.05); }
    // Façade ouest : arcade au rez-de-chaussée ; façade nord, régulière
    const W = pan(D, NO, SO), ax = [-13.6, -9.1, -4.5, 0, 4.5, 9.1, 13.6]; corps(W, ax, { bas: 0 }); for (const x of ax) fenetre(W, x, 1.1, 1.7, 2.6, { p: S, loin, cintre: 1, e: 0.3, n: 3 });
    const R = pan(D, NE, NO); corps(R, Array.from({ length: 11 }, (_, i) => -22 + i * 4.4));
    // Toits d'ardoise à croupes autour de la cour, zinc à l'intérieur
    const ex = [SO, SE, NE, NO], f = rentrer(ex, 6.4), q = rentrer(ex, 12.4); ex.forEach((p, i) => { const j = (i + 1) % 4; D.pan([p[0], H, p[1]], [ex[j][0], H, ex[j][1]], [f[j][0], 20.3, f[j][1]], [f[i][0], 20.3, f[i][1]]); D.pan([f[i][0], 20.3, f[i][1]], [f[j][0], 20.3, f[j][1]], [q[j][0], 17.4, q[j][1]], [q[i][0], 17.4, q[i][1]], 'zincClair'); D.mur(M, q[j], q[i], 7.5, 17.4); });
    // Salle des pas perdus, dans l'axe de l'entrée, et tourelle d'escalier de la cour
    { const E = D.sous(9.5, -1.4, 0.235); E.boite(M, 17, 17.4, 12.6, 0, 0, 0); for (const s of [-1, 1]) E.pan([-s * 8.6, 17.4, s * 6.4], [s * 8.6, 17.4, s * 6.4], [s * 8.6, 20, 0], [-s * 8.6, 20, 0]); E.boite(M, 0.2, 2.2, 6, -8.5, 17.4, 0); }
    const c = P(656054.2, 7104132.4); D.k.cyl(2.7, 19, MAT.enduitOcre(), c[0], 9.5, c[1], 'y', 2.7, 8); D.k.add(new X.ConeGeometry(3, 2, 8), MAT.ardoise(), c[0], 20, c[1]); D.boite('zincFonce', 20, 0.1, 8, -8.5, 7.5, 2, 0.235);
    for (const [x, y] of [[656049.5, 7104142.6], [656047, 7104136.8], [656055, 7104122.8], [656065, 7104128.6], [656075.4, 7104132], [656079.6, 7104133.2], [656077.4, 7104143.8], [656087.2, 7104151], [656091, 7104133.4], [656080.4, 7104152.4], [656054.4, 7104127.2]]) { const p = P(x, y); D.boite('briqueSoubise', 1.7, 2.4, 0.75, p[0], 19, p[1], 0.235); D.boite(S, 1.9, 0.18, 0.95, p[0], 21.4, p[1], 0.235); }
    return O.fusion(D.fin());
  };

  // ————— Immeuble commercial au coin de la place de la République et du boulevard Alexandre-III —————
  MODELES['immeuble-republique'] = (loin) => {
    const D = new Dessin(), P = lieu(656108, 7104302), Q = 'briqueSoubise', N = 'ferNoir', V = 'verreNoir', NE = P(656101.2, 7104323.6), NO = P(656082, 7104308.4), SO = P(656088.3, 7104281.5), H = 16.6;
    const corps = [NO, SO, P(656098.5, 7104284.6), P(656129.8, 7104299), P(656124.2, 7104307.4), P(656117.9, 7104304.9), NE];
    bloc(D, corps, 0, H, Q, 'zincFonce');
    const haut = [P(656085.6, 7104308.4), P(656089.4, 7104295), P(656128, 7104299), P(656124, 7104306.6), P(656117.4, 7104304), P(656101, 7104319.6)]; bloc(D, haut, H, 19.4, V, 'zincFonce'); if (!loin) haut.forEach((a, i) => { const E = pan(D, a, haut[(i + 1) % 6]); for (let k = 0; k <= Math.round(E.w / 1.6); k++) E.boite(N, 0.08, 2.8, 0.1, -E.w / 2 + (k * E.w) / Math.round(E.w / 1.6), H, 0.02); E.boite(N, E.w + 0.9, 0.3, 1.2, 0, 19.3, 0.2); });
    const face = (E, noms, loggia) => {
      const w = E.w; E.boite('noir', w, 4.3, 0.14, 0, 0, 0.02); const n = Math.round(w / 4.2); for (let k = 0; k < n; k++) { const x = -w / 2 + ((k + 0.5) * w) / n; E.boite('vitrage', w / n - 0.7, 3, 0.06, x, 0.25, 0.1); if (!loin) E.boite('blanc', 0.14, 3.1, 0.12, x - w / n / 2 + 0.2, 0.2, 0.12); }
      noms.forEach(([t, x, l, fond, enc]) => { E.boite(fond, l + 0.5, 0.75, 0.12, x * w, 3.4, 0.14); lettres(E, t, l, 0.5, x * w, 3.78, 0.22, enc); });
      E.boite('blanc', w + 1.6, 0.42, 3, 0, 4.35, 1.2); E.boite(V, w, 2.1, 0.1, 0, 4.85, 0.04); const c = Math.round(w / 1.3); if (!loin) for (let k = 0; k <= c; k++) E.boite(N, 0.09, 2.1, 0.14, -w / 2 + (k * w) / c, 4.85, 0.06); E.boite(N, w, 0.22, 0.25, 0, 6.95, 0.06);
      // Bandeaux vitrés du deuxième et du dernier étage, volets blancs à moitié baissés
      const ruban = (x0, x1, y, h) => { const l = x1 - x0, x = (x0 + x1) / 2, q = Math.max(2, Math.round(l / 1.5)); E.boite('pierreClaire', l + 0.5, h + 0.45, 0.2, x, y - 0.22, 0.03); E.boite(V, l, h, 0.1, x, y, 0.12); for (let k = 0; k <= q; k++) E.boite(N, 0.09, h, 0.12, x0 + (k * l) / q, y, 0.14); if (!loin) for (let k = 0; k < q; k++) if ((k * 7) % 3 === 1) E.boite('blanc', l / q - 0.14, h * 0.55, 0.03, x0 + ((k + 0.5) * l) / q, y + h * 0.44, 0.19); };
      ruban(-w * 0.12, w * 0.24, 9.9, 1.3); E.boite(N, w, 2.1, 0.12, 0, 13.35, 0.02); E.boite(V, w - 0.4, 1.6, 0.06, 0, 13.6, 0.07); if (!loin) for (let k = 0; k <= c; k++) E.boite(N, 0.1, 1.7, 0.16, -w / 2 + (k * w) / c, 13.55, 0.08); for (let k = 0; k < c; k++) if ((k * 5) % 4 === 1) E.boite('blanc', w / c - 0.16, 1.05, 0.04, -w / 2 + ((k + 0.5) * w) / c, 14.1, 0.12);
      E.boite(N, w + 0.3, 0.35, 0.4, 0, H - 0.1, 0.05);
      if (loggia) { const x = -w / 2 + 3.4; E.boite(N, 6, 9.6, 0.3, x, 7, 0.08); E.boite(V, 5.3, 9, 0.1, x, 7.3, 0.22); for (const y of [7.2, 10.3, 13.4]) { E.boite(N, 5.8, 0.4, 0.5, x, y, 0.25); if (y > 7.5) E.boite(N, 5.4, 0.06, 0.06, x, y + 1.35, 0.42); } if (!loin) for (let k = 0; k <= 4; k++) E.boite(N, 0.1, 9, 0.14, x - 2.65 + k * 1.325, 7.3, 0.28); }
    };
    face(pan(D, NE, NO), [['OKAÏDI', -0.3, 2.6, '#2c3f86', '#ffffff'], ['LABORATOIRE DE BIOLOGIE', 0.05, 6.4, '#23282c', '#ffffff'], ['NORMAL', 0.38, 2.6, '#23282c', '#8fe0c0']], 1);
    face(pan(D, NO, SO), [['NORMAL', -0.3, 3, '#23282c', '#8fe0c0']], 0);
    // Tour de logements au sud : pignon et flanc de brique, bandes de balcons clairs côté boulevard et côté place
    const t = [P(656089, 7104294.6), P(656091.6, 7104282.7), P(656122.5, 7104290.4), P(656121, 7104298.2)]; bloc(D, t, 0, 25.4, Q, 'zincFonce');
    for (const [a, b, y0] of [[t[1], t[2], H + 0.6 - 2.85 * 4], [t[3], t[0], H + 0.6]]) { const E = pan(D, a, b), w = E.w, n = 7; for (let y = y0; y < 24.5; y += 2.85) { for (let k = 0; k < n; k++) { const x = -w / 2 + ((k + 0.5) * w) / n; if (k % 3 === 1) { E.boite('ombre', w / n - 0.6, 2.2, 0.06, x, y, 0.04); E.boite('verre', 1.6, 2, 0.05, x, y, 0.08); E.boite('blanc', w / n - 0.3, 0.95, 1, x, y - 0.1, 0.5); } else { E.boite('blanc', 2, 1.6, 0.1, x, y + 0.35, 0.03); E.boite('verre', 1.7, 1.35, 0.06, x, y + 0.48, 0.08); } } } }
    { const E = pan(D, t[0], t[1]), w = E.w; for (let y = 1.2; y < 24.5; y += 2.95) { E.boite('blanc', w * 0.42, 2.95, 0.12, -w * 0.24, y, 0.02); E.boite(V, w * 0.36, 1.7, 0.08, -w * 0.24, y + 0.75, 0.1); if (y > 4) { E.boite('blanc', 1.7, 1.6, 0.1, w * 0.25, y + 0.7, 0.03); E.boite('verre', 1.4, 1.35, 0.06, w * 0.25, y + 0.82, 0.08); } } E.boite('zincClair', w + 0.4, 0.4, 0.5, 0, 25.2, 0); }
    return O.fusion(D.fin());
  };

  // ————— Monument aux Fusiliers marins, square Lucien-Duffuler —————
  STATUES['fusiliers-marins'] = () => {
    const D = new Dessin(), G = 'gresRose', K = 'gresSombre', L = 10.9;
    for (let k = 0; k < 3; k++) D.boite(k ? 'gresSombre' : 'briqueRose', 22.4 - k * 0.1, 0.15, 5.9 - k * 0.45, 0, k * 0.15, 2.5 - k * 0.22);
    for (const s of [-1, 1]) { D.boite(K, 7.5, 1.25, 1.35, s * 7.15, 0.4, 0); D.boite(G, 7.5, 2.75, 0.95, s * 7.15, 1.65, -0.1); D.boite(K, 7.5, 0.24, 1.2, s * 7.15, 1.55, 0); }
    D.boite(G, 6.8, 4.35, 1.5, 0, 0.4, 0); D.boite(K, 7.3, 0.6, 2, 0, 0.4, 0.05); D.boite(G, 5.2, 0.25, 1.4, 0, 4.75, 0); D.boite(G, 2.1, 0.5, 1.5, 0, 4.95, 0);
    lettres(D, 'AUX MARINS MORTS EN', 4.6, 0.36, 0, 4.25, 0.77, '#5d3529'); lettres(D, 'COMBATTANT À TERRE', 4.4, 0.36, 0, 3.8, 0.77, '#5d3529'); disque(D, K, 0.9, 1.9, 0.78, 0.3);
    lettres(D, 'STEENSTRAETE   HAILLES', 4.6, 0.2, -7.15, 1.66, 0.615, '#4f2c22'); lettres(D, 'DIXMUDE   MOULIN DE LAFFAUX', 5.4, 0.2, 7.15, 1.66, 0.615, '#4f2c22');
    // Fût de grès, Jeanne d'Arc dorée tenant l'épée devant elle
    D.k.add(prisme(0.86, 0.62, 8.6, 4), MAT.gresRose(), 0, 9.7, -0.05, 0, PI / 4); D.boite(K, 1.15, 0.2, 1.15, 0, 13.95, -0.05); figure(D, 'or', 0, 14.15, -0.05, 2.45, { mains: [[-0.05, 0.72, 0.13], [0.05, 0.72, 0.13]] }); D.boite('or', 0.07, 1.6, 0.05, 0, 14.25, 0.32); D.boite('or', 0.5, 0.07, 0.06, 0, 15.6, 0.32);
    // Frises : la Victoire ailée entraîne les fusiliers ; les canonniers à leur pièce
    const F = D.sous(0, 0.38); figure(F, G, -10, 1.8, 0, 2.35, { plat: 0.45, incl: 0.12, mains: [[-0.34, 0.9, 0.1], [0.34, 0.92, 0.1]] }); for (const s of [-1, 1]) F.plaque(G, [[-10 + s * 0.1, 3.5], [-10 + s * 0.9, 4.3], [-10 + s * 0.35, 3.2]], 0.1);
    for (let k = 0; k < 4; k++) { const E = figure(F, G, -8 + k * 1.22, 1.8, 0, 2.2, { robe: 0, plat: 0.5, bonnet: 1, incl: 0.08, mains: [[-0.12, 0.6, 0.16], [0.16, 0.62, 0.14]] }); E.k.bar([-0.35, 1.05, 0.35], [0.45, 2.1, 0.25], 0.05, MAT.gresRose(), 5); E.boite(G, 0.5, 0.5, 0.3, -0.25, 1.25, -0.1); }
    for (const [x, i, h] of [[4.4, 0.35, 2], [6.3, -0.3, 2.1], [7.9, 0.3, 2], [9.4, -0.25, 2.2], [10.3, 0.1, 2.1]]) figure(F, G, x, 1.8, 0, h, { robe: 0, plat: 0.5, bonnet: 1, incl: i, mains: [[-0.3, 0.5, 0.14], [0.32, 0.55, 0.14]] }); F.k.add(new X.TorusGeometry(0.55, 0.08, 8, 18), MAT.gresRose(), 5.4, 2.4, 0.15); F.k.bar([5.4, 2.5, 0.15], [3.7, 3, 0.2], 0.12, MAT.gresRose(), 8); F.k.bar([5.4, 2.4, 0.15], [7, 1.9, 0.15], 0.08, MAT.gresRose(), 6);
    // Table de marbre à la carte, mâts
    const T = D.sous(-6.4, 1.6, 0, 0.45); T.g.rotation.x = -0.5; T.boite('blanc', 2.4, 1.3, 0.12, 0, 0, 0); T.boite('ardoise', 1, 1.1, 0.02, 0.6, 0.1, 0.07);
    drapeau(D, -9.4, 0, 6.6, 9.4, FR); drapeau(D, 9.4, 0, 6.6, 9.4, ['#ffffff', '#23508f', '#ffffff']);
    for (const s of [-1, 1]) for (const z of [1.4, 3.2, 5]) { D.boite(G, 0.5, 0.75, 0.5, s * 11.2, 0, z); if (z < 5) D.k.bar([s * 11.2, 0.6, z], [s * 11.2, 0.6, z + 1.8], 0.03, MAT.ferNoir(), 5); }
    return O.fusion(D.fin());
  };

  // ————— Monument aux enfants de Dunkerque, place de la République —————
  STATUES['enfants-dunkerque'] = () => {
    const D = new Dessin(), S = MAT.soignies(), Z = MAT.bronze(), oc = (r0, r1, h, y) => D.k.add(prisme(r0, r1, h, 8), S, 0, y + h / 2, 0, 0, PI / 8);
    oc(2.45, 2.45, 0.35, 0); oc(2.1, 2.05, 0.4, 0.35); oc(1.95, 1.75, 0.5, 0.75); oc(1.55, 1.38, 2.75, 1.25); oc(1.45, 1.75, 0.25, 4); oc(1.75, 1.72, 0.32, 4.25); oc(1.6, 1.4, 0.25, 4.57);
    const z = 1.52; [['LA', 0.3, 0.2, 3.68], ['VILLE', 0.8, 0.24, 3.4], ['DE', 0.24, 0.14, 3.16], ['DUNKERQUE', 1.15, 0.24, 2.9], ['À SES', 0.42, 0.14, 2.66], ['ENFANTS', 0.95, 0.24, 2.4], ['MORTS', 0.55, 0.15, 2.14], ['POUR LA PATRIE', 1.05, 0.2, 1.88], ['1870-1871', 0.8, 0.2, 1.55]].forEach(([t, w, h, y]) => { const a = lettres(D, t, w, h, 0, y, z - (y - 1.25) * 0.06 - 0.06, '#33363a'); a.rotation.x = -0.055; });
    // Groupe de bronze : la Ville couronnée, le drapeau, le marin debout, le fantassin effondré
    const B = D.sous(0, 0, 0, 4.8); B.k.cyl(1.35, 0.3, Z, 0, 0.12, 0, 'y', 1.15, 9); for (const [x, y, w, r] of [[-0.7, 0.3, 0.3, 0.5], [0.6, 0.25, -0.2, 0.55], [0, 0.35, -0.5, 0.6]]) { const q = B.k.add(new X.SphereGeometry(r, 9, 7), Z, x, y, w); q.scale.y = 0.55; }
    figure(B, 'bronze', -0.05, 0.45, -0.15, 2.55, { bonnet: 1, mains: [[-0.42, 0.72, 0.12], [0.2, 0.62, 0.12]] }); for (let k = 0; k < 9; k++) B.k.add(new X.ConeGeometry(0.06, 0.24, 5), Z, -1.15 + Math.cos(k * 2.4) * 0.16, 2.3 + (k % 5) * 0.09, 0.15 + Math.sin(k * 2.4) * 0.16, 0, k); for (let k = 0; k < 6; k++) { const a = (k * PI) / 3; B.boite('bronze', 0.08, 0.14, 0.08, -0.05 + Math.cos(a) * 0.14, 2.95, -0.15 + Math.sin(a) * 0.14); }
    B.k.bar([0.35, 0.4, -0.1], [0.62, 3.3, -0.15], 0.04, Z, 6); B.k.add(new X.ConeGeometry(0.07, 0.28, 6), Z, 0.63, 3.42, -0.15); B.k.add(new X.CylinderGeometry(0.1, 0.34, 2.1, 9), Z, 0.42, 2.05, -0.12).rotation.z = -0.1;
    figure(B, 'bronze', 0.85, 0.35, 0.05, 2.15, { robe: 0, bonnet: 1, incl: 0.16, mains: [[-0.26, 0.78, 0.05], [0.16, 0.5, 0.05]] }); B.k.bar([1, 1.3, 0.2], [1.35, 0.45, 0.25], 0.03, Z, 5);
    { const E = B.sous(-0.75, 0.45, 0.4, 0.35); E.k.cyl(0.26, 0.8, Z, 0, 0.72, 0, 'y', 0.2, 9); E.g.children.at(-1).rotation.z = -0.35; E.k.add(new X.SphereGeometry(0.17, 10, 8), Z, 0.22, 1.24, 0.08); E.k.bar([-0.1, 0.35, 0], [0.45, 0.35, 0.4], 0.12, Z, 7); E.k.bar([0.45, 0.35, 0.4], [0.35, 0.02, 0.1], 0.1, Z, 7); E.k.bar([-0.1, 0.3, 0], [-0.65, 0.1, 0.1], 0.13, Z, 7); E.k.bar([0.15, 1, 0.1], [0.65, 0.55, 0.3], 0.06, Z, 6); } B.k.bar([-1.2, 0.25, 0.7], [0.9, 0.3, 0.85], 0.04, Z, 5);
    // Quatre bacs de pierre plantés de graminées et de fleurs
    for (const [x, w] of [[-3.7, 0.3], [3.7, 0.3]]) for (const s of [-1, 1]) { D.boite('ardoise', 3, 0.42, 2.6, x, 0, s * 2.1); D.boite('terreau', 2.75, 0.06, 2.35, x, 0.4, s * 2.1); for (let k = 0; k < 16; k++) { const u = x - 1.2 + (k % 4) * 0.8, v = s * 2.1 - 0.95 + Math.floor(k / 4) * 0.62, f = k % 3; if (f === 0) { for (let i = 0; i < 5; i++) D.k.bar([u, 0.4, v], [u + Math.cos(i * 1.26) * 0.4, 1.45, v + Math.sin(i * 1.26) * 0.4], 0.03, MAT.graminee(), 4); } else D.k.add(new X.SphereGeometry(0.3, 8, 6), matiere(f === 1 ? '#b3432f' : k % 2 ? '#c87ba0' : '#e9e2d6'), u, 0.55, v); } }
    return O.fusion(D.fin());
  };

  // ————— Fontaine Wallace, place du Palais de Justice —————
  STATUES['fontaine-wallace'] = () => {
    const D = new Dessin(), V = MAT.vertWallace(), oc = (r0, r1, h, y) => D.k.add(prisme(r0, r1, h, 8), V, 0, y + h / 2, 0, 0, PI / 8);
    D.boite('socle', 1.5, 0.16, 1.5, 0, 0, 0); oc(0.5, 0.48, 0.2, 0.16); oc(0.4, 0.3, 0.75, 0.36); oc(0.46, 0.5, 0.16, 1.1);
    for (let k = 0; k < 4; k++) { const a = (k * PI) / 2 + PI / 4; figure(D, 'vertWallace', Math.sin(a) * 0.32, 1.25, Math.cos(a) * 0.32, 0.92, { ry: a, mains: [[-0.1, 1.02, 0], [0.1, 1.02, 0]] }); }
    oc(0.44, 0.48, 0.12, 2.15); D.k.add(new X.SphereGeometry(0.42, 16, 8, 0, 2 * PI, 0, PI / 2), V, 0, 2.27, 0); D.k.add(new X.ConeGeometry(0.1, 0.4, 8), V, 0, 2.85, 0);
    return O.fusion(D.fin());
  };

  /** Massifs plantés à fleur de sol : un contour [x, z] par massif, bordure d'acier, terre, vivaces et arbustes. */
  STATUES.massif = (p) => {
    const D = new Dessin(), l = p.l || []; if (l.length < 3) return O.fusion(D.fin()); bloc(D, l, 0, 0.16, 'socle', 'terreau');
    const xs = l.map((q) => q[0]), zs = l.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), dans = (x, y) => { let k = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < ((l[j][0] - l[i][0]) * (y - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) k = !k; return k; };
    let n = 0; for (let x = x0 + 0.45; x < x1; x += 0.95) for (let z = z0 + 0.45; z < z1; z += 0.95) { n++; const u = x + Math.sin(n * 12.9) * 0.3, v = z + Math.cos(n * 7.7) * 0.3; if (!dans(u, v)) continue; const t = (n * 7) % 5, r = 0.3 + ((n * 13) % 7) * 0.035; if (t === 0) for (let i = 0; i < 4; i++) D.k.bar([u, 0.15, v], [u + Math.cos(i * 1.6) * 0.32, 1.05, v + Math.sin(i * 1.6) * 0.32], 0.025, MAT.graminee(), 4); else { const q = D.k.add(new X.SphereGeometry(r, 7, 5), t === 4 ? matiere('#8a9a55') : MAT.vegetal(), u, 0.15 + r * 0.6, v); q.scale.y = 0.85; } }
    return O.fusion(D.fin());
  };
})();
