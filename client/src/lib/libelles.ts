/**
 * Libellé d'une option de menu déroulant natif (<option>) : toujours en capitales.
 * Les menus antd et l'affichage des <select> sont déjà mis en capitales par styles/menus-majuscules.css ;
 * cette fonction garantit aussi l'affichage dans la liste ouverte du navigateur. Donner toujours une
 * valeur explicite (value=…) à l'option : seul le libellé est transformé, jamais la valeur enregistrée.
 */
export const MAJ = (s: string) => s.toLocaleUpperCase('fr-FR');
