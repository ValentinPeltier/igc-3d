import type { Preparation, Smoothing } from './igc/types';
import type { HelmetFinish } from './gear/helmets';
import type { Outfit } from './gear/outfit';

/** Vertical speed gradient, in m/s. */
export const VARIO_COLOR_STOPS = [
  { speed: -4, color: '#1E3A8A' }, // dark blue, and below
  { speed: -2, color: '#60A5FA' }, // light blue
  { speed: 0, color: '#FFFFFF' }, // white
  { speed: 2, color: '#F97316' }, // orange
  { speed: 4, color: '#DC2626' }, // red, and above
] as const;

/** Averaging window of the vertical speed, in seconds. */
export const VARIO_WINDOW_S = 5;

/** Longest altitude error that can be corrected, in seconds. */
export const SPIKE_MAX_DURATION_S = 20;
/** Number of points used to measure the vertical speed before and after an error. */
export const SPIKE_CONTEXT_POINTS = 3;
/** Speed mismatch, in m/s, under which the altitude is considered back to normal. */
export const SPIKE_GOOD_MISMATCH = 1;
/** Speed mismatch, in m/s, above which the change is a real manoeuvre and is kept. */
export const SPIKE_MAX_MISMATCH = 6;

/** Smoothing used until the user changes it in the settings. */
export const DEFAULT_SMOOTHING: Smoothing = {
  pathSeconds: 2,
  pathMaxShiftM: 3,
  fixesSpikes: true,
  spikeMinSpeedChange: 8,
};
/** Preparation of the flight used until the user changes it in the settings. */
export const DEFAULT_PREPARATION: Preparation = { ...DEFAULT_SMOOTHING, startsAtTakeoff: true, stopsAtLanding: true };

/** Ground speed, in m/s, that only a flying paraglider reaches. */
export const FLYING_SPEED = 5;
/** Ground speed, in m/s, of a pilot on the ground. */
export const GROUND_SPEED = 2;
/** Vertical speed, in m/s, kept during LANDING_WINDOW_S only in flight: up or down. */
export const FLYING_VERTICAL_SPEED = 0.8;
export const LANDING_WINDOW_S = 12;
/** Shorter periods of flight are errors of the GPS, in seconds. */
export const MIN_FLYING_S = 10;

export const PLAYBACK_SPEEDS = [1, 2, 5, 10, 30, 60, 120] as const;
export const DEFAULT_PLAYBACK_SPEED = 30;

export const TRACK_WIDTH_PX = 3;
/** Only this part of the track, around the current time, ends at the pilot, in seconds. */
export const TRACK_TIP_S = 5;
/** Part of the track shown at first: 'flown', 'full' or 'hidden'. */
export const DEFAULT_TRACK_MODE = 'flown';
/** Look of the track until the user changes it. The transparency is a percentage, 0 for an opaque line. */
export const DEFAULT_TRACK_LOOK = { trackTransparency: 0 } as const;

/** Beyond this offset, the automatic altitude calibration is rejected. */
export const MAX_AUTO_OFFSET_M = 150;
export const MANUAL_OFFSET_MIN_M = -300;
export const MANUAL_OFFSET_MAX_M = 300;

/**
 * What the camera looks at, in metres above the origin of the 3D model at its real size: the lines, halfway
 * between the pilot and the sail.
 */
export const FOLLOW_TARGET_HEIGHT_M = 3.2;
/** Camera position when following starts, in metres relative to that point. */
export const FOLLOW_VIEW_OFFSET = { east: 0, north: -400, up: 150 } as const;

/**
 * Lowest height of the camera above the ground, enough to never cut into a steep slope. Close to a paraglider
 * near the ground, it is a share of the distance, or the camera could only look from above.
 */
export const CAMERA_GROUND_MARGIN_M = 4;
export const CAMERA_CLOSE_GROUND_SHARE = 0.25;

