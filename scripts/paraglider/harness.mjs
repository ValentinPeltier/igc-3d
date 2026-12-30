// A classic seated harness with a back protector, in the style of school and progression models.
import {
  BRAKE_PULLEYS,
  createWristLoop,
  hands,
  jacket,
  strapStarts,
  torso,
  trousers,
} from './pilot.mjs';
import { blend, carve, extrude, gradient, inflate, intersect, union } from './shapes.mjs';
import { createBand, createRod, createWire, mergeMeshes } from './surface.mjs';
import { add, curveThrough, mix, normalize, onSide, scale, smoothStep, subtract } from './vector.mjs';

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
  [0.0, 0.045],
  [0.1, 0.115],
  [0.175, 0.2],
  [0.205, 0.29],
  [0.195, 0.365],
  [0.13, 0.395],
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
/** Close to the chest, and nearly as high as the elbows of a pilot who brings the arms forward. */
const CARABINER = [-0.02, 0.69, 0.195];
const CARABINER_LEAN = (28 * Math.PI) / 180;
/** Bar at the bottom of the carabiner, which holds the straps of the harness. */
const CARABINER_BAR_Y = -0.038;
/** Tops of the risers, from front to back, right above the carabiners as the sail is. The lines start there. */
export const RISERS = [
  [0.05, 1.15, 0.245],
  [0.005, 1.155, 0.25],
  [-0.04, 1.145, 0.252],
];
const WEBBING = 0.026;
/** Where the speed cord of the right side goes into the harness, before it is moved onto the shell. */
const SPEED_ENTRY = [0.085, 0.43, 0.24];
/** Bar of the accelerator at rest, on the right side: under the seat, behind the heels. */
const SPEED_BAR_END = [0.04, -0.035, 0.135];
/** Half width of the harness: wide around the hips, narrow behind the arms. */
const halfWidth = ([, y]) => 0.222 - 0.052 * smoothStep(0.42, 0.68, y) - 0.03 * smoothStep(0.2, 0.02, y);

const SMOOTH_OUTLINE = curveThrough([...SIDE_OUTLINE, SIDE_OUTLINE[0]].map(([x, y]) => [x, y, 0]), 4).slice(0, -1);
const PADDING = 0.024;
const pilotBody = blend(0.03, torso, trousers);
export const harness = carve(
  0.014,
  // The padded sides follow the body, so that they keep the same thickness everywhere.
  blend(
    0.03,
    extrude(SMOOTH_OUTLINE, halfWidth, 0.055),
    intersect(0.012, inflate(pilotBody, PADDING), extrude(SMOOTH_OUTLINE, () => 0.3, 0.02)),
  ),
  union(inflate(pilotBody, -0.012), extrude(OPENING_OUTLINE, () => 0.17, 0.03)),
);

const clothes = union(jacket, trousers, harness);

/** Height of the top of the reinforced fabric, which covers the bottom and rises at the back. */
const reinforcedHeight = (x) => 0.165 + 0.12 * smoothStep(-0.2, -0.5, x);

/** Moves a point close to a harness onto its surface. */
export function placeOnHarness(near, surface = harness) {
  let point = near;
  for (let step = 0; step < 4; step += 1) {
    point = add(point, scale(normalize(gradient(surface, point, 0.012)), -surface(point)));
  }
  return point;
}

/** Lays a band on a surface along a curve through a few points. */
function layBand(points, width, surface = clothes, thickness = 0.004) {
  const path = curveThrough(points, 4);
  const outward = path.map((point) => normalize(gradient(surface, point, 0.012)));
  const laid = path.map((point, index) => {
    const depth = surface(point);
    return add(point, scale(outward[index], Math.min(thickness / 2 + 0.002 - depth, 0.05)));
  });
  return createBand(laid, outward, width, thickness);
}

const straightBand = (points, outward, width, thickness = 0.004) =>
  createBand(points, points.map(() => outward), width, thickness);

