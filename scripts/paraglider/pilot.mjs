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
import { addVertex, createBand, createMesh, createWire, mergeMeshes, splitMaterials, turnInside } from './surface.mjs';
import {
  add,
  cross,
  curveThrough,
  distance,
  dot,
  mix,
  normalize,
  onSide,
  perpendicular,
  scale,
  smoothStep,
  subtract,
} from './vector.mjs';

export const HIP = [-0.12, 0.32, 0.074];
const SHOULDER = [-0.32, 0.75, 0.185];
const NECK = [-0.335, 0.79, 0];
const HEAD = [-0.28, 0.985, 0];
const UPPER_ARM = 0.29;
const FOREARM = 0.27;

/**
 * The knees are apart, and the legs cross at the ankles, with the feet side by side. The right leg goes in front
 * of the left one:
 * the shins touch where they cross, with trousers as with bare legs.
 */
export const LIMBS = {
  [-1]: { knee: [0.31, 0.41, 0.175], ankle: [0.19, 0.06, -0.042], hand: [-0.04, 0.965, 0.285] },
  1: { knee: [0.33, 0.425, 0.18], ankle: [0.296, 0.055, -0.042], hand: [-0.03, 0.98, 0.285] },
};

/** Position between the eyes, for the camera of the pilot view. */
export const EYES = add(HEAD, [0.1, 0.01, 0]);
const hands = { [-1]: onSide(LIMBS[-1].hand, -1), 1: onSide(LIMBS[1].hand, 1) };

/** Finds the elbow from the lengths of the arm. It points down and outward. */
function findElbow(shoulder, wrist, side) {
  const reach = distance(shoulder, wrist);
  const along = (UPPER_ARM ** 2 - FOREARM ** 2 + reach ** 2) / (2 * reach);
  const away = Math.sqrt(Math.max(UPPER_ARM ** 2 - along ** 2, 0));
  const axis = normalize(subtract(wrist, shoulder));
  // Close to the body, but outside of the risers.
  const pole = perpendicular([-0.1, -1, 0.12 * side], axis);
  return add(shoulder, add(scale(axis, along), scale(pole, away)));
}

/** The pulleys of the brakes, behind the last risers: the brake lines go through them. */
/**
 * How far forward the wing is from where it is drawn, in metres: the files of the wings are shifted by it, so
 * that the risers come down on top of the upright carabiners.
 */
export const WING_SHIFT = -0.035;
/** The pulleys of the brakes, in the coordinates of the wing. */
export const BRAKE_PULLEYS = { [-1]: [-0.068, 1.09, -0.258], 1: [-0.068, 1.09, 0.258] };
/** Wrist from the point where the fingers hold the line: along the thumb, the forearm and the palm. */
const WRIST = [0.034, -0.132, -0.034];
/** Size of the hands around the point that they pinch: their joints below are given for a larger hand. */
const HAND_SCALE = 0.87;

/**
 * Each hand has its own axes, centered on the point of the brake line that it pinches: from the thumb to the
 * little finger, from the wrist to the fingers, and from the back of the hand to the palm. The thumbs point
 * back to the eyes, so that the backs of the hands look outward and the palms face each other.
 * The hand is in line with the forearm, whose direction depends on the place of the wrist: a few passes find it.
 */
function placeArm(side) {
  const shoulder = onSide(SHOULDER, side);
  const hand = hands[side];
  let forearm = [0, 1, 0];
  let arm;
  for (let pass = 0; pass < 30; pass += 1) {
    const up = forearm;
    const across = perpendicular([1, 0, 0.3 * side], up);
    const front = scale(cross(up, across), side);
    const at = (a, b, c) =>
      add(hand, scale(add(scale(across, a), add(scale(up, b), scale(front, c))), HAND_SCALE));
    const wrist = at(...WRIST);
    const elbow = findElbow(shoulder, wrist, side);
    const axes = createAxes(hand, [across, up, front]);
    const toLocal = (p) => scale(axes(p), 1 / HAND_SCALE);
    arm = { shoulder, elbow, wrist, forearm, at, toLocal };
    forearm = normalize(add(forearm, normalize(subtract(wrist, elbow))));
  }
  return arm;
}
export const arms = { [-1]: placeArm(-1), 1: placeArm(1) };
/** Joints of each leg, for what shorts leave bare. */
export const legs = Object.fromEntries(
  [-1, 1].map((side) => [
    side,
    { hip: onSide(HIP, side), knee: onSide(LIMBS[side].knee, side), ankle: onSide(LIMBS[side].ankle, side) },
  ]),
);

// Flattened from front to back: a chest is wider than it is deep.
const HIP_CENTER = [-0.1, 0.34, 0];
const CHEST = [-0.27, 0.66, 0];
const WAIST = [-0.206, 0.497, 0];
/** The hips, around which the back leans in a cocoon. */
const PIVOT = [-0.1, 0.34];
const NECK_AXIS = normalize(subtract(HEAD, NECK));
/** How much the round shape of the trunk is widened sideways, inverted: the higher, the narrower. */
const FLATNESS = { hips: 0.8, waist: 0.76, chest: 0.66 };

/**
 * The trunk, the arms and the jacket of a pilot whose back leans `recline` degrees further than in a seat. The head
 * stays upright and the hands stay on the brakes: only the upper arms take another length.
 */
