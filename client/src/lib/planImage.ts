/** Plan de bâtiment choisi par l'utilisateur, ramené à une image JPEG que l'éditeur pose au sol (interieur3d.js). */
export interface PlanImage {
  blob: Blob;
  /** Taille en points. */
  l: number;
  d: number;
}

/** Côté le plus long de l'image gardée : assez pour lire une cote, assez léger pour un téléphone. */
const COTE = 3600;
const LIMITE = 7.5 * 1024 * 1024;

const jpeg = async (toile: HTMLCanvasElement): Promise<PlanImage> => {
  for (const qualite of [0.85, 0.7, 0.5]) {
    const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, 'image/jpeg', qualite));
    if (blob && blob.size < LIMITE) return { blob, l: toile.width, d: toile.height };
  }
  throw new Error('Ce plan est trop lourd. Exportez-le en plus petit.');
};

const toileBlanche = (l: number, d: number) => {
  const toile = document.createElement('canvas');
  toile.width = Math.round(l);
  toile.height = Math.round(d);
  const g = toile.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, toile.width, toile.height);
  return { toile, g };
};

async function depuisPdf(fichier: File): Promise<PlanImage> {
  // Chargé seulement à l'import d'un PDF
  const [pdfjs, { default: ouvrier }] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
  pdfjs.GlobalWorkerOptions.workerSrc = ouvrier;
  const tache = pdfjs.getDocument({ data: await fichier.arrayBuffer() });
  const pdf = await tache.promise;
  try {
    let numero = 1;
    if (pdf.numPages > 1) {
      const reponse = window.prompt(`Ce PDF compte ${pdf.numPages} pages. Laquelle montre le niveau ouvert ?`, '1');
      if (reponse === null) throw new Error('Import abandonné.');
      numero = Math.min(pdf.numPages, Math.max(1, Math.round(Number(reponse)) || 1));
    }
    const page = await pdf.getPage(numero);
    const nature = page.getViewport({ scale: 1 });
    const vue = page.getViewport({ scale: COTE / Math.max(nature.width, nature.height) });
    const { toile, g } = toileBlanche(vue.width, vue.height);
    await page.render({ canvasContext: g, viewport: vue }).promise;
    return await jpeg(toile);
  } finally {
    void tache.destroy();
  }
}

export async function lirePlan(fichier: File): Promise<PlanImage> {
  if (fichier.type === 'application/pdf' || /\.pdf$/i.test(fichier.name)) return depuisPdf(fichier);
  const image = await createImageBitmap(fichier).catch(() => {
    throw new Error('Format non reconnu : choisissez un PDF, un JPEG ou un PNG.');
  });
  const k = Math.min(1, COTE / Math.max(image.width, image.height));
  const { toile, g } = toileBlanche(image.width * k, image.height * k);
  g.drawImage(image, 0, 0, toile.width, toile.height);
  image.close();
  return jpeg(toile);
}