/** Eyes of the pilot, in metres from the origin of the 3D model. */
export const PILOT_EYES = { forward: -0.18, up: 0.735 } as const;
/**
 * How far the head moves in a cocoon, where the pilot leans back: the helmet, the eyes and the preview follow.
 * It is the one of `podBody`, which shapes the harnesses.
 */
export const POD_HEAD_SHIFT = { forward: -0.151, up: -0.121 } as const;
/** The parts of the gear, which the preview of the settings frames. */
export const GEAR_PARTS = ['wing', 'harness', 'helmet', 'outfit'] as const;
export type GearPart = (typeof GEAR_PARTS)[number];
/** What the preview shows for a part, and from where. */
export interface PreviewFrame {
  /** Point of the 3D model that the camera looks at, forward and up from its origin. */
  forward: number;
  up: number;
  /** Radius around this point that fills the view. */
  radius: number;
  /** Where the camera looks: its heading (0 to the north, the pilot faces 90) and its pitch. */
  headingDeg: number;
  pitchDeg: number;
}

/** The front left of the pilot. */
const PILOT_ANGLE = { headingDeg: 232, pitchDeg: -6 };
export const PREVIEW_FRAMES: Record<GearPart, PreviewFrame> = {
  // From above and in front, to see the top of the wing, with the pilot at the bottom of the view.
  wing: { forward: -0.4, up: 6.1, radius: 5, headingDeg: 270, pitchDeg: -40 },
  harness: { forward: 0, up: 0.24, radius: 1.1, ...PILOT_ANGLE },
  helmet: { forward: PILOT_EYES.forward, up: PILOT_EYES.up, radius: 0.36, ...PILOT_ANGLE },
  outfit: { forward: 0, up: 0.24, radius: 1, ...PILOT_ANGLE },
};
/** Time the camera of the preview takes to go from a part to another. */
export const PREVIEW_MOVE_MS = 700;
export const PREVIEW_FIELD_OF_VIEW_DEG = 40;
/** How far the preview zooms: the closest and the farthest, in metres from what the camera looks at. */
export const PREVIEW_RANGE_M = { min: 0.6, max: 60 } as const;

/**
 * The paraglider of the welcome screen: the point around which it circles, ahead of the first view and above its
 * horizon, its size as a multiple of the real one, whatever the settings, then its circle and how long a turn
 * takes.
 */
export const WELCOME_GLIDER = {
  distanceM: 2000,
  elevationDeg: 1,
  scale: 20,
  circleRadiusM: 180,
  turnSeconds: 14,
  bankDeg: 20,
} as const;

/**
 * Angle seen by the pilot along the longest side of the screen: at first, and the limits of the zoom.
 * Much wider, the edges stretch and what is straight ahead becomes tiny.
 */
export const PILOT_FIELD_OF_VIEW_DEG = { start: 115, min: 15, max: 135 } as const;
/** In the pilot view, the track stops this long behind the pilot, in seconds. */
export const PILOT_TRACK_GAP_S = 1;
/** Nothing is drawn closer than this to the eyes of the pilot, in metres. */
export const PILOT_NEAR_M = 0.03;

/** The files with few triangles are drawn from this distance, in metres. */
export const PARAGLIDER_FAR_DISTANCE_M = 150;
/** An enlarged paraglider stays large on the screen from far away: over this size, it keeps its details. */
export const PARAGLIDER_FAR_MAX_SIZE = 150;
/** Invented flight that the welcome screen offers. */
export const EXAMPLE_FLIGHT_PATH = 'flights/example.igc';
/** Skins to choose from, from the lightest to the darkest. */
export const SKIN_TONES: readonly string[] = [
  '#f6ded0',
  '#eec3a8',
  '#d9a07c',
  '#c4865c',
  '#a56a43',
  '#82502f',
  '#5e3922',
  '#3b2418',
];

