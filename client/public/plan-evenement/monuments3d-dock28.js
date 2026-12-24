/*
 * Dock 28, avenue de l'Université (Maes Architectes, livré en 2026) : maisons à pignon accolées, rouges, bleu nuit, ocre et blanches,
 * le toit de la couleur des murs. Façades de l'avenue et de la rue Vanstabel d'après les photos de greg59 (PSS-archi, juillet et août 2026),
 * places et toits d'après la photo aérienne de l'IGN, emprises de la BD TOPO. Les arrières et l'aile du quai, non photographiés, sont supposés.
 * Points donnés en mètres vers l'est et vers le nord depuis l'origine inscrite dans edifices.js ; z = - nord.
 */
(() => {
  const { X, O, PI, Dessin, matiere, MAT, m, deux } = Monuments3D.outils, { MODELES } = Monuments3D;
  Object.assign(MAT, {
    dockRouge: () => m('#a63a2c', { ...deux, roughness: 0.92, map: matiere('brique').map }), dockRose: () => m('#b03a3a', { ...deux, roughness: 0.6 }), dockBleu: () => m('#1a2b55', { ...deux, roughness: 0.55 }),
    dockOcre: () => m('#cfa552', { ...deux, roughness: 0.6 }), dockBlanc: () => m('#eceeee', { ...deux, roughness: 0.6 }), toitRouge: () => m('#cf4a38', { ...deux, roughness: 0.55, metalness: 0.15 }), dockVolet: () => m('#7d2430', { ...deux, roughness: 0.6 }),
    loggia: () => m('#4b4844', { ...deux, roughness: 1 }), joint: () => m('#9c7a37', { ...deux, roughness: 0.8 }), membrane: () => m('#c4c2bb', { ...deux, roughness: 0.95 }),
  });
  const SOL = -1.6, y = (k) => (k ? 3 + 2.75 * (k - 1) : 0), TOITS = { dockRouge: 'toitRouge', dockRose: 'toitRouge' };

  MODELES['dock-28'] = (loin) => {
    const D = new Dessin();
    const garde = (E, x, y0, w, z) => { E.boite('blanc', w, 0.06, 0.06, x, y0 + 1, z); E.boite('blanc', w, 0.05, 0.05, x, y0 + 0.08, z); if (loin) E.boite('blanc', w, 0.5, 0.02, x, y0 + 0.3, z); else { const n = Math.round(w / 0.22); for (let i = 0; i <= n; i++) E.boite('blanc', 0.045, 0.9, 0.03, x - w / 2 + (w * i) / n, y0 + 0.1, z); } };
    /**
     * Percements d'une façade large de w, sous un pignon qui monte de e à f (e = f : mur droit). Chaque colonne : genre, milieu, largeur, étages.
     * f fenêtre haute, p petite, s à volet coulissant, l loggia, b balcon, r vitrine, h hall vitré en avancée.
     */
    const percer = (E, w, e, f, colonnes) => {
      const haut = (x) => e + (f - e) * Math.max(0, 1 - Math.abs(x - w / 2) / (w / 2));
      for (const [g, x, l, etages] of colonnes) for (const k of etages) {
        const b = y(k), plafond = Math.min(haut(x - l / 2), haut(x + l / 2)) - b - 0.35;
        const [bas, H] = { f: [0.3, 2], s: [0.3, 2], p: [0.95, 1.3], l: [0.05, 2.35], b: [0.05, 2.15], r: [0.05, 2.75], h: [0, 2.9] }[g], h = Math.min(H, plafond - bas);
        if (h < 0.6) continue;
        const Y = b + bas;
        if (g === 'l') { E.boite('loggia', l, h, 0.05, x, Y, 0.02); E.boite('verre', l * 0.5, h * 0.82, 0.06, x + l * 0.12, Y, 0.03); if (!loin) { for (const u of [-l / 2, l / 2]) E.boite('blanc', 0.05, h, 0.07, x + u, Y, 0.03); E.boite('dockBlanc', l, 0.1, 0.05, x, Y + h - 0.1, 0.04); } garde(E, x, Y - 0.05, l, 0.09); continue; }
        if (g === 'h') { E.boite('dockBlanc', l, 0.45, 2.1, x, 2.7, 1); E.boite('vitrage', l - 0.2, 2.7, 1.9, x, 0, 1); if (!loin) for (let u = -l / 2 + 0.06; u <= l / 2; u += (l - 0.12) / Math.max(2, Math.round(l / 1.1))) E.boite('blanc', 0.1, 2.75, 0.12, x + u, 0, 2); E.boite('blanc', l, 0.1, 0.12, x, 2.05, 2); continue; }
        if (g === 'b') { E.boite('dockBlanc', l, 0.2, 1.5, x, b - 0.1, 0.75); garde(E, x, b + 0.1, l, 1.46); for (const u of [-l / 2, l / 2]) garde(E.sous(x + u, 0.75, PI / 2), 0, b + 0.1, 1.45, 0); for (const u of l > 3.5 ? [-l / 4, l / 4] : [0]) { E.boite('blanc', 1.5, h + 0.1, 0.06, x + u, Y, 0.02); E.boite('verre', 1.36, h, 0.08, x + u, Y, 0.03); } continue; }
        E.boite(g === 'r' ? 'anthracite' : 'blanc', l + 0.14, h + 0.14, 0.06, x, Y - 0.07, 0.02); E.boite(g === 'r' ? 'vitrage' : 'verre', l, h, 0.08, x, Y, 0.03);
        if (!loin && l > 1.1) E.boite(g === 'r' ? 'anthracite' : 'blanc', 0.07, h, 0.1, x, Y, 0.04);
        if (g === 's') E.boite('dockVolet', l * 0.55, h + 0.1, 0.05, x + (k % 2 ? 0.75 : -0.75) * l, Y - 0.05, 0.05);
      }
    };
    /** Colonnes ordinaires d'une façade qu'aucune photo ne montre : fenêtres régulières, et balcons au milieu si on en demande. */
    const courant = (w, n, balcons) => { const k = Math.max(1, Math.round(w / 3)), t = w / k, E = Array.from({ length: n }, (_, i) => i); return Array.from({ length: k }, (_, i) => (balcons && i === k >> 1 ? ['b', t * (i + 0.5), Math.min(4.4, t * 1.35), E.slice(1)] : [i % 2 ? 'p' : 'f', t * (i + 0.5), i % 2 ? 0.95 : 1.3, balcons && Math.abs(i - (k >> 1)) === 1 && t < 3 ? [0] : E])); };
    /**
     * Maison accolée : p coin gauche de la façade vu de la rue, d sens de la façade, w largeur, q profondeur, e égout, f faîte (e = f : toit plat).
     * recul : retrait sur l'alignement ; bas : hauteur où elle commence ; avant, arriere, gauche, droite : percements ; mur2 : couleur de l'arrière.
     */
    const maison = (p, d, w, q, e, f, mur, { recul = 0, bas = SOL, avant = [], arriere, gauche, droite, mur2 = mur } = {}) => {
      const ry = Math.atan2(d[1], d[0]), E = D.sous(p[0], -p[1], ry).sous(0, -recul), toit = TOITS[mur] || mur, Q = q - recul, R = E.sous(w, -Q, PI), pignon = [[0, bas], [w, bas], [w, e], ...(f > e ? [[w / 2, f]] : []), [0, e]];
      E.plaque(mur, pignon, 0); R.plaque(mur2, pignon, 0);
      E.mur(mur, [0, -Q], [0, 0], bas, e); E.mur(mur, [w, 0], [w, -Q], bas, e);
      if (f > e) { E.pan([0, e, 0.12], [0, e, -Q - 0.12], [w / 2, f, -Q - 0.12], [w / 2, f, 0.12], toit); E.pan([w, e, -Q - 0.12], [w, e, 0.12], [w / 2, f, 0.12], [w / 2, f, -Q - 0.12], toit); if (!loin) for (const z of [0.06, -Q - 0.06]) for (const u of [0, w]) E.k.bar([u, e, z], [w / 2, f, z], 0.1, matiere(toit), 4); }
      else { E.face('membrane', [0, e - 0.35, 0], [w, e - 0.35, 0], [w, e - 0.35, -Q], [0, e - 0.35, -Q]); }
      percer(E, w, e, f, avant); percer(R, w, e, f, arriere || courant(w, Math.floor((e - 1) / 2.75), true));
      if (gauche) percer(E.sous(0, -Q, -PI / 2), Q, e, e, gauche === true ? courant(Q, Math.floor((e - 1) / 2.75)) : gauche);
      if (droite) percer(E.sous(w, 0, PI / 2), Q, e, e, droite === true ? courant(Q, Math.floor((e - 1) / 2.75)) : droite);
      if (!loin && mur === 'dockOcre') for (let k = 1; y(k) < e; k++) E.boite('joint', w, 0.03, 0.02, w / 2, y(k) - 0.12, 0.005);
      return E;
    };
    const T = (n, a = 1) => Array.from({ length: n }, (_, i) => a + i);

    // ————— Avenue de l'Université, du sud (0) au nord (90 m) —————
    const S = (s) => [-26.5 + 0.561 * s, -24.2 + 0.828 * s], av = [-0.561, -0.828];
    maison(S(90.4), av, 6.4, 15.5, 11.9, 14.2, 'dockRose', { gauche: true, avant: [['f', 1.7, 2, T(4, 0)], ['f', 4.7, 1.3, T(4, 0)]] });
    maison(S(84), av, 9.3, 15.5, 14.4, 18.8, 'dockRouge', { avant: [['f', 1.4, 1.5, T(5, 0)], ['s', 4, 1, T(4)], ['f', 4.2, 1.3, [0]], ['l', 7.4, 2.7, T(4)], ['f', 7.4, 1.8, [0]], ['l', 3.4, 1.6, [5]], ['l', 5.7, 2, [5]]] });
    maison(S(74.7), av, 5.5, 15.5, 14, 16.8, 'dockBleu', { recul: 2, avant: [['f', 1.3, 0.85, T(4)], ['f', 4.2, 0.85, T(4)], ['h', 2.75, 5.4, [0]]] });
    maison(S(69.2), av, 9.3, 15.5, 15.6, 19.4, 'dockOcre', { avant: [['l', 2.3, 3.2, T(5)], ['f', 2.3, 3, [0]], ['f', 6.4, 0.9, [1, 3]], ['f', 7.2, 0.9, [0, 2, 4]], ['f', 6.4, 1.7, [5]]] });
    maison(S(59.9), av, 6.4, 15.5, 15.6, 18.9, 'dockOcre', { avant: [['l', 1.6, 2.4, T(5)], ['l', 4.7, 2.7, T(5)], ['p', 1.4, 1, [0]], ['f', 4.7, 2.6, [0]]], droite: [['l', 1.5, 2.4, T(4)], ['p', 5.2, 0.8, T(5, 0)], ['p', 8.6, 0.8, T(5, 0)], ['f', 12.6, 1.2, T(5, 0)]] });
    maison(S(47.7), av, 10.2, 15.5, 16.1, 19.6, 'dockBleu', { gauche: true, avant: [['f', 1.2, 0.85, T(4)], ['f', 7.2, 0.9, [5]], ['b', 6.8, 6.4, [2, 3, 4]], ['f', 5.4, 0.9, [1]], ['f', 8.2, 0.9, [1]], ['h', 5.6, 9, [0]]] });
    maison(S(37.5), av, 10.5, 15.5, 16.4, 19.9, 'dockBlanc', { avant: [['f', 2.9, 1.7, [4, 5]], ['p', 6.9, 1.1, [5]], ['p', 7.6, 2.8, [1, 3, 4]], ['p', 2.7, 3, [3]], ['p', 2.4, 1.9, [2]], ['p', 8.4, 1.8, [2]], ['p', 2, 1.4, [1, 0]], ['f', 6.6, 2.1, [0]]], droite: [['p', 2.4, 1.8, T(5)], ['p', 7, 1.8, [1, 2, 4]], ['p', 11.6, 1.6, T(5)]] });
    // Angle de la rue Vanstabel : commerces au rez-de-chaussée ; le pignon sud se retire au-dessus d'une terrasse
    maison(S(19.5), av, 11, 17, 15.2, 19.3, 'dockRouge', { gauche: true, avant: [...[1.5, 4.2, 6.9, 9.5].map((x) => ['r', x, 2, [0]]), ['s', 1.7, 1.2, T(4)], ['s', 4.6, 1.2, T(4)], ['s', 7.4, 1.2, T(4)], ['l', 9.6, 1.7, [3, 4]], ['l', 2.6, 1.5, [5]], ['l', 5.5, 2, [5]], ['l', 8.2, 1.5, [5]]] });
    { const e = y(4) + 0.2, c = maison(S(8.5), av, 8.5, 17, e, e, 'dockRouge', { avant: [...[1.6, 4.3, 6.9].map((x) => ['r', x, 2, [0]]), ['s', 1.6, 1.2, T(3)], ['f', 4, 1.1, T(3)], ['l', 6.9, 2.8, T(3)]], droite: [['l', 1.6, 2.6, T(3)], ...[1.8, 4.8, 7.8, 10.8, 14.4].map((x) => ['r', x, 2.1, [0]]), ...[5, 8, 11, 14.6].map((x, i) => [i % 2 ? 's' : 'f', x, 1.25, T(3)])] });
      garde(c, 4.25, e, 8.4, -0.12); garde(c.sous(8.4, -1.6, PI / 2), 0, e, 3.1, 0);
      maison(S(8.5), av, 8.5, 17, 15.2, 19.4, 'dockRouge', { recul: 3.2, bas: e - 0.4, avant: [['f', 2, 1.3, [4]], ['f', 5.8, 1.6, [4]], ['l', 4.25, 5, [5]]], droite: [['f', 3, 1.2, [4]], ['f', 7, 1.2, [4]], ['f', 11, 1.2, [4]]] }); }

    // ————— Rue Vanstabel, de l'avenue (0) au quai (98 m) —————
    const V = (t) => [-26.5 + 0.817 * t, -24.2 - 0.576 * t], va = [0.817, -0.576], rue = (t, w, ...r) => maison(V(t), va, w, 15.5, ...r);
    rue(17, 4.5, 14, 14, 'dockRose', { recul: 1.6, avant: [['f', 2.2, 1.1, T(4)], ['r', 2.2, 2.6, [0]]] });
    rue(21.5, 11.5, 13.6, 17.4, 'dockRouge', { avant: [...[1.7, 4.4, 7.1, 9.8].map((x) => ['r', x, 2, [0]]), ['s', 1.8, 1.2, T(4)], ['f', 5.7, 1.4, T(4)], ['l', 9.4, 2.6, T(4)]] });
    rue(33, 11, 12.8, 16.2, 'dockOcre', { avant: [['b', 2.7, 3.8, T(4)], ['f', 6.4, 1.1, T(4)], ['f', 9.2, 1.3, T(4, 0)], ['f', 2.7, 1.8, [0]]] });
    rue(44, 10, 12.8, 16.4, 'dockRose', { avant: [['f', 1.6, 1.3, T(4, 0)], ['f', 4.7, 1.3, T(4, 0)], ['l', 8.3, 2.4, T(5, 0)]] });
    rue(54, 6, 13, 15.6, 'dockBleu', { recul: 2, avant: [['f', 3, 1, T(4)], ['h', 3, 5.8, [0]]] });
    rue(60, 11, 13.4, 17, 'dockOcre', { avant: [['l', 2.9, 3.6, T(4)], ['l', 7.6, 3.8, T(4)], ['f', 2.6, 1.9, [0]], ['f', 7.4, 2.5, [0]]] });
    rue(71, 11, 10.6, 14, 'dockRouge', { avant: [['f', 1.8, 1.3, T(3, 0)], ['s', 5.4, 1.2, T(3)], ['l', 9, 2.6, T(3)], ['f', 9, 1.8, [0]]] });

    // ————— Aile du quai, du sud au nord : pignons vers le bassin —————
    const quai = [0.576, 0.815], K = (t) => [53.6 + 0.576 * t, -80.7 + 0.815 * t], aile = (t, w, ...r) => maison(K(t), quai, w, 15.8, ...r);
    aile(0, 9, 10.6, 14, 'dockRouge', { gauche: true, avant: [['l', 1.7, 2.6, T(3)], ['f', 5, 1.3, T(3, 0)], ['f', 7.6, 1.2, T(3, 0)]] });
    aile(9, 8, 11.2, 14.4, 'dockOcre', { avant: [['f', 1.6, 1.3, T(3, 0)], ['l', 5.4, 3, T(3)], ['f', 5.4, 1.6, [0]]] });
    aile(17, 7, 11.2, 13.8, 'dockBleu', { recul: 1.4, avant: [['f', 1.7, 1, T(3)], ['f', 5.2, 1, T(3)], ['h', 3.5, 6.6, [0]]] });
    aile(24, 9, 11.2, 14.6, 'dockOcre', { droite: true, avant: [['l', 2.4, 3, T(3)], ['f', 6.6, 1.4, T(3, 0)], ['f', 2.4, 1.6, [0]]] });

    // ————— Bâtiment du cœur d'îlot : cinq maisons, colorées vers le jardin nord, blanches et à balcons vers la cour —————
    { const d = [-0.805, 0.593], G = (t) => [77.4 - 0.805 * t, -5.4 + 0.593 * t]; ['dockBleu', 'dockRouge', 'dockOcre', 'dockBleu', 'dockOcre'].forEach((c, i) => maison(G(8.9 * i), d, 8.9, 12.8, 11, 14, c === 'dockRouge' ? 'dockRose' : c, { mur2: 'dockBlanc', gauche: i === 0, droite: i === 4, avant: [['f', 1.6, 1.2, T(4, 0)], [i % 2 ? 'l' : 'f', 4.5, i % 2 ? 2.4 : 1.4, T(4, 0)], ['p', 7.3, 1, T(4, 0)]] })); }
    // Suite vers le quai : angle rouge à loggias, bleu en retrait, ocre
    { const N = (t) => [83.3 + 0.578 * t, -42.8 + 0.8155 * t], w = 14.6; maison(N(0), quai, 12, w, 9, 12.6, 'dockRouge', { gauche: [['s', 2.2, 1.2, T(3, 0)], ['s', 6, 1.2, T(3, 0)], ['f', 9.4, 1.2, T(3, 0)], ['l', 13, 2.6, T(3, 0)]], avant: [['l', 1.9, 3, T(3, 0)], ['s', 5.6, 1.3, T(3, 0)], ['s', 9.6, 1.3, T(3, 0)]] });
      maison(N(12), quai, 6, w, 11.4, 13.8, 'dockBleu', { recul: 1.4, avant: [['p', 1.5, 0.9, T(3)], ['f', 4.4, 0.9, T(3)], ['h', 3, 5.6, [0]]] });
      maison(N(18), quai, 9.4, w, 11.4, 14.6, 'dockOcre', { droite: true, avant: [['l', 2.6, 3, T(3)], ['f', 6.6, 1.3, T(4, 0)], ['f', 2.6, 1.6, [0]]] }); }
    // Rangée du nord, à toits plats décalés
    { const F = (t) => [74.8 + 0.806 * t, 27.6 - 0.592 * t]; [0, 1, 2, 3, 4].forEach((i) => maison(F(9.45 * i), [0.806, -0.592], 9.45, 13.8, i % 2 ? 9.3 : 9.9, i % 2 ? 9.3 : 9.9, i % 2 ? 'dockBlanc' : 'dockRouge', { recul: i % 2 ? 1.2 : 0, gauche: i === 0, droite: i === 4, avant: [['f', 1.7, 1.3, T(3, 0)], ['b', 5, 3.2, T(2)], ['f', 7.9, 1.2, T(3, 0)]], arriere: [['f', 1.7, 1.2, T(3, 0)], ['p', 4.7, 1, T(3, 0)], ['s', 7.4, 1.2, T(3, 0)]] })); }
    return O.fusion(D.fin());
  };
})();
