// Mer et eaux de la vue 3D : vagues, hauts-fonds, écume au bord des plages, brise-lames.
window.Mer3D = (() => {
  const X = THREE, O = Objets, EAU = Littoral.EAU;
  /** Heure des vagues, en secondes. Elle n'avance que lorsqu'une image est dessinée : l'eau ne réclame aucun calcul à l'arrêt. */
  const TEMPS = { value: 0 };
  /** Part de l'estran sous l'eau et niveau de la mer, communs à toutes les matières. */
  const PART = { value: 0 }, NIVEAU = { value: -99 };
  let avant = 0;
  const avancer = () => { const t = performance.now(); TEMPS.value += Math.min(0.05, (t - avant) / 1000); avant = t; };

  /** Pentes d'un clapot qui se répète sans raccord : somme de petites houles de toutes directions. */
  let pentes = null;
  const clapot = () => {
    if (pentes) return pentes;
    const n = 256, d = new Uint8Array(n * n * 4), houles = [];
    let g = 11;
    const rnd = () => (g = (g * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 34; i++) { const a = rnd() * 6.283, k = 2 + rnd() * rnd() * 22, u = Math.round(Math.cos(a) * k), v = Math.round(Math.sin(a) * k), m = Math.hypot(u, v) || 1; houles.push([u, v, rnd() * 6.283, Math.pow(m, -0.35) / m]); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let x = 0, y = 0;
      for (const [u, v, f, a] of houles) { const c = Math.cos(((u * i + v * j) / n) * 6.28318 + f) * a; x += u * c; y += v * c; }
      const k = (j * n + i) * 4;
      d[k] = 128 + Math.max(-127, Math.min(127, x * 26));
      d[k + 1] = 128 + Math.max(-127, Math.min(127, y * 26));
      d[k + 3] = 255;
    }
    pentes = new X.DataTexture(d, n, n, X.RGBAFormat);
    pentes.wrapS = pentes.wrapT = X.RepeatWrapping;
    pentes.magFilter = X.LinearFilter;
    pentes.minFilter = X.LinearMipmapLinearFilter;
    pentes.generateMipmaps = true;
    pentes.anisotropy = 8;
    pentes.needsUpdate = true;
    return pentes;
  };

  /** rivage : { image, x, z, cote } en mètres de la scène, ou null pour un bassin ou un canal, plus calme et sans plage. */
  const matiere = (rivage) => {
    const m = new X.MeshStandardMaterial({ color: '#ffffff', roughness: 0.17, metalness: 0.02, envMapIntensity: 0.85, transparent: !!rivage });
    if (rivage) Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6, depthWrite: true });
    m.userData.lampe = true;
    const cote = rivage && new X.DataTexture(rivage.image, rivage.n, rivage.n, X.RGBAFormat, X.HalfFloatType);
    if (cote) { cote.flipY = false; cote.generateMipmaps = false; cote.minFilter = cote.magFilter = X.LinearFilter; cote.needsUpdate = true; m.userData.genre = cote; }
    m.customProgramCacheKey = () => (rivage ? 'mer' : 'bassin');
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { clapotM: { value: clapot() }, tempsM: TEMPS, partM: PART, coteM: { value: cote }, cadreM: { value: rivage ? new X.Vector3(rivage.x, rivage.z, rivage.cote) : new X.Vector3() } });
      s.vertexShader = 'varying vec3 pM;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\npM=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = `varying vec3 pM;uniform sampler2D clapotM,coteM;uniform float tempsM,partM;uniform vec3 cadreM;float ecumeM;
vec2 penteM(vec2 p){return texture2D(clapotM,p).rg*2.-1.;}
` + s.fragmentShader
        .replace('#include <map_fragment>', rivage ? `vec2 qM=pM.xz;vec4 cM=texture2D(coteM,(qM-cadreM.xy)/cadreM.z);
float dM=partM*cM.b-cM.r,plM=smoothstep(.25,.75,cM.g),tM=tempsM;if(dM<-9.)discard;
vec2 bM=penteM(qM/61.+tM*.004);float bruitM=bM.x*.6+penteM(qM/17.).y*.4;
// Du sable vu sous l'eau au vert du large ; au pied d'un quai, l'eau est tout de suite sombre
vec3 largeM=mix(vec3(.075,.118,.098),vec3(.042,.082,.08),smoothstep(60.,127.,dM+bruitM*25.)),hautM=mix(vec3(.27,.245,.17),vec3(.14,.165,.12),smoothstep(0.,48.,dM+bruitM*10.));
vec3 eauM=mix(vec3(.038,.082,.095),mix(hautM,largeM,smoothstep(25.,95.,dM+bruitM*14.)),max(plM,smoothstep(40.,120.,dM)));
eauM*=1.+bruitM*.16;
// Rouleaux parallèles au rivage, qui se cassent par endroits, puis frange qui monte et redescend sur le sable
float phM=dM/15.+tM*.32+bruitM*.9,crM=fract(phM),lgM=smoothstep(.0,.1,crM)*(1.-smoothstep(.1,.42,crM)),trM=smoothstep(-.12,.35,penteM(qM/vec2(83.)+floor(phM)*.37).x)*smoothstep(-.5,.3,penteM(qM/3.1+tM*.02).y+.25);
float moM=smoothstep(4.,12.,dM)*(1.-smoothstep(38.,66.,dM));
float frM=1.-smoothstep(0.,2.6,abs(dM-1.6-1.3*sin(tM*.5+bruitM*4.)));frM*=.55+.45*smoothstep(-.3,.3,penteM(qM/2.3-tM*.03).x);
ecumeM=clamp(lgM*trM*moM*.95+frM*.8,0.,1.)*plM;
diffuseColor.rgb=mix(eauM,vec3(.86,.89,.88),ecumeM);
diffuseColor.a=mix(1.,max(ecumeM,mix(.12,1.,smoothstep(-.5,26.,dM))),plM);` : `float tM=tempsM;ecumeM=0.;diffuseColor.rgb=vec3(.034,.076,.09)*(1.+.16*penteM(pM.xz/47.).x);`)
        .replace('#include <roughnessmap_fragment>', `float loinM=length(cameraPosition-pM);float roughnessFactor=mix(roughness+.14*smoothstep(60.,900.,loinM),.95,ecumeM);`)
        .replace('#include <normal_fragment_maps>', `vec2 wM=pM.xz,sM=${rivage ? `(penteM(wM/43.+vec2(tM*.011,tM*.017))*.085+penteM(wM.yx/15.-vec2(tM*.03,tM*.02))*.095+penteM(wM/4.3+tM*.05)*.085)*mix(.45,1.,smoothstep(0.,60.,dM))` : `penteM(wM/23.+vec2(tM*.008,tM*.012))*.028+penteM(wM.yx/6.1-tM*.02)*.036`};
sM*=1./(1.+loinM/420.);normal=normalize((viewMatrix*vec4(-sM.x,1.,-sM.y,0.)).xyz);`)
        // La brume laisse deviner la ligne d'horizon
        .replace('#include <fog_fragment>', s.fragmentShader.includes('#include <fog_fragment>') ? `#ifdef USE_FOG
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar*2.6,fogDepth)*.8);
#endif` : '');
    };
    return m;
  };

  /** Mer entière d'un lieu et ses brise-lames. P place un point du plan dans la scène. */
  const poser = (lit, P) => {
    const g = new X.Group(), o = P(lit.OX, lit.OY), c = P(lit.OX + lit.COTE / 2, lit.OY + lit.COTE / 2);
    const e = new X.Mesh(new X.PlaneGeometry(lit.COTE, lit.COTE, 24, 24).rotateX(-Math.PI / 2), matiere({ image: lit.image, n: lit.N, x: o[0], z: o[2], cote: lit.COTE }));
    e.position.set(c[0], 0, c[2]);
    e.userData.maree = 0;
    e.receiveShadow = true;
    e.renderOrder = 1;
    g.add(e);
    // Enrochements : des blocs jetés en tas, plus hauts au milieu
    const blocs = [];
    let gr = 5;
    const rnd = () => (gr = (gr * 16807) % 2147483647) / 2147483647;
    const semer = (p, pas, cime, base) => {
      const x = p[0].map((q) => q[0]), y = p[0].map((q) => q[1]), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y);
      if (x1 < lit.OX || x0 > lit.OX + lit.COTE || y1 < lit.OY || y0 > lit.OY + lit.COTE) return;
      for (let a = x0; a <= x1; a += pas) for (let b = y0; b <= y1 && blocs.length < 9000; b += pas) {
        const u = a + (rnd() - 0.5) * pas, v = b + (rnd() - 0.5) * pas;
        if (!Ouvrages3D.dans(u, v, p[0])) continue;
        let d = 9;
        for (let i = 1; i < p[0].length; i++) { const A = p[0][i - 1], B = p[0][i], l = (B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2 || 1, t = Math.max(0, Math.min(1, ((u - A[0]) * (B[0] - A[0]) + (v - A[1]) * (B[1] - A[1])) / l)); d = Math.min(d, Math.hypot(u - A[0] - (B[0] - A[0]) * t, v - A[1] - (B[1] - A[1]) * t)); }
        blocs.push([u, v, base(u, v) + Math.min(1, d / 7) * cime, 0.8 + rnd() * 0.8]);
      }
    };
    for (const p of lit.digues) semer(p, 1.9, lit.HAUTE - lit.BASSE + 1.3, () => lit.BASSE - 0.9);
    for (const p of lit.platiers) semer(p, Math.max(5, Math.sqrt(Ouvrages3D.aire(p[0]) ** 2) ** 0.5 / 26), 0.1, (u, v) => lit.altitude(u, v) - 0.45);
    if (blocs.length) {
      const m = new X.InstancedMesh(new X.DodecahedronGeometry(1, 0), O.m('#8d8a82', { roughness: 0.95, flatShading: true }), blocs.length), M = new X.Matrix4(), q = new X.Quaternion(), r = new X.Euler(), k = new X.Color();
      blocs.forEach(([u, v, h, t], i) => { m.setMatrixAt(i, M.compose(new X.Vector3(...P(u, v, h)), q.setFromEuler(r.set(u * 3, v * 5, u + v)), new X.Vector3(t * 1.25, t * 0.85, t))); const c2 = 0.62 + ((i * 37) % 40) / 100; m.setColorAt(i, k.setRGB(c2, c2 * 0.98, c2 * 0.93)); });
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    }
    return g;
  };
  /**
   * Règle la marée m, de 0 (basse mer) à 1 (haute). Dans la scène, tout ce qui porte userData.maree flotte à cette hauteur au-dessus de l'eau.
   */
  const regler = (lit, m, sc) => { PART.value = lit.part(m); NIVEAU.value = lit.niveau(m); flotter(sc); };
  const flotter = (g) => g.traverse((o) => { if (o.userData.maree !== undefined) o.position.y = NIVEAU.value + o.userData.maree; });
  const fermer = () => { pentes?.dispose(); pentes = null; NIVEAU.value = -99; };
  return { matiere, poser, regler, flotter, NIVEAU, avancer, fermer };
})();