/** What the red, green and blue of the skin are multiplied by, for the color of the lips, which stays close to it. */
export const LIP_TINT: readonly number[] = [0.85, 0.71, 0.69];
/** How rough the shell of a helmet is for each finish, from 0, a mirror, to 1. */
export const HELMET_ROUGHNESS: Readonly<Record<HelmetFinish, number>> = { glossy: 0.25, matte: 0.85 };
/** What the pilot flies with and wears until the user changes it in the settings. */
export const DEFAULT_OUTFIT: Outfit = {
  wingId: 'phi-sola-gt',
  wingColorway: 'orange--black',
  harnessId: 'supair-access-3',
  harnessColorway: 'petrol',
  helmetId: 'jet',
  helmetColor: '#11606b',
  helmetFinish: 'matte',
  jacketColor: '#b91c1c',
  trousersColor: '#1f2937',
  hasGloves: true,
  glovesColor: '#30343c',
  hasShortSleeves: false,
  hasShorts: false,
  bootsColor: '#2b2d32',
  hasGaiter: true,
  gaiterColor: '#1e3a5f',
  skinColor: '#d9a07c',
};
export const PARAGLIDER_MIN_PIXEL_SIZE = 64;
/** Radius of the sphere around the 3D model, in metres. */
export const PARAGLIDER_RADIUS_M = 6.4;
/**
 * The 3D model until the user changes it: shown, kept visible from far away, and at its real size.
 * The size is a percentage.
 */
/** Kinds of places whose name shows until the user changes it. */
export const DEFAULT_PLACE_CHOICES = {
  showsPeaks: true,
  showsPasses: true,
  showsTowns: true,
  showsLakes: true,
  showsTakeoffs: true,
  showsLandings: true,
} as const;
export const DEFAULT_MODEL_LOOK = {
  showsModel: true,
  scalesModel: false,
  modelSize: 2000,
  leans: true,
} as const;
/**
 * Sizes of the paraglider to choose from, in percents of its real size, from 1× to 200×. The steps are
 * logarithmic: each size is larger than the last by about the same ratio, rounded to a simple number.
 */
export const MODEL_SIZES: readonly number[] = [
  100, 150, 200, 300, 400, 500, 700, 1000, 1500, 2000, 3000, 4000, 5000, 7000, 10000, 15000, 20000,
];
/** Bounds of the numbers of the settings: those of the sliders, and of the values read from a file. */
export const SETTING_RANGES = {
  modelSize: { min: MODEL_SIZES[0]!, max: MODEL_SIZES.at(-1)! },
  pathSeconds: { min: 0, max: 8 },
  pathMaxShiftM: { min: 1, max: 15 },
  spikeMinSpeedChange: { min: 3, max: 20 },
  cloudCover: { min: 0, max: 100 },
  // Short of 100: hiding the track has its own button.
  trackTransparency: { min: 0, max: 90 },
  sunPosition: { min: 0, max: 1 },
  sunSeason: { min: 0, max: 1 },
} as const;
/** Speed, in m/s, under which the paraglider keeps its last direction. */
export const MIN_DIRECTION_SPEED = 1.5;
/** How the paraglider leans. The real angle in the turns, up to a limit. */
export const MAX_BANK_DEG = 35;
/** Nose up or down, in degrees, for each m/s of vertical speed gained in one second. */
export const PITCH_PER_ACCELERATION = 25;
export const MAX_PITCH_DEG = 12;
/** The nose follows the change of vertical speed this much later, like the weight of the pilot, in seconds. */
export const PITCH_DELAY_S = 1.5;
/** Width of the average that hides the jolts of the GPS, in seconds. */
export const TILT_SMOOTHING_S = 1.5;

export const MAX_FILE_SIZE_MB = 20;

export const WARNING_DURATION_S = 8;
/** Time a message stays that only says an action succeeded. */
export const TOAST_DURATION_S = 4;
/** Time a finger holds a button to see its name, and the travel that cancels it. */
export const LONG_PRESS_MS = 450;
export const LONG_PRESS_MAX_MOVE_PX = 10;
/** The name stays a little after the finger, which may have covered it. */
export const TOOLTIP_AFTER_RELEASE_MS = 1200;
export const FULLSCREEN_HINT_DURATION_S = 3;

