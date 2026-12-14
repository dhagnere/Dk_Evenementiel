# Consignes de travail – Dk Événementiel

- Répondre et écrire en français.
- Branche de travail : **Dev-rectifie** uniquement (jamais `dev` ni `main`).
- Ne pas toucher à la partie calendrier sans l'accord de David.
- Ne jamais demander, saisir ni écrire de mot de passe ou de jeton.

## Navigateur pour l'assistant (Outlook Web, OneDrive, application)

Utiliser **uniquement le Chrome du PC de David, l'ordinateur desktop-9gg2ecq** : appeler `list_connected_browsers`,
puis `select_browser` sur l'entrée marquée `onThisComputer` (« Browser 2 »). Ne jamais utiliser un autre Chrome
connecté au compte. Si ce Chrome n'est pas joignable, s'arrêter et le signaler.

## Mise à jour des dossiers

Une mise à jour demandée (« mets à jour l'assistant », bouton « Mettre à jour maintenant ») se fait tout de suite,
sans délai. Procédure détaillée : `docs/TACHE-LECTURE-OUTLOOK.md`. Pas de veille automatique : ne programmer aucune
vérification périodique. Le bouton enregistre seulement la demande ; elle est traitée quand David demande « mets à jour
l'assistant », et l'avancement est noté (`POST /api/assistant/outlook/progression`) à chaque étape.

**« Analyse le sas »** : lecture détaillée des dossiers repris en brut (`DKEVENTS/00_Entrants`), dans l'ordre de
priorité donné par `GET /api/assistant/sas`, uniquement sur demande de David. Procédure : section « Lecture du sas »
de `docs/TACHE-LECTURE-OUTLOOK.md`.

## Menus déroulants

Tous les libellés des menus déroulants s'affichent **en capitales**, dans toute l'application :
`client/src/styles/menus-majuscules.css` (menus antd et `<select>`) et, pour chaque `<option>` native,
`MAJ()` de `client/src/lib/libelles.ts` avec une `value` explicite. Ne jamais mettre les données elles-mêmes en
capitales (les noms d'événements servent aussi de noms de dossiers Outlook et OneDrive).

Les menus déroulants d'**événements** sont triés **par ordre alphabétique** (`parNom()` / `comparerNoms()` de
`client/src/lib/libelles.ts` : français, sans tenir compte des accents ni de la casse, « 2026 » avant « 2027 »).
Les tableaux d'événements gardent l'ordre chronologique.

