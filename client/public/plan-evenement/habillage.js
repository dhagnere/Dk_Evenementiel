/*
 * Habille le relevé de l'IGN avec ce que d'autres sources savent de chaque lieu : matériau, étages et année des bâtiments (BD TOPO),
 * façades reconnues à l'œil sur des photos de rue (facades-relevees.js), commerces, parcs, statues et navires d'OpenStreetMap (voirie.js).
 * Ne dessine rien : le résultat est fait de nombres et de textes, pour passer de ville-atelier.js à la page. Dessin : facades3d.js, parcs3d.js.
 */
(typeof window === 'undefined' ? self : window).Habillage = (() => {
  const W = 640, H = 480;
  const dans = (x, y, l) => { let k = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < ((l[j][0] - l[i][0]) * (y - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) k = !k; return k; };
  const surSegment = (x, y, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))), q = [a[0] + t * u, a[1] + t * v]; return [Math.hypot(x - q[0], y - q[1]), q]; };
  const surLigne = (x, y, l) => { let m = 1e9, r = null; for (let i = 1; i < l.length; i++) { const [d, q] = surSegment(x, y, l[i - 1], l[i]); if (d < m) { m = d; r = q; } } return [m, r]; };

  // ————— Matériaux et couleurs —————
  /** Codes des fichiers fonciers repris par la BD TOPO, un ou deux chiffres. « 34 », béton et brique, est l'immeuble rouge à cadres de béton de la Reconstruction. */
  const MATIERES = { 1: 'pierre', 2: 'pierre', 3: 'beton', 4: 'brique', 5: 'enduit', 6: 'bois' };
  const matiere = (code) => { if (/4/.test(code || '')) return 'brique'; for (const c of String(code || '')) if (MATIERES[c]) return MATIERES[c]; return ''; };
  const PALETTES = {
    brique: ['#75594c', '#6a4d43', '#7d6454', '#6f5147', '#887261', '#644840', '#7a6151', '#8a5a49', '#94614c', '#7e4a3d', '#9a7a5e', '#a08a6c'],
    enduit: ['#cfc8b9', '#dad4c7', '#c6baa2', '#d2c4a4', '#c2beb4', '#dedad0', '#bfae92', '#d6cdbf', '#c9b8a6', '#cbc3ae'],
    beton: ['#b5b0a5', '#c2bdb1', '#a9a59b', '#bdb5a4'], pierre: ['#c1b390', '#b7a785', '#cabd9f'], bois: ['#7d6148', '#574b44', '#8f7657'],
  };
  /** Briques rouges à orangées du centre reconstruit, relevées place Jean-Bart, rue Clemenceau et boulevard Alexandre III. */
  const RECONSTRUCTION = ['#96573f', '#a5644a', '#8a5040', '#a87055', '#7c4b3c', '#9a6a50', '#8f5c49'];
  /** Façade vue au point X, Y (Lambert 93), à deux mètres près : { teinte, mat, pied, raies, fer } ; undefined ailleurs. */
  const vue = (X, Y) => ((typeof window === 'undefined' ? self : window).FACADES_RELEVEES || []).find((f) => Math.abs(f[0] - X) < 2 && Math.abs(f[1] - Y) < 2)?.[2];

  const cleNom = (n) => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  /**
   * Commerces d'OpenStreetMap complétés par ceux relevés en façade (commerces-releves.js) : couleurs vues sur photo, commerces absents
   * de la carte. Un relevé reprend la place de son homonyme voisin ; à moins de quatre mètres, il remplace un autre nom.
   */
  const releves = (com, s) => {
    const l = [...com], X0 = s.x - W / 2, Y1 = s.y + H / 2;
    for (const [X, Y, n, g, c, t, o] of (typeof window === 'undefined' ? self : window).COMMERCES_RELEVES || []) {
      const x = X - X0, y = Y1 - Y; if (x < -900 || x > W + 900 || y < -900 || y > H + 900) continue;
      const k = cleNom(n), i = !k ? -1 : l.findIndex((o) => !o.ici && cleNom(o.n) === k && Math.hypot(o.x - x, o.y - y) < 40);
      if (i >= 0) { l[i] = { ...l[i], c, ...(t ? { t } : {}), ...(o ? { x, y, ...o } : {}) }; continue; }
      const j = l.findIndex((o) => !o.c && !o.ici && Math.hypot(o.x - x, o.y - y) < 4), e = { x, y, n, g, c, ...(t ? { t } : {}), ...o };
      if (j >= 0) l[j] = e; else l.push(e);
    }
    for (const [X, Y, r, noms] of (typeof window === 'undefined' ? self : window).COMMERCES_RUES || []) {
      if (Math.hypot(X - s.x, Y - s.y) > r + 1400) continue;
      const m = new Map(noms.map((e) => [cleNom(e[0]), e]));
      for (let i = 0; i < l.length; i++) {
        if (l[i].c || Math.hypot(l[i].x + X0 - X, Y1 - l[i].y - Y) > r) continue;
        const k = cleNom(l[i].n), e = m.get(k); if (!e) continue;
        l[i] = { ...l[i], c: e[1].split(' ').map((h) => `#${h}`), ...(e[2] ? { t: `#${e[2]}` } : {}) };
      }
    }
    return l;
  };

  /**
   * Note les murs de chaque bâtiment qui donnent vraiment sur une rue (b.libre, milieux des murs) : de leur milieu, droit devant, on
   * atteint une voie avant tout autre bâtiment. Un commerce d'angle ne tourne que sur ceux-là, jamais dans une cour (facades3d.js).
   */
  const ouvrir = (bats, env) => {
    const C = 24, PORTEE = 26, voies = new Map(), murs = new Map(), poser = (m, x0, y0, x1, y1, o) => { for (let x = Math.floor(x0 / C); x <= Math.floor(x1 / C); x++) for (let y = Math.floor(y0 / C); y <= Math.floor(y1 / C); y++) { const k = x * 100003 + y; m.has(k) ? m.get(k).push(o) : m.set(k, [o]); } };
    const cle = (x, y) => Math.floor(x / C) * 100003 + Math.floor(y / C);
    for (const r of env.r || []) if (r.n || /^(Route|Rond|Bretelle)/.test(r.t || '')) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i]; poser(voies, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), [a, b]); }
    for (const b of bats) poser(murs, b.x0, b.y0, b.x1, b.y1, b);
    const pris = (x, y, b) => (murs.get(cle(x, y)) || []).some((o) => o !== b && x > o.x0 && x < o.x1 && y > o.y0 && y < o.y1 && dans(x, y, o.p[0]));
    /** Distance de la première voie que croise la demi-droite partie de x, y vers u. */
    const voie = (x, y, u) => {
      const vus = new Set(); let m = 1e9;
      for (let t = 0; t <= PORTEE; t += C / 4) for (const e of voies.get(cle(x + u[0] * t, y + u[1] * t)) || []) { if (vus.has(e)) continue; vus.add(e); const [a, b] = e, vx = b[0] - a[0], vy = b[1] - a[1], D = u[0] * vy - u[1] * vx; if (Math.abs(D) < 1e-6) continue; const wx = a[0] - x, wy = a[1] - y, d = (wx * vy - wy * vx) / D, k = (wx * u[1] - wy * u[0]) / D; if (d >= 0 && k >= -0.02 && k <= 1.02) m = Math.min(m, d); }
      return m;
    };
    for (const b of bats) {
      if (b.mon || b.h < 2.6) continue;
      const l = b.p[0], lib = []; let ar = 0; for (let i = 0; i < l.length; i++) { const q = l[(i + 1) % l.length]; ar += l[i][0] * q[1] - q[0] * l[i][1]; }
      for (let i = 0; i < l.length; i++) {
        const p = l[i], q = l[(i + 1) % l.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.45) continue;
        const z = ar > 0 ? 1 : -1, no = [(z * (q[1] - p[1])) / L, (-z * (q[0] - p[0])) / L], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, d = voie(mx, my, no); if (d > PORTEE) continue;
        let clos = pris(mx + no[0] * 0.8, my + no[1] * 0.8, b); for (let t = 2; t < d && !clos; t += 2) clos = pris(mx + no[0] * t, my + no[1] * t, b);
        if (!clos) lib.push([Math.round(mx * 100) / 100, Math.round(my * 100) / 100]);
      }
      if (lib.length > 1) b.libre = lib;
    }
  };

  /**
   * Façade de ville relevée (releves-ville.js) : les commerces connus de la carte que le relevé ne nomme pas prennent les vitrines restées
   * sans enseigne, chacun à sa place le long du mur. Une enseigne relevée n'est jamais remplacée.
   */
  const nommer = (b) => {
    const f = b.digue?.f, rez = String(f?.r || 'c84'); if (!f || f.dir === undefined || f.k || !b.com?.length || !/(^|[ |])c\d/.test(rez)) return;
    const v = b.digue.v, u = [v[1], -v[0]], l = b.p[0], su = (p, w) => p[0] * w[0] + p[1] * w[1], av = Math.max(...l.map((p) => su(p, v))); let a0 = 1e9, a1 = -1e9;
    for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.4 || Math.abs((q[0] - p[0]) * u[0] + (q[1] - p[1]) * u[1]) / L < 0.75 || (su(p, v) + su(q, v)) / 2 < av - 4) continue; a0 = Math.min(a0, su(p, u), su(q, u)); a1 = Math.max(a1, su(p, u), su(q, u)); }
    const large = a1 - a0; if (!(large > 1.5)) return;
    // Vitrines du rez-de-chaussée, en pour cent de la façade
    const T = rez.slice(rez.indexOf('|') + 1).split(' ').map((t) => /^([a-zA-Z_])(\d+)/.exec(t)).filter((m) => m && +m[2]), libre = Math.max(0, 100 - T.reduce((t, m) => t + +m[2], 0)) / (T.length + 1), baies = []; let x = libre;
    for (const m of T) { if (m[1] === 'c') baies.push({ de: x, a: x + +m[2], l: [] }); x += +m[2] + libre; }
    let noms = !f.n ? [] : (Array.isArray(f.n[0]) ? f.n : [f.n]).map((e) => [e[0], e[1], e[2], e[3] ?? 0, e[4] ?? 100]);
    const cles = noms.map((e) => cleNom(e[0])).filter(Boolean);
    for (const c of b.com) {
      const k = cleNom(c.n); if (!k || su(c.m, v) < av - 4.5 || cles.some((o) => o.includes(k) || k.includes(o))) continue;
      const p = ((su(c.s, u) - a0) / large) * 100, loin = (q) => Math.max(0, q.de - p, p - q.a), q = baies.sort((r, t) => loin(r) - loin(t))[0];
      if (q && (loin(q) * large) / 100 < 4) { q.l.push([p, c]); cles.push(k); }
    }
    let neuf = 0;
    for (const q of baies) {
      if (!q.l.length || noms.some((e) => e[0] && Math.min(e[4], q.a) - Math.max(e[3], q.de) > (q.a - q.de) * 0.5)) continue;
      noms = noms.filter((e) => e[0] || Math.min(e[4], q.a) - Math.max(e[3], q.de) <= 0);
      q.l.sort((r, t) => r[0] - t[0]).forEach(([, c], i, t) => { const e = (q.a - q.de) / t.length; noms.push([c.n.toLocaleUpperCase('fr'), c.c?.[1] || '#3c4248', c.c?.[2] || '#f2f2ee', q.de + i * e, q.de + (i + 1) * e]); neuf++; });
    }
    if (neuf) b.digue = { ...b.digue, f: { ...f, n: noms.sort((r, t) => r[3] - t[3]), g: f.g || b.com[0].g } };
  };

  /**
   * Donne à chaque bâtiment ordinaire sa matière (mat), sa teinte, son genre de façade (st) et ses commerces (com), rangés sur le mur
   * qui donne sur la rue. Les bâtiments typés, les lieux connus et la digue de Malo gardent leur propre dessin.
   */
  const vetir = (bats, voi, env, s) => {
    const X0 = s.x - W / 2, Y1 = s.y + H / 2, rues = (env.r || []).filter((r) => r.n && /^Route/.test(r.t)), cases = new Map(), C = 24;
    for (const r of rues) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i]; for (let x = Math.floor((Math.min(a[0], b[0]) - 14) / C); x <= Math.floor((Math.max(a[0], b[0]) + 14) / C); x++) for (let y = Math.floor((Math.min(a[1], b[1]) - 14) / C); y <= Math.floor((Math.max(a[1], b[1]) + 14) / C); y++) { const k = x * 100003 + y; cases.has(k) ? cases.get(k).push([a, b]) : cases.set(k, [[a, b]]); } }
    const rue = (x, y) => { let m = 1e9; for (const [a, b] of cases.get(Math.floor(x / C) * 100003 + Math.floor(y / C)) || []) m = Math.min(m, surSegment(x, y, a, b)[0]); return m; };
    for (const b of bats) {
      if (b.mon || b.digue) continue;
      const X = (b.x0 + b.x1) / 2 + X0, Y = Y1 - (b.y0 + b.y1) / 2, n = Math.abs(Math.round(X * 3.7) + Math.round(Y * 1.9)), a = b.an || 0, v = (n * 0.6180339) % 1;
      let m = matiere(b.mm);
      if (!m) m = a && a < 1945 ? (v < 0.84 ? 'brique' : 'enduit') : a >= 1945 && a < 1963 ? (v < 0.76 ? 'brique' : 'enduit') : a >= 1963 && a < 1985 ? (v < 0.5 ? 'brique' : v < 0.7 ? 'beton' : 'enduit') : a ? (v < 0.42 ? 'brique' : 'enduit') : b.u === 'Annexe' ? (v < 0.5 ? 'brique' : 'enduit') : v < 0.72 ? 'brique' : 'enduit';
      if (/^3/.test(b.mm || '') && a >= 1945 && a < 1966 && v < 0.65) m = 'brique'; // « béton » seul : l'ossature, sous un parement le plus souvent de brique
      const c = vue(X, Y);
      if (c) { b.teinte = c.teinte; m = c.mat; b.vu = { pied: false, raies: false, fer: false, ...c }; } else if (m === 'brique' && !b.g && (!a || a < 1945) && b.h > 5 && v < 0.2) m = 'enduit'; // brique peinte, courante à Malo et Rosendaël
      b.mat = m;
      if (b.g) continue; // seule la matière sert aux bâtiments typés
      if (!b.teinte) { const l = m === 'brique' && a >= 1945 && a < 1966 && b.h > 9 ? RECONSTRUCTION : PALETTES[m]; b.teinte = l[Math.floor(v * 997) % l.length]; }
      const lg = b.lg || 0, l = b.s || 0;
      b.st = b.u === 'Annexe' || l < 24 || b.h < 2.9 ? 'annexe'
        : (b.u === 'Commercial et services' || b.u === 'Industriel') && l > 330 && b.h < 9 ? 'commerce'
        : a >= 1986 && b.h > 6.5 ? 'recent'
        : (b.h > 17 && a >= 1955) || (b.h > 10.5 && a >= 1958 && (lg > 11 || l > 420)) ? 'barre'
        : b.h > 9 && a >= 1945 && a < 1965 ? 'recon'
        : b.h < 6.2 && (!a || a >= 1950) && (!lg || lg < 3) ? 'pavillon' : 'ville';
    }
    ouvrir(bats, env);
    const boutiques = releves(voi?.com || [], s);
    if (!boutiques.length) return bats;
    // Chaque commerce va au mur sur rue le plus proche de son point
    for (const c of boutiques) {
      let meilleur = null;
      for (const b of bats) {
        if (b.mon || c.x < b.x0 - 9 || c.x > b.x1 + 9 || c.y < b.y0 - 9 || c.y > b.y1 + 9 || b.h < (c.ici ? 2.2 : 2.6)) continue;
        const l = b.p[0], interieur = dans(c.x, c.y, l);
        let ar = 0; for (let i = 0; i < l.length; i++) { const q = l[(i + 1) % l.length]; ar += l[i][0] * q[1] - q[0] * l[i][1]; }
        for (let i = 0; i < l.length; i++) {
          const p = l[i], q = l[(i + 1) % l.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (L < 1.9) continue;
          const z = ar > 0 ? 1 : -1, no = [(z * (q[1] - p[1])) / L, (-z * (q[0] - p[0])) / L], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, [d, pr] = surSegment(c.x, c.y, p, q);
          const loin = Math.min(rue(mx + no[0] * 2, my + no[1] * 2), rue(pr[0] + no[0] * 2, pr[1] + no[1] * 2)), devant = bats.some((o) => o !== b && pr[0] + no[0] * 0.8 > o.x0 && pr[0] + no[0] * 0.8 < o.x1 && pr[1] + no[1] * 0.8 > o.y0 && pr[1] + no[1] * 0.8 < o.y1 && dans(pr[0] + no[0] * 0.8, pr[1] + no[1] * 0.8, o.p[0]));
          const cout = (interieur ? d : d + 4 + (d > 9 ? 50 : 0)) + (loin < 13 || c.ici ? 0 : 14) + (devant ? 60 : 0) + (L < 3 ? 2.5 : 0) + (b.digue && no[0] * b.digue.v[0] + no[1] * b.digue.v[1] < 0.8 ? 30 : 0);
          if (!meilleur || cout < meilleur.cout) meilleur = { cout, b, m: [mx, my], s: pr };
        }
      }
      if (c.ici && meilleur?.cout < 40 && meilleur.b.st === 'annexe') meilleur.b.st = 'commerce'; // boutique basse, pas un garage
      if (meilleur && meilleur.cout < 40) (meilleur.b.com ||= []).push({ n: c.n, g: c.g, m: meilleur.m, s: meilleur.s, ...(c.s ? { a: c.s } : {}), ...(c.l ? { l: c.l } : {}), ...(c.r ? { r: c.r } : {}), ...(c.e ? { e: c.e } : {}), ...(c.ici ? { ici: 1 } : {}), ...(c.c ? { c: c.c } : {}), ...(c.t ? { t: c.t } : {}) });
    }
    for (const b of bats) nommer(b);
    return bats;
  };

  // ————— Corrections faites à la main dans la vue 3D —————
  /** Clé « x_y » (centre de l'emprise, Lambert 93) → correction. Gardées par le serveur (/api/facades), lues une fois par page. */
  const corrections = new Map();
  let lues = null;
  const demander = () => fetch('/api/facades', { credentials: 'include', signal: AbortSignal.timeout(12000) }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Façades : ${r.status}`))));
  /** Lit les corrections, avec un second essai ; faute de réponse, etat.manque le dit, pour que la page prévienne au lieu de montrer l'ancien dessin sans un mot. */
  const etat = { manque: false };
  const lireCorrections = () => (lues ??= demander().catch(() => demander())
    .then((j) => { etat.manque = false; for (const f of j.facades) corrections.set(f.cle, f.d); }).catch((e) => { etat.manque = true; lues = null; console.warn(e); }));
  /** Centre d'un bâtiment en Lambert 93, dans la carte s. */
  const centre = (b, s) => [(b.x0 + b.x1) / 2 + s.x - W / 2, s.y + H / 2 - (b.y0 + b.y1) / 2];
  const cleDe = (b, s) => b.cle || centre(b, s).map(Math.round).join('_');
  /** Point de façade le plus proche de x, y : milieu m du mur et place s du commerce. */
  const mur = (b, x, y) => { let r = null; const l = b.p[0]; for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.9) continue; const [d, s] = surSegment(x, y, p, q); if (!r || d < r.d) r = { d, m: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], s }; } return r; };
  /** Applique une correction d à un bâtiment, ou le rend à son dessin d'origine si d est nul. */
  const corriger = (b, d, s, cle) => {
    b.origine ||= { teinte: b.teinte, mat: b.mat, st: b.st, et: b.et, com: b.com, vu: b.vu, digue: b.digue && { ...b.digue } };
    Object.assign(b, b.origine, b.origine.digue ? { digue: { ...b.origine.digue } } : {});
    delete b.cor;
    if (!d) return b;
    b.cle = cle; b.cor = d;
    for (const k of ['teinte', 'mat', 'et']) if (d[k]) b[k] = d[k];
    // Façade de ville relevée : la correction faite à la main passe devant. Un genre ou un décor choisi remplace le relevé ; sinon couleur, matière et étages s'y appliquent
    if (b.digue?.f?.dir !== undefined) {
      const f = b.digue.f, m = /^(?:(\w+):)?(#\w+)$/.exec(f.b) || [];
      if (d.st || ['pied', 'raies', 'fer'].some((k) => d[k] !== undefined)) { delete b.digue; b.st = d.st || (b.h > 9 ? 'recon' : 'ville'); }
      else b.digue = { ...b.digue, f: { ...f, ...(d.teinte || d.mat ? { b: ((d.mat ? d.mat === 'brique' : m[1] === 'brique') ? 'brique:' : '') + (d.teinte || m[2]) } : {}), ...(d.et ? { nv: Math.max(1, d.et - 1) } : {}), ...(d.coms ? { n: undefined } : {}) } };
    }
    if (d.st && !b.g && !b.digue) b.st = d.st;
    if (b.digue && d.digue !== undefined) { b.digue.st = d.digue; delete b.digue.e; delete b.digue.f; }
    const v = {}; for (const k of ['pied', 'raies', 'fer']) if (d[k] !== undefined) v[k] = d[k];
    if (Object.keys(v).length) b.vu = { ...b.vu, ...v };
    if (d.coms) b.com = d.coms.map((c) => { const q = mur(b, c.x - s.x + W / 2, s.y + H / 2 - c.y); const v = b.origine.com?.find((o) => o.n === c.n); return q && { n: c.n, g: c.g, m: q.m, s: q.s, ...(c.a ? { a: c.a } : {}), ...(c.e ? { e: c.e } : {}), ...(v?.l ? { l: v.l } : {}), ...(v?.r ? { r: v.r } : {}), ...(!v || v.ici ? { ici: 1 } : {}), ...(v?.c ? { c: v.c } : {}), ...(v?.t ? { t: v.t } : {}) }; }).filter(Boolean);
    if (d.coms) nommer(b);
    return b;
  };
  /** Applique toutes les corrections connues à une liste de bâtiments de la carte s. */
  const corrigerTous = (bats, s) => {
    if (corrections.size) for (const [cle, d] of corrections) { const [X, Y] = cle.split('_').map(Number), x = X - s.x + W / 2, y = s.y + H / 2 - Y; for (const b of bats) if (!b.mon && Math.abs((b.x0 + b.x1) / 2 - x) < 1.6 && Math.abs((b.y0 + b.y1) / 2 - y) < 1.6) { corriger(b, d, s, cle); break; } }
    return bats;
  };

  // ————— Parcs, jardins et statues —————
  /** Statues déjà modélisées à part, en Lambert 93, et noms de lieux qui ne sont pas des monuments à dresser. */
  const DEJA = [[656238.7, 7104507.5], [656487.7, 7106030.8], [655963.5, 7105245.5]], PAS_STATUE = /kiosque|cath[ée]drale|entrep[ôo]t|^Porte /i;
  const NOMMES = { statue: 'Statue', buste: 'Buste', stele: 'Stèle', morts: 'Monument aux morts', oeuvre: 'Sculpture', fontaine: 'Fontaine', wallace: 'Fontaine', canon: 'Canon', croix: 'Croix', oratoire: 'Oratoire' };
  /** Ajoute aux environs les sols des parcs, les statues, leurs noms et ceux des navires. */
  const jardins = (env, voi, s) => {
    if (!voi?.jardins) return env;
    const X0 = s.x - W / 2, Y1 = s.y + H / 2, sols = (env.sols ||= []), bout = [];
    for (const j of voi.jardins.sort((a, b) => b.s - a.s)) {
      const x = j.p.reduce((a, q) => a + q[0], 0) / j.p.length, y = j.p.reduce((a, q) => a + q[1], 0) / j.p.length;
      if (j.k === 'cemetery') continue;
      if (j.k === 'allotments') bout.push({ m: 'litiere', photo: 0.45, p: j.p });
      else if (!sols.some((o) => o.m === 'pelouse' && dans(x, y, o.p))) bout.push({ m: 'pelouse', photo: 0.3, p: j.p });
    }
    for (const j of voi.jeux) if (j.p && !(env.sport || []).some((t) => dans(j.x, j.y, t.p[0]))) {
      if (j.k === 'playground') bout.push({ m: 'sable', photo: 0.25, p: j.p, dessus: 1 });
      else if (/^sport:(boules|petanque)/.test(j.k)) bout.push({ m: 'galets', photo: 0.35, p: j.p, dessus: 1 });
      else if (/^sport:/.test(j.k)) bout.push({ m: 'macadam', photo: 0.35, p: j.p, dessus: 1 });
    }
    sols.unshift(...bout.filter((o) => !o.dessus)); sols.push(...bout.filter((o) => o.dessus));
    env.pts ||= []; env.noms ||= [];
    for (const t of voi.statues) {
      if (PAS_STATUE.test(t.n) || DEJA.some(([X, Y]) => Math.hypot(X - X0 - t.x, Y1 - Y - t.y) < 14)) continue;
      const memes = env.pts.filter((p) => p.k === 'Monument' && !p.mon && Math.hypot(p.x - t.x, p.y - t.y) < 12);
      env.pts = env.pts.filter((p) => !memes.includes(p));
      // Tournée vers la rue ou l'allée la plus proche
      let d = 45, v = null;
      for (const r of env.r || []) { const [e, q] = surLigne(t.x, t.y, r.p); if (e < d && e > 0.5) { d = e; v = q; } }
      env.pts.push({ k: 'Ouvrage', d: '', n: '', h: 0, x: t.x, y: t.y, ry: v ? Math.atan2(v[0] - t.x, v[1] - t.y) : 0, mon: `osm-${t.k}`, m: t.m, s: t.s, r: Math.round(t.x + X0 + t.y - Y1) });
      if (t.n && !env.noms.some((o) => o.n === t.n || Math.hypot(o.x - t.x, o.y - t.y) < 8)) env.noms.push({ n: t.n, k: NOMMES[t.k] || 'Monument', d: '', i: 5, x: t.x, y: t.y, p: null });
    }
    for (const b of voi.navires) if (b.n && !env.noms.some((o) => o.n === b.n)) env.noms.push({ n: b.n, k: 'Navire du port-musée ou navire historique', d: '', i: 4, x: b.x, y: b.y, p: null });
    return env;
  };
  return { etat, vetir, jardins, matiere, corrections, lireCorrections, corriger, corrigerTous, cleDe };
})();
