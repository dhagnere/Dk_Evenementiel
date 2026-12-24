// Tunnels de la vue 3D : trémies et galeries sous les rues, et rues couvertes par une dalle.
window.Tunnels3D = (() => {
  const X = THREE, O = Objets, OU = Ouvrages3D;
  const teinte = (h) => { const c = O.lin(h); return [c.r, c.g, c.b]; };
  const BETON = teinte('#a5a39c'), CLAIR = teinte('#c4c1b8'), ACIER = teinte('#7d8a91'), SOMBRE = teinte('#55534f');
  /** Profondeur d'une galerie, et profondeur à partir de laquelle elle est couverte. */
  const CREUX = 5.2, COUVERT = 4.3;
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const long = (l) => l.reduce((s, p, i) => (i ? s + dist(l[i - 1], p) : 0), 0);
  /** Point le plus proche sur un axe : écart et rang. */
  const pres = (s, x, y) => {
    let e = 1e9, a = 0, b = 0;
    for (let i = 1; i < s.length; i++) { const p = s[i - 1], q = s[i], u = q.x - p.x, v = q.y - p.y, t = Math.max(0, Math.min(1, ((x - p.x) * u + (y - p.y) * v) / (u * u + v * v || 1))), d = Math.hypot(x - p.x - u * t, y - p.y - v * t); if (d < e) { e = d; a = i - 1; b = t; } }
    return { e, i: a, t: b };
  };

  /**
   * env : couches du lieu, avec tunnels (voies souterraines) et dalles (rues couvertes). garde(x, y) : entrée à dessiner par cette zone.
   * Rend le groupe, les obstacles, les parties du sol à ouvrir et de quoi situer un promeneur.
   */
  const creer = (env, P, { largeur, bati, garde, alt = () => 0 }) => {
    const g = new X.Group(), F = new OU.Faces(), D = new OU.Faces(), C = new OU.Faces(), S = new OU.Faces(), voies = [], trous = [], dalles = [], bouts = new Set();
    const larg = (r) => (r.t === 'Voie ferrée' ? 5.4 : /^(Sentier|Escalier|Piste|Chemin)/.test(r.t) ? 3.2 : largeur(r) + 1.2);
    const at = (o, z, y) => P(o.x - o.v * z, o.y + o.u * z, y);
    /** Teinte d'une paroi éclairée par des rampes tous les 6 m : l'éclairage d'un tunnel ne dépend pas de l'heure. */
    const lueur = (c, s, f) => c.map((v) => v * f * (0.84 + 0.16 * Math.cos((s / 6) * 3.1416) ** 2));
    const lampe = (p, y, e) => { for (const z of e > 5 ? [-e * 0.55, e * 0.55] : [0]) D.q(at({ ...p, x: p.x - p.u * 0.7, y: p.y - p.v * 0.7 }, z - 0.14, y), at({ ...p, x: p.x - p.u * 0.7, y: p.y - p.v * 0.7 }, z + 0.14, y), at({ ...p, x: p.x + p.u * 0.7, y: p.y + p.v * 0.7 }, z + 0.14, y), at({ ...p, x: p.x + p.u * 0.7, y: p.y + p.v * 0.7 }, z - 0.14, y), [2.2, 2, 1.55]); };
    /** Garde-corps entre deux points du plan, au niveau y. */
    const gardeCorps = (a, b, y) => { for (const h of [1.1, 0.62]) F.barre(P(...a, y + h), P(...b, y + h), h > 1 ? 0.05 : 0.025, ACIER); const n = Math.max(1, Math.round(dist(a, b) / 1.8)); for (let k = 0; k < n; k++) { const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]; F.barre(P(...p, y), P(...p, y + 1.1), 0.035, ACIER); } };

    /** Panneau de parking au point p, tourné vers q. */
    const panneauP = (p, q) => {
      const c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = c.height = 128;
      x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#1450a3'; x.fillRect(6, 6, 116, 116); x.fillStyle = '#fff'; x.font = 'bold 104px "Barlow Condensed",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('P', 64, 70);
      const map = new X.CanvasTexture(c), mt = new X.MeshStandardMaterial({ map, roughness: 0.6, side: X.DoubleSide }), m = new X.Mesh(new X.PlaneGeometry(0.8, 0.8), mt);
      map.encoding = X.sRGBEncoding;
      mt.userData.propre = true;
      m.position.set(...P(...p, 2.55));
      m.lookAt(...P(...q, 2.55));
      m.castShadow = true;
      g.add(m);
      const d = dist(p, q) || 1, o = [p[0] - ((q[0] - p[0]) / d) * 0.05, p[1] - ((q[1] - p[1]) / d) * 0.05];
      F.barre(P(...o, 0), P(...o, 2.95), 0.03, ACIER);
    };
    /**
     * Accès d'une dalle : rampes piétonnes qui y montent, descentes de voitures qui passent dessous. Rend de quoi situer un point :
     * niveau(x, y) sur une rampe ou dans une descente (null ailleurs), et bord(x, y), vrai sur un côté de la dalle laissé ouvert.
     */
    const acceder = (A, h, ep) => {
      const pt = (u, v) => [A.o[0] + A.U[0] * u + A.V[0] * v, A.o[1] + A.U[1] * u + A.V[1] * v], uv = (x, y) => [(x - A.o[0]) * A.U[0] + (y - A.o[1]) * A.U[1], (x - A.o[0]) * A.V[0] + (y - A.o[1]) * A.V[1]];
      const Q = (u, v, y) => P(...pt(u, v), y), rampe = (a, b, y0, y1) => { for (const k of [1.05, 0.6]) F.barre(Q(a[0], a[1], y0 + k), Q(b[0], b[1], y1 + k), k > 1 ? 0.05 : 0.025, ACIER); };
      const DALLE = teinte('#c9bfab'), JOINT = teinte('#9d9484');
      for (const r of A.rampes) {
        const L = r.u1 - r.u0, n = Math.round(Math.abs(L) / 1.5), y = (k) => (h * k) / n, u = (k) => r.u0 + (L * k) / n;
        for (let k = 0; k < n; k++) {
          const f = 0.96 + 0.05 * (k % 2), a = u(k), b = u(k + 1);
          F.q(Q(a, r.v0, y(k)), Q(b, r.v0, y(k + 1)), Q(b, r.v1, y(k + 1)), Q(a, r.v1, y(k)), DALLE.map((v) => v * f));
          if (k % 3 === 0) F.q(Q(a, r.v0, y(k) + 0.012), Q(a + Math.sign(L) * 0.07, r.v0, y(k) + 0.02), Q(a + Math.sign(L) * 0.07, r.v1, y(k) + 0.02), Q(a, r.v1, y(k) + 0.012), JOINT);
          for (const v of [r.v0, r.v1]) { // mur sous la rampe, muret et garde-corps
            F.q(Q(a, v, 0), Q(b, v, 0), Q(b, v, y(k + 1) + 0.15), Q(a, v, y(k) + 0.15), CLAIR);
            if (y(k + 1) > 0.35) { rampe([a, v], [b, v], y(k), y(k + 1)); F.barre(Q(a, v, y(k)), Q(a, v, y(k) + 1.05), 0.035, ACIER); }
          }
        }
      }
      for (const t of A.tremies) {
        const L = t.u1 - t.u0, sens = Math.sign(L), n = Math.round(Math.abs(L) / 1.5), y = (k) => -t.fond * Math.min(1, k / n), u = (k) => t.u0 + (L * k) / n, haut = 1.15, prof = 9;
        for (let k = 0; k < n; k++) {
          const a = u(k), b = u(k + 1);
          C.q(Q(a, t.v0, y(k)), Q(b, t.v0, y(k + 1)), Q(b, t.v1, y(k + 1)), Q(a, t.v1, y(k)), [1, 1, 1], [[a / 12, t.v0 / 12], [b / 12, t.v0 / 12], [b / 12, t.v1 / 12], [a / 12, t.v1 / 12]]);
          for (const v of [t.v0, t.v1]) {
            F.q(Q(a, v, y(k)), Q(b, v, y(k + 1)), Q(b, v, 0.2), Q(a, v, 0.2), BETON);
            F.q(Q(a, v, 0.2), Q(b, v, 0.2), Q(b, v + (v === t.v0 ? -0.25 : 0.2), 0.2), Q(a, v + (v === t.v0 ? -0.25 : 0.2), 0.2), CLAIR);
          }
          if (-y(k + 1) > 0.35) { rampe([a, t.v0 - 0.12], [b, t.v0 - 0.12], 0.2, 0.2); F.barre(Q(a, t.v0 - 0.12, 0.2), Q(a, t.v0 - 0.12, 1.25), 0.035, ACIER); }
          trous.push([pt(a, t.v0 - 0.02), pt(b, t.v0 - 0.02), pt(b, t.v1 + 0.02), pt(a, t.v1 + 0.02)]);
        }
        // Porte : linteau sous la dalle, puis les premiers mètres du parking, éclairés
        const a = t.u1, b = t.u1 + sens * prof, f = -t.fond, ends = [[0, t.v0], [t.v1, 5.9]];
        F.q(Q(a, 0, haut), Q(a, 5.9, haut), Q(a, 5.9, h + 0.12), Q(a, 0, h + 0.12), CLAIR);
        for (const [v0, v1] of ends) F.q(Q(a, v0, 0), Q(a, v1, 0), Q(a, v1, haut), Q(a, v0, haut), CLAIR);
        gardeCorps(pt(a, 0.15), pt(a, 5.9), h + 0.12);
        F.q(Q(a - sens * 0.03, t.v0, haut), Q(a - sens * 0.03, t.v1, haut), Q(a - sens * 0.03, t.v1, haut + 0.22), Q(a - sens * 0.03, t.v0, haut + 0.22), teinte('#e2b21b')); // gabarit de hauteur
        trous.push([pt(a, t.v0), pt(b, t.v0), pt(b, t.v1), pt(a, t.v1)]);
        S.q(Q(a, t.v0, f), Q(b, t.v0, f), Q(b, t.v1, f), Q(a, t.v1, f), [0.4, 0.38, 0.33], [[0, 0], [0.7, 0], [0.7, 0.4], [0, 0.4]]);
        for (const v of [t.v0, t.v1]) D.q(Q(a, v, f), Q(b, v, f), Q(b, v, haut), Q(a, v, haut), CLAIR.map((q) => q * 0.36));
        D.q(Q(a, t.v0, haut), Q(b, t.v0, haut), Q(b, t.v1, haut), Q(a, t.v1, haut), SOMBRE.map((q) => q * 0.6));
        D.q(Q(b, t.v0, f), Q(b, t.v1, f), Q(b, t.v1, haut), Q(b, t.v0, haut), [0.02, 0.02, 0.025]);
        for (const k of [2.5, 6]) D.q(Q(a + sens * k, 2.6, haut - 0.03), Q(a + sens * (k + 1.4), 2.6, haut - 0.03), Q(a + sens * (k + 1.4), 3, haut - 0.03), Q(a + sens * k, 3, haut - 0.03), [2.2, 2, 1.55]);
        if (t.p) panneauP(pt(t.u0 + sens * 0.6, t.v0 - 0.6), pt(t.u0 - sens * 10, t.v0 - 0.6));
      }
      const part = (r, u) => (u - r.u0) / (r.u1 - r.u0);
      return {
        niveau: (x, y) => {
          const [u, v] = uv(x, y);
          for (const r of A.rampes) { const k = part(r, u); if (k >= 0 && k <= 1 && v > r.v0 && v < r.v1) return h * k; }
          for (const t of A.tremies) { const k = part(t, u); if (k >= 0 && k * Math.abs(t.u1 - t.u0) < Math.abs(t.u1 - t.u0) + 5 && v > t.v0 && v < t.v1) return -t.fond * Math.min(1, k); }
          return null;
        },
        bord: (x, y) => { const [u, v] = uv(x, y); return A.rampes.some((r) => Math.abs(u - r.u1) < 0.2 && v > r.v0 && v < r.v1) || A.tremies.some((t) => Math.abs(u - t.u1) < 0.2 && v > t.v0 && v < t.v1); },
      };
    };

    /** Accès d'un parking souterrain : rampe ou escalier, murs, porte et garde-corps. Rend de quoi situer le promeneur, comme acceder(). */
    const descendre = (t) => {
      const L = dist(t.a, t.b), U = [(t.b[0] - t.a[0]) / L, (t.b[1] - t.a[1]) / L], V = [-U[1], U[0]], e = t.l / 2, pt = (u, v) => [t.a[0] + U[0] * u + V[0] * v, t.a[1] + U[1] * u + V[1] * v], Q = (u, v, y) => P(...pt(u, v), y);
      const n = t.marches ? Math.round(t.fond / 0.17) : Math.max(4, Math.round(L / 1.2)), prof = t.marches ? 1.2 : 7, haut = Math.min(-0.25, 2.2 - t.fond), GRIS = teinte('#b9b4a8');
      const niveau = (u) => (t.marches ? -t.fond * Math.min(1, Math.ceil((u / L) * n) / n) : -t.fond * Math.min(1, (1 - Math.cos(Math.PI * Math.min(1, u / L))) / 2));
      for (let k = 0; k < n; k++) {
        const a = (L * k) / n, b = (L * (k + 1)) / n, y0 = t.marches ? niveau(b) : niveau(a), y1 = niveau(b);
        if (t.marches) { F.q(Q(a, -e, y0), Q(b, -e, y0), Q(b, e, y0), Q(a, e, y0), GRIS); F.q(Q(a, -e, y0), Q(a, e, y0), Q(a, e, y0 + t.fond / n), Q(a, -e, y0 + t.fond / n), CLAIR); }
        else C.q(Q(a, -e, y0), Q(b, -e, y1), Q(b, e, y1), Q(a, e, y0), [1, 1, 1], [[a / 12, 0], [b / 12, 0], [b / 12, t.l / 12], [a / 12, t.l / 12]]);
        for (const v of [-e, e]) { const s = Math.sign(v) * 0.28; F.q(Q(a, v, y0), Q(b, v, y1), Q(b, v, 0.3), Q(a, v, 0.3), BETON); F.q(Q(a, v, 0.3), Q(b, v, 0.3), Q(b, v + s, 0.3), Q(a, v + s, 0.3), CLAIR); F.q(Q(a, v + s, 0), Q(b, v + s, 0), Q(b, v + s, 0.3), Q(a, v + s, 0.3), CLAIR); }
        trous.push([pt(a, -e - 0.02), pt(b, -e - 0.02), pt(b, e + 0.02), pt(a, e + 0.02)]);
      }
      for (const v of [-e - 0.14, e + 0.14]) gardeCorps(pt(L * 0.12, v), pt(L, v), 0.3);
      gardeCorps(pt(L + 0.12, -e - 0.14), pt(L + 0.12, e + 0.14), 0.3);
      F.q(Q(L, -e, haut), Q(L, e, haut), Q(L, e, 0.3), Q(L, -e, 0.3), CLAIR);
      F.q(Q(L, -e - 0.28, 0.3), Q(L, e + 0.28, 0.3), Q(L + 0.28, e + 0.28, 0.3), Q(L + 0.28, -e - 0.28, 0.3), CLAIR);
      F.q(Q(L + 0.28, -e - 0.28, 0), Q(L + 0.28, e + 0.28, 0), Q(L + 0.28, e + 0.28, 0.3), Q(L + 0.28, -e - 0.28, 0.3), CLAIR);
      if (!t.marches) F.q(Q(L - 0.04, -e, haut), Q(L - 0.04, e, haut), Q(L - 0.04, e, haut + 0.24), Q(L - 0.04, -e, haut + 0.24), teinte('#2c62b0')); // bandeau du parking
      // Premiers mètres sous la place, éclairés
      const f = -t.fond, Z1 = L + prof;
      S.q(Q(L, -e, f), Q(Z1, -e, f), Q(Z1, e, f), Q(L, e, f), [0.4, 0.38, 0.33], [[0, 0], [0.7, 0], [0.7, 0.4], [0, 0.4]]);
      for (const v of [-e, e]) D.q(Q(L, v, f), Q(Z1, v, f), Q(Z1, v, haut), Q(L, v, haut), CLAIR.map((q) => q * 0.36));
      D.q(Q(L, -e, haut), Q(Z1, -e, haut), Q(Z1, e, haut), Q(L, e, haut), SOMBRE.map((q) => q * 0.6));
      D.q(Q(Z1, -e, f), Q(Z1, e, f), Q(Z1, e, haut), Q(Z1, -e, haut), t.marches ? teinte('#6d7a80') : [0.02, 0.02, 0.025]);
      if (!t.marches) for (const k of [1.5, 4.5]) D.q(Q(L + k, -0.2, haut - 0.03), Q(L + k + 1.4, -0.2, haut - 0.03), Q(L + k + 1.4, 0.2, haut - 0.03), Q(L + k, 0.2, haut - 0.03), [2.2, 2, 1.55]);
      if (t.p) panneauP(pt(0.4, e + 0.7), pt(-10, e + 0.7));
      const m = pt(L / 2, 0), R = L / 2 + 4;
      return { b: [m[0] - R, m[1] - R, m[0] + R, m[1] + R], K: { niveau: (x, y) => { const u = (x - t.a[0]) * U[0] + (y - t.a[1]) * U[1], v = (x - t.a[0]) * V[0] + (y - t.a[1]) * V[1]; return u >= 0 && u < L + prof - 0.6 && Math.abs(v) < e ? niveau(u) : null; } } };
    };
    // Une rampe à cheval sur deux quartiers se dessine des deux côtés : chacun ouvre sa part du sol
    const acces = (env.descentes || []).map(descendre);

    // ————— Rues couvertes —————
    for (const d of env.dalles || []) {
      const m = [(d.l[0][0] + d.l[d.l.length - 1][0]) / 2, (d.l[0][1] + d.l[d.l.length - 1][1]) / 2];
      if (!garde(...m)) { // dessinée par le quartier voisin : ici, seul le sol s'ouvre sur les descentes
        const A = d.acces;
        if (A) for (const t of A.tremies) { const z = t.u1 + Math.sign(t.u1 - t.u0) * 9; trous.push([[t.u0, t.v0], [z, t.v0], [z, t.v1], [t.u0, t.v1]].map(([u, v]) => [A.o[0] + A.U[0] * u + A.V[0] * v, A.o[1] + A.U[1] * u + A.V[1] * v])); }
        continue;
      }
      const s = OU.suivre(d.l, 1.5), n = s.length, e = larg(d.r) / 2, h = d.h, p0 = s[0], p1 = s[n - 1];
      const axe = [{ x: p0.x - p0.u * 5, y: p0.y - p0.v * 5 }, ...s, { x: p1.x + p1.u * 5, y: p1.y + p1.v * 5 }], ep = Math.min(0.5, h * 0.16);
      const x = d.c.map((q) => q[0]), y = d.c.map((q) => q[1]), b = [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)], k = 8;
      // Dessus : la photo, avec les joints d'un dallage
      const c = document.createElement('canvas'), t = c.getContext('2d');
      c.width = (b[2] - b[0]) * k;
      c.height = (b[3] - b[1]) * k;
      t.fillStyle = '#b9b3a6';
      t.fillRect(0, 0, c.width, c.height);
      if (env.photo) { t.globalAlpha = 0.75; t.filter = 'blur(3px)'; t.drawImage(env.photo, (b[0] - env.L[0]) * 2, (b[1] - env.L[1]) * 2, (b[2] - b[0]) * 2, (b[3] - b[1]) * 2, 0, 0, c.width, c.height); t.filter = 'none'; t.globalAlpha = 1; }
      t.strokeStyle = 'rgba(70,64,54,.28)';
      t.save();
      t.translate(c.width / 2, c.height / 2);
      t.rotate(Math.atan2(s[n >> 1].v, s[n >> 1].u));
      for (let v = -120; v <= 120; v += 1.2) { t.beginPath(); t.moveTo(-1200, v * k); t.lineTo(1200, v * k); t.moveTo(v * k, -1200); t.lineTo(v * k, 1200); t.stroke(); }
      t.restore();
      const map = new X.CanvasTexture(c);
      map.encoding = X.sRGBEncoding;
      map.anisotropy = 8;
      const fo = new X.Shape(d.c.map((q) => { const [u, , w] = P(...q); return new X.Vector2(u, -w); })), geo = new X.ShapeGeometry(fo), uv = geo.attributes.uv, o0 = P(b[0], b[3]);
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - o0[0]) / (b[2] - b[0]), (uv.getY(i) + o0[2]) / (b[3] - b[1]));
      const dessus = new X.Mesh(geo.rotateX(-Math.PI / 2), new X.MeshStandardMaterial({ map, color: '#cfcac0', roughness: 0.9, envMapIntensity: 0.8, side: X.DoubleSide }));
      dessus.material.userData.propre = true;
      { const z = dessus.geometry.attributes.position, o = P(0, 0); for (let i = 0; i < z.count; i++) z.setY(i, h + alt(z.getX(i) - o[0], z.getZ(i) - o[2])); }
      dessus.castShadow = dessus.receiveShadow = true;
      g.add(dessus);
      // Pourtour : mur plein, ouvert là où passe la rue, garde-corps au bord du vide
      const libre = (u, w) => pres(axe, u, w).e < e;
      const K = d.acces && acceder(d.acces, h, ep);
      d.c.forEach((a, i) => {
        const z = d.c[(i + 1) % d.c.length], l = dist(a, z);
        if (l < 0.05 || K?.bord((a[0] + z[0]) / 2, (a[1] + z[1]) / 2)) return; // une rampe ou une porte s'ouvre ici
        const m2 = Math.max(1, Math.round(l / 0.5)), pt = (r) => [a[0] + (z[0] - a[0]) * r, a[1] + (z[1] - a[1]) * r];
        for (let j = 0; j < m2; j++) { const u = pt(j / m2), w = pt((j + 1) / m2), v = libre((u[0] + w[0]) / 2, (u[1] + w[1]) / 2); F.q(P(...u, v ? h - ep : 0), P(...w, v ? h - ep : 0), P(...w, h + 0.12), P(...u, h + 0.12), v ? CLAIR : BETON); }
        const mi = pt(0.5), no = [(-(z[1] - a[1]) / l) * 1.6, ((z[0] - a[0]) / l) * 1.6];
        if (!bati(mi[0] + no[0], mi[1] + no[1]) && !bati(mi[0] - no[0], mi[1] - no[1])) gardeCorps(a, z, h + 0.12);
      });
      // Intérieur : parois, plafond et éclairage
      const dedans = (q, z) => OU.dans(q.x - q.v * z, q.y + q.u * z, d.c);
      for (let i = 1; i < n; i++) {
        const p = s[i - 1], q = s[i];
        for (const z of [-1, 1]) if (dedans(p, z * (e + 0.2)) || dedans(q, z * (e + 0.2))) D.q(at(p, z * e, 0), at(q, z * e, 0), at(q, z * e, h - ep), at(p, z * e, h - ep), lueur(CLAIR, p.s, 0.42));
        D.q(at(p, -e, h - ep), at(p, e, h - ep), at(q, e, h - ep), at(q, -e, h - ep), lueur(BETON, p.s, 0.3));
        if (Math.floor(q.s / 6) !== Math.floor(p.s / 6)) lampe(p, h - ep - 0.03, e);
      }
      dalles.push({ c: d.c, h, axe, e, b, K });
    }

    // ————— Voies souterraines —————
    const cle = (p) => `${Math.round(p[0])},${Math.round(p[1])}`, ranger = (l) => { const m = new Map(); for (const r of l) for (const p of [r.p[0], r.p[r.p.length - 1]]) m.has(cle(p)) ? m.get(cle(p)).push(r) : m.set(cle(p), [r]); return m; };
    const fer = (r) => r.t === 'Voie ferrée', sous = ranger(env.tunnels || []), jour = ranger([...env.r, ...env.fer.map((f) => ({ ...f, t: 'Voie ferrée', l: 0 }))]);
    /** Suit les voies de m depuis le nœud k, tout droit, sur max mètres au plus. seul : s'arrête au premier carrefour. */
    const filer = (m, k, r0, max, seul) => {
      let l = [], r = r0, L = 0;
      const vus = new Set();
      while (r && L < max) {
        vus.add(r);
        const p = cle(r.p[0]) === k ? r.p : [...r.p].reverse();
        l = l.concat(l.length ? p.slice(1) : p);
        L += long(p);
        k = cle(p[p.length - 1]);
        const s = (m.get(k) || []).filter((o) => !vus.has(o) && fer(o) === fer(r0));
        if (seul && s.length > 1) break;
        const a = p[p.length - 2], b = p[p.length - 1], cap = (o) => { const q = cle(o.p[0]) === k ? o.p : [...o.p].reverse(), u = [b[0] - a[0], b[1] - a[1]], v = [q[1][0] - q[0][0], q[1][1] - q[0][1]]; return (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1); };
        r = s.sort((u, v) => cap(v) - cap(u))[0];
        if (r && cap(r) < 0.5) r = null;
      }
      return { l, L, k };
    };
    for (const [k, rs] of sous) for (const r of rs) {
      const p = cle(r.p[0]) === k ? r.p[0] : r.p[r.p.length - 1], dehors = (jour.get(k) || []).filter((o) => fer(o) === fer(r) && o.p.length > 1);
      if (!dehors.length || !garde(...p)) continue;
      const bas = filer(sous, k, r, 400, false), autre = (jour.get(bas.k) || []).length > 0;
      // Parmi les voies au jour, la rampe est celle qui prolonge le tunnel
      const d0 = [bas.l[1][0] - bas.l[0][0], bas.l[1][1] - bas.l[0][1]], cap = (o) => { const q = cle(o.p[0]) === k ? o.p : [...o.p].reverse(); return -((q[1][0] - q[0][0]) * d0[0] + (q[1][1] - q[0][1]) * d0[1]) / (Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) * Math.hypot(...d0) || 1); };
      const o = dehors.sort((a, b) => cap(b) - cap(a))[0];
      if (cap(o) < 0.3) continue;
      const h = filer(jour, k, o, 80, true), R = Math.min(h.L, 80), axe = OU.suivre([...h.l].reverse().concat(bas.l.slice(1)), 2), depart = h.L - R;
      const portee = R + (autre ? bas.L / 2 + 1 : Math.min(150, bas.L)), pente = Math.min(0.12, Math.max(fer(r) ? 0.04 : 0.055, COUVERT / Math.max(10, R)));
      const s = axe.filter((q) => q.s >= depart && q.s <= depart + portee).map((q) => ({ ...q, s: q.s - depart }));
      if (s.length < 4) continue;
      const fond = Math.min(CREUX, s[s.length - 1].s * pente), seuil = Math.min(COUVERT, fond - 0.05), e = larg(r) / 2;
      for (const q of s) { q.f = -Math.min(fond, q.s * pente); q.couvert = q.s >= R - 1 && -q.f >= seuil; }
      bouts.add(k);
      voies.push({ s, e, fer: fer(r), fin: !autre && bas.L > 150, r });
    }
    /** Vrai si une autre voie en tranchée occupe déjà ce point : pas de mur entre deux chaussées voisines. */
    const voisine = (v, x, y, h) => voies.some((w) => { if (w === v) return false; const q = pres(w.s, x, y); return q.e < w.e - 0.1 && Math.abs(w.s[q.i].f - h) < 1.6; });
    for (const v of voies) {
      const { s, e } = v;
      for (let i = 1; i < s.length; i++) {
        const p = s[i - 1], q = s[i], uv = (o, z) => [(o.x - o.v * z) / 12, (o.y + o.u * z) / 12], co = q.couvert, T = co ? D : F;
        (co ? S : C).q(at(p, -e, p.f), at(q, -e, q.f), at(q, e, q.f), at(p, e, p.f), v.fer ? [0.4, 0.38, 0.36] : co ? lueur([1, 0.95, 0.82], p.s, 0.62) : [1, 1, 1], [uv(p, -e), uv(q, -e), uv(q, e), uv(p, e)]);
        if (v.fer) for (const z of [-0.72, 0.72]) F.barre(at(p, z, p.f + 0.1), at(q, z, q.f + 0.1), 0.06, ACIER);
        if (!co) trous.push([-1, 1].flatMap((z) => (z < 0 ? [p, q] : [q, p]).map((o) => [o.x - o.v * z * (e + 0.15), o.y + o.u * z * (e + 0.15)])));
        for (const z of [-1, 1]) {
          const mx = (p.x + q.x) / 2 - q.v * z * (e + 0.5), my = (p.y + q.y) / 2 + q.u * z * (e + 0.5);
          if (voisine(v, mx, my, q.f)) continue;
          const haut = co ? q.f + 4.3 : 0.12;
          T.q(at(p, z * e, p.f), at(q, z * e, q.f), at(q, z * e, haut), at(p, z * e, co ? p.f + 4.3 : 0.12), co ? lueur(CLAIR, p.s, 0.4) : BETON);
          if (co || -q.f < 0.35) continue;
          F.q(at(p, z * e, 0.12), at(q, z * e, 0.12), at(q, z * (e + 0.35), 0.12), at(p, z * (e + 0.35), 0.12), CLAIR);
          F.q(at(p, z * (e + 0.35), -0.05), at(q, z * (e + 0.35), -0.05), at(q, z * (e + 0.35), 0.12), at(p, z * (e + 0.35), 0.12), CLAIR);
          const bord = (o) => [o.x - o.v * z * (e + 0.18), o.y + o.u * z * (e + 0.18)];
          gardeCorps(bord(p), bord(q), 0.12);
        }
        if (co) {
          D.q(at(p, -e, p.f + 4.3), at(p, e, p.f + 4.3), at(q, e, q.f + 4.3), at(q, -e, q.f + 4.3), lueur(SOMBRE, p.s, 0.5));
          if (Math.floor(q.s / 6) !== Math.floor(p.s / 6)) lampe({ ...p }, p.f + 4.26, e);
          // Tête du tunnel : linteau jusqu'au niveau de la rue, garde-corps au-dessus
          if (!p.couvert) { F.q(at(p, -e, p.f + 4.3 - 0.35), at(p, e, p.f + 4.3 - 0.35), at(p, e, 0.12), at(p, -e, 0.12), CLAIR); gardeCorps([p.x + p.v * e, p.y - p.u * e], [p.x - p.v * e, p.y + p.u * e], 0.12); }
        }
      }
      if (v.fin) { const q = s[s.length - 1]; D.q(at(q, -e, q.f), at(q, e, q.f), at(q, e, q.f + 4.3), at(q, -e, q.f + 4.3), [0.01, 0.01, 0.01]); }
    }
    const mU = F.mesh(OU.mats().uni), mC = C.mesh(new X.MeshStandardMaterial({ map: OU.mats().chaussee.map, vertexColors: true, roughness: 0.93, side: X.DoubleSide })), mS = S.mesh(new X.MeshBasicMaterial({ map: OU.mats().chaussee.map, vertexColors: true, side: X.DoubleSide })), mD = D.mesh(new X.MeshBasicMaterial({ vertexColors: true, side: X.DoubleSide }));
    if (mD) mD.castShadow = mD.receiveShadow = false;
    if (mC) mC.castShadow = false;
    if (mS) mS.castShadow = false;
    for (const m of [mU, mC, mS, mD]) if (m) g.add(m);

    const surDalle = (x, y) => dalles.find((d) => x > d.b[0] && x < d.b[2] && y > d.b[1] && y < d.b[3] && OU.dans(x, y, d.c));
    const lieu = (x, y) => { let r = null; for (const v of voies) { const q = pres(v.s, x, y); if (q.e < v.e && (!r || q.e < r.e)) { const a = v.s[q.i], b = v.s[q.i + 1]; r = { e: q.e, y: a.f + (b.f - a.f) * q.t, couvert: b.couvert, bord: v.e - q.e }; } } return r; };
    const passer = env.passerelle && Tunnels.surPasserelle(...env.passerelle);
    /** Tablier ou rampe d'un pont levé en ce point (ouvrages3d.js les range dans env.releves) : hauteur, et vrai si la rampe est pleine. */
    const releve = (x, y) => {
      let r = null;
      for (const v of env.releves || []) {
        if (x < v.b[0] || x > v.b[2] || y < v.b[1] || y > v.b[3]) continue;
        for (let i = 1; i < v.l.length; i++) { const p = v.l[i - 1], q = v.l[i], a = q.x - p.x, b = q.y - p.y, t = Math.max(0, Math.min(1, ((x - p.x) * a + (y - p.y) * b) / (a * a + b * b || 1))); if (Math.hypot(x - p.x - a * t, y - p.y - b * t) < v.e) { const h = p.h + (q.h - p.h) * t; if (h > 0.03 && (!r || h > r.h)) r = { h, plein: v.plein }; } }
      }
      return r;
    };
    const pont = passer || env.ponts?.length ? (x, y) => passer?.(x, y) ?? releve(x, y)?.h ?? null : null, fixes = [...dalles.filter((d) => d.K), ...acces], montees = pont ? [...fixes, { b: [1e9, 1e9, 1e9, 1e9] }] : fixes;
    /** Niveau d'une rampe ou de la passerelle. avant : niveau d'où l'on vient ; de la rue, on passe sous le tablier. */
    const rampe = (x, y, avant) => { const h = pont && pont(x, y); if (h !== null && h !== undefined && (avant === undefined || Math.abs(h - avant) < 1.1)) return h; for (const d of montees) if (Math.abs(x - (d.b[0] + d.b[2]) / 2) < 70 && Math.abs(y - (d.b[1] + d.b[3]) / 2) < 70) { const n = d.K.niveau(x, y); if (n !== null) return n; } return null; };
    /** Sol sous les pieds, pour qui vient du niveau avant : rampe, descente, dessus de la dalle, sinon la rue. Une descente file sous la dalle. */
    const sol = (x, y, avant) => { const n = rampe(x, y, avant), d = surDalle(x, y); if (d?.K && avant > d.h / 2) return d.h; return n ?? 0; };
    const CORPS = Array.from({ length: 8 }, (_, k) => [Math.cos((k * Math.PI) / 4) * 0.32, Math.sin((k * Math.PI) / 4) * 0.32]);
    return {
      g, trous, voies, dalles, obstacles: mU,
      /** Niveau du dessus de la dalle ou d'une rampe, pour les objets posés dessus. */
      dalle: (x, y) => surDalle(x, y)?.h || (montees.length && rampe(x, y)) || 0,
      /** Vrai si le promeneur, au niveau donné, marche sur une dalle ou une rampe : ce qui est posé dans la rue ne l'arrête plus. */
      perche: (x, y, niv) => montees.length > 0 && Math.abs(niv) > 0.02 && (niv > -1.5 || acces.length > 0) && (!!surDalle(x, y)?.K || rampe(x, y, niv) !== null),
      /** Niveau de départ : le dessus, quand la dalle a un accès à pied. */
      depart: (x, y) => (surDalle(x, y)?.K ? surDalle(x, y).h : (pont && pont(x, y)) || 0),
      /** Niveau du promeneur : celui de la galerie s'il y est descendu, sinon la rue. */
      niveau: (x, y, avant) => { if (montees.length) { const n = sol(x, y, avant); if (n) return n; } const q = voies.length ? lieu(x, y) : null; return !q || (q.couvert && avant > -1.5) ? 0 : q.y; },
      /** Vrai si le promeneur, au niveau donné, toucherait une paroi de tunnel ou entrerait dans la masse d'une dalle. */
      bloque: (x, y, niv) => { if (niv < -1.5 && !(acces.length && rampe(x, y) !== null)) return !((lieu(x, y)?.bord ?? 0) > 0.4); if (pont) { const r = releve(x, y); if (r?.plein && niv < r.h - 0.5) return true; } const d = dalles.length && surDalle(x, y), n = montees.length ? rampe(x, y, niv) : null;
        // Près d'une dalle où l'on monte, on ne franchit ni mur ni vide : le sol doit rester à hauteur de pas tout autour des pieds
        if (montees.length && (n !== null || d?.K || CORPS.some(([a, b]) => rampe(x + a, y + b, niv) !== null)) && [[0, 0], ...CORPS].some(([a, b]) => Math.abs(sol(x + a, y + b, niv) - niv) > 0.4)) return true;
        if (d?.K && (niv > d.h / 2 || n !== null)) return false;
        return !!d && pres(d.axe, x, y).e > d.e - 0.35; },
      /** Ni arbre ni buisson au-dessus d'une rampe ouverte ou sur une dalle. */
      ouvert: (x, y) => { if (surDalle(x, y) || (montees.length && rampe(x, y) !== null)) return true; const q = voies.length && lieu(x, y); return !!q && !q.couvert; },
      /** Rue raccourcie là où elle entre dans un tunnel, pour que son bout arrondi ne déborde pas de l'entrée. */
      rogner: (r) => {
        if (!bouts.size || r.p.length < 2) return r;
        const p = r.p.map((q) => [...q]), couper = (a, b) => { const d = dist(a, b), t = Math.min(0.95, (largeur(r) / 2 + 0.4) / (d || 1)); a[0] += (b[0] - a[0]) * t; a[1] += (b[1] - a[1]) * t; };
        const debut = bouts.has(cle(r.p[0])), fin = bouts.has(cle(r.p[r.p.length - 1]));
        if (debut) couper(p[0], p[1]);
        if (fin) couper(p[p.length - 1], p[p.length - 2]);
        return debut || fin ? { ...r, p } : r;
      },
      /** Pas de lampadaire dans une trémie ni sous une dalle. */
      lampeGenee: (x, y) => !!surDalle(x, y) || (montees.length > 0 && rampe(x, y) !== null) || !!(voies.length && lieu(x, y)),
      vide: !voies.length && !dalles.length && !pont && !acces.length,
    };
  };
  return { creer };
})();