export function createUpperBody(recline = 0) {
  const [sine, cosine] = [Math.sin((recline * Math.PI) / 180), Math.cos((recline * Math.PI) / 180)];
  const lean = ([x, y, z]) => {
    const [ahead, up] = [x - PIVOT[0], y - PIVOT[1]];
    return [PIVOT[0] + ahead * cosine - up * sine, PIVOT[1] + ahead * sine + up * cosine, z];
  };
  const neck = lean(NECK);
  const waist = lean(WAIST);
  const trunk = blend(
    0.08,
    // The waist is set back by as much as it is thinner: a flatter belly, with the same line of the back.
    limb(HIP_CENTER, waist, 0.112, 0.099),
    limb(waist, lean(CHEST), 0.099, 0.112),
  );
  const chest = lean(CHEST);
  // Seen from the front: broad at the chest, narrow at the waist, and a little wider again at the hips.
  const between = (from, to, start, end, y) => from + (to - from) * smoothStep(start, end, y);
  const narrowing = (y) =>
    y > waist[1]
      ? between(FLATNESS.waist, FLATNESS.chest, waist[1], chest[1], y)
      : between(FLATNESS.hips, FLATNESS.waist, HIP_CENTER[1], waist[1], y);
  const torso = (p) => trunk([p[0], p[1], p[2] * narrowing(p[1])]);
  const sleeves = [-1, 1].map((side) => {
    const { elbow, wrist } = arms[side];
    // The elbow is bent a lot: a rounder turn keeps the sleeve from folding.
    return bentTube(
      [
        [add(neck, [0.01, -0.035, 0.04 * side]), 0.075],
        [lean(onSide(SHOULDER, side)), 0.07],
        [elbow, 0.054],
        [mix(elbow, wrist, 0.8), 0.038],
      ],
      0.19,
      9,
    );
  });
  const cloth = blend(
    0.05,
    torso,
    limb(neck, add(neck, scale(NECK_AXIS, 0.09)), 0.08, 0.064),
    ...sleeves,
  );
  // The collar is cut flat around the neck, away from the shoulders and the arms.
  const collar = { center: add(neck, scale(NECK_AXIS, 0.086)), axis: NECK_AXIS, reach: 0.105 };
  const jacket = (p) => {
    const from = subtract(p, collar.center);
    const height = dot(from, collar.axis);
    const radial = Math.hypot(...subtract(from, scale(collar.axis, height)));
    return Math.max(cloth(p), Math.min(height, collar.reach - radial));
  };
  // The upper arms follow the shoulders, and the forearms stay on the brakes.
  const bodyArms = [-1, 1].map((side) => {
    const { elbow, wrist, forearm } = arms[side];
    return { shoulder: lean(onSide(SHOULDER, side)), elbow, wrist, forearm };
  });
  return { torso, jacket, collar, lean, arms: bodyArms, headShift: subtract(neck, NECK) };
}
export const seatedBody = createUpperBody();
/** Where the jacket stops over the trousers: a plane across the trunk, above the thighs. */
const HEM_AXIS = normalize(subtract(WAIST, HIP_CENTER));
export const HEM = { center: add(HIP_CENTER, scale(HEM_AXIS, 0.055)), axis: HEM_AXIS, reach: 0.2 };
/** Negative under the hem of the jacket. */
export const overHem = (p) => dot(subtract(p, HEM.center), HEM.axis);

/** Band along an edge of the jacket: around an axis, where a surface ends in the plane across it. */
export function createTrim(surface, { center, axis, reach }, radius) {
  const side = [0, 0, 1];
  const ahead = cross(side, axis);
  const path = Array.from({ length: 41 }, (_, step) => {
    const angle = (2 * Math.PI * (step % 40)) / 40;
    const direction = add(scale(ahead, Math.cos(angle)), scale(side, Math.sin(angle)));
    let far = 0;
    while (far < reach && surface(add(center, scale(direction, far))) < 0) {
      far += 0.001;
    }
    return add(center, scale(direction, far));
  });
  return createWire(path, radius, 6);
}
const { torso } = seatedBody;
export const { collar } = seatedBody;

function createLegs() {
  return [-1, 1].map((side) => {
    const knee = onSide(LIMBS[side].knee, side);
    const ankle = onSide(LIMBS[side].ankle, side);
    return bentTube([
      [onSide(HIP, side), 0.078],
      [knee, 0.069],
      [mix(knee, ankle, 0.65), 0.043],
      [mix(knee, ankle, 0.89), 0.042],
    ]);
  });
}

function createTrousers() {
  const hips = ellipsoid([-0.11, 0.33, 0], [0.13, 0.115, 0.135]);
  // Each leg on its own: they would melt into each other where they cross.
  return union(...createLegs().map((leg) => blend(0.04, hips, leg)));
}

/** The two halves overlap by this across the middle of the seat, which leaves no groove between them. */
const OVERLAP = 0.004;

/**
 * The trousers in one half for each leg, to mesh one by one: meshed together, the shins would be joined by
 * triangles where they touch. They part in the middle of the seat only, since the shins cross it in front.
 */
