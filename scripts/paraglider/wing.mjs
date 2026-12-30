// The sail and its lines, with the proportions of a current beginner to intermediate wing of 26 m2:
// 44 cells, a flat span of 11.5 m for 9.2 m once curved, and three rows of lines.
import { addVertex, createMesh, mergeMeshes, paint, splitMaterials } from './surface.mjs';
import {
  add,
  average,
  clamp,
  cross,
  mix,
  normalize,
  onSide,
  scale,
  smoothStep,
  subtract,
} from './vector.mjs';

const CELLS = 44;
const HALF_SPAN = 5.75;
const PROJECTED_HALF_SPAN = 4.6;
const TIP_ANGLE = (78 * Math.PI) / 180;
const TOP_Y = 7.95;
const ROOT_CHORD = 2.85;
/** The trailing edge is straight, and goes a little forward at the tips: the leading edge does the rest. */
const TRAILING_EDGE_X = -1.85;
const TIP_FORWARD = 0.75;
const THICKNESS = 0.175;
const CAMBER = 0.028;
const CAMBER_X = 0.32;
/** Height of the swollen fabric between two ribs, as a share of the width of the cell. */
const SWELL = 0.16;
/** Positions across a cell. The ones next to the ribs keep the shade of the seams narrow. */
const CELL_STEPS = [0, 0.12, 0.5, 0.88, 1];
const CHORD_STEPS = 13;
/** Air intakes under the leading edge, as shares of the chord. */
const INTAKE = [0.006, 0.05];
const INTAKE_DEPTH = 0.16;
/** The cells next to the tips are closed. */
const CLOSED_CELLS = 3;

/** Rows of lines, as shares of the chord. */
const ROWS = [0.09, 0.33, 0.6];
const MAIN_LINES = 3;
const BRAKE_FANS = 4;

const arc = measureArc();

/** Ellipse followed by the wing, seen from the front, by distance from its middle. */
function measureArc() {
  const halfWidth = PROJECTED_HALF_SPAN / Math.sin(TIP_ANGLE);
  const steps = 400;
  const trace = (height) => {
    const points = [{ s: 0, y: 0, z: 0, angle: 0 }];
    for (let step = 1; step <= steps; step += 1) {
      const angle = (TIP_ANGLE * step) / steps;
      const [y, z] = [height * (Math.cos(angle) - 1), halfWidth * Math.sin(angle)];
      const last = points.at(-1);
      points.push({ s: last.s + Math.hypot(y - last.y, z - last.z), y, z, angle });
    }
    return points;
  };
  let [low, high] = [0.5, 8];
  while (high - low > 1e-6) {
    const middle = (low + high) / 2;
    [low, high] = trace(middle).at(-1).s < HALF_SPAN ? [middle, high] : [low, middle];
  }
  const points = trace(low);
  return { points, height: low, halfWidth };
}

/** Frame of the wing at one position along the span, from -1 (left tip) to 1 (right tip). */
function sectionAt(span) {
  const s = Math.min(Math.abs(span), 1) * arc.points.at(-1).s;
  const index = clamp(arc.points.findIndex((point) => point.s >= s), 1, arc.points.length - 1);
  const [a, b] = [arc.points[index - 1], arc.points[index]];
  const ratio = (s - a.s) / (b.s - a.s);
  const angle = a.angle + (b.angle - a.angle) * ratio;
  const side = Math.sign(span) || 1;
  const chord = ROOT_CHORD * (1 - (0.965 * Math.abs(span)) ** 2.35) ** 0.62;
  return {
    chord,
    up: normalize([0, Math.cos(angle) / arc.height, (side * Math.sin(angle)) / arc.halfWidth]),
    front: [
      TRAILING_EDGE_X + TIP_FORWARD * Math.abs(span) ** 3 + chord,
      TOP_Y + a.y + (b.y - a.y) * ratio,
      side * (a.z + (b.z - a.z) * ratio),
    ],
  };
}

/** Half thickness of a NACA profile with a closed trailing edge, for a chord of 1. */
function halfThickness(x) {
  const shape =
    0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x ** 2 + 0.2843 * x ** 3 - 0.1036 * x ** 4;
  return 5 * THICKNESS * shape;
}

