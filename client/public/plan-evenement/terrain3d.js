// Sols et éclairage public de la vue 3D : macadam, herbes, terrains de sport, lampadaires.
window.Terrain3D = (() => {
  const X = THREE, O = Objets;
  let graine = 7;
  const rnd = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
  const toile = (w, h, f) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    f(c.getContext('2d'), c.width, c.height);
    return c;
  };
  /** Dessine un motif qui se raccorde sur ses bords : tout ce qui dépasse d'un côté reparaît de l'autre. */
  const raccord = (n, x, y, r, f) => {
    for (const u of x < r ? [0, n] : x > n - r ? [0, -n] : [0]) for (const v of y < r ? [0, n] : y > n - r ? [0, -n] : [0]) f(x + u, y + v);
  };

  /** Pavage régulier en quinconce : lignes et dalles par côté du motif. */
  const paver = (g, n, tons, lignes, dalles) => {
    const h = n / lignes, w = n / dalles;
    g.fillStyle = '#8f8a7e'; g.fillRect(0, 0, n, n);
    for (let j = 0; j < lignes; j++) for (let i = -1; i < dalles; i++) { const x = i * w + (j % 2 ? w / 2 : 0); g.fillStyle = tons[((((i + dalles) % dalles) * 5 + j * 3) >> 1) % tons.length]; g.fillRect(x + 1, j * h + 1, w - 2, h - 2); if (i < 0) g.fillRect(x + n + 1, j * h + 1, w - 2, h - 2); }
    for (let i = 0; i < 24000; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(60,56,48,.12)' : 'rgba(255,255,255,.14)'; g.fillRect(rnd() * n, rnd() * n, 2, 2); }
  };
  /** Motifs de sol : [côté en mètres, dessin]. */
  const MOTIFS = {
    macadam: [12, (g, n) => {
      g.fillStyle = '#4e5052';
      g.fillRect(0, 0, n, n);
      for (let i = 0; i < 26; i++) {
        const r = 60 + rnd() * 130, a = 0.05 + rnd() * 0.07, t = rnd() < 0.5 ? '20,20,22' : '120,118,112';
        raccord(n, rnd() * n, rnd() * n, r, (x, y) => {
          const q = g.createRadialGradient(x, y, 0, x, y, r);
          q.addColorStop(0, `rgba(${t},${a})`);
          q.addColorStop(1, `rgba(${t},0)`);
          g.fillStyle = q;
          g.fillRect(x - r, y - r, 2 * r, 2 * r);
        });
      }
      // Gravillons clairs et creux sombres
      for (let i = 0; i < 52000; i++) {
        const v = rnd();
        g.fillStyle = v < 0.45 ? `rgba(18,18,20,${0.25 + rnd() * 0.4})` : v < 0.85 ? `rgba(150,148,142,${0.2 + rnd() * 0.4})` : `rgba(196,190,178,${0.3 + rnd() * 0.4})`;
        const s = 1.2 + rnd() * 2.6;
        g.fillRect(rnd() * n, rnd() * n, s, s * (0.7 + rnd() * 0.6));
      }
      // Fissures reprises au bitume
      g.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        let x = n * (0.15 + rnd() * 0.7), y = n * (0.15 + rnd() * 0.7), a = rnd() * 6.3;
        g.strokeStyle = 'rgba(24,24,26,.55)';
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 9; k++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); }
        g.stroke();
      }
    }],
    pelouse: [8, (g, n) => {
      g.fillStyle = '#5c6f3a';
      g.fillRect(0, 0, n, n);
      for (let i = 0; i < 60000; i++) {
        const x = rnd() * n, y = rnd() * n, a = rnd() * 6.3, l = 4 + rnd() * 6;
        g.strokeStyle = ['#42552a', '#4d6231', '#6b8044', '#7e8f50', '#8f9a5c', '#586c36'][(rnd() * 6) | 0];
        g.lineWidth = 0.8 + rnd();
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        g.stroke();
      }
      // Trèfle, mousse et pissenlits
      for (let i = 0; i < 90; i++) {
        const r = 6 + rnd() * 16;
        g.fillStyle = `rgba(${rnd() < 0.5 ? '58,84,40' : '128,134,78'},.28)`;
        raccord(n, rnd() * n, rnd() * n, r, (x, y) => { g.beginPath(); g.ellipse(x, y, r, r * 0.7, i, 0, 7); g.fill(); });
      }
      for (let i = 0; i < 130; i++) { g.fillStyle = rnd() < 0.6 ? '#d9d6b0' : '#d8b93a'; g.fillRect(rnd() * n, rnd() * n, 2.4, 2.4); }
    }],
    gazon: [6, (g, n) => {
      g.fillStyle = '#4c7a35';
      g.fillRect(0, 0, n, n);
      for (let i = 0; i < 46000; i++) {
        const x = rnd() * n, y = rnd() * n;
        g.strokeStyle = ['#44702f', '#508038', '#5a8a40', '#487533'][(rnd() * 4) | 0];
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + rnd() * 2 - 1, y + 3 + rnd() * 4);
        g.stroke();
      }
    }],
    sable: [9, (g, n) => {
      g.fillStyle = '#b39a70';
      g.fillRect(0, 0, n, n);
      for (let i = 0; i < 40; i++) {
        const r = 50 + rnd() * 150, t = rnd() < 0.5 ? '132,108,70' : '214,196,156', a = 0.06 + rnd() * 0.1;
        raccord(n, rnd() * n, rnd() * n, r, (x, y) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${t},${a})`); q.addColorStop(1, `rgba(${t},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); });
      }
      for (let i = 0; i < 60000; i++) { g.fillStyle = ['rgba(120,98,62,.35)', 'rgba(246,234,206,.45)', 'rgba(170,146,104,.4)'][(rnd() * 3) | 0]; const s = 1 + rnd() * 1.6; g.fillRect(rnd() * n, rnd() * n, s, s); }
      // Coquillages et débris de laisse
      for (let i = 0; i < 150; i++) { g.fillStyle = rnd() < 0.6 ? '#efe6d4' : '#6f5f48'; g.fillRect(rnd() * n, rnd() * n, 2 + rnd() * 2, 2 + rnd() * 2); }
    }],
    galets: [5, (g, n) => {
      g.fillStyle = '#6d685f';
      g.fillRect(0, 0, n, n);
      for (let i = 0; i < 5200; i++) {
        const r = 6 + rnd() * 11, v = 105 + rnd() * 95, a = rnd() * 6.3;
        g.fillStyle = `rgb(${v},${v * 0.97},${v * 0.91})`;
        raccord(n, rnd() * n, rnd() * n, 18, (x, y) => { g.beginPath(); g.ellipse(x, y, r, r * 0.7, a, 0, 7); g.fill(); });
      }
    }],
    dalles: [6, (g, n) => paver(g, n, ['#d6d1c5', '#cec9bc', '#dcd8cd', '#c9c3b6'], 12, 8)],
    dallesGrises: [6, (g, n) => paver(g, n, ['#a7a59e', '#9d9b95', '#afada6', '#a19e97'], 12, 8)],
    platier: [14, (g, n) => {
      g.fillStyle = '#5c574c';
      g.fillRect(0, 0, n, n);
      for (let i = 0; i < 900; i++) {
        const r = 12 + rnd() * 50, t = ['72,68,58', '104,98,86', '58,66,42', '84,90,58', '40,40,36'][(rnd() * 5) | 0], a = rnd() * 6.3;
        raccord(n, rnd() * n, rnd() * n, r, (x, y) => { g.fillStyle = `rgba(${t},.34)`; g.beginPath(); for (let k = 0; k < 7; k++) { const b = a + k * 0.9, e = r * (0.6 + ((i * (k + 3)) % 7) / 16); g.lineTo(x + Math.cos(b) * e, y + Math.sin(b) * e * 0.7); } g.fill(); });
      }
    }],
    litiere: [7, (g, n) => {
      g.fillStyle = '#54462f';
      g.fillRect(0, 0, n, n);
      for (let i = 0; i < 15000; i++) {
        g.fillStyle = ['#6d5636', '#45381f', '#7d6540', '#4d5a2e', '#5f6a38', '#8a7048', '#3a3020'][(rnd() * 7) | 0];
        g.save();
        g.translate(rnd() * n, rnd() * n);
        g.rotate(rnd() * 6.3);
        g.beginPath();
        g.ellipse(0, 0, 3 + rnd() * 4, 1.4 + rnd() * 2, 0, 0, 7);
        g.fill();
        g.restore();
      }
    }],
  };
  const faits = {};
  /** Remplissage d'un canevas à k pixels par mètre, calé sur les mètres du plan (origine o). */
  const pose = (c, nom, k, o) => {
    const [cote, f] = MOTIFS[nom], n = 1024;
    faits[nom] ||= toile(n, n, (g) => { graine = 7; f(g, n); });
    const q = c.createPattern(faits[nom], 'repeat'), e = (cote * k) / n;
    q.setTransform(new DOMMatrix([e, 0, 0, e, -o[0] * k, -o[1] * k]));
    return q;
  };

  /** Le même motif en texture répétée, pour les chaussées posées sur un pont. */
  const motif = (nom) => {
    faits[nom] ||= toile(1024, 1024, (g, n) => { graine = 7; MOTIFS[nom][1](g, n); });
    const t = new X.CanvasTexture(faits[nom]);
    t.encoding = X.sRGBEncoding;
    t.wrapS = t.wrapT = X.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };

  /** Taches d'herbe sèche ou drue, de quelques mètres, calées sur le plan pour que les deux niveaux de sol se raccordent. */
  const taches = (c, k, o, w, d) => {
    const h = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s) * 43758.5453; return v - Math.floor(v); };
    for (const [pas, force] of [[14, 0.34], [4, 0.24]]) {
      const x0 = Math.floor(o[0] / pas) - 1, y0 = Math.floor(o[1] / pas) - 1, nx = Math.ceil(w / pas) + 4, ny = Math.ceil(d / pas) + 4;
      const b = toile(nx, ny, (g) => {
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const v = h(x0 + i, y0 + j, pas);
          g.fillStyle = v < 0.5 ? `rgba(36,54,20,${(0.5 - v) * 2 * force})` : `rgba(176,166,92,${(v - 0.5) * 2 * force})`;
          g.fillRect(i, j, 1, 1);
        }
      });
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'medium';
      c.drawImage(b, (x0 * pas - o[0]) * k, (y0 * pas - o[1]) * k, nx * pas * k, ny * pas * k);
    }
  };

  /** Rectangle le plus serré autour d'un terrain : centre, angle du grand côté, longueur et largeur. */
  const cadre = (l) => {
    let best = null;
    for (let i = 1; i < l.length; i++) {
      const a = Math.atan2(l[i][1] - l[i - 1][1], l[i][0] - l[i - 1][0]), c = Math.cos(a), s = Math.sin(a);
      const u = l.map((p) => p[0] * c + p[1] * s), v = l.map((p) => -p[0] * s + p[1] * c);
      const u0 = Math.min(...u), u1 = Math.max(...u), v0 = Math.min(...v), v1 = Math.max(...v), aire = (u1 - u0) * (v1 - v0);
      if (!best || aire < best.aire) {
        const m = (u0 + u1) / 2, n = (v0 + v1) / 2, long = u1 - u0 >= v1 - v0;
        best = { aire, x: m * c - n * s, y: m * s + n * c, a: long ? a : a + Math.PI / 2, L: long ? u1 - u0 : v1 - v0, l: long ? v1 - v0 : u1 - u0 };
      }
    }
    return best;
  };
  /** Nature du terrain, d'après la BD TOPO. */
  const genreSport = (s) => {
    const t = `${s.n} ${s.d || ''}`;
    if (/Bassin/.test(t)) return 'bassin';
    if (/équestre/.test(t)) return 'sable';
    if (/Piste/.test(t)) return 'piste';
    if (/tennis/i.test(t)) return 'tennis';
    if (/football/.test(t)) return 'foot';
    if (/rugby/.test(t)) return 'rugby';
    if (/Petit/.test(t)) return 'dur';
    return 'herbe';
  };
  const TAPIS = { tennis: '#9c5238', dur: '#4f7a68', piste: '#9d4b38', sable: '#bfa877', bassin: '#4b9fb8' };

  /** Terrain de sport : revêtement, bandes de tonte et tracé réglementaire. */
  const sport = (c, s, k, o) => {
    const g = genreSport(s), f = cadre(s.p[0]), ax = () => c.setTransform(k, 0, 0, k, -o[0] * k, -o[1] * k);
    c.save();
    ax();
    c.beginPath();
    for (const r of s.p) { r.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); }
    c.setTransform(1, 0, 0, 1, 0, 0);
    const herbe = !TAPIS[g];
    c.fillStyle = herbe ? pose(c, 'gazon', k, o) : TAPIS[g];
    c.fill('evenodd');
    c.clip('evenodd');
    ax();
    c.translate(f.x, f.y);
    c.rotate(f.a);
    const L = f.L, l = f.l, T = Math.max(0.12, 1.1 / k);
    if (herbe) {
      const n = Math.max(2, Math.round(L / 5.5)), b = L / n;
      for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,190,.13)' : 'rgba(0,26,0,.15)'; c.fillRect(-L / 2 + i * b, -l / 2, b + 0.02, l); }
    }
    c.strokeStyle = '#f4f3ec';
    c.lineWidth = T;
    c.lineCap = 'butt';
    const R = (x, y, w, h) => c.strokeRect(x, y, w, h), S = (a, b, d, e) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }, C = (x, y, r, a = 0, b = 6.2832) => { c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
    const foot = mesures(g, f);
    if (g === 'foot') {
      const { A, B } = foot, e = Math.min(1, B / 34);
      R(-A, -B, 2 * A, 2 * B);
      S(0, -B, 0, B);
      C(0, 0, 9.15 * e);
      for (const v of [-1, 1]) {
        R(v > 0 ? A - 16.5 * e : -A, -20.16 * e, 16.5 * e, 40.32 * e);
        R(v > 0 ? A - 5.5 * e : -A, -9.16 * e, 5.5 * e, 18.32 * e);
        const o2 = Math.acos(5.5 / 9.15), m = v > 0 ? Math.PI : 0;
        C(v * (A - 11 * e), 0, 9.15 * e, m - o2, m + o2);
        C(v * (A - 11 * e), 0, 0.12);
        for (const u of [-1, 1]) { const q = v > 0 ? (u > 0 ? Math.PI : Math.PI / 2) : u > 0 ? -Math.PI / 2 : 0; C(v * A, u * B, 1, q, q + Math.PI / 2); }
        // Herbe usée devant les buts
        const q = c.createRadialGradient(v * (A - 3), 0, 0.5, v * (A - 3), 0, 6);
        q.addColorStop(0, 'rgba(134,112,66,.55)');
        q.addColorStop(1, 'rgba(134,112,66,0)');
        c.fillStyle = q;
        c.fillRect(v * (A - 3) - 6, -6, 12, 12);
      }
    } else if (g === 'rugby') {
      const { A, B } = foot, t = A - Math.min(10, A * 0.12);
      R(-A, -B, 2 * A, 2 * B);
      for (const u of [-t, t, 0]) S(u, -B, u, B);
      for (const u of [t - 22, -(t - 22)]) S(u, -B, u, B);
      c.setLineDash([3, 3]);
      for (const u of [-10, 10]) S(u, -B, u, B);
      c.setLineDash([]);
    } else if (g === 'tennis') {
      // Plusieurs courts côte à côte quand la parcelle est large
      const travers = L > 34 && l > 28, n = travers ? Math.max(1, Math.floor(L / 16.5)) : 1;
      for (let i = 0; i < n; i++) {
        c.save();
        if (travers) { c.translate(-L / 2 + ((i + 0.5) * L) / n, 0); c.rotate(Math.PI / 2); }
        const e = Math.min(1, ((travers ? l : L) - 3) / 23.77, ((travers ? L / n : l) - 1.5) / 10.97);
        c.scale(e, e);
        c.lineWidth = T;
        c.fillStyle = 'rgba(40,80,60,.0)';
        R(-11.885, -5.485, 23.77, 10.97);
        S(-11.885, -4.115, 11.885, -4.115);
        S(-11.885, 4.115, 11.885, 4.115);
        for (const u of [-6.4, 6.4]) S(u, -4.115, u, 4.115);
        S(-6.4, 0, 6.4, 0);
        c.lineWidth = Math.max(0.16, 1.4 / k);
        c.strokeStyle = '#20302c';
        S(0, -6.4, 0, 6.4);
        c.strokeStyle = '#f4f3ec';
        c.restore();
      }
    } else if (g === 'dur') {
      const A = L / 2 - 1, B = l / 2 - 1;
      R(-A, -B, 2 * A, 2 * B);
      S(0, -B, 0, B);
      C(0, 0, Math.min(1.8, B * 0.5));
      for (const v of [-1, 1]) C(v * A, 0, Math.min(6, B * 0.8), v > 0 ? Math.PI / 2 : -Math.PI / 2, v > 0 ? Math.PI * 1.5 : Math.PI / 2);
    } else if (g === 'piste') {
      // Couloirs : traits parallèles au bord
      c.setTransform(k, 0, 0, k, -o[0] * k, -o[1] * k);
      c.lineWidth = Math.max(0.06, 0.7 / k);
      for (const r of s.p) for (let i = 1; i < 6; i++) {
        const m = r.reduce((q, p) => [q[0] + p[0] / r.length, q[1] + p[1] / r.length], [0, 0]);
        c.beginPath();
        r.forEach((p, n) => { const d = Math.hypot(p[0] - m[0], p[1] - m[1]) || 1, e = 1 - ((r === s.p[0] ? 1 : -1) * i * 1.22) / d, q = [m[0] + (p[0] - m[0]) * e, m[1] + (p[1] - m[1]) * e]; n ? c.lineTo(...q) : c.moveTo(...q); });
        c.stroke();
      }
    }
    c.restore();
    return herbe;
  };
  /** Demi-longueur et demi-largeur de l'aire de jeu, dans les limites des règlements. */
  const mesures = (g, f) => ({ A: Math.min((f.L - 3) / 2, g === 'rugby' ? 61 : 55), B: Math.min((f.l - 3) / 2, g === 'rugby' ? 35 : 36) });

  /** Buts et poteaux, posés sur la scène. P : mètres du plan vers la scène. */
  const buts = (l, P) => {
    const G = new X.Group(), b = O.m('#f2f2ee', { roughness: 0.5 });
    for (const s of l) {
      const g = genreSport(s);
      if (g !== 'foot' && g !== 'rugby') continue;
      const f = cadre(s.p[0]), { A, B } = mesures(g, f), e = Math.min(1, B / 34), u = g === 'foot' ? A : A - Math.min(10, A * 0.12);
      for (const v of [-1, 1]) {
        const k = new O.Kit(), m = g === 'foot' ? 3.66 * e : 2.8, h = g === 'foot' ? 2.44 * e : 3;
        const haut = g === 'foot' ? h : 9;
        for (const z of [-m, m]) k.bar([0, 0, z], [0, haut, z], 0.06, b);
        k.bar([0, h, -m], [0, h, m], 0.06, b);
        if (g === 'foot') for (const z of [-m, m]) { k.bar([0, h, z], [v * 1.6, 0, z], 0.03, b); k.bar([0, 0, z], [v * 1.6, 0, z], 0.03, b); }
        if (g === 'foot') k.bar([v * 1.6, 0, -m], [v * 1.6, 0, m], 0.03, b);
        k.g.position.set(...P(f.x + Math.cos(f.a) * v * u, f.y + Math.sin(f.a) * v * u));
        k.g.rotation.y = -f.a;
        G.add(k.g);
      }
    }
    return O.fusion(G);
  };

  // ————— Grain vu de près —————
  /** Texture de détail en gris, de moyenne neutre : elle nuance la couleur du sol sans l'assombrir. */
  const detail = (f) => {
    const n = 512, c = toile(n, n, (g) => { graine = 31; f(g, n); }), g = c.getContext('2d'), d = g.getImageData(0, 0, n, n);
    let s = 0;
    for (let i = 0; i < d.data.length; i += 4) s += d.data[i];
    const e = 127.5 - s / (n * n);
    for (let i = 0; i < d.data.length; i += 4) d.data[i] = d.data[i + 1] = d.data[i + 2] = d.data[i] + e;
    g.putImageData(d, 0, 0);
    const t = new X.CanvasTexture(c);
    t.wrapS = t.wrapT = X.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const gris = (v) => `rgb(${v | 0},${v | 0},${v | 0})`;
  const brins = (nb, lg, ep, min, max) => (g, n) => {
    g.fillStyle = gris((min + max) / 2 - 30);
    g.fillRect(0, 0, n, n);
    g.lineCap = 'round';
    for (let i = 0; i < nb; i++) {
      const a = -1.57 + (rnd() - 0.5) * 2.2, l = lg * (0.5 + rnd()), v = min + ((max - min) * i) / nb + rnd() * 26;
      raccord(n, rnd() * n, rnd() * n, lg * 1.6, (x, y) => { g.strokeStyle = gris(v); g.lineWidth = ep * (0.6 + rnd() * 0.8); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.4, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); });
    }
  };
  let D = null;
  const details = () => (D ||= {
    // Macadam : cailloux concassés, serrés, avec un creux sombre autour de chacun
    mac: detail((g, n) => {
      g.fillStyle = gris(62);
      g.fillRect(0, 0, n, n);
      for (let i = 0; i < 5200; i++) {
        const r = 3 + rnd() * 6, v = 92 + rnd() * 88, a = rnd() * 6.3, m = 5 + ((rnd() * 3) | 0), k = Array.from({ length: m }, () => 0.7 + rnd() * 0.45);
        raccord(n, rnd() * n, rnd() * n, 12, (x, y) => {
          const forme = (q) => { g.beginPath(); k.forEach((e, j) => { const t = a + (j / m) * 6.283; g.lineTo(x + Math.cos(t) * r * e * q, y + Math.sin(t) * r * e * q); }); g.closePath(); };
          g.fillStyle = gris(48);
          forme(1.22);
          g.fill();
          g.fillStyle = gris(v);
          forme(1);
          g.fill();
        });
      }
    }),
    herbe: detail(brins(5200, 34, 3.4, 60, 190)),
    gazon: detail(brins(9000, 13, 2, 92, 165)),
  });

  // ————— Éclairage public —————
  const COM = { lampes: { value: null }, zoneL: { value: new X.Vector4(0, 0, 1, 1) }, nuitL: { value: 0 }, solL: { value: 0 } };
  const VS = 'varying vec3 vMonde;\n', VF = `#include <project_vertex>
vec4 pMonde=vec4(transformed,1.);
#ifdef USE_INSTANCING
pMonde=instanceMatrix*pMonde;
#endif
vMonde=(modelMatrix*pMonde).xyz;`;
  const FS = 'varying vec3 vMonde;uniform sampler2D lampes;uniform vec4 zoneL;uniform float nuitL,solL;\n', FF = `#include <emissivemap_fragment>
if(nuitL>0.){vec2 qL=(vMonde.xz-zoneL.xy)/zoneL.zw;totalEmissiveRadiance+=diffuseColor.rgb*texture2D(lampes,vec2(qL.x,1.-qL.y)).rgb*(1.-smoothstep(3.5,10.,vMonde.y-solL))*nuitL;}`;
  const eclairable = (s) => {
    Object.assign(s.uniforms, COM);
    s.vertexShader = VS + s.vertexShader.replace('#include <project_vertex>', VF);
    s.fragmentShader = FS + s.fragmentShader.replace('#include <emissivemap_fragment>', FF);
  };
  /** Rend sensibles aux lampadaires tous les matériaux d'un groupe. */
  const eclairer = (g) => g.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.isMeshStandardMaterial && !m.userData.lampe) { m.userData.lampe = true; m.onBeforeCompile = eclairable; m.needsUpdate = true; } });

  /** Matériau du sol : couleur, grain selon le genre (rouge macadam, vert herbe, bleu gazon ras ; rouge et bleu ensemble, sable, avec le vert pour l'humidité) et lampadaires. */
  const matSol = (map, genre) => {
    const m = new X.MeshStandardMaterial({ map, roughness: 0.93, envMapIntensity: 0.7, alphaTest: 0.5 }); // les plans d'eau sont découpés dans le sol
    m.userData.lampe = true;
    if (!genre) { m.onBeforeCompile = eclairable; return m; }
    m.userData.genre = genre;
    const d = details();
    m.onBeforeCompile = (s) => {
      eclairable(s);
      Object.assign(s.uniforms, { genreS: { value: genre }, niveauS: Mer3D.NIVEAU, macS: { value: d.mac }, herbeS: { value: d.herbe }, gazonS: { value: d.gazon } });
      s.fragmentShader = 'uniform float niveauS;uniform sampler2D genreS,macS,herbeS,gazonS;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
vec3 gS=texture2D(genreS,vUv).rgb;vec2 pS=vMonde.xz;
float sableS=min(gS.r,gS.b),mouilleS=min(gS.g,sableS);gS-=vec3(sableS,mouilleS,sableS);gS=max(gS,0.);
// La mer vient de se retirer juste au-dessus du bord de l'eau
mouilleS=max(mouilleS,sableS*smoothstep(niveauS+.45,niveauS+.12,vMonde.y));
// Sable : grain fin, rides laissées par la marée là où il est humide
float grainS=texture2D(gazonS,pS/.37).r*.6+texture2D(macS,pS.yx/.9).r*.4,ondeS=texture2D(macS,pS/9.).r*5.+texture2D(herbeS,pS/3.1).r*2.,ridesS=.5+.5*sin(dot(pS,vec2(.31,.95))*42.+ondeS),presS=1./(1.+pow(length(cameraPosition-vMonde)/16.,2.));
diffuseColor.rgb*=mix(1.,(.74+grainS*.52)*(1.+(ridesS-.5)*.34*presS*(.3+mouilleS)),sableS);
diffuseColor.rgb*=mix(1.,.62,mouilleS*sableS);
float dM=texture2D(macS,pS/1.1).r*.65+texture2D(macS,pS.yx/2.9+.3).r*.35,dH=texture2D(herbeS,pS/1.2).r*.6+texture2D(herbeS,pS.yx/3.7+.2).r*.4,dG=texture2D(gazonS,pS/.8).r*.7+texture2D(gazonS,pS.yx/2.3).r*.3;
diffuseColor.rgb*=mix(1.,.72+dM*.56,clamp(1.-gS.r-gS.g-gS.b-sableS,0.,1.))*mix(1.,dM*2.,gS.r)*mix(1.,dH*2.,gS.g)*mix(1.,dG*2.,gS.b);`)
        // Le sable mouillé luit au ras de l'eau
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.34,mouilleS*mouilleS*sableS);');
    };
    return m;
  };

  /**
   * Lampadaires le long des rues bâties, un tous les 26 m, alternés d'un trottoir à l'autre. Leur place est supposée :
   * l'IGN ne les relève pas. libre(x, y) : pas de bâtiment à cet endroit ; bati : emprises des bâtiments.
   */
  const lampadaires = (rues, largeur, bati, libre, L, releves = []) => {
    const cases = new Set(), l = [], K = (x, y) => Math.floor(x / 30) * 10007 + Math.floor(y / 30);
    for (const b of bati) for (let x = b.x0 - 30; x <= b.x1 + 30; x += 30) for (let y = b.y0 - 30; y <= b.y1 + 30; y += 30) cases.add(K(x, y));
    const pris = new Map();
    // Lampadaires relevés un à un par OpenStreetMap : chacun éclaire vers la chaussée la plus proche
    const G = 48, vrais = new Map(), grille = new Map(), Kg = (x, y) => Math.floor(x / G) * 10007 + Math.floor(y / G);
    if (releves.length) for (const r of rues) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)); for (let j = 0; j <= n; j++) { const q = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n], k = Kg(...q); grille.has(k) ? grille.get(k).push(q) : grille.set(k, [q]); } }
    for (const [x, y] of releves) {
      if (x < L[0] || y < L[1] || x > L[2] || y > L[3]) continue;
      const k = Kg(x, y); vrais.has(k) ? vrais.get(k).push([x, y]) : vrais.set(k, [[x, y]]);
      if (!libre(x, y)) continue;
      let d = 16, c = null;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of grille.get(Kg(x + a * G, y + b * G)) || []) { const e = Math.hypot(q[0] - x, q[1] - y); if (e < d) { d = e; c = q; } }
      const v = c && d > 0.4 ? [(c[0] - x) / d, (c[1] - y) / d] : [Math.cos(x), Math.sin(x)], o = Math.min(3, d);
      l.push({ c: [x + v[0] * o, y + v[1] * o], pied: [x, y], a: Math.atan2(v[1], v[0]) });
    }
    const sur = (c) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((vrais.get(Kg(c[0] + a * G, c[1] + b * G)) || []).some((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < 45)) return true; return false; };
    let cote = 1;
    for (const r of rues) {
      const seg = r.p.slice(1).map((q, i) => ({ p: r.p[i], q, d: Math.hypot(q[0] - r.p[i][0], q[1] - r.p[i][1]) })), total = seg.reduce((a, s) => a + s.d, 0);
      const n = Math.round(total / 26) || (total > 13 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        let t = ((i + 0.5) * total) / n, s = 0;
        while (s < seg.length - 1 && t > seg[s].d) t -= seg[s++].d;
        const { p, q, d } = seg[s], u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], c = [p[0] + u[0] * t, p[1] + u[1] * t], e = largeur(r) / 2 + 0.7;
        if (!d || c[0] < L[0] || c[1] < L[1] || c[0] > L[2] || c[1] > L[3] || !cases.has(K(...c))) continue;
        const v = [Math.floor(c[0] / 14), Math.floor(c[1] / 14)];
        let trop = false;
        for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((pris.get((v[0] + a) * 10007 + v[1] + b) || []).some((o) => Math.hypot(o[0] - c[0], o[1] - c[1]) < 14)) trop = true;
        if (trop || sur(c)) continue; // là où les vrais lampadaires sont relevés, on n'en imagine pas
        const kv = v[0] * 10007 + v[1];
        pris.set(kv, [...(pris.get(kv) || []), c]);
        cote = -cote;
        const place = [cote, -cote].map((z) => [c[0] - u[1] * e * z, c[1] + u[0] * e * z, z]).find((z) => libre(z[0], z[1]));
        // Sans place au sol, la lumière reste : le luminaire est alors supposé fixé en façade
        l.push({ c, pied: place ? [place[0], place[1]] : null, a: place ? Math.atan2(c[1] - place[1], c[0] - place[0]) : 0 });
      }
    }
    return l;
  };

  /**
   * Éclairage public. La carte de lumière couvre 1 440 m de côté autour du promeneur ; elle est redessinée quand il approche
   * de son bord ou quand un quartier s'ajoute, et seulement la nuit.
   */
  const eclairage = (sc, P, largeur) => {
    const w = 1440, h = 1440, k = 1.5, quartiers = new Map();
    let nuit = 0, L = [0, 0, w, h], perime = true;
    const carte = toile(w * k, h * k, () => {}), tex = new X.CanvasTexture(carte);
    const peindre = () => {
      perime = false;
      const g = carte.getContext('2d'), cw = carte.width, ch = carte.height, dans = (c, m) => c[0] > L[0] - m && c[1] > L[1] - m && c[0] < L[2] + m && c[1] < L[3] + m;
      const l = [...quartiers.values()].flatMap((q) => q.l).filter((e) => dans(e.c, 20)), rues = [...quartiers.values()].flatMap((q) => q.rues).filter((r) => r.p.some((p) => dans(p, 150)));
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#000';
      g.fillRect(0, 0, cw, ch);
      g.globalCompositeOperation = 'lighter';
      for (const { c, pied, a } of l) {
        const x = ((pied ? pied[0] + Math.cos(a) * 1.4 : c[0]) - L[0]) * k, y = ((pied ? pied[1] + Math.sin(a) * 1.4 : c[1]) - L[1]) * k, r = 17 * k, q = g.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, 'rgb(255,208,140)');
        q.addColorStop(0.18, 'rgb(214,166,104)');
        q.addColorStop(0.45, 'rgb(96,71,42)');
        q.addColorStop(0.75, 'rgb(28,20,12)');
        q.addColorStop(1, 'rgb(0,0,0)');
        g.fillStyle = q;
        g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
      // La lumière reste dans la rue : les immeubles protègent les cours
      g.globalCompositeOperation = 'multiply';
      g.filter = `blur(${2.5 * k}px)`; // un seul flou, sur le tracé complet
      g.drawImage(toile(cw, ch, (m) => {
        m.fillStyle = '#000';
        m.fillRect(0, 0, cw, ch);
        m.strokeStyle = '#fff';
        m.lineCap = m.lineJoin = 'round';
        m.setTransform(k, 0, 0, k, -L[0] * k, -L[1] * k);
        for (const r of rues) { m.lineWidth = largeur(r) + 15; m.beginPath(); r.p.forEach((p, i) => (i ? m.lineTo(...p) : m.moveTo(...p))); m.stroke(); }
      }), 0, 0);
      g.filter = 'none';
      g.globalCompositeOperation = 'source-over';
      g.strokeStyle = '#000';
      g.lineWidth = 4;
      g.strokeRect(0, 0, cw, ch);
      tex.needsUpdate = true;
      COM.zoneL.value.set(...(([x, , z]) => [x, z])(P(L[0], L[1])), w, h);
    };
    COM.lampes.value = tex;
    const k3 = new O.Kit(), fer = O.m('#3a4045', { roughness: 0.5, metalness: 0.6 }), verre = new X.MeshStandardMaterial({ color: '#f4ead2', emissive: '#ffcf8a', emissiveIntensity: 0, roughness: 0.4 });
    k3.cyl(0.085, 6.4, fer, 0, 3.2, 0, 'y', 0.05, 7);
    k3.cyl(0.13, 0.9, fer, 0, 0.45, 0, 'y', 0.12, 7);
    k3.bar([0, 6.3, 0], [1.35, 6.75, 0], 0.035, fer);
    k3.box(0.75, 0.1, 0.26, fer, 1.45, 6.8, 0);
    k3.box(0.62, 0.05, 0.2, verre, 1.45, 6.73, 0);
    const M = new X.Matrix4(), q = new X.Quaternion(), Y = new X.Vector3(0, 1, 0), un = new X.Vector3(1, 1, 1);
    const pieces = O.fusion(k3.g).children.slice();
    for (const o of pieces) o.geometry.userData.commun = true;
    const rond = new X.CanvasTexture(toile(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,236,200,1)'); r.addColorStop(0.2, 'rgba(255,206,130,.55)'); r.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
    const mp = new X.PointsMaterial({ map: rond, size: 3.4, transparent: true, depthWrite: false, blending: X.AdditiveBlending, fog: false, opacity: 0, visible: false });
    /** l : lampadaires du quartier, rues : ses rues. */
    const ajouter = (cle, l, rues) => {
      const g = new X.Group(), pieds = l.filter((e) => e.pied);
      if (pieds.length) {
        for (const o of pieces) {
          const m = new X.InstancedMesh(o.geometry, o.material, pieds.length);
          pieds.forEach((e, i) => { M.compose(new X.Vector3(...P(...e.pied)), q.setFromAxisAngle(Y, -e.a), un); m.setMatrixAt(i, M); });
          m.castShadow = true;
          m.frustumCulled = false;
          g.add(m);
        }
        // Halo autour de chaque lampe
        const gp = new X.BufferGeometry();
        gp.setAttribute('position', new X.Float32BufferAttribute(pieds.flatMap((e) => P(e.pied[0] + Math.cos(e.a) * 1.45, e.pied[1] + Math.sin(e.a) * 1.45, 6.65)), 3));
        g.add(new X.Points(gp, mp));
        eclairer(g);
      }
      sc.add(g);
      quartiers.set(cle, { l, rues, g });
      perime = true;
      force(nuit);
    };
    const retirer = (cle) => { const q3 = quartiers.get(cle); if (!q3) return; sc.remove(q3.g); q3.g.children.forEach((o) => o.geometry.userData.commun || o.geometry.dispose()); quartiers.delete(cle); };
    const force = (n) => {
      nuit = n;
      const f = Math.max(0, Math.min(1, (n - 0.35) / 0.3));
      if (f > 0 && perime) peindre();
      COM.nuitL.value = f * 3.4;
      verre.emissiveIntensity = f * 3;
      mp.opacity = f * 0.8;
      mp.visible = f > 0;
    };
    /** Recentre la carte de lumière sur le point (x, y) s'il s'approche de son bord. */
    const centrer = (x, y) => {
      COM.solL.value = Relief.alt(x, y); // la portée d'un lampadaire se compte depuis la rue
      if (Math.abs(x - (L[0] + L[2]) / 2) < 330 && Math.abs(y - (L[1] + L[3]) / 2) < 330) return;
      const a = Math.round(x) - w / 2, b = Math.round(y) - h / 2;
      L = [a, b, a + w, b + h];
      perime = true;
      force(nuit);
    };
    return { ajouter, retirer, force, centrer, fermer: () => { tex.dispose(); rond.dispose(); for (const o of pieces) o.geometry.dispose(); COM.lampes.value = null; COM.nuitL.value = 0; } };
  };
  return { pose, motif, cadre, taches, sport, buts, matSol, eclairable, eclairer, lampadaires, eclairage };
})();
