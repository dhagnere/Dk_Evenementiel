/*
 * Abris de bus et marquises de quai, d'après photos de rue (Panoramax, avril 2025) et vue aérienne. edifices.js (ABRIS) dit où ils se posent.
 * Repère : x le long de l'abri, z vers la chaussée ; origine au sol, au milieu.
 */
(() => {
  const { X, O, PI, Dessin, matiere, MAT, m, deux } = Monuments3D.outils, { STATUES } = Monuments3D;
  Object.assign(MAT, {
    tolePlissee: () => m('#aeb3b5', { ...deux, roughness: 0.55, metalness: 0.35 }), toleDessous: () => m('#33383c', { ...deux, roughness: 0.7, metalness: 0.2 }), acierAbri: () => m('#24282b', { roughness: 0.5, metalness: 0.45 }),
    verreAbri: () => m('#b5cbd2', { ...deux, transparent: true, opacity: 0.32, roughness: 0.1 }), boisAbri: () => m('#9a7450', { roughness: 0.85 }), marquiseDessus: () => m('#d5d8d8', { ...deux, roughness: 0.75 }), marquiseDessous: () => m('#b9bdbd', { ...deux, roughness: 0.85 }),
  });
  const A = 'acierAbri';
  const banc = (D, x, z, l = 1.8) => { D.boite('boisAbri', l, 0.06, 0.42, x, 0.44, z); for (const s of [-1, 1]) D.boite(A, 0.06, 0.44, 0.34, x + s * (l / 2 - 0.2), 0, z); };
  const vitre = (D, l, x, z, ry = 0, y0 = 0.25, y1 = 2.25) => { D.boite('verreAbri', l, y1 - y0, 0.02, x, y0, z, ry); };
  /** Totem d'arrêt : mât, tête bleue et plan du réseau. */
  const totem = (D, x, z) => { D.boite(A, 0.12, 2.9, 0.12, x, 0, z); D.boite('#1f5fa8', 0.5, 0.5, 0.14, x, 2.4, z); for (const s of [0, PI]) { const e = D.k.plane(0.46, 0.23, O.sign('BUS', '#1f5fa8', '#ffffff', 128, 64), x, 2.65, z + (s ? -0.076 : 0.076), s); e.castShadow = false; } D.boite('#eef0ef', 0.44, 0.75, 0.06, x, 1.15, z); };

  /** Grand abri du réseau : toit clair et mince à deux pans inégaux, lames de tôle noire dessous, sur des paires de poteaux. */
  const plisse = (D, L, l, loin) => {
    const z1 = l / 2, z0 = -l / 2, zf = -l * 0.12, haut = [3.35, 4.2, 3.55], yz = (z) => (z > zf ? haut[1] + ((haut[0] - haut[1]) * (z - zf)) / (z1 - zf) : haut[1] + ((haut[2] - haut[1]) * (z - zf)) / (z0 - zf));
    // Toit clair et mince, à deux pans
    for (const [a, b] of [[z1, zf], [zf, z0]]) { D.face('tolePlissee', [-L / 2, yz(a), a], [L / 2, yz(a), a], [L / 2, yz(b), b], [-L / 2, yz(b), b]); D.face('toleDessous', [-L / 2, yz(b) - 0.06, b], [L / 2, yz(b) - 0.06, b], [L / 2, yz(a) - 0.06, a], [-L / 2, yz(a) - 0.06, a]); }
    for (const z of [z1, z0]) D.boite('tolePlissee', L, 0.07, 0.05, 0, yz(z) - 0.06, z);
    // Dessous : lames de tôle noire pendues en travers, au bas ondulé
    const n = Math.max(6, Math.round(L / (loin ? 1.2 : 0.42)));
    for (let i = 0; i <= n; i++) {
      const x = -L / 2 + (L * i) / n, c = (z) => yz(z) - 0.2 - 0.13 * (1 + Math.sin(i * 0.8 + z * 1.3)), P = [z1, (z1 + zf) / 2, zf, (zf + z0) / 2, z0];
      for (let k = 1; k < P.length; k++) D.face('toleDessous', [x, c(P[k - 1]), P[k - 1]], [x, c(P[k]), P[k]], [x, yz(P[k]) - 0.05, P[k]], [x, yz(P[k - 1]) - 0.05, P[k - 1]]);
    }
    const p = Math.max(2, Math.round(L / 4.6)), zs = [l * 0.2, -l * 0.3];
    for (const z of zs) D.boite(A, L * 0.94, 0.16, 0.1, 0, z > 0 ? 3.28 : 3.4, z);
    for (let i = 0; i < p; i++) { const px = p > 1 ? -L * 0.42 + (L * 0.84 * i) / (p - 1) : 0; D.boite(A, 0.14, 3.42, 0.14, px, 0, zs[0]); D.boite(A, 0.14, 3.62, 0.14, px, 0, zs[1]); D.boite(A, 0.09, 0.12, zs[0] - zs[1], px, 3.2, (zs[0] + zs[1]) / 2); }
    if (loin) return;
    for (let i = 0; i < p - 1; i++) { const a = -L * 0.42 + (L * 0.84 * i) / (p - 1), w = (L * 0.84) / (p - 1); if (i % 2 === 0) { vitre(D, w - 0.4, a + w / 2, zs[1]); banc(D, a + w / 2, zs[1] + 0.5, Math.min(2.4, w - 1)); } }
    totem(D, L * 0.42 - 0.7, zs[0] + 0.1);
  };

  /** Marquise de quai : deux longs pans relevés de part et d'autre d'une rangée de poteaux, l'eau au milieu. */
  const quai = (D, L, l, loin) => {
    const z = l / 2, yb = 3.95, yc = 3.55, e = 0.16;
    for (const s of [1, -1]) {
      const q = [[-L / 2, yb, s * z], [L / 2, yb, s * z], [L / 2, yc, 0], [-L / 2, yc, 0]], b = q.map(([x, y, w]) => [x, y - e, w]);
      D.face('marquiseDessus', ...(s > 0 ? q : [...q].reverse())); D.face('marquiseDessous', ...(s > 0 ? [...b].reverse() : b));
      D.boite('marquiseDessus', L, e, 0.06, 0, yb - e, s * z);
      for (const t of [-1, 1]) D.face('marquiseDessous', [(t * L) / 2, yb - e, s * z], [(t * L) / 2, yb, s * z], [(t * L) / 2, yc, 0], [(t * L) / 2, yc - e, 0]);
    }
    D.boite('ombre', L - 0.3, 0.04, 0.35, 0, yc - 0.01, 0);
    const p = Math.max(2, Math.round(L / 7));
    for (let i = 0; i < p; i++) {
      const x = -L * 0.46 + (L * 0.92 * i) / (p - 1); D.boite(A, 0.22, yc - e, 0.22, x, 0, 0);
      for (const s of [1, -1]) { const w = z * 0.75; D.boite(A, 0.1, 0.12, w, x, 3.3 + (yb - yc) * 0.38, (s * w) / 2, 0, -s * Math.atan2((yb - yc) * 0.75, w)); }
      if (!loin && i < p - 1 && i % 2 === 0) { const w = (L * 0.92) / (p - 1); vitre(D, w * 0.5, x + w / 2, 0); banc(D, x + w / 2, 0.45); banc(D, x + w / 2, -0.45); }
    }
    if (!loin) for (const s of [-1, 1]) totem(D, s * (L * 0.46 - 1.4), 0);
  };

  /** Abri courant : toit plat, dos et un côté vitrés, banc. */
  const verre = (D, L, l, loin) => {
    const z0 = -l / 2 + 0.1, n = Math.max(1, Math.round(L / 1.9));
    D.boite(A, L + 0.2, 0.12, l + 0.25, 0, 2.38, 0.05); D.boite('tolePlissee', L + 0.1, 0.03, l + 0.15, 0, 2.5, 0.05);
    for (let i = 0; i <= n; i++) D.boite(A, 0.07, 2.4, 0.07, -L / 2 + 0.06 + ((L - 0.12) * i) / n, 0, z0);
    vitre(D, L - 0.2, 0, z0); if (loin) return;
    vitre(D, l * 0.75, -L / 2 + 0.06, 0, PI / 2); D.boite(A, 0.08, 2.1, l * 0.8, L / 2 - 0.05, 0.15, 0); D.boite('#eef0ef', 0.1, 1.7, l * 0.68, L / 2 - 0.05, 0.4, 0);
    for (let i = 0; i < Math.max(1, Math.round(L / 6)); i++) banc(D, -L / 2 + (L * (i + 0.5)) / Math.max(1, Math.round(L / 6)) - 0.2, z0 + 0.4, 1.9);
  };

  const MODELES = { plisse, quai, verre };
  STATUES['abri-bus'] = (p) => { const D = new Dessin(); (MODELES[p.t] || verre)(D, p.L || 3.8, p.l || 1.5, false); return O.fusion(D.fin()); };
})();
