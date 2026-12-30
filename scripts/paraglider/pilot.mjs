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
import { addVertex, createBand, createMesh, createWire, mergeMeshes } from './surface.mjs';
import {
  add,
  cross,
  curveThrough,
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
  [-1]: { knee: [0.32, 0.41, 0.14], ankle: [0.47, 0.01, 0.13], hand: [0.05, 0.955, 0.292] },
  1: { knee: [0.32, 0.43, 0.15], ankle: [0.53, 0.05, 0.14], hand: [0.06, 0.97, 0.292] },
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
  const pole = perpendicular([-0.1, -1, 0.75 * side], axis);
  return add(shoulder, add(scale(axis, along), scale(pole, away)));
}

/** The pulleys of the brakes, behind the last risers: the brake lines go through them. */
export const BRAKE_PULLEYS = { [-1]: [0.077, 1.09, -0.258], 1: [0.077, 1.09, 0.258] };
/** Angle between the fist and the line that it holds, which leaves the wrist lower than the knuckles. */
const GRIP_ANGLE = (28 * Math.PI) / 180;

/** Direction of the brake line in each hand, up to the pulley. */
export const brakeDirections = Object.fromEntries(
  [-1, 1].map((side) => [side, normalize(subtract(BRAKE_PULLEYS[side], hands[side]))]),
);

/**
 * Each hand has its own axes, centered on the brake line that it holds: from the thumb to the little finger,
 * which is down, to the knuckles, which is ahead, and to the closed fingers, on the side of the pilot.
 */