/** View behind the welcome screen: the Dent de Crolles, in the French Alps. */
export const WELCOME_VIEW = {
  longitude: 5.93,
  latitude: 45.262,
  height: 2300,
  headingDeg: 312,
  pitchDeg: -9,
} as const;

/** Maximum refresh rate of the displayed values. */
export const UI_REFRESH_HZ = 10;

/** Shortest part of the flight that the altitude profile can show, in seconds. */
export const PROFILE_MIN_SPAN_S = 30;
/** Zoom of the altitude profile for one wheel notch of 100 px. */
export const PROFILE_WHEEL_ZOOM = 1.25;

/** Movement of the wheel that zooms about 2.7 times. A notch is about 100 px. */
export const WHEEL_ZOOM_PX = 600;
/** Time constant of the wheel, in milliseconds: higher is softer but lags more. */
export const WHEEL_SMOOTHING_MS = 60;
/** The zoom is half as strong at this distance, and weaker beyond: it would cross a country in a few notches. */
export const ZOOM_FAR_M = 15_000;

/** Strength of the pinch: 1 makes the map as much larger as the fingers move apart. */
export const TOUCH_PINCH_POWER = 1.3;
/** Finger travel that zooms about 2.7 times, after a double tap. */
export const DOUBLE_TAP_ZOOM_PX = 130;
/** Tilt of the camera when two fingers slide up or down. */
export const TOUCH_TILT_DEG_PER_PX = 0.25;
/** Closest distance of the camera when the user zooms, in metres. */
export const ZOOM_MIN_DISTANCE_M = 4;
/** Farthest one: further, the camera leaves the region of the flight and its drags flip it over. */
export const ZOOM_MAX_DISTANCE_M = 300_000;
/**
 * A finger moves the map with the point under it, up to this distance to it, in heights of the camera above it.
 * Further, near the horizon, a few pixels would cross a valley.
 */
export const TOUCH_PAN_EXACT_HEIGHTS = 5;
/** The same from close to the ground, in metres. */
export const TOUCH_PAN_MIN_REACH_M = 1500;
/** Fingers this close to the paraglider, in pixels, zoom, turn and tilt around it rather than the ground. */
export const TOUCH_PARAGLIDER_RADIUS_PX = 90;
/** Finger travel needed to recognize a gesture with two fingers. */
export const TILT_MIN_MOVE_PX = 10;
/** Two fingers turn the map only after this angle, because a pinch always turns them a little. */
export const TWIST_MIN_DEG = 8;

/** Rotation speed of the camera when dragging (Cesium default: 1.77). */
export const MOUSE_ROTATE_RATE = 2.2;
export const TOUCH_ROTATE_RATE = 1.77;

/** Rendering density limit: sharper lines on phones without drawing every physical pixel. */
export const MAX_PIXEL_RATIO = 2;
/**
 * While the map moves, it is drawn less sharp if a frame takes longer than `slowMs`, and sharper again under
 * `fastMs`. `minShare` and `min` limit the loss: half of the full sharpness, and never less than `min` pixels
 * for a CSS pixel. The map is sharp again `restMs` after it stops.
 */
export const SHARPNESS = {
  slowMs: 25,
  fastMs: 18,
  step: 0.75,
  minShare: 0.5,
  min: 0.7,
  restMs: 400,
} as const;

/** Time constant of the mouse smoothing, in milliseconds: higher is softer but lags more. */
export const MOUSE_SMOOTHING_MS = 60;

/** Antialiasing samples of the map. On dense screens, two are enough and much faster. */
export const MSAA_SAMPLES = { normal: 4, dense: 2 } as const;

/** The map is only drawn when it changes. It still draws this long after an input of the user, this often. */
export const RENDER_AFTER_INPUT_MS = 1000;
export const RENDER_INPUT_INTERVAL_MS = 100;
/** And this often without any change, in case one was missed. */
export const RENDER_IDLE_INTERVAL_MS = 500;