/**
 * Point of a carabiner, from its center: forward and up along its own axes. In flight it leans, with its top
 * pulled ahead by the risers and its bottom held back by the harness.
 */
const placeInCarabiner = (side, x, y, z = 0) =>
  add(onSide(CARABINER, side), [
    x * Math.cos(CARABINER_LEAN) + y * Math.sin(CARABINER_LEAN),
    y * Math.cos(CARABINER_LEAN) - x * Math.sin(CARABINER_LEAN),
    z * side,
  ]);

/** Where the leg strap of the right side hooks on the main strap, which runs from the carabiner to the seat. */
const LEG_ANCHOR = mix(placeInCarabiner(1, 0, CARABINER_BAR_Y - 0.0314), [0.085, 0.45, 0.232], 0.6);

/**
 * Pulls a strap tight from its first point to its last one: straight, unless the body is in its way. The points
 * between them only say on which side of the body it goes. Its wide side lies on the body, then turns little by
 * little towards the given direction.
 */
function pullTight(points, surface, facing) {
  const gap = 0.006;
  let path = curveThrough(points, 12 / (points.length - 1));
  const isEnd = (index) => index === 0 || index === path.length - 1;
  for (let pass = 0; pass < 400; pass += 1) {
    path = path.map((point, index) => {
      if (isEnd(index)) {
        return point;
      }
      const middle = mix(path[index - 1], path[index + 1], 0.5);
      const depth = gap - surface(middle);
      return depth > 0 ? add(middle, scale(normalize(gradient(surface, middle, 0.012)), depth)) : middle;
    });
  }
  const last = path.findLastIndex((point) => surface(point) < gap + 0.002);
  const outward = path.map((point, index) => {
    const start = normalize(gradient(surface, path[Math.min(index, Math.max(last, 0))], 0.012));
    return index <= last ? start : normalize(mix(start, facing, (index - last) / (path.length - 1 - last)));
  });
  return { path, outward };
}

const mirrorBand = ({ path, outward }, side) => ({
  path: path.map((point) => onSide(point, side)),
  outward: outward.map((direction) => onSide(direction, side)),
});

/** Part of a tight strap, for a buckle. */
const bandAlong = ({ path, outward }, start, end, width, thickness) =>
  createBand(path.slice(start, end), outward.slice(start, end), width, thickness);

/** The body of the pilot in the classic harness, which the shoulder straps go over. */
const SEATED_BODY = { jacket, lean: (point) => point };

/** Shoulder strap of the right side: pulled tight from the top of the back to the carabiner, over the shoulder. */
const createShoulderStrap = ({ jacket: worn, lean }) =>
  pullTight(
    [
      ...[
        [-0.41, 0.8, 0.1],
        [-0.35, 0.87, 0.105],
        [-0.28, 0.84, 0.115],
      ].map(lean),
      placeInCarabiner(1, 0, CARABINER_BAR_Y - 0.02, -0.006),
    ],
    worn,
    [0.3, 1, 0],
  );

/**
 * Straps, buckles, carabiners, risers and handles. `surface` is the harness that the speed cords go through.
 * The pod of a cocoon hides the leg straps and the bar. The seams and pockets fit the classic harness only.
 * Without `hasRisers`, the risers and their speed system come from the file of the wing. `body` is the pilot's.
 * Without `hasSpeedBar`, the harness takes no cord from the risers and has no bar.
 * A string harness, with `isString`, only has thin shoulder straps and the belly strap: it draws its own tapes,
 * and its thigh loops need no strap.
 */
