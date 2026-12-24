/*
 * Façades de la ville relevées sur photos de rue, hors digue de Mer. Mêmes signes que releves-digue.js ; X, Y : centre de l'emprise du
 * bâtiment de l'IGN (Lambert 93), dir : direction vers laquelle regarde la façade, en degrés depuis le nord.
 */
(typeof window === 'undefined' ? self : window).FACADES_VILLE = [
  // ————— Quai de la Citadelle, du pont de l'Université vers le nord (photos de septembre 2025) —————
  [655762, 7104761.2, { dir: 141, b: 'brique:#b0674a', p: '#e9e4d9', r: 'c84/bois', e: ['l40/blanc f24'], c: 'plat', n: ['L’ABORDAGE', '#8a7355', '#3a2417'] }],
  [655775.7, 7104764.3, { dir: 127, b: 'brique:#b0674a', p: '#e9e4d9', r: 'c44/bleu g14/bois a30', e: ['t28 f10 t28'], c: 'attique', n: [['AUX MABOULES', '#1f4aa0', '#9fd8ff', 4, 50], ['GRAZIE PASTA', '#e4ece4', '#2f8a4e', 68, 100]], store: ['#1f4aa0', 4, 50] }],
  [655786.2, 7104778.8, { dir: 127, b: 'brique:#b0674a', p: '#e9e4d9', r: 'c28/rouge y2 c26/noir y2 c26/gris', e: ['t26 t26 t26'], c: 'attique', n: [['LE SWEET', '#3f4348', '#f0ede6', 0, 33], ['GRAZIE LA PIZZERIA', '#dfe9e0', '#2f8a4e', 35, 67]] }],
  [655789.7, 7104798.4, { dir: 127, b: 'brique:#b0674a', p: '#e9e4d9', r: 's28/blanc f9 p7/vert s26/brun', e: ['t34 t34'], c: 'plat' }],
  [655800, 7104810.8, { dir: 127, plat: 10.6, b: 'brique:#b0674a', p: '#e9e4d9', r: 'p6/vert y2 c17/blanc y2 c17/blanc y2 c32/noir', e: ['t28 t28 t28'], c: 'attique', n: ['MAISON DE L’EUROPE', '#2456a6', '#ffd84a', 10, 52] }],
  [655814.1, 7104828, { dir: 127, b: 'brique:#b0674a', p: '#e9e4d9', r: 'c92/noir', e: ['t70'], c: 'plat' }],
  [655862.6, 7104898.3, { dir: 127, b: '#ddd4bd', p: '#efe8d6', so: '#a59c88', r: 's20/gris s20/gris s20/gris p5/gris', e: ['t24 t24 t24'], c: 'corniche' }],
  [655878.4, 7104922.7, { dir: 128, b: '#e6e3da', p: '#efede6', m: '#6a4a3a', so: '#a8a49a', r: 'f11 f11 p7/brun f11 f11', e: ['f11 f11 f11 f11 f11'], c: 'corniche', d: ['BALGUERIE', 1] }],
  [655894.4, 7104938.5, { dir: 128, b: 'brique:#9d4b38', p: '#ebe6d8', raies: 1, so: '#a39a86', r: '#cfc6b2|f10 f10 p8/bois f10 f10', e: ['f9 f9 f12 f9 f9'], c: 'corniche', d: ['WORMS & CIE', 1] }],
  [655917, 7104954.7, { dir: 127, b: 'brique:#9a5a45', p: '#e9e6dd', r: '#e9e7e1|p10/gris f15 f15 g26/blanc', e: ['f13 f13 f13 f13'], c: 'plat' }],
  [655921.7, 7104961.2, { dir: 127, b: 'brique:#9a5a45', p: '#e9e6dd', r: '#e9e7e1|p18/gris f28', e: ['f24 f24'], c: 'plat' }],
  [655925.5, 7104966.5, { dir: 126, b: 'brique:#9a5a45', p: '#e9e6dd', r: 'c92/noir', e: ['K60/noir', 'f28 f28'], c: 'plat', n: ['LA MARIE JANE', '#232323', '#f2f2ee'] }],
  [655932.9, 7104975.4, { dir: 147, b: 'brique:#a56550', p: '#e9e6dd', r: 'c34/brun p8/brun c34/brun', e: ['f16 f16 f16'], c: 'plat', n: ['CENTRE D’ARCHIVES DU NORD', '#4a3a33', '#f0ece4'] }],
  [655946.5, 7104977.2, { dir: 147, b: 'brique:#d2cdc4', p: '#efede8', m: '#4a4d50', r: 'f18 c36/orange f18', e: ['f18 l36/verre f18'], c: 'plat' }],
  [655953.6, 7104994.4, { dir: 148, b: '#dddbd4', p: '#f0eee8', tr: '#f3f1ec', r: 'brique:#8c4f3e|f11 f11 f11 f11 f11 f11', e: ['f11 f11 f11 f11 f11 f11'], c: 'plat' }],
  [655983.5, 7105004.3, { dir: 146, b: 'brique:#9a4a3a', p: '#e9e6dd', r: '#e6e6e3|c88/gris', e: ['k34 f28'], c: 'corniche', n: ['QUAI 17', '#1f2f4a', '#f2f2ee'] }],
  [655996.7, 7105012.5, { dir: 147, b: 'brique:#a9583f', p: '#d9d0bc', r: '#d9d0bc|f9 f9 p8/rouge f9 f9 f9', e: ['f9 f9 t14 f9 f9 f9'], c: 'corniche', d: ['MARINE NATIONALE', 1] }],
  [656011.8, 7105030.6, { dir: 148, b: 'brique:#9a4a3a', p: '#d5dade', m: '#7f95a6', r: '#e9e7e1|f18 p9/gris f18 f18', e: ['t28 t28 t28'], c: 'plat' }],
  [656024.6, 7105028.7, { dir: 148, b: 'brique:#8f4032', p: '#d9d8d3', r: 'f14 f14 g24/gris f14', e: ['l28/gris f12 f12 l28/gris'], c: 'attique' }],
  [656045.8, 7105045.4, { dir: 149, b: 'brique:#8f4032', p: '#d9d8d3', r: 'f8 f8 p6/noir f8 f8 g14/gris f8', e: ['l17/gris f7 f7 l17/gris f7 f7 l17/gris'], c: 'attique' }],
  // Place Jean-Bart : étages du Grand Morien, au-dessus de son rez-de-chaussée avancé
  [656193.3, 7104558.75, { dir: 275, b: 'brique:#9a5a45', p: '#e9e6dd', nv: 4, r: 'f0', e: ['t24 f9 f9 t24'], c: 'plat' }],
  // Au coin de la rue Dupouy (avril 2025) : un seul immeuble de brique brune, coupé en deux par l'IGN. La véranda du café est dans terrasses3d.js
  [656282.65, 7104456.85, { dir: 358, b: 'brique:#a06d4e', p: '#e6e3da', m: '#e9e7e0', nv: 3, r: 'y4 c66/brun c24/brun', e: ['f10 t46/blanc f10'], c: 'plat', n: ['', '#5a4636', '', 74, 100] }],
  [656266.3, 7104455.75, { dir: 358, b: 'brique:#a06d4e', p: '#e6e3da', m: '#e9e7e0', nv: 3, r: 'c45/noir p8/noir c37/noir', e: ['v12 f12 f12 f12', 'f12 f12 v12 v12', 'f12 f12 f12 f12'], c: 'plat', n: [['CHAMAS TACOS', '#2f3a45', '#ffffff', 0, 53], ['“O” P’TIT GOURMET', '#453b4c', '#f08ac4', 57, 100]] }],
  [656221.5, 7104463.8, { k: 1, dir: 358, b: '#3a3230', n: ['L’ÉCLIPSE', '#2f2a29', '#eee8dc'] }], // véranda du café, un seul niveau
  // ————— Boulevard Alexandre-III et place de la République (avril 2025) : rive nord d'ouest en est, puis rive sud —————
  [655935.3, 7104258.2, { dir: 160, b: 'brique:#85604c', p: '#d9d4c8', nv: 2, r: 'c84/blanc', e: ['f16 f16 f16'], c: 'plat', n: ['VOG', '#f1f1ef', '#c62f3a'], g: 'service' }],
  [655946.8, 7104266.8, { dir: 160, b: 'brique:#85604c', p: '#d9d4c8', nv: 2, r: 'c40/gris p7/gris c40/blanc', e: ['f9 f9 K26/gris f9 f9'], c: 'plat', n: [['YVES ROCHER', '#a9d86a', '#ffffff', 2, 42]], g: 'service' }],
  [655962.7, 7104273.4, { dir: 160, b: 'brique:#85604c', p: '#d9d4c8', nv: 2, r: 'c40/blanc c44/noir', e: ['K44/jaune t18/noir f10'], c: 'plat', n: [['ESTAMI’DÉS', '#a02a2c', '#f4efe4', 2, 46], ['PITAM', '#2b2b2d', '#f2f2ef', 50, 98]] }],
  [655990.7, 7104282.3, { dir: 160, b: 'brique:#85604c', p: '#d9d4c8', nv: 2, r: '#2b2b2d|c29/noir c29/noir c29/noir', e: ['K34/gris f13 f13'], c: 'plat', n: [['BOMBAY MASSALA', '#c9252b', '#ffffff', 0, 33], ['DREAMS DONUTS', '#b9b2ab', '#7a2f55', 34, 66], ['BIG NAAN', '#e2b52e', '#23262a', 67, 100]] }],
  [655997.7, 7104293.3, { dir: 155, b: 'brique:#85604c', p: '#d9d4c8', nv: 2, r: 'c86/gris', e: ['t62/noir'], c: 'plat', n: ['LOLITA', '#e9e7e2', '#2a2a2c'], g: 'mode' }],
  [656004.3, 7104297, { dir: 155, b: 'brique:#85604c', p: '#d9d4c8', nv: 2, r: 'c86/noir', e: ['K46/gris f18'], c: 'plat' }],
  [656010.4, 7104300.5, { dir: 155, b: 'brique:#85604c', p: '#d9d4c8', nv: 2, r: 'c86/blanc', e: ['t62/noir'], c: 'plat' }],
  [656020.3, 7104304.3, { dir: 155, b: 'brique:#85604c', p: '#d9d4c8', nv: 2, r: 'c29/noir c29/noir c29/blanc', e: ['t24/noir K26/gris t24/noir'], c: 'plat', n: [['STOCK OUTLET', '#4b5158', '#ffffff', 0, 33], ['SHOWROOM', '#3f444a', '#e8d84a', 34, 66], ['FREE', '#f2f2f0', '#d4272e', 67, 100]], g: 'mode' }],
  [656032.4, 7104311.3, { dir: 155, b: 'brique:#85604c', p: '#d9d4c8', nv: 2, r: '#c9962c|c84/jaune', e: ['t32/noir K36/gris'], c: 'plat', n: ['GRANDES MARQUES', '#c9962c', '#fff6dc'], g: 'mode' }],
  [656044.6, 7104320.3, { dir: 135, b: 'brique:#7f604d', p: '#3a3d40', nv: 2, r: '#e9e6dc|c22/noir c22/noir c22/noir c22/noir', e: ['v24 v24 v24'], c: 'plat', n: [['NOCIBÉ', '#e9e6dc', '#2a2c30', 2, 40], ['IKKS', '#e9e6dc', '#2a2c30', 58, 98]], g: 'mode' }],
  [656084.8, 7104357.3, { dir: 145, b: 'brique:#8f4f3f', p: '#f0eee8', m: '#f3f3ef', nv: 3, r: '#6d6a68|c36/gris c50/gris', e: ['f14 f14 t38/blanc'], c: 'plat' }],
  [656097.6, 7104360.3, { dir: 145, b: 'brique:#8f4f3f', p: '#f0eee8', m: '#f3f3ef', nv: 3, r: 'c88/blanc', e: ['t38/blanc t38/blanc'], c: 'plat', n: ['ROUGEGORGE', '#f3f1ec', '#6a5548'], g: 'mode' }],
  [656103.5, 7104365.8, { dir: 145, b: 'brique:#8f4f3f', p: '#f0eee8', m: '#f3f3ef', nv: 3, r: 'c88/gris', e: ['f15 t40/blanc f15'], c: 'plat' }],
  [656111.7, 7104376.1, { dir: 145, b: 'brique:#8f4f3f', p: '#f0eee8', m: '#f3f3ef', nv: 3, r: 'c42/blanc c42/gris', e: ['t26/blanc t26/blanc t26/blanc'], c: 'plat', n: ['ETAM', '#c9cccf', '#d8323c', 0, 50], g: 'mode' }],
  [656119.8, 7104386.8, { dir: 145, b: 'brique:#8f4f3f', p: '#f0eee8', m: '#f3f3ef', nv: 3, r: 'c88/blanc', e: ['t38/blanc t38/blanc'], c: 'plat', n: ['APRIL', '#f0ebcf', '#4a4034'], g: 'mode' }],
  [655935.2, 7104224.2, { dir: 340, b: '#ded2b3', p: '#efece2', m: '#f2f2ee', nv: 3, plat: 12.4, r: 'c40/noir c44/noir', e: ['t24/blanc l28/noir t24/blanc', 't24/blanc l28/noir t24/blanc', 'brique:#8a5846|f7 f7 f7 f7 f7'], c: 'plat' }],
  [655943.2, 7104226.6, { dir: 340, b: '#ded2b3', p: '#efece2', m: '#f2f2ee', nv: 3, plat: 12.4, r: 'c88/noir', e: ['f20 f20', 'f20 f20', 'brique:#8a5846|f7 f7 f7 f7 f7'], c: 'plat' }],
  [655954, 7104230, { dir: 340, b: '#ded2b3', p: '#efece2', m: '#f2f2ee', nv: 3, plat: 12.4, r: 'c28/noir c28/rouge c28/noir', e: ['t17/blanc f9 l22/noir t17/blanc', 't17/blanc f9 l22/noir t17/blanc', 'brique:#8a5846|f5 f5 f5 f5 f5 f5 f5'], c: 'plat' }],
  [655964.1, 7104233, { dir: 340, b: '#ded2b3', p: '#efece2', m: '#f2f2ee', nv: 3, plat: 12.4, r: 'c88/gris', e: ['l46/noir f18', 'l46/noir f18', 'brique:#8a5846|f7 f7 f7 f7 f7'], c: 'plat' }],
  [655974.5, 7104235.8, { dir: 340, b: 'brique:#8a5846', p: '#efece2', m: '#8fa3ae', nv: 2, r: 'c42/gris c42/gris', e: ['t60/gris f14'], c: 'plat', n: ['IMMOBILIER DE FRANCE', '#1f3f7a', '#ffffff', 0, 60], g: 'service' }],
  [656020.6, 7104257, { dir: 344, b: 'brique:#a8644e', p: '#f1efe8', m: '#f4f4f0', nv: 2, r: 'c42/blanc c42/blanc', e: ['t20/blanc t20/blanc t20/blanc'], c: 'attique' }],
  [656037.4, 7104264.3, { dir: 344, b: 'brique:#a8644e', p: '#f1efe8', m: '#f4f4f0', nv: 2, r: 'c88/gris', e: ['t34/blanc t34/blanc'], c: 'attique', n: ['CHAUSSURES BAUDRY', '#6b6560', '#e8e4dc'], g: 'mode' }],
  [656023.6, 7104260.5, { dir: 344, k: 1, b: '#dedcd6', n: [['PROMOD', '#dedcd6', '#2a2a2c', 0, 50], ['PHILIPPE MARTIN', '#dedcd6', '#2a2a2c', 51, 100]] }],
  [656052.6, 7104267.8, { dir: 344, plat: 24, b: 'brique:#97533f', p: '#f1efe8', m: '#f4f4f0', nv: 7, r: '#cfcabd|c20/gris c22/blanc c22/gris c20/blanc', e: ['f9 f9 f9 f8/jaune l14/blanc f9'], c: 'corniche', n: ['JULES', '#cfcabd', '#2f8a5a', 4, 30], g: 'mode' }],
  [656066.2, 7104278.5, { dir: 344, plat: 24, b: 'brique:#97533f', p: '#f1efe8', nv: 7, r: '#cfcabd|c80/blanc', e: ['_60'], c: 'corniche' }],
  [656108.1, 7104320.7, { dir: 327, b: 'brique:#8f4f3f', p: '#f0eee8', m: '#f3f3ef', nv: 3, r: 'c88/noir', e: ['F26/blanc _20 f9/noir'], c: 'plat' }],
  [656115.1, 7104327.7, { dir: 327, b: 'brique:#8f4f3f', p: '#f0eee8', m: '#f3f3ef', nv: 3, r: '#1d1d1f|c42/noir c46/noir', e: ['F18/blanc K36/gris F13/blanc'], c: 'plat', n: ['FOOT KORNER', '#1d1d1f', '#ffffff', 40, 100], g: 'mode' }],
  [656129.8, 7104341.2, { dir: 327, b: '#e4e2da', p: '#efeee9', m: '#5a5f64', nv: 3, r: '#6f7478|c86/gris', e: ['K88/blanc'], c: 'plat', n: ['NAF NAF', '#6f7478', '#ffffff'], g: 'mode' }],
  [656144, 7104351.1, { dir: 327, b: 'brique:#8f4f3f', p: '#f0eee8', m: '#f3f3ef', nv: 3, r: '#d9d6cc|c26/bleu c26/bleu c26/gris', e: ['f8 l30/noir f8 l30/noir'], c: 'plat' }],
  // ————— Boulevard Alexandre-III, vers la rue des Fusiliers-Marins (avril 2025) —————
  [655858.9, 7104236.2, { dir: 160, b: 'brique:#8a6c5a', p: '#cfc8bb', m: '#f3f3ef', nv: 2, r: 'c40/gris c44/bleu', e: ['f12 f12 f12 f12'], c: 'plat' }],
  [655872.45, 7104232.45, { dir: 160, b: '#a49c90', p: '#cfc9bc', m: '#f2f2ee', nv: 2, r: 'c86/bleu', e: ['t60/blanc'], c: 'plat' }],
  [655882, 7104237.75, { dir: 160, b: '#978e82', p: '#c9c3b6', m: '#f2f2ee', nv: 3, r: 'c20/bleu p8/vert c26/blanc c26/vert', e: ['t24/blanc f8 f8 t24/blanc f8', 't24/blanc f8 f8 t24/blanc f8', 'brique:#8a6c5a|_80'], c: 'plat' }],
  [655892.1, 7104239.65, { dir: 160, b: '#a8a094', p: '#cfc9bc', m: '#f2f2ee', nv: 3, r: 'c84/blanc', e: ['f22 f22', 'f22 f22', 'brique:#8a6c5a|_80'], c: 'plat' }],
  [655910.55, 7104255.25, { dir: 160, b: 'brique:#85604c', p: '#d9d4c8', m: '#f3f3ef', nv: 2, r: 'c11/noir p2/gris c13/noir c10/rouge c12/gris p2/gris c12/vert c12/blanc c11/noir', e: ['f4 t9/blanc f4 t9/blanc K9/gris f4 t9/blanc f4 t9/blanc f4 f4'], c: 'plat', n: [['ORANGE', '#1b1b1c', '#ff7a1a', 1, 24], ['', '#3a3a3c', '', 50, 62], ['', '#7ab648', '', 64, 76]], g: 'service' }],
  [655921.85, 7104190.35, { dir: 358, b: '#d3cdbd', p: '#efebe0', m: '#f2f2ee', nv: 2, r: 'c80/gris', e: ['f18 f18 f18'], c: 'corniche' }],
  [655909.6, 7104184.95, { dir: 358, b: '#e3dab6', p: '#efebe0', m: '#f2f2ee', nv: 2, r: 'c40/jaune c40/noir', e: ['f18 f18 f18'], c: 'corniche', n: [['', '#c9a94a', '', 0, 48], ['ALLO PIZZA', '#1d1d1f', '#ffffff', 52, 100]] }],
  [655897.3, 7104191.95, { dir: 358, b: 'brique:#b08a62', p: '#efece4', m: '#f3f3ef', nv: 2, r: 'c80/bois', e: ['f18 f18 f18'], c: 'corniche' }],
  [655891.55, 7104188.7, { dir: 358, b: '#dde1e4', p: '#efebe0', m: '#f2f2ee', nv: 2, r: 'c80/bleu', e: ['f18 f18 f18'], c: 'corniche' }],
  [655878.6, 7104185.7, { dir: 358, b: '#cfd3d6', p: '#efebe0', m: '#f2f2ee', nv: 2, r: 'c60/noir p16/gris', e: ['f18 f18 f18'], c: 'corniche' }],
  [655872.85, 7104190.5, { dir: 358, b: 'brique:#9a4f3c', p: '#efece4', m: '#f3f3ef', nv: 2, r: 'c60/blanc p16/brun', e: ['f18 f18 f18'], c: 'corniche' }],
  [655866.05, 7104193.3, { dir: 358, b: 'brique:#8d4836', p: '#efece4', m: '#f3f3ef', nv: 2, r: 'c60/noir p16/brun', e: ['f18 f18 f18'], c: 'corniche' }],
  [655859.8, 7104192.6, { dir: 358, b: 'brique:#8d4836', p: '#efece4', m: '#f3f3ef', nv: 2, r: 'c80/noir', e: ['f18 f18 f18'], c: 'corniche' }],
  // ————— Rue descendant de la place Jean-Bart vers la rue du Sud, rive ouest puis rive est (avril 2025) —————
  [656291.25, 7104426.5, { dir: 68, b: 'brique:#8a4f40', p: '#efece4', m: '#f3f3ef', nv: 3, r: '#e4e1d8|c20/noir c20/rouge c20/noir p6/gris c20/blanc', e: ['f7 f7 t14/blanc f7 f7 t14/blanc f7'], c: 'plat' }],
  [656297.8, 7104408.5, { dir: 68, b: 'brique:#7f5648', p: '#efece4', m: '#f3f3ef', nv: 3, r: 'g16/brun f8 p7/brun f8 g16/brun', e: ['f8 f8 t13/blanc f8 f8 t13/blanc'], c: 'plat' }],
  [656302.4, 7104395.8, { dir: 68, b: 'brique:#7f5648', p: '#efece4', m: '#f3f3ef', nv: 3, r: 'f12 p10/brun f12 f12', e: ['f12 t24/blanc t24/blanc'], c: 'plat' }],
  [656305.4, 7104387.7, { dir: 68, b: 'brique:#7f5648', p: '#efece4', m: '#f3f3ef', nv: 3, r: 'g26/brun p12/gris f14', e: ['f16 t28/blanc f16'], c: 'plat' }],
  [656308, 7104376.25, { dir: 68, b: 'brique:#7a5a4c', p: '#efece4', m: '#f3f3ef', nv: 3, r: 'g16/brun f14 p8/brun t26/blanc', e: ['f12 f12 t20/blanc f12'], c: 'plat' }],
  [656312.9, 7104365.65, { dir: 68, b: '#c9bb9d', p: '#e3d8be', m: '#efece2', nv: 3, pans: [[0, 48, '#cda65c']], r: 'a16 p10/brun a16 v14 p9/brun', e: ['a11 a11 f11 f11', 'f11 f11 f11 f11', 'f11 f11 f11 f11'], c: 'corniche' }],
  [656323.1, 7104350.4, { dir: 68, b: '#dcd6c6', p: '#efeadc', m: '#f2f2ee', nv: 1, r: 'f9 f9 f9 p8/blanc f9 f9 f9', e: ['f9 f9 f9 f9 f9 f9 f9'], c: 'corniche' }],
  [656322.35, 7104336.6, { dir: 68, b: 'brique:#8c7a68', p: '#e0dacb', m: '#5a5f64', nv: 2, r: '#cfc8b9|c30/noir p10/noir g30/noir', e: ['t18/noir f12 t18/noir f12'], c: 'plat' }],
  [656334.5, 7104325.3, { dir: 68, b: '#dfe1de', p: '#eceeea', m: '#f4f4f1', nv: 2, r: '#c9c5ba|c24/noir c24/noir c24/noir', e: ['f13 f13 f13'], c: 'corniche' }],
  [656351, 7104280.15, { dir: 68, b: 'brique:#a8583f', p: '#efece4', m: '#f3f3ef', nv: 1, r: 'p16/brun f12 f12 p10/brun f12', e: ['f12 f12 f12 f12'], c: 'plat' }],
  [656354.1, 7104272.75, { dir: 68, b: 'brique:#a8583f', p: '#efece4', m: '#f3f3ef', nv: 1, r: 'p26/brun f26', e: ['f24 f24'], c: 'plat' }],
  [656358.45, 7104258.7, { dir: 68, b: '#cfc9bd', p: '#dcd7cc', m: '#5a2b2d', nv: 4, r: '#3a3b3e|c26/noir p14/noir c26/noir', e: ['t18/rouge t18/rouge t18/rouge t18/rouge'], c: 'plat' }],
  [656359.1, 7104246.1, { dir: 68, b: '#cfc9bd', p: '#dcd7cc', m: '#5a2b2d', nv: 2, r: '#3a3b3e|c40/noir g30/noir', e: ['t18/rouge t18/rouge t18/rouge t18/rouge'], c: 'plat' }],
  [656361.15, 7104238.1, { dir: 68, b: '#e2dcc9', p: '#e9e1cb', m: '#f2f2ee', nv: 2, r: 'f16 p14/brun v16', e: ['f16 f16 f16'], c: 'corniche' }],
  [656368, 7104232.85, { dir: 68, b: '#d6cdb4', p: '#e9e1cb', m: '#f2f2ee', nv: 2, r: 'f16 p14/bleu v16', e: ['f16 f16 f16'], c: 'corniche' }],
  [656370.05, 7104226.15, { dir: 68, b: '#cfc3a4', p: '#e9e1cb', m: '#f2f2ee', nv: 2, r: 'f16 p14/brun v16', e: ['f16 f16 f16'], c: 'corniche' }],
  [656374.1, 7104219.35, { dir: 68, b: '#d3c6a6', p: '#e9e1cb', m: '#f2f2ee', nv: 2, r: 'f16 p14/brun v16', e: ['f16 f16 f16'], c: 'corniche' }],
  [656318.8, 7104427.3, { dir: 248, b: 'brique:#a9583f', p: '#efece4', m: '#f3f3ef', nv: 3, r: '#cfc6b4|c30/gris c30/gris c24/gris', e: ['f9 f9 f9 f9 f9'], c: 'plat' }],
  [656323.1, 7104413.95, { dir: 248, b: 'brique:#a9583f', p: '#efece4', m: '#f3f3ef', nv: 3, r: 'f14 p10/gris g22/gris f14', e: ['f12 f12 K34/gris'], c: 'plat' }],
  [656328.3, 7104399.75, { dir: 248, b: 'brique:#a9583f', p: '#efece4', m: '#f3f3ef', nv: 3, r: 'g20/gris p8/gris f12 f12 g20/gris', e: ['f10 K22/bleu f10 K22/gris f10'], c: 'plat' }],
  [656332.6, 7104388, { dir: 248, b: 'brique:#a9583f', p: '#efece4', m: '#f3f3ef', nv: 3, r: 'f16 p12/noir t30/blanc', e: ['K46/beige f18'], c: 'plat' }],
  [656335.15, 7104380.95, { dir: 248, b: 'brique:#9d5240', p: '#efece4', m: '#f3f3ef', nv: 3, r: 't50/blanc', e: ['t46/blanc'], c: 'plat' }],
  [656341.2, 7104363.35, { dir: 248, b: 'brique:#a9583f', p: '#efece4', m: '#f3f3ef', nv: 3, r: '#3a3b3e|c26/noir c20/gris p8/noir c30/noir', e: ['f9 f9 f9 f9 K30/gris'], c: 'plat', n: ['BARBER SHOP 59', '#2b2d30', '#e9e6df', 66, 100], g: 'service' }],
  [656373.75, 7104284.2, { dir: 248, b: 'brique:#a58f72', p: '#e4e1d8', m: '#dfe1df', nv: 4, r: 'g34/brun c20/bleu p8/blanc f10', e: ['K78/blanc'], c: 'plat' }],
  [656385.35, 7104267.1, { dir: 248, b: 'carreaux:#8c9296', p: '#b9bdbf', m: '#4a4f54', nv: 3, r: 'g18/gris p8/noir f8 f8 f8 g18/gris', e: ['t58/noir f10', 'f10 f10 f10 f10 f10', 'l12/noir l12/noir l12/noir f10'], c: 'plat' }],
  [656382.4, 7104251.55, { dir: 248, b: 'carreaux:#8c9296', p: '#b9bdbf', m: '#4a4f54', nv: 3, r: 'p14/noir c44/gris', e: ['f14 f14 f14'], c: 'plat' }],
  [656388.35, 7104242.9, { dir: 248, b: 'brique:#6a5648', p: '#c9c3b6', m: '#dcdcd8', nv: 3, r: 'g30/noir p10/noir f14', e: ['K38/noir t22/blanc'], c: 'plat' }],
  [656395.75, 7104226.2, { dir: 248, b: 'brique:#b0633f', p: '#efece4', m: '#f3f3ef', nv: 3, r: '#d8d1bf|g40/rouge p16/brun', e: ['f18 l28/gris f16'], c: 'plat' }],
  // ————— Rue de la même traversée, vers l'est (avril 2025) : rive sud puis rive nord —————
  [656498.1, 7104249, { dir: 337, b: 'brique:#c9bda8', p: '#dcd3c0', m: '#f3f3ef', nv: 2, r: '#2f3336|g30/noir t24/verre p14/bois', e: ['t26/blanc t20/blanc f16'], c: 'plat' }],
  [656494.35, 7104240.5, { dir: 337, b: '#dedad0', p: '#efebe0', m: '#f2f2ee', nv: 3, r: 'f16 p14/noir f16', e: ['f15 f15 f15'], c: 'corniche' }],
  [656484.55, 7104239.2, { dir: 337, b: '#dfb23a', p: '#e9cd7c', m: '#f2f2ee', nv: 3, r: 'v24 p16/noir', e: ['f22 f22'], c: 'corniche' }],
  [656482.6, 7104234.6, { dir: 337, b: '#d9d5c9', p: '#efebe0', m: '#f2f2ee', nv: 3, r: 'a18 p14/noir a18', e: ['F16 F16 F16'], c: 'corniche' }],
  [656472.85, 7104228.05, { dir: 337, b: 'brique:#a99f90', p: '#c9c1b1', m: '#e9e9e4', nv: 3, r: 'g26/noir p10/noir f14', e: ['f16 f16 f16'], c: 'plat' }],
  [656464.45, 7104224.25, { dir: 337, b: 'brique:#8c5b4a', p: '#3a3230', m: '#4a3a34', nv: 3, r: 'c40/noir g34/noir', e: ['f18 f12 f18'], c: 'plat' }],
  [656454.75, 7104227.25, { dir: 337, b: '#dfd2ae', p: '#efebe0', m: '#f2f2ee', nv: 4, r: 'g34/noir f16', e: ['f16 f16 f16'], c: 'corniche' }],
  [656432.85, 7104217.35, { dir: 337, b: 'brique:#d8c79d', p: '#8f9494', m: '#5a6064', nv: 4, r: 'l22/bleu f6 f6 g12/gris f6 f6 f6', e: ['f6 f6 B12 f6 f6 B12 f6 f6'], c: 'plat' }],
  [656414.4, 7104204.75, { dir: 337, b: 'brique:#b08a55', p: '#d9d5c8', m: '#e9e9e4', nv: 2, r: '#cfccc2|g26/gris c46/gris', e: ['#cfccc2|t86/blanc', 'f16 f16 f16'], c: 'plat' }],
  [656400.65, 7104207.25, { dir: 337, b: '#cfc9ba', p: '#efebe0', m: '#f2f2ee', nv: 2, r: 'f14 p12/noir f14 f14', e: ['f14 f14 f14 f14'], c: 'corniche' }],
  [656484.6, 7104272.75, { dir: 70, b: '#dcdad2', p: '#ecebe5', m: '#f2f2ee', nv: 1, r: 'f9 f9 p7/noir f9 f9 f9', e: ['f10 f10 f10 f10 f10'], c: 'corniche' }],
  [656475.4, 7104265.8, { dir: 157, b: 'brique:#7d4a3c', p: '#4a3a36', m: '#dcdcd6', nv: 3, r: 'p16/bleu f16 f16', e: ['f18 f18 f18'], c: 'corniche' }],
  [656465.25, 7104260.1, { dir: 157, b: '#d9d6cc', p: '#efebe0', m: '#f2f2ee', nv: 2, r: 'f16 p14/noir f16', e: ['f16 f16 f16'], c: 'corniche' }],
  [656457.5, 7104256.95, { dir: 157, b: '#cfccc3', p: '#efebe0', m: '#f2f2ee', nv: 3, r: 'g40/noir p16/noir', e: ['f18 f18'], c: 'corniche' }],
  [656408.85, 7104231.3, { dir: 157, b: 'brique:#8a3f2f', p: '#efece4', m: '#f3f3ef', nv: 2, r: 'brique:#6a5648|f14 p12/noir f14', e: ['f12 f12 f12'], c: 'plat' }],
  // ————— Vers le sud depuis la place Jean-Bart, côté est du quartier (avril 2025) —————
  [656439.45, 7104440.1, { dir: 82, b: 'brique:#a9583f', p: '#efece4', m: '#f3f3ef', nv: 3, r: 'c26/rouge c20/noir p7/gris c26/gris', e: ['K24/gris f8 f8 t14/blanc f8 f8'], c: 'plat', n: [['LE RÉGIE', '#b8322c', '#ffffff', 0, 34], ['BCE', '#2b2d30', '#e8c23a', 36, 60]] }],
  [656445.35, 7104422.8, { dir: 82, b: 'brique:#a35a42', p: '#3a3d40', m: '#dcdcd6', nv: 3, r: '#3a3d40|c24/noir c24/noir c24/noir', e: ['#e3dcc6|t86/noir', 'f12 t24/noir f12 f12'], c: 'plat', n: ['ARTHEMYS ASSURANCES', '#2b2d30', '#a6d04a', 0, 60], g: 'service' }],
  [656449.5, 7104389.75, { dir: 82, b: 'brique:#a35a42', p: '#efece4', m: '#f3f3ef', nv: 3, r: '#8a2630|c78/rouge', e: ['f16 t34/beige f16'], c: 'plat', n: ['BOUCHERIE ÉTOILE DU NORD', '#a3282e', '#ffffff'], store: '#b8463c' }],
  [656452.5, 7104380.85, { dir: 82, b: 'brique:#a35a42', p: '#efece4', m: '#f3f3ef', nv: 3, r: 'c44/noir p14/noir', e: ['f18 f18 f18'], c: 'plat' }],
  [656454.8, 7104373.35, { dir: 82, b: 'brique:#a35a42', p: '#efece4', m: '#f3f3ef', nv: 3, r: 'c70/gris', e: ['f20 f20'], c: 'plat' }],
  [656451.2, 7104357, { dir: 82, b: 'brique:#a35a42', p: '#efece4', m: '#f3f3ef', nv: 3, r: 'c78/gris', e: ['t34/blanc f18'], c: 'plat' }],
  [656463.1, 7104325.8, { dir: 68, b: 'carreaux:#c9c4b4', p: '#2f5a94', m: '#eceeea', nv: 1, r: '#3a3f44|c26/noir p8/noir c26/noir f10', e: ['t18/bleu t18/bleu f10 t18/bleu'], c: 'plat', n: ['GOURMANDISES', '#e9e6dc', '#2f5a94', 0, 56] }],
  [656465.35, 7104310.75, { dir: 68, b: 'brique:#9a4a38', p: '#efece4', m: '#f3f3ef', nv: 1, r: 'c30/noir p9/noir f12 g22/noir', e: ['t22/blanc f12 t22/blanc'], c: 'plat' }],
  [656460.7, 7104292.05, { dir: 68, b: 'brique:#c9bfa6', p: '#e6e2d6', m: '#efefea', nv: 1, r: '#8f8a80|g24/brun p10/blanc g24/brun', e: ['t24/blanc t24/blanc f12'], c: 'plat' }],
  [656472.9, 7104282.95, { dir: 68, b: '#e9ecee', p: '#d9dde0', nv: 1, r: '#2f7fc0|g44/blanc c24/noir', e: ['_80'], c: 'plat', n: ['MONDIAL PARE-BRISE', '#2f86cc', '#ffffff'], g: 'service' }],
  // ————— Rue Thévenet, rues Jean-Bart et du Président-Poincaré : d'après deux vues prises du beffroi (Wikimedia Commons) et les commerces d'OpenStreetMap —————
  [656285.25, 7104638.05, { dir: 273, plat: 10.6, b: 'brique:#85402f', p: '#f1efe8', m: '#f4f4f0', nv: 2, r: '#2b3a33|c40/vert c44/vert', e: ['t20/blanc t20/blanc f13'], c: 'plat', n: ['JARDIN D’ÉDEN', '#1f6a45', '#eaf4ea'], store: '#1f7a4f' }],
  [656283.95, 7104627, { dir: 273, plat: 10.6, b: 'brique:#85402f', p: '#f1efe8', m: '#f4f4f0', nv: 2, r: '#8f2a2c|c42/blanc c42/blanc', e: ['l40/blanc f12 t24/noir'], c: 'plat', n: ['VANBAELINGHEM', '#a8262c', '#ffffff', 0, 60], g: 'bouche', store: '#b8463c' }],
  [656284.6, 7104617.5, { dir: 273, plat: 10.6, b: 'brique:#85402f', p: '#f1efe8', m: '#f4f4f0', nv: 2, r: '#6d6a66|c80/blanc', e: ['l52/blanc f16'], c: 'plat', g: 'bouche', store: '#c9a27c' }],
  [656284.35, 7104610.6, { dir: 273, plat: 10.6, b: 'brique:#85402f', p: '#f1efe8', m: '#f4f4f0', nv: 2, r: '#4c5f4a|c80/vert', e: ['t26/blanc t26/blanc'], c: 'plat', n: ['LE VENT DES THÉS', '#4c5f4a', '#f0ead8'] }],
  [656283.9, 7104604.2, { dir: 273, plat: 10.6, b: 'brique:#85402f', p: '#f1efe8', m: '#f4f4f0', nv: 2, r: '#33363a|c80/noir', e: ['t26/blanc t26/blanc'], c: 'plat', n: ['TANGO', '#33363a', '#f4f2ee'], g: 'mode' }],
  [656283.4, 7104596.35, { dir: 273, plat: 10.6, b: 'brique:#85402f', p: '#f1efe8', m: '#f4f4f0', nv: 2, r: '#3a2f2c|c40/noir c44/noir', e: ['t18/blanc l30/blanc t18/blanc'], c: 'plat', n: ['LE S', '#3a2f2c', '#e9d9b0'], store: '#4a3a36' }],
  [656280.3, 7104607.85, { dir: 273, plat: 10.6, b: 'brique:#85402f', p: '#f1efe8', m: '#f4f4f0', nv: 2, r: '#4c5f4a|c80/vert', e: ['t60/blanc'], c: 'plat' }],
  [656280.65, 7104580.45, { dir: 273, plat: 13, b: 'brique:#85402f', p: '#f1efe8', m: '#f4f4f0', nv: 3, r: '#4a5054|c80/gris', e: ['l46/beige t22/blanc'], c: 'plat', n: ['KAWAII', '#4a5054', '#f4f4f1'], g: 'mode' }],
  [656327.25, 7104661.85, { dir: 177, b: 'brique:#9a4a38', p: '#f1efe8', m: '#f4f4f0', nv: 2, r: 'f9 p7/blanc f9 g15/blanc f9 f9', e: ['f8 f8 t16/blanc f8 f8 t16/blanc'], c: 'plat' }],
  [656340.75, 7104661.5, { dir: 177, b: 'brique:#9a4a38', p: '#f1efe8', m: '#f4f4f0', nv: 2, r: 'f13 p11/blanc g24/gris f13', e: ['f13 l30/noir f13'], c: 'plat' }],
  [656350.75, 7104659.8, { dir: 177, b: 'brique:#9a4a38', p: '#f1efe8', m: '#f4f4f0', nv: 2, r: 'f12 p10/blanc f12 f12', e: ['f12 f12 f12 f12'], c: 'plat' }],
  [656324.05, 7104672.1, { dir: 267, b: 'brique:#9a4a38', p: '#f1efe8', m: '#f4f4f0', nv: 2, r: '#3a3b3e|p16/blanc t30/blanc', e: ['t30/blanc l24/noir'], c: 'plat' }],
  [656297.75, 7104637.65, { dir: 357, b: 'brique:#b0907a', p: '#e9e6dd', m: '#f3f3ef', nv: 3, r: 'c40/bois c44/gris', e: ['f10 f10 t20/blanc f10 f10'], c: 'plat', n: ['AU P’TIT GOURMAND', '#6a4630', '#f2e6cc', 0, 46], g: 'bouche' }],
  [656312.85, 7104636.85, { dir: 357, b: 'brique:#b0907a', p: '#e9e6dd', m: '#f3f3ef', nv: 3, r: 'c30/gris p8/gris c40/gris', e: ['f10 t20/blanc f10 t20/blanc f10'], c: 'plat' }],
  [656325.35, 7104636.15, { dir: 357, b: 'brique:#b0907a', p: '#e9e6dd', m: '#f3f3ef', nv: 3, r: 'c84/gris', e: ['f13 t26/blanc f13'], c: 'plat', n: ['CHEZ KARINE', '#b8322c', '#ffffff'] }],
  [656288.4, 7104557.05, { dir: 357, b: 'brique:#8f4a38', p: '#f1efe8', m: '#f4f4f0', r: '#d9d2c4|c80/noir', e: ['t38/blanc f16'], c: 'plat', n: ['ALEXIANE SÉDUCTION', '#d9d2c4', '#3f3a34'], g: 'mode' }],
  [656278.7, 7104557.6, { dir: 357, b: 'brique:#8f4a38', p: '#f1efe8', m: '#f4f4f0', r: '#3f4549|c36/noir c48/noir', e: ['f13 f13 K44/blanc'], c: 'plat', n: ['CRÈMERIE LA FERME', '#3f4549', '#f0733a', 40, 100], g: 'bouche' }],
  [656314.6, 7104553.7, { dir: 357, b: 'brique:#8f4a38', p: '#f1efe8', m: '#f4f4f0', nv: 3, r: '#3a2a26|c24/noir p6/gris c24/noir c30/noir', e: ['f7 K18/gris t15/beige K18/gris f7'], c: 'plat', n: [['TRICOTS FOLIES', '#6a4a6a', '#f4ecf2', 20, 48], ['CHOCOLATERIE BEUSSENT', '#3a2a26', '#f2c9c4', 64, 100]], g: 'bouche', store: '#2f2a2a' }],
  [656330.5, 7104553, { dir: 357, b: 'brique:#8f4a38', p: '#f1efe8', m: '#f4f4f0', nv: 3, r: '#33363a|c28/noir c26/noir p6/gris c28/bleu', e: ['K18/gris t15/beige K18/gris t15/beige f7'], c: 'plat', n: [['BLANKA TAMARA', '#1f1f21', '#f2f0ec', 30, 58], ['HAVAS VOYAGES', '#2f7fd0', '#ffffff', 64, 100]], g: 'mode' }],
  [656342.8, 7104552.3, { dir: 357, b: 'brique:#8f4a38', p: '#f1efe8', m: '#f4f4f0', nv: 3, r: 'c80/gris', e: ['f15 K40/blanc'], c: 'plat' }],
  [656352.75, 7104551.7, { dir: 357, b: 'brique:#8f4a38', p: '#f1efe8', m: '#f4f4f0', nv: 3, r: 'c40/noir c40/gris', e: ['f12 K30/beige f12 f12'], c: 'plat' }],
  // ————— Place Charles-Valentin (août 2024 à septembre 2025) —————
  [656203.65, 7104889.65, { dir: 192.4, b: '#ebebe6', p: '#f4f4f0', nv: 3, r: '#8f897f|c14/gris p8/brun f12 f12 f10 g20/noir', e: ['F12/bleu l12/verre F5/bleu F5/bleu F5/bleu F5/bleu F12/bleu l11/verre F5/bleu F5/bleu F5/bleu F5/bleu'], c: 'plat' }],
  [656212.25, 7104884.80, { dir: 192.6, b: 'brique:#a8603f', p: '#efece4', nv: 2, r: '#2c7a55|s48/blanc p22/blanc', e: ['t66/vert'], c: 'plat', n: ['EUROPÉEN’S PUB', '#2f9a78', '#f4f2ea'] }],
  [656217.05, 7104883.75, { dir: 192.5, b: 'brique:#cfd2d8', p: '#e6e7ea', m: '#5a5d58', nv: 2, r: '#dfe1e5|c78/gris', e: ['y9 f26'], c: 'plat', store: '#ece6d8' }],
  [656224.50, 7104882.05, { dir: 192.6, b: 'brique:#cfd2d8', p: '#e6e7ea', m: '#5a5d58', nv: 2, r: '#dfe1e5|c27/gris c27/gris c27/gris', e: ['f15 _8 f15 f15'], c: 'plat', n: ['LE CLET’CHÉ', '#dfe1e5', '#2a2c30'], store: '#ece6d8' }],
  [656257.05, 7104860.70, { dir: 282.5, b: '#b9b1a2', p: '#cdc6b8', nv: 4, pans: [[0, 30, 'brique:#a5714f']], r: 'c9/bleu c25/noir p7/brun c22/blanc c15/blanc', e: ['f9 f9 l15/verre t22 t22 l12/verre'], c: 'corniche', n: [['ISA INTÉRIM', '#2b6fb5', '#ffffff', 2, 14], ['L’ANDALOU CHEZ CAZ', '#2f3a45', '#eef0f0', 16, 42], ['SVELTÉO', '#2b2d31', '#e8e4f0', 54, 78], ['DÉPILÉO', '#2b2d31', '#e85a9a', 80, 97]], g: 'service' }],
  [656253.00, 7104842.60, { dir: 282.6, b: '#b9b1a2', p: '#cdc6b8', nv: 4, r: 'p9/gris a10 p8/brun c50/noir', e: ['l19/verre l19/verre t24 t24'], c: 'corniche', n: ['DESSANGE', '#1d1d1f', '#f4f2ee', 46, 100], g: 'service' }],
  [656250.00, 7104829.05, { dir: 282.6, b: '#b9b1a2', p: '#cdc6b8', nv: 4, r: 'c26/noir p11/brun f10 f10', e: ['t40 l40/verre'], c: 'corniche', n: ['', '#1d1d1f', '', 0, 34] }],
  [656245.10, 7104807.45, { dir: 282.5, b: '#b9b1a2', p: '#cdc6b8', nv: 4, r: 'p10/brun c78/noir', e: ['l20/verre t33 t33'], c: 'corniche', n: ['SQUARE HABITAT', '#3a3f42', '#f2f2ef', 17, 100], g: 'service' }],
  [656242.20, 7104793.90, { dir: 282.6, b: '#b9b1a2', p: '#cdc6b8', nv: 4, pans: [[34, 100, 'brique:#a5714f']], r: 'c12/noir p8/brun f12 p8/gris c28/noir', e: ['l28/verre f12 f12 f12'], c: 'corniche' }],
  [656208.30, 7104782.60, { dir: 12.8, b: 'brique:#8a5a48', p: '#cfcabe', nv: 7, r: 'brique:#8a5a48|c86/gris', e: ['f14 l58/noir'], c: 'plat', n: ['LAFORÊT', '#d5d6d8', '#2456b0'], g: 'service' }],
  [656171.20, 7104792.30, { dir: 102, b: 'brique:#8f5742', p: '#4a4d50', nv: 3, r: '#dfdbd0|c90/noir', e: ['t70'], c: 'plat', n: ['MOBALPA', '#e4e1d6', '#1f7a48'], g: 'bazar' }],
  // ————— Centre commercial, côté parc de la Marine —————
  [655927.85, 7104516, { dir: 193, b: 'brique:#b06a48', p: '#eceae5', m: '#33383c', nv: 1, r: 'y2 c15/noir y2 c15/noir y2 c14/noir y2 c15/noir y2 c17/noir y2', e: ['#eceae5|t94/noir'], c: 'plat', n: [['BOHÉBON', '#2f3438', '#f0ede4', 14, 48], ['POINT B', '#2a2d31', '#f5f5f2', 62, 88]], d: ['E. LECLERC', 1] }],
  // ————— Place de la Gare (avril 2016) : rive sud d'est en ouest, rive est du nord au sud, puis l'hôtel —————
  [655711.3, 7104018.7, { dir: 343, b: '#aaa3ab', p: '#dcd8d8', m: '#f0f0ee', nv: 2, r: '#d9d6d2|s24/blanc p10/blanc s24/blanc f12', e: ['f14 f14 f14'], c: 'attique' }],
  [655701.6, 7104013.5, { dir: 343, b: '#c9c5bd', p: '#e4e1da', m: '#6d7073', nv: 3, r: '#d8d2c4|c26/jaune c26/jaune c26/jaune', e: ['f11 f11 f11 f11 f11'], c: 'attique' }],
  [655695, 7104008.2, { dir: 343, b: 'brique:#6f3a30', p: '#d3c9b5', m: '#e9e6de', nv: 2, r: '#dccfae|a17 a17 a17', e: ['f16 f16 f16', 't20 t20 t20'], c: 'corniche' }],
  [655688.3, 7104006.3, { dir: 343, b: 'brique:#a8683f', p: '#e6dfcf', m: '#f0f0ee', nv: 3, r: '#9a4a2c|c48/gris p16/bleu', e: ['t62/blanc', 't62/blanc', 'f18 f18 f18'], c: 'corniche' }],
  [655682.2, 7104004.1, { dir: 343, b: 'brique:#a2452e', p: '#2b3350', m: '#2b3350', nv: 3, r: '#2f3648|s28/blanc s28/blanc p12/noir', e: ['t36/noir t36/noir'], c: 'attique' }],
  [655675.5, 7104001.5, { dir: 343, b: 'brique:#cbb583', p: '#e5d9b8', m: '#2f3a48', nv: 3, r: '#1f4a35|c34/vert p12/noir c34/noir', e: ['f13 l22/noir f13'], c: 'attique' }],
  [655731.3, 7104047.4, { dir: 260, b: 'brique:#8f4033', raies: 1, p: '#e2d9c4', m: '#f1f1ee', nv: 3, r: '#e9dcae|c30/noir p10/noir c40/noir', e: ['f15 f15 f15'], c: 'corniche', store: '#e8c84a' }],
  [655737.1, 7104039.1, { dir: 260, b: 'brique:#8f4a3b', p: '#d9d2c2', m: '#f1f1ee', nv: 2, r: '#e4dac0|c36/noir c36/noir', e: ['f15 f15 f15 f15'], c: 'attique' }],
  [655742, 7104031.8, { dir: 260, b: 'brique:#9a5142', p: '#d9d2c2', m: '#f1f1ee', nv: 3, r: '#6a3f5e|c40/noir p10/noir c30/noir', e: ['f15 f15 f15'], c: 'corniche' }],
  [655659.2, 7104084.8, { dir: 250, b: '#cfccc3', p: '#dedbd2', m: '#4a4f4c', nv: 4, r: '#33424f|c44/noir c44/noir', e: ['f12/vert f12/vert f12/vert f12/vert'], c: 'plat', n: [['ESPACE DK’BUS', '#1f5fa8', '#ffffff', 0, 48]], g: 'service' }],
];