export function trouserPieces() {
  const hips = ellipsoid([-0.11, 0.33, 0], [0.13, 0.115, 0.135]);
  return createLegs().map((leg, index) => {
    const half = blend(0.04, hips, leg);
    const side = [-1, 1][index];
    return (p) => Math.max(half(p), Math.min(-side * p[2] - OVERLAP, 0.05 - p[0]));
  });
}

/** The legs above the knees only, for what a harness puts around the thighs. */
export const thighs = union(
  ...[-1, 1].map((side) => limb(onSide(HIP, side), onSide(LIMBS[side].knee, side), 0.093, 0.069)),
);

/** How far above the ankle the collar of a boot is cut. */
export const BOOT_COLLAR = 0.034;

/** Axes of a foot: forward, up, and to the side. */
const feet = [-1, 1].map((side) => {
  const forward = normalize([1, side > 0 ? -0.1 : -0.16, -0.03 * side]);
  const ankle = onSide(LIMBS[side].ankle, side);
  const knee = onSide(LIMBS[side].knee, side);
  // The foot hangs, and turns on its edge with the shin.
  const up = perpendicular(mix([0, 1, 0], normalize(subtract(knee, ankle)), 0.6), forward);
  // Walking shoes, cut low: their collar stops just above the ankle.
  const shaftTop = mix(ankle, knee, 0.11);
  const axes = [forward, up, cross(forward, up)];
  return { side, ankle, shaftTop, axes, toLocal: createAxes(ankle, axes) };
});

/** Print of a boot, forward and outward: round heel, narrow arch, and toes that turn to the inside. */
const FOOTPRINT = curveThrough(
  [
    [-0.078, 0],
    [-0.062, 0.028],
    [-0.02, 0.034],
    [0.045, 0.036],
    [0.11, 0.047],
    [0.16, 0.036],
    [0.192, 0.004],
    [0.19, -0.026],
    [0.155, -0.044],
    [0.1, -0.044],
    [0.045, -0.03],
    [-0.02, -0.031],
    [-0.062, -0.027],
    [-0.078, 0],
  ].map(([a, c]) => [a * 0.97, c * 0.93, 0]),
  3,
).slice(0, -1);
/** The sole rises under the toes, as on boots made to walk. */
const toeSpring = (a) => 0.016 * smoothStep(0.05, 0.22, a) + 0.004 * smoothStep(-0.04, -0.08, a);
const SOLE_TOP = -0.068;

const createBoot = ({ side, ankle, shaftTop, toLocal }) => {
  const inFoot = (shape) => (p) => {
    const [a, b, c] = toLocal(p);
    return shape([a, b - toeSpring(a), c * side]);
  };
  const upper = blend(
    0.03,
    limb([-0.034, -0.05, 0], [0.09, -0.056, 0.002], 0.033, 0.031),
    ellipsoid([0.125, -0.056, 0.001], [0.06, 0.031, 0.041]),
    // Fills the upper down to the sole, from the heel to the toes, which are round.
    limb([-0.045, -0.06, 0], [0.152, -0.06, -0.002], 0.027, 0.03),
    // The instep comes down from the shaft to the toes.
    limb([-0.004, -0.014, 0], [0.085, -0.042, 0], 0.035, 0.028),
  );
  // Cut flat inside the sole, so that the upper meets it all around.
  const flat = intersect(0.004, inFoot(upper), inFoot((p) => SOLE_TOP - 0.006 - p[1]));
  // The collar is cut flat across the shin, lower than the round end of the shaft.
  const shin = normalize(subtract(shaftTop, ankle));
  const collar = (p) => dot(subtract(p, ankle), shin) - BOOT_COLLAR;
  return intersect(0.004, blend(0.03, limb(shaftTop, ankle, 0.046, 0.043), flat), collar);
};

/** Point of the axes of a foot: forward, up and outward. */
const placeInFoot = ({ side, axes: [forward, up, across], ankle }, [a, b, c]) =>
  add(ankle, add(scale(forward, a), add(scale(up, b), scale(across, c * side))));

/** Outline of the soles from top to bottom: height, margin inside the print, and slope of the edge. */
const SOLE_LAYERS = [
  [0, 0.02, 1],
  [0, 0.002, 1],
  [-0.003, 0, 0],
  [-0.013, 0, 0],
  [-0.016, 0.003, -1],
  [-0.016, 0.02, -1],
];

/** Soles that follow the print of the feet. */
export function createSoles() {
  return mergeMeshes(feet.map(createSole));
}