export function createStraps({
  surface = harness,
  hasLegs = true,
  hasDetails = true,
  hasRisers = true,
  hasSpeedBar = true,
  isString = false,
  body = SEATED_BODY,
} = {}) {
  const strap = createShoulderStrap(body);
  const parts = { webbing: [], redWebbing: [], stitching: [], metal: [], buckle: [], cord: [] };
  for (const side of [-1, 1]) {
    const shoulderStrap = mirrorBand(strap, side);
    addShoulderStrap(parts, shoulderStrap, isString);
    addCarabiner(parts, side);
    addMainStrap(parts, side, { hasLegs, hasSeatStraps: !isString });
    if (hasLegs && !isString) {
      addLegStrap(parts, side, surface);
    }
    if (hasRisers) {
      addRisers(parts, side, surface);
    } else if (hasSpeedBar) {
      addSpeedEntry(parts, side, surface, hasLegs);
    }
    addBrakeHandle(parts, side);
  }
  if (hasLegs && hasSpeedBar) {
    addSpeedBar(parts);
  }
  if (hasDetails) {
    addHarnessDetails(parts);
  }
  addChestStrap(parts);
  if (!isString) {
    addSternumStrap(parts, strap, body.jacket);
  }
  if (hasDetails) {
    // Handle of the reserve parachute, on the right side: red, to find it at once.
    parts.redWebbing.push(
      createBand(
        curveThrough([[0.04, 0.27, 0.222], [0.01, 0.242, 0.242], [-0.05, 0.238, 0.244], [-0.09, 0.27, 0.226]], 3),
        Array.from({ length: 10 }, () => [0, 0, 1]),
        0.024,
        0.007,
      ),
    );
  }
  return Object.entries(parts).map(([material, meshes]) => ({ material, mesh: mergeMeshes(meshes) }));
}

/** Padded on the shoulder then thinner, or the bare thin webbing of a string harness. */
function addShoulderStrap(parts, strap, isString) {
  if (isString) {
    parts.webbing.push(bandAlong(strap, 0, 13, 0.012, 0.003));
    return;
  }
  parts.webbing.push(bandAlong(strap, 0, 7, 0.052, 0.011), bandAlong(strap, 6, 13, 0.026, 0.005));
  parts.buckle.push(bandAlong(strap, 9, 11, 0.036, 0.013));
}

/**
 * Leg strap: from the main strap, where its buckle is, over the thigh, down between the legs, then to the front of
 * the seat.
 */
function addLegStrap(parts, side, surface) {
  const seat = placeOnHarness([0.17, 0.3, 0.04], surface);
  const strap = pullTight(
    [LEG_ANCHOR, [0.06, 0.45, 0.12], [0.07, 0.35, 0.025], seat],
    union(trousers, surface),
    [1, 0.5, 0],
  );
  const band = mirrorBand(strap, side);
  parts.webbing.push(bandAlong(band, 0, 13, 0.036, 0.005));
  // Sewn on the seat: a wider end.
  parts.webbing.push(bandAlong(band, 11, 13, 0.05, 0.009));
  parts.buckle.push(bandAlong(band, 2, 4, 0.046, 0.014));
}

/** Strap across the belly, pulled tight from the bar of one carabiner to the other, with its buckle in the middle. */
function addChestStrap(parts) {
  // Its wide side is seen from the front, and by the pilot who looks down.
  const facing = normalize([1, 1, 0]);
  const bar = placeInCarabiner(1, 0, CARABINER_BAR_Y);
  const end = add(bar, [0, 0, -0.011]);
  const middle = [bar[0] - 0.004, bar[1], 0];
  const quarter = [bar[0] - 0.002, bar[1], bar[2] / 2];
  const path = [end, quarter, middle, onSide(quarter, -1), onSide(end, -1)];
  parts.webbing.push(straightBand(path, facing, 0.034, 0.005));
  // Around the bar, over the loop of the main strap: narrower, to fit between the sides of the carabiner.
  const turns = Array.from({ length: 13 }, (_, step) => Math.PI + (2 * Math.PI * step) / 12);
  const loop = turns.map((angle) => add(bar, [0, 0.011 * Math.sin(angle), 0.011 * Math.cos(angle)]));
  const around = turns.map((angle) => [0, Math.sin(angle), Math.cos(angle)]);
  for (const side of [-1, 1]) {
    const mirror = (points) => points.map((point) => onSide(point, side));
    parts.webbing.push(createBand(mirror(loop), mirror(around), 0.022, 0.004));
    // Then sewn back on itself.
    const [from, to] = [onSide(end, side), mix(onSide(end, side), onSide(quarter, side), 0.45)];
    parts.webbing.push(straightBand([from, to], facing, 0.034, 0.011));
    parts.stitching.push(straightBand([mix(from, to, 0.62), mix(from, to, 0.8)], facing, 0.026, 0.0125));
  }
  parts.buckle.push(straightBand([add(middle, [0, 0, -0.034]), add(middle, [0, 0, 0.034])], facing, 0.052, 0.018));
}

