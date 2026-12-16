import { useEffect, useRef } from 'react';

/**
 * Retour depuis la « Fiche complète » d'un événement.
 *
 * Depuis la popup d'un événement, « Fiche complète » quitte la page (liste, calendrier, conflits) pour la fiche ;
 * au retour la page est reconstruite et repartait du haut, filtres remis à zéro. Ce module retient, au moment où
 * l'on quitte la page avec une popup ouverte, ses filtres et la position de défilement, puis les rend à la page au
 * retour (une seule fois, pendant la session du navigateur).
 */
interface Retour<E> {
  etat: E;
  scrollY: number;
}

const cle = (page: string) => `dk-retour-fiche:${page}`;

/** État retenu pour cette page au départ vers une fiche complète, ou null. À lire pour initialiser les filtres. */
export function lireRetour<E>(page: string): Retour<E> | null {
  try {
    const brut = sessionStorage.getItem(cle(page));
    return brut ? (JSON.parse(brut) as Retour<E>) : null;
  } catch {
    return null;
  }
}

/**
 * À appeler dans la page. `etat` : filtres et réglages à retrouver ; `popupOuverte` : vrai tant qu'une popup
 * d'événement est ouverte ; `pret` : vrai une fois la liste chargée, pour revenir à la bonne hauteur.
 */
export function useRetourFiche<E>(page: string, etat: E, popupOuverte: boolean, pret: boolean) {
  const etatRef = useRef(etat);
  const popupRef = useRef(popupOuverte);
  etatRef.current = etat;
  popupRef.current = popupOuverte;
  const aRestaurer = useRef(lireRetour<E>(page));
  // Hauteur au moment où la popup s'ouvre : au départ vers la fiche, la page a déjà été remontée en haut.
  const hauteurPopup = useRef(0);
  useEffect(() => {
    if (popupOuverte) hauteurPopup.current = window.scrollY;
  }, [popupOuverte]);

  // Départ de la page avec une popup ouverte : c'est « Fiche complète ». On retient les filtres et la hauteur.
  useEffect(
    () => () => {
      if (!popupRef.current) return;
      try {
        sessionStorage.setItem(cle(page), JSON.stringify({ etat: etatRef.current, scrollY: hauteurPopup.current }));
      } catch {
        /* stockage indisponible : la page repartira du haut */
      }
    },
    [page]
  );

  // Retour : une fois la liste affichée, on revient à la hauteur où la popup avait été ouverte.
  useEffect(() => {
    const retour = aRestaurer.current;
    if (!retour || !pret) return;
    aRestaurer.current = null;
    try {
      sessionStorage.removeItem(cle(page));
    } catch {
      /* rien */
    }
    requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, retour.scrollY)));
  }, [page, pret]);
}
