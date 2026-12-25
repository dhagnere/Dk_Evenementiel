/*
 * Intérieur d'un bâtiment, ouvert en fenêtre depuis la vue 3D : murs extrudés à l'échelle, matériel posé comme dehors, cloisons
 * tracées à la main, plan importé et calé. Mètres partout : x vers la droite, y du plan (z de la scène) vers le bas.
 * Le matériel appartient au plan de l'événement ; cloisons, hauteurs et plan importé appartiennent au bâtiment.
 */
window.Interieur3D = (() => {
  const X = THREE, O = Objets;
  const YEUX = 1.65, PORTE = 2.1, CORPS = 0.25;
  const borne = (v, a, b) => Math.max(a, Math.min(b, v));
  const lin = (c) => new X.Color(c).convertSRGBToLinear();
  const EPAISSEURS = { m: 0.25, c: 0.1, v: 0.08, g: 0.06, p: 0.08 };
  const NATURES = [['c', 'CLOISON'], ['m', 'MUR'], ['v', 'VITRAGE'], ['g', 'GARDE-CORPS']];
  const TONS = ['#4c86c6', '#5aa469', '#d99a3d', '#b8629a', '#7a6cc0', '#3aa0a0', '#b5695a'];

  // ————— Géométrie du plan —————
  const dedans = (p, l) => { let k = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > p[1] !== l[j][1] > p[1] && p[0] < ((l[j][0] - l[i][0]) * (p[1] - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) k = !k; return k; };
  const aire = (l) => Math.abs(l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
  /** Part t de a vers b et distance d de p au segment. */
  const surSeg = (p, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], l = u * u + v * v, t = l ? borne(((p[0] - a[0]) * u + (p[1] - a[1]) * v) / l, 0, 1) : 0; return { t, d: Math.hypot(p[0] - a[0] - t * u, p[1] - a[1] - t * v), p: [a[0] + t * u, a[1] + t * v] }; };
  /** Point intérieur à un contour, le plus loin possible de ses bords : sert à poser les noms et le marcheur. */
  const coeur = (l) => {
    const xs = l.map((p) => p[0]), ys = l.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    let best = null;
    for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) {
      const p = [x0 + ((x1 - x0) * i) / 16, y0 + ((y1 - y0) * j) / 16];
      if (!dedans(p, l)) continue;
      let d = 1e9;
      l.forEach((a, n) => { d = Math.min(d, surSeg(p, a, l[(n + 1) % l.length]).d); });
      if (!best || d > best.d) best = { p, d };
    }
    return best || { p: [(x0 + x1) / 2, (y0 + y1) / 2], d: 1 };
  };

  /** Emprise d'un bâtiment (contours en mètres du plan) redressée : son plus long mur à l'horizontale, coin haut gauche à 3 m du bord. */
  const redresser = (anneaux) => {
    let a = 0, L = 0;
    const g = anneaux[0];
    g.forEach((p, i) => { const q = g[(i + 1) % g.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > L) { L = l; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } });
    a = Math.atan(Math.tan(a)); // un mur n'a pas de sens : jamais de plan à l'envers
    const c = Math.cos(-a), s = Math.sin(-a), t = anneaux.map((r) => r.map(([x, y]) => [x * c - y * s, x * s + y * c]));
    const x0 = Math.min(...t.flat().map((p) => p[0])) - 3, y0 = Math.min(...t.flat().map((p) => p[1])) - 3;
    return t.map((r) => { const o = r.map(([x, y]) => [+(x - x0).toFixed(2), +(y - y0).toFixed(2)]); const n = o.length - 1; if (Math.hypot(o[0][0] - o[n][0], o[0][1] - o[n][1]) < 0.02) o.pop(); return o; });
  };
  /** Niveaux d'un bâtiment dont on n'a que l'emprise. Un mur commun à deux corps du bâtiment est laissé ouvert : à tracer si besoin. */
  const coquille = (anneaux, etages, haut) => {
    const p = anneaux.flat(), l = Math.max(...p.map((q) => q[0])) + 3, d = Math.max(...p.map((q) => q[1])) + 3, n = borne(Math.round(etages || 1), 1, 12);
    const mitoyen = (a, b, k) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return anneaux.some((r, i) => i !== k && r.some((q, j) => surSeg(m, q, r[(j + 1) % r.length]).d < 0.4)); };
    const lignes = anneaux.flatMap((r, k) => {
      const o = []; let c = null;
      r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if (mitoyen(a, b, k)) { c = null; return; } if (c) c.push(b); else o.push((c = [a, b])); });
      return o.map((q) => ({ t: 'm', e: 0.35, p: q }));
    });
    const H = n > 1 ? 3 : borne(haut || 3, 2.6, 12);
    return Array.from({ length: n }, (_, i) => ({ k: i ? `e${i}` : 'rdc', nom: i ? `${i}${i > 1 ? 'e' : 'er'} étage` : 'Rez-de-chaussée', l, d, h: +H.toFixed(1), murs: [], lignes, zones: [], poteaux: [], portes: [], sol: anneaux }));
  };

  /**
   * o : racine, hote, T (types), menu, plier, note, esc, nf, propre, creer (nouvel élément), edit, tactile, toast, sauver (image PNG), fermer,
   * cle, nom, source, precision, niveaux, plan (vrai si repris d'un plan d'architecte), coque, perso, garder, fonds (envoyer, retirer, url, lire),
   * poses ({ niveau: { nom, items } }), changer
   */
  const ouvrir = (o) => {
    const { T, esc, nf, edit } = o, boite = o.hote, doc = document;
    const petit = () => innerWidth <= 1000;
    boite.innerHTML = `<div class="fen"><div class="hd"><h2><span>${esc(o.nom)}</span><small>${o.plan ? 'Plan d’architecte, à l’échelle' : 'Emprise IGN, à l’échelle'}</small></h2>
<label>Niveau <select data-i="niv"></select></label><span class="gr" role="group" aria-label="Point de vue"><button data-v="plan">Dessus</button><button data-v="orbite">Perspective</button><button data-v="pied">À pied</button></span>
<label class="mu">Murs <b></b><input type="range" data-i="coupe" min="0.2" step="0.1"></label><button data-a="png">Image PNG</button><button class="go" data-a="fin">Sortir</button></div>
<div class="co"><div class="ga"${edit ? '' : ' hidden'}><input type="search" placeholder="Rechercher : chaise, scène…" aria-label="Rechercher un élément"><div class="liste3"></div></div>
<div class="vu"><canvas tabindex="0" aria-label="Intérieur en 3D"></canvas><div class="fl di" role="status" hidden><span></span><button>Terminer</button></div><div class="ma" aria-hidden="true"><i></i></div><div class="pz"></div></div>
<div class="dr"></div></div><div class="on">${edit ? '<button data-s="ga">Ajouter</button>' : ''}<button data-s="dr">Réglages</button></div></div>`;
    boite.hidden = false;
    const $ = (s) => boite.querySelector(s), cv = $('canvas'), dr = $('.dr'), vu = $('.vu');

    // ————— Niveaux : ceux du plan ou de l'emprise, complétés par ce qui a été tracé —————
    const tr = new Map((o.perso?.niveaux || []).map((n) => [n.k, { ...n, lignes: n.lignes.map((l) => ({ ...l, p: l.p.map((p) => [...p]) })) }]));
    const niveaux = o.niveaux.map((n) => ({ ...n }));
    for (const n of tr.values()) if (!niveaux.some((q) => q.k === n.k)) niveaux.push({ ...niveaux[0], k: n.k, nom: n.nom, h: n.h || 3, zones: [], murs: o.plan ? [] : niveaux[0].murs, lignes: o.plan ? [] : niveaux[0].lignes, portes: [], poteaux: [] });
    const poses = JSON.parse(JSON.stringify(o.poses || {}));
    let N = null, items = [], sel = null, selL = null, outil = null, trait = [], toute = true, undo = [], redo = [], fin = false;
    const perso = () => { if (!tr.has(N.k)) tr.set(N.k, { k: N.k, nom: N.nom, lignes: [] }); return tr.get(N.k); };
    const lignes = () => tr.get(N.k)?.lignes || [];
    const haut = () => tr.get(N.k)?.h || N.h;
    const get = (id) => items.find((i) => i.id === id);

    // ————— Scène —————
    const rn = new X.WebGLRenderer({ canvas: cv, antialias: true });
    rn.outputEncoding = X.sRGBEncoding; rn.toneMapping = X.ACESFilmicToneMapping; rn.toneMappingExposure = 1.05;
    rn.shadowMap.enabled = true; rn.shadowMap.type = X.PCFSoftShadowMap; rn.shadowMap.autoUpdate = false;
    const sc = new X.Scene(), cam = new X.PerspectiveCamera(42, 1, 0.1, 900), jour = new X.DirectionalLight('#fff4e2', 1.15);
    sc.background = lin('#dfe5e8');
    sc.add(new X.HemisphereLight('#f4f8ff', '#8d8474', 0.85), jour, jour.target);
    jour.castShadow = !window.Appareil?.telephone; jour.shadow.mapSize.set(2048, 2048); jour.shadow.bias = -0.0006; jour.shadow.normalBias = 0.03;
    const matMur = (c, x = {}) => new X.MeshStandardMaterial({ color: lin(c), roughness: 0.92, ...x });
    const MURS = { m: matMur('#d8d2c5'), c: matMur('#efebe2'), v: matMur('#a9d3e6', { transparent: true, opacity: 0.32, roughness: 0.15, depthWrite: false, side: X.DoubleSide }), g: matMur('#7d868c', { roughness: 0.5, metalness: 0.5 }), p: matMur('#b98d5e', { transparent: true, opacity: 0.55, side: X.DoubleSide }), choisi: matMur('#ffd21f') };
    const COUPE = new X.MeshBasicMaterial({ color: lin('#3d4449') }), PLAFOND = matMur('#f3f1ec', { side: X.FrontSide }), SOL = matMur('#c9c4ba'), DALLE = matMur('#e7e4dd');
    const gBati = new X.Group(), gPose = new X.Group(), gAide = new X.Group(), gFond = new X.Group();
    sc.add(gBati, gPose, gAide, gFond);
    // Matériaux du matériel, copiés : ceux de la vue extérieure réagissent aux lampadaires de la rue
    const copies = new Map();
    const local = (m) => { if (!copies.has(m)) { const c = m.clone(); if (c.emissive && m.userData.nuit) c.emissiveIntensity = 0.35 * m.userData.nuit; copies.set(m, c); } return copies.get(m); };
    const vider = (g, mats) => { for (const e of [...g.children]) { g.remove(e); e.traverse((m) => { m.geometry?.dispose(); if (mats) { m.material?.map?.dispose(); m.material?.dispose?.(); } }); } };

    let rq = 0, prec = 0;
    const vue = () => { if (!fin) rq ||= requestAnimationFrame((t) => { rq = 0; if (fin) return; const dt = Math.min(0.05, (t - prec) / 1000 || 0.016); prec = t; const encore = marche(dt); dessiner(); if (encore) vue(); }); };
    const ombres = () => { rn.shadowMap.needsUpdate = true; };

    // ————— Bâti : murs, portes, sol, plafond —————
    let heurts = [], portes = [], hausses = [], coupe = 2.4;
    /** Extrusion d'un contour, haute d'un mètre : la hauteur se règle ensuite d'un coup d'échelle. */
    const prisme = (p, trous = []) => { const s = new X.Shape(p.map(([x, y]) => new X.Vector2(x, y))); s.holes = trous.map((h) => new X.Path(h.map(([x, y]) => new X.Vector2(x, y)))); return s; };
    const dresser = (s) => { const g = new X.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, 1, 0); return g; };
    const aplat = (s, y) => { const g = new X.ShapeGeometry(s); g.rotateX(Math.PI / 2); const i = g.index; for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 2)); i.setX(k + 2, a); } g.computeVertexNormals(); g.translate(0, y, 0); return g; };
    const bati = () => {
      for (const e of gBati.children) if (e.userData.zone) { e.material.map?.dispose(); e.material.dispose(); }
      vider(gBati); heurts = []; portes = []; hausses = [];
      const H = haut(), parH = new Map(), lot = (h) => { if (!parH.has(h)) parH.set(h, new X.Group()); return parH.get(h); };
      const maille = (g, geo, mat) => { const e = new X.Mesh(geo, mat); g.add(e); return e; };
      const miennes = lignes(), trous = miennes.filter((l) => l.t === 'p').map((l) => ({ a: l.p[0], b: l.p[1], l }));
      // Murs du plan, relevés en contours
      for (const p of N.murs) {
        const s = prisme(p[0], p.slice(1)), g = lot(H);
        maille(g, dresser(s), MURS.m); maille(g, aplat(s, 1.0), COUPE);
        for (const r of p) r.forEach((a, i) => heurts.push([a, r[(i + 1) % r.length], 0]));
      }
      for (const [x, y, r] of N.poteaux || []) { const g = lot(H), c = new X.CylinderGeometry(r, r, 1, 18); c.translate(x, 0.5, y); maille(g, c, MURS.m); const t = new X.CircleGeometry(r, 18); t.rotateX(-Math.PI / 2); t.translate(x, 1.0, y); maille(g, t, COUPE); heurts.push([[x - r, y], [x + r, y], r]); }
      // Lignes : on ôte la largeur des portes, puis on monte chaque morceau
      const linteaux = [];
      for (const l of [...N.lignes, ...miennes.filter((q) => q.t !== 'p')]) {
        const h = Math.min(H, l.h || (l.t === 'g' ? 1.1 : H)), mat = l === selL ? MURS.choisi : MURS[l.t], g = lot(h);
        for (let i = 1; i < l.p.length; i++) {
          const a = l.p[i - 1], b = l.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (L < 0.02) continue;
          let libres = [[i > 1 ? -l.e / 2 : 0, i < l.p.length - 1 ? L + l.e / 2 : L]];
          for (const q of trous) {
            const u = surSeg(q.a, a, b), v = surSeg(q.b, a, b);
            if (u.d > 0.3 || v.d > 0.3) continue;
            const [m, n] = [u.t * L, v.t * L].sort((c, d) => c - d);
            if (n - m < 0.3) continue;
            libres = libres.flatMap(([c, d]) => [[c, Math.min(d, m)], [Math.max(c, n), d]].filter(([c2, d2]) => d2 - c2 > 0.01));
            if (h > PORTE + 0.1) linteaux.push([m, n, a, b, L, l.e, h, l.t]);
          }
          const an = -Math.atan2(b[1] - a[1], b[0] - a[0]), ou = (t) => [a[0] + ((b[0] - a[0]) * t) / L, a[1] + ((b[1] - a[1]) * t) / L];
          for (const [c, d] of libres) {
            const [x, y] = ou((c + d) / 2), q = new X.BoxGeometry(d - c, 1, l.e); q.translate(0, 0.5, 0); q.rotateY(an); q.translate(x, 0, y); maille(g, q, mat);
            if (l.t !== 'v') { const t = new X.PlaneGeometry(d - c, l.e); t.rotateX(-Math.PI / 2); t.rotateY(an); t.translate(x, 1.0, y); maille(g, t, l === selL ? MURS.choisi : COUPE); }
            heurts.push([ou(c), ou(d), l.e / 2]);
          }
        }
      }
      const poserLot = (g, h, bas = 0) => { const f = O.fusion(g); for (const m of f.children) { if (m.material === MURS.v || m.material === MURS.p) { m.castShadow = false; m.renderOrder = 2; } if (m.material === COUPE) { m.castShadow = m.receiveShadow = false; m.position.y = 0.003; } } f.position.y = bas; hausses.push({ f, h, bas }); gBati.add(f); };
      const gl = new Map();
      for (const [m, n, a, b, L, e, h, t] of linteaux) { const c = (m + n) / 2 / L, q = new X.BoxGeometry(n - m, 1, e); q.translate(0, 0.5, 0); q.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0])); q.translate(a[0] + (b[0] - a[0]) * c, 0, a[1] + (b[1] - a[1]) * c); if (!gl.has(h)) gl.set(h, new X.Group()); maille(gl.get(h), q, MURS[t]); }
      // Au-dessus des portes du plan, le mur reprend : 2,10 m de passage, 4 m pour les grandes ouvertures de livraison
      for (const [x, y, u, v] of N.portes || []) { const L = Math.hypot(u - x, v - y); if (L < 4 && H > PORTE + 0.3) linteaux.push([0, L, [x, y], [u, v], L, 0.2, H, 'm']); }
      for (const [h, g] of parH) if (g.children.length) poserLot(g, h);
      for (const [h, g] of gl) poserLot(g, h, PORTE);
      // Portes du plan et portes ajoutées
      const gp = new X.Group();
      for (const [a, b, l] of [...(N.portes || []).map((p) => [[p[0], p[1]], [p[2], p[3]], null]), ...trous.map((q) => [q.a, q.b, q.l])]) {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = new X.BoxGeometry(L, 1, 0.06);
        q.translate(0, 0.5, 0); q.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0])); q.translate((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2);
        maille(gp, q, l && l === selL ? MURS.choisi : MURS.p); portes.push([a, b]);
      }
      if (gp.children.length) poserLot(gp, PORTE);
      // Sol, zones et plafonds
      const formes = N.sol ? N.sol.map((r) => prisme(r)) : [prisme([[0, 0], [N.l, 0], [N.l, N.d], [0, N.d]])];
      const plan = (s, y, mat, ombre) => { const e = new X.Mesh(aplat(s, y), mat); e.receiveShadow = ombre; gBati.add(e); return e; };
      if (N.sol) { const g = new X.Mesh(new X.PlaneGeometry(N.l + 60, N.d + 60).rotateX(-Math.PI / 2).translate(N.l / 2, -0.05, N.d / 2), SOL); g.receiveShadow = true; gBati.add(g); }
      for (const s of formes) plan(s, 0, DALLE, true);
      const ciel = (s, y) => { const g = new X.ShapeGeometry(s); g.rotateX(Math.PI / 2); g.translate(0, y, 0); const e = new X.Mesh(g, PLAFOND); e.userData.ciel = 1; gBati.add(e); };
      for (const s of formes) ciel(s, H);
      N.zones.forEach((z, i) => {
        const s = prisme(z.p), m = new X.MeshBasicMaterial({ color: lin(TONS[i % TONS.length]), transparent: true, opacity: 0.13, depthWrite: false }), e = plan(s, 0.012, m, false); e.renderOrder = 1; e.userData.zone = 1;
        if (z.h && z.h < H - 0.05) ciel(s, z.h);
        gBati.add(nomAuSol(z.n, z));
      });
      quadrillage(); monter(); ombres();
    };
    /** Nom d'une zone écrit sur le sol, à la taille de la pièce. */
    const nomAuSol = (t, z) => {
      const xs = z.p.map((p) => p[0]), c = coeur(z.p), l = borne(Math.min(c.d * 3.2, (Math.max(...xs) - Math.min(...xs)) * 0.8), 2, 22), k = doc.createElement('canvas'); k.width = 1024; k.height = 128;
      const g = k.getContext('2d'); g.fillStyle = '#14202a'; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 104; do g.font = `600 ${s}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; while (g.measureText(t).width > 1000 && (s -= 4) > 20); g.fillText(t, 512, 66);
      const m = new X.CanvasTexture(k); m.encoding = X.sRGBEncoding; m.anisotropy = 8;
      const e = new X.Mesh(new X.PlaneGeometry(l, l / 8).rotateX(-Math.PI / 2), new X.MeshBasicMaterial({ map: m, transparent: true, opacity: 0.6, depthWrite: false })); e.position.set(c.p[0], 0.02, c.p[1]); e.renderOrder = 1; e.userData.zone = 1; return e;
    };
    /** Repère au sol : un carreau tous les mètres, un trait plus fort tous les cinq. */
    const quadrillage = () => {
      const f = [[], []], bat = N.sol ? N.sol.flat() : [[0, 0], [N.l, N.d]], x0 = Math.floor(Math.min(...bat.map((p) => p[0]))), x1 = Math.ceil(Math.max(...bat.map((p) => p[0]))), y0 = Math.floor(Math.min(...bat.map((p) => p[1]))), y1 = Math.ceil(Math.max(...bat.map((p) => p[1])));
      for (let x = x0; x <= x1; x++) f[(x - x0) % 5 ? 0 : 1].push(x, 0.016, y0, x, 0.016, y1);
      for (let y = y0; y <= y1; y++) f[(y - y0) % 5 ? 0 : 1].push(x0, 0.016, y, x1, 0.016, y);
      f.forEach((p, i) => { const e = new X.LineSegments(new X.BufferGeometry().setAttribute('position', new X.Float32BufferAttribute(p, 3)), new X.LineBasicMaterial({ color: '#4b565d', transparent: true, opacity: i ? 0.3 : 0.1, depthWrite: false })); e.userData.grille = 1; e.renderOrder = 1; gBati.add(e); });
    };
    /** Murs à la hauteur de coupe ; entiers, avec le plafond, quand on marche. */
    const monter = () => {
      const pied = R.mode === 'pied', c = pied ? 99 : coupe;
      for (const { f, h, bas } of hausses) { const v = Math.min(h, c) - bas; f.visible = v > 0.02; f.scale.y = Math.max(0.02, v); }
      for (const e of gBati.children) { if (e.userData.ciel) e.visible = pied; }
      $('.mu').hidden = pied;
      vue();
    };

    // ————— Plan importé —————
    let texte = null;
    const fondDe = () => tr.get(N.k)?.fond || null;
    const montrerFond = () => {
      const f = fondDe(); vider(gFond);
      if (!f) { texte?.dispose(); texte = null; return vue(); }
      const url = o.fonds.url(N.k, f.v);
      const poserFond = () => { vider(gFond); const q = fondDe(); if (!q || !texte) return; const e = new X.Mesh(new X.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0.5), new X.MeshBasicMaterial({ map: texte, transparent: true, opacity: q.o, depthWrite: false, toneMapped: false })); e.renderOrder = 1; e.scale.set(q.l / q.k, 1, q.d / q.k); const g = new X.Group(); g.add(e); g.position.set(q.x, 0.01, q.y); g.rotation.y = (-q.r * Math.PI) / 180; gFond.add(g); vue(); };
      if (texte?.userDataUrl === url) return poserFond();
      new X.TextureLoader().load(url, (t) => { if (fin) return t.dispose(); texte?.dispose(); t.encoding = X.sRGBEncoding; t.anisotropy = 8; t.userDataUrl = url; texte = t; poserFond(); }, undefined, () => o.toast('Le plan importé n’a pas pu s’afficher.'));
    };

    // ————— Matériel —————
    const signature = (i) => [i.t, i.w, i.d, i.h, i.n].join('|');
    const instances = new Map(); // élément → [maillages, rang]
    const place = new X.Matrix4(), rot = new X.Quaternion(), UN = new X.Vector3(1, 1, 1), Y = new X.Vector3(0, 1, 0), ou3 = new X.Vector3();
    const matrice = (i) => place.compose(ou3.set(i.x, 0, i.y), rot.setFromAxisAngle(Y, (-i.r * Math.PI) / 180), UN);
    const poser = () => {
      for (const e of [...gPose.children]) { gPose.remove(e); e.traverse((m) => m.geometry?.dispose()); e.dispose?.(); }
      instances.clear();
      const lots = new Map();
      for (const i of items) {
        const t = T[i.t];
        if (!i.p) { const s = signature(i); if (!lots.has(s)) lots.set(s, []); lots.get(s).push(i); continue; }
        const g = new X.Group();
        if (t.k === 'z' || !t.u) { const q = O.trace(i, t.k === 'z'); if (q) g.add(q); }
        else for (let n = 1; n < i.p.length; n++) {
          const p = i.p[n - 1], q = i.p[n], L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(L / t.u));
          if (L < 0.05) continue;
          for (let k = 0; k < m; k++) { const e = (k + 0.5) / m, b = O.barriere(i.t, L / m, { ...i, h: i.h ?? t.h, w: i.w ?? t.w, nb: m }, k); b.position.set(p[0] + (q[0] - p[0]) * e, 0, p[1] + (q[1] - p[1]) * e); b.rotation.y = -Math.atan2(q[1] - p[1], q[0] - p[0]); g.add(b); }
        }
        const f = O.fusion(g); for (const m of f.children) m.material = local(m.material); gPose.add(f);
      }
      // Un seul modèle par élément identique : mille chaises coûtent le prix d'une
      for (const l of lots.values()) {
        const f = O.fusion(O.modele(l[0])), M = f.children.map((m) => { const e = new X.InstancedMesh(m.geometry, local(m.material), l.length); e.castShadow = e.receiveShadow = true; e.frustumCulled = false; gPose.add(e); return e; });
        l.forEach((i, n) => { matrice(i); for (const e of M) e.setMatrixAt(n, place); instances.set(i, [M, n]); });
      }
      ombres(); aides(); vue();
    };
    const deplacer = (l) => { for (const i of l) { const q = instances.get(i); if (!q) return poser(); matrice(i); for (const e of q[0]) { e.setMatrixAt(q[1], place); e.instanceMatrix.needsUpdate = true; } } ombres(); aides(); vue(); };

    // ————— Contrôles : plafond, murs, portes —————
    const versLocal = (i, p) => { const a = (i.r * Math.PI) / 180, u = p[0] - i.x, v = p[1] - i.y; return [u * Math.cos(a) + v * Math.sin(a), -u * Math.sin(a) + v * Math.cos(a)]; };
    const zoneDe = (p) => N.zones.filter((z) => dedans(p, z.p)).sort((a, b) => (a.h || 99) - (b.h || 99))[0] || null;
    const plafond = (p) => zoneDe(p)?.h || haut();
    /** Vrai si le segment a-b passe dans le rectangle de demi-côtés u, v centré à l'origine. */
    const traverse = (a, b, u, v) => { let t0 = 0, t1 = 1; for (const [p, d, m] of [[a[0], b[0] - a[0], u], [a[1], b[1] - a[1], v]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(p) > m) return false; continue; } const q = (-m - p) / d, r = (m - p) / d; t0 = Math.max(t0, Math.min(q, r)); t1 = Math.min(t1, Math.max(q, r)); } return t0 <= t1; };
    const alertes = (i) => {
      if (i.p) return [];
      const r = [], P = plafond([i.x, i.y]), t = T[i.t];
      if (i.h > P + 0.01) r.push(`Dépasse le plafond : ${nf(i.h, 2)} m pour ${nf(P, 2)} m.`);
      if (t.sol) return r;
      const R0 = Math.hypot(i.w, i.d) / 2 + 1.2, pres = (a, b) => surSeg([i.x, i.y], a, b).d < R0;
      if (heurts.some(([a, b, e]) => pres(a, b) && traverse(versLocal(i, a), versLocal(i, b), i.w / 2 + e - 0.06, i.d / 2 + e - 0.06))) r.push('Touche un mur ou un poteau.');
      if (portes.some(([a, b]) => pres(a, b) && traverse(versLocal(i, a), versLocal(i, b), i.w / 2 + 0.85, i.d / 2 + 0.85))) r.push('À moins de 90 cm d’une porte : passage à garder libre.');
      return r;
    };

    // ————— Historique et enregistrement —————
    const photo = () => JSON.stringify({ items, lignes: lignes(), h: tr.get(N.k)?.h, fond: fondDe() });
    const snap = () => { undo.push(photo()); if (undo.length > 80) undo.shift(); redo = []; };
    let tG = 0;
    const garderBati = () => {
      if (!o.garder) return;
      clearTimeout(tG);
      tG = setTimeout(() => { tG = 0; o.garder({ nom: o.nom, ...(o.coque ? { coque: o.coque } : {}), niveaux: [...tr.values()] }); }, 700);
    };
    const garder = () => { if (!edit) return; for (const i of items) if (i.p) i.p = i.p.map((p) => p.map((v) => +v.toFixed(2))); else { i.x = +i.x.toFixed(2); i.y = +i.y.toFixed(2); } poses[N.k] = { nom: N.nom, items }; o.changer(poses); };
    const rejouer = (a, b) => {
      if (!a.length) return;
      b.push(photo()); const q = JSON.parse(a.pop()), av = JSON.stringify([lignes(), haut(), fondDe()]);
      items = q.items; sel = null; selL = null;
      if (o.garder && JSON.stringify([q.lignes, q.h || N.h, q.fond]) !== av) { const p = perso(); p.lignes = q.lignes; if (q.h) p.h = q.h; else delete p.h; if (q.fond) p.fond = q.fond; else delete p.fond; bati(); montrerFond(); garderBati(); }
      garder(); poser(); panneau();
    };

    // ————— Point de vue —————
    const R = { mode: 'orbite', c: [0, 0], r: 60, th: 0, ph: 0.7, p: [0, 0], ya: 0, pi: 0, but: null, tenues: new Set(), manche: null };
    const recadrer = () => {
      const p = N.sol ? N.sol.flat() : [...N.zones.flatMap((z) => z.p), ...N.lignes.flatMap((l) => l.p)], xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), l = Math.max(...xs) - Math.min(...xs), d = Math.max(...ys) - Math.min(...ys), a = Math.max(0.4, vu.clientWidth / Math.max(1, vu.clientHeight));
      R.c = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2]; R.th = 0;
      R.r = borne((Math.max(d * 1.12, (l * 1.08) / a) / 2 / Math.tan((21 * Math.PI) / 180)) * (R.mode === 'plan' ? 1 : 1.08), 8, 400);
      jour.target.position.set(R.c[0], 0, R.c[1]); jour.position.set(R.c[0] - 40, 90, R.c[1] + 45); jour.target.updateMatrixWorld();
      const m = Math.max(l, d) * 0.72 + 4; Object.assign(jour.shadow.camera, { left: -m, right: m, top: m, bottom: -m, near: 1, far: 260 }); jour.shadow.camera.updateProjectionMatrix(); ombres();
    };
    const passer = (m) => {
      R.mode = m; boite.classList.toggle('pied', m === 'pied');
      if (m === 'plan') { R.ph = 0.0001; R.th = 0; } else if (m === 'orbite') R.ph = 0.72;
      if (m === 'pied') { const s = depart(); R.p = s; R.ya = Math.PI; R.pi = 0; R.but = null; }
      for (const b of boite.querySelectorAll('.gr button')) b.setAttribute('aria-pressed', b.dataset.v === m);
      monter(); aides();
    };
    const heurte = (x, y) => heurts.some(([a, b, e]) => surSeg([x, y], a, b).d < CORPS + e) || items.some((i) => !i.p && !T[i.t].sol && i.h > 0.35 && (() => { const [u, v] = versLocal(i, [x, y]); return Math.abs(u) < i.w / 2 + 0.12 && Math.abs(v) < i.d / 2 + 0.12; })());
    const depart = () => {
      const g = N.zones.slice().sort((a, b) => aire(b.p) - aire(a.p))[0]?.p || N.sol?.slice().sort((a, b) => aire(b) - aire(a))[0] || [[0, 0], [N.l, 0], [N.l, N.d], [0, N.d]], c = coeur(g).p;
      for (let r = 0; r < 25; r += 0.5) for (let a = 0; a < 12; a++) { const p = [c[0] + r * Math.cos((a * Math.PI) / 6), c[1] + r * Math.sin((a * Math.PI) / 6)]; if (dedans(p, g) && !heurte(...p)) return p; }
      return c;
    };
    const avancer = (dx, dy) => {
      // Déjà pris dans un objet (posé sur soi, par exemple) : on laisse sortir
      const pris = heurte(...R.p), n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.12)); let b = false;
      for (let k = 0; k < n; k++) for (const [u, v] of [[dx / n, dy / n], [dx / n, 0], [0, dy / n]]) { const q = [R.p[0] + u, R.p[1] + v]; if ((u || v) && (pris || !heurte(...q))) { R.p = q; b = true; break; } }
      return b;
    };
    const marche = (dt) => {
      const t = (k) => (R.tenues.has(k) ? 1 : 0), j = R.manche, av = j ? j[1] : t('avant') - t('arriere'), co = j ? 0 : t('droite') - t('gauche'), ro = j ? j[0] * 0.8 : t('tourneD') - t('tourneG');
      if (!av && !co && !ro && !R.but) return false;
      if (R.mode === 'pied') {
        R.ya -= ro * 1.6 * dt;
        const v = (t('vite') ? 9 : 3.6) * dt;
        if (av || co) { R.but = null; avancer((Math.sin(R.ya) * av - Math.cos(R.ya) * co) * v, (Math.cos(R.ya) * av + Math.sin(R.ya) * co) * v); }
        else if (R.but) { const dx = R.but[0] - R.p[0], dy = R.but[1] - R.p[1], d = Math.hypot(dx, dy), m = Math.min(d, 6 * dt), a = [...R.p]; if (d < 0.1 || !avancer((dx / d) * m, (dy / d) * m) || Math.hypot(R.p[0] - a[0], R.p[1] - a[1]) < m * 0.2) R.but = null; }
      } else { const v = R.r * 0.8 * dt; R.c[0] += (-Math.sin(R.th) * av + Math.cos(R.th) * co) * v; R.c[1] += (-Math.cos(R.th) * av - Math.sin(R.th) * co) * v; if (R.mode === 'orbite') R.th += ro * 1.4 * dt; }
      return true;
    };
    const cadrer = () => {
      const w = Math.max(1, vu.clientWidth), h = Math.max(1, vu.clientHeight), s = rn.getSize(new X.Vector2());
      if (s.x !== w || s.y !== h) { rn.setPixelRatio(Math.min(window.Appareil?.nettete || 2, devicePixelRatio || 1)); rn.setSize(w, h, false); }
      cam.aspect = w / h; cam.fov = R.mode === 'pied' ? 62 : 42; cam.near = R.mode === 'pied' ? 0.08 : Math.max(0.2, R.r * 0.02); cam.up.set(0, 1, 0);
      if (R.mode === 'pied') { cam.position.set(R.p[0], YEUX, R.p[1]); cam.lookAt(R.p[0] + Math.sin(R.ya) * Math.cos(R.pi), YEUX + Math.sin(R.pi), R.p[1] + Math.cos(R.ya) * Math.cos(R.pi)); }
      else { const q = Math.sin(R.ph); cam.up.set(-Math.sin(R.th) * Math.cos(R.ph), q, -Math.cos(R.th) * Math.cos(R.ph)); cam.position.set(R.c[0] + R.r * q * Math.sin(R.th), R.r * Math.cos(R.ph), R.c[1] + R.r * q * Math.cos(R.th)); cam.lookAt(R.c[0], 0, R.c[1]); }
      cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    };
    const dessiner = () => { cadrer(); for (const e of gAide.children) if (e.userData.f) e.scale.setScalar(e.position.distanceTo(cam.position) * 0.009 * e.userData.f); rn.render(sc, cam); };

    // ————— Ce que l'on touche —————
    const rayon = new X.Raycaster(), souris = new X.Vector2();
    const viseur = (e) => { cadrer(); const r = cv.getBoundingClientRect(); souris.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); rayon.setFromCamera(souris, cam); return rayon.ray; };
    const sol = (e) => { const { origin: a, direction: d } = viseur(e); if (d.y > -0.002) return null; const t = -a.y / d.y; return t > 400 ? null : [a.x + d.x * t, a.z + d.z * t]; };
    const ecran = (x, y, z = 0) => { cadrer(); const q = new X.Vector3(x, z, y).project(cam), r = cv.getBoundingClientRect(); return q.z > 1 ? null : [r.left + ((q.x + 1) / 2) * r.width, r.top + ((1 - q.y) / 2) * r.height]; };
    const viser = (e) => {
      const { origin: a, direction: d } = viseur(e), p = sol(e); let best = null, m = 1e9;
      for (const i of items) {
        if (i.p) continue;
        const [x, y] = versLocal(i, [a.x, a.z]), c = Math.cos((i.r * Math.PI) / 180), s = Math.sin((i.r * Math.PI) / 180), u = d.x * c + d.z * s, v = -d.x * s + d.z * c; let t0 = 0, t1 = 1e9;
        for (const [q, w, lo, hi] of [[x, u, -i.w / 2, i.w / 2], [y, v, -i.d / 2, i.d / 2], [a.y, d.y, 0, Math.max(0.15, i.h)]]) { if (Math.abs(w) < 1e-9) { if (q < lo || q > hi) t0 = 1e9; continue; } const f = (lo - q) / w, g = (hi - q) / w; t0 = Math.max(t0, Math.min(f, g)); t1 = Math.min(t1, Math.max(f, g)); }
        if (t0 <= t1 && t0 < m) { m = t0; best = i; }
      }
      if (!best && p) for (const i of items) if (i.p && (T[i.t].k === 'z' ? dedans(p, i.p) : i.p.some((q, n) => n && surSeg(p, i.p[n - 1], q).d < 0.5))) best = i;
      return best;
    };
    const viserLigne = (e) => { const p = sol(e); let b = null, m = petit() ? 0.6 : 0.35; if (p) for (const l of lignes()) for (let i = 1; i < l.p.length; i++) { const d = surSeg(p, l.p[i - 1], l.p[i]).d - (l.t === 'p' ? 0.1 : 0); if (d < m) { m = d; b = l; } } return b; };
    /** Accroche : bout de mur, puis mur, puis angle droit avec le trait en cours. */
    const accroche = (p, e) => {
      if (e?.altKey) return p;
      const m = Math.min(1.2, (R.r * (R.mode === 'pied' ? 0.02 : 1)) * 0.012 + 0.12); let b = null, d = m;
      for (const [a, c] of heurts) for (const q of [a, c]) { const t = Math.hypot(q[0] - p[0], q[1] - p[1]); if (t < d) { d = t; b = q; } }
      if (b) return [...b];
      const u = trait[trait.length - 1];
      if (u) { const x = Math.abs(p[0] - u[0]), y = Math.abs(p[1] - u[1]); if (y < x * 0.12) p = [p[0], u[1]]; else if (x < y * 0.12) p = [u[0], p[1]]; }
      d = m;
      for (const [a, c] of heurts) { const q = surSeg(p, a, c); if (q.d < d && (!u || Math.hypot(q.p[0] - u[0], q.p[1] - u[1]) > 0.3)) { d = q.d; b = q.p; } }
      return b ? [...b] : p;
    };

    // ————— Repères : contour de l'élément choisi, poignée, trait en cours —————
    const JAUNE = new X.LineBasicMaterial({ color: '#ffd21f', depthTest: false, transparent: true }), PALE = new X.LineBasicMaterial({ color: '#14202a', depthTest: false, transparent: true, opacity: 0.45 }), ROUGE = new X.LineBasicMaterial({ color: '#c4161c', depthTest: false, transparent: true });
    const POINT = new X.MeshBasicMaterial({ color: lin('#ffd21f'), depthTest: false, transparent: true }), BORD = new X.MeshBasicMaterial({ color: lin('#14202a'), depthTest: false, transparent: true });
    const serie = (i) => (i?.s ? items.filter((q) => q.s === i.s && q.t === i.t) : i ? [i] : []);
    const cibles = () => { const i = get(sel); return !i ? [] : toute ? serie(i) : [i]; };
    const versPlan = (i, u, v) => { const a = (i.r * Math.PI) / 180; return [i.x + u * Math.cos(a) - v * Math.sin(a), i.y + u * Math.sin(a) + v * Math.cos(a)]; };
    let poignee = null, vif = null;
    const aides = () => {
      vider(gAide); poignee = null;
      const tirer = (p, m) => { const l = new X.LineSegments(new X.BufferGeometry().setAttribute('position', new X.Float32BufferAttribute(p, 3)), m); l.renderOrder = 50; l.frustumCulled = false; gAide.add(l); };
      const bille = (x, y, z = 0.05) => { for (const [m, f] of [[BORD, 1.3], [POINT, 1]]) { const b = new X.Mesh(new X.SphereGeometry(1, 14, 10), m); b.position.set(x, z, y); b.userData.f = f; b.renderOrder = f > 1 ? 51 : 52; gAide.add(b); } };
      const cadre = (l, m) => { const p = []; for (const i of l) if (i.p) { const n = T[i.t].k === 'z' ? i.p.length : i.p.length - 1; for (let k = 0; k < n; k++) { const a = i.p[k], b = i.p[(k + 1) % i.p.length]; p.push(a[0], 0.08, a[1], b[0], 0.08, b[1]); } } else { const K = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => versPlan(i, (u * i.w) / 2, (v * i.d) / 2)); K.forEach((a, k) => { const b = K[(k + 1) % 4]; p.push(a[0], 0.03, a[1], b[0], 0.03, b[1], a[0], i.h, a[1], b[0], i.h, b[1], a[0], 0.03, a[1], a[0], i.h, a[1]); }); } if (p.length) tirer(p, m); };
      const i = get(sel);
      if (i) {
        cadre(cibles().filter((q) => q !== i), PALE); cadre([i], JAUNE);
        if (edit && !i.p) { const l = R.mode === 'pied' ? 0.6 : borne(R.r * 0.05, 0.6, 6), a = versPlan(i, 0, -i.d / 2), b = versPlan(i, 0, -i.d / 2 - l); tirer([a[0], 0.05, a[1], b[0], 0.05, b[1]], JAUNE); bille(...b); poignee = b; }
      } else if (!outil) { const l = items.filter((q) => alertes(q).length); if (l.length && l.length < 400) cadre(l, ROUGE); }
      const p = vif ? [...trait, vif] : trait;
      if (p.length) { const l = []; for (let k = 1; k < p.length; k++) l.push(p[k - 1][0], 0.1, p[k - 1][1], p[k][0], 0.1, p[k][1]); if (l.length) tirer(l, ROUGE); for (const q of trait) bille(...q, 0.1); }
    };

    // ————— Outils —————
    const NOMS = { trait: 'Cloison', porte: 'Porte', mesure: 'Mesure', cale: 'Calage du plan', fond: 'Déplacer le plan' };
    const reglage = { t: 'c', h: 0, porte: 0.9 };
    const dire = () => {
      const d = $('.di'), t = outil && T[outil], n = trait.length, q = vif || trait[n - 1], a = vif ? trait[n - 1] : trait[n - 2], m = a && q ? ` ${nf(Math.hypot(q[0] - a[0], q[1] - a[1]), 2)} m` : '';
      d.hidden = !outil; if (!outil) return;
      d.firstChild.textContent = outil === 'trait' ? (n ? `${NATURES.find((k) => k[0] === reglage.t)[1].toLowerCase().replace(/^./, (c) => c.toUpperCase())} :${m || ' point suivant'}` : 'Touchez le départ de la cloison') : outil === 'porte' ? 'Touchez un mur pour y ouvrir une porte' : outil === 'mesure' ? (n ? `Mesure :${m || ' touchez l’autre bout'}` : 'Touchez le départ de la mesure') : outil === 'cale' ? (n === 2 ? 'Donnez la distance réelle dans le panneau' : `Touchez ${n ? 'l’autre bout' : 'le premier bout'} d’une cote du plan`) : outil === 'fond' ? 'Glissez le plan importé pour le mettre en place' : !t.k ? `${t.n} : ${o.tactile ? 'touchez' : 'cliquez à'} l’endroit voulu` : `${t.n} :${m || ' posez les points'}`;
    };
    const choisirOutil = (k) => { outil = k; trait = []; vif = null; sel = null; if (selL) { selL = null; bati(); } cv.style.cursor = k ? 'crosshair' : ''; if (edit) liste(); dire(); aides(); panneau(); vue(); if (k && petit()) montrer(k === 'trait' || k === 'cale' || k === 'porte' ? 'dr' : null); };
    const terminer = () => {
      if (outil === 'trait' && trait.length > 1) { snap(); perso().lignes.push({ t: reglage.t, e: EPAISSEURS[reglage.t], ...(reglage.h ? { h: reglage.h } : {}), p: trait.map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)]) }); trait = []; vif = null; bati(); garderBati(); dire(); aides(); panneau(); return vue(); }
      const t = T[outil];
      if (t?.k && trait.length >= (t.k === 'z' ? 3 : 2)) { snap(); const i = o.creer(outil, trait.map((p) => [...p])); i.id = neuf(); items.push(i); outil = null; trait = []; vif = null; garder(); choisir(i); liste(); return dire(); }
      choisirOutil(null);
    };
    const neuf = () => 1 + items.reduce((m, i) => Math.max(m, i.id, i.s || 0), 0);
    const planter = (e) => {
      let p = sol(e); if (!p) return;
      if (outil === 'trait' || outil === 'mesure' || outil === 'cale') {
        if (outil !== 'trait' && trait.length === 2) trait = [];
        p = outil === 'cale' ? p : accroche(p, e); const d = trait[trait.length - 1];
        if (d && Math.hypot(d[0] - p[0], d[1] - p[1]) < 0.08) return outil === 'trait' ? terminer() : undefined;
        trait.push(p); vif = null; dire(); aides(); if (outil !== 'mesure') panneau(); return vue();
      }
      if (outil === 'porte') {
        let b = null, m = petit() ? 1 : 0.6;
        for (const l of [...N.lignes, ...lignes()]) if (l.t !== 'p') for (let i = 1; i < l.p.length; i++) { const q = surSeg(p, l.p[i - 1], l.p[i]); if (q.d < m) { m = q.d; b = { q, a: l.p[i - 1], b: l.p[i] }; } }
        if (!b) return o.toast('Touchez un mur ou une cloison. Les murs épais du plan d’architecte ont déjà leurs portes.');
        const L = Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]), w = Math.min(reglage.porte, L), c = borne(b.q.t * L, w / 2, L - w / 2), f = (t) => [+(b.a[0] + ((b.b[0] - b.a[0]) * t) / L).toFixed(3), +(b.a[1] + ((b.b[1] - b.a[1]) * t) / L).toFixed(3)];
        snap(); perso().lignes.push({ t: 'p', e: EPAISSEURS.p, p: [f(c - w / 2), f(c + w / 2)] }); bati(); garderBati(); aides(); return vue();
      }
      if (outil === 'fond') return;
      if (T[outil].k) { trait.push(accroche(p, { altKey: true })); vif = null; dire(); aides(); return vue(); }
      if (items.length >= 5000) return o.toast('5 000 éléments au plus par niveau.');
      snap(); const i = o.creer(outil, p); i.id = neuf(); i.r = (((Math.round((R.mode === 'pied' ? 180 - (R.ya * 180) / Math.PI : (-R.th * 180) / Math.PI) / 5) * 5) % 360) + 360) % 360; items.push(i); garder();
      if (!e.shiftKey) { outil = null; cv.style.cursor = ''; liste(); dire(); } else toute = false;
      choisir(i); if (petit()) montrer('dr');
    };
    const choisir = (i) => { sel = i ? i.id : null; toute = true; if (selL) { selL = null; bati(); } poser(); panneau(); };
    const oter = () => {
      if (selL) { snap(); const p = perso(); p.lignes = p.lignes.filter((l) => l !== selL); selL = null; bati(); garderBati(); panneau(); return aides(), vue(); }
      const l = new Set(cibles()); if (!l.size) return; snap(); items = items.filter((i) => !l.has(i)); sel = null; garder(); poser(); panneau();
    };
    const dupliquer = () => { const i = get(sel); if (!i) return; snap(); const n = JSON.parse(JSON.stringify(i)); delete n.s; n.id = neuf(); if (n.p) n.p = n.p.map((p) => [p[0] + 1, p[1] + 1]); else [n.x, n.y] = versPlan(i, i.w + 0.2, 0); items.push(n); garder(); choisir(n); };
    const ranger = (rangs, cols, e, a) => {
      const i = get(sel); if (!i || i.p) return;
      const n = rangs * cols; if (n < 2 || n > 3000) return o.toast('De 2 à 3 000 éléments par rangement.');
      snap(); const s = i.s || neuf(); let id = neuf() + 1; if (i.s) items = items.filter((q) => q === i || q.s !== i.s || q.t !== i.t); i.s = s;
      for (let k = 1; k < n; k++) { const [x, y] = versPlan(i, (k % cols) * (i.w + e), Math.floor(k / cols) * (i.d + a)); items.push({ ...i, id: id++, x, y }); }
      garder(); toute = true; poser(); panneau();
    };

    // ————— Panneau de droite —————
    const champ = (k, n, v, x = '') => `<label>${n}<input type="number" data-c="${k}" value="${v === '' ? '' : +(+v).toFixed(2)}" ${x}></label>`;
    const compte = () => { const m = new Map(); for (const i of items) { const t = T[i.t], n = !i.p ? 1 : t.u ? Math.ceil(i.p.reduce((s, p, k) => (k ? s + Math.hypot(p[0] - i.p[k - 1][0], p[1] - i.p[k - 1][1]) : 0), 0) / t.u - 1e-6) : 1; if (!t.hors) m.set(t.n, (m.get(t.n) || 0) + n); } return [...m].sort((a, b) => a[0].localeCompare(b[0], 'fr')); };
    const panneau = () => {
      const i = get(sel), f = fondDe(); let h = '';
      if (i) {
        const l = serie(i), al = [...new Set(cibles().flatMap(alertes))], z = i.p ? null : zoneDe([i.x, i.y]);
        h = `<h2>${esc(i.n || T[i.t].n)}</h2>`;
        if (edit) h += `<label class="f">Nom affiché<input data-c="n" maxlength="60" value="${esc(i.n)}"></label>${l.length > 1 ? `<label class="ck"><input type="checkbox" data-c="toute"${toute ? ' checked' : ''}> Régler les ${l.length} ensemble</label>` : ''}`;
        if (!i.p) h += edit ? `<div class="row">${champ('w', 'Largeur (m)', i.w, 'min="0.05" step="0.1"')}${champ('d', 'Profondeur (m)', i.d, 'min="0.05" step="0.1"')}${champ('h', 'Hauteur (m)', i.h, 'min="0.05" step="0.1"')}${champ('r', 'Rotation (°)', i.r, 'step="5"')}</div>` : `<p>${nf(i.w, 2)} x ${nf(i.d, 2)} m, ${nf(i.h, 2)} m de haut.</p>`;
        else if (T[i.t].k === 'z') h += `<p class="big">${nf(aire(i.p))} m²</p>`;
        h += al.map((a) => `<p class="bad"><b>${esc(a)}</b></p>`).join('');
        if (z) h += `<p class="s">${esc(z.n)} : ${nf(plafond([i.x, i.y]), 2)} m sous plafond${z.q ? `, sol donné pour ${nf(z.q)} kg/m²` : ''}.</p>`;
        const no = o.note(i); if (no) h += `<p class="s">${esc(no)}</p>`;
        if (edit) h += `<div class="row"><button data-a="dup">Dupliquer</button><button data-a="del" class="bad">Supprimer</button></div>${i.p ? '' : `<h2>Poser en rangées</h2><div class="row">${champ('rg', 'Rangées', 5, 'min="1" max="100"')}${champ('rc', 'Par rangée', 10, 'min="1" max="100"')}${champ('re', 'Entre deux (m)', 0.05, 'min="0" step="0.05"')}${champ('ra', 'Entre rangées (m)', 0.5, 'min="0" step="0.05"')}</div><button data-a="rang">Poser les rangées</button>`}`;
      } else if (selL) {
        h = `<h2>${selL.t === 'p' ? 'Porte' : 'Cloison'}</h2><p class="big">${nf(selL.p.reduce((s, p, k) => (k ? s + Math.hypot(p[0] - selL.p[k - 1][0], p[1] - selL.p[k - 1][1]) : 0), 0), 2)} m</p>${selL.t === 'p' ? '' : `<label class="f">Nature<select data-c="lt">${NATURES.map(([k, n]) => `<option value="${k}"${k === selL.t ? ' selected' : ''}>${n}</option>`).join('')}</select></label><div class="row">${champ('le', 'Épaisseur (m)', selL.e, 'min="0.02" max="2" step="0.05"')}${champ('lh', 'Hauteur (m)', selL.h || haut(), 'min="0.2" step="0.1"')}</div>`}<button data-a="del" class="bad">Supprimer</button>`;
      } else if (outil === 'trait' || outil === 'porte') {
        h = outil === 'trait' ? `<h2>Tracer une cloison</h2><p>Touchez les points un à un. Le trait s’accroche aux murs et reste d’équerre ; tenez Alt pour vous en libérer.</p><label class="f">Nature<select data-c="tt">${NATURES.map(([k, n]) => `<option value="${k}"${k === reglage.t ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label class="f">Hauteur, si elle ne va pas au plafond (m)<input type="number" data-c="th" min="0.2" step="0.1" value="${reglage.h || ''}"></label>` : `<h2>Ouvrir une porte</h2><p>Touchez un mur extérieur ou une cloison.</p><label class="f">Largeur de passage (m)<input type="number" data-c="tp" min="0.6" max="12" step="0.1" value="${reglage.porte}"></label>`;
        h += '<button data-a="stop" class="go">Terminer</button>';
      } else if (outil === 'cale') {
        const d = trait.length === 2 ? Math.hypot(trait[1][0] - trait[0][0], trait[1][1] - trait[0][1]) : 0;
        h = `<h2>Mettre le plan à l’échelle</h2><p>Touchez les deux bouts d’une cote écrite sur le plan, ou d’un mur dont vous connaissez la longueur.</p>${d ? `<label class="f">Distance réelle (m)<input type="number" data-c="cd" min="0.1" step="0.01" value="${+d.toFixed(2)}"></label><button data-a="caler" class="go">Mettre à l’échelle</button>` : ''}`;
      } else {
        const al = items.filter((q) => alertes(q).length), c = compte();
        if (al.length) h += `<h2 class="bad">${al.length} point${al.length > 1 ? 's' : ''} à revoir</h2><p>${esc(alertes(al[0])[0])}</p><button data-a="alerte">Voir</button>`;
        h += `<h2>${esc(N.nom)}</h2>`;
        h += N.zones.length ? `<ul class="zo">${N.zones.map((z, k) => `<li><i style="background:${TONS[k % TONS.length]}"></i><span><b>${esc(z.n)}</b><br>${[`${nf(z.s || aire(z.p))} m²`, z.h ? `${nf(z.h, 2)} m de haut` : '', z.q ? `${nf(z.q)} kg/m²` : ''].filter(Boolean).join(', ')}${z.j ? `<br>${esc(z.j)}` : ''}${z.i ? `<br><small>${esc(z.i)}</small>` : ''}</span></li>`).join('')}</ul>` : N.sol ? `<p class="big">${nf(N.sol.reduce((s, r) => s + aire(r), 0))} m²</p><p>d’emprise au sol, murs compris. Aucun plan intérieur n’est connu : tracez les cloisons, ou importez le plan du bâtiment.</p>` : '';
        if (o.garder) h += `<div class="row">${champ('nh', 'Sous plafond (m)', haut(), 'min="1.8" max="60" step="0.1"')}</div><h2>Cloisons et portes</h2><div class="row"><button data-o="trait">Cloison</button><button data-o="porte">Porte</button></div>`;
        h += `<div class="row"><button data-o="mesure">Mesurer</button><button data-a="cadre">Recadrer</button></div>`;
        if (o.garder && o.fonds) h += f ? `<h2>Plan importé</h2><div class="row"><button data-o="cale">Échelle</button><button data-o="fond">Déplacer</button></div><label class="f">Rotation (°)<input type="number" data-c="fr" step="0.5" value="${+f.r.toFixed(2)}"></label><label class="f">Transparence<input type="range" data-c="fo" min="0.1" max="1" step="0.05" value="${f.o}"></label><button data-a="fondx" class="bad">Retirer le plan</button>` : `<h2>Plan du bâtiment</h2><p>PDF, JPEG ou PNG. Il se pose au sol, à l’échelle, pour tracer les murs par-dessus.</p><label class="bt">Importer un plan<input type="file" accept="application/pdf,image/*" data-c="ff" hidden></label>`;
        if (o.garder && !o.plan) h += '<p style="margin-top:12px"><button data-a="niveau">Ajouter un niveau</button></p>';
        h += `<h2>Matériel sur ce niveau</h2>${c.length ? `<table>${c.map(([n, q]) => `<tr><td>${esc(n)}</td><td>${nf(q)}</td></tr>`).join('')}</table>` : '<p>Rien de posé pour l’instant.</p>'}`;
        if (o.source) h += `<p class="s" style="margin-top:14px">${esc(o.source)}. ${esc(o.precision || '')}</p>`;
        if (!o.plan) h += '<p class="s">Emprise : BD TOPO de l’IGN. Hauteurs et épaisseurs de murs à vérifier sur place.</p>';
      }
      dr.innerHTML = h;
      $('[data-i=niv]').innerHTML = niveaux.map((n) => `<option value="${n.k}"${n === N ? ' selected' : ''}>${esc(n.nom.toLocaleUpperCase('fr'))}${poses[n.k]?.items.length ? ` (${poses[n.k].items.length})` : ''}</option>`).join('');
    };
    const montrer = (s) => { for (const c of ['ga', 'dr']) { $(`.${c}`).classList.toggle('on', s === c); $(`[data-s=${c}]`)?.setAttribute('aria-pressed', s === c); } vue(); };
    const liste = () => { $('.liste3').innerHTML = o.menu($('.ga input').value, outil, true); };

    const allerNiveau = (k) => {
      N = niveaux.find((n) => n.k === k) || niveaux[0]; items = (poses[N.k]?.items || []).map(o.propre).filter(Boolean); sel = selL = null; outil = null; trait = []; vif = null; undo = []; redo = [];
      const c = $('[data-i=coupe]'); c.max = haut(); coupe = Math.min(haut(), 2.4); c.value = coupe; $('.mu b').textContent = `${nf(coupe, 1)} m`;
      recadrer(); bati(); if (R.mode === 'pied') R.p = depart(); montrerFond(); poser(); dire(); panneau(); if (edit) liste();
    };

    dr.addEventListener('change', async (e) => {
      const k = e.target.dataset.c, v = parseFloat(e.target.value), i = get(sel);
      if (k === 'n' && i) { snap(); for (const q of cibles()) q.n = e.target.value.slice(0, 60); garder(); poser(); panneau(); }
      else if (k === 'toute') { toute = e.target.checked; aides(); vue(); }
      else if ('wdhr'.includes(k) && k.length === 1 && i) {
        if (!Number.isFinite(v) || (k !== 'r' && v <= 0)) return panneau();
        snap(); const l = cibles(), a = v - i.r, ref = { ...i };
        for (const q of l) { if (k === 'r') { const [u, w] = versLocal(ref, [q.x, q.y]); [q.x, q.y] = versPlan({ ...ref, r: v }, u, w); q.r = (((q.r + a) % 360) + 360) % 360; } else q[k] = borne(v, 0.05, 200); }
        garder(); poser(); panneau();
      } else if (k === 'tt') { reglage.t = e.target.value; dire(); } else if (k === 'th') reglage.h = v > 0 ? borne(v, 0.2, 60) : 0; else if (k === 'tp') reglage.porte = borne(v || 0.9, 0.6, 12);
      else if (k === 'lt' || k === 'le' || k === 'lh') { if (!selL) return; snap(); const l = selL; if (k === 'lt') { l.t = e.target.value; l.e = EPAISSEURS[l.t]; } else if (k === 'le' && v > 0) l.e = borne(v, 0.02, 2); else if (k === 'lh' && v > 0) { if (v < haut()) l.h = borne(v, 0.2, 60); else delete l.h; } bati(); garderBati(); panneau(); vue(); }
      else if (k === 'nh' && v >= 1.8) { snap(); perso().h = borne(v, 1.8, 60); const c = $('[data-i=coupe]'); c.max = haut(); if (coupe > haut()) { coupe = haut(); c.value = coupe; } bati(); garderBati(); aides(); panneau(); }
      else if (k === 'fr' && Number.isFinite(v)) { snap(); perso().fond.r = ((v + 180) % 360) - 180; montrerFond(); garderBati(); }
      else if (k === 'fo') { perso().fond.o = v; montrerFond(); garderBati(); }
      else if (k === 'ff' && e.target.files[0]) importer(e.target.files[0]);
    });
    dr.addEventListener('input', (e) => { if (e.target.dataset.c === 'fo') { const m = gFond.children[0]?.children[0]; if (m) { m.material.opacity = +e.target.value; vue(); } } });
    dr.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, v = (k) => parseFloat(dr.querySelector(`[data-c=${k}]`)?.value);
      if (b.dataset.o) return choisirOutil(b.dataset.o);
      if (a === 'dup') dupliquer(); if (a === 'del') oter(); if (a === 'stop') { if (trait.length > 1) terminer(); choisirOutil(null); }
      if (a === 'rang') ranger(borne(Math.round(v('rg')) || 1, 1, 100), borne(Math.round(v('rc')) || 1, 1, 100), borne(v('re') || 0, 0, 20), borne(v('ra') || 0, 0, 20));
      if (a === 'alerte') { const i = items.find((q) => alertes(q).length); if (i) { R.c = [i.x, i.y]; R.r = Math.min(R.r, 18); choisir(i); toute = false; aides(); } }
      if (a === 'cadre') { if (R.mode === 'pied') passer('orbite'); recadrer(); vue(); }
      if (a === 'caler') caler(v('cd'));
      if (a === 'niveau') { let n = niveaux.length; while (niveaux.some((q) => q.k === `e${n}`)) n++; const q = { ...niveaux[0], k: `e${n}`, nom: `${n}${n > 1 ? 'e' : 'er'} étage`, h: 3 }; niveaux.push(q); tr.set(q.k, { k: q.k, nom: q.nom, h: 3, lignes: [] }); garderBati(); allerNiveau(q.k); }
      if (a === 'fondx') { snap(); delete perso().fond; o.fonds.retirer(N.k).catch(() => {}); undo = []; redo = []; montrerFond(); garderBati(); panneau(); }
    });
    /** Mise à l'échelle : la distance entre les deux points touchés devient celle qu'on a saisie, le premier point ne bouge pas. */
    const caler = (reel) => {
      if (!(reel > 0) || trait.length !== 2) return; const f = perso().fond, [a, b] = trait, m = Math.hypot(b[0] - a[0], b[1] - a[1]); if (m < 0.05) return;
      snap(); const q = reel / m; f.k = borne(f.k / q, 0.01, 5000); f.x = a[0] + (f.x - a[0]) * q; f.y = a[1] + (f.y - a[1]) * q; montrerFond(); garderBati(); choisirOutil(null); o.toast('Plan à l’échelle. Déplacez-le pour le faire coïncider avec les murs.');
    };
    const importer = async (fichier) => {
      const k = N.k;
      try {
        o.toast('Lecture du plan…'); const { blob, l, d } = await o.fonds.lire(fichier); if (fin) return;
        await o.fonds.envoyer(k, blob); if (fin || N.k !== k) return;
        const x = N.sol ? N.sol.flat().map((p) => p[0]) : [0, N.l], y = N.sol ? N.sol.flat().map((p) => p[1]) : [0, N.d], w = Math.max(...x) - Math.min(...x);
        perso().fond = { l, d, x: Math.min(...x), y: Math.min(...y), k: l / w, r: 0, o: 0.75, v: Date.now() }; undo = []; redo = []; montrerFond(); garderBati(); passer('plan'); choisirOutil('cale');
      } catch (e) { o.toast(e?.message || 'Ce plan n’a pas pu être lu.'); }
    };

    // ————— Commandes —————
    $('.hd').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v) { const p = R.mode; passer(b.dataset.v); if (p === 'pied' && b.dataset.v !== 'pied') recadrer(); vue(); } if (b.dataset.a === 'fin') fermer(); if (b.dataset.a === 'png') { dessiner(); cv.toBlob((q) => q && o.sauver(q, N.nom), 'image/png'); } });
    $('[data-i=niv]').onchange = (e) => allerNiveau(e.target.value);
    $('[data-i=coupe]').oninput = (e) => { coupe = +e.target.value; $('.mu b').textContent = `${nf(coupe, 1)} m`; ombres(); monter(); };
    $('.di button').onclick = terminer;
    $('.on').onclick = (e) => { const s = e.target.closest('[data-s]')?.dataset.s; if (s) montrer($(`.${s}`).classList.contains('on') ? null : s); };
    if (edit) { $('.ga input').oninput = liste; $('.liste3').onclick = (e) => { if (o.plier(e, $('.ga input'), liste)) return; const b = e.target.closest('[data-k]'); if (b) choisirOutil(outil === b.dataset.k ? null : b.dataset.k); }; }

    const doigts = new Map(); let geste = null, appui = null, pince = null;
    cv.addEventListener('pointerdown', (e) => {
      cv.focus({ preventScroll: true }); cv.setPointerCapture(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); R.but = null;
      if (doigts.size > 1) { geste = null; appui = null; pince = null; return; }
      appui = e.button === 0 ? [e.clientX, e.clientY] : null; geste = null;
      if (e.button || e.shiftKey && !outil || e.ctrlKey) return;
      if (outil === 'fond' && fondDe()) { const p = sol(e), f = fondDe(); if (p) { snap(); const x = f.x, y = f.y; geste = { bouge: (q) => { const s = sol(q); if (s) { f.x = x + s[0] - p[0]; f.y = y + s[1] - p[1]; gFond.children[0]?.position.set(f.x, 0.01, f.y); vue(); } }, lache: () => garderBati() }; } return; }
      if (outil || !edit || !get(sel)) return;
      const i = get(sel), q = poignee && ecran(...poignee), tourne = q && Math.hypot(q[0] - e.clientX, q[1] - e.clientY) < (e.pointerType === 'touch' ? 28 : 16);
      if (!tourne && !cibles().includes(viser(e))) return;
      const p0 = sol(e); if (!p0) return;
      const l = cibles(), av = photo(), dep = l.map((k) => (k.p ? { k, p: k.p.map((z) => [...z]) } : { k, x: k.x, y: k.y, r: k.r })), ref = { ...i }; let fait = false;
      geste = {
        bouge: (ev) => {
          const p = sol(ev); if (!p) return; fait = true;
          if (tourne) { let a = (Math.atan2(p[1] - ref.y, p[0] - ref.x) * 180) / Math.PI + 90 - ref.r; if (!ev.altKey) a = Math.round((ref.r + a) / 5) * 5 - ref.r; for (const s of dep) if (!s.p) { const [u, v] = versLocal(ref, [s.x, s.y]); [s.k.x, s.k.y] = versPlan({ ...ref, r: ref.r + a }, u, v); s.k.r = (((s.r + a) % 360) + 360) % 360; } }
          else for (const s of dep) if (s.p) s.k.p = s.p.map((z) => [z[0] + p[0] - p0[0], z[1] + p[1] - p0[1]]); else { s.k.x = s.x + p[0] - p0[0]; s.k.y = s.y + p[1] - p0[1]; }
          if (i.p) poser(); else deplacer(l);
        },
        lache: () => { if (!fait) return; undo.push(av); redo = []; garder(); poser(); panneau(); },
      };
    });
    cv.addEventListener('pointermove', (e) => {
      const a = doigts.get(e.pointerId);
      if (!a) {
        if (outil && outil !== 'fond' && trait.length && !((outil === 'mesure' || outil === 'cale') && trait.length === 2)) { const p = sol(e); if (p) { vif = outil === 'cale' ? p : accroche(p, e); dire(); aides(); vue(); } }
        else if (!outil && e.pointerType === 'mouse') cv.style.cursor = viser(e) ? 'pointer' : '';
        return;
      }
      if (appui) { if (Math.hypot(e.clientX - appui[0], e.clientY - appui[1]) < 5) return; appui = null; }
      if (geste) { geste.bouge(e); doigts.set(e.pointerId, [e.clientX, e.clientY]); return; }
      const av = doigts.size === 1 && sol({ clientX: a[0], clientY: a[1] }), dx = e.clientX - a[0], dy = e.clientY - a[1]; doigts.set(e.pointerId, [e.clientX, e.clientY]);
      if (doigts.size === 2) {
        const [p, q] = [...doigts.values()], D = Math.hypot(p[0] - q[0], p[1] - q[1]), A = Math.atan2(q[1] - p[1], q[0] - p[0]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        if (pince && R.mode !== 'pied') { R.r = borne((R.r * pince.D) / Math.max(1, D), 3, 400); if (R.mode === 'orbite') { R.th -= Math.atan2(Math.sin(A - pince.A), Math.cos(A - pince.A)); R.ph = borne(R.ph - (m[1] - pince.m[1]) * 0.004, 0.02, 1.45); } }
        pince = { D, A, m }; return vue();
      }
      if (R.mode === 'pied') { R.ya += dx * 0.0042; R.pi = borne(R.pi + dy * 0.0034, -1.3, 1.3); }
      else if (e.buttons === 2 || e.shiftKey || e.ctrlKey) { if (R.mode === 'plan') passer('orbite'); R.th -= dx * 0.006; R.ph = borne(R.ph - dy * 0.005, 0.02, 1.45); }
      else { const p = sol(e); if (av && p) { R.c[0] -= borne(p[0] - av[0], -R.r, R.r); R.c[1] -= borne(p[1] - av[1], -R.r, R.r); } }
      vue();
    });
    const lever = (e) => {
      doigts.delete(e.pointerId); pince = null;
      if (geste) { geste.lache(); geste = null; appui = null; return vue(); }
      if (!appui || e.type !== 'pointerup') { appui = null; return; }
      appui = null;
      if (outil) return planter(e);
      const i = viser(e);
      if (i) { if (i.id !== sel) { choisir(i); if (petit()) montrer('dr'); } return; }
      const l = o.garder && R.mode !== 'pied' ? viserLigne(e) : null;
      if (l !== selL || sel) { sel = null; const ch = l !== selL; selL = l; if (ch) bati(); aides(); panneau(); if (l && petit()) montrer('dr'); vue(); }
      else if (R.mode === 'pied') { const p = sol(e); if (p) { R.but = p; vue(); } }
    };
    cv.addEventListener('pointerup', lever); cv.addEventListener('pointercancel', lever);
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('dblclick', () => { if (outil && trait.length) terminer(); });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault(); const f = Math.exp(borne(e.deltaY * (e.deltaMode ? 0.04 : 0.0012), -0.5, 0.5));
      if (R.mode === 'pied') { avancer(Math.sin(R.ya) * (f < 1 ? 0.6 : -0.6), Math.cos(R.ya) * (f < 1 ? 0.6 : -0.6)); return vue(); }
      const p = sol(e), n = borne(R.r * f, 3, 400), k = n / R.r; R.r = n; if (p && Math.hypot(p[0] - R.c[0], p[1] - R.c[1]) < R.r * 3) R.c = [p[0] + (R.c[0] - p[0]) * k, p[1] + (R.c[1] - p[1]) * k]; aides(); vue();
    }, { passive: false });
    { // Manette de marche, sur écran tactile
      const j = $('.ma'), b = j.firstChild;
      j.addEventListener('pointerdown', (e) => { e.preventDefault(); j.setPointerCapture(e.pointerId); const r = j.getBoundingClientRect(), l = r.width / 2, va = (q) => { const x = (q.clientX - r.left - l) / l / 0.72, y = (q.clientY - r.top - l) / l / 0.72, d = Math.hypot(x, y), k = Math.max(1, d); b.style.transform = `translate(${(x / k) * l * 0.72}px,${(y / k) * l * 0.72}px)`; R.manche = d < 0.14 ? null : [x / k, -y / k]; vue(); }, stop = () => { R.manche = null; b.style.transform = ''; j.removeEventListener('pointermove', va); j.removeEventListener('pointerup', stop); j.removeEventListener('pointercancel', stop); }; j.addEventListener('pointermove', va); j.addEventListener('pointerup', stop); j.addEventListener('pointercancel', stop); va(e); });
    }
    const TOUCHES = { ArrowUp: 'avant', ArrowDown: 'arriere', ArrowLeft: 'tourneG', ArrowRight: 'tourneD', KeyW: 'avant', KeyS: 'arriere', KeyA: 'gauche', KeyD: 'droite', KeyQ: 'tourneG', KeyE: 'tourneD' };
    // En capture : la vue extérieure, restée ouverte dessous, écoute les mêmes touches
    const clavier = (e) => {
      if (fin) return; const c = e.composedPath()[0], champ = c.matches?.('input:not([type=checkbox]):not([type=range]),select'), k = e.key.toLowerCase(), m = e.ctrlKey || e.metaKey;
      e.stopImmediatePropagation();
      if (e.key === 'Escape') { e.preventDefault(); if (outil) choisirOutil(null); else if (sel || selL) { const l = selL; sel = selL = null; if (l) bati(); aides(); panneau(); vue(); } else fermer(); return; }
      if (champ) return;
      if (e.key === 'Enter' && outil && c === cv) { e.preventDefault(); return terminer(); }
      if ((edit || o.garder) && m && 'zyd'.includes(k)) { e.preventDefault(); if (k === 'd') dupliquer(); else if (k === 'z' && !e.shiftKey) rejouer(undo, redo); else rejouer(redo, undo); return; }
      if ((edit || o.garder) && (k === 'delete' || k === 'backspace')) { e.preventDefault(); return oter(); }
      const t = !m && TOUCHES[e.code]; if (t && c.type !== 'range') { e.preventDefault(); R.tenues.add(t); if (e.shiftKey) R.tenues.add('vite'); else R.tenues.delete('vite'); vue(); }
    };
    const lacher = (e) => { if (e.type === 'blur') R.tenues.clear(); else { R.tenues.delete(TOUCHES[e.code]); if (e.key === 'Shift') R.tenues.delete('vite'); } };
    addEventListener('keydown', clavier, true); addEventListener('keyup', lacher, true); addEventListener('blur', lacher);
    const ro = new ResizeObserver(() => vue()); ro.observe(vu);

    const fermer = () => {
      if (fin) return; fin = true;
      if (tG) { clearTimeout(tG); o.garder({ nom: o.nom, ...(o.coque ? { coque: o.coque } : {}), niveaux: [...tr.values()] }); }
      removeEventListener('keydown', clavier, true); removeEventListener('keyup', lacher, true); removeEventListener('blur', lacher); ro.disconnect(); cancelAnimationFrame(rq);
      vider(gBati); vider(gPose); vider(gAide); vider(gFond); texte?.dispose(); for (const m of copies.values()) m.dispose(); rn.dispose(); rn.forceContextLoss?.();
      boite.hidden = true; boite.innerHTML = ''; o.fermer?.();
    };

    boite.classList.toggle('tactile', !!o.tactile);
    allerNiveau(o.niveau || Object.keys(poses).find((k) => poses[k].items?.length) || niveaux[0].k); passer('orbite'); cv.focus({ preventScroll: true });
    return { fermer, R, get N() { return N; }, get items() { return items; }, alertes, passer, allerNiveau, choisirOutil, planter, dessiner, vue, sol, ecran, heurte };
  };

  return { ouvrir, redresser, coquille };
})();