function camberAt(x) {
  return x < CAMBER_X
    ? (CAMBER / CAMBER_X ** 2) * (2 * CAMBER_X * x - x ** 2)
    : (CAMBER / (1 - CAMBER_X) ** 2) * (1 - 2 * CAMBER_X + 2 * CAMBER_X * x - x ** 2);
}

/** Point of the fabric. `x` goes from the leading edge (0) to the trailing edge (1). */
function wingPoint(span, x, face, across = 0) {
  const { chord, up, front } = sectionAt(span);
  const cellWidth = (2 * HALF_SPAN) / CELLS;
  const swell = (1 - (2 * across - 1) ** 2) * SWELL * cellWidth;
  const fade = smoothStep(0, 0.06, x) * (1 - 0.85 * smoothStep(0.6, 1, x)) * Math.min(1, chord / 1.5);
  const isBelow = face < 0;
  const height =
    chord * (camberAt(x) + face * halfThickness(x)) + face * swell * fade * (isBelow ? 0.7 : 1);
  // The fabric also swells forward at the leading edge, and hangs back between the ribs behind.
  const forward = swell * (0.8 * (1 - smoothStep(0, 0.05, x)) + 0.5 * smoothStep(0.93, 1, x));
  return add(front, add([forward - x * chord, 0, 0], scale(up, height)));
}

const spanOfRib = (rib) => (2 * rib) / CELLS - 1;

/** Positions around a cell: from the trailing edge over the top, and back below. */
function createChordSteps() {
  const top = Array.from({ length: CHORD_STEPS }, (_, step) => ({
    x: (1 + Math.cos((Math.PI * step) / (CHORD_STEPS - 1))) / 2,
    face: 1,
  }));
  const below = top
    .toReversed()
    .slice(1)
    .map(({ x }) => ({ x, face: -1 }))
    // The lower side is nearly flat: half of the steps are enough.
    .filter(({ x }, index, all) => x > INTAKE[1] * 1.3 && (all.length - index) % 2 === 1);
  return [...top, ...INTAKE.map((x) => ({ x, face: -1 })), ...below];
}

function createCell(cell, chordSteps) {
  const mesh = createMesh();
  const columns = CELL_STEPS.map((across) => {
    const span = spanOfRib(cell + across);
    return chordSteps.map(({ x, face }) => {
      const seam = Math.exp(-((Math.min(across, 1 - across) / 0.05) ** 2));
      return addVertex(mesh, wingPoint(span, x, face, across), [0, 0, 0], 1 - 0.32 * seam, [
        Math.abs(span),
        x,
        face,
      ]);
    });
  });
  const isOpen = cell >= CLOSED_CELLS && cell < CELLS - CLOSED_CELLS;
  forEachQuad(columns, (a, b, c, d, step) => {
    if (!isOpen || step !== CHORD_STEPS) {
      mesh.indices.push(a, b, c, a, c, d);
    }
  });
  setSmoothNormals(mesh);
  return { mesh, intake: isOpen ? createIntake(cell) : createMesh() };
}

function forEachQuad(columns, visit) {
  for (let column = 1; column < columns.length; column += 1) {
    for (let step = 1; step < columns[0].length; step += 1) {
      const [left, right] = [columns[column - 1], columns[column]];
      visit(left[step - 1], left[step], right[step], right[step - 1], step - 1);
    }
  }
}

/** Dark pocket behind the opening of a cell. */
function createIntake(cell) {
  const mesh = createMesh();
  const columns = CELL_STEPS.map((across) => {
    const span = spanOfRib(cell + across);
    const [top, bottom] = INTAKE.map((x) => wingPoint(span, x, -1, across));
    const inside = subtract(mix(top, bottom, 0.5), [INTAKE_DEPTH, 0, 0]);
    return [top, mix(top, inside, 0.6), mix(bottom, inside, 0.6), bottom].map((point, step) =>
      addVertex(mesh, point, [1, 0, 0], step === 0 || step === 3 ? 0.8 : 0.15),
    );
  });
  forEachQuad(columns, (a, b, c, d) => mesh.indices.push(a, b, c, a, c, d));
  return mesh;
}

/** Each vertex takes the average direction of the triangles around it. */
function setSmoothNormals(mesh) {
  for (let index = 0; index < mesh.indices.length; index += 3) {
    const triangle = mesh.indices.slice(index, index + 3);
    const [a, b, c] = triangle.map((vertex) => mesh.positions[vertex]);
    const normal = cross(subtract(b, a), subtract(c, a));
    for (const vertex of triangle) {
      mesh.normals[vertex] = add(mesh.normals[vertex], normal);
    }
  }
  mesh.normals = mesh.normals.map(normalize);
}

