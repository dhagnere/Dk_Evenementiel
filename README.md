# DK Événementiel

Application unique du service Événementiel, organisée en modules derrière une même connexion :

| Module | Contenu | État |
|---|---|---|
| **Calendrier** | Calendrier des événements du territoire : liste, carte, conflits, doublons, fiches de renseignement, import/export CSV | Disponible (repris de Dk_Calendar) |
| **Stock & Protocole** | Goodies, cadeaux protocolaires, demandes des directions, registre protocolaire, stocks déportés | Disponible (phase 2) |
| **Projets événementiels** | Demandes d'événement, rétroplanning T-180 → J+7, logistique et matériel, sécurité et réglementaire, prestataires, plan de terrain 2D/3D, budget et bilan | Disponible (phase 3) |

Le socle commun (comptes, droits, directions, journal, sauvegardes, RGPD, stockage des fichiers) sert tous les modules.

- **Serveur** : Node.js 22 + Express + TypeScript, PostgreSQL (SQL écrit à la main, pilote `pg`)
- **Client** : React + Vite + TypeScript + Ant Design
- **Hébergement** : Scalingo, voir [`docs/DEPLOIEMENT-SCALINGO.md`](docs/DEPLOIEMENT-SCALINGO.md)
- **Données personnelles** : voir [`docs/RGPD.md`](docs/RGPD.md)

## Comptes et droits

Chaque compte a, **pour chaque module**, un niveau d'accès. Chaque niveau inclut les précédents :

| Niveau | Calendrier |
|---|---|
| Lecture | Consulter le calendrier, la liste, la carte, les conflits ; exporter en CSV |
| Contribution | Déposer une fiche de renseignement |
| Validation | Valider les événements, changer leur statut et leurs dates |
| Administration | Supprimer des événements, importer un CSV, fusionner les doublons, géocoder |

| Niveau | Calendrier opérationnel |
|---|---|
| Lecture | Consulter le calendrier opérationnel ; imprimer les échéances du mois par branche |

Cet accès s'accorde à part, compte par compte (Administration > Comptes et droits) : ni le Calendrier ni les Projets ne
l'ouvrent. Sans lui, seuls les super-administrateurs voient l'onglet.

| Niveau | Stock & Protocole |
|---|---|
| Lecture | Consulter le catalogue des goodies et le tableau de bord |
| Contribution | Demander des goodies pour sa direction ; déclarer sorties et retours de son stock déporté (référent) |
| Validation | Voir les cadeaux protocolaires et le registre ; valider demandes, ajustements et anomalies ; remettre les demandes |
| Administration | Gérer le catalogue, les réceptions, les ajustements, les stocks déportés et les paramètres |

| Niveau | Projets événementiels |
|---|---|
| Lecture | Consulter les projets et leur plan ; déposer une demande d'événement et la suivre |
| Contribution | Mettre à jour tâches, logistique, matériel, démarches, prestataires et plan |
| Validation | Instruire les demandes d'événement ; désigner l'équipe ; franchir les jalons ; tenir le budget et le bilan |
| Administration | Créer, modifier et supprimer les projets ; jauge et caractéristiques ; référentiel du rétroplanning ; matériel |

Un **super-administrateur** a tous les droits sur tous les modules, ainsi que l'administration générale : comptes et
droits, demandes d'accès, directions, sauvegardes, journal, RGPD, état du système. L'application refuse de retirer,
suspendre ou supprimer le dernier super-administrateur actif.

Chaque compte peut être rattaché à une **direction**, qui délimitera son périmètre dans les modules Stock et Projets.

Les droits sont relus en base à chaque requête : une suspension ou un retrait de droits s'applique immédiatement,
sans attendre l'expiration de la session.

**Reprise des comptes de Dk_Calendar** (migration `002`, automatique au démarrage) : Administrateur devient
super-administrateur, Consultant reçoit le niveau Contribution sur le Calendrier, c'est-à-dire exactement ce qu'il
pouvait faire auparavant. Les anciens fichiers CSV de comptes (colonne `role`) et les anciennes sauvegardes restent
acceptés et sont convertis de la même façon.

