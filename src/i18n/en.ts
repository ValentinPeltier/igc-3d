import type { Translation } from './fr';

/** Every string shown to the user, in English. */
export const en: Translation = {
  app: {
    title: 'IGC 3D',
  },
  fileDrop: {
    prompt: 'Drop your IGC file here',
    button: 'Choose a file',
    example: 'Watch a demo flight',
  },
  controls: {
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
    hideInfo: 'Hide the flight information',
    showInfo: 'Show the flight information',
    hidePlaces: 'Hide the place names',
    showPlaces: 'Show the place names',
    recordingMode: 'Recording mode',
    settings: 'Settings',
    about: 'About',
    otherFile: 'Other file',
  },
  places: {
    altitude: '{altitude} m',
  },
  recording: {
    exitHint: 'Double-click or double-tap the screen to exit',
  },
  settings: {
    showModel: '3D paraglider',
    showModelHelp: 'Otherwise, a point shows the position.',
    scaleModel: 'Enlarge from far away',
    scaleModelHelp: 'The paraglider stays visible when the view moves away.',
    modelSize: 'Paraglider size',
    modelSizeHelp: 'It keeps its real size in the pilot view.',
    title: 'Settings',
    language: 'Language',
    appearance: 'Appearance',
    sailColor: 'Wing color',
    harnessColor: 'Harness color',
    helmetColor: 'Helmet color',
    clothesColor: 'Clothes color',
    colorMap: '{label}, saturation and brightness',
    hue: 'Hue',
    colorCode: 'Color code',
    photo: 'Take the color from a photo',
    photoHint: 'Touch the photo where you want, or choose one of the suggested colors.',
    photoUnreadable: 'This image cannot be read. Try a JPEG or PNG photo.',
    track: 'Track',
    trackMode: 'Part shown',
    trackModes: {
      flown: 'Flown',
      full: 'Whole',
      hidden: 'Hidden',
    },
    sky: 'Sky',
    weather: 'Weather',
    clouds: 'Clouds',
    comingSoon: 'Coming soon',
    weatherChoices: {
      real: 'Real',
      clear: 'Clear',
      cumulus: 'Cumulus',
      overcast: 'Overcast',
    },
    flightTimeLight: 'Sun at the time of the flight',
    flightTimeLightHelp: 'Otherwise, the sun stays at the time you choose, on the day of the flight.',
    lightHour: 'Time of the sun',
    altitudeOffset: 'Altitude offset (m)',
    altitudeOffsetHelp: 'For this flight only. Matched to the terrain when the file is opened.',
    pathSmoothing: 'Track smoothing',
    pathSmoothingHelp: 'Strong smoothing softens the track, but rounds off tight turns.',
    pathMaxShift: 'Largest distance from the GPS',
    pathMaxShiftHelp: 'Smoothing never moves a point farther than this.',
    fixSpikes: 'Correct altitude jumps',
    fixSpikesHelp: 'Replaces brief GPS errors with a steady line.',
    spikeThreshold: 'Jump detection threshold',
    spikeThresholdHelp: 'The lower it is, the smaller the jumps that are corrected.',
    startAtTakeoff: 'Start the track at take-off',
    startAtTakeoffHelp: 'Removes the waiting on the ground before the flight.',
    stopAtLanding: 'Stop the track at landing',
    stopAtLandingHelp: 'Removes the walking and waiting on the ground after the flight.',
    off: 'None',
    reset: 'Default values',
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
  },
  units: {
    percent: '%',
    metre: 'm',
    metrePerSecond: 'm/s',
    kilometre: 'km',
    kilometrePerHour: 'km/h',
    second: 's',
    minutes: '{minutes} min',
    timeOfDay: '{hours}:{minutes}',
    hoursAndMinutes: '{hours} h {minutes} min',
  },
  about: {
    title: 'About',
    purpose:
      'IGC 3D replays a paragliding flight in its landscape, from the GPS track of an IGC file.',
    privacy:
      'Your file stays on your device. The site only asks for the images and the names of the ' +
      'places you look at.',
    privacyWithWeather:
      'Your file stays on your device. The site only asks for the images and names of the places ' +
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
    imageDecoding: 'Terrain decoding',
    ownWork: 'Paraglider and demo flight',
    ownWorkNote: 'Made for this site. The demo flight is invented.',
    contribute: 'Take part',
    contributeText:
      'The code of the site is public. Suggest an idea or report a problem with an issue, or send a ' +
      'pull request.',
    repository: 'See the project on GitHub',
    licence: 'Licence:',
    openData: 'open government data',
  },
  common: {
    close: 'Close',
  },
  errors: {
    noGpsFixes: 'No GPS point found in this file.',
    notEnoughPoints: 'The file has fewer than two usable points.',
    exampleNotLoaded: 'The demo flight could not be loaded. Check your connection.',
    fileTooLarge: 'File too large ({max} MB at most).',
    mapLoadFailed: 'The map could not be loaded. Check your connection.',
    unexpected: 'An unexpected error occurred.',
  },
  warnings: {
    missingDate: 'The file does not give the date of the flight.',
    pressureAltitudeUsed: 'No GPS altitude: the barometric altitude is used.',
    skippedLine: 'One unreadable line was ignored.',
    skippedLines: '{count} unreadable lines were ignored.',
    autoOffsetFailed: 'The altitude could not be matched to the terrain: set the offset by hand.',
    weatherNotLoaded: 'The weather of the flight is not available: the sky is shown without clouds.',
    placesNotLoaded: 'Place names are unavailable for now.',
  },
};
