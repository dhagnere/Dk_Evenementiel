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
  // Poste de bureau confortable : on voit plus loin, et les vraies façades commencent bien avant qu'on y soit
  const FORT = go >= 8 && (navigator.hardwareConcurrency || 4) >= 8 && !matchMedia('(pointer: coarse)').matches;
  /** Portée des façades détaillées à pied et vue d'en haut, portée des quartiers à pied, brume (début, fin) et nombre d'ateliers. */
  const LEGER = Appareil.leger, VUE = Appareil.secours ? { pied: 0, haut: 0, ville: 300, brume: [120, 460], ateliers: 1 } : LEGER ? { pied: 90, haut: Appareil.telephone ? 90 : 130, ville: 460, brume: [150, 640], ateliers: 1 } : FORT ? { pied: 340, haut: 420, ville: 1000, brume: [330, 1250], ateliers: 3 } : go >= 8 ? { pied: 230, haut: 280, ville: 820, brume: [250, 1000], ateliers: 2 } : go >= 4 ? { pied: 160, haut: 200, ville: 720, brume: [200, 850], ateliers: 1 } : { pied: 130, haut: 150, ville: 720, brume: [200, 850], ateliers: 1 };
  const GARDE = Appareil.secours ? { quartiers: 3, parcelles: 0, donnees: 1 } : LEGER ? (Appareil.telephone ? { quartiers: 6, parcelles: 8, donnees: 2, nets: 4 } : { quartiers: 9, parcelles: 14, donnees: 4, nets: 6 }) : FORT ? { quartiers: 52, parcelles: 90, donnees: 48 } : go >= 8 ? { quartiers: 44, parcelles: 72, donnees: 40 } : go >= 4 ? { quartiers: 26, parcelles: 36, donnees: 24 } : { quartiers: 14, parcelles: 14, donnees: 8 };
  /** Quartiers préparés d'avance, au-delà de la portée affichée, en mètres : rien à l'écran, mais tout est prêt quand on y arrive. */
  const AVANCE = LEGER ? 0 : FORT ? 500 : go >= 8 ? 350 : 0;
  /** Anticipation d'un déplacement : on prépare l'endroit où l'on sera dans ce délai (secondes), sans dépasser cette distance (mètres). */
  const DELAI = 2.5, DEVANT = LEGER ? 90 : 280;
  const reserve = new Map();
  const ranger = (cle, d) => { reserve.delete(cle); reserve.set(cle, d); while (reserve.size > GARDE.donnees) reserve.delete(reserve.keys().next().value); };

  const creer = (v) => {
    const { sc, P, Ps, x, Z0, B, nset, box, E, rel, R, rn, cam, sz, textes, lampes, ombrer, outils: o } = v;
    const quartiers = new Map(), site = x.S.site;
    let ferme = false, foyer = [v.cxm, v.cym], cap = [0, 0], visee = null, allure = [0, 0], tSuivi = 0;
    /** Distance d'une zone au point regardé, ou à celui vers lequel on se dirige. */
    const loinDe = (r) => Math.min(ecart(r, ...foyer), visee ? ecart(r, ...visee) + 30 : 1e9);

    // ————— Atelier : un fil à part calcule, la page ne fait que poser —————
    let ateliers = [], num = 0;
    const attente = new Map();
    const ouvrir = () => {
      const w = new Worker(x.base + 'ville-atelier.js');
      w.charge = 0;
      w.onmessage = ({ data: { n, q, erreur } }) => { const a = attente.get(n); attente.delete(n); w.charge--; if (q) a?.ok(q); else a?.ko(new Error(erreur)); };
      w.onerror = () => { ateliers = ateliers.filter((o) => o !== w); for (const [n, a] of attente) if (a.w === w) { attente.delete(n); a.ko(new Error('Atelier indisponible')); } };
      return w;
    };
    try { if (typeof OffscreenCanvas !== 'undefined') ateliers = Array.from({ length: VUE.ateliers }, ouvrir); } catch { /* navigateur sans atelier : le calcul se fait dans la page */ }
    const nomDe = (i, j) => [site.x, site.y, i, j].join();
    const demander = (i, j) => reserve.has(nomDe(i, j)) ? Promise.resolve(reserve.get(nomDe(i, j))) : ateliers.length ? new Promise((ok, ko) => { const n = ++num, w = ateliers.reduce((a, b) => (b.charge < a.charge ? b : a)); w.charge++; attente.set(n, { ok, ko, w }); w.postMessage({ n, site: { x: site.x, y: site.y }, i, j }); }) : L93.voisin(site, i, j);

    /**
     * Toits du relevé, calculés par l'atelier : une grande emprise demande un tiers de seconde, que la page passait figée.
     * Sans réponse, la page les calcule elle-même, comme avant.
     */
    let toitier = null; // un atelier à lui : les autres sont pris par les quartiers à télécharger
    const toitsAPart = async (q, l, r) => {
      if (LEGER || !ateliers.length || r !== rel || q.cle !== '0' || !l.length) return;
      const reduit = (b) => { const { toit, com, rel: x0, toitLoin, origine, ...n } = b; return n; };
      const n = ++num;
      try {
        const w = (toitier ||= ouvrir());
        if (!w.socle) { w.socle = true; w.postMessage({ socle: { d: r.d, brut: r.brut, l: r.l, h: r.h, x: r.x, y: r.y }, B: B.map(reduit) }); }
        w.charge++;
        const p = new Promise((ok, ko) => { attente.set(n, { ok, ko, w }); });
        w.postMessage({ n, toits: l.map((b) => B.indexOf(b)) });
        const lus = await p;
        lus.forEach(([toit, verre], i) => { if (toit) { l[i].toit = toit; if (verre) l[i].verre = true; } });
        TO.relever(l.filter((b) => b.toit), r);
      } catch (e) { console.warn('Toits calculés dans la page', e); }
    };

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
      L93.relance((bis) => new Promise((ok, ko) => { const m = new Image(); m.crossOrigin = 'anonymous'; m.onload = () => ok(m); m.onerror = ko; m.src = L93.vueLarge(site, [c[0] - h, c[1] - h, c[0] + h, c[1] + h], Appareil.fond) + bis; })).then((m) => {
        if (ferme || centreFond !== c) return;
        const t = Appareil.jeter(new X.CanvasTexture(o.cv(m.naturalWidth, m.naturalHeight, (g) => { g.filter = 'saturate(1.2) brightness(.78)'; g.drawImage(m, 0, 0); }))), mt = fond.material;
        t.encoding = X.sRGBEncoding;
        t.anisotropy = 16;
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
        if (!m.has(k)) m.set(k, { q, r: [L[0] + i * PAS, L[1] + j * PAS, L[0] + (i + 1) * PAS, L[1] + (j + 1) * PAS], b: [], a: [], h: [], haut: 12, loin: null, fin: null, net: null });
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
    /** Sol à huit points par mètre, utile seulement sous les pas : à part, pour que les façades puissent venir de plus loin. */
    const solNet = (c) => { const g = new X.Group(); if (!(c.r[0] >= box[0] && c.r[1] >= box[1] && c.r[2] <= box[2] && c.r[3] <= box[3])) g.add(o.sol(c.q.Z, [c.r[0], c.r[1]], PAS, PAS, Appareil.parcelle, -0.02, false, LEGER ? 2 : 4)); TR.eclairer(g); return g; };
    /** Façades, toits du LiDAR, arbres et haies d'une parcelle. */
    /** Relevé LiDAR propre à une parcelle dont des bâtiments sortent de celui du quartier, demandé d'avance pour ne pas faire attendre la suivante. */
    const horsReleve = (c) => { const r = c.q.rel, C = r && [r.x, r.y, r.x + r.l / 2, r.y + r.h / 2]; return c.b.filter((b) => !(C && b.x0 >= C[0] && b.y0 >= C[1] && b.x1 <= C[2] && b.y1 <= C[3])); };
    const precharger = (c) => {
      if (c.lid) return c.lid;
      const l = horsReleve(c);
      if (!l.some((b) => b.s > 300)) return null;
      const e = etendue(l, 3);
      e[2] = e[0] + Math.ceil((e[2] - e[0]) / 30) * 30;
      return (c.lid = Promise.resolve(L93.lidar(site, e)).catch(() => null));
    };
    /** Toits d'une parcelle du quartier de départ, demandés dès qu'elle entre dans la file. */
    const toitsDe = (c) => (c.toits ||= (() => { const r = c.q.rel, h = new Set(horsReleve(c)); return toitsAPart(c.q, c.b.filter((b) => !b.toit && !h.has(b)), r); })());
    /** Dessin destiné à être relu point par point : tenu hors de la carte graphique, dont la relecture fige la page. */
    const lecture = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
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
        if (!releve && l.some((b) => b.s > 300)) { e[2] = e[0] + Math.ceil((e[2] - e[0]) / 30) * 30; propre = await precharger(c); c.lid = null; t = performance.now(); }
        const rr = releve ? r : L93.relief(Z.B, propre, e);
        if (releve && reste.length) { await toitsDe(c); t = performance.now(); }
        for (const b of reste) { if (releve) TO.poser([b], r, Z.B); else if (!propre) b.toit = TO.plat(b); await souffle(); }
        if (propre) { await TO.poserParPas(reste, rr, Z.B); t = performance.now(); for (const b of reste) b.toit ||= TO.plat(b); }
        const w = (e[2] - e[0]) * 4, h = (e[3] - e[1]) * 4, k = lecture(w, h);
        k.fillStyle = '#000'; k.fillRect(0, 0, w, h); o.plan(k, 4, e, Z.B.filter((b) => b.x1 > e[0] && b.y1 > e[1] && b.x0 < e[2] && b.y0 < e[3])); k.fillStyle = '#fff'; k.fill('evenodd');
        const d = k.getImageData(0, 0, w, h).data;
        const enB = (px, py) => { const i = Math.floor((px - e[0]) * 4), j = Math.floor((py - e[1]) * 4); return i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4] > 127; };
        const hAt = lecteur(rr);
        await souffle();
        g.add(await o.toiture(l, Z.env, souffle));
        await souffle();
        g.add(await o.habiller(l, { hAt, enB, PAS: o.traversees(Z.env).filter((p) => p.m[0] > e[0] && p.m[0] < e[2] && p.m[1] > e[1] && p.m[1] < e[3]), RT: Z.RT.filter((v) => { const X0 = v.p.map((p) => p[0]), Y0 = v.p.map((p) => p[1]); return Math.max(...X0) > e[0] - 15 && Math.min(...X0) < e[2] + 15 && Math.max(...Y0) > e[1] - 15 && Math.min(...Y0) < e[3] + 15; }) }, souffle));
        await souffle();
      }
      o.planter(g, c.a, LEGER ? 3 : 2);
      o.buissonner(g, c.h, 1);
      TR.eclairer(g);
      return g;
    };

    // ————— Quartiers —————
    const base = { Z: Z0, rel, cle: '0', etat: 'pose', L: Z0.env.L, groupes: [] };
    base.cases = parceller(base, B.filter((b) => !nset.has(b)), v.Ga, v.Gb.filter((t) => t[0] < box[0] - 60 || t[0] > box[2] + 60 || t[1] < box[1] - 60 || t[1] > box[3] + 60));
    base.cases.forEach(simple);
    quartiers.set('0', base);

    const fondu = Lointain3D.fondus(rn);
    const poser = async (q, d) => {
      q.donnees = d;
      const env = d.env;
      if (x.env.mer) { env.mer = x.env.mer; const sec = (t) => !env.mer.sterile(t[0], t[1]); d.a = d.a.filter(sec); d.buissons = d.buissons.filter(sec); }
      const Z = (q.Z = { env, RT: env.r, B: env.b }), L = env.L;
      q.rel = d.relief;
      env.b.forEach((b, i) => { b.id = 1e5 + i + Math.round(Math.abs(L[0] * 7 + L[1])); });
      window.Habillage?.corrigerTous(env.b, site);
      const vif = () => !ferme && quartiers.get(q.cle) === q;
      const ajout = (g) => { TR.eclairer(g); if (env.mer) Mer3D.flotter(g); sc.add(g); q.groupes.push(g); return g; };
      await pause(); // les données arrivent de l'atelier : les relire a déjà pris du temps
      if (!vif()) return;
      await Relief.relever(q.cle, L, env, (r) => Math.max(4, r.l || 0) + 3.7);
      if (!vif()) return;
      Relief.asseoir(env.b);
      Dunes3D.relever(env, (r) => Math.max(4, r.l || 0) + 3.7);
      env.souterrain = Tunnels3D.creer(env, Ps, { alt: Relief.alt, largeur: o.lg, bati: (px, py) => env.b.some((b) => px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1 && OU.dans(px, py, b.p[0])), garde: (px, py) => px >= L[0] && px < L[2] && py >= L[1] && py < L[3] });
      { const l = Parcs3D.longeMur(env); d.buissons = d.buissons.filter((t) => !l(t)); }
      const couvert = (t) => !env.souterrain.ouvert(t[0], t[1]);
      if (!env.souterrain.vide) { d.a = d.a.filter(couvert); d.buissons = d.buissons.filter(couvert); ajout(env.souterrain.g); if (env.souterrain.obstacles) o.solide(env.souterrain.obstacles); }
      if (!d.vide) {
        // Quatre dalles plutôt qu'une : la page reprend la main entre deux, et seules celles qu'on voit sont dessinées
        const n = LEGER ? 1 : 2, w = AUTRE.l / n, h = AUTRE.h / n;
        for (let k = 0; k < n * n; k++) {
          ajout(o.sol(Z, [L[0] + (k % n) * w, L[1] + Math.floor(k / n) * h], w, h, Appareil.quartier, -0.05, false, LEGER ? 1 : 2));
          R.redessine();
          await pause();
          if (!vif()) return;
        }
        ajout(OU.poser(env, P, { alt: Relief.alt, largeur: o.lg, bati: (px, py) => env.b.some((b) => px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1 && OU.dans(px, py, b.p[0])), garde: (px, py) => px >= L[0] && px < L[2] && py >= L[1] && py < L[3] }));
        await pause();
        if (!vif()) return;
        if (env.releves?.length) { d.a = d.a.filter(couvert); d.buissons = d.buissons.filter(couvert); } // rien ne pousse à travers une rampe
        { const g = Dunes3D.planter(env, Ps); if (g) ajout(g); }
        ajout(TR.buts(env.sport, Ps));
        await pause();
        if (!vif()) return;
        for (const g of o.garer(env, (px, py) => env.b.some((b) => px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1 && OU.dans(px, py, b.p[0])), (px, py) => Relief.alt(px, py) + env.souterrain.dalle(px, py))) ajout(g);
        await pause();
        if (!vif()) return;
        ajout(o.solide(Edifices3D.enceintes(env, Ps, { RT: env.r, largeur: o.lg, bati: (px, py) => env.b.some((b) => px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1 && OU.dans(px, py, b.p[0])), garde: (px, py) => px >= L[0] && px < L[2] && py >= L[1] && py < L[3] })));
        await pause();
        if (!vif()) return;
      }
      q.cases = [];
      const miens = env.b.filter((b) => b.m), cases = parceller(q, miens, d.a, d.buissons), t0 = performance.now();
      for (const c of cases) { fondu.lancer(simple(c), null); q.cases.push(c); if (performance.now() - t0 > 12) await pause(); if (!vif()) return; }
      await pause();
      if (!vif()) return;
      const rues = env.r.filter(o.carross);
      lampes.ajouter(q.cle, TR.lampadaires(rues, o.lg, env.b, (px, py) => !env.souterrain.lampeGenee(px, py) && !env.b.some((b) => px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1 && OU.dans(px, py, b.p[0])), L, env.voi?.lampes), rues);
      await pause();
      if (!vif()) return;
      textes.ajouter(q.cle, { ...env, r: env.r }, env.b);
      q.etat = 'pose';
      R.redessine();
      if (env.manque && !q.repris) completer(q);
    };
    /** Un quartier reçu incomplet reste à l'écran ; on le redemande au calme, et la version complète prend sa place. */
    const completer = (q, essai = 1) => setTimeout(async () => {
      const vif = () => !ferme && quartiers.get(q.cle) === q;
      if (!vif()) return;
      const d = await demander(q.i, q.j).catch(() => null);
      if (!vif()) return;
      if (!d || d.env.manque) { if (essai < 4) completer(q, essai + 1); return; }
      q.donnees = null;
      oublier(q);
      const n = { cle: q.cle, i: q.i, j: q.j, L: q.L, etat: 'charge', groupes: [], repris: true };
      quartiers.set(q.cle, n);
      poser(n, d).then(() => { if (!ferme) suivre(); }, (e) => { console.warn('Quartier complété', q.cle, e); if (quartiers.get(q.cle) === n) oublier(n); });
    }, 9000 * essai);
    const oublier = (q) => {
      quartiers.delete(q.cle);
      for (const g of q.groupes || []) liberer(g);
      for (const c of q.cases || []) { if (c.loin) liberer(c.loin); if (c.fin) liberer(c.fin); if (c.net) liberer(c.net); }
      q.Z?.env.toit?.map.dispose();
      q.Z?.env.toit?.dispose();
      if (q.Z) delete q.Z.env.toit;
      if (q.donnees && q.etat === 'pose' && !q.donnees.env.manque) ranger(nomDe(q.i, q.j), q.donnees);
      lampes.retirer(q.cle);
      textes.retirer(q.cle);
    };

    // ————— Conduite : que charger, que détailler, que lâcher —————
    let encours = 0, pris = false, minuteur = 0;
    const rates = new Map(); // échecs par quartier : chaque reprise attend un peu plus
    const portee = () => (R.mode === 'pied' ? VUE.ville : Math.min(VUE.ville + (LEGER ? 140 : 530), VUE.ville - (LEGER ? 160 : 300) + R.r * (LEGER ? 0.4 : 0.9)));
    const priorite = (r) => { const cx = (r[0] + r[2]) / 2 - foyer[0], cy = (r[1] + r[3]) / 2 - foyer[1], d = Math.hypot(cx, cy) || 1; return loinDe(r) - ((cx * cap[0] + cy * cap[1]) / d) * 120; };
    /** Quartiers à moins de D mètres du point regardé ou de celui vers lequel on va, et pas encore en place. */
    const autour = (D) => {
      const l = new Map();
      for (const [fx, fy] of visee ? [foyer, visee] : [foyer]) for (let i = Math.floor((fx - D + AUTOUR) / AUTRE.l); i <= Math.floor((fx + D + AUTOUR) / AUTRE.l); i++) for (let j = Math.floor((fy - D + AUTOUR) / AUTRE.h); j <= Math.floor((fy + D + AUTOUR) / AUTRE.h); j++) {
        if (i >= 0 && i < NX && j >= 0 && j < NY) continue;
        const L = [-AUTOUR + i * AUTRE.l, -AUTOUR + j * AUTRE.h, -AUTOUR + (i + 1) * AUTRE.l, -AUTOUR + (j + 1) * AUTRE.h], cle = i + ',' + j;
        if (!quartiers.has(cle) && ecart(L, fx, fy) < D) l.set(cle, { cle, i, j, L });
      }
      return [...l.values()];
    };
    /** Quand plus rien n'est attendu à l'écran, l'atelier prépare la couronne suivante, dans le sens de la marche d'abord. */
    let prepare = 0;
    const devancer = () => {
      if (!AVANCE || ferme || encours || !ateliers.length || prepare >= 1 || reserve.size >= GARDE.donnees - 6) return;
      const q = autour(portee() + AVANCE).filter((k) => !reserve.has(nomDe(k.i, k.j)) && !avances.has(k.cle)).sort((a, b) => priorite(a.L) - priorite(b.L))[0];
      if (!q) return;
      prepare++;
      avances.add(q.cle);
      demander(q.i, q.j).then((d) => { if (!ferme && !d.env.manque) ranger(nomDe(q.i, q.j), d); }).catch(() => null).finally(() => { prepare--; setTimeout(devancer, 400); }); // un seul à la fois : l'IGN sert d'abord ce qui est à l'écran
    };
    const avances = new Set();
    const charger = () => {
      const D = portee(), [fx, fy] = foyer, l = autour(D);
      l.sort((a, b) => priorite(a.L) - priorite(b.L));
      for (const q of l) {
        if (encours >= VUE.ateliers + 2) break;
        encours++;
        quartiers.set(q.cle, q);
        q.etat = 'charge';
        q.groupes = [];
        demander(q.i, q.j).then((d) => { if (!ferme && quartiers.get(q.cle) === q) return poser(q, d); }).then(() => { if (!ferme) R.degager?.(); }).catch((e) => { console.warn('Quartier voisin', q.cle, e); setTimeout(() => { if (quartiers.get(q.cle) === q) { oublier(q); suivre(); } }, 6000 * (rates.set(q.cle, (rates.get(q.cle) || 0) + 1).get(q.cle))); }).finally(() => { encours--; if (!ferme) charger(); });
      }
      const poses = [...quartiers.values()].filter((q) => q !== base && q.etat === 'pose'), t = performance.now();
      for (const q of poses) if (ecart(q.L, fx, fy) < D) q.vu = t;
      const trop = poses.length - GARDE.quartiers;
      if (trop > 0) poses.filter((q) => loinDe(q.L) > D + (LEGER ? 60 : 450)).sort((a, b) => a.vu - b.vu).slice(0, trop).forEach(oublier);
      devancer();
    };
    /** Portée des façades détaillées, et du sol net. Un appareil à la peine la réduit (alleger). */
    let aise = 1, peine = 0;
    const detail = () => { if (aise < 1 && performance.now() - peine > 45000) aise = 1; return (R.mode === 'pied' ? VUE.pied : R.r < 900 ? Math.min(VUE.haut, 90 + R.r * 0.7) : 0) * aise; }, sousLesPas = () => !Appareil.parcelle ? 0 : (LEGER ? 0.5 : 1) * (R.mode === 'pied' ? 130 : R.r < 260 ? 60 + R.r * 0.45 : 0);
    const enScene = (c, cle, g) => {
      c[cle] = g;
      c.vu = performance.now();
      sc.add(g);
      if (cle === 'fin') { c.passe = true; fondu.lancer(g, c.loin, () => { c.passe = false; }); } else fondu.lancer(g, null);
      if (ecart(c.r, ...foyer) < sz) rn.shadowMap.needsUpdate = true;
      R.redessine();
    };
    /** Rend la parcelle à son dessin simple, en fondu, puis libère le détail. */
    const simplifier = (c) => { const g = c.fin, n = c.net; c.fin = c.net = null; if (n) liberer(n); if (c.loin) c.loin.visible = g.visible; if (!g.visible) return liberer(g); fondu.lancer(c.loin, g, () => liberer(g)); };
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
          if (trop > 0) for (const c of finies.filter((k) => !k.passe && loinDe(k.r) > (LEGER ? D + 40 : Math.max(D, 130) + 160)).sort((a, b) => a.vu - b.vu).slice(0, trop)) simplifier(c);
          const S = sousLesPas(), nets = toutes.filter((c) => c.net);
          const NM = GARDE.nets || 26;
          if (nets.length > NM) for (const c of nets.filter((k) => ecart(k.r, ...foyer) > S + (LEGER ? 40 : 120)).sort((a, b) => ecart(b.r, ...foyer) - ecart(a.r, ...foyer)).slice(0, nets.length - NM)) { liberer(c.net); c.net = null; }
          // Le sol sous les pas d'abord, puis les façades, de la plus proche à la plus lointaine
          const file = [...toutes.filter((k) => !k.net && k.loin && ecart(k.r, ...foyer) < S).map((c) => [c, 'net', priorite(c.r) - 60]), ...toutes.filter((k) => !k.fin && k.loin && loinDe(k.r) < D).map((c) => [c, 'fin', priorite(c.r)])].sort((a, b) => a[2] - b[2]);
          if (!file.length) break;
          for (const [k, n] of file.slice(0, 6)) if (n === 'fin') { precharger(k); if (k.q === base) toitsDe(k); }
          const [c, cle] = file[0], g = cle === 'net' ? solNet(c) : await detailler(c);
          if (ferme || quartiers.get(c.q.cle) !== c.q) { liberer(g); if (ferme) return; continue; }
          enScene(c, cle, g);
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
      // Vitesse lissée ; un saut d'un lieu à l'autre n'en est pas une
      const t = performance.now(), dt = Math.max(0.05, Math.min(1, (t - tSuivi) / 1000)), saut = d > 400 || t - tSuivi > 1500;
      allure = saut ? [0, 0] : [0, 1].map((k) => allure[k] * 0.5 + ((f[k] - foyer[k]) / dt) * 0.5);
      tSuivi = t;
      foyer = f;
      // Destination connue (clic au sol, zoom, glissé), sinon le point qu'on atteindra dans quelques instants à cette allure
      const but = R.mode === 'pied' ? R.va : R.but, v2 = Math.hypot(...allure), k = v2 ? Math.min(DELAI, DEVANT / v2) : 0;
      visee = but && Number.isFinite(but.x) && Math.hypot(but.x + v.cxm - f[0], but.z + v.cym - f[1]) > 12 ? [but.x + v.cxm, but.z + v.cym] : v2 > 3 ? [f[0] + allure[0] * k, f[1] + allure[1] * k] : null;
      if (R.mode === 'pied') cap = [Math.sin(R.ya), Math.cos(R.ya)]; // à pied, ce qu'on regarde passe avant ce vers quoi on glisse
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
      fond.position.y = Relief.alt(...foyer) - 2.7;
      const loin = sc.fog.far + 120;
      // Hors de portée, un quartier gardé ne coûte que de la mémoire
      for (const q of quartiers.values()) if (q !== base && q.L) { const pres = ecart(q.L, cam.position.x + v.cxm, cam.position.z + v.cym) < loin; for (const g of q.groupes || []) g.visible = pres; }
      for (const q of quartiers.values()) for (const c of q.cases || []) {
        const cx = (c.r[0] + c.r[2]) / 2, cy = (c.r[1] + c.r[3]) / 2;
        boule.center.set(...Ps(cx, cy, c.haut / 2));
        boule.radius = 150 + c.haut / 2;
        const vu = ecart(c.r, ...foyer) < sz + 60 || (boule.center.distanceTo(cam.position) < loin + 150 && pyr.intersectsSphere(boule));
        if (c.loin) c.loin.visible = vu && (!c.fin || c.passe);
        if (c.net) c.net.visible = vu;
        if (c.fin) c.fin.visible = vu;
      }
      return fondu.avancer();
    };
    const proches = (px, py) => [...quartiers.values()].filter((q) => q !== base && q.Z && ecart(q.L, px, py) < 60).flatMap((q) => q.Z.B);
    return {
      suivre, image, brume: VUE.brume,
      /** L'affichage peine : le détail se resserre autour du point regardé, jusqu'à la moitié de sa portée. */
      alleger: () => { if (encours || pris) return; /* c'est la préparation qui occupe l'appareil, pas l'affichage */ peine = performance.now(); aise = Math.max(0.45, aise * 0.8); for (const q of quartiers.values()) for (const c of q.cases || []) if (c.fin && !c.passe && ecart(c.r, ...foyer) > detail() + 80) simplifier(c); },
      /** Redessine la parcelle d'un bâtiment dont la façade vient d'être corrigée. */
      refaire: (b) => {
        for (const q of quartiers.values()) for (const c of q.cases || []) if (c.b.includes(b)) { if (c.loin) liberer(c.loin); simple(c); if (c.fin) { liberer(c.fin); c.fin = null; c.passe = false; } }
        preciser();
        R.redessine();
      },
      batis: () => [...quartiers.values()].flatMap((q) => (q === base ? B : (q.Z?.B || []).filter((b) => b.m))),
      /** Tunnels du quartier voisin où se trouve ce point. */
      souterrain: (px, py) => { for (const q of quartiers.values()) { const L = q.Z?.env.L; if (q.cle !== '0' && L && q.Z.env.souterrain && px >= L[0] && px < L[2] && py >= L[1] && py < L[3]) return q.Z.env.souterrain; } return null; },
      dedans: (px, py) => { for (const q of quartiers.values()) if (q.Z) for (const p of (q.passages ||= o.traversees(q.Z.env))) { const a = px - p.A[0], b = py - p.A[1], t = a * p.u[0] + b * p.u[1]; if (t > -0.5 && t < p.L + 0.5 && Math.abs(a * p.n[0] + b * p.n[1]) < p.w / 2 - 0.12) return false; } const E0 = px > E[0] && py > E[1] && px < E[2] && py < E[3]; return !E0 && [...B, ...proches(px, py)].some((b) => px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1 && OU.dans(px, py, b.p[0])); },
      get etat() { const q = [...quartiers.values()]; return { quartiers: q.length, poses: q.filter((n) => n.etat === 'pose').length, detail: q.flatMap((n) => n.cases || []).filter((c) => c.fin).length, encours, pris, foyer, visee, reserve: reserve.size, prepare }; },
      fermer: () => { ferme = true; clearTimeout(minuteur); avances.clear(); toitier?.terminate(); for (const w of ateliers) w.terminate(); for (const a of attente.values()) a.ko(new Error('Fermé')); attente.clear(); },
    };
  };
  return { creer };
})();
