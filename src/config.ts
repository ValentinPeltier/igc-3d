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

/** Vertical speed change between two points, in m/s, that reveals a GPS altitude error. */
export const SPIKE_MIN_SPEED_CHANGE = 8;
/** Longest altitude error that can be corrected, in seconds. */
export const SPIKE_MAX_DURATION_S = 20;
/** Number of points used to measure the vertical speed before and after an error. */
export const SPIKE_CONTEXT_POINTS = 3;
/** Speed mismatch, in m/s, under which the altitude is considered back to normal. */
export const SPIKE_GOOD_MISMATCH = 1;
/** Speed mismatch, in m/s, above which the change is a real manoeuvre and is kept. */
export const SPIKE_MAX_MISMATCH = 6;

/** Width of the path smoothing, in seconds: higher is smoother but cuts tight turns. */
export const PATH_SMOOTHING_S = 2;
/** The smoothed path never moves away from the recorded points by more than this, in metres. */
export const PATH_MAX_SHIFT_M = 3;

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

/** Path of the 3D model, or null to show a yellow point. */
export const PARAGLIDER_MODEL_PATH: string | null = 'models/paraglider.gltf';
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

/** Zoom speed of the mouse wheel and of the two-finger pinch (Cesium default: 5). */
export const MOUSE_ZOOM_FACTOR = 5;
export const TOUCH_ZOOM_FACTOR = 15;

/** Share of the zoom applied to a single wheel notch. Quick notches bring it up to 1. */
export const WHEEL_MIN_GAIN = 0.25;
/** Wheel movement that brings the zoom to its full strength (a notch is about 100 px). */
export const WHEEL_RAMP_PX = 400;
/** Time after which previous notches are mostly forgotten, in milliseconds. */
export const WHEEL_MEMORY_MS = 300;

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
