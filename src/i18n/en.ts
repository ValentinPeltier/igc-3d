import type { Translation } from './fr';

/** Every string shown to the user, in English. */
export const en: Translation = {
  app: {
    title: 'IGC 3D',
  },
  failure: {
    reload: 'Reload',
    noWebGl: {
      title: '3D is not available',
      help: 'This browser cannot draw the 3D map. Turn on hardware acceleration in its settings, update it, or try another browser or device.',
    },
    oldBrowser: {
      title: 'Browser too old',
      help: 'Update your browser, or try another one.',
    },
    notLoaded: {
      title: 'Loading failed',
      help: 'Check your connection, then reload the page.',
    },
    crashed: {
      title: 'Something went wrong',
      help: 'Reload the page. If it happens again, update your browser.',
    },
    notStarted: {
      title: 'The page could not start',
      help: 'Reload the page. If it happens again, update your browser or try another one.',
    },
  },
  loader: {
    text: 'Loading',
  },
  fileDrop: {
    prompt: 'Drop your IGC file here',
    button: 'Choose a file',
    example: 'Watch a demo flight',
  },
  share: {
    title: 'Share this flight',
    publicTitle: 'Public link',
    public: 'Anyone who has the link can replay this flight, even if someone else passed it on to them.',
    storageTitle: 'Kept {days} days',
    storage:
      'The flight is encrypted before sending: the host of the site cannot read it. The link cannot be ' +
      'cancelled before that time is over.',
    detailsTitle: 'What is sent',
    details:
      'The track, its date and times, and the gear you see, with its colors. The names written in the file ' +
      '(pilot, wing, site, instrument) are not.',
    create: 'Create the link',
    creating: 'Creating…',
    link: 'Link of the flight',
    copy: 'Copy',
    copied: 'Link copied',
    send: 'Send',
    failed: 'The link was not created',
    retry: 'Try again',
    quota: 'Shares left',
    quotaWindow: 'Each share you use is given back 24 hours after you create it.',
    quotaNext: 'One is freed on {date} at {time}.',
  },
  controls: {
    share: 'Share this flight',
    exampleFlight: 'Demo flight',
    sharedFlight: 'Shared flight',
    shareExample: 'The demo flight cannot be shared',
    shareShared: 'A shared flight cannot be shared again',
    recenter: 'Recenter on the paraglider',
    restart: 'Back to the start',
    play: 'Play',
    pause: 'Pause',
    seek: 'Position in the flight',
    speed: 'Playback speed',
    speedOption: '{speed}×',
    camera: 'Camera',
    cameraModes: {
      follow: 'Follow the paraglider',
      pilot: 'Pilot’s view',
      free: 'Free camera',
    },
    track: 'Track',
    trackModes: {
      flown: 'Track flown',
      full: 'Whole track',
      hidden: 'No track',
    },
    lockAngle: 'Keep the same angle to the pilot',
    freeAngle: 'Stop keeping the same angle to the pilot',
    hideInfo: 'Hide the flight information',
    showInfo: 'Show the flight information',
    hidePlaces: 'Hide the place names',
    showPlaces: 'Show the place names',
    hideClouds: 'Hide the clouds',
    showClouds: 'Show the clouds',
    fullscreen: 'Full screen',
    recordVideo: 'Record a video',
    stopVideo: 'Stop the video',
    settings: 'Settings',
    about: 'About',
    otherFile: 'Load a file',
  },
  consent: {
    label: 'Audience measurement',
    question:
      'Do you allow the visits to the site to be counted and its speed measured, without cookies? You ' +
      'can change your mind at any time in “About”.',
    refuse: 'Refuse',
    accept: 'Accept',
    more: 'Learn more',
  },
  privacyNotice: {
    title: 'Personal data',
    controller: 'Controller',
    hosting: 'Hosting',
    hostingText:
      'Cloudflare hosts the site. To serve and protect it, it processes your IP address, your browser and ' +
      'the files asked for, for the time set by its privacy policy. Legal basis: the legitimate interest in ' +
      'running the site.',
    sharing: 'Shared links',
    sharingText:
      'If you create a link, the encrypted flight is kept {days} days at Cloudflare, to provide the sharing ' +
      'you ask for. A fingerprint of your IP address and the times of your shares are kept 24 hours after ' +
      'the last one, to limit abuse (legitimate interest).',
    audience: 'Audience measurement',
    audienceText:
      'To count the visits and measure the speed of the site, only with your consent. Recipient: ' +
      'Cloudflare. According to Cloudflare, the measurements are kept in detail for 7 days, then reduced to ' +
      'about 10%, and can be viewed for 6 months.',
    maps: 'Maps and weather',
    mapsText:
      'Mapterhorn, IGN, OpenFreeMap, Open-Meteo and data.gouv.fr receive your IP address when the site asks ' +
      'them for the images, terrain, names and weather of the places you look at. Legal basis: the ' +
      'legitimate interest in showing the flight.',
    messages: 'Your messages',
    messagesText:
      'If you write to this address, your address and message are used to answer you and handle your ' +
      'request (legitimate interest), and are kept for as long as that takes. The mailbox is provided by ' +
      'Proton, in Switzerland, a country that the European Commission recognizes as protecting data well.',
    donations: 'Donations',
    donationsText:
      'Nothing is loaded from Buy Me a Coffee until you follow the link. If you donate, this service ' +
      'processes your data under its own policy, and I receive what it passes on to me, to keep track of ' +
      'the donation (legitimate interest).',
    transfers: 'Outside the European Union',
    transfersText:
      'Cloudflare is an American company. It states that it adheres to the EU-U.S. Data Privacy Framework, ' +
      'and that it relies on the standard contractual clauses of the European Commission if that ' +
      'certification were no longer valid.',
    cloudflarePolicy: 'Cloudflare policy',
    rights: 'Your rights',
    rightsText:
      'Access, rectification, erasure, restriction, objection, portability and withdrawal of consent: write ' +
      'to the address above. For a shared flight, send the 16 characters that follow “#vol=” in its link, ' +
      'without the rest.',
    complaint: 'Complaint',
    complaintText: 'You can also turn to the French data protection authority.',
    cnil: 'File a complaint with the CNIL',
  },
  donation: {
    title: 'Wow, that’s your {count}th flight already!',
    enjoying: 'Looks like you’re enjoying the app, and that’s really nice to see.',
    support: 'Feel like supporting my work? Buy me a little coffee.',
    dismiss: 'Not this time',
  },
  onboarding: {
    label: 'Introduction to the app',
    skip: 'Skip',
    previous: 'Back',
    next: 'Next',
    start: 'Get started',
    progress: 'Step {step} of {count}',
    steps: {
      welcome: {
        title: 'Welcome to IGC 3D',
        text: 'Relive your paragliding flights in 3D. Here are the main features, in a few steps.',
      },
      replay: {
        title: 'Playback',
        text: 'Play the flight from 1× to 120×. The altitude profile, colored by the climb rate, moves you in time.',
      },
      camera: {
        title: 'Three views',
        text: 'Follow the paraglider, see through the eyes of the pilot or place the camera freely. Turn and zoom with your fingers or the mouse.',
      },
      map: {
        title: 'Information and map',
        text: 'Show the flight info, the track, the names of summits and take-offs, and the clouds.',
      },
      share: {
        title: 'Share a flight',
        text: 'Create a link and send it: anyone who has it can replay the flight for {days} days.',
      },
      more: {
        title: 'Personalize and film',
        text: 'Load another flight, choose your wing in the settings, or film the flight. The “About” page explains the controls.',
      },
      install: {
        title: 'Install the app',
        android: 'IGC 3D installs as an app (PWA): open the menu of the browser, then “Install” or “Add to Home screen”.',
        ios: 'IGC 3D installs as an app (PWA): tap Share, then “Add to Home Screen”.',
      },
    },
  },
  video: {
    question: 'What should the video show?',
    preview: 'Preview of the video',
    statistics: 'Statistics',
    profile: 'Altitude profile',
    time: 'Time',
    format: 'Format',
    formats: {
      screen: 'Default',
      square: 'Square',
      classic: '4:3',
      portrait: '3:4',
      wide: '16:9',
      tall: '9:16',
    },
    stopHint: 'To stop recording, click the red square.',
    start: 'Start',
    saved: { title: 'Video saved', text: 'You will find it in your downloads.' },
    tutorial: {
      title: 'Before you record',
      recorded:
        'The video records what the screen shows: everything you do on it while recording can be seen ' +
        'in the exported file. The buttons do not appear.',
      moves: 'So you can move the camera, zoom in and out, or change the view.',
      hide: 'Don’t show again',
    },
  },
  places: {
    takeoff: 'Take-off',
    landing: 'Landing',
    altitude: '{altitude} m',
  },
  fullscreen: {
    exitHint: 'Double-click or double-tap the screen to exit',
  },
  settings: {
    general: 'General',
    places: 'Places',
    placeKinds: {
      showsTakeoffs: 'Take-offs (France)',
      showsLandings: 'Landings (France)',
      showsPeaks: 'Summits',
      showsPasses: 'Passes',
      showsTowns: 'Towns and villages',
      showsLakes: 'Lakes',
    },
    showModel: '3D paraglider',
    showModelHelp: 'Otherwise, a point shows the position.',
    scaleModel: 'Enlarge from far away',
    scaleModelHelp: 'The paraglider stays visible when the view moves away.',
    sections: {
      look: 'Display',
      ends: 'Start and end of the flight',
      smoothing: 'Track smoothing',
      spikes: 'GPS jumps',
      altitude: 'Altitude',
      flyingSites: 'Flying sites',
      landmarks: 'Landmarks',
      clouds: 'Clouds',
      sun: 'Sun',
      paraglider: 'Paraglider',
      app: 'App',
    },
    modelSize: 'Paraglider size',
    modelSizeHelp: 'It keeps its real size in the pilot view.',
    lean: 'Natural movements',
    leanHelp:
      'Computes the roll in the turns, and the pitch when the vertical speed changes.',
    title: 'Settings',
    language: 'Language',
    gear: 'Gear',
    wing: 'Wing',
    wingColorway: 'Wing colorway',
    wingSearch: 'Search for a wing',
    clearSearch: 'Clear the search',
    wingCategory: 'Class',
    noBrand: 'No brand matches.',
    clearBrand: 'Show all the brands',
    wingBrand: 'Brand',
    allCategories: 'All',
    allBrands: 'All brands',
    wingCount: '{count} wings',
    oneWing: '1 wing',
    noWing: 'No wing matches.',
    showInList: 'Show in the list',
    part: 'Part to change',
    parts: { wing: 'Wing', harness: 'Harness', helmet: 'Helmet', outfit: 'Clothes' },
    preview: '3D preview of the pilot and the wing',
    recenterPreview: 'Recenter the preview',
    parakites: 'Parakites',
    noClass: 'Unrated',
    noClassDetail: 'No EN class',
    harness: 'Harness',
    scrollLeft: 'Show the previous choices',
    scrollRight: 'Show the next choices',
    harnessColorway: 'Harness colorway',
    harnessKinds: { pod: 'Pods', seated: 'Seated' },
    helmet: 'Helmet',
    helmets: { jet: 'Jet', 'full-face': 'Full face', 'half-jet': 'Half jet with visor', competition: 'Competition' },
    helmetColor: 'Helmet color',
    helmetFinish: 'Helmet finish',
    helmetFinishes: { glossy: 'Glossy', matte: 'Matte' },
    jacketColor: 'Jacket color',
    sleeves: 'Jacket sleeves',
    sleevesCuts: { long: 'Long', short: 'Short' },
    hasGloves: 'Gloves',
    legs: 'Legs',
    legsCuts: { long: 'Trousers', short: 'Shorts' },
    glovesColor: 'Gloves color',
    trousersColor: 'Trousers color',
    bootsColor: 'Boots color',
    hasGaiter: 'Neck gaiter',
    gaiterColor: 'Neck gaiter color',
    skinColor: 'Skin color',
    skinTone: 'Tone {number} of {count}',
    podHidesLegs: 'The pod hides the legs and the boots.',
    colorMap: '{label}, saturation and brightness',
    hue: 'Hue',
    colorCode: 'Color code',
    photo: 'Take the color from a photo',
    photoPreview: 'Chosen color: {color}',
    photoHint: 'Touch the photo where you want, or choose one of the suggested colors.',
    photoUnreadable: 'This image cannot be read. Try a JPEG or PNG photo.',
    track: 'Track',
    sky: 'Sky',
    weather: 'Weather',
    clouds: 'Clouds',
    comingSoon: 'Coming soon',
    weatherChoices: {
      real: 'Real',
      manual: 'Manual',
    },
    cloudCover: 'Amount of clouds',
    cloudCoverHelp: 'With the manual weather.',
    flightTimeLight: 'Sun at the time of the flight',
    flightTimeLightHelp: 'Otherwise, you choose its position.',
    sunPosition: 'Position of the sun',
    sunPositionHelp: 'Choose its direction and its height. The colored area shows where it can go.',
    sunDirection: 'direction {azimuth}°, height {height}°',
    horizon: 'Horizon',
    directions: { north: 'N', east: 'E', south: 'S', west: 'W' },
    altitudeOffset: 'Altitude offset (m)',
    altitudeOffsetHelp: 'For this flight only. Matched to the terrain when the file is opened.',
    trackTransparency: 'Track transparency',
    pathSmoothing: 'Track smoothing',
    pathSmoothingHelp: 'Strong smoothing softens the track, but rounds off tight turns.',
    pathMaxShift: 'Largest distance from the GPS',
    pathMaxShiftHelp: 'Smoothing never moves a point farther than this.',
    fixSpikes: 'Correct altitude jumps',
    fixSpikesHelp: 'Replaces brief GPS errors with a steady line.',
    spikeThreshold: 'Jump detection threshold',
    spikeThresholdHelp:
      'A change of altitude more sudden than this value is taken for a GPS error. Lower it if peaks ' +
      'remain in the altitude, raise it if real manoeuvres disappear.',
    startAtTakeoff: 'Start the track at take-off',
    startAtTakeoffHelp: 'Removes the waiting on the ground before the flight.',
    stopAtLanding: 'Stop the track at landing',
    stopAtLandingHelp: 'Removes the walking and waiting on the ground after the flight.',
    off: 'None',
    reset: 'Reset “{section}”',
    resetQuestion: 'Your settings in this tab will be lost.',
    resetConfirm: 'Reset',
    transferTab: 'Transfer',
    transfer: 'Copy of the settings',
    transferHelp: 'A file to find your settings on another device.',
    export: 'Export',
    import: 'Import',
    importTitle: 'Import settings',
    importQuestion: 'Your current settings will be replaced by those of the file.',
    importDone: 'Settings imported.',
    importError: 'This file has no settings in it. Choose a file exported from IGC 3D.',
  },
  flightInfo: {
    altitude: 'Altitude',
    verticalSpeed: 'Vario',
    groundSpeed: 'Speed',
  },
  stats: {
    title: 'Statistics',
    altitude: 'Altitude',
    heightAboveGround: 'Above ground',
    takeoff: 'Take-off',
    landing: 'Landing',
    average: 'Average',
    maximum: 'Maximum',
    maxAltitudeGain: 'Best gain',
    groundSpeed: 'Ground speed',
    verticalSpeed: 'Vario',
    maxClimb: 'Max climb',
    maxSink: 'Max sink',
    flight: 'Flight',
    duration: 'Duration',
    distance: 'Distance',
    file: 'IGC file',
    details: {
      pilot: 'Pilot',
      passenger: 'Passenger',
      glider: 'Wing',
      gliderId: 'Registration',
      competitionId: 'Competition number',
      competitionClass: 'Class',
      club: 'Club',
      site: 'Site',
      instrument: 'Instrument',
      hardware: 'Hardware',
      firmware: 'Software version',
      gps: 'GPS',
      pressureSensor: 'Pressure sensor',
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
      app: 'App',
      credits: 'Credits',
      controls: 'Controls',
      version: 'Version',
    },
    guide: {
      profile: 'Altitude profile',
      device: 'Device',
      views: 'Camera views',
      computer: 'Computer',
      mobile: 'Mobile',
      playButton: 'The play button, in the control bar.',
      turn: 'Turn',
      zoom: 'Zoom',
      move: 'Move',
      tilt: 'Tilt',
      look: 'Turn your head',
      angle: 'Follow the pilot',
      recenter: 'Recenter',
      followText: 'The camera stays around the paraglider and moves with it.',
      followTurnTouch: 'Slide one finger to turn around the paraglider.',
      followTurnMouse: 'Drag with the left button to turn around the paraglider.',
      zoomTouch: 'Pinch with two fingers. Or, with one finger, tap twice, keep it down and slide: down to get closer.',
      followZoomMouse: 'The wheel, or drag with the right button.',
      angleBoth: 'The “Keep the same angle to the pilot” button turns the camera with them.',
      pilotText: 'You see through the eyes of the pilot. The camera does not move: you turn your head and zoom.',
      lookTouch: 'Slide one finger: the landscape stays under your finger.',
      lookMouse: 'Drag with the mouse.',
      pilotZoomMouse: 'The wheel.',
      freeText: 'The camera stays where you put it, while the paraglider flies on.',
      moveTouch: 'Slide one finger: the ground follows your finger. On the sky, it turns your view.',
      moveMouse: 'Drag with Ctrl, Cmd or Shift held, or with the button of the wheel.',
      freeTurnTouch: 'Turn two fingers around each other.',
      freeTurnMouse: 'Drag sideways with the left button to turn around the point of the ground you grab.',
      tiltTouch: 'Slide two fingers together up or down.',
      tiltMouse: 'Drag up or down with the left button.',
      freeZoomTouch: 'Pinch with two fingers to aim between them. Or tap twice and slide, to aim at the middle of the screen.',
      freeZoomMouse: 'The wheel, or drag with the right button: the zoom aims at the point under the mouse.',
      recenterBoth: 'The “Recenter on the paraglider” button brings the camera back to it, with the same angle.',
      seek: 'Change the moment',
      seekTouch: 'Tap or slide on the profile.',
      seekMouse: 'Click or drag on the profile.',
      profileZoomTouch: 'Pinch with two fingers.',
      profileZoomMouse: 'The wheel.',
      scroll: 'Scroll',
      scrollTouch: 'Slide two fingers.',
      scrollMouse: 'Shift and the wheel, or a sideways slide on the touchpad.',
      wholeFlight: 'See the whole flight again',
      doubleTap: 'Tap the profile twice.',
      doubleClick: 'Double-click the profile.',
      screen: 'Playback and full screen',
      play: 'Play or pause',
      playKey: 'The space bar.',
      leaveFullscreen: 'Leave full screen',
      leaveTouch: 'Tap the map twice.',
      leaveMouse: 'Double-click the map, or press Escape.',
    },
    flyingSites: 'Take-offs and landings',
    title: 'About',
    replayIntroduction: 'Show the introduction again',
    purpose:
      'IGC 3D replays a paragliding flight in its landscape, from the GPS track of an IGC file.',
    contact: 'Contact me',
    contactText: 'A problem to report or a feature to suggest? Write to me:',
    donate: 'Support the project',
    donateText: 'IGC 3D is free. If you like it, you can buy me a coffee on Buy Me a Coffee.',
    donateButton: 'Buy me a coffee',
    data: 'Your data',
    privacyPromise:
      'Your file stays on your device, unless you create a link to share it. A fingerprint of your IP ' +
      'address is then kept for 24 hours, to limit abuse.',
    noAccount:
      'No account or cookie. Your settings, your choices and the files for offline use are kept on your ' +
      'device, because the site needs them to work.',
    audienceTitle: 'Audience measurement',
    audienceText:
      'If you accept it, a script of Cloudflare (Web Analytics), an American company, sends it the address ' +
      'of the page and of the one you come from (without what follows “?” or “#”, such as the key of a ' +
      'shared link), the version of your browser and system, and the loading times. Cloudflare also receives ' +
      'your IP address, from which it works out the country. This tells whether the site is visited and ' +
      'whether it is fast. No cookie or identifier is kept on your device. Without your consent, the script ' +
      'is not loaded. Your choice is kept for 6 months.',
    audienceSwitch: 'Allow audience measurement',
    audienceReload: 'The measurement will stop the next time the page is loaded.',
    servicesSee: 'The services that answer see your IP address, as with any site.',
    privacy:
      'The site only asks for the images and the names of the ' +
      'places you look at.',
    privacyWithWeather:
      'The site only asks for the images and names of the places ' +
      'you look at, and for the weather on the day of the flight, within 10 km.',
    countries: 'The map in each country',
    scale: 'The same 30 m square of ground, with a 10 m wing.',
    sharpTitle: 'France and Switzerland',
    sharp:
      'Aerial photos at 20 cm per pixel. In France: the mainland, Corsica, the French West Indies, ' +
      'French Guiana, Réunion and Mayotte.',
    blurryTitle: 'Everywhere else',
    blurry:
      'Satellite images at 10 m per pixel: sharp from afar, blurry near the ground. This is the case ' +
      'in Italy, Austria and Spain, and also in New Caledonia and French Polynesia.',
    terrainByCountry:
      'The terrain comes from national surveys in France, Switzerland and much of Europe. ' +
      'Elsewhere it often has one point every 30 m, which softens small ridges.',
    limits: 'Limits',
    altitude: 'Altitude',
    altitudeLimit:
      'The whole flight is moved up or down to meet the terrain. The take-off or the landing can ' +
      'stay a few metres too high. The offset can be changed in the settings.',
    track: 'Track',
    trackLimit:
      'It is smoothed, and the altitude jumps of the GPS are corrected. Both can be changed in the ' +
      'settings.',
    speed: 'Speed',
    speedLimit: 'This is the speed over the ground. The site knows neither the wind nor the airspeed.',
    wing: 'Wing',
    wingLimit: 'The file only gives positions: the direction of the wing is worked out from the track.',
    time: 'Time',
    timeLimit: 'It follows the time zone of your device, not that of the place of the flight.',
    landscape: 'Landscape',
    landscapeLimit:
      'The photos and the terrain do not date from the day of the flight. Trees and buildings are flat.',
    places: 'Place names',
    placesLimit:
      'Some may be missing. The altitude of villages is measured on the terrain and rounded to 10 m.',
    light: 'Light',
    lightLimit:
      'The sun is at its real place, but mountains cast no shadow on the valleys. The photos keep the ' +
      'shadows of the day when they were taken.',
    weather: 'Clouds',
    weatherLimit:
      'They come from a weather model. They resemble the sky of that day, without reproducing it. ' +
      'They never hide the ground, even when the camera is higher than they are.',
    availability: 'Connection',
    availabilityLimit:
      'The map comes from the internet, through free services without any guarantee. It can be slow ' +
      'or missing at times.',
    credits: 'Credits',
    terrain: 'Terrain',
    terrainSources: 'List of surveys',
    photosOfFrance: 'Photos of France',
    photosOfSwitzerland: 'Photos of Switzerland',
    worldImages: 'Images of the rest of the world',
    worldImagesNote: 'Contains modified Copernicus Sentinel data, distributed by Mapterhorn.',
    weatherData: 'Weather',
    globe: '3D display',
    videoEncoding: 'Video encoding',
    imageDecoding: 'Terrain decoding',
    author: 'Author',
    ownWork: 'Paraglider and demo flight',
    ownWorkNote: 'Made for this site. The demo flight is invented.',
    changes: {
      share:
        'Share a flight with a link.',
      replay:
        'A paragliding flight replayed over 3D terrain and aerial photos, from an IGC file, with a demo flight.',
      cameras:
        'Three views: “Follow the paraglider”, “Pilot’s view” and “Free camera”.',
      profile:
        'Altitude profile colored by the climb rate.',
      statistics:
        'Altitude, vertical and ground speeds at each moment, and the statistics of the flight.',
      places:
        'Names of summits, passes, lakes, towns, and take-offs and landings in France.',
      sky:
        'The sun and the clouds of the day of the flight.',
      track:
        'Smoothed track and corrected altitude, from take-off to landing.',
      gear:
        'Choice of the wing, the harness, the helmet, the clothes and their colors.',
      video:
        'Recording of the flight as an MP4 video.',
      settings:
        'Settings kept on the device, to export and import. In French and in English.',
      install:
        'Installation of the site as an app (PWA).',
    },
    brandsTitle: 'Brands',
    brands:
      'This app is not affiliated with any brand. A model can be removed at the simple request of its ' +
      'brand.',
    contribute: 'Take part',
    contributeText:
      'To suggest an idea or report a problem, open an issue. You can ' +
      'also send a pull request.',
    repository: 'See the project on GitHub',
    projectLicence: 'The code is open source.',
    licence: 'Licence:',
    openData: 'open government data',
  },
  common: {
    cancel: 'Cancel',
    select: 'Select',
    close: 'Close',
  },
  errors: {
    shareFailed: 'Check your connection, or try again later.',
    shareLimitSender:
      'You have reached the limit of {max} shares in 24 hours. You can try again on {date} at {time}.',
    shareLimitSite:
      'The site has reached its limit of {max} shares in 24 hours, all users together. Try again on {date} at {time}.',
    shareStorageFull:
      'The storage of the shared flights is full. Try again on {date} at {time}.',
    shareQuota:
      'The free quota of the day is used up. Try again on {date} at {time}.',
    shareTooLarge: 'This file is too large to be shared.',
    shareExpired: 'This link has expired, or does not exist.',
    shareNotLoaded: 'The shared flight could not be loaded. Check your connection.',
    shareDamaged: 'This link is incomplete. Ask for it to be sent again in full.',
    noGpsFixes: 'No GPS point found in this file.',
    notEnoughPoints: 'The file has fewer than two usable points.',
    exampleNotLoaded: 'The demo flight could not be loaded. Check your connection.',
    fileTooLarge: 'File too large ({max} MB at most).',
    mapLoadFailed: 'The map could not be loaded. Check your connection.',
    unexpected: 'An unexpected error occurred.',
  },
  warnings: {
    settingsNotSaved: 'Your settings cannot be saved in this browser. They will be lost when the page closes.',
    videoFailed: 'The video could not be recorded. Check your connection and try again.',
    sitesNotLoaded: 'Take-offs and landings are unavailable for now.',
    missingDate: 'The file does not give the date of the flight.',
    pressureAltitudeUsed: 'No GPS altitude: the barometric altitude is used.',
    skippedLine: 'One unreadable line was ignored.',
    skippedLines: '{count} unreadable lines were ignored.',
    autoOffsetFailed: 'The altitude could not be matched to the terrain: set the offset by hand.',
    weatherNotLoaded: 'The weather of the flight is not available: the sky is shown without clouds.',
    placesNotLoaded: 'Place names are unavailable for now.',
  },
};
