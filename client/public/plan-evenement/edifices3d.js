/*
 * Dessin des bâtiments reconnus par edifices.js, et enceintes des sites clos.
 * L'emprise et les hauteurs sont celles de l'IGN ; le détail des façades, des entrées et des clôtures est imaginé.
 */
window.Edifices3D = (() => {
  /** Repli quand la zone d'activité ne donne pas de nom. */
  const ENSEIGNE = { gymnase: 'SALLE DE SPORT', piscine: 'PISCINE', ecole: 'ÉCOLE', pompiers: 'SAPEURS-POMPIERS', sante: '', prison: '' };

  const { dans, aire, proche, cadre } = Edifices;
  const X = THREE, O = Objets, { Kit, m, sign, texture } = O, PI = Math.PI;
  const rgb = (h) => { const c = O.lin(h); return [c.r, c.g, c.b]; };
  const PIERRE = '#d8cbb0', BLANC = '#eceae4', ARDOISE = '#474c54', BRIQUE = '#8f4a37', SOMBRE = '#23282d', GRIS = '#b9b8b2';
  /** Couleur des murs, de près comme de loin. */
  const MURS = { eglise: '#b9a27e', chapelle: '#b7906f', culte: '#e6dfcf', beffroi: '#9a7a5a', tour: '#a5885f', chateau: '#cbb893', gymnase: '#c9ced1', piscine: '#dfe6e8', ecole: '#c98d6a', pompiers: '#d2cdc2', public: '#cbbb9a', service: '#c4b9a4', sante: '#d6d8d4', prison: '#bdb9ae', hangar: '#aab2b7', serre: '#cfe0dc', silo: '#c9ccc9', moulin: '#d8cbb0' };
  const ACCENT = ['#1d5fa0', '#b8321f', '#1f7a5a', '#d08a12', '#5a4a8f'];
  const murDe = (b, k = 1) => (b.cor?.teinte || b.rel?.t ? rgb(b.cor?.teinte || b.rel.t).map((v) => v * k) : MURS[b.g] ? rgb(MURS[b.g]).map((v) => v * k) : null);
  const accent = (b) => b.rel?.po || ACCENT[(b.site ?? Math.round(b.x0 * 3 + b.y0 * 7 + 1e4)) % ACCENT.length];
  /** Sans rapport avec un logement : jamais de rangées de fenêtres au loin. */
  const AVEUGLE = /^(eglise|chapelle|culte|beffroi|tour|gymnase|hangar|serre|silo|moulin|piscine|prison)$/;
  const propre = (b) => b.g && b.g !== 'tribune' && b.g !== 'eglise' && !(b.g === 'tour' && /Tour/.test(b.n || '')) && !(b.g === 'hangar' && b.h > 0 && b.s < 60);

  /** Façade où percer l'entrée : la plus longue de celles qui donnent sur la rue. */
  const entree = (b, RT) => {
    if (b.entree !== undefined) return b.entree;
    const r = b.p[0], n = r.length;
    let s = 0;
    r.forEach((p, i) => { const q = r[(i + 1) % n]; s += p[0] * q[1] - q[0] * p[1]; });
    let best = null, note = 1e9;
    const rues = RT.filter((v) => v.p.length > 1 && !/^(Sentier|Escalier|Chemin|Piste)/.test(v.t || ''));
    r.forEach((p, i) => {
      const q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L < 3.2) return;
      const o = s > 0 ? 1 : -1, no = [((q[1] - p[1]) / L) * o, (-(q[0] - p[0]) / L) * o], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2;
      let d = 90;
      for (const v of rues) { const [e, c] = proche(x, y, v.p); if (e < d && (c[0] - x) * no[0] + (c[1] - y) * no[1] > 0) d = e; }
      // Le portail d'une église s'ouvre au bout de la nef ; ailleurs, au milieu d'un long côté
      const v = /eglise|chapelle/.test(b.g) ? d * 0.4 + (Math.abs(L - Math.min(16, Math.max(7, cadre(r).w))) > 5 ? 18 : 0) : d - Math.min(26, L) * 0.7;
      if (v < note) { note = v; best = { x, y, no, L }; }
    });
    return (b.entree = best);
  };

  /** Couches d'un mur relevé (releves-equipements.js) : [matière, couleur, bas, haut], de bas en haut. */
  const couches = (f) => f.couches || Object.defineProperty(f, 'couches', { value: (() => { let y = 0; return f.m.split('|').map((q) => { const [, k, c, h] = /^(\w+):(\S+)(?: ([\d.]+))?$/.exec(q), y0 = y; y += h ? +h : 99; return [k, c, y0, y]; }); })() }).couches;
  const hasard = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  /** Mur relevé sur photo : couches de matières, fenêtres percées, poteaux et bandeau de toit. */
  const relevee = (b, c) => {
    const { L, at, profil, V, creux, verre, vois, F, Q } = c, f = b.rel, pr = profil(0, L), hm = Math.min(...pr.map((q) => q[1])), ux = 1 / 1.76, cache = vois(L / 2) && vois(L * 0.15) && vois(L * 0.85), SO = rgb(SOMBRE);
    const FA = { brique: F.mur, crepi: F.crep || F.cad, beton: F.crep || F.cad, tole: F.bar }, l = couches(f);
    /** Profil du toit avec un point de plus là où il croise les hauteurs y0 et y1 : le pan s'arrête sur la pente. */
    const coupe = (p, ...Y) => { for (const y of Y) p = p.flatMap((q, i) => { const o = p[i - 1]; return o && (o[1] - y) * (q[1] - y) < 0 ? [[o[0] + ((q[0] - o[0]) * (y - o[1])) / (q[1] - o[1]), y], q] : [q]; }); return p; };
    /** Pan de y0 au toit, ou à y1 s'il s'arrête avant. */
    const pan = (y0, y1, Fa, k, s0 = 0, s1 = L) => { if (y1 <= hm) return Q(s0, s1, y0, y1, 0, Fa, k); const p = coupe(s0 || s1 < L ? profil(s0, s1) : pr, y0, y1); for (let i = 1; i < p.length; i++) { const [a, u] = p[i - 1], [z, v] = p[i], g = Math.min(y1, u), d = Math.min(y1, v); if (Math.max(g, d) > y0 + 0.01) (g <= y0 + 0.01 ? (A, B, C, E, k, t) => Fa.q(A, B, C, A, k, [t[0], t[1], t[2], t[0]]) : (...x) => Fa.q(...x))(at(a, y0), at(z, y0), at(z, Math.max(y0, d)), at(a, Math.max(y0, g)), k, [[a * ux, y0 * ux], [z * ux, y0 * ux], [z * ux, Math.max(y0, d) * ux], [a * ux, Math.max(y0, g) * ux]]); } };
    const hx = Math.max(...pr.map((q) => q[1])), monte = (a, z) => Math.min(...profil(Math.max(0, a), Math.min(L, z)).map((q) => q[1]));
    let plein = l.find((q) => !/vitre|fresque/.test(q[0])) || l[0];
    const jours = (y0, y1) => l.every((q) => q[2] >= y1 - 0.05 || q[3] <= y0 + 0.05 || !/vitre|fresque/.test(q[0]));
    // Fenêtres percées : la place est réservée avant de monter les couches
    const fe = [];
    if (f.f && !cache && L > 2) { const [y, h, w, pas, k] = f.f.split(' '), n = Math.max(1, Math.floor((L + 0.4) / +pas)), e = L / n, W = Math.min(+w, e - 0.5); if (W > 0.4) for (let q = 0; q < 8; q++) { const a = +y + q * (f.et || 99); if (a + +h > hx - 0.25) break; if (jours(a, a + +h)) fe.push([a, a + +h, n, e, W, rgb(k)]); } }
    const porte = b.entree && f.e && Math.hypot(c.mx - b.entree.x, c.my - b.entree.y) < 0.2;
    for (const [k, coul, y0, y1] of l) {
      if (y0 >= Math.max(...pr.map((q) => q[1])) - 0.02) break;
      const h1 = Math.min(y1, 60), ye = Math.min(y1, hm - 0.45), baie = k === 'vitre' && !cache && L > 1.6 && ye - y0 > 0.6;
      if (k === 'fresque' && !cache && y1 < hm) {
        const C = coul.split(',').map(rgb), n = Math.max(2, Math.round(L / 1.1)), g = Math.round(c.mx * 3 + c.my * 7);
        pan(y0, y1, F.cad, C[0]);
        for (let i = 0; i < n; i++) { const a = (L * i) / n, z = Math.min(L, a + (L / n) * (0.7 + hasard(g + i) * 0.9)), u = y0 + (y1 - y0) * hasard(g + i * 3) * 0.5, v = y0 + (y1 - y0) * (0.55 + hasard(g + i * 5) * 0.45), t = C[Math.floor(hasard(g + i * 11) * C.length)]; F.cad.q(at(a, u, 0.02), at(z, y0 + (v - y0) * hasard(g + i * 13) * 0.6, 0.02), at(z - (z - a) * 0.3 * hasard(g + i), v, 0.02), at(a + (z - a) * 0.25, v, 0.02), t); }
        continue;
      }
      if (baie) { const t = rgb(coul), n = Math.max(1, Math.round(L / 1.6)); creux(0.1, L - 0.1, y0, ye, -0.12, t); Q(0, 0.1, y0, ye, 0, F.cad, t); Q(L - 0.1, L, y0, ye, 0, F.cad, t); verre(0.1, L - 0.1, y0, ye, -0.12); for (let i = 1; i < n; i++) { const s = 0.1 + ((L - 0.2) * i) / n; V(s - 0.04, s + 0.04, y0, ye, -0.12, -0.02, t); } if (ye - y0 > 2) for (let y = y0 + 1.5; y < ye - 0.4; y += 1.5) Q(0.1, L - 0.1, y - 0.03, y + 0.03, -0.06, F.cad, t); if (ye < y1) pan(ye, y1, FA[plein[0]] || F.cad, rgb(plein[1])); continue; }
      const q = /vitre|fresque/.test(k) ? plein : [k, coul], t = rgb(q[1]), Fa = FA[q[0]] || F.cad; plein = q;
      // Le mur, percé de ses fenêtres
      const tr = fe.filter((w) => w[0] >= y0 - 0.02 && w[1] <= h1 + 0.02), au = (a, z) => pan(a, z, Fa, t);
      if (tr.length) {
        let y = y0;
        for (const [a, z, n, e, W, ca] of tr) {
          if (a > y) au(y, a);
          for (let i = 0; i < n; i++) { const m0 = i * e + (e - W) / 2, m1 = m0 + W; if (z > hm - 0.25 && monte(m0 - 0.1, m1 + 0.1) < z + 0.25) { pan(a, z, Fa, t, i * e, (i + 1) * e); continue; } if (vois(i * e + e / 2) || (porte && a < 3 && Math.abs(i * e + e / 2 - L / 2) < Math.min(6, L * 0.5) / 2 + W / 2)) { pan(a, z, Fa, t, i * e, (i + 1) * e); continue; } pan(a, z, Fa, t, i * e, m0); pan(a, z, Fa, t, m1, (i + 1) * e); creux(m0, m1, a, z, -0.14, ca); verre(m0, m1, a, z, -0.14); const j = Math.max(1, Math.round(W / 1.1)); for (let u = 0; u <= j; u++) { const s = m0 + ((W - 0.07) * u) / j; Q(s, s + 0.07, a, z, -0.1, F.cad, ca); } Q(m0, m1, z - 0.07, z, -0.1, F.cad, ca); Q(m0, m1, a, a + 0.07, -0.1, F.cad, ca); if (z - a > 2.6) for (let v = a + 1.4; v < z - 0.5; v += 1.4) Q(m0, m1, v, v + 0.07, -0.1, F.cad, ca); }
          y = z;
        }
        if (h1 > y) au(y, h1);
      } else au(y0, h1);
      if (cache || L < 1.2) continue;
      const y2 = Math.min(h1, hm), S = t.map((v) => v * 0.62), H = t.map((v) => Math.min(1, v * 1.16));
      const libre = (a, z) => !tr.some((w) => a < w[1] && z > w[0]);
      if (q[0] === 'lames') for (let y = y0 + 0.4; y < y2 - 0.1; y += 0.4) { if (libre(y, y + 0.05)) Q(0, L, y, y + 0.045, 0.012, F.cad, S); }
      if (q[0] === 'panneau' || q[0] === 'beton') { for (let y = y0 + 1.5; y < y2 - 0.3; y += 1.5) if (libre(y, y + 0.03)) Q(0, L, y, y + 0.03, 0.012, F.cad, S); if (q[0] === 'panneau' && !tr.length) for (let s = 3; s < L - 0.4; s += 3) Q(s, s + 0.03, y0, y2, 0.012, F.cad, S); }
      if (q[0] === 'bois' && !tr.length) for (let s = 0.22; s < L - 0.1; s += 0.44) Q(s, s + 0.05, y0, y2, 0.012, F.cad, S);
      if (q[0] === 'plis') { const n = Math.max(1, Math.round(L / 3)), e = L / n; for (let i = 0; i < n; i++) { const a = i * e; F.cad.q(at(a, y0, 0.03), at(a + e / 2, y0, 0.45), at(a + e / 2, y2, 0.45), at(a, y2, 0.03), H); F.cad.q(at(a + e / 2, y0, 0.45), at(a + e, y0, 0.03), at(a + e, y2, 0.03), at(a + e / 2, y2, 0.45), t.map((v) => v * 0.8)); } }
    }
    if (cache) return true;
    if (f.pt && L > 2) { const [k, pas, w] = f.pt.split(' '), n = Math.max(1, Math.round(L / +pas)), t = rgb(k), W = +w / 2; for (let i = 0; i <= n; i++) { const s = Math.max(W, Math.min(L - W, (L * i) / n)); if (!vois(s) && !(porte && Math.abs(s - L / 2) < 3)) V(s - W, s + W, 0, Math.min(...profil(Math.max(0, s - W), Math.min(L, s + W)).map((q) => q[1])), 0, 0.1, t); } }
    const t = rgb(f.co || '#8d8f8c'); for (let i = 1; i < pr.length; i++) { const [a, u] = pr[i - 1], [z, v] = pr[i]; if (Math.abs(v - u) > (z - a) * 4) continue; F.cad.q(at(a, u - 0.35, 0.14), at(z, v - 0.35, 0.14), at(z, v + 0.06, 0.14), at(a, u + 0.06, 0.14), t); F.cad.q(at(a, u + 0.06, 0.14), at(z, v + 0.06, 0.14), at(z, v + 0.06, -0.1), at(a, u + 0.06, -0.1), t); F.cad.q(at(a, u - 0.35, 0), at(z, v - 0.35, 0), at(z, v - 0.35, 0.14), at(a, u - 0.35, 0.14), SO); }
    return true;
  };

  /** Façade d'un bâtiment typé, un pan de mur à la fois. Rend vrai quand le mur est dessiné. */
  const facade = (b, c) => {
    if (b.rel?.m && !b.cor?.teinte) return relevee(b, c);
    if (!propre(b) && !b.verre) return false;
    const { L, at, profil, V, creux, verre, vois, F, Q } = c, t = murDe(b) || rgb('#cccccc'), BL = rgb(BLANC), PR = rgb(PIERRE), ux = 1 / 1.76;
    const pr = profil(0, L), hm = Math.min(...pr.map((q) => q[1])), porte = b.entree && Math.hypot(c.mx - b.entree.x, c.my - b.entree.y) < 0.2;
    /** Mur plein de y0 à y1 ou, sans y1, jusqu'au toit. */
    const plein = (s0, s1, y0, y1, Fa = F.mur, k = t) => {
      if (y1 !== undefined) return Q(s0, s1, y0, y1, 0, Fa, k);
      const l = profil(s0, s1);
      for (let i = 1; i < l.length; i++) { const [a, u] = l[i - 1], [z, v] = l[i]; if (Math.max(u, v) > y0) Fa.q(at(a, y0), at(z, y0), at(z, Math.max(y0, v)), at(a, Math.max(y0, u)), k, [[a * ux, y0 * ux], [z * ux, y0 * ux], [z * ux, Math.max(y0, v) * ux], [a * ux, Math.max(y0, u) * ux]]); }
    };
    if (!b.verre && vois((L / 2)) && vois(L * 0.15) && vois(L * 0.85)) { plein(0, L, 0); return true; }
    /** Rangée de baies entre y0 et y1 ; ce qui reste du pan est plein. */
    const baies = (y0, y1, pas, w, { b0 = 0.8, h = 1.7, cadre: cd = BL, mur = F.mur, k = t, croix = 2, r = -0.14, sauf } = {}) => {
      const n = Math.max(1, Math.round(L / pas)), l = L / n;
      if (L < w + 0.7 || y1 - y0 < b0 + h + 0.1) return plein(0, L, y0, y1, mur, k);
      Q(0, L, y0, y0 + b0, 0, mur, k);
      Q(0, L, y0 + b0 + h, y1, 0, mur, k);
      for (let i = 0; i < n; i++) {
        const a = i * l, m0 = a + (l - w) / 2, m1 = m0 + w, y = y0 + b0;
        if (vois(a + l / 2) || (sauf && a + l > sauf[0] && a < sauf[1])) { Q(a, a + l, y, y + h, 0, mur, k); continue; }
        Q(a, m0, y, y + h, 0, mur, k); Q(m1, a + l, y, y + h, 0, mur, k);
        creux(m0, m1, y, y + h, r, cd); verre(m0, m1, y, y + h, r);
        for (let q = 0; q <= croix; q++) { const u = m0 + ((w - 0.06) * q) / croix; Q(u, u + 0.06, y, y + h, r + 0.04, F.cad, cd); }
        Q(m0, m1, y + h - 0.06, y + h, r + 0.04, F.cad, cd); Q(m0, m1, y, y + 0.06, r + 0.04, F.cad, cd);
      }
    };
    const corniche = (k = PR, o = 0.28) => { for (let i = 1; i < pr.length; i++) { const [a, u] = pr[i - 1], [z, v] = pr[i]; if (Math.abs(v - u) > (z - a) * 4) continue; F.cad.q(at(a, u - 0.3, o), at(z, v - 0.3, o), at(z, v + 0.05, o), at(a, u + 0.05, o), k); F.cad.q(at(a, u + 0.05, o), at(z, v + 0.05, o), at(z, v + 0.05, -0.15), at(a, u + 0.05, -0.15), k); F.cad.q(at(a, u - 0.3, 0), at(z, v - 0.3, 0), at(z, v - 0.3, o), at(a, u - 0.3, o), k); } };
    const g = b.g;
    if (b.verre) {
      // Bâtiment vitré : trames de verre entre des poteaux clairs, sur un soubassement
      const CL = rgb('#d3d0c7'), y0 = 0.5, y1 = hm - 0.7, haut = 0.6;
      if (L < 2.4 || y1 < 2.5) { plein(0, L, 0, undefined, F.cad, CL); return true; }
      const n = Math.max(1, Math.round(L / 9)), l = L / n;
      Q(0, L, 0, y0, 0, F.cad, rgb('#8f8d86'));
      // Le verre monte jusqu'au toit et en suit la ligne
      for (let i = 1; i < pr.length; i++) { const [a, u] = pr[i - 1], [z, v] = pr[i], g = u - haut, d = v - haut; F.rid.q(at(a, y0, -0.12), at(z, y0, -0.12), at(z, d, -0.12), at(a, g, -0.12), [1, 1, 1], [[a, y0], [z, y0], [z, d], [a, g]]); F.cad.q(at(a, g, 0), at(z, d, 0), at(z, v, 0), at(a, u, 0), CL); }
      for (let i = 0; i <= n; i++) { const s = Math.max(0.28, Math.min(L - 0.28, i * l)); V(s - 0.28, s + 0.28, 0, Math.min(...profil(s - 0.27, s + 0.27).map((q) => q[1])) - haut, -0.12, 0.1, CL); }
      corniche(CL, 0.3);
      return true;
    }
    if (g === 'gymnase' || g === 'hangar' || g === 'piscine') {
      // Soubassement en dur, bardage nervuré, bandeau vitré sous le toit
      const ac = rgb(accent(b)), bas = Math.min(2.6, hm * 0.4), haut = g === 'gymnase' && hm > 5.5 && L > 6;
      if (g === 'piscine' && L > 6 && hm > 3.2) { Q(0, L, 0, 0.4); Q(0, L, 0.4, hm - 0.7, -0.05, F.lit, [0.3, 0.5, 0]); for (let s = 0; s <= L; s += Math.min(2.2, L / 3)) V(Math.max(0, s - 0.05), Math.min(L, s + 0.05), 0.4, hm - 0.7, -0.05, 0.08, BL); plein(0, L, hm - 0.7, undefined, F.cad, BL); corniche(BL); return true; }
      if (g === 'gymnase') { Q(0, L, 0, bas, 0, F.mur, rgb('#cfcac0')); V(0, L, bas - 0.03, bas + 0.22, 0, 0.05, ac); } else Q(0, L, 0, 0.5, 0, F.cad, rgb('#8f8d86'));
      const d0 = g === 'gymnase' ? bas : 0.5;
      if (haut) {
        const y1 = hm - 0.75, y0 = Math.max(bas + 0.9, y1 - 1.7);
        Q(0, L, d0, y0, 0, F.bar, t); plein(0, L, y1, undefined, F.bar, t);
        const n = Math.max(1, Math.round(L / 6)), l = L / n;
        for (let i = 0; i < n; i++) { const a = i * l + 0.35, z = (i + 1) * l - 0.35; Q(i * l, a, y0, y1, 0, F.bar, t); Q(z, (i + 1) * l, y0, y1, 0, F.bar, t); creux(a, z, y0, y1, -0.1, BL); verre(a, z, y0, y1, -0.1); for (let q = 1; q < 5; q++) Q(a + ((z - a) * q) / 5 - 0.03, a + ((z - a) * q) / 5 + 0.03, y0, y1, -0.06, F.cad, BL); }
      } else plein(0, L, d0, undefined, F.bar, t);
      if (g === 'hangar' && L > 9 && hm > 4 && !vois(L / 2) && c.rue) { const n = Math.max(1, Math.min(4, Math.floor(L / 12))); for (let i = 0; i < n; i++) { const s = (L * (i + 0.5)) / n; V(s - 1.9, s + 1.9, 0, 3.8, 0, 0.07, rgb('#7d868c')); for (let y = 0.4; y < 3.7; y += 0.4) Q(s - 1.8, s + 1.8, y, y + 0.05, 0.08, F.cad, rgb('#69727a')); } }
      for (const s of [0.02, L - 0.14]) V(s, s + 0.12, d0, hm, 0, 0.05, ac);
      corniche(ac, 0.12);
      return true;
    }
    if (g === 'chapelle' || g === 'culte') {
      plein(0, L, 0);
      const n = Math.max(1, Math.round(L / 4.2)), l = L / n;
      if (hm > 3.4 && L > 2.4) for (let i = 0; i < n; i++) { const s = (i + 0.5) * l; if (vois(s) || (porte && Math.abs(s - L / 2) < 2.4)) continue; c.pose(s, (k) => { const w = Math.min(1.3, l * 0.4), h = Math.min(4.4, hm * 0.55), y = Math.max(1.3, hm * 0.28); ogive(k, w + 0.36, h + 0.28, y - 0.14, 0.09, m(PIERRE, { roughness: 0.9 })); ogive(k, w, h, y, 0.12, vitrail(), g === 'culte'); k.box(0.07, h * 0.9, 0.06, m(PIERRE), 0, y + h * 0.45, 0.14); k.box(w, 0.07, 0.06, m(PIERRE), 0, y + h * 0.45, 0.14); }); }
      corniche(PR, 0.2);
      return true;
    }
    if (g === 'beffroi' || g === 'tour') {
      plein(0, L, 0);
      if (L > 2.6) for (const f of [0.22, 0.42, 0.62]) if (hm * f > 4) c.pose(L / 2, (k) => { k.box(0.75, 2, 0.1, m(PIERRE), 0, hm * f, 0.02); k.box(0.45, 1.7, 0.1, m(SOMBRE), 0, hm * f, 0.05); });
      for (const f of [0.33, 0.55, 0.76]) V(0, L, hm * f, hm * f + 0.35, 0, 0.18, PR);
      if (L > 3) c.pose(L / 2, (k) => ouies(k, L, hm - 5.6, 4.4));
      corniche(PR, 0.45);
      return true;
    }
    if (g === 'serre') { Q(0, L, 0, 0.5, 0, F.cad, BL); plein(0, L, 0.5, undefined, F.vit, [1, 1, 1]); for (let s = 0; s <= L; s += Math.max(1, L / Math.max(1, Math.round(L / 2)))) V(Math.max(0, s - 0.03), Math.min(L, s + 0.03), 0, hm, 0, 0.05, BL); return true; }
    if (g === 'silo' || g === 'moulin') { plein(0, L, 0, undefined, F.cad); return true; }
    if (g === 'prison') { baies(0, Math.min(hm - 0.2, 3), 6, 0.7, { b0: 1.9, h: 0.7, croix: 3 }); for (let y = 3; y + 3 < hm; y += 3) baies(y, y + 3, 3, 0.9, { b0: 1.2, h: 0.9, croix: 4 }); plein(0, L, Math.max(3, 3 * Math.floor((hm - 0.01) / 3))); corniche(rgb(GRIS)); return true; }

    // Bâtiments publics à étages : soubassement, baies régulières, bandeaux
    const et = g === 'public' || g === 'chateau' ? 4 : 3.3, nf = Math.max(1, Math.floor((hm - 0.3) / et)), hf = Math.min(et * 1.15, (hm - 0.3) / nf), trou = porte ? [L / 2 - 2.4, L / 2 + 2.4] : null, ac = rgb(accent(b));
    for (let f = 0; f < nf; f++) {
      const y = f * hf, z = y + hf, sauf = f ? null : trou;
      if (g === 'pompiers' && !f && (c.rue || porte) && L > 9 && hf > 3) {
        // Remises : grandes portes rouges
        const n = Math.floor((L - 1) / 4.6), l = L / n;
        for (let i = 0; i < n; i++) { const a = i * l + (l - 3.7) / 2, e = a + 3.7, h = Math.min(3.6, hf - 0.4); Q(i * l, a, 0, hf); Q(e, (i + 1) * l, 0, hf); Q(a, e, h, hf); creux(a, e, 0, h, -0.2, BL); Q(a, e, 0, h, -0.2, F.cad, rgb('#c4161c')); for (let q = 1; q < 5; q++) Q(a, e, (h * q) / 5, (h * q) / 5 + 0.05, -0.17, F.cad, rgb('#8f1014')); Q(a + 0.3, e - 0.3, h * 0.62, h * 0.78, -0.16, F.lit, [0.5, 0.6, 0]); }
        continue;
      }
      if (g === 'ecole') { baies(y, z, 3.4, 2.5, { b0: 0.85, h: Math.min(1.75, hf - 1.2), croix: 3, sauf }); if (f) V(0, L, y - 0.09, y + 0.09, 0, 0.07, BL); if (L > 6) V(0.1, 0.55, y, z, 0, 0.05, ac); }
      else if (g === 'sante') { baies(y, z, 3, 2.1, { b0: 0.9, h: Math.min(1.6, hf - 1.2), mur: F.cad, sauf }); V(0, L, y + 0.3, y + 0.62, 0, 0.04, ac); }
      else if (g === 'public' || g === 'chateau') { const h = Math.min(f ? 2.5 : 2.7, hf - 1.1); baies(y, z, 3.1, 1.35, { b0: 0.7, h, r: -0.24, sauf }); const n = Math.max(1, Math.round(L / 3.1)), l = L / n; if (L > 2.1 && hf > 2.6) for (let i = 0; i < n; i++) { const s = (i + 0.5) * l; if (vois(s) || (sauf && s > sauf[0] - 0.7 && s < sauf[1] + 0.7)) continue; V(s - 0.88, s - 0.68, y + 0.6, y + h + 0.75, 0, 0.09, PR); V(s + 0.68, s + 0.88, y + 0.6, y + h + 0.75, 0, 0.09, PR); V(s - 1, s + 1, y + h + 0.72, y + h + 0.95, 0, 0.2, PR); V(s - 0.95, s + 0.95, y + 0.56, y + 0.7, 0, 0.16, PR); } if (f) V(0, L, y - 0.14, y + 0.14, 0, 0.16, PR); }
      else { baies(y, z, 3, 1.5, { b0: 0.9, h: Math.min(1.5, hf - 1.2), sauf }); if (f) V(0, L, y - 0.06, y + 0.06, 0, 0.06, BL); }
    }
    plein(0, L, nf * hf);
    // Pignon ou étage en retrait : des baies là où le mur monte assez haut
    const wp = g === 'ecole' ? 2 : 1.3, hp = Math.min(1.9, hf - 1.2), au = (s) => { let i = 1; while (i < pr.length - 1 && pr[i][0] < s) i++; const [a, u] = pr[i - 1], [z, v] = pr[i]; return u + ((v - u) * (s - a)) / (z - a || 1); };
    if (hp > 0.8) for (let f = nf; f < nf + 12; f++) { const y = f * hf + 0.8, n = Math.max(1, Math.round(L / 3.1)); let mis = 0; for (let i = 0; i < n; i++) { const s = ((i + 0.5) * L) / n; if (s < wp || s > L - wp || Math.min(au(s - wp / 2 - 0.3), au(s + wp / 2 + 0.3)) < y + hp + 0.6 || vois(s)) continue; mis++; V(s - wp / 2 - 0.14, s + wp / 2 + 0.14, y - 0.14, y + hp + 0.14, 0, 0.08, g === 'public' ? PR : BL); Q(s - wp / 2, s + wp / 2, y, y + hp, 0.1, F.lit, [((s * 7.3 + f * 3.1) % 1 + 1) % 1, (s * 3.7) % 1, 0]); V(s - 0.03, s + 0.03, y, y + hp, 0.1, 0.13, BL); } if (!mis) break; }
    corniche(g === 'public' || g === 'chateau' ? PR : BL, g === 'public' ? 0.42 : 0.2);
    return true;
  };

  const vitrail = () => m('#2a3550', { roughness: 0.25, metalness: 0.2, emi: '#ffb65c', emissiveIntensity: 0.6 });
  const ogive = (k, w, h, y, ep, mat, rond) => { const s = new X.Shape(), e = rond ? w / 2 : w * 0.8; s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - e); if (rond) s.absarc(0, h - e, w / 2, 0, PI); else { s.quadraticCurveTo(w / 2, h - w * 0.28, 0, h); s.quadraticCurveTo(-w / 2, h - w * 0.28, -w / 2, h - e); } return k.add(new X.ExtrudeGeometry(s, { depth: ep, bevelEnabled: false, curveSegments: 8 }), mat, 0, y, 0); };
  /** Ouïes de la chambre des cloches : deux baies à lames sur une face de largeur w. */
  const ouies = (k, w, y, h) => { const n = w > 4.5 ? 2 : 1, l = Math.min(1.5, w / (n + 1.6)); for (let i = 0; i < n; i++) { const g = new Kit(); ogive(g, l + 0.4, h + 0.3, -0.15, 0.1, m(PIERRE, { roughness: 0.9 })); ogive(g, l, h, 0, 0.14, m('#1b1a1a')); for (let a = 0.35; a < h - 0.7; a += 0.45) g.box(l, 0.06, 0.24, m('#5a5048'), 0, a, 0.16, 0, 0.6); g.g.position.set((i - (n - 1) / 2) * l * 1.6, y, 0); k.g.add(g.g); } };
  const cadran = (k, r, y, z) => { const t = m('#ffffff', { roughness: 0.5, emi: '#ffe9b8', emissiveIntensity: 1.2, map: texture('cadran', 128, 128, (g) => { g.fillStyle = '#b8902f'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f3ecd8'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.strokeStyle = '#1b1a1a'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; g.lineWidth = i % 3 ? 3 : 7; g.beginPath(); g.moveTo(64 + Math.cos(a) * 45, 64 + Math.sin(a) * 45); g.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54); g.stroke(); } g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(42, 46); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(88, 28); g.stroke(); }, 1) }); k.add(new X.CircleGeometry(r, 24), t, 0, y, z + 0.04); k.add(new X.TorusGeometry(r, r * 0.09, 5, 24), m('#b8902f', { metalness: 0.6, roughness: 0.4 }), 0, y, z + 0.03); };
  const faces = (k, f) => { for (let i = 0; i < 4; i++) { const g = new Kit(); f(g, i); g.g.rotation.y = (i * PI) / 2; k.g.add(g.g); } };
  const fleche = (k, r, h, y, n = 8, c = ARDOISE) => { const o = k.add(new X.ConeGeometry(r, h, n), m(c, { roughness: 0.75 }), 0, y + h / 2, 0); o.rotation.y = PI / n; return o; };
  const girouette = (k, y, croixLatine) => { const or = m('#c9a23a', { metalness: 0.7, roughness: 0.35 }); k.cyl(0.05, 1.8, or, 0, y + 0.8, 0); if (croixLatine) k.box(0.9, 0.09, 0.09, or, 0, y + 1.2, 0); else k.box(0.8, 0.35, 0.05, or, 0.3, y + 1.3, 0); k.add(new X.SphereGeometry(0.18, 10, 8), or, 0, y + 0.1, 0); };

  /** Clocher d'église, clocheton de chapelle ou beffroi qui sort d'un toit. */
  const tour = (k, t, mur, loin) => {
    const c = t.c, pi = m(PIERRE, { roughness: 0.9 }), mu = m(mur, { roughness: 0.92 });
    if (t.g === 'clocheton') { k.box(c, t.hb, c, mu, 0, t.hb / 2, 0); fleche(k, c * 0.85, t.ht - t.hb, t.hb, 4); girouette(k, t.ht - 0.2, true); return; }
    k.box(c, t.hb, c, mu, 0, t.hb / 2, 0);
    const bef = t.g === 'beffroi', hf = t.ht - t.hb;
    for (const f of [0.45, 0.68]) k.box(c + 0.3, 0.3, c + 0.3, pi, 0, t.hb * f, 0);
    k.box(c + 0.7, 0.5, c + 0.7, pi, 0, t.hb - 0.1, 0);
    faces(k, (g) => { const e = new Kit(); ouies(e, c, t.hb - 6, Math.min(4.6, t.hb * 0.3)); e.g.position.z = c / 2; g.g.add(e.g); if (t.hb > 16) cadran(g, Math.min(1.5, c * 0.22), t.hb - 7.8, c / 2 + 0.05); if (!loin) for (const v of [-1, 1]) g.box(0.7, t.hb * 0.62, 0.7, pi, v * (c / 2 - 0.2), t.hb * 0.31, c / 2 - 0.05); });
    if (bef) {
      for (const u of [-1, 1]) for (const v of [-1, 1]) { k.cyl(0.8, 3.6, mu, u * (c / 2), t.hb + 0.6, v * (c / 2), 'y', 0.8, 10); k.add(new X.ConeGeometry(1.05, 2.6, 10), m(ARDOISE), u * (c / 2), t.hb + 3.7, v * (c / 2)); }
      faces(k, (g) => { const n = Math.max(2, Math.floor(c / 1.5)); for (let i = 0; i < n; i++) g.box(0.8, 1, 0.4, mu, -c / 2 + (c * (i + 0.5)) / n, t.hb + 0.6, c / 2 + 0.1); });
      const l = Math.max(1.5, hf * 0.32); k.cyl(c * 0.33, l + 1, mu, 0, t.hb + l / 2, 0, 'y', c * 0.33, 8); k.cyl(c * 0.38, 0.3, pi, 0, t.hb + l + 0.5, 0, 'y', c * 0.38, 8); fleche(k, c * 0.4, Math.max(2, hf - l - 0.6), t.hb + l + 0.6);
    } else if (hf > c * 0.45) {
      fleche(k, c * 0.62, hf, t.hb + 0.15);
      for (const u of [-1, 1]) for (const v of [-1, 1]) { const o = k.add(new X.ConeGeometry(0.5, Math.min(3, hf * 0.4), 4), pi, u * (c / 2 - 0.35), t.hb + Math.min(3, hf * 0.4) / 2 + 0.15, v * (c / 2 - 0.35)); o.rotation.y = PI / 4; }
    } else {
      // Tour plate : parapet ajouré
      faces(k, (g) => { const n = Math.max(3, Math.floor(c / 0.9)); g.box(c + 0.4, 0.2, 0.2, pi, 0, t.hb + 1.1, c / 2 + 0.1); for (let i = 0; i < n; i++) g.box(0.2, 0.9, 0.18, pi, -c / 2 + (c * (i + 0.5)) / n, t.hb + 0.6, c / 2 + 0.1); });
      for (const u of [-1, 1]) for (const v of [-1, 1]) { const o = k.add(new X.ConeGeometry(0.55, 2.8, 4), pi, (u * c) / 2, t.hb + 1.8, (v * c) / 2); o.rotation.y = PI / 4; }
    }
    girouette(k, Math.max(t.ht, t.hb + 1), !bef);
  };

  /** Tribune : gradins ouverts sur le terrain (+z), mur arrière, poteaux et toit en porte-à-faux. l : longueur, d : profondeur, h : hauteur. */
  const tribune = (k, b, l, d, h) => {
    const beton = m('#c3c0b7', { roughness: 0.9 }), acier = m('#59636b', { roughness: 0.5, metalness: 0.5 }), toit = m('#dfe3e4', { roughness: 0.5, side: X.DoubleSide }), siege = m(accent(b), { roughness: 0.5 }), n = Math.max(3, Math.floor((d - 1.6) / 0.85)), h0 = Math.min(1.2, h * 0.15), r = Math.min(0.45, (h * 0.62 - h0) / n), zav = d / 2 - 1.1, hg = h0 + n * r;
    const na = Math.max(1, Math.round(l / 12)); // travées de sièges, un escalier entre chaque
    for (let i = 0; i < n; i++) { const y = h0 + (i + 1) * r, z = zav - (i + 0.5) * 0.85; k.box(l, y, 0.86, beton, 0, y / 2, z); for (let a = 0; a < na; a++) { const x = -l / 2 + (l * (a + 0.5)) / na, w = l / na - 1.4; k.box(w, 0.07, 0.4, siege, x, y + 0.38, z - 0.05); k.box(w, 0.34, 0.05, siege, x, y + 0.56, z - 0.26); } }
    for (let a = 0; a <= na; a++) { const x = Math.max(-l / 2 + 0.6, Math.min(l / 2 - 0.6, -l / 2 + (l * a) / na)); for (let i = 0; i < n; i++) k.box(1.1, r, 0.42, m('#a39e92', { roughness: 0.95 }), x, h0 + (i + 1) * r, zav - (i + 0.5) * 0.85); }
    k.box(l, 0.06, 0.06, acier, 0, h0 + 1.05, zav + 0.1); for (let x = -l / 2 + 0.2; x < l / 2; x += 2) k.box(0.05, 1.1, 0.05, acier, x, h0 + 0.5, zav + 0.1); k.box(l, h0, 0.15, beton, 0, h0 / 2, zav + 0.05);
    const zar = -d / 2 + 0.15; k.box(l, h - 0.5, 0.25, m('#d5d1c6', { roughness: 0.85 }), 0, (h - 0.5) / 2, zar); k.box(l, 0.9, 0.3, siege, 0, h - 1, zar);
    for (const v of [-1, 1]) { k.prof([[zar, 0], [zar, h - 0.6], [zar + d * 0.35, h - 0.6], [zav, hg * 0.55], [zav, 0]], 0.2, m('#d5d1c6', { roughness: 0.85 }), 0.01).rotation.y = -PI / 2; const o = k.g.children[k.g.children.length - 1]; o.position.set((v * (l - 0.2)) / 2, 0, 0); }
    const t = k.box(l + 0.6, 0.18, d + 1.4, toit, 0, h - 0.1, 0.5); t.rotation.x = -0.06; k.box(l + 0.6, 0.55, 0.12, siege, 0, h + 0.15, d / 2 + 1.15);
    const np = Math.max(2, Math.round(l / 6)); for (let i = 0; i <= np; i++) { const x = -l / 2 + 0.3 + ((l - 0.6) * i) / np; k.bar([x, 0, zar + 0.3], [x, h, zar + 0.3], 0.14, acier); k.bar([x, h - 0.5, zar + 0.3], [x, h - 0.15, d / 2 + 1], 0.1, acier); k.bar([x, h * 0.72, zar + 0.3], [x, h - 0.3, d * 0.1], 0.08, acier); }
    if (b.nom) k.plane(Math.min(14, l * 0.6), 0.5, sign(b.nom.toUpperCase(), accent(b), '#fff', 1024, 64), 0, h + 0.15, d / 2 + 1.22);
  };

  const drapeau = (k, x, y, c) => { k.cyl(0.035, 3.4, m('#d9dde0', { metalness: 0.6, roughness: 0.4 }), x, y + 1.5, 0.75, 'y').rotation.x = 0.45; c.forEach((q, i) => k.box(0.42, 0.85, 0.02, m(q), x + 0.24 + i * 0.42, y + 2.45, 1.32)); };
  /** Porche, porte, nom et drapeaux sur la façade d'entrée. Repère : z vers la rue, x le long du mur. */
  const porche = (k, b, haut) => {
    const L = b.entree.L, g = b.g, rel = b.rel?.m && b.rel, n = rel ? rel.e?.[0] || '' : (b.nom || ENSEIGNE[g] || '').toUpperCase();
    const verre = m('#26343d', { roughness: 0.1, metalness: 0.5, emi: '#ffd9a0', emissiveIntensity: 1.2 }), pi = m(PIERRE, { roughness: 0.9 }), bl = m(BLANC, { roughness: 0.6 });
    const enseigne = (y, fond, c, w = Math.min(L * 0.8, 2 + n.length * 0.42), h = 0.62) => n && k.plane(w, h, sign(n, fond, c, Math.min(2048, Math.round((w / h) * 96)), 96), 0, y, 0.2);
    if (g === 'eglise' || g === 'chapelle' || g === 'culte') {
      const w = Math.min(g === 'eglise' ? 3 : 2, L * 0.4), h = Math.min(haut * 0.42, w * 1.9), rond = g === 'culte';
      for (let i = 0; i < 3; i++) ogive(k, w + 1.1 - i * 0.35, h + 0.75 - i * 0.24, 0, 0.5 - i * 0.13 + 0.12 * i * 0.2, i % 2 ? m('#a8957a', { roughness: 0.95 }) : pi, rond);
      ogive(k, w, h, 0, 0.52, m('#5a3a26', { roughness: 0.75 }), rond); k.box(0.05, h * 0.8, 0.06, m('#2d1c12'), 0, h * 0.4, 0.54); k.box(w + 2, 0.16, 1.5, pi, 0, 0.08, 0.7); k.box(w + 1.4, 0.3, 1, pi, 0, 0.15, 0.5);
      if (g === 'eglise' && haut > h + 5) { const r = Math.min(2.1, L * 0.16, (haut - h) * 0.26), y = h + 1.6 + r; k.add(new X.CircleGeometry(r, 28), vitrail(), 0, y, 0.14); k.add(new X.TorusGeometry(r, 0.18, 6, 28), pi, 0, y, 0.14); k.add(new X.TorusGeometry(r * 0.4, 0.08, 5, 20), pi, 0, y, 0.16); for (let i = 0; i < 6; i++) k.box(0.09, r * 2, 0.08, pi, 0, y, 0.16, 0, 0, (i * PI) / 6); }
      return;
    }
    if (g === 'gymnase' || g === 'piscine' || g === 'hangar') { if (g === 'hangar') return; const w = Math.min(6, L * 0.5), c = m(accent(b), { roughness: 0.5 }); k.box(w, 2.5, 0.12, verre, 0, 1.25, 0.06); for (let i = 0; i <= 4; i++) k.box(0.08, 2.5, 0.1, bl, -w / 2 + (w * i) / 4, 1.25, 0.12); k.box(w + 1.2, 0.3, 2.4, c, 0, 2.85, 1.2); for (const v of [-1, 1]) k.cyl(0.08, 2.7, bl, v * (w / 2 + 0.3), 1.35, 2.2); if (rel?.e && haut > 3.6) enseigne(Math.min(haut - 0.75, 3.75), rel.e[1], rel.e[2]); else if (!rel && haut > 4.4) enseigne(Math.min(haut - 0.8, 3.75), accent(b), '#fff'); if (/^Mairie/.test(b.k || '') && haut > 5.4) { drapeau(k, -w / 2 - 1.4, Math.min(haut - 2.6, 3.6), ['#1d4f9c', '#ffffff', '#d3151c']); drapeau(k, w / 2 + 1.2, Math.min(haut - 2.6, 3.6), ['#1d3f9c', '#1d3f9c', '#1d3f9c']); } return; }
    if (g === 'beffroi' || g === 'tour' || g === 'prison') { k.box(2, 3, 0.2, pi, 0, 1.5, 0.05); k.box(1.4, 2.5, 0.2, m('#4a3020'), 0, 1.25, 0.12); return; }
    if (g === 'serre' || g === 'silo' || g === 'moulin') return;
    const pub = g === 'public' || g === 'chateau', w = pub ? 2.4 : 3.2, h = Math.min(3, haut - 0.8);
    k.box(w + 0.7, h + 0.35, 0.18, pub ? pi : bl, 0, (h + 0.35) / 2, 0.08); k.box(w, h, 0.14, pub ? m('#4b3423', { roughness: 0.6 }) : verre, 0, h / 2, 0.14); k.box(0.07, h, 0.08, bl, 0, h / 2, 0.22);
    if (pub) { for (let i = 0; i < 3; i++) k.box(w + 2.4 - i * 0.6, 0.15, 1.8 - i * 0.45, pi, 0, 0.075 + i * 0.15, 0.9 - i * 0.22); k.prof([[-w / 2 - 0.7, h + 0.4], [w / 2 + 0.7, h + 0.4], [0, h + 1.35]], 0.5, pi, 0.03, 0, 0.2); } else k.box(w + 1.4, 0.16, 1.6, m(accent(b), { roughness: 0.6 }), 0, h + 0.4, 0.8);
    if (haut > h + 1.9) enseigne(h + (pub ? 1.75 : 1), pub ? PIERRE : g === 'pompiers' ? '#c4161c' : BLANC, g === 'pompiers' ? '#fff' : '#14202a');
    if (/^(Mairie|Hôtel|Préf|Sous-préf|Palais|Siège|Enseignement prim|Collège|Lycée|Police|Gendarmerie|Caserne)/.test(b.k || '') && haut > 5) { const y = Math.min(haut - 2.6, h + 1.6); drapeau(k, -w / 2 - 1.4, y, ['#1d4f9c', '#ffffff', '#d3151c']); if (pub) drapeau(k, w / 2 + 1.2, y, ['#1d3f9c', '#1d3f9c', '#1d3f9c']); }
  };

  /**
   * Volumes propres au bâtiment : clocher, beffroi, gradins, entrée, ailes de moulin. Rend un groupe, ou null.
   * hauteur(x, y) : hauteur du mur ; loin : version allégée.
   */
  const centre = (l) => { const q = cadre(l); return [q.x, q.y]; };
  const cadreDe = (c) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([s, t]) => [c.x + (c.u[0] * s * c.l) / 2 - (c.u[1] * t * c.w) / 2, c.y + (c.u[1] * s * c.l) / 2 + (c.u[0] * t * c.w) / 2]);
  const volumes = (b, { P, RT = [], hauteur = () => b.h, loin = false, sans }) => {
    if (!b.g && !b.clo) return null;
    const G = new X.Group(), c = cadre(b.p[0]), mur = b.g === 'eglise' ? '#a48a69' : MURS[b.g] || BRIQUE, cap = Math.atan2(-c.u[1], c.u[0]);
    const poser = (x, y, ry, f) => { const k = new Kit(); f(k); k.g.position.set(...P(x, y, 0)); k.g.rotation.y = ry; G.add(k.g); };
    // De loin, une église garde sa nef en bâtière et ses baies, un beffroi ses ouïes
    if (loin && (b.g === 'eglise' || b.g === 'chapelle') && b.s > c.l * c.w * 0.55 && c.w > 4) poser(c.x, c.y, cap, (k) => {
      const f = Math.min(9, c.w * 0.55), w = c.w / 2 + 0.3, t = k.prof([[-w, b.h], [w, b.h], [0, b.h + f]], c.l, m(ARDOISE, { roughness: 0.85 }), 0.01), n = Math.max(2, Math.round(c.l / 6)), h = Math.min(7, b.h * 0.6);
      t.rotation.y = PI / 2;
      for (const v of [-1, 1]) for (let i = 0; i < n; i++) { const e = new Kit(); ogive(e, 1.7, h, 0, 0.1, vitrail()); e.g.position.set(-c.l / 2 + (c.l * (i + 0.5)) / n, b.h * 0.22, (v * c.w) / 2); e.g.rotation.y = v < 0 ? PI : 0; k.g.add(e.g); }
    });
    if (loin && (b.g === 'beffroi' || b.g === 'tour') && b.h > 12 && c.w > 3) poser(c.x, c.y, cap, (k) => { for (const f of [0.33, 0.55, 0.76]) k.box(c.l + 0.4, 0.4, c.w + 0.4, m(PIERRE, { roughness: 0.9 }), 0, b.h * f, 0); for (const [a, w, r] of [[c.l, c.w, 0], [c.w, c.l, PI / 2]]) for (const s of [0, PI]) { const e = new Kit(), i = new Kit(); ouies(i, a, b.h - 5.6, 4.4); i.g.position.z = w / 2; e.g.add(i.g); e.g.rotation.y = r + s; k.g.add(e.g); } });
    if (b.clo && !sans?.(b.clo)) poser(b.clo.x, b.clo.y, cap, (k) => tour(k, b.clo, b.clo.g === 'beffroi' ? '#7d4132' : mur, loin));
    // Une tribune qui entoure son terrain ne tient pas dans un rectangle : elle le couvrirait
    if (b.g === 'tribune' && b.terrain && b.s < c.l * c.w * 0.5 && dans(...centre(b.terrain), cadreDe(c))) {
      if (b.s > c.l * c.w * 0.1) G.add(Monuments3D.tribunes(b, P));
      return G;
    }
    if (b.g === 'tribune') {
      const v = b.vers || [c.x - c.u[1], c.y + c.u[0]], s = (v[0] - c.x) * -c.u[1] + (v[1] - c.y) * c.u[0] >= 0 ? 1 : -1, no = [-c.u[1] * s, c.u[0] * s];
      poser(c.x, c.y, Math.atan2(no[0], no[1]), (k) => tribune(k, b, c.l, c.w, Math.max(4.5, b.h)));
      return G;
    }
    if (b.g === 'beffroi' || b.g === 'tour') { const h = b.haut || b.h, l = Math.min(c.l, c.w); if (l > 2.5 && b.s < 420 && !(b.g === 'tour' && h < 9)) poser(c.x, c.y, cap, (k) => { const mu = m(mur, { roughness: 0.92 }), pi = m(PIERRE); for (const u of [-1, 1]) for (const v of [-1, 1]) { k.cyl(0.75, 3.4, mu, (u * c.l) / 2, h, (v * c.w) / 2, 'y', 0.75, 10); k.add(new X.ConeGeometry(1, 2.4, 10), m(ARDOISE), (u * c.l) / 2, h + 2.9, (v * c.w) / 2); } for (const [a, w, r] of [[c.l, c.w, 0], [c.w, c.l, PI / 2]]) for (const s of [-1, 1]) { const g = new Kit(), n = Math.max(2, Math.floor(a / 1.5)); for (let i = 0; i < n; i++) g.box(0.8, 1, 0.4, mu, -a / 2 + (a * (i + 0.5)) / n, h + 0.4, (s * w) / 2); if (b.g === 'beffroi' && h > 16) { const e = new Kit(); cadran(e, Math.min(1.7, a * 0.2), h - 7.6, 0.1); e.g.position.z = (s * w) / 2; e.g.rotation.y = s < 0 ? PI : 0; g.g.add(e.g); } g.g.rotation.y = r; k.g.add(g.g); } if (b.g === 'beffroi') { k.cyl(l * 0.28, 2.6, mu, 0, h + 1.2, 0, 'y', l * 0.28, 8); k.cyl(l * 0.33, 0.3, pi, 0, h + 2.5, 0, 'y', l * 0.33, 8); fleche(k, l * 0.35, l * 0.7, h + 2.6); girouette(k, h + 2.6 + l * 0.7, false); } }); }
    if (b.g === 'silo') poser(c.x, c.y, cap, (k) => { const r = c.w / 2, n = Math.max(1, Math.round(c.l / c.w)); for (let i = 0; i < n; i++) k.cyl(r * 0.98, b.h * 1.02, m('#cfd3d2', { roughness: 0.5, metalness: 0.4 }), (i - (n - 1) / 2) * c.w, b.h * 0.51, 0, 'y', r * 0.98, 18); });
    if (b.g === 'moulin') poser(c.x, c.y, cap, (k) => { const r = c.w / 2, h = b.h; k.add(new X.ConeGeometry(r * 1.05, r * 1.3, 16), m(ARDOISE), 0, h + r * 0.6, 0); const g = new Kit(), bo = m('#8a6a44', { roughness: 0.8 }); for (let i = 0; i < 4; i++) { const a = new Kit(); a.box(0.2, h * 0.85, 0.15, bo, 0, h * 0.42, 0); a.box(1.5, h * 0.6, 0.05, m('#efe7d2', { side: X.DoubleSide }), 0.8, h * 0.5, 0); a.g.rotation.z = (i * PI) / 2 + 0.4; g.g.add(a.g); } g.g.position.set(0, h * 0.95, r + 0.6); k.g.add(g.g); });
    if (b.g === 'chateau') for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = c.x + (c.u[0] * u * c.l - c.u[1] * v * c.w) / 2, y = c.y + (c.u[1] * u * c.l + c.u[0] * v * c.w) / 2; if (proche(x, y, b.p[0])[0] < 1.5) poser(x, y, 0, (k) => { k.cyl(1.9, b.h + 1.5, m(mur, { roughness: 0.9 }), 0, (b.h + 1.5) / 2, 0, 'y', 1.9, 16); k.add(new X.ConeGeometry(2.3, 4.5, 16), m(ARDOISE), 0, b.h + 3.7, 0); }); }
    if (!loin && (b.nom !== undefined || /eglise|chapelle|pompiers/.test(b.g)) && b.s > 45) { const e = entree(b, RT); if (e) poser(e.x, e.y, Math.atan2(e.no[0], e.no[1]), (k) => porche(k, b, hauteur(e.x - e.no[0] * 0.3, e.y - e.no[1] * 0.3) || b.h)); }
    return G.children.length ? G : null;
  };

  // ————— Enceintes des sites clos —————
  /** Clôture selon la nature du site : [modèle, hauteur en mètres]. */
  const CLOTURE = [
    [/^(Stade|Hippodrome|Vélodrome)/, 'mur', 2.2], [/^Cimetière/, 'mur', 2], [/^Etablissement pénitentiaire/, 'mur', 5], [/^(Caserne$|Enceinte militaire)/, 'mur', 2.6],
    [/^(Enseignement primaire|Collège|Lycée|Haras|Parc zoologique|Gendarmerie|Caserne de pompiers)/, 'grille', 1.8],
    [/^(Autre équipement sportif|Piscine|Sports|Camping|Parc de loisirs|Déchèterie|Station d'épuration|Station de pompage|Aérodrome|Terrain|Centre équestre|Golf|Usine)/, 'grillage', 2],
  ];
  const cloture = (z) => { if (z.ouvert) return null; if (z.clos) return z.clos; if (z.f) return null; if (z.k === 'Espace public' && /Cimetière/i.test(z.n)) return ['mur', 2]; const c = CLOTURE.find(([r]) => r.test(z.k)); return c && [c[1], c[2]]; };
  const maille = () => m('#ffffff', { map: texture('maille', 64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#2f6b45'; g.lineWidth = 5; g.strokeRect(0, 0, 64, 64); }, 1), alphaTest: 0.35, side: X.DoubleSide, roughness: 0.6 });

  const barreaux = () => m('#ffffff', { map: texture('barreaux', 128, 16, (g) => { g.clearRect(0, 0, 128, 16); g.fillStyle = '#24473a'; for (let i = 0; i < 4; i++) g.fillRect(i * 32 + 12, 0, 7, 16); }, 1), alphaTest: 0.35, side: X.DoubleSide, roughness: 0.5 });

  /**
   * Enceintes d'un quartier. RT : voies, bati(x, y) : dans un bâtiment, garde(x, y) : portion à dessiner ici.
   * Le tracé est l'emprise du site dans la BD TOPO ; le modèle de clôture et la place des portails sont déduits.
   */
  const enceintes = (env, P, { RT, bati, garde = () => true, largeur }) => {
    const G = new X.Group(), k = new Kit(), faits = [];
    const eau = (x, y) => (env.e || []).some((s) => dans(x, y, s[0]));
    const voies = RT.filter((v) => v.p.length > 1);
    for (const z of (env.zones || [])) {
      const c = cloture(z), l = z.p?.[0];
      if (!c || !l || l.length < 4 || aire(l) < 250) continue;
      const [modele, h] = c, pts = [];
      for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 2.5)); for (let j = 0; j < n; j++) pts.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); }
      // Une voie qui franchit la limite ouvre un portail ; sinon il se place au plus près d'une rue
      const portes = [];
      for (const v of voies) for (let i = 1; i < v.p.length; i++) { const [a, b] = [v.p[i - 1], v.p[i]]; for (let j = 1; j < l.length; j++) { const [p, q] = [l[j - 1], l[j]], r = [b[0] - a[0], b[1] - a[1]], s = [q[0] - p[0], q[1] - p[1]], det = r[0] * s[1] - r[1] * s[0]; if (Math.abs(det) < 1e-6) continue; const t = ((p[0] - a[0]) * s[1] - (p[1] - a[1]) * s[0]) / det, u = ((p[0] - a[0]) * r[1] - (p[1] - a[1]) * r[0]) / det; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) { const x = p[0] + s[0] * u, y = p[1] + s[1] * u; if (!portes.some((e) => Math.hypot(e[0] - x, e[1] - y) < 6)) portes.push([x, y, v.a ? Math.max(4, largeur(v)) : 2.2]); } } }
      if (!portes.length) { let m0 = 40, best = null; for (const p of pts) { if (bati(...p)) continue; for (const v of voies) if (v.a) { const e = proche(p[0], p[1], v.p)[0]; if (e < m0) { m0 = e; best = p; } } } if (best) portes.push([...best, 4]); }
      // Un site voisin partage sa limite : une seule clôture
      const pris = (x, y) => faits.some((f) => proche(x, y, f)[0] < 1.2);
      const libre = z.entree ? (x, y, m) => Math.hypot(x - z.entree[0], y - z.entree[1]) < z.entree[2] + m : () => false; // entrée dessinée à part
      const cote = accentClair(z);
      const n = pts.length;
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 0.2 || L > 6 || !garde(x, y)) continue;
        const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], contre = [-1.3, 0, 1.3].some((e) => bati(x - u[1] * e, y + u[0] * e));
        if (contre || libre(x, y, 0) || portes.some((p) => Math.hypot(p[0] - x, p[1] - y) < p[2] / 2 + L * 0.35) || voies.some((v) => v.a && proche(x, y, v.p)[0] < largeur(v) / 2 - 0.6) || eau(x, y) || pris(x, y)) continue;
        piece(k, modele, h, L, x, y, Math.atan2(-u[1], u[0]), P);
      }
      for (const p of portes) {
        if (!garde(p[0], p[1]) || pris(p[0], p[1]) || bati(p[0], p[1]) || libre(p[0], p[1], 3)) continue;
        let u = [1, 0], m0 = 1e9; for (let i = 1; i < l.length; i++) { const e = proche(p[0], p[1], [l[i - 1], l[i]])[0]; if (e < m0) { m0 = e; const d = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) || 1; u = [(l[i][0] - l[i - 1][0]) / d, (l[i][1] - l[i - 1][1]) / d]; } }
        const g = new Kit(), w = p[2] + 1, pi = m(modele === 'grillage' ? '#2f6b45' : '#d5cbb6', { roughness: 0.9 }), hp = Math.min(h + 0.35, 3.4);
        for (const v of [-1, 1]) { g.box(modele === 'grillage' ? 0.14 : 0.5, hp, modele === 'grillage' ? 0.14 : 0.5, pi, (v * w) / 2, hp / 2, 0); if (modele !== 'grillage') g.box(0.62, 0.12, 0.62, m('#eee7d8'), (v * w) / 2, hp + 0.06, 0); if (w > 3.4) { const e = new Kit(), lv = w / 2 - 0.3; for (let s = 0.06; s < lv; s += 0.16) e.box(0.03, h * 0.85, 0.03, m('#2b4a3a'), s, h * 0.5, 0); e.box(lv, 0.06, 0.05, m('#2b4a3a'), lv / 2, h * 0.92, 0); e.box(lv, 0.06, 0.05, m('#2b4a3a'), lv / 2, h * 0.1, 0); e.g.position.set((v * w) / 2, 0, 0); e.g.rotation.y = v < 0 ? 1.25 : PI - 1.25; g.g.add(e.g); } }
        if (z.n && !z.entree && w > 4 && p === portes.reduce((s, q) => (q[2] > s[2] ? q : s))) { const t = Math.min(w + 0.4, 1.2 + z.n.length * 0.26); g.box(w + 0.5, 0.75, 0.12, m(cote), 0, hp + 0.95, 0); for (const v of [-1, 1]) { g.cyl(0.06, 0.8, m('#3d4c58'), (v * w) / 2, hp + 0.3, 0); g.plane(t, 0.5, sign(z.n.toUpperCase(), cote, '#fff', 1024, Math.max(48, Math.round((1024 * 0.5) / t))), 0, hp + 0.95, v * 0.07, v < 0 ? PI : 0); } }
        g.g.position.set(...P(p[0], p[1], 0)); g.g.rotation.y = Math.atan2(-u[1], u[0]); k.g.add(g.g);
      }
      faits.push(l);
    }
    if (k.g.children.length) G.add(O.fusion(k.g));
    return G;
  };
  const accentClair = (z) => (/^(Enseignement|Collège|Lycée)/.test(z.k) ? '#1d5fa0' : /Stade|sport/i.test(z.k) ? '#1f6a4a' : '#3d4c58');
  const piece = (k, modele, h, L, x, y, ry, P) => {
    const g = new Kit();
    if (modele === 'mur') { g.box(L + 0.02, h, 0.24, m(h > 4 ? '#b9b6ad' : '#d2c8b4', { roughness: 0.95 }), 0, h / 2, 0); g.box(L + 0.02, 0.1, 0.36, m('#a9a294', { roughness: 0.9 }), 0, h + 0.05, 0); g.box(L + 0.02, 0.4, 0.28, m('#9f978a', { roughness: 0.95 }), 0, 0.2, 0); g.box(0.36, h, 0.34, m('#c3b8a2', { roughness: 0.95 }), -L / 2, h / 2, 0); if (h > 4) g.bar([-L / 2, h + 0.35, 0], [L / 2, h + 0.35, 0], 0.18, m('#8d9499', { roughness: 0.5, metalness: 0.5 }), 6); }
    else if (modele === 'grille') { g.box(L + 0.02, 0.55, 0.22, m('#c9bda6', { roughness: 0.95 }), 0, 0.27, 0); const c = m('#24473a', { roughness: 0.5, metalness: 0.3 }), e = new X.PlaneGeometry(L, h - 0.55), v = e.attributes.uv; for (let i = 0; i < v.count; i++) v.setX(i, v.getX(i) * L * 1.6); g.add(e, barreaux(), 0, (h + 0.55) / 2, 0); g.box(L, 0.05, 0.05, c, 0, h - 0.1, 0); g.box(L, 0.05, 0.05, c, 0, 0.68, 0); g.box(0.08, h + 0.05, 0.08, c, -L / 2, (h + 0.05) / 2, 0); }
    else { const e = new X.PlaneGeometry(L, h), v = e.attributes.uv; for (let i = 0; i < v.count; i++) v.setXY(i, v.getX(i) * L * 9, v.getY(i) * h * 5); g.add(e, maille(), 0, h / 2, 0); g.box(0.07, h + 0.1, 0.07, m('#2f6b45', { roughness: 0.5 }), -L / 2, (h + 0.1) / 2, 0); }
    g.g.position.set(...P(x, y, 0)); g.g.rotation.y = ry; k.g.add(g.g);
  };

  /** Tôle nervurée, multipliée par la couleur du mur. */
  const bardage = () => texture('bardage', 128, 32, (g) => { for (let i = 0; i < 8; i++) { const q = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0); q.addColorStop(0, '#c9c9c9'); q.addColorStop(0.2, '#ffffff'); q.addColorStop(0.75, '#efefef'); q.addColorStop(1, '#a8a8a8'); g.fillStyle = q; g.fillRect(i * 16, 0, 16, 32); } }, 1);
  return { facade, volumes, enceintes, entree, murDe, bardage, couches, rgb, AVEUGLE };
})();
