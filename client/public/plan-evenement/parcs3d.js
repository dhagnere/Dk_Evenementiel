/*
 * Parcs, jardins et rues d'après OpenStreetMap (voirie.js) : statues, fontaines et stèles, jeux d'enfants, petits terrains, tables et
 * toilettes, murets, navires à quai. L'emplacement et le nom sont relevés ; les formes sont types, et une sculpture contemporaine n'est
 * représentée que par un volume neutre, jamais par sa copie.
 */
window.Parcs3D = (() => {
  const X = THREE, O = Objets, OU = Ouvrages3D, { Kit, m, texture } = O, PI = Math.PI;
  const pierre = () => m('#b9b2a2', { roughness: 0.92 }), clair = () => m('#d3cdbf', { roughness: 0.9 }), granit = () => m('#7e7b76', { roughness: 0.75 }), sombre = () => m('#3b3a36', { roughness: 0.7 }), bronze = () => m('#4d6157', { roughness: 0.55, metalness: 0.4 }), fonte = () => m('#1f4a36', { roughness: 0.5, metalness: 0.35 }), eau = () => m('#5b8793', { roughness: 0.1, metalness: 0.1 }), acier = () => m('#8b9499', { roughness: 0.45, metalness: 0.6 }), bois = () => m('#8a6a45', { roughness: 0.85 });
  const tirage = (n, k) => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

  // ————— Statues et monuments —————
  const degres = (k, l, n = 3, h = 0.16, pas = 0.6) => { for (let i = 0; i < n; i++) k.box(l - i * pas, h, l - i * pas, clair(), 0, h / 2 + i * h, 0); return n * h; };
  const personnage = (k, y, e, bras = 1) => { const c = '#4d6157', g = new Kit(); O.gens(g, 0, 0, 0, { peau: c, haut: c, bas: c, tete: c, bras }); g.add(new X.ConeGeometry(0.42, 1.25, 12), bronze(), 0, 0.72, -0.05).scale.z = 0.7; g.g.scale.setScalar(e); g.g.position.y = y; k.g.add(g.g); };
  const socle = (k, y, w, h) => { k.box(w + 0.3, 0.28, w + 0.3, clair(), 0, y + 0.14, 0); k.box(w, h, w, pierre(), 0, y + 0.28 + h / 2, 0); k.box(w + 0.26, 0.2, w + 0.26, clair(), 0, y + 0.38 + h, 0); k.box(w * 0.62, h * 0.4, 0.03, sombre(), 0, y + 0.28 + h * 0.55, w / 2 + 0.015); return y + 0.48 + h; };
  const F = {
    statue: () => { const k = new Kit(); personnage(k, socle(k, degres(k, 3.2), 1.2, 1.9), 1.35); return k.g; },
    buste: () => { const k = new Kit(), y = socle(k, 0, 0.75, 1.5); k.add(new X.SphereGeometry(0.34, 14, 10, 0, 7, 0, 1.7), bronze(), 0, y + 0.02, 0).scale.set(1.15, 0.95, 0.7); k.cyl(0.11, 0.24, bronze(), 0, y + 0.4, 0); k.add(new X.SphereGeometry(0.2, 14, 12), bronze(), 0, y + 0.66, 0.02).scale.y = 1.25; return k.g; },
    stele: (p) => { const k = new Kit(), g = tirage(p.r, 1) < 0.5; k.box(2.2, 0.16, 1.2, clair(), 0, 0.08, 0); k.box(1.2, g ? 1.7 : 2.1, 0.32, g ? granit() : pierre(), 0, 0.16 + (g ? 0.85 : 1.05), 0); k.box(0.86, 0.8, 0.03, sombre(), 0, 1.15, 0.17); for (const u of [-0.8, 0.8]) { k.cyl(0.2, 0.3, m('#8a5a44', { roughness: 0.9 }), u, 0.31, 0.3, 'y', 0.26, 10); k.add(new X.SphereGeometry(0.27, 10, 8), m('#5d7d3c', { roughness: 1 }), u, 0.55, 0.3); } return k.g; },
    morts: () => { const k = new Kit(), y = degres(k, 4.4); k.box(2.1, 1.3, 2.1, pierre(), 0, y + 0.65, 0); k.add(new X.CylinderGeometry(0.42, 0.82, 4.8, 4), clair(), 0, y + 3.7, 0, 0, PI / 4); k.add(new X.ConeGeometry(0.42, 0.55, 4), clair(), 0, y + 6.37, 0, 0, PI / 4); k.box(1.3, 0.8, 0.04, sombre(), 0, y + 0.7, 1.07); k.add(new X.TorusGeometry(0.32, 0.07, 8, 20), bronze(), 0, y + 2.4, 0.62); for (const u of [-1.7, 1.7]) { k.cyl(0.03, 5.5, acier(), u, y + 2.7, -1.1, 'y', 0.03, 7); [['#1d3f8a', 0], ['#eceae4', 1], ['#b3262b', 2]].forEach(([c, i]) => k.box(0.36, 0.72, 0.02, m(c), u + 0.22 + i * 0.36, y + 4.95, -1.1)); } return k.g; },
    // Volume neutre : l'œuvre elle-même n'est pas copiée
    oeuvre: (p) => { const k = new Kit(), t = p.m === 'metal' || p.m === 'bronze' || (p.m !== 'stone' && tirage(p.r, 2) < 0.5); k.box(1.7, 0.3, 1.7, clair(), 0, 0.15, 0); if (t) { for (let i = 0; i < 3; i++) k.box(0.1, 2.3 - i * 0.5, 0.9, m('#6d5b4d', { roughness: 0.6, metalness: 0.4 }), -0.4 + i * 0.4, 0.3 + (2.3 - i * 0.5) / 2, 0, 0.35 * i); } else { k.add(new X.DodecahedronGeometry(0.75, 0), pierre(), 0, 1.0, 0, 0.3, p.r % 6).scale.set(0.9, 1.1, 0.8); k.add(new X.DodecahedronGeometry(0.45, 0), pierre(), 0.1, 1.95, 0, 0.6, 1); } return k.g; },
    fontaine: (p) => { const k = new Kit(), r = Math.max(1.6, Math.min(9, Math.sqrt((p.s || 12) / PI))); k.cyl(r, 0.5, clair(), 0, 0.25, 0, 'y', r, 36); k.cyl(r - 0.28, 0.02, eau(), 0, 0.51, 0, 'y', r - 0.28, 36); const j = m('#dfeef2', { transparent: true, opacity: 0.55, roughness: 0.15 }), n = r > 3 ? 8 : 0; k.cyl(0.3, 0.7, pierre(), 0, 0.7, 0, 'y', 0.42, 14); k.cyl(0.05, 1.8, j, 0, 1.7, 0, 'y', 0.14, 8); for (let i = 0; i < n; i++) { const a = (i * 2 * PI) / n; k.bar([Math.cos(a) * r * 0.72, 0.5, Math.sin(a) * r * 0.72], [Math.cos(a) * r * 0.4, 1.7, Math.sin(a) * r * 0.4], 0.035, j); } return k.g; },
    // Fontaine Wallace, modèle public de Charles-Auguste Lebourg (1872)
    wallace: () => { const k = new Kit(), v = fonte(); k.cyl(0.62, 0.16, clair(), 0, 0.08, 0, 'y', 0.62, 8); k.cyl(0.46, 0.3, v, 0, 0.31, 0, 'y', 0.4, 8); k.cyl(0.34, 0.62, v, 0, 0.77, 0, 'y', 0.3, 8); k.cyl(0.4, 0.12, v, 0, 1.13, 0, 'y', 0.42, 8); for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2, g = new Kit(); g.cyl(0.085, 0.95, v, 0, 0.47, 0, 'y', 0.06, 9); g.add(new X.SphereGeometry(0.08, 9, 7), v, 0, 1.03, 0); g.bar([0, 0.85, 0], [0, 1.18, 0.02], 0.03, v); g.g.position.set(Math.cos(a) * 0.27, 1.18, Math.sin(a) * 0.27); k.g.add(g.g); } k.cyl(0.42, 0.1, v, 0, 2.4, 0, 'y', 0.4, 12); k.add(new X.SphereGeometry(0.38, 16, 9, 0, 7, 0, PI / 2), v, 0, 2.44, 0).scale.y = 0.75; k.add(new X.ConeGeometry(0.07, 0.3, 8), v, 0, 2.86, 0); return k.g; },
    canon: () => { const k = new Kit(), n = m('#2b2e31', { roughness: 0.5, metalness: 0.5 }); k.box(1.5, 0.16, 2.6, clair(), 0, 0.08, 0); k.box(0.6, 0.4, 1.3, bois(), 0, 0.55, -0.35); for (const u of [-0.42, 0.42]) for (const v of [-0.75, 0.05]) k.cyl(0.24, 0.12, bois(), u, 0.4, v, 'x', 0.24, 14); k.bar([0, 0.8, -1], [0, 1.02, 1.35], 0.15, n, 14); k.add(new X.SphereGeometry(0.12, 10, 8), n, 0, 0.78, -1.1); return k.g; },
    croix: () => { const k = new Kit(), y = degres(k, 1.8, 2); k.box(0.7, 0.9, 0.7, pierre(), 0, y + 0.45, 0); k.box(0.2, 2.9, 0.2, clair(), 0, y + 2.3, 0); k.box(1.3, 0.2, 0.2, clair(), 0, y + 2.95, 0); return k.g; },
    oratoire: () => { const k = new Kit(), b = m('#7d5a4b', { roughness: 0.9 }); k.box(1.5, 2, 1.3, b, 0, 1, 0); k.box(0.7, 1, 0.1, m('#e9e5da'), 0, 1.25, 0.62); k.box(0.24, 0.55, 0.12, m('#8fb0cf'), 0, 1.1, 0.66); k.prof([[-0.95, 2], [0.95, 2], [0, 2.8]], 1.55, m('#4a4d52', { roughness: 0.7 }), 0.02); k.box(0.06, 0.4, 0.06, clair(), 0, 3, 0.6); k.box(0.24, 0.06, 0.06, clair(), 0, 3.05, 0.6); return k.g; },
    mat: () => { const k = new Kit(); k.cyl(0.07, 8.5, m('#e6e7e6', { roughness: 0.35 }), 0, 4.25, 0, 'y', 0.045, 9); k.add(new X.SphereGeometry(0.09, 9, 7), m('#c9a648', { metalness: 0.6, roughness: 0.3 }), 0, 8.55, 0); [['#1d3f8a', 0], ['#eceae4', 1], ['#b3262b', 2]].forEach(([c, i]) => k.box(0.55, 1.1, 0.02, m(c), 0.33 + i * 0.55, 7.8, 0)); return k.g; },
  };
  for (const [n, f] of Object.entries(F)) Monuments3D.STATUES[`osm-${n}`] = (p) => O.fusion(f(p));

  // ————— Jeux et petits équipements —————
  const VIF = ['#d8432e', '#f0b323', '#2e7fc1', '#3f9a4a', '#e07a26'], vif = (n) => m(VIF[n % VIF.length], { roughness: 0.45 });
  const poteau = (k, x, z, h, mat, r = 0.06) => k.cyl(r, h, mat, x, h / 2, z, 'y', r, 8);
  const J = {
    toboggan: (k, n) => { const p = bois(); for (const u of [-0.6, 0.6]) for (const v of [-0.6, 0.6]) poteau(k, u, v, 2.7, p, 0.07); k.box(1.35, 0.08, 1.35, p, 0, 1.4, 0); k.add(new X.ConeGeometry(1.15, 0.8, 4), vif(n), 0, 3.05, 0, 0, PI / 4); const a = vif(n + 1); k.bar([0.75, 1.42, 0], [2.9, 0.3, 0], 0.05, a); k.box(2.45, 0.05, 0.55, a, 1.83, 0.86, 0, 0, 0, -0.48); for (const v of [-0.3, 0.3]) k.box(2.45, 0.2, 0.04, a, 1.85, 0.97, v, 0, 0, -0.48); for (let i = 1; i < 5; i++) k.bar([-0.75 - (4 - i) * 0.09, i * 0.28, -0.3], [-0.75 - (4 - i) * 0.09, i * 0.28, 0.3], 0.025, acier()); for (const v of [-0.6, 0.6]) k.box(1.2, 0.6, 0.05, vif(n + 2), 0, 1.75, v); },
    balancoire: (k, n) => { const p = vif(n); for (const u of [-1.7, 1.7]) for (const v of [-0.9, 0.9]) k.bar([u, 0, v], [u, 2.3, 0], 0.05, p, 8); k.bar([-1.75, 2.3, 0], [1.75, 2.3, 0], 0.05, p, 8); for (const u of [-0.75, 0.75]) { for (const v of [-0.2, 0.2]) k.bar([u + v, 2.3, 0], [u + v, 0.5, 0], 0.012, acier(), 5); k.box(0.46, 0.05, 0.22, sombre(), u, 0.48, 0); } },
    ressort: (k, n) => { k.add(new X.TorusGeometry(0.13, 0.03, 6, 14), acier(), 0, 0.12, 0, PI / 2); k.add(new X.TorusGeometry(0.13, 0.03, 6, 14), acier(), 0, 0.26, 0, PI / 2); k.rbox(0.85, 0.36, 0.16, 0.07, vif(n), 0, 0.56, 0); k.add(new X.SphereGeometry(0.17, 10, 8), vif(n), 0.42, 0.82, 0); k.bar([0.24, 0.78, -0.2], [0.24, 0.78, 0.2], 0.02, acier()); },
    tourniquet: (k, n) => { k.cyl(1.05, 0.08, vif(n), 0, 0.2, 0, 'y', 1.05, 22); k.cyl(0.05, 0.9, acier(), 0, 0.6, 0); for (let i = 0; i < 4; i++) { const a = (i * PI) / 2; k.bar([0, 0.95, 0], [Math.cos(a) * 0.95, 0.8, Math.sin(a) * 0.95], 0.025, acier()); k.bar([Math.cos(a) * 0.95, 0.8, Math.sin(a) * 0.95], [Math.cos(a) * 0.95, 0.24, Math.sin(a) * 0.95], 0.025, acier()); } },
    araignee: (k, n) => { k.cyl(0.07, 3.6, acier(), 0, 1.8, 0, 'y', 0.07, 9); const r = 2.1, p = (i, t) => { const a = (i * PI) / 4; return [Math.cos(a) * r * (1 - t), 3.5 * t, Math.sin(a) * r * (1 - t)]; }, c = vif(n); for (let i = 0; i < 8; i++) { k.bar(p(i, 0), p(i, 1), 0.02, c, 5); for (const t of [0.2, 0.42, 0.64, 0.84]) k.bar(p(i, t), p(i + 1, t), 0.016, c, 5); } },
    cabane: (k, n) => { k.box(1.5, 1.1, 1.3, bois(), 0, 0.55, 0); k.box(0.5, 0.75, 0.03, sombre(), 0, 0.4, 0.66); k.prof([[-0.95, 1.1], [0.95, 1.1], [0, 1.75]], 1.5, vif(n), 0.02); },
    pingpong: (k) => { k.box(2.74, 0.07, 1.52, m('#3d6f7d', { roughness: 0.6 }), 0, 0.76, 0); for (const u of [-0.85, 0.85]) k.box(0.18, 0.74, 1.1, pierre(), u, 0.37, 0); k.box(0.03, 0.15, 1.7, acier(), 0, 0.87, 0); },
    panier: (k) => { k.cyl(0.08, 3.1, acier(), 0, 1.55, -0.9, 'y', 0.08, 9); k.bar([0, 3.05, -0.9], [0, 3.2, 0], 0.05, acier()); k.box(1.8, 1.05, 0.05, m('#eceae4', { roughness: 0.5 }), 0, 3.4, 0.02); k.box(0.6, 0.45, 0.06, m('#c4281f'), 0, 3.25, 0.03); k.box(0.52, 0.38, 0.065, m('#eceae4', { roughness: 0.5 }), 0, 3.25, 0.03); k.add(new X.TorusGeometry(0.23, 0.02, 6, 18), m('#d8432e'), 0, 3.05, 0.3, PI / 2); },
    but: (k) => { for (const u of [-1.5, 1.5]) k.cyl(0.05, 2, m('#eceae4'), u, 1, 0, 'y', 0.05, 8); k.box(3.1, 0.1, 0.1, m('#eceae4'), 0, 2, 0); const f = m('#dfe3e4', { transparent: true, opacity: 0.35, side: X.DoubleSide }); k.box(3, 1.9, 0.02, f, 0, 0.95, -0.8); },
    fitness: (k, n) => { const c = vif(n); for (const u of [-0.7, 0.7]) poteau(k, u, 0, 2.3, c); k.bar([-0.7, 2.25, 0], [0.7, 2.25, 0], 0.035, acier()); poteau(k, 1.7, 0.3, 1.3, c); k.bar([1.4, 1.25, 0.3], [2, 1.25, 0.3], 0.03, acier()); k.box(0.5, 0.05, 0.3, sombre(), 1.7, 0.4, 0.5); },
    table: (k) => { const b = bois(); k.box(1.9, 0.06, 0.8, b, 0, 0.75, 0); for (const v of [-0.75, 0.75]) k.box(1.9, 0.05, 0.28, b, 0, 0.45, v); for (const u of [-0.65, 0.65]) { k.bar([u, 0, -0.6], [u, 0.74, -0.2], 0.045, b); k.bar([u, 0, 0.6], [u, 0.74, 0.2], 0.045, b); k.box(0.07, 0.07, 1.6, b, u, 0.4, 0); } },
    toilettes: (k) => { k.rbox(3.4, 2.7, 2.1, 0.12, m('#8f9a94', { roughness: 0.6 }), 0, 1.4, 0); k.box(1, 2.1, 0.05, m('#59635f', { roughness: 0.5 }), 0.6, 1.1, 1.06); k.box(3.6, 0.12, 2.3, m('#59635f'), 0, 2.8, 0); k.plane(0.5, 0.5, O.sign('WC', '#1668b0', '#ffffff', 128, 128), -0.9, 1.9, 1.08); },
    abri: (k) => { const b = bois(); for (const u of [-1.6, 1.6]) for (const v of [-1.1, 1.1]) k.box(0.12, 2.3, 0.12, b, u, 1.15, v); k.prof([[-2, 2.3], [2, 2.3], [0, 3.1]], 2.8, m('#4a4d50', { roughness: 0.8 }), 0.02); k.box(3, 0.06, 0.4, b, 0, 0.45, -0.85); },
    eau: (k) => { k.rbox(0.3, 1, 0.3, 0.04, fonte(), 0, 0.5, 0); k.bar([0, 0.85, 0.1], [0, 0.82, 0.32], 0.025, acier()); },
    poste: (k) => { k.rbox(0.5, 0.95, 0.4, 0.05, m('#f2c318', { roughness: 0.4 }), 0, 0.95, 0); k.box(0.34, 0.03, 0.02, sombre(), 0, 1.2, 0.21); k.box(0.3, 0.48, 0.3, m('#2f3a55'), 0, 0.24, 0); },
    tri: (k) => { for (const [u, c] of [[-1.3, '#3f7d4a'], [0, '#e0b52a'], [1.3, '#2e6da4']]) { k.rbox(1.15, 1.5, 1.15, 0.12, m(c, { roughness: 0.6 }), u, 0.78, 0); k.cyl(0.16, 0.05, sombre(), u, 1.15, 0.58, 'z', 0.16, 14); } },
    panneau: (k) => { for (const u of [-0.6, 0.6]) poteau(k, u, 0, 2, bois()); k.box(1.3, 0.95, 0.06, m('#e7e3d6', { roughness: 0.7 }), 0, 1.45, 0); k.box(1.14, 0.8, 0.065, m('#7fa07c', { roughness: 0.8 }), 0, 1.45, 0); },
    affiche: (k, n) => { k.cyl(0.09, 0.6, acier(), 0, 0.3, 0); k.rbox(1.3, 1.9, 0.22, 0.04, m('#5b6266', { roughness: 0.5 }), 0, 1.55, 0); for (const s of [1, -1]) k.plane(1.12, 1.68, m(['#c9d3d6', '#d8c9a8', '#a9bccb'][n % 3], { emi: '#fff4dc', emissiveIntensity: 0.35 }), 0, 1.55, 0.115 * s, s < 0 ? PI : 0); },
    grandeaffiche: (k, n) => { for (const u of [-1.3, 1.3]) k.box(0.14, 3, 0.14, acier(), u, 1.5, -0.08); k.box(4.2, 3.1, 0.12, m('#5b6266'), 0, 3.4, 0); k.plane(4, 2.9, m(['#c9d3d6', '#d8c9a8', '#a9bccb'][n % 3]), 0, 3.4, 0.07); },
  };
  const PAR_JEU = { slide: 'toboggan', structure: 'toboggan', swing: 'balancoire', springy: 'ressort', roundabout: 'tourniquet', climbingframe: 'araignee', playhouse: 'cabane', seesaw: 'ressort' };
  const SIMPLES = { picnic_table: 'table', fitness_station: 'fitness', toilettes: 'toilettes', abri: 'abri', drinking_water: 'eau', post_box: 'poste', recycling: 'tri', panneau: 'panneau', 'pub:poster_box': 'affiche', 'pub:board': 'affiche', 'pub:column': 'affiche', 'pub:billboard': 'grandeaffiche' };

  // ————— Navires —————
  const coque = (k, l, w, h, mat, pont) => { const s = new X.Shape(); s.moveTo(-l / 2, -w * 0.36); s.quadraticCurveTo(-l / 2 - w * 0.12, 0, -l / 2, w * 0.36); s.lineTo(-l * 0.3, w / 2); s.lineTo(l * 0.2, w / 2); s.quadraticCurveTo(l * 0.4, w * 0.42, l / 2, 0); s.quadraticCurveTo(l * 0.4, -w * 0.42, l * 0.2, -w / 2); s.lineTo(-l * 0.3, -w / 2); const g = new X.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-PI / 2); k.add(g, mat, 0, -0.6, 0); const p = new X.ShapeGeometry(s, 10); p.rotateX(-PI / 2); k.add(p, pont, 0, h - 0.58, 0).scale.set(0.97, 1, 0.93); };
  const navire = (b) => {
    const k = new Kit(), l = b.l, w = Math.max(4, b.w);
    if (/frigate|sail|barque/.test(b.k) && /Duchesse/i.test(b.n) || (!/Sandetti|Princess/i.test(b.n) && /sail|frigate/.test(b.k))) return O.modele({ id: 7, t: 'gvoilierf', w: l, d: w, h: l * 0.52 });
    if (/Sandetti/i.test(b.n)) { // bateau-feu : coque rouge, nom en grand, mât portant la lanterne
      const r = m('#b8231f', { roughness: 0.55 }), bl = m('#e9e7e0', { roughness: 0.6 });
      coque(k, l, w, 4.4, r, m('#8b7a60', { roughness: 0.9 })); k.box(l * 0.34, 2.4, w * 0.6, bl, -l * 0.08, 5, 0); k.box(l * 0.14, 2.1, w * 0.5, bl, l * 0.02, 7.2, 0);
      for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; k.bar([Math.cos(a) * 1.5, 6, Math.sin(a) * 1.5], [Math.cos(a) * 0.7, 14.5, Math.sin(a) * 0.7], 0.12, r); }
      k.cyl(1.3, 0.25, r, 0, 14.6, 0, 'y', 1.3, 16); k.cyl(0.9, 1.7, m('#e8f2f0', { roughness: 0.1, emi: '#ffe2a0', emissiveIntensity: 1 }), 0, 15.6, 0, 'y', 0.9, 14); k.add(new X.ConeGeometry(1.15, 0.8, 14), r, 0, 16.9, 0); k.cyl(0.12, 9, bl, -l * 0.32, 8.2, 0);
      for (const s of [1, -1]) k.plane(l * 0.42, 1.9, O.sign('SANDETTIE', '#b8231f', '#f3f1ea', 512, 96), -l * 0.05, 2, s * (w / 2 + 0.03), s < 0 ? PI : 0);
      return k.g;
    }
    if (/Princess/i.test(b.n)) { // vapeur à aubes
      const n = m('#23262b', { roughness: 0.5 }), bl = m('#eceae4', { roughness: 0.6 }), v = m('#26323b', { roughness: 0.15, metalness: 0.4, emi: '#ffd59a', emissiveIntensity: 0.6 });
      coque(k, l, w * 0.72, 3, n, m('#a08a68', { roughness: 0.9 })); k.box(l * 0.7, 2.3, w * 0.6, bl, -l * 0.02, 3.6, 0); k.box(l * 0.68, 0.9, w * 0.61, v, -l * 0.02, 3.75, 0); k.box(l * 0.72, 0.12, w * 0.7, m('#a08a68'), -l * 0.02, 4.8, 0); k.box(l * 0.12, 1.9, w * 0.4, bl, l * 0.12, 5.8, 0);
      for (const s of [-1, 1]) { k.cyl(2.5, w * 0.16, bl, 0, 1.9, s * w * 0.42, 'z', 2.5, 24); k.cyl(1.9, w * 0.165, n, 0, 1.9, s * w * 0.42, 'z', 1.9, 24); }
      k.cyl(0.95, 5.6, m('#e6e2d6'), -l * 0.04, 7.4, 0, 'y', 0.95, 18); k.cyl(0.98, 1.1, n, -l * 0.04, 9.9, 0, 'y', 0.98, 18); k.cyl(0.12, 12, bois(), l * 0.3, 8, 0, 'y', 0.07); k.cyl(0.1, 9, bois(), -l * 0.36, 7, 0, 'y', 0.06);
      return k.g;
    }
    return O.modele({ id: 3, t: l > 60 ? 'cargo' : 'peniche', w: l, d: w, h: l > 60 ? l * 0.3 : Math.max(5, w) });
  };

  // ————— Murets —————
  const BRIQUE = () => new X.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, map: texture('mur-jardin', 256, 256, (g) => { g.fillStyle = '#c9c2b6'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 16; y++) for (let x = -1; x < 6; x++) { const v = 200 + ((x * 53 + y * 29 + 60) % 50); g.fillStyle = `rgb(${v},${v - 6},${v - 10})`; g.fillRect(x * 51.2 + (y % 2) * 25.6 + 1, y * 16 + 1, 49, 14); } }, 1) });
  let matMur = null;
  /** Grands blocs de pierre ou de béton taillé, par assises de 60 cm. */
  const BLOCS = () => new X.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: X.DoubleSide, map: texture('mur-blocs', 512, 256, (g) => {
    g.fillStyle = '#8f8c86'; g.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 2; y++) for (let x = -1; x < 2; x++) { const v = 205 + ((x * 37 + y * 23 + 50) % 34), a = x * 256 + y * 128; g.fillStyle = `rgb(${v},${v - 2},${v - 7})`; g.fillRect(a + 2, y * 128 + 2, 252, 124); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(a + 2, y * 128 + 2, 252, 3); }
    let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { const v = r() < 0.5 ? 60 : 235; g.fillStyle = `rgba(${v},${v - 4},${v - 12},${0.05 + r() * 0.1})`; g.fillRect(r() * 512, r() * 256, 1 + r() * 4, 1 + r() * 3); }
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(50,46,38,${0.02 + r() * 0.04})`; g.fillRect(r() * 512, 0, 6 + r() * 30, 256); }
  }, 1) });
  let matBlocs = null, matUni = null;
  const uniMur = () => (matUni ||= new X.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: X.DoubleSide }));
  const TONS = ['#7a5a4c', '#6f5147', '#8a6a58', '#cbc4b5', '#b9b2a4', '#8d6f5c'].map((c) => { const q = O.lin(c); return [q.r, q.g, q.b]; }), CHAPE = (() => { const q = O.lin('#b5b0a5'); return [q.r, q.g, q.b]; })();

  /**
   * Tout ce que voirie.js a relevé dans la zone. Rend { g : groupes, poteaux : obstacles [x, z, rayon] }, ou null.
   * alt : hauteur du sol ; libre : hors bâtiment et hors de l'eau ; bati : vrai sous un bâtiment.
   */
  const poser = (env, P, { alt = () => 0, libre = () => true, bati = () => false, site = null }) => {
    const V = env.voi, L = env.L, k = new Kit(), poteaux = [], g = [];
    if (!V?.jeux) return null;
    const ici = (x, y) => x >= L[0] && x < L[2] && y >= L[1] && y < L[3];
    const mettre = (x, y, a, f, r = 0.4) => { if (!ici(x, y) || !libre(x, y)) return; const q = new Kit(); f(q); q.g.position.set(...P(x, y, alt(x, y))); q.g.rotation.y = a; k.g.add(q.g); if (r) { const p = P(x, y, 0); poteaux.push([p[0], p[2], r]); } };
    /** Direction de la voie la plus proche, pour tourner un objet vers elle. */
    const vers = (x, y) => { let d = 40, v = 0; for (const r of env.r || []) for (const q of r.p) { const e = Math.hypot(q[0] - x, q[1] - y); if (e < d) { d = e; v = Math.atan2(q[0] - x, q[1] - y); } } return v; };
    const jeuxIci = V.jeux.filter((j) => /^jeu:/.test(j.k));
    for (const j of V.jeux) {
      const n = Math.abs(Math.round(j.x * 7 + j.y * 13)), s = SIMPLES[j.k];
      if (s) mettre(j.x, j.y, vers(j.x, j.y), (q) => J[s](q, n), s === 'toilettes' ? 1.6 : 0.4);
      else if (/^jeu:/.test(j.k)) { const f = PAR_JEU[j.k.slice(4)]; if (f) mettre(j.x, j.y, n % 6, (q) => J[f](q, n)); }
      else if (j.k === 'playground') {
        if (!j.p) { mettre(j.x, j.y, n % 6, (q) => J.toboggan(q, n), 1); mettre(j.x + 4.5, j.y + 1, n % 5, (q) => J.ressort(q, n + 1)); continue; }
        if (jeuxIci.some((o) => OU.dans(o.x, o.y, j.p))) continue; // chaque jeu y est relevé un à un
        const xs = j.p.map((q) => q[0]), ys = j.p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), ok = [], l = ['toboggan', 'balancoire', 'ressort', 'araignee', 'tourniquet', 'ressort', 'cabane', 'balancoire'], aire = Math.abs(OU.aire(j.p)), max = Math.max(1, Math.min(8, Math.round(aire / 55)));
        for (let i = 0; i < 60 && ok.length < max; i++) { const x = x0 + (x1 - x0) * tirage(n, i), y = y0 + (y1 - y0) * tirage(n, i + 100); if (!OU.dans(x, y, j.p) || [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => !OU.dans(x + a, y + b, j.p)) || ok.some((q) => Math.hypot(q[0] - x, q[1] - y) < 5.2)) continue; const f = l[ok.length % l.length]; ok.push([x, y]); mettre(x, y, tirage(n, i + 200) * 6.28, (q) => J[f](q, n + ok.length), 0.7); }
      } else if (/^sport:/.test(j.k)) {
        const t = j.k.slice(6);
        if (t === 'table_tennis') { mettre(j.x, j.y, j.p ? -Math.atan2(j.p[1][1] - j.p[0][1], j.p[1][0] - j.p[0][0]) : vers(j.x, j.y), J.pingpong, 0.9); continue; }
        if (!j.p || !/^(basketball|multi|soccer|handball|streetball)$/.test(t) || (env.sport || []).some((q) => OU.dans(j.x, j.y, q.p[0]))) continue;
        let m0 = 0, u = [1, 0]; for (let i = 1; i < j.p.length; i++) { const d = Math.hypot(j.p[i][0] - j.p[i - 1][0], j.p[i][1] - j.p[i - 1][1]); if (d > m0) { m0 = d; u = [(j.p[i][0] - j.p[i - 1][0]) / d, (j.p[i][1] - j.p[i - 1][1]) / d]; } }
        for (const s of [-1, 1]) { const x = j.x + u[0] * s * (m0 / 2 - 0.9), y = j.y + u[1] * s * (m0 / 2 - 0.9), a = Math.atan2(-u[0] * s, -u[1] * s); if (t !== 'soccer') mettre(x, y, a, J.panier, 0.3); if (t !== 'basketball' && t !== 'streetball') mettre(x, y, a, J.but, 0); }
      }
    }
    for (const b of V.navires) if (ici(b.x, b.y) && b.l > 14) { const n = navire(b), c = new X.Group(); c.add(n); c.position.set(...P(b.x, b.y, OU.EAU ?? -1.6)); c.rotation.y = -b.a; k.g.add(c); }
    if (k.g.children.length) g.push(OU.solide?.(k.g) || O.fusion(k.g));

    // Murets : bas devant les maisons, plus hauts entre les jardins ; ceux de l'IGN sont déjà dessinés
    if (V.murs.length) {
      const F = new OU.Faces(), Fb = new OU.Faces(), Fu = new OU.Faces(), ton = (c) => { const q = O.lin(c); return [q.r, q.g, q.b]; }, ign = (env.lin || []).filter((l) => l.k === 'Mur'), C = 20, rues = new Set();
      for (const r of env.r || []) if (/^Route/.test(r.t)) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4) || 1; for (let j = 0; j <= n; j++) rues.add(Math.floor((a[0] + ((b[0] - a[0]) * j) / n) / 7) * 100003 + Math.floor((a[1] + ((b[1] - a[1]) * j) / n) / 7)); }
      const presRue = (x, y) => { const i = Math.floor(x / 7), j = Math.floor(y / 7); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (rues.has((i + a) * 100003 + j + b)) return true; return false; };
      for (const w of V.murs) for (let i = 1; i < w.p.length; i++) {
        const A = w.p[i - 1], B = w.p[i], l0 = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l0 < 0.3) continue;
        const u = [(B[0] - A[0]) / l0, (B[1] - A[1]) / l0], v = [-u[1] * 0.1, u[0] * 0.1], le = (x, y) => (x - A[0]) * u[0] + (y - A[1]) * u[1], ecart = (x, y) => Math.abs((x - A[0]) * u[1] - (y - A[1]) * u[0]);
        // Fiche d'un mur relevé sur photo : hauteur, matière et portes vraies
        const M = site && (window.MURS_RELEVES || []).find(([X, Y]) => { const x = X - site.x + 320, y = site.y + 240 - Y, s = le(x, y); return s > -0.5 && s < l0 + 0.5 && ecart(x, y) < 1.6; })?.[2];
        const T = M ? ton(M.c) : TONS[Math.abs(Math.round(w.p[0][0] * 3 + w.p[0][1])) % TONS.length], G2 = M?.m === 'pierre' ? Fb : F, pu = M?.m === 'pierre' ? 2.7 : 1.3, pv = M?.m === 'pierre' ? 1.2 : 1.3;
        const portes = [...(M?.portes || []).map(([X, Y, ...r]) => [X - site.x + 320, site.y + 240 - Y, ...r]), ...(M ? [] : w.portes || [])].filter(([x, y]) => ecart(x, y) < 1.6 && le(x, y) > -0.1 && le(x, y) < l0 + 0.1)
          .map(([x, y, l, h, c]) => { const m = Math.max(l / 2, Math.min(l0 - l / 2, le(x, y))); return { s0: Math.max(0, m - l / 2), s1: Math.min(l0, m + l / 2), h, c }; }).sort((a, b) => a.s0 - b.s0);
        // Pans pleins de six mètres au plus, entre les portes
        const pans = []; let s0 = 0;
        for (const q of [...portes, { s0: l0, s1: l0 }]) { const n = Math.ceil((q.s0 - s0) / 6); for (let j = 0; j < n; j++) pans.push([s0 + ((q.s0 - s0) * j) / n, s0 + ((q.s0 - s0) * (j + 1)) / n]); s0 = q.s1; }
        const lu = !M && site && l0 > 4 ? mesureDe(w, A, B, site) : 0, sur = (s) => [A[0] + u[0] * s, A[1] + u[1] * s], haut = (x, y) => M?.h || w.h || lu || (presRue(x, y) ? 1 : 1.85);
        for (const [sa, sb, q] of [...pans, ...portes.map((q) => [q.s0, q.s1, q])]) {
          const a = sur(sa), b = sur(sb), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
          if (!ici(x, y) || bati(x, y) || !libre(x, y) || (!M && ign.some((k) => k.p.some((p) => Math.hypot(p[0] - x, p[1] - y) < 2.5)))) continue;
          const h = haut(x, y), z = alt(x, y), at = (p, s, e) => P(p[0] + v[0] * s, p[1] + v[1] * s, z + e), NUL = [[0, 0], [0, 0], [0, 0], [0, 0]];
          const face = (e0, e1, s, c = T, Fa = G2) => { const uv = [[sa / pu, e0 / pv], [sb / pu, e0 / pv], [sb / pu, e1 / pv], [sa / pu, e1 / pv]]; Fa.q(at(a, s, e0), at(b, s, e0), at(b, s, e1), at(a, s, e1), c, uv); Fa.q(at(b, -s, e0), at(a, -s, e0), at(a, -s, e1), at(b, -s, e1), c, [uv[1], uv[0], uv[3], uv[2]]); };
          const chape = (e, d) => { Fu.q(at(a, d, e), at(b, d, e), at(b, -d, e), at(a, -d, e), M ? T.map((k) => k * 0.8) : CHAPE, NUL); if (M) { Fu.q(at(a, d, e - 0.09), at(b, d, e - 0.09), at(b, d, e), at(a, d, e), T.map((k) => k * 0.75), NUL); Fu.q(at(b, -d, e - 0.09), at(a, -d, e - 0.09), at(a, -d, e), at(b, -d, e), T.map((k) => k * 0.75), NUL); } };
          const bouts = (e0, e1) => { for (const [p, s] of [[a, 1], [b, -1]]) Fu.q(at(p, -s, e0), at(p, s, e0), at(p, s, e1), at(p, -s, e1), T.map((k) => k * 0.8), NUL); };
          const bd = M?.bandeau ? h - M.bandeau : h;
          if (q) {
            // Porte pleine, ou portail à barreaux dans un muret : tableau, vantail en retrait, linteau au-dessus
            const hp = q.h || Math.min(2.05, Math.max(h, 1.15)), c = ton(q.c || (sb - sa > 1.5 ? '#3c4a44' : '#55606a')), L1 = sb - sa, bat = (s, k) => { const p = sur(sa + L1 * s), r = sur(sa + L1 * k); return [p, r]; };
            if (h > hp + 0.1) { if (bd > hp) face(hp, bd, 1); chape(h + 0.03, 1.5); Fu.q(at(a, 1, hp), at(b, 1, hp), at(b, -1, hp), at(a, -1, hp), T.map((k) => k * 0.6), NUL); }
            if (M?.bandeau) face(Math.max(hp, bd), h, 1.25, T.map((k) => Math.min(1, k * 1.08)), Fu);
            const pan = (s, k, e0, e1, o, cc) => { const [p, r] = bat(s, k); Fu.q(at(p, o, e0), at(r, o, e0), at(r, o, e1), at(p, o, e1), cc, NUL); Fu.q(at(r, -o, e0), at(p, -o, e0), at(p, -o, e1), at(r, -o, e1), cc, NUL); };
            if (q.h || h > 1.4) { pan(0, 1, 0.04, hp, 0.35, c); const cb = c.map((k) => k * 0.72), e = 0.06 / L1; for (const [s, k] of [[0, e], [1 - e, 1]]) pan(s, k, 0, hp, 0.5, cb); pan(0, 1, hp - 0.06, hp, 0.5, cb); pan(0.86, 0.94, 0.98, 1.06, 0.55, [0.08, 0.08, 0.09]); }
            else { const nb = Math.max(4, Math.round(L1 / 0.13)); for (let i = 0; i <= nb; i++) { const s = i / nb, d = 0.012 / L1; pan(s - d, s + d, 0.06, hp, 0.2, c); } for (const e of [0.12, hp - 0.12]) pan(0, 1, e, e + 0.05, 0.25, c); }
          } else {
            face(0, bd, 1);
            if (M) { face(0, 0.2, 1.04, [T[0] * 0.62, T[1] * 0.63, T[2] * 0.52]); face(bd, h, 1.25, T.map((k) => Math.min(1, k * 1.08)), Fu); for (let s = Math.ceil(sa / 2.7) * 2.7; s < sb; s += 2.7) { const p = sur(s), r = sur(s + 0.02); for (const o of [1.29, -1.29]) Fu.q(at(p, o, bd), at(r, o, bd), at(r, o, h), at(p, o, h), T.map((k) => k * 0.55), NUL); } }
            chape(h + (M ? 0.03 : 0), M ? 1.5 : 1.4);
            bouts(0, h);
          }
          for (let k = 0.3; k < Math.max(0.31, sb - sa); k += 0.6) { const c = sur(sa + k), p = P(c[0], c[1], 0); poteaux.push([p[0], p[2], 0.2]); }
        }
      }
      const eb = Fb.mesh((matBlocs ||= BLOCS())), eu = Fu.mesh(uniMur()); for (const e of [eb, eu]) if (e) g.push(e);
      const e = F.mesh((matMur ||= BRIQUE())); if (e) { e.material.side = X.DoubleSide; g.push(e); }
    }
    return { g, poteaux };
  };
  /** Hauteur lue sur le LiDAR pour ce pan de mur (murs-mesures.js), 0 si elle n'est pas connue : le milieu du pan sert de repère. */
  let cases = null;
  const mesureDe = (w, A, B, site) => {
    if (!cases) { cases = new Map(); for (const m of window.MURS_MESURES || []) cases.set(Math.round(m[0]) * 1e7 + Math.round(m[1]), m[2]); }
    const X = Math.round((A[0] + B[0]) / 2 + site.x - 320), Y = Math.round(site.y + 240 - (A[1] + B[1]) / 2);
    for (const i of [0, 1, -1]) for (const j of [0, 1, -1]) { const h = cases.get((X + i) * 1e7 + Y + j); if (h) return h; }
    return 0;
  };
  /** Vrai pour un buisson collé à un mur : le LiDAR prend la crête du mur pour une haie, qui traverserait la maçonnerie. */
  const longeMur = (env) => {
    const S = new Set(), cle = (x, y) => Math.floor(x) * 100003 + Math.floor(y);
    for (const w of env.voi?.murs || []) for (let i = 1; i < w.p.length; i++) { const a = w.p[i - 1], b = w.p[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5) || 1; for (let k = 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n; for (const u of [-0.6, 0.6]) for (const v of [-0.6, 0.6]) S.add(cle(x + u, y + v)); } }
    return S.size ? (t) => S.has(cle(t[0], t[1])) : () => false;
  };
  return { poser, longeMur, J, F, navire };
})();
