// La ville autour du plan, chargée au fur et à mesure qu'on avance dans la vue 3D, et gardée pour le retour.
window.Ville3D = (() => {
  const X = THREE, L93 = LieuxIGN, TR = Terrain3D, OU = Ouvrages3D, TO = Toits3D;
  const { AUTRE, AUTOUR, W, H } = L93;
  /** Côté d'une parcelle : l'unité qui passe du décor simple aux façades détaillées quand on s'approche. */
  const PAS = 160, LOIN = 6400, NX = (W + 2 * AUTOUR) / AUTRE.l, NY = (H + 2 * AUTOUR) / AUTRE.h;
  const ecart = (r, x, y) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3]));
  // Rend la main sans minuteur : un minuteur est ralenti à une fois par seconde quand la page n'est pas au premier plan
  const pause = () => (typeof document !== 'undefined' && document.hidden) ? Promise.resolve() : self.scheduler?.yield ? self.scheduler.yield() : new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });

  /**
   * Ce que l'ordinateur garde : quartiers et parcelles restent en place tant que la mémoire le permet, les plus anciens partent d'abord.
   * Un quartier retiré de la scène conserve ses données : le revoir ne demande ni téléchargement ni calcul des toits.
   */
  // Safari ne dit rien de sa mémoire : on compte peu sur un téléphone, un peu plus sur une tablette
  const cote = Math.min(innerWidth, innerHeight), go = navigator.deviceMemory || (matchMedia('(pointer: coarse)').matches ? (cote < 600 ? 2 : 4) : cote < 700 ? 4 : 8);
  const GARDE = go >= 8 ? { quartiers: 44, parcelles: 72, donnees: 40 } : go >= 4 ? { quartiers: 26, parcelles: 36, donnees: 24 } : { quartiers: 14, parcelles: 14, donnees: 8 };
  const reserve = new Map();
  const ranger = (cle, d) => { reserve.delete(cle); reserve.set(cle, d); while (reserve.size > GARDE.donnees) reserve.delete(reserve.keys().next().value); };

  const creer = (v) => {
    const { sc, P, x, Z0, B, nset, box, E, rel, R, rn, cam, sz, textes, lampes, ombrer, outils: o } = v;
    const quartiers = new Map(), site = x.S.site;
    let ferme = false, foyer = [v.cxm, v.cym], cap = [0, 0];

    // ————— Atelier : un fil à part calcule, la page ne fait que poser —————
    let atelier = null, num = 0;
    const attente = new Map();
    try { atelier = typeof OffscreenCanvas === 'undefined' ? null : new Worker(x.base + 'ville-atelier.js'); } catch { /* navigateur sans atelier : le calcul se fait dans la page */ }
    if (atelier) {
      atelier.onmessage = ({ data: { n, q, erreur } }) => { const a = attente.get(n); attente.delete(n); if (q) a?.ok(q); else a?.ko(new Error(erreur)); };
      atelier.onerror = () => { atelier = null; for (const a of attente.values()) a.ko(new Error('Atelier indisponible')); attente.clear(); };
    }
    const nomDe = (i, j) => [site.x, site.y, i, j].join();
    const demander = (i, j) => reserve.has(nomDe(i, j)) ? Promise.resolve(reserve.get(nomDe(i, j))) : atelier ? new Promise((ok, ko) => { const n = ++num; attente.set(n, { ok, ko }); atelier.postMessage({ n, site: { x: site.x, y: site.y }, i, j }); }) : L93.voisin(site, i, j);

    // ————— Fond : photo de plusieurs kilomètres sous la ville, pour que le sol ne soit jamais vide —————
    const fond = new X.Mesh(new X.PlaneGeometry(LOIN, LOIN).rotateX(-Math.PI / 2), new X.MeshStandardMaterial({ color: '#76736a', roughness: 1, envMapIntensity: 0.6, depthWrite: false, depthTest: false }));
    fond.renderOrder = -0.5;
    fond.frustumCulled = false;
    fond.position.y = -2.7;
    sc.add(fond);
    let centreFond = null;
    const etendre = () => {
      if (centreFond && Math.hypot(foyer[0] - centreFond[0], foyer[1] - centreFond[1]) < 1100) return;
      const c = (centreFond = foyer.map((n) => Math.round(n / 100) * 100)), h = LOIN / 2;
      L93.relance((bis) => new Promise((ok, ko) => { const m = new Image(); m.crossOrigin = 'anonymous'; m.onload = () => ok(m); m.onerror = ko; m.src = L93.vueLarge(site, [c[0] - h, c[1] - h, c[0] + h, c[1] + h], 0.25) + bis; })).then((m) => {
        if (ferme || centreFond !== c) return;
        const t = new X.CanvasTexture(o.cv(m.naturalWidth, m.naturalHeight, (g) => { g.filter = 'saturate(1.2) brightness(.78)'; g.drawImage(m, 0, 0); })), mt = fond.material;
        t.encoding = X.sRGBEncoding;
        t.anisotropy = 8;
        mt.map?.dispose();
        mt.map = t;
        mt.color.set('#ffffff');
        mt.needsUpdate = true;
        fond.position.set(...P(c[0], c[1], -2.7));
        R.redessine();
      }).catch(() => { if (centreFond === c) setTimeout(() => { if (centreFond === c) centreFond = null; }, 8000); });
    };

    // ————— Parcelles —————
    /** Répartit bâtiments, arbres et buissons d'un quartier en parcelles ; chacune se dessine d'abord simplement. */
    const parceller = (q, bats, arbres, buissons) => {
      const m = new Map(), L = q.Z.env.L, de = (px, py) => {
        const i = Math.floor((Math.max(L[0], Math.min(L[2] - 1, px)) - L[0]) / PAS), j = Math.floor((Math.max(L[1], Math.min(L[3] - 1, py)) - L[1]) / PAS), k = i * 100 + j;
        if (!m.has(k)) m.set(k, { q, r: [L[0] + i * PAS, L[1] + j * PAS, L[0] + (i + 1) * PAS, L[1] + (j + 1) * PAS], b: [], a: [], h: [], haut: 12, loin: null, fin: null });
        return m.get(k);
      };
      for (const b of bats) { const c = de((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2); c.b.push(b); c.haut = Math.max(c.haut, b.h); }
      for (const t of arbres) de(t[0], t[1]).a.push(t);
      for (const t of buissons) de(t[0], t[1]).h.push(t);
      for (let i = L[0] + PAS / 2; i < L[2]; i += PAS) for (let j = L[1] + PAS / 2; j < L[3]; j += PAS) de(i, j);
      return [...m.values()];
    };
    const simple = (c) => {
      const g = o.lointains(c.b, c.q.Z.env);
      o.planter(g, c.a, 3);
      c.loin = g;
      TR.eclairer(g);
      sc.add(g);
      return g;
    };
    const liberer = (g) => {
      sc.remove(g);
      g.traverse((n) => {
        o.oublier(n);
        if (n.geometry && !n.geometry.userData.commun) n.geometry.dispose();
        for (const m of [].concat(n.material || [])) if (m.userData.propre) { m.map?.dispose(); m.userData.genre?.dispose(); m.dispose(); }
      });
    };
    const lecteur = (r) => (px, py) => { const i = Math.max(0, Math.min(r.l - 1, Math.floor((px - r.x) * 2))), j = Math.max(0, Math.min(r.h - 1, Math.floor((py - r.y) * 2))), k = (j * r.l + i) * 4; return (r.d[k] * 256 + r.d[k + 1]) / 100; };
    const etendue = (l, m) => l.reduce((s, b) => [Math.min(s[0], b.x0 - m), Math.min(s[1], b.y0 - m), Math.max(s[2], b.x1 + m), Math.max(s[3], b.y1 + m)], [1e9, 1e9, -1e9, -1e9]).map((n, i) => (i < 2 ? Math.floor(n) : Math.ceil(n)));
    /** Façades, toits du LiDAR, sol net, arbres et haies d'une parcelle proche. */
    const detailler = async (c) => {
      let t = performance.now();
      const souffle = async () => { if (performance.now() - t > 9) { await pause(); t = performance.now(); } };
      const g = new X.Group(), Z = c.q.Z, r = c.q.rel, C = r && [r.x, r.y, r.x + r.l / 2, r.y + r.h / 2];
      const dedans = (b) => C && b.x0 >= C[0] && b.y0 >= C[1] && b.x1 <= C[2] && b.y1 <= C[3];
      for (const [l, releve] of [[c.b.filter((b) => !dedans(b)), false], [c.b.filter(dedans), true]]) {
        if (!l.length) continue;
        const e = etendue(l, 3), reste = l.filter((b) => !b.toit);
        // Un bâtiment à cheval sur la limite d'un relevé a droit au sien, pour ne pas finir en boîte
        let propre = null;
        if (!releve && l.some((b) => b.s > 300)) { e[2] = e[0] + Math.ceil((e[2] - e[0]) / 30) * 30; propre = await L93.lidar(site, e); t = performance.now(); }
        const rr = releve ? r : L93.relief(Z.B, propre, e);
        for (const b of reste) { if (releve) TO.poser([b], r, Z.B); else if (!propre) b.toit = TO.plat(b); await souffle(); }
        if (propre) { await TO.poserParPas(reste, rr, Z.B); t = performance.now(); for (const b of reste) b.toit ||= TO.plat(b); }
        const w = (e[2] - e[0]) * 4, h = (e[3] - e[1]) * 4, d = o.cv(w, h, (k) => { k.fillStyle = '#000'; k.fillRect(0, 0, w, h); o.plan(k, 4, e, Z.B.filter((b) => b.x1 > e[0] && b.y1 > e[1] && b.x0 < e[2] && b.y0 < e[3])); k.fillStyle = '#fff'; k.fill('evenodd'); }).getContext('2d').getImageData(0, 0, w, h).data;
        const enB = (px, py) => { const i = Math.floor((px - e[0]) * 4), j = Math.floor((py - e[1]) * 4); return i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4] > 127; };
        const hAt = lecteur(rr);
        await souffle();
        g.add(o.toiture(l, Z.env));
        await souffle();
        g.add(await o.habiller(l, { hAt, enB, PAS: o.traversees(Z.env).filter((p) => p.m[0] > e[0] && p.m[0] < e[2] && p.m[1] > e[1] && p.m[1] < e[3]), RT: Z.RT.filter((v) => { const X0 = v.p.map((p) => p[0]), Y0 = v.p.map((p) => p[1]); return Math.max(...X0) > e[0] - 15 && Math.min(...X0) < e[2] + 15 && Math.max(...Y0) > e[1] - 15 && Math.min(...Y0) < e[3] + 15; }) }, souffle));
        await souffle();
      }
      if (!(c.r[0] >= box[0] && c.r[1] >= box[1] && c.r[2] <= box[2] && c.r[3] <= box[3])) { g.add(o.sol(Z, [c.r[0], c.r[1]], PAS, PAS, 8, -0.02, false, 4)); await souffle(); }
      o.planter(g, c.a, 2);
      o.buissonner(g, c.h, 1);
      TR.eclairer(g);
      return g;
    };

    // ————— Quartiers —————
    const base = { Z: Z0, rel, cle: '0', etat: 'pose', L: Z0.env.L, groupes: [] };
    base.cases = parceller(base, B.filter((b) => !nset.has(b)), v.Ga, v.Gb.filter((t) => t[0] < box[0] - 60 || t[0] > box[2] + 60 || t[1] < box[1] - 60 || t[1] > box[3] + 60));
    base.cases.forEach(simple);
    quartiers.set('0', base);

    const pousses = []; // immeubles qui sortent de terre à l'arrivée d'un quartier
    const poser = async (q, d) => {
      q.donnees = d;
      const env = d.env;
      if (x.env.mer) { env.mer = x.env.mer; const sec = (t) => !env.mer.sterile(t[0], t[1]); d.a = d.a.filter(sec); d.buissons = d.buissons.filter(sec); }
      const Z = (q.Z = { env, RT: env.r, B: env.b }), L = env.L;
      q.rel = d.relief;
      env.b.forEach((b, i) => { b.id = 1e5 + i + Math.round(Math.abs(L[0] * 7 + L[1])); });
      window.Habillage?.corrigerTous(env.b, site);
      const vif = () => !ferme && quartiers.get(q.cle) === q, ajout = (g) => { TR.eclairer(g); if (env.mer) Mer3D.flotter(g); sc.add(g); q.groupes.push(g); return g; };
      env.souterrain = Tunnels3D.creer(env, P, { largeur: o.lg, bati: (px, py) => env.b.some((b) => px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1 && OU.dans(px, py, b.p[0])), garde: (px, py) => px >= L[0] && px < L[2] && py >= L[1] && py < L[3] });
      const couvert = (t) => !env.souterrain.ouvert(t[0], t[1]);
      if (!env.souterrain.vide) { d.a = d.a.filter(couvert); d.buissons = d.buissons.filter(couvert); ajout(env.souterrain.g); if (env.souterrain.obstacles) o.solide(env.souterrain.obstacles); }
      if (!d.vide) {
        ajout(o.sol(Z, [L[0], L[1]], AUTRE.l, AUTRE.h, 2.5, -0.05, false, 2));
        R.redessine();
        await pause();
        if (!vif()) return;
        ajout(OU.poser(env, P, { largeur: o.lg, bati: (px, py) => env.b.some((b) => px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1 && OU.dans(px, py, b.p[0])), garde: (px, py) => px >= L[0] && px < L[2] && py >= L[1] && py < L[3] }));
        if (env.releves?.length) { d.a = d.a.filter(couvert); d.buissons = d.buissons.filter(couvert); } // rien ne pousse à travers une rampe
        ajout(TR.buts(env.sport, P));
        for (const g of o.garer(env, (px, py) => env.b.some((b) => px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1 && OU.dans(px, py, b.p[0])), (px, py) => (env.mer ? env.mer.altitude(px, py) : 0) + env.souterrain.dalle(px, py))) ajout(g);
        ajout(o.solide(Edifices3D.enceintes(env, P, { RT: env.r, largeur: o.lg, bati: (px, py) => env.b.some((b) => px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1 && OU.dans(px, py, b.p[0])), garde: (px, py) => px >= L[0] && px < L[2] && py >= L[1] && py < L[3] })));
        await pause();
        if (!vif()) return;
      }
      q.cases = [];
      const miens = env.b.filter((b) => b.m), cases = parceller(q, miens, d.a, d.buissons), t0 = performance.now();
      for (const c of cases) { const g = simple(c); g.scale.y = 0.02; pousses.push({ g, t: performance.now() }); q.cases.push(c); if (performance.now() - t0 > 12) await pause(); if (!vif()) return; }
      const rues = env.r.filter(o.carross);
      lampes.ajouter(q.cle, TR.lampadaires(rues, o.lg, env.b, (px, py) => !env.souterrain.lampeGenee(px, py) && !env.b.some((b) => px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1 && OU.dans(px, py, b.p[0])), L, env.voi?.lampes), rues);
      textes.ajouter(q.cle, { ...env, r: env.r }, env.b);
      q.etat = 'pose';
      R.redessine();
    };
    const oublier = (q) => {
      quartiers.delete(q.cle);
      for (const g of q.groupes || []) liberer(g);
      for (const c of q.cases || []) { if (c.loin) liberer(c.loin); if (c.fin) liberer(c.fin); }
      q.Z?.env.toit?.map.dispose();
      q.Z?.env.toit?.dispose();
      if (q.Z) delete q.Z.env.toit;
      if (q.donnees && q.etat === 'pose') ranger(nomDe(q.i, q.j), q.donnees);
      lampes.retirer(q.cle);
      textes.retirer(q.cle);
    };

    // ————— Conduite : que charger, que détailler, que lâcher —————
    let encours = 0, pris = false, minuteur = 0;
    const portee = () => (R.mode === 'pied' ? 720 : Math.min(1250, 420 + R.r * 0.9));
    const priorite = (r) => { const cx = (r[0] + r[2]) / 2 - foyer[0], cy = (r[1] + r[3]) / 2 - foyer[1], d = Math.hypot(cx, cy) || 1; return ecart(r, ...foyer) - ((cx * cap[0] + cy * cap[1]) / d) * 120; };
    const charger = () => {
      const D = portee(), [fx, fy] = foyer, l = [];
      for (let i = Math.floor((fx - D + AUTOUR) / AUTRE.l); i <= Math.floor((fx + D + AUTOUR) / AUTRE.l); i++) for (let j = Math.floor((fy - D + AUTOUR) / AUTRE.h); j <= Math.floor((fy + D + AUTOUR) / AUTRE.h); j++) {
        if (i >= 0 && i < NX && j >= 0 && j < NY) continue;
        const L = [-AUTOUR + i * AUTRE.l, -AUTOUR + j * AUTRE.h, -AUTOUR + (i + 1) * AUTRE.l, -AUTOUR + (j + 1) * AUTRE.h], cle = i + ',' + j;
        if (ecart(L, fx, fy) < D && !quartiers.has(cle)) l.push({ cle, i, j, L });
      }
      l.sort((a, b) => priorite(a.L) - priorite(b.L));
      for (const q of l) {
        if (encours >= 3) break;
        encours++;
        quartiers.set(q.cle, q);
        q.etat = 'charge';
        q.groupes = [];
        demander(q.i, q.j).then((d) => { if (!ferme && quartiers.get(q.cle) === q) return poser(q, d); }).catch((e) => { console.warn('Quartier voisin', q.cle, e); setTimeout(() => { if (quartiers.get(q.cle) === q) { oublier(q); suivre(); } }, 6000); }).finally(() => { encours--; if (!ferme) charger(); });
      }
      const poses = [...quartiers.values()].filter((q) => q !== base && q.etat === 'pose'), t = performance.now();
      for (const q of poses) if (ecart(q.L, fx, fy) < D) q.vu = t;
      const trop = poses.length - GARDE.quartiers;
      if (trop > 0) poses.filter((q) => ecart(q.L, fx, fy) > D + 450).sort((a, b) => a.vu - b.vu).slice(0, trop).forEach(oublier);
    };
    const detail = () => (R.mode === 'pied' ? 130 : R.r < 260 ? 60 + R.r * 0.45 : 0);
    const preciser = async () => {
      if (pris || ferme) return;
      pris = true;
      try {
        for (;;) {
          while (R.occupe() && !ferme) await new Promise((r) => setTimeout(r, 250)); // un réglage en cours passe avant
          if (ferme) return;
          const D = detail(), toutes = [...quartiers.values()].flatMap((q) => q.cases || []);
          const finies = toutes.filter((c) => c.fin), t = performance.now(), trop = finies.length - GARDE.parcelles;
          for (const c of finies) if (ecart(c.r, ...foyer) < Math.max(D, 130)) c.vu = t;
          if (trop > 0) for (const c of finies.filter((k) => ecart(k.r, ...foyer) > Math.max(D, 130) + 160).sort((a, b) => a.vu - b.vu).slice(0, trop)) { liberer(c.fin); c.fin = null; }
          const c = toutes.filter((k) => !k.fin && k.loin && ecart(k.r, ...foyer) < D).sort((a, b) => priorite(a.r) - priorite(b.r))[0];
          if (!c) break;
          const g = await detailler(c);
          if (ferme || !quartiers.has(c.q.cle)) { liberer(g); if (ferme) return; continue; }
          c.fin = g;
          c.vu = performance.now();
          sc.add(g);
          c.loin.visible = false;
          if (ecart(c.r, ...foyer) < sz) rn.shadowMap.needsUpdate = true;
          R.redessine();
          await pause();
        }
      } finally { pris = false; }
    };
    /** Point regardé : le promeneur, ou le centre de la vue aérienne. */
    const suivre = () => {
      clearTimeout(minuteur);
      minuteur = 0;
      if (ferme) return;
      const f = R.mode === 'pied' ? [R.p.x + v.cxm, R.p.z + v.cym] : [R.c.x + v.cxm, R.c.z + v.cym], d = Math.hypot(f[0] - foyer[0], f[1] - foyer[1]);
      if (d > 4) cap = [(f[0] - foyer[0]) / d, (f[1] - foyer[1]) / d];
      foyer = f;
      x.eloigne?.(Math.hypot(f[0] - v.cxm, f[1] - v.cym));
      etendre();
      charger();
      lampes.centrer(...f);
      ombrer(f[0] - v.cxm, f[1] - v.cym);
      preciser();
    };

    const pyr = new X.Frustum(), mat = new X.Matrix4(), boule = new X.Sphere();
    /** À chaque image : ne garde que les parcelles visibles. Rend vrai tant qu'une animation est en cours. */
    const image = () => {
      minuteur ||= setTimeout(suivre, 180);
      cam.updateMatrixWorld();
      pyr.setFromProjectionMatrix(mat.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      const loin = sc.fog.far + 120;
      // Hors de portée, un quartier gardé ne coûte que de la mémoire
      for (const q of quartiers.values()) if (q !== base && q.L) { const pres = ecart(q.L, cam.position.x + v.cxm, cam.position.z + v.cym) < loin; for (const g of q.groupes || []) g.visible = pres; }
      for (const q of quartiers.values()) for (const c of q.cases || []) {
        const cx = (c.r[0] + c.r[2]) / 2, cy = (c.r[1] + c.r[3]) / 2;
        boule.center.set(...P(cx, cy, c.haut / 2));
        boule.radius = 150 + c.haut / 2;
        const vu = ecart(c.r, ...foyer) < sz + 60 || (boule.center.distanceTo(cam.position) < loin + 150 && pyr.intersectsSphere(boule));
        if (c.loin) c.loin.visible = vu && !c.fin;
        if (c.fin) c.fin.visible = vu;
      }
      const t = performance.now();
      for (let i = pousses.length - 1; i >= 0; i--) { const k = Math.min(1, (t - pousses[i].t) / 700); pousses[i].g.scale.y = Math.max(0.02, 1 - (1 - k) ** 3); if (k === 1) { pousses.splice(i, 1); if (!pousses.length) rn.shadowMap.needsUpdate = true; } }
      return pousses.length > 0;
    };
    const proches = (px, py) => [...quartiers.values()].filter((q) => q !== base && q.Z && ecart(q.L, px, py) < 60).flatMap((q) => q.Z.B);
    return {
      suivre, image,
      /** Redessine la parcelle d'un bâtiment dont la façade vient d'être corrigée. */
      refaire: (b) => {
        for (const q of quartiers.values()) for (const c of q.cases || []) if (c.b.includes(b)) { if (c.loin) liberer(c.loin); simple(c); if (c.fin) { liberer(c.fin); c.fin = null; } }
        preciser();
        R.redessine();
      },
      batis: () => [...quartiers.values()].flatMap((q) => (q === base ? B : (q.Z?.B || []).filter((b) => b.m))),
      /** Tunnels du quartier voisin où se trouve ce point. */
      souterrain: (px, py) => { for (const q of quartiers.values()) { const L = q.Z?.env.L; if (q.cle !== '0' && L && q.Z.env.souterrain && px >= L[0] && px < L[2] && py >= L[1] && py < L[3]) return q.Z.env.souterrain; } return null; },
      dedans: (px, py) => { for (const q of quartiers.values()) if (q.Z) for (const p of (q.passages ||= o.traversees(q.Z.env))) { const a = px - p.A[0], b = py - p.A[1], t = a * p.u[0] + b * p.u[1]; if (t > -0.5 && t < p.L + 0.5 && Math.abs(a * p.n[0] + b * p.n[1]) < p.w / 2 - 0.12) return false; } const E0 = px > E[0] && py > E[1] && px < E[2] && py < E[3]; return !E0 && [...B, ...proches(px, py)].some((b) => px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1 && OU.dans(px, py, b.p[0])); },
      get etat() { const q = [...quartiers.values()]; return { quartiers: q.length, poses: q.filter((n) => n.etat === 'pose').length, detail: q.flatMap((n) => n.cases || []).filter((c) => c.fin).length, encours, pris, foyer }; },
      fermer: () => { ferme = true; clearTimeout(minuteur); atelier?.terminate(); for (const a of attente.values()) a.ko(new Error('Fermé')); attente.clear(); },
    };
  };
  return { creer };
})();
