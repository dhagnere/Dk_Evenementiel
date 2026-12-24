/*
 * Voirie d'après OpenStreetMap (© les contributeurs d'OpenStreetMap, ODbL) : couloirs de bus, pistes et bandes cyclables, cheminements,
 * passages piétons, feux, places de stationnement, massifs, mobilier et passages sous immeuble. Le serveur garde le relevé par carreaux
 * (/api/voirie) ; un carreau qu'il n'a pas est lu une fois auprès d'Overpass, puis lui est confié. Les chaussées restent celles de l'IGN, plus justes en largeur : ce qui vient d'OpenStreetMap est recalé dessus.
 * Sert aussi dans ville-atelier.js, hors de la page. Le dessin est dans voirie3d.js.
 */
(typeof window === 'undefined' ? self : window).Voirie = (() => {
  const PLON = 0.02, PLAT = 0.01, memoire = new Map();
  const dans = (x, y, l) => { let k = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < ((l[j][0] - l[i][0]) * (y - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) k = !k; return k; };
  const dedans = (x, y, r) => dans(x, y, r[0]) && !r.slice(1).some((t) => dans(x, y, t));
  /** Valeur d'une étiquette pour un côté de la voie ; sans côté précisé, une rue à sens unique n'est aménagée qu'à droite. */
  const cote = (t, k, s) => t[`${k}:${s}`] ?? t[`${k}:both`] ?? (s === 'left' && t.oneway === 'yes' ? '' : t[k]);

  /** Latitude et longitude d'un point Lambert 93, par approches successives. */
  const versDegres = (X, Y) => { let la = 51.03, lo = 2.38; for (let i = 0; i < 8; i++) { const p = window.LieuxIGN.versLambert(la, lo); la += (Y - p.y) / 111200; lo += (X - p.x) / (111320 * Math.cos((la * Math.PI) / 180)); } return [lo, la]; };

  // ————— Lecture d'un carreau auprès d'Overpass, quand le serveur ne l'a pas encore —————
  /** Service public tenu par des bénévoles, sur deux machines : une demande à la fois, et une pause dès que l'une se dit saturée. */
  const OVERPASS = ['https://lz4.overpass-api.de/api/interpreter', 'https://overpass-api.de/api/interpreter'];
  /** Version du relevé : 2 depuis que commerces, lampadaires, murets, jeux et statues y sont. Un carreau plus ancien est relu. */
  const VERSION = 2;
  let machine = 0, pauseJusqua = 0, file = Promise.resolve();
  /** Ce que la vue 3D sait dessiner ; le reste des étiquettes est laissé de côté. */
  const ETIQUETTES = /^(highway|footway|service|surface|lanes|oneway|width|access|bus|psv|bicycle|foot|segregated|covered|tunnel|maxheight|layer|bridge|area|amenity|parking|capacity|landuse|leisure|natural|barrier|height|crossing|crossing:markings|direction|traffic_signals:direction|shelter|name|busway(:.*)?|cycleway(:.*)?|oneway:bicycle|indoor|motor_vehicle|shop|office|craft|tourism|historic|memorial|artwork_type|playground|sport|man_made|advertising|fountain|material|ship:type|building|vacant|disused:shop)$/;
  const COMMERCES = 'restaurant|cafe|bar|pub|fast_food|bank|pharmacy|post_office|cinema|ice_cream|dentist|doctors|veterinary|driving_school';
  const requeteDe = (b) => `[out:json][timeout:40][bbox:${b.map((v) => v.toFixed(4)).join()}];(way[highway];node[highway~"^(traffic_signals|crossing|bus_stop|street_lamp)$"];way[amenity~"^(parking|parking_space)$"];way[landuse~"^(grass|flowerbed|village_green|recreation_ground|allotments|cemetery)$"];way[natural~"^(scrub|shrubbery|water|sand)$"];way[barrier~"^(hedge|fence|guard_rail|wall|retaining_wall)$"];node[barrier~"^(bollard|gate|lift_gate|swing_gate|block)$"];node[amenity~"^(bench|bicycle_parking|waste_basket|bicycle_rental|drinking_water|clock|bbq|recycling|post_box|vending_machine|charging_station)$"];nwr[amenity~"^(fountain|shelter|toilets|${COMMERCES})$"];nwr[shop];nwr[office][name];nwr[craft][name];nwr[tourism~"^(hotel|artwork|information|picnic_site)$"];nwr[historic~"^(memorial|monument|cannon|wayside_cross|wayside_shrine|ship)$"];nwr[leisure~"^(park|garden|playground|pitch|picnic_table|fitness_station|dog_park|outdoor_seating|swimming_pool|miniature_golf)$"];nwr[playground];nwr[man_made~"^(flagpole|mast|planter|cross|obelisk)$"];nwr[advertising];relation[type=multipolygon][highway];relation[type=multipolygon][amenity=parking];relation[type=multipolygon][landuse=grass];);out geom;`;
  /** Assemble les morceaux d'un multipolygone en contours fermés. */
  const raccorder = (morceaux) => {
    const meme = (a, b) => a.lat === b.lat && a.lon === b.lon, reste = morceaux.filter((m) => m.length > 1).map((m) => [...m]), finis = [];
    while (reste.length) {
      const c = reste.pop();
      for (let suite = true; suite && !meme(c[0], c[c.length - 1]);) {
        const bout = c[c.length - 1], i = reste.findIndex((m) => meme(m[0], bout) || meme(m[m.length - 1], bout));
        if ((suite = i >= 0)) { const m = reste.splice(i, 1)[0]; c.push(...(meme(m[0], bout) ? m : m.reverse()).slice(1)); }
      }
      if (c.length > 3) finis.push(c);
    }
    return finis;
  };
  /** Objets allégés : identifiant, étiquettes utiles, points en millionièmes de degré depuis le coin du carreau. */
  const alleger = (elements, lon, lat) => {
    const T = { v: VERSION, n: [], l: [], s: [] }, plat = (g) => g.flatMap((p) => (p ? [Math.round((p.lon - lon) * 1e6), Math.round((p.lat - lat) * 1e6)] : []));
    for (const e of elements) {
      const t = Object.fromEntries(Object.entries(e.tags || {}).filter(([k]) => ETIQUETTES.test(k)).map(([k, v]) => [k, String(v).slice(0, 80)]));
      if (e.type === 'node') T.n.push({ id: e.id, t, p: plat([e]) });
      else if (e.type === 'way' && e.geometry) {
        const g = e.geometry.filter(Boolean), a = g[0], b = g[g.length - 1];
        if (g.length < 2) continue;
        if (g.length > 3 && a.lat === b.lat && a.lon === b.lon && !t.barrier && (t.area === 'yes' || !t.highway)) T.s.push({ id: e.id, t, r: [plat(g)] }); else T.l.push({ id: e.id, t, p: plat(g) });
      } else if (e.type === 'relation' && e.members) {
        const role = (r) => raccorder(e.members.filter((m) => m.type === 'way' && (m.role || 'outer') === r).map((m) => (m.geometry || []).filter(Boolean))), dehors = role('outer');
        if (dehors.length) T.s.push({ id: e.id, t, r: [...dehors, ...role('inner')].map(plat) });
      }
    }
    return T;
  };
  const interroger = async (cle) => {
    if (Date.now() < pauseJusqua) throw new Error('Overpass : pause en cours');
    const [i, j] = cle.split('_').map(Number), lon = i * PLON, lat = j * PLAT;
    let r;
    try { r = await fetch(OVERPASS[machine % 2], { method: 'POST', body: new URLSearchParams({ data: requeteDe([lat, lon, lat + PLAT, lon + PLON]) }), signal: AbortSignal.timeout(45000) }); } catch (e) { machine++; pauseJusqua = Date.now() + 60000; throw e; }
    const texte = r.ok ? await r.text() : '', lu = texte[0] === '{' ? JSON.parse(texte) : null;
    if (!lu?.elements || lu.remark) { machine++; pauseJusqua = Date.now() + (r.status === 403 || r.status === 406 ? 864e5 : 60000); throw new Error(`Overpass : ${lu?.remark || r.status}`); }
    const T = alleger(lu.elements, lon, lat);
    fetch(`/api/voirie/tuiles/${cle}`, { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(T) }).catch(() => null);
    return T;
  };
  const lireTuile = (cle) => {
    if (!memoire.has(cle)) {
      const relire = () => { const p = file.then(() => interroger(cle)); file = p.catch(() => null).then(() => new Promise((r) => setTimeout(r, 400))); return p; };
      const duServeur = () => fetch(`/api/voirie/tuiles/${cle}`, { credentials: 'include' }).then(async (r) => {
        if (!r.ok) throw new Error(`Voirie : ${r.status}`);
        const T = await r.json();
        if (T.absent) return relire();
        if (T.perime || (T.v || 1) < VERSION) relire().catch(() => null); // servi tel quel, rafraîchi pour la prochaine fois
        return T;
      });
      const p = duServeur().then((T) => { const [i, j] = cle.split('_').map(Number); return { ...T, lon: i * PLON, lat: j * PLAT }; });
      memoire.set(cle, p);
      p.catch(() => memoire.delete(cle));
    }
    return memoire.get(cle);
  };

  /** Dunkerque, Malo, Rosendaël, Petite-Synthe, Saint-Pol, Leffrinckoucke : 48 carreaux, du centre vers les bords. */
  const AGGLOMERATION = []; for (let i = 115; i <= 122; i++) for (let j = 5100; j <= 5105; j++) AGGLOMERATION.push([i, j]);
  AGGLOMERATION.sort((a, b) => Math.hypot(a[0] - 118.6, a[1] - 5103.4) - Math.hypot(b[0] - 118.6, b[1] - 5103.4));
  /**
   * Relève d'avance les carreaux de l'agglomération que le serveur n'a pas encore, un par un et sans presser Overpass, pour qu'aucune
   * rue ne s'ouvre incomplète. suivi(fait, total) dit où l'on en est ; actif() rend faux pour s'arrêter.
   */
  const completer = async (suivi = () => null, actif = () => true) => {
    const attendre = (ms) => new Promise((r) => setTimeout(r, ms)), r = await fetch('/api/voirie/tuiles', { credentials: 'include' });
    if (!r.ok) return;
    const faits = new Set((await r.json()).cles), total = AGGLOMERATION.length, manquants = AGGLOMERATION.map((c) => c.join('_')).filter((c) => !faits.has(c));
    let rates = 0;
    suivi(total - manquants.length, total);
    while (manquants.length && actif()) {
      // Après plusieurs refus de suite, on espace les essais, sans jamais abandonner : la page peut rester ouverte des heures
      await attendre(Math.max(rates > 5 ? Math.min(600000, 60000 * (rates - 4)) : 2500, Math.min(pauseJusqua - Date.now() + 500, 3600000)));
      if (!actif()) return;
      const cle = manquants.shift(), p = file.then(() => interroger(cle));
      file = p.catch(() => null);
      try { await p; rates = 0; memoire.delete(cle); suivi(total - manquants.length, total); } catch { rates++; manquants.push(cle); }
    }
  };

  /** Relevé brut de la zone L, en mètres depuis le coin nord-ouest de la carte s ; null s'il manque. Un carreau trop lent est laissé de côté. */
  const charger = async (s, L, delai = 60000) => {
    const { W, H, versLambert } = window.LieuxIGN, X0 = s.x - W / 2, Y1 = s.y + H / 2, coins = [[L[0], L[1]], [L[2], L[1]], [L[0], L[3]], [L[2], L[3]]].map(([x, y]) => versDegres(X0 + x, Y1 - y));
    const lon = coins.map((c) => c[0]), lat = coins.map((c) => c[1]), cles = [];
    for (let i = Math.floor(Math.min(...lon) / PLON); i <= Math.floor(Math.max(...lon) / PLON); i++) for (let j = Math.floor(Math.min(...lat) / PLAT); j <= Math.floor(Math.max(...lat) / PLAT); j++) cles.push(`${i}_${j}`);
    const tuiles = (await Promise.all(cles.map((c) => Promise.race([lireTuile(c).catch(() => null), new Promise((r) => setTimeout(r, delai, null))])))).filter(Boolean);
    if (!tuiles.length) return null;
    const vus = new Set(), R = { n: [], l: [], s: [] };
    for (const T of tuiles) {
      const pts = (p) => { const r = []; for (let i = 0; i < p.length; i += 2) { const q = versLambert(T.lat + p[i + 1] / 1e6, T.lon + p[i] / 1e6); r.push([Math.round((q.x - X0) * 100) / 100, Math.round((Y1 - q.y) * 100) / 100]); } return r; };
      const touche = (p) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of p) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); } return c > L[0] - 5 && a < L[2] + 5 && d > L[1] - 5 && b < L[3] + 5; };
      for (const k of ['n', 'l', 's']) for (const o of T[k]) {
        const id = k + o.id;
        if (vus.has(id)) continue;
        const p = k === 's' ? o.r.map(pts) : pts(o.p);
        if (!touche(k === 's' ? p[0] : p)) continue;
        vus.add(id);
        R[k].push({ id: o.id, t: o.t, p });
      }
    }
    return R;
  };

  /** Chaussées de l'IGN rangées par cases, pour retrouver la plus proche d'un point. */
  const index = (rues, largeur) => {
    const C = 25, m = new Map();
    for (const r of rues) for (let i = 1; i < r.p.length; i++) {
      const a = r.p[i - 1], b = r.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.05) continue;
      const e = { r, a, b, l, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w: largeur(r) };
      for (let x = Math.floor((Math.min(a[0], b[0]) - 9) / C); x <= Math.floor((Math.max(a[0], b[0]) + 9) / C); x++) for (let y = Math.floor((Math.min(a[1], b[1]) - 9) / C); y <= Math.floor((Math.max(a[1], b[1]) + 9) / C); y++) { const k = x * 100003 + y; m.has(k) ? m.get(k).push(e) : m.set(k, [e]); }
    }
    const pres = (x, y) => (m.get(Math.floor(x / C) * 100003 + Math.floor(y / C)) || []).map((e) => { const t = Math.max(0, Math.min(e.l, (x - e.a[0]) * e.u[0] + (y - e.a[1]) * e.u[1])), q = [e.a[0] + e.u[0] * t, e.a[1] + e.u[1] * t]; return { e, q, d: Math.hypot(x - q[0], y - q[1]) }; });
    return {
      pres,
      /** Chaussée la plus proche à moins de d mètres, à peu près parallèle à u s'il est donné. */
      proche: (x, y, d, u) => pres(x, y).filter((o) => o.d < d && (!u || Math.abs(o.e.u[0] * u[0] + o.e.u[1] * u[1]) > 0.86)).sort((a, b) => a.d - b.d)[0],
    };
  };
  /** Points tous les e mètres, avec la direction locale. */
  const jalons = (p, e) => { const r = []; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.01) continue; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.max(1, Math.round(l / e)); for (let k = i > 1 ? 1 : 0; k <= n; k++) r.push({ x: a[0] + (u[0] * l * k) / n, y: a[1] + (u[1] * l * k) / n, u }); } return r; };
  const longueur = (p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  const nombre = (v, d) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : d; };
  const REVET = (t) => { const s = t.surface || ''; return /sett|cobble|unhewn/.test(s) ? 'pave' : /paving|paved$|bricks|tiles/.test(s) ? 'dalle' : /concrete/.test(s) ? 'beton' : /gravel|compacted|pebble|unpaved/.test(s) ? 'stabilise' : /ground|dirt|earth|mud/.test(s) ? 'terre' : /grass/.test(s) ? 'herbe' : /sand/.test(s) ? 'sable' : /wood/.test(s) ? 'bois' : /asphalt|chipseal/.test(s) ? 'enrobe' : ''; };

  /**
   * Interprète le relevé R dans la zone L. q : couches de l'IGN (b bâtiments, r routes, e eau). largeur(r) : largeur dessinée d'une chaussée.
   * Tout le résultat est fait de nombres et de textes, pour passer d'un atelier à la page.
   */
  /** Vitrine attendue pour un commerce : mode, bouche, table, service, fleurs, bazar, vide (local fermé), hotel ; '' si ce n'en est pas un. */
  const genreCommerce = (t) => {
    if (t.shop === 'vacant' || t['disused:shop']) return 'vide';
    const s = t.shop, a = t.amenity;
    if (s) return /^(clothes|shoes|jewelry|optician|bag|fashion|fabric|tailor|watches|boutique|leather|perfumery|cosmetics|baby_goods|sports|second_hand|charity)$/.test(s) ? 'mode' : /^(bakery|pastry|butcher|cheese|seafood|greengrocer|convenience|deli|chocolate|confectionery|alcohol|wine|beverages|frozen_food|farm|tea|coffee|supermarket|health_food)$/.test(s) ? 'bouche' : /^(hairdresser|beauty|estate_agent|insurance|travel_agency|laundry|dry_cleaning|funeral_directors|tattoo|massage|copyshop|money_lender|bookmaker|locksmith)$/.test(s) ? 'service' : /^(florist|garden_centre)$/.test(s) ? 'fleurs' : 'bazar';
    if (/^(restaurant|cafe|bar|pub|fast_food|ice_cream)$/.test(a || '')) return 'table';
    if (/^(bank|post_office|cinema|dentist|doctors|veterinary|driving_school)$/.test(a || '')) return 'service';
    if (a === 'pharmacy') return 'pharmacie';
    if (t.tourism === 'hotel') return 'hotel';
    return t.office || t.craft ? 'service' : '';
  };
  /** Centre, longueur, largeur et direction d'un contour allongé. */
  const cadreDe = (p) => { let m = 0, u = [1, 0]; for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) { const l = Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]); if (l > m) { m = l; u = [(p[i][0] - p[j][0]) / l, (p[i][1] - p[j][1]) / l]; } } if (m < 6) return null; const a = p.map((q) => q[0] * u[0] + q[1] * u[1]), b = p.map((q) => -q[0] * u[1] + q[1] * u[0]), s = (Math.min(...a) + Math.max(...a)) / 2, t = (Math.min(...b) + Math.max(...b)) / 2; return { x: s * u[0] - t * u[1], y: s * u[1] + t * u[0], a: Math.atan2(u[1], u[0]), l: m, w: Math.max(...b) - Math.min(...b) }; };
  const preparer = (R, q, L, largeur, s) => {
    // L'IGN décrit parfois les allées d'un parking comme des rues : le parking suffit
    const surfaceP = R.s.filter((o) => /^parking$/.test(o.t.amenity || '') && !/street_side|lane|multi|underground|rooftop/.test(o.t.parking || '')).map((o) => o.p);
    if (surfaceP.length) for (const r of q.r) { const j = jalons(r.p, 4); if (r.l < 7 && j.length && j.filter((e) => surfaceP.some((p) => dedans(e.x, e.y, p))).length > j.length * 0.62) r.parc = 1; }
    const carross = (r) => !r.parc && !r.jardin && ((r.a && r.t !== 'Route empierrée') || /^(Bretelle|Rond|Type)/.test(r.t)), I = index(q.r.filter(carross), largeur), ici = (x, y) => x > L[0] && y > L[1] && x < L[2] && y < L[3];
    const bat = q.b || [], enBat = (x, y) => bat.find((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && dans(x, y, b.p[0]));
    const eau = q.e || [], mouille = (x, y) => eau.some((r) => dedans(x, y, r)), souterrain = (t) => t.tunnel === 'yes' || +t.layer < 0 || t.indoor === 'yes', leve = (t) => t.bridge && t.bridge !== 'no';
    const V = { bandes: [], bus: [], pistes: [], allees: [], places: [], herbe: [], massifs: [], parcs: [], baies: [], zebres: [], arrets: [], feux: [], traits: [], bornes: [], barrieres: [], haies: [], clotures: [], bancs: [], arceaux: [], corbeilles: [], panneaux: [], pas: [], paves: [], com: [], lampes: [], murs: [], statues: [], jeux: [], jardins: [], navires: [] };
    const ROUTE = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|road|busway)(_link)?$/;
    const busSeul = (t) => t.highway === 'busway' || (/^(yes|designated)$/.test(t.bus || t.psv || '') && /^(no|private)$/.test(t.access || t.motor_vehicle || ''));
    const roule = (t) => ROUTE.test(t.highway || '') || busSeul(t);
    const lignes = R.l.filter((o) => o.t.highway && !souterrain(o.t));

    // Carrefours : points communs à trois branches et plus
    const cle = (p) => `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`, branches = new Map(), porteurs = new Map();
    for (const o of lignes) if (roule(o.t)) o.p.forEach((p, i) => { const k = cle(p); branches.set(k, (branches.get(k) || 0) + (i > 0 && i < o.p.length - 1 ? 2 : 1)); porteurs.has(k) ? porteurs.get(k).push([o, i]) : porteurs.set(k, [[o, i]]); });
    /** Vrai si le point tombe sur une autre chaussée que celle que l'on suit. */
    const croise = (x, y, u) => I.pres(x, y).some((o) => o.d < o.e.w / 2 + 0.6 && Math.abs(o.e.u[0] * u[0] + o.e.u[1] * u[1]) < 0.8);

    /** Suit une voie en la recalant sur la chaussée de l'IGN, et la coupe aux carrefours. Rend des morceaux de points { x, y, u, w }. */
    const suivre = (o, couper = true) => {
      const l = [[]];
      for (const j of jalons(o.p, 3)) {
        const c = I.proche(j.x, j.y, 6.5, j.u), s = c && c.e.u[0] * j.u[0] + c.e.u[1] * j.u[1] < 0 ? -1 : 1, e = c ? { x: c.q[0], y: c.q[1], u: [c.e.u[0] * s, c.e.u[1] * s], w: c.e.w, cale: 1 } : { x: j.x, y: j.y, u: j.u, w: Math.max(3.4, nombre(o.t.lanes, busSeul(o.t) && o.t.oneway !== 'yes' ? 2 : 1) * 3.3), cale: 0 };
        if (!ici(j.x, j.y) || (couper && croise(e.x, e.y, e.u))) { if (l[l.length - 1].length) l.push([]); continue; }
        l[l.length - 1].push(e);
      }
      return l.filter((m) => m.length > 2);
    };
    const decaler = (m, d) => m.map((e) => { const k = typeof d === 'function' ? d(e) : d; return [e.x - e.u[1] * k, e.y + e.u[0] * k]; }); // d > 0 : à droite du sens de tracé, l'axe y descendant
    for (const o of lignes) {
      const t = o.t, h = t.highway, sens = t.oneway === 'yes';
      if (leve(t)) continue;
      if (busSeul(t)) { for (const m of suivre(o, false)) V.bus.push({ p: m.map((e) => [e.x, e.y]), l: m[m.length >> 1].cale ? Math.min(m[m.length >> 1].w, sens ? 4.2 : 7.4) : m[m.length >> 1].w, sens: sens ? 1 : 2 }); continue; }
      if (ROUTE.test(h)) {
        const rev = REVET(t);
        if (/pave|dalle|beton/.test(rev) && !leve(t)) for (const m of suivre(o, false)) V.paves.push({ p: m.map((e) => [e.x, e.y]), l: m[m.length >> 1].w, m: rev });
        for (const [s, k] of [['right', 1], ['left', -1]]) {
          const bus = /^(lane|yes)$/.test(cote(t, 'busway', s) || ''), v = cote(t, 'cycleway', s) || '', velo = /^(lane|opposite_lane)$/.test(v), piste = /^(track|opposite_track)$/.test(v), marque = /^(shared_lane|share_busway)$/.test(v);
          if (!bus && !velo && !piste && !marque) continue;
          const retour = k < 0 ? (sens ? (/-1/.test(t['cycleway:left:oneway'] || '') || t['oneway:bicycle'] === 'no') : true) : false;
          for (const m of suivre(o)) {
            const w = m[m.length >> 1].w; let e = 0.3;
            if (velo || piste) { const l = piste ? 1.8 : 1.5; V.bandes.push({ g: 'velo', p: decaler(m, (j) => k * (j.w / 2 - e - l / 2)), l, inv: retour ? 1 : 0, bord: k * (retour ? -1 : 1) }); e += l + 0.15; }
            if (bus && w > 6) V.bandes.push({ g: 'bus', p: decaler(m, (j) => k * (j.w / 2 - e - 1.6)), l: 3.2, inv: k < 0 && !sens ? 1 : 0, bord: k * (k < 0 && !sens ? -1 : 1), velo: v === 'share_busway' ? 1 : 0 });
            else if (marque && !bus) V.bandes.push({ g: 'logo', p: decaler(m, (j) => k * (j.w / 2 - 1.3)), l: 1.5, inv: retour ? 1 : 0 });
          }
        }
        continue;
      }
      if (t.footway === 'crossing' || t.cycleway === 'crossing' || h === 'elevator' || h === 'corridor') continue;
      if (h === 'cycleway' || (h === 'path' && t.bicycle === 'designated')) V.pistes.push({ p: o.p, l: nombre(t['cycleway:width'] || t.width, t.oneway === 'yes' ? 1.8 : t.foot === 'designated' ? 3 : 2.6), sens: t.oneway === 'yes' ? 1 : 2, m: REVET(t) || 'enrobe', pieton: t.foot === 'designated' ? (t.segregated === 'yes' ? 2 : 1) : 0 });
      else if (h === 'steps') V.allees.push({ p: o.p, l: nombre(t.width, 2), m: 'marches' });
      else if (/^(footway|path|pedestrian|track|bridleway)$/.test(h)) { if (leve(t)) continue; const l = longueur(o.p); if (t.footway === 'sidewalk' && jalons(o.p, 6).filter((j) => I.pres(j.x, j.y).some((c) => c.d < c.e.w / 2 + 1)).length * 6 > l * 0.7) continue; V.allees.push({ p: o.p, l: nombre(t.width, h === 'pedestrian' ? 4 : t.footway === 'sidewalk' ? 1.8 : 2), m: REVET(t) || (h === 'path' ? 'stabilise' : 'enrobeClair') }); }
      else if (h === 'service' && t.service !== 'parking_aisle' && !leve(t)) { const m = jalons(o.p, 5); if (m.length && m.filter((j) => I.proche(j.x, j.y, 4, j.u)).length < m.length * 0.6) V.allees.push({ p: o.p, l: nombre(t.width, 3.5), m: REVET(t) || 'macadam' }); }
    }

    // Dans un camping ou un parc, une desserte n'est pas une rue : enrobé clair ou stabilisé, sans bordure
    for (const z of q.zones || []) { const g = z.k === 'Camping' ? 'enrobeClair' : z.k === 'Espace public' && /parc|jardin|square/i.test(z.n || '') ? 'stabilise' : null; if (g && z.p?.[0]) for (const a of V.allees) if (a.m === 'macadam' || a.m === 'enrobe') { const n = a.p.filter((p) => dedans(p[0], p[1], z.p)).length; if (n > a.p.length / 2) { a.m = g; a.l = Math.min(a.l, 3.2); } } }
    // Surfaces : places, pelouses, massifs, stationnements
    const aire = (r) => Math.abs(r.reduce((a, p, i) => { const n = r[(i + 1) % r.length]; return a + p[0] * n[1] - n[0] * p[1]; }, 0) / 2);
    const allees = lignes.filter((o) => o.t.highway === 'service'), parcs = [];
    for (const o of R.s) {
      const t = o.t;
      if (souterrain(t) || t.covered === 'yes') continue;
      if (/^(pedestrian|footway|living_street|service)$/.test(t.highway || '')) V.places.push({ p: o.p, m: REVET(t) || 'dalle' });
      else if (/grass|village_green|recreation_ground/.test(t.landuse || '')) V.herbe.push(o.p);
      else if (t.landuse === 'flowerbed' || /scrub|shrubbery/.test(t.natural || '')) V.massifs.push(o.p);
      else if (/^parking/.test(t.amenity || '') && !/multi-storey|underground|rooftop/.test(t.parking || '')) parcs.push({ p: o.p, t, s: aire(o.p[0]) });
    }
    /** Petites pelouses et massifs où une place de stationnement n'a pas lieu d'être. */
    const verts = [...V.herbe, ...V.massifs], pris = new Map(), CB = 6, caseDe = (x, y) => Math.floor(x / CB) * 100003 + Math.floor(y / CB);
    const chocBaie = (c) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of pris.get(caseDe(c.x + i * CB, c.y + j * CB)) || []) { const dx = c.x - o.x, dy = c.y - o.y; let separe = false; for (const [u, v] of [[c.u, 0], [[-c.u[1], c.u[0]], 0], [o.u, 0], [[-o.u[1], o.u[0]], 0]]) { const r = (b) => (Math.abs(b.u[0] * u[0] + b.u[1] * u[1]) * b.w + Math.abs(-b.u[1] * u[0] + b.u[0] * u[1]) * b.h) / 2; if (Math.abs(dx * u[0] + dy * u[1]) > r(c) + r(o) - 0.12) { separe = true; break; } } if (!separe) return true; } return false; };
    /** Pose une place : centre x, y, largeur w dans le sens u, profondeur h en travers. */
    const baie = (P, x, y, u, w, h, tol, voies) => {
      const n = [-u[1], u[0]], pt = (a, b) => [x + (u[0] * a * w) / 2 + (n[0] * b * h) / 2, y + (u[1] * a * w) / 2 + (n[1] * b * h) / 2], T = 1 - tol;
      if (!ici(x, y)) return false;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const [X, Y] = pt(a * T, b * T); if (!dedans(X, Y, P) || enBat(X, Y) || verts.some((r) => dedans(X, Y, r))) return false; }
      for (const s of voies) for (const [a, b] of [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9], [0, 0]]) { const [X, Y] = pt(a, b), k = Math.max(0, Math.min(s.l, (X - s.a[0]) * s.u[0] + (Y - s.a[1]) * s.u[1])); if (Math.hypot(X - s.a[0] - s.u[0] * k, Y - s.a[1] - s.u[1] * k) < s.d) return false; }
      const c = { x, y, u, w, h };
      if (chocBaie(c)) return false;
      const k = caseDe(x, y); pris.has(k) ? pris.get(k).push(c) : pris.set(k, [c]);
      V.baies.push([Math.round(x * 100) / 100, Math.round(y * 100) / 100, Math.atan2(u[1], u[0]), w, h]);
      return true;
    };
    const seg = (o, d) => o.p.slice(1).map((b, i) => { const a = o.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01; return { a, b, l, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], d }; });
    for (const k of parcs.sort((a, b) => a.s - b.s)) {
      const P = k.p, b = P[0], X = b.map((p) => p[0]), Y = b.map((p) => p[1]), z = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], proche = (o) => o.p.some((p) => p[0] > z[0] - 4 && p[0] < z[2] + 4 && p[1] > z[1] - 4 && p[1] < z[3] + 4);
      V.parcs.push({ p: P, rue: /street_side|lane|half_on|on_kerb/.test(k.t.parking || '') ? 1 : 0 });
      const voies = allees.filter(proche).flatMap((o) => seg(o, 2.55)), pied = lignes.filter((o) => /^(footway|path|cycleway|pedestrian)$/.test(o.t.highway) && proche(o)).flatMap((o) => seg(o, 0.9)), tout = [...voies, ...pied];
      const dedansV = voies.filter((s) => dedans((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, P) || dedans(s.a[0], s.a[1], P) || dedans(s.b[0], s.b[1], P));
      if (dedansV.length) {
        for (const s of dedansV.sort((a, c) => c.l - a.l)) for (const c of [-1, 1]) { const N = Math.floor((s.l + 5) / 2.5); for (let i = 0; i < N; i++) { const v = -2.5 + 2.5 * (i + 0.5) + (s.l + 5 - N * 2.5) / 2, d = c * (2.9 + 2.5); baie(P, s.a[0] + s.u[0] * v - s.u[1] * d, s.a[1] + s.u[1] * v + s.u[0] * d, s.u, 2.5, 5, 0.12, tout); } }
      } else if (k.s > 9) {
        // Sans allée relevée : stationnement le long d'une rue, ou petite cour. Le plus long côté donne le sens
        const c = b.slice(1).map((p, i) => ({ a: b[i], l: Math.hypot(p[0] - b[i][0], p[1] - b[i][1]), p })).sort((a, e) => e.l - a.l)[0], u = [(c.p[0] - c.a[0]) / c.l, (c.p[1] - c.a[1]) / c.l], n = [-u[1], u[0]], a = b.map((p) => p[0] * u[0] + p[1] * u[1]), e = b.map((p) => p[0] * n[0] + p[1] * n[1]);
        const a0 = Math.min(...a), l = Math.max(...a) - a0, e0 = Math.min(...e), g = Math.max(...e) - e0, ep = Math.min(g, k.s / l), au = (s, t) => [u[0] * s + n[0] * t, u[1] * s + n[1] * t];
        const rang = (t, w, h, tol) => { const N = Math.floor((l + 0.3) / w); for (let i = 0; i < N; i++) baie(P, ...au(a0 + (l - N * w) / 2 + w * (i + 0.5), t), u, w, h, tol, tout); };
        if (g < 9 && ep < 3.4) rang(e0 + g / 2, 5.4, Math.min(2.1, ep), 0.3); else if (g < 9) rang(e0 + g / 2, 2.5, Math.min(5, ep), 0.25); else if (l * g < 9000) for (let t = e0 + 2.5, i = 0; t < e0 + g - 2; t += i++ % 2 ? 5 : 11) rang(t, 2.5, 5, 0.08);
      }
      if (k.s > 350 && !/^(private|no|permit)$/.test(k.t.access || '')) { let m = null; for (const p of b) { const c = I.proche(p[0], p[1], 14); if (c && (!m || c.d < m.d)) m = { d: c.d, p, u: c.e.u }; } if (m && ici(...m.p) && !enBat(...m.p)) V.panneaux.push({ k: 'P', x: m.p[0], y: m.p[1], a: Math.atan2(m.u[1], m.u[0]) }); }
    }

    // Passages piétons, avec la largeur de la chaussée de l'IGN
    const noeud = (o) => (porteurs.get(cle(o.p[0])) || [])[0], dir = (w, i) => { const a = w.p[Math.max(0, i - 1)], b = w.p[Math.min(w.p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const chaussee = (x, y, u) => { const c = I.proche(x, y, 7, u); return c ? { x: c.q[0], y: c.q[1], u: c.e.u, w: c.e.w } : null; };
    for (const o of R.n) {
      const t = o.t, [x, y] = o.p[0];
      if (!ici(x, y)) continue;
      if (t.highway === 'crossing') {
        if (t.crossing === 'unmarked' || t.crossing === 'no' || t['crossing:markings'] === 'no') continue;
        const w = noeud(o), u = w && dir(...w), c = chaussee(x, y, u) || (w && { x, y, u, w: 5 });
        if (!c || V.zebres.some((z) => Math.hypot(z.x - c.x, z.y - c.y) < 3.2)) continue;
        V.zebres.push({ x: c.x, y: c.y, a: Math.atan2(c.u[1], c.u[0]), w: c.w, l: 3, feu: /signal/.test(t.crossing || '') ? 1 : 0 });
      } else if (t.highway === 'bus_stop') {
        const c = I.proche(x, y, 12); let X = x, Y = y;
        if (c && c.d < c.e.w / 2 + 0.6) { const n = c.d > 0.3 ? [(x - c.q[0]) / c.d, (y - c.q[1]) / c.d] : [-c.e.u[1], c.e.u[0]]; X = c.q[0] + n[0] * (c.e.w / 2 + 1); Y = c.q[1] + n[1] * (c.e.w / 2 + 1); }
        const v = c ? [c.q[0] - X, c.q[1] - Y] : [0, 1], abri = t.shelter === 'yes' && !(s && window.Edifices?.sousAbri(X + s.x - 320, s.y + 240 - Y));
        if (!enBat(X, Y)) V.arrets.push({ x: X, y: Y, a: Math.atan2(v[0], v[1]), n: (t.name || '').slice(0, 30), abri: abri ? 1 : 0 });
      } else if (t.barrier === 'bollard' || t.barrier === 'block') V.bornes.push([x, y, t.barrier === 'block' ? 1 : 0]);
      else if (/gate/.test(t.barrier || '')) { const w = lignes.find((l) => l.p.some((p) => Math.abs(p[0] - x) + Math.abs(p[1] - y) < 0.15)), i = w ? w.p.findIndex((p) => Math.abs(p[0] - x) + Math.abs(p[1] - y) < 0.15) : 0; if (w) { const u = dir(w, i); V.barrieres.push({ x, y, a: Math.atan2(u[0], u[1]), k: t.barrier }); } }
      else if (t.amenity === 'bench') V.bancs.push([x, y, ((parseFloat(t.direction) || 0) * Math.PI) / 180]);
      else if (t.amenity === 'waste_basket') V.corbeilles.push([x, y]);
      else if (/^bicycle_(parking|rental)$/.test(t.amenity || '')) { const c = I.proche(x, y, 9); let X = x, Y = y; if (c && c.d < c.e.w / 2 + 0.8) { const n = c.d > 0.3 ? [(x - c.q[0]) / c.d, (y - c.q[1]) / c.d] : [-c.e.u[1], c.e.u[0]]; X = c.q[0] + n[0] * (c.e.w / 2 + 1.6); Y = c.q[1] + n[1] * (c.e.w / 2 + 1.6); } if (!enBat(X, Y)) V.arceaux.push([X, Y, c ? Math.atan2(c.e.u[1], c.e.u[0]) : 0, Math.max(2, Math.min(12, Math.round(nombre(t.capacity, 8) / 2)))]); }
    }

    // Feux tricolores : un mât à droite de la voie, tourné vers les voitures qui arrivent, et sa ligne d'arrêt
    const poser = (x, y, f, extra) => { if (!ici(x, y) || enBat(x, y) || mouille(x, y) || V.feux.some((g) => Math.hypot(g.x - x, g.y - y) < (extra.pieton ? 1.2 : 2.2) && Math.cos(g.a - f) > 0.3)) return; V.feux.push({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, a: f, ...extra }); };
    const feu = (x, y, u, sens, voies) => {
      const c = chaussee(x, y, u), w = c ? c.w : 6, X = c ? c.x : x, Y = c ? c.y : y, d = [-u[1], u[0]], e = w / 2 + 0.75, f = Math.atan2(-u[0], -u[1]);
      let q = [X + d[0] * e, Y + d[1] * e];
      if (I.pres(...q).some((o) => o.d < o.e.w / 2 - 0.2)) q = [q[0] - u[0] * 4, q[1] - u[1] * 4];
      poser(q[0], q[1], f, {});
      if (sens && voies > 1) poser(X - d[0] * e, Y - d[1] * e, f, {});
      const z = V.zebres.find((o) => Math.hypot(o.x - X, o.y - Y) < 9 && Math.abs(Math.cos(o.a) * u[0] + Math.sin(o.a) * u[1]) > 0.8), r = z ? (z.x - X) * u[0] + (z.y - Y) * u[1] - z.l / 2 - 1.1 : 0, g = z && r > -6 ? r : 0, a0 = sens ? -w / 2 + 0.3 : 0.1, a1 = w / 2 - 0.3;
      V.traits.push([X + u[0] * g + d[0] * a0, Y + u[1] * g + d[1] * a0, X + u[0] * g + d[0] * a1, Y + u[1] * g + d[1] * a1]);
    };
    for (const o of R.n) if (o.t.highway === 'traffic_signals') {
      const t = o.t, [x, y] = o.p[0], k = cle(o.p[0]), l = porteurs.get(k) || [], S = t['traffic_signals:direction'] || t.direction || '';
      if (!l.length || !ici(x, y)) continue;
      if ((branches.get(k) || 0) > 2) { // le feu est noté au milieu du carrefour : un mât par branche qui y mène
        for (const [w, i] of l) for (const s of [-1, 1]) { const b = w.p[i + s]; if (!b || (w.t.oneway === 'yes' && s > 0)) continue; const d = Math.hypot(x - b[0], y - b[1]) || 1, u = [(x - b[0]) / d, (y - b[1]) / d], r = Math.min(d * 0.8, 9); feu(x - u[0] * r, y - u[1] * r, u, w.t.oneway === 'yes', nombre(w.t.lanes, 1)); }
        continue;
      }
      const [w, i] = l[0], u = dir(w, i), sens = w.t.oneway === 'yes';
      let av = /forward|both/.test(S) || sens, ar = /backward|both/.test(S) && !sens;
      if (!av && !ar) { const bout = (s) => { let d = 0; for (let j = i; w.p[j + s]; j += s) { d += Math.hypot(w.p[j + s][0] - w.p[j][0], w.p[j + s][1] - w.p[j][1]); if ((branches.get(cle(w.p[j + s])) || 0) > 2) return d; } return d + 40; }; if (bout(1) <= bout(-1)) av = true; else ar = true; }
      if (av) feu(x, y, u, sens, nombre(w.t.lanes, 1));
      if (ar) feu(x, y, [-u[0], -u[1]], false, 1);
    }
    for (const z of V.zebres) if (z.feu) for (const s of [-1, 1]) { const u = [Math.cos(z.a), Math.sin(z.a)], n = [-u[1] * s, u[0] * s], e = z.w / 2 + 0.55; poser(z.x + n[0] * e + u[0] * (z.l / 2 + 0.3) * s, z.y + n[1] * e + u[1] * (z.l / 2 + 0.3) * s, Math.atan2(-n[0], -n[1]), { pieton: 1 }); }

    // Commerces, statues, jeux et mobilier des parcs. Un objet dessiné en surface est ramené à son milieu
    const milieu = (p) => { const a = p.map((q) => q[0]), b = p.map((q) => q[1]); return [(Math.min(...a) + Math.max(...a)) / 2, (Math.min(...b) + Math.max(...b)) / 2]; }, n2 = (v) => Math.round(v * 100) / 100;
    for (const o of [...R.n, ...R.s, ...R.l.filter((e) => !e.t.highway && !e.t.barrier)]) {
      const t = o.t, L1 = Array.isArray(o.p[0]?.[0]) ? o.p[0] : o.p, [x, y] = milieu(L1), s = L1.length > 3 ? aire(L1) : 0;
      if (!ici(x, y)) continue;
      const g = genreCommerce(t);
      if (g) { V.com.push({ x: n2(x), y: n2(y), n: (t.name || '').slice(0, 40), g, ...(s > 400 ? { s: Math.round(s) } : {}) }); continue; }
      if (t.highway === 'street_lamp') V.lampes.push([n2(x), n2(y)]);
      else if (t.historic === 'ship') { const m = cadreDe(L1); if (m) V.navires.push({ ...m, n: t.name || '', k: t['ship:type'] || '' }); }
      else if (/^(memorial|monument|cannon|wayside_cross|wayside_shrine)$/.test(t.historic || '') || t.tourism === 'artwork' || t.amenity === 'fountain' || /^(flagpole|cross|obelisk)$/.test(t.man_made || '')) {
        const k = t.historic === 'cannon' ? 'canon' : t.man_made === 'flagpole' ? 'mat' : t.historic === 'wayside_cross' || t.man_made === 'cross' ? 'croix' : t.historic === 'wayside_shrine' ? 'oratoire' : t.fountain === 'wallace' || /wallace/i.test(t.artwork_type || '') ? 'wallace' : t.amenity === 'fountain' ? 'fontaine' : /plaque/.test(t.memorial || '') || /mural|graffiti|painting/.test(t.artwork_type || '') ? '' : t.memorial === 'stele' || /st[èe]le/i.test(t.name || '') ? 'stele' : t.artwork_type === 'bust' ? 'buste' : t.artwork_type === 'statue' || t.memorial === 'statue' || /^Statue/i.test(t.name || '') ? 'statue' : t.memorial === 'war_memorial' ? 'morts' : /sculpture|installation/.test(t.artwork_type || '') || t.tourism === 'artwork' ? 'oeuvre' : 'stele';
        if (k && !enBat(x, y)) V.statues.push({ x: n2(x), y: n2(y), k, n: t.name || '', m: t.material || '', s: Math.round(s) });
      } else if (t.playground || /^(playground|picnic_table|fitness_station|outdoor_seating)$/.test(t.leisure || '') || (t.leisure === 'pitch' && t.sport)) {
        const k = t.playground ? `jeu:${t.playground}` : t.leisure === 'pitch' ? `sport:${t.sport.split(';')[0]}` : t.leisure;
        V.jeux.push({ x: n2(x), y: n2(y), k, ...(s > 6 ? { p: L1.map((q) => [n2(q[0]), n2(q[1])]) } : {}) });
      } else if (t.amenity === 'toilets' && !enBat(x, y)) V.jeux.push({ x: n2(x), y: n2(y), k: 'toilettes' });
      else if (t.amenity === 'shelter' && !enBat(x, y)) V.jeux.push({ x: n2(x), y: n2(y), k: 'abri' });
      else if (/^(drinking_water|post_box|recycling|bbq)$/.test(t.amenity || '') && !enBat(x, y)) V.jeux.push({ x: n2(x), y: n2(y), k: t.amenity });
      else if (/^(column|poster_box|billboard|board)$/.test(t.advertising || '') && !enBat(x, y)) V.jeux.push({ x: n2(x), y: n2(y), k: `pub:${t.advertising}` });
      else if (t.tourism === 'information' && !enBat(x, y)) V.jeux.push({ x: n2(x), y: n2(y), k: 'panneau' });
      if (s > 30 && (/^(park|garden|dog_park)$/.test(t.leisure || '') || /^(allotments|cemetery)$/.test(t.landuse || ''))) V.jardins.push({ k: t.leisure || t.landuse, n: t.name || '', p: L1.map((q) => [n2(q[0]), n2(q[1])]), s: Math.round(s) });
    }
    for (const o of R.l) if (/^(wall|retaining_wall)$/.test(o.t.barrier || '')) V.murs.push({ p: o.p.map((q) => [n2(q[0]), n2(q[1])]), h: Math.min(6, nombre(o.t.height, 0)) || (o.t.barrier === 'wall' ? 0 : 1), m: o.t.material || '' });
    // Portes et portails percés dans ces murs
    for (const o of R.n) if (/^(gate|swing_gate|entrance|door)$/.test(o.t.barrier || '')) { const [x, y] = o.p[0]; for (const w of V.murs) if (w.p.some((q) => Math.abs(q[0] - x) + Math.abs(q[1] - y) < 0.3)) { (w.portes ||= []).push([n2(x), n2(y), Math.min(6, nombre(o.t.width, o.t.motor_vehicle === 'yes' || /yes|private/.test(o.t.access || '') ? 2.6 : 1.1))]); break; } }

    // Haies et clôtures, hors des emprises de bâtiment
    for (const o of R.l) if (o.t.barrier) { const h = nombre(o.t.height, 0); if (o.t.barrier === 'hedge') V.haies.push({ p: o.p, h: h || 1.1 }); else if (/fence|guard_rail/.test(o.t.barrier)) V.clotures.push({ p: o.p, h: h || 1.2 }); }

    // Passages couverts : là où une voie traverse un bâtiment au niveau de la rue
    for (const o of R.l) {
      const t = o.t;
      if (!t.highway || !(t.covered && t.covered !== 'no' || t.tunnel === 'building_passage') || /steps|corridor|elevator/.test(t.highway) || t.indoor === 'yes') continue;
      const dedansB = jalons(o.p, 0.5).filter((j) => { const b = enBat(j.x, j.y); return b && !b.mon; });
      if (dedansB.length < 5) continue;
      const A = dedansB[0], B = dedansB[dedansB.length - 1], l = Math.hypot(B.x - A.x, B.y - A.y);
      if (l < 2 || l > 45 || !ici((A.x + B.x) / 2, (A.y + B.y) / 2)) continue;
      const u = [(B.x - A.x) / l, (B.y - A.y) / l];
      if (dedansB.some((j) => Math.abs((j.x - A.x) * -u[1] + (j.y - A.y) * u[0]) > 1.6)) continue;
      const h = nombre(t.maxheight, 0), pied = /^(footway|path|cycleway|pedestrian)$/.test(t.highway);
      V.pas.push({ n: t.name || '', p: [[A.x - u[0] * 0.9, A.y - u[1] * 0.9], [B.x + u[0] * 0.9, B.y + u[1] * 0.9]], w: nombre(t.width, pied ? 3.4 : 4), h: h || (pied ? 3 : 3.5), est: h ? 0 : 1 });
    }
    return V;
  };

  /** Passages du centre mesurés sur place ou d'après la BD TOPO, en Lambert 93 : nom, deux bouts, largeur, hauteur limite si elle est connue. */
  const PASSAGES = [['Rue Jean Bart', 656272.65, 7104667.2, 656273.35, 7104678.9, 4, 3.4], ['Cour Thévenet', 656284.3, 7104589.7, 656278.4, 7104589.7, 4, 3.4], ['Rue Thévenet, vers la place Jean Bart', 656268.25, 7104557.9, 656267.65, 7104547.8, 4], ['Cours François Bart, côté ouest', 656253.2, 7104815.7, 656241.5, 7104818.1, 4, 2.8], ['Cours François Bart, côté est', 656314.3, 7104810.3, 656299.2, 7104810, 4, 2.8], ['Place du Commandant Dewulf', 656371.45, 7104542, 656372.05, 7104556.6, 3]];
  /** Les mêmes, dans le repère de la carte s. */
  const connus = (s) => { const { W, H } = window.LieuxIGN, X = (x) => x - s.x + W / 2, Y = (y) => s.y + H / 2 - y; return PASSAGES.map(([n, a, b, c, d, w, h]) => ({ n, p: [[X(a), Y(b)], [X(c), Y(d)]], w, h: h || 3.5, est: h ? 0 : 1 })); };

  /** Voirie prête à dessiner pour la zone L de la carte s ; null si le relevé manque ou tarde. */
  const relever = async (s, L, q, largeur, delai = 6000) => {
    try {
      const R = await charger(s, L, delai);
      return R && preparer(R, q, L, largeur, s);
    } catch (e) { console.warn('Voirie', e); return null; }
  };
  return { relever, charger, preparer, jalons, connus, lireTuile, versDegres, completer };
})();
