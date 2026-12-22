/*
 * Reconnaît les bâtiments à leur fonction (église, beffroi, salle de sport, tribune, école, mairie...).
 * La nature et le nom viennent de la BD TOPO, les hauteurs du LiDAR. Chargé aussi par ville-atelier.js ; le dessin est dans edifices3d.js.
 */
window.Edifices = (() => {
  const PAR_ZONE = [
    [/^Culte chrétien/, (z) => (/Chapelle|Temple/.test(z.d) ? 'chapelle' : /Couvent|Monast|Abbaye|Autre/.test(z.d) ? 'public' : 'eglise')],
    [/^Culte/, 'culte'],
    [/^(Complexe sportif couvert|Patinoire|Gymnase)/, 'gymnase'],
    [/^Piscine/, 'piscine'],
    [/^(Enseignement|Collège|Lycée|Université|Autre établissement d'enseignement)/, 'ecole'],
    [/^Caserne de pompiers/, 'pompiers'],
    [/^(Mairie|Hôtel de|Préfecture|Sous-préfecture|Palais de justice|Siège d'EPCI|Musée|Ecomusée|Salle de spectacle|Administration centrale|Etablissement thermal|Gare|Office de tourisme|Centre de documentation)/, 'public'],
    [/^(Police|Gendarmerie|Caserne|Enceinte militaire|Poste|Divers public|Autre service|Capitainerie|Science)/, 'service'],
    [/^(Hôpital|Etablissement hospitalier|Maison de retraite)/, 'sante'],
    [/^Etablissement pénitentiaire/, 'prison'],
  ];
  /** Nature propre du bâtiment dans la BD TOPO. */
  const PAR_NATURE = [
    [/^Eglise/, 'eglise'], [/^Chapelle/, 'chapelle'], [/^Tribune/, 'tribune'], [/^Tour, donjon/, 'tour'], [/^Château/, 'chateau'],
    [/^Serre/, 'serre'], [/^Silo/, 'silo'], [/^Moulin/, 'moulin'], [/^Industriel/, 'hangar'],
  ];
  const dans = (x, y, l) => { let k = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < ((l[j][0] - l[i][0]) * (y - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) k = !k; return k; };
  const aire = (l) => { let s = 0; l.forEach((p, i) => { const q = l[(i + 1) % l.length]; s += p[0] * q[1] - q[0] * p[1]; }); return Math.abs(s) / 2; };
  const proche = (x, y, l) => { let m = 1e9, r = null; for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))), e = Math.hypot(x - a - t * u, y - b - t * v); if (e < m) { m = e; r = [a + t * u, b + t * v]; } } return [m, r]; };
  /** Rectangle qui épouse un contour, dans le sens de son plus long côté : centre, longueur l, largeur w, axe u. */
  const cadre = (p) => {
    let best = null;
    for (let i = 1; i < p.length; i++) {
      const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      if (d < 2) continue;
      const u = [(p[i][0] - p[i - 1][0]) / d, (p[i][1] - p[i - 1][1]) / d], a = p.map((q) => q[0] * u[0] + q[1] * u[1]), b = p.map((q) => -q[0] * u[1] + q[1] * u[0]), a0 = Math.min(...a), a1 = Math.max(...a), b0 = Math.min(...b), b1 = Math.max(...b), s = (a1 - a0) * (b1 - b0);
      if (!best || s < best.s - 0.5) { const m = (a0 + a1) / 2, n = (b0 + b1) / 2; best = { s, x: m * u[0] - n * u[1], y: m * u[1] + n * u[0], l: a1 - a0, w: b1 - b0, u }; }
    }
    if (!best) { const X = p.map((q) => q[0]), Y = p.map((q) => q[1]); return { x: (Math.min(...X) + Math.max(...X)) / 2, y: (Math.min(...Y) + Math.max(...Y)) / 2, l: 3, w: 3, u: [1, 0] }; }
    return best.l >= best.w ? best : { ...best, l: best.w, w: best.l, u: [-best.u[1], best.u[0]] };
  };

  /**
   * Donne à chaque bâtiment son genre g, et au principal de chaque site son nom. b.tour marque une tour qui sort d'un bâtiment (beffroi, clocher).
   * env : zones, pts et sport des environs.
   */
  const typer = (bats, env) => {
    const zones = (env.zones || []).filter((z) => z.p?.[0]?.length > 2), libres = zones.filter((z) => !/^(Espace public|Zone industrielle|Divers commercial|Construction|Monument)/.test(z.k)).map((z) => { const X = z.p[0].map((p) => p[0]), Y = z.p[0].map((p) => p[1]); return { z, a: aire(z.p[0]), x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y), y1: Math.max(...Y), b: [], g: PAR_ZONE.find(([r]) => r.test(z.k))?.[1] }; }).sort((a, b) => a.a - b.a);
    for (const b of bats) {
      const g = PAR_NATURE.find(([r]) => r.test(b.n || ''))?.[1];
      if (g) b.g = g;
      b.s = aire(b.p[0]);
      const c = cadre(b.p[0]), sur = (z) => c.x > z.x0 && c.x < z.x1 && c.y > z.y0 && c.y < z.y1 && dans(c.x, c.y, z.z.p[0]);
      const q = libres.find((z) => z.g && sur(z));
      if (q) q.b.push(b);
      const site = [...libres].reverse().find(sur); // le plus grand site : une même teinte pour tous ses bâtiments
      if (site) b.site = Math.round(Math.abs(site.z.x * 3 + site.z.y * 7));
      if (!b.g && b.u === 'Sportif' && b.s > 150) b.g = 'gymnase';
      if (!b.g && b.u === 'Religieux' && b.s > 60) b.g = 'chapelle';
    }
    for (const q of libres) {
      const l = q.b.filter((b) => b.s > 25).sort((a, b) => b.s - a.s);
      if (!l.length) continue;
      const g = typeof q.g === 'function' ? q.g(q.z) : q.g, culte = /eglise|chapelle|culte/.test(g);
      const vises = culte ? l.filter((b) => b.g === 'eglise' || b.g === 'chapelle').slice(0, 1) : l.filter((b) => !/tribune|tour|eglise|chapelle|serre|silo/.test(b.g || '') && !(b.u === 'Résidentiel' && b !== l[0]) && (b.s > 60 || b === l[0]));
      if (culte && !vises.length) vises.push(l[0]);
      for (const b of vises) b.g = g === 'eglise' && b.s < 130 ? 'chapelle' : g;
      if (vises[0]) { vises[0].nom = q.z.n || ''; vises[0].k = q.z.k; vises[0].kd = q.z.d; }
    }
    // Une annexe accolée à une salle de sport en fait partie
    const salles = bats.filter((b) => b.g === 'gymnase' && b.s > 300);
    for (const b of bats) if (!b.g && b.site !== undefined && b.u !== 'Résidentiel') { const s = salles.find((q) => q.site === b.site && b.x0 < q.x1 + 1 && b.x1 > q.x0 - 1 && b.y0 < q.y1 + 1 && b.y1 > q.y0 - 1 && b.p[0].some((p) => proche(p[0], p[1], q.p[0])[0] < 0.6)); if (s) b.g = 'gymnase'; }
    // Beffrois et tours nommés, puis clochers relevés un à un
    const la = (x, y, m) => bats.filter((b) => x > b.x0 - m && x < b.x1 + m && y > b.y0 - m && y < b.y1 + m && (dans(x, y, b.p[0]) || proche(x, y, b.p[0])[0] < m)).sort((a, b) => (dans(x, y, b.p[0]) - dans(x, y, a.p[0])) || a.s - b.s);
    for (const z of zones) if (z.k === 'Construction' && /Beffroi|Tour|Donjon/i.test(z.d + ' ' + z.n)) {
      const l = la(z.x, z.y, 4), b = l.find((q) => q.g === 'tour') || l[0];
      if (!b) continue;
      if (b.g === 'tour' || (b.s < 260 && b.h > 14)) { b.g = 'beffroi'; b.nom = z.n; } else b.tour = { x: z.x, y: z.y, g: 'beffroi' };
    }
    for (const p of env.pts || []) if (p.k === 'Clocher' || /Clocher/.test(p.d)) { const b = la(p.x, p.y, 6).find((q) => /eglise|chapelle/.test(q.g || '')); if (b && !b.tour) b.tour = { x: p.x, y: p.y, g: 'clocher', sur: 1 }; }
    for (const b of bats) if (b.g === 'tribune') { let m = 60; const c = cadre(b.p[0]); for (const s of env.sport || []) { const [d, q] = dans(c.x, c.y, s.p[0]) ? [0, [c.x, c.y]] : proche(c.x, c.y, s.p[0]); if (d < m) { m = d; b.vers = q; } } }
    return bats;
  };

  /** Place, largeur et hauteurs des clochers et des tours, lues dans le relief : corps jusqu'à hb, flèche jusqu'à ht. */
  const mesurer = (bats, r) => {
    for (const b of bats) {
      if (!b.tour && !/^(eglise|chapelle|beffroi|tour)$/.test(b.g || '')) continue;
      const v = [], C = r && [r.x, r.y, r.x + r.l / 2, r.y + r.h / 2];
      if (C && b.x0 >= C[0] && b.y0 >= C[1] && b.x1 <= C[2] && b.y1 <= C[3]) for (let y = Math.floor(b.y0) + 0.25; y < b.y1; y += 0.5) for (let x = Math.floor(b.x0) + 0.25; x < b.x1; x += 0.5) if (dans(x, y, b.p[0])) { const k = (Math.floor((y - r.y) * 2) * r.l + Math.floor((x - r.x) * 2)) * 4; v.push([(r.d[k] * 256 + r.d[k + 1]) / 100, x, y]); }
      const c = cadre(b.p[0]);
      if (/^(beffroi|tour)$/.test(b.g)) { const h = v.map((q) => q[0]).sort((a, z) => z - a); b.haut = Math.max(b.h, h[Math.floor(h.length * 0.1)] || 0); continue; }
      const t = b.tour, pres = t ? v.filter((q) => Math.hypot(q[1] - t.x, q[2] - t.y) < 9) : v;
      if (pres.length > 12) {
        const tri = pres.map((q) => q[0]).sort((a, z) => a - z), tout = v.map((q) => q[0]).sort((a, z) => a - z), med = tout[tout.length >> 1], ht = tri[Math.floor(tri.length * 0.995)];
        if (ht > med * 1.3 + 2.5) {
          const seuil = (med + ht) / 2, au = (n) => pres.filter((q) => q[0] > n), S = au(seuil), n0 = S.length;
          if (n0 > 8) {
            let hb = seuil;
            for (let n = seuil; n < ht && au(n).length > n0 * 0.62; n += 0.5) hb = n;
            const x = S.reduce((s, q) => s + q[1], 0) / n0, y = S.reduce((s, q) => s + q[2], 0) / n0, cote = Math.max(3.4, Math.min(12, Math.sqrt(n0 / 4) + 0.7));
            b.clo = { x, y, c: cote, hb: Math.max(hb, med + 2), ht: Math.max(ht, hb + 1), g: t?.g || 'clocher' };
            continue;
          }
        }
      }
      // Sans relevé, un clocher ou un beffroi signalé par la carte prend des proportions courantes
      if (t && (t.g === 'beffroi' || t.sur)) b.clo = { x: t.x, y: t.y, c: t.g === 'beffroi' ? 7 : 5, hb: b.h + (t.g === 'beffroi' ? 14 : 8), ht: b.h + (t.g === 'beffroi' ? 24 : 18), g: t.g, est: 1 };
      else if (b.g === 'eglise' && !v.length) b.clo = { x: c.x - (c.u[0] * c.l) / 2 + c.u[0] * 3, y: c.y - (c.u[1] * c.l) / 2 + c.u[1] * 3, c: 5.5, hb: b.h + 7, ht: b.h + 17, g: 'clocher', est: 1 };
      else if (/eglise|chapelle/.test(b.g)) b.clo = { x: c.x - c.u[0] * (c.l / 2 - 1.2), y: c.y - c.u[1] * (c.l / 2 - 1.2), c: 1.5, hb: b.h + 1.4, ht: b.h + 4.2, g: 'clocheton' };
    }
    return bats;
  };

  return { typer, mesurer, dans, aire, proche, cadre };
})();