/** Thin strap across the chest, which keeps the shoulder straps from sliding off, with its small buckle. */
function addSternumStrap(parts, shoulderStrap, worn) {
  const end = shoulderStrap.path[7];
  const strap = pullTight([onSide(end, -1), end], worn, [1, 0.5, 0]);
  parts.webbing.push(bandAlong(strap, 0, 13, 0.015, 0.004));
  parts.buckle.push(
    bandAlong(strap, 5, 8, 0.024, 0.011),
    ...[-1, 1].map((side) => bandAlong(mirrorBand(shoulderStrap, side), 6, 9, 0.04, 0.009)),
  );
}

/** Carabiner closed by a screw sleeve, which is on the side of the pilot and at the bottom of the gate. */
function addCarabiner(parts, side) {
  const loop = [
    [0.004, 0.045],
    [0.022, 0.034],
    [0.022, -0.026],
    [0.013, CARABINER_BAR_Y],
    [-0.013, CARABINER_BAR_Y],
    [-0.0225, -0.025],
    [-0.0225, 0.03],
    [0.004, 0.045],
  ].map(([x, y]) => placeInCarabiner(side, x, y));
  const onGate = (y) => placeInCarabiner(side, -0.0245, y);
  parts.metal.push(createWire(curveThrough(loop, 3), 0.0055, 6), createRod([onGate(-0.022), onGate(0.008)], 0.0098, 10));
  // The grooves for the fingers, and the thread that the sleeve leaves free above it.
  for (const y of [-0.016, -0.007, 0.002]) {
    parts.buckle.push(createRod([onGate(y - 0.0012), onGate(y + 0.0012)], 0.0102, 10));
  }
  parts.buckle.push(createRod([onGate(0.008), onGate(0.014)], 0.0064, 8));
}

/** Main strap of the harness: a loop around the bottom of the carabiner, sewn flat, that holds two straps. */
function addMainStrap(parts, side, { hasLegs, hasSeatStraps }) {
  const at = (x, y, z) => onSide([x, y, z], side);
  const outward = [0, 0, side];
  const loop = [-90, -60, -30, 0, 30, 60, 90].map((degrees) => {
    const angle = (degrees * Math.PI) / 180;
    return [0.0075 * Math.cos(angle), 0.0075 * Math.sin(angle)];
  });
  const profile = [[-0.036, -0.0035], [-0.016, -0.0045], ...loop, [-0.016, 0.0045], [-0.036, 0.0035]];
  const path = profile.map(([y, z]) => placeInCarabiner(side, 0, CARABINER_BAR_Y + y, z));
  const center = placeInCarabiner(side, 0, CARABINER_BAR_Y);
  const facing = path.map((point, index) => {
    const isLoop = index > 1 && index < path.length - 2;
    return isLoop ? normalize(subtract(point, center)) : [0, 0, index < 2 ? -side : side];
  });
  parts.webbing.push(createBand(path, facing, 0.024, 0.0035));
  const [top, bottom] = [-0.013, -0.036].map((y) => placeInCarabiner(side, 0, CARABINER_BAR_Y + y));
  parts.webbing.push(straightBand([top, bottom], outward, 0.024, 0.009));
  parts.stitching.push(
    ...[0.3, 0.75].map((ratio) =>
      straightBand([mix(top, bottom, ratio), mix(top, bottom, ratio + 0.1)], outward, 0.018, 0.0135),
    ),
  );
  const start = mix(top, bottom, 0.8);
  // The pod of a cocoon hides the legs.
  if (!hasLegs) {
    // Straight into the pod of a cocoon, which hides where the strap goes.
    parts.webbing.push(straightBand([start, [start[0], start[1] - 0.09, start[2]]], outward, WEBBING));
    return;
  }
  if (!hasSeatStraps) {
    return;
  }
  // Down to the seat plate, in front and behind.
  for (const [edge, seat] of [[[0.085, 0.45, 0.232], [0.11, 0.36, 0.236]], [[-0.05, 0.52, 0.222], [-0.075, 0.41, 0.23]]]) {
    parts.webbing.push(straightBand([start, at(...edge), at(...seat)], outward, WEBBING));
  }
}