function createSole(foot) {
  const mesh = createMesh();
  const count = FOOTPRINT.length;
  const outward = FOOTPRINT.map((_, index) => {
    const [before, after] = [FOOTPRINT.at(index - 1), FOOTPRINT[(index + 1) % count]];
    return normalize([before[1] - after[1], after[0] - before[0], 0]);
  });
  const origin = placeInFoot(foot, [0, 0, 0]);
  const direct = (vector) => normalize(subtract(placeInFoot(foot, vector), origin));
  const addPoint = (a, c, height, normal) =>
    addVertex(mesh, placeInFoot(foot, [a, SOLE_TOP + height + toeSpring(a), c]), normal);
  SOLE_LAYERS.forEach(([height, margin, slope], layer) => {
    FOOTPRINT.forEach(([a, c], index) => {
      const [x, z] = outward[index];
      const normal = direct([x * (1 - Math.abs(slope)), slope, z * (1 - Math.abs(slope))]);
      const vertex = addPoint(a - x * margin, c - z * margin, height, normal);
      const next = vertex - index + ((index + 1) % count);
      if (layer > 0) {
        mesh.indices.push(...turn(foot, [vertex - count, next - count, next]));
        mesh.indices.push(...turn(foot, [vertex - count, next, vertex]));
      }
    });
  });
  // Closed underneath, and on top: the boot does not reach the whole of the thinner sole.
  const first = (SOLE_LAYERS.length - 1) * count;
  const bottom = addPoint(0.05, 0, SOLE_LAYERS.at(-1)[0], direct([0, -1, 0]));
  const top = addPoint(0.05, 0, SOLE_LAYERS[0][0], direct([0, 1, 0]));
  for (let index = 0; index < count; index += 1) {
    const next = (index + 1) % count;
    mesh.indices.push(...turn(foot, [first + index, first + next, bottom]));
    mesh.indices.push(...turn(foot, [next, index, top]));
  }
  return mesh;
}

/** The left foot is the mirror of the right one, which reverses the triangles. */
const turn = ({ side }, [a, b, c]) => (side > 0 ? [a, c, b] : [a, b, c]);

/** Laces across the instep of the boots. */
export function createLaces() {
  return mergeMeshes(
    feet.flatMap((foot) => {
      const shape = createBoot(foot);
      return [0.03, 0.047, 0.064, 0.081].map((a) => {
        const path = [-0.024, -0.012, 0, 0.012, 0.024].map((c) => {
          let height = 0.08;
          for (let pass = 0; pass < 12; pass += 1) {
            height -= shape(placeInFoot(foot, [a, height, c]));
          }
          return placeInFoot(foot, [a, height, c]);
        });
        return createWire(path, 0.0028, 5);
      });
    }),
  );
}

/**
 * Joints of the fingers in the axes of the hand, from the knuckle to the tip, with their radius. The line goes
 * between the thumb, which is straight, and the side of the index finger, bent over it. The others are closed.
 */
const FINGERS = [
  [[0.012, -0.038, -0.034, 0.0092], [0.0108, 0.004, -0.029, 0.0089], [0.0108, 0.0055, -0.004, 0.0083], [0.0105, -0.005, 0.012, 0.0075]],
  [[0.0325, -0.036, -0.036, 0.0093], [0.031, -0.003, -0.023, 0.009], [0.0305, -0.019, -0.001, 0.0084], [0.028, -0.044, -0.0075, 0.0076]],
  [[0.0525, -0.041, -0.035, 0.009], [0.0515, -0.016, -0.015, 0.0086], [0.0495, -0.036, 0.002, 0.0081], [0.046, -0.059, -0.007, 0.0073]],
  [[0.0715, -0.05, -0.033, 0.0081], [0.0705, -0.033, -0.012, 0.0078], [0.067, -0.052, 0.001, 0.0073], [0.063, -0.071, -0.008, 0.0067]],
];
/** Its first joint is in the ball of the thumb, which is part of the palm. */
const THUMB = [
  [0.01, -0.082, -0.028, 0.0112],
  [-0.0035, -0.06, -0.021, 0.0108],
  [-0.0095, -0.033, -0.009, 0.0095],
  [-0.009, -0.007, -0.0025, 0.0082],
];
/** The ball of the thumb, from the wrist to its first knuckle. */
const THENAR = [[0.024, -0.104, -0.033, 0.012], [-0.001, -0.066, -0.023, 0.0115]];
/** How far inside the palm each finger starts, so that its open end does not show. */
const FINGER_ROOT = 0.024;
/** Radius of the round junction between a digit and the palm. */
const DIGIT_FILLET = 0.007;
/** Thickness of the digits, against the radius of their joints. */
const DIGIT_SLIM = 0.84;
/** Where the strap of the brake leaves the closed hand, under the little finger. */
const PALM_HEEL = [0.036, -0.088, -0.004];

/** Length of the gloves behind the wrist: their end stays under a long sleeve. */
const CUFF_LENGTH = 0.065;

/** A finger starts thinner and deeper than its first knuckle, toward the middle of the palm. */
const rootFinger = ([[a, b, c, radius], ...rest]) => [
  [a + (0.038 - a) * 0.4, b - FINGER_ROOT, c, radius * 0.7],
  [a, b, c, radius],
  ...rest,
];

/** The digits of a hand, as joints in the axes of the model. */
const placeDigits = (side) =>
  [...FINGERS.map(rootFinger), THUMB].map((joints) =>
    joints.map(([a, b, c, radius]) => [arms[side].at(a, b, c), radius]),
  );

