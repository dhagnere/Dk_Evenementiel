/*
 * Dunes et haut de plage. Le relief leur donne leur forme (relief3d.js) ; ce fichier les reconnaît et les habille de sable et d'oyats.
 * Une dune se lit à trois signes réunis : la mer toute proche, un sol bosselé, et du sable sur la photo aérienne.
 */
window.Dunes3D = (() => {
  const X = THREE, PAS = 2;
  const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  /** Moyenne d'une grille dans un carré de côté 2r + 1. */
  const flou = (v, w, h, r) => {
    const t = new Float32Array(w * h), o = new Float32Array(w * h);
    for (let j = 0; j < h; j++) { let s = 0; for (let i = -r; i < w; i++) { if (i + r < w) s += v[j * w + i + r]; if (i - r - 1 >= 0) s -= v[j * w + i - r - 1]; if (i >= 0) t[j * w + i] = s / (Math.min(w - 1, i + r) - Math.max(0, i - r) + 1); } }
    for (let i = 0; i < w; i++) { let s = 0; for (let j = -r; j < h; j++) { if (j + r < h) s += t[(j + r) * w + i]; if (j - r - 1 >= 0) s -= t[(j - r - 1) * w + i]; if (j >= 0) o[j * w + i] = s / (Math.min(h - 1, j + r) - Math.max(0, j - r) + 1); } }
    return o;
  };

  /** Cherche le sable d'une zone. Pose env.dune (masque, un point tous les 2 m) et env.oyats (touffes [x, y, taille]) ; l'herbe n'y pousse plus en pelouse. */
  const relever = (env, largeur) => {
    const m = env.mer, L = env.L;
    delete env.dune;
    env.oyats = [];
    if (!m || !env.photo) return;
    const w = (L[2] - L[0]) / PAS, h = (L[3] - L[1]) / PAS;
    let pres = false;
    for (let x = L[0]; x <= L[2] && !pres; x += 80) for (let y = L[1]; y <= L[3]; y += 80) if (m.dSable(x, y) < 1100 && m.ds(x, y) > 0) { pres = true; break; }
    if (!pres) return;
    const [, pc] = toile(w, h);
    pc.imageSmoothingQuality = 'high';
    pc.drawImage(env.photo, 0, 0, w, h);
    const pix = pc.getImageData(0, 0, w, h).data;
    // Tout ce qui est bâti, roulant ou aménagé reste tel quel
    const [, oc] = toile(w, h), forme = (s) => { oc.beginPath(); for (const r of s) { r.forEach((p, i) => (i ? oc.lineTo(...p) : oc.moveTo(...p))); oc.closePath(); } };
    oc.setTransform(1 / PAS, 0, 0, 1 / PAS, -L[0] / PAS, -L[1] / PAS);
    oc.lineJoin = 'round';
    for (const b of env.b) { forme(b.p); oc.fill('evenodd'); oc.lineWidth = 5; oc.stroke(); }
    for (const s of [...(env.e || []), ...(env.parc || []), ...(env.sport || []).map((q) => q.p), ...(env.dalles || []).map((d) => [d.c])]) { forme(s); oc.fill('evenodd'); }
    for (const r of env.r) { const sentier = /^(Sentier|Escalier|Chemin)/.test(r.t); oc.lineWidth = sentier ? 2 : largeur(r) + 5; oc.beginPath(); r.p.forEach((p, i) => (i ? oc.lineTo(...p) : oc.moveTo(...p))); oc.stroke(); }
    const occ = oc.getImageData(0, 0, w, h).data, n = w * h, libre = new Uint8Array(n), lum = new Float32Array(n), sable = new Float32Array(n), vert = new Uint8Array(n), z = new Float32Array(n), q = new Float32Array(n);
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
      const x = L[0] + (i + 0.5) * PAS, y = L[1] + (j + 0.5) * PAS, r = pix[k * 4], g = pix[k * 4 + 1], b = pix[k * 4 + 2];
      z[k] = Relief.alt(x, y);
      lum[k] = (r + g + b) / 3;
      q[k] = m.dSable(x, y);
      libre[k] = occ[k * 4 + 3] < 90 && m.ds(x, y) > 6 && q[k] >= 1 && q[k] < 1100 ? 1 : 0;
      sable[k] = libre[k] && r > 128 && r - b > 20 && r >= g * 0.99 ? 1 : 0;
      vert[k] = g >= r * 0.96 && g > b * 1.1 && g < 190 ? 1 : 0;
    }
    // Haut de plage : de proche en proche depuis le sable découvert, jusqu'à ce qu'une digue, un mur ou un revêtement gris l'arrête
    const plage = new Uint8Array(n), suite = [], chaud = new Float32Array(n);
    for (let k = 0; k < n; k++) chaud[k] = pix[k * 4] - pix[k * 4 + 2];
    const tiede = flou(chaud, w, h, 2);
    for (let k = 0; k < n; k++) if (q[k] < 1 && occ[k * 4 + 3] < 90) suite.push(k);
    while (suite.length) {
      const k = suite.pop(), i = k % w;
      for (const o of [i ? k - 1 : -1, i < w - 1 ? k + 1 : -1, k - w, k + w]) if (o >= 0 && o < n && !plage[o] && libre[o] && q[o] < 130 && tiede[o] > 3 && Math.abs(z[o] - z[k]) < 0.7) { plage[o] = 1; suite.push(o); }
    }
    const part = flou(sable, w, h, 10), proche = flou(sable, w, h, 3), v = new Float32Array(n);
    for (let j = 2, k; j < h - 2; j++) for (let i = 2; i < w - 2; i++) {
      k = j * w + i;
      if (!libre[k]) continue;
      if (plage[k] || (q[k] < 260 && proche[k] > 0.45)) { v[k] = 1; continue; } // sec par toutes les marées
      if (part[k] < 0.1) continue;
      let a = 99, b = -99;
      for (let d = -2; d < 3; d += 2) for (let c = -2; c < 3; c += 2) { const t = z[k + d * w + c]; a = Math.min(a, t); b = Math.max(b, t); }
      if (b - a > 0.6) v[k] = 1;
    }
    // L'oyat tient les pentes et les crêtes : sur la photo, des taches plus sombres ou plus vertes que le sable d'à côté
    const clair = flou(lum, w, h, 12), tache = flou(lum, w, h, 1), doux = flou(v, w, h, 3), [masque, mc] = toile(w, h), d = mc.createImageData(w, h);
    let total = 0, gr = 17;
    const rnd = () => (gr = (gr * 16807) % 2147483647) / 2147483647, touffes = [];
    for (let k = 0; k < n; k++) {
      if (!libre[k] || doux[k] < 0.3) continue;
      total++;
      d.data.set([255, 255, 255, Math.min(255, (doux[k] - 0.3) * 900)], k * 4);
      if (plage[k] && z[k] < 3 ? !vert[k] : proche[k] < 0.08 || (!vert[k] && tache[k] > clair[k] - 5)) continue; // sous 3 m au-dessus de la haute mer, c'est encore la plage
      const x = L[0] + (k % w) * PAS, y = L[1] + Math.floor(k / w) * PAS, loin = x < -120 || x > 760 || y < -120 || y > 600;
      if (loin && rnd() > 0.3) continue;
      for (let t = 0; t < 2; t++) touffes.push([x + rnd() * PAS, y + rnd() * PAS, 0.7 + rnd() * 0.65]);
    }
    if (total < 60) return;
    mc.putImageData(d, 0, 0);
    env.dune = masque;
    // Les mêmes touffes à chaque ouverture, clairsemées également quand il y en a trop
    const max = Appareil.leger ? 1500 : 15000, saut = Math.max(1, touffes.length / max);
    for (let i = 0; i < touffes.length; i += saut) env.oyats.push(touffes[Math.floor(i)]);
    if (env.herbe) { if (!env.herbe.getContext) { const [c, t] = toile(env.herbe.width, env.herbe.height); t.drawImage(env.herbe, 0, 0); env.herbe = c; } const g = env.herbe.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.drawImage(masque, 0, 0, env.herbe.width, env.herbe.height); g.restore(); }
  };

  /** Touffe d'oyats : une gerbe de longues feuilles courbes, d'un vert passé. */
  let gerbe = null;
  const touffe = () => {
    if (gerbe) return gerbe;
    let g = 5;
    const rnd = () => (g = (g * 16807) % 2147483647) / 2147483647, p = [], n = [], c = [];
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + rnd() * 0.5, e = 0.25 + rnd() * 0.55, h = 0.75 + rnd() * 0.35, u = Math.cos(a), v = Math.sin(a), l = 0.03 + rnd() * 0.02, x0 = (rnd() - 0.5) * 0.2, z0 = (rnd() - 0.5) * 0.2;
      const at = (t, s) => [x0 + u * e * t * t - v * l * s * (1 - t * 0.8), h * (t - 0.28 * t * t * e * 1.6), z0 + v * e * t * t + u * l * s * (1 - t * 0.8)];
      for (const [t0, t1] of [[0, 0.5], [0.5, 1]]) for (const [t, s] of [[t0, -1], [t0, 1], [t1, 1], [t0, -1], [t1, 1], [t1, -1]]) { p.push(...at(t, s)); n.push(u * 0.4, 0.85, v * 0.4); const f = 0.55 + t * 0.55; c.push(f, f, f * (1 - t * 0.12)); }
    }
    gerbe = new X.BufferGeometry();
    for (const [k, t] of [['position', p], ['normal', n], ['color', c]]) gerbe.setAttribute(k, new X.Float32BufferAttribute(t, 3));
    gerbe.userData.commun = true;
    return gerbe;
  };
  /** Oyats d'une zone, en une seule pièce ; Ps pose un point sur le sol. */
  const planter = (env, Ps) => {
    if (!env.oyats?.length) return null;
    const m = new X.InstancedMesh(touffe(), new X.MeshStandardMaterial({ vertexColors: true, side: X.DoubleSide, roughness: 1, envMapIntensity: 0.6 }), env.oyats.length), M = new X.Matrix4(), q = new X.Quaternion(), Y = new X.Vector3(0, 1, 0), c = new X.Color();
    env.oyats.forEach(([x, y, t], i) => { M.compose(new X.Vector3(...Ps(x, y, -0.05)), q.setFromAxisAngle(Y, (x * 13 + y * 7) % 6.283), new X.Vector3(t * 1.5, t, t * 1.5)); m.setMatrixAt(i, M); m.setColorAt(i, c.setHSL(0.16 + (Math.abs(x * 31) % 1) * 0.06, 0.34, 0.25 + (Math.abs(y * 17) % 1) * 0.1)); });
    m.castShadow = false;
    m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  };
  return { relever, planter };
})();
