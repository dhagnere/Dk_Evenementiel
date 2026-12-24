/**
 * Table des variantes accentuées usuelles (francais) pour chaque lettre de base, majuscules et
 * minuscules incluses : on ne peut pas compter sur l'option regex "i" pour plier la casse de lettres
 * accentuees (comportement non garanti selon le moteur), donc les deux casses sont listees explicitement.
 */
const CLASSES_ACCENTS: Record<string, string> = {
  a: 'aàâäáãAÀÂÄÁÃ',
  e: 'eéèêëEÉÈÊË',
  i: 'iîïíìIÎÏÍÌ',
  o: 'oôöóòOÔÖÓÒ',
  u: 'uùûüúUÙÛÜÚ',
  c: 'cçCÇ',
  n: 'nñNÑ',
  y: 'yÿYÝ',
};

const LIGATURES: Record<string, string> = { oe: '[œŒ]', ae: '[æÆ]' };
const APOSTROPHES = "'’ʼ‘";

function echapperRegex(caractere: string): string {
  return caractere.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Construit un motif regex insensible aux accents à partir d'un terme de recherche : chaque lettre de
 * base est remplacée par une classe couvrant ses variantes accentuées usuelles, pour que rechercher
 * "evenement" trouve aussi bien "Événement" que "ÉVÉNEMENT". Les caractères spéciaux de regex (dans le
 * texte recherché, pas dans les accents) sont échappés au passage.
 */
export function motifRechercheInsensibleAccents(terme: string): string {
  const sansAccents = terme
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    // « œ » et « æ » ne se décomposent pas : on les ramène à « oe » / « ae » pour la suite.
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae');
  const lettre = (c: string) => (CLASSES_ACCENTS[c] ? `[${CLASSES_ACCENTS[c]}]` : echapperRegex(c));
  const morceaux: string[] = [];
  for (let i = 0; i < sansAccents.length; i += 1) {
    const paire = sansAccents.slice(i, i + 2);
    if (paire === 'oe' || paire === 'ae') {
      // « coeur » trouve « Cœur » et inversement, « Laetitia » trouve « Lætitia ».
      morceaux.push(`(?:${lettre(paire[0])}${lettre(paire[1])}|${LIGATURES[paire]})`);
      i += 1;
    } else if (APOSTROPHES.includes(sansAccents[i])) {
      // Apostrophe droite (clavier) ou typographique (Word, Outlook) : l'une trouve l'autre.
      morceaux.push(`[${APOSTROPHES}]`);
    } else {
      morceaux.push(lettre(sansAccents[i]));
    }
  }
  return morceaux.join('');
}
