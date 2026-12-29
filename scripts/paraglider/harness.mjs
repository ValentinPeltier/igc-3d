// A classic seated harness with a back protector, in the style of school and progression models.
import { hands, jacket, torso, trousers } from './pilot.mjs';
import { blend, carve, emboss, extrude, folds, gradient, inflate, intersect, union } from './shapes.mjs';
import { createBand, createWire, mergeMeshes, paint } from './surface.mjs';
import { add, curveThrough, mix, normalize, onSide, scale, smoothStep } from './vector.mjs';

/** Outline seen from the side: back, protector, front of the seat, then the edge of the sides. */
const SIDE_OUTLINE = [
  [-0.385, 0.835],
  [-0.46, 0.79],
  [-0.505, 0.66],
  [-0.505, 0.5],
  [-0.48, 0.34],
  [-0.44, 0.2],
  [-0.37, 0.09],
  [-0.26, 0.03],
  [-0.12, 0.015],
  [0.03, 0.045],
  [0.17, 0.115],
  [0.265, 0.2],
  [0.29, 0.29],
  [0.27, 0.375],
  [0.16, 0.4],
  [0.05, 0.425],
  [-0.04, 0.485],
  [-0.12, 0.6],
  [-0.21, 0.7],
  [-0.3, 0.8],
];
/** Space for the pilot, above the seat and in front of the back. */
const OPENING_OUTLINE = [
  [-0.11, 0.33],
  [0.5, 0.42],
  [0.5, 1.2],
  [-0.3, 1.2],
  [-0.33, 0.82],
];
const CARABINER = [0.115, 0.6, 0.215];
/** Tops of the risers, from front to back. The lines start there. */
export const RISERS = [
  [0.185, 1.12, 0.245],
  [0.15, 1.125, 0.25],
  [0.112, 1.115, 0.252],
];
const WEBBING = 0.026;

/** Half width of the harness: wide around the hips, narrow behind the arms. */
const halfWidth = ([, y]) => 0.222 - 0.052 * smoothStep(0.42, 0.68, y) - 0.03 * smoothStep(0.2, 0.02, y);

const SMOOTH_OUTLINE = curveThrough([...SIDE_OUTLINE, SIDE_OUTLINE[0]].map(([x, y]) => [x, y, 0]), 4).slice(0, -1);
const PADDING = 0.024;
const pilotBody = blend(0.03, torso, trousers);
const padding = (p) =>
  0.005 * folds(p, 0.13) +
  0.0025 * folds(p, 0.065) -
  0.004 * Math.exp(-((protectorEdge(p) / 0.009) ** 2)) +
  0.0025 * Math.exp(-((protectorEdge(p) / 0.035) ** 2)) * folds(p, 0.045);

/** Height above the seam between the protector and the harness. */
function protectorEdge([x, y]) {
  return y - (0.255 + 0.1 * smoothStep(-0.05, -0.42, x) - 0.05 * smoothStep(0, 0.28, x));
}

export const harness = emboss(
  carve(
    0.018,
    // The padded sides follow the body, so that they keep the same thickness everywhere.
    blend(
      0.03,
      extrude(SMOOTH_OUTLINE, halfWidth, 0.055),
      intersect(0.012, inflate(pilotBody, PADDING), extrude(SMOOTH_OUTLINE, () => 0.3, 0.02)),
    ),
    union(inflate(pilotBody, -0.004), extrude(OPENING_OUTLINE, () => 0.17, 0.03)),
  ),
  padding,
);

const isBehind = (p) => p[0] + 0.3 - 0.35 * (p[1] - 0.4);
/** Middle of the colored stripe on each side of the back. */
const stripeAt = (y) => 0.105 + 0.05 * smoothStep(0.62, 0.36, y);

/** Splits the harness into its fabrics, seams and zips. */
export function paintHarness(mesh) {
  const back = (p, field) => Math.max(field, isBehind(p));
  return paint(
    mesh,
    [
      { material: 'webbing', field: (p) => Math.abs(protectorEdge(p)) - 0.005 },
      { material: 'webbing', field: (p) => back(p, Math.max(Math.abs(p[1] - 0.2) - 0.004, protectorEdge(p))) },
      { material: 'protector', field: protectorEdge },
      { material: 'protector', field: (p) => back(p, p[1] - 0.37 - 1.1 * Math.max(0, Math.abs(p[2]) - 0.15) + 0.25 * Math.max(0, 0.15 - Math.abs(p[2]))) },
      {
        material: 'webbing',
        field: (p) => back(p, Math.max(Math.abs(Math.abs(p[2]) - stripeAt(p[1]) - 0.03) - 0.0045, 0.5 - p[1])),
      },
      { material: 'harnessStripe', field: (p) => back(p, Math.abs(Math.abs(p[2]) - stripeAt(p[1])) - 0.027) },
      { material: 'harnessSeam', field: (p) => Math.abs(isBehind(p) - 0.012) - 0.0022 },
    ],
    'harness',
  );
}

const clothes = union(jacket, trousers, harness);

/** Lays a band on a surface along a curve through a few points. */
function layBand(points, width, surface = clothes, thickness = 0.004) {
  const path = curveThrough(points, 10);
  const outward = path.map((point) => normalize(gradient(surface, point, 0.012)));
  const laid = path.map((point, index) => {
    const depth = surface(point);
    return add(point, scale(outward[index], Math.min(thickness / 2 + 0.002 - depth, 0.05)));
  });
  return createBand(laid, outward, width, thickness);
}

