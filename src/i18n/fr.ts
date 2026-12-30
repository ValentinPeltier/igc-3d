/**
 * Every string shown to the user, in French. This is the only file that contains French.
 * A string added here must be added to `en.ts` too: the type check fails until then.
 */
export const fr = {
  app: {
    title: 'IGC 3D',
  },
  fileDrop: {
    prompt: 'Déposez votre fichier IGC ici',
    button: 'Choisir un fichier',
    example: 'Voir un vol de démo',
  },
  controls: {
    recenter: 'Recentrer sur le parapente',
    restart: 'Revenir au début',
    play: 'Lire',
    pause: 'Pause',
    seek: 'Position dans le vol',
    speed: 'Vitesse de lecture',
    speedOption: '{speed}×',
    camera: 'Caméra',
    cameraModes: {
      follow: 'Suivre le parapente',
      pilot: 'Vue du pilote',
      free: 'Caméra libre',
    },
    track: 'Trace',
    trackModes: {
      flown: 'Trace parcourue',
      full: 'Trace entière',
      hidden: 'Trace masquée',
    },
    lockAngle: 'Garder le même angle par rapport au pilote',
    freeAngle: 'Ne plus garder le même angle par rapport au pilote',
    hideInfo: 'Masquer les informations du vol',
    showInfo: 'Afficher les informations du vol',
    hidePlaces: 'Masquer les noms des lieux',
    showPlaces: 'Afficher les noms des lieux',
    hideClouds: 'Masquer les nuages',
    showClouds: 'Afficher les nuages',
    fullscreen: 'Plein écran',
    recordVideo: 'Enregistrer une vidéo',
    stopVideo: 'Arrêter la vidéo',
    settings: 'Paramètres',
    about: 'À propos',
    otherFile: 'Autre fichier',
  },
  video: {
    question: 'Que montrer dans la vidéo ?',
    preview: 'Aperçu de la vidéo',
    statistics: 'Les statistiques',
    profile: 'La barre de relief',
    time: 'L’heure',
    start: 'Démarrer',
  },
  places: {
    takeoff: 'Déco',
    landing: 'Atterro',
    altitude: '{altitude} m',
  },
  fullscreen: {
    exitHint: 'Double-cliquez ou double-touchez l’écran pour quitter',
  },
  settings: {
    general: 'Général',
    places: 'Lieux',
    placeKinds: {
      showsTakeoffs: 'Décollages (France)',
      showsLandings: 'Atterrissages (France)',
      showsPeaks: 'Sommets',
      showsPasses: 'Cols',
      showsTowns: 'Villes et villages',
      showsLakes: 'Lacs',
    },
    showModel: 'Parapente en 3D',
    showModelHelp: 'Sinon, un point montre la position.',
    scaleModel: 'Agrandir de loin',
    scaleModelHelp: 'Le parapente reste visible quand la vue s’éloigne.',
    modelSize: 'Taille du parapente',
    modelSizeHelp: 'En vue du pilote, il reste à sa taille réelle.',
    lean: 'Mouvements naturels',
    leanHelp:
      'Calcule le roulis dans les virages, et le tangage quand la vitesse verticale change.',
    title: 'Paramètres',
    language: 'Langue',
    paraglider: 'Parapente',
    sailColor: 'Couleur de la voile',
    harnessColor: 'Couleur de la sellette',
    helmetColor: 'Couleur du casque',
    clothesColor: 'Couleur des vêtements',
    colorMap: '{label}, saturation et luminosité',
    hue: 'Teinte',
    colorCode: 'Code couleur',
    photo: 'Prendre la couleur d’une photo',
    photoPreview: 'Couleur choisie : {color}',
    photoHint: 'Touchez la photo à l’endroit voulu, ou choisissez une des couleurs proposées.',
    photoUnreadable: 'Cette image est illisible. Essayez avec une photo JPEG ou PNG.',
    track: 'Trace',
    sky: 'Ciel',
    showsClouds: 'Afficher les nuages',
    weather: 'Météo',
    clouds: 'Nuages',
    comingSoon: 'Bientôt disponible',
    weatherChoices: {
      real: 'Réelle',
      manual: 'Réglée',
    },
    cloudCover: 'Quantité de nuages',
    cloudCoverHelp: 'Avec la météo réglée.',
    flightTimeLight: 'Soleil à l’heure du vol',
    flightTimeLightHelp: 'Sinon, vous choisissez sa position.',
    sunPosition: 'Position du soleil',
    sunPositionHelp: 'Choisissez sa direction et sa hauteur. La zone colorée montre où il peut aller.',
    sunDirection: 'direction {azimuth}°, hauteur {height}°',
    horizon: 'Horizon',
    directions: { north: 'N', east: 'E', south: 'S', west: 'O' },
    altitudeOffset: 'Décalage d’altitude (m)',
    altitudeOffsetHelp: 'Pour ce vol seulement. Calé sur le terrain à l’ouverture du fichier.',
    pathSmoothing: 'Lissage de la trace',
    pathSmoothingHelp: 'Un lissage fort adoucit la trace, mais arrondit les virages serrés.',
    pathMaxShift: 'Écart maximal avec le GPS',
    pathMaxShiftHelp: 'Le lissage ne déplace jamais un point de plus que cette distance.',
    fixSpikes: 'Corriger les sauts d’altitude',
    fixSpikesHelp: 'Remplace les erreurs brèves du GPS par une ligne régulière.',
    spikeThreshold: 'Seuil de détection des sauts',
    spikeThresholdHelp:
      'Un changement d’altitude plus brusque que cette valeur est pris pour une erreur du GPS. À baisser ' +
      's’il reste des pics dans l’altitude, à augmenter si de vraies manœuvres disparaissent.',
    startAtTakeoff: 'Commencer la trace au décollage',
    startAtTakeoffHelp: 'Retire la préparation au sol avant le vol.',
    stopAtLanding: 'Arrêter la trace à l’atterrissage',
    stopAtLandingHelp: 'Retire la marche et l’attente au sol après le vol.',
    off: 'Aucun',
    reset: 'Réinitialiser « {section} »',
    resetQuestion: 'Vos réglages de cet onglet seront perdus.',
    resetConfirm: 'Réinitialiser',
  },
  flightInfo: {
    altitude: 'Altitude',
    verticalSpeed: 'Vario',
    groundSpeed: 'Vitesse',
  },
  stats: {
    title: 'Statistiques',
    altitude: 'Altitude',
    heightAboveGround: 'Hauteur sol',
    takeoff: 'Décollage',
    landing: 'Atterrissage',
    average: 'Moyenne',
    maximum: 'Maximum',
    maxAltitudeGain: 'Meilleur gain',
    groundSpeed: 'Vitesse sol',
    verticalSpeed: 'Vario',
    maxClimb: 'Montée max',
    maxSink: 'Descente max',
    flight: 'Vol',
    duration: 'Durée',
    distance: 'Distance',
    file: 'Fichier IGC',
    details: {
      pilot: 'Pilote',
      passenger: 'Passager',
      glider: 'Voile',
      gliderId: 'Immatriculation',
      competitionId: 'Numéro de compétition',
      competitionClass: 'Catégorie',
      club: 'Club',
      site: 'Site',
      instrument: 'Instrument',
      hardware: 'Matériel',
      firmware: 'Version du logiciel',
      gps: 'GPS',
      pressureSensor: 'Capteur de pression',
    },
  },
  units: {
    percent: '%',
    metre: 'm',
    metrePerSecond: 'm/s',
    kilometre: 'km',
    kilometrePerHour: 'km/h',
    second: 's',
    minutes: '{minutes} min',
    hoursAndMinutes: '{hours} h {minutes} min',
  },
  about: {
    flyingSites: 'Décollages et atterrissages',
    title: 'À propos',
    purpose:
      'IGC 3D rejoue un vol de parapente dans son paysage, à partir de la trace GPS d’un fichier IGC.',
    privacy:
      'Votre fichier reste sur votre appareil. Le site demande seulement les images et les noms ' +
      'des endroits que vous regardez.',
    privacyWithWeather:
      'Votre fichier reste sur votre appareil. Le site demande seulement les images et les noms ' +
      'des endroits que vous regardez, et la météo du jour du vol, à 10 km près.',
    countries: 'La carte selon le pays',
    scale: 'Le même carré de 30 m au sol, avec une voile de 10 m.',
    sharpTitle: 'France et Suisse',
    sharp:
      'Photos aériennes à 20 cm par pixel. En France : la métropole, la Corse, les Antilles, la ' +
      'Guyane, La Réunion et Mayotte.',
    blurryTitle: 'Partout ailleurs',
    blurry:
      'Images satellite à 10 m par pixel : nettes de loin, floues près du sol. C’est le cas en ' +
      'Italie, en Autriche et en Espagne, mais aussi en Nouvelle-Calédonie et en Polynésie.',
    terrainByCountry:
      'Le relief vient de relevés nationaux en France, en Suisse et dans une grande partie de ' +
      'l’Europe. Ailleurs, il a souvent un point tous les 30 m : les petites crêtes sont adoucies.',
    limits: 'Les limites',
    altitude: 'Altitude',
    altitudeLimit:
      'Le vol entier est monté ou descendu pour se poser sur le terrain. Le décollage ou ' +
      'l’atterrissage peut rester quelques mètres trop haut. Le décalage se règle dans les paramètres.',
    track: 'Trace',
    trackLimit:
      'Elle est lissée, et les sauts d’altitude du GPS sont corrigés. Ces corrections se règlent ' +
      'dans les paramètres.',
    speed: 'Vitesse',
    speedLimit: 'C’est la vitesse par rapport au sol. Le site ne connaît ni le vent, ni la vitesse air.',
    wing: 'Voile',
    wingLimit: 'Le fichier ne donne que des positions : l’orientation de la voile est déduite de la trace.',
    time: 'Heure',
    timeLimit: 'Elle suit le fuseau horaire de votre appareil, pas celui du lieu du vol.',
    landscape: 'Paysage',
    landscapeLimit:
      'Les photos et le relief ne datent pas du jour du vol. Les arbres et les bâtiments sont à plat.',
    places: 'Noms des lieux',
    placesLimit:
      'Il peut en manquer. L’altitude des villages est mesurée sur le relief et arrondie à 10 m.',
    light: 'Lumière',
    lightLimit:
      'Le soleil est à sa vraie place, mais les montagnes ne font pas d’ombre sur les vallées. Les ' +
      'photos gardent les ombres du jour où elles ont été prises.',
    weather: 'Nuages',
    weatherLimit:
      'Ils viennent d’un modèle météo. Ils ressemblent au ciel de ce jour-là, sans le reproduire. ' +
      'Ils ne cachent jamais le sol, même quand la caméra est plus haute qu’eux.',
    availability: 'Connexion',
    availabilityLimit:
      'La carte vient d’internet, par des services gratuits et sans garantie. Elle peut être lente ' +
      'ou manquer par moments.',
    credits: 'Crédits',
    terrain: 'Relief',
    terrainSources: 'Liste des relevés',
    photosOfFrance: 'Photos de la France',
    photosOfSwitzerland: 'Photos de la Suisse',
    worldImages: 'Images du reste du monde',
    worldImagesNote: 'Contient des données Copernicus Sentinel modifiées, diffusées par Mapterhorn.',
    weatherData: 'Météo',
    globe: 'Affichage en 3D',
    videoEncoding: 'Encodage des vidéos',
    imageDecoding: 'Lecture du relief',
    ownWork: 'Parapente et vol de démo',
    ownWorkNote: 'Créés pour ce site. Le vol de démo est inventé.',
    contribute: 'Participer',
    contributeText:
      'Le code du site est public. Proposez une idée ou signalez un défaut avec une issue, ou ' +
      'envoyez une pull request.',
    repository: 'Voir le projet sur GitHub',
    projectLicence: 'Le code est libre, y compris pour un usage commercial.',
    licence: 'Licence :',
    openData: 'données publiques ouvertes',
  },
  common: {
    cancel: 'Annuler',
    select: 'Sélectionner',
    close: 'Fermer',
  },
  errors: {
    noGpsFixes: 'Aucun point GPS trouvé dans ce fichier.',
    notEnoughPoints: 'Le fichier contient moins de deux points exploitables.',
    exampleNotLoaded: 'Impossible de charger le vol de démo. Vérifiez votre connexion.',
    fileTooLarge: 'Fichier trop volumineux ({max} Mo au maximum).',
    mapLoadFailed: 'Impossible de charger la carte. Vérifiez votre connexion.',
    unexpected: 'Une erreur inattendue est survenue.',
  },
  warnings: {
    videoFailed: 'La vidéo n’a pas pu être enregistrée. Vérifiez votre connexion et réessayez.',
    sitesNotLoaded: 'Décollages et atterrissages indisponibles pour le moment.',
    missingDate: 'Date du vol absente du fichier.',
    pressureAltitudeUsed: 'Altitude GPS absente : altitude barométrique utilisée.',
    skippedLine: 'Une ligne illisible a été ignorée.',
    skippedLines: '{count} lignes illisibles ont été ignorées.',
    autoOffsetFailed:
      'Calage automatique de l’altitude impossible : réglez le décalage à la main.',
    weatherNotLoaded: 'Météo du vol indisponible : le ciel est affiché sans nuages.',
    placesNotLoaded: 'Noms des lieux indisponibles pour le moment.',
  },
} as const;

type Texts<T> = { readonly [K in keyof T]: T[K] extends string ? string : Texts<T[K]> };

/** What each language must provide. */
export type Translation = Texts<typeof fr>;
