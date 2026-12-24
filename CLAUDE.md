# Consignes de travail – Dk Événementiel

- Répondre et écrire en français.
- Branche de travail : **Dev-rectifie** uniquement (jamais `dev` ni `main`).
- Ne pas toucher à la partie calendrier sans l'accord de David.
- Ne jamais demander, saisir ni écrire de mot de passe ou de jeton.

## Navigateur pour l'assistant (Outlook Web, OneDrive, application)

Utiliser **uniquement le navigateur intégré de l'application Claude sur le PC de David, l'ordinateur
desktop-9gg2ecq** : outils `mcp__Claude_Browser__*` (session lancée dans l'application de bureau) ou
`mcp__remote-devices__Claude_Browser__*` (session dans le cloud reliée à ce PC). Ne jamais utiliser l'extension
Chrome (`mcp__claude-in-chrome__*`) ni un autre navigateur, sauf demande expresse de David. Si le navigateur intégré
n'est pas joignable (application Claude fermée, PC éteint ou hors ligne), s'arrêter et le signaler.

- Les connexions (application, Microsoft 365) sont gardées par le navigateur intégré d'une session à l'autre. Une
  connexion expirée se refait par David lui-même dans le volet navigateur ; ne jamais saisir de mot de passe.
- Après une saisie de mot de passe dans le volet, l'application Claude peut refuser les scripts sur ce site jusqu'à
  son redémarrage : demander à David de relancer l'application Claude, puis reprendre.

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