## Module Stock & Protocole

Règles de gestion, reprises de la maquette (`maquettes/stock-goodies/`) :

- **Disponible** = stock physique − stock réservé. Une demande réserve sa quantité dès son dépôt ; un refus ou une
  annulation libère la réservation.
- **Circuits** : goodies validés automatiquement jusqu'à 150 € (paramétrable), par un valideur au-delà ; cadeau
  protocolaire : avis du Protocole puis validation du Cabinet, qui inscrit la remise au **registre protocolaire**.
  Seul le service (niveau Validation) demande des cadeaux protocolaires.
- **Demande tardive** (moins de 10 jours avant le besoin) : motif obligatoire.
- **Remise** : sortie du stock central, valorisée au PMP TTC du jour, figé sur la demande avec le total livré ; un bon de
  livraison PDF est disponible depuis la demande. Des goodies remis à une direction dotée d'un **stock déporté** y sont versés ; le
  référent déclare ensuite, depuis son téléphone, les sorties (distribués) et les retours (non distribués).
- **Prix d'achat et PMP** (TTC) : la fiche article affiche le dernier prix d'achat unitaire, saisi à la création, mis à
  jour à chaque réception et modifiable. Le **prix moyen pondéré (PMP)**, recalculé à chaque réception, est seul à
  valoriser le stock. Un article sans prix est « à valoriser » : le prix d'achat saisi dans sa fiche fixe son PMP, et il
  ne peut être ni demandé ni remis tant qu'il n'est pas valorisé.
- **TVA** : chaque article porte son taux (20 % par défaut ; 10, 5,5, 2,1 ou 0 %). Les prix restent saisis et valorisés
  TTC ; le taux en déduit le HT, affiché dans la fiche et ventilé (HT, TVA, TTC) sur le bon de livraison. Le taux est figé
  sur la demande à la remise.
- **Réception** : met à jour le stock, le prix d'achat et le PMP ; tout écart crée une anomalie à traiter.
- **Ajustement** : immédiat jusqu'à 50 €, soumis à validation au-delà ou pour un cadeau protocolaire ; le stock réservé
  ne peut jamais être entamé.
- **Contrôle à quatre yeux** : personne ne décide de sa propre demande ni de son propre ajustement, sauf un
  super-administrateur.
- Courriels aux valideurs (demande à valider), aux demandeurs (décision) et aux référents (relance).

**Import du catalogue** (super-administrateurs) : Stock → Catalogue → *Importer un CSV*. L'analyse contrôle tout le
fichier sans rien écrire ; l'import n'est possible que sans anomalie. Une référence déjà présente n'est pas modifiée.
Colonne `prix` : prix d'achat unitaire TTC, qui fixe le PMP de départ ; colonne `pmp` (facultative) : PMP repris tel
quel ; colonne `tva` : taux en %, 20 si vide. Modèle téléchargeable depuis le même écran ; *Exporter CSV* produit un fichier au même format, PMP compris. Équivalent en ligne de
commande : `node server/dist/import-catalogue.js catalogue.csv [--appliquer]`.

Pour une recette, un jeu de démonstration (catalogue, directions, stocks déportés de la maquette) se charge sur une base
dont le catalogue est vide :

```bash
npm run seed:stock-demo -w server
```

## Module Projets événementiels

Un seul squelette de rétroplanning, réglé par trois curseurs, plutôt qu'un modèle par type d'événement :

- **Squelette** : 7 jalons de T-180 à J+7 (Cadrage, Conception, Engagement, Calage, Verrouillage, Briefing, Bilan). Chaque
  jalon est un portillon : on ne le franchit que si sa question de passage reçoit un « oui », dans l'ordre, et quand ses
  tâches bloquantes sont faites. Le valideur désigné (ou un compte de niveau Validation) le franchit.
