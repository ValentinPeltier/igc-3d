// The pilot, sitting and looking ahead, with the hands on the brakes.
import {
  bentTube,
  blend,
  box,
  carve,
  createAxes,
  ellipsoid,
  gradient,
  inflate,
  intersect,
  limb,
  union,
} from './shapes.mjs';
import { createBand } from './surface.mjs';
import {
  add,
  cross,
  distance,
  mix,
  normalize,
  onSide,
  perpendicular,
  scale,
  subtract,
} from './vector.mjs';

const HIP = [-0.12, 0.32, 0.095];
const SHOULDER = [-0.32, 0.75, 0.185];
const NECK = [-0.335, 0.79, 0];
const HEAD = [-0.28, 0.985, 0];
const UPPER_ARM = 0.29;
const FOREARM = 0.27;

/** Small differences between the two sides, for a natural pose. */
const LIMBS = {
  [-1]: { knee: [0.32, 0.41, 0.14], ankle: [0.47, 0.01, 0.13], hand: [0.09, 0.985, 0.315] },
  1: { knee: [0.32, 0.43, 0.15], ankle: [0.53, 0.05, 0.14], hand: [0.1, 1.02, 0.31] },
};

/** Position between the eyes, for the camera of the pilot view. */
export const EYES = add(HEAD, [0.1, 0.01, 0]);
export const hands = { [-1]: onSide(LIMBS[-1].hand, -1), 1: onSide(LIMBS[1].hand, 1) };

/** Finds the elbow from the lengths of the arm. It points down and outward. */
function findElbow(shoulder, wrist, side) {
  const reach = distance(shoulder, wrist);
  const along = (UPPER_ARM ** 2 - FOREARM ** 2 + reach ** 2) / (2 * reach);
  const away = Math.sqrt(Math.max(UPPER_ARM ** 2 - along ** 2, 0));
  const axis = normalize(subtract(wrist, shoulder));
  const pole = perpendicular([-0.1, -1, 0.75 * side], axis);
  return add(shoulder, add(scale(axis, along), scale(pole, away)));
}

const arms = Object.fromEntries(
  [-1, 1].map((side) => {
    const shoulder = onSide(SHOULDER, side);
    const hand = hands[side];
    const towardHand = perpendicular([0.25, 1, -0.05 * side], [0, 0, 1]);
    const wrist = subtract(hand, scale(towardHand, 0.075));
    const elbow = findElbow(shoulder, wrist, side);
    return [side, { shoulder, elbow, wrist, hand, forearm: normalize(subtract(wrist, elbow)) }];
  }),
);

// Flattened from front to back: a chest is wider than it is deep.
const HIP_CENTER = [-0.1, 0.34, 0];
const CHEST = [-0.27, 0.66, 0];
const trunk = blend(
  0.08,
  limb(HIP_CENTER, [-0.2, 0.5, 0], 0.112, 0.105),
  limb([-0.2, 0.5, 0], CHEST, 0.105, 0.112),
);
const torso = (p) => trunk([p[0], p[1], p[2] * 0.68]);

function createJacket() {
  const sleeves = [-1, 1].map((side) => {
    const { shoulder, elbow, wrist } = arms[side];
    return bentTube([
      [add(NECK, [0.01, -0.035, 0.04 * side]), 0.075],
      [shoulder, 0.07],
      [elbow, 0.054],
      [mix(elbow, wrist, 0.9), 0.037],
    ]);
  });
  return blend(
    0.05,
    torso,
    limb(NECK, add(NECK, [0.035, 0.05, 0]), 0.085, 0.076),
    // The hood, folded behind the neck.
    ellipsoid(add(NECK, [-0.055, 0.03, 0]), [0.06, 0.05, 0.1]),
    ...sleeves,
  );
}

function createTrousers() {
  const legs = [-1, 1].map((side) => {
    const knee = onSide(LIMBS[side].knee, side);
    const ankle = onSide(LIMBS[side].ankle, side);
    return bentTube([
      [onSide(HIP, side), 0.093],
      [knee, 0.069],
      [mix(knee, ankle, 0.88), 0.058],
    ]);
  });
  return blend(0.04, ellipsoid([-0.11, 0.33, 0], [0.13, 0.115, 0.185]), ...legs);
}

/** Axes of a foot: forward, up, and to the side. */
const feet = [-1, 1].map((side) => {
  const forward = normalize([1, side > 0 ? 0.02 : -0.16, 0.12 * side]);
  const up = perpendicular([0, 1, 0], forward);
  const ankle = onSide(LIMBS[side].ankle, side);
  const shaftTop = mix(ankle, onSide(LIMBS[side].knee, side), 0.24);
  return { side, ankle, shaftTop, toLocal: createAxes(ankle, [forward, up, cross(forward, up)]) };
});

const inFoot = (toLocal, shape) => (p) => shape(toLocal(p));

