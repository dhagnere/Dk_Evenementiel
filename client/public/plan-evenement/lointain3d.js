/*
 * Bâtiments vus de loin : quelques faces par immeuble, mais la silhouette, la couleur, les étages et les devantures de la version
 * détaillée (vue3d.js, facades3d.js). Quand on s'approche, le détail vient donc se poser sur un volume déjà juste, au lieu de le remplacer.
 * Contient aussi le fondu entre les deux dessins.
 */
window.Lointain3D = (() => {
  const X = THREE, O = Objets, FC = Facades3D, OU = Ouvrages3D, ED = Edifices3D;
  /** Clarté moyenne des textures de mur proches (brique, crépi), pour que la même teinte se lise de près et de loin. */
  const BRIQUE = [0.74, 0.69, 0.65], CREPI = [0.83, 0.83, 0.82];
  /** Points par mètre de la photo posée sur les toits lointains. */
  const KT = Appareil.leger ? 0.7 : 1.4;
  const cote = (p, u, v) => p[0] * u + p[1] * v + p[2];

  /**
   * Toit réduit à l'essentiel d'après les pans du LiDAR : plat à sa hauteur médiane, ou deux versants de part et d'autre du faîtage.
   * Rend { h } ou { h : hauteur moyenne, bas, faite, n : direction de la pente, o : position du faîtage, a, z : bords }.
   */
  const reduire = (b) => {
    if (b.toitLoin) return b.toitLoin;
    const t = b.toit;
    if (!t?.pans.length || !t.dans) return { h: b.h };
    const H = [], pas = Math.max(1, Math.floor(Math.sqrt((t.l * t.h) / 700)));
    let pu = 0, pv = 0, pente = 0;
    for (let j = 0; j < t.h; j += pas) for (let i = 0; i < t.l; i += pas) {
      const c = j * t.l + i, a = t.pans[t.lab[c]];
      if (!t.dans[c] || !a) continue;
      const u = t.u0 + (i + 0.5) * t.pas, v = t.v0 + (j + 0.5) * t.pas, g = Math.hypot(a[0], a[1]);
      H.push([Math.max(0.5, cote(a, u, v)), u, v]);
      if (g > 0.25 && g < 3) { pente++; pu += Math.abs(a[0]) / g; pv += Math.abs(a[1]) / g; }
    }
    if (H.length < 4) return (b.toitLoin = { h: b.h });
    const T = H.map((q) => q[0]).sort((p, q) => p - q), q = (f) => T[Math.floor((T.length - 1) * f)], plat = { h: q(0.5) };
    const s = Math.max(pu, pv) / (pente || 1);
    if (pente < H.length * 0.45 || s < 0.86 || q(0.96) - q(0.06) < 1.2 || b.p.length > 1) return (b.toitLoin = plat);
    // Le faîtage : là où se trouvent les points les plus hauts, dans le sens de la pente
    const k = pu > pv ? 1 : 2, faite = q(0.96), hauts = H.filter((e) => e[0] > faite - 0.45), R = t.R[0].map((p) => p[k - 1]), a = Math.min(...R), z = Math.max(...R);
    const o = Math.max(a + 0.05, Math.min(z - 0.05, hauts.reduce((n, e) => n + e[k], 0) / hauts.length)), bord = H.filter((e) => e[k] - a < 1.2 || z - e[k] < 1.2).map((e) => e[0]).sort((p, n) => p - n);
    const bas = bord.length ? Math.min(faite - 0.5, bord[bord.length >> 1]) : q(0.06);
    return (b.toitLoin = { h: (bas + faite) / 2, bas, faite, n: k === 1 ? [t.ca, t.sa] : [-t.sa, t.ca], o, a, z });
  };
  const hauteurEn = (r, p) => { if (!r.n) return r.h; const w = p[0] * r.n[0] + p[1] * r.n[1]; return r.faite - (r.faite - r.bas) * (w < r.o ? (r.o - w) / (r.o - r.a || 1) : (w - r.o) / (r.z - r.o || 1)); };
  /** Nombre d'étages, comme le compte facades3d.js. */
  const etages = (b, h) => { const c = h - 0.35; return b.et && c / b.et > 2.35 && c / b.et < 4 ? b.et : Math.max(1, Math.round(c / (b.st === 'ville' && (!b.an || b.an < 1945) ? 3.15 : 2.85))); };
  const travee = (b) => (b.st === 'barre' ? 3.1 : b.st === 'ville' && (!b.an || b.an < 1950) ? 2.05 : b.st && b.st !== 'recon' ? 2.9 : 3);

  /** o : outils de la vue (vue3d.js). Rend la fonction qui dessine une liste de bâtiments d'un quartier. */
  const creer = ({ P: P0, Faces, ms, tx, cv, FEN, LUEUR, eclairable, col, teinteMur, cxm, cym, site }) => {
    const fac = O.texture('loin', 512, 512, (g) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 2; y++) for (let q = 0; q < 2; q++) {
        const a = q * 256, b = y * 256;
        g.fillStyle = '#ece7dc'; g.fillRect(a + 72, b + 48, 112, 148);
        const e = g.createLinearGradient(0, b + 60, 0, b + 188); e.addColorStop(0, '#7f95a1'); e.addColorStop(1, '#46565f');
        g.fillStyle = e; g.fillRect(a + 82, b + 58, 92, 130);
        g.fillStyle = '#dcdad4'; g.fillRect(a + 124, b + 58, 8, 130); g.fillRect(a + 82, b + 100, 92, 5);
        g.fillStyle = 'rgba(40,34,28,.35)'; g.fillRect(a + 72, b + 196, 112, 6); // ombre sous l'appui
      }
    }, 1);
    fac.anisotropy = 16;
    const MF = ms({ map: fac, vertexColors: true, roughness: 0.9 });
    MF.userData.lampe = true;
    MF.onBeforeCompile = (s) => {
      eclairable(s); Object.assign(s.uniforms, FEN);
      s.fragmentShader = 'uniform float partF,forceF;\n' + LUEUR + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec2 cF=floor(vUv*2.),qF=fract(vUv*2.);float rF=fract(sin(dot(cF,vec2(12.9898,78.233)))*43758.5453);if(qF.x>.32&&qF.x<.69&&qF.y>.27&&qF.y<.76)totalEmissiveRadiance+=lueur(fract(rF*31.7))*step(rF,partF)*forceF;');
    };
    const UNI = [[0.01, 0.01], [0.02, 0.01], [0.02, 0.02], [0.01, 0.02]], VITRE = col('#4a5a63'), SOCLE = col('#7d766b');
    return (l, env) => {
      const w = new Faces(), toits = new Faces(), G = new X.Group(), vol = new X.Group(), L = env.L, LW = L[2] - L[0], LD = L[3] - L[1];
      const mt = env.toit ||= Object.assign(ms({ roughness: 0.95, map: Appareil.jeter(tx(cv(LW * KT, LD * KT, (c, cw, ch) => { c.filter = 'saturate(.95) brightness(.76) contrast(.95)'; c.drawImage(env.photo, 0, 0, cw, ch); }))) }), { userData: { propre: true } });
      const uvT = (p) => [(p[0] - L[0]) / LW, 1 - (p[1] - L[1]) / LD];
      for (const b of l) {
        const y0 = b.base || 0, P = (x, y, h = 0) => P0(x, y, h + y0); // chaque bâtiment part de son propre rez-de-chaussée
        Relief.socle(b, (p, q, a, z) => w.q(P(...p, a), P(...q, a), P(...q, z), P(...p, z), SOCLE, UNI));
        if (b.mon) { const v = Monuments3D.dessiner(b, { P, loin: true }); if (v) vol.add(v); continue; }
        if (b.g || b.clo) { const v = ED.volumes(b, { P, loin: true }); if (v) vol.add(v); if (b.g === 'tribune') continue; }
        const f = b.digue?.f, mat = f && Digue3D.mur(f.b), brique = mat ? mat.t === 'brique' : !b.mat || /brique/.test(b.mat);
        const t = b.verre ? col('#9db0b5') : (mat ? col(mat.c) : teinteMur(b)).map((v, i) => v * (brique ? BRIQUE : CREPI)[i]);
        const r = reduire(b), H = (p) => hauteurEn(r, p), nu = ED.AVEUGLE.test(b.g || '') || b.st === 'annexe' || r.h < 2.6, voisins = l.filter((o) => o !== b && o.x0 < b.x1 + 1 && o.x1 > b.x0 - 1 && o.y0 < b.y1 + 1 && o.y1 > b.y0 - 1);
        const W = (p) => p[0] * r.n[0] + p[1] * r.n[1] - r.o;
        b.p.forEach((ring, ri) => {
          let ar = 0;
          ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; ar += p[0] * q[1] - q[0] * p[1]; });
          const pts = (ar > 0) === (ri === 0) ? [...ring].reverse() : ring;
          pts.forEach((p, i) => {
            const q = pts[(i + 1) % pts.length], l0 = Math.hypot(q[0] - p[0], q[1] - p[1]);
            if (l0 < 0.1) return;
            const d = [(q[0] - p[0]) / l0, (q[1] - p[1]) / l0], no = [-d[1], d[0]], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
            const mitoyen = voisins.length && [0.2, 0.5, 0.8].filter((k) => { const x = p[0] + d[0] * l0 * k + no[0] * 0.7, y = p[1] + d[1] * l0 * k + no[1] * 0.7; return voisins.some((o) => x > o.x0 && x < o.x1 && y > o.y0 && y < o.y1 && OU.dans(x, y, o.p[0])); }).length > 1;
            const bas = Math.min(H(p), H(q)), n = etages(b, bas), u = Math.max(1, Math.round(l0 / travee(b))) / 2, D = (b.id * 13 + i * 7 + ri * 3) % 400; // décalage entier : même dessin, autres fenêtres allumées
            if (b.rel?.m && !b.cor?.teinte) { // couches relevées : mêmes hauteurs et mêmes teintes que de près
              for (const [k, c, y0, y1] of ED.couches(b.rel)) { if (y0 >= bas) break; const z = Math.min(y1, bas); w.q(P(...p, y0), P(...q, y0), P(...q, z), P(...p, z), k === 'vitre' ? VITRE : ED.rgb(c.split(',')[0]).map((v, j) => v * (k === 'brique' ? BRIQUE : CREPI)[j]), UNI); }
            } else if (nu || mitoyen || l0 < 1.7) w.q(P(...p, 0), P(...q, 0), P(...q, bas), P(...p, bas), t, UNI);
            else w.q(P(...p, 0), P(...q, 0), P(...q, bas), P(...p, bas), t, [[D, 0], [D + u, 0], [D + u, n / 2], [D, n / 2]]);
            // Pignon : le triangle au-dessus de l'égout, d'un bord au faîtage puis à l'autre bord
            if (r.n) {
              const S = [p], a = W(p), z = W(q);
              if (a * z < 0) S.push([p[0] + ((q[0] - p[0]) * a) / (a - z), p[1] + ((q[1] - p[1]) * a) / (a - z)]);
              S.push(q);
              for (let k = 1; k < S.length; k++) { const A = S[k - 1], B = S[k], hA = Math.max(bas, H(A)), hB = Math.max(bas, H(B)); if (Math.max(hA, hB) > bas + 0.02) w.q(P(...A, bas), P(...B, bas), P(...B, hB), hA > bas + 0.02 ? P(...A, hA) : P(...B, hB), t, UNI); }
            }
            // Devantures : boiserie, vitrine et bandeau aux couleurs du commerce
            if (ri === 0 && (b.com?.length || f) && l0 > 0.44 && bas > 2.9) {
              const X0 = mx + site.x, Y0 = site.y - my, g0 = Math.abs(Math.round(X0 * 3.1 + Y0 * 1.7)), rez = n > 1 ? Math.min(3.5, bas * 0.62) : bas - 0.35;
              const pan = (a, z, y0, y1, o, c) => { const E = (s, y) => P(p[0] + d[0] * s + no[0] * o, p[1] + d[1] * s + no[1] * o, y); w.q(E(a, y0), E(z, y0), E(z, y1), E(a, y1), c, UNI); };
              for (const c of FC.commercesDe(b, p, d, l0, mx, my)) { const [bois, fond] = FC.palette(c, c.k ?? g0 + Math.round(c.s)), y = Math.min(2.6, rez - 0.75); const a0 = c.e0 === undefined ? 0.12 : -0.1, a1 = c.e1 === undefined ? 0.12 : -0.1, m = Math.min(0.3, (c.s1 - c.s0) / 4); pan(c.s0 + a0, c.s1 - a1, 0, rez - 0.05, 0.08, col(bois)); pan(c.s0 + m, c.s1 - m, 0.42, y, 0.14, VITRE); pan(c.s0 + a0, c.s1 - a1, y + 0.08, rez - 0.1, 0.16, col(fond)); }
            }
          });
        });
        // Toit : l'emprise, coupée au faîtage quand il a deux versants
        const poser = (C, trous) => {
          if (C.length < 3) return;
          const V = (p) => new X.Vector2(p[0], p[1]), T = [...C, ...trous.flat()];
          for (const [a, c, e] of X.ShapeUtils.triangulateShape(C.map(V), trous.map((k) => k.map(V)))) {
            const A = T[a], s = (T[c][0] - A[0]) * (T[e][1] - A[1]) - (T[c][1] - A[1]) * (T[e][0] - A[0]), [B, E] = s > 0 ? [T[e], T[c]] : [T[c], T[e]];
            toits.t(P(...A, H(A)), P(...B, H(B)), P(...E, H(E)), [uvT(A), uvT(B), uvT(E)]);
          }
        };
        if (!r.n) poser(b.p[0].slice(), b.p.slice(1));
        else for (const s of [1, -1]) {
          const C = b.p[0], R = [];
          C.forEach((p, i) => { const q = C[(i + 1) % C.length], a = W(p) * s, z = W(q) * s; if (a >= 0) R.push(p); if (a * z < 0) R.push([p[0] + ((q[0] - p[0]) * a) / (a - z), p[1] + ((q[1] - p[1]) * a) / (a - z)]); });
          poser(R, []);
        }
      }
      if (vol.children.length) G.add(O.fusion(vol));
      if (w.p.length) { const m = w.mesh(MF); m.castShadow = true; G.add(m); }
      if (toits.p.length) G.add(toits.mesh(mt));
      return G;
    };
  };

  // ————— Fondu —————
  /**
   * Fond un dessin dans un autre sans calcul de transparence : l'anticrénelage répartit les points de chaque pixel entre l'ancien et le nouveau.
   * rn : moteur de rendu. Rend { lancer(entrant, sortant, fin), avancer() } ; avancer() est vrai tant qu'un fondu est en cours.
   */
  const fondus = (rn) => {
    const gl = rn.getContext(), actif = gl.getParameter(gl.SAMPLES) > 1, DUREE = 650, l = [];
    const regler = (g, k, inverse) => g?.traverse((o) => { if (!o.isMesh) return; o.fondu = k; o.onBeforeRender = () => { gl.enable(gl.SAMPLE_COVERAGE); gl.sampleCoverage(k.v, inverse); }; o.onAfterRender = () => gl.disable(gl.SAMPLE_COVERAGE); });
    const rendre = (g, k) => g?.traverse((o) => { if (o.fondu === k) { delete o.fondu; delete o.onBeforeRender; delete o.onAfterRender; } });
    return {
      lancer: (entrant, sortant, fin) => {
        if (!actif || document.hidden) { fin?.(); return; }
        const k = { v: 0 };
        regler(entrant, k, false); regler(sortant, k, true);
        l.push({ k, t: performance.now(), entrant, sortant, fin });
      },
      avancer: () => {
        const t = performance.now();
        for (let i = l.length - 1; i >= 0; i--) { const f = l[i], x = Math.min(1, (t - f.t) / DUREE); f.k.v = x * x * (3 - 2 * x); if (x === 1) { l.splice(i, 1); rendre(f.entrant, f.k); rendre(f.sortant, f.k); f.fin?.(); } }
        return l.length > 0;
      },
    };
  };
  return { creer, fondus, reduire };
})();