const straightBand = (points, outward, width, thickness = 0.004) =>
  createBand(points, points.map(() => outward), width, thickness);

/** Straps, buckles, carabiners, risers and handles. */
export function createStraps() {
  const parts = { webbing: [], redWebbing: [], metal: [], buckle: [] };
  for (const side of [-1, 1]) {
    const at = (x, y, z) => onSide([x, y, z], side);
    const carabiner = onSide(CARABINER, side);
    const outward = [0, 0, side];
    // Shoulder strap: from the top of the back, over the shoulder, and down the chest.
    parts.webbing.push(
      layBand([at(-0.41, 0.8, 0.1), at(-0.34, 0.87, 0.105), at(-0.24, 0.8, 0.11), at(-0.17, 0.68, 0.115), at(-0.1, 0.56, 0.135)], 0.042, jacket, 0.009),
      straightBand([at(-0.1, 0.57, 0.14), mix(at(-0.1, 0.57, 0.14), carabiner, 0.5), carabiner], [0.3, 1, 0], 0.022),
      // From the carabiner to the seat plate, in front and behind.
      straightBand([add(carabiner, [0, -0.015, 0]), at(0.13, 0.5, 0.222), at(0.15, 0.37, 0.224)], outward, WEBBING),
      straightBand([add(carabiner, [0, -0.015, 0]), at(0.05, 0.5, 0.222), at(-0.03, 0.4, 0.226)], outward, WEBBING),
      // Leg strap, over the thigh and toward the middle.
      layBand([at(0.05, 0.43, 0.2), at(0.06, 0.49, 0.13), at(0.05, 0.46, 0.05), at(0.02, 0.41, 0.01)], 0.03, trousers),
    );
    parts.buckle.push(
      layBand([at(-0.185, 0.71, 0.114), at(-0.16, 0.665, 0.116)], 0.05, jacket, 0.02),
      layBand([at(0.058, 0.488, 0.12), at(0.055, 0.475, 0.075)], 0.04, trousers, 0.017),
    );
    parts.metal.push(createCarabiner(carabiner));
    addRisers(parts, side, carabiner);
    parts.webbing.push(createBrakeHandle(side));
  }
  parts.webbing.push(
    straightBand([[0.1, 0.59, -0.205], [0.02, 0.575, -0.1], [0.0, 0.572, 0], [0.02, 0.575, 0.1], [0.1, 0.59, 0.205]], [0.2, 1, 0], 0.025),
  );
  parts.buckle.push(straightBand([[0.004, 0.574, -0.03], [0.0, 0.574, 0.03]], [0.2, 1, 0], 0.045, 0.016));
  // Handle of the reserve parachute, on the right side.
  parts.redWebbing.push(
    createBand(
      curveThrough([[0.06, 0.29, 0.226], [0.03, 0.262, 0.243], [-0.03, 0.258, 0.246], [-0.07, 0.29, 0.23]], 6),
      Array.from({ length: 19 }, () => [0, 0, 1]),
      0.024,
      0.007,
    ),
  );
  return Object.entries(parts).map(([material, meshes]) => ({ material, mesh: mergeMeshes(meshes) }));
}

function createCarabiner(center) {
  const loop = [
    [0.004, 0.045],
    [0.022, 0.034],
    [0.02, -0.02],
    [0.008, -0.04],
    [-0.012, -0.038],
    [-0.02, -0.02],
    [-0.018, 0.034],
    [0.004, 0.045],
  ].map(([x, y]) => add(center, [x, y, 0]));
  return createWire(curveThrough(loop, 5), 0.0055);
}

function addRisers(parts, side, carabiner) {
  const bottom = add(carabiner, [0, 0.038, 0]);
  RISERS.forEach((riser, row) => {
    const top = onSide(riser, side);
    const start = add(bottom, [0.008 - 0.008 * row, 0, 0.003 * (row - 1)]);
    const split = add(mix(start, top, 0.22), [-0.01 + 0.004 * row, 0, 0]);
    const material = row === 0 ? 'redWebbing' : 'webbing';
    parts.webbing.push(straightBand([start, split, mix(split, top, 0.72)], [0, 0, side], 0.019));
    parts[material].push(straightBand([mix(split, top, 0.7), mix(split, top, 0.98)], [0, 0, side], 0.02));
    const ring = [
      [0, -0.012],
      [0.006, 0],
      [0, 0.012],
      [-0.006, 0],
      [0, -0.012],
    ].map(([x, y]) => add(top, [x, y, 0]));
    parts.metal.push(createWire(curveThrough(ring, 3), 0.002, 6));
  });
}

/** Loop of webbing that goes through the closed hand, up to the brake line. */
function createBrakeHandle(side) {
  const hand = hands[side];
  const top = add(hand, [-0.012, 0.085, 0]);
  const at = (x, y, z) => add(hand, onSide([x, y, z], side));
  const loop = [top, at(0.012, 0.05, 0.05), at(0.022, 0.012, 0.052), at(0.026, 0.01, 0), at(0.018, 0.012, -0.05), at(0.006, 0.05, -0.048), top];
  const path = curveThrough(loop, 6);
  return createBand(path, path.map((point) => normalize([point[0] - hand[0], point[1] - hand[1] - 0.035, point[2] - hand[2]])), 0.018, 0.005);
}

/** End of the brake lines, on top of the handles. */
export const brakeStarts = Object.fromEntries(
  [-1, 1].map((side) => [side, add(hands[side], [-0.012, 0.085, 0])]),
);