/**
 * Detail of the map for each view. `error` is the accepted error in pixels: more is less detailed.
 * `haze` hides the distance, where `distantError` adds up to that many pixels to the error.
 */
export const VIEW_DETAILS = {
  /** Behind the welcome text: loading less leaves the network to the flight. */
  welcome: { error: 4, haze: 0.0006, distantError: 2 },
  normal: { error: 2, haze: 0.0006, distantError: 2 },
  /** The pilot looks at the horizon, so at many distant tiles. */
  pilot: { error: 2.5, haze: 0.0012, distantError: 8 },
} as const;
/** Directions loaded in advance around the view, on top of the current one. */
export const PRELOAD_DIRECTIONS = 5;
/** Tile detail of these directions, as a multiple of the normal error: 2 loads 4 times less. */
export const PRELOAD_ERROR_FACTOR = 2;
/** No preloading this long after the pointer or the keyboard was used: a pass would delay the interface. */
export const PRELOAD_QUIET_MS = 500;
/** Delay between two preloading passes, in milliseconds. */
export const PRELOAD_INTERVAL_MS = 150;
/** The same while the flight plays: the camera never stops, and each pass delays a frame. */
export const PRELOAD_PLAYING_INTERVAL_MS = 500;
/** Camera move, relative to its distance to the target, after which preloading starts again. */
export const PRELOAD_MOVE_RATIO = 0.15;
/**
 * Tiles kept in memory, for each million CSS pixels of the map. A full HD screen needs up to 1285 of them
 * with the directions loaded in advance.
 */
export const TILE_CACHE = { perMegapixel: 900, min: 500, max: 4000 } as const;

/** Longest side of the photo that a color is taken from, in pixels. */
export const PHOTO_MAX_SIZE_PX = 640;
/** Number of main colors offered from a photo. */
export const PHOTO_COLOR_COUNT = 5;
/** Colors closer than this are shades of the same one. Black and white are 441 apart. */
export const PHOTO_COLOR_MIN_DISTANCE = 60;
/** The color touched on a photo is averaged this far around the finger, in pixels. */
export const PHOTO_SAMPLE_RADIUS_PX = 2;

/** Heights above sea level, as colors: see `src/map/terrarium.ts`. */
export const TERRAIN_URL = 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp';
export const TERRAIN_CREDIT =
  '<a href="https://mapterhorn.com/attribution" target="_blank" rel="noopener">© Mapterhorn</a>';
/** Terrain squares on each side of a tile. */
export const TERRAIN_CELLS = 64;
/** An image of 512 pixels gives the heights of 8 x 8 tiles, 3 levels below. */
export const TERRAIN_SOURCE_SHIFT = 3;
/** Below this level, tiles are seen from kilometres away: images twice coarser are 4 times fewer. */
export const TERRAIN_FULL_DETAIL_LEVEL = 15;
/** Most detailed images used, about 3 m per pixel in the Alps. */
export const TERRAIN_MAX_SOURCE_LEVEL = 14;
export const TERRAIN_MAX_LEVEL = TERRAIN_MAX_SOURCE_LEVEL + TERRAIN_SOURCE_SHIFT;
export const TERRAIN_MAX_PENDING_TILES = 24;
/** Decoded images kept in memory, 1 MB each. */
export const TERRAIN_IMAGE_CACHE_SIZE = 48;

/**
 * Aerial photos of France. The layer without HR changes to a satellite image below level 13, with
 * other colors: the limit was visible on the map.
 */
export const IGN_URL =
  'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0' +
  '&LAYER=HR.ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM' +
  '&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';
export const IGN_CREDIT =
  '<a href="https://cartes.gouv.fr" target="_blank" rel="noopener">© IGN</a>';
