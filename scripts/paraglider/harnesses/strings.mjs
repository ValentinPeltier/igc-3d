// The string harnesses, only straps and thin fabric, after the photos of their makers, without their logos.
import { trousers } from '../pilot.mjs';
import { extrude, intersect, outlineDistance, union } from '../shapes.mjs';
import { pilotBody, sewBothSides, smoothOutline } from './common.mjs';

/** Sling seen from the side: it goes around the back and under the buttocks. */
const BACK = smoothOutline([
  [-0.33, 0.67], [-0.46, 0.69], [-0.6, 0.62], [-0.6, 0.12], [-0.42, 0.06], [-0.1, 0.08], [-0.05, 0.27],
  [-0.19, 0.34], [-0.27, 0.5],
]);
/** Cradle under each thigh, apart from the sling. */
const LEG = smoothOutline([
  [0.06, 0.08], [0.21, 0.08], [0.25, 0.25], [0.23, 0.39], [0.14, 0.37], [0.07, 0.35], [0.03, 0.22],
]);
/** Width of the grey tape along the edges of the fabric. */
const TAPE = 0.016;

/** Thin fabric that lies on a part of the body, from just inside to just outside its surface. */
const fabric = (body) => (p) => {
  const depth = body(p);
  return Math.max(depth - 0.014, -0.006 - depth);
};

function neoString3() {
  const sling = intersect(0.004, fabric(pilotBody), extrude(BACK, () => 0.26, 0.012));
  const legs = intersect(0.004, fabric(trousers), extrude(LEG, () => 0.29, 0.012));
  // The legs stay apart from each other.
  const cradles = (p) => Math.max(legs(p), 0.03 - Math.abs(p[2]));
  const shell = union(sling, cradles);
  return {
    id: 'neo-string-3',
    shell,
    cell: 0.01,
    // The tape follows the outline of the sling, and of the cradles.
    regions: [
      {
        material: 'harnessTrim',
        field: ([x, y]) => -TAPE - Math.min(outlineDistance(BACK, x, y), outlineDistance(LEG, x, y)),
      },
    ],
    material: 'harnessShell',
    hasLegs: true,
    // The two pairs of adjusters on each side, which meet toward the front.
    details: [
      ...sewBothSides(shell, [[-0.3, 0.6, 0.19], [-0.37, 0.58, 0.19], [-0.45, 0.54, 0.16]], 0.012),
      ...sewBothSides(shell, [[-0.3, 0.6, 0.19], [-0.38, 0.52, 0.19], [-0.45, 0.45, 0.17]], 0.012),
      ...sewBothSides(shell, [[-0.17, 0.3, 0.2], [-0.26, 0.29, 0.2], [-0.37, 0.27, 0.19]], 0.012),
      ...sewBothSides(shell, [[-0.17, 0.3, 0.2], [-0.27, 0.23, 0.2], [-0.35, 0.18, 0.18]], 0.012),
    ],
  };
}

export const STRINGS = [neoString3()];