const createBoot = ({ ankle, shaftTop, toLocal }) =>
  blend(
    0.03,
    limb(shaftTop, ankle, 0.05, 0.047),
    inFoot(toLocal, limb([-0.03, -0.045, 0], [0.12, -0.056, 0], 0.041, 0.034)),
    inFoot(toLocal, ellipsoid([0.135, -0.055, 0], [0.075, 0.034, 0.047])),
    inFoot(toLocal, limb([0, 0, 0], [0.09, -0.035, 0], 0.044, 0.034)),
    box(([x, y, z]) => {
      const [a, b, c] = toLocal([x, y, z]);
      return [a - 0.066, b + 0.088, c / (1 - 1.6 * Math.max(0, Math.abs(a - 0.066) - 0.07))];
    }, [0.148, 0.014, 0.047], 0.012),
  );

/** Height above the ankle in the axes of the nearest foot, to cut the sole. */
export function footHeight(p) {
  const foot = feet[p[2] < 0 ? 0 : 1];
  return foot.toLocal(p);
}

/** Closed hand in a glove, around the handle of the brake. */
function createHand(side) {
  const { hand, wrist, forearm } = arms[side];
  const up = normalize(subtract(hand, wrist));
  const across = perpendicular([0.35, 0, side], up);
  const front = scale(cross(up, across), -side);
  const at = (a, b, c) =>
    add(hand, add(scale(across, a), add(scale(up, b), scale(front, c))));
  const axes = createAxes(hand, [across, up, front]);
  return blend(
    0.016,
    box((p) => {
      const [a, b, c] = axes(p);
      return [a, b - 0.006, c - 0.008];
    }, [0.044, 0.044, 0.033], 0.026),
    // Thumb, closed over the fingers.
    bentTube([
      [at(-0.03, -0.03, 0.004), 0.017],
      [at(-0.036, 0, 0.034), 0.014],
      [at(-0.008, 0.01, 0.043), 0.012],
    ], 0.02, 3),
    // Cuff, over the end of the sleeve.
    bentTube([
      [at(0, -0.03, 0), 0.031],
      [wrist, 0.039],
      [subtract(wrist, scale(forearm, 0.055)), 0.05],
    ], 0.03, 3),
  );
}

const skull = blend(
  0.04,
  ellipsoid(add(HEAD, [-0.012, 0.028, 0]), [0.103, 0.1, 0.08]),
  ellipsoid(add(HEAD, [0.022, -0.045, 0]), [0.074, 0.08, 0.063]),
);
const nose = limb(add(HEAD, [0.092, 0.008, 0]), add(HEAD, [0.112, -0.03, 0]), 0.008, 0.0135);
const face = blend(0.018, skull, nose);

const neckWarmer = blend(
  0.03,
  limb(add(NECK, [0.01, 0.03, 0]), add(HEAD, [-0.01, -0.07, 0]), 0.071, 0.066),
  intersect(
    0.012,
    inflate(face, 0.006),
    (p) => p[1] - (HEAD[1] - 0.03) + 0.25 * (HEAD[0] + 0.1 - p[0]),
  ),
);

const headBox = (center, half, radius) => box((p) => subtract(subtract(p, HEAD), center), half, radius);
const goggles = intersect(
  0.01,
  inflate(skull, 0.024),
  headBox([0.085, 0.012, 0], [0.06, 0.041, 0.081], 0.026),
);

const HELMET_CENTER = add(HEAD, [-0.012, 0.03, 0]);
const helmetShell = blend(
  0.05,
  ellipsoid(HELMET_CENTER, [0.144, 0.131, 0.12]),
  ellipsoid(add(HEAD, [-0.03, -0.035, 0]), [0.103, 0.075, 0.108]),
);
const faceOpening = headBox([0.13, -0.12, 0], [0.1, 0.18, 0.2], 0.03);
const helmetBottom = (p) => p[1] - (HEAD[1] - 0.075);
const helmet = carve(
  0.008,
  intersect(0.012, helmetShell, (p) => -helmetBottom(p)),
  faceOpening,
);

/** Negative on the darker shoulders. */
export const jacketYoke = (p) =>
  Math.max(0.735 + 0.12 * Math.abs(p[2]) - p[1], p[0] - NECK[0] - 0.17);
export { torso };

export const jacket = createJacket();
export const trousers = createTrousers();
export const boots = union(...feet.map(createBoot));
export const gloves = { [-1]: createHand(-1), 1: createHand(1) };
export const head = { face, neckWarmer, goggles, helmet };

/** Negative on the dark lower edge of the helmet. */
export const helmetTrim = (p) => helmetBottom(p) - 0.012;
/** Negative on the glass of the goggles. */
export const goggleLens = headBox([0.12, 0.012, 0], [0.08, 0.031, 0.07], 0.022);

/** Elastic of the goggles, around the back of the helmet. */
export function createGoggleStrap() {
  const start = add(HEAD, [-0.02, 0.014, 0]);
  const path = Array.from({ length: 19 }, (_, step) => {
    const angle = Math.PI * (0.36 + (1.28 * step) / 18);
    const direction = [Math.cos(angle), 0, Math.sin(angle)];
    let reach = 0.1;
    for (let pass = 0; pass < 8; pass += 1) {
      reach -= helmetShell(add(start, scale(direction, reach)));
    }
    return add(start, scale(direction, reach + 0.001));
  });
  return createBand(path, path.map((point) => normalize(gradient(helmetShell, point))), 0.032, 0.008);
}
export { HEAD };
