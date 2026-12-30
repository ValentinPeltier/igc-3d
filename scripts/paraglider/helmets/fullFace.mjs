// The full face helmet: a round shell with a chin bar, and an open window in front of the sunglasses.
import { around, build } from '../build.mjs';
import { HEAD, head } from '../pilot.mjs';
import { blend, carve, ellipsoid, inflate, intersect, union } from '../shapes.mjs';
import { atHead, fromHead, slots, smoothStep, worn } from './common.mjs';

/** Width of the dark rim along the lower edge and around the window, in metres. */
const RIM = 0.007;

const shell = blend(
  0.04,
  ellipsoid(atHead(-0.008, 0.022), [0.15, 0.142, 0.124]),
  // The chin bar.
  ellipsoid(atHead(0.04, -0.062), [0.122, 0.072, 0.112]),
  ellipsoid(atHead(-0.035, -0.04), [0.115, 0.09, 0.115]),
);

/** Height above the lower edge, which is a little higher behind the neck. */
const aboveBottom = (p) => {
  const [forward, up] = fromHead(p);
  return up + 0.122 - 0.022 * smoothStep(0.02, -0.08, forward);
};

/** Window seen from the front, with round corners, which curves down on the sides. */
function windowHole(p) {
  const [forward, up, across] = fromHead(p);
  const round = 0.028;
  const high = Math.abs(up - 0.008 + 0.9 * across * across) - 0.052 + round;
  const wide = Math.abs(across) - 0.094 + round;
  const outline = Math.hypot(Math.max(high, 0), Math.max(wide, 0)) + Math.min(Math.max(high, wide), 0) - round;
  return Math.max(outline, 0.03 - forward);
}

const helmet = carve(
  0.008,
  intersect(0.01, shell, (p) => -aboveBottom(p)),
  windowHole,
);

/** Two air intakes on the chin bar and two on the top. */
const VENTS = slots(
  [
    [[0.15, -0.075, 0.018], [0.14, -0.078, 0.05]],
    [[0.06, 0.155, 0.035], [0.015, 0.165, 0.042]],
  ],
  0.009,
);

export function createFullFace() {
  return build(union(worn, helmet), helmet, around(HEAD, 0.25), 0.0065, {
    cover: inflate(head.face, -0.002),
    regions: [
      { material: 'helmetTrim', field: (p) => Math.min(aboveBottom(p) - RIM, windowHole(p) - RIM) },
      { material: 'helmetTrim', field: VENTS },
    ],
    material: 'helmet',
  });
}