/** Closes a tip with a flat piece of fabric. */
function createTip(side) {
  const mesh = createMesh();
  const steps = createChordSteps();
  const outline = steps.map(({ x, face }) => wingPoint(side, x, face));
  const normal = normalize([0, -0.2, side]);
  const middle = addVertex(mesh, average(outline), normal, 0.9, [1, 0.5, 1]);
  outline.forEach((point, index) => addVertex(mesh, point, normal, 0.9, [1, steps[index].x, 1]));
  for (let vertex = middle + 1; vertex < outline.length; vertex += 1) {
    mesh.indices.push(...(side > 0 ? [middle, vertex, vertex + 1] : [middle, vertex + 1, vertex]));
  }
  return mesh;
}

/** Curve of the design: it sweeps back from the leading edge, near the middle, to the tips. */
const designEdge = (span, start, end) => {
  const ratio = clamp((span - start) / (end - start), 0, 1);
  return -0.02 + 1.04 * Math.sin((ratio * Math.PI) / 2) ** 0.9;
};

/** Creates the sail, with its design cut in fabrics of several colors. */
export function createWing() {
  const steps = createChordSteps();
  const cells = Array.from({ length: CELLS }, (_, cell) => createCell(cell, steps));
  const fabric = mergeMeshes([...cells.map(({ mesh }) => mesh), createTip(-1), createTip(1)]);
  const painted = paint(
    fabric,
    [
      { material: 'sailTip', field: (_, [span, x]) => x - designEdge(span, 0.5, 0.94) },
      { material: 'sailBand', field: (_, [span, x]) => x - designEdge(span, 0.42, 0.87) },
      { material: 'sailBand', field: (_, [, x, face]) => (face > 0 ? x - 0.022 : 1) },
    ],
    'sail',
  );
  return [...splitMaterials(painted), { material: 'intake', mesh: mergeMeshes(cells.map(({ intake }) => intake)) }];
}

/** Creates the lines: main lines from the risers, which split twice before the sail. */
export function createLines(risers, hands) {
  const lines = [];
  for (const side of [-1, 1]) {
    ROWS.forEach((x, row) => {
      const riser = onSide(risers[row], side);
      const attachments = Array.from({ length: MAIN_LINES * 4 }, (_, index) =>
        wingPoint(side * spanOfRib(CELLS / 2 + 1 + index * 1.75), x, -1),
      );
      for (let main = 0; main < MAIN_LINES; main += 1) {
        lines.push(...createCascade(riser, attachments.slice(main * 4, main * 4 + 4)));
      }
    });
    // The stabilizer line holds the tip.
    lines.push([onSide(risers[1], side), wingPoint(side * 0.97, 0.35, -1)]);
    lines.push(...createBrakeLines(onSide(risers[2], side), hands[side], side));
  }
  return lines;
}

function createCascade(riser, attachments) {
  const split = mix(riser, average(attachments), 0.6);
  const pairs = [attachments.slice(0, 2), attachments.slice(2, 4)];
  return [
    [riser, split],
    ...pairs.flatMap((pair) => {
      const middle = mix(split, average(pair), 0.55);
      return [[split, middle], ...pair.map((attachment) => [middle, attachment])];
    }),
  ];
}

/** The brake line goes from the hand to a pulley on the last riser, then to the trailing edge. */
function createBrakeLines(riser, hand, side) {
  const pulley = subtract(riser, [0.02, 0.06, 0]);
  const attachments = Array.from({ length: BRAKE_FANS * 3 }, (_, index) =>
    wingPoint(side * (0.09 + index * 0.068), 1, 1),
  );
  const split = mix(pulley, average(attachments), 0.55);
  const fans = Array.from({ length: BRAKE_FANS }, (_, fan) => attachments.slice(fan * 3, fan * 3 + 3));
  return [
    [hand, pulley],
    [pulley, split],
    ...fans.flatMap((fan) => {
      const middle = mix(split, average(fan), 0.6);
      return [[split, middle], ...fan.map((attachment) => [middle, attachment])];
    }),
  ];
}

