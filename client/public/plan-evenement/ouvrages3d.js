// Ouvrages de la vue 3D, d'après la BD TOPO : plans d'eau en contrebas, murs de quai, ponts, écluses, statues et monuments.
window.Ouvrages3D = (() => {
  const X = THREE, O = Objets, TR = Terrain3D;
  /** Niveau de l'eau sous les quais, en mètres : l'IGN ne donne pas la hauteur du quai, elle est supposée. */
  const EAU = Littoral.EAU, FOND = -2.6;
  const teinte = (h) => { const c = O.lin(h); return [c.r, c.g, c.b]; };
  const LIGNE = teinte('#e4e2da'), PIERRE = teinte('#a9a294'), BORD = teinte('#c9c3b5'), TERRE = teinte('#6b6a45'), BETON = teinte('#a5a39c'), SOMBRE = teinte('#6e6c67'), ACIER = teinte('#7d8a91'), HERBE = teinte('#66753f');

  /** Accumulateur de quadrilatères colorés, réunis en un seul maillage. */
  class Faces {
    constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
    q(a, b, c, d, col, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1;
      for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...[a, b, c, d][i]); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.u.push(...uv[i]); this.c.push(...col); }
    }
    /** Barre de section carrée entre deux points. */
    barre(a, b, r, col) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, vert = Math.abs(d[1] / l) > 0.9;
      const u = vert ? [r, 0, 0] : [(-d[2] / l) * r, 0, (d[0] / l) * r], v = vert ? [0, 0, r] : [0, r, 0];
      const c = (o, i, j) => [o[0] + u[0] * i + v[0] * j, o[1] + u[1] * i + v[1] * j, o[2] + u[2] * i + v[2] * j];
      for (const [i, j, k, m] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) this.q(c(a, i, j), c(b, i, j), c(b, k, m), c(a, k, m), col);
    }
    mesh(mat) {
      if (!this.p.length) return null;
      const g = new X.BufferGeometry();
      for (const [k, v, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new X.Float32BufferAttribute(v, s));
      const m = new X.Mesh(g, mat);
      m.castShadow = m.receiveShadow = true;
      return m;
    }
  }

  const MAT = {};
  const mats = () => {
    if (MAT.uni) return MAT;
    MAT.uni = new X.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, side: X.DoubleSide });
    MAT.chaussee = new X.MeshStandardMaterial({ map: TR.motif('macadam'), roughness: 0.93, side: X.DoubleSide });
    MAT.eau = Mer3D.matiere(null);
    return MAT;
  };
  /** Oublie les matériaux partagés à la fermeture de la vue, qui les libère. */
  const fermer = () => { for (const k of Object.keys(MAT)) delete MAT[k]; };

  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  /** Points le long d'une ligne, au plus tous les pas mètres, avec leur normale. */
  const suivre = (l, pas) => {
    const r = [l[0]];
    for (let i = 1; i < l.length; i++) { const n = Math.max(1, Math.ceil(dist(l[i - 1], l[i]) / pas)); for (let k = 1; k <= n; k++) r.push([l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * k) / n, l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * k) / n]); }
    let s = 0;
    return r.map((p, i) => {
      const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)], d = dist(a, b) || 1;
      if (i) s += dist(r[i - 1], p);
      return { x: p[0], y: p[1], u: (b[0] - a[0]) / d, v: (b[1] - a[1]) / d, s };
    });
  };
  const aire = (l) => l.reduce((a, p, i) => { const q = l[(i + 1) % l.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  const dans = (x, y, l) => { let k = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < ((l[j][0] - l[i][0]) * (y - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) k = !k; return k; };

  /** Silhouette d'un masque, d'une seule couleur. */
  const teindre = (m, k) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = m.width; c.height = m.height; g.drawImage(m, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = k; g.fillRect(0, 0, c.width, c.height); return c; };

  /** Plan des lieux à deux points par mètre : rouge l'eau, vert les voies au sol, bleu les quais. */
  const reperage = (env, largeur) => {
    const L = env.L, w = (L[2] - L[0]) * 2, h = (L[3] - L[1]) * 2, c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.setTransform(2, 0, 0, 2, -L[0] * 2, -L[1] * 2);
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = '#f00';
    for (const s of env.e) { g.beginPath(); for (const r of s) { r.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); } g.fill('evenodd'); }
    const hydro = g.getImageData(0, 0, w, h).data, cote = env.mer?.zone(L);
    if (cote?.eau) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(teindre(cote.coupe, '#f00'), 0, 0); g.setTransform(2, 0, 0, 2, -L[0] * 2, -L[1] * 2); }
    const trait = (l, e, k) => { g.strokeStyle = k; g.lineWidth = e; g.beginPath(); l.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); };
    for (const r of env.r) trait(r.p, largeur(r), '#0f0');
    for (const r of env.fer) trait(r.p, 3, '#0f0');
    for (const q of env.lin) if (q.k === 'Quai' && q.d !== 'Ponton') trait(q.p, 6, '#00f');
    const pixels = g.getImageData(0, 0, w, h).data;
    const lu = (k, d = pixels) => (x, y) => { const i = Math.floor((x - L[0]) * 2), j = Math.floor((y - L[1]) * 2); return i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + k] > 100; };
    return { eau: lu(0), voie: lu(1), quai: lu(2), hydro: lu(0, hydro) };
  };

  /** Eau et rives : mur de quai et couronnement là où l'IGN relève un quai, talus ailleurs. Les limites entre deux plans d'eau restent invisibles. */
  const rives = (env, vu, F, P, bittes) => {
    const L = env.L, sol = (p) => p[0] >= L[0] && p[0] <= L[2] && p[1] >= L[1] && p[1] <= L[3];
    // Laisses de mer sans plage : quais, digues et jetées
    const lignes = env.mer?.zone(L)?.eau ? env.mer.lignes.map((l) => [l, true]) : [];
    for (const [r, laisse] of [...env.e.flat().map((l) => [l, false]), ...lignes]) {
      const l = [...r];
      if (!laisse && dist(l[0], l[l.length - 1]) > 0.05) l.push(l[0]);
      let depuis = 9;
      for (let i = 1; i < l.length; i++) {
        const A = l[i - 1], B = l[i], D = dist(A, B);
        if (D < 0.05 || Math.max(A[0], B[0]) < L[0] || Math.min(A[0], B[0]) > L[2] || Math.max(A[1], B[1]) < L[1] || Math.min(A[1], B[1]) > L[3]) continue;
        const n = Math.max(1, Math.ceil(D / 6)), u = [(B[0] - A[0]) / D, (B[1] - A[1]) / D], no = [-u[1], u[0]];
        for (let k = 0; k < n; k++) {
          const a = [A[0] + (B[0] - A[0]) * (k / n), A[1] + (B[1] - A[1]) * (k / n)], b = [A[0] + (B[0] - A[0]) * ((k + 1) / n), A[1] + (B[1] - A[1]) * ((k + 1) / n)], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          if (!sol(m)) continue;
          const g = vu.eau(m[0] + no[0] * 1.2, m[1] + no[1] * 1.2), d = vu.eau(m[0] - no[0] * 1.2, m[1] - no[1] * 1.2);
          // Entre la mer et un bassin à niveau constant, une porte d'écluse retient l'eau
          if (g && d && env.mer && !laisse && env.mer.ds(m[0] + no[0] * 10, m[1] + no[1] * 10) < 0 !== env.mer.ds(m[0] - no[0] * 10, m[1] - no[1] * 10) < 0) for (const z of [-0.4, 0.4]) { const at = (p, y) => P(p[0] + no[0] * z, p[1] + no[1] * z, y); F.q(at(a, env.mer.BASSE - 1.5), at(b, env.mer.BASSE - 1.5), at(b, 0.2), at(a, 0.2), SOMBRE); }
          if (g === d || (laisse && (vu.hydro(m[0] + no[0] * 1.2, m[1] + no[1] * 1.2) || vu.hydro(m[0] - no[0] * 1.2, m[1] - no[1] * 1.2)))) continue;
          const libre = env.mer && Math.min(env.mer.ds(m[0] + no[0] * 7, m[1] + no[1] * 7), env.mer.ds(m[0] - no[0] * 7, m[1] - no[1] * 7)) < -1, bas = libre ? env.mer.BASSE - 1.5 : FOND, e = g ? 1 : -1, dec = (p, o, y) => P(p[0] + no[0] * e * o, p[1] + no[1] * e * o, y), longe = (s) => [4, 8, 12, 16].some((o) => vu.quai(m[0] + u[0] * s * o, m[1] + u[1] * s * o)), quai = laisse || libre || vu.quai(...m) || (longe(1) && longe(-1)), voie = vu.voie(...m);
          if (quai || voie) {
            F.q(dec(a, 0, bas), dec(b, 0, bas), dec(b, 0, 0.02), dec(a, 0, 0.02), voie && !quai ? BETON : PIERRE);
            if (voie) continue;
            F.q(dec(a, 0.08, 0.14), dec(b, 0.08, 0.14), dec(b, -0.62, 0.14), dec(a, -0.62, 0.14), BORD);
            F.q(dec(a, 0.08, -0.25), dec(b, 0.08, -0.25), dec(b, 0.08, 0.14), dec(a, 0.08, 0.14), BORD);
            F.q(dec(a, -0.62, -0.06), dec(b, -0.62, -0.06), dec(b, -0.62, 0.14), dec(a, -0.62, 0.14), BORD);
            depuis += D / n;
            if (depuis > 20 && vu.quai(...m)) { depuis = 0; bittes.push([m[0] - no[0] * e * 1.1, m[1] - no[1] * e * 1.1]); }
          } else F.q(dec(a, -0.2, 0.02), dec(b, -0.2, 0.02), dec(b, 1.5, FOND), dec(a, 1.5, FOND), HERBE.map((c, j) => c + (TERRE[j] - c) * (0.5 + 0.5 * Math.sin(m[0] / 17 + m[1] / 23)) * 0.6));
        }
      }
    }
  };

  /**
   * Ponts. Au-dessus de l'eau, le tablier reste au niveau des quais. Au-dessus d'une rue ou d'une voie ferrée, il monte
   * à la hauteur nécessaire et des rampes prolongent les voies raccordées : le terrain, lui, est dessiné plat.
   */
  const HAUT = 5.2;
  const ponts = (env, vu, F, C, P, largeur) => {
    env.releves = []; // tabliers et rampes au-dessus du sol, pour le promeneur
    const cle = (p) => `${Math.round(p[0])},${Math.round(p[1])}`, seg = env.ponts.map((r) => ({ r, l: suivre(r.p, r.gc ? 1.5 : 3), a: cle(r.p[0]), b: cle(r.p[r.p.length - 1]) }));
    const par = new Map(), ajoute = (m, k, v) => (m.has(k) ? m.get(k).push(v) : m.set(k, [v]));
    for (const s of seg) { ajoute(par, s.a, s); ajoute(par, s.b, s); }
    const voies = new Map();
    for (const r of [...env.r, ...env.fer.map((f) => ({ ...f, t: 'Voie ferrée', l: 0 }))]) { ajoute(voies, cle(r.p[0]), r); ajoute(voies, cle(r.p[r.p.length - 1]), r); }
    const larg = (r) => (r.t === 'Voie ferrée' ? 4.4 : /^(Sentier|Escalier|Piste|Chemin)/.test(r.t) ? 2.6 : largeur(r) + 1.4);
    /** Tablier : dessus, rives, dessous ; hauteur h(s) le long du tracé. */
    const pres = (l, x, y) => { let d = 1e9; for (let i = 1; i < l.length; i++) { const p = l[i - 1], q = l[i], u = q.x - p.x, v = q.y - p.y, t = borne(((x - p.x) * u + (y - p.y) * v) / (u * u + v * v || 1), 0, 1), k = Math.hypot(x - p.x - u * t, y - p.y - v * t); if (k < d) d = k; } return d; }, borne = (v, a, b) => Math.max(a, Math.min(b, v));
    /** Vrai si un autre tablier, à la même hauteur, continue de ce côté : ni bordure ni garde-corps entre deux chaussées. */
    const suivi = (r, x, y, h) => seg.some((s) => s.r !== r && Math.abs((s.haut || 0) - h) < 0.05 && s.r.t !== 'Voie ferrée' && x > s.bb[0] && x < s.bb[2] && y > s.bb[1] && y < s.bb[3] && pres(s.l, x, y) < larg(s.r) / 2 - 0.05);
    for (const s of seg) { const X0 = s.l.map((p) => p.x), Y0 = s.l.map((p) => p.y), m = larg(s.r); s.bb = [Math.min(...X0) - m, Math.min(...Y0) - m, Math.max(...X0) + m, Math.max(...Y0) + m]; }
    /** Vrai si une autre voie levée passe ici à la même hauteur : ni talus ni garde-corps en travers d'un carrefour. */
    const croise = (r, x, y, h) => env.releves.some((v) => v.r !== r && x > v.b[0] && x < v.b[2] && y > v.b[1] && y < v.b[3] && v.l.some((q, i) => { if (!i) return false; const p = v.l[i - 1], a = q.x - p.x, b = q.y - p.y, t = borne(((x - p.x) * a + (y - p.y) * b) / (a * a + b * b || 1), 0, 1); return Math.hypot(x - p.x - a * t, y - p.y - b * t) < v.e && Math.abs(p.h + (q.h - p.h) * t - h) < 0.7; }));
    const aTracer = [], ruban = (r, l, h, talus) => {
      if (l.some((p) => h(p.s) > 0.3)) { const m = larg(r) / 2; env.releves.push({ r, l: l.map((p) => ({ x: p.x, y: p.y, h: h(p.s) })), e: m, plein: !!talus, b: [Math.min(...l.map((p) => p.x)) - m, Math.min(...l.map((p) => p.y)) - m, Math.max(...l.map((p) => p.x)) + m, Math.max(...l.map((p) => p.y)) + m] }); }
      aTracer.push([r, l, h, talus]);
    };
    const tracer = (r, l, h, talus) => {
      const GC = r.gc ? teinte(r.gc) : ACIER, nu = r.gc === 0, marque = r.t !== 'Voie ferrée' && (r.l || 0) >= 5 && r.d;
      const e = larg(r) / 2, rail = r.t === 'Voie ferrée', route = !rail && !/^(Sentier|Escalier|Piste|Chemin)/.test(r.t), T = 0.65;
      for (let i = 1; i < l.length; i++) {
        const p = l[i - 1], q = l[i], hp = h(p.s), hq = h(q.s), at = (o, z, y) => P(o.x - o.v * z, o.y + o.u * z, y);
        if (hp < 0.03 && hq < 0.03) continue;
        const uv = (o, z) => [(o.x - o.v * z) / 12, (o.y + o.u * z) / 12];
        (rail ? F : C).q(at(p, -e, hp), at(q, -e, hq), at(q, e, hq), at(p, e, hp), rail ? SOMBRE : [1, 1, 1], [uv(p, -e), uv(q, -e), uv(q, e), uv(p, e)]);
        if (rail) for (const z of [-0.72, 0.72]) F.barre(at(p, z, hp + 0.08), at(q, z, hq + 0.08), 0.06, ACIER);
        if (marque && Math.floor(p.s / 3) % 2) F.q(at(p, -0.07, hp + 0.02), at(q, -0.07, hq + 0.02), at(q, 0.07, hq + 0.02), at(p, 0.07, hp + 0.02), LIGNE);
        for (const z of [-1, 1]) {
          if (!talus && suivi(r, (p.x + q.x) / 2 - q.v * z * (e + 0.5), (p.y + q.y) / 2 + q.u * z * (e + 0.5), hp)) continue;
          if (hp > 0.3 && croise(r, (p.x + q.x) / 2 - q.v * z * (e + 0.1), (p.y + q.y) / 2 + q.u * z * (e + 0.1), (hp + hq) / 2)) continue;
          if (talus) { F.q(at(p, z * e, hp), at(q, z * e, hq), at(q, z * (e + hq * 1.2), 0), at(p, z * (e + hp * 1.2), 0), HERBE); continue; }
          F.q(at(p, z * e, hp - T), at(q, z * e, hq - T), at(q, z * e, hq + 0.18), at(p, z * e, hp + 0.18), BETON);
          F.q(at(p, z * e, hp + 0.18), at(q, z * e, hq + 0.18), at(q, z * (e - (route ? 1.1 : 0.2)), hq + 0.18), at(p, z * (e - (route ? 1.1 : 0.2)), hp + 0.18), BORD);
          // Garde-corps : lisses et poteaux
          if (nu) continue; // un modèle à part porte les poutres et les garde-corps (monuments3d-ponts.js)
          for (const y of r.gc ? [1.2, 0.32] : [1.15, 0.72]) F.barre(at(p, z * (e - 0.12), hp + y), at(q, z * (e - 0.12), hq + y), y > 1 ? 0.05 : 0.025, GC);
          F.barre(at(p, z * (e - 0.12), hp + 0.18), at(p, z * (e - 0.12), hp + 1.15), r.gc ? 0.045 : 0.035, GC);
          if (r.gc) for (let k = 1; k < 5; k++) { const o = { x: p.x + ((q.x - p.x) * k) / 5, y: p.y + ((q.y - p.y) * k) / 5, u: q.u, v: q.v }, y = hp + ((hq - hp) * k) / 5; F.barre(at(o, z * (e - 0.12), y + 0.32), at(o, z * (e - 0.12), y + 1.18), 0.014, GC); }
        }
        if (!talus) F.q(at(p, -e, hp - T), at(p, e, hp - T), at(q, e, hq - T), at(q, -e, hq - T), SOMBRE);
        else if (hp > 0.8) for (const z of [-1, 1]) if (!croise(r, (p.x + q.x) / 2 - q.v * z * (e + 0.1), (p.y + q.y) / 2 + q.u * z * (e + 0.1), (hp + hq) / 2)) F.barre(at(p, z * (e - 0.12), hp + 0.8), at(q, z * (e - 0.12), Math.max(0.8, hq + 0.8)), 0.06, ACIER);
      }
    };
    const vus = new Set(), groupes = [];
    for (const s0 of seg) {
      if (vus.has(s0)) continue;
      const groupe = [], file = [s0];
      vus.add(s0);
      while (file.length) { const s = file.pop(); groupe.push(s); for (const k of [s.a, s.b]) for (const t of par.get(k)) if (!vus.has(t)) { vus.add(t); file.push(t); } }
      let mouille = 0, total = 0, dessus = 0, train = false;
      for (const s of groupe) for (const p of s.l) {
        total++;
        if (vu.eau(p.x, p.y)) mouille++;
        else if (vu.voie(p.x, p.y) && p.s > 5 && p.s < s.l[s.l.length - 1].s - 5) dessus++;
        if (s.r.t === 'Voie ferrée') train = true;
      }
      // lieux.js dit d'avance quels ponts sont levés ; à défaut d'altitudes, une rue ou des rails sous le tablier suffisent
      const haut = groupe.some((s) => s.r.haut) || (env.tunnels === undefined && mouille / total < 0.2 && dessus > 1) ? HAUT : 0.24;
      for (const s of groupe) s.haut = haut;
      groupes.push([groupe, haut, train ? 0.035 : 0.065]);
    }
    for (const [groupe, haut, pente] of groupes) {
      for (const s of groupe) {
        const long = s.l[s.l.length - 1].s, fin = [s.a, s.b].map((k) => par.get(k).length < 2 && !voies.has(k));
        // Un pont sans voie raccordée à un bout descend de lui-même
        ruban(s.r, s.l, (t) => (haut < 1 ? haut : Math.min(haut, fin[0] ? t * 0.12 : 99, fin[1] ? (long - t) * 0.12 : 99)));
        const e = larg(s.r) / 2;
        if (long > 22) for (let t = 11; t < long - 8; t += 16) {
          const p = s.l.find((q) => q.s >= t);
          if (!p || (vu.voie(p.x, p.y) && !vu.eau(p.x, p.y))) continue;
          const bas = vu.eau(p.x, p.y) ? (env.mer?.ds(p.x, p.y) < 0 ? env.mer.BASSE - 1.5 : FOND) : 0, y = haut - 0.6;
          if (y - bas < 1) continue;
          for (const z of e > 4 ? [-e * 0.6, e * 0.6] : [0]) { const c = [p.x - p.v * z, p.y + p.u * z]; F.barre(P(...c, bas), P(...c, y), 0.55, BETON); }
        }
      }
      if (haut < 1) continue;
      // Rampes sur les voies raccordées
      const libre = [], fait = new Set();
      for (const s of groupe) for (const [k, p] of [[s.a, s.r.p[0]], [s.b, s.r.p[s.r.p.length - 1]]]) if (voies.has(k)) libre.push([k, p, haut, s.r.t === 'Voie ferrée']);
      while (libre.length) {
        const [k, , h, fer] = libre.shift();
        for (const r of voies.get(k) || []) {
          if (fait.has(r) || (r.t === 'Voie ferrée') !== fer) continue;
          fait.add(r);
          const p = cle(r.p[0]) === k ? r.p : [...r.p].reverse(), l = suivre(p, 3), bout = l[l.length - 1].s, hb = h - bout * pente;
          ruban(r, l, (t) => Math.max(0, h - t * pente), true);
          if (h > HAUT - 0.1) { const o = l[0], e = larg(r) / 2, at = (z, y) => P(o.x - o.v * z, o.y + o.u * z, y), b = e + h * 1.2; F.q(at(-e, -0.1), at(e, -0.1), at(e, h), at(-e, h), BETON); for (const z of [-1, 1]) F.q(at(z * e, -0.1), at(z * b, -0.1), at(z * e, h), at(z * e, h), BETON); } // culée
          if (hb > 0.1) libre.push([cle(p[p.length - 1]), null, hb, fer]);
        }
      }
    }
    for (const a of aTracer) tracer(...a);
  };

  /** Rectangle le plus serré autour d'une surface : centre, angle du grand côté, longueur, largeur. */
  const cadre = (l) => TR.cadre(l);

  const ecluses = (env, F, P) => {
    for (const s of env.ecl) {
      const f = cadre(s[0]), c = Math.cos(f.a), n = Math.sin(f.a), at = (u, v, y) => P(f.x + u * c - v * n, f.y + u * n + v * c, y), e = f.l / 2;
      // Deux paires de portes busquées, une passerelle au-dessus de chacune
      for (const m of [-1, 1]) {
        const x = m * (f.L / 2 - Math.min(6, f.L * 0.15)), p = Math.min(3, e * 0.35);
        for (const z of [-1, 1]) {
          F.q(at(x, z * e, FOND), at(x + p, 0, FOND), at(x + p, 0, 0.35), at(x, z * e, 0.35), SOMBRE);
          F.barre(at(x, z * e, 0.45), at(x + p, 0, 0.45), 0.22, ACIER);
          F.barre(at(x, z * e, 1.4), at(x + p, 0, 1.4), 0.04, ACIER);
          for (const t of [0, 0.5, 1]) F.barre(at(x + p * t, z * e * (1 - t), 0.4), at(x + p * t, z * e * (1 - t), 1.4), 0.04, ACIER);
        }
      }
      for (const v of [-1, 1]) for (const [a, b] of [[-0.5, 0.5]]) F.q(at(a * f.L, v * e, 0.16), at(b * f.L, v * e, 0.16), at(b * f.L, v * (e + 0.7), 0.16), at(a * f.L, v * (e + 0.7), 0.16), BORD);
    }
  };

  /** Statue, croix, fontaine, phare… : formes types, la BD TOPO ne donne que la nature et parfois la hauteur. */
  const petit = (p) => {
    if (p.mon) return Monuments3D.statue(p.mon, p);
    const k = new O.Kit(), t = `${p.k} ${p.d} ${p.n}`, m = O.m, pierre = m('#b9b2a2', { roughness: 0.92 }), clair = m('#d3cdbf', { roughness: 0.9 }), bronze = '#4d6157', metal = m('#8b9499', { roughness: 0.5, metalness: 0.6 }), blanc = m('#eceae4', { roughness: 0.8 }), rouge = m('#b3262b', { roughness: 0.7 });
    const marches = (l, n = 3) => { for (let i = 0; i < n; i++) k.box(l - i * 0.7, 0.18, l - i * 0.7, clair, 0, 0.09 + i * 0.18, 0); return n * 0.18; };
    if (/Monument/.test(p.k)) {
      if (/Statue/i.test(t)) {
        let y = marches(3.4);
        k.box(1.5, 0.3, 1.5, clair, 0, y + 0.15, 0);
        k.box(1.2, 1.9, 1.2, pierre, 0, y + 1.2, 0);
        k.box(1.5, 0.22, 1.5, clair, 0, y + 2.25, 0);
        y += 2.36;
        const g = new O.Kit();
        O.gens(g, 0, 0, 0, { peau: bronze, haut: bronze, bas: bronze, tete: bronze, bras: 1 });
        const manteau = g.add(new X.ConeGeometry(0.42, 1.25, 12), m(bronze), 0, 0.72, -0.05);
        manteau.scale.z = 0.7;
        g.g.scale.setScalar(1.45);
        g.g.position.y = y;
        k.g.add(g.g);
      } else if (/Colonne/i.test(t)) {
        const y = marches(4.2);
        k.box(2, 2, 2, pierre, 0, y + 1, 0);
        k.cyl(0.6, 9, clair, 0, y + 6.5, 0, 'y', 0.5, 18);
        k.box(1.5, 0.4, 1.5, clair, 0, y + 11.2, 0);
        k.add(new X.SphereGeometry(0.55, 14, 10), m(bronze, { metalness: 0.4 }), 0, y + 11.9, 0);
      } else if (/Stèle|Mémorial/i.test(t)) {
        const y = marches(2.6, 2);
        k.box(1.5, 2.1, 0.4, pierre, 0, y + 1.05, 0);
        k.box(1.7, 0.16, 0.6, clair, 0, y + 2.18, 0);
        k.box(1, 1.1, 0.03, m('#3b3a36'), 0, y + 1.2, 0.21);
      } else {
        // Monument aux morts et autres : obélisque sur emmarchement
        const y = marches(4.4), o = new X.CylinderGeometry(0.42, 0.85, 5.2, 4);
        k.box(2.2, 1.3, 2.2, pierre, 0, y + 0.65, 0);
        k.add(o, clair, 0, y + 3.9, 0, 0, Math.PI / 4);
        k.add(new X.ConeGeometry(0.42, 0.6, 4), clair, 0, y + 6.8, 0, 0, Math.PI / 4);
        for (const z of [-1, 1]) k.box(1.2, 0.8, 0.04, m('#3b3a36'), 0, y + 0.7, z * 1.11);
      }
    } else if (/Croix|Calvaire/.test(t)) {
      const y = marches(1.8, 2);
      k.box(0.7, 0.9, 0.7, pierre, 0, y + 0.45, 0);
      k.box(0.22, 2.9, 0.22, clair, 0, y + 2.3, 0);
      k.box(1.3, 0.22, 0.22, clair, 0, y + 2.9, 0);
    } else if (/Fontaine/.test(t)) {
      k.cyl(1.9, 0.55, clair, 0, 0.27, 0, 'y', 1.9, 28);
      k.cyl(1.65, 0.02, m('#5b8793', { roughness: 0.1 }), 0, 0.56, 0, 'y', 1.65, 28);
      k.cyl(0.28, 1.7, pierre, 0, 0.85, 0, 'y', 0.2, 12);
      k.cyl(0.35, 0.22, clair, 0, 1.75, 0, 'y', 0.85, 20);
    } else if (/Phare/.test(t)) {
      const h = p.h || 30;
      for (let i = 0; i < 6; i++) k.cyl(3.4 - i * 0.28, (h - 4) / 6, i % 2 ? rouge : blanc, 0, ((h - 4) * (i + 0.5)) / 6, 0, 'y', 3.12 - i * 0.28, 24);
      k.cyl(2.5, 0.4, metal, 0, h - 3.8, 0, 'y', 2.5, 24);
      k.cyl(1.4, 2.6, m('#e8f2f0', { roughness: 0.1, emi: '#ffe2a0', emissiveIntensity: 1 }), 0, h - 2.3, 0, 'y', 1.4, 16);
      k.add(new X.ConeGeometry(1.8, 1.3, 16), rouge, 0, h - 0.4, 0);
    } else if (/Cheminée/.test(t)) {
      const h = p.h || 35;
      k.cyl(1.5, h, m('#8a5d4c', { roughness: 0.9 }), 0, h / 2, 0, 'y', 0.95, 18);
      k.cyl(1.08, 0.7, clair, 0, h - 0.35, 0, 'y', 1.08, 18);
    } else if (/Eolienne|Éolienne/.test(t)) {
      const h = p.h || 80;
      k.cyl(1.9, h, blanc, 0, h / 2, 0, 'y', 1.1, 18);
      k.box(2.4, 2.4, 6, blanc, 0, h + 1, 0.6);
      for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3 + 0.3, l = h * 0.45; k.bar([0, h + 1, 3.8], [Math.sin(a) * l, h + 1 + Math.cos(a) * l, 3.8], 0.55, blanc); }
    } else if (/Antenne|hertzienne/.test(t)) {
      const h = p.h || 25;
      for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3, b = ((i + 1) * Math.PI * 2) / 3, q = (w, y, r) => [Math.sin(w) * r, y, Math.cos(w) * r]; k.bar(q(a, 0, 0.9), q(a, h, 0.35), 0.06, metal); for (let y = 0; y < h - 2; y += 2) k.bar(q(a, y, 0.9 - (0.55 * y) / h), q(b, y + 2, 0.9 - (0.55 * (y + 2)) / h), 0.03, metal); }
      for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; k.box(0.28, 2, 0.16, blanc, Math.sin(a) * 0.8, h - 1.5, Math.cos(a) * 0.8, a); }
    } else if (/Mât d'éclairage/.test(t)) {
      const h = p.h || 28;
      k.cyl(0.32, h, metal, 0, h / 2, 0, 'y', 0.16, 12);
      k.box(3, 0.7, 0.4, m('#f3ecd6', { roughness: 0.4, emi: '#ffe0a8', emissiveIntensity: 1.6 }), 0, h, 0);
    } else return null;
    return k.g;
  };

  const grue = (l) => {
    const k = new O.Kit(), a = l.p[0], b = l.p[l.p.length - 1], e = Math.max(8, Math.min(40, dist(a, b))), j = O.m('#c98a1e', { roughness: 0.6, metalness: 0.3 }), h = 24;
    for (const x of [-e / 2, e / 2]) for (const z of [-5, 5]) k.box(1, h, 1, j, x, h / 2, z);
    for (const z of [-5, 5]) k.box(e + 1, 1.2, 1, j, 0, h, z);
    for (const x of [-e / 2, e / 2]) k.box(1, 1, 10, j, x, h * 0.55, 0);
    k.box(e * 1.9, 1.4, 1.6, j, e * 0.35, h + 1.2, 0);
    k.bar([-e / 2, h, 0], [0, h + 13, 0], 0.4, j);
    k.bar([0, h + 13, 0], [e * 1.25, h + 1.6, 0], 0.14, j);
    k.box(3, 2.4, 2.4, O.m('#e8e6df'), e * 0.2, h - 1.2, 0);
    return { g: k.g, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, r: -Math.atan2(b[1] - a[1], b[0] - a[0]) };
  };

  /**
   * Tout ce qui précède pour une zone (env), réuni en un groupe. P place un point du plan dans la scène.
   * largeur(r) : emprise d'une rue ; bati(x, y) : vrai sous un bâtiment ; garde(x, y) : vrai si l'objet revient à cette zone.
   */
  const poser = (env, P, { largeur, bati, garde = () => true }) => {
    const g = new X.Group(), M = mats(), F = new Faces(), C = new Faces(), flot = new Faces(), k = new O.Kit(), L = env.L, bittes = [];
    if (env.e.length || env.ponts.length || env.ecl.length || env.mer?.zone(L)?.eau) {
      const vu = reperage(env, largeur);
      rives(env, vu, F, P, bittes);
      ponts(env, vu, F, C, P, largeur);
      ecluses(env, F, P);
    }
    for (const p of env.e) {
      if (!p[0].some((q) => q[0] > L[0] - 5 && q[0] < L[2] + 5) || !p[0].some((q) => q[1] > L[1] - 5 && q[1] < L[3] + 5)) continue;
      if (env.mer?.suitMaree(p, L)) continue; // l'avant-port appartient à la mer
      // L'eau suit le contour du bassin : elle ne doit pas déborder sous la plage voisine
      const forme = (l) => l.map((q) => { const [a, , b] = P(...q); return new X.Vector2(a, -b); }), s = new X.Shape(forme(p[0]));
      s.holes = p.slice(1).map((l) => new X.Path(forme(l)));
      const e = new X.Mesh(new X.ShapeGeometry(s).rotateX(-Math.PI / 2), M.eau);
      e.position.y = EAU;
      e.receiveShadow = true;
      g.add(e);
    }
    const fixe = F;
    for (const l of env.lin) {
      const m = l.p[l.p.length >> 1];
      if (!garde(...m)) continue;
      if (l.d === 'Ponton' || l.k === 'Barrage') {
        // Un ponton d'avant-port monte et descend avec la mer : ses hauteurs se comptent alors depuis l'eau
        const mobile = l.d === 'Ponton' && env.mer?.ds(...m) < 4, F = mobile ? flot : fixe, y = l.d === 'Ponton' ? (mobile ? 0.45 : EAU + 0.45) : 0.3, e = l.d === 'Ponton' ? 1.1 : 1.6, s = suivre(l.p, 12), at = (o, z, v) => P(o.x - o.v * z, o.y + o.u * z, v);
        for (let i = 1; i < s.length; i++) { const p = s[i - 1], q = s[i]; F.q(at(p, -e, y), at(q, -e, y), at(q, e, y), at(p, e, y), l.d === 'Ponton' ? teinte('#8d7a5e') : BETON); for (const z of [-e, e]) F.q(at(p, z, l.d === 'Ponton' ? y - 0.5 : FOND), at(q, z, l.d === 'Ponton' ? y - 0.5 : FOND), at(q, z, y), at(p, z, y), SOMBRE); }
      } else if (l.k === 'Mur') {
        for (let i = 1; i < l.p.length; i++) { const a = l.p[i - 1], b = l.p[i], d = dist(a, b) || 1, n = [(-(b[1] - a[1]) / d) * 0.2, ((b[0] - a[0]) / d) * 0.2], at = (p, z, y) => P(p[0] + n[0] * z, p[1] + n[1] * z, y); for (const z of [-1, 1]) F.q(at(a, z, 0), at(b, z, 0), at(b, z, 2), at(a, z, 2), PIERRE); F.q(at(a, -1, 2), at(b, -1, 2), at(b, 1, 2), at(a, 1, 2), BORD); }
      } else if (/^Portique/.test(l.k)) { const o = grue(l); o.g.position.set(...P(o.x, o.y)); o.g.rotation.y = o.r; k.g.add(o.g); }
    }
    for (const p of env.pts) {
      if (!garde(p.x, p.y) || (p.k === 'Monument' && bati(p.x, p.y))) continue;
      const o = petit(p);
      if (o) { o.position.set(...P(p.x, p.y)); o.rotation.y = p.ry ?? (p.x * 7) % 6.28; k.g.add(o); }
    }
    if (bittes.length) {
      const b = new X.InstancedMesh(new X.CylinderGeometry(0.2, 0.14, 0.55, 10), O.m('#2c3033', { roughness: 0.6, metalness: 0.5 }), bittes.length), m = new X.Matrix4();
      bittes.forEach((q, i) => b.setMatrixAt(i, m.makeTranslation(...P(q[0], q[1], 0.27))));
      b.castShadow = true;
      b.frustumCulled = false;
      g.add(b);
    }
    const radeaux = flot.mesh(M.uni);
    if (radeaux) { radeaux.userData.maree = 0; g.add(radeaux); }
    for (const m of [F.mesh(M.uni), C.mesh(M.chaussee)]) if (m) g.add(m);
    if (k.g.children.length) g.add(O.fusion(k.g));
    return g;
  };
  return { poser, fermer, dans, aire, suivre, Faces, mats, EAU, HAUT };
})();