const arms = Object.fromEntries(
  [-1, 1].map((side) => {
    const shoulder = onSide(SHOULDER, side);
    const hand = hands[side];
    const line = brakeDirections[side];
    const ahead = perpendicular([1, 0, -0.2 * side], line);
    const up = add(scale(ahead, Math.cos(GRIP_ANGLE)), scale(line, Math.sin(GRIP_ANGLE)));
    const across = subtract(scale(ahead, Math.sin(GRIP_ANGLE)), scale(line, Math.cos(GRIP_ANGLE)));
    const front = scale(cross(up, across), side);
    const at = (a, b, c) => add(hand, add(scale(across, a), add(scale(up, b), scale(front, c))));
    const wrist = at(0, -0.088, -0.028);
    const elbow = findElbow(shoulder, wrist, side);
    const forearm = normalize(subtract(wrist, elbow));
    return [side, { shoulder, elbow, wrist, forearm, at, toLocal: createAxes(hand, [across, up, front]) }];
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
      [mix(elbow, wrist, 0.8), 0.038],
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
const SOLE_TOP = -0.072;

const createBoot = ({ side, ankle, shaftTop, toLocal }) => {
  const inFoot = (shape) => (p) => {
    const [a, b, c] = toLocal(p);
    return shape([a, b - toeSpring(a), c * side]);
  };
  const upper = blend(
    0.03,
    limb([-0.034, -0.05, 0], [0.09, -0.056, 0.002], 0.033, 0.031),
    ellipsoid([0.125, -0.056, 0.001], [0.06, 0.031, 0.041]),
    // The instep comes down from the shaft to the toes.
    limb([-0.004, 0.004, 0], [0.085, -0.04, 0], 0.039, 0.029),
  );
  return blend(0.03, limb(shaftTop, ankle, 0.049, 0.043), inFoot(upper));
};

/** Point of the axes of a foot: forward, up and outward. */
const placeInFoot = ({ side, axes: [forward, up, across], ankle }, [a, b, c]) =>
  add(ankle, add(scale(forward, a), add(scale(up, b), scale(across, c * side))));

/** Outline of the soles from top to bottom: height, margin inside the print, and slope of the edge. */
const SOLE_LAYERS = [
  [0, 0.012, 1],
  [0, 0.002, 1],
  [-0.003, 0, 0],
  [-0.019, 0, 0],
  [-0.023, 0.003, -1],
  [-0.023, 0.02, -1],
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
  const first = (SOLE_LAYERS.length - 1) * count;
  const middle = addPoint(0.05, 0, SOLE_LAYERS.at(-1)[0], direct([0, -1, 0]));
  for (let index = 0; index < count; index += 1) {
    mesh.indices.push(...turn(foot, [first + index, first + ((index + 1) % count), middle]));
  }
  return mesh;
}

/** The left foot is the mirror of the right one, which reverses the triangles. */
const turn = ({ side }, [a, b, c]) => (side > 0 ? [a, b, c] : [a, c, b]);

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

/** Lateral position, size and reach of the fingers, from the index to the little finger. */
const FINGERS = [
  [-0.0315, 0.0112, 0.98],
  [-0.0105, 0.0118, 1.05],
  [0.0105, 0.0114, 1],
  [0.0305, 0.0102, 0.88],
];

/** Gloved hand, closed around the brake line. */
function createHand(side) {
  const { at, toLocal, wrist, forearm } = arms[side];
  const fingers = FINGERS.map(([a, radius, reach]) =>
    bentTube(
      [
        [at(a * 0.94, 0.012 * reach, -0.026), radius * 1.08],
        [at(a, 0.03 * reach, 0.012), radius * 1.04],
        [at(a, -0.001, 0.029 * reach), radius],
        [at(a * 0.97, -0.02, 0.012), radius * 0.92],
      ],
      0.016,
      4,
    ),
  );
  const palm = box((p) => {
    const [a, b, c] = toLocal(p);
    // Narrower at the wrist, and slightly domed.
    return [a / (1 - 0.22 * smoothStep(-0.01, -0.075, b)), b + 0.03, c + 0.027 + 3.2 * a * a];
  }, [0.041, 0.045, 0.0165], 0.015);
  const thumb = bentTube(
    [
      [at(-0.024, -0.06, -0.02), 0.017],
      [at(-0.046, -0.034, 0.002), 0.0145],
      [at(-0.037, -0.014, 0.034), 0.0122],
      [at(-0.01, -0.008, 0.044), 0.0108],
    ],
    0.016,
    4,
  );
  // The skin between the thumb and the index finger.
  const thumbWeb = limb(at(-0.03, -0.028, -0.014), at(-0.036, -0.012, 0.004), 0.013, 0.009);
  // The line is thin: the fist has no hole around it.
  const hollow = limb(at(-0.03, 0.002, 0.004), at(0.03, 0.002, 0.004), 0.017, 0.017);
  const cuff = bentTube(
    [
      [at(0, -0.055, -0.027), 0.026],
      [wrist, 0.0295],
      [subtract(wrist, scale(forearm, 0.03)), 0.036],
      [subtract(wrist, scale(forearm, 0.07)), 0.0445],
    ],
    0.02,
    3,
  );
  return blend(0.007, blend(0.014, palm, cuff), blend(0.0035, ...fingers, hollow), blend(0.022, thumb, thumbWeb));
}

/** Strap that closes the glove around the wrist. */
export function createGloveStrap(side) {
  const { wrist, forearm } = arms[side];
  const center = add(wrist, scale(forearm, 0.004));
  const start = perpendicular([-1, 0, 0], forearm);
  const other = cross(forearm, start);
  const outward = Array.from({ length: 19 }, (_, step) => {
    const angle = (2 * Math.PI * step) / 18;
    return add(scale(start, Math.cos(angle)), scale(other, Math.sin(angle)));
  });
  const path = outward.map((direction) => {
    let reach = 0.05;
    for (let pass = 0; pass < 8; pass += 1) {
      reach -= gloves[side](add(center, scale(direction, reach)));
    }
    return add(center, scale(direction, reach + 0.0005));
  });
  return createBand(path, outward, 0.022, 0.005);
}

/**
 * Loop around each wrist, from a point under the hand, `knot`. The function gives the point at an angle, in
 * degrees, that the glove pushes away by `gap`, with its direction from the wrist.
 */
export function createWristLoop(side, knot) {
  const { wrist, forearm } = arms[side];
  const center = add(wrist, scale(forearm, -0.03));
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
