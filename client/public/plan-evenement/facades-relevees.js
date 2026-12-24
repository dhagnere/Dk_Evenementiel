/*
 * Façades reconnues à l'œil sur des photos de rue : centre de l'emprise en Lambert 93 (à deux mètres près), puis teinte et matière des
 * murs ; pied : rez-de-chaussée peint en clair, raies : bandes claires dans la brique, fer : garde-corps aux fenêtres.
 * Une ligne ici l'emporte sur ce que dit l'IGN (habillage.js). C'est là qu'une maison se corrige.
 */
(typeof window === 'undefined' ? self : window).FACADES_RELEVEES = [
  // Université, avenue Maurice-Schumann : lames de bois gris-brun
  [655579.3, 7104561.1, { teinte: '#7f7164', mat: 'bois' }],
  [655536.3, 7104581, { teinte: '#7f7164', mat: 'bois' }],
  [655561.2, 7104578.2, { teinte: '#7f7164', mat: 'bois' }],
  // Place Charles-Valentin : passage du cours François-Bart, immeuble bas du sud
  [656247.55, 7104818.15, { teinte: '#b9b1a2', mat: 'beton' }],
  [656220.8, 7104784.4, { teinte: '#8a5f4c', mat: 'brique', pied: 1 }],
  [656231.8, 7104783.3, { teinte: '#8a5f4c', mat: 'brique', pied: 1 }],
  // Rue Dupouy, à la suite de l'immeuble du Palais Jean Bart : même brique brune
  [656290, 7104444.9, { teinte: '#a06d4e', mat: 'brique' }],
  [656291.8, 7104440, { teinte: '#a06d4e', mat: 'brique' }],
  // Rue Thévenet : au-dessus du passage
  [656281.35, 7104588.35, { teinte: '#85402f', mat: 'brique' }],
  // Place Turenne et avenue Kléber
  [657527, 7105936, { teinte: '#8a5443', mat: 'brique', pied: 1, raies: 1, fer: 1 }], // banque au coin de l'avenue
  [657516, 7105962, { teinte: '#a87a66', mat: 'brique', pied: 1, fer: 1 }],
  [657526, 7105966, { teinte: '#dedad0', mat: 'enduit', fer: 1 }],
  [657530, 7105971, { teinte: '#d8d4ca', mat: 'enduit' }],
  [657537, 7105971, { teinte: '#dcd8ce', mat: 'enduit' }],
  [657535, 7105921, { teinte: '#d9d6cc', mat: 'enduit' }],
  [657532, 7105910, { teinte: '#d9d6cc', mat: 'enduit' }],
  [657532, 7105891, { teinte: '#9a5540', mat: 'brique' }],
  [657526, 7105886, { teinte: '#8a5a49', mat: 'brique', raies: 1, fer: 1 }],
  [657518, 7105882, { teinte: '#8f8470', mat: 'brique' }],
  [657475, 7105871, { teinte: '#d8d3c4', mat: 'enduit' }],
  [657469, 7105869, { teinte: '#d8d3c4', mat: 'enduit' }],
  [657463, 7105861, { teinte: '#9a5540', mat: 'brique' }],
  [657445, 7105856, { teinte: '#cfc7b0', mat: 'pierre' }],
  [657438, 7105854, { teinte: '#a05a44', mat: 'brique' }],
  [657484, 7105997, { teinte: '#c3ab7e', mat: 'brique' }],
  [657489, 7106002, { teinte: '#dedbd2', mat: 'enduit', fer: 1 }],
  [657496, 7106003, { teinte: '#d3d0c8', mat: 'enduit' }],
  [657501, 7106004, { teinte: '#8f5a48', mat: 'brique' }],
  [657511, 7105986, { teinte: '#dcd9d0', mat: 'enduit' }],
];
