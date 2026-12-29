import type { Smoothing } from './igc/types';
import type { ParagliderColors } from './map/paragliderModel';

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

/** Ground speed, in m/s, that only a flying paraglider reaches. */
export const FLYING_SPEED = 5;
/** Ground speed, in m/s, of a pilot on the ground. */
export const GROUND_SPEED = 2;

export const PLAYBACK_SPEEDS = [1, 2, 5, 10, 30, 60, 120] as const;
export const DEFAULT_PLAYBACK_SPEED = 30;

export const TRACK_WIDTH_PX = 3;
/** Part of the track shown at first: 'flown', 'full' or 'hidden'. */
export const DEFAULT_TRACK_MODE = 'flown';

/** Beyond this offset, the automatic altitude calibration is rejected. */
export const MAX_AUTO_OFFSET_M = 150;
/** Without terrain after this delay, the automatic altitude calibration gives up. */
export const TERRAIN_TIMEOUT_S = 15;
export const MANUAL_OFFSET_MIN_M = -300;
export const MANUAL_OFFSET_MAX_M = 300;

/** Camera position when following starts, in metres relative to the paraglider. */
export const FOLLOW_VIEW_OFFSET = { east: 0, north: -400, up: 150 } as const;

/** Eyes of the pilot, in metres from the origin of the 3D model. */
export const PILOT_EYES = { forward: -0.18, up: 1.118 } as const;
/** Angle seen by the pilot along the longest side of the screen. */
export const PILOT_FIELD_OF_VIEW_DEG = 80;
/** Nothing is drawn closer than this to the eyes of the pilot, in metres. */
export const PILOT_NEAR_M = 0.1;

export const PARAGLIDER_MODEL_PATH = 'models/paraglider.gltf';
/** Colors used until the user changes them in the settings. */
export const DEFAULT_COLORS: ParagliderColors = {
  sailColor: '#facc15',
  harnessColor: '#1f2937',
  helmetColor: '#f8fafc',
  clothesColor: '#b91c1c',
};
export const PARAGLIDER_MIN_PIXEL_SIZE = 64;
/** Speed, in m/s, under which the paraglider keeps its last direction. */
export const MIN_DIRECTION_SPEED = 1.5;

export const MAX_FILE_SIZE_MB = 20;

export const WARNING_DURATION_S = 8;
export const RECORDING_HINT_DURATION_S = 3;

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

/** Vertical speed that fills the bar under the readings, in m/s. */
export const VARIO_GAUGE_MAX = 5;

/** Shortest part of the flight that the altitude profile can show, in seconds. */
export const PROFILE_MIN_SPAN_S = 30;
/** Zoom of the altitude profile for one wheel notch of 100 px. */
export const PROFILE_WHEEL_ZOOM = 1.25;

/** Zoom speed of the mouse wheel and of the two-finger pinch (Cesium default: 5). */
export const MOUSE_ZOOM_FACTOR = 5;
export const TOUCH_ZOOM_FACTOR = 15;

/** Share of the zoom applied to a single wheel notch. Quick notches bring it up to 1. */
export const WHEEL_MIN_GAIN = 0.25;
/** Wheel movement that brings the zoom to its full strength (a notch is about 100 px). */
export const WHEEL_RAMP_PX = 400;
/** Time after which previous notches are mostly forgotten, in milliseconds. */
export const WHEEL_MEMORY_MS = 300;

/** Strength of the pinch in the free camera: 1 keeps the ground exactly under the fingers. */
export const TOUCH_PINCH_POWER = 1.3;
/** Finger travel that zooms about 2.7 times, after a double tap. */
export const DOUBLE_TAP_ZOOM_PX = 130;
/** Tilt of the camera when two fingers slide up or down. */
export const TOUCH_TILT_DEG_PER_PX = 0.25;
/** Closest distance of the camera for the touch zoom, in metres. */
export const TOUCH_MIN_DISTANCE_M = 4;
/** Finger travel needed to recognize a gesture with two fingers. */
export const TILT_MIN_MOVE_PX = 10;
/** Two fingers turn the map only after this angle, because a pinch always turns them a little. */
export const TWIST_MIN_DEG = 8;

/** Rotation speed of the camera when dragging (Cesium default: 1.77). */
export const MOUSE_ROTATE_RATE = 2.2;
export const TOUCH_ROTATE_RATE = 1.77;

/** Rendering density limit: sharper lines on phones without drawing every physical pixel. */
export const MAX_PIXEL_RATIO = 2;

/** Time constant of the mouse smoothing, in milliseconds: higher is softer but lags more. */
export const MOUSE_SMOOTHING_MS = 60;

/** Directions loaded in advance around the view, on top of the current one. */
export const PRELOAD_DIRECTIONS = 5;
/** Tile detail of these directions, as a multiple of the normal error: 2 loads 4 times less. */
export const PRELOAD_ERROR_FACTOR = 2;
/** Delay between two preloading passes, in milliseconds. */
export const PRELOAD_INTERVAL_MS = 150;
/** Camera move, relative to its distance to the target, after which preloading starts again. */
export const PRELOAD_MOVE_RATIO = 0.15;
/** Hidden tiles kept in memory. */
export const TILE_CACHE_SIZE = 500;
