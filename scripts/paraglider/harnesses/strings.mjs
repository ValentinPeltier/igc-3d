// The string harnesses, only straps and thin fabric, after the photos of their makers, without their logos.
import { jacket, thighs } from '../pilot.mjs';
import { extrude, intersect, outlineDistance, union } from '../shapes.mjs';
import { placeOnHarness } from '../harness.mjs';
import { createBand } from '../surface.mjs';
import { onSide } from '../vector.mjs';
import { pilotBody, sewBothSides, smoothOutline } from './common.mjs';

/** Sling seen from the side: it goes around the lower back, under the arms, and under the buttocks. */
const BACK = smoothOutline([
  [-0.3, 0.54], [-0.44, 0.6], [-0.6, 0.56], [-0.6, 0.12], [-0.42, 0.06], [-0.1, 0.08], [-0.05, 0.27],
  [-0.19, 0.34],
]);
/** Cradle under each thigh, apart from the sling. */
const LEG = smoothOutline([
  [0.05, 0.22], [0.2, 0.24], [0.23, 0.39], [0.14, 0.37], [0.05, 0.34], [0.02, 0.27],
]);
/** Width of the grey tape along the edges of the fabric. */
const TAPE = 0.016;

/** Where the tapes start, on the loop that goes around the bottom of the carabiner. */
const HANG = [-0.045, 0.64, 0.195];
/** Where the grey edges of the cradle go on the right side: its front on both sides of the thigh, and its back. */
const CRADLE_ENDS = [
  [0.2, 0.375, 0.232],
  [0.06, 0.33, 0.215],
  [0.17, 0.39, 0.07],
];
/** Points of the sling that the right carabiner holds: its grey top edge, then the fan of black adjusters. */
const SLING_EDGE = [-0.43, 0.57, 0.23];
const SLING_ADJUSTERS = [
  [-0.39, 0.53, 0.22],
  [-0.34, 0.46, 0.22],
  [-0.26, 0.38, 0.22],
];

/** Flat tape from each carabiner to a point of the right side and its mirror. */
const hangingTapes = (material, ends, width) =>
  [-1, 1].flatMap((side) =>
    ends.map((end) => ({
      material,
      mesh: createBand([HANG, end].map((point) => onSide(point, side)), [[0, 0, side], [0, 0, side]], width, 0.004),
    })),
  );

/** Thin fabric that lies on a part of the body, from just inside to just outside its surface. */
const fabric = (body) => (p) => {
  const depth = body(p);
  return Math.max(depth - 0.014, -0.006 - depth);
};

function neoString3() {
  const sling = intersect(0.004, fabric(pilotBody), extrude(BACK, () => 0.26, 0.012));
  const legs = intersect(0.004, fabric(thighs), extrude(LEG, () => 0.29, 0.012));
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
    isString: true,
    details: [
      ...hangingTapes('harnessTrim', [...CRADLE_ENDS, placeOnHarness(SLING_EDGE, shell)], 0.014),
      ...hangingTapes('webbing', SLING_ADJUSTERS.map((point) => placeOnHarness(point, shell)), 0.012),
      // Each thin shoulder strap comes up the back from the top of the sling.
      ...sewBothSides(jacket, [[-0.45, 0.52, 0.11], [-0.46, 0.7, 0.105], [-0.41, 0.8, 0.1]], 0.012, 0.003),
      // The lower adjuster of each side, a V whose point is at the front edge of the sling.
      ...sewBothSides(shell, [[-0.17, 0.3, 0.2], [-0.26, 0.29, 0.2], [-0.37, 0.27, 0.19]], 0.012),
      ...sewBothSides(shell, [[-0.17, 0.3, 0.2], [-0.27, 0.23, 0.2], [-0.35, 0.18, 0.18]], 0.012),
    ],
  };
}

export const STRINGS = [neoString3()];