/**
 * Terrasses et vérandas sur l'espace public : [X, Y du centre, direction regardée, dessin]. L largeur, P profondeur ; toit : véranda fermée
 * (n enseigne, f fond, e lettres) ; v : hauteur des claustras vitrés, bas : partie pleine ; par : [nombre, côté, couleur, replié] ;
 * c ossature, t plateaux, ch chaises, rond tables rondes, sol plancher, fl bacs fleuris, bande store. terrasses3d.js les dessine.
 */
(typeof window === 'undefined' ? self : window).TERRASSES = [
  // Quai de la Citadelle (septembre 2025)
  [655773.6, 7104751.4, 127, { L: 6, P: 2.6, ch: '#3a3430', t: '#5a3d2c' }], // L'Abordage
  [655783.6, 7104763.5, 127, { L: 7.4, P: 4.4, c: '#5b6268', v: 1.15, bas: 0.55, ch: '#4a4f54', fl: '#b8323a' }], // Grazie
  [655789.4, 7104770.6, 127, { L: 6, P: 4.6, c: '#2c3034', v: 1.75, bas: 0.1, ch: '#3c4044', t: '#6d7276', par: [2, 2.6, '#23262a', 1] }], // Le Sweet
  [655794.6, 7104777.4, 127, { L: 7, P: 3.4, ch: '#c69a5a', t: '#c9b08a', rond: 1 }], // chaises de rotin
  [655819.4, 7104813.6, 127, { L: 6.6, P: 4.8, toit: '#dfe1e0', c: '#3c464d', n: 'LE PUZZLE', f: '#3c464d', e: '#f5f5f2' }],
  [655826.4, 7104822.6, 127, { L: 7.2, P: 4.8, toit: '#dfe1e0', c: '#46545d', n: 'PORT ROYAL', f: '#46545d', e: '#eef0ee' }],
  [655934.5, 7104960, 126, { L: 7.6, P: 5.2, sol: 'platelage', c: '#232323', v: 2.1, bas: 1.15, ch: '#2b2b2b', t: '#3a3a3a' }], // La Marie Jane
  // Au pied de la tour du Leughenaer et place du Minck (août 2024 à octobre 2025)
  [656318.3, 7105134.5, 205.6, { L: 9.8, P: 4.6, c: '#3b4045', v: 1.45, bas: 0.12, ch: '#33383c', t: '#4a4f52' }], // L'Aréna
  [656328.2, 7105129.8, 205.6, { L: 9.8, P: 4.4, c: '#b9a98c', v: 1.3, bas: 0.55, ch: '#2f3236', t: '#6d5a48', par: [2, 2.6, '#efece4', 1], fl: 1 }], // La Maison
  [656311.9, 7105157.8, 274.7, { L: 7.2, P: 4.4, sol: 'platelage', c: '#4a4f54', v: 1.4, bas: 0.12, ch: ['#5a5f62', '#e4e1d8'], t: '#6a6f72' }], // À Mi-Chemin
  [656312.8, 7105166.1, 274.7, { L: 8.6, P: 4.6, sol: 'platelage', c: '#4a4f54', v: 1.4, bas: 0.12, ch: '#33383c', t: '#6a6f72', bande: '#cf5a3a' }], // Aux Indépendants
  [656324.6, 7105070.8, 273, { L: 5, P: 2.6, ch: '#8a8f92', t: '#8a6a4a' }], // Du Bol
  [656323.8, 7105063.6, 273, { L: 6.6, P: 5.4, ch: '#9aa0a3', t: '#7d3a3e', par: [2, 2.8, '#efece4'] }], // Aux Dames du Minck
  [656324.2, 7105057, 273, { L: 5.4, P: 4.6, ch: '#6a8a64', t: '#7f9a78', rond: 1 }], // Petite Marée
  // Place Charles-Valentin (août 2024)
  [656222.4, 7104874.7, 192.6, { L: 14, P: 4.4, ch: '#33373b', t: '#4a4f52', bande: '#ece6d8' }], // Le Clet'ché, sur la place
  [656232.2, 7104880.6, 102.5, { L: 7.6, P: 4, ch: '#33373b', t: '#4a4f52', bande: '#ece6d8' }], // Le Clet'ché, rue Jean-Jaurès
  // Place Jean-Bart
  [656184.1, 7104556.6, 275, { L: 21, P: 4.6, c: '#4a5156', v: 1.75, bas: 0.5, ch: '#2f3236', t: '#8a6a4a', par: [5, 3.9, '#b3202c'], fl: '#c8303a' }], // Le Grand Morien
  [656189.6, 7104545.4, 186, { L: 13, P: 4.2, c: '#4a5156', v: 1.75, bas: 0.5, ch: '#2f3236', t: '#8a6a4a', par: [3, 3.9, '#b3202c'], fl: '#c8303a' }],
  [656237.6, 7104545.2, 183, { L: 10, P: 4.8, c: '#33383c', v: 1.35, bas: 0.4, ch: '#33383c', par: [2, 4, '#a8242e'] }], // Food Guys
  [656257.6, 7104545.4, 183, { L: 10.4, P: 5, c: '#33383c', v: 1.3, bas: 0.35, ch: ['#e6e6e2', '#33383c'], t: '#4a3a30', par: [2, 4.4, '#7d4a3c'], fl: 1 }], // Jef'rais
  [656255.8, 7104526.4, 183, { L: 7.4, P: 5, ch: ['#eeeeea', '#8fae3a'], t: '#d9d8d2', par: [3, 3, '#b3202c', 1] }], // Jef'rais, sur la place
  [656278.2, 7104542.2, 200, { L: 9.5, P: 5.6, ch: '#2f3a34', t: '#4a4f52', par: [2, 4.4, '#b3202c'] }], // Le Milord
  [656171.4, 7104541, 97, { L: 9, P: 5, ch: '#2f3236', t: '#b48a55' }], // Pitaya
  [656170.6, 7104551.4, 97, { L: 9, P: 5.6, ch: '#34507a', t: '#34507a', rond: 1 }], // Maison Vaucamps
  [656174.4, 7104527, 97, { L: 7.6, P: 5.4, ch: '#8a2a2e', t: '#4a4f52', par: [2, 3.7, '#b3303a'] }], // La Civette
  [656222, 7104461.4, 168, { L: 7, P: 2.4, ch: '#8a2a2e', t: '#4a3a34' }], // L'Éclipse
  [656274.8, 7104466.5, 358, { L: 5, P: 3, ch: '#a9aeb0', t: '#8d9294', rond: 1, par: [1, 3.2, '#a8343a'] }], // Au Palais Jean Bart, à droite de sa véranda
  // Parc de la Marine, au pied du centre commercial
  [655920.6, 7104508, 193, { L: 13, P: 4.6, c: '#33383c', v: 1.5, bas: 0.5, ch: '#5a5f62', t: '#6d5a48' }], // Bohébon
  [655940.4, 7104503.6, 191, { L: 11, P: 4.4, c: '#2c3034', v: 1.5, bas: 0.5, ch: '#2f3236', t: '#8a6a4a' }], // Point B
  [655961.4, 7104497.6, 198, { L: 15, P: 4.8, c: '#33383c', v: 1.3, bas: 0.5, ch: '#e6e6e2', t: '#6d5a48', par: [4, 3, '#b9bcbc', 1], fl: 1 }], // IT Trattoria
  [655992, 7104485, 198, { L: 10, P: 4.2, ch: '#2f3236', t: '#8a6a4a' }], // Crêpe Touch
  // Digue de Mer
  [656927.4, 7106134, 346, { L: 12, P: 5.8, c: '#33383c', v: 1.35, bas: 0.1, ch: '#33302e', t: '#a07a52', par: [3, 3.8, '#efeee9'] }], // La Patatière
  [657420.1, 7106233.7, 348, { L: 5.8, P: 2.4, c: '#5b6268', v: 1.3, bas: 0.2, ch: '#33383c' }], // Marie Galette
  [657430.4, 7106233.4, 348, { L: 10, P: 5.2, c: '#4a3226', v: 1.15, bas: 0.45, ch: '#3a2f2a', t: '#c9c6bd' }], // Un pied dans l'eau
  [657454.6, 7106240.4, 348, { L: 4.6, P: 2.4, c: '#8f9aa0', v: 1.2, bas: 0.15, ch: '#2447b8', t: '#d9d8d2' }], // Beyrouth
  [657470.8, 7106244.1, 348, { L: 9, P: 2.8, c: '#8f9aa0', v: 1.2, bas: 0.15, ch: '#33383c', par: [2, 2.6, '#9a2a2e', 1] }], // Tchin Tchin et La Paillotte
  [657614.9, 7106273.5, 348, { L: 7, P: 4, c: '#7e8f9b', v: 1.1, bas: 0.1, ch: '#8a5a3a', t: '#c9b08a', fl: 1 }], // La Cocotte
  [657622.2, 7106275, 348, { L: 6, P: 4.4, sol: 'platelage', c: '#33383c', v: 1.5, bas: 0.2, ch: '#33383c' }], // Face à la Mer
  [657627.8, 7106276.2, 348, { L: 5.6, P: 4.4, sol: 'platelage', c: '#5b6a72', v: 1.3, bas: 0.15, ch: '#b48a55', t: '#5a4636', fl: 1 }], // Brasserie de la Plage
  [657635.6, 7106274.4, 348, { L: 6.4, P: 5.4, toit: '#5b6268', c: '#59616a', n: 'COMME VOUS VOULEZ', f: '#59616a', e: '#f1f1ee', h: 2.7 }],
  [657690.6, 7106282.4, 348, { L: 12, P: 3.8, c: '#8f9aa0', v: 0.95, bas: 0.05, ch: '#2c2f33', t: '#4a3a34' }], // Le Malouin
];
/**
 * Murs de clôture relevés sur photo, là où OpenStreetMap ne donne que le tracé : [X, Y (un point du mur, Lambert 93), { h hauteur,
 * m matière (pierre : grands blocs), c teinte, bandeau hauteur de la bande lisse du haut, portes : [[X, Y, largeur, hauteur, couleur]] }].
 */
window.MURS_RELEVES = [
  [657325.6, 7106208.4, { h: 3.35, m: 'pierre', c: '#a19e97', bandeau: 0.85, portes: [[657325.6, 7106208.4, 0.95, 2.08, '#eceeec']] }], // villa du 26, digue de Mer
];
