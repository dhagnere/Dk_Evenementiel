// Prépare un quartier voisin à l'écart de la page, pour que la vue 3D reste fluide pendant le calcul.
self.window = self;
importScripts('toits3d.js', 'edifices.js', 'tunnels.js', 'lieux.js', 'voirie.js', 'facades-relevees.js', 'habillage.js');
self.onmessage = async ({ data: { n, site, i, j } }) => {
  try {
    const q = await LieuxIGN.voisin(site, i, j);
    q.env.photo = q.env.photo.transferToImageBitmap();
    q.env.herbe = q.env.herbe.transferToImageBitmap();
    self.postMessage({ n, q }, [q.env.photo, q.env.herbe, ...(q.relief ? [q.relief.d.buffer] : [])]);
  } catch (e) {
    self.postMessage({ n, erreur: String(e?.message || e) });
  }
};
