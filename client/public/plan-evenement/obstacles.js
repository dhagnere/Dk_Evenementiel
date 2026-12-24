/*
 * Ce que le promeneur ne traverse pas, hors bâtiments : objets du plan, porches, clôtures, troncs, lampadaires.
 * Chaque modèle est relevé tel qu'il est dessiné, entre genou et tête, sur une grille au sol : on passe entre les pieds
 * d'une tente, sous un câble ou sur un passe-câble, pas à travers une barrière. Coordonnées de la scène, en mètres.
 */
window.Obstacles = (() => {
  /** Hauteur du sol en un point de la scène : un obstacle se juge d'après ce qui dépasse sous les yeux du promeneur. Réglé par vue3d.js. */
  let sol = () => 0;
  const THREE = window.THREE, PAS = 0.1, N = 40, BAS = 0.32, HAUT = 1.72; // carreaux de 4 m, créés seulement où il y a quelque chose

  const couche = () => {
    const carreaux = new Map();
    const ronds = new Map(); // poteaux et troncs, rangés par cases de 2 m
    const sources = new Set();
    const cle = (a, b) => a * 1000003 + b;
    const marquer = (x, z) => {
      const i = Math.floor(x / PAS), j = Math.floor(z / PAS), a = Math.floor(i / N), b = Math.floor(j / N), k = cle(a, b);
      let c = carreaux.get(k);
      if (!c) carreaux.set(k, (c = new Uint8Array(N * N)));
      c[(j - b * N) * N + i - a * N] = 1;
    };
    /** Garde la partie du polygone au-dessus (s = 1) ou au-dessous (s = -1) de la hauteur h. */
    const couper = (P, h, s) => {
      const r = [];
      P.forEach((a, i) => {
        const b = P[(i + 1) % P.length], u = (a[1] - h) * s, v = (b[1] - h) * s;
        if (u >= 0) r.push(a);
        if (u > 0 !== v > 0 && u !== v) { const t = u / (u - v); r.push([a[0] + (b[0] - a[0]) * t, h, a[2] + (b[2] - a[2]) * t]); }
      });
      return r;
    };
    const poser = (P) => {
      P.forEach((a, i) => { const b = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / (PAS * 0.8))); for (let k = 0; k <= n; k++) marquer(a[0] + ((b[0] - a[0]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n); });
      // Intérieur d'une surface qui n'est pas verticale : plateau de scène, comptoir
      const X = P.map((p) => p[0]), Z = P.map((p) => p[2]), z1 = Math.max(...Z);
      if (Math.max(...X) - Math.min(...X) < PAS || z1 - Math.min(...Z) < PAS) return;
      for (let z = (Math.floor(Math.min(...Z) / PAS) + 0.5) * PAS; z < z1; z += PAS) {
        const c = [];
        P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if (a[2] > z !== b[2] > z) c.push(a[0] + ((b[0] - a[0]) * (z - a[2])) / (b[2] - a[2])); });
        if (c.length > 1) for (let x = Math.min(...c); x < Math.max(...c); x += PAS) marquer(x, z);
      }
    };
    const relever = (o) => {
      o.updateMatrixWorld(true);
      const v = new THREE.Vector3();
      o.traverse((m) => {
        if (!m.isMesh || m.isInstancedMesh) return;
        const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count;
        for (let i = 0; i + 2 < n; i += 3) {
          let T = [0, 1, 2].map((k) => { v.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld); return [v.x, v.y - sol(v.x, v.z), v.z]; });
          const y = T.map((q) => q[1]);
          if (Math.max(...y) < BAS || Math.min(...y) > HAUT) continue;
          if (Math.min(...y) < BAS) T = couper(T, BAS, 1);
          if (Math.max(...y) > HAUT) T = couper(T, HAUT, -1);
          if (T.length > 1) poser(T);
        }
      });
    };
    return {
      /** Ajoute un modèle ; il n'est relevé qu'au premier pas. */
      ajouter: (o) => { sources.add(o); },
      /** Oublie un modèle détruit avant d'avoir été relevé. */
      oublier: (o) => { sources.delete(o); },
      /** Ajoute des poteaux ou des troncs : [x, z, rayon]. */
      poteaux: (l) => {
        for (const p of l) {
          const k = cle(Math.floor(p[0] / 2), Math.floor(p[1] / 2)), c = ronds.get(k);
          if (!c) ronds.set(k, [p]);
          else if (!c.some((q) => q[0] === p[0] && q[1] === p[1])) c.push(p);
        }
      },
      vider: () => { carreaux.clear(); ronds.clear(); sources.clear(); },
      /** Vrai si un disque de rayon r touche un obstacle. */
      touche: (x, z, r) => {
        for (const o of sources) { sources.delete(o); relever(o); }
        const u = Math.floor(x / 2), w = Math.floor(z / 2);
        for (let i = u - 1; i <= u + 1; i++) for (let j = w - 1; j <= w + 1; j++) if (ronds.get(cle(i, j))?.some((p) => Math.hypot(p[0] - x, p[1] - z) < r + p[2])) return true;
        const n = Math.ceil(r / PAS), ci = Math.floor(x / PAS), cj = Math.floor(z / PAS);
        for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) {
          if (((i + 0.5) * PAS - x) ** 2 + ((j + 0.5) * PAS - z) ** 2 > r * r) continue;
          const a = Math.floor(i / N), b = Math.floor(j / N), c = carreaux.get(cle(a, b));
          if (c && c[(j - b * N) * N + i - a * N]) return true;
        }
        return false;
      },
    };
  };
  return { couche, regler: (f) => { sol = f; } };
})();
