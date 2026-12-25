// Catalogue des éléments du plan, rangés par famille. Les modèles 3D sont dans objets.js et materiel3d.js.
window.CataloguePlan = (() => {
  /** Familles du menu : [nom, couleur des pastilles]. */
  const FAMILLES = {
    bar: ['Barrières et anti-bélier', '#e8590c'],
    sec: ['Contrôle, secours et incendie', '#d3151c'],
    ele: ['Câbles, eau et énergie', '#9a6a00'],
    acs: ['Accessibilité', '#1d4f9c'],
    san: ['Sanitaires et propreté', '#0b8a83'],
    sce: ['Scène, son, lumière et vidéo', '#6a3fb5'],
    acc: ['Tentes, stands et restauration', '#0b6fb8'],
    mob: ['Mobilier et confort', '#7a5230'],
    sig: ['Signalétique et circulation', '#3d4c58'],
    ani: ['Animation, sport, carnaval et plage', '#b8327a'],
    bat: ['Bateaux et plan d’eau', '#14537f'],
    tra: ['Tracés et zones', '#14202a'],
  };

  /*
   * o : objet [largeur, profondeur, hauteur] en mètres.
   * k : 'l' tracé (u : longueur d'une pièce, w : largeur, h : hauteur) ou 'z' surface.
   * m : mots en plus pour la recherche. veh : véhicule. eau : flotte.
   * sol : posé à plat ou en l'air, n'encombre pas une voie de secours.
   * hs : hauteur du tracé à saisir. lw : largeur du tracé à saisir. met : compté en mètres. hors : absent du matériel à prévoir.
   * per : rayon à laisser libre autour, en mètres (hypothèse à corriger dans le panneau).
   */
  const objet = (c, n, o, x = {}) => ({ c, n, o, ...x });
  const trace = (c, n, u, h, w, x = {}) => ({ c, n, k: 'l', u, h, w, ...x });
  const surface = (c, n, x = {}) => ({ c, n, k: 'z', sol: 1, hors: 1, ...x });

  /** @param vauban longueur d'une barrière Vauban du parc, en mètres. */
  const types = (vauban = 2.5) => ({
    // Barrières et anti-bélier
    vauban: trace('bar', 'Barrière Vauban', vauban, 1.1, 0.4),
    heras: trace('bar', 'Clôture de chantier', 3.5, 2, 0.4, { m: 'heras grille' }),
    police: trace('bar', 'Barrière anti-foule', 1, 1.2, 1.1, { m: 'crash barrier scène' }),
    beton: objet('bar', 'Bloc béton anti-bélier', [2, 0.6, 0.8]),
    vbelier: objet('bar', 'Véhicule tampon', [7, 2.5, 3], { veh: 1 }),
    pitagone: trace('bar', 'Pitagone F18, écart 0,68 m', 0.77, 1, 1.04, { m: 'pytagone barrière anti-bélier' }),
    pitagone44: trace('bar', 'Pitagone F18, écart 0,44 m', 0.53, 1, 1.04, { m: 'pytagone barrière anti-bélier' }),
    plotacier: objet('bar', 'Plot anti-bélier en acier', [1, 1, 0.8]),
    herse: objet('bar', 'Herse mobile', [3, 0.6, 0.2], { m: 'obstacle' }),
    gba: trace('bar', 'Séparateur de voie béton (GBA)', 2, 0.8, 0.6),
    lestable: trace('bar', 'Séparateur plastique lesté à l’eau', 1, 0.8, 0.4),
    blocage: objet('bar', 'Benne de blocage', [6, 2.5, 2.5], { m: 'engin anti-bélier' }),
    jardin: objet('bar', 'Jardinière lourde', [1.5, 0.8, 0.8], { m: 'bloc béton décoré anti-bélier' }),
    portail: objet('bar', 'Portail dans une clôture', [4, 0.5, 2], { m: 'portillon' }),
    bachecom: trace('bar', 'Clôture de chantier, bâche de com', 3.5, 2, 0.4, { m: 'heras bache banderole communication texte imprimée logo' }),
    bache: trace('bar', 'Clôture bâchée occultante', 3.5, 2, 0.4),
    vaubanpmr: objet('bar', 'Passage PMR entre barrières', [1.4, 0.5, 1.1], { m: 'portillon chicane' }),
    ganivelle: trace('bar', 'Ganivelle en châtaignier', 2, 1.2, 0.2),
    sangle: trace('bar', 'Potelets à sangle', 2, 1, 0.35, { m: 'file attente guide-file' }),
    cordon: trace('bar', 'Poteaux et cordons de protocole', 1.5, 1, 0.35, { m: 'vip' }),
    rubalise: trace('bar', 'Rubalise sur piquets', 4, 1, 0.1, { met: 1 }),
    cone: objet('bar', 'Cône de chantier', [0.4, 0.4, 0.75]),
    k2: objet('bar', 'Barrière légère K2', [1.5, 0.4, 1], { m: 'chantier' }),
    zigzag: objet('bar', 'Couloir de file en zigzag', [6, 4, 1], { m: 'attente serpentin' }),

    // Contrôle, secours et incendie
    voie: { c: 'sec', n: 'Voie de secours', k: 'l', w: 3 },
    poste: objet('sec', 'Poste de secours', [6, 4, 3]),
    vsav: objet('sec', 'Ambulance (VSAV)', [6.4, 2.2, 2.7], { veh: 1 }),
    fpt: objet('sec', 'Fourgon incendie', [8, 2.5, 3.3], { veh: 1, m: 'pompier' }),
    ext: objet('sec', 'Extincteur', [0.4, 0.4, 1]),
    pc: objet('sec', 'PC organisation', [6, 2.5, 2.7]),
    sortie: objet('sec', 'Entrée ou sortie du public', [4, 1, 2.4]),
    rass: objet('sec', 'Point de rassemblement', [2, 2, 2.5]),
    filtre: objet('sec', 'Point de filtrage', [3, 2, 2.6], { m: 'contrôle sacs' }),
    portique: objet('sec', 'Portique de détection', [0.9, 0.6, 2.2]),
    fouille: objet('sec', 'Table de fouille', [1.8, 0.8, 0.75], { m: 'contrôle sacs' }),
    tourniquet: objet('sec', 'Tourniquet de comptage', [1, 1, 1], { m: 'couloir' }),
    issue: objet('sec', 'Issue de secours', [3, 0.6, 2.4], { m: 'évacuation sortie' }),
    dae: objet('sec', 'Défibrillateur (DAE)', [0.4, 0.3, 1.5]),
    hydrant: objet('sec', 'Poteau d’incendie', [0.5, 0.5, 0.9], { per: 1.5, hors: 1, m: 'bouche hydrant' }),
    echelle: objet('sec', 'Aire de mise en station d’échelle', [10, 4, 0.05], { sol: 1, hors: 1, m: 'pompier' }),
    rdvsecours: objet('sec', 'Point de rencontre des secours', [0.8, 0.5, 2.5], { m: 'panneau' }),
    helico: objet('sec', 'Zone d’atterrissage hélicoptère', [25, 25, 0.05], { sol: 1, hors: 1 }),
    posteav: objet('sec', 'Poste avancé de secours', [3, 3, 3]),
    equipe: objet('sec', 'Secouristes à pied', [1.4, 0.8, 1.8], { hors: 1, m: 'équipe binôme' }),
    motosec: objet('sec', 'Moto de secours', [2.2, 1, 1.5], { veh: 1 }),
    quadsec: objet('sec', 'Quad de secours', [2.2, 1.2, 1.5], { veh: 1 }),
    vpolice: objet('sec', 'Véhicule de police', [4.8, 1.9, 1.6], { veh: 1 }),
    agent: objet('sec', 'Agent de sécurité', [0.6, 0.5, 1.8], { hors: 1 }),
    signaleur: objet('sec', 'Signaleur', [0.6, 0.5, 1.8], { hors: 1, m: 'course parcours' }),
    benevole: objet('sec', 'Bénévole', [0.6, 0.5, 1.8], { hors: 1 }),
    vigie: objet('sec', 'Tour de surveillance', [1.5, 1.5, 3], { m: 'chaise' }),
    camera: objet('sec', 'Caméra mobile sur mât', [1.5, 1.5, 6], { m: 'vidéoprotection' }),
    enfants: objet('sec', 'Point enfants perdus', [3, 3, 3]),
    pyro: surface('sec', 'Zone de tir pyrotechnique', { m: 'feu artifice périmètre' }),

    // Câbles, eau et énergie
    ge: objet('ele', 'Groupe électrogène', [3, 1.4, 1.8]),
    cof: objet('ele', 'Coffret électrique', [0.8, 0.5, 1.2]),
    eau: objet('ele', 'Point d’eau potable', [1, 1, 1.2], { m: 'robinet' }),
    passelourd: trace('ele', 'Passe-câbles lourd, véhicules admis', 1, 0.05, 0.5, { sol: 1 }),
    passepmr: trace('ele', 'Passe-câbles PMR à rampes douces', 1, 0.054, 1.4, { sol: 1, m: 'accessibilité fauteuil' }),
    passeleger: trace('ele', 'Passe-câbles léger, piétons', 1, 0.03, 0.25, { sol: 1 }),
    cable: trace('ele', 'Câble au sol', 1, 0.04, 0.15, { sol: 1, met: 1, m: 'tranchée électrique' }),
    cableair: trace('ele', 'Câble aérien', 20, 5, 0.2, { sol: 1, hs: 1, met: 1, m: 'électrique' }),
    pontcable: objet('ele', 'Pont de câbles', [6, 0.6, 4.5], { m: 'portique' }),
    armoire: objet('ele', 'Armoire de distribution', [1, 0.6, 1.5], { m: 'électrique tgbt' }),
    forain: objet('ele', 'Coffret forain', [0.5, 0.4, 1.2], { m: 'électrique' }),
    borne: objet('ele', 'Borne électrique de la ville', [0.4, 0.4, 1], { hors: 1 }),
    batterie: objet('ele', 'Station d’énergie sur batterie', [1.2, 0.8, 1]),
    cuvefuel: objet('ele', 'Cuve de carburant et rétention', [2, 1.2, 1.3], { m: 'fioul gazole' }),
    tuyau: trace('ele', 'Tuyau d’eau ou d’évacuation', 2, 0.06, 0.15, { sol: 1, met: 1 }),
    cuveeau: objet('ele', 'Cuve d’eau 1 000 litres', [1.2, 1, 1.2], { m: 'ibc' }),
    compteurel: objet('ele', 'Compteur électrique provisoire', [0.7, 0.45, 1.6], { m: 'coffret comptage enedis branchement forain chantier' }),
    compteureau: objet('ele', 'Compteur d’eau provisoire', [0.9, 0.6, 1], { m: 'comptage branchement hydrant disconnecteur' }),
    recharge: objet('ele', 'Borne de recharge de téléphones', [0.6, 0.6, 1.8]),

    // Accessibilité
    pmr: objet('acs', 'Plateforme PMR', [6, 3, 0.6]),
    rampe: objet('acs', 'Rampe PMR amovible', [3, 1.2, 0.15], { m: 'pente accès' }),
    rampeu: objet('acs', 'Rampe PMR en U avec paliers', [6, 3, 0.6], { m: 'pente accès' }),
    chemin: trace('acs', 'Cheminement PMR', 2, 0.02, 1.4, { lw: 1, sol: 1, met: 1, hors: 1 }),
    plaques: trace('acs', 'Plaques de sol', 1.2, 0.05, 1.5, { lw: 1, sol: 1, m: 'herbe sable roulage' }),
    tapisplage: trace('acs', 'Tapis d’accès à la plage', 2, 0.03, 1.5, { lw: 1, sol: 1, met: 1 }),
    placepmr: objet('acs', 'Place de stationnement PMR', [5, 3.3, 0.05], { sol: 1, hors: 1, m: 'parking' }),
    elevateur: objet('acs', 'Élévateur PMR', [1.5, 1.5, 2]),
    calme: objet('acs', 'Espace calme', [5, 5, 3.6], { m: 'repos sensoriel' }),
    boucle: surface('acs', 'Zone boucle magnétique', { m: 'malentendant audition' }),
    guidage: trace('acs', 'Bande de guidage pour malvoyants', 1, 0.02, 0.4, { sol: 1, met: 1, m: 'podotactile' }),
    comptoirpmr: objet('acs', 'Comptoir abaissé', [1, 0.8, 0.8], { m: 'accueil' }),

    // Sanitaires et propreté
    wc: objet('san', 'WC autonome', [1.2, 1.2, 2.3], { m: 'toilette chimique' }),
    wcp: objet('san', 'WC autonome PMR', [1.57, 1.57, 2.31], { m: 'toilette' }),
    wcreseau: objet('san', 'WC raccordé au réseau', [1.2, 1.2, 2.3], { m: 'connecté toilette' }),
    wcmodule: objet('san', 'Remorque sanitaire à cabines', [6, 2.5, 3], { m: 'wc toilette module' }),
    wcbloc: objet('san', 'Bungalow sanitaire, 14 WC (2 × 7)', [6.1, 2.5, 2.8], { m: 'wc toilettes cabine sanitaire module algeco' }),
    wcsec: objet('san', 'Toilettes sèches', [1.2, 1.5, 2.4], { m: 'wc' }),
    wcrang: objet('san', 'Rangée de cabines WC', [6, 1.2, 2.3], { m: 'toilette' }),
    uri: objet('san', 'Urinoir 4 places', [1.2, 1.2, 2]),
    urif: objet('san', 'Urinoir féminin', [2, 2, 2]),
    lavemains: objet('san', 'Lave-mains autonome', [0.6, 0.6, 1.3]),
    gel: objet('san', 'Distributeur de gel', [0.4, 0.4, 1.2], { m: 'hydroalcoolique' }),
    douche: objet('san', 'Douche mobile', [1.2, 1.2, 2.3]),
    langer: objet('san', 'Espace à langer et allaitement', [3, 3, 3], { m: 'bébé' }),
    ben: objet('san', 'Bac à déchets', [1.4, 1.1, 1.4], { m: 'poubelle conteneur' }),
    tri: objet('san', 'Point de tri à trois bacs', [1.8, 0.8, 1.4], { m: 'poubelle' }),
    verre: objet('san', 'Conteneur à verre', [1.5, 1.5, 1.7]),
    benne: objet('san', 'Benne à déchets', [6, 2.4, 2]),
    cendrier: objet('san', 'Cendrier de sol', [0.3, 0.3, 1]),
    graisses: objet('san', 'Bac à graisses et eaux usées', [1, 1, 1]),

    // Scène, son, lumière et vidéo
    scene: objet('sce', 'Scène couverte', [10, 8, 7]),
    podium: objet('sce', 'Podium', [6, 4, 1]),
    praticable: objet('sce', 'Praticable d’estrade', [2, 1, 0.6]),
    remscene: objet('sce', 'Remorque scène', [8, 6, 6]),
    escalier: objet('sce', 'Escalier de scène', [1, 1.5, 1], { m: 'garde-corps' }),
    tribune: objet('sce', 'Tribune ou gradins', [10, 5, 3]),
    regie: objet('sce', 'Régie', [3, 3, 3]),
    son: objet('sce', 'Tour de son', [2, 2, 5]),
    delay: objet('sce', 'Tour relais de son', [2.5, 2.5, 7], { m: 'delay' }),
    enceinte: objet('sce', 'Enceinte sur pied', [0.8, 0.8, 2]),
    sono: objet('sce', 'Kit de sonorisation', [1.2, 1.2, 1.8]),
    ecran: objet('sce', 'Écran géant', [5, 1.5, 5], { m: 'vidéo led' }),
    arche: objet('sce', 'Pont en structure alu', [8, 0.6, 5], { m: 'arche truss' }),
    totem: objet('sce', 'Totem en structure alu', [0.8, 0.8, 4], { m: 'truss' }),
    mat: objet('sce', 'Mât d’éclairage', [1.5, 1.5, 7]),
    tourlum: objet('sce', 'Tour d’éclairage autonome', [2.5, 1.5, 8]),
    projecteur: objet('sce', 'Projecteur sur pied', [0.5, 0.5, 2]),
    guirlande: trace('sce', 'Guirlande guinguette', 8, 4, 0.2, { sol: 1, hs: 1, met: 1, m: 'lumière ampoule' }),
    loge: objet('sce', 'Loge ou bungalow', [6, 2.5, 2.7], { m: 'algeco' }),
    platcam: objet('sce', 'Plateforme caméra', [2, 2, 1]),

    // Tentes, stands et restauration
    t3: objet('acc', 'Tente 3 × 3 m', [3, 3, 3], { m: 'barnum' }),
    t36: objet('acc', 'Tente pliante 3 × 6 m', [6, 3, 3], { m: 'barnum' }),
    t5: objet('acc', 'Tente 5 × 5 m', [5, 5, 3.6], { m: 'barnum' }),
    t510: objet('acc', 'Barnum 5 × 10 m', [10, 5, 3.5], { m: 'tente' }),
    structure: objet('acc', 'Structure 10 × 10 m et plus', [10, 10, 5], { m: 'tente chapiteau' }),
    chapiteau: objet('acc', 'Chapiteau', [20, 20, 8], { m: 'cirque tente' }),
    lest: objet('acc', 'Lest de tente', [0.4, 0.4, 0.4], { m: 'poids' }),
    buv: objet('acc', 'Buvette', [4, 3, 3]),
    food: objet('acc', 'Camion restauration', [6, 2.4, 3], { m: 'food truck friterie' }),
    cabane6: objet('acc', 'Cabine en bois 6 × 2,5 m', [6, 2.5, 2.9], { m: 'chalet cabane stand marché exposant' }),
    cabane3: objet('acc', 'Cabine en bois 3 × 3 m', [3, 3, 3], { m: 'chalet cabane stand marché exposant' }),
    chalet: objet('acc', 'Chalet de Noël', [3, 2.2, 2.8], { m: 'marché' }),
    etal: objet('acc', 'Étal de marché', [3, 2, 2.5], { m: 'stand parapluie' }),
    triporteur: objet('acc', 'Triporteur de restauration', [3, 2, 2.5], { m: 'remorque glace café' }),
    frigo: objet('acc', 'Remorque frigorifique', [4, 2, 2.5]),
    cuisson: objet('acc', 'Zone de cuisson', [3, 2, 1.2], { per: 2, m: 'barbecue friteuse' }),
    gaz: objet('acc', 'Bouteilles de gaz', [1, 0.6, 1.5], { per: 2, m: 'propane' }),
    caisse: objet('acc', 'Caisse ou billetterie', [2, 2, 2.5]),
    fontaine: objet('acc', 'Fontaine à eau', [0.6, 0.6, 1.3]),

    // Mobilier et confort
    table: objet('mob', 'Table', [1.8, 0.8, 0.75]),
    chaise: objet('mob', 'Chaise', [0.5, 0.5, 0.9]),
    brasserie: objet('mob', 'Table brasserie et deux bancs', [2.2, 1.6, 0.8]),
    mange: objet('mob', 'Mange-debout', [0.8, 0.8, 1.1]),
    banquet: objet('mob', 'Table ronde et ses chaises', [3.2, 3.2, 0.8], { m: 'banquet' }),
    chaises: objet('mob', 'Bloc de chaises', [5, 4.5, 0.9], { m: 'rangées public assis' }),
    banc: objet('mob', 'Banc', [2, 0.5, 0.8]),
    transat: objet('mob', 'Transat', [1.2, 0.6, 0.9]),
    parasol: objet('mob', 'Parasol', [3, 3, 2.6]),
    expo: objet('mob', 'Grille d’exposition', [1.2, 0.3, 2]),
    pupitre: objet('mob', 'Pupitre', [0.6, 0.5, 1.2], { m: 'discours protocole' }),
    drapeaux: objet('mob', 'Porte-drapeaux', [1.2, 0.5, 2.6], { m: 'protocole' }),
    tapis: surface('mob', 'Tapis rouge ou moquette'),
    plancher: surface('mob', 'Plancher'),
    chauffage: objet('mob', 'Chauffage de terrasse', [0.6, 0.6, 2.2]),
    brume: objet('mob', 'Brumisateur', [4, 0.8, 2.6]),
    ombrage: objet('mob', 'Voile d’ombrage', [4, 4, 3]),
    vestiaire: objet('mob', 'Vestiaire ou consigne', [5, 3, 3]),

    // Signalétique et circulation
    direction: objet('sig', 'Panneau directionnel', [0.8, 0.3, 2]),
    totemi: objet('sig', 'Totem d’information', [0.8, 0.3, 2]),
    vaninfo: objet('sig', 'Van point d’information', [5.4, 2, 2.6], { m: 'fourgon camionnette accueil renseignements infos tourisme' }),
    planor: objet('sig', 'Plan d’orientation', [1.5, 0.3, 2]),
    oriflamme: objet('sig', 'Oriflamme', [0.8, 0.8, 3.5]),
    kakemono: objet('sig', 'Kakémono', [0.85, 0.4, 2]),
    barree: objet('sig', 'Panneau route barrée', [0.9, 0.5, 1.8]),
    deviation: objet('sig', 'Panneau déviation', [0.9, 0.5, 1.8]),
    sensinterdit: objet('sig', 'Panneau sens interdit', [0.9, 0.5, 1.8]),
    statinterdit: objet('sig', 'Panneau stationnement interdit', [0.5, 0.5, 1.5]),
    feu: objet('sig', 'Feu clignotant ou balise', [0.3, 0.3, 1.2]),
    parking: surface('sig', 'Parking public', { m: 'stationnement voitures' }),
    velos: objet('sig', 'Arceaux à vélos', [2, 0.8, 0.8], { m: 'parking' }),
    navette: objet('sig', 'Arrêt de navette avec bus', [12, 2.5, 3.2], { veh: 1, m: 'taxi' }),
    sens: trace('sig', 'Sens de circulation du public', 4, 0.03, 0.8, { sol: 1, hors: 1, m: 'flèche' }),
    livraison: surface('sig', 'Zone de livraison', { m: 'déchargement' }),
    poidslourd: objet('sig', 'Poids lourd', [12, 2.5, 4], { veh: 1, m: 'camion' }),
    fourgon: objet('sig', 'Fourgon', [6, 2, 2.6], { veh: 1, m: 'camionnette utilitaire' }),
    voiture: objet('sig', 'Voiture', [4.4, 1.8, 1.5], { veh: 1 }),
    chariot: objet('sig', 'Chariot élévateur', [3.4, 1.3, 2.3], { veh: 1, m: 'fenwick' }),
    nacelle: objet('sig', 'Nacelle élévatrice', [6, 2.3, 9], { veh: 1 }),

    // Animation, sport, carnaval et plage
    char: objet('ani', 'Char de carnaval', [8, 2.5, 4.5], { veh: 1 }),
    geant: objet('ani', 'Géant', [2, 2, 6], { m: 'reuze carnaval' }),
    bande: surface('ani', 'Bande de carnavaleux ou fanfare', { sol: 0 }),
    manege: objet('ani', 'Manège enfant', [8, 8, 5], { m: 'carrousel' }),
    attraction: objet('ani', 'Attraction foraine', [15, 12, 10], { m: 'fête foraine manège' }),
    roue: objet('ani', 'Grande roue', [22, 10, 25], { m: 'fête foraine' }),
    gonflable: objet('ani', 'Structure gonflable', [6, 5, 4], { m: 'château toboggan' }),
    sapin: objet('ani', 'Sapin de Noël', [4, 4, 10]),
    traineau: objet('ani', 'Traîneau de Noël', [4, 1.5, 1.8]),
    patinoire: objet('ani', 'Patinoire', [20, 10, 1.2]),
    depart: objet('ani', 'Arche de départ ou d’arrivée', [6, 1, 4], { m: 'course' }),
    ravito: objet('ani', 'Ravitaillement de course', [6, 3, 3]),
    chrono: objet('ani', 'Tapis de chronométrage', [4, 0.5, 0.03], { sol: 1, m: 'course' }),
    kilometre: objet('ani', 'Borne kilométrique', [0.7, 0.4, 1.8], { m: 'course' }),
    vainqueurs: objet('ani', 'Podium des vainqueurs', [2.4, 0.8, 0.8]),
    volley: objet('ani', 'Terrain de volley', [16, 8, 2.4], { m: 'plage beach' }),
    foot: objet('ani', 'Terrain de foot mobile', [20, 12, 2], { m: 'street soccer' }),
    petanque: objet('ani', 'Terrain de pétanque', [15, 4, 0.2], { m: 'boules' }),
    drones: surface('ani', 'Zone de drones', { m: 'périmètre' }),
    plageposte: objet('ani', 'Poste de secours de plage', [5, 3, 4], { m: 'baignade mns' }),

    // Bateaux et plan d'eau
    canot: objet('bat', 'Barque ou canot', [4.5, 1.7, 0.7], { eau: 1 }),
    semirigide: objet('bat', 'Bateau de sécurité semi-rigide', [5, 2, 2], { eau: 1, m: 'zodiac' }),
    vedette: objet('bat', 'Vedette de plaisance', [10, 3.4, 4], { eau: 1, m: 'yacht' }),
    voilier: objet('bat', 'Voilier, voiles hissées', [12, 3.9, 17], { eau: 1 }),
    voilierf: objet('bat', 'Voilier au ponton', [12, 3.9, 17], { eau: 1 }),
    gvoilier: objet('bat', 'Grand voilier, voiles dehors', [90, 12.5, 48], { eau: 1, m: 'trois-mâts vieux gréement' }),
    gvoilierf: objet('bat', 'Grand voilier à quai', [90, 12.5, 48], { eau: 1, m: 'trois-mâts vieux gréement duchesse anne' }),
    chalutier: objet('bat', 'Bateau de pêche', [22, 7, 13], { eau: 1, m: 'chalutier' }),
    sauvetage: objet('bat', 'Canot de sauvetage', [17, 5.5, 8], { eau: 1, m: 'snsm' }),
    remorqueur: objet('bat', 'Remorqueur', [30, 11, 17], { eau: 1, m: 'port' }),
    peniche: objet('bat', 'Péniche', [38.5, 5.05, 3.5], { eau: 1, m: 'freycinet canal' }),
    cargo: objet('bat', 'Navire de commerce', [140, 22, 32], { eau: 1, m: 'cargo porte-conteneurs' }),
    militaire: objet('bat', 'Navire militaire', [110, 14, 30], { eau: 1, m: 'patrouilleur frégate marine' }),
    ferry: objet('bat', 'Ferry', [185, 28, 38], { eau: 1, m: 'transmanche car' }),
    paquebot: objet('bat', 'Paquebot', [300, 37, 60], { eau: 1, m: 'croisière' }),
    ponton: trace('bat', 'Ponton flottant', 5, 0.5, 2.5, { lw: 1, eau: 1 }),
    bouee: objet('bat', 'Bouée', [0.9, 0.9, 1.3], { eau: 1 }),
    ligneeau: trace('bat', 'Ligne de bouées', 5, 0.3, 0.3, { eau: 1, met: 1, m: 'ligne eau baignade' }),

    // Tracés et zones
    zone: { c: 'tra', n: 'Zone public (jauge)', k: 'z' },
    public: objet('tra', 'Public clairsemé', [8, 6, 1.8], { sol: 1, hors: 1, m: 'foule visiteurs personnes gens spectateurs groupe' }),
    cortege: { c: 'tra', n: 'Cortège ou parcours', k: 'l', w: 5 },
    mes: { c: 'tra', n: 'Mesure', k: 'l', w: 0 },
    pas: { c: 'tra', n: 'Passage sous immeuble', k: 'l', w: 4 },
  });

  const fr = (n, d = 0) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
  /** Précision affichée sous les réglages d'un élément. aire : surface en m². Renvoie '' s'il n'y a rien à dire. */
  const note = (i, { aire = 0 } = {}) => {
    switch (i.t) {
      case 'rampe': {
        const p = (i.h / i.w) * 100;
        return `Pente de ${fr(p, 1)} %. ${p <= 5 ? 'Convient à un fauteuil.' : p <= 8 ? 'Au-dessus de 5 % : admis sur 2 m au plus.' : p <= 10 ? 'Au-dessus de 8 % : admis sur 0,50 m au plus.' : 'Trop raide pour un fauteuil : allongez la rampe.'}`;
      }
      case 'rampeu': {
        const p = (i.h / Math.max(0.1, 2 * (i.w - 1.4))) * 100;
        return `Pente de ${fr(p, 1)} % sur deux volées. ${p <= 5 ? 'Convient à un fauteuil.' : 'Allongez la rampe pour descendre à 5 %.'}`;
      }
      case 'issue': return `Largeur de ${fr(i.w, 2)} m, soit ${Math.max(1, i.w < 1.4 ? 1 : Math.floor(i.w / 0.6 + 1e-6))} unité${i.w < 1.4 ? '' : 's'} de passage.`;
      case 'tribune': return `${fr(Math.max(1, Math.floor(i.d / 0.8)) * Math.floor(i.w / 0.5))} places assises au plus, à 0,50 m par personne.`;
      case 'chaises': return `${fr(Math.max(1, Math.floor(i.w / 0.5 + 1e-6)) * Math.max(1, Math.floor(i.d / 0.9 + 1e-6)))} chaises, soit ${Math.max(1, Math.floor(i.d / 0.9 + 1e-6))} rangées de ${Math.max(1, Math.floor(i.w / 0.5 + 1e-6))}.`;
      case 'wcrang': return `${Math.max(1, Math.round(i.w / 1.2))} cabines côte à côte.`;
      case 'bachecom': return 'Une bâche par panneau de 3,5 × 2 m, lisible des deux côtés. Pleine, elle prend le vent : prévoyez jambes de force et lest.';
      case 'wcbloc': return '14 WC dos à dos, sept de chaque côté : laissez les deux longueurs dégagées. À raccorder à l’eau, à l’évacuation et à l’électricité. Il ne compte pas de cabine PMR : ajoutez un WC autonome PMR à côté.';
      case 'vaninfo': return 'Le comptoir et l’auvent s’ouvrent sur un seul côté, à placer face au public.';
      case 'velos': return `${Math.max(1, Math.round(i.w / 1)) * 2} vélos.`;
      case 'parking': return `Environ ${fr(Math.floor(aire / 25))} voitures, à 25 m² par place, allées comprises.`;
      case 'cableair': return 'La hauteur saisie est celle des points d’accroche. Le câble descend un peu entre deux.';
      case 'pyro': case 'drones': return 'Le périmètre de sécurité est celui fixé par l’artificier ou le télépilote.';
      default: return '';
    }
  };
  /**
   * Place des personnes d'un « Public clairsemé » : [x, y, orientation], en mètres depuis le centre. Le plan et la 3D lisent la même liste.
   * Près d'une personne sur deux rejoint quelqu'un ; les autres se tiennent à l'écart.
   */
  const semis = (i, max = 900) => {
    let g = (1 + (i.id || 1) * 48271) % 2147483647;
    const h = () => (g = (g * 16807) % 2147483647) / 2147483647, n = Math.min(max, Math.round(i.w * i.d * (i.dens || 0.3))), l = [], W = Math.max(0.1, i.w - 0.6), H = Math.max(0.1, i.d - 0.6), loin = (x, y) => l.reduce((m, p) => Math.min(m, Math.hypot(p[0] - x, p[1] - y)), 1e9);
    while (l.length < n) {
      const p = l.length > 1 && h() < 0.45 ? l[Math.floor(h() * l.length)] : null;
      if (p) { const a = h() * 6.283, x = p[0] + Math.cos(a) * 0.75, y = p[1] + Math.sin(a) * 0.75; if (Math.abs(x) < W / 2 && Math.abs(y) < H / 2 && loin(x, y) > 0.6) { l.push([x, y, Math.atan2(p[0] - x, p[1] - y) + (h() - 0.5)]); continue; } }
      let m = null, d = -1;
      for (let k = 0; k < 6; k++) { const x = (h() - 0.5) * W, y = (h() - 0.5) * H, e = loin(x, y); if (e > d) { d = e; m = [x, y]; } }
      l.push([...m, h() * 6.283]);
    }
    return l;
  };
  /** Bâche de com : couleur du fond et couleur du texte, noir ou blanc selon le fond quand elle n'est pas choisie. */
  const teintes = (i) => { const f = i.cb || '#0b3d6b', [r, v, b] = [1, 3, 5].map((k) => parseInt(f.slice(k, k + 2), 16)); return [f, i.ct || (r * 0.3 + v * 0.59 + b * 0.11 > 150 ? '#14202a' : '#ffffff')]; };
  return { FAMILLES, types, note, semis, teintes };
})();