/** Glove without the fingers: the palm, the ball of the thumb and the cuff. */
function createPalm(side) {
  const { at, toLocal, wrist, forearm } = arms[side];
  const palm = box((p) => {
    const [a, b, c] = toLocal(p);
    const x = a - 0.04;
    // Narrower at the wrist, and slightly domed.
    return [x / (1 - 0.24 * smoothStep(-0.065, -0.125, b)), b + 0.085 + 3 * x * x, c + 0.036 + 3.2 * x * x];
  }, [0.0415, 0.041, 0.015], 0.015);
  // The box is drawn in the axes of the larger hand.
  const scaledPalm = (p) => palm(p) * HAND_SCALE;
  const cuff = bentTube(
    [
      [add(wrist, scale(forearm, 0.02)), 0.026],
      // Close around the forearm: a bare hand meets it under the strap of the brake.
      [wrist, 0.0272],
      [subtract(wrist, scale(forearm, 0.03)), 0.03],
      [subtract(wrist, scale(forearm, CUFF_LENGTH)), 0.0325],
      [subtract(wrist, scale(forearm, CUFF_LENGTH + 0.02)), 0.0335],
    ],
    0.02,
    3,
  );
  const [[from, fromRadius], [to, toRadius]] = THENAR.map(([a, b, c, radius]) => [at(a, b, c), radius]);
  // The hand leaves the wrist no thicker than the forearm, and widens from there.
  const cone = (p) => {
    const beyond = dot(subtract(p, wrist), forearm);
    const away = distance(subtract(p, wrist), scale(forearm, beyond));
    return away - 0.0272 - 0.3 * Math.max(beyond, 0);
  };
  const hand = intersect(0.006, blend(0.012, scaledPalm, limb(from, to, fromRadius, toRadius)), cone);
  // A small fillet only: a large one would swell the wrist.
  return blend(0.002, hand, cuff);
}
const palms = { [-1]: createPalm(-1), 1: createPalm(1) };

/**
 * Gloved hand, which pinches the brake line. Each digit melts into the palm on its own: a fillet shared by the
 * digits would web them together. They are a little thinner than their joints say, to leave a gap between them.
 */
const createHand = (side) =>
  union(
    ...placeDigits(side).map((joints) =>
      blend(DIGIT_FILLET, palms[side], bentTube(joints.map(([point, radius]) => [point, radius * DIGIT_SLIM]), 0.012, 5)),
    ),
  );

/** The box around each glove, for its mesh. */
export const handBounds = Object.fromEntries(
  [-1, 1].map((side) => {
    const { wrist, forearm } = arms[side];
    const points = [
      ...placeDigits(side).flat().map(([point]) => point),
      add(wrist, scale(forearm, 0.02)),
      subtract(wrist, scale(forearm, CUFF_LENGTH + 0.02)),
    ];
    const edge = (axis, pick, margin) => pick(...points.map((point) => point[axis])) + margin;
    return [side, [[0, 1, 2].map((axis) => edge(axis, Math.min, -0.045)), [0, 1, 2].map((axis) => edge(axis, Math.max, 0.045))]];
  }),
);

/** Negative past the end of each glove, on the sleeve: the glove is cut there. */
export const pastCuffs = Object.fromEntries(
  [-1, 1].map((side) => {
    const { wrist, forearm } = arms[side];
    return [side, (p) => CUFF_LENGTH - dot(subtract(wrist, p), forearm)];
  }),
);

/** Point where the strap of the brake leaves each hand. */
export const strapStarts = { [-1]: arms[-1].at(...PALM_HEEL), 1: arms[1].at(...PALM_HEEL) };

/**
 * Loop around each wrist, `back` metres behind it, from a point under the hand, `knot`. The function gives the point at an angle, in
 * degrees, that the glove pushes away by `gap`, with its direction from the wrist.
 */
export function createWristLoop(side, knot, back = 0.018) {
  const { wrist, forearm } = arms[side];
  const center = add(wrist, scale(forearm, -back));
  const down = perpendicular(subtract(knot, center), forearm);
  const across = cross(forearm, down);
  return (degrees, gap) => {
    const angle = (degrees * Math.PI) / 180;
    const direction = add(scale(down, Math.cos(angle)), scale(across, Math.sin(angle)));
    let reach = 0.07;
    for (let pass = 0; pass < 8; pass += 1) {
      reach -= gloves[side](add(center, scale(direction, reach)));
    }
    return { point: add(center, scale(direction, reach + gap)), direction };
  };
}
export { hands };

/** Lower face: a jaw on each side, from under the ear to a square chin, flat underneath. */
const jaw = intersect(
  0.006,
  blend(
    0.016,
    ellipsoid(add(HEAD, [0.022, -0.036, 0]), [0.07, 0.066, 0.06]),
    ...[-1, 1].map((side) =>
      limb(add(HEAD, [-0.002, -0.066, 0.047 * side]), add(HEAD, [0.062, -0.088, 0.017 * side]), 0.015, 0.014),
    ),
    ellipsoid(add(HEAD, [0.063, -0.087, 0]), [0.017, 0.016, 0.024]),
  ),
  // The underside rises from the chin to the angle of the jaw, and sets it apart from the neck.
  (p) => HEAD[1] - 0.102 + 0.2 * Math.max(HEAD[0] + 0.075 - p[0], 0) - p[1],
);
export const skull = blend(0.028, ellipsoid(add(HEAD, [-0.012, 0.028, 0]), [0.103, 0.1, 0.08]), jaw);

