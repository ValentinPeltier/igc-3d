// The full face helmet, in the style of the Charly Insider: a round back, a chin bar that reaches forward and a
// wide opening in front of the eyes.
import { outlineDistance } from '../shapes.mjs';
import { fromHead, smoothStep } from './common.mjs';
import { cutMesh, meshSurface } from './loft.mjs';

/** Width of the dark rim along the lower edge and around the window, in metres. */
const RIM = 0.007;
/** The inside lies against the shell: further in, the sky showed through the gap along the edges. */
const LINING_SIZE = 0.99;

/** Sections from the back to the front: forward, top, bottom, half width. */
const SECTIONS = [
  [-0.142, 0.008, 0.006, 0.001],
  [-0.136, 0.058, -0.05, 0.052],
  [-0.108, 0.11, -0.087, 0.086],
  [-0.055, 0.142, -0.104, 0.105],
  [0.009, 0.147, -0.114, 0.11],
  [0.062, 0.128, -0.119, 0.103],
  [0.102, 0.09, -0.121, 0.09],
  [0.129, 0.047, -0.121, 0.074],
  [0.153, -0.045, -0.117, 0.057],
  [0.175, -0.06, -0.11, 0.04],
  [0.186, -0.075, -0.099, 0.02],
  [0.189, -0.087, -0.089, 0.001],
];

/** Outline of the opening seen from the side: it goes far back beside the eyes. */
const WINDOW = [
  [0.3, 0.059],
  [0.108, 0.057],
  [0.052, 0.045],
  [0.022, 0.016],
  [0.02, -0.012],
  [0.042, -0.038],
  [0.1, -0.052],
  [0.3, -0.06],
];
const WINDOW_HALF_WIDTH = 0.089;

/** Negative in the window, and grows away from its edge. */
function window(p) {
  const [forward, up, across] = fromHead(p);
  return Math.max(outlineDistance(WINDOW, forward, up), Math.abs(across) - WINDOW_HALF_WIDTH);
}

/** Height above the lower edge, under which the neck goes in: it rises behind the ears. */
const aboveEdge = (p) => {
  const [forward, up] = fromHead(p);
  return up + 0.11 - 0.02 * smoothStep(0.02, -0.1, forward);
};

/** Two air intakes on the chin bar and two on the top. */
const VENTS = [
  [[0.149, -0.081, 0.025], [0.135, -0.085, 0.055]],
  [[0.062, 0.128, 0.025], [0.022, 0.144, 0.032]],
];

/** Negative within 7 mm of a slot, on both sides. */
function vents(p) {
  const [forward, up, across] = fromHead(p);
  const point = [forward, up, Math.abs(across)];
  return Math.min(
    ...VENTS.map(([from, to]) => {
      const axis = to.map((value, index) => value - from[index]);
      const along = point.reduce((sum, value, index) => sum + (value - from[index]) * axis[index], 0);
      const ratio = Math.min(Math.max(along / Math.hypot(...axis) ** 2, 0), 1);
      return Math.hypot(...point.map((value, index) => value - from[index] - axis[index] * ratio));
    }),
  ) - 0.007;
}

const holes = (p) => Math.min(window(p), aboveEdge(p));

export function createFullFace() {
  const rim = (p) => Math.min(aboveEdge(p), window(p)) - RIM;
  const shell = meshSurface(SECTIONS, { around: 56 });
  const lining = meshSurface(SECTIONS, { sections: 3, around: 32, size: LINING_SIZE, inward: true });
  return [
    ...cutMesh(shell, holes, [{ material: 'helmetTrim', field: rim }, { material: 'helmetTrim', field: vents }], 'helmet'),
    ...cutMesh(lining, holes, [], 'earPads'),
  ];
}

