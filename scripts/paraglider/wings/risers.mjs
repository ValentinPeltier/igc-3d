// The risers of each kind of wing, from the carabiners to the lines: two straps on a two-liner, three on a
// three-liner, and on a parakite two straps linked to the brakes by pulleys. The shapes are those of the
// risers drawn in harness.mjs, so that both line up.
import { RISERS } from '../harness.mjs';
import { BRAKE_PULLEYS } from '../pilot.mjs';
import { createBand, createRod, createWire } from '../surface.mjs';
import { add, mix, onSide, subtract } from '../vector.mjs';

const CARABINER = [-0.02, 0.69, 0.195];
const CARABINER_LEAN = (28 * Math.PI) / 180;
/** Where the cord of the speed bar goes into the harness. */
const SPEED_ENTRY = [0.085, 0.43, 0.24];

/** Indices in RISERS of the straps of each kind, from front to back. */
export const RISER_ROWS = { '2-line': [0, 2], '3-line': [0, 1, 2], parakite: [0, 2] };

const straightBand = (points, outward, width, thickness) =>
  createBand(points, points.map(() => outward), width, thickness);

const createWheel = (center, radius, halfWidth) =>
  createRod([subtract(center, [0, 0, halfWidth]), add(center, [0, 0, halfWidth])], radius, 10);

/** Point of the carabiner, which leans with its top forward, from its center. */
const placeInCarabiner = (side, x, y) =>
  add(onSide(CARABINER, side), [
    x * Math.cos(CARABINER_LEAN) + y * Math.sin(CARABINER_LEAN),
    y * Math.cos(CARABINER_LEAN) - x * Math.sin(CARABINER_LEAN),
    0,
  ]);

/** Small oval link of steel, closed by a nut on one side. */
function createLink(top) {
  const oval = Array.from({ length: 13 }, (_, step) => {
    const angle = (2 * Math.PI * step) / 12;
    return add(top, [0.0085 * Math.sin(angle), -0.014 + 0.018 * Math.cos(angle), 0]);
  });
  const nut = [add(top, [-0.0085, -0.02, 0]), add(top, [-0.0085, -0.008, 0])];
  return [createWire(oval, 0.002, 6), createRod(nut, 0.0037, 6)];
}

/** One strap from the joint to its link, sewn back on itself around it. The front one is red. */
function addStrap(parts, side, joint, row) {
  const outward = [0, 0, side];
  const top = onSide(RISERS[row], side);
  const start = add(joint, [0.009 - 0.009 * row, -0.012, 0.0035 * (1 - row) * side]);
  const end = subtract(top, [0, 0.026, 0]);
  const material = row === 0 ? 'redWebbing' : 'webbing';
  parts.push({ material, mesh: straightBand([start, end], outward, 0.02, 0.0032) });
  parts.push({ material, mesh: straightBand([mix(end, start, 0.13), end], outward, 0.02, 0.0075) });
  parts.push(...createLink(top).map((mesh) => ({ material: 'metal', mesh })));
}

/** Pulley of the brake, held by a short strap behind the last riser. */
function addBrakePulley(parts, side) {
  const center = BRAKE_PULLEYS[side];
  const riser = add(onSide(RISERS[2], side), [-0.009, -0.05, 0]);
  parts.push({ material: 'webbing', mesh: straightBand([riser, center], [0, 0, side], 0.009, 0.003) });
  parts.push({ material: 'metal', mesh: createWheel(center, 0.0105, 0.0045) });
  parts.push({ material: 'buckle', mesh: createWheel(center, 0.007, 0.0065) });
}

/** Pulleys and cord of the speed bar, along the front riser, down to the harness. */
function addSpeedSystem(parts, side, joint) {
  const high = add(mix(joint, onSide(RISERS[0], side), 0.55), [0.019, 0, 0]);
  const low = add(joint, [0.028, 0.035, 0]);
  const hook = add(joint, [0.03, -0.075, 0.004 * side]);
  const end = add(hook, [0, -0.022, 0]);
  parts.push(
    ...[high, low].map((center) => ({ material: 'metal', mesh: createWheel(center, 0.0085, 0.004) })),
    ...[
      [add(high, [0.007, 0, 0]), add(low, [0.007, 0, 0])],
      [add(high, [-0.007, 0, 0]), add(low, [-0.006, 0, 0])],
      [add(high, [0.007, 0, 0.002]), hook],
    ].map((path) => ({ material: 'cord', mesh: createWire(path, 0.0014, 5) })),
    { material: 'buckle', mesh: createRod([hook, end], 0.0048, 6) },
    { material: 'cord', mesh: createWire([end, onSide(SPEED_ENTRY, side)], 0.0018, 5) },
  );
}

/** The handle that a two-liner is flown with, across the top of its rear riser. */
function addRearHandle(parts, side) {
  const grip = add(onSide(RISERS[2], side), [-0.004, -0.11, 0]);
  const ends = [-0.035, 0.035].map((z) => add(grip, [-0.012, 0, z]));
  parts.push({ material: 'buckle', mesh: createRod(ends, 0.0075, 8) });
}

/** On a parakite, pulling a brake also pulls down the front riser, through two pulleys and a cord. */
function addParakitePulleys(parts, side, joint) {
  const front = onSide(RISERS[0], side);
  const [high, low] = [0.72, 0.3].map((ratio) => add(mix(joint, front, ratio), [0.02, 0, 0]));
  const rear = add(mix(joint, onSide(RISERS[2], side), 0.6), [-0.016, 0, 0]);
  parts.push(
    ...[high, low, rear].map((center) => ({ material: 'metal', mesh: createWheel(center, 0.011, 0.005) })),
    ...[
      [add(high, [0.009, 0, 0]), add(low, [0.009, 0, 0])],
      [add(high, [-0.009, 0, 0]), rear],
      [rear, BRAKE_PULLEYS[side]],
    ].map((path) => ({ material: 'cord', mesh: createWire(path, 0.0018, 5) })),
  );
}

/** The pulleys and cords of the speed bar on both risers, apart for a harness without it to hide them. */
export function createSpeedSystem(kind) {
  const parts = [];
  // A parakite has no speed bar.
  if (kind !== 'parakite') {
    for (const side of [-1, 1]) {
      addSpeedSystem(parts, side, placeJoint(side));
    }
  }
  return parts;
}

/** Where the straps of a riser are sewn together, above the carabiner. */
const placeJoint = (side) => add(placeInCarabiner(side, 0.002, 0.037), [0.003, 0.075, 0.002 * side]);

/** The parts of both risers of a kind of wing, each with the name of its material. */
export function createRisers(kind) {
  const parts = [];
  for (const side of [-1, 1]) {
    const bottom = placeInCarabiner(side, 0.002, 0.037);
    const joint = placeJoint(side);
    parts.push({ material: 'webbing', mesh: straightBand([bottom, joint], [0, 0, side], 0.024, 0.013) });
    for (const row of RISER_ROWS[kind]) {
      addStrap(parts, side, joint, row);
    }
    addBrakePulley(parts, side);
    if (kind === 'parakite') {
      addParakitePulleys(parts, side, joint);
    }
    if (kind === '2-line') {
      addRearHandle(parts, side);
    }
  }
  return parts;
}
