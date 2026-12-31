// The sail and the lines of one model of wing, drawn from the figures that its maker publishes. The method is
// the one of `wing.mjs`, with the dimensions as parameters and a finer mesh for the patterns to be cut in.
import { addVertex, createMesh, mergeMeshes } from '../surface.mjs';
import {
  add,
  average,
  clamp,
  cross,
  dot,
  mix,
  normalize,
  onSide,
  scale,
  smoothStep,
  subtract,
} from '../vector.mjs';

const TIP_ANGLE = (78 * Math.PI) / 180;
/** Length of the lines, as a share of the flat span, when the maker does not publish it. */
const LINE_SHARE = 0.61;
/** The published length of the lines is measured from the carabiners, risers included. */
const CARABINER_Y = 0.69;
/** Positions of the trailing edge and of its forward turn at the tips, as shares of the root chord. */
const TRAILING_EDGE_X = -0.65;
const TIP_FORWARD = 0.26;
const THICKNESS = 0.175;
const CAMBER = 0.028;
const CAMBER_X = 0.32;
/** Height of the swollen fabric between two ribs, as a share of the width of the cell. */
const SWELL = 0.16;
const CELL_STEPS = [0, 0.12, 0.5, 0.88, 1];
/** Positions along the chord: closer at both edges, but never far apart, for the limits of the colors. */
const TOP_STEPS = 27;
const BELOW_STEPS = 17;
/** Air intakes under the leading edge, as shares of the chord. */
const INTAKE = [0.006, 0.05];
const INTAKE_DEPTH = 0.16;
/** Share of the cells that are closed next to each tip. */
const CLOSED_SHARE = 0.065;
const BRAKE_FANS = 4;
/** Half thickness of a winglet at its foot, in metres, and how far its top leans out, as a share of its height. */
const WINGLET_THICKNESS = 0.1;
const WINGLET_LEAN = 0.35;
const WINGLET_ROWS = 9;
const WINGLET_STEPS = 13;

