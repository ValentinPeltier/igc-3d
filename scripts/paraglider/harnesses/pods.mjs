// The cocoon harnesses, whose pod hides the legs, after the photos of their makers, without their logos.
import { blend, carve, extrude, inflate, union } from '../shapes.mjs';
import { loft, podBody, reserveHandle, sew, sewBothSides } from './common.mjs';

/** Where the chest and the arms come out of the pod. */
const OPENING = [
  [-0.36, 0.45],
  [0.02, 0.5],
  [0.05, 1.2],
  [-0.6, 1.2],
  [-0.55, 0.74],
];

/**
 * Pod around the hips and the legs, with a fairing behind the back. In flight, the top of the cover of the legs is
 * about as high as the top of the tail, and runs down to the nose.
 */
const podShell = (pod, fairing) =>
  carve(
    0.014,
    blend(0.04, loft(pod), loft(fairing, 2.3), inflate(podBody.torso, 0.026)),
    union(inflate(podBody.torso, -0.012), extrude(OPENING, () => 0.15, 0.03)),
  );

function delight5() {
  const smooth = podShell(
    [
      [-0.46, 0.17, 0.58, 0.12], [-0.36, 0.06, 0.62, 0.19], [-0.18, 0.02, 0.68, 0.232], [-0.04, 0.03, 0.742, 0.234], [0.1, 0.04, 0.715, 0.218],
      [0.35, 0.08, 0.645, 0.19], [0.65, 0.13, 0.58, 0.165], [0.92, 0.18, 0.54, 0.14], [1.1, 0.23, 0.46, 0.11],
      [1.18, 0.28, 0.39, 0.05],
    ],
    [
      [-1.15, 0.6, 0.72, 0.05], [-1.09, 0.53, 0.76, 0.11], [-0.9, 0.38, 0.8, 0.15], [-0.65, 0.22, 0.83, 0.185],
      [-0.45, 0.13, 0.81, 0.2], [-0.3, 0.2, 0.72, 0.19], [-0.2, 0.25, 0.55, 0.12],
    ],
  );
  // Inflated ribs along the fairing.
  const shell = ([x, y, z]) => smooth([x, y, z]) - (x < -0.36 ? 0.006 * Math.abs(Math.sin((y - 0.12 * x) * 46)) : 0);
  /** Front edge of the white and colored sides, which slants back toward the shoulders. */
  const front = (y) => -0.14 - 0.5 * (y - 0.25);
  return {
    id: 'supair-delight-5',
    shell,
    bounds: [[-1.19, -0.03, -0.27], [1.23, 0.93, 0.27]],
    regions: [
      { material: 'harnessShell', field: ([x, y]) => front(y) - x },
      { material: 'harnessStripe', field: ([x, y]) => Math.max(Math.abs(y - 0.48 - 0.1 * (x + 0.4)) - 0.032, -0.62 - x) },
      // White over the shoulders, and along the front edge of the sides.
      { material: 'harnessPanel', field: ([x, y]) => Math.min(0.7 + 0.12 * (x + 0.5) - y, front(y) - 0.09 - x) },
    ],
    material: 'harnessFairing',
    hasLegs: false,
    details: [
      ...sewBothSides(shell, [[-0.05, 0.4, 0.2], [0.3, 0.38, 0.19], [0.7, 0.36, 0.17], [1.05, 0.34, 0.13]], 0.01),
      reserveHandle(shell, -0.09, 0.22, 0.23),
    ],
  };
}