export const IGN_MIN_LEVEL = 9;
export const IGN_MAX_LEVEL = 19;
/** Bounds of France, in degrees: mainland, West Indies, Guiana, Reunion and Mayotte. */
export const FRENCH_AREAS = [
  { west: -5.3, south: 41.3, east: 9.7, north: 51.2 },
  { west: -63.2, south: 14.3, east: -60.7, north: 18.2 },
  { west: -54.7, south: 2, east: -51.5, north: 5.9 },
  { west: 55.1, south: -21.5, east: 55.9, north: -20.8 },
  { west: 44.9, south: -13.1, east: 45.4, north: -12.5 },
] as const;

/** Satellite images of the world, and aerial photos of Switzerland. */
export const WORLD_IMAGERY_URL = 'https://tiles.mapterhorn.com/imagery/{z}/{x}/{y}.webp';
export const WORLD_IMAGERY_CREDIT =
  '<a href="https://mapterhorn.com/attribution" target="_blank" rel="noopener">' +
  'Copernicus, swisstopo</a>';
export const IMAGERY_MAX_LEVEL = 19;

/** Names of the places, from OpenStreetMap. The service has no limit of requests. */
export const PLACES_URL = 'https://tiles.openfreemap.org/planet';
export const PLACES_CREDIT =
  '<a href="https://openmaptiles.org" target="_blank" rel="noopener">© OpenMapTiles</a> ' +
  '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';
/**
 * Take-offs and landings of the French federation of free flight, under the Licence Ouverte. The whole
 * list is loaded, without a key or a limit of requests.
 */
export const FLYING_SITES_URL =
  'https://www.data.gouv.fr/api/1/datasets/r/d96c3264-c090-4cfc-9f11-5f0fe4df7da1';
export const FLYING_SITES_CREDIT =
  '<a href="https://federation.ffvl.fr" target="_blank" rel="noopener">© FFVL</a>';
/** The near tiles have every pass and summit, and the far ones only the main ones. */
export const PLACES_LEVELS = { near: 12, far: 10 } as const;
/** Tiles loaded on each side of the camera: about 7 km each for the near ones, and 28 km for the others. */
export const PLACES_TILE_RADIUS = 1;
/** Terrain level used to measure altitudes, above the level of the tile. */
export const PLACES_TERRAIN_SHIFT = 3;
/** The altitudes measured on the terrain are rounded, because they are not exact. */
export const SAMPLED_ALTITUDE_STEP_M = 10;
export const PLACES_RELOAD_DISTANCE_M = 2500;
export const PLACES_REFRESH_MS = 150;
/** Checks of whether a mountain hides a place, at each refresh: more would slow phones down. */
export const PLACES_MAX_CHECKS = 3;
export const PLACES_MAX_LABELS = 40;
export const PLACES_MAX_LABELS_PHONE = 18;
/** Height of the names above the ground, so that the terrain does not cut them. */
export const PLACE_LIFT_M = 25;
/**
 * Farthest distance of a name: `first` for the most important place of its area, whose rank is
 * `firstRank`, then less for each rank. `local` is for the places missing from the map of the region.
 */
export const PLACE_REACH_M = {
  takeoff: { first: 12_000, local: 12_000, firstRank: 1, decrease: 0 },
  landing: { first: 9_000, local: 9_000, firstRank: 1, decrease: 0 },
  city: { first: 80_000, local: 80_000, firstRank: 1, decrease: 0 },
  town: { first: 30_000, local: 15_000, firstRank: 11, decrease: 0.1 },
  peak: { first: 50_000, local: 6_000, firstRank: 1, decrease: 0.5 },
  lake: { first: 30_000, local: 6_000, firstRank: 1, decrease: 0 },
  pass: { first: 15_000, local: 5_000, firstRank: 1, decrease: 0.2 },
  village: { first: 14_000, local: 6_000, firstRank: 11, decrease: 0.06 },
  hamlet: { first: 2_500, local: 2_500, firstRank: 11, decrease: 0 },
} as const;
export const PLACE_COLORS = {
  takeoff: '#8ef29a',
  landing: '#ffb37a',
  city: '#ffffff',
  town: '#ffffff',
  village: '#ffffff',
  hamlet: '#ffffff',
  peak: '#fde68a',
  pass: '#fde68a',
  lake: '#bae6fd',
} as const;

