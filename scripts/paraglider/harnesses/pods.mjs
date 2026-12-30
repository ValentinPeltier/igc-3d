// The cocoon harnesses, whose pod hides the legs, after the photos of their makers, without their logos.
import { torso } from '../pilot.mjs';
import { blend, carve, extrude, inflate, union } from '../shapes.mjs';
import { loft, reserveHandle, sew, sewBothSides } from './common.mjs';

/** Where the chest and the arms come out of the pod. */
const OPENING = [
  [-0.27, 0.45],
  [0.02, 0.5],
  [0.05, 1.2],
  [-0.3, 1.2],
  [-0.32, 0.8],
];

/** Pod around the hips and the legs, with a fairing behind the back. */
const podShell = (pod, fairing) =>
  carve(
    0.014,
    blend(0.04, loft(pod), loft(fairing, 2.3), inflate(torso, 0.026)),
    union(inflate(torso, -0.012), extrude(OPENING, () => 0.15, 0.03)),
  );

function delight5() {
  const smooth = podShell(
    [
      [-0.46, 0.2, 0.56, 0.1], [-0.36, 0.08, 0.6, 0.18], [-0.18, 0.04, 0.53, 0.215], [0.05, 0.07, 0.5, 0.215],
      [0.35, 0.11, 0.48, 0.19], [0.65, 0.15, 0.43, 0.145], [0.95, 0.19, 0.37, 0.095], [1.16, 0.23, 0.31, 0.03],
    ],
    [
      [-0.86, 0.6, 0.66, 0.02], [-0.72, 0.44, 0.74, 0.1], [-0.56, 0.24, 0.83, 0.17], [-0.42, 0.15, 0.85, 0.195],
      [-0.3, 0.2, 0.72, 0.19], [-0.2, 0.25, 0.55, 0.12],
    ],
  );
  // Inflated ribs along the fairing.
  const shell = ([x, y, z]) => smooth([x, y, z]) - (x < -0.36 ? 0.006 * Math.abs(Math.sin((y - 0.12 * x) * 46)) : 0);
  /** Front edge of the white and colored sides, which slants back toward the shoulders. */
  const front = (y) => -0.14 - 0.5 * (y - 0.25);
  return {
    id: 'supair-delight-5',
    shell,
    bounds: [[-0.9, 0.0, -0.26], [1.2, 0.9, 0.26]],
    regions: [
      { material: 'harnessShell', field: ([x, y]) => front(y) - x },
      { material: 'harnessStripe', field: ([x, y]) => Math.max(Math.abs(y - 0.48 - 0.1 * (x + 0.4)) - 0.032, -0.62 - x) },
      // White over the shoulders, and along the front edge of the sides.
      { material: 'harnessPanel', field: ([x, y]) => Math.min(0.66 + 0.16 * (x + 0.5) - y, front(y) - 0.09 - x) },
    ],
    material: 'harnessFairing',
    hasLegs: false,
    details: [
      ...sewBothSides(shell, [[-0.05, 0.4, 0.2], [0.3, 0.38, 0.19], [0.7, 0.33, 0.14], [1.05, 0.28, 0.06]], 0.01),
      reserveHandle(shell, -0.09, 0.22, 0.23),
    ],
  };
}

function lightness4() {
  const shell = podShell(
    [
      [-0.46, 0.22, 0.54, 0.09], [-0.36, 0.1, 0.57, 0.17], [-0.18, 0.06, 0.52, 0.21], [0.05, 0.08, 0.5, 0.215],
      [0.35, 0.11, 0.47, 0.18], [0.65, 0.15, 0.41, 0.135], [0.95, 0.19, 0.35, 0.09], [1.18, 0.23, 0.31, 0.04],
    ],
    [
      [-0.98, 0.62, 0.66, 0.015], [-0.8, 0.5, 0.73, 0.07], [-0.6, 0.3, 0.8, 0.13], [-0.45, 0.18, 0.8, 0.165],
      [-0.3, 0.24, 0.68, 0.17], [-0.2, 0.28, 0.52, 0.11],
    ],
  );
  return {
    id: 'advance-lightness-4',
    shell,
    bounds: [[-1.02, 0.02, -0.26], [1.23, 0.86, 0.26]],
    // The tail fairing and the tip of the nose have the color.
    regions: [
      { material: 'harnessAccent', field: ([x, y]) => x + 0.33 + 0.35 * (y - 0.45) },
      { material: 'harnessAccent', field: ([x]) => 1.03 - x },
    ],
    material: 'harnessShell',
    hasLegs: false,
    details: [
      ...sewBothSides(shell, [[-0.25, 0.34, 0.21], [0.1, 0.38, 0.21], [0.5, 0.33, 0.15], [0.95, 0.27, 0.08]], 0.009),
      reserveHandle(shell, -0.09, 0.22, 0.23),
    ],
  };
}

function genieLite3() {
  const smooth = podShell(
    [
      [-0.47, 0.2, 0.55, 0.1], [-0.36, 0.08, 0.58, 0.18], [-0.18, 0.05, 0.53, 0.215], [0.05, 0.07, 0.51, 0.22],
      [0.35, 0.1, 0.5, 0.195], [0.65, 0.13, 0.46, 0.16], [0.92, 0.17, 0.41, 0.125], [1.08, 0.21, 0.37, 0.08],
      [1.14, 0.25, 0.33, 0.04],
    ],
    [
      [-0.8, 0.58, 0.68, 0.035], [-0.68, 0.42, 0.79, 0.1], [-0.54, 0.24, 0.86, 0.155], [-0.41, 0.16, 0.86, 0.18],
      [-0.29, 0.22, 0.7, 0.175], [-0.2, 0.26, 0.54, 0.11],
    ],
  );
  const shell = ([x, y, z]) => smooth([x, y, z]) - (x < -0.46 ? 0.005 * Math.abs(Math.sin(y * 52)) : 0);
  return {
    id: 'gin-genie-lite-3',
    shell,
    bounds: [[-0.84, 0.01, -0.26], [1.18, 0.91, 0.26]],
    regions: [
      { material: 'harnessNose', field: ([x]) => 0.86 - x },
      // Red inside, around the chest.
      { material: 'harnessLining', field: ([x, y]) => Math.max(-0.33 - x, x - 0.06, 0.45 - y) },
    ],
    material: 'harnessShell',
    hasLegs: false,
    details: [
      ...sewBothSides(shell, [[-0.4, 0.4, 0.2], [0.0, 0.34, 0.22], [0.45, 0.33, 0.18], [0.86, 0.29, 0.13]], 0.009),
      // Cockpit on the top of the pod.
      { material: 'webbing', mesh: sew(shell, [[0.12, 0.52, 0], [0.24, 0.51, 0], [0.38, 0.5, 0]], 0.13, 0.03) },
      reserveHandle(shell, -0.09, 0.22, 0.23),
    ],
  };
}

export const PODS = [delight5(), lightness4(), genieLite3()];