function lightness4() {
  const shell = podShell(
    [
      [-0.46, 0.18, 0.57, 0.11], [-0.36, 0.07, 0.6, 0.18], [-0.18, 0.03, 0.68, 0.23], [-0.04, 0.045, 0.742, 0.232], [0.1, 0.05, 0.715, 0.215],
      [0.35, 0.08, 0.64, 0.18], [0.65, 0.13, 0.57, 0.15], [0.95, 0.18, 0.52, 0.125], [1.14, 0.21, 0.45, 0.1],
      [1.22, 0.26, 0.39, 0.05],
    ],
    [
      // The tail is cut off: a tall flat end, and a top that rises to a hump behind the head.
      [-1.15, 0.5, 0.73, 0.075], [-1.11, 0.47, 0.745, 0.105], [-0.92, 0.38, 0.79, 0.135], [-0.65, 0.25, 0.83, 0.165],
      [-0.5, 0.19, 0.83, 0.175], [-0.4, 0.18, 0.78, 0.175], [-0.3, 0.23, 0.68, 0.17], [-0.2, 0.28, 0.52, 0.11],
    ],
  );
  return {
    id: 'advance-lightness-4',
    shell,
    bounds: [[-1.21, -0.02, -0.27], [1.27, 0.95, 0.27]],
    // The tail fairing and the tip of the nose have the color.
    regions: [
      // Its lower edge runs gently from the shoulders, then steeply down to the underside.
      {
        material: 'harnessAccent',
        field: ([x, y]) => Math.max(x + 0.4, 0.565 + Math.min(0.36 * (x + 0.74), 1.06 * (x + 0.74)) - y),
      },
      { material: 'harnessAccent', field: ([x]) => 1.08 - x },
    ],
    material: 'harnessShell',
    hasLegs: false,
    details: [
      ...sewBothSides(shell, [[-0.25, 0.34, 0.21], [0.1, 0.38, 0.21], [0.5, 0.33, 0.15], [0.95, 0.32, 0.13]], 0.009),
      reserveHandle(shell, -0.09, 0.22, 0.23),
    ],
  };
}

function genieLite3() {
  const smooth = podShell(
    [
      [-0.47, 0.2, 0.55, 0.1], [-0.36, 0.08, 0.58, 0.18], [-0.18, 0.05, 0.68, 0.23], [-0.04, 0.06, 0.742, 0.232], [0.1, 0.07, 0.71, 0.215],
      [0.35, 0.1, 0.63, 0.19], [0.65, 0.13, 0.55, 0.155], [0.92, 0.17, 0.48, 0.125], [1.08, 0.21, 0.39, 0.08],
      [1.14, 0.25, 0.33, 0.04],
    ],
    [
      [-1.08, 0.61, 0.72, 0.05], [-1.02, 0.53, 0.76, 0.1], [-0.85, 0.41, 0.8, 0.13], [-0.62, 0.25, 0.82, 0.16],
      [-0.43, 0.16, 0.81, 0.18], [-0.29, 0.22, 0.68, 0.175], [-0.2, 0.26, 0.54, 0.11],
    ],
  );
  const shell = ([x, y, z]) => smooth([x, y, z]) - (x < -0.46 ? 0.005 * Math.abs(Math.sin(y * 52)) : 0);
  return {
    id: 'gin-genie-lite-3',
    shell,
    bounds: [[-1.12, 0.01, -0.26], [1.18, 0.93, 0.26]],
    regions: [
      { material: 'harnessNose', field: ([x]) => 0.86 - x },
      // Red inside, around the chest.
      { material: 'harnessLining', field: ([x, y, z]) => Math.max(-0.33 - x, x - 0.06, 0.45 - y, Math.abs(z) - 0.17) },
    ],
    material: 'harnessShell',
    hasLegs: false,
    details: [
      ...sewBothSides(shell, [[-0.4, 0.4, 0.2], [0.0, 0.34, 0.22], [0.45, 0.33, 0.18], [0.86, 0.29, 0.13]], 0.009),
      // Cockpit on the top of the pod.
      { material: 'webbing', mesh: sew(shell, [[0.14, 0.71, 0], [0.26, 0.67, 0], [0.4, 0.64, 0]], 0.13, 0.03) },
      reserveHandle(shell, -0.09, 0.22, 0.23),
    ],
  };
}

export const PODS = [delight5(), lightness4(), genieLite3()];