/** Point of the face from the bridge of the nose: forward, up and to the side of the head. */
const onHead = (forward, up, across = 0) => add(HEAD, [forward, up, across]);
/** A narrow bridge down to a small tip, with a wing on each side, flat underneath. */
export const nose = intersect(
  0.0025,
  blend(
    0.011,
    limb(onHead(0.092, 0.008), onHead(0.11, -0.028), 0.0049, 0.0076),
    ...[-1, 1].map((side) => ellipsoid(onHead(0.101, -0.032, 0.0072 * side), [0.0068, 0.005, 0.0055])),
  ),
  (p) => HEAD[1] - 0.0365 - 0.25 * (p[0] - HEAD[0] - 0.1) - p[1],
);
const face = blend(0.009, skull, nose);

/** Height of the line where the two lips meet, under the eyes, and half the width of the mouth. */
const MOUTH = { height: -0.058, halfWidth: 0.0248 };

/**
 * Lips drawn on the face: thin and nearly straight, with a groove between them. The gaiter covers them.
 */
export const lips = (p) => {
  const [, up, across] = subtract(p, HEAD);
  const taper = Math.max(1 - (across / MOUTH.halfWidth) ** 2, 0);
  const line = up - MOUTH.height;
  const bow = 0.0006 * Math.exp(-((across / 0.0042) ** 2));
  const outline = Math.max(line - (0.0052 * taper - bow), -0.0068 * taper - line, Math.abs(across) - MOUTH.halfWidth);
  // Each lip is rounded, the upper one less than the lower one.
  const fullness = line > 0 ? 0.0014 : 0.002;
  const round = Math.sin(Math.PI * Math.min(Math.abs(line) / (line > 0 ? 0.0052 : 0.0068), 1) * 0.8 + 0.3);
  const relief = 0.0004 + fullness * Math.max(round, 0) * Math.sqrt(taper);
  const skin = face(p);
  return Math.max(skin - relief, -0.004 - skin, outline);
};

/** Under the gaiter, and seen when the pilot wears none. */
const neck = limb(add(NECK, [0.01, 0.01, 0]), add(HEAD, [-0.012, -0.06, 0]), 0.049, 0.046);

const neckWarmer = blend(
  0.03,
  limb(add(NECK, [0.01, 0.03, 0]), add(HEAD, [-0.01, -0.07, 0]), 0.062, 0.058),
  intersect(
    0.012,
    inflate(face, 0.006),
    (p) => p[1] - (HEAD[1] - 0.03) + 0.25 * (HEAD[0] + 0.1 - p[0]),
  ),
);

/** Height of the edges of the sunglasses above the eyes, at a distance from the middle of the face. */
const shieldTop = (across) => 0.034 - 1.2 * across * across;
const shieldBottom = (across) => -0.037 + 2.8 * across * across + 0.02 * Math.exp(-((across / 0.015) ** 2));
/** Sport sunglasses: one large screen around the face, cut out over the nose. The margins make it smaller. */
const createShield = (top, bottom, end) => (p) => {
  const [forward, up, across] = subtract(p, HEAD);
  const [high, low] = [shieldTop(across) - top, shieldBottom(across) + bottom];
  return box((q) => q, [0.06 - end, (high - low) / 2, 0.1], 0.008)([forward - 0.1, up - (high + low) / 2, across]);
};
const SHIELD_GAP = 0.013;
const glasses = intersect(0.002, inflate(skull, SHIELD_GAP), createShield(0, 0, 0));

const HELMET_CENTER = add(HEAD, [-0.014, 0.034, 0]);
/** Sides of the ridge on the top of the helmet, wider at the back. */
const ridgeSide = (p) => Math.abs(p[2]) - 0.026 - 0.12 * Math.max(HEAD[0] + 0.1 - p[0], 0);
const smoothShell = blend(
  0.045,
  ellipsoid(HELMET_CENTER, [0.146, 0.128, 0.118]),
  // The back goes down on the neck.
  ellipsoid(add(HEAD, [-0.045, -0.025, 0]), [0.106, 0.075, 0.106]),
);
const helmetShell = blend(
  0.014,
  smoothShell,
  intersect(0.012, inflate(smoothShell, 0.006), ridgeSide),
  // The short peak, which goes along the forehead.
  // Its underside stays above the lower edge: a cut that grazes it leaves a ragged lip.
  ellipsoid(add(HEAD, [0.028, 0.062, 0]), [0.124, 0.0125, 0.108]),
);
/** Lower edge: above the eyes at the front, then behind the ears down to the neck. */
const helmetEdge = (p) => HEAD[1] + 0.046 - 0.112 * smoothStep(0.03, -0.055, p[0] - HEAD[0]);
const helmetBottom = (p) => p[1] - helmetEdge(p);
const helmet = intersect(0.006, helmetShell, (p) => -helmetBottom(p));
/** Soft pads that cover the ears, and the padding seen under the edge. */
const earPads = blend(
  0.02,
  intersect(0.01, inflate(smoothShell, -0.012), (p) => helmetEdge(p) - 0.014 - p[1], (p) => p[0] - HEAD[0] - 0.03),
  ...[-1, 1].map((side) => ellipsoid(add(HEAD, [-0.012, -0.038, 0.088 * side]), [0.044, 0.056, 0.021])),
);

export { torso };

export const jacket = seatedBody.jacket;
export const trousers = createTrousers();
export const boots = union(...feet.map(createBoot));
export const gloves = { [-1]: createHand(-1), 1: createHand(1) };
export const head = { face, neck, neckWarmer, glasses, earPads, helmet };


