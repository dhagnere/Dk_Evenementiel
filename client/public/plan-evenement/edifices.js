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
  const typer = (bats, env, site) => connus(genres(bats, env), env, site);
  /**
   * Bâtiments qui ont leur modèle dans monuments3d.js. x, y : origine du modèle en Lambert 93 ; ry : orientation de sa façade ;
   * r : emprise dans ce repère, en mètres (x0, x1, z0, z1) ; s : surface au sol du bâtiment principal ; h : hauteur où accrocher le nom.
   */
  const LIEUX = [
    { k: 'mairie-dunkerque', x: 656190.75, y: 7104838.95, ry: 1.3513, r: [-30, 30, -62, 3], s: 2420, h: 74 },
    { k: 'cud', x: 655836.65, y: 7104670.05, ry: -0.7608, r: [-54, 54, -18, 18], s: 3143, h: 35 },
    { k: 'reuze', x: 656270, y: 7104906, ry: 0, r: [-6, 6, -6, 6], s: 396, h: 88 },
    { k: 'halle', x: 655420.95, y: 7104829.95, ry: -0.5002, r: [-22, 22, -120, 2], s: 4733, h: 20 },
    { k: 'patinoire', x: 655401.65, y: 7104808.55, ry: 2.639, r: [-28, 28, -110, 2], s: 5780, h: 18 },
    { k: 'kursaal', x: 657039.75, y: 7106067, ry: 0.2893, r: [-82, 82, -100, 3], s: 8895, h: 27 },
    { k: 'grand-hotel', x: 656591.36, y: 7106030.92, ry: -2.878, r: [-70, 70, -48, 12], s: 3283, h: 20 },
    { k: 'leughenaer', x: 656317.2, y: 7105113.7, ry: 0, r: [-3, 3, -3, 3], s: 48, h: 30 },
    { k: 'saint-eloi', x: 656146.2, y: 7104612.2, ry: 1.4759, r: [-4, 4, -4, 4], s: 174, h: 64 },
    { k: 'bateau-feu', x: 656474.7, y: 7104742.95, ry: -0.0642, r: [-34, 34, -62, 3], s: 2999, h: 24 },
    { k: 'soeurs', x: 656276, y: 7104695.75, ry: -0.0555, r: [-5, 5, -40, -22], s: 1228, h: 8.7 },
    { k: 'bib', x: 656518.55, y: 7104676.55, ry: 3.0313, r: [-18, 28, -53, 3], s: 1719, h: 13 },
    { k: 'college', x: 656407.3, y: 7104637.3, ry: 3.087, r: [-10, 20, -20, -5], s: 983, h: 22 },
    { k: 'lamartine', x: 656380.2, y: 7104652.9, ry: 1.5172, r: [0, 42, -17, 3], s: 450, h: 17 },
    { k: 'casino', x: 656973.1, y: 7106005.2, ry: 1.8888, r: [-27, 27, -52, 4], s: 2254, h: 14.6 },
    { k: 'allies-ouest', x: 656691.5, y: 7106056, ry: -2.8785, r: [-19, 19, -40, 18], s: 462, h: 14 },
    { k: 'allies-centre', x: 656750.5, y: 7106068, ry: -2.8785, r: [-25, 42, -40, 17], s: 503, h: 14 },
    { k: 'allies-est', x: 656816.5, y: 7106090, ry: -2.8785, r: [-29, 44, -46, 18], s: 507, h: 14 },
    { k: 'poste-secours', x: 657874.3, y: 7106339, ry: 0.2386, r: [-9, 9, -14, 3], s: 92, h: 6 },
    { k: 'mairie-malo', x: 657724, y: 7105819.5, ry: 0.3773, r: [-12, 12, -40, -14], s: 1466, h: 19 },
    { k: 'sacre-coeur', x: 657449.5, y: 7105975, ry: 0.3734, r: [-16, 17, -55, 2], s: 1206, h: 23 },
    { k: 'kiosque-turenne', x: 657467.7, y: 7105927.2, ry: 0.3734, r: [-3, 3, -3, 3], s: 84, h: 6.2 },
    { k: 'kiosque-marine', x: 655929.3, y: 7104380.9, ry: 0, r: [-3, 3, -3, 3], s: 98, h: 7 },
    { k: 'centre-marine', x: 656030, y: 7104470, ry: 0, r: [-34, -10, -26, 1], s: 9436, h: 14 },
    { k: 'flandres', x: 657240, y: 7104603, ry: 0.604, r: [-57, 66, -20, 31], s: 4475, h: 17.2 },
    { k: 'flandres-bleue', x: 657240, y: 7104603, ry: 0.604, r: [-36, -24, -74, -61], s: 3035, h: 10.2 },
    { k: 'compris', x: 655447, y: 7105778, ry: 0, r: [-6, 6, -9, 9], s: 92, h: 12.2 }, // portique du pont basculant Trystram, dessiné avec lui
    { k: 'laac', x: 656603.2, y: 7105767.3, ry: 0.2321, r: [-8, 8, -8, 8], s: 2296, h: 10.7 },
    { k: 'voiles-legende', x: 655600, y: 7104600, ry: 0, r: [-4, 4, -9, 0], s: 207, h: 9 },
    { k: 'dock-28', x: 655900, y: 7105100, ry: 0, r: [20, 101, -22, 17], s: 3229, h: 21, nom: 'Dock 28' },
    { k: 'port-siege', x: 655900, y: 7105200, ry: 0, r: [40, 60, -122, -98], s: 1106, h: 18.5 },
    { k: 'bureaux-guillain', x: 655900, y: 7105200, ry: 0, r: [85, 180, -66, 10], s: 983, h: 17 },
    { k: 'pavillon-guillain', x: 655900, y: 7105200, ry: 0, r: [-32, -22, -27, -15], s: 826, h: 6 },
    { k: 'halle-bleue', x: 655900, y: 7105200, ry: 0, r: [-78, -66, -46, -34], s: 1517, h: 11.8 },
    { k: 'musee-portuaire', x: 655850.35, y: 7104856.8, ry: 0.9146, r: [-8, 8, -22, -8], s: 1490, h: 19 },
    { k: 'mrei', x: 655575, y: 7104620, ry: 0, r: [-11, 0, -13, -3], s: 1626, h: 7.8 },
    { k: 'pole-marine', x: 655775, y: 7104380, ry: -0.3886, r: [-60, 10, -50, 10], s: 11278, h: 14 },
    { k: 'mairie-saint-pol', x: 653741, y: 7103750, ry: 0.2426, r: [-25, 27, -18, 6], s: 401, h: 17 },
    { k: 'centre-cocteau', x: 653449, y: 7103432, ry: 0.6069, r: [-18, 17, -17, 16], s: 1067, h: 9 },
    { k: 'romain-rolland', x: 654295, y: 7104250, ry: -1.3454, r: [-35, 78, -39, 24], s: 1517, h: 15 },
    { k: 'piscine-delaune', x: 652985, y: 7103885, ry: 0.3837, r: [-28, 19, -14, 9], s: 952, h: 6.5 },
    { k: 'mairie-petite-synthe', x: 653561, y: 7103002, ry: -1.2356, r: [-9, 24, -12, 12], s: 723, h: 13 },
    { k: 'mairie-coudekerque', x: 656472, y: 7102706, ry: 0, r: [-15, 6, -16, 4], s: 1266, h: 18 },
    { k: 'commissariat', x: 656165, y: 7104905, ry: 0, r: [-22, 32, -12, 15], s: 551, h: 14 },
    { k: 'banque-de-france', x: 656242.75, y: 7104463.05, ry: -3.1102, r: [-6, 8, -24, -15], s: 1156, h: 15.5, nom: 'Ancienne Banque de France' },
    { k: 'bains', x: 655880, y: 7104041, ry: 0, r: [20, 35, -10, 0], s: 1356, h: 12, nom: 'Bains dunkerquois' },
    { k: 'sous-prefecture', x: 655900, y: 7104085, ry: 0, r: [-21, 26, -24, 33], s: 747, h: 17 },
    { k: 'immeuble-republique', x: 656108, y: 7104302, ry: 0, r: [-24, 24, -4, 15], s: 1164, h: 19.4 },
    { k: 'palais-justice', x: 656068, y: 7104136, ry: 0, r: [-3, 3, -3, 3], s: 1601, h: 20 },
    { k: 'veranda-palais', x: 656281.9, y: 7104464.2, ry: -3.1067, r: [-2, 2, 0, 3.4], s: 29.6, h: 3.8, nom: 'Café Au Palais Jean Bart' },
    { k: 'protocole', x: 656160.55, y: 7105069.5, ry: -2.7871, r: [-14, 14, -17, 0], s: 263, h: 6.5 },
    { k: 'la-halle', x: 656194.1, y: 7105118.65, ry: -0.4813, r: [-5, 5, -13, -4], s: 164, h: 7.5 },
    { k: 'angle-minck', x: 656230, y: 7104948, ry: 0, r: [-4, 6, -2, 9], s: 272, h: 12 },
    { k: 'aubettes', x: 656261.1, y: 7105050.7, ry: 0, r: [-16, 21, -46, -38], s: 77, h: 5 },
    { k: 'gare', x: 655640, y: 7104038, ry: 0, r: [-30, 10, -30, 20], s: 1387, h: 9, nom: 'Gare de Dunkerque' },
    { k: 'pavillons-gare', x: 655692, y: 7104052, ry: 0, r: [-6, 6, -12, 12], s: 167, h: 4.4 },
    { k: 'parc-ecluse', x: 655816, y: 7104143, ry: 0, r: [-4, 4, -6, 6], s: 2790, h: 12, nom: 'Parc de stationnement et commerces' },
    { k: 'sanitaires-thevenet', x: 656253, y: 7104635, ry: 0, r: [-3, 3, -3, 3], s: 109, h: 3.5, sol: 1, nom: 'Sanitaires publics' },
    { k: 'kiosque-saint-pol', x: 653749.6, y: 7103717.6, ry: 0, r: [-3, 3, -3, 3], s: 73, h: 8, nom: 'Kiosque' },
    { k: 'mairie-fort-mardyck', x: 651175, y: 7103766, ry: -2.8316, r: [-20, 20, -17, 14], s: 687, h: 9.5 },
  ];
  /** Ouvrages dessinés à part et posés en un point : modèle, Lambert 93, orientation. */
  const OUVRAGES = [['pont-rosendael', 656890, 7104492, 0], ['pont-carnot', 656858, 7105216, 0], ['pont-furnes', 656555, 7103948, 0], ['pont-ghesquiere', 654097, 7103347, 0], ['pont-mole2', 655560, 7105474, 0], ['pont-trystram', 655472, 7105779, 0], ['pont-samaritaine', 655362, 7104545, 0], ['pont-universite', 655655, 7104720, 0], ['pont-pertuis', 655760, 7104708, 0], ['pont-texel', 656130, 7105348, 0], ['pont-bains', 656775, 7105662, 0],
    ['parvis-mairie', 656200, 7104850, 0], ['passerelle', 656279, 7105991, 0], ['portail-malo', 657253.3, 7105827.3, 2.746], ['camping-licorne', 659240, 7106440, 0], ['steles', 655948.3, 7104468.2, 0],
    ['passerelle-saint-martin', 656059.8, 7104032, 0], ['fontaine-wallace', 656062.3, 7104089.8, 0],
    ['poste-marsouin', 656645, 7106083.3, 0.2409], ['escalier-allies', 656716.7, 7106068.8, 0.2409], ['passage-devienne', 657480, 7106240.5, 0.209]];
  /** Massifs plantés que la photo montre en terre nue : contours en Lambert 93 (monuments3d-soubise.js). */
  const MASSIFS = [
    [[656055.8, 7104105], [656069.9, 7104108.3], [656070, 7104098.8], [656057, 7104096.4]], [[656074, 7104104.2], [656075.5, 7104104.6], [656075.7, 7104098.6], [656074.2, 7104098.3]], // place du Palais de Justice
    [[656055, 7104091], [656057.1, 7104091.3], [656057.6, 7104079.6], [656055.3, 7104079.2]], [[656074.3, 7104085.2], [656075.9, 7104085.2], [656076.4, 7104076.4], [656074.7, 7104076.4]],
    [[656062.4, 7104052.4], [656061.9, 7104055.9], [656064.2, 7104059.4], [656068.5, 7104061.1], [656072.4, 7104059.9], [656070.2, 7104055.9], [656066.2, 7104053.2]],
    [[655820, 7104064.4], [655825.8, 7104062.6], [655826.4, 7104058], [655822, 7104052], [655820.6, 7104056]], [[655848, 7104063], [655850.8, 7104065.6], [655850.8, 7104055.8], [655845.4, 7104056.4], [655844.6, 7104059.4]], // square Lucien-Duffuler
  ];
  /**
   * Abris de bus et marquises de quai, que la BD TOPO donne parfois pour des maisons : centre en Lambert 93, longueur, largeur, azimut vers
   * lequel l'abri s'ouvre, modèle (monuments3d-abris.js). Repérés un par un sur la vue aérienne, parmi les emprises étroites et basses
   * proches d'un arrêt. L'emprise IGN qui se trouve dessous n'est plus dessinée.
   */
  const ABRIS = [
    [656167.4, 7104687.1, 21.6, 3.9, 98.5, 'plisse'], // rue Clemenceau
    [656253.3, 7104469.6, 14.4, 4.2, 358.5, 'plisse'], // place Jean-Bart, devant l'ancienne Banque de France
    [656232.4, 7104481.6, 15.9, 4.3, 178.5, 'plisse'], // place Jean-Bart, en face
    [656009.8, 7104281, 14.4, 4.9, 149.2, 'plisse'], [656029.2, 7104292.2, 21.8, 4.6, 151.5, 'plisse'], [656043.2, 7104285.3, 14.7, 4.4, 331, 'plisse'], [656023.5, 7104274.4, 6.4, 5, 331, 'plisse'], // République
    [655899.5, 7104215.1, 10.5, 5.2, 340, 'plisse'], [655884, 7104209.6, 7.2, 5.2, 340, 'plisse'], // boulevard Alexandre-III, près du carrefour
    [655609.1, 7104137.9, 35.9, 7.1, 255.8, 'quai'], [655599, 7104177.6, 35.9, 7.1, 255.8, 'quai'], [655621.7, 7104162.5, 76.8, 4.9, 255.2, 'quai'], // gare routière
    [655587.8, 7104086.3, 91.8, 5.5, 252.9, 'quai'], [655585.5, 7104153.5, 74.3, 5.6, 252.9, 'quai'], // quais de la gare SNCF
    [660914, 7106444, 14.4, 1.5, 176, 'verre'], [660146, 7106238, 3.8, 1.5, 157, 'verre'], [660134, 7106219, 3.8, 1.5, 337, 'verre'], [660004, 7105971, 3.6, 1.5, 175, 'verre'], // Leffrinckoucke
    [659000, 7100042, 3.6, 1.5, 178, 'verre'], [656724.6, 7100091, 5, 1.7, 301, 'verre'], [660761, 7102516, 4, 2, 82, 'verre'], [653006.5, 7101722, 8.5, 1.6, 261, 'verre'],
  ];
  /** Vrai si un point (Lambert 93) est à moins de m mètres d'un abri de la liste : son arrêt n'a pas besoin d'un second abri. */
  const sousAbri = (X, Y, m = 8) => ABRIS.some(([x, y, L, l, d]) => { const a = (d * Math.PI) / 180, u = (X - x) * Math.cos(a) - (Y - y) * Math.sin(a), v = (X - x) * Math.sin(a) + (Y - y) * Math.cos(a); return Math.hypot(Math.max(0, Math.abs(u) - L / 2), Math.max(0, Math.abs(v) - l / 2)) < m; });
  /** Garde-corps des ponts vus sur photo : Lambert 93, rayon, couleur ; 0 quand monuments3d-ponts.js dessine les poutres et les garde-corps ; -1 : pont à ne pas dessiner. Un 1 final garde le pont au niveau du sol. */
  const PONTS = [
    [655787, 7103986, 14, '#b9bcb8', 1], [655878, 7103994, 9, '#b9bcb8', 1], // quai de Mardyck, au niveau du pont de l'Europe
    [656555, 7103940, 5, -1], [656862, 7105225, 5, -1], [656862, 7105201, 5, -1], // passerelles des Quatre Écluses et du pont Carnot, que l'IGN donne pour des routes
    [656890, 7104492, 24, 0], [656866, 7105216, 26, 0], [656556, 7103949, 14, 0], [654095, 7103352, 14, 0], [655572, 7105478, 20, 0], [655467, 7105779, 14, 0], [655366, 7104540, 17, 0],
    [655440, 7103776, 32, '#1f5a4d'], [655290, 7103792, 34, '#1f5a4d'], [655870, 7103917, 14, '#20403a'], [655806, 7103974, 22, '#b9bcb8', 1], [656228, 7103958, 10, '#b4b8b2'], [656187, 7103968, 10, '#b4b8b2'],
    [656060, 7104032, 12, 0], [656974, 7104779, 34, '#9aa0a0'], [658263, 7104541, 20, '#1f4a44'], [656234, 7103364, 22, '#a8352c'], [656782, 7105650, 46, '#8e9aa3'], [657719, 7104015, 12, '#d8ab2a'], [655634, 7104708, 16, '#23272b'], [655772, 7104694, 14, '#23272b'],
    [657996, 7104434, 12, '#8d8f8c'], [656606, 7105885, 42, '#8e9aa3'], [656124, 7105341, 34, '#a9b0b2'], [656974, 7103552, 10, '#8d8f8c'],
  ];
  /** Sols que la photo rend mal : contour en Lambert 93, matière, et part de la photo ou d'herbe mêlée dessus. */
  const SOLS = [{ m: 'sable', photo: 0.5, p: [[660560, 7107250], [660800, 7107350], [661050, 7107470], [661200, 7107560], [661420, 7107625], [661420, 7107330], [661000, 7107180], [660640, 7107120]] },
    { m: 'sable', dessus: 1, p: Array.from({ length: 28 }, (_, i) => [655929.3 + 12.5 * Math.cos((i * Math.PI) / 14), 7104380.9 + 12.5 * Math.sin((i * Math.PI) / 14)]) }, // rond du kiosque de la Marine
    { m: 'macadam', p: [[655918, 7105142], [655874, 7105077], [655953, 7105020], [655974, 7105046], [656000, 7105079], [656021, 7105110], [655983, 7105139], [655974, 7105128], [655942, 7105124], [655937, 7105140]] }, { m: 'pelouse', dessus: 1, p: [[655899, 7105087], [655914, 7105110], [655929, 7105133], [655935, 7105134], [655931, 7105108], [655969, 7105081], [655967, 7105066], [655959, 7105055], [655952, 7105046], [655949, 7105049]] },
    { m: 'pelouse', dessus: 1, p: [[655945, 7105124], [655980, 7105099], [656001, 7105083], [656012, 7105097], [655974, 7105125], [655962, 7105133]] }, // cour et jardin de Dock 28, encore en chantier sur la photo aérienne
    { m: 'dalles', dessus: 1, p: [[653717.5, 7103730.5], [653762.5, 7103740.5], [653765.3, 7103716], [653779, 7103713.4], [653779.6, 7103711.2], [653741, 7103704.6], [653708.4, 7103706.2], [653706.8, 7103712]] }, // place de la mairie de Saint-Pol
    { m: 'dallesGrises', dessus: 1, p: Array.from({ length: 28 }, (_, i) => [653749.6 + 12.6 * Math.cos((i * Math.PI) / 14), 7103717.6 + 12.6 * Math.sin((i * Math.PI) / 14)]) }, // rond du kiosque de Saint-Pol
    { m: 'dalles', dessus: 2, p: [[656591.6, 7106077.5], [656649.7, 7106092.2], [656651.5, 7106079], [656630, 7106076.4], [656613, 7106074.4], [656593.1, 7106069]] }, // perré et terrasse du poste de secours des Alliés, 2 : par-dessus le sable
    { m: 'dalles', dessus: 1, p: [[656245, 7104634.5], [656246.3, 7104631.4], [656246.9, 7104630.7], [656251.5, 7104629.5], [656252.4, 7104629.4], [656253.8, 7104629.2], [656255.2, 7104629.8], [656256, 7104630.2], [656257.9, 7104631.2], [656259.3, 7104632.3], [656260.9, 7104634.6], [656259.7, 7104637.5], [656256.7, 7104639.5], [656255.7, 7104640], [656254.9, 7104640.4], [656253.4, 7104640.9], [656250.9, 7104641], [656248.1, 7104639.9], [656245.8, 7104638], [656245, 7104634.7]] }]; // pied des sanitaires publics, derrière Saint-Éloi
  /** Stationnements de la BD TOPO qui n'existent plus : place de la Gare depuis 2018, trottoir du parc de l'Écluse-de-Bergues. */
  const SANS_PARKING = [[655691, 7104054], [655818, 7104184]];
  const MIROIRS = [660844, 7107354];
  /** Noms à afficher, absents de la BD TOPO ou mal écrits : nom, nature, Lambert 93. */
  const NOMS = [
    ['Poste de secours des Alliés', 'Le Marsouin, 2021', 656646, 7106083], ['Sanitaires publics', 'Rue des Chaudronniers', 656253, 7104635], ['Passage Devienne', 'Passage couvert', 657481.5, 7106230], ['Kiosque de Saint-Pol', 'Place de la mairie', 653749.6, 7103717.6],
    ['Hôtel de ville de Dunkerque', 'Mairie et beffroi, 1901', 656186, 7104836], ['Communauté urbaine de Dunkerque', 'Siège, rue du Pertuis de la Marine', 655836.6, 7104670],
    ['Tour du Reuze', 'Tour, 1974', 656270, 7104906], ['Halle aux sucres', 'Learning center, Môle 1', 655445, 7104848], ['Patinoire Michel-Raffoux', 'Deux pistes, 2019', 655376, 7104761], ['Kursaal', 'Palais des congrès et des expositions', 657030.6, 7106108.5],
    ['Statue de Jean Bart', 'David d’Angers, 1845', 656238.7, 7104507.5], ['Théâtre Le Bateau Feu', 'Scène nationale', 656486.4, 7104791.6], ['Halles des Sœurs Blanches', 'Halles alimentaires, 2025', 656278, 7104727], ['Bibliothèque B!B', 'Ancien musée des Beaux-Arts, 1973 et 2019', 656516, 7104651], ['Ancien collège Lamartine', 'École puis collège, 1914', 656407, 7104631], ['Bâtiment Lamartine', 'Université du Littoral, 1993', 656374, 7104676], ['LAAC', 'Lieu d’art et action contemporaine', 656602.9, 7105768.5],
    ['Beffroi de Saint-Éloi', 'Beffroi et office de tourisme', 656145.9, 7104612.4], ['Plage de Malo-les-Bains', 'Plage', 657120, 7106190], ['Digue de Mer', 'Promenade', 657260, 7106190], ['Casino de Dunkerque', 'Reichen et Robert, 2002', 656955, 7105998], ['Îlots bleus', 'Reconstruction, 1956', 656748, 7106052], ['Poste central de secours', 'André Neuville, 1955', 657873, 7106345], ['Mairie de Malo-les-Bains', '1899-1903', 657713, 7105842], ['Église Notre-Dame du Sacré-Cœur', 'Paul Destombes, 1903', 657441, 7105998], ['Kiosque de la place Turenne', 'Kiosque à musique', 657467.7, 7105927.2], ['Passerelle du Grand Large', 'Brigit de Kosmi, 2015', 656388, 7106014], ['Parc de la Marine', 'Parc', 655935, 7104425], ['Kiosque du parc de la Marine', 'Jules Lecocq, 1885', 655929.3, 7104380.9], ['Centre Marine', 'Atelier de l’Île, 2001', 656045, 7104472], ['Porte de la Marine', 'Ancienne porte remontée', 656017, 7104471], ['Pôle Marine', 'Reichen et Robert, 1999', 655765, 7104400], ['Blockhaus aux miroirs', 'Anonyme', 660844, 7107354], ['Grand Hôtel de Malo', 'Radisson Blu, 2022', 656591, 7106031], ['Hôtel Le Merveilleux', '77, digue de Mer', 657763, 7106292],
    ['Mairie de Saint-Pol-sur-Mer', 'Place Jean-Jaurès', 653741, 7103750], ['Centre Jean Cocteau', 'Centre culturel et médiathèque', 653449, 7103432], ['Centre Romain Rolland', 'Complexe sportif et salle', 654306, 7104227],
    ['Dock 28', '152 logements et deux commerces, 2026', 655905, 7105108],
    ['Bains dunkerquois', 'Bains publics de style mauresque, 1896', 655883, 7104043], ['Passerelle Saint-Martin', 'Passerelle', 656060, 7104032], ['Fontaine Wallace', 'Place du Palais de Justice', 656062.3, 7104089.8],
    ['Hôtel de police', 'Commissariat, quai des Hollandais', 656160, 7104905], ['Le Protocole', 'Restaurant, place du Minck', 656161, 7105060], ['La Halle', 'Poissonnerie et restaurant, place du Minck', 656197, 7105126], ['Aubettes du Minck', 'Étals des pêcheurs', 656261, 7105095],
    ['Piscine Auguste Delaune', 'Piscine, Saint-Pol-sur-Mer', 652983, 7103887], ['Mairie de Petite-Synthe', 'Mairie annexe, rue de la Concorde', 653561, 7103002], ['Mairie de Fort-Mardyck', 'Mairie', 651175, 7103766],
  ];
  /** Teinte des murs de côté, pour chacun des styles de façade de la digue. */
  const VILLAS = ['#8c4a38', '#c4b892', '#8c4a38', '#cfc7ae', '#d2d0ca', '#cbc2a6', '#c9c7c1', '#86aabb', '#c2b384', '#d8d5cd', '#b98f47', '#86aabb', '#5a2b2d'];
  /** Maisons de la digue reconnues sur photo : un point de l'emprise en Lambert 93, façade (rang dans RECONNUES, à la suite des styles, ou style), hauteur d'égout. */
  const MAISONS = [[657762, 7106299.2, 8, 9.3], [657762.8, 7106295.2, -1], [657772.5, 7106297.2, 9, 10.2], [657777.4, 7106298.2, 10, 10.9], [657783, 7106299.3, 6], [657751.2, 7106292.8, 11, 12.9], [657744.1, 7106291.3, 12, 10], [657738.8, 7106290, 5]];
  /**
   * Lieux connus, corrigés d'après photos et relevés parce que la BD TOPO les décrit mal. Un nouveau lieu s'ajoute ici ; un modèle
   * dessiné à part se place dans monuments3d.js. site : centre de la carte en Lambert 93.
   */
  const connus = (bats, env, site) => {
    const zones = env.zones || [], nommee = (r) => zones.find((z) => r.test(z.n || ''));
    if (site) {
      const px = (X) => X - site.x + 320, py = (Y) => site.y + 240 - Y, noms = env.noms || [];
      for (const l of LIEUX) {
        const x = px(l.x), y = py(l.y), c = Math.cos(l.ry), q = Math.sin(l.ry);
        const la = bats.filter((b) => { const u = (b.x0 + b.x1) / 2 - x, v = (b.y0 + b.y1) / 2 - y, a = u * c - v * q, z = u * q + v * c; return a > l.r[0] && a < l.r[1] && z > l.r[2] && z < l.r[3]; }).sort((a, b) => b.s - a.s);
        if (!la.length || Math.abs(la[0].s / l.s - 1) > 0.2) continue; // bâtiment coupé par le bord du relevé, ou remplacé depuis
        for (const b of la) b.mon = { k: 'compris' };
        la[0].mon = { k: l.k, x, y, ry: l.ry, sol: l.sol }; // sol : le revêtement passe sous l'avancée du toit, sans tache d'emprise
        la[0].h = l.h;
        if (l.nom) la[0].nom = l.nom;
      }
      for (const [n, k, X, Y] of NOMS) {
        const x = px(X), y = py(Y), d = noms.find((o) => o.n === n || (Math.hypot(o.x - x, o.y - y) < 45 && /Mairie de Quartier de Malo|Mairie de la Commune Associée de (?:Saint-Pol|Fort)|Mairie Annexe de Petite|Poste de secours|Sacr[ée]-C|^Passerelle du Grand|^Kiosque de la place|^la Porte de la Marine|Beffroi de l'Hôtel|^Statue|Art Contemporain|B[âa]teau Feu|Siège de la Comm|Beffroi de Saint|Halle aux|^Kursaal|Biblioth[èe]que Municipale/i.test(o.n)));
        if (d) d.n = n; else if (env.noms) noms.push({ n, k, d: '', i: 3, x, y, p: null });
      }
      // Monuments dont la BD TOPO ne donne que le point
      for (const [k, n, X, Y, ry] of [['jean-bart', 'Statue de Jean Bart', 656238.7, 7104507.5, 0.222], ['allies', 'Mémorial des Alliés', 656487.7, 7106030.8, 1.35], ['guillain', 'Monument à Guillain', 655963.5, 7105245.5, 0.35], ['fusiliers-marins', 'Monument aux Fusiliers marins', 655835.6, 7104044.8, 0.314], ['enfants-dunkerque', 'Monument aux enfants de Dunkerque', 656092.9, 7104254, -2.793]]) for (const p of [...(env.pts || []), ...zones]) if (p.k === 'Monument' && Math.hypot(p.x - px(X), p.y - py(Y)) < (k === 'guillain' ? 10 : 6)) Object.assign(p, { mon: k, n, ry }, /^(fus|enf)/.test(k) ? { x: px(X), y: py(Y) } : null);
      if (env.pts) for (const [k, X, Y, ry] of OUVRAGES) env.pts.push({ k: 'Ouvrage', d: '', n: '', h: 0, x: px(X), y: py(Y), ry, mon: k });
      if (env.pts) for (const l of MASSIFS) env.pts.push({ k: 'Ouvrage', d: '', n: '', h: 0, x: px(l[0][0]), y: py(l[0][1]), ry: 0, mon: 'massif', l: l.map(([X, Y]) => [X - l[0][0], l[0][1] - Y]) });
      for (const [X, Y, L, l, d, t] of ABRIS) {
        const x = px(X), y = py(Y), ry = Math.atan2(Math.sin((d * Math.PI) / 180), -Math.cos((d * Math.PI) / 180));
        for (const b of bats) if (!b.mon && b.h < 7 && aire(b.p[0]) < 950 && (Math.hypot((b.x0 + b.x1) / 2 - x, (b.y0 + b.y1) / 2 - y) < 3.6 || (dans(x, y, b.p[0]) && aire(b.p[0]) < L * l * 2.2))) { b.mon = { k: 'compris', abri: 1 }; b.nom = t === 'quai' ? 'Quai couvert' : 'Abri de bus'; b.g = undefined; }
        if (env.pts) env.pts.push({ k: 'Ouvrage', d: '', n: '', h: 0, x, y, ry, mon: 'abri-bus', t, L, l });
      }
      if (env.pts) for (const [X, Y, d, t] of window.TERRASSES || []) env.pts.push({ k: 'Ouvrage', d: '', n: '', h: 0, x: px(X), y: py(Y), ry: Math.atan2(Math.sin((d * Math.PI) / 180), -Math.cos((d * Math.PI) / 180)), mon: 'terrasse', t });
      // Blockhaus : béton brut, sans fenêtres ni toit ; celui de la plage de Leffrinckoucke est couvert de miroirs
      for (const b of bats) if (!b.mon && /blockhaus/i.test(b.n || '') && b.s < 420) { const x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2; b.mon = { k: 'blockhaus', x, y, ry: 0, X: Math.round(x + site.x), Y: Math.round(site.y - y) }; if (Math.hypot(x - px(MIROIRS[0]), y - py(MIROIRS[1])) < 9) b.mon.m = 1; }
      if (env.parc) env.parc = env.parc.filter((r) => { const l = r[0] || [], n = l.length || 1, x = l.reduce((t, p) => t + p[0], 0) / n, y = l.reduce((t, p) => t + p[1], 0) / n; return !SANS_PARKING.some(([X, Y]) => Math.hypot(x - px(X), y - py(Y)) < 13); });
      env.sols = SOLS.map((o) => ({ ...o, p: o.p.map(([X, Y]) => [px(X), py(Y)]) }));
      for (const z of zones) if (z.k === 'Camping' && z.p?.[0]) env.sols.push({ m: 'sable', herbe: 0.42, p: z.p[0] });
      for (const z of zones) if (z.k === 'Espace public' && /parc|jardin/i.test(z.n || '') && z.p?.[0]) env.sols.push({ m: 'pelouse', photo: 0.22, p: z.p[0] });
      for (const o of env.ponts || []) if (o.t !== 'Voie ferrée') { const a = o.p[0], b = o.p[o.p.length - 1], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, k = PONTS.find((q) => Math.hypot(x - px(q[0]), y - py(q[1])) < q[2]); if (k) o.gc = k[3]; }
      if (env.ponts) env.ponts = env.ponts.filter((o) => o.gc !== -1);
      // La passerelle du Grand Large remplace le pont type tiré de la carte
      if (env.ponts) env.ponts = env.ponts.filter((o) => !o.p.some((p) => Math.hypot(p[0] - px(656316.3), p[1] - py(7105995.2)) < 6 || Math.hypot(p[0] - px(656169.2), p[1] - py(7105986.5)) < 6));
      // Digue de Malo : chaque maison ou commerce tourné vers la mer reçoit un style balnéaire (villa() de monuments3d.js), et ses autres murs la même teinte
      const digue = (env.r || []).filter((r) => /^Digue de Mer/i.test(r.n || ''));
      if (digue.length) for (const b of bats) {
        if (b.g || b.mon || b.s > 3500) continue;
        let d = b.h > 6 ? 21 : 16, v = null;
        for (const r of digue) for (const p of b.p[0]) { const [e, q] = proche(p[0], p[1], r.p); if (e < d && e > 0.5) { d = e; v = [(q[0] - p[0]) / e, (q[1] - p[1]) / e]; } }
        if (!v) continue;
        const n = Math.abs(Math.round((b.x0 + site.x) * 1.7) + Math.round((site.y - b.y0) * 0.9)), l = Math.max(b.x1 - b.x0, 0);
        b.digue = { v, st: b.h > 15.5 && l > 9 ? [6, 2, 6, 7][n % 4] : b.s > 420 ? 6 : [0, 1, 2, 3, 4, 5, 6, 3, 0, 4, 1, 2, 5, 6, 7, 4][n % 16], n };
        b.teinte = VILLAS[b.digue.st];
      }
      for (const [X, Y, st, e] of MAISONS) { const b = bats.find((o) => o.digue && dans(px(X), py(Y), o.p[0])); if (b && st < 0) { delete b.digue; b.teinte = '#3a3738'; } else if (b) { Object.assign(b.digue, { st, e }); b.teinte = VILLAS[st]; } } // -1 : corps arrière du Merveilleux, sous sa toiture noire
      // Mairies, salles de sport et salles communales relevées une à une (releves-equipements.js) ; ce qui les touche sur le même site prend leurs murs
      const relevees = [];
      for (const [X, Y, f] of window.EQUIPEMENTS || []) {
        const x = px(X), y = py(Y); if (x < -900 || x > 1600 || y < -900 || y > 1500) continue;
        const l = bats.filter((o) => !o.mon && o.g !== 'tribune'), b = l.find((o) => { const c = cadre(o.p[0]); return Math.hypot(c.x - x, c.y - y) < 3 && o.s > 60; }) || l.find((o) => dans(x, y, o.p[0]) && o.s > 60);
        if (b) relevees.push([b, f]);
      }
      const ton = (b, f) => { b.rel = f; b.verre = false; if (f.m) { b.g = 'gymnase'; b.teinte = /#\w{6}/.exec(f.m.split('|').filter((q) => !/^(vitre|fresque)/.test(q)).pop())[0]; } };
      for (const [b, f] of relevees) { ton(b, f); b.nom ??= ''; }
      for (const [b, f] of relevees) if (f.m && b.site !== undefined) for (const q of bats) if (!q.rel && !q.mon && q.site === b.site && q.u !== 'Résidentiel' && q.g !== 'tribune' && q.s < b.s * 1.2 && q.x0 < b.x1 + 1 && q.x1 > b.x0 - 1 && q.y0 < b.y1 + 1 && q.y1 > b.y0 - 1 && q.p[0].some((p) => proche(p[0], p[1], b.p[0])[0] < 1)) ton(q, { ...f, e: null });
      // Maisons, commerces et vérandas relevés un à un (releves-digue.js, releves-ville.js)
      for (const [X, Y, f] of [...(digue.length ? window.DIGUE_RELEVEE || [] : []), ...(window.FACADES_VILLE || [])]) {
        const x = px(X), y = py(Y); if (x < -900 || x > 1600 || y < -900 || y > 1500) continue;
        const b = bats.find((o) => !o.mon && Math.abs((o.x0 + o.x1) / 2 - x) < 0.8 && Math.abs((o.y0 + o.y1) / 2 - y) < 0.8) || bats.find((o) => !o.mon && dans(x, y, o.p[0]));
        if (!b) continue;
        if (f.dir !== undefined) b.digue = { v: [Math.sin((f.dir * Math.PI) / 180), -Math.cos((f.dir * Math.PI) / 180)], st: 6, n: 1 };
        else if (!b.digue) { let d = 45, v = null; for (const r of digue) for (const p of b.p[0]) { const [e, q] = proche(p[0], p[1], r.p); if (e < d && e > 0.5) { d = e; v = [(q[0] - p[0]) / e, (q[1] - p[1]) / e]; } } if (!v) continue; b.digue = { v, st: 6, n: 1 }; }
        delete b.digue.e; b.digue.f = f;
        const m = /^(?:(brique|carreaux):)?(#\w+)$/.exec(f.b); b.teinte = m[2]; b.mat = m[1] === 'brique' ? 'brique' : 'enduit';
        if (f.k) b.h = Math.max(3.2, Math.min(b.h, 4)); else if (f.plat > 1) b.h = f.plat;
      }
    }
    // Stade Tribut : la tribune ouest est à ciel ouvert
    if (nommee(/^Stade Marcel Tribut$/)) for (const b of bats) if (b.g === 'tribune' && b.terrain) { const t = b.terrain, i = t.slice(1).map((p, k) => [(p[0] + t[k][0]) / 2, (p[1] + t[k][1]) / 2]).sort((p, q) => p[0] - q[0])[0]; b.nu = i; }
    // Parc de Malo : fermé la nuit et par grand vent, une grille l'entoure et chaque allée a son portail
    for (const z of zones) if (/^Jardin Public de Malo$/i.test(z.n || '')) { z.n = 'Parc de Malo'; z.clos = ['grille', 2.1]; if (site) z.entree = [657253.3 - site.x + 320, site.y + 240 - 7105827.3, 5.9]; }
    // Dans un parc ou un jardin, une voie sans nom est une allée, pas une rue
    for (const z of zones) {
      const parc = z.k === 'Espace public' && /parc|jardin|square/i.test(z.n || ''), l = z.p?.[0];
      if (!l || (!parc && z.k !== 'Camping')) continue;
      const dedans = (p) => dans(p[0], p[1], l) || proche(p[0], p[1], l)[0] < 3;
      for (const r of env.r || []) if (!r.n && (r.l || 0) < 6) { let n = 0, k = 0; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], q = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)); for (let j = 0; j <= q; j++) { n++; if (dedans([a[0] + ((b[0] - a[0]) * j) / q, a[1] + ((b[1] - a[1]) * j) / q])) k++; } } if (k > n * 0.45) r.jardin = parc ? 1 : 2; }
      // Sous les arbres d'un parc, c'est de la pelouse et non la litière d'un bois
      if (parc) for (const s of env.bois || []) if (s[0].filter((p) => dans(p[0], p[1], l)).length > s[0].length * 0.6) s.parc = 1;
    }
    // Stades de Flandres : parvis ouvert sur l'avenue, sans clôture devant l'accueil
    if (site) for (const z of zones) if (/^(Complexe Sportif de Flandres|Stade Marcel Tribut)$/i.test(z.n || '')) z.entree = [657257.6 - site.x + 320, site.y + 240 - 7104577.5, 64];
    // Centre Romain-Rolland : esplanade ouverte sur l'avenue Maurice-Berteaux, le mur du stade commence derrière la halle
    if (site) for (const z of zones) if (z.p?.[0] && !z.entree && /Stade|sport|Gymnase/i.test(z.k + z.n) && dans(654295 - site.x + 320, site.y + 240 - 7104250, z.p[0])) z.entree = [654276 - site.x + 320, site.y + 240 - 7104224, 66];
    for (const z of zones) if (/^Batterie de/i.test(z.n || '')) z.ouvert = 1; // ruines dans la dune, sans enceinte
    return bats;
  };
  const genres = (bats, env) => {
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
    for (const b of bats) if (b.g === 'tribune') { let m = 60; const c = cadre(b.p[0]); for (const s of env.sport || []) { const [d, q] = dans(c.x, c.y, s.p[0]) ? [0, [c.x, c.y]] : proche(c.x, c.y, s.p[0]); if (d < m) { m = d; b.vers = q; b.terrain = s.p[0]; } } }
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

  return { typer, sousAbri, mesurer, dans, aire, proche, cadre, noms: NOMS.map(([nom, nature, x, y]) => ({ nom, nature, x, y })) };
})();
