/**
 * Every string shown to the user, in French. This is the only file that contains French.
 * A string added here must be added to `en.ts` too: the type check fails until then.
 */
export const fr = {
  app: {
    title: 'IGC 3D',
  },
  failure: {
    reload: 'Recharger',
    noWebGl: {
      title: 'La 3D n’est pas disponible',
      help: 'Ce navigateur ne peut pas afficher la carte en 3D. Activez l’accélération matérielle dans ses réglages, mettez-le à jour, ou essayez un autre navigateur ou appareil.',
    },
    oldBrowser: {
      title: 'Navigateur trop ancien',
      help: 'Mettez à jour votre navigateur, ou essayez-en un autre.',
    },
    notLoaded: {
      title: 'Chargement impossible',
      help: 'Vérifiez votre connexion, puis rechargez la page.',
    },
    crashed: {
      title: 'Une erreur est survenue',
      help: 'Rechargez la page. Si cela recommence, mettez à jour votre navigateur.',
    },
    notStarted: {
      title: 'La page n’a pas pu démarrer',
      help: 'Rechargez la page. Si cela recommence, mettez à jour votre navigateur ou essayez-en un autre.',
    },
  },
  loader: {
    text: 'Chargement en cours',
  },
  fileDrop: {
    prompt: 'Déposez votre fichier IGC ici',
    button: 'Choisir un fichier',
    example: 'Voir un vol de démo',
  },
  share: {
    title: 'Partager ce vol',
    publicTitle: 'Lien public',
    public: 'Toute personne qui a le lien peut revoir ce vol, même si quelqu’un d’autre le lui a transmis.',
    storageTitle: 'Gardé {days} jours',
    storage:
      'Le vol est chiffré avant l’envoi : l’hébergeur du site ne peut pas le lire. Le lien ne peut pas être ' +
      'annulé avant la fin de ce délai.',
    detailsTitle: 'Ce qui est envoyé',
    details:
      'La trace, sa date et ses heures, et l’équipement que vous voyez, avec ses couleurs. Les noms inscrits ' +
      'dans le fichier (pilote, voile, site, instrument) ne le sont pas.',
    create: 'Créer le lien',
    creating: 'Création…',
    link: 'Lien du vol',
    copy: 'Copier',
    copied: 'Lien copié',
    send: 'Envoyer',
    failed: 'Le lien n’a pas été créé',
    retry: 'Réessayer',
    quota: 'Partages restants',
    quotaWindow: 'Chaque partage utilisé vous est rendu 24 heures après sa création.',
    quotaNext: 'Un partage se libère le {date} à {time}.',
  },
  controls: {
    share: 'Partager ce vol',
    exampleFlight: 'Vol de démo',
    sharedFlight: 'Vol partagé',
    shareExample: 'Le vol de démo ne peut pas être partagé',
    shareShared: 'Un vol partagé ne peut pas être partagé à nouveau',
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
    otherFile: 'Charger un fichier',
  },
  consent: {
    label: 'Mesure d’audience',
    question:
      'Acceptez-vous que les visites du site soient comptées et sa rapidité mesurée, sans cookie ? Vous ' +
      'pouvez changer d’avis à tout moment dans «\u00a0À propos\u00a0».',
    refuse: 'Refuser',
    accept: 'Accepter',
    more: 'En savoir plus',
  },
  privacyNotice: {
    title: 'Données personnelles',
    controller: 'Responsable',
    hosting: 'Hébergement',
    hostingText:
      'Cloudflare héberge le site. Pour le servir et le protéger, il traite votre adresse IP, votre ' +
      'navigateur et les fichiers demandés, pendant la durée que fixe sa politique de confidentialité. Base ' +
      'légale : l’intérêt légitime à faire fonctionner le site.',
    sharing: 'Liens de partage',
    sharingText:
      'Si vous créez un lien, le vol chiffré est gardé {days} jours chez Cloudflare, pour fournir le ' +
      'partage que vous demandez. Une empreinte de votre adresse IP et l’heure de vos partages sont gardées ' +
      '24 heures après le dernier, pour limiter les abus (intérêt légitime).',
    audience: 'Mesure d’audience',
    audienceText:
      'Pour compter les visites et mesurer la rapidité du site, seulement avec votre consentement. ' +
      'Destinataire : Cloudflare. Selon Cloudflare, les mesures sont gardées en détail 7 jours, puis réduites ' +
      'à environ 10 %, et consultables 6 mois.',
    maps: 'Cartes et météo',
    mapsText:
      'Mapterhorn, l’IGN, OpenFreeMap, Open-Meteo et data.gouv.fr reçoivent votre adresse IP quand le site ' +
      'leur demande les images, le relief, les noms et la météo des lieux regardés. Base légale : l’intérêt ' +
      'légitime à afficher le vol.',
    messages: 'Vos messages',
    messagesText:
      'Si vous écrivez à cette adresse, votre adresse et votre message servent à vous répondre et à traiter ' +
      'votre demande (intérêt légitime), et sont gardés le temps de le faire. La messagerie est fournie par ' +
      'Proton, en Suisse, pays que la Commission européenne reconnaît comme protégeant bien les données.',
    donations: 'Dons',
    donationsText:
      'Rien n’est chargé depuis Buy Me a Coffee tant que vous ne suivez pas le lien. Si vous faites un don, ' +
      'ce service traite vos données selon sa propre politique, et je reçois ce qu’il me transmet, pour ' +
      'suivre le don (intérêt légitime).',
    transfers: 'Hors de l’Union européenne',
    transfersText:
      'Cloudflare est une entreprise américaine. Elle déclare adhérer au cadre de protection des données ' +
      'UE-États-Unis (Data Privacy Framework), et recourir aux clauses contractuelles types de la Commission ' +
      'européenne si cette adhésion n’était plus valable.',
    cloudflarePolicy: 'Politique de Cloudflare',
    rights: 'Vos droits',
    rightsText:
      'Accès, rectification, effacement, limitation, opposition, portabilité et retrait du consentement : ' +
      'écrivez à l’adresse ci-dessus. Pour un vol partagé, envoyez les 16 caractères qui suivent ' +
      '«\u00a0#vol=\u00a0» dans son lien, sans la suite.',
    complaint: 'Réclamation',
    complaintText: 'Vous pouvez aussi saisir l’autorité française de protection des données.',
    cnil: 'Déposer une plainte à la CNIL',
  },
  donation: {
    title: 'Wow, déjà votre {count}ᵉ vol\u00a0!',
    enjoying: 'On dirait que vous appréciez l’app, et ça fait vraiment plaisir.',
    support: 'Envie de soutenir mon travail\u00a0? Offrez-moi un petit café.',
    dismiss: 'Pas cette fois',
  },
  onboarding: {
    label: 'Présentation de l’application',
    skip: 'Passer',
    previous: 'Précédent',
    next: 'Suivant',
    start: 'Commencer',
    progress: 'Étape {step} sur {count}',
    steps: {
      welcome: {
        title: 'Bienvenue dans IGC 3D',
        text: 'Revivez vos vols de parapente en 3D. Voici les principales fonctions, en quelques étapes.',
      },
      replay: {
        title: 'Lecture du vol',
        text: 'Lisez le vol de 1× à 120×. Le profil d’altitude, coloré selon la montée, permet de changer de moment.',
      },
      camera: {
        title: 'Trois vues',
        text: 'Suivez le parapente, voyez par les yeux du pilote ou placez la caméra librement. Tournez et zoomez avec les doigts ou la souris.',
      },
      map: {
        title: 'Informations et carte',
        text: 'Affichez les infos du vol, la trace, les noms des sommets et des décollages, et les nuages.',
      },
      share: {
        title: 'Partagez un vol',
        text: 'Créez un lien et envoyez-le : toute personne qui l’a peut revoir le vol pendant {days} jours.',
      },
      more: {
        title: 'Personnalisez et filmez',
        text: 'Chargez un autre vol, choisissez votre voile dans les paramètres, ou filmez le vol. La page « À propos » explique les contrôles.',
      },
      install: {
        title: 'Installez l’application',
        android: 'IGC 3D s’installe comme une application (PWA) : ouvrez le menu du navigateur, puis « Installer » ou « Ajouter à l’écran d’accueil ».',
        ios: 'IGC 3D s’installe comme une application (PWA) : touchez Partager, puis « Sur l’écran d’accueil ».',
      },
    },
  },
  video: {
    question: 'Que montrer dans la vidéo ?',
    preview: 'Aperçu de la vidéo',
    statistics: 'Statistiques',
    profile: 'Profil d’altitude',
    time: 'Heure',
    format: 'Format',
    formats: {
      screen: 'Défaut',
      square: 'Carré',
      classic: '4:3',
      portrait: '3:4',
      wide: '16:9',
      tall: '9:16',
    },
    stopHint: 'Pour terminer l’enregistrement, cliquez sur le carré rouge.',
    start: 'Démarrer',
    saved: { title: 'Vidéo enregistrée', text: 'Vous la trouverez dans vos téléchargements.' },
    tutorial: {
      title: 'Avant d’enregistrer',
      recorded:
        'La vidéo enregistre ce que montre l’écran : tout ce que vous y faites pendant l’enregistrement ' +
        'se voit dans le fichier exporté. Les boutons, eux, n’apparaissent pas.',
      moves: 'Vous pouvez donc déplacer la caméra, zoomer, dézoomer ou changer de vue.',
      hide: 'Ne plus afficher',
    },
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
    sections: {
      look: 'Affichage',
      ends: 'Début et fin du vol',
      smoothing: 'Lissage de la trace',
      spikes: 'Sauts du GPS',
      altitude: 'Altitude',
      flyingSites: 'Sites de vol libre',
      landmarks: 'Repères',
      clouds: 'Nuages',
      sun: 'Soleil',
      paraglider: 'Parapente',
      app: 'Application',
    },
    modelSize: 'Taille du parapente',
    modelSizeHelp: 'En vue du pilote, il reste à sa taille réelle.',
    lean: 'Mouvements naturels',
    leanHelp:
      'Calcule le roulis dans les virages, et le tangage quand la vitesse verticale change.',
    title: 'Paramètres',
    language: 'Langue',
    gear: 'Équipement',
    wing: 'Voile',
    wingColorway: 'Coloris de la voile',
    wingSearch: 'Chercher une voile',
    clearSearch: 'Effacer la recherche',
    wingCategory: 'Catégorie',
    noBrand: 'Aucune marque ne correspond.',
    clearBrand: 'Voir toutes les marques',
    wingBrand: 'Marque',
    allCategories: 'Toutes',
    allBrands: 'Toutes les marques',
    wingCount: '{count} voiles',
    oneWing: '1 voile',
    noWing: 'Aucune voile ne correspond.',
    showInList: 'Voir dans la liste',
    part: 'Partie à modifier',
    parts: { wing: 'Voile', harness: 'Sellette', helmet: 'Casque', outfit: 'Tenue' },
    preview: 'Aperçu 3D du pilote et de sa voile',
    recenterPreview: 'Recentrer l’aperçu',
    parakites: 'Parakites',
    noClass: 'Sans classe',
    noClassDetail: 'Sans classe EN',
    harness: 'Sellette',
    scrollLeft: 'Voir les choix précédents',
    scrollRight: 'Voir les choix suivants',
    harnessColorway: 'Coloris de la sellette',
    harnessKinds: { pod: 'Cocons', seated: 'Assises' },
    helmet: 'Casque',
    helmets: { jet: 'Jet', 'full-face': 'Intégral', 'half-jet': 'Demi-jet à visière', competition: 'Compétition' },
    helmetColor: 'Couleur du casque',
    helmetFinish: 'Finition du casque',
    helmetFinishes: { glossy: 'Brillant', matte: 'Mat' },
    jacketColor: 'Couleur de la veste',
    sleeves: 'Manches de la veste',
    sleevesCuts: { long: 'Longues', short: 'Courtes' },
    hasGloves: 'Gants',
    legs: 'Bas',
    legsCuts: { long: 'Pantalon', short: 'Short' },
    glovesColor: 'Couleur des gants',
    trousersColor: 'Couleur du pantalon',
    bootsColor: 'Couleur des chaussures',
    hasGaiter: 'Tour de cou',
    gaiterColor: 'Couleur du tour de cou',
    skinColor: 'Couleur de la peau',
    skinTone: 'Teinte {number} sur {count}',
    podHidesLegs: 'Le cocon cache les jambes et les chaussures.',
    colorMap: '{label}, saturation et luminosité',
    hue: 'Teinte',
    colorCode: 'Code couleur',
    photo: 'Prendre la couleur d’une photo',
    photoPreview: 'Couleur choisie : {color}',
    photoHint: 'Touchez la photo à l’endroit voulu, ou choisissez une des couleurs proposées.',
    photoUnreadable: 'Cette image est illisible. Essayez avec une photo JPEG ou PNG.',
    track: 'Trace',
    sky: 'Ciel',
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
    trackTransparency: 'Transparence de la trace',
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
    reset: 'Réinitialiser « {section} »',
    resetQuestion: 'Vos réglages de cet onglet seront perdus.',
    resetConfirm: 'Réinitialiser',
    transferTab: 'Transfert',
    transfer: 'Copie des réglages',
    transferHelp: 'Un fichier pour retrouver vos réglages sur un autre appareil.',
    export: 'Exporter',
    import: 'Importer',
    importTitle: 'Importer des réglages',
    importQuestion: 'Vos réglages actuels seront remplacés par ceux du fichier.',
    importDone: 'Réglages importés.',
    importError: 'Ce fichier ne contient pas de réglages. Choisissez un fichier exporté depuis IGC 3D.',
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
    metre: 'm',
    metrePerSecond: 'm/s',
    kilometre: 'km',
    kilometrePerHour: 'km/h',
    second: 's',
    minutes: '{minutes} min',
    hoursAndMinutes: '{hours} h {minutes} min',
  },
  about: {
    tabs: {
      app: 'Application',
      credits: 'Crédits',
      controls: 'Contrôles',
      version: 'Version',
    },
    guide: {
      profile: 'Profil d’altitude',
      device: 'Appareil',
      views: 'Vues de la caméra',
      computer: 'Ordinateur',
      mobile: 'Mobile',
      playButton: 'Le bouton de lecture, dans la barre des commandes.',
      turn: 'Tourner',
      zoom: 'Zoomer',
      move: 'Déplacer',
      tilt: 'Incliner',
      look: 'Tourner la tête',
      angle: 'Suivre le pilote',
      recenter: 'Recentrer',
      followText: 'La caméra reste autour du parapente et avance avec lui.',
      followTurnTouch: 'Glissez un doigt pour tourner autour du parapente.',
      followTurnMouse: 'Glissez avec le bouton gauche pour tourner autour du parapente.',
      zoomTouch: 'Pincez à deux doigts. Ou, avec un seul, touchez deux fois en gardant le doigt posé, puis glissez : vers le bas pour approcher.',
      followZoomMouse: 'La molette, ou glissez avec le bouton droit.',
      angleBoth: 'Le bouton « Garder le même angle par rapport au pilote » fait tourner la caméra avec lui.',
      pilotText: 'Vous voyez par les yeux du pilote. La caméra ne se déplace pas : vous tournez la tête et vous zoomez.',
      lookTouch: 'Glissez un doigt : le paysage reste sous votre doigt.',
      lookMouse: 'Glissez avec la souris.',
      pilotZoomMouse: 'La molette.',
      freeText: 'La caméra reste où vous la mettez, pendant que le parapente continue son vol.',
      moveTouch: 'Glissez un doigt : le sol suit votre doigt. Sur le ciel, il tourne le regard.',
      moveMouse: 'Glissez avec Ctrl, Cmd ou Maj enfoncée, ou avec le bouton de la molette.',
      freeTurnTouch: 'Faites tourner deux doigts l’un autour de l’autre.',
      freeTurnMouse: 'Glissez de côté avec le bouton gauche pour tourner autour du point du sol saisi.',
      tiltTouch: 'Glissez deux doigts ensemble vers le haut ou le bas.',
      tiltMouse: 'Glissez vers le haut ou le bas avec le bouton gauche.',
      freeZoomTouch: 'Pincez à deux doigts pour viser le point entre eux. Ou touchez deux fois puis glissez, pour viser le milieu de l’écran.',
      freeZoomMouse: 'La molette, ou glissez avec le bouton droit : le zoom vise le point sous la souris.',
      recenterBoth: 'Le bouton « Recentrer sur le parapente » ramène la caméra vers lui, avec le même angle.',
      seek: 'Changer de moment',
      seekTouch: 'Touchez ou faites glisser le profil.',
      seekMouse: 'Cliquez ou glissez sur le profil.',
      profileZoomTouch: 'Pincez à deux doigts.',
      profileZoomMouse: 'La molette.',
      scroll: 'Faire défiler',
      scrollTouch: 'Glissez deux doigts.',
      scrollMouse: 'Maj et la molette, ou un glissement de côté sur le pavé tactile.',
      wholeFlight: 'Revoir tout le vol',
      doubleTap: 'Touchez deux fois le profil.',
      doubleClick: 'Double-cliquez sur le profil.',
      screen: 'Lecture et plein écran',
      play: 'Lire ou mettre en pause',
      playKey: 'La barre d’espace.',
      leaveFullscreen: 'Quitter le plein écran',
      leaveTouch: 'Touchez deux fois la carte.',
      leaveMouse: 'Double-cliquez sur la carte, ou appuyez sur Échap.',
    },
    flyingSites: 'Décollages et atterrissages',
    title: 'À propos',
    replayIntroduction: 'Revoir la présentation',
    purpose:
      'IGC 3D rejoue un vol de parapente dans son paysage, à partir de la trace GPS d’un fichier IGC.',
    contact: 'Me contacter',
    contactText: 'Un problème à signaler ou une nouveauté à proposer\u00a0? Écrivez-moi\u00a0:',
    donate: 'Soutenir le projet',
    donateText:
      'IGC 3D est gratuit. Si le site vous plaît, vous pouvez m’offrir un café sur Buy Me a Coffee.',
    donateButton: 'Offrir un café',
    data: 'Vos données',
    privacyPromise:
      'Votre fichier reste sur votre appareil, sauf si vous créez un lien pour le partager. Une empreinte de ' +
      'votre adresse IP est alors gardée 24 heures, pour limiter les abus.',
    noAccount:
      'Pas de compte ni de cookie. Vos réglages, vos choix et les fichiers du mode hors ligne sont gardés sur ' +
      'votre appareil, car le site en a besoin pour fonctionner.',
    audienceTitle: 'Mesure d’audience',
    audienceText:
      'Si vous l’acceptez, un script de Cloudflare (Web Analytics), une entreprise américaine, lui envoie ' +
      'l’adresse de la page et celle d’où vous venez (sans ce qui suit «\u00a0?\u00a0» ou «\u00a0#\u00a0», comme ' +
      'la clé d’un lien de partage), la version de votre navigateur et de votre système, et les temps de ' +
      'chargement. Cloudflare reçoit aussi votre adresse IP, dont il déduit le pays. Cela sert à savoir si le ' +
      'site est visité et s’il est rapide. Aucun cookie ni identifiant n’est gardé sur votre appareil. Sans ' +
      'votre accord, le script n’est pas chargé. Votre choix est gardé 6 mois.',
    audienceSwitch: 'Autoriser la mesure d’audience',
    audienceReload: 'La mesure s’arrêtera au prochain chargement de la page.',
    servicesSee: 'Les services qui répondent voient votre adresse IP, comme avec tout site.',
    privacy:
      'Le site demande seulement les images et les noms ' +
      'des endroits que vous regardez.',
    privacyWithWeather:
      'Le site demande seulement les images et les noms ' +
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
    author: 'Auteur',
    ownWork: 'Parapente et vol de démo',
    ownWorkNote: 'Créés pour ce site. Le vol de démo est inventé.',
    changes: {
      share:
        'Partage d’un vol par un lien.',
      replay:
        'Un vol de parapente rejoué sur le relief en 3D et les photos aériennes, à partir d’un fichier IGC, avec un vol de démo.',
      cameras:
        'Trois vues : « Suivre le parapente », « Vue du pilote » et « Caméra libre ».',
      profile:
        'Profil d’altitude coloré selon le taux de montée.',
      statistics:
        'Altitude, vitesses verticale et au sol à chaque instant, et les statistiques du vol.',
      places:
        'Noms des sommets, des cols, des lacs, des villes, et des décollages et atterrissages en France.',
      sky:
        'Le soleil et les nuages du jour du vol.',
      track:
        'Trace lissée et altitude corrigée, du décollage à l’atterrissage.',
      gear:
        'Choix de la voile, de la sellette, du casque, des vêtements et de leurs couleurs.',
      video:
        'Enregistrement du vol en vidéo MP4.',
      settings:
        'Réglages enregistrés sur l’appareil, à exporter et à importer. En français et en anglais.',
      install:
        'Installation du site comme une application (PWA).',
    },
    brandsTitle: 'Marques',
    brands:
      'Cette application n’est affiliée à aucune marque. Un modèle peut être retiré sur simple demande de ' +
      'sa marque.',
    contribute: 'Participer',
    contributeText:
      'Pour proposer une idée ou signaler un défaut, ouvrez une issue. ' +
      'Vous pouvez aussi envoyer une pull request.',
    repository: 'Voir le projet sur GitHub',
    projectLicence: 'Le code est libre.',
    licence: 'Licence :',
    openData: 'données publiques ouvertes',
  },
  common: {
    cancel: 'Annuler',
    select: 'Sélectionner',
    close: 'Fermer',
  },
  errors: {
    shareFailed: 'Vérifiez votre connexion, ou réessayez plus tard.',
    shareLimitSender:
      'Vous avez atteint la limite de {max} partages en 24 heures. Vous pourrez réessayer le {date} à {time}.',
    shareLimitSite:
      'Le site a atteint sa limite de {max} partages en 24 heures, tous utilisateurs confondus. Réessayez le {date} à {time}.',
    shareStorageFull:
      'Le stockage des vols partagés est plein. Réessayez le {date} à {time}.',
    shareQuota:
      'Le quota gratuit du jour est épuisé. Réessayez le {date} à {time}.',
    shareTooLarge: 'Ce fichier est trop gros pour être partagé.',
    shareExpired: 'Ce lien a expiré, ou n’existe pas.',
    shareNotLoaded: 'Le vol partagé n’a pas pu être chargé. Vérifiez votre connexion.',
    shareDamaged: 'Ce lien est incomplet. Demandez qu’on vous le renvoie en entier.',
    noGpsFixes: 'Aucun point GPS trouvé dans ce fichier.',
    notEnoughPoints: 'Le fichier contient moins de deux points exploitables.',
    exampleNotLoaded: 'Impossible de charger le vol de démo. Vérifiez votre connexion.',
    fileTooLarge: 'Fichier trop volumineux ({max} Mo au maximum).',
    mapLoadFailed: 'Impossible de charger la carte. Vérifiez votre connexion.',
    unexpected: 'Une erreur inattendue est survenue.',
  },
  warnings: {
    settingsNotSaved: 'Vos réglages ne peuvent pas être enregistrés dans ce navigateur. Ils seront perdus à la fermeture de la page.',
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
