/*
 * Filet sombre autour du matériel et du public posés sur le plan, pour les détacher du décor de la vue 3D. Le dos de chaque forme est dessiné
 * une seconde fois, décalé d'un peu plus d'un pixel : seul son bord dépasse. L'épaisseur reste la même de près comme de loin.
 */
window.Filet3D = (() => {
  const X = THREE, taille = new X.Vector2();
  /** Épaisseur en pixels, part de noir de près, part de noir de loin. */
  const TRAIT = 1.15, PRES = 0.55, LOIN = 0.32;
  let mat = null;
  const matiere = () => (mat ||= new X.ShaderMaterial({
    side: X.BackSide, transparent: true, uniforms: { pas: { value: new X.Vector2(0.002, 0.002) }, encre: { value: new X.Color('#0a1016') }, dose: { value: new X.Vector2(PRES, LOIN) } },
    vertexShader: `uniform vec2 pas; varying float loin;
      void main() {
        vec4 p = vec4(position, 1.0); vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        vec4 v = modelViewMatrix * p; loin = -v.z;
        v.xyz *= 1.0 + 0.025 / max(1.0, loin); // un rien derrière la forme : le trait ne mord pas sur elle
        vec4 q = projectionMatrix * v;
        q.xy += normalize(normalMatrix * n).xy * pas * q.w;
        gl_Position = q;
      }`,
    fragmentShader: `uniform vec3 encre; uniform vec2 dose; varying float loin;
      void main() { gl_FragColor = vec4(encre, mix(dose.x, dose.y, smoothstep(90.0, 420.0, loin))); }`,
  }));
  const regler = (rn) => { rn.getSize(taille); mat.uniforms.pas.value.set((2 * TRAIT) / Math.max(1, taille.x), (2 * TRAIT) / Math.max(1, taille.y)); };
  const finir = (o) => { o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.raycast = () => {}; o.renderOrder = -1; o.onBeforeRender = regler; return o; };
  /** Grillages, vitres et marquages transparents n'ont pas de bord plein : ils restent sans filet. */
  const plein = (m) => m && !m.transparent && !m.alphaTest;

  /** Filet d'un groupe déjà fusionné (O.fusion) : une seule forme pour tout le groupe. null quand il n'y a rien à cerner. */
  const autour = (g) => {
    const l = []; let n = 0;
    g.updateMatrixWorld(true);
    g.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && plein(o.material) && o.geometry.attributes.normal && !o.geometry.index) { l.push(o.geometry); n += o.geometry.attributes.position.count; } });
    if (!n) return null;
    const p = new Float32Array(n * 3), q = new Float32Array(n * 3);
    let a = 0;
    for (const e of l) { p.set(e.attributes.position.array, a * 3); q.set(e.attributes.normal.array, a * 3); a += e.attributes.position.count; }
    const G = new X.BufferGeometry();
    G.setAttribute('position', new X.BufferAttribute(p, 3)); G.setAttribute('normal', new X.BufferAttribute(q, 3));
    return finir(new X.Mesh(G, matiere()));
  };
  /** Filet d'une foule : même forme et mêmes places que l'original. */
  const foule = (m) => { const f = new X.InstancedMesh(m.geometry, matiere(), m.count); f.instanceMatrix = m.instanceMatrix; return finir(f); };
  return { autour, foule };
})();
