/**
 * Libellé d'une option de menu déroulant natif (<option>) : toujours en capitales.
 * Les menus antd et l'affichage des <select> sont déjà mis en capitales par styles/menus-majuscules.css ;
 * cette fonction garantit aussi l'affichage dans la liste ouverte du navigateur. Donner toujours une
 * valeur explicite (value=…) à l'option : seul le libellé est transformé, jamais la valeur enregistrée.
 */
export const MAJ = (s: string) => s.toLocaleUpperCase('fr-FR');

const comparateur = new Intl.Collator('fr', { sensitivity: 'base', numeric: true, ignorePunctuation: true });

/** Comparaison alphabétique française : sans tenir compte des accents ni de la casse, « 2026 » avant « 2027 ». */
export const comparerNoms = (a: string, b: string) => comparateur.compare(a, b);

/** Copie d'une liste d'événements (ou de tout objet nommé) triée par ordre alphabétique, pour les menus déroulants. */
export const parNom = <T extends { nom: string }>(liste: T[]): T[] => [...liste].sort((a, b) => comparerNoms(a.nom, b.nom));