- **Niveau N1 à N4** : niveau de base tiré de la jauge (seuils 300, 1 500, 5 000 par défaut), relevé d'un cran par
  majoration (fermeture de circulation, pyrotechnie, activité nautique, vente d'alcool, élu national ou préfet, montage
  de plus d'une journée, marché public), plafonné à N4 ; multi-sites : N4. Le niveau décide des jalons actifs (3 en N1,
  7 en N4) et de leur valideur. Les tâches d'un jalon inactif se rattachent au jalon actif suivant.
- **Modules** : socle, protocole, voie publique, scène et son, pyrotechnie, nautique, restauration et buvette. Les
  caractéristiques cochées activent les modules, qui ajoutent leurs tâches types (selon leur niveau minimal).
- **Rôles P/F/V/I** sur chaque tâche : un seul « P » (porte le résultat, reçoit les relances), F (fait), V (valide),
  I (informés). Les personnes sont désignées dans l'onglet Équipe ; en dessous du niveau où un rôle devient distinct
  (référent sécurité dès N2, régisseur dès N3), le pilote le tient.
- **Ce qui n'est plus faisable** : une tâche bloquante dont le délai incompressible dépasse le temps restant avant J est
  signalée « infaisable » ; chaque module a une **date de non-retour**. La demande d'événement et la création d'un projet
  l'affichent dès la saisie.
- **Pilotage** (premier onglet du projet) : où en est-on (prochain jalon et sa météo vert, orange, rouge), qu'est-ce qui
  bloque (tâches bloquantes en retard ou infaisables), qui doit agir (le « P », avec un bouton de relance par courriel).
  **Fiche de passage** PDF d'une page par jalon : fait, reste, bloque, décision.
- **Référentiel** (Projets → Référentiel, niveau Administration) : seuils, niveaux, jalons actifs et valideurs, critères,
  modules, tâches types, rôles ; export et import JSON. Il s'applique aux nouveaux projets, et à un projet existant dès que
  sa jauge ou ses caractéristiques changent (tâches faites et tâches ajoutées à la main jamais retirées).
- Les projets créés avant les niveaux gardent leurs tâches, reclassées dans les jalons du squelette.
- **Formation des pilotes** (Projets → Formation des pilotes, niveau Validation) : un N1 en binôme, un N1 seul, un N2 en
  binôme, un N3 en copilote avant toute autonomie. Le mode d'accompagnement et le formateur se renseignent dans l'onglet
  Équipe du projet ; une étape est acquise quand le projet a franchi son bilan. L'onglet Équipe avertit quand un pilote
  en formation prend un projet au-delà de son étape. Un agent expérimenté peut être déclaré autonome directement ; notes
  de suivi par pilote.
- **Matériel logistique** classé en 21 thèmes (barriérage, sécurité, structures, scène, son, éclairage, énergie, mobilier,
  protocole, accueil, exposition, buvette, hygiène, voirie, sols, climat, animation, nautique, accessibilité, manutention,
  poste de commandement), chacun marqué intérieur, extérieur ou les deux. Les 179 articles proposés arrivent inactifs :
  saisir le stock du parc les rend réservables. La réservation se fait par listes déroulantes thème puis article.
  Une réservation bloque le matériel du jour J − 1 au lendemain de
  la fin ; un dépassement du stock sur des périodes qui se chevauchent est signalé comme conflit.
- **Prestataires** avec pièces administratives, **budget** prévisionnel et réalisé, **bilan** J+7.
- **Demandes d'événement** : dépôt par tout compte ayant accès au module, instruction, acceptation (crée le projet, la
  date de dépôt faisant foi pour l'échéance des 6 mois) ou refus motivé ; courriels aux valideurs et au demandeur.

Pas encore fait : l'espace prestataire (accès externes), prévu plus tard. Le matériel logistique (prêté puis rendu) reste
distinct du stock de goodies (consommé) : leurs règles de gestion diffèrent.

## Liaisons entre modules

- **Fiche événement unique** (`/evenement/:id`, bouton « Fiche complète » du calendrier) : la manifestation telle
  qu'inscrite au calendrier, son projet de préparation et ses demandes de goodies, chacun selon les droits du compte.
  Elle permet de créer le projet d'un événement (l'inscription au calendrier fait foi pour l'échéance des 6 mois).