/** Three flat straps sewn together at the carabiner, each with its link to the lines at the top. */
function addRisers(parts, side, surface) {
  const outward = [0, 0, side];
  const bottom = placeInCarabiner(side, 0.002, 0.037);
  const joint = add(bottom, [0.003, 0.075, 0.002 * side]);
  parts.webbing.push(straightBand([bottom, joint], outward, 0.024, 0.013));
  addStitching(parts, bottom, joint, outward, 0.0145);
  RISERS.forEach((riser, row) => {
    const top = onSide(riser, side);
    const start = add(joint, [0.009 - 0.009 * row, -0.012, 0.0035 * (1 - row) * side]);
    const end = subtract(top, [0, 0.026, 0]);
    // The front riser is the one that the pilot must find first: it is often of another color.
    parts[row === 0 ? 'redWebbing' : 'webbing'].push(straightBand([start, end], outward, 0.02, 0.0032));
    // The strap goes around the link and is sewn back on itself.
    const sewn = mix(end, start, 0.13);
    parts[row === 0 ? 'redWebbing' : 'webbing'].push(straightBand([sewn, end], outward, 0.02, 0.0075));
    addStitching(parts, sewn, end, outward, 0.009);
    parts.metal.push(...createLink(top));
  });
  addPulley(parts, side);
  addSpeedSystem(parts, side, joint, surface);
}

/** Two short seams across a strap, on both of its sides. */
function addStitching(parts, from, to, outward, thickness) {
  for (const ratio of [0.2, 0.75]) {
    const seam = [mix(from, to, ratio), mix(from, to, ratio + 0.09)];
    parts.stitching.push(straightBand(seam, outward, 0.0155, thickness));
  }
}

/** Small oval link of steel, closed by a nut on one side. */
function createLink(top) {
  const oval = Array.from({ length: 13 }, (_, step) => {
    const angle = (2 * Math.PI * step) / 12;
    return add(top, [0.0085 * Math.sin(angle), -0.014 + 0.018 * Math.cos(angle), 0]);
  });
  const nut = [add(top, [-0.0085, -0.02, 0]), add(top, [-0.0085, -0.008, 0])];
  return [createWire(oval, 0.002, 6), createRod(nut, 0.0037, 6)];
}

/** Pulley of the brake, held by a short strap behind the last riser. */
function addPulley(parts, side) {
  const center = BRAKE_PULLEYS[side];
  const riser = add(onSide(RISERS[2], side), [-0.009, -0.05, 0]);
  parts.webbing.push(straightBand([riser, center], [0, 0, side], 0.009, 0.003));
  parts.metal.push(createWheel(center, 0.0105, 0.0045));
  parts.buckle.push(createWheel(center, 0.007, 0.0065));
}