/** When false, nothing about the weather is loaded or shown: the settings say "coming soon". */
export const SHOWS_CLOUDS: boolean = true;

/** Weather of the past. Free without a key, below 10,000 requests a day: one is sent for each flight. */
export const WEATHER_URL = 'https://historical-forecast-api.open-meteo.com/v1/forecast';
/** Less detailed, for the flights before the first year of the other one. */
export const WEATHER_ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive';
export const WEATHER_FIRST_YEAR = 2016;
export const WEATHER_CREDIT =
  '<a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>';
/** The position of the flight is rounded before it is sent, to about 10 km. */
export const WEATHER_GRID_DEG = 0.1;

/** Height that rising air needs to make a cloud, for each degree between its temperature and dew point. */
export const CLOUD_BASE_M_PER_DEGREE = 125;
/** Lowest base of the clouds above the valley. */
export const CLOUD_MIN_HEIGHT_M = 150;
/** Smallest height of the clouds above the highest point of the flight. */
export const CLOUD_CLEARANCE_M = 150;
/** Smallest height of the base of the low clouds above the camera. */
export const CLOUD_MIN_ABOVE_CAMERA_M = 600;
/** Below this difference between temperature and dew point, in degrees, low clouds are fog. */
export const FOG_MAX_SPREAD = 2.5;

/** Height of the biggest cumulus, from their base to their top. */
export const CLOUD_DEPTH_M = 900;
export const MIDDLE_CLOUDS_M = 4500;
export const MIDDLE_CLOUDS_MIN_GAP_M = 1500;
export const HIGH_CLOUDS_M = 9000;
/** Distance after which the low clouds are lost in the haze. */
export const CLOUD_REACH_M = 70_000;
/** Size of the square of clouds that repeats. */
export const CLOUD_NOISE_PERIOD_M = 64_000;
/** Readings along each line of sight through the low clouds: more is finer but slower. */
export const CLOUD_STEPS = 12;
/** Seen from higher, the clouds fade out: they would be on the ground. */
export const CLOUD_FADE_ALTITUDES_M = [9_000, 14_000] as const;

/**
 * Sky shown until the user changes it in the settings. The place of the sun is only used when it is imposed:
 * see `SunPlace`. This one is its highest point of the year in the north.
 */
export const DEFAULT_SKY = {
  showsClouds: true,
  weather: 'real',
  /** Percentage of the sky, only used when the weather is chosen by hand. */
  cloudCover: 40,
  usesFlightTime: true,
  sunPosition: 0.5,
  sunSeason: 1,
} as const;
/**
 * Chart that places the sun. The heights are in degrees, and the lowest one is already the night. The size
 * is the one of the drawing, in pixels, and the latitude serves until a flight is opened.
 */
export const SUN_CHART = {
  minHeight: -15,
  maxHeight: 90,
  width: 720,
  height: 360,
  keyStep: 2,
  latitude: 45.9,
} as const;
/** Altitude of the base of the low clouds that the user chooses in the settings. */
export const MANUAL_CLOUD_BASE_M = 2800;
/** Share of the chosen clouds above which a higher layer closes the sky. */
export const MANUAL_MIDDLE_FROM = 0.5;
/** Thin high clouds that go with any chosen cover. */
export const MANUAL_HIGH_COVER = 0.1;
/** Moment of the light behind the welcome screen: an afternoon of June. */
export const WELCOME_LIGHT_TIME = Date.UTC(2026, 5, 21, 15);
/** Light on the paraglider, by day and by night. A surface facing a light of π shows its own color. */
export const SUN_LIGHT_INTENSITY = 3.5;
export const NIGHT_LIGHT_INTENSITY = 1;
/** Light of the sky and of the ground on the paraglider, which keeps its shaded sides readable. */
export const MODEL_SKY_LIGHT_INTENSITY = 3;