- **Plan de terrain** (`/evenement/:id/plan`, depuis la fiche événement ou l'onglet « Plan et 3D » du projet) : une carte
  à l'échelle de 640 × 480 m par événement, sur photo aérienne ou plan de l'IGN, avec matériel, contrôles de sécurité, jauge,
  versions figées, export PNG et CSV, et focus 3D. Lecture : Calendrier ou Projets ; modification : Projets, niveau
  Contribution. Le plan suit l'événement quand sa date change. Si le projet existe, les quantités se reportent dans sa
  réservation. Un enregistrement parti d'une version dépassée est refusé, pour que deux personnes ne s'écrasent pas.
  L'éditeur est dans `client/public/plan-evenement/` (JavaScript sans compilation, three.js r128 joint). Le quartier de la rue
  des Chaudronniers a ses données préparées (LiDAR, façades d'après photos) ; ailleurs, le navigateur interroge directement
  `data.geopf.fr` (IGN) et la 3D reprend les arbres et les haies du LiDAR HD, en tire des toits à pans nets (tuile ou ardoise selon la photo aérienne ; un grand bâtiment au relevé très brouillé est tenu pour vitré, avec verrières et façades de verre), dessine le sol (chaussées, stationnements, pelouses, eau) d'après la BD TOPO et la photo, prolonge le décor à 400 m autour de la carte. Les objets posés se règlent aussi dans la vue 3D (place, rotation, taille, nombre) et l'heure couvre la journée et la nuit, avec des fenêtres allumées selon l'heure. On y voit les ponts, quais, écluses et monuments relevés par l'IGN ; un clic sur un bâtiment ou un point doré affiche son nom, gardé avec le plan. En avançant, la ville se charge par quartiers (`ville3d.js`, calculs dans `ville-atelier.js`) et ceux qu'on quitte sont oubliés. Crédits IGN et Panoramax à garder à l'écran.
  Le menu du plan range 217 éléments par famille (`catalogue.js`, modèles dans `objets.js`, `materiel3d.js` et `bateaux3d.js`) ; après un ajout ou une retouche de modèle, `node outils/icones-plan.cjs` redessine les icônes. Les bâtiments publics sont reconnus d'après la BD TOPO (`edifices.js`) puis dessinés selon leur usage, avec la clôture des sites fermés (`edifices3d.js`) : façades, clôtures et portails sont imaginés, seuls l'emprise, la hauteur, la nature et le nom sont relevés.
  Vue au sol : œil à 1,68 m, champ de 74° en largeur ; le promeneur s'arrête ou glisse le long des façades, clôtures, arbres, lampadaires et objets posés (`obstacles.js`), et passe par les portails ouverts et sous les passages d'immeubles.
  Quartiers voisins : préparés dans `ville-atelier.js`, puis gardés sur le poste (IndexedDB `plan-quartiers`, 14 jours, 240 quartiers au plus). Un relevé incomplet n'est jamais gardé, un quartier sans données de voirie ne l'est qu'une heure, et tout changement des scripts de préparation annule les quartiers gardés.
  Du loin au près : au loin, un bâtiment garde sa silhouette, sa couleur, ses étages et ses devantures en quelques faces (`lointain3d.js`) ; à l'approche, les façades détaillées arrivent en fondu, puis le sol net sous les pas. Les portées dépendent du poste (`VUE` dans `ville3d.js`) et se resserrent si l'affichage peine. Hauteur des arbres : relevé LiDAR, plafonnée là où les photos les montrent taillés (`TAILLES` dans `lieux.js`, place Jean-Bart).
  Téléphones et tablettes : `appareil.js` choisit un réglage léger (textures du sol, ombres, arbres, portée, nombre de quartiers gardés) dès que l'écran se commande au doigt, quelle que soit la mémoire annoncée. La 3D y est libérée dès qu'on revient au plan. Si le navigateur a fermé la page brutalement, l'ouverture suivante se fait en version « secours ». Partout, la copie des textures et des façades gardée par la page est rendue une fois passée à la carte graphique (`jeter`, `alleger`).
  Bord de mer : la mer et l'estran viennent des laisses de mer et de l'estran de la BD TOPO (`littoral.js`, dessin dans `mer3d.js`). Le curseur « Marée » de la vue 3D va de la basse à la haute mer ; les bassins derrière une écluse, sans laisse de basse mer, gardent leur niveau. Hauteurs d'eau (`BASSE`, `HAUTE`) supposées, sans lien avec l'annuaire des marées ; la pente de la plage, les vagues et les brise-lames sont imaginés. Aucun arbre n'est planté dans l'eau, sur l'estran, à moins de 10 m de la mer ni sur une jetée (`sterile()`) : le LiDAR y prend les enrochements pour des houppiers.
  Téléphone et tablette (`plan.css`, sections de fin) : sous 1 000 px de large, les panneaux deviennent des feuilles tirées du bas, ou de la droite sur un téléphone couché. Au doigt, on choisit un élément avant de le déplacer ; en 3D, un doigt déplace la vue, deux doigts la zooment, la tournent et l'inclinent, et une manette fait marcher. L'éditeur garde moins de quartiers en mémoire sur ces appareils (`ville3d.js`).
  Ponts : le terrain de la 3D est plat. `franchir()` (`lieux.js`) compare les altitudes de l'IGN : un pont qui passe au-dessus d'une rue ou de rails est levé à 5,2 m avec ses rampes et ses culées, une rue qui plonge sous un pont resté au niveau du sol reçoit une trémie, et un pont au-dessus de l'eau reste à plat. Le promeneur monte sur les rampes et passe sous le tablier. Les ponts de Rosendaël, Carnot, des Quatre Écluses, Ghesquière, du môle 2, Trystram, de la Samaritaine, de l'Université, du Pertuis de la Marine, de la Bataille du Texel et des Bains sont dessinés d'après photos (`monuments3d-ponts.js`) ; leur place au sol vient de la photo aérienne, leurs hauteurs sont estimées. La couleur des autres garde-corps se règle dans `PONTS` (`edifices.js`).
  Tunnels : les voies souterraines de la BD TOPO reçoivent rampes, entrées et galeries (`tunnels3d.js`). Une rue couverte par une dalle, comme la rue du Pertuis de la Marine sous l'esplanade de la Communauté urbaine, est repérée en comparant l'altitude de la rue à celle du LiDAR (`tunnels.js`) ; celle-là, relevée à la main (`CONNUS`), est posée dans tous les cas. La passerelle du Grand Large (`PASSERELLE`) y donne aussi sa hauteur au promeneur. Les accès de parkings souterrains relevés sur la photo aérienne sont dans `DESCENTES` (`tunnels.js`), profondeur supposée.
  Lieux connus : l'hôtel de ville, la Communauté urbaine, la tour du Reuze, la Halle aux sucres, la patinoire, le Kursaal, le Grand Hôtel de Malo, le Leughenaer, le beffroi de Saint-Éloi, Le Bateau Feu, les Halles des Sœurs Blanches, la bibliothèque B!B, l'ancien collège Lamartine, le bâtiment Lamartine de l'université, la statue de Jean Bart et le mémorial des Alliés (`monuments3d.js`) ; le casino, les îlots bleus de la digue des Alliés, le poste central de secours, le LAAC, la mairie de Malo, l'église du Sacré-Cœur, le kiosque de la place Turenne, la passerelle du Grand Large et le portail du parc de Malo (`monuments3d-malo.js`) ; le kiosque du parc de la Marine, le Centre Marine et le Pôle Marine (`monuments3d-marine.js`) ; les blockhaus de Leffrinckoucke et les mobil-homes du camping de la Licorne, relevés un à un sur la photo aérienne (`monuments3d-dunes.js`) ; les Stades de Flandres (`monuments3d-sports.js`) ; les mairies de Saint-Pol-sur-Mer, de Petite-Synthe, de Fort-Mardyck et de Coudekerque-Branche, le centre Jean-Cocteau, le centre Romain-Rolland et la piscine Auguste-Delaune (`monuments3d-communes.js`), ont leur propre modèle, dessiné d'après photos et calé sur les hauteurs du LiDAR. Les enseignes de la digue sont celles d'OpenStreetMap. Leur position, leur nom et les corrections apportées à la BD TOPO (tribunes du stade Tribut, grille du parc de Malo, maisons et commerces de la digue de Malo, dont l'emprise et la hauteur viennent de l'IGN mais dont le style est supposé, sauf Le Merveilleux et ses voisines, reconnus sur photo dans `MAISONS`) sont dans `edifices.js` (`LIEUX`, `OUVRAGES`, `SOLS`, `NOMS`, `connus()`) : c'est là qu'un nouveau lieu s'ajoute.
  Façades ordinaires (`habillage.js`, `facades3d.js`) : la matière des murs, les étages et l'année viennent de la BD TOPO, les commerces et leur nom d'OpenStreetMap ; ils donnent un genre (maison de ville, immeuble, résidence récente, pavillon, magasin, annexe) dont le dessin des baies, portes et balcons est imaginé. Une façade reconnue sur photo se corrige dans `facades-relevees.js`. Dans la vue 3D, « Corriger une façade » (droit Projets, niveau Contribution) règle la couleur, la matière, le genre, les étages et le commerce d'un bâtiment ; la correction est gardée dans `facades_corrigees` (`/api/facades`), vaut pour tous les comptes, l'emporte sur les autres sources et figure au journal. Un commerce sans nom relevé n'a pas d'enseigne ; aucun logo n'est reproduit.
  Commerces d'angle : une vitrine qui atteint le bout de son mur continue sur le mur suivant s'il donne sur une rue (`Habillage.vetir` note ces murs, `Facades3D.pans` partage la façade) ; porte dans le pan coupé, enseigne et store qui se rejoignent à l'angle. « Corriger la façade » permet de choisir : automatique, ce mur seulement, tous les murs sur rue. Place du Minck : Le Protocole, La Halle et les aubettes ont leur modèle (`monuments3d-minck.js`), l’hôtel de police et le dessin du parvis de l’hôtel de ville aussi (`monuments3d-police.js`).

  Façades relevées sur photos de rue (décembre 2026) : la digue de Mer maison par maison (`releves-digue.js`), le quai de la Citadelle et les terrasses des cafés (`releves-ville.js`), les couleurs et noms d'environ 420 commerces (`commerces-releves.js`). Les signes qui décrivent une façade sont expliqués en tête de `releves-digue.js` ; une ligne s'y corrige à la main, puis `digue3d.js` et `terrasses3d.js` dessinent. Les murs de clôture dont la hauteur ou la porte manquent dans OpenStreetMap se complètent dans `MURS_RELEVES` (`releves-ville.js`), dessinés par `parcs3d.js` ; `murs-mesures.js` porte les hauteurs que le LiDAR donne de façon sûre ; les portes et portails connus d'OpenStreetMap s'ouvrent d'eux-mêmes dans les murs. Les enseignes viennent d'OpenStreetMap (été 2026), à défaut des photos ; aucun logo n'est reproduit.
  Mairies, salles de sport, piscines et salles communales des 17 communes de la CUD (`releves-equipements.js`) : 108 bâtiments relevés sur photos de rue, une ligne chacun — couches de matières de bas en haut, fenêtres, poteaux, auvent et enseigne, signes expliqués en tête du fichier. `edifices.js` rattache la ligne au bâtiment de l'IGN et à ses annexes, `edifices3d.js` (`relevee()`) le dessine sur toutes ses faces d'après le côté vu depuis la rue ; l'emprise, la hauteur et le toit restent ceux de l'IGN et du LiDAR. Une salle que la rue ne montre pas garde le dessin type.
  Parcs et statues (`parcs3d.js`) : jeux, petits terrains, fontaines, statues, stèles, murets, lampadaires et navires du port-musée sont placés d'après OpenStreetMap. Les formes sont types ; une sculpture contemporaine est un volume neutre, pas une copie.
  Voirie (`voirie.js`, `voirie3d.js`) : couloirs de bus, pistes et bandes cyclables, trottoirs, passages piétons, feux, arrêts, stationnements, massifs et passages sous immeuble viennent d'OpenStreetMap (© les contributeurs d'OpenStreetMap, ODbL ; la mention s'affiche sous la vue 3D). Les chaussées et leur largeur restent celles de l'IGN. Le relevé est gardé par carreaux dans la table `voirie_tuiles` (`/api/voirie`) pendant quatre mois. Un carreau manquant est lu par le navigateur auprès d'Overpass, puis confié au serveur : Overpass refuse l'adresse partagée de l'hébergeur. Quand la page Carte est ouverte, `Voirie.completer()` relève un par un les secteurs de l'agglomération qui manquent encore au serveur (48 en tout) ; `VERSION`, à changer des deux côtés (`voirie.js` et `server/src/lib/voirie.ts`), fait relire tous les carreaux quand de nouveaux objets y sont ajoutés. S'il est saturé, la 3D s'ouvre sans cette couche et la demande est refaite à une ouverture suivante. Une rue dallée est reconnue à sa clarté sur la photo aérienne (`tapis()` de `lieux.js`). Les places de parking sont déduites des allées, pas relevées une à une ; les voitures garées, éteintes au départ, s'allument avec le bouton « Voitures ».
- **Carte** (`/carte-ville`, menu principal) : la ville à consulter librement, sans événement. Photo ou plan de l'IGN,
  recherche d'un lieu ou d'une adresse, lieux connus en jaune (`NOMS` de `edifices.js`), et vue 3D au point cliqué. Rien
  n'est modifiable ni enregistré ; ouverte à tout compte connecté. L'adresse de la page garde le point ouvert en 3D, elle
  peut donc se partager. À ne pas confondre avec la carte des événements (`/calendrier/carte`). Dans l'éditeur, ce mode
  correspond à `carte: true` (`VueVille3D`, `client/src/components/PlanTerrain.tsx`).
- **Calendrier opérationnel** (`/calendrier/operationnel`, onglet du Calendrier) : uniquement les événements dont le suivi
  a été créé (un suivi = un projet), avec l'échéance de chacune de leurs étapes ; un interrupteur ajoute les tâches et les
  démarches. Le suivi se crée sur place, pour un événement choisi dans le calendrier général ou pour un nouvel événement
  (inscrit aussi au calendrier général, sauf si la case est décochée). Les suivis annulés n'y figurent pas. Accès :
  « Calendrier opérationnel » ; création d'un suivi : en plus, Projets, niveau Administration. Le bouton « Échéances du
  mois » édite un PDF par branche (étapes, tâches du mois, retards). La branche d'une tâche se déduit du rôle qui la porte
  ou la réalise (`brancheDuRole()`, `server/src/lib/projets.ts` ; logistique et VSL relèvent de la branche Technique).
  Le calendrier général, lui, garde tous les événements.
- **Projet ↔ calendrier** : un projet se rattache à un événement du calendrier (onglet Informations). Si la date change
  au calendrier, la fiche projet le signale et propose d'aligner le jour J, ce qui décale tout le rétroplanning.
  L'acceptation d'une demande d'événement peut inscrire la manifestation au calendrier, au statut « À valider ».
- **Goodies ↔ projet ou événement** : une demande de goodies peut être rattachée à un projet ou à un événement du
  calendrier ; la fiche projet a un onglet Goodies.
- **Accueil** : ce qui demande une action dans chaque module, et les manifestations des 30 prochains jours avec leur
  projet et leurs demandes de goodies.

Un événement du calendrier est une série de lignes (une par jour) recréée à chaque report de date. Les liens retiennent
donc la clé de la série (nom, date de début, date de fin) en plus de l'identifiant d'une ligne, et suivent les reports
de date.

### Format CSV des comptes

```
nom,email,superAdmin,direction,droits,statut,motDePasseInitial,derniereConnexion
Jeanne Martin,jeanne.martin@exemple.fr,Non,Direction des Sports,calendrier:validation;stock:contribution,Actif,,
```

La direction est retrouvée par son nom, ou créée si elle n'existe pas.

## Arborescence

```
client/                  Interface React (Vite)
server/                  API Express ; schéma dans server/migrations/
data/                    CSV de base (événements, comptes d'exemple)
docs/                    Déploiement Scalingo, fiche RGPD
maquettes/               Maquettes des modules à venir
outils/                  Conversion des maquettes en pages HTML autonomes
reference-vibe-export/   Ancien export monday Vibe du calendrier, conservé comme référence
```

## Installation locale

Prérequis : Node.js 22 et PostgreSQL ≥ 13.

```bash
npm install
```

```bash
cp server/.env.example server/.env
```

```bash
docker compose up -d postgres
```

```bash
npm run seed
```

`npm run seed` applique les migrations puis charge `data/evenements.csv` et `data/utilisateurs.csv`. Le CSV de comptes
fourni contient des **comptes d'exemple** (`admin@dunkerque.example` / `ChangezMoi123!`) : à remplacer avant tout
usage réel. Avec `NODE_ENV=production`, le seed ne les charge pas, sauf si `SEED_COMPTES_EXEMPLE=oui`. Sans aucun
super-administrateur non suspendu, l'écran de connexion propose de créer le premier compte super-administrateur ; dès
qu'il en existe un, même s'il n'a pas encore choisi son mot de passe, cette création est refusée.

```bash
npm run dev
```

- Interface : http://localhost:5173
- API : http://localhost:4000/api

### Schéma de la base

Au démarrage, le serveur applique les fichiers de `server/migrations/` qui ne l'ont pas encore été, dans l'ordre. Pour
faire évoluer le schéma, ajoutez un fichier numéroté (`003_….sql`) ; ne modifiez jamais un fichier déjà appliqué en
production.

### Reprendre les données d'une installation existante

Dans l'ancienne application, page **Sauvegardes** : créez une sauvegarde manuelle puis **Exportez**-la. Chargez ensuite
le fichier JSON :

```bash
npm run reprise -w server -- chemin/vers/sauvegarde.json
```

Le script refuse d'écrire dans une base qui contient déjà des données, sauf avec `--remplacer`.

## Variables d'environnement

Voir `server/.env.example`, commenté. Les principales :

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Base PostgreSQL. Sur Scalingo, `SCALINGO_POSTGRESQL_URL` est reprise automatiquement |
| `JWT_SECRET` | Secret des sessions, obligatoire en production |
| `CLIENT_ORIGIN`, `APP_URL` | URL publique de l'application |
| `SMTP_*`, `EMAIL_FROM` | Envoi des courriels (sinon affichés dans les journaux) |
| `S3_*` | Stockage des pièces jointes (sinon dépôt de fichiers désactivé) |
| `GITHUB_TOKEN` | Synchronisation de `data/evenements.csv` après import. **À laisser vide en production** |

## Sécurité

- `JWT_SECRET` aléatoire en production, jamais la valeur d'exemple.
- Les mots de passe temporaires (création de compte, approbation d'une demande d'accès, réinitialisation) partent
  par courriel à la personne ; sans serveur d'envoi, le super-administrateur les transmet lui-même. L'import CSV les
  rend à l'écran du super-administrateur. Ils ne sont jamais écrits dans les journaux du serveur.
- Un compte au mot de passe temporaire (statut « Mot de passe à définir ») doit le remplacer à sa première connexion :
  le serveur refuse toute autre action tant que ce n'est pas fait. L'en-tête propose ensuite « Mot de passe ».
- Aucun identifiant réel (`SMTP_PASS`, clés S3) dans le dépôt : variables d'environnement uniquement.
