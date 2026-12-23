/*
 * Façades de la ville relevées sur photos de rue, hors digue de Mer. Mêmes signes que releves-digue.js ; X, Y : centre de l'emprise du
 * bâtiment de l'IGN (Lambert 93), dir : direction vers laquelle regarde la façade, en degrés depuis le nord.
 */
(typeof window === 'undefined' ? self : window).FACADES_VILLE = [
  // ————— Quai de la Citadelle, du pont de l'Université vers le nord (photos de septembre 2025) —————
  [655762, 7104761.2, { dir: 141, b: 'brique:#b0674a', p: '#e9e4d9', r: 'c84/bois', e: ['l40/blanc f24'], c: 'plat', n: ['L’ABORDAGE', '#8a7355', '#3a2417'] }],
  [655775.7, 7104764.3, { dir: 127, b: 'brique:#b0674a', p: '#e9e4d9', r: 'c44/bleu g14/bois a30', e: ['t28 f10 t28'], c: 'attique', n: [['AUX MABOULES', '#1f4aa0', '#9fd8ff', 4, 50], ['GRAZIE PASTA', '#e4ece4', '#2f8a4e', 68, 100]], store: '#1f4aa0' }],
  [655786.2, 7104778.8, { dir: 127, b: 'brique:#b0674a', p: '#e9e4d9', r: 'c28/rouge y2 c26/noir y2 c26/gris', e: ['t26 t26 t26'], c: 'attique', n: [['LE SWEET', '#3f4348', '#f0ede6', 0, 33], ['GRAZIE LA PIZZERIA', '#dfe9e0', '#2f8a4e', 35, 67]] }],
  [655789.7, 7104798.4, { dir: 127, b: 'brique:#b0674a', p: '#e9e4d9', r: 's28/blanc f9 p7/vert s26/brun', e: ['t34 t34'], c: 'plat' }],
  [655800, 7104810.8, { dir: 127, plat: 10.6, b: 'brique:#b0674a', p: '#e9e4d9', r: 'p6/vert y2 c17/blanc y2 c17/blanc y2 c32/noir', e: ['t28 t28 t28'], c: 'attique', n: [['MAISON DE L’EUROPE', '#2456a6', '#ffd84a', 10, 52], ['LE PUZZLE', '#3c464d', '#f5f5f2', 60, 100]] }],
  [655814.1, 7104828, { dir: 127, b: 'brique:#b0674a', p: '#e9e4d9', r: 'c92/noir', e: ['t70'], c: 'plat', n: ['PORT ROYAL', '#46545d', '#eef0ee'] }],
  [655838.9, 7104866.1, { dir: 128, b: 'brique:#bfa679', p: '#a8614a', m: '#e9e6dd', r: 'a7 a7 A9 a7 A9 a7 A9 a7 a7', e: ['a6 a6 a6 a6 a6 a6 a6 a6 a6'], c: 'corniche', d: ['MUSÉE MARITIME ET PORTUAIRE', 1] }],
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
];