/** Where the code is, for those who want to take part. */
export const AUTHOR = { text: 'Valentin Peltier', url: 'https://github.com/ValentinPeltier' };
/** Where the visitors write about their personal data. */
export const CONTACT_EMAIL = 'igc-3d@proton.me';
/** A plain link: nothing is loaded from this site before the visitor follows it. */
export const DONATION_URL = 'https://buymeacoffee.com/valentinpeltier';
/** Flight files opened on a device before it is asked, only once, for a donation. */
export const DONATION_PROMPT_LOADS = 10;
/** Leaves the time to see the flight before the popup covers it. */
export const DONATION_PROMPT_DELAY_MS = 1500;
/** Rockets behind that popup, in the colors of paraglider wings. */
export const FIREWORKS = {
  bursts: 9,
  intervalMs: 450,
  sparks: 56,
  lifeMs: 1600,
  colors: ['#facc15', '#f97316', '#38bdf8', '#f472b6', '#4ade80'],
} as const;
export const CLOUDFLARE_PRIVACY_URL = 'https://www.cloudflare.com/privacypolicy/';
export const CNIL_COMPLAINT_URL = 'https://www.cnil.fr/fr/plaintes';
export const REPOSITORY_URL = 'https://github.com/ValentinPeltier/igc-3d';
export const LICENCE = {
  text: 'MIT',
  url: 'https://opensource.org/license/mit',
} as const;

/** Video of the map: more frames or pixels would slow phones down. */
export const VIDEO_FRAMES_PER_SECOND = 30;
export const VIDEO_MAX_SIZE_PX = { touch: 1280, computer: 1920 } as const;
/** Width over height of the formats that do not follow the screen. */
export const VIDEO_RATIOS = {
  square: 1,
  classic: 4 / 3,
  portrait: 3 / 4,
  wide: 16 / 9,
  tall: 9 / 16,
} as const;
/** Short side of the video in these formats. */
export const VIDEO_SHORT_SIDE_PX = { touch: 720, computer: 1080 } as const;
/** In a frame smaller than this, the panels of the video are drawn smaller to keep the map in sight. */
export const VIDEO_PANELS_ROOM_PX = { width: 400, height: 500 } as const;
export const VIDEO_BITS_PER_SECOND = 8_000_000;
/** From 0, the best quality, to 10, the fastest. */
export const VIDEO_ENCODING_SPEED = 4;
/** Each of them keeps many frames in memory. */
export const VIDEO_MAX_WORKERS = 4;
/** A frame that stays longer comes from a pause of the map. */
export const VIDEO_MAX_FRAME_S = 0.5;
/** The values drawn on the video change less often than the map, and are slow to read. */
export const VIDEO_OVERLAY_REFRESH_MS = 200;

/** Name of the file that carries the settings to another device. */
export const SETTINGS_FILE_NAME = 'igc-3d-settings.json';

/** Share of each part of the loading in the bar of the loader, by the time it usually takes. They add up to 1. */
export const LOADING_WEIGHTS = { engine: 0.6, map: 0.3, glider: 0.1 } as const;
/** The loader leaves after this time, even if the map is not complete: a slow network must not hold the site. */
export const LOADER_MAX_MS = 15_000;
/**
 * While the loader is there, the map accepts this many times its usual error: it waits for far fewer tiles, and
 * the finer ones come once the site is shown.
 */
export const LOADER_DETAIL_FACTOR = 4;
/** How long the loader takes to fade into the site: soft, without making anyone wait. */
export const LOADER_FADE_MS = 400;

/** The script of Cloudflare Web Analytics, and the token of the site, which every visitor can read. */
export const AUDIENCE_SCRIPT_URL = 'https://static.cloudflareinsights.com/beacon.min.js';
export const AUDIENCE_TOKEN = 'e8c75f69a41f400bb16b563f04485321';
/** For how long an answer about the measurement counts, before the site asks again: 6 months. */
export const CONSENT_KEPT_DAYS = 182;
