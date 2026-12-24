/*
 * Lieux connus, dessinés d'après photos là où les données de l'IGN ne suffisent pas : l'hôtel de ville de Dunkerque, et les tribunes
 * en arc de cercle comme celles du stade Tribut. edifices.js (CONNUS) dit quels bâtiments sont concernés.
 */
window.Monuments3D = (() => {
  const X = THREE, O = Objets, OU = Ouvrages3D, { Kit, m, texture } = O, PI = Math.PI;
  const deux = { side: X.DoubleSide };
  const ardoise = () => texture('ardoise-monument', 256, 256, (g) => { g.fillStyle = '#d9dce0'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 16; y++) for (let x = -1; x < 16; x++) { const v = 196 + ((x * 37 + y * 91) % 48); g.fillStyle = `rgb(${v},${v + 2},${v + 6})`; g.fillRect(x * 16 + (y % 2) * 8, y * 16, 15, 14.6); } }, 1);
  const briques = () => texture('brique-monument', 512, 512, (g) => { g.fillStyle = '#cfc6ba'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 24; y++) for (let x = -1; x < 8; x++) { const v = 205 + Math.floor(50 * Math.abs((Math.sin((x & 7) * 127.1 + y * 311.7) * 43758.5) % 1)); g.fillStyle = `rgb(${v},${v - 6},${v - 10})`; g.fillRect(x * 64 + (y % 2) * 32 + 1.5, y * 21.33 + 1.5, 61, 18.4); } }, 1);
  const MAT = {
    brique: () => m('#944a37', { ...deux, roughness: 0.92, map: briques() }),
    pierre: () => m('#c9bc9f', { ...deux, roughness: 0.9 }),
    socle: () => m('#a9a59b', { ...deux, roughness: 0.92 }),
    ardoise: () => m('#4b5159', { ...deux, roughness: 0.6, map: ardoise() }),
    plomb: () => m('#3d434b', { ...deux, roughness: 0.55, metalness: 0.2 }),
    verre: () => m('#26323b', { ...deux, roughness: 0.12, metalness: 0.5, emi: '#ffd59a', emissiveIntensity: 0.85 }),
    ombre: () => m('#1b1a1c', { ...deux, roughness: 0.95 }),
    bronze: () => m('#4f6b61', { roughness: 0.55, metalness: 0.45 }),
    porte: () => m('#1f4a63', { roughness: 0.45, metalness: 0.2 }),
    blanc: () => m('#e4e5e1', { ...deux, roughness: 0.7 }),
    verriere: () => m('#a9bcc4', { ...deux, roughness: 0.2, metalness: 0.35, emi: '#ffe2b0', emissiveIntensity: 0.5 }),
    metal: () => m('#c9cdd0', { roughness: 0.4, metalness: 0.7 }),
  };

  /** Matière nommée, ou enduit de la couleur donnée. */
  const matiere = (n) => (MAT[n] ? MAT[n]() : m(n, { ...deux, roughness: 0.86 }));

  /** Dessin dans un repère local : x à droite, y en haut, z vers l'observateur. Les motifs gardent leur échelle, en mètres. */
  class Dessin {
    constructor(parent, x = 0, y = 0, z = 0, ry = 0) { this.g = new X.Group(); this.g.position.set(x, y, z); this.g.rotation.y = ry; parent?.g.add(this.g); this.k = new Kit(); this.k.g = this.g; this.f = {}; this.fils = []; parent?.fils.push(this); }
    sous(x, z, ry = 0, y = 0) { return new Dessin(this, x, y, z, ry); }
    face(mat, a, b, c, d, uv) { const e = mat === 'ardoise' ? 3.2 : 1.76; (this.f[mat] ||= new OU.Faces()).q(a, b, c, d, [1, 1, 1], uv?.map((q) => [q[0] / e, q[1] / e])); }
    /** Mur vertical entre deux points au sol [x, z], de y0 à y1 (y2 : hauteur au second point). */
    mur(mat, a, b, y0, y1, y2 = y1) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); this.face(mat, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y2, b[1]], [a[0], y1, a[1]], [[0, y0], [l, y0], [l, y2], [0, y1]]); }
    boite(mat, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) { return this.k.box(w, h, d, matiere(mat), x, y + h / 2, z, ry, rx, rz); }
    /** Pan de toit plan, quatre points dans l'ordre : bas gauche, bas droit, haut droit, haut gauche. */
    pan(a, b, c, d, mat = 'ardoise') { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), t = (Math.hypot(c[0] - d[0], c[2] - d[2]) - l) / 2; this.face(mat, a, b, c, d, [[0, 0], [l, 0], [l + t, h], [-t, h]]); }
    /** Contour plein dans le plan de façade, avec ses trous. */
    plaque(mat, pts, z, trous = []) { const s = new X.Shape(pts.map((p) => new X.Vector2(...p))); for (const t of trous) s.holes.push(new X.Path(t.map((p) => new X.Vector2(...p)))); const e = new X.ShapeGeometry(s), u = e.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 1.76, u.getY(i) / 1.76); return this.k.add(e, matiere(mat), 0, 0, z); }
    /** Arc de pierre en plein cintre, posé sur la façade. */
    arc(mat, x, y, r0, r1, d, z, n = 14) { const s = new X.Shape(); s.absarc(0, 0, r1, 0, PI); s.absarc(0, 0, r0, PI, 0, true); return this.k.add(new X.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: n }), matiere(mat), x, y, z); }
    demi(mat, x, y, r, z, n = 14) { return this.k.add(new X.CircleGeometry(r, n, 0, PI), matiere(mat), x, y, z); }
    fin() { for (const [n, f] of Object.entries(this.f)) { const e = f.mesh(matiere(n)); if (e) this.g.add(e); } this.fils.forEach((q) => q.fin()); return this.g; }
  }

  /** Toit à croupes : faîte dans le sens z, retrait r0 et r1 de ses bouts (0 : le toit s'arrête à la verticale, contre un pignon). */
  const croupes = (D, x0, x1, z0, z1, y0, y1, xf, r0, r1) => {
    const a = z0 - r0, b = z1 + r1; // z0 devant, z1 derrière
    D.pan([x0, y0, z1], [x0, y0, z0], [xf, y1, a], [xf, y1, b]);
    D.pan([x1, y0, z0], [x1, y0, z1], [xf, y1, b], [xf, y1, a]);
    if (r0) D.pan([x0, y0, z0], [x1, y0, z0], [xf, y1, a], [xf, y1, a]);
    if (r1) D.pan([x1, y0, z1], [x0, y0, z1], [xf, y1, b], [xf, y1, b]);
  };

  // ————— Hôtel de ville de Dunkerque (Louis Cordonnier, 1901) —————
  /** Contour au sol relevé par l'IGN, dans le repère de la façade : x vers le nord, z vers la place Charles-Valentin. */
  const CONTOUR = [[-28.4, -50.2], [-28.4, -38], [-28.2, 0], [-20, 0], [20, 0], [28.2, 0], [28.2, -19], [28, -61.6], [15.2, -61.5], [15.4, -24.9], [16.2, -24.9], [16.2, -20.4], [8.5, -20.5], [8.5, -23.9], [-8.6, -24], [-8.6, -20.4], [-16.2, -20.3], [-16.2, -25], [-16.7, -30.4], [-16.2, -30.5], [-16.2, -45.7], [8.4, -45.4], [8.5, -57.6], [-16.3, -58.2], [-28.4, -58.5]];
  const mairie = (loin) => {
    const D = new Dessin();
    /** Chaîne d'angle : pierres alternées, longues et courtes. */
    const chaine = (E, x, y0, y1, z, s) => { for (let y = y0, i = 0; y < y1 - 0.2; y += 0.62, i++) { const w = i % 2 ? 0.95 : 0.6; E.boite('pierre', w, 0.56, 0.16, x - (s * w) / 2, y, z); } };
    /** Deux petites baies jumelles en plein cintre. */
    const jumelles = (E, x, y, w, h, z = 0.02) => {
      for (const u of [-1, 1]) {
        const c = x + u * (w / 2 + 0.14);
        E.boite('verre', w, h - w / 2, 0.05, c, y, z);
        E.demi('verre', c, y + h - w / 2, w / 2, z + 0.03, 10);
        if (!loin) E.arc('pierre', c, y + h - w / 2, w / 2, w / 2 + 0.2, 0.14, z);
      }
      E.boite('pierre', 0.2, h - w / 2, 0.16, x, y, z + 0.04);
      E.boite('pierre', w * 2 + 0.9, 0.2, 0.3, x, y - 0.2, z + 0.08);
    };
    /** Grande baie à croisée de pierre. */
    const croisee = (E, x, y, w, h, n = 2, z = 0.06) => {
      E.boite('verre', w, h, 0.05, x, y, z);
      if (loin) return;
      for (let i = 0; i <= n + 1; i++) E.boite('pierre', 0.17, h, 0.2, x - w / 2 + (w * i) / (n + 1), y, z + 0.06);
      for (const v of [0, 0.62, 1]) E.boite('pierre', w + 0.17, 0.17, 0.2, x, y + h * v - 0.08, z + 0.06);
      for (let i = 0; i <= n; i++) for (const v of [0.2, 0.41, 0.81]) E.boite('plomb', w / (n + 1), 0.04, 0.03, x - w / 2 + (w * (i + 0.5)) / (n + 1), y + h * v, z + 0.05);
    };
    const statue = (E, x, y, z) => {
      E.boite('pierre', 0.75, 0.5, 0.6, x, y - 0.75, z); E.boite('pierre', 0.5, 0.4, 0.45, x, y - 1.15, z - 0.05);
      E.k.cyl(0.26, 1.35, MAT.pierre(), x, y + 0.42, z, 'y', 0.2, 8); E.k.cyl(0.2, 0.7, MAT.pierre(), x, y + 1.4, z, 'y', 0.26, 8); E.k.add(new X.SphereGeometry(0.15, 8, 6), MAT.pierre(), x, y + 1.92, z);
      E.boite('pierre', 0.8, 0.28, 0.65, x, y + 2.75, z); E.boite('pierre', 0.5, 0.7, 0.42, x, y + 3.03, z - 0.05); E.k.add(new X.ConeGeometry(0.26, 1, 4), MAT.pierre(), x, y + 4.2, z - 0.05);
    };
    const mat3 = (E, x, y, c, z = 0.4) => { // drapeau incliné
      E.k.bar([x, y, z], [x, y + 2.9, z + 1.9], 0.035, MAT.metal(), 5);
      c.forEach((q, i) => E.k.box(0.32, 1.25, 0.03, m(q, { side: X.DoubleSide }), x + 0.17 + i * 0.32, y + 1.95, z + 1.75, 0, -0.15));
    };
    const socle = (E, x0, x1, z = 0) => { // soubassement et bossages
      const w = x1 - x0, x = (x0 + x1) / 2;
      E.boite('socle', w, 0.9, 0.5, x, 0, z);
      for (let i = 0; i < 4; i++) E.boite('pierre', w, 0.44, 0.3, x, 0.95 + i * 0.62, z);
      E.boite('pierre', w, 0.3, 0.44, x, 3.4, z);
    };
    const bandeau = (E, x0, x1, z = 0) => { const w = x1 - x0, x = (x0 + x1) / 2; E.boite('pierre', w, 0.22, 0.24, x, 7, z); E.boite('pierre', w, 0.5, 0.55, x, 7.8, z); };

    // Corps de façade, de part et d'autre du beffroi
    for (const s of [-1, 1]) {
      const A = 4.6, B = 20, w = B - A, c = (s * (A + B)) / 2, x = (v) => s * v;
      D.mur('brique', [Math.min(x(A), x(B)), 0], [Math.max(x(A), x(B)), 0], 0, 17.4);
      socle(D, c - w / 2, c + w / 2); bandeau(D, c - w / 2, c + w / 2);
      const axes = [6.95, 10.45, 13.95, 17.45];
      for (const a of axes) { jumelles(D, x(a), 3.95, 0.78, 2.7); if (!loin) D.boite('verre', 1, 0.6, 0.06, x(a), 1.2, 0.17); croisee(D, x(a), 9.35, 2.55, 5.7, 1, 0.16); }
      D.boite('pierre', 14.4, 6.5, 0.12, x(12.2), 8.95, 0.03);
      for (const y of [8.75, 15.35]) D.boite('pierre', 14.8, 0.3, 0.34, x(12.2), y, 0.1);
      if (!loin) for (const a of [8.7, 12.2, 15.7]) statue(D, x(a), 10.6, 0.5);
      D.boite('pierre', w, 0.35, 0.3, c, 15.95, 0.1); D.boite('pierre', w, 0.8, 0.75, c, 16.6, 0.2); D.boite('pierre', w, 0.95, 0.35, c, 17.4, 0);
      if (!loin) for (let i = 0; i < 26; i++) D.boite('pierre', 0.22, 0.32, 0.3, x(A + 0.3 + (i * (w - 0.6)) / 25), 16.32, 0.35);
      // Toit d'ardoise, lucarnes à flèche et souche de cheminée
      D.pan([Math.min(x(A - 1), x(22)), 18, -0.3], [Math.max(x(A - 1), x(22)), 18, -0.3], [Math.max(x(A - 1), x(22)), 23, -6], [Math.min(x(A - 1), x(22)), 23, -6]);
      D.pan([Math.max(x(A - 1), x(22)), 16.6, -12], [Math.min(x(A - 1), x(22)), 16.6, -12], [Math.min(x(A - 1), x(22)), 23, -6], [Math.max(x(A - 1), x(22)), 23, -6]);
      D.boite('plomb', w + 1.5, 0.22, 0.3, c, 22.95, -6);
      for (const a of axes) { D.boite('plomb', 1.15, 1.6, 2, x(a), 18.6, -1.9); D.boite('verre', 0.72, 1.05, 0.06, x(a), 18.95, -0.88); if (!loin) { D.boite('pierre', 0.08, 1.05, 0.08, x(a), 18.95, -0.86); } const f = D.k.add(new X.ConeGeometry(1.05, 2.3, 4), MAT.plomb(), x(a), 21.35, -1.7); f.rotation.y = PI / 4; }
      D.boite('brique', 1.5, 3.8, 0.9, x(18.4), 21.3, -6); D.boite('pierre', 1.75, 0.35, 1.15, x(18.4), 25.1, -6); D.boite('brique', 1.4, 0.7, 0.8, x(18.4), 25.45, -6);
      if (!loin) { mat3(D, x(6.95), 8.6, ['#1d4f9c', '#1d4f9c', '#1d4f9c']); mat3(D, x(10.45), 8.6, ['#ffffff', '#23508f', '#ffffff']); mat3(D, x(13.95), 8.6, ['#1d3f94', '#ffffff', '#c4161c']); mat3(D, x(17.45), 8.6, ['#f0c419', '#1b1a1c', '#f0c419']); }

      // Pavillon d'angle : pignon à volutes, loggia
      const E = D.sous(x(24.1), 0.35), H = 4.1;
      const contour = [[-H, 0], [H, 0], [H, 17.7], [3.7, 18.5], [1.75, 22.4], [1.55, 23.2], [1.2, 23.4], [1.2, 25.3], [-1.2, 25.3], [-1.2, 23.4], [-1.55, 23.2], [-1.75, 22.4], [-3.7, 18.5], [-H, 17.7]];
      E.plaque('brique', contour, 0);
      for (const u of [-1, 1]) E.mur('brique', [u * H, 0], [u * H, -0.4], 0, 17.7);
      socle(E, -H, H); bandeau(E, -H, H);
      for (const u of [-1, 1]) {
        if (!loin) chaine(E, u * H, 4, 17.4, 0.04, u);
        const r = (a, b, e) => E.k.bar([u * a[0], a[1], -0.05], [u * b[0], b[1], -0.05], e, MAT.pierre(), 4);
        r([H + 0.05, 17.7], [3.65, 18.6], 0.26); r([3.7, 18.5], [1.7, 22.5], 0.24); r([1.62, 22.4], [1.2, 23.4], 0.22);
        E.k.cyl(0.24, 0.9, MAT.pierre(), u * (H - 0.1), 18.2, 0, 'y', 0.16, 8); E.k.add(new X.SphereGeometry(0.27, 8, 6), MAT.pierre(), u * (H - 0.1), 18.9, 0); E.k.add(new X.ConeGeometry(0.12, 0.9, 6), MAT.pierre(), u * (H - 0.1), 19.5, 0);
        if (!loin) { E.k.cyl(0.62, 0.1, MAT.pierre(), u * 2.1, 18.7, 0.05, 'z', 0.62, 4); E.k.add(new X.SphereGeometry(0.22, 8, 6), MAT.pierre(), u * 2.35, 21.9, 0); }
      }
      for (const [y, w2, d] of [[17.3, 8.4, 0.3], [19.1, 5.6, 0.12], [22.4, 3.3, 0.24], [25.2, 2.9, 0.6]]) E.boite('pierre', w2, 0.26, d, 0, y, 0.02);
      E.boite('pierre', 2.1, 1.1, 0.5, 0, 25.45, 0); const f = E.k.add(new X.ConeGeometry(1.35, 0.9, 4), MAT.pierre(), 0, 27, 0); f.rotation.y = PI / 4; f.scale.z = 0.5; E.k.add(new X.ConeGeometry(0.1, 1.1, 6), MAT.pierre(), 0, 27.9, 0);
      jumelles(E, 0, 19.6, 0.62, 1.9);
      // Loggia en encorbellement
      E.boite('verre', 1.7, 1.5, 0.06, 0, 4.7, 0.02); if (!loin) { for (const u of [-0.85, 0, 0.85]) E.boite('pierre', 0.16, 1.5, 0.14, u, 4.7, 0.06); E.boite('pierre', 2.1, 0.22, 0.24, 0, 6.2, 0.05); E.boite('pierre', 2.1, 0.22, 0.24, 0, 4.5, 0.05); }
      for (let i = 0; i < 4; i++) E.boite('pierre', 2.9 + i * 0.28, 0.32, 0.35 + i * 0.27, 0, 7 + i * 0.32, 0.1 + i * 0.12);
      E.boite('pierre', 4.1, 0.95, 0.24, 0, 8.3, 1.02); for (const u of [-1, 1]) E.boite('pierre', 0.24, 0.95, 1.1, u * 1.93, 8.3, 0.5);
      E.boite('ombre', 2.7, 3.2, 0.06, 0, 8.6, 0.06); E.demi('ombre', 0, 11.8, 1.35, 0.1);
      E.plaque('pierre', [[-2.05, 8.3], [2.05, 8.3], [2.05, 14], [-2.05, 14]], 1.02, [[[-1.25, 9.25], ...Array.from({ length: 11 }, (_, i) => [-1.25 * Math.cos((i * PI) / 10), 11.7 + 1.25 * Math.sin((i * PI) / 10)]), [1.25, 9.25]]]);
      for (const u of [-1, 1]) { E.mur('pierre', [u * 2.05, 1.02], [u * 2.05, 0], 11.6, 14); E.k.cyl(0.17, 3.2, MAT.pierre(), u * 1.55, 10.9, 1.15, 'y', 0.15, 8); E.k.add(new X.ConeGeometry(0.17, 1.3, 6), MAT.pierre(), u * 1.9, 15.3, 0.9); }
      E.boite('pierre', 4.5, 0.4, 1.5, 0, 14, 0.4); E.boite('pierre', 2.6, 0.9, 0.6, 0, 14.4, 0.5); const t = E.k.add(new X.ConeGeometry(1.5, 1, 4), MAT.pierre(), 0, 15.8, 0.5); t.rotation.y = PI / 4; t.scale.z = 0.5;
      if (!loin) mat3(E, 0.9, 9, s < 0 ? ['#ffffff', '#1b1a1c', '#ffffff'] : ['#1d3f94', '#1d3f94', '#1d3f94'], 1.1);
      // Toit du pavillon, derrière son pignon
      const xe = x(28.5), xi = x(16.5); croupes(D, Math.min(xe, xi), Math.max(xe, xi), -0.1, -25.6, 17.3, 26.6, x(23.4), 0, 6);
    }

    // Beffroi
    {
      const T = D.sous(0, -4.2), c = 4.6;
      const R = (f) => { for (let i = 0; i < 4; i++) f(T.sous(Math.sin((i * PI) / 2) * c, Math.cos((i * PI) / 2) * c, (i * PI) / 2), i); };
      R((E, i) => {
        E.mur('brique', [-c, 0], [c, 0], 0, 45);
        if (i % 2 === 0 || !loin) for (const u of [-1, 1]) chaine(E, u * c, i ? 18 : 8.4, 32.6, 0.03, u);
        for (const u of [-1.1, 1.1]) E.boite('ombre', 0.28, 1.5, 0.05, u, 26.6, 0.03);
        // Galerie d'arcades sur consoles, entre deux échauguettes de pierre
        E.boite('pierre', 7, 0.35, 0.3, 0, 32.4, 0.1);
        E.boite('ombre', 6.6, 5.4, 0.06, 0, 33.2, 0.05);
        for (let a = 0; a <= 7; a++) { const x = -3.29 + a * 0.94; E.boite('brique', 0.36, 5.2, 0.6, x, 33.4, 0.28); if (!loin) for (const y of [33.2, 35, 36.8]) E.boite('pierre', 0.42, 0.24, 0.66, x, y, 0.28); }
        for (let a = 0; a < 7; a++) E.arc('pierre', -2.82 + a * 0.94, 38.3, 0.29, 0.5, 0.6, 0, 8);
        E.boite('brique', 9.7, 6.2, 0.6, 0, 38.75, 0.25);
        for (const u of [-1, 1]) { // baies hautes, par trois
          E.boite('pierre', 3.1, 2.7, 0.14, u * 1.95, 40.9, 0.55); E.boite('verre', 2.5, 1.9, 0.06, u * 1.95, 41.3, 0.62);
          for (const v of [-0.42, 0.42]) E.boite('pierre', 0.18, 1.9, 0.12, u * 1.95 + v, 41.3, 0.66);
          E.boite('pierre', 3.4, 0.22, 0.36, u * 1.95, 40.75, 0.65);
        }
        E.boite('pierre', 0.7, 2.9, 0.3, 0, 40.8, 0.65);
        E.boite('pierre', 9.9, 0.3, 0.3, 0, 44.2, 0.55);
        for (let v = 0; v < 4; v++) E.boite('pierre', 9.8 + v * 0.42, 0.42, 0.5, 0, 44.8 + v * 0.42, 0.45 + v * 0.21);
        if (!loin) for (let a = 0; a < 11; a++) E.boite('pierre', 0.3, 0.45, 0.6, -4.2 + a * 0.84, 44.45, 0.75);
        // Acrotère à redents
        for (const [w, y, h] of [[9.6, 46.4, 1.1], [6.4, 47.5, 0.55], [3.4, 48.05, 0.6]]) { E.boite('brique', w, h, 0.45, 0, y, 0.35); E.boite('pierre', w + 0.1, 0.16, 0.55, 0, y + h, 0.35); }
        E.boite('pierre', 0.9, 2, 0.6, 0, 48.6, 0.4); E.k.add(new X.ConeGeometry(0.5, 1.5, 4), MAT.pierre(), 0, 51.3, 0.4);
      });
      for (const u of [-1, 1]) for (const v of [-1, 1]) {
        const x = u * 4.35, z = v * 4.35, K = T.k; // échauguettes de la galerie, puis tourelles du sommet
        K.cyl(0.35, 1.6, MAT.pierre(), x, 33.2, z, 'y', 1.05, 12); K.cyl(1.05, 4.4, MAT.pierre(), x, 36.2, z, 'y', 1.05, 12); K.cyl(1.2, 0.35, MAT.pierre(), x, 38.5, z, 'y', 1.2, 12);
        K.cyl(1.05, 5.2, MAT.brique(), x, 48.9, z, 'y', 1.05, 12); for (const y of [50.4, 51.6]) K.cyl(1.15, 0.28, MAT.pierre(), x, y, z, 'y', 1.15, 12); K.cyl(1.2, 0.9, MAT.pierre(), x, 51.05, z, 'y', 1.1, 12);
        K.cyl(1.35, 0.22, MAT.plomb(), x, 51.85, z, 'y', 1.35, 12); K.add(new X.ConeGeometry(1.05, 2.2, 12), MAT.plomb(), x, 53.05, z); K.cyl(0.05, 2, MAT.plomb(), x, 55, z, 'y', 0.05, 5);
      }
      T.k.box(9.4, 0.2, 9.4, MAT.plomb(), 0, 46.5, 0);
      // Chambre octogonale des cloches
      const oct = (r, y0, y1, mat, r1 = r) => { const e = T.k.add(new X.CylinderGeometry(r1, r, y1 - y0, 8), MAT[mat](), 0, (y0 + y1) / 2, 0); e.rotation.y = PI / 8; return e; }, ap = 3.45, co = ap / Math.cos(PI / 8);
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4, E = T.sous(Math.sin(a) * ap, Math.cos(a) * ap, a), l = ap * Math.tan(PI / 8);
        E.mur('brique', [-l, 0], [l, 0], 46.5, 58.3);
        for (const u of i % 2 ? [0] : [-0.62, 0.62]) { const w = i % 2 ? 0.9 : 0.85; E.boite('ombre', w, 2.7, 0.05, u, 50.4, 0.03); E.demi('ombre', u, 53.1, w / 2, 0.06, 10); if (!loin) { E.arc('pierre', u, 53.1, w / 2, w / 2 + 0.2, 0.12, 0); for (let v = 0; v < 5; v++) E.boite('pierre', w, 0.09, 0.14, u, 50.6 + v * 0.55, 0.05); } }
        E.boite('pierre', l * 2, 0.25, 0.3, 0, 52.7, 0.02); for (const [y, h, d] of [[54.7, 0.3, 0.4], [55, 0.5, 0.2], [55.5, 0.3, 0.45], [57.6, 0.3, 0.3]]) E.boite('pierre', l * 2 + d * 0.8, h, d, 0, y, 0.05);
        if (!loin) for (const u of [-0.95, -0.32, 0.32, 0.95]) { E.boite('pierre', 0.5, 0.85, 0.08, u, 56.35, 0.03); E.boite('ombre', 0.32, 0.6, 0.1, u, 56.5, 0.04); }
      }
      oct(co + 0.75, 57.9, 58.4, 'plomb', co + 0.85); oct(co + 0.85, 58.4, 59, 'plomb', co - 0.1); oct(co - 0.35, 59, 59.7, 'pierre', co - 0.7); oct(co - 0.35, 59.7, 60, 'plomb', co - 0.75);
      for (const [r, y0, y1, r1] of [[2.75, 60, 61.6, 2.05], [2.05, 61.6, 63.4, 1.5], [1.5, 63.4, 65.6, 1.12], [1.12, 65.6, 67.4, 1], [1.3, 67.4, 67.7, 1.3], [0.98, 67.7, 68.9, 0.95]]) oct(r, y0, y1, 'plomb', r1);
      for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2, K = T.k.add(new X.ConeGeometry(0.42, 2.4, 4), MAT.plomb(), Math.sin(a) * 2.9, 60.9, Math.cos(a) * 2.9); K.rotation.y = a; }
      for (let i = 0; i < 8; i++) { const a = PI / 8 + (i * PI) / 4; T.k.cyl(0.1, 1.5, MAT.brique(), Math.sin(a) * 0.86, 69.6, Math.cos(a) * 0.86, 'y', 0.1, 5); }
      T.k.cyl(0.45, 1.5, MAT.ombre(), 0, 69.6, 0, 'y', 0.45, 8); oct(1.25, 70.35, 70.65, 'plomb', 1.3); oct(1.05, 70.65, 73.1, 'plomb', 0.12);
      T.k.cyl(0.06, 2.4, MAT.plomb(), 0, 73.9, 0, 'y', 0.03, 6); T.k.add(new X.SphereGeometry(0.2, 8, 6), MAT.plomb(), 0, 73.2, 0); T.boite('bronze', 0.7, 0.26, 0.05, 0.35, 74.5, 0);

      // Pied du beffroi, sur la place : porte, balcon, grande baie et niche de Louis XIV
      const E = D.sous(0, 0.42), Z = 0.02;
      socle(E, -4.6, 4.6); bandeau(E, -4.6, 4.6);
      E.boite('pierre', 6.6, 7.9, 0.5, 0, 0, 0.12); E.boite('porte', 3.3, 4.2, 0.08, 0, 0.5, 0.4); E.demi('porte', 0, 4.7, 1.65, 0.45, 18); for (const r of [1.65, 2.1, 2.55]) E.arc(r === 2.1 ? 'socle' : 'pierre', 0, 4.7, r, r + 0.42, 0.24 + (r - 1.65) * 0.12, 0.36, 18);
      E.boite('ombre', 0.06, 5.6, 0.05, 0, 0.5, 0.48); E.boite('socle', 4.6, 0.2, 1.6, 0, 0, 1); E.boite('socle', 4, 0.2, 1, 0, 0.2, 0.7);
      for (const u of [-1, 1]) { E.boite('pierre', 0.7, 1.9, 1, u * 3.6, 6.1, 0.5); E.boite('pierre', 0.6, 6, 0.6, u * 3.6, 0.1, 0.35); }
      E.boite('pierre', 8.6, 0.35, 1.7, 0, 8, 0.7); E.boite('pierre', 8.6, 0.16, 0.22, 0, 9.1, 1.4); for (let a = 0; a < (loin ? 0 : 19); a++) E.k.cyl(0.09, 0.8, MAT.pierre(), -4 + a * 0.444, 8.72, 1.4, 'y', 0.09, 6); for (const u of [-1, 1]) { E.boite('pierre', 0.4, 1.05, 0.4, u * 4.1, 8.3, 1.4); E.boite('pierre', 0.2, 0.9, 1.3, u * 4.15, 8.3, 0.7); }
      E.boite('pierre', 5, 6.5, 0.12, 0, 9.1, Z); croisee(E, 0, 9.4, 4.1, 5.7, 2, 0.12);
      E.boite('pierre', 5, 1.9, 0.3, 0, 15.6, 0.05); if (!loin) for (const u of [-1.2, 0, 1.2]) E.k.add(new X.SphereGeometry(0.42, 8, 6), MAT.pierre(), u, 16.5, 0.22).scale.set(1, 1.2, 0.4);
      E.boite('pierre', 5.4, 0.3, 0.7, 0, 17.4, 0.25);
      E.boite('ombre', 5, 2.9, 0.05, 0, 17.7, 0.08); E.demi('ombre', 0, 20.6, 2.5, 0.12, 20); E.arc('pierre', 0, 20.6, 2.5, 3.1, 0.5, 0, 20); E.arc('plomb', 0, 20.6, 3.1, 3.35, 0.85, 0, 20); for (const u of [-1, 1]) E.boite('pierre', 0.6, 2.9, 0.5, u * 2.8, 17.7, 0.24);
      { const K = E.k, b = MAT.bronze(); // cheval et cavalier, vers la gauche
        E.boite('pierre', 3.2, 0.35, 0.6, 0, 17.7, 0.4); const c0 = K.cyl(0.42, 1.7, b, 0.1, 19.6, 0.5, 'x', 0.42, 10); c0.scale.z = 0.7; K.bar([-0.7, 19.7, 0.5], [-1.35, 20.7, 0.5], 0.24, b); K.bar([-1.3, 20.75, 0.5], [-1.85, 20.35, 0.5], 0.17, b);
        for (const [a, y, q] of [[-0.6, 18.05, -0.65], [-0.75, 18.9, -1.5], [0.8, 18.05, 0.9], [0.6, 18.05, 0.55]]) K.bar([a, 19.4, 0.5], [q, y, 0.5], 0.1, b); K.bar([0.95, 19.8, 0.5], [1.4, 18.8, 0.5], 0.1, b);
        K.cyl(0.26, 1.1, b, 0, 20.5, 0.5, 'y', 0.32, 8); K.add(new X.SphereGeometry(0.2, 8, 6), b, 0, 21.3, 0.5); K.box(0.7, 0.12, 0.5, b, 0, 21.45, 0.5); K.bar([0, 20.8, 0.55], [-0.7, 20.5, 0.6], 0.09, b); }
      if (!loin) mat3(E, 0, 9.2, ['#1d3f94', '#ffffff', '#c4161c'], 1.4);
    }

    // Reste du bâtiment : ailes sur les rues, cour, corps du fond plus bas
    CONTOUR.forEach((a, i) => {
      const b = CONTOUR[(i + 1) % CONTOUR.length];
      if (a[1] > -0.5 && b[1] > -0.5) return; // la façade est déjà faite
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), bas = a[1] < -45 && b[1] < -45 && a[0] > -16.8 && a[0] < 9 && b[0] < 9, h = bas ? 11.2 : 17;
      const E = D.sous(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
      E.mur('brique', [0, 0], [l, 0], 0, h);
      if (l < 3) return;
      // Le contour tourne dans le sens où le dehors est derrière la face : les baies débordent des deux côtés du mur
      const x = l / 2; E.boite('socle', l, 1.1, 0.36, x, 0, 0); E.boite('pierre', l, 0.4, 0.4, x, 7.6, 0); E.boite('pierre', l, 0.6, 0.8, x, h - 0.6, 0);
      const n = Math.floor(l / 3.4); if (l < 5) return;
      for (let j = 0; j < n; j++) { const c = (l * (j + 0.5)) / n; for (const [y, H, w] of bas ? [[2.6, 2.6, 1.4], [8.3, 1.7, 1.4]] : [[3, 2.9, 1.3], [9.2, 4.6, 1.5]]) { E.boite('pierre', w + 0.36, H + 0.36, 0.22, c, y - 0.18, 0); E.boite('verre', w, H, 0.3, c, y, 0); if (!loin) { E.boite('pierre', 0.09, H, 0.36, c, y, 0); E.boite('pierre', w, 0.09, 0.36, c, y + H * 0.62, 0); } } }
    });
    const plat = (x0, x1, z0, z1, y, mat) => D.face(mat, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
    plat(-16.6, 16.6, -11.8, -20.4, 16.7, 'blanc'); plat(-8.6, 8.5, -20.4, -24, 16.7, 'blanc'); plat(-28.3, -16.4, -24, -31, 16.2, 'blanc'); plat(15.3, 28.1, -24, -28, 16.2, 'blanc');
    croupes(D, -4.2, 4.2, -9.5, -21.5, 16.9, 19, 0, 3, 3); // verrière du hall, voir plus bas
    croupes(D, -28.7, -16, -29.5, -58.7, 17, 22, -22.4, 6, 6); croupes(D, 15, 28.4, -26.5, -61.8, 17, 21.6, 21.6, 6, 6); D.boite('plomb', 4, 0.2, 16, -22.4, 21.4, -44); D.boite('plomb', 4, 0.2, 21, 21.6, 21, -44);
    D.pan([-16.3, 11.3, -45.5], [8.5, 11.3, -45.4], [8.5, 12.6, -51.6], [-16.3, 12.6, -51.8]); D.pan([8.5, 11.3, -57.7], [-16.3, 11.3, -58.2], [-16.3, 12.6, -51.8], [8.5, 12.6, -51.6]);
    return O.fusion(D.fin());
  };

  // ————— Tribunes en arc autour d'un terrain —————
  const lames = () => texture('lames-stade', 128, 16, (g) => { g.clearRect(0, 0, 128, 16); for (let i = 0; i < 8; i++) { g.fillStyle = ['#a7a39a', '#b8b4ab', '#98948c'][i % 3]; g.fillRect(i * 16 + 4, 0, 8, 16); } }, 1);
  /**
   * Le contour de l'IGN entoure le terrain sans le couvrir : on tourne autour du centre, et chaque rayon dit où les gradins
   * commencent et finissent. b.nu : point du bord de terrain dont la tribune est à ciel ouvert.
   */
  const tribunes = (b, P) => {
    const t = b.terrain, c = Edifices.cadre(t), o = [c.x, c.y], N = 260, G = new Dessin(), siege = m('#1f4fae', { ...deux, roughness: 0.5 }), clair = m('#dfe4ea', { ...deux, roughness: 0.5 }), beton = m('#c0bdb4', { ...deux, roughness: 0.9 }), toit = m('#e9ebea', { ...deux, roughness: 0.55 }), acier = m('#2c3238', { ...deux, roughness: 0.5, metalness: 0.4 }), peau = m('#ffffff', { ...deux, roughness: 0.5, metalness: 0.35, map: lames(), alphaTest: 0.4 });
    const couper = (l, u, v) => { const r = []; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [x0, y0] = l[j], [x1, y1] = l[i], a = x1 - x0, d = y1 - y0, D = u * d - v * a; if (Math.abs(D) < 1e-9) continue; const s = ((x0 - o[0]) * d - (y0 - o[1]) * a) / D, k = ((x0 - o[0]) * v - (y0 - o[1]) * u) / D; if (s > 0 && k >= 0 && k <= 1) r.push([s, j]); } return r.sort((p, q) => p[0] - q[0]); };
    const bord = (p) => { let best = 0, e = 1e9; for (let i = 1; i < t.length; i++) { const d = Math.hypot((t[i][0] + t[i - 1][0]) / 2 - p[0], (t[i][1] + t[i - 1][1]) / 2 - p[1]); if (d < e) { e = d; best = i - 1; } } return best; }, nu = b.nu ? bord(b.nu) : -1;
    const R = Array.from({ length: N + 1 }, (_, i) => {
      const a = (i / N) * 2 * PI, u = Math.cos(a), v = Math.sin(a), h = couper(b.p[0], u, v), q = couper(t, u, v)[0];
      if (h.length < 2 || !q || h[h.length - 1][0] < q[0]) return null;
      const ouvert = q[1] === nu, i0 = h.find((e) => e[0] > q[0])?.[0], o1 = h[h.length - 1][0], r0 = ouvert ? q[0] + 3.5 : i0, r1 = ouvert ? r0 + (o1 - r0) * 0.62 : i0 + (o1 - i0) * 0.62;
      return { u, v, r0, r1, o: o1, ouvert, H: ouvert ? 5.2 : 6.4, T: ouvert ? 7.6 : 11.5 };
    });
    const F = new Map(), q4 = (mat, a, b2, c2, d, uv) => { if (!F.has(mat)) F.set(mat, new OU.Faces()); F.get(mat).q(a, b2, c2, d, [1, 1, 1], uv); }, at = (e, r, y) => P(o[0] + e.u * r, o[1] + e.v * r, y);
    let l = 0;
    for (let i = 1; i <= N; i++) {
      const A = R[i - 1], B = R[i];
      if (!A || !B) { // bout de tribune : mur de côté
        const e = A || B; if (!e) continue;
        q4(beton, at(e, e.r0, 0), at(e, e.r1, 0), at(e, e.r1, e.H), at(e, e.r0, 0.9)); q4(beton, at(e, e.r1, 0), at(e, e.o, 0), at(e, e.o, e.H), at(e, e.r1, e.H));
        continue;
      }
      const n = 13, y = (e, k) => 0.9 + ((e.H - 0.9) * k) / n, r = (e, k) => e.r0 + ((e.r1 - e.r0) * k) / n, escalier = i % 9 === 0;
      q4(beton, at(A, A.r0, 0), at(B, B.r0, 0), at(B, B.r0, 0.9), at(A, A.r0, 0.9));
      for (let k = 0; k < n; k++) {
        q4(beton, at(A, r(A, k), y(A, k)), at(B, r(B, k), y(B, k)), at(B, r(B, k), y(B, k + 1)), at(A, r(A, k), y(A, k + 1))); // contremarche
        q4(beton, at(A, r(A, k), y(A, k + 1)), at(B, r(B, k), y(B, k + 1)), at(B, r(B, k + 1), y(B, k + 1)), at(A, r(A, k + 1), y(A, k + 1)));
        if (escalier) continue;
        const s = A.ouvert || (i * 7 + k * 3) % 11 > 2 ? siege : clair, z = (e) => r(e, k) + (r(e, k + 1) - r(e, k)) * 0.45, f = (e) => r(e, k) + (r(e, k + 1) - r(e, k)) * 0.85;
        q4(s, at(A, z(A), y(A, k + 1) + 0.4), at(B, z(B), y(B, k + 1) + 0.4), at(B, f(B), y(B, k + 1) + 0.42), at(A, f(A), y(A, k + 1) + 0.42)); q4(s, at(A, f(A), y(A, k + 1) + 0.42), at(B, f(B), y(B, k + 1) + 0.42), at(B, f(B), y(B, k + 1) + 0.8), at(A, f(A), y(A, k + 1) + 0.8));
      }
      // Coursive haute, garde-corps, rez-de-chaussée et enveloppe de lames
      const L = Math.hypot(B.u * B.o - A.u * A.o, B.v * B.o - A.v * A.o);
      q4(beton, at(A, A.r1, A.H), at(B, B.r1, B.H), at(B, B.o, B.H), at(A, A.o, A.H));
      q4(beton, at(A, A.o - 1.2, 0), at(B, B.o - 1.2, 0), at(B, B.o - 1.2, B.H), at(A, A.o - 1.2, A.H));
      q4(siege, at(A, A.o - 1.15, 0.5), at(B, B.o - 1.15, 0.5), at(B, B.o - 1.15, 2.5), at(A, A.o - 1.15, 2.5));
      q4(peau, at(A, A.o + 0.4, 3.1), at(B, B.o + 0.4, 3.1), at(B, B.o + 0.4, B.T), at(A, A.o + 0.4, A.T), [[l / 2.4, 0], [(l + L) / 2.4, 0], [(l + L) / 2.4, 1], [l / 2.4, 1]]);
      l += L;
      if (!A.ouvert && !B.ouvert) {
        const av = (e) => e.r0 + 1.5, H = (e) => e.T + 1.1;
        q4(toit, at(A, av(A), H(A)), at(B, av(B), H(B)), at(B, B.o - 0.3, B.T + 0.2), at(A, A.o - 0.3, A.T + 0.2));
        q4(acier, at(A, av(A), H(A) - 0.75), at(B, av(B), H(B) - 0.75), at(B, B.o - 0.6, B.T - 0.3), at(A, A.o - 0.6, A.T - 0.3)); q4(acier, at(A, av(A), H(A) - 0.75), at(B, av(B), H(B) - 0.75), at(B, av(B), H(B)), at(A, av(A), H(A)));
        if (i % 6 === 0) { G.k.bar(at(A, A.r1 + 0.6, A.H), at(A, A.r1 + 0.6, A.T + 0.2), 0.14, acier, 6); G.k.bar(at(A, A.o - 1.4, A.H), at(A, A.o - 1.4, A.T), 0.14, acier, 6); }
      }
    }
    const g = G.fin(); for (const [mat, f] of F) { const e = f.mesh(mat); if (e) g.add(e); }
    return O.fusion(g);
  };

  // ————— Autres lieux connus de Dunkerque —————
  Object.assign(MAT, {
    briqueRose: () => m('#93604a', { ...deux, roughness: 0.92, map: briques() }),
    briqueJaune: () => m('#a89a80', { ...deux, roughness: 0.92, map: briques() }),
    pierreRose: () => m('#b7a288', { ...deux, roughness: 0.9 }),
    tuile: () => m('#8a3b30', { ...deux, roughness: 0.75, map: ardoise() }),
    vitrage: () => m('#4d6873', { ...deux, roughness: 0.08, metalness: 0.65, emi: '#ffe2b0', emissiveIntensity: 0.6 }),
    fume: () => m('#6b4a30', { ...deux, roughness: 0.12, metalness: 0.6, emi: '#ffcf8a', emissiveIntensity: 0.6 }),
    noir: () => m('#24272a', { ...deux, roughness: 0.55, metalness: 0.3 }),
    inox: () => m('#a9adac', { ...deux, roughness: 0.38, metalness: 0.55 }),
    beton: () => m('#aa9f8d', { ...deux, roughness: 0.92 }),
    rouge: () => m('#c4201c', { ...deux, roughness: 0.55 }),
    granit: () => m('#b89684', { roughness: 0.8 }),
    bronzeNoir: () => m('#2f2b25', { roughness: 0.45, metalness: 0.55 }),
    herbe: () => m('#4c7a35', { roughness: 1 }),
  });
  /** Volume à parois droites sur un contour [x, z], couvert à y1. */
  const bloc = (D, pts, y0, y1, mat, toit = 'blanc') => {
    pts.forEach((a, i) => D.mur(mat, a, pts[(i + 1) % pts.length], y0, y1));
    const s = new X.Shape(pts.map((p) => new X.Vector2(p[0], -p[1])));
    D.k.add(new X.ShapeGeometry(s), matiere(toit), 0, y1, 0, -PI / 2);
  };
  /** Façade vitrée entre deux points : montants tous les p mètres et traverses. */
  const rideau = (D, a, b, y0, y1, p, n, loin, verre = 'vitrage', bois = 'inox') => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), E = D.sous(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
    E.mur(verre, [0, 0], [l, 0], y0, y1);
    const k = loin ? 3 : 1, N = Math.max(1, Math.round(l / p / k));
    for (let i = 0; i <= N; i++) E.boite(bois, 0.09, y1 - y0, 0.18, (l * i) / N, y0, 0);
    for (let i = 0; i <= n; i++) E.boite(bois, l, 0.1, 0.18, l / 2, y0 + ((y1 - y0) * i) / n - 0.05, 0);
    return E;
  };
  const drapeau = (D, x, y, z, h, c) => { D.k.cyl(0.05, h, MAT.metal(), x, y + h / 2, z, 'y', 0.04, 6); c.forEach((q, i) => D.k.box(0.45, 0.95, 0.03, m(q, { side: X.DoubleSide }), x + 0.28 + i * 0.45, y + h - 0.6, z)); };
  const FR = ['#1d3f94', '#ffffff', '#c4161c'], EU = ['#1d3f94', '#1d3f94', '#1d3f94'], DK = ['#ffffff', '#23508f', '#ffffff'];

  /**
   * Pignons de la Communauté urbaine : l'arrière, face au pont, et l'entrée, face au quai des Hollandais (entree). D'après une photo de
   * Pierre André (Wikimedia Commons, 2020, CC BY-SA 4.0), une photo de rue de Panoramax (2015) et le LiDAR HD pour les escaliers.
   * x vers la droite de qui regarde le pignon, z vers lui ; zéro au niveau du quai bas, la rue est à 1,8 m.
   */
  const pignonCud = (E, W, loin, entree) => {
    const r = 3.4, P = 'pierreRose', seg = (x0, x1, y, f, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 2 - 1; return [x0 + ((x1 - x0) * i) / n, y + f * (1 - t * t)]; });
    const cintre = Array.from({ length: 13 }, (_, i) => [r * Math.cos((i * PI) / 12), 28.7 + r * Math.sin((i * PI) / 12)]);
    E.plaque('briqueRose', [[-W, 0], [W, 0], [W, 14], [14.2, 14], [14.2, 17.5], [8.5, 28.7], ...cintre, [-8.5, 28.7], [-14.2, 17.5], [-14.2, 14], [-W, 14]], 0.05);
    for (const [y, w] of [[13.5, 30.4], [17.4, 28.4], [21.2, 24.6], [25, 20.8], [28.4, 17.4]]) E.boite(P, w, 0.4, 0.3, 0, y, 0.1);
    /** Baie ouverte : fond noir, un peu de vitrage au loin, dessus en arc s'il y a lieu. */
    const baie = (x, y, w, h, f = 0, z = 0.2) => { E.plaque('ombre', [[x - w / 2, y], [x + w / 2, y], ...(f ? seg(x + w / 2, x - w / 2, y + h, f) : [[x + w / 2, y + h], [x - w / 2, y + h]])], z); if (!loin) { E.boite('verre', w * 0.24, h * 0.86, 0.04, x + w * 0.16, y + h * 0.06, z + 0.02); E.boite(P, 0.05, h * 0.86, 0.05, x + w * 0.16, y + h * 0.06, z + 0.03); } };
    for (const u of [-1, 1]) {
      E.k.bar([u * 14.3, 17.5, 0.1], [u * 8.5, 28.7, 0.1], 0.3, MAT.pierreRose(), 4);
      E.k.bar([u * 14.3, 14, 0.1], [u * 14.3, 17.5, 0.1], 0.3, MAT.pierreRose(), 4);
      for (const [x, w] of [[14.55, 0.5], [13.75, 0.22]]) E.boite(P, w, 13.5, 0.4, u * x, 0, 0.1);
      // Une seule colonne de larges baies par côté, sous linteau et arc surbaissé
      for (let j = 0; j < 4; j++) {
        const y = 0.3 + j * 3.35, x = u * 10.1;
        if (entree && !j) continue;
        if (entree && j === 1) baie(x, 2.4, 4.1, 3.6); else baie(x, y, 4.1, 2.35);
        E.plaque('ombre', [[x - 1.75, y + 2.52], [x + 1.75, y + 2.52], ...seg(x + 1.75, x - 1.75, y + 2.52, 0.42)], 0.09);
        E.boite(P, 4.5, 0.2, 0.3, x, y + 2.35, 0.12); const bas = entree && j === 1 ? 2.4 : y; if (bas === y) E.boite(P, 4.5, 0.14, 0.34, x, y - 0.14, 0.12);
        for (const v of [-2.15, 2.15]) E.boite(P, 0.2, y + 2.9 - bas, 0.34, x + v, bas - 0.05, 0.12);
      }
    }
    // Portail de pierre : trois hautes arcades, celle du milieu plus large, puis petites ouvertures et baies
    E.boite(P, 12.4, 13.6, 0.24, 0, 0, 0.12);
    for (const u of [-6.1, -2.35, 2.35, 6.1]) E.boite(P, 0.75, u % 6.1 ? 8.6 : 13.6, 0.7, u, 0, 0.25);
    baie(0, 0, 3.7, 6.9, 0.75, 0.27);
    for (const u of [-1, 1]) {
      const x = u * 4.2;
      baie(x, 0, 2.7, 6.9, 0.35, 0.27); baie(x - 0.72, 7.75, 1.2, 0.85, 0, 0.27); baie(x + 0.72, 7.75, 1.2, 0.85, 0, 0.27); baie(x, 9.05, 2.7, 3.1, 0, 0.27); baie(u * 1.3, 8.7, 0.8, 1.25, 0, 0.27);
      if (!loin) for (let i = 0; i < 4; i++) E.boite('briqueRose', 0.42, 0.62, 0.05, x - 1.05 + i * 0.7, 12.55, 0.27);
      E.boite(P, 3, 0.22, 0.16, x, 8.72, 0.3);
    }
    const trait = (pts, e, z) => pts.slice(1).forEach((q, i) => E.k.bar([...pts[i], z], [...q, z], e, MAT.pierreRose(), 4));
    trait(seg(-2, 2, 7.1, 0.85), 0.16, 0.4);
    // Grand arc surbaissé : verrière au ras de la corniche, bandeau de brique, archivolte, deux vitrages d'écoinçon
    E.plaque(P, [[-5, 13.9], [5, 13.9], [5, 18.9], [1.5, 18.9], [1.5, 19.6], [-1.5, 19.6], [-1.5, 18.9], [-5, 18.9]], 0.16);
    for (const u of [-1, 1]) { E.plaque('verriere', [[u * 1.6, 16.95], [u * 4.6, 15.6], [u * 4.6, 18], [u * 1.6, 18]], 0.2); if (!loin) { for (let i = 1; i < 5; i++) E.boite('ombre', 0.06, 1.1 + i * 0.27, 0.05, u * (1.6 + i * 0.6), 16.95 - i * 0.27, 0.22); E.boite('ombre', 3, 0.06, 0.05, u * 3.1, 17.4, 0.22); } }
    E.plaque('briqueRose', [[-4.9, 14], [4.9, 14], ...seg(4.9, -4.9, 14, 2.75, 18)], 0.22);
    E.plaque('verriere', [[-4, 14], [4, 14], ...seg(4, -4, 14, 1.95, 18)], 0.27);
    trait(seg(-4.9, 4.9, 14, 2.75, 16), 0.16, 0.28); trait(seg(-4, 4, 14, 1.95, 16), 0.14, 0.32);
    if (!loin) for (let i = -6; i <= 6; i++) { const h = 1.95 * (1 - ((i * 0.6) / 4) ** 2); E.boite('ombre', 0.06, h, 0.05, i * 0.6, 14, 0.29); }
    E.boite('verriere', 1.1, 3.9, 0.1, 0, 10.1, 0.27); if (!loin) for (let y = 10.9; y < 14; y += 0.8) E.boite('ombre', 1.1, 0.06, 0.05, 0, y, 0.33);
    for (const u of [-0.66, 0.66]) E.boite(P, 0.2, 3.5, 0.2, u, 10.1, 0.25);
    // Fente vitrée jusqu'au faîte
    E.arc(P, 0, 28.7, r - 0.1, r + 0.35, 0.4, 0, 14); E.demi('verriere', 0, 28.7, r - 0.1, 0.12, 14);
    E.boite('verriere', 1.5, 9.3, 0.1, 0, 19.5, 0.12); for (const u of [-0.88, 0.88]) E.boite(P, 0.26, 9.3, 0.25, u, 19.5, 0.12);
    if (!loin) { for (let y = 20.3; y < 28.7; y += 0.85) E.boite('ombre', 1.5, 0.06, 0.1, 0, y, 0.14); E.boite('ombre', 0.06, 12, 0.1, 0, 19.5, 0.14); for (const u of [-2.2, -1.1, 1.1, 2.2]) E.boite('ombre', 0.06, Math.sqrt(r * r - u * u) - 0.15, 0.1, u, 28.7, 0.12); E.boite('ombre', 5.6, 0.06, 0.1, 0, 30.2, 0.12); }

    /** Balustrade de pierre le long d'une ligne brisée : limon, main courante, balustres serrés, dés aux changements de pente. */
    const balustrade = (pts, z, K = E) => {
      pts.forEach(([x, y], i) => {
        K.boite(P, 0.34, 1.12, 0.34, x, y - 0.02, z);
        if (!i) return;
        const [a, b] = pts[i - 1], d = x - a, n = Math.max(1, Math.round(Math.abs(d) / 0.3));
        K.k.bar([a, b - 0.02, z], [x, y - 0.02, z], 0.24, MAT.pierreRose(), 4); K.k.bar([a, b + 0.98, z], [x, y + 0.98, z], 0.13, MAT.pierreRose(), 4);
        if (!loin) for (let k = 1; k < n; k++) K.boite(P, 0.13, 0.86, 0.13, a + (d * k) / n, b + ((y - b) * k) / n + 0.08, z);
      });
    };
    if (entree) {
      const T = 3.6, R = 1.8, c = -1, l = 4.4, n = 11, z0 = 2.5, g = 0.31;
      lettres(E, 'COMMUNAUTÉ', 4.5, 0.85, -2.65, 18.42, 0.24, '#8f7c63'); lettres(E, 'URBAINE', 3.3, 0.85, 2.75, 18.42, 0.24, '#8f7c63');
      // Perron : palier devant les arcades, volée droite entre deux parapets pleins, garde-corps devant l'arcade de droite
      E.boite('socle', l, T - R + 0.6, z0, c, R - 0.6, z0 / 2); E.boite('socle', 4.9, T - R + 0.6, 0.9, 3.4, R - 0.6, 0.45);
      for (let k = 0; k < n; k++) { const y = T - ((T - R) * (k + 1)) / (n + 1); E.boite('socle', l, y - R + 0.6, g + 0.02, c, R - 0.6, z0 + g * (k + 0.5)); if (!loin) E.boite(P, l, 0.04, 0.05, c, y - 0.03, z0 + g * (k + 0.98)); }
      for (const u of [-1, 1]) { const x = c + u * (l / 2 + 0.16), z1 = z0 + g * n; for (const v of [-0.16, 0.16]) E.face(P, [x + v, R - 0.6, 0], [x + v, R - 0.6, z1], [x + v, R + 0.95, z1], [x + v, T + 0.95, z0]); for (const v of [-0.16, 0.16]) E.face(P, [x + v, R - 0.6, 0], [x + v, T + 0.95, z0], [x + v, T + 0.95, 0], [x + v, T, 0]); E.boite(P, 0.42, 0.12, z0, x, T + 0.93, z0 / 2); E.k.bar([x, T + 0.98, z0], [x, R + 0.98, z1], 0.24, MAT.pierreRose(), 4); E.boite(P, 0.42, 1.65, 0.42, x, R - 0.6, z1); }
      balustrade([[1.5, T], [5.7, T]], 0.75); balustrade([[-6, T], [-3.5, T]], 0.75);
      // Jardinières étagées et fleuries, de part et d'autre
      const bac = (x0, x1, a, b, h) => { E.boite('briqueRose', x1 - x0, h - R + 0.6, b - a, (x0 + x1) / 2, R - 0.6, (a + b) / 2); E.boite(P, x1 - x0 + 0.1, 0.12, b - a + 0.1, (x0 + x1) / 2, h - 0.04, (a + b) / 2); if (loin) return E.boite('#557a3a', x1 - x0 - 0.3, 0.4, b - a - 0.3, (x0 + x1) / 2, h, (a + b) / 2); let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0, N = Math.round((x1 - x0) * (b - a) * 5); i < N; i++) { const fleur = i % 5 > 2, x = x0 + 0.3 + rnd() * (x1 - x0 - 0.6), z = a + 0.25 + rnd() * (b - a - 0.5), t = fleur ? 0.08 + rnd() * 0.05 : 0.2 + rnd() * 0.16; E.k.add(new X.IcosahedronGeometry(t, 0), matiere(fleur ? (i % 2 ? '#e3bd45' : '#d98236') : i % 2 ? '#4a6d34' : '#5f8240'), x, h + (fleur ? 0.36 : t * 0.6), z); } };
      bac(-6.4, -3.45, 0.95, 2.4, 3.05); bac(-6.4, -3.45, 2.4, 3.9, 2.6); bac(-6.4, -3.45, 3.9, 5.4, 2.2); bac(1.45, 5.9, 0.95, 4.6, 2.35);
      // Quatre marches et leur main courante devant chaque porte de côté
      for (const u of [-1, 1]) { E.boite('socle', 5, 1.2, 1.1, u * 10.1, 1.2, 0.55); for (let k = 0; k < 3; k++) E.boite('socle', 5, 1.05 - k * 0.15, 0.34, u * 10.1, 1.2, 1.27 + k * 0.34); for (const v of [-2.6, 2.6]) { E.k.bar([u * 10.1 + v, 3.3, 0.6], [u * 10.1 + v, 2.75, 2.2], 0.03, MAT.metal(), 6); for (const [y, z, h] of [[2.4, 0.6, 0.9], [1.8, 2.2, 0.95]]) E.boite('metal', 0.05, h, 0.05, u * 10.1 + v, y, z); } }
      return;
    }
    // Escalier : quai (4,35 m NGF), palier (6,85), palier haut devant la façade (8,05), puis descente vers la rue (6,2)
    const zi = 0.95, zo = 2.85, l = zo - zi, c = (zi + zo) / 2, Q = [[3.6, -0.05], [7.1, 2.45], [8.7, 2.45], [10.3, 3.65], [13.5, 3.65], [16.6, 1.8]];
    for (const [i, monte] of [[0, 1], [2, 1], [4, 0]]) {
      const [xa, ya] = Q[i], [xb, yb] = Q[i + 1], n = Math.round(Math.abs(yb - ya) / 0.17), g = (xb - xa) / n, h = (yb - ya) / n;
      for (let k = 0; k < n; k++) { const y = ya + h * (monte ? k + 1 : k); E.boite('socle', g + 0.03, 0.3, l - 0.06, xa + g * (k + 0.5), y - 0.3, c); if (!loin) E.boite(P, 0.05, 0.04, l, xa + g * (monte ? k + 0.03 : k + 0.97), y - 0.035, c); }
    }
    E.boite('socle', 1.62, 0.3, l, 7.9, 2.15, c); E.boite('socle', 3.24, 0.3, l, 11.9, 3.35, c); E.boite('socle', 5.2, 0.3, zi, 10.9, 3.35, zi / 2);
    for (const z of [zi, zo]) { E.plaque('briqueRose', [[3.6, -0.6], [16.6, -0.6], ...[...Q].reverse()], z); E.boite(P, 8.4, 0.2, 0.1, 12.4, 1.5, z); }
    E.mur('briqueRose', [16.6, zi], [16.6, zo], -0.6, 1.8);
    balustrade(Q, zo); balustrade(Q.slice(0, 4), zi); balustrade(Q.slice(4), zi); balustrade([[8.35, 3.65], [10.1, 3.65]], zi - 0.36);
  };

  /** Siège de la Communauté urbaine : 105 m sur 30, socle de pierre et de brique, grands toits de tuile fendus de terrasses. z vers le parvis. */
  const cud = (loin) => {
    const D = new Dessin(), L = 52.2, W = 15, haut = (x) => (Math.abs(x) <= 25 ? 30.6 : 28.4), zs = (y) => (y < 17.5 ? -0.8 : -0.8 - (y - 17.5) * 0.52);
    for (const s of [1, -1]) {
      const E = D.sous(0, s * W, s > 0 ? 0 : PI), n = 29, p = (2 * L) / n;
      E.mur('briqueRose', [-L, 0], [L, 0], 0, 14);
      for (let i = 0; i < n; i++) {
        const x = -L + p * (i + 0.5), bout = i < 2 || i > n - 3 || i % 9 === 0;
        if (bout) for (const y of [1, 4.2, 7.3, 10.2]) { E.boite('pierreRose', 2.5, 2.4, 0.12, x, y - 0.2, 0); E.boite('verre', 2.05, 1.95, 0.1, x, y, 0.06); if (!loin) E.boite('pierreRose', 0.08, 1.95, 0.12, x, y, 0.08); }
        else { E.boite('verre', 2.5, 7.4, 0.08, x, 0.9, 0.04); E.boite('verre', 2.5, 2.3, 0.08, x, 9.4, 0.04); E.boite('briqueRose', 2.7, 0.9, 0.2, x, 8.4, 0.05); E.arc('pierreRose', x, 10.6, 1.25, 1.55, 0.25, 0, 8); E.demi('verre', x, 10.7, 1.25, 0.09, 8); if (!loin) { for (const y of [2.7, 4.5, 6.3, 10.6]) E.boite('pierreRose', 2.5, 0.1, 0.14, x, y, 0.06); for (const u of [-0.6, 0.6]) E.boite('pierreRose', 0.07, 10.6, 0.12, x + u, 0.9, 0.06); } }
      }
      for (let i = 0; i <= n; i++) E.boite('pierreRose', 0.8, 12.6, 0.5, -L + p * i, 0, 0.12);
      E.boite('pierreRose', 2 * L, 0.6, 0.45, 0, 0, 0.2); E.boite('pierreRose', 2 * L + 0.6, 1, 0.7, 0, 12.7, 0.15); E.boite('pierreRose', 2 * L + 1, 0.35, 1.2, 0, 13.7, 0.1);
      D.face('pierreRose', [-L, 14.05, s * W], [L, 14.05, s * W], [L, 14.05, s * (W - 1)], [-L, 14.05, s * (W - 1)]);
      for (const [x0, x1, g] of [[-L, -44, 'T'], [-44, -25, 'G'], [-25, -11.5, 'V'], [-11.5, 11.5, 'G'], [11.5, 25, 'V'], [25, 44, 'G'], [44, L, 'T']]) {
        const c = (x0 + x1) / 2, w = x1 - x0, T = haut(c), pan = (a, b, y0, y1, mat, d = 0) => E.pan([a, y0, zs(y0) + d], [b, y0, zs(y0) + d], [b, y1, zs(y1) + d], [a, y1, zs(y1) + d], mat);
        if (g !== 'G') { pan(x0, x1, 14, 17.5, 'tuile'); pan(x0, x1, 17.5, T, 'tuile'); E.boite('pierreRose', w, 0.18, 0.2, c, 17.4, -0.75); }
        for (const x of [x0, x1]) { E.k.bar([x, 14, -0.75], [x, 17.5, -0.75], 0.26, MAT.pierreRose(), 4); E.k.bar([x, 17.5, -0.75], [x, T, zs(T)], 0.26, MAT.pierreRose(), 4); }
        if (g === 'V') { // verrière en rampant, arrondie au pied et au faîte
          pan(c - 1.5, c + 1.5, 17.7, T + 1.4, 'verriere', 0.35); for (const u of [-1.5, 1.5]) E.k.bar([c + u, 17.6, -0.4], [c + u, T + 1.4, zs(T + 1.4) + 0.4], 0.16, MAT.pierreRose(), 4);
          if (!loin) for (let i = 1; i < 14; i++) { const y = 17.7 + ((T - 16.3) * i) / 14; E.boite('pierreRose', 3, 0.07, 0.07, c, y, zs(y) + 0.38); }
          E.arc('pierreRose', c, 17.3, 1.5, 1.9, 0.5, -0.8, 10); E.demi('verriere', c, 17.3, 1.5, -0.35, 10);
        }
        if (g === 'G') { // terrasses en retrait sous un grand arc
          for (const x of [x0, x1]) { E.face('briqueRose', [x, 14, -0.8], [x, 14, -9.5], [x, 17.5, -9.5], [x, 17.5, -0.8]); E.face('briqueRose', [x, 17.5, -0.8], [x, 17.5, -9.5], [x, T, -9.5], [x, T, zs(T)]); }
          E.mur('verre', [x0, -7.4], [x1, -7.4], 22, T + 0.3);
          const et = Math.floor((T - 14) / 3.4);
          for (let j = 0; j < et; j++) { const y = 14 + j * 3.4, z = zs(y + 1) - 0.4; E.boite('pierreRose', w, 1.15, 0.3, c, y, z); E.boite('beton', w, 0.25, 3.4, c, y - 0.1, z - 1.7); E.boite('verre', w, 2.1, 0.1, c, y + 1.15, z - 1.5); if (!loin) for (let x = x0 + 1.6; x < x1; x += 1.6) E.boite('pierreRose', 0.09, 2.1, 0.14, x, y + 1.15, z - 1.46); }
          const N = 12, ya = (x) => T - 3.4 + 2.6 * Math.sqrt(Math.max(0, 1 - ((x - c) / (w / 2)) ** 2)) ** 1.2;
          for (let i = 0; i < N; i++) { const a = x0 + (w * i) / N, b = x0 + (w * (i + 1)) / N, A = ya(a), B = ya(b); E.k.bar([a, A, zs(A)], [b, B, zs(B)], 0.3, MAT.pierreRose(), 4); E.face('pierreRose', [a, A, zs(A) - 0.1], [b, B, zs(B) - 0.1], [b, T, zs(T) - 0.1], [a, T, zs(T) - 0.1]); }
        }
        E.boite('pierreRose', w, 0.9, 0.5, c, T - 0.3, zs(T)); if (!loin && g !== 'V') for (let x = x0 + 0.8; x < x1; x += 1.3) E.boite('briqueRose', 0.7, 0.4, 0.1, x, T - 0.05, zs(T) + 0.24);
      }
    }
    // Terrasse haute et voûte vitrée du faîte
    for (const [x0, x1, T] of [[-L, -25, 28.4], [-25, 25, 30.6], [25, L, 28.4]]) {
      const z = W + zs(T), c = (x0 + x1) / 2, w = x1 - x0; D.face('beton', [x0, T + 0.3, z], [x1, T + 0.3, z], [x1, T + 0.3, -z], [x0, T + 0.3, -z]);
      for (const x of [x0, x1]) D.mur('briqueRose', [x, -z], [x, z], 26, T + 0.5);
      const v = D.k.add(new X.CylinderGeometry(3.5, 3.5, w - 0.4, 14, 1, true, 0, PI), MAT.verriere(), c, T + 0.3, 0); v.rotation.set(0, 0, PI / 2);
      const na = loin ? 2 : Math.round(w / 4); for (let i = 0; i <= na; i++) { const E = D.sous(x0 + 0.2 + ((w - 0.4) * i) / na, 0, PI / 2); E.arc(i % na ? 'inox' : 'pierreRose', 0, T + 0.3, i % na ? 3.45 : 3.1, i % na ? 3.6 : 3.9, i % na ? 0.12 : 0.5, i % na ? 0 : -0.25, 14); }
    }
    // Pignons, avec leur fente de verre
    pignonCud(D.sous(-L, 0, -PI / 2), W, loin, false); pignonCud(D.sous(L, 0, PI / 2), W, loin, true);
    // Portique à colonnes baguées, au milieu du parvis : il laisse libres les rampes et les entrées du parking, de part et d'autre
    for (let i = 0; i < 8; i++) { const x = -13.5 + i * 4; D.k.cyl(0.55, 11.4, MAT.pierreRose(), x, 5.7, W + 4, 'y', 0.55, 10); if (!loin) for (const y of [4, 6, 8, 10]) D.boite('pierreRose', 1.4, 0.9, 1.4, x, y - 0.4, W + 4); }
    D.boite('pierreRose', 30, 1.3, 1.2, 0.5, 11.4, W + 4); D.boite('pierreRose', 30.6, 0.4, 5, 0.5, 12.7, W + 2); for (let i = 0; i < 8; i += 2) D.boite('pierreRose', 0.5, 0.9, 4, -13.5 + i * 4, 11.7, W + 2);
    { const E = D.sous(0.5, W + 4.4); E.arc('pierreRose', 0, 13, 4.2, 5, 0.6, -0.3, 16); E.demi('verriere', 0, 13, 4.2, -0.05, 16); }
    if (!loin) for (let i = 0; i < 12; i++) drapeau(D, -20.4 + i * 3.86, 2.95, W + 20.1, 8, [EU, FR, EU][i % 3]); // le long de la rambarde, côté bassin
    // Rotonde, côté bassin
    { const E = D.sous(0.5, -17), r = 15.4; E.k.add(new X.CylinderGeometry(r - 1.2, r - 1.2, 13, 40, 1, true), MAT.verre(), 0, 6.5, 0); E.k.cyl(r + 0.4, 1.4, MAT.pierreRose(), 0, 13.2, 0, 'y', r + 0.4, 40); E.k.cyl(r + 0.9, 0.4, MAT.pierreRose(), 0, 14.1, 0, 'y', r + 0.9, 40); E.k.cyl(9.5, 3.4, MAT.verriere(), 0, 16, 0, 'y', 2.2, 12);
      for (let i = 0; i <= 14; i++) { const a = PI / 2 + (PI * i) / 14, x = Math.sin(a) * r, z = Math.cos(a) * r; for (const w of [i % 2 ? 0.35 : 0.8]) E.k.box(w, 13, w, MAT.pierreRose(), x, 6.5, z, a); }
      if (!loin) for (const y of [4.4, 8.6]) E.k.add(new X.CylinderGeometry(r - 1.1, r - 1.1, 0.5, 40, 1, true), MAT.pierreRose(), 0, y, 0); }
    return O.fusion(D.fin());
  };

  /** Halle aux sucres (1898, Pierre-Louis Faloci) : entrepôt de brique fendu dans sa longueur par deux parois de verre. z vers le parvis d'entrée. */
  const halle = (loin) => {
    const D = new Dessin(), Z = -79;
    const facade = (a, b, p) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), E = D.sous(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])), n = Math.max(1, Math.round((l - 5) / p)) | 1, q = (l - 5) / n;
      E.mur('brique', [0, 0], [l, 0], 0, 5); E.mur('briqueJaune', [0, 0], [l, 0], 5, 14);
      E.boite('socle', l, 1.1, 0.4, l / 2, 0, 0.05); E.boite('pierre', l + 0.3, 0.7, 0.5, l / 2, 4.7, 0.1);
      for (let i = 0; i < n; i++) {
        const x = 2.5 + q * (i + 0.5), w = q * 0.66, f = i % 2 === 0 || n < 3;
        E.boite(f ? 'verre' : 'brique', w, 7, 0.1, x, 5.7, 0.04); E.demi(f ? 'verre' : 'brique', x, 12.7, w / 2, 0.1, 10);
        if (f) { E.boite('verre', w, 2.9, 0.1, x, 1.4, 0.04); for (const y of [1.2, 4.35]) E.boite('pierre', w + 0.3, 0.2, 0.25, x, y, 0.05); if (!loin) for (const y of [7.6, 10.2]) { E.boite('brique', w, 0.6, 0.16, x, y, 0.04); E.boite('pierre', w, 0.1, 0.18, x, y + 0.6, 0.05); } }
        if (!loin) E.arc('pierre', x, 12.7, w / 2, w / 2 + 0.28, 0.2, 0, 8);
      }
      for (let i = 0; i <= n; i++) E.boite('pierre', q * 0.26, 7.4, 0.3, 2.5 + q * i, 5.4, 0.06);
      E.boite('pierre', l + 0.5, 1, 0.7, l / 2, 13.8, 0.1); E.boite('pierre', l + 1, 0.4, 1.2, l / 2, 14.8, 0.1);
      E.boite('pierre', l, 0.25, 0.4, l / 2, 16.05, 0); const nb = Math.max(1, Math.round(l / 4.2)); for (let i = 0; i <= nb; i++) { const x = (l * i) / nb; E.boite('pierre', 0.7, 1.5, 0.6, x, 15.1, 0); if (!loin) { E.k.add(new X.SphereGeometry(0.28, 8, 6), MAT.pierre(), x, 16.8, 0); if (i < nb) for (let k = 1; k < 6; k++) E.k.cyl(0.13, 0.85, MAT.pierre(), x + (l / nb) * (k / 6), 15.6, 0, 'y', 0.13, 5); } }
    };
    facade([-19.9, 0], [-1.5, 0], 2.05); facade([8.5, 0], [19.9, 0], 2.05); facade([19.9, 0], [19.9, Z], 2.45); facade([-19.9, Z], [-19.9, 0], 2.45); facade([3.2, Z].map((v, i) => (i ? v : 19.9)), [3.2, Z], 2.05); facade([-1.9, Z], [-19.9, Z], 2.05);
    rideau(D, [-1.5, 0], [-1.9, Z], 0, 15.4, 2, 4, loin, 'vitrage'); rideau(D, [3.2, Z], [8.5, 0], 0, 15.4, 2, 4, loin, 'vitrage'); rideau(D, [-1.5, -3], [8.4, -3], 0, 4.6, 1.6, 2, loin, 'verriere');
    const toit = (p) => { const s = new X.Shape(p.map((q) => new X.Vector2(q[0], -q[1]))); D.k.add(new X.ShapeGeometry(s), MAT.blanc(), 0, 15.1, 0, -PI / 2); };
    toit([[-19.9, 0], [-1.5, 0], [-1.9, Z], [-19.9, Z]]); toit([[8.5, 0], [19.9, 0], [19.9, Z], [3.2, Z]]);
    const S = [[8.6, -12], [14.5, -12], [14.5, -72], [5.4, -72]]; S.forEach((a, i) => rideau(D, a, S[(i + 1) % 4], 15.1, 18.8, 2.4, 2, loin, 'verriere')); bloc(D, S, 18.8, 19.1, 'inox', 'inox');
    // Magasin bas, à l'arrière
    const B = [[-19.9, Z], [19.9, Z], [19.9, -118.6], [-19.9, -118.6]]; bloc(D, B, 0, 6.6, 'brique', 'blanc'); bloc(D, [[-13, -84], [8, -84], [8, -90], [-13, -90]], 6.6, 9.6, 'vitrage', 'inox');
    for (const s of [1, 2, 3]) { const a = B[s], b = B[(s + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), E = D.sous(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])); E.boite('pierre', l, 0.6, 0.5, l / 2, 6.3, 0); E.boite('socle', l, 0.9, 0.3, l / 2, 0, 0); const n = Math.round(l / 4.6); for (let i = 0; i < n; i++) { const x = (l * (i + 0.5)) / n; E.boite('pierre', 2.7, 3.4, 0.24, x, 1.4, 0); E.boite('verre', 2.2, 2.9, 0.34, x, 1.6, 0); } }
    return O.fusion(D.fin());
  };

  /** Tour du Reuze (1974) : 71 m au toit, 76 m avec son local technique ; fût rond à nervures de béton, dernier étage panoramique. */
  const reuze = (loin) => {
    const D = new Dessin(), K = D.k, n = 14, r = 10.9, et = 21, y0 = 4.5, he = 2.95, H = y0 + et * he;
    K.cyl(r - 0.9, y0, MAT.verre(), 0, y0 / 2, 0, 'y', r - 0.9, 28); K.cyl(r - 0.35, H - y0, MAT.fume(), 0, (H + y0) / 2, 0, 'y', r - 0.35, 28); K.cyl(r + 0.2, 0.7, MAT.beton(), 0, y0 - 0.2, 0, 'y', r + 0.2, 28);
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * PI) / n, E = D.sous(Math.sin(a) * r, Math.cos(a) * r, a), F = D.sous(Math.sin(a + PI / n) * r, Math.cos(a + PI / n) * r, a + PI / n);
      for (const u of [-0.62, 0.62]) F.boite('beton', 0.62, H + 0.6, 1.3, u, 0, 0); F.boite('noir', 0.7, H, 0.7, 0, 0, 0);
      for (let j = 0; j < et; j++) { const y = y0 + j * he; E.boite('beton', 2.9, 1.15, 0.9, 0, y, 0.05); if (loin) continue; E.boite('beton', 2.9, 0.16, 0.7, 0, y + he - 0.16, 0); E.boite('noir', 0.09, 1.7, 0.12, 0, y + 1.15, -0.2); }
    }
    K.cyl(r + 0.7, 0.8, MAT.beton(), 0, H + 0.4, 0, 'y', r + 0.9, 36); K.cyl(r + 0.4, 3, MAT.fume(), 0, H + 2.3, 0, 'y', r + 0.4, 36); K.cyl(r + 0.9, 0.7, MAT.beton(), 0, H + 4.1, 0, 'y', r + 0.7, 36);
    for (let i = 0; i < 42; i++) { const a = (i * 2 * PI) / 42; K.box(0.14, 3, 0.2, MAT.beton(), Math.sin(a) * (r + 0.45), H + 2.3, Math.cos(a) * (r + 0.45), a); }
    const T = H + 4.45; K.cyl(4.4, 3, MAT.beton(), 0, T + 1.5, 0, 'y', 4.4, 20); D.boite('inox', 4.5, 2, 3.2, 0.4, T + 3, 0.3);
    K.cyl(0.32, 7, MAT.metal(), 0, T + 7, 0, 'y', 0.22, 8); K.cyl(0.13, 6, MAT.rouge(), 0, T + 13, 0, 'y', 0.06, 6); for (const [x, z, q] of [[4.8, 2, 1.1], [-4.6, 3, 0.9], [-2, -5.4, 1.2], [5.5, -3, 0.8]]) { K.cyl(0.08, 2.4, MAT.metal(), x, T + 1.2, z, 'y', 0.08, 6); K.add(new X.SphereGeometry(q, 12, 6, 0, 2 * PI, 0, 1), MAT.blanc(), x, T + 2.6, z, PI / 2 + 0.4, 0, x); }
    if (!loin) K.add(new X.TorusGeometry(r + 0.4, 0.05, 5, 40), MAT.metal(), 0, T + 1.05, 0, PI / 2);
    for (let i = 0; i < 28 && !loin; i++) { const a = (i * 2 * PI) / 28; K.cyl(0.05, 1.1, MAT.metal(), Math.sin(a) * (r + 0.4), T + 0.5, Math.cos(a) * (r + 0.4), 'y', 0.05, 5); }
    return O.fusion(D.fin());
  };

  /** Kursaal : deux longs bandeaux de verre et d'inox en porte-à-faux, côté place et côté plage, et la lanterne de verre. z vers la place du Casino. */
  const kursaal = (loin) => {
    const D = new Dessin();
    /** Bandeau : tronçons de verre et d'inox, sur un rez-de-chaussée sombre en retrait. */
    const bandeau = (a, b, y0, y1, tr, base) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), E = D.sous(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])); let x = 0;
      for (const [w, g, t] of tr) { const L = l * w, c = x + L / 2; if (g) { E.mur('vitrage', [x, 0], [x + L, 0], y0 + 0.4, y1 - 0.4); const n = Math.round(L / (loin ? 4 : 1.35)); for (let i = 0; i <= n; i++) E.boite('noir', 0.08, y1 - y0 - 0.8, 0.12, x + (L * i) / n, y0 + 0.4, 0.04); for (const y of [0.33, 0.66]) E.boite('noir', L, 0.07, 0.12, c, y0 + 0.4 + (y1 - y0 - 0.8) * y, 0.04); } else { E.mur('inox', [x, 0], [x + L, 0], y0 + 0.4, y1 - 0.4); if (!loin) for (let i = 0; i < L / 2.4; i++) E.boite('socle', 0.04, y1 - y0 - 0.8, 0.05, x + i * 2.4, y0 + 0.4, 0.02); } if (t) E.k.plane(Math.min(L * 0.8, 15), 2, O.sign(t, '#a9adac', '#1f3d78', 1024, 136), c, (y0 + y1) / 2, 0.12); x += L; }
      for (const y of [y0, y1 - 0.4]) E.boite('inox', l, 0.4, 0.3, l / 2, y, 0.05);
      if (base) { const F = E.sous(0, -base); F.mur('verre', [2, 0], [l - 2, 0], 0, y0); for (let i = 0; i <= l / 2.7; i++) F.boite('noir', 0.12, y0, 0.2, 2 + i * 2.7 * ((l - 4) / l), 0, 0.05); F.boite('noir', l - 4, 0.8, 0.2, l / 2, y0 - 1.2, 0.06); }
    };
    // Côté place
    bandeau([-73.6, 0], [73.6, 0], 5.2, 10.4, [[0.07, 0], [0.2, 1], [0.13, 0, 'dunkerque kursaal'], [0.21, 1], [0.1, 0], [0.2, 1], [0.09, 0]], 3);
    bloc(D, [[-73.6, -0.1], [73.6, -0.1], [73.7, -9.5], [-73.8, -9.8]], 5.1, 10.4, 'inox', 'inox'); D.face('noir', [-73.6, 5.1, 0], [73.6, 5.1, 0], [73.7, 5.1, -9.5], [-73.8, 5.1, -9.8]);
    // Salles : théâtre de brique à l'ouest, grande halle, petit bâtiment de brique à l'est
    bloc(D, [[-69.5, -72], [-11, -72], [-11, -9], [-62, -9], [-69, -19.9], [-78, -20.2], [-75, -36.6], [-71, -37]], 0, 16.6, 'briqueRose', 'beton'); for (let i = 0; i < (loin ? 0 : 7); i++) D.boite('inox', 38, 1.3, 1.8, -40, 16.6, -18 - i * 7.6);
    bloc(D, [[-11, -84], [43, -84], [43, -9], [-11, -9]], 0, 13.4, 'noir', 'blanc'); for (let i = 0; i < (loin ? 0 : 5); i++) D.boite('inox', 1.6, 0.9, 58, -4 + i * 9.5, 13.4, -46);
    bloc(D, [[62.8, -71], [66.1, -64.7], [69.5, -30.1], [44.9, -29.8], [43, -71]], 0, 7, 'noir', 'beton'); bloc(D, [[49, -82], [76, -81], [74, -34], [55, -34]], 0, 13, 'brique', 'beton');
    bloc(D, [[50.5, -16.8], [68, -15.6], [68.1, -9.4], [50.5, -9.4]], 0, 6, 'noir', 'beton');
    // Côté plage
    bloc(D, [[-57.6, -72], [-8, -72], [-8, -88.5], [-58, -92.5]], 0, 20.4, 'noir', 'beton'); if (!loin) for (let i = 0; i < 9; i++) for (const y of [14.5, 16.4, 18.3]) D.boite('socle', 5.6, 0.05, 0.05, -11 - i * 5.8, y, -88.95 - i * 0.44);
    bloc(D, [[-68.7, -97.5], [-69.1, -86.4], [77, -76], [78.5, -84.5]], 6.6, 13, 'inox', 'beton'); bandeau([78.5, -84.7], [-68.7, -97.7], 6.6, 13, [[0.03, 0], [0.24, 1], [0.08, 0], [0.09, 1], [0.1, 0], [0.18, 1], [0.12, 0], [0.09, 1], [0.07, 0]], 4);
    // Lanterne de verre, au-dessus de la salle
    D.boite('noir', 7.4, 6, 5.4, 31.5, 13.4, -21); D.boite('inox', 7, 2.4, 3.2, 31.5, 17.6, -18.9); { const c = [[28, -17.2], [35, -17.2], [35, -20.4], [28, -20.4]]; c.forEach((a, i) => rideau(D, a, c[(i + 1) % 4], 20, 27, 1.75, 4, loin, 'verriere')); }
    // Sas d'entrée rouge, sur la place
    { const E = D.sous(20, 9); E.boite('rouge', 6, 3.6, 9, 0, 0, 0); E.boite('noir', 3, 2.7, 0.1, 0, 0, 4.55); }
    return O.fusion(D.fin());
  };

  /** Tour du Leughenaer : octogone de brique jaune rayé de pierre, seul reste des tours de l'enceinte bourguignonne. */
  const leughenaer = (loin) => {
    const D = new Dessin(), ap = 3.85, l = ap * Math.tan(PI / 8), H = 24.4;
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4 + 0.32, E = D.sous(Math.sin(a) * ap, Math.cos(a) * ap, a); E.mur('briqueJaune', [-l, 0], [l, 0], 0, H); E.boite('socle', 2 * l + 0.4, 1.2, 0.5, 0, 0, 0);
      for (let y = 1.4, j = 0; y < H - 1; y += 0.72, j++) for (const u of [-1, 1]) if (j % 2 || !loin) E.boite('socle', j % 2 ? 0.75 : 0.45, 0.34, 0.12, u * (l - (j % 2 ? 0.35 : 0.2)), y, 0);
      if (i % 2 === 0) { for (const y of [4.4, 9.2, 15]) { E.boite('pierre', 1.2, 2.3, 0.12, 0, y - 0.2, 0.02); E.boite('verre', 0.85, 1.9, 0.1, 0, y, 0.06); } const c = E.k.cyl(0.85, 0.12, MAT.blanc(), 0, 19.6, 0.1, 'z', 0.85, 20); c.name = 'horloge'; E.k.box(0.08, 0.62, 0.06, MAT.noir(), 0, 19.85, 0.19); E.k.box(0.08, 0.45, 0.06, MAT.noir(), 0.16, 19.7, 0.19, 0, 0, -1.1); E.k.add(new X.TorusGeometry(0.88, 0.09, 6, 22), MAT.socle(), 0, 19.6, 0.12); } else { E.boite('ombre', 0.35, 1.1, 0.08, 0, 12, 0.04); E.boite('pierre', 1.3, 2.6, 0.1, 0, 20.4, 0.02); }
      E.boite('pierre', 2 * l + 0.5, 0.5, 0.6, 0, H - 0.2, 0.05); E.boite('plomb', 2 * l + 0.2, 0.08, 0.08, 0, H + 1.3, 0.1); if (!loin) for (let u = -l; u <= l; u += 0.32) E.boite('plomb', 0.05, 1, 0.05, u, H + 0.3, 0.1);
    }
    const o = (r, r1, y, h, mat) => { D.k.add(new X.CylinderGeometry(r1, r, h, 8), MAT[mat](), 0, y + h / 2, 0).rotation.y = 0.32 + PI / 8; }; o(4.1, 4.1, H, 0.3, 'plomb'); o(2.1, 2, H + 0.3, 2.4, 'verriere'); o(2.5, 2.4, H + 2.7, 0.3, 'plomb'); o(2.3, 0.25, H + 3, 1.6, 'plomb'); D.k.cyl(0.05, 1.8, MAT.plomb(), 0, H + 5.4, 0, 'y', 0.04, 5);
    return O.fusion(D.fin());
  };

  /** Beffroi de Saint-Éloi (XVe siècle) : tour carrée de brique à contreforts d'angle, sans flèche, couronnée de pinacles ; 58 m. z vers l'église. */
  const saintEloi = (loin) => {
    const D = new Dessin(), K = D.k, c = 5.1, H = 52.5;
    for (let f = 0; f < 4; f++) {
      const E = D.sous(Math.sin((f * PI) / 2) * c, Math.cos((f * PI) / 2) * c, (f * PI) / 2);
      E.mur('briqueJaune', [-c, 0], [c, 0], 0, H); E.boite('socle', 2 * c, 1.2, 0.5, 0, 0, 0.05);
      for (const [y, h] of [[15.6, 0.45], [24.6, 0.35], [31.6, 0.35], [38.6, 0.5], [51.6, 0.9]]) E.boite('pierreRose', 2 * c, h, 0.55, 0, y, 0.05);
      // Porte sous un grand arc
      const w = f ? 1.3 : 2.4, y = f ? 3.6 : 6.4; E.boite(f ? 'ombre' : 'pierre', 2 * w, y, 0.1, 0, 0.2, 0.06); E.demi(f ? 'ombre' : 'pierre', 0, y + 0.2, w, 0.1, 14); E.arc('pierreRose', 0, y + 0.2, w, w + 0.6, 0.5, 0, 14); for (const u of [-1, 1]) E.boite('pierreRose', 0.6, y, 0.5, u * (w + 0.3), 0.2, 0.1);
      // Arcatures aveugles, cadran, puis hautes ouïes jumelles
      if (!loin) for (const [y0, h] of [[17, 6.4], [26, 4.8]]) for (let i = -2; i <= 2; i++) { E.boite('pierreRose', 0.22, h, 0.24, i * 1.55 - 0.62, y0, 0.05); E.boite('pierreRose', 0.22, h, 0.24, i * 1.55 + 0.62, y0, 0.05); E.arc('pierreRose', i * 1.55, y0 + h, 0.5, 0.73, 0.22, 0, 7); }
      E.k.cyl(1.35, 0.14, MAT.plomb(), 0, 35.2, 0.12, 'z', 1.35, 24); E.k.add(new X.TorusGeometry(1.35, 0.13, 6, 26), MAT.pierreRose(), 0, 35.2, 0.16); for (let i = 0; i < 12 && !loin; i++) E.k.box(0.08, 0.28, 0.05, m('#d6b24a', { metalness: 0.6, roughness: 0.4 }), Math.sin((i * PI) / 6) * 1.12, 35.2 + Math.cos((i * PI) / 6) * 1.12, 0.22, 0, 0, (-i * PI) / 6);
      for (const u of [-1.55, 1.55]) { E.boite('ombre', 1.9, 8.2, 0.1, u, 40.2, 0.06); E.demi('ombre', u, 48.4, 0.95, 0.1, 12); E.arc('pierreRose', u, 48.4, 0.95, 1.4, 0.5, 0, 12); for (const v of [-1.15, 1.15]) E.boite('pierreRose', 0.4, 8.2, 0.5, u + v, 40.2, 0.1); E.boite('pierreRose', 0.18, 8.9, 0.24, u, 40.2, 0.1); if (!loin) for (let i = 0; i < 9; i++) E.boite('plomb', 1.9, 0.1, 0.3, u, 40.8 + i * 0.9, 0.06); }
      // Couronnement ajouré
      for (let i = 0; i < 6; i++) { E.boite('briqueJaune', 0.95, 1.5, 0.45, -3.9 + i * 1.56, H, -0.1); E.boite('pierreRose', 1.1, 0.2, 0.6, -3.9 + i * 1.56, H + 1.5, -0.1); } E.boite('pierreRose', 0.7, 2.6, 0.7, 0, H, -0.05); E.k.add(new X.ConeGeometry(0.42, 1.9, 4), MAT.pierreRose(), 0, H + 3.5, -0.05);
    }
    for (let i = 0; i < 4; i++) { // contreforts en diagonale, en trois retraits
      const a = PI / 4 + (i * PI) / 2, E = D.sous(0, 0, a);
      for (const [y0, y1, r, w] of [[0, 16, 10, 3], [16, 32, 9.3, 2.7], [32, H, 8.5, 2.4]]) { E.boite('briqueJaune', w, y1 - y0, 4, 0, y0, r - 2); E.boite('pierreRose', w + 0.25, 0.4, 4.2, 0, y1 - 0.4, r - 1.95); if (!loin) for (let y = y0 + 1; y < y1 - 1; y += 1.5) E.boite('pierreRose', w + 0.06, 0.4, 1, 0, y, r - 0.47); }
      E.boite('pierreRose', 1.7, 2.6, 1.7, 0, H, 6.6); E.k.cyl(0.7, 1.4, MAT.briqueJaune(), 0, H + 3.2, 6.6, 'y', 0.7, 8); E.k.add(new X.ConeGeometry(0.75, 2.9, 8), MAT.pierreRose(), 0, H + 5.2, 6.6);
    }
    K.box(9.6, 0.2, 9.6, MAT.plomb(), 0, H + 0.1, 0); K.cyl(0.08, 9.5, MAT.metal(), 0, H + 4.7, 0, 'y', 0.05, 6); // drapeau de Dunkerque : six bandes blanches et bleues
    for (let i = 0; i < 6; i++) K.box(3, 0.32, 0.03, m(i % 2 ? '#23508f' : '#ffffff', { side: X.DoubleSide }), 1.55, H + 9.2 - i * 0.32, 0);
    return O.fusion(D.fin());
  };

  /** Théâtre Le Bateau Feu : hall de verre, toit en dôme aplati et cage de scène blanche. z vers la place. */
  const bateauFeu = (loin) => {
    const D = new Dessin(), C = [[24.2, 0], [31.7, -41.2], [31.7, -59], [-22, -59], [-22, -54], [-20.4, -24], [-20, -13], [-24.1, 0]];
    bloc(D, C, 0, 0.2, 'socle', 'beton'); const g = (i) => rideau(D, C[i], C[(i + 1) % C.length], 0.2, 10, 2.9, 3, loin, 'vitrage', 'blanc'); [7, 0, 6, 5].forEach(g); for (const i of [1, 2, 3, 4]) D.mur('blanc', C[i], C[i + 1], 0, 10.2);
    bloc(D, C.map(([x, z]) => [x * 1.02, z > -1 ? 0.8 : z * 1.005]), 10, 10.9, 'blanc', 'blanc');
    const d = D.k.add(new X.SphereGeometry(30, 28, 6, 0, 2 * PI, 0, 0.62), MAT.blanc(), 3, 10.9 - 24.4, -26); d.scale.set(1, 1, 0.95);
    bloc(D, [[-3, -57.8], [30, -57.8], [30, -42.4], [-3, -42.4]], 0, 23.2, 'blanc', 'blanc'); bloc(D, [[2, -42.4], [28, -42.4], [28, -13], [2, -13]], 0, 14, 'blanc', 'blanc');
    D.boite('blanc', 11, 0.35, 3, 0, 3.4, 1.4); D.k.plane(11, 1.9, O.sign('THÉÂTRE', '#4d6873', '#e02a24', 768, 132), 0, 4.6, 0.35);
    return O.fusion(D.fin());
  };

  /** Statue de Jean Bart (David d'Angers, 1845) : bronze au chapeau à plume, sabre levé, sur un haut socle de granit rose. */
  const jeanBart = () => {
    const D = new Dessin(), K = D.k, b = MAT.bronzeNoir(), g = MAT.granit(), tronc = (l0, l1, y, h) => { const e = K.add(new X.CylinderGeometry(l1 * 0.7071, l0 * 0.7071, h, 4), g, 0, y + h / 2, 0); e.rotation.y = PI / 4; };
    K.cyl(4.6, 0.35, MAT.socle(), 0, 0.17, 0, 'y', 4.6, 32); K.cyl(4.3, 0.45, MAT.herbe(), 0, 0.5, 0, 'y', 2.4, 32); for (let i = 0; i < 26; i++) { const a = (i * 2 * PI) / 26; K.add(new X.SphereGeometry(0.15, 6, 5), m(['#d8433b', '#f3f0ea', '#e8a5b9'][i % 3], { roughness: 0.9 }), Math.sin(a) * 3.3, 0.68, Math.cos(a) * 3.3); }
    tronc(3.3, 3.3, 0.5, 0.45); tronc(2.9, 2.9, 0.95, 0.7); tronc(2.75, 2.4, 1.65, 0.3); tronc(2.15, 1.85, 1.95, 2.7); tronc(2, 2.5, 4.65, 0.25); tronc(2.5, 2.5, 4.9, 0.2); tronc(2, 2, 5.1, 0.25);
    const t = K.plane(1.55, 1.3, O.sign('A JEAN BART', '#b89684', '#5d4438', 512, 160), 0, 3.75, 1.03); t.scale.y = 0.38; const v = K.plane(1.5, 0.42, O.sign('LA VILLE DE DUNKERQUE', '#b89684', '#5d4438', 768, 200), 0, 3.25, 1.06); v.rotation.x = -0.05;
    const y = 5.35; // jambes écartées, buste tourné, bras droit levé
    K.box(1.5, 0.18, 1.1, b, 0, y + 0.09, 0); for (const [u, z] of [[-0.42, 0.25], [0.36, -0.12]]) { K.bar([u, y + 0.2, z], [u * 0.55, y + 0.85, z * 0.6], 0.15, b, 8); K.cyl(0.22, 0.35, b, u * 0.8, y + 0.62, z * 0.8, 'y', 0.27, 8); K.bar([u * 0.6, y + 0.8, z * 0.6], [u * 0.35, y + 1.4, 0], 0.19, b, 8); K.box(0.22, 0.14, 0.5, b, u, y + 0.22, z + 0.12); }
    K.cyl(0.62, 0.85, b, 0, y + 1.35, 0, 'y', 0.33, 12); K.cyl(0.33, 0.85, b, 0, y + 2.05, 0, 'y', 0.42, 12); K.box(0.95, 0.3, 0.45, b, 0, y + 2.36, 0);
    K.bar([-0.42, y + 2.4, 0], [-0.95, y + 2.85, 0.1], 0.14, b, 8); K.bar([-0.95, y + 2.85, 0.1], [-1.05, y + 3.4, 0.25], 0.12, b, 8); K.bar([-1.05, y + 3.4, 0.25], [-0.5, y + 4.5, 0.4], 0.035, b, 5); K.bar([0.42, y + 2.4, 0], [0.72, y + 1.85, 0.12], 0.14, b, 8); K.bar([0.72, y + 1.85, 0.12], [0.45, y + 1.5, 0.35], 0.12, b, 8);
    K.add(new X.SphereGeometry(0.24, 10, 8), b, 0, y + 2.8, 0.03); K.cyl(0.56, 0.08, b, 0, y + 2.98, 0, 'y', 0.52, 14).rotation.z = 0.16; K.cyl(0.29, 0.28, b, 0, y + 3.1, 0, 'y', 0.24, 10); K.add(new X.SphereGeometry(0.24, 8, 6), b, 0.42, y + 3.08, -0.15).scale.set(1.5, 0.55, 0.7); K.bar([0, y + 1.9, -0.1], [0.75, y + 0.75, -0.45], 0.05, b, 5);
    return O.fusion(D.fin());
  };

  MAT.paves = () => m('#6f665b', { ...deux, roughness: 0.95, map: briques() });
  /** Mémorial des Alliés, sur la digue : mur de pavés de Dunkerque et drapeaux des armées. */
  const allies = () => {
    const D = new Dessin(); D.boite('socle', 15, 0.25, 6, 0, 0, 0); D.boite('socle', 13, 0.25, 4, 0, 0.25, 0); D.boite('paves', 10.5, 3.9, 1.5, 0, 0.5, 0); D.boite('socle', 10.7, 0.15, 1.7, 0, 4.4, 0);
    D.k.plane(5.6, 1.9, O.sign('À LA GLORIEUSE MÉMOIRE', '#6d665a', '#d8d2c4', 1024, 340), 0.9, 2.9, 0.77); D.boite('rouge', 1.1, 1.3, 0.1, -3.6, 2.4, 0.76);
    [FR, ['#c4161c', '#1d3f94', '#c4161c'], ['#1b1a1c', '#f0c419', '#c4161c'], ['#c4161c', '#ffffff', '#c4161c'], ['#ffffff', '#c4161c', '#ffffff'], DK].forEach((c, i) => drapeau(D, -7 + i * 2.8, 0, -3.4, 7, c));
    return O.fusion(D.fin());
  };

  // ————— Patinoire Michel-Raffoux (Chabanne, 2019) —————
  /** Panneaux d'aluminium perforé, teinte rouille, rayés comme la glace après le passage des patins. */
  const rouille = () => texture('rouille-patinoire', 1024, 512, (g) => {
    g.fillStyle = '#6b3423'; g.fillRect(0, 0, 1024, 512);
    let n = 7; const al = () => ((n = (n * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `rgba(${al() < 0.5 ? '150,78,48' : '58,24,18'},${al() * 0.4})`; g.fillRect(i * 64, j * 128, 63, 127); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(30,12,8,${al() * 0.5})`; g.fillRect(al() * 1024, al() * 512, 2, 2); }
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(190,120,84,${0.15 + al() * 0.4})`; g.lineWidth = 1 + al() * 1.6; const x = al() * 1024, y = al() * 512, a = al() * PI, l = 80 + al() * 260; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (Math.cos(a) * l) / 2 + 14, y + (Math.sin(a) * l) / 2, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.strokeStyle = 'rgba(25,10,6,.55)'; g.lineWidth = 1; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); } for (let j = 0; j <= 4; j++) { g.beginPath(); g.moveTo(0, j * 128); g.lineTo(1024, j * 128); g.stroke(); }
  }, 1);
  MAT.rouille = () => m('#ffffff', { ...deux, roughness: 0.75, metalness: 0.25, map: rouille() });
  /** z vers la Halle aux sucres, x vers l'ouest. Grande piste au fond, bloc blanc des loges, petite piste vitrée devant. */
  const patinoire = (loin) => {
    const D = new Dessin(), W = 26.8;
    const paroi = (a, b, y0, y1) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); D.face('rouille', [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [[0, y0], [l, y0], [l, y1], [0, y1]].map(([u, v]) => [(u / 19.2) * 1.76, (v / 9.6) * 1.76])); };
    // Grande piste
    bloc(D, [[-W + 0.5, -39], [W - 0.5, -39], [W - 0.5, -107.5], [-W + 0.5, -107.5]], 0, 11.9, 'verre', 'blanc');
    paroi([W, -39], [W, -108], 3.1, 13); paroi([W, -108], [-W, -108], 2.4, 13); paroi([-W, -39], [-W, -92], 3.1, 13); paroi([-W, -92], [-W, -108], 0.3, 13); D.face('rouille', [-W, 3.1, -80], [-W, 3.1, -92], [-W, 0.3, -92], [-W, 3.1, -80], [[0, 0], [1, 0], [1, 1], [0, 0]]);
    for (const [x0, z0, l, ry] of [[-W, -73.5, 69, PI / 2], [W, -73.5, 69, PI / 2], [0, -108, 2 * W, 0]]) { D.boite('plomb', l, 0.16, 0.3, x0, 13, z0, ry); D.boite('socle', l, 0.35, 0.5, x0, 0, z0, ry); }
    // Loges et accueil : bloc blanc, et sa grande vitrine en porte-à-faux côté parvis
    bloc(D, [[-W + 1, -25], [W + 0.6, -25], [W + 0.6, -39], [-W + 1, -39]], 0, 16.4, 'blanc', 'blanc'); bloc(D, [[W - 8, -26], [W + 0.7, -26], [W + 0.7, -38], [W - 8, -38]], 16.4, 17.3, 'blanc', 'blanc');
    if (!loin) for (let i = 0; i < 6; i++) D.boite('inox', 1.6, 0.5, 1.6, W - 6 + (i % 3) * 2.2, 17.3, -34 + Math.floor(i / 3) * 3);
    { const E = D.sous(-W, -32, -PI / 2), w = 12.4; // vue depuis le parvis, à l'est
      E.boite('blanc', w, 12.8, 5, 0, 4, -1.1); for (const u of [-1, 1]) E.boite('blanc', 0.35, 12.8, 0.6, u * (w / 2 - 0.17), 4, 1.5); for (const y of [4, 16.45]) E.boite('blanc', w, 0.35, 0.6, 0, y, 1.5);
      E.mur('vitrage', [-w / 2 + 0.35, 1.45], [w / 2 - 0.35, 1.45], 4.35, 16.45); const nv = 8; for (let i = 1; i < nv; i++) E.boite('inox', 0.08, 12.1, 0.12, -w / 2 + 0.35 + ((w - 0.7) * i) / nv, 4.35, 1.5); for (const y of [7.4, 10.4, 13.4]) E.boite('inox', w - 0.7, 0.08, 0.12, 0, y, 1.5);
      E.k.plane(6.6, 1.05, O.sign('PATINOIRE', '#5b7681', '#1c2226', 768, 122), -2.1, 15.5, 1.6); E.k.plane(4.8, 0.6, O.sign('Michel Raffoux', '#5b7681', '#1c2226', 768, 96), -3, 14.6, 1.6);
      rideau(E, [-w / 2, 0.2], [w / 2, 0.2], 0, 4, 1.8, 1, loin, 'verre', 'noir'); }
    rideau(D, [W + 0.7, -28], [W + 0.7, -36], 0.2, 3.4, 1.6, 1, loin, 'verre', 'noir');
    // Petite piste : 45 m de verre face à la Halle, flancs abrités par des écrans de rouille et leurs brise-soleil
    bloc(D, [[-23.4, -0.4], [23.4, -0.4], [23.4, -25], [-23.4, -25]], 0, 9.8, 'blanc', 'blanc'); rideau(D, [-22.6, -0.2], [22.6, -0.2], 0.2, 9.4, 2.25, 3, loin, 'vitrage', 'inox'); D.boite('blanc', 53.6, 0.5, 1, 0, 9.6, -0.3); for (const u of [-1, 1]) D.boite('blanc', 0.5, 9.7, 1, u * 23, 0, -0.3);
    for (const u of [-1, 1]) { paroi([u * W, 0], [u * W, -25], 2.8, 10.1); D.boite('plomb', 0.25, 0.16, 25, u * W, 10.1, -12.5); if (!loin) for (let i = 0; i < 16; i++) D.boite('blanc', 3.5, 0.35, 0.18, u * 25.1, 9.6, -0.8 - i * 1.55); for (let i = 0; i < 5; i++) D.boite('inox', 0.2, 9.8, 0.2, u * (W - 0.2), 0, -1 - i * 5.8); }
    return O.fusion(D.fin());
  };

  // ————— Villas et commerces de la digue de Malo —————
  /**
   * Façades balnéaires relevées sur photos : b brique ou enduit du mur, p encadrements, a accent, c couronnement. L'emprise, la largeur
   * et la hauteur de chaque maison sont celles de l'IGN ; l'ordre des styles le long de la digue, lui, est supposé.
   */
  const DIGUE = [
    { b: 'brique', p: '#e8e2d2', a: '#ffffff', c: 'gradins', raies: true }, { b: 'cremeBrique', p: '#e9e4d3', a: '#5f9f98', c: 'bulbe', raies: true }, { b: 'brique', p: '#e8e2d2', a: '#ffffff', c: 'flamand' },
    { b: '#ddd5bd', p: '#efeadb', a: '#1d1f21', c: 'pointe' }, { b: '#dcdad5', p: '#f2f0ec', a: '#cf9d9a', c: 'gradins' }, { b: '#d8cfb2', p: '#efe9d6', a: '#4d6a55', c: 'colombage' },
    { b: '#d5d3cd', p: '#f0eee9', a: '#5c7a86', c: 'moderne' }, { b: '#86b4c8', p: '#f2f4f3', a: '#ffffff', c: 'corniche' },
  ];
  MAT.tuileNoire = () => m('#2f2d2e', { ...deux, roughness: 0.7, map: ardoise() });
  MAT.cremeBrique = () => m('#cfc39c', { ...deux, roughness: 0.92, map: briques() });
  /** Couleurs des devantures de la digue : fond, lettres. Le nom vient d'OpenStreetMap ; sans nom relevé, la vitrine reste sans enseigne. */
  const DEVANTS = [['#f2efe8', '#c4201c'], ['#1f3a34', '#e8c979'], ['#c4201c', '#ffffff'], ['#e8b84a', '#2a2018'], ['#1c2f4a', '#ffffff'], ['#d9a21c', '#a51d18'], ['#e7dfd0', '#5a3a2a'], ['#22636f', '#ffffff']];
  /** Façade sur la mer : largeur L, de y0 (toit de ce qui est devant) à hm (égout), t hauteur du bâtiment, st style, g graine. Repère : x le long du mur depuis son milieu, z vers la mer. */
  const villa = (k, { L, y0, hm, t, st, g, nom = '' }) => {
    const D = new Dessin();
    if (st >= DIGUE.length) { RECONNUES[st - DIGUE.length](D, L, hm); k.g.add(D.fin()); return; }
    const S = DIGUE[st], w = L / 2, al = (n) => { const v = Math.sin(g * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
    const balustrade = (x, l, y, z) => { D.boite('#efece4', l, 0.13, 0.24, x, y + 0.84, z); D.boite('#efece4', l, 0.1, 0.22, x, y, z); const n = Math.max(2, Math.round(l / 0.24)); for (let i = 0; i <= n; i++) D.boite('#efece4', 0.09, 0.76, 0.1, x - l / 2 + (l * i) / n, y + 0.09, z); };
    const fer = (x, l, y, z) => { D.boite('noir', l, 0.05, 0.06, x, y + 0.95, z); const n = Math.max(2, Math.round(l / 0.13)); for (let i = 0; i <= n; i++) D.boite('noir', 0.025, 0.95, 0.025, x - l / 2 + (l * i) / n, y, z); };
    const garde = (x, l, y, z) => (S.a === '#1d1f21' ? fer(x, l, y, z) : S.c === 'moderne' ? (D.boite('verriere', l, 0.9, 0.05, x, y + 0.05, z), D.boite('inox', l, 0.06, 0.08, x, y + 0.95, z)) : balustrade(x, l, y, z));
    const baie = (x, y, l, h, arc, z = 0.03) => {
      D.boite(S.p, l + 0.3, h + 0.28, 0.1, x, y - 0.12, z); D.boite('verre', l, h, 0.08, x, y, z + 0.05); if (arc) { D.demi(S.p, x, y + h, l / 2 + 0.16, z + 0.06, 12); D.demi('verre', x, y + h, l / 2, z + 0.11, 12); }
      const n = Math.max(2, Math.round(l / 0.75)); for (let i = 0; i <= n; i++) D.boite('#f4f3ef', 0.07, h, 0.06, x - l / 2 + (l * i) / n, y, z + 0.1); D.boite('#f4f3ef', l, 0.06, 0.06, x, y + h * 0.7, z + 0.1);
    };
    /** Bow-window blanc, à trois faces vitrées. */
    const bow = (x, y, l, h, d) => { D.boite('#efece4', l, h, d, x, y, d / 2); for (const v of [0, h - 0.18]) D.boite(S.a === '#1d1f21' ? S.p : S.a, l + 0.24, 0.18, d + 0.14, x, y + v, d / 2); D.boite('verre', l - 0.3, h - 1.35, 0.06, x, y + 0.95, d + 0.01); for (const u of [-1, 1]) D.boite('verre', 0.06, h - 1.35, d - 0.26, x + u * (l / 2 + 0.01), y + 0.95, d / 2); const n = Math.round(l / 0.7); for (let i = 1; i < n; i++) D.boite('#f4f3ef', 0.07, h - 1.35, 0.08, x - l / 2 + (l * i) / n, y + 0.95, d + 0.02); D.boite('#f4f3ef', l - 0.3, 0.06, 0.08, x, y + h - 0.95, d + 0.02); };
    const store = (x, l, y, c) => { const E = D.sous(x, 0); for (let i = 0; i < 6; i++) { const a = -l / 2 + (l * i) / 6, b = a + l / 6; E.face(i % 2 ? c : '#f3f1ea', [a, y, 1.35], [b, y, 1.35], [b, y + 0.6, 0.15], [a, y + 0.6, 0.15]); E.face(i % 2 ? c : '#f3f1ea', [a, y - 0.22, 1.36], [b, y - 0.22, 1.36], [b, y, 1.36], [a, y, 1.36]); } };
    // Rez-de-chaussée : commerce, ou garage et porte sous une terrasse à balustres
    let bas = y0;
    if (y0 < 0.6 && hm > 2.6) {
      bas = Math.min(3.6, hm); const commerce = nom || al(1) < 0.5 || hm < 5;
      if (commerce) { const e = [nom.toUpperCase(), ...DEVANTS[Math.floor(al(2) * DEVANTS.length)]], l = L - 0.3; D.boite(e[1], l, bas - 0.12, 0.12, 0, 0, 0.05); D.boite('verre', l - 0.4, 1.95, 0.08, 0, 0.35, 0.11); const n = Math.max(2, Math.round(l / 1.5)); for (let i = 0; i <= n; i++) D.boite('#f0eee8', 0.08, 2.2, 0.1, -l / 2 + 0.2 + ((l - 0.4) * i) / n, 0.2, 0.14); const h = Math.min(0.72, bas - 2.6), lp = Math.min(l * 0.94, h * e[0].length * 0.55); if (h > 0.25 && nom) D.k.plane(lp, h, O.sign(e[0], e[1], e[2], Math.round((96 * lp) / h / 32) * 32, 96), 0, bas - 0.2 - h / 2, 0.36); if (al(3) < 0.6 && L > 3) store(0, l, Math.min(2.1, bas - 1.2), e[1] === '#f2efe8' ? '#2f6fae' : e[1]); }
      else { const l = Math.min(2.7, L * 0.45); D.boite('#efece4', l, 2.3, 0.1, -w + 0.4 + l / 2, 0, 0.05); for (let i = 1; i < 5; i++) D.boite('socle', l - 0.1, 0.04, 0.03, -w + 0.4 + l / 2, i * 0.46, 0.11); D.boite(['#23508f', '#3c5a47', '#6e2a24', '#efece4'][Math.floor(al(4) * 4)], 0.95, 2.15, 0.1, w - 0.95, 0, 0.06); D.boite(S.p, 1.25, 0.18, 0.2, w - 0.95, 2.2, 0.06); if (L > 6) baie(w - 2.8, 0.95, 1.2, 1.2); }
      D.boite(S.p, L, 0.26, 0.4, 0, bas - 0.2, 0.12);
      if (hm < 5) { if (L > 2.5) garde(0, L - 0.1, hm + 0.02, -0.12); k.g.add(D.fin()); return; }
    } else if (hm < 5) { if (hm - y0 > 0.4) { D.boite(S.p, L, 0.16, 0.3, 0, hm - 0.12, 0.05); if (L > 2.5 && y0 < 0.6) garde(0, L - 0.1, hm + 0.04, -0.12); } k.g.add(D.fin()); return; }
    // Étages
    const n = Math.max(1, Math.round((hm - bas - 0.35) / 3)), hf = (hm - bas - 0.35) / n, nb = Math.max(1, Math.round(L / 2.9)), tr = L / nb, cote = al(5) < 0.5 ? 0 : nb - 1;
    if (S.c === 'moderne') {
      for (let e = 0; e < n; e++) { const y = bas + e * hf; D.boite('verre', L - 0.7, hf - 0.75, 0.08, 0, y + 0.35, 0.03); const m0 = Math.max(2, Math.round(L / 1.3)); for (let i = 0; i <= m0; i++) D.boite('#f0eee9', 0.09, hf - 0.75, 0.1, -w + 0.35 + ((L - 0.7) * i) / m0, y + 0.35, 0.07); if (e || y0 > 1) { D.boite(S.p, L - 0.2, 0.2, 1.25, 0, y + 0.02, 0.62); garde(0, L - 0.3, y + 0.22, 1.18); } }
      for (const u of [-1, 1]) D.boite(S.p, 0.25, hm - bas, 0.5, u * (w - 0.12), bas, 0.2); D.boite(S.p, L, 0.5, 0.4, 0, hm - 0.2, 0.05); k.g.add(D.fin()); return;
    }
    for (let e = 0; e < n; e++) {
      const y = bas + e * hf; if (e) D.boite(S.p, L, 0.16, 0.14, 0, y - 0.05, 0.04);
      for (let i = 0; i < nb; i++) {
        const x = -w + tr * (i + 0.5), l = Math.min(tr - 0.9, 1.5), grand = i === cote && tr > 2.1;
        if (grand && e === 0 && n > 1) bow(x, y + 0.08, Math.min(tr - 0.25, 3.2), hf - 0.1, 0.85);
        else if (grand) { const r = Math.min(tr - 0.7, 2.4), arc = e === 1 && al(6) < 0.7 && hf > 2.6; baie(x, y + 0.35, r, hf - (arc ? 0.95 + r / 2 : 0.95), arc); D.boite(S.p, r + 0.7, 0.16, 0.85, x, y + 0.02, 0.42); garde(x, r + 0.6, y + 0.18, 0.78); }
        else if (l > 0.55) baie(x, y + 0.85, l, Math.max(0.9, Math.min(1.65, hf - 1.35)), false);
      }
    }
    if (S.raies) for (let y = bas + 0.5, j = 0; y < hm - 0.5; y += 0.52, j++) { for (const u of [-1, 1]) D.boite(S.p, j % 2 ? 0.7 : 0.42, 0.24, 0.07, u * (w - (j % 2 ? 0.35 : 0.21)), y, 0.03); }
    D.boite(S.p, L + 0.06, 0.24, 0.4, 0, hm - 0.12, 0.12);
    if (L < 3.4) { k.g.add(D.fin()); return; }
    // Couronnement
    const lg = Math.min(L * 0.92, 7.5), H = Math.min(4.6, Math.max(2.4, t - hm + 1.4), lg * 0.75), xg = L > 9 ? (cote ? 1 : -1) * (w - lg / 2 - 0.2) : 0, E = D.sous(xg, 0.02);
    if (S.c === 'gradins') {
      const m0 = 5, p = []; for (let i = 0; i < m0; i++) { const a = (lg / 2) * (1 - i / m0), y = hm + (H * i) / m0, z = hm + (H * (i + 1)) / m0; p.push([a, y], [a, z]); } E.plaque(S.b, [...p.map(([a, y]) => [-a, y]), ...p.reverse()], 0); E.plaque(S.b, [...p.map(([a, y]) => [a, y]), ...[...p].reverse().map(([a, y]) => [-a, y])], -0.35);
      for (let i = 0; i < m0; i++) for (const u of [-1, 1]) { const a = (lg / 2) * (1 - (i + 0.5) / m0); E.boite(S.p, lg / m0 / 2 + 0.12, 0.14, 0.5, u * a, hm + (H * (i + 1)) / m0, -0.17); E.boite(S.b, 0.06, H / m0, 0.36, u * (lg / 2) * (1 - i / m0), hm + (H * i) / m0, -0.17); }
      E.boite(S.b, 0.5, 0.6, 0.4, 0, hm + H, -0.17); E.boite(S.p, 0.62, 0.12, 0.5, 0, hm + H + 0.6, -0.17); const q = E; baieSur(q, S, 0, hm + 0.5, 0.95, Math.min(1.5, H * 0.42));
    } else if (S.c === 'colombage') {
      const f = [[-lg / 2 - 0.3, hm - 0.1], [lg / 2 + 0.3, hm - 0.1], [0, hm + H + 0.6]]; E.plaque(S.b, f, 0.02); for (const u of [-1, 1]) { E.k.bar([u * (lg / 2 + 0.45), hm - 0.25, 0.2], [0, hm + H + 0.75, 0.2], 0.17, matiere(S.a), 4); E.face('tuile', [u * (lg / 2 + 0.5), hm - 0.2, 0.3], [0, hm + H + 0.85, 0.3], [0, hm + H + 0.85, -1.6], [u * (lg / 2 + 0.5), hm - 0.2, -1.6]); }
      for (let i = -3; i <= 3; i++) { const x = (i * lg) / 7.4, h = (H + 0.4) * (1 - Math.abs(x) / (lg / 2 + 0.3)); if (h > 0.4) E.boite('#7b6a55', 0.13, h, 0.06, x, hm, 0.05); } for (const v of [0.02, 0.36]) E.boite('#7b6a55', lg * (1 - v) * 0.94, 0.14, 0.07, 0, hm + H * v, 0.05); baieSur(E, S, 0, hm + 0.35, 1.3, Math.min(1.15, H * 0.36));
    } else if (S.c !== 'corniche') { // lucarne de pierre, coiffée selon le style
      const l = Math.min(2.3, lg * 0.45), h = 1.9; E.boite(S.c === 'flamand' ? S.b : S.p, l, h, 1.5, 0, hm, -0.6); baieSur(E, S, 0, hm + 0.35, l * 0.5, 1.05, 0.17);
      if (S.c === 'flamand') { E.plaque(S.p, [[-l * 0.62, hm + h], [l * 0.62, hm + h], [l * 0.42, hm + h + 0.5], [l * 0.3, hm + h + 0.6], [l * 0.28, hm + h + 1.1], [0, hm + h + 1.5], [-l * 0.28, hm + h + 1.1], [-l * 0.3, hm + h + 0.6], [-l * 0.42, hm + h + 0.5]], 0.16); E.boite(S.p, l + 0.3, 0.16, 1.7, 0, hm + h - 0.05, -0.6); E.k.add(new X.SphereGeometry(0.16, 8, 6), matiere(S.p), 0, hm + h + 1.65, 0.1); }
      else if (S.c === 'bulbe') { const p = [[l * 0.62, 0], [l * 0.7, 0.35], [l * 0.6, 0.8], [l * 0.33, 1.25], [l * 0.13, 1.65], [0.05, 2.3], [0, 2.9]].map((q) => new X.Vector2(...q)); E.k.add(new X.LatheGeometry(p, 14), MAT.plomb(), 0, hm + h, -0.55); }
      else { const c = E.k.add(new X.ConeGeometry(l * 0.74, 2, 4), MAT.plomb(), 0, hm + h + 1, -0.55); c.rotation.y = PI / 4; E.k.cyl(0.03, 0.8, MAT.plomb(), 0, hm + h + 2.3, -0.55, 'y', 0.02, 4); }
      if (L > 5) balustrade(0, L * 0.98, hm + 0.12, 0.2);
    } else { D.boite(S.p, L + 0.1, 0.5, 0.55, 0, hm + 0.1, 0.1); for (let i = 0; i < L / 0.5; i++) D.boite(S.p, 0.16, 0.2, 0.3, -w + 0.25 + i * 0.5, hm - 0.3, 0.2); }
    if (al(7) < 0.6) { const x = (cote ? -1 : 1) * (w - 0.6); D.boite('brique', 0.8, 2.2, 0.6, x, hm + 0.6, -2.2); D.boite('pierre', 0.95, 0.14, 0.75, x, hm + 2.8, -2.2); }
    k.g.add(D.fin());
  };
  const baieSur = (E, S, x, y, l, h, z = 0.06) => { E.boite(S.p, l + 0.28, h + 0.26, 0.1, x, y - 0.12, z); E.boite('verre', l, h, 0.08, x, y, z + 0.05); E.boite('#f4f3ef', 0.07, h, 0.06, x, y, z + 0.1); };

  /**
   * Grand Hôtel de Malo (Radisson Blu, 2022) : barre blanche à bouts ronds sur un socle d'arcades, coursives, et couronne de pignons doublés
   * de terre cuite. z vers la mer, x vers l'ouest.
   */
  MAT.terre = () => m('#a4553d', { ...deux, roughness: 0.85 });
  MAT.lait = () => m('#e6e4df', { ...deux, roughness: 0.7 });
  MAT.or = () => m('#a98a52', { ...deux, roughness: 0.5, metalness: 0.35 });
  MAT.zinc = () => m('#7d848a', { ...deux, roughness: 0.5, metalness: 0.4 });
  const grandHotel = (loin) => {
    const D = new Dessin();
    /** Travées d'un contour à bouts ronds : [milieu x, z, orientation, largeur, rond]. */
    const travees = (x0, x1, r, pas, rond0 = true) => {
      const l = [], n = Math.round((x1 - x0) / pas), p = (x1 - x0) / n, k = Math.max(4, Math.round((PI * r) / pas));
      for (let i = 0; i < n; i++) for (const s of [1, -1]) l.push([x0 + p * (i + 0.5), s * r, s > 0 ? 0 : PI, p, false]);
      for (const [cx, s] of rond0 ? [[x1, 1], [x0, -1]] : [[x1, 1]]) for (let i = 0; i < k; i++) { const a = s * ((PI * (i + 0.5)) / k), R = r * Math.cos(PI / k / 2); l.push([cx + Math.sin(a) * R, Math.cos(a) * R, a, 2 * r * Math.sin(PI / k / 2), R]); }
      return l;
    };
    const contour = (x0, x1, r, rond0 = true) => { const l = [], N = 16; for (let i = 0; i <= N; i++) l.push([x1 + Math.sin((PI * i) / N) * r, Math.cos((PI * i) / N) * r]); if (rond0) for (let i = 0; i <= N; i++) l.push([x0 - Math.sin((PI * i) / N) * r, -Math.cos((PI * i) / N) * r]); else l.push([x0, -r], [x0, r]); return l; };
    // Socle d'arcades vitrées
    bloc(D, contour(-66.5, 56.8, 9.2, false), 0, 4.9, 'verre', 'beton'); bloc(D, contour(-66.8, 57, 10, false), 4.15, 5.05, 'lait', 'beton'); bloc(D, contour(-66.9, 57, 10.15, false), 5.05, 5.4, 'or', 'beton');
    for (const [x, z, ry, w, R] of travees(-66.8, 57, 10, 4.5, false)) {
      const E = D.sous(x, z, ry), a = w / 2 - 0.42, arc = Array.from({ length: 9 }, (_, i) => [-a * Math.cos((i * PI) / 8), 2.75 + 1.15 * Math.sin((i * PI) / 8)]);
      E.plaque('lait', [[-w / 2, 0], [-a, 0], [-a, 2.75], ...arc, [a, 2.75], [a, 0], [w / 2, 0], [w / 2, 4.3], [-w / 2, 4.3]], 0); if (loin) continue;
      for (const u of [-1, 1]) E.boite('lait', 0.5, 3, 0.35, u * (w / 2), 0, 0.02); for (const u of [-a, 0, a]) E.boite('or', 0.08, 3.6, 0.1, u, 0.1, -0.6); E.boite('or', 2 * a, 0.08, 0.1, 0, 2.7, -0.6);
    }
    D.mur('lait', [-66.8, -10], [-66.8, 10], 0, 5);
    // Étages : noyau en retrait, coursives, montants, puis pignons
    bloc(D, contour(-55.4, 53.4, 5.9), 5.2, 7.9, 'briqueRose', 'beton'); bloc(D, contour(-55.4, 53.4, 5.8), 7.9, 15.4, 'lait', 'beton');
    for (const y of [7.75, 10.65, 13.55]) bloc(D, contour(-55.4, 53.4, 7.65), y - 0.2, y + 0.12, 'lait', 'lait');
    for (const [x, z, ry, w, R] of travees(-55.4, 53.4, 7.6, 4.2)) {
      const E = D.sous(x, z, ry), h = w / 2, B = 15.35, F = 18.1;
      for (const y of [7.55, 10.45, 13.35]) { E.boite('lait', w + 0.05, 1.05, 0.14, 0, y, 0.05); if (!loin) { E.boite('inox', w, 0.05, 0.05, 0, y + 1.25, 0.05); E.boite('beton', w - 0.4, 0.04, 0.03, 0, y + 0.5, 0.13); } }
      for (const u of [-1, 1]) E.boite('lait', 0.16, B - 7.5, 0.3, u * h, 7.5, 0.02);
      const zf = R ? 5.98 - R : -1.68;
      for (const y of [5.5, 7.9, 10.8]) { E.boite('verre', w * 0.55, 1.9, 0.1, 0, y + 0.1, zf); if (!loin) { E.boite('lait', 0.08, 1.9, 0.12, 0, y + 0.1, zf + 0.02); if (y > 7) E.boite('terre', 0.12, 2.7, 1.5, h - 0.12, y - 0.1, -0.85); } }
      // Pignon : cadre blanc, dessous de terre cuite, verrière en retrait
      for (const u of [-1, 1]) { E.k.bar([u * h, B, 0], [0, F, 0], 0.24, MAT.lait(), 4); E.face('terre', [u * h, 13.7, 0], [u * h, 13.7, -1.6], [u * h, B, -1.6], [u * h, B, 0]); E.face('terre', [u * h, B - 0.1, 0], [0, F - 0.15, 0], [0, F - 0.15, -1.6], [u * h, B - 0.1, -1.6]); }
      E.plaque('vitrage', [[-h * 0.93, 13.7], [h * 0.93, 13.7], [h * 0.93, B - 0.25], [0, F - 0.35], [-h * 0.93, B - 0.25]], -1.5);
      if (!loin) { for (const u of [-0.5, 0, 0.5]) E.boite('lait', 0.08, F - 0.4 - 13.7 - Math.abs(u) * 2.4, 0.08, u * h * 1.8, 13.7, -1.45); E.boite('lait', w * 0.9, 0.08, 0.08, 0, B - 0.3, -1.45); }
      const c = R ? [0, 17.2, -R] : null;
      for (const u of [-1, 1]) { const a = [u * h, B, 0], f = [0, F, 0]; if (c) E.face('zinc', a, f, c, c); else E.face('zinc', a, f, [0, F, -7.6], [u * h, B, -7.6]); }
    }
    D.boite('inox', 34, 1.6, 1.8, 6, 17.6, 0); D.boite('lait', 7, 2.4, 3, 34, 17, 0);
    { const E = D.sous(57 + Math.sin(1.15) * 10, Math.cos(1.15) * 10, 1.15); E.k.plane(3.6, 0.62, O.sign('L’OPALE', '#e6e4df', '#7c5f31', 512, 88), 0, 4.42, 0.2); }
    D.k.plane(9, 0.7, O.sign('GRAND HÔTEL', '#e6e4df', '#2b3440', 1024, 80), 12, 4.5, 10.2); D.boite('lait', 12, 0.3, 3, 12, 3.95, 11.4); for (const u of [-5, 5]) D.boite('lait', 0.3, 4, 0.3, 12 + u, 0, 12.6);
    // Résidence accolée, à l'est, en retour vers la ville
    bloc(D, [[-63.3, -6.7], [-48, -6.7], [-48, -46.9], [-63.3, -46.9]], 0, 15.4, 'lait', 'beton');
    for (const [x, z, ry, l] of [[-63.3, -26.8, -PI / 2, 40.2], [-48, -28.3, PI / 2, 37], [-55.6, -46.9, PI, 15.3]]) { const E = D.sous(x, z, ry), n = Math.round(l / 4.2); for (let i = 0; i < n; i++) for (const y of [0.4, 3.5, 6.5, 9.5, 12.4]) { const u = -l / 2 + (l * (i + 0.5)) / n; E.boite('verre', 2.2, y < 1 ? 2.3 : 1.9, 0.08, u, y, 0.05); if (y > 1) { E.boite('lait', 3.2, 1, 0.12, u, y - 0.1, 1.05); E.boite('lait', 3.2, 0.18, 1.1, u, y - 0.2, 0.55); E.boite('terre', 0.12, 2.6, 1, u + 1.5, y - 0.1, 0.5); } } }
    return O.fusion(D.fin());
  };

  /** Maisons de la digue reconnues sur photo, du 73 au 79 environ. D : dessin de la façade ; L, hm : largeur et égout. */
  const RECONNUES = [
    // 8. Hôtel Le Merveilleux : brique crème, quatre baies doubles à volets noirs, longue lucarne dans la tuile noire
    (D, L, hm) => {
      const f = hm / 9.7, xs = [-4.85, -1.6, 1.65, 4.9].map((x) => (x * L) / 14.6);
      for (const y of [4.6 * f, 7.4 * f]) { D.boite('#f1efe9', L * 0.92, 0.14, 0.22, 0, y - 0.16, 0.05); D.boite('#f1efe9', L * 0.92, 0.12, 0.16, 0, y + 1.8 * f, 0.04); for (const x of xs) { D.boite('verre', 2.15, 1.75 * f, 0.08, x, y, 0.06); for (const u of [-1.08, 0, 1.08]) D.boite('#f4f3ef', 0.12, 1.75 * f, 0.12, x + u, y, 0.07); for (const u of [-1.42, 1.42]) D.boite('noir', 0.42, 1.8 * f, 0.08, x + u, y - 0.02, 0.06); D.boite('noir', 2.1, 0.05, 0.05, x, y + 0.6, 0.22); } }
      D.boite('#f1efe9', L, 0.25, 0.5, 0, hm - 0.15, 0.15); D.boite('#f1efe9', L - 0.3, 3.7 * f, 0.14, 0, 0, 0.04); D.boite('verre', L - 1.2, 2.5, 0.1, 0, 0.75, 0.1); for (let i = 0; i <= 9; i++) D.boite('#f4f3ef', 0.1, 2.9, 0.14, -L / 2 + 0.6 + ((L - 1.2) * i) / 9, 0.5, 0.13); D.boite('#86aabb', L - 1.2, 0.6, 0.12, 0, 0.15, 0.1);
      D.boite('#f1efe9', 3.4, 3, 0.7, 0.3, 0, 0.35); D.boite('noir', 1.5, 2.3, 0.1, 0.3, 0, 0.72); D.k.plane(3.6, 0.55, O.sign('Merveilleux', '#c9bb8c', '#4a4334', 512, 80), 0.2, 4.12 * f, 0.08);
      const w = L / 2 - 0.05, hr = hm + 5.1; D.pan([-w, hm, 0], [w, hm, 0], [w, hr, -5.6], [-w, hr, -5.6], 'tuileNoire'); for (const u of [-w, w]) D.face('cremeBrique', [u, hm, 0], [u, hm, -5.6], [u, hr, -5.6], [u, hr, -5.6]);
      D.boite('cremeBrique', L * 0.79, 1.9, 3, 0, hm + 0.55, -2.4); D.boite('noir', L * 0.82, 0.16, 3.3, 0, hm + 2.4, -2.4); D.boite('#f1efe9', L * 0.8, 0.14, 0.2, 0, hm + 0.6, -0.85); for (const x of xs) { D.boite('verre', 2, 1.1, 0.08, x * 0.94, hm + 0.95, -0.88); for (const u of [-1, 0, 1]) D.boite('#f4f3ef', 0.12, 1.15, 0.1, x * 0.94 + u, hm + 0.93, -0.87); }
      for (const [x, w] of [[-4.6, 1.4], [0, 2.7], [4.9, 1.3]]) D.boite('verre', w, 0.1, 1.1, x, hm + 3.72, -4.0, 0, 0.74); for (const u of [-1, 1]) D.boite('brique', 0.7, 1.3, 1, u * (L / 2 - 0.5), hm + 4.4, -5.4);
    },
    // 9. Les Embruns : enduit blanc, bow-window arrondi sous calotte brune, grande baie en fer à cheval sous un pignon galbé
    (D, L, hm) => {
      const w = L / 2, b = '#ece9e2', T = hm, p = [[-w, 0], [w, 0], [w, 1.1], [w * 0.8, 1.9], [w * 0.5, 2.9], [w * 0.28, 4], [w * 0.16, 4.6], [-w * 0.16, 4.6], [-w * 0.28, 4], [-w * 0.5, 2.9], [-w * 0.8, 1.9], [-w, 1.1]].map(([x, y]) => [x, T - 0.3 + y]);
      D.plaque(b, p, 0.06); D.plaque(b, [...p].reverse(), -0.3); for (let i = 2; i < p.length - 1; i++) D.k.bar([...p[i], -0.1], [...p[i + 1], -0.1], 0.16, matiere('#f4f2ec'), 5);
      const arc = (r, y, mat, z) => D.k.add(new X.CircleGeometry(r, 26, -0.6, PI + 1.2), matiere(mat), 0, y, z); arc(1.72, T - 0.2, '#b59a56', 0.09); arc(1.52, T - 0.2, '#f4f2ec', 0.11); arc(1.35, T - 0.2, 'verre', 0.13); for (const u of [-0.45, 0.45]) D.boite('#f4f2ec', 0.1, 2.3, 0.06, u, T - 1, 0.15); D.boite('#f4f2ec', 2.9, 0.5, 0.5, 0, T - 1.35, 0.2);
      const K = D.k, ronde = (r, y0, y1, mat, r1 = r) => K.add(new X.CylinderGeometry(r1, r, y1 - y0, 18, 1, true, -PI / 2, PI), matiere(mat), 0, (y0 + y1) / 2, 0); const y2 = T - 3.6;
      ronde(1.62, 3.1, y2 - 0.9, b); ronde(1.95, y2 - 0.9, y2, '#6d3a2c', 1.75); ronde(1.66, y2, y2 + 2.1, 'verre'); ronde(1.8, y2 + 2.05, y2 + 2.4, '#f4f2ec'); ronde(1.8, y2, y2 + 0.25, '#f4f2ec'); for (let i = 0; i <= 6; i++) { const a = -PI / 2 + (PI * i) / 6; for (const [r, y0, h] of [[1.7, y2, 2.1], [1.66, 3.3, y2 - 4.4]]) K.box(0.14, Math.max(0.4, h), 0.14, matiere('#f4f2ec'), Math.sin(a) * r, y0 + h / 2, Math.cos(a) * r, a); }
      ronde(1.9, 2.85, 3.15, '#f4f2ec'); D.k.plane(1.7, 0.42, O.sign('LES EMBRUNS', '#ece9e2', '#2b2b2b', 512, 128), 0, 3.62, 1.68); D.boite('#f4f2ec', L - 0.3, 2.7, 0.1, 0, 0, 0.05); D.boite('#8f9698', 2.3, 2.2, 0.1, -0.9, 0, 0.1); D.boite('verre', 1, 2.1, 0.1, 1.5, 0, 0.1);
    },
    // 10. Villa Guile : brique ocre, trois arcs rouges, bow-window blanc, panneau cintré et pignon à épaulements
    (D, L, hm) => {
      const w = L / 2, o = '#c39a4e', p = [[-w, -0.3], [w, -0.3], [w, 0.5], [w * 0.74, 0.7], [w * 0.62, 1.5], [w * 0.42, 1.7], [w * 0.36, 2.5], [w * 0.14, 2.8], [w * 0.12, 3.9], [-w * 0.12, 3.9], [-w * 0.14, 2.8], [-w * 0.36, 2.5], [-w * 0.42, 1.7], [-w * 0.62, 1.5], [-w * 0.74, 0.7], [-w, 0.5]].map(([x, y]) => [x, hm + y]);
      D.plaque(o, p, 0.05); D.plaque(o, [...p].reverse(), -0.3); for (let i = 2; i < p.length - 1; i++) D.k.bar([...p[i], -0.12], [...p[i + 1], -0.12], 0.13, matiere('#6a635a'), 4); D.k.add(new X.SphereGeometry(0.2, 8, 6), matiere('#7a2f22'), 0, hm + 4.15, -0.1);
      for (let i = -1; i <= 1; i++) { D.boite('verre', 1.05, 1.7, 0.1, i * 1.5, 0.1, 0.07); D.demi('verre', i * 1.5, 1.8, 0.53, 0.13, 12); D.arc('brique', i * 1.5, 1.8, 0.53, 0.78, 0.14, 0.03, 10); }
      D.boite('#efece4', 3.5, 2.7, 0.75, 0, 2.9, 0.36); D.boite('verre', 3.1, 1.45, 0.06, 0, 4, 0.76); for (let i = 0; i < 6; i++) D.boite('#efece4', 0.13, 1.45, 0.1, -1.45 + i * 0.58, 4, 0.78); D.boite('#55595c', 3.9, 0.26, 1, 0, 5.6, 0.4); D.boite('#efece4', 3.7, 0.2, 0.9, 0, 2.8, 0.38);
      const y = Math.min(6.4, hm - 3.2); D.boite('#c9a45a', 2.9, hm - y - 1.4, 0.1, 0, y, 0.04); D.demi('#c9a45a', 0, hm - 1.4, 1.45, 0.095, 18); D.arc('brique', 0, hm - 1.4, 1.45, 1.75, 0.14, 0.02, 18); D.boite('#e4e2dc', 2.3, Math.max(1, hm - y - 2), 0.08, 0, y + 0.2, 0.1); D.k.plane(1.9, 0.5, O.sign('Villa Guile', '#e8dcb8', '#3a2a18', 512, 134), 0, hm - 0.95, 0.14); D.boite('#9a9a92', 1.1, 0.75, 0.08, 0, hm + 0.6, 0.09);
    },
    // 11. Immeuble bleu : trois étages de balcons blancs, frise à damier, fronton galbé sur la droite
    (D, L, hm) => {
      const w = L / 2, g = '#86aabb', q = (L * 0.98) / 4, hf = (hm - 3.1) / 3;
      D.boite('#4d6470', L - 0.2, 2.7, 0.1, 0, 0, 0.04); D.boite('verre', L * 0.5, 2, 0.1, -w * 0.3, 0.3, 0.08); D.boite('#e8e6e0', 1.1, 2.2, 0.1, w * 0.7, 0, 0.09); D.boite('#e8e6e0', L, 0.2, 0.3, 0, 2.75, 0.08);
      for (let e = 0; e < 3; e++) { const y = 3.1 + e * hf; for (const u of [-1, 1]) { D.boite('#eef0ef', 2.35, 2.3, 0.1, u * q, y + 0.1, 0.03); D.boite('verre', 2.05, 2.1, 0.08, u * q, y + 0.15, 0.07); D.boite('#eef0ef', 0.1, 2.1, 0.1, u * q, y + 0.15, 0.09); D.boite('verriere', 3, 0.85, 0.05, u * q, y + 0.35, 0.95); D.boite('inox', 3, 0.05, 0.07, u * q, y + 1.2, 0.95); } D.boite('#e9e8e3', L * 0.96, 0.42, 1, 0, y - 0.18, 0.5); for (const u of [-1, 0, 1]) D.boite('#eef0ef', 0.12, hf, 0.1, u * (w - 0.15), y, 0.03); }
      for (let j = 0; j < 2; j++) for (let i = 0; i < 22; i++) D.boite((i + j) % 2 ? '#f0f1ef' : '#4f8fb4', L / 22, 0.36, 0.1, -w + (L * (i + 0.5)) / 22, hm - 0.75 + j * 0.36, 0.05); D.boite('#f0f1ef', L + 0.1, 0.16, 0.3, 0, hm - 0.02, 0.08);
      const E = D.sous(w * 0.42, 0.05, 0, hm), p = [[-1.4, 0], [1.4, 0], [1.4, 0.9], [0.95, 1.2], [0.75, 1.9], [0.25, 2.2], [0, 2.7], [-0.25, 2.2], [-0.75, 1.9], [-0.95, 1.2], [-1.4, 0.9]]; E.plaque('#dfe7e9', p, 0); E.plaque('#dfe7e9', [...p].reverse(), -0.3); E.demi('#4f8fb4', 0, 1.15, 0.65, 0.04, 12); E.boite('#8d9a9f', 0.7, 0.75, 0.06, 0, 0.15, 0.03); for (const u of [-1.4, 0, 1.4]) E.k.add(new X.SphereGeometry(0.16, 8, 6), matiere('#f0f1ef'), u, u ? 1.05 : 2.85, -0.1);
      D.boite('vitrage', 2.2, 1.1, 1.6, -w * 0.5, hm + 0.05, -1); D.boite('#4f8fb4', 2.5, 0.14, 1.9, -w * 0.5, hm + 1.15, -1);
    },
    // 12. Quo Vadis : brique lie-de-vin, grande loggia Art nouveau blanche, comble d'ardoise
    (D, L, hm) => {
      const w = L / 2, b = '#efece5', y = Math.max(4.8, hm - 4), arc = (r, r1, z, mat, h = 0.18) => { const s = new X.Shape(); s.absarc(0, 0, r1, -0.75, PI + 0.75); s.absarc(0, 0, r, PI + 0.75, -0.75, true); D.k.add(new X.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 26 }), matiere(mat), 0, y + 1.7, z); };
      D.boite(b, L - 0.5, 2.1, 0.8, 0, 2.7, 0.38); D.boite('verre', L - 1.2, 1.3, 0.06, 0, 3.4, 0.8); for (let i = 0; i < 6; i++) D.boite(b, 0.12, 1.3, 0.1, -w + 0.75 + (i * (L - 1.5)) / 5, 3.4, 0.82); D.boite('#dcd9d0', L - 0.2, 0.5, 1.1, 0, 4.75, 0.45); D.k.plane(2.6, 0.5, O.sign('Quo Vadis', '#efece5', '#3a332c', 512, 100), 0, 3, 0.82);
      D.boite('verre', 2.6, 2.7, 0.08, 0, y + 0.4, 0.06); arc(1.55, 1.8, 0.05, b, 0.5); arc(1.05, 1.18, 0.1, '#7d9a5c', 0.1); for (const u of [-1, 1]) { D.boite(b, 0.22, 3.2, 0.4, u * 1.75, y - 0.1, 0.2); for (const v of [0.6, 1.2]) D.boite(b, 0.07, 2.6, 0.1, u * v, y + 0.4, 0.12); } D.boite(b, 3.9, 0.7, 0.8, 0, y - 0.15, 0.4); D.boite(b, L, 0.2, 0.4, 0, hm - 0.15, 0.1);
      D.pan([-w, hm, 0], [w, hm, 0], [w, hm + 3, -1.1], [-w, hm + 3, -1.1]); D.boite(b, 1.9, 2, 1.2, 0, hm + 0.3, -0.3); D.boite('verre', 1.2, 1.35, 0.1, 0, hm + 0.55, 0.3); D.boite(b, 0.08, 1.35, 0.1, 0, hm + 0.55, 0.33); D.boite(b, 2.6, 0.2, 1.7, 0, hm + 2.25, -0.2); D.boite('vitrage', L - 0.6, 1.2, 1.5, 0, hm + 3, -2.2); D.boite(b, L - 0.3, 0.15, 1.8, 0, hm + 4.2, -2.2);
      for (const u of [-1, 0, 1]) { D.boite('verre', 1.1, 1.6, 0.1, u * 1.6, 0.1, 0.06); D.demi('#6f9bb5', u * 1.6, 1.7, 0.55, 0.12, 12); D.arc(b, u * 1.6, 1.7, 0.55, 0.75, 0.12, 0.03, 10); }
    },
  ];

  // ————— Place du Général-de-Gaulle et Halles des Sœurs Blanches —————
  const marbre = () => texture('marbre-monument', 512, 512, (g) => { g.fillStyle = '#b9bcbd'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 6; y++) for (let x = -1; x < 4; x++) { const v = 226 + Math.floor(26 * Math.abs((Math.sin((x & 3) * 91.7 + y * 47.3) * 43758.5) % 1)); g.fillStyle = `rgb(${v},${v},${v + 1})`; g.fillRect(x * 128 + (y % 2) * 64 + 1, y * 85.33 + 1, 126, 83.4); } }, 1);
  Object.assign(MAT, {
    marbre: () => m('#e9ebeb', { ...deux, roughness: 0.55, map: marbre() }),
    verreVert: () => m('#5f8583', { ...deux, roughness: 0.08, metalness: 0.6, emi: '#ffe2b0', emissiveIntensity: 0.6 }),
    toleBrune: () => m('#5b3d31', { ...deux, roughness: 0.5, metalness: 0.35 }),
    tuileBrune: () => m('#6b463c', { ...deux, roughness: 0.8, map: ardoise() }),
    briqueRouge: () => m('#8e3d2d', { ...deux, roughness: 0.9, map: briques() }),
    briqueNoire: () => m('#3a383b', { ...deux, roughness: 0.6, map: briques() }),
    briqueBrune: () => m('#8a5440', { ...deux, roughness: 0.92, map: briques() }),
    faience: () => m('#dcdfe2', { ...deux, roughness: 0.3, map: briques() }),
    creme: () => m('#d9cfb6', { ...deux, roughness: 0.85 }),
    bleu: () => m('#1c67c2', { ...deux, roughness: 0.5 }),
    vertMenuiserie: () => m('#5f8a55', { ...deux, roughness: 0.6 }),
    solaire: () => m('#1d2b45', { ...deux, roughness: 0.2, metalness: 0.5 }),
    betonBrut: () => m('#94897a', { ...deux, roughness: 0.95 }),
    plinthe: () => m('#c9c8c4', { ...deux, roughness: 0.9 }),
  });
  /** Lettres découpées posées sur une façade, sur fond transparent. */
  const lettres = (E, t, w, h, x, y, z, c = '#f2f2ef', police = 'bold') => { const mat = m('#ffffff', { ...deux, transparent: true, alphaTest: 0.4, roughness: 0.6, map: texture(`lettres-${t}-${c}`, 512, Math.round((512 * h) / w), (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = c; g.font = `${police} ${H * 0.94}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, W / 2, H * 0.53, W * 0.98); }) }); return E.k.plane(w, h, mat, x, y, z); };

  /** Halles des Sœurs Blanches (Basalt Architecture, 2025) : grand toit brun à faible pente d'où sortent deux nefs de tuile. z vers le parvis, au sud. */
  const soeurs = (loin) => {
    const D = new Dessin(), W = 10.2, w = 9.6, Z = -64.4, y = (x, d = 0) => 5.9 - (Math.abs(x) / W) * 2 - d;
    for (const s of [-1, 1]) {
      D.pan(...(s < 0 ? [[-W, 3.9, Z], [-W, 3.9, 0], [0, 5.9, 0], [0, 5.9, Z]] : [[W, 3.9, 0], [W, 3.9, Z], [0, 5.9, Z], [0, 5.9, 0]]), 'toleBrune'); // toit bas
      D.pan(...(s < 0 ? [[-W, 3.35, Z], [-W, 3.35, 0], [0, 5.35, 0], [0, 5.35, Z]] : [[W, 3.35, 0], [W, 3.35, Z], [0, 5.35, Z], [0, 5.35, 0]]), 'toleBrune'); // sous-face
      D.boite('toleBrune', 0.14, 0.56, -Z, s * W, 3.34, Z / 2);
      if (!loin) for (let z = -0.6; z > Z; z -= 1.2) D.boite('noir', 0.16, 0.5, 0.03, s * W, 3.37, z);
    }
    const bandeau = [[-W, 3.34], [0, 5.34], [W, 3.34], [W, 3.92], [0, 5.92], [-W, 3.92]]; D.plaque('toleBrune', bandeau, 0.02); D.plaque('toleBrune', bandeau, Z - 0.02);
    if (!loin) for (let x = -W + 0.6; x < W; x += 0.6) for (const z of [0.04, Z - 0.04]) D.boite('noir', 0.03, 0.56, 0.03, x, y(x) - 0.56, z);
    // Les deux nefs, avec leur pignon creux à lames
    for (const [z0, z1] of [[-6.2, -30.6], [-35, -62.8]]) {
      const r = 6.4, e = 5.1, f = 8.7;
      D.pan([-r, e, z1], [-r, e, z0], [0, f, z0], [0, f, z1], 'tuileBrune'); D.pan([r, e, z0], [r, e, z1], [0, f, z1], [0, f, z0], 'tuileBrune');
      for (const s of [-1, 1]) D.mur('toleBrune', [s * r, z0], [s * r, z1], 4.4, e);
      for (const [z, d] of [[z0, 1], [z1, -1]]) {
        for (const s of [-1, 1]) D.k.bar([s * r, e - 0.2, z], [0, f - 0.2, z], 0.3, MAT.toleBrune(), 4);
        D.plaque('noir', [[-r, 4.4], [r, 4.4], [r, e], [0, f], [-r, e]], z - d * 1.1);
        if (!loin) for (let v = 5.3; v < f - 0.5; v += 0.28) D.boite('toleBrune', 2 * r * (1 - (v - e) / (f - e)) - 0.5, 0.06, 0.1, 0, v, z - d * 1);
      }
      for (const s of [-1, 1]) D.k.box(1.7, 0.08, z0 - z1 - 6, MAT.solaire(), s * 8.3, y(8.3) + 0.1, (z0 + z1) / 2, 0, 0, -s * 0.194); // panneaux solaires
    }
    // Façade vitrée du parvis, en retrait sous l'avancée du toit
    const zf = -2.6; D.plaque('verre', [[-w, 0], [w, 0], [w, y(w, 0.55)], [0, 5.35], [-w, y(w, 0.55)]], zf);
    for (let i = 0; i <= 12; i++) { const x = -w + i * 1.6; D.boite('noir', 0.12, y(x, 0.6), 0.2, x, 0, zf + 0.05); }
    D.boite('noir', 2 * w, 0.14, 0.2, 0, 2.7, zf + 0.05); for (const s of [-1, 1]) D.boite('plinthe', 4.6, 1.05, 0.3, s * 7.3, 0, zf + 0.05);
    lettres(D, 'HALLES', 3.4, 0.95, -1.4, 3.35, zf + 0.25); lettres(D, 'DES SŒURS BLANCHES', 3.4, 0.36, -1.4, 2.72, zf + 0.25);
    // Longs côtés : soubassement clair et verrière, puis béton brut vers le nord
    const zb = -48, zn = -62;
    for (const s of [-1, 1]) {
      const a = [s * w, zf], b = [s * w, zb], E = rideau(D, s > 0 ? a : b, s > 0 ? b : a, 1.05, 3.6, 1.75, 1, loin, 'verre', 'noir'); E.boite('plinthe', zf - zb, 1.05, 0.24, (zf - zb) / 2, 0, 0);
      D.mur('betonBrut', [s * w, zb], [s * w, zn], 0, 3.6); D.boite('plinthe', 0.12, 1.05, zb - zn, s * w, 0, (zb + zn) / 2);
      for (const z of [-20, -36]) D.boite('noir', 0.3, 2.5, 1.9, s * w, 0, z);
      if (s < 0) for (const z of [-56.5, -59]) D.boite('inox', 0.3, 2.1, 1.2, s * w, 0.05, z);
    }
    // Pignon nord : béton brut, fendu par l'entrée vitrée
    D.plaque('betonBrut', [[-w, 0], [w, 0], [w, y(w, 0.55)], [0, 5.35], [-w, y(w, 0.55)]], zn);
    { const E = D.sous(2.2, zn, PI); E.boite('plinthe', 2 * w, 1.05, 0.12, 2.2, 0, 0); E.boite('verre', 4.4, 4.3, 0.2, 0, 0, 0.05); for (let i = 0; i <= 4; i++) E.boite('noir', 0.1, 4.4, 0.3, -2.2 + i * 1.1, 0, 0.08); E.boite('noir', 4.4, 0.1, 0.3, 0, 2.6, 0.08); lettres(E, 'HALLES', 2.4, 0.7, 0, 3.3, 0.3); lettres(E, 'DES SŒURS BLANCHES', 2.4, 0.26, 0, 2.8, 0.3); }
    // Terrasse, massifs de graminées et parasols
    if (!loin) {
      for (let i = 0; i < 2; i++) D.boite('plinthe', 13.4, 0.15, 9.6 + (1 - i) * 0.4, 0, i * 0.15, 2.2 + (1 - i) * 0.2);
      for (const s of [-1, 1]) { D.boite('socle', 3.2, 0.5, 5, s * 8.4, 0, 4.8); D.boite('herbe', 2.8, 0.22, 4.6, s * 8.4, 0.42, 4.8); for (let i = 0; i < 9; i++) D.k.add(new X.ConeGeometry(0.42, 0.9, 6), m('#a8955c', { roughness: 1 }), s * 8.4 + ((i % 3) - 1) * 0.85, 0.95, 3.1 + Math.floor(i / 3) * 1.6, PI); }
      for (const [x, z] of [[-4.2, 2.2], [0.2, 3.4], [4.4, 2]]) { D.k.cyl(0.04, 2.5, MAT.metal(), x, 1.55, z, 'y', 0.04, 6); D.k.add(new X.ConeGeometry(1.9, 0.6, 4), m('#d8d0c0', { ...deux, roughness: 0.9 }), x, 2.75, z, 0, PI / 4); D.k.cyl(0.4, 0.04, MAT.noir(), x + 0.9, 1.05, z, 'y', 0.4, 10); D.k.cyl(0.03, 0.75, MAT.noir(), x + 0.9, 0.67, z, 'y', 0.03, 5); }
    }
    return O.fusion(D.fin());
  };

  /** Bibliothèque B!B, ancien musée des Beaux-Arts (1973, transformé par D'Houndt + Bajart en 2019) : cube de marbre blanc. z vers le théâtre, au nord. */
  const bib = (loin) => {
    const D = new Dessin(), W = 16.85, Z = -51.4, H = 12.9;
    bloc(D, [[-W, 0], [W, 0], [W, Z], [-W, Z]], 0, H, 'marbre', 'socle');
    for (const [a, b] of [[[-W, 0], [W, 0]], [[W, 0], [W, Z]], [[W, Z], [-W, Z]], [[-W, Z], [-W, 0]]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), E = D.sous(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])); E.boite('blanc', l, 0.35, 0.5, l / 2, H - 0.1, -0.1); }
    if (!loin) for (const [x, z] of [[-8, -6], [6, -6], [-13, -14], [-13, -22], [13, -14], [13, -26], [8, -41], [-2, -42]]) D.boite('verriere', Math.abs(x) > 12 ? 1.4 : 2.2, 0.5, Math.abs(x) > 12 ? 7 : 2, x, H, z);
    // Entrée : grande baie, auvent, lettres, aile basse à parement en chevrons
    rideau(D, [-6.1, 0.12], [5.2, 0.12], 5.2, 10.3, 1.6, 1, loin, 'verreVert', 'inox'); for (const [w, h, x, y] of [[11.9, 0.25, -0.45, 10.3], [0.3, 5.2, -6.2, 5.2], [0.3, 5.2, 5.3, 5.2]]) D.boite('blanc', w, h, 0.5, x, y, 0.15);
    D.boite('marbre', 32.4, 0.95, 4, -4.3, 3.95, 2); D.boite('marbre', 13.1, 3.95, 3.7, -13.9, 0, 1.85); if (!loin) for (let i = 0; i < 24; i++) D.k.box(0.05, 4.6, 0.05, MAT.blanc(), -19.6 + i * 0.5, 2.1, 3.73, 0, 0, i < 12 ? 0.7 : -0.7).scale.y = 0.6;
    rideau(D, [-7.4, 3], [5, 3], 0, 3.95, 1.55, 2, loin, 'verreVert', 'inox'); rideau(D, [5, 3], [5, 0], 0, 3.95, 1.5, 2, loin, 'verreVert', 'inox');
    lettres(D, 'B!B', 4.8, 3.1, 8.5, 7.2, 0.4, '#d5d8da'); lettres(D, 'B!B', 1.5, 0.8, -2.2, 1.9, 3.12, '#ffffff');
    if (!loin) for (const x of [-9, -1, 6.5]) { D.k.cyl(0.42, 1.1, MAT.blanc(), x, 0.55, 7.5, 'y', 0.62, 12); D.k.add(new X.ConeGeometry(0.5, 1.4, 8), m('#3f6a33', { roughness: 1 }), x, 1.8, 7.5); }
    // Côté place, à l'ouest : pavillon de musique sous son toit de pagode, grande baie verticale
    { const E = D.sous(W, 0, PI / 2); // x vers le nord de cette façade : z négatif du bâtiment → x positif
      rideau(E, [36.2, 0.45], [40.8, 0.45], 0.5, 11, 1.55, 3, loin, 'verreVert', 'inox'); E.boite('blanc', 0.25, 10.9, 0.7, 36, 0.3, 0.25); E.boite('blanc', 0.25, 10.9, 0.7, 41, 0.3, 0.25); E.boite('blanc', 5.2, 0.25, 0.7, 38.5, 11, 0.25);
      const x0 = 12.6, x1 = 23.4, p = 10.2; rideau(E, [x0, p], [x1, p], 0.35, 3.5, 1.35, 1, loin, 'verreVert', 'inox'); rideau(E, [x1, p], [x1, 0], 0.35, 3.5, 1.6, 1, loin, 'verreVert', 'inox'); rideau(E, [x0, 0], [x0, p], 0.35, 3.5, 1.6, 1, loin, 'verreVert', 'inox'); E.boite('blanc', x1 - x0 + 0.6, 0.35, p + 0.3, (x0 + x1) / 2, 0, p / 2);
      // Toit relevé aux deux bouts, comme une aile
      const n = 14, X0 = x0 - 2.4, X1 = x1 + 3.4, h = (t) => 3.6 + 1.5 * Math.pow(Math.max(0, (t - 0.72) / 0.28), 2) + 0.8 * Math.pow(Math.max(0, (0.18 - t) / 0.18), 2);
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, xa = X0 + (X1 - X0) * a, xb = X0 + (X1 - X0) * b; for (const [d, mat] of [[0.55, 'blanc'], [0, 'toleBrune']]) E.face(mat, [xa, h(a) + d, p + 1.4], [xb, h(b) + d, p + 1.4], [xb, h(b) + d, 0], [xa, h(a) + d, 0]); for (const z of [p + 1.4]) E.face('blanc', [xa, h(a), z], [xb, h(b), z], [xb, h(b) + 0.55, z], [xa, h(a) + 0.55, z]); }
      for (const [x, t] of [[X0, 0], [X1, 1]]) E.face('blanc', [x, h(t), p + 1.4], [x, h(t), 0], [x, h(t) + 0.55, 0], [x, h(t) + 0.55, p + 1.4]);
    }
    // Côté jardin, à l'est : rez-de-chaussée tout en verre
    { const E = D.sous(-W, Z, -PI / 2); rideau(E, [3, 0.12], [50.6, 0.12], 0, 4.1, 1.7, 2, loin, 'verreVert', 'inox'); E.boite('blanc', 47.8, 0.2, 0.4, 26.8, 4.1, 0.1); rideau(E, [17, 0.1], [26.5, 0.1], 6.3, 8.5, 1.6, 1, loin, 'verre', 'toleBrune'); E.boite('blanc', 1.3, 2.3, 0.15, 44.6, 5.8, 0.05); lettres(E, 'B!B', 2.1, 1.2, 44.6, 4.9, 0.35, '#d5d8da'); for (const x of [22, 24.4, 46]) E.boite('blanc', 2.2, 2.6, 0.12, x, 0, 0.16); }
    // Arrière, au sud : fenêtre en boîte, escalier de secours dans un cylindre ajouré
    { const E = D.sous(0, Z, PI); E.boite('blanc', 10.4, 1.9, 1, 1.5, 6.6, 0.4); E.boite('verre', 9.6, 1.2, 1.1, 1.5, 6.95, 0.42); E.boite('verre', 9, 1.6, 0.12, 3, 1.4, 0.05); if (!loin) for (let i = 0; i < 22; i++) E.boite('blanc', 0.06, 1.6, 0.2, -1.3 + i * 0.41, 1.4, 0.08); E.boite('blanc', 1.2, 2.4, 0.1, -13.5, 0.8, 0.05); E.boite('blanc', 11, 1.8, 0.1, -3, 0, 3.4);
      const c = [9.6, 5.4]; E.k.cyl(2.5, 7.4, m('#e8eae8', { ...deux, roughness: 0.6, map: texture('ajoure', 256, 256, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#5d6468'; for (let y = 0; y < 16; y++) for (let x = -1; x < 12; x++) { g.beginPath(); g.ellipse(x * 22 + (y % 2) * 11 + 11, y * 16 + 8, 7.5, 4, 0, 0, 7); g.fill(); } }) }), c[0], 3.9, c[1], 'y', 2.5, 24); E.boite('blanc', 1.2, 1.1, 3.2, c[0], 5.6, 1.5); }
    return O.fusion(D.fin());
  };

  /** Ancien collège Lamartine (Arthur Gontier, 1914) : brique rouge, frise de céramique, fronton à volutes. z vers le parking, au nord ; x vers l'ouest. */
  const college = (loin) => {
    const D = new Dessin(), E0 = -33.1, W0 = 31.4, H = 15.4;
    /** Baie cintrée : arc de pierre, clé, appui, menuiserie verte. */
    const baie = (E, x, y, w, h, mat = 'verre') => {
      E.boite('vertMenuiserie', w + 0.12, h, 0.1, x, y, 0.02); E.boite(mat, w - 0.16, h - 0.16, 0.12, x, y + 0.08, 0.03);
      E.boite('pierre', w + 0.7, 0.16, 0.34, x, y - 0.18, 0.1); if (loin) return;
      for (const u of [-1, 1]) { E.k.box(w * 0.6, 0.42, 0.26, MAT.pierre(), x + u * w * 0.3, y + h + 0.16, 0.08, 0, 0, -u * 0.24); E.boite('pierre', 0.34, 0.75, 0.24, x + u * (w / 2 + 0.2), y + h - 0.6, 0.06); }
      E.boite('pierre', 0.34, 0.72, 0.38, x, y + h - 0.02, 0.1); for (const v of w > 1.6 ? [-0.25, 0, 0.25] : [0]) E.boite('vertMenuiserie', 0.07, h, 0.16, x + v * w, y, 0.05); E.boite('vertMenuiserie', w, 0.08, 0.16, x, y + h * 0.68, 0.05);
    };
    const losange = (E, x, y) => { for (const [a, b, c] of [[0, 0, '#b9ac84'], [0, 0.5, '#4f7a5c'], [0, -0.5, '#4f7a5c'], [0.33, 0, '#8f7a45'], [-0.33, 0, '#8f7a45'], [0, 0.95, '#b9ac84'], [0, -0.95, '#b9ac84']]) E.k.box(0.3, 0.3, 0.06, m(c, { roughness: 0.4 }), x + a, y + b, 0.04, 0, 0, PI / 4); };
    const frise = (E, a, b) => {
      const l = b - a, c = (a + b) / 2; E.boite('socle', l, 0.9, 0.3, c, 0, 0.05); E.boite('pierre', l, 0.5, 0.12, c, 13, 0.02);
      E.k.box(l, 0.42, 0.1, m('#4f7a5c', { roughness: 0.4 }), c, 13.7, 0.03); E.k.box(l, 0.5, 0.12, m('#b9ac84', { roughness: 0.5 }), c, 14.15, 0.04); E.boite('pierre', l + 0.2, 0.4, 0.5, c, 14.4, 0.15); E.boite('pierre', l + 0.4, 0.45, 1, c, 14.95, 0.3); E.boite('toleBrune', l + 0.5, 0.16, 1.15, c, 15.4, 0.35);
      if (!loin) for (let x = a + 0.3; x < b; x += 0.62) E.boite('pierre', 0.2, 0.3, 0.7, x, 14.7, 0.25);
    };
    const lucarne = (E, x, w = 1.7) => { E.boite('toleBrune', w, 2.3, 2.6, x, 15.7, -1.6); E.boite('vertMenuiserie', w - 0.5, 1.6, 0.08, x, 16, -0.28); E.boite('verre', w - 0.66, 1.44, 0.1, x, 16.08, -0.27); if (!loin) E.boite('vertMenuiserie', 0.07, 1.5, 0.14, x, 16.05, -0.26); const t = E.k.add(new X.ConeGeometry(w * 0.95, 0.95, 4), MAT.tuileBrune(), x, 18.45, -1.4); t.rotation.y = PI / 4; };
    /** Façade de brique, de a à b. axes : [abscisse, deux baies par étage, rez-de-chaussée]. */
    const facade = (E, a, b, axes, luc = axes.map((q) => q[0])) => {
      E.mur('briqueRouge', [a, 0], [b, 0], 0, 14.6); frise(E, a, b);
      for (const [x, n, rez] of axes) {
        for (const [y, h] of [[5.7, 2.7], [9.7, 2.6]]) if (n === 2) { baie(E, x - 1.05, y, 1.25, h); baie(E, x + 1.05, y, 1.25, h); } else baie(E, x, y, 1.45, h);
        if (rez === 'porte') { baie(E, x, 0.1, 1.8, 3.6, 'vertMenuiserie'); } else if (rez === 'deux') { baie(E, x - 1.05, 1.3, 1.2, 2.4); baie(E, x + 1.05, 1.3, 1.2, 2.4); } else if (rez !== 'non') baie(E, x, 1.2, 2.2, 2.6);
      }
      for (const x of luc) lucarne(E, x);
      if (!loin) for (let i = 1; i < axes.length; i++) { const x = (axes[i - 1][0] + axes[i][0]) / 2; losange(E, x, 11.2); }
    };
    // Façade du parking, onze travées autour du portail
    facade(D, E0, W0, [[-29.3, 2, 'deux'], [-24.6, 1, 'porte'], [-20, 2], [-14, 2], [-7.8, 2], [0, 2, 'non'], [8.1, 2], [15.2, 2], [22.2, 2], [28.4, 1]], [-29, -24.2, -19.9, -14.2, -8.4, 7.8, 14.3, 21, 27.2]);
    D.boite('pierre', 3.4, 4.7, 0.5, 0, 0, 0.12); D.boite('vertMenuiserie', 1.9, 3.7, 0.2, 0, 0, 0.35); D.boite('pierre', 5, 0.3, 1.3, 0, 4.9, 0.6); D.boite('pierre', 4.8, 0.7, 0.16, 0, 5.2, 1.1); for (const s of [-1, 1]) { D.boite('pierre', 0.4, 0.9, 0.9, s * 1.9, 4.05, 0.4); D.boite('ombre', 0.35, 2.4, 0.06, s * 3, 1.2, 0.02); }
    // Fronton : cartouche « Collège Lamartine » entre deux volutes
    { const c = [[-4.6, 14.4], [4.6, 14.4], [4.5, 15.6], [3.7, 17.4], [2.7, 18.5], [2.3, 19.6], [1.2, 20.5], [0, 20.8], [-1.2, 20.5], [-2.3, 19.6], [-2.7, 18.5], [-3.7, 17.4], [-4.5, 15.6]]; D.plaque('pierre', c, 0.55); D.plaque('pierre', c, -0.4); c.forEach((a, i) => { const b = c[(i + 1) % c.length]; D.face('pierre', [a[0], a[1], 0.55], [b[0], b[1], 0.55], [b[0], b[1], -0.4], [a[0], a[1], -0.4]); });
      D.boite('briqueRouge', 6.2, 1.6, 0.1, 0, 12.9, 0.05); D.boite('pierre', 5.8, 2.1, 0.3, 0, 15.3, 0.6); lettres(D, 'COLLÈGE', 3, 0.7, 0, 16.75, 0.78, '#5b4f3a'); lettres(D, 'LAMARTINE', 4.6, 0.8, 0, 15.95, 0.78, '#5b4f3a');
      for (const s of [-1, 1]) { D.k.add(new X.TorusGeometry(0.75, 0.22, 6, 16), MAT.pierre(), s * 3.7, 16.2, 0.6); D.k.bar([s * 4.5, 15.6, 0.6], [s * 2.6, 18.5, 0.6], 0.24, MAT.pierre(), 5); D.k.add(new X.SphereGeometry(0.35, 8, 6), MAT.pierre(), s * 2.4, 19.7, 0.4); } D.k.add(new X.SphereGeometry(0.85, 12, 8), MAT.pierre(), 0, 19.3, 0.5).scale.z = 0.5; }
    // Aile est, le long de la place ; son bout, la cour, et le pignon ouest
    { const E = D.sous(E0, 0, -PI / 2); E.g.position.set(-32.5, 0, -29.6); facade(E, 0, 29.6, [[5.2, 2, 'deux'], [10.3, 1], [13.5, 1], [16.7, 1], [19.9, 1], [25.3, 2, 'deux']], [4.4, 10.1, 13.2, 16.4, 19.8, 25.6]); }
    { const E = D.sous(-32.5, -29.6, PI); E.g.position.x = -21; facade(E, 0, 11.5, [[3, 1], [8.4, 1]], [5.7]); }
    { const E = D.sous(-21, -29.6, PI / 2); E.g.position.set(-21, 0, -11.6); E.g.rotation.y = PI / 2; facade(E, 0, 18, [[3, 1, 'non'], [7.5, 1, 'non'], [12, 1], [15.8, 1]], [5, 11]); }
    { const E = D.sous(W0, -11.6, PI); facade(E, 0, W0 + 21, Array.from({ length: 11 }, (_, i) => [2.6 + i * 4.7, 1, 'non']), [6, 15, 24, 33, 42]); }
    { const E = D.sous(W0, 0, PI / 2); facade(E, 0, 11.6, [[3, 1], [8.6, 1]], [5.8]); }
    // Galerie vitrée de la cour et annexe basse
    bloc(D, [[W0 + 2.8, -11.6], [-21, -11.6], [-21, -15.8], [W0 + 2.8, -15.8]], 0, 4.6, 'creme', 'plomb'); { const E = D.sous(W0 + 2.8, -15.85, PI); rideau(E, [0.6, 0], [W0 + 23, 0], 0.7, 4.1, 1.5, 2, loin, 'verre', 'vertMenuiserie'); } bloc(D, [[W0, -0.6], [34.6, -1.2], [34.6, -11.6], [W0, -11.6]], 0, 4.4, 'briqueRouge', 'plomb');
    // Grands combles de tuile brune, noues à la rencontre des deux ailes, souches de brique
    { const y0 = 15.5, y1 = 22.4, zf = -5.8, xe = -26.8; croupesX(D, E0 - 0.3, W0 + 0.3, 0.3, -11.9, y0, y1, zf, 5.5, 5.5); const A = [[-32.9, y0, -29.8], [-20.7, y0, -29.8]]; D.pan([-32.9, y0, -29.8], [-33.3, y0, 0.2], [xe, y1, zf], [xe, y1, -24.2], 'tuileBrune'); D.pan([-20.7, y0, 0], [-20.7, y0, -29.8], [xe, y1, -24.2], [xe, y1, zf], 'tuileBrune'); D.pan(A[1], A[0], [xe, y1, -24.2], [xe, y1, -24.2], 'tuileBrune');
      for (const [x, z] of [[-26.8, -9.5], [-26.8, -20.5], [14, -8]]) { D.boite('briqueBrune', 2.2, 3.6, 1, x, 20.4, z); D.boite('toleBrune', 2.6, 0.2, 1.4, x, 24, z); } }
    return O.fusion(D.fin());
  };
  /** Toit à croupes dont le faîte court dans le sens x, à la profondeur zf. */
  const croupesX = (D, x0, x1, z0, z1, y0, y1, zf, r0, r1, mat = 'tuileBrune') => {
    const a = x0 + r0, b = x1 - r1;
    D.pan([x0, y0, z0], [x1, y0, z0], [b, y1, zf], [a, y1, zf], mat); D.pan([x1, y0, z1], [x0, y0, z1], [a, y1, zf], [b, y1, zf], mat);
    D.pan([x0, y0, z1], [x0, y0, z0], [a, y1, zf], [a, y1, zf], mat); D.pan([x1, y0, z0], [x1, y0, z1], [b, y1, zf], [b, y1, zf], mat);
  };

  /** Bâtiment Lamartine de l'université (Atelier 3A, 1993, repris en 2021) : barre claire, rotonde noire et bleue, grande arche de brique. z vers la place, x vers le nord. */
  const lamartine = (loin) => {
    const D = new Dessin();
    // Barre : bloc sud haut, puis lame nord et son versant de tuile côté rue
    bloc(D, [[2.4, 0], [17, 0], [17, -16.2], [2.4, -16.2]], 0, 15.9, 'creme', 'plomb'); bloc(D, [[17, 0], [41.4, 0], [41.4, -8.4], [17, -8.4]], 0, 15.9, 'creme', 'plomb');
    D.pan([41.4, 3.6, -12.6], [17, 3.6, -12.6], [17, 14.6, -8.4], [41.4, 14.6, -8.4], 'tuile'); bloc(D, [[17, -12.6], [41.4, -12.6], [41.4, -16.2], [17, -16.2]], 0, 3.5, 'creme', 'plomb'); D.face('creme', [41.4, 0, -8.4], [41.4, 0, -12.6], [41.4, 3.6, -12.6], [41.4, 14.6, -8.4]);
    D.boite('creme', 3, 3, 2.4, 20.5, 15.9, -4); D.boite('noir', 38, 0.2, 0.3, 22, 15.9, 0.1);
    // Dernier étage : bandes de fenêtres
    for (const [a, b] of [[8.5, 14], [15.2, 21.4], [22.6, 28.8], [30, 35.6]]) { D.boite('noir', b - a, 1.35, 0.12, (a + b) / 2, 13, 0.05); const n = Math.round((b - a) / 1.3); for (let i = 0; i < n; i++) D.boite('verre', (b - a) / n - 0.12, 1.15, 0.14, a + ((i + 0.5) * (b - a)) / n, 13.1, 0.06); } D.boite('verre', 1.1, 1.1, 0.14, 37, 13.1, 0.06);
    // Deux niveaux vitrés derrière l'arche, quadrillés de carreaux blancs, et avancée de verre
    D.boite('faience', 23, 9.2, 0.1, 27, 0, 0.02); for (let i = 0; i < 7; i++) for (const y of [0.7, 5]) { const x = 17.4 + i * 3.2; D.boite('verre', 2.7, 3.7, 0.14, x, y, 0.04); if (!loin) { for (const v of [-0.67, 0, 0.67]) D.boite('noir', 0.07, 3.7, 0.2, x + v, y, 0.05); for (const v of [1.2, 2.4]) D.boite('noir', 2.7, 0.07, 0.2, x, y + v, 0.05); } }
    { const c = [[13, 0], [14.5, 3], [26, 1.8], [26, 0]]; for (let i = 0; i < 3; i++) rideau(D, c[i], c[i + 1], 9.1, 11.4, 1.35, 2, loin, 'vitrage', 'noir'); const s = new X.Shape(c.map((p) => new X.Vector2(p[0], -p[1]))); D.k.add(new X.ShapeGeometry(s), MAT.noir(), 0, 9.1, 0, -PI / 2); D.k.add(new X.ShapeGeometry(s), MAT.noir(), 0, 11.4, 0, -PI / 2); }
    // Rotonde de brique noire, bandeaux clairs, panneaux bleus
    { const E = D.sous(7.4, -6.2), r = 9.8, N = 34; E.k.add(new X.CylinderGeometry(r, r, 10, 48, 1, true), MAT.briqueNoire(), 0, 5, 0); E.k.cyl(r - 0.05, 0.1, MAT.plomb(), 0, 10, 0, 'y', r - 0.05, 48);
      for (const y of [0.25, 1.35, 2.7, 3.85, 5.95, 7, 8.9, 9.95]) E.k.add(new X.CylinderGeometry(r + 0.07, r + 0.07, 0.2, 48, 1, true), MAT.creme(), 0, y, 0);
      E.k.add(new X.CylinderGeometry(r + 0.03, r + 0.03, 1.1, 48, 1, true), MAT.bleu(), 0, 2.02, 0);
      for (let i = 0; i < N; i++) { const a = (i * 2 * PI) / N, F = E.sous(Math.sin(a) * r, Math.cos(a) * r, a), l = ((2 * PI * r) / N) * 0.99; for (const y of [3.97, 7.1]) F.boite(i % 2 ? 'bleu' : 'verre', i % 2 ? l * 0.72 : l * 1.24, 1.8, 0.12, 0, y, -0.02); if (!loin && i % 2 === 0) for (const y of [3.97, 7.1]) F.boite('noir', 0.08, 1.8, 0.16, 0, y, 0); }
      const t = (s, h, y, a0, mat) => { [...s].forEach((c, i) => { const a = a0 + i * (h * 0.055); if (c !== ' ') lettres(E.sous(Math.sin(a) * (r + 0.16), Math.cos(a) * (r + 0.16), a), c, h * 0.55, h, 0, y, 0, mat); }); };
      if (!loin) { t('INTERNATIONAL BUSINESS SCHOOL', 0.8, 6.5, -0.35, '#e8e8e6'); t('ISCID-CO', 1.15, 9.42, 0.1, '#2f7bd6'); } }
    // Mur sud de brique, percé d'un porche entre la rotonde et la pile
    D.mur('briqueBrune', [2.3, -16.4], [2.3, -16.2], 0, 15.4); { const E = D.sous(0.4, -16.6, -PI / 2); for (const [x0, x1, y0, y1, e] of [[0, 27, 11.8, 15.4, 0.6], [0, 4, 0, 11.8, 0.6], [24.4, 27, 0, 11.8, 0.8]]) { for (const z of [e, -e]) E.mur('briqueBrune', [x0, z], [x1, z], y0, y1); for (const x of [x0, x1]) E.mur('briqueBrune', [x, e], [x, -e], y0, y1); if (y0) E.face('betonBrut', [x0, y0, e], [x1, y0, e], [x1, y0, -e], [x0, y0, -e]); } E.boite('blanc', 27.2, 0.2, 1.4, 13.5, 15.4, 0); }
    // Grande arche : mur courbe en plan, dont le dessus plonge du sud vers le nord
    { const zc = (x) => (x < 27 ? 10.4 * Math.pow(1 - x / 27, 2.1) + 0.25 : 0.25), haut = (x) => 11 + 6 * Math.pow(Math.max(0, 1 - x / 24), 1.9), bas = (x) => { const t = (x - 18.5) / 16.2; return Math.abs(t) >= 1 ? 0 : 9.3 * Math.sqrt(1 - Math.pow(Math.abs(t), 2.3)); }, n = 42, ep = 1.05;
      for (let i = 0; i < n; i++) { const a = (i * 37.4) / n, b = ((i + 1) * 37.4) / n, A = bas(a), B = bas(b), za = zc(a), zb = zc(b); for (const e of [0.35, 0.35 - ep]) { const u = [[a, A], [b, B], [b, haut(b)], [a, haut(a)]]; D.face('briqueBrune', [a, A, za + e], [b, B, zb + e], [b, haut(b), zb + e], [a, haut(a), za + e], u); } D.face('briqueBrune', [a, haut(a), za + 0.35], [b, haut(b), zb + 0.35], [b, haut(b), zb + 0.35 - ep], [a, haut(a), za + 0.35 - ep]); if (A + B > 0.1) D.face('betonBrut', [a, A, za + 0.35 - ep], [b, B, zb + 0.35 - ep], [b, B, zb + 0.35], [a, A, za + 0.35]); }
      D.face('briqueBrune', [0, 0, zc(0) + 0.35], [0, haut(0), zc(0) + 0.35], [0, haut(0), zc(0) - 2.6], [0, 0, zc(0) - 2.6]); }
    // Tour d'escalier carrelée de blanc
    D.k.cyl(2.35, 16.6, m('#dfe3e6', { ...deux, roughness: 0.3, map: texture('carreaux', 256, 256, (g) => { g.fillStyle = '#59606a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ffffff'; for (let y = 0; y < 32; y++) for (let x = -1; x < 16; x++) g.fillRect(x * 16 + (y % 2) * 8 + 1, y * 8 + 1, 14, 6); }, 1) }), 39.3, 8.3, 0.4, 'y', 2.35, 28).geometry.attributes.uv.array.forEach((v, i, t) => { t[i] = v * (i % 2 ? 8 : 5); }); D.k.cyl(2.5, 0.25, MAT.plomb(), 39.3, 16.7, 0.4, 'y', 2.5, 28);
    if (!loin) for (const [i, c] of [[0, EU], [1, DK], [2, FR]]) drapeau(D, 31 + i * 2.6, 0, 12, 7.5, c);
    return O.fusion(D.fin());
  };

  const MODELES = { 'mairie-dunkerque': mairie, cud, halle, reuze, patinoire, kursaal, leughenaer, 'grand-hotel': grandHotel, 'saint-eloi': saintEloi, 'bateau-feu': bateauFeu, soeurs, bib, college, lamartine };
  /** Monuments posés sur une place : la BD TOPO n'en donne que le point. */
  const statue = (k, p) => STATUES[k]?.(p);

  /** Modèle d'un bâtiment connu, placé sur la scène ; null quand un autre bâtiment le porte déjà. */
  const dessiner = (b, { P, loin = false }) => {
    const f = MODELES[b.mon?.k];
    if (!f) return null;
    const g = f(loin, b), R = new X.Group();
    R.add(g); R.position.set(...P(b.mon.x, b.mon.y, 0)); R.rotation.y = b.mon.ry;
    return R;
  };
  /** Ajoutés par monuments3d-malo.js et monuments3d-marine.js. */
  const STATUES = { 'jean-bart': jeanBart, allies };
  const outils = { X, O, OU, PI, Dessin, matiere, MAT, m, texture, deux, bloc, rideau, croupes, croupesX, lettres, drapeau, FR, EU, DK };
  return { dessiner, tribunes, statue, villa, MODELES, STATUES, outils };
})();