/** Pulleys and cord of the speed bar, along the front riser. */
function addSpeedSystem(parts, side, joint, surface) {
  const front = onSide(RISERS[0], side);
  const high = add(mix(joint, front, 0.55), [0.019, 0, 0]);
  const low = add(joint, [0.028, 0.035, 0]);
  const hook = add(joint, [0.03, -0.075, 0.004 * side]);
  parts.metal.push(createWheel(high, 0.0085, 0.004), createWheel(low, 0.0085, 0.004));
  parts.cord.push(
    createWire([add(high, [0.007, 0, 0]), add(low, [0.007, 0, 0])], 0.0014, 5),
    createWire([add(high, [-0.007, 0, 0]), add(low, [-0.006, 0, 0])], 0.0014, 5),
    createWire([add(high, [0.007, 0, 0.002]), hook], 0.0014, 5),
  );
  const end = add(hook, [0, -0.022, 0]);
  parts.buckle.push(createRod([hook, end], 0.0048, 6));
  // Through the harness: in below the carabiner, and out at the front of the seat, down to the bar.
  const entry = addEyelet(parts, onSide(SPEED_ENTRY, side), surface);
  parts.cord.push(createWire([end, entry], 0.0018, 5));
  addSpeedExit(parts, side, surface);
}

/** Cord that comes out at the front of the seat, down to the bar. */
function addSpeedExit(parts, side, surface) {
  const exit = addEyelet(parts, onSide([0.13, 0.15, 0.2], side), surface);
  parts.cord.push(createWire([exit, onSide(SPEED_BAR_END, side)], 0.0018, 5));
}

/** The harness side of the speed system, whose cord from the risers of the wing stops at `SPEED_ENTRY`. */
function addSpeedEntry(parts, side, surface, hasBar) {
  const fixed = onSide(SPEED_ENTRY, side);
  parts.cord.push(createWire([fixed, addEyelet(parts, fixed, surface)], 0.0018, 5));
  // The pod of a cocoon hides the bar and its cord.
  if (hasBar) {
    addSpeedExit(parts, side, surface);
  }
}

/** Band sewn on the harness through a few points, each moved onto its surface. */
function sewOnHarness(points, width, thickness) {
  const path = curveThrough(points.map((p) => placeOnHarness(p)), 3).map((p) => placeOnHarness(p));
  const outward = path.map((point) => normalize(gradient(harness, point, 0.012)));
  return createBand(path, outward, width, thickness);
}

/** Seams, pockets and small straps of the harness, all black to go with any color. */
function addHarnessDetails(parts) {
  const { webbing, buckle } = parts;
  // Edge of the reinforced fabric, all around.
  const half = [[0.13, 0.21], [0.03, 0.22], [-0.1, 0.222], [-0.24, 0.222], [-0.38, 0.215], [-0.465, 0.17], [-0.49, 0.08]];
  const edge = [
    ...half.map(([x, z]) => [x, reinforcedHeight(x), z]),
    ...half.toReversed().map(([x, z]) => [x, reinforcedHeight(x), -z]),
  ];
  webbing.push(sewOnHarness(edge, 0.009, 0.006));
  for (const side of [-1, 1]) {
    const at = (x, y, z) => onSide([x, y, z], side);
    // Seam between the back and the side, up to the shoulder.
    webbing.push(
      sewOnHarness(
        [
          at(-0.47, 0.28, 0.17),
          at(-0.48, 0.42, 0.17),
          at(-0.47, 0.58, 0.15),
          at(-0.42, 0.74, 0.13),
        ],
        0.007,
        0.005,
      ),
    );
    // Pocket on the side, closed by a zip.
    webbing.push(
      sewOnHarness(
        [
          at(-0.38, 0.5, 0.21),
          at(-0.3, 0.47, 0.21),
          at(-0.2, 0.43, 0.215),
          at(-0.12, 0.39, 0.22),
        ],
        0.012,
        0.005,
      ),
    );
    buckle.push(sewOnHarness([at(-0.38, 0.5, 0.21), at(-0.395, 0.465, 0.21)], 0.009, 0.008));
    // Strap that tightens the side.
    webbing.push(
      sewOnHarness(
        [
          at(-0.46, 0.37, 0.18),
          at(-0.435, 0.364, 0.198),
          at(-0.4, 0.355, 0.21),
          at(-0.35, 0.343, 0.217),
          at(-0.24, 0.32, 0.222),
          at(-0.14, 0.3, 0.222),
        ],
        0.018,
        0.006,
      ),
    );
    buckle.push(sewOnHarness([at(-0.3, 0.333, 0.22), at(-0.265, 0.325, 0.22)], 0.028, 0.012));
  }
  // Large pocket on the back, closed by a zip in an arch.
  webbing.push(
    sewOnHarness(
      [[-0.5, 0.4, -0.115], [-0.5, 0.54, -0.11], [-0.48, 0.65, -0.065], [-0.48, 0.675, 0], [-0.48, 0.65, 0.065], [-0.5, 0.54, 0.11], [-0.5, 0.4, 0.115]],
      0.012,
      0.005,
    ),
  );
  buckle.push(sewOnHarness([[-0.5, 0.4, 0.115], [-0.5, 0.365, 0.115]], 0.009, 0.008));
}

