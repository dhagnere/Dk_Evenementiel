/*
 * Ce que l'appareil peut porter en 3D. Un téléphone annonce parfois 8 Go de mémoire, mais son navigateur ferme la page bien avant
 * de les atteindre : on le reconnaît au doigt, pas à sa mémoire. Après une fermeture brutale, l'ouverture suivante est plus légère encore.
 */
window.Appareil = (() => {
  const doigt = matchMedia('(pointer: coarse)').matches, cote = Math.min(screen.width || innerWidth, screen.height || innerHeight), CLE = 'plan3d-ouverte';
  let chute = false;
  try { const t = +localStorage.getItem(CLE); chute = t > 0 && Date.now() - t < 864e5; localStorage.removeItem(CLE); } catch { /* stockage refusé */ }
  const marquer = (o) => { try { if (o) localStorage.setItem(CLE, Date.now()); else localStorage.removeItem(CLE); } catch { /* stockage refusé */ } };
  let ouverte = false;
  /** Vrai tant que la 3D est à l'écran. Une page quittée, rechargée ou passée au second plan n'est pas une fermeture brutale. */
  const suivre = (o) => { ouverte = o; if (doigt) marquer(o); };
  addEventListener('pagehide', () => doigt && marquer(false));
  document.addEventListener('visibilitychange', () => doigt && marquer(ouverte && !document.hidden));

  /**
   * nettete : points d'écran par point d'affichage, au plus ; sol : côté de la texture du sol proche ; loin : points par mètre du sol des
   * environs ; quartier, parcelle : mêmes choses autour ; ombre : côté de la carte d'ombres ; arbres : crans de détail retirés ; haies : nombre.
   */
  const PC = { leger: false, nettete: 2, sol: 4096, loin: 2.5, quartier: 2.5, parcelle: 8, genre: 2048, ombre: 4096, arbres: 0, haies: 6000, fond: 0.25 };
  const TABLETTE = { leger: true, nettete: 1.5, sol: 2048, loin: 1.5, quartier: 1.5, parcelle: 5, genre: 512, ombre: 2048, arbres: 1, haies: 2500, fond: 0.15 };
  const TELEPHONE = { ...TABLETTE, loin: 1.25, quartier: 1.25, parcelle: 4, ombre: 1024, haies: 1200 };
  const SECOURS = { ...TELEPHONE, nettete: 1, sol: 1024, loin: 0.8, quartier: 0.8, parcelle: 0, arbres: 2, haies: 300, secours: true };
  const reglage = !doigt ? PC : chute ? SECOURS : cote < 600 ? TELEPHONE : TABLETTE;

  /** Rend la mémoire d'un dessin une fois passé à la carte graphique : la copie gardée par la page ne sert plus. */
  const jeter = (t) => { t.onUpdate = () => { const i = t.image; if (i && i.getContext) i.width = i.height = 1; }; return t; };
  /** Même chose pour les points d'une surface. */
  const vider = function () { this.array = null; };
  const alleger = (g) => { for (const a of Object.values(g.attributes)) a.onUpload(vider); return g; };
  return { ...reglage, telephone: doigt && cote < 600, suivre, jeter, alleger };
})();
