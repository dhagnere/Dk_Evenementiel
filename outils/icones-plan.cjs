// Dessine les icônes du matériel ajouté au plan à partir des modèles 3D : vue de trois quarts et vue de dessus à l'échelle.
// Usage : node outils/icones-plan.cjs   (Playwright et Chromium nécessaires)
// Écrit icones-materiel.webp et icones-materiel.js dans client/public/plan-evenement.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const D = path.join(__dirname, '../client/public/plan-evenement/');

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log('ERREUR', e.message));
  p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
  for (const f of ['three-r128.min.js', 'objets.js', 'materiel3d.js', 'bateaux3d.js', 'catalogue.js']) await p.addScriptTag({ path: D + f });
  // Les 43 premiers éléments ont déjà leur planche (icones.png).
  const anciens = Object.keys(JSON.parse(fs.readFileSync(D + 'plan.js', 'utf8').match(/const IC=(\{.*?\})/)[1]));
  const r = await p.evaluate((anciens) => {
    const T = CataloguePlan.types(), O = Objets, X = O.X, cles = Object.keys(T).filter((k) => !anciens.includes(k)), errs = [], clairs = ['helico', 'guidage', 'sens', 'parking'];
    const rn = new X.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    rn.outputEncoding = X.sRGBEncoding; rn.toneMapping = X.ACESFilmicToneMapping; rn.toneMappingExposure = 0.8; rn.shadowMap.enabled = true; rn.shadowMap.type = X.PCFSoftShadowMap;
    const ciel = new X.Scene();
    ciel.background = new X.Color('#cfd8de').convertSRGBToLinear();
    const sol = new X.Mesh(new X.PlaneGeometry(9e3, 9e3), new X.MeshBasicMaterial({ color: '#8a867e' })); sol.rotation.x = -Math.PI / 2; sol.position.y = -20; ciel.add(sol);
    const astre = new X.Mesh(new X.SphereGeometry(30), new X.MeshBasicMaterial({ color: new X.Color(9, 9, 8) })); astre.position.set(-150, 220, 150); ciel.add(astre);
    const env = new X.PMREMGenerator(rn).fromScene(ciel, 0.02, 1, 9e3).texture;
    O.nuit(0);

    // Rangement en lignes : d'abord les vues de trois quarts, puis les vues de dessus.
    const LARG = 2688, M = 1.2, pos = {}, prevues = [];
    cles.forEach((k, n) => { pos[k] = [(n % 14) * 192, Math.floor(n / 14) * 192]; });
    let y = Math.ceil(cles.length / 14) * 192, x = 0, rang = 0;
    for (const k of cles.filter((q) => T[q].o)) { const [w, d] = T[k].o, cote = Math.max(w, d) > 60 ? 896 : Math.max(w, d) > 8 ? 384 : 192, e = cote / Math.max(w, d); prevues.push([k, Math.round(w * e), Math.round(d * e)]); }
    prevues.sort((a, c) => c[2] - a[2]);
    for (const [k, w, h] of prevues) { if (x + w > LARG) { x = 0; y += rang; rang = 0; } pos[k].push(x, y, w, h); x += w; rang = Math.max(rang, h); }
    const A = document.createElement('canvas'); A.width = LARG; A.height = y + rang;
    const g = A.getContext('2d'); g.imageSmoothingQuality = 'high';

    for (const k of cles) try {
      const t = T[k], sc = new X.Scene(), soleil = new X.DirectionalLight('#fff3df', 1.7);
      sc.environment = env; soleil.position.set(-6, 11, 9); sc.add(soleil);
      let o = new X.Group();
      if (t.o) o.add(O.modele({ id: 3, t: k, w: t.o[0], d: t.o[1], h: t.o[2], n: '', ...(k === 'public' ? { w: 3.4, d: 2.6, dens: 0.9 } : {}) })); // public : quelques personnes rapprochées, lisibles en petit
      else if (t.k === 'z') { o.add(O.trace({ t: k, p: [[-4, -3], [4, -3], [4, 3], [-4, 3]] }, true)); if (k === 'bande') { const f = new O.Kit(); for (let i = 0; i < 12; i++) O.gens(f, ((i % 4) - 1.5) * 1.6, (Math.floor(i / 4) - 1) * 1.6, -1.1, { plume: i % 2 ? '#c4161c' : undefined }); o.add(f.g); } }
      else if (t.u) for (const a of t.u < 1.5 ? [-1, 0, 1] : t.u < 3 ? [-0.5, 0.5] : [0]) { const q = O.barriere(k, t.u, { t: k, w: t.w, h: t.h, id: 3, n: '', tx: 'VOTRE TEXTE' }, Math.round(a + 1)); q.position.x = a * t.u; o.add(q); }
      else o.add(O.trace({ t: k, w: t.w, p: [[-3, 0], [3, 0]] }, false));
      o = O.fusion(o); sc.add(o);
      const bb = new X.Box3().setFromObject(o), c = bb.getCenter(new X.Vector3()), cam = new X.OrthographicCamera(-1, 1, 1, -1, 0.1, 900);
      cam.position.copy(c).addScaledVector(new X.Vector3(-0.75, 0.62, 1.25).normalize(), 400); cam.lookAt(c); cam.updateMatrixWorld();
      let m = 0.05;
      for (let i = 0; i < 8; i++) { const v = new X.Vector3(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(cam.matrixWorldInverse); m = Math.max(m, Math.abs(v.x), Math.abs(v.y)); }
      Object.assign(cam, { left: -m * 1.03, right: m * 1.03, top: m * 1.03, bottom: -m * 1.03 }); cam.updateProjectionMatrix();
      // un marquage blanc se lit sur du bitume
      if (clairs.includes(k)) { const s = bb.getSize(new X.Vector3()), f = new X.Mesh(new X.PlaneGeometry(s.x * 1.08, s.z * 1.3 + 0.2), new X.MeshStandardMaterial({ color: '#4a4f54', roughness: 1 })); f.rotation.x = -Math.PI / 2; f.position.set(c.x, -0.01, c.z); sc.add(f); }
      rn.setSize(384, 384); rn.render(sc, cam); g.drawImage(rn.domElement, pos[k][0], pos[k][1], 192, 192);
      if (t.o) {
        const [, , a, b2, w, h] = pos[k], [cw, cd] = [(t.o[0] * M) / 2, (t.o[1] * M) / 2], haut = new X.OrthographicCamera(-cw, cw, cd, -cd, 0.1, 900);
        haut.position.set(0, 400, 0); haut.up.set(0, 0, -1); haut.lookAt(0, 0, 0);
        rn.setSize(w * 2, h * 2); rn.render(sc, haut); g.drawImage(rn.domElement, a, b2, w, h);
      }
      // écart entre le modèle et ses cotes
      if (t.o) { const s = bb.getSize(new X.Vector3()), q = [s.x / t.o[0], s.z / t.o[1], bb.max.y / t.o[2]]; if (q.some((e) => e > 1.25 || e < 0.6)) errs.push(`${k} : ${q.map((e) => e.toFixed(2)).join(' × ')} de ses cotes`); if (bb.min.y < -0.06 && !t.eau) errs.push(`${k} : descend à ${bb.min.y.toFixed(2)} m`); }
      o.traverse((e) => e.geometry && e.geometry.dispose());
    } catch (e) { errs.push(`${k} : ${e.message}`); }
    return { u: A.toDataURL('image/webp', 0.86), taille: [A.width, A.height], pos, errs };
  }, anciens);
  await b.close();
  r.errs.forEach((e) => console.log(e));
  fs.writeFileSync(D + 'icones-materiel.webp', Buffer.from(r.u.split(',')[1], 'base64'));
  fs.writeFileSync(D + 'icones-materiel.js', `// Produit par outils/icones-plan.cjs : place de chaque icône dans icones-materiel.webp.\nwindow.IconesMateriel = ${JSON.stringify({ taille: r.taille, pos: r.pos })};\n`);
  console.log(Object.keys(r.pos).length, 'icônes', r.taille.join(' × '));
})();
