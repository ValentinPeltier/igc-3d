// The full face helmet, in the style of the Charly Insider: a round back, a chin bar that reaches forward and a
// wide opening in front of the eyes.
import { outlineDistance } from '../shapes.mjs';
import { fromHead, smoothStep } from './common.mjs';
import { cutMesh, meshSurface } from './loft.mjs';

/** Width of the dark rim along the lower edge and around the window, in metres. */
const RIM = 0.007;

/** Sections from the back to the front: forward, top, bottom, half width. */
const SECTIONS = [
  [-0.158, 0.008, 0.006, 0.001],
  [-0.151, 0.062, -0.052, 0.058],
  [-0.12, 0.118, -0.092, 0.097],
  [-0.06, 0.153, -0.11, 0.119],
  [0.01, 0.158, -0.121, 0.124],
  [0.07, 0.137, -0.127, 0.116],
  [0.115, 0.094, -0.129, 0.101],
  [0.145, 0.048, -0.129, 0.083],
  [0.172, -0.048, -0.125, 0.064],
  [0.197, -0.064, -0.117, 0.045],
  [0.209, -0.08, -0.105, 0.022],
  [0.212, -0.092, -0.094, 0.001],
];

/** Outline of the opening seen from the side: it goes far back beside the eyes. */
const WINDOW = [
  [0.3, 0.063],
  [0.118, 0.061],
  [0.055, 0.048],
  [0.022, 0.016],
  [0.02, -0.012],
  [0.044, -0.04],
  [0.11, -0.055],
  [0.3, -0.064],
];
const WINDOW_HALF_WIDTH = 0.096;

/** Negative in the window, and grows away from its edge. */
function window(p) {
  const [forward, up, across] = fromHead(p);
  return Math.max(outlineDistance(WINDOW, forward, up), Math.abs(across) - WINDOW_HALF_WIDTH);
}

/** Height above the lower edge, under which the neck goes in: it rises behind the ears. */
const aboveEdge = (p) => {
  const [forward, up] = fromHead(p);
  return up + 0.116 - 0.022 * smoothStep(0.02, -0.1, forward);
};

/** Two air intakes on the chin bar and two on the top. */
const VENTS = [
  [[0.168, -0.086, 0.028], [0.152, -0.09, 0.062]],
  [[0.07, 0.137, 0.028], [0.025, 0.155, 0.036]],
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
  const lining = meshSurface(SECTIONS, { sections: 3, around: 32, size: 0.93, inward: true });
  return [
    ...cutMesh(shell, holes, [{ material: 'helmetTrim', field: rim }, { material: 'helmetTrim', field: vents }], 'helmet'),
    ...cutMesh(lining, holes, [], 'earPads'),
  ];
}

