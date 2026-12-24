// Textes de la vue 3D : noms de rues peints au sol, à l'échelle de la vue, et noms des bâtiments et monuments au clic.
window.Reperes3D = (() => {
  const X = THREE, O = Objets, TR = Terrain3D, OU = Ouvrages3D;
  const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); f(c.getContext('2d'), c.width, c.height); return c; };
  const police = '"Barlow Condensed","Arial Narrow",Arial,sans-serif';
  const USAGE = { Résidentiel: 'Habitation', 'Commercial et services': 'Commerces ou services', Industriel: 'Bâtiment industriel', Religieux: 'Édifice religieux', Sportif: 'Équipement sportif', Agricole: 'Bâtiment agricole', Annexe: 'Annexe, garage' };

  /**
   * sc scène, cam caméra, P place un point du plan, ecran(x, y, h) le ramène à l'écran, viser(e) rend le bâtiment touché,
   * nomsRues et reperes calculent la place des noms de rues, memoire est la liste des noms affichés, gardée avec le plan.
   */
  const creer = ({ sc, cam, P, ecran, viser, nomsRues, reperes, memoire, garder }) => {
    const zones = new Map(), textures = new Map();
    const peint = (cle, w, h, f, decalage) => {
      if (!textures.has(cle)) {
        const t = new X.CanvasTexture(toile(w, h, f));
        t.encoding = X.sRGBEncoding;
        t.anisotropy = 16;
        const m = new X.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.85, side: X.DoubleSide, polygonOffset: true, polygonOffsetFactor: decalage, polygonOffsetUnits: decalage, emissive: O.lin('#ffffff'), emissiveMap: t, emissiveIntensity: 0.12 });
        textures.set(cle, m);
      }
      return textures.get(cle);
    };

    // ————— Rues, vue aérienne : la taille des lettres suit l'altitude —————
    const TAILLES = [1.6, 2.3, 3.4, 5, 7.4];
    const ruban = (l, H) => {
      const n = l.p.length, po = [], u = [], id = [];
      l.p.forEach(([a, b, c, d], i) => {
        po.push(...P(a + (d * H) / 2, b - (c * H) / 2, 0.035), ...P(a - (d * H) / 2, b + (c * H) / 2, 0.035));
        u.push(i / (n - 1), 1, i / (n - 1), 0);
        if (i < n - 1) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      });
      const g = new X.BufferGeometry();
      g.setAttribute('position', new X.Float32BufferAttribute(po, 3));
      g.setAttribute('uv', new X.Float32BufferAttribute(u, 2));
      g.setIndex(id);
      g.computeVertexNormals();
      const m = new X.Mesh(g, peint('r' + l.t, 1024, (1024 * H) / l.L, (c, w, h) => {
        c.font = `700 ${h * 0.86}px ${police}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.lineJoin = 'round';
        c.lineWidth = h * 0.1;
        c.strokeStyle = 'rgba(20,24,28,.55)';
        c.strokeText(l.t, w / 2, h * 0.55, w * 0.97);
        c.fillStyle = '#fff';
        c.fillText(l.t, w / 2, h * 0.55, w * 0.97);
      }, -2));
      m.receiveShadow = true;
      return m;
    };
    const niveau = (z, n) => (z.rues[n] ||= (() => {
      const g = new X.Group();
      for (const l of nomsRues(z.env, 40 + n * 25, TAILLES[n])) if (l.m[0] >= z.env.L[0] && l.m[0] < z.env.L[2] && l.m[1] >= z.env.L[1] && l.m[1] < z.env.L[3]) g.add(ruban(l, TAILLES[n]));
      TR.eclairer(g);
      sc.add(g);
      return g;
    })());

    // ————— Rues, à hauteur d'homme : le nom en travers de la voie, comme un marquage —————
    const pas = new X.Group(), plan = new X.PlaneGeometry(4.6, 5.4).rotateX(-Math.PI / 2);
    let centre = null;
    sc.add(pas);
    const autour = (x, y) => {
      if (centre && Math.hypot(centre[0] - x, centre[1] - y) < 25) return;
      centre = [x, y];
      pas.clear();
      for (const z of zones.values()) for (const l of (z.pas ||= reperes(z.env, 26))) {
        if (Math.hypot(l.x - x, l.y - y) > 130 || l.x < z.env.L[0] || l.x >= z.env.L[2] || l.y < z.env.L[1] || l.y >= z.env.L[3]) continue;
        const r = l.t.match(/^(RUE|PLACE|COURS|AVENUE|BOULEVARD|QUAI|IMPASSE|PASSAGE|ALLÉE|CHEMIN|ROUTE)( DES | DE LA | DU | DE L['’]| DE | D['’]| )?(.+)$/), t = r ? [(r[1] + (r[2] || '')).trim(), r[3]] : ['', l.t];
        const m = new X.Mesh(plan, peint('p' + l.t, 1024, 768, (g, w) => {
          g.textAlign = 'center';
          g.fillStyle = '#fff';
          g.font = `700 230px ${police}`;
          g.fillText(t[0], w / 2, 280, w * 0.96);
          g.font = `700 400px ${police}`;
          g.fillText(t[1], w / 2, 680, w * 0.96);
        }, -3));
        m.position.set(...P(l.x, l.y, 0.04));
        m.userData.d = [l.u, l.v];
        m.receiveShadow = true;
        pas.add(m);
      }
      TR.eclairer(pas);
    };

    // ————— Lieux nommés : un point doré, et le nom au clic —————
    const pastille = new X.CanvasTexture(toile(64, 64, (g) => { g.fillStyle = '#14202a'; g.beginPath(); g.arc(32, 32, 29, 0, 7); g.fill(); g.fillStyle = '#ffd21f'; g.beginPath(); g.arc(32, 32, 21, 0, 7); g.fill(); }));
    const mp = new X.PointsMaterial({ map: pastille, size: 15 * Math.min(2, devicePixelRatio), sizeAttenuation: false, transparent: true, alphaTest: 0.4, toneMapped: false });
    const lieux = () => [...zones.values()].flatMap((z) => z.lieux);
    /** Hauteur où accrocher le nom : au-dessus du bâtiment qui se trouve là, sinon à hauteur de réverbère. */
    const sommet = (z, x, y) => { let h = 0; for (const b of z.bats) if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1 && OU.dans(x, y, b.p[0])) h = Math.max(h, b.h); return h; };
    const cartes = new X.Group();
    cartes.renderOrder = 60;
    sc.add(cartes);
    const meme = (a, b) => a.n === b.n && Math.hypot(a.x - b.x, a.y - b.y) < 3;
    const carte = (l) => {
      const F = 46, f = 28;
      const mes = document.createElement('canvas').getContext('2d');
      mes.font = `700 ${F}px ${police}`;
      const w1 = mes.measureText(l.n).width;
      mes.font = `500 ${f}px ${police}`;
      const w = Math.min(900, Math.max(w1, mes.measureText(l.k).width)) + 44, h = l.k ? 104 : 74, t = new X.CanvasTexture(toile(w, h + 26, (g) => {
        g.fillStyle = 'rgba(20,32,42,.94)';
        g.beginPath();
        g.moveTo(12, 0); g.arcTo(w, 0, w, h, 12); g.arcTo(w, h, 0, h, 12); g.arcTo(0, h, 0, 0, 12); g.arcTo(0, 0, w, 0, 12);
        g.fill();
        g.beginPath(); g.moveTo(w / 2 - 14, h - 1); g.lineTo(w / 2 + 14, h - 1); g.lineTo(w / 2, h + 26); g.fill();
        g.textAlign = 'center';
        g.fillStyle = '#fff';
        g.font = `700 ${F}px ${police}`;
        g.fillText(l.n, w / 2, 52, w - 40);
        g.fillStyle = '#ffd21f';
        g.font = `500 ${f}px ${police}`;
        g.fillText(l.k, w / 2, 87, w - 40);
      }));
      t.encoding = X.sRGBEncoding;
      const s = new X.Sprite(new X.SpriteMaterial({ map: t, sizeAttenuation: false, depthTest: false, transparent: true, fog: false, toneMapped: false }));
      s.center.set(0.5, 0);
      s.position.set(...P(l.x, l.y, l.h));
      s.renderOrder = 60;
      s.userData = { l, w, h: h + 26 };
      cartes.add(s);
      return s;
    };
    const oter = (s) => { cartes.remove(s); s.material.map.dispose(); s.material.dispose(); };
    let passage = null; // nom demandé sur un bâtiment sans nom : une réponse d'un instant, non gardée
    const basculer = (l) => {
      if (passage) { oter(passage); passage = null; }
      const s = cartes.children.find((c) => meme(c.userData.l, l)), i = memoire.findIndex((m) => meme(m, l));
      if (s) oter(s);
      if (i >= 0) memoire.splice(i, 1);
      if (!s) { carte(l); memoire.push({ x: +l.x.toFixed(1), y: +l.y.toFixed(1), h: +l.h.toFixed(1), n: l.n, k: l.k }); }
      garder();
    };
    for (const l of memoire) carte(l);

    const ajouter = (cle, env, bats) => {
      const z = { env, bats, rues: [], lieux: [] }, vus = [];
      for (const l of env.noms) {
        if (l.x < env.L[0] || l.x >= env.L[2] || l.y < env.L[1] || l.y >= env.L[3] || vus.some((o) => meme(o, l) || (o.n === l.n && Math.hypot(o.x - l.x, o.y - l.y) < 80))) continue;
        vus.push(l);
        z.lieux.push({ x: l.x, y: l.y, h: (sommet(z, l.x, l.y) || 3) + 4, n: l.n, k: l.d || l.k, i: l.i, p: l.p });
      }
      zones.set(cle, z);
      if (z.lieux.length) {
        const g = new X.BufferGeometry();
        g.setAttribute('position', new X.Float32BufferAttribute(z.lieux.flatMap((l) => P(l.x, l.y, l.h)), 3));
        z.points = new X.Points(g, mp);
        sc.add(z.points);
      }
      centre = null;
    };
    const retirer = (cle) => {
      const z = zones.get(cle);
      if (!z) return;
      zones.delete(cle);
      for (const g of z.rues) if (g) { sc.remove(g); g.children.forEach((m) => m.geometry.dispose()); }
      if (z.points) { sc.remove(z.points); z.points.geometry.dispose(); }
      centre = null;
    };

    let points = true;
    const proche = (e) => {
      if (!points) return null;
      let best = null, d = e.pointerType === 'touch' ? 24 : 14;
      for (const l of lieux()) { const q = ecran(l.x, l.y, l.h), r = q ? Math.hypot(q[0] - e.clientX, q[1] - e.clientY) : 1e9; if (r < d && !cache(l, e)) { d = r; best = l; } }
      return best;
    };
    /** Un point caché par un immeuble ne répond pas. */
    const cache = (l, e) => { const b = viser(e), c = cam.position, p = P(l.x, l.y, l.h); return b && b.t < Math.hypot(p[0] - c.x, p[1] - c.y, p[2] - c.z) - 6; };
    const surCarte = (e) => cartes.children.find((s) => { const l = s.userData.l, q = ecran(l.x, l.y, l.h), [w, h] = s.userData.px || [0, 0]; return q && Math.abs(q[0] - e.clientX) < w / 2 && e.clientY < q[1] && e.clientY > q[1] - h; });
    /** Répond à un clic. Rend vrai si quelque chose a été nommé ou effacé. */
    const toucher = (e) => {
      const s = surCarte(e);
      if (s) { if (s === passage) { oter(s); passage = null; } else basculer(s.userData.l); return true; }
      const l = proche(e);
      if (l) { basculer(l); return true; }
      const efface = !!passage;
      if (passage) { oter(passage); passage = null; }
      const t = viser(e);
      if (!t) return efface;
      const { b, x, y } = t, mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
      const ici = lieux().filter((o) => (o.p ? OU.dans(x, y, o.p[0]) || OU.dans(mx, my, o.p[0]) : false) || OU.dans(o.x, o.y, b.p[0])).sort((o, q) => (o.p ? Math.abs(OU.aire(o.p[0])) : 0) - (q.p ? Math.abs(OU.aire(q.p[0])) : 0))[0];
      if (ici) { basculer({ ...ici, x: mx, y: my, h: b.h + 4 }); return true; }
      passage = carte({ x: mx, y: my, h: b.h + 1, ...(b.mon?.abri ? { h: 5, n: b.nom, k: 'Mobilier urbain' } : { n: USAGE[b.u] || 'Bâtiment', k: `Sans nom à l’IGN, ${Math.round(b.h)} m de haut` }) });
      return true;
    };

    /** À chaque image : choisit la taille des noms de rues, tourne les marquages vers le promeneur, règle la taille des cartes. */
    const maj = (R, visibles) => {
      const pied = R.mode === 'pied', q = Math.max(TAILLES[0], R.r * 0.021);
      let n = 0;
      while (n < TAILLES.length - 1 && q > (TAILLES[n] + TAILLES[n + 1]) / 2) n++;
      for (const z of zones.values()) { if (visibles && !pied) niveau(z, n); z.rues.forEach((g, i) => { if (g) g.visible = visibles && !pied && i === n; }); }
      pas.visible = visibles && pied;
      if (pas.visible) {
        autour(R.p.x + R.cx, R.p.z + R.cy);
        for (const m of pas.children) { const [u, v] = m.userData.d, s = u * (m.position.x - R.p.x) + v * (m.position.z - R.p.z) >= 0 ? 1 : -1; m.rotation.y = Math.atan2(-u * s, -v * s); }
      }
      // Cartes : pleine taille de près, réduites au loin, jamais illisibles
      const H = R.rn.domElement.clientHeight || innerHeight, k = (2 * Math.tan((cam.fov * Math.PI) / 360)) / H;
      for (const s of cartes.children) {
        const d = s.position.distanceTo(cam.position), e = 0.52 * Math.max(0.62, Math.min(1.25, (140 / d) ** 0.4)), { w, h } = s.userData;
        s.userData.px = [w * e, h * e];
        s.scale.set(w * e * k, h * e * k, 1);
        s.visible = d < 2500;
      }
    };
    return {
      ajouter, retirer, maj, toucher, survol: (e) => !!surCarte(e) || !!proche(e),
      montrer: (v) => { points = v; for (const z of zones.values()) if (z.points) z.points.visible = v; cartes.visible = v; }, get points() { return points; }, get lieux() { return lieux(); },
      fermer: () => { for (const m of textures.values()) { m.map.dispose(); m.dispose(); } pastille.dispose(); },
    };
  };
  return { creer };
})();
