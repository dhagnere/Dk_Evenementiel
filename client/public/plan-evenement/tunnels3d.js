// Tunnels de la vue 3D : trémies et galeries sous les rues, et rues couvertes par une dalle.
window.Tunnels3D = (() => {
  const X = THREE, O = Objets, OU = Ouvrages3D;
  const teinte = (h) => { const c = O.lin(h); return [c.r, c.g, c.b]; };
  const BETON = teinte('#a5a39c'), CLAIR = teinte('#c4c1b8'), ACIER = teinte('#7d8a91'), SOMBRE = teinte('#55534f');
  /** Profondeur d'une galerie, et profondeur à partir de laquelle elle est couverte. */
  const CREUX = 5.2, COUVERT = 4.3;
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const long = (l) => l.reduce((s, p, i) => (i ? s + dist(l[i - 1], p) : 0), 0);
  /** Point le plus proche sur un axe : écart et rang. */
  const pres = (s, x, y) => {
    let e = 1e9, a = 0, b = 0;
    for (let i = 1; i < s.length; i++) { const p = s[i - 1], q = s[i], u = q.x - p.x, v = q.y - p.y, t = Math.max(0, Math.min(1, ((x - p.x) * u + (y - p.y) * v) / (u * u + v * v || 1))), d = Math.hypot(x - p.x - u * t, y - p.y - v * t); if (d < e) { e = d; a = i - 1; b = t; } }
    return { e, i: a, t: b };
  };

  /**
   * env : couches du lieu, avec tunnels (voies souterraines) et dalles (rues couvertes). garde(x, y) : entrée à dessiner par cette zone.
   * Rend le groupe, les obstacles, les parties du sol à ouvrir et de quoi situer un promeneur.
   */
  const creer = (env, P, { largeur, bati, garde }) => {
    const g = new X.Group(), F = new OU.Faces(), D = new OU.Faces(), C = new OU.Faces(), S = new OU.Faces(), voies = [], trous = [], dalles = [], bouts = new Set();
    const larg = (r) => (r.t === 'Voie ferrée' ? 5.4 : /^(Sentier|Escalier|Piste|Chemin)/.test(r.t) ? 3.2 : largeur(r) + 1.2);
    const at = (o, z, y) => P(o.x - o.v * z, o.y + o.u * z, y);
    /** Teinte d'une paroi éclairée par des rampes tous les 6 m : l'éclairage d'un tunnel ne dépend pas de l'heure. */
    const lueur = (c, s, f) => c.map((v) => v * f * (0.84 + 0.16 * Math.cos((s / 6) * 3.1416) ** 2));
    const lampe = (p, y, e) => { for (const z of e > 5 ? [-e * 0.55, e * 0.55] : [0]) D.q(at({ ...p, x: p.x - p.u * 0.7, y: p.y - p.v * 0.7 }, z - 0.14, y), at({ ...p, x: p.x - p.u * 0.7, y: p.y - p.v * 0.7 }, z + 0.14, y), at({ ...p, x: p.x + p.u * 0.7, y: p.y + p.v * 0.7 }, z + 0.14, y), at({ ...p, x: p.x + p.u * 0.7, y: p.y + p.v * 0.7 }, z - 0.14, y), [2.2, 2, 1.55]); };
    /** Garde-corps entre deux points du plan, au niveau y. */
    const gardeCorps = (a, b, y) => { for (const h of [1.1, 0.62]) F.barre(P(...a, y + h), P(...b, y + h), h > 1 ? 0.05 : 0.025, ACIER); const n = Math.max(1, Math.round(dist(a, b) / 1.8)); for (let k = 0; k < n; k++) { const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]; F.barre(P(...p, y), P(...p, y + 1.1), 0.035, ACIER); } };

    // ————— Rues couvertes —————
    for (const d of env.dalles || []) {
      const m = d.l[d.l.length >> 1];
      if (!garde(...m)) continue;
      const s = OU.suivre(d.l, 1.5), n = s.length, e = larg(d.r) / 2, h = d.h, p0 = s[0], p1 = s[n - 1];
      const axe = [{ x: p0.x - p0.u * 5, y: p0.y - p0.v * 5 }, ...s, { x: p1.x + p1.u * 5, y: p1.y + p1.v * 5 }], ep = Math.min(0.5, h * 0.16);
      const x = d.c.map((q) => q[0]), y = d.c.map((q) => q[1]), b = [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)], k = 8;
      // Dessus : la photo, avec les joints d'un dallage
      const c = document.createElement('canvas'), t = c.getContext('2d');
      c.width = (b[2] - b[0]) * k;
      c.height = (b[3] - b[1]) * k;
      t.fillStyle = '#b9b3a6';
      t.fillRect(0, 0, c.width, c.height);
      if (env.photo) { t.globalAlpha = 0.75; t.filter = 'blur(3px)'; t.drawImage(env.photo, (b[0] - env.L[0]) * 2, (b[1] - env.L[1]) * 2, (b[2] - b[0]) * 2, (b[3] - b[1]) * 2, 0, 0, c.width, c.height); t.filter = 'none'; t.globalAlpha = 1; }
      t.strokeStyle = 'rgba(70,64,54,.28)';
      t.save();
      t.translate(c.width / 2, c.height / 2);
      t.rotate(Math.atan2(s[n >> 1].v, s[n >> 1].u));
      for (let v = -120; v <= 120; v += 1.2) { t.beginPath(); t.moveTo(-1200, v * k); t.lineTo(1200, v * k); t.moveTo(v * k, -1200); t.lineTo(v * k, 1200); t.stroke(); }
      t.restore();
      const map = new X.CanvasTexture(c);
      map.encoding = X.sRGBEncoding;
      map.anisotropy = 8;
      const fo = new X.Shape(d.c.map((q) => { const [u, , w] = P(...q); return new X.Vector2(u, -w); })), geo = new X.ShapeGeometry(fo), uv = geo.attributes.uv, o0 = P(b[0], b[3]);
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - o0[0]) / (b[2] - b[0]), (uv.getY(i) + o0[2]) / (b[3] - b[1]));
      const dessus = new X.Mesh(geo.rotateX(-Math.PI / 2), new X.MeshStandardMaterial({ map, color: '#cfcac0', roughness: 0.9, envMapIntensity: 0.8, side: X.DoubleSide }));
      dessus.material.userData.propre = true;
      dessus.position.y = h;
      dessus.castShadow = dessus.receiveShadow = true;
      g.add(dessus);
      // Pourtour : mur plein, ouvert là où passe la rue, garde-corps au bord du vide
      const libre = (u, w) => pres(axe, u, w).e < e;
      d.c.forEach((a, i) => {
        const z = d.c[(i + 1) % d.c.length], l = dist(a, z);
        if (l < 0.05) return;
        const m2 = Math.max(1, Math.round(l / 0.5)), pt = (r) => [a[0] + (z[0] - a[0]) * r, a[1] + (z[1] - a[1]) * r];
        for (let j = 0; j < m2; j++) { const u = pt(j / m2), w = pt((j + 1) / m2), v = libre((u[0] + w[0]) / 2, (u[1] + w[1]) / 2); F.q(P(...u, v ? h - ep : 0), P(...w, v ? h - ep : 0), P(...w, h + 0.12), P(...u, h + 0.12), v ? CLAIR : BETON); }
        const mi = pt(0.5), no = [(-(z[1] - a[1]) / l) * 1.6, ((z[0] - a[0]) / l) * 1.6];
        if (!bati(mi[0] + no[0], mi[1] + no[1]) && !bati(mi[0] - no[0], mi[1] - no[1])) gardeCorps(a, z, h + 0.12);
      });
      // Intérieur : parois, plafond et éclairage
      const dedans = (q, z) => OU.dans(q.x - q.v * z, q.y + q.u * z, d.c);
      for (let i = 1; i < n; i++) {
        const p = s[i - 1], q = s[i];
        for (const z of [-1, 1]) if (dedans(p, z * (e + 0.2)) || dedans(q, z * (e + 0.2))) D.q(at(p, z * e, 0), at(q, z * e, 0), at(q, z * e, h - ep), at(p, z * e, h - ep), lueur(CLAIR, p.s, 0.42));
        D.q(at(p, -e, h - ep), at(p, e, h - ep), at(q, e, h - ep), at(q, -e, h - ep), lueur(BETON, p.s, 0.3));
        if (Math.floor(q.s / 6) !== Math.floor(p.s / 6)) lampe(p, h - ep - 0.03, e);
      }
      dalles.push({ c: d.c, h, axe, e, b });
    }

    // ————— Voies souterraines —————
    const cle = (p) => `${Math.round(p[0])},${Math.round(p[1])}`, ranger = (l) => { const m = new Map(); for (const r of l) for (const p of [r.p[0], r.p[r.p.length - 1]]) m.has(cle(p)) ? m.get(cle(p)).push(r) : m.set(cle(p), [r]); return m; };
    const fer = (r) => r.t === 'Voie ferrée', sous = ranger(env.tunnels || []), jour = ranger([...env.r, ...env.fer.map((f) => ({ ...f, t: 'Voie ferrée', l: 0 }))]);
    /** Suit les voies de m depuis le nœud k, tout droit, sur max mètres au plus. seul : s'arrête au premier carrefour. */
    const filer = (m, k, r0, max, seul) => {
      let l = [], r = r0, L = 0;
      const vus = new Set();
      while (r && L < max) {
        vus.add(r);
        const p = cle(r.p[0]) === k ? r.p : [...r.p].reverse();
        l = l.concat(l.length ? p.slice(1) : p);
        L += long(p);
        k = cle(p[p.length - 1]);
        const s = (m.get(k) || []).filter((o) => !vus.has(o) && fer(o) === fer(r0));
        if (seul && s.length > 1) break;
        const a = p[p.length - 2], b = p[p.length - 1], cap = (o) => { const q = cle(o.p[0]) === k ? o.p : [...o.p].reverse(), u = [b[0] - a[0], b[1] - a[1]], v = [q[1][0] - q[0][0], q[1][1] - q[0][1]]; return (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1); };
        r = s.sort((u, v) => cap(v) - cap(u))[0];
        if (r && cap(r) < 0.5) r = null;
      }
      return { l, L, k };
    };
    for (const [k, rs] of sous) for (const r of rs) {
      const p = cle(r.p[0]) === k ? r.p[0] : r.p[r.p.length - 1], dehors = (jour.get(k) || []).filter((o) => fer(o) === fer(r) && o.p.length > 1);
      if (!dehors.length || !garde(...p)) continue;
      const bas = filer(sous, k, r, 400, false), autre = (jour.get(bas.k) || []).length > 0;
      // Parmi les voies au jour, la rampe est celle qui prolonge le tunnel
      const d0 = [bas.l[1][0] - bas.l[0][0], bas.l[1][1] - bas.l[0][1]], cap = (o) => { const q = cle(o.p[0]) === k ? o.p : [...o.p].reverse(); return -((q[1][0] - q[0][0]) * d0[0] + (q[1][1] - q[0][1]) * d0[1]) / (Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) * Math.hypot(...d0) || 1); };
      const o = dehors.sort((a, b) => cap(b) - cap(a))[0];
      if (cap(o) < 0.3) continue;
      const h = filer(jour, k, o, 80, true), R = Math.min(h.L, 80), axe = OU.suivre([...h.l].reverse().concat(bas.l.slice(1)), 2), depart = h.L - R;
      const portee = R + (autre ? bas.L / 2 + 1 : Math.min(150, bas.L)), pente = Math.min(0.12, Math.max(fer(r) ? 0.04 : 0.055, COUVERT / Math.max(10, R)));
      const s = axe.filter((q) => q.s >= depart && q.s <= depart + portee).map((q) => ({ ...q, s: q.s - depart }));
      if (s.length < 4) continue;
      const fond = Math.min(CREUX, s[s.length - 1].s * pente), seuil = Math.min(COUVERT, fond - 0.05), e = larg(r) / 2;
      for (const q of s) { q.f = -Math.min(fond, q.s * pente); q.couvert = q.s >= R - 1 && -q.f >= seuil; }
      bouts.add(k);
      voies.push({ s, e, fer: fer(r), fin: !autre && bas.L > 150, r });
    }
    /** Vrai si une autre voie en tranchée occupe déjà ce point : pas de mur entre deux chaussées voisines. */
    const voisine = (v, x, y, h) => voies.some((w) => { if (w === v) return false; const q = pres(w.s, x, y); return q.e < w.e - 0.1 && Math.abs(w.s[q.i].f - h) < 1.6; });
    for (const v of voies) {
      const { s, e } = v;
      for (let i = 1; i < s.length; i++) {
        const p = s[i - 1], q = s[i], uv = (o, z) => [(o.x - o.v * z) / 12, (o.y + o.u * z) / 12], co = q.couvert, T = co ? D : F;
        (co ? S : C).q(at(p, -e, p.f), at(q, -e, q.f), at(q, e, q.f), at(p, e, p.f), v.fer ? [0.4, 0.38, 0.36] : co ? lueur([1, 0.95, 0.82], p.s, 0.62) : [1, 1, 1], [uv(p, -e), uv(q, -e), uv(q, e), uv(p, e)]);
        if (v.fer) for (const z of [-0.72, 0.72]) F.barre(at(p, z, p.f + 0.1), at(q, z, q.f + 0.1), 0.06, ACIER);
        if (!co) trous.push([-1, 1].flatMap((z) => (z < 0 ? [p, q] : [q, p]).map((o) => [o.x - o.v * z * (e + 0.15), o.y + o.u * z * (e + 0.15)])));
        for (const z of [-1, 1]) {
          const mx = (p.x + q.x) / 2 - q.v * z * (e + 0.5), my = (p.y + q.y) / 2 + q.u * z * (e + 0.5);
          if (voisine(v, mx, my, q.f)) continue;
          const haut = co ? q.f + 4.3 : 0.12;
          T.q(at(p, z * e, p.f), at(q, z * e, q.f), at(q, z * e, haut), at(p, z * e, co ? p.f + 4.3 : 0.12), co ? lueur(CLAIR, p.s, 0.4) : BETON);
          if (co || -q.f < 0.35) continue;
          F.q(at(p, z * e, 0.12), at(q, z * e, 0.12), at(q, z * (e + 0.35), 0.12), at(p, z * (e + 0.35), 0.12), CLAIR);
          F.q(at(p, z * (e + 0.35), -0.05), at(q, z * (e + 0.35), -0.05), at(q, z * (e + 0.35), 0.12), at(p, z * (e + 0.35), 0.12), CLAIR);
          const bord = (o) => [o.x - o.v * z * (e + 0.18), o.y + o.u * z * (e + 0.18)];
          gardeCorps(bord(p), bord(q), 0.12);
        }
        if (co) {
          D.q(at(p, -e, p.f + 4.3), at(p, e, p.f + 4.3), at(q, e, q.f + 4.3), at(q, -e, q.f + 4.3), lueur(SOMBRE, p.s, 0.5));
          if (Math.floor(q.s / 6) !== Math.floor(p.s / 6)) lampe({ ...p }, p.f + 4.26, e);
          // Tête du tunnel : linteau jusqu'au niveau de la rue, garde-corps au-dessus
          if (!p.couvert) { F.q(at(p, -e, p.f + 4.3 - 0.35), at(p, e, p.f + 4.3 - 0.35), at(p, e, 0.12), at(p, -e, 0.12), CLAIR); gardeCorps([p.x + p.v * e, p.y - p.u * e], [p.x - p.v * e, p.y + p.u * e], 0.12); }
        }
      }
      if (v.fin) { const q = s[s.length - 1]; D.q(at(q, -e, q.f), at(q, e, q.f), at(q, e, q.f + 4.3), at(q, -e, q.f + 4.3), [0.01, 0.01, 0.01]); }
    }
    const mU = F.mesh(OU.mats().uni), mC = C.mesh(new X.MeshStandardMaterial({ map: OU.mats().chaussee.map, vertexColors: true, roughness: 0.93, side: X.DoubleSide })), mS = S.mesh(new X.MeshBasicMaterial({ map: OU.mats().chaussee.map, vertexColors: true, side: X.DoubleSide })), mD = D.mesh(new X.MeshBasicMaterial({ vertexColors: true, side: X.DoubleSide }));
    if (mD) mD.castShadow = mD.receiveShadow = false;
    if (mC) mC.castShadow = false;
    if (mS) mS.castShadow = false;
    for (const m of [mU, mC, mS, mD]) if (m) g.add(m);

    const surDalle = (x, y) => dalles.find((d) => x > d.b[0] && x < d.b[2] && y > d.b[1] && y < d.b[3] && OU.dans(x, y, d.c));
    const lieu = (x, y) => { let r = null; for (const v of voies) { const q = pres(v.s, x, y); if (q.e < v.e && (!r || q.e < r.e)) { const a = v.s[q.i], b = v.s[q.i + 1]; r = { e: q.e, y: a.f + (b.f - a.f) * q.t, couvert: b.couvert, bord: v.e - q.e }; } } return r; };
    return {
      g, trous, voies, dalles, obstacles: mU,
      /** Niveau du dessus de la dalle, pour les objets posés dessus. */
      dalle: (x, y) => surDalle(x, y)?.h || 0,
      /** Niveau du promeneur : celui de la galerie s'il y est descendu, sinon la rue. */
      niveau: (x, y, avant) => { const q = voies.length ? lieu(x, y) : null; return !q || (q.couvert && avant > -1.5) ? 0 : q.y; },
      /** Vrai si le promeneur, au niveau donné, toucherait une paroi de tunnel ou entrerait dans la masse d'une dalle. */
      bloque: (x, y, niv) => { if (niv < -1.5) return !((lieu(x, y)?.bord ?? 0) > 0.4); const d = dalles.length && surDalle(x, y); return !!d && pres(d.axe, x, y).e > d.e - 0.35; },
      /** Ni arbre ni buisson au-dessus d'une rampe ouverte ou sur une dalle. */
      ouvert: (x, y) => { if (surDalle(x, y)) return true; const q = voies.length && lieu(x, y); return !!q && !q.couvert; },
      /** Rue raccourcie là où elle entre dans un tunnel, pour que son bout arrondi ne déborde pas de l'entrée. */
      rogner: (r) => {
        if (!bouts.size || r.p.length < 2) return r;
        const p = r.p.map((q) => [...q]), couper = (a, b) => { const d = dist(a, b), t = Math.min(0.95, (largeur(r) / 2 + 0.4) / (d || 1)); a[0] += (b[0] - a[0]) * t; a[1] += (b[1] - a[1]) * t; };
        const debut = bouts.has(cle(r.p[0])), fin = bouts.has(cle(r.p[r.p.length - 1]));
        if (debut) couper(p[0], p[1]);
        if (fin) couper(p[p.length - 1], p[p.length - 2]);
        return debut || fin ? { ...r, p } : r;
      },
      /** Pas de lampadaire dans une trémie ni sous une dalle. */
      lampeGenee: (x, y) => !!surDalle(x, y) || !!(voies.length && lieu(x, y)),
      vide: !voies.length && !dalles.length,
    };
  };
  return { creer };
})();
