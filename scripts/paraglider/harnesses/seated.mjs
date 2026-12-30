// The seated harnesses, after the photos of their makers, without their logos.
import { outlineDistance } from '../shapes.mjs';
import { smoothStep } from '../vector.mjs';
import { reserveHandle, seatedShell, sewBothSides, smoothOutline } from './common.mjs';

/** Space for the pilot, above the seat and in front of the back. */
const OPENING = [
  [-0.11, 0.33],
  [0.5, 0.42],
  [0.5, 1.2],
  [-0.3, 1.2],
  [-0.33, 0.82],
];
const openingLine = smoothOutline(OPENING);
const hips = (wide, narrow) => ([, y]) =>
  wide - (wide - narrow) * smoothStep(0.42, 0.68, y) - 0.03 * smoothStep(0.2, 0.0, y);

function access3() {
  const shell = seatedShell(
    [
      [-0.385, 0.84], [-0.47, 0.8], [-0.52, 0.68], [-0.535, 0.5], [-0.56, 0.34], [-0.565, 0.18], [-0.52, 0.06],
      [-0.4, -0.01], [-0.22, -0.02], [-0.06, 0.0], [0.07, 0.07], [0.16, 0.17], [0.205, 0.29], [0.195, 0.365],
      [0.13, 0.395], [0.05, 0.425], [-0.04, 0.485], [-0.12, 0.6], [-0.21, 0.7], [-0.3, 0.8],
    ],
    OPENING,
    hips(0.232, 0.172),
  );
  return {
    id: 'supair-access-3',
    shell,
    // The large protector under the seat and behind the hips, then a stripe up the back.
    regions: [
      { material: 'harnessProtector', field: ([x, y]) => y - 0.14 - 0.2 * smoothStep(-0.25, -0.5, x) },
      { material: 'harnessStripe', field: ([x, , z]) => Math.max(x + 0.32, Math.abs(z - 0.075) - 0.028) },
    ],
    material: 'harnessShell',
    hasLegs: true,
    details: [
      ...sewBothSides(shell, [[-0.5, 0.36, 0.2], [-0.35, 0.27, 0.23], [-0.15, 0.2, 0.23], [0.08, 0.21, 0.21]], 0.012),
      ...sewBothSides(shell, [[-0.53, 0.3, 0.1], [-0.54, 0.55, 0.12], [-0.48, 0.74, 0.11]]),
      reserveHandle(shell, -0.04, 0.24, 0.24),
    ],
  };
}

function success5() {
  const shell = seatedShell(
    [
      [-0.385, 0.84], [-0.47, 0.79], [-0.51, 0.65], [-0.505, 0.5], [-0.485, 0.33], [-0.45, 0.17], [-0.37, 0.06],
      [-0.24, 0.0], [-0.08, 0.0], [0.06, 0.06], [0.16, 0.17], [0.205, 0.29], [0.19, 0.365], [0.12, 0.4],
      [0.02, 0.45], [-0.1, 0.57], [-0.2, 0.7], [-0.3, 0.8],
    ],
    OPENING,
    hips(0.222, 0.17),
  );
  return {
    id: 'advance-success-5',
    shell,
    // The colored fabric covers the back; the seat in front of the slanted zip is black.
    regions: [
      { material: 'harnessProtector', field: ([x, y]) => Math.max(y - 0.135, -0.36 - x) },
      { material: 'harnessSeat', field: ([x, y]) => -(x + 0.17 + 0.55 * (y - 0.25)) },
    ],
    material: 'harnessShell',
    hasLegs: true,
    details: [
      ...sewBothSides(shell, [[-0.34, 0.74, 0.16], [-0.25, 0.55, 0.19], [-0.16, 0.38, 0.215], [-0.07, 0.2, 0.21], [0.0, 0.07, 0.19]], 0.011),
      ...sewBothSides(shell, [[-0.47, 0.4, 0.18], [-0.37, 0.44, 0.21], [-0.27, 0.5, 0.2]]),
      reserveHandle(shell, -0.02, 0.27, 0.23),
    ],
  };
}

function verso4() {
  const shell = seatedShell(
    [
      [-0.38, 0.835], [-0.455, 0.79], [-0.495, 0.66], [-0.495, 0.48], [-0.46, 0.3], [-0.38, 0.13], [-0.27, 0.0],
      [-0.15, -0.06], [-0.02, -0.035], [0.08, 0.06], [0.165, 0.18], [0.205, 0.3], [0.19, 0.37], [0.1, 0.41],
      [-0.02, 0.48], [-0.14, 0.63], [-0.25, 0.76],
    ],
    OPENING,
    hips(0.22, 0.17),
  );
  return {
    id: 'gin-verso-4',
    shell,
    // The red lining shows all around the opening.
    regions: [{ material: 'harnessLining', field: ([x, y]) => outlineDistance(openingLine, x, y) - 0.042 }],
    material: 'harnessShell',
    hasLegs: true,
    details: [
      ...sewBothSides(shell, [[-0.44, 0.7, 0.13], [-0.42, 0.52, 0.19], [-0.33, 0.32, 0.22], [-0.2, 0.13, 0.19]], 0.014),
      ...sewBothSides(shell, [[-0.38, 0.14, 0.17], [-0.22, 0.08, 0.2], [-0.05, 0.08, 0.19], [0.08, 0.16, 0.19]]),
      reserveHandle(shell, -0.06, 0.22, 0.23),
    ],
  };
}

function altirandoLite2() {
  const shell = seatedShell(
    [
      [-0.385, 0.81], [-0.45, 0.75], [-0.48, 0.62], [-0.47, 0.46], [-0.435, 0.28], [-0.365, 0.14], [-0.25, 0.045],
      [-0.1, 0.015], [0.03, 0.05], [0.135, 0.15], [0.195, 0.28], [0.18, 0.36], [0.1, 0.4], [0.0, 0.47],
      [-0.12, 0.61], [-0.24, 0.74], [-0.31, 0.8],
    ],
    OPENING,
    hips(0.205, 0.155),
  );
  /** Height of the slanted band of the other color, which goes down from the shoulders to the front. */
  const band = (x) => 0.56 - 0.62 * (x + 0.45);
  return {
    id: 'supair-altirando-lite-2',
    shell,
    regions: [
      { material: 'harnessAccent', field: ([x, y]) => Math.max(band(x) - y, y - band(x) - 0.17) },
      { material: 'harnessFlap', field: ([x, y]) => band(x) + 0.17 - y },
    ],
    material: 'harnessShell',
    hasLegs: true,
    details: [
      ...sewBothSides(shell, [[-0.45, 0.56, 0.16], [-0.3, 0.47, 0.19], [-0.12, 0.36, 0.2], [0.08, 0.24, 0.19]]),
      reserveHandle(shell, -0.01, 0.2, 0.21),
    ],
  };
}

export const SEATED = [access3(), success5(), verso4(), altirandoLite2()];
