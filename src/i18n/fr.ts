/** Every string shown to the user. This is the only file that contains French. */
export const fr = {
  app: {
    title: 'Vol 3D',
  },
  fileDrop: {
    prompt: 'Déposez votre fichier IGC ici',
    button: 'Choisir un fichier',
  },
  controls: {
    restart: 'Revenir au début',
    play: 'Lire',
    pause: 'Pause',
    seek: 'Position dans le vol',
    speed: 'Vitesse de lecture',
    speedOption: '{speed}×',
    releaseCamera: 'Libérer la caméra',
    followParaglider: 'Suivre le parapente',
    recordingMode: 'Mode enregistrement',
    settings: 'Réglages',
    otherFile: 'Autre fichier',
  },
  recording: {
    exitHint: 'Double-cliquez ou double-touchez l’écran pour quitter',
  },
  settings: {
    track: 'Tracé',
    trackModes: {
      flown: 'Parcouru',
      full: 'Entier',
      hidden: 'Masqué',
    },
    altitudeOffset: 'Décalage d’altitude (m)',
  },
  flightInfo: {
    pilot: 'Pilote',
    time: 'Heure',
    altitude: 'Altitude',
    verticalSpeed: 'Vario',
  },
  units: {
    metre: 'm',
    metrePerSecond: 'm/s',
  },
  common: {
    close: 'Fermer',
  },
  errors: {
    missingToken:
      'Jeton Cesium ion manquant : renseignez VITE_CESIUM_ION_TOKEN dans le fichier .env.',
    noGpsFixes: 'Aucun point GPS trouvé dans ce fichier.',
    notEnoughPoints: 'Le fichier contient moins de deux points exploitables.',
    fileTooLarge: 'Fichier trop volumineux ({max} Mo au maximum).',
    mapLoadFailed: 'Impossible de charger la carte. Vérifiez votre connexion.',
    unexpected: 'Une erreur inattendue est survenue.',
  },
  warnings: {
    missingDate: 'Date du vol absente du fichier.',
    pressureAltitudeUsed: 'Altitude GPS absente : altitude barométrique utilisée.',
    skippedLine: 'Une ligne illisible a été ignorée.',
    skippedLines: '{count} lignes illisibles ont été ignorées.',
    autoOffsetFailed:
      'Calage automatique de l’altitude impossible : réglez le décalage à la main.',
  },
} as const;