/** Point of a surface seen from inside, in a direction, pushed away by `gap`. */
function project(shape, from, direction, gap) {
  let reach = 0.14;
  for (let pass = 0; pass < 12; pass += 1) {
    reach -= shape(add(from, scale(direction, reach)));
  }
  return add(from, scale(direction, reach + gap));
}

/** Band laid on a surface, through the points where the given directions meet it. */
function createBandOn(shape, directions, width, thickness, gap) {
  const path = directions.map((direction) => project(shape, HELMET_CENTER, normalize(direction), gap));
  return createBand(path, path.map((point) => normalize(gradient(shape, point))), width, thickness);
}

const SHELL_COLUMNS = 64;
/** Where the rows of the shell are, from the trim to the top: closer on the peak, which bends the most. */
const SHELL_ROWS = [0, 0.025, 0.055, 0.09, 0.13, 0.175, 0.23, 0.29, 0.36, 0.43, 0.51, 0.59, 0.68, 0.77, 0.86, 0.94];
const TRIM_HEIGHT = 0.006;
const LIP_DEPTH = 0.012;
/** The normals are averaged over this distance: sharper turns than the grid can follow would streak. */
const NORMAL_STEP = 0.009;

/** Point of the shell seen from the middle of the helmet, coming from outside to reach the edge of the peak. */
function reachShell(direction) {
  const at = (reach) => add(HELMET_CENTER, scale(direction, reach));
  let outside = 0.22;
  while (helmetShell(at(outside - 0.002)) > 0) {
    outside -= 0.002;
  }
  let inside = outside - 0.002;
  for (let pass = 0; pass < 12; pass += 1) {
    const middle = (inside + outside) / 2;
    [inside, outside] = helmetShell(at(middle)) > 0 ? [inside, middle] : [middle, outside];
  }
  return at(outside);
}

const directionAt = (around, up) => [Math.cos(up) * Math.cos(around), Math.sin(up), Math.cos(up) * Math.sin(around)];

/** Angle above the middle of the helmet where the shell is `height` above its lower edge. */
function findHeight(around, height) {
  let [below, above] = [-Math.PI / 2.2, Math.PI / 2.2];
  for (let pass = 0; pass < 14; pass += 1) {
    const middle = (below + above) / 2;
    [below, above] = helmetBottom(reachShell(directionAt(around, middle))) > height ? [below, middle] : [middle, above];
  }
  return above;
}

/** Joins two rings of as many vertices, the second above the first. */
function joinRings(mesh, lower, upper) {
  lower.forEach((vertex, column) => {
    const next = (column + 1) % lower.length;
    mesh.indices.push(vertex, upper[column], lower[next], lower[next], upper[column], upper[next]);
  });
}

/**
 * The shell and its dark lower edge, as an even grid: cut from a solid and then simplified, its glossy
 * surface showed every triangle.
 */
export function createShell() {
  const [shell, trim] = [createMesh(), createMesh()];
  const columns = Array.from({ length: SHELL_COLUMNS }, (_, column) => {
    const around = (2 * Math.PI * column) / SHELL_COLUMNS;
    return { around, edge: findHeight(around, 0), paint: findHeight(around, TRIM_HEIGHT) };
  });
  const addRing = (mesh, upOf, place = (point) => point, normalOf) =>
    columns.map((column) => {
      const point = reachShell(directionAt(column.around, upOf(column)));
      return addVertex(mesh, place(point), normalOf?.(point) ?? normalize(gradient(helmetShell, point, NORMAL_STEP)));
    });
  const inward = (point) => add(point, scale(normalize(subtract(HELMET_CENTER, point)), LIP_DEPTH));
  const down = () => [0, -1, 0];
  // The lip under the edge, then the trim above it.
  joinRings(trim, addRing(trim, ({ edge }) => edge, inward, down), addRing(trim, ({ edge }) => edge, undefined, down));
  joinRings(trim, addRing(trim, ({ edge }) => edge), addRing(trim, ({ paint }) => paint));
  const rings = SHELL_ROWS.map((row) => addRing(shell, ({ paint }) => paint + (Math.PI / 2 - paint) * row));
  rings.slice(1).forEach((ring, index) => joinRings(shell, rings[index], ring));
  const top = reachShell([0, 1, 0]);
  const apex = addVertex(shell, top, normalize(gradient(helmetShell, top, NORMAL_STEP)));
  rings.at(-1).forEach((vertex, column, ring) => shell.indices.push(vertex, apex, ring[(column + 1) % ring.length]));
  return [
    { material: 'helmet', mesh: shell },
    { material: 'helmetTrim', mesh: trim },
  ];
}

/** Dark slots that let the air in: two at the front, and three on each side. */
const VENTS = [
  [[0.8, 0.42, 0.24], [0.76, 0.41, 0.34], [0.7, 0.39, 0.44]],
  [[0.34, 0.5, 0.75], [0.28, 0.37, 0.8]],
  [[0.0, 0.52, 0.8], [-0.04, 0.38, 0.86]],
  [[-0.34, 0.5, 0.74], [-0.37, 0.37, 0.8]],
];