/** Ellipse followed by the wing, seen from the front, by distance from its middle. */
function measureArc(halfSpan, projectedHalfSpan) {
  const halfWidth = projectedHalfSpan / Math.sin(TIP_ANGLE);
  const trace = (height) => {
    const points = [{ s: 0, y: 0, z: 0, angle: 0 }];
    for (let step = 1; step <= 400; step += 1) {
      const angle = (TIP_ANGLE * step) / 400;
      const [y, z] = [height * (Math.cos(angle) - 1), halfWidth * Math.sin(angle)];
      const last = points.at(-1);
      points.push({ s: last.s + Math.hypot(y - last.y, z - last.z), y, z, angle });
    }
    return points;
  };
  let [low, high] = [0.1, 12];
  while (high - low > 1e-6) {
    const middle = (low + high) / 2;
    [low, high] = trace(middle).at(-1).s < halfSpan ? [middle, high] : [low, middle];
  }
  return { points: trace(low), height: low, halfWidth };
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

/**
 * Surface of a wing, from its flat span, projected span, largest chord and line length in metres. `point` gives a point
 * of the fabric: `span` from -1 (left tip) to 1, `x` from the leading edge (0) to the trailing edge (1).
 */
export function createShape({ span, projectedSpan, chord: rootChord, cells, lines = LINE_SHARE * span }) {
  const halfSpan = span / 2;
  const arc = measureArc(halfSpan, projectedSpan / 2);
  const topY = CARABINER_Y + lines;

  const sectionAt = (at) => {
    const s = Math.min(Math.abs(at), 1) * arc.points.at(-1).s;
    const index = clamp(arc.points.findIndex((point) => point.s >= s), 1, arc.points.length - 1);
    const [a, b] = [arc.points[index - 1], arc.points[index]];
    const ratio = (s - a.s) / (b.s - a.s);
    const angle = a.angle + (b.angle - a.angle) * ratio;
    const side = Math.sign(at) || 1;
    const chord = rootChord * (1 - (0.965 * Math.abs(at)) ** 2.35) ** 0.62;
    return {
      chord,
      up: normalize([0, Math.cos(angle) / arc.height, (side * Math.sin(angle)) / arc.halfWidth]),
      front: [
        rootChord * (TRAILING_EDGE_X + TIP_FORWARD * Math.abs(at) ** 3) + chord,
        topY + a.y + (b.y - a.y) * ratio,
        side * (a.z + (b.z - a.z) * ratio),
      ],
    };
  };

  const point = (at, x, face, across = 0) => {
    const { chord, up, front } = sectionAt(at);
    const cellWidth = span / cells;
    const swell = (1 - (2 * across - 1) ** 2) * SWELL * cellWidth;
    const fade = smoothStep(0, 0.06, x) * (1 - 0.85 * smoothStep(0.6, 1, x)) * Math.min(1, chord / 1.5);
    const height =
      chord * (camberAt(x) + face * halfThickness(x)) + face * swell * fade * (face < 0 ? 0.7 : 1);
    // The fabric also swells forward at the leading edge, and hangs back between the ribs behind.
    const forward = swell * (0.8 * (1 - smoothStep(0, 0.05, x)) + 0.5 * smoothStep(0.93, 1, x));
    return add(front, add([forward - x * chord, 0, 0], scale(up, height)));
  };

  return { cells, halfSpan, rootChord, sectionAt, point };
}

/** Half cosine, half even steps, from 0 to 1. */
const spread = (step, steps) => {
  const ratio = step / (steps - 1);
  return (ratio + (1 - Math.cos(Math.PI * ratio)) / 2) / 2;
};

const spanOfRib = (shape, rib) => (2 * rib) / shape.cells - 1;

const isOpen = (shape, cell) => {
  const closed = Math.round(shape.cells * CLOSED_SHARE);
  return cell >= closed && cell < shape.cells - closed;
};

/** Grid of one side of a cell. The parameters of each vertex are its position on the flat wing, negative on the left. */
function createPanel(shape, cell, positions, face) {
  const mesh = createMesh();
  const columns = CELL_STEPS.map((across) => {
    const at = spanOfRib(shape, cell + across);
    const seam = Math.exp(-((Math.min(across, 1 - across) / 0.05) ** 2));
    return positions.map((x) =>
      addVertex(mesh, shape.point(at, x, face, across), [0, 0, 0], 1 - 0.32 * seam, [at, x]),
    );
  });
  forEachQuad(columns, (a, b, c, d) => mesh.indices.push(a, b, c, a, c, d));
  return mesh;
}

/** Calls `visit` with the corners of each quad of the grid, turned towards the outside of the sail. */
function forEachQuad(columns, visit) {
  for (let column = 1; column < columns.length; column += 1) {
    for (let step = 1; step < columns[0].length; step += 1) {
      const [left, right] = [columns[column - 1], columns[column]];
      visit(left[step - 1], left[step], right[step], right[step - 1]);
    }
  }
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

/**
 * Upper and lower sides of one cell. They are apart, for each to have its own pattern, but lit as one
 * surface around the leading edge.
 */
export function createCell(shape, cell) {
  const top = Array.from({ length: TOP_STEPS }, (_, step) => spread(TOP_STEPS - 1 - step, TOP_STEPS));
  // A closed cell has fabric down to the leading edge.
  const first = isOpen(shape, cell) ? INTAKE[1] : 0;
  const below = Array.from(
    { length: BELOW_STEPS },
    (_, step) => first + (1 - first) * spread(step, BELOW_STEPS),
  );
  const panels = [createPanel(shape, cell, top, 1), createPanel(shape, cell, below, -1)];
  const lip = createPanel(shape, cell, [0, INTAKE[0]], -1);
  [...panels, lip].forEach(setSmoothNormals);
  return { top: panels[0], below: panels[1], lip, intake: isOpen(shape, cell) ? createIntake(shape, cell) : null };
}

/** Dark pocket behind the opening of a cell. */
function createIntake(shape, cell) {
  const mesh = createMesh();
  const columns = CELL_STEPS.map((across) => {
    const at = spanOfRib(shape, cell + across);
    const [top, bottom] = INTAKE.map((x) => shape.point(at, x, -1, across));
    const inside = subtract(mix(top, bottom, 0.5), [INTAKE_DEPTH, 0, 0]);
    return [top, mix(top, inside, 0.6), mix(bottom, inside, 0.6), bottom].map((point, step) =>
      addVertex(mesh, point, [1, 0, 0], step === 0 || step === 3 ? 0.8 : 0.15),
    );
  });
  forEachQuad(columns, (a, b, c, d) => mesh.indices.push(a, c, b, a, d, c));
  return mesh;
}

/** Closes a tip with a flat piece of fabric. */
export function createTip(shape, side) {
  const mesh = createMesh();
  const xs = Array.from({ length: 12 }, (_, step) => spread(step, 12));
  const outline = [
    ...xs.toReversed().map((x) => shape.point(side, x, 1)),
    ...xs.slice(1).map((x) => shape.point(side, x, -1)),
  ];
  const normal = normalize([0, -0.2, side]);
  const middle = addVertex(mesh, average(outline), normal, 0.9);
  outline.forEach((point) => addVertex(mesh, point, normal, 0.9));
  for (let vertex = middle + 1; vertex < outline.length; vertex += 1) {
    mesh.indices.push(...(side > 0 ? [middle, vertex + 1, vertex] : [middle, vertex, vertex + 1]));
  }
  return mesh;
}

/**
 * Winglet on the upper side: an inflated blade with a rounded section, which narrows towards its top, sweeps
 * back and curves away from the middle. `from` and `to` are its ends on the chord, `height` is in metres.
 */
export function createFin(shape, side, span, { from, to, height }) {
  const at = side * span;
  const { up, chord } = shape.sectionAt(at);
  const across = normalize(cross([1, 0, 0], up));
  const outward = across[2] * side > 0 ? across : scale(across, -1);
  const length = to - from;

  // `v` goes from the sail (0) to the top of the winglet (1), `u` from its leading edge (0) to the back (1).
  const point = (u, v, face) => {
    const lead = from + length * 0.45 * v ** 1.8;
    const trail = to - length * 0.08 * v ** 2;
    const x = mix([lead], [trail], u)[0];
    // Beyond the trailing edge, the winglet goes on straight back.
    const base = add(shape.point(at, Math.min(x, 1), 1), [-Math.max(x - 1, 0) * chord, 0, 0]);
    const lean = WINGLET_LEAN * height * v ** 2;
    const thickness = WINGLET_THICKNESS * Math.sqrt(1 - 0.9 * v ** 2) * 2.6 * Math.sqrt(u) * (1 - u);
    // The foot sinks a little into the fabric, to leave no gap under it.
    const rise = height * v - 0.012 * (1 - v);
    return add(add(base, scale(up, rise)), scale(outward, lean + face * thickness));
  };

  return mergeMeshes([-1, 1].map((face) => createFinFace(point, face, scale(outward, face))));
}

/** One side of a winglet, whose triangles look towards `facing`. */
function createFinFace(point, face, facing) {
  const mesh = createMesh();
  const columns = Array.from({ length: WINGLET_ROWS }, (_, row) =>
    Array.from({ length: WINGLET_STEPS }, (_, step) => {
      const [u, v] = [spread(step, WINGLET_STEPS), row / (WINGLET_ROWS - 1)];
      // Darker at its foot and along its edges, for its volume to show on a pale fabric.
      // Seams between its small cells, as on the sail.
      const seam = 1 - 0.22 * Math.exp(-((Math.min(Math.abs(u - 0.33), Math.abs(u - 0.66)) / 0.05) ** 2));
      const shade = (1 - 0.42 * (1 - v) ** 1.5) * (1 - 0.18 * (2 * u - 1) ** 4) * seam;
      return addVertex(mesh, point(u, v, face), [0, 0, 0], shade);
    }),
  );
  const [first, second, third] = [columns[0][4], columns[0][5], columns[1][5]].map((index) => mesh.positions[index]);
  const isTurned = dot(cross(subtract(second, first), subtract(third, first)), facing) < 0;
  forEachQuad(columns, (a, b, c, d) =>
    mesh.indices.push(...(isTurned ? [a, c, b, a, d, c] : [a, b, c, a, c, d])),
  );
  setSmoothNormals(mesh);
  return mesh;
}

/**
 * Lines: main lines from the risers, which split twice before the sail. `rows` are their positions on the
 * chord: three on most wings, two on the two-liners.
 */
export function createLines(shape, rows, risers, pulleys) {
  const lines = [];
  const perRow = 12;
  const half = shape.cells / 2;
  const spacing = (half * 0.9 - 1) / (perRow - 1);
  for (const side of [-1, 1]) {
    rows.forEach((x, row) => {
      // With two rows, the last one hangs from the rear riser.
      const riser = onSide(risers[row === rows.length - 1 ? 2 : row], side);
      const attachments = Array.from({ length: perRow }, (_, index) =>
        shape.point(side * spanOfRib(shape, half + 1 + index * spacing), x, -1),
      );
      for (let main = 0; main < perRow / 4; main += 1) {
        lines.push(...createCascade(riser, attachments.slice(main * 4, main * 4 + 4)));
      }
    });
    // The stabilizer line holds the tip.
    lines.push([onSide(risers[1], side), shape.point(side * 0.97, 0.35, -1)]);
    lines.push(...createBrakeLines(shape, pulleys[side], side));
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

/** The brake line goes from its pulley, on the last riser, to the trailing edge. */
function createBrakeLines(shape, pulley, side) {
  const attachments = Array.from({ length: BRAKE_FANS * 3 }, (_, index) =>
    shape.point(side * (0.09 + index * 0.068), 1, 1),
  );
  const split = mix(pulley, average(attachments), 0.55);
  const fans = Array.from({ length: BRAKE_FANS }, (_, fan) => attachments.slice(fan * 3, fan * 3 + 3));
  return [
    [pulley, split],
    ...fans.flatMap((fan) => {
      const middle = mix(split, average(fan), 0.6);
      return [[split, middle], ...fan.map((attachment) => [middle, attachment])];
    }),
  ];
}