/** Metal ring on the fabric of the harness, where a cord goes through. Returns its center. */
function addEyelet(parts, near, surface) {
  const center = placeOnHarness(near, surface);
  const outward = normalize(gradient(surface, center, 0.012));
  parts.metal.push(createRod([add(center, scale(outward, -0.004)), add(center, scale(outward, 0.003))], 0.009, 10));
  parts.buckle.push(createRod([center, add(center, scale(outward, 0.0036))], 0.005, 8));
  return center;
}

/** Bar of the accelerator, which no foot pushes: an elastic cord holds it up under the seat. */
function addSpeedBar(parts) {
  const [left, right] = [onSide(SPEED_BAR_END, -1), SPEED_BAR_END];
  parts.metal.push(createRod([left, right], 0.0085, 10));
  parts.redWebbing.push(createRod([mix(left, right, 0.14), mix(left, right, 0.86)], 0.0115, 10));
  for (const end of [left, right]) {
    const outward = [0, 0, Math.sign(end[2])];
    parts.buckle.push(createRod([add(end, scale(outward, -0.008)), add(end, scale(outward, 0.006))], 0.0115, 10));
    parts.cord.push(createWire([mix(end, [end[0], end[1], 0], 0.2), [-0.05, 0.05, end[2] * 0.4]], 0.0014, 5));
  }
}

const createWheel = (center, radius, halfWidth) =>
  createRod([subtract(center, [0, 0, halfWidth]), add(center, [0, 0, halfWidth])], radius, 10);

/**
 * Handle of a brake, worn like the strap of a ski pole: a soft loop around the wrist, whose ends meet in the
 * closed hand. The line goes from there to the pulley, between the thumb and the index finger.
 */
function addBrakeHandle(parts, side) {
  const [hand, start] = [hands[side], strapStarts[side]];
  const loop = createWristLoop(side, start);
  // Close to the glove all around.
  const round = [40, 65, 90, 120, 150, 180, 210, 240, 270, 295, 320].map((angle) => loop(angle, 0.0022));
  const center = mix(loop(0, 0).point, loop(180, 0).point, 0.5);
  const path = curveThrough([start, ...round.map(({ point }) => point), start], 3);
  const outward = path.map((point) => normalize(subtract(point, center)));
  parts.redWebbing.push(createBand(path, outward, 0.019, 0.003));
  const up = normalize(subtract(hand, start));
  const facing = normalize(subtract(start, center));
  parts.webbing.push(createBand([add(start, scale(up, -0.006)), add(start, scale(up, 0.02))], [facing, facing], 0.017, 0.008));
  parts.cord.push(createWire([add(start, scale(up, 0.02)), hand], 0.0018, 5), createWire([hand, BRAKE_PULLEYS[side]], 0.0018, 5));
}