/** Draws the slots of the helmet. */
export function createVents() {
  return mergeMeshes(
    [-1, 1].flatMap((side) =>
      VENTS.map((vent) =>
        createBandOn(helmetShell, vent.map((direction) => onSide(direction, side)), 0.0085, 0.0015, 0.0002),
      ),
    ),
  );
}

/**
 * Where the chin strap goes on the right side: forward, up and across from the head. It leaves the inside of the
 * ear pad, follows the jaw and passes under the chin.
 */
const STRAP = [
  [-0.01, -0.025, 0.085],
  [0.006, -0.058, 0.07],
  [0.026, -0.082, 0.048],
  [0.047, -0.097, 0.025],
  [0.055, -0.101, 0],
];
/** How far the strap lies from what it presses on. */
const STRAP_GAP = 0.0015;

/** A strap under the chin, pulled tight on a surface. */
function layStrap(surface) {
  const from = add(HEAD, [0, -0.015, 0]);
  const left = STRAP.slice(0, -1).map(([forward, up, across]) => [forward, up, -across]);
  const guide = curveThrough([...STRAP, ...left.reverse()], 5);
  const path = guide.map((point) => project(surface, from, normalize(subtract(add(HEAD, point), from)), STRAP_GAP));
  return createBand(path, path.map((point) => normalize(gradient(surface, point))), 0.014, 0.003);
}

/**
 * The strap that holds the helmet, twice: on the skin, and over the neck gaiter, which is too thick for one
 * strap to be tight both with and without it. The site shows the one that goes with the outfit.
 */
export function createChinStraps() {
  return [
    { material: 'bareStrap', mesh: layStrap(face) },
    { material: 'gaiterStrap', mesh: layStrap(union(neckWarmer, face)) },
  ];
}

/** How far the screen goes around the head from the front, in radians, and where its ends start to round off. */
const SHIELD_ANGLE = 1.12;
const SHIELD_CORNER = 0.14;
/** Widths of the frame: thicker above the lens than under it, and its ends in radians. */
const FRAME = { top: 0.0065, bottom: 0.002, end: 0.07 };
const SHIELD_COLUMNS = 32;
const LENS_ROWS = 5;

/** Point of the screen and its normal, at an angle around the head and a share of the way up the screen. */
function reachShield(angle, heightAt) {
  const surface = inflate(skull, SHIELD_GAP);
  const corner = Math.max(Math.abs(angle) - (SHIELD_ANGLE - SHIELD_CORNER), 0) / SHIELD_CORNER;
  let across = 0.09 * Math.sin(angle);
  let point;
  // The height of the edges follows the distance from the middle of the face, which depends on the height.
  for (let pass = 0; pass < 4; pass += 1) {
    const [top, bottom] = [shieldTop(across), shieldBottom(across)];
    const middle = (top + bottom) / 2;
    const up = middle + (heightAt(bottom, top) - middle) * (1 - 0.35 * corner ** 2);
    point = project(surface, add(HEAD, [0, up, 0]), [Math.cos(angle), 0, Math.sin(angle)], 0);
    across = point[2] - HEAD[2];
  }
  return [point, normalize(gradient(surface, point, 0.006))];
}

/**
 * Sunglasses as an even grid, whose glossy lens reflects without bumps: cut from a solid and simplified, it
 * showed its triangles.
 */
export function createSunglasses() {
  const inner = SHIELD_ANGLE - FRAME.end;
  const angles = [
    -SHIELD_ANGLE,
    ...Array.from({ length: SHIELD_COLUMNS + 1 }, (_, column) => inner * ((2 * column) / SHIELD_COLUMNS - 1)),
    SHIELD_ANGLE,
  ];
  const heights = [
    (bottom) => bottom,
    ...Array.from({ length: LENS_ROWS + 1 }, (_, row) => (bottom, top) => {
      const [low, high] = [bottom + FRAME.bottom, top - FRAME.top];
      return low + ((high - low) * row) / LENS_ROWS;
    }),
    (bottom, top) => top,
  ];
  const mesh = { ...createMesh(), materials: [] };
  angles.forEach((angle, column) =>
    heights.forEach((heightAt, row) => {
      const vertex = addVertex(mesh, ...reachShield(angle, heightAt));
      if (column === 0 || row === 0) {
        return;
      }
      const left = vertex - heights.length;
      mesh.indices.push(left - 1, left, vertex - 1, vertex - 1, left, vertex);
      const isFrame = row === 1 || row === heights.length - 1 || column === 1 || column === angles.length - 1;
      mesh.materials.push(...Array(2).fill(isFrame ? 'glasses' : 'lens'));
    }),
  );
  return [...splitMaterials(mesh), { material: 'lining', mesh: turnInside(mesh) }];
}

/** Arms of the sunglasses, which go under the helmet. */
export function createGlassesArms() {
  return mergeMeshes(
    [-1, 1].map((side) => {
      const path = [0.05, 0.035, 0.015, -0.01].map((forward) => {
        const from = add(HEAD, [forward, 0.012, 0]);
        return project(skull, from, [0, 0, side], 0.004);
      });
      return createBand(path, path.map((point) => normalize(gradient(skull, point))), 0.008, 0.004);
    }),
  );
}
export { HEAD };
