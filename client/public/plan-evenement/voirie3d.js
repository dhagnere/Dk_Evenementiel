/*
 * Dessin de la voirie relevée par voirie.js : au sol, trottoirs, places, pelouses, pistes, couloirs de bus, passages piétons et
 * places de stationnement ; debout, feux tricolores, arrêts de bus, bornes, haies, bancs, et des voitures garées à la demande.
 * Teintes du béton, de l'enrobé et des trottoirs mesurées sur la photo aérienne de Dunkerque.
 */
window.Voirie3D = (() => {
  const X = THREE, O = Objets, { Kit, m, texture } = O, PI = Math.PI;
  let graine = 5;
  const rnd = () => (graine = (graine * 16807) % 2147483647) / 2147483647;

  // ————— Revêtements : côté du motif en mètres, et son dessin —————
  const dalles = (fond, l, h, v0, dv, teinte) => (g, n, cote) => {
    g.fillStyle = fond; g.fillRect(0, 0, n, n);
    const e = n / cote, w = l * e, t = h * e, nl = Math.round(cote / h), nc = Math.round(cote / l);
    for (let y = 0; y < nl; y++) for (let x = -1; x < nc; x++) { const v = v0 + rnd() * dv; g.fillStyle = `rgb(${v + teinte[0]},${v + teinte[1]},${v + teinte[2]})`; g.fillRect(x * w + (y % 2) * (w / 2) + 1, y * t + 1, w - 2, t - 2); }
  };
  const uni = (c, bruit, points) => (g, n) => {
    g.fillStyle = c; g.fillRect(0, 0, n, n);
    for (let i = 0; i < points; i++) { const v = rnd() < 0.5 ? '0,0,0' : '255,255,255'; g.fillStyle = `rgba(${v},${rnd() * bruit})`; const r = 1 + rnd() * 2.4; g.fillRect(rnd() * n, rnd() * n, r, r); }
  };
  const MOTIFS = {
    trottoir: [4, dalles('#7d7a72', 0.5, 0.5, 146, 14, [3, 1, -5])],
    dalle: [6, dalles('#7f7a70', 1, 0.6, 140, 20, [5, 0, -9])],
    pave: [3, dalles('#4c4943', 0.25, 0.15, 98, 34, [6, 1, -6])],
    beton: [5, uni('#aba89f', 0.1, 5000)],
    enrobe: [5, uni('#6d6f70', 0.13, 7000)],
    enrobeClair: [5, uni('#85847f', 0.12, 7000)],
    stabilise: [5, uni('#a3957a', 0.14, 8000)],
    terre: [5, uni('#7b6a52', 0.16, 8000)],
    sable: [5, uni('#b9a983', 0.1, 7000)],
    bois: [2.4, dalles('#4a3a2b', 2.4, 0.15, 106, 26, [12, -4, -24])],
    massif: [4, (g, n) => { g.fillStyle = '#4a4030'; g.fillRect(0, 0, n, n); for (let i = 0; i < 1500; i++) { const v = rnd(); g.fillStyle = `rgb(${54 + v * 50 | 0},${78 + v * 48 | 0},${34 + v * 26 | 0})`; g.beginPath(); g.ellipse(rnd() * n, rnd() * n, 4 + rnd() * 9, 3 + rnd() * 5, rnd() * 3, 0, 7); g.fill(); } }],
    gazon: [4, (g, n) => { g.fillStyle = '#4d6a2e'; g.fillRect(0, 0, n, n); for (let i = 0; i < 5000; i++) { const v = rnd(); g.fillStyle = `rgba(${70 + v * 46 | 0},${96 + v * 44 | 0},${36 + v * 24 | 0},.55)`; g.fillRect(rnd() * n, rnd() * n, 1.5, 3 + rnd() * 5); } }],
  };
  const faits = {};
  const pose = (c, nom, k, o) => {
    if (nom === 'macadam') return Terrain3D.pose(c, 'macadam', k, o);
    const [cote, f] = MOTIFS[nom] || MOTIFS.enrobe, n = 512;
    if (!faits[nom]) { const t = document.createElement('canvas'); t.width = t.height = n; graine = 11; f(t.getContext('2d'), n, cote); faits[nom] = t; }
    const q = c.createPattern(faits[nom], 'repeat'), e = (cote * k) / n;
    q.setTransform(new DOMMatrix([e, 0, 0, e, -o[0] * k, -o[1] * k]));
    return q;
  };

  /**
   * Pinceau sur un canevas de sol à k pixels par mètre, d'origine o et de w mètres sur d. genre : au lieu des couleurs, la nature du sol
   * attendue par terrain3d.js (rouge enrobé, vert herbe, noir le reste).
   */
  const pinceau = (c, k, o, w, d, genre) => {
    const GENRE = { macadam: '#f00', enrobe: '#f00', enrobeClair: '#f00', gazon: '#0f0', massif: '#0f0' };
    const teinte = (n) => (genre ? GENRE[n] || '#000' : pose(c, n, k, o));
    const vu = (p, e = 6) => { let a = 1e9, b = 1e9, q = -1e9, r = -1e9; for (const s of p) { if (s[0] < a) a = s[0]; if (s[0] > q) q = s[0]; if (s[1] < b) b = s[1]; if (s[1] > r) r = s[1]; } return q > o[0] - e && a < o[0] + w + e && r > o[1] - e && b < o[1] + d + e; };
    const repere = () => c.setTransform(k, 0, 0, k, -o[0] * k, -o[1] * k), neutre = () => c.setTransform(1, 0, 0, 1, 0, 0);
    const chemin = (p) => { repere(); c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); neutre(); };
    return {
      vu,
      surface: (l, nom) => { const v = l.filter((s) => vu(s[0])); if (!v.length) return false; repere(); c.beginPath(); for (const s of v) for (const r of s) { r.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); } neutre(); c.fillStyle = teinte(nom); c.fill('evenodd'); return true; },
      bord: (l, couleur) => { neutre(); c.lineWidth = l * k; c.strokeStyle = couleur; c.setLineDash([]); c.stroke(); },
      trait: (p, l, nom) => { if (!vu(p)) return; chemin(p); c.lineWidth = l * k; c.strokeStyle = nom[0] === '#' || nom[0] === 'r' ? nom : teinte(nom); c.stroke(); },
      tirets: (p, l, couleur, a, b) => { if (!vu(p)) return; chemin(p); c.lineCap = 'butt'; c.lineWidth = Math.max(l * k, 0.6); c.strokeStyle = couleur; c.setLineDash([a * k, b * k]); c.stroke(); c.setLineDash([]); },
      /** Dessine f dans un repère en mètres posé au point x, y et tourné de a. */
      local: (x, y, a, f) => { c.save(); c.setTransform(k * Math.cos(a), k * Math.sin(a), -k * Math.sin(a), k * Math.cos(a), (x - o[0]) * k, (y - o[1]) * k); f(c); c.restore(); },
    };
  };
  const BLANC = '#dcdad3';

  /** Sous les chaussées : trottoirs, places, stationnements, pelouses, cheminements et pistes. rues : chaussées de l'IGN, lg leur largeur. */
  const fond = (V, c, k, o, w, d, genre, rues, lg) => {
    const D = pinceau(c, k, o, w, d, genre); c.save(); c.lineCap = 'butt'; c.lineJoin = 'round';
    for (const r of rues) if (/^Route à/.test(r.t)) D.trait(r.p, lg(r) + 4.2, 'trottoir');
    const parM = new Map(); for (const s of V.places) parM.has(s.m) ? parM.get(s.m).push(s.p) : parM.set(s.m, [s.p]); for (const [n, l] of parM) D.surface(l, n === 'herbe' ? 'gazon' : n);
    if (D.surface(V.parcs.map((q) => q.p), 'macadam') && !genre) D.bord(0.14, '#a5a29a');
    if (D.surface(V.herbe, 'gazon') && !genre) D.bord(0.12, '#8f8c83');
    if (D.surface(V.massifs, 'massif') && !genre) D.bord(0.16, '#9a968c');
    for (const q of V.allees) { if (!genre && q.m !== 'stabilise' && q.m !== 'herbe') D.trait(q.p, q.l + 0.24, '#a8a59c'); D.trait(q.p, q.l, q.m === 'marches' ? 'dalle' : q.m === 'herbe' ? 'gazon' : q.m); if (q.m === 'marches' && !genre) D.tirets(q.p, q.l, 'rgba(40,36,30,.4)', 0.08, 0.3); }
    for (const q of V.pistes) { if (!genre) D.trait(q.p, q.l + 0.3, '#a8a59c'); D.trait(q.p, q.l, q.m); }
    c.restore();
  };

  // Pictogrammes, dessinés en mètres : le haut du signe est vers les x positifs, dans le sens de circulation
  const velo = (c) => {
    c.rotate(PI / 2); c.strokeStyle = BLANC; c.lineWidth = 0.09; c.lineCap = 'round'; c.lineJoin = 'round';
    const L = (...p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke(); };
    c.scale(0.72, 1.15);
    for (const x of [-0.42, 0.42]) { c.beginPath(); c.arc(x, 0.3, 0.3, 0, 7); c.stroke(); }
    L([-0.42, 0.3], [-0.16, -0.2], [0.26, -0.2], [0.02, 0.3], [-0.42, 0.3]); L([0.02, 0.3], [-0.2, -0.36]); L([-0.32, -0.36], [-0.08, -0.36]); L([0.42, 0.3], [0.22, -0.42], [0.4, -0.46]);
  };
  const lettrage = (t) => (c) => { c.rotate(PI / 2); c.scale(1, 2.4); c.fillStyle = BLANC; c.font = '700 1.05px "Barlow Condensed","Arial Narrow",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 0); };
  /** Répète un signe le long d'une bande, tous les e mètres. */
  const semer = (D, p, e, inv, f, k, mini = 3) => { if (k < mini) return; let s = e * 0.45; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (s < l) { const x = a[0] + ((b[0] - a[0]) * s) / l, y = a[1] + ((b[1] - a[1]) * s) / l; if (D.vu([[x, y]])) D.local(x, y, Math.atan2(b[1] - a[1], b[0] - a[0]) + (inv ? PI : 0), f); s += e; } s -= l; } };
  const cote = (p, d) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - ((b[1] - a[1]) / l) * d, q[1] + ((b[0] - a[0]) / l) * d]; });

  /** Sur les chaussées : pavés, voies de bus en béton, bandes, marquages, passages piétons, places de stationnement. */
  const dessus = (V, c, k, o, w, d, genre) => {
    const D = pinceau(c, k, o, w, d, genre); c.save(); c.lineCap = 'butt'; c.lineJoin = 'round';
    for (const q of V.paves) D.trait(q.p, q.l, q.m === 'dalle' ? 'dalle' : q.m);
    for (const q of V.bus) { if (!genre) D.trait(q.p, q.l + 0.4, '#8f8c84'); D.trait(q.p, q.l, 'beton'); if (!genre) D.tirets(q.p, q.l, 'rgba(70,66,58,.5)', 0.05, 4.95); }
    D.surface(V.parcs.filter((q) => q.rue).map((q) => q.p), 'macadam'); // le long des rues, la place mord sur la chaussée dessinée
    if (genre) { c.restore(); return; }
    for (const q of V.bus) {
      if (q.sens === 2) D.tirets(q.p, 0.12, BLANC, 1.5, 5);
      if (q.sens === 1) semer(D, q.p, 38, 0, lettrage('BUS'), k); else if (q.l > 5) { semer(D, cote(q.p, q.l / 4), 42, 0, lettrage('BUS'), k); semer(D, cote(q.p, -q.l / 4), 42, 1, lettrage('BUS'), k); }
    }
    for (const q of V.bandes) {
      const large = q.g === 'bus';
      if (q.g !== 'logo') { const b = cote(q.p, -Math.sign(q.bord || 1) * (q.inv ? -1 : 1) * (q.l / 2)); if (large) D.tirets(b, 0.3, BLANC, 3, 1.33); else D.tirets(b, 0.15, BLANC, 3, 3); }
      if (large) semer(D, q.p, 34, q.inv, lettrage('BUS'), k);
      if (!large || q.velo) semer(D, q.p, large ? 34 : 26, q.inv, velo, k, 5);
    }
    for (const q of V.pistes) { if (q.sens === 2 && q.l > 2.2 && !q.pieton) D.tirets(q.p, 0.08, BLANC, 0.5, 1.33); if (q.pieton === 2) D.tirets(q.p, 0.1, BLANC, 400, 1); semer(D, q.sens === 2 ? cote(q.p, q.l / 4) : q.p, 30, 0, velo, k, 5); if (q.sens === 2) semer(D, cote(q.p, -q.l / 4), 34, 1, velo, k, 5); }
    // Places : côtés pleins, entrée et fond en tirets courts
    if (k > 1.6) { c.lineWidth = Math.max(0.1, 0.5 / k); for (const [x, y, a, l, h] of V.baies) if (D.vu([[x, y]])) D.local(x, y, a, (g) => { g.strokeStyle = BLANC; g.lineWidth = Math.max(0.1, 0.55 / k); g.beginPath(); for (const s of [-1, 1]) { g.moveTo((s * l) / 2, -h / 2); g.lineTo((s * l) / 2, h / 2); } g.stroke(); g.setLineDash([0.5, 0.45]); g.beginPath(); for (const s of [-1, 1]) { g.moveTo(-l / 2, (s * h) / 2); g.lineTo(l / 2, (s * h) / 2); } g.stroke(); g.setLineDash([]); }); }
    for (const z of V.zebres) if (D.vu([[z.x, z.y]], 9)) {
      D.local(z.x, z.y, z.a, (g) => { const n = Math.max(3, Math.round((z.w - 0.6) / 1.05)), p = (z.w - 0.6) / n; g.fillStyle = BLANC; for (let i = 0; i < n; i++) g.fillRect(-z.l / 2, -z.w / 2 + 0.3 + p * (i + 0.25), z.l, p * 0.5); });
    }
    for (const t of V.traits) if (D.vu([[t[0], t[1]]])) { D.trait([[t[0], t[1]], [t[2], t[3]]], 0.32, BLANC); }
    c.restore();
  };

  // ————— Mobilier —————
  const vif = {};
  const lampe = (c) => (vif[c] ||= Object.assign(new X.MeshBasicMaterial({ color: new X.Color(c).convertSRGBToLinear(), toneMapped: false }), { name: 'feu' }));
  const gris = () => m('#4a5054', { roughness: 0.5, metalness: 0.45 }), noir = () => m('#17191b', { roughness: 0.6 });
  const feuTricolore = (k, x, z, a, pieton, rouge) => {
    const u = [Math.sin(a), Math.cos(a)], n = [Math.cos(a), -Math.sin(a)], at = (d, e = 0) => [x + u[0] * d + n[0] * e, z + u[1] * d + n[1] * e];
    const rond = (r, y, d, mat) => { const [p, q] = at(d); k.add(new X.CircleGeometry(r, 14), mat, p, y, q, 0, a); };
    if (pieton) {
      k.cyl(0.05, 2.5, gris(), x, 1.25, z, 'y', 0.05, 7); const [p, q] = at(0.1); k.box(0.24, 0.52, 0.18, noir(), p, 2.25, q, a);
      rond(0.085, 2.37, 0.2, rouge ? lampe('#3a1512') : lampe('#e5332a')); rond(0.085, 2.13, 0.2, rouge ? lampe('#2fc46b') : lampe('#12301d')); return;
    }
    k.cyl(0.07, 3.5, gris(), x, 1.75, z, 'y', 0.06, 8); k.cyl(0.14, 0.18, gris(), x, 0.09, z, 'y', 0.1, 8);
    { const [p, q] = at(0.1); k.box(0.52, 1.14, 0.03, m('#e9e9e6', { roughness: 0.6 }), p, 2.95, q, a); k.box(0.46, 1.08, 0.035, noir(), ...[at(0.105)[0], 2.95, at(0.105)[1]], a); }
    { const [p, q] = at(0.2); k.box(0.3, 0.94, 0.2, noir(), p, 2.95, q, a); }
    [['#e5332a', '#3a1512', rouge], ['#4a3710', '#4a3710', false], ['#2fc46b', '#12301d', !rouge]].forEach(([on, off, v], i) => { rond(0.1, 3.25 - i * 0.3, 0.305, lampe(v ? on : off)); const [p, q] = at(0.36); k.box(0.24, 0.02, 0.13, noir(), p, 3.37 - i * 0.3, q, a); });
    { const [p, q] = at(0.12); k.box(0.14, 0.42, 0.12, noir(), p, 1.6, q, a); [['#e5332a', '#3a1512', rouge], ['#4a3710', '#4a3710', false], ['#2fc46b', '#12301d', !rouge]].forEach(([on, off, v], i) => rond(0.038, 1.72 - i * 0.12, 0.185, lampe(v ? on : off))); }
  };
  const arret = (k, x, z, a, n, abri) => {
    const u = [Math.sin(a), Math.cos(a)], t = [Math.cos(a), -Math.sin(a)], at = (d, e) => [x + u[0] * d + t[0] * e, z + u[1] * d + t[1] * e], bleu = m('#1f5fa8', { roughness: 0.5 }), acier = m('#50575c', { roughness: 0.4, metalness: 0.5 });
    { const [p, q] = at(0.25, abri ? 2.5 : 0); k.cyl(0.045, 2.8, acier, p, 1.4, q, 'y', 0.045, 7); k.box(0.62, 0.62, 0.05, bleu, p, 2.55, q, a); for (const s of [1, -1]) k.plane(0.6, 0.3, O.sign('BUS', '#1f5fa8', '#ffffff', 128, 64), p + u[0] * 0.03 * s, 2.62, q + u[1] * 0.03 * s, a + (s < 0 ? PI : 0)); if (n) for (const s of [1, -1]) k.plane(0.6, 0.15, O.sign(n, '#ffffff', '#1b2b3c', 256, 64), p + u[0] * 0.03 * s, 2.36, q + u[1] * 0.03 * s, a + (s < 0 ? PI : 0)); k.box(0.4, 0.6, 0.05, m('#e4e6e6'), p, 1.4, q, a); }
    if (!abri) return;
    const verre = m('#a9c2c8', { transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.2, side: X.DoubleSide });
    for (const [d, e] of [[-1.1, -1.8], [-1.1, 1.8], [-1.1, 0]]) { const [p, q] = at(d, e); k.box(0.07, 2.35, 0.07, acier, p, 1.18, q, a); }
    { const [p, q] = at(-1.1, 0); k.box(3.6, 1.8, 0.02, verre, p, 1.25, q, a); const [r, s] = at(-0.4, 0); k.box(3.9, 0.09, 1.6, acier, r, 2.4, s, a); const [v, w] = at(-0.8, 0.2); k.box(2, 0.06, 0.36, m('#8a6a45', { roughness: 0.8 }), v, 0.5, w, a); for (const e of [-0.6, 1]) { const [i, j] = at(-0.8, e); k.box(0.06, 0.5, 0.3, acier, i, 0.25, j, a); } }
    { const [p, q] = at(-0.4, -1.8); k.box(0.02, 1.8, 1.3, verre, p, 1.25, q, a); }
  };
  const haie = () => texture('haie-voirie', 128, 128, (g) => { graine = 23; g.fillStyle = '#2f4a22'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 700; i++) { const v = rnd(); g.fillStyle = `rgb(${46 + v * 56 | 0},${74 + v * 56 | 0},${30 + v * 26 | 0})`; g.beginPath(); g.ellipse(rnd() * 128, rnd() * 128, 5, 2.6, rnd() * 3, 0, 7); g.fill(); } }, 1);

  /** Mobilier de la zone, en une seule pièce. P place un point du plan sur la scène ; bati et dansZone filtrent les emplacements. */
  const mobilier = (V, P, { alt = () => 0, libre = () => true } = {}) => {
    const k = new Kit(), poteaux = [], y0 = (x, y) => alt(x, y), at = (x, y) => { const q = P(x, y); return [q[0], q[2]]; };
    // Chaque élément est monté à zéro, puis soulevé à la hauteur du sol
    const sur = (x, y, f) => { if (!libre(x, y)) return; const n = k.g.children.length; f(...at(x, y)); const h = y0(x, y); if (h) for (let i = n; i < k.g.children.length; i++) k.g.children[i].position.y += h; };
    for (const f of V.feux) sur(f.x, f.y, (x, z) => { feuTricolore(k, x, z, f.a, f.pieton, Math.abs(Math.sin(f.a)) > 0.707); poteaux.push([x, z, 0.13]); });
    for (const f of V.arrets) sur(f.x, f.y, (x, z) => arret(k, x, z, f.a, f.n, f.abri));
    for (const [x0, y, bloc] of V.bornes) sur(x0, y, (x, z) => { if (bloc) k.box(0.7, 0.6, 0.7, m('#a9a59b', { roughness: 0.9 }), x, 0.3, z); else { k.cyl(0.07, 0.95, noir(), x, 0.475, z, 'y', 0.07, 8); k.cyl(0.075, 0.12, m('#d9d9d4'), x, 0.8, z, 'y', 0.075, 8); } poteaux.push([x, z, bloc ? 0.45 : 0.12]); });
    for (const q of V.barrieres) sur(q.x, q.y, (x, z) => { const u = [Math.cos(q.a), -Math.sin(q.a)], b = (e) => [x + u[0] * e, z + u[1] * e]; if (q.k === 'lift_gate') { const [p, s] = b(-2.3); k.box(0.35, 1.05, 0.3, m('#d8b52b', { roughness: 0.5 }), p, 0.52, s, q.a); poteaux.push([p, s, 0.3]); for (let i = 0; i < 8; i++) { const [r, t] = b(-2 + i * 0.55); k.box(0.55, 0.09, 0.05, m(i % 2 ? '#ffffff' : '#c4201c'), r, 0.95, t, q.a); } } else for (const e of [-1.7, 1.7]) { const [p, s] = b(e); k.cyl(0.06, 1.3, gris(), p, 0.65, s, 'y', 0.06, 7); poteaux.push([p, s, 0.12]); } });
    for (const [x0, y, a] of V.bancs) sur(x0, y, (x, z) => { const b = m('#7d5a38', { roughness: 0.85 }); k.box(1.7, 0.07, 0.42, b, x, 0.46, z, -a); k.box(1.7, 0.36, 0.05, b, x - Math.sin(-a) * 0.2, 0.74, z - Math.cos(-a) * 0.2, -a); for (const e of [-0.65, 0.65]) k.box(0.06, 0.46, 0.4, gris(), x + Math.cos(-a) * e, 0.23, z - Math.sin(-a) * e, -a); });
    for (const [x0, y] of V.corbeilles) sur(x0, y, (x, z) => { k.cyl(0.2, 0.75, gris(), x, 0.5, z, 'y', 0.23, 12); poteaux.push([x, z, 0.24]); });
    for (const [x0, y, a, n] of V.arceaux) sur(x0, y, (x, z) => { for (let i = 0; i < n; i++) { const e = (i - (n - 1) / 2) * 0.8, X0 = x + Math.cos(a) * e, Z0 = z + Math.sin(a) * e, v = [-Math.sin(a) * 0.35, Math.cos(a) * 0.35], T = (s, h) => [X0 + v[0] * s, h, Z0 + v[1] * s]; k.bar(T(-1, 0), T(-1, 0.8), 0.025, m('#a9adb0', { metalness: 0.6, roughness: 0.35 }), 5); k.bar(T(1, 0), T(1, 0.8), 0.025, m('#a9adb0', { metalness: 0.6, roughness: 0.35 }), 5); k.bar(T(-1, 0.8), T(1, 0.8), 0.025, m('#a9adb0', { metalness: 0.6, roughness: 0.35 }), 5); } });
    for (const q of V.panneaux) sur(q.x, q.y, (x, z) => { k.cyl(0.04, 2.9, gris(), x, 1.45, z, 'y', 0.04, 7); for (const s of [0, PI]) k.plane(0.6, 0.6, O.sign('P', '#1450a3', '#ffffff', 128, 128), x + Math.sin(q.a + s) * 0.05, 2.6, z + Math.cos(q.a + s) * 0.05, q.a + s); poteaux.push([x, z, 0.1]); });
    const lineaire = (p, f) => { for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.3) continue; const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; sur(x, y, (X0, Z0) => f(X0, Z0, l, -Math.atan2(b[1] - a[1], b[0] - a[0]))); } };
    const vert = m('#ffffff', { roughness: 1, map: haie() }), rail = m('#6f777b', { roughness: 0.5, metalness: 0.4 });
    for (const h of V.haies) lineaire(h.p, (x, z, l, a) => { const g = new X.BoxGeometry(l + 0.5, h.h, 0.8), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (l / 1.4), u.getY(i) * (h.h / 1.4)); k.add(g, vert, x, h.h / 2, z, 0, a); });
    for (const h of V.clotures) lineaire(h.p, (x, z, l, a) => { for (const y of [0.25, h.h * 0.62, h.h]) k.box(l, 0.05, 0.05, rail, x, y, z, a); const n = Math.max(1, Math.round(l / 2)); for (let i = 0; i <= n; i++) { const e = -l / 2 + (l * i) / n; k.cyl(0.035, h.h, rail, x + Math.cos(a) * e, h.h / 2, z - Math.sin(a) * e, 'y', 0.035, 6); } });
    if (!k.g.children.length) return null;
    const g = O.fusion(k.g);
    g.traverse((n) => { if (n.isMesh && n.material.name === 'feu') n.castShadow = false; });
    return { g, poteaux };
  };

  // ————— Voitures garées —————
  const carrosserie = () => {
    const pr = (pts, l) => { const s = new X.Shape(pts.map((p) => new X.Vector2(...p))), g = new X.ExtrudeGeometry(s, { depth: l - 0.16, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1, bevelOffset: -0.08 }); g.translate(0, 0, -l / 2 + 0.08); return g; };
    const caisse = pr([[-2.05, 0.28], [2.05, 0.28], [2.1, 0.62], [1.95, 0.8], [0.95, 0.95], [-1.95, 0.98], [-2.1, 0.7]], 1.74), toit = pr([[0.25, 1.42], [-1.35, 1.44], [-1.5, 1.36], [0.42, 1.34]], 1.4), vitres = pr([[1.0, 0.93], [0.36, 1.38], [-1.45, 1.4], [-1.95, 0.95]], 1.5);
    const roues = new X.Group(); for (const x of [-1.3, 1.3]) for (const z of [-0.78, 0.78]) { const e = new X.Mesh(new X.CylinderGeometry(0.31, 0.31, 0.2, 12), m('#141516', { roughness: 0.9 })); e.rotation.x = PI / 2; e.position.set(x, 0.31, z); roues.add(e); }
    return { caisse, toit, vitres, roues: O.fusion(roues).children[0].geometry };
  };
  const TEINTES = ['#e8e9ea', '#1c1e21', '#8f9498', '#5a5f64', '#f2f2f0', '#23395b', '#8a1f22', '#3b4046', '#b9bcbe', '#2d5a86', '#c9c3b4'];
  /** Une place sur deux environ est prise, toujours les mêmes. Rend un groupe, éteint au départ. */
  const voitures = (V, P, { alt = () => 0, libre = () => true } = {}) => {
    const l = V.baies.filter(([x, y]) => { const v = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1; return v < 0.58 && libre(x, y); });
    if (!l.length) return null;
    const C = carrosserie(), G = new X.Group(), peinture = new X.MeshStandardMaterial({ roughness: 0.32, metalness: 0.45 }), verre = m('#20282d', { roughness: 0.08, metalness: 0.6 });
    const M = new X.Matrix4(), q = new X.Quaternion(), Y = new X.Vector3(0, 1, 0), t = new X.Color(), blocs = [[C.caisse, peinture, 1], [C.toit, peinture, 1], [C.vitres, verre, 0], [C.roues, m('#141516', { roughness: 0.9 }), 0]].map(([g, mat, c]) => { const e = new X.InstancedMesh(g, mat, l.length); e.castShadow = e.receiveShadow = true; e.frustumCulled = false; e.userData.c = c; G.add(e); return e; });
    l.forEach(([x, y, a, w, h], i) => { const v = Math.abs(Math.sin(x * 3.1 + y * 7.7) * 9973) % 1, s = 0.93 + v * 0.12, [X0, , Z0] = P(x, y), angle = -a + (w > h ? 0 : PI / 2) + (v > 0.5 ? PI : 0) + (v - 0.5) * 0.05; q.setFromAxisAngle(Y, angle); M.compose(new X.Vector3(X0, alt(x, y), Z0), q, new X.Vector3(s, 0.94 + v * 0.14, s)); t.set(TEINTES[Math.floor(v * 997) % TEINTES.length]).convertSRGBToLinear(); for (const e of blocs) { e.setMatrixAt(i, M); if (e.userData.c) e.setColorAt(i, t); } });
    G.userData.voitures = true; G.visible = false;
    return G;
  };
  /**
   * Escaliers relevés par OpenStreetMap. Leur hauteur est celle du sol à chaque bout : autant de marches de 17 cm qu'il en faut, des côtés
   * pleins et une main courante. P place un point à une hauteur comptée depuis le zéro de la scène ; alt donne celle du sol.
   */
  const escaliers = (env, P, { alt, libre = () => true, garde = () => true }) => {
    const F = new Ouvrages3D.Faces(), ton = (c) => { const q = O.lin(c); return [q.r, q.g, q.b]; }, DESSUS = ton('#b7b1a5'), NEZ = ton('#d8d3c7'), CONTRE = ton('#8f897d'), COTE = ton('#a39d91'), MAIN = ton('#6f777b');
    for (const a of env.voi?.allees || []) {
      if (a.m !== 'marches' || a.fait) continue;
      const S = [0]; for (let i = 1; i < a.p.length; i++) S.push(S[i - 1] + Math.hypot(a.p[i][0] - a.p[i - 1][0], a.p[i][1] - a.p[i - 1][1]));
      const L = S[S.length - 1], n0 = a.p.length - 1;
      if (L < 0.8 || L > 60) continue;
      const en = (s) => { let i = 1; while (i < n0 && s > S[i]) i++; const p = a.p[i - 1], q = a.p[i], d = S[i] - S[i - 1] || 1, t = (s - S[i - 1]) / d; return { x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t, u: (q[0] - p[0]) / d, v: (q[1] - p[1]) / d }; };
      const m = en(L / 2); if (!garde(m.x, m.y) || !libre(m.x, m.y)) continue;
      // Un escalier de bois mène souvent d'un muret à la plage : son pied se cherche un peu plus loin que le trait de la carte
      const bout = (s, d) => { const p = en(s); return alt(p.x + p.u * d, p.y + p.v * d); }, zA = bout(0, -1.4), zB = bout(L, 1.4), dz = zB - zA;
      if (Math.abs(dz) < 0.32) continue;
      const n = Math.max(2, Math.min(Math.round(Math.abs(dz) / 0.17), Math.floor(L / 0.24))), e = Math.max(0.9, Math.min(8, a.l || 2)) / 2, monte = dz > 0, bas = Math.min(zA, zB), pas = Math.abs(dz) / n, sommet = (k) => (monte ? en((L * k) / n) : en(L - (L * k) / n)), at = (p, s, y) => P(p.x - p.v * s, p.y + p.u * s, y), profil = [];
      for (let k = 0; k < n; k++) {
        const p = sommet(k), q = sommet(k + 1), y = Math.max(bas + pas * (k + 1), alt((p.x + q.x) / 2, (p.y + q.y) / 2) + 0.03), y0 = k ? profil[k - 1][2] : Math.min(bas, y - pas);
        F.q(at(p, -e, y), at(p, e, y), at(q, e, y), at(q, -e, y), DESSUS); F.q(at(p, -e, y0), at(p, e, y0), at(p, e, y), at(p, -e, y), CONTRE); F.q(at(p, -e, y - 0.035), at(p, e, y - 0.035), at(p, e, y + 0.004), at(p, -e, y + 0.004), NEZ);
        for (const s of [-e, e]) F.q(at(p, s, Math.min(alt(p.x - p.v * s, p.y + p.u * s), y) - 0.15), at(q, s, Math.min(alt(q.x - q.v * s, q.y + q.u * s), y) - 0.15), at(q, s, y), at(p, s, y), COTE);
        profil.push([p, q, y]);
      }
      if (n >= 4) for (const s of [-e + 0.06, e - 0.06]) { profil.forEach(([p, q, y], k) => { const z = k ? profil[k - 1][2] : y - pas; F.barre(at(p, s, z + 0.92), at(q, s, y + 0.92), 0.022, MAIN); if (k % 4 === 0 || k === n - 1) F.barre(at(p, s, z), at(p, s, z + 0.92), 0.02, MAIN); }); }
    }
    return F.mesh(Ouvrages3D.mats().uni);
  };
  return { fond, dessus, mobilier, voitures, escaliers, motif: pose };
})();
