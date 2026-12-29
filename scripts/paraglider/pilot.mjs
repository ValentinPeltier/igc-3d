// The pilot, sitting and looking ahead, with the hands on the brakes.
import { blend, box, carve, createAxes, ellipsoid, emboss, folds, inflate, intersect, limb, union } from './shapes.mjs';
import {
  add,
  cross,
  distance,
  mix,
  normalize,
  onSide,
  perpendicular,
  scale,
  smoothStep,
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

/** Folds that go around a limb, strongest at the joint. */
const creases = (joint, axis, size, reach, height) => (p) => {
  const away = distance(p, joint) / reach;
  if (away > 1) {
    return 0;
  }
  const along = axis.reduce((sum, value, index) => sum + value * (p[index] - joint[index]), 0);
  const wave = Math.sin((2 * Math.PI * along) / size + 2.5 * folds(p, 0.09));
  return height * (1 - away) * wave;
};

// Flattened from front to back: a chest is wider than it is deep.
const HIP_CENTER = [-0.1, 0.34, 0];
const CHEST = [-0.27, 0.66, 0];
const trunk = blend(
  0.08,
  limb(HIP_CENTER, [-0.2, 0.5, 0], 0.112, 0.105),
  limb([-0.2, 0.5, 0], CHEST, 0.105, 0.112),
);
const torso = (p) => trunk([p[0], p[1], p[2] * 0.68]);

/** Loose fabric: it hangs in long folds from the chest to the waist, and gathers at the waist. */
const torsoFolds = ([x, y, z]) => {
  const waist = Math.exp(-(((y - 0.47) / 0.1) ** 2));
  const across = Math.sin(y * 95 + 9 * Math.abs(z) + 3 * folds([x, y, z], 0.12));
  return waist * 0.006 * across + 0.004 * folds([x * 0.5, y * 0.45, z * 1.4], 0.07);
};

function createJacket() {
  // The last shape is the hood, folded behind the neck.
  const shapes = [
    torso,
    limb(NECK, add(NECK, [0.035, 0.05, 0]), 0.085, 0.076),
    ellipsoid(add(NECK, [-0.055, 0.03, 0]), [0.06, 0.05, 0.1]),
  ];
  const reliefs = [];
  for (const side of [-1, 1]) {
    const { shoulder, elbow, wrist, forearm } = arms[side];
    const upper = normalize(subtract(elbow, shoulder));
    shapes.push(
      limb(add(NECK, [0, -0.02, 0.04 * side]), shoulder, 0.075, 0.07),
      limb(shoulder, elbow, 0.071, 0.055),
      limb(elbow, mix(elbow, wrist, 0.93), 0.055, 0.04),
    );
    reliefs.push(
      creases(elbow, upper, 0.062, 0.17, 0.0055),
      creases(elbow, forearm, 0.062, 0.2, 0.0055),
      creases(shoulder, upper, 0.07, 0.19, 0.005),
    );
  }
  return emboss(blend(0.045, ...shapes), (p) => {
    const fold = reliefs.reduce((sum, relief) => sum + relief(p), 0);
    const isTorso = smoothStep(0.03, 0, torso(p));
    return fold + isTorso * torsoFolds(p) + 0.0025 * folds(p, 0.075);
  });
}

function createTrousers() {
  const shapes = [ellipsoid([-0.11, 0.33, 0], [0.13, 0.115, 0.185])];
  const reliefs = [];
  for (const side of [-1, 1]) {
    const knee = onSide(LIMBS[side].knee, side);
    const ankle = onSide(LIMBS[side].ankle, side);
    const thigh = normalize(subtract(knee, onSide(HIP, side)));
    const shin = normalize(subtract(ankle, knee));
    const calf = add(mix(knee, ankle, 0.35), [-0.018, 0, 0]);
    shapes.push(
      limb(onSide(HIP, side), knee, 0.093, 0.069),
      limb(knee, calf, 0.066, 0.066),
      limb(calf, mix(knee, ankle, 0.88), 0.066, 0.061),
    );
    reliefs.push(
      creases(knee, thigh, 0.066, 0.17, 0.005),
      creases(knee, shin, 0.066, 0.2, 0.006),
      creases(ankle, shin, 0.06, 0.2, 0.006),
      creases(onSide(HIP, side), thigh, 0.075, 0.24, 0.005),
    );
  }
  return emboss(blend(0.04, ...shapes), (p) => {
    const fold = reliefs.reduce((sum, relief) => sum + relief(p), 0);
    return fold + 0.003 * folds(p, 0.085);
  });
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
  const fingers = [-0.03, -0.01, 0.01, 0.029].map((offset, finger) => {
    const reach = finger === 1 || finger === 2 ? 0.004 : 0;
    const knuckle = at(offset, 0.03 + reach, -0.016);
    const middle = at(offset, 0.043 + reach, 0.024);
    const tip = at(offset, 0.008, 0.036);
    return union(limb(knuckle, middle, 0.0125, 0.0115), limb(middle, tip, 0.0115, 0.0105));
  });
  return blend(
    0.007,
    box((p) => {
      const [a, b, c] = axes(p);
      return [a, b + 0.008, c + 0.006];
    }, [0.043, 0.042, 0.019], 0.017),
    blend(0.022, limb(at(-0.03, -0.03, 0), at(-0.036, 0, 0.03), 0.017, 0.0125), limb(at(-0.036, 0, 0.03), at(-0.012, 0.012, 0.046), 0.0125, 0.0105)),
    ...fingers,
    limb(at(0, -0.045, -0.004), wrist, 0.031, 0.037),
    limb(wrist, subtract(wrist, scale(forearm, 0.05)), 0.042, 0.053),
  );
}

const skull = blend(
  0.04,
  ellipsoid(add(HEAD, [-0.012, 0.028, 0]), [0.103, 0.1, 0.08]),
  ellipsoid(add(HEAD, [0.022, -0.045, 0]), [0.074, 0.08, 0.063]),
);
const nose = limb(add(HEAD, [0.092, 0.008, 0]), add(HEAD, [0.112, -0.03, 0]), 0.008, 0.0135);
const face = blend(0.018, skull, nose);

const neckWarmer = emboss(
  blend(
    0.03,
    limb(add(NECK, [0.01, 0.03, 0]), add(HEAD, [-0.01, -0.07, 0]), 0.071, 0.066),
    intersect(0.012, inflate(face, 0.006), (p) => p[1] - (HEAD[1] - 0.03) + 0.25 * (HEAD[0] + 0.1 - p[0])),
  ),
  (p) => 0.0035 * Math.sin(p[1] * 260 + 2 * folds(p, 0.07)) * smoothStep(0.05, 0.1, HEAD[1] - p[1]),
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
const VENTS = [
  [0, 0.05],
  [0.045, 0.035],
  [-0.045, 0.035],
];
const vents = union(
  ...VENTS.flatMap(([z, halfLength]) =>
    [0.055, -0.055].map((x) =>
      limb(
        add(HELMET_CENTER, [x - halfLength * 0.7, 0.128 - 9 * z * z - 0.2 * Math.abs(x), z * 1.15]),
        add(HELMET_CENTER, [x + halfLength * 0.7, 0.128 - 9 * z * z - 0.2 * Math.abs(x), z * 1.15]),
        0.009,
        0.009,
      ),
    ),
  ),
);
const faceOpening = headBox([0.13, -0.12, 0], [0.1, 0.165, 0.2], 0.03);
const helmetBottom = (p) => p[1] - (HEAD[1] - 0.075);
const helmet = carve(
  0.006,
  carve(0.008, intersect(0.012, helmetShell, (p) => -helmetBottom(p)), faceOpening),
  vents,
);

/** Zip, and darker shoulders, as fields that are negative inside. */
export const jacketZip = (p) => Math.max(Math.abs(p[2]) - 0.005, HIP_CENTER[0] - p[0], 0.05 - torso(p) - 0.09);
export const jacketYoke = (p) =>
  Math.max(0.735 + 0.12 * Math.abs(p[2]) - p[1], p[0] - NECK[0] - 0.17);
export { torso };

export const jacket = createJacket();
export const trousers = createTrousers();
export const boots = union(...feet.map(createBoot));
export const gloves = { [-1]: createHand(-1), 1: createHand(1) };
export const head = { face, neckWarmer, goggles, helmet };

/** Negative in the holes of the helmet and on its dark lower edge. */
export const helmetTrim = (p) => Math.min(helmetShell(p) + 0.005, helmetBottom(p) - 0.012);
/** Negative on the glass of the goggles. */
export const goggleLens = headBox([0.12, 0.012, 0], [0.08, 0.031, 0.07], 0.022);
/** Elastic of the goggles, around the helmet. */
export const goggleStrap = intersect(
  0.003,
  intersect(0.003, inflate(helmetShell, 0.0035), (p) => Math.abs(p[1] - HEAD[1] - 0.014) - 0.016),
  (p) => p[0] - HEAD[0] - 0.05,
);
export { HEAD };
export const wrists = { [-1]: arms[-1].wrist, 1: arms[1].wrist };
