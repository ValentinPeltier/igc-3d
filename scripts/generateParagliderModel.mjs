// Generates public/models/paraglider.gltf, a glTF 2.0 file with its binary data embedded.
// Model axes: +X forward, +Y up, +Z to the right of the pilot. Unit: metre.
// The origin is under the harness, because the GPS that records the flight is with the pilot.
import { mkdirSync, writeFileSync } from 'node:fs';

const OUTPUT = new URL('../public/models/paraglider.gltf', import.meta.url);
/** Quarter turn around Y: Cesium and glTF expect a model to face +Z. */
const FACE_FORWARD = [0, -Math.SQRT1_2, 0, Math.SQRT1_2];

const COLORS = {
  sail: '#FACC15',
  sailTip: '#F8FAFC',
  intake: '#1F2937',
  line: '#111827',
  pod: '#1F2937',
  podStripe: '#FACC15',
  suit: '#B91C1C',
  glove: '#111827',
  helmet: '#F8FAFC',
  visor: '#0F172A',
};
/** Share of its color that the sail emits: light shines through the fabric. */
const SAIL_GLOW = 0.25;
const LINE_OPACITY = 0.6;

const WING_TOP = 7.8;
const WING_HALF_WIDTH = 5;
const WING_ARC_HEIGHT = 3.6;
const WING_ARC_DEG = 72;
const WING_CELLS = 36;
const ROOT_CHORD = 2.75;
/** 0 keeps the same chord everywhere, 1 brings the tips to a point. */
const WING_TAPER = 0.94;
const LEADING_EDGE_X = 0.95;
const TIP_SWEEP = 0.5;
const PROFILE_THICKNESS = 0.17;
const PROFILE_CAMBER = 0.03;
const PROFILE_STEPS = 14;
/** Fabric pinched at the ribs, and swollen by the air between them. */
const RIB_SWELL = 0.92;
const CELL_SWELL = 1.08;
/** Position along the half span where the color of the tips starts. */
const TIP_COLOR_START = 0.8;

/** Attachments of the lines: rows from front to back, as a share of the chord. */
const LINE_ROWS = [0.1, 0.36, 0.62];
const LINE_GROUPS = [
  [0.08, 0.22, 0.36],
  [0.5, 0.64, 0.78],
];
const STABILIZER_SPAN = 0.96;
const BRAKE_SPANS = [0.2, 0.38, 0.56, 0.74];
/** Where the lines split, between the pilot and the wing. */
const LINE_SPLIT = 0.62;

const CARABINER = [0, 0.72, 0.23];
const RISER_TOP = [-0.03, 1.25, 0.26];
const SHOULDER = [-0.27, 1, 0.19];
const ELBOW = [-0.02, 0.93, 0.39];
const HAND = [0.05, 1.25, 0.36];

const RING_STEPS = 16;
const FLOAT = 5126;
const UNSIGNED_SHORT = 5123;
const ARRAY_BUFFER = 34962;
const ELEMENT_ARRAY_BUFFER = 34963;
const LINES = 1;
const TRIANGLES = 4;

const toRadians = (degrees) => (degrees * Math.PI) / 180;
const add = (a, b) => a.map((value, axis) => value + b[axis]);
const subtract = (a, b) => a.map((value, axis) => value - b[axis]);
const scale = (vector, factor) => vector.map((value) => value * factor);
const mix = (a, b, ratio) => add(scale(a, 1 - ratio), scale(b, ratio));
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (vector) => {
  const length = Math.hypot(...vector);
  return length > 0 ? scale(vector, 1 / length) : [0, 1, 0];
};
const average = (points) => scale(points.reduce(add), 1 / points.length);
const onSide = ([x, y, z], side) => [x, y, z * side];

// Surfaces

const createMesh = () => ({ positions: [], indices: [] });

/** Joins successive rows of points. `selectQuad` can keep only a part of the surface. */
function joinRows(rows, first, isClosed, selectQuad = () => true) {
  const size = rows[0].length;
  const indices = [];
  for (let row = 0; row < rows.length - 1; row += 1) {
    for (let column = 0; column < (isClosed ? size : size - 1); column += 1) {
      if (!selectQuad(row, column)) {
        continue;
      }
      const next = (column + 1) % size;
      const a = first + row * size;
      const b = a + size;
      indices.push(a + column, b + column, b + next, a + column, b + next, a + next);
    }
  }
  return indices;
}

function addTube(mesh, rings) {
  mesh.indices.push(...joinRows(rings, mesh.positions.length, true));
  mesh.positions.push(...rings.flat());
}

function createRing(center, axisA, axisB) {
  return Array.from({ length: RING_STEPS }, (_, step) => {
    const angle = (2 * Math.PI * step) / RING_STEPS;
    return add(center, add(scale(axisA, Math.cos(angle)), scale(axisB, Math.sin(angle))));
  });
}

function addEllipsoid(mesh, center, [radiusX, radiusY, radiusZ]) {
  const steps = RING_STEPS / 2;
  const rings = Array.from({ length: steps + 1 }, (_, step) => {
    const angle = (Math.PI * step) / steps;
    const radius = Math.sin(angle);
    return createRing(
      add(center, [0, radiusY * Math.cos(angle), 0]),
      [radiusX * radius, 0, 0],
      [0, 0, radiusZ * radius],
    );
  });
  addTube(mesh, rings);
}

/** Adds a limb with round ends. `width` stretches it sideways. */
function addLimb(mesh, from, to, radiusFrom, radiusTo, width = 1) {
  const direction = normalize(subtract(to, from));
  const side = normalize(cross(direction, Math.abs(direction[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1]));
  const across = cross(direction, side);
  const ringAt = (center, radius, angle) =>
    createRing(
      add(center, scale(direction, radius * Math.sin(angle))),
      scale(side, radius * Math.cos(angle)),
      scale(across, radius * Math.cos(angle) * width),
    );
  const angles = [0, 1, 2, 3].map((step) => (step * Math.PI) / 6);
  addTube(mesh, [
    ...angles.toReversed().map((angle) => ringAt(from, radiusFrom, -angle)),
    ...angles.map((angle) => ringAt(to, radiusTo, angle)),
  ]);
}

/** Smooth normals: each vertex takes the average direction of the triangles around it. */
function computeNormals({ positions, indices }) {
  const sums = positions.map(() => [0, 0, 0]);
  for (let index = 0; index < indices.length; index += 3) {
    const [a, b, c] = indices.slice(index, index + 3);
    const normal = cross(
      subtract(positions[b], positions[a]),
      subtract(positions[c], positions[a]),
    );
    for (const vertex of [a, b, c]) {
      sums[vertex] = add(sums[vertex], normal);
    }
  }
  return sums.map(normalize);
}

// Wing

/** Half thickness of a NACA profile with a closed trailing edge, for a chord of 1. */
function halfThickness(x) {
  const shape =
    0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x ** 2 + 0.2843 * x ** 3 - 0.1036 * x ** 4;
  return 5 * PROFILE_THICKNESS * shape;
}

/**
 * Point of the sail. `span` goes from -1 (left tip) to 1 (right tip), `x` from 0 (leading edge)
 * to 1 (trailing edge), and `face` is 1 above and -1 below.
 */
function wingPoint(span, x, face, swell = 1) {
  const angle = toRadians(WING_ARC_DEG) * span;
  const chord = ROOT_CHORD * Math.sqrt(1 - (WING_TAPER * span) ** 2);
  const height = chord * (PROFILE_CAMBER * 4 * x * (1 - x) + face * swell * halfThickness(x));
  const outward = normalize([
    0,
    Math.cos(angle) / WING_ARC_HEIGHT,
    Math.sin(angle) / WING_HALF_WIDTH,
  ]);
  const base = [
    LEADING_EDGE_X - TIP_SWEEP * span ** 2 - x * chord,
    WING_TOP - WING_ARC_HEIGHT * (1 - Math.cos(angle)),
    WING_HALF_WIDTH * Math.sin(angle),
  ];
  return add(base, scale(outward, height));
}

/** Outline of the sail at one position: from the trailing edge over the top, and back below. */
function createProfile(span, swell) {
  return Array.from({ length: 2 * PROFILE_STEPS + 1 }, (_, step) => {
    const x = (1 + Math.cos((Math.PI * step) / PROFILE_STEPS)) / 2;
    return wingPoint(span, x, step <= PROFILE_STEPS ? 1 : -1, swell);
  });
}

function createWing() {
  const sections = 2 * WING_CELLS;
  const spanAt = (section) => (2 * section) / sections - 1;
  const profiles = Array.from({ length: sections + 1 }, (_, section) =>
    createProfile(spanAt(section), section % 2 === 0 ? RIB_SWELL : CELL_SWELL),
  );
  // Flat profiles close both tips.
  const rows = [createProfile(-1, 0), ...profiles, createProfile(1, 0)];
  const isIntake = (_, column) => column === PROFILE_STEPS + 1;
  const isTip = (row) => Math.abs(spanAt(row - 0.5)) > TIP_COLOR_START;
  const mesh = { positions: rows.flat(), indices: joinRows(rows, 0, false) };
  const select = (test) => joinRows(rows, 0, false, test);
  return {
    positions: mesh.positions,
    normals: computeNormals(mesh),
    parts: [
      { material: 'intake', indices: select(isIntake) },
      { material: 'sailTip', indices: select((row, column) => !isIntake(row, column) && isTip(row)) },
      { material: 'sail', indices: select((row, column) => !isIntake(row, column) && !isTip(row)) },
    ],
  };
}

function createLines() {
  const mesh = createMesh();
  const addLine = (from, to) => {
    mesh.indices.push(mesh.positions.length, mesh.positions.length + 1);
    mesh.positions.push(from, to);
  };
  const addCascade = (from, attachments) => {
    const split = mix(from, average(attachments), LINE_SPLIT);
    addLine(from, split);
    attachments.forEach((attachment) => addLine(split, attachment));
  };
  for (const side of [-1, 1]) {
    const riser = onSide(RISER_TOP, side);
    for (const x of LINE_ROWS) {
      for (const group of LINE_GROUPS) {
        addCascade(riser, group.map((span) => wingPoint(side * span, x, -1, RIB_SWELL)));
      }
      addLine(riser, wingPoint(side * STABILIZER_SPAN, x, -1, RIB_SWELL));
    }
    addCascade(onSide(HAND, side), BRAKE_SPANS.map((span) => wingPoint(side * span, 1, -1)));
  }
  return mesh;
}

// Pilot

/** Outline of the pod: position along X, height of the centre, half height and half width. */
const POD_SECTIONS = [
  [-0.52, 0.66, 0.01, 0.01],
  [-0.47, 0.62, 0.12, 0.09],
  [-0.36, 0.53, 0.24, 0.17],
  [-0.18, 0.41, 0.33, 0.23],
  [0.05, 0.33, 0.33, 0.25],
  [0.3, 0.35, 0.27, 0.23],
  [0.6, 0.43, 0.2, 0.19],
  [0.95, 0.52, 0.16, 0.15],
  [1.2, 0.58, 0.13, 0.12],
  [1.31, 0.61, 0.07, 0.07],
  [1.34, 0.62, 0.01, 0.01],
];
/** Quads of the pod, around it, that form a stripe on each side. */
const POD_STRIPE = [0, 7, 8, 15];

function createPod() {
  const rings = POD_SECTIONS.map(([x, y, halfHeight, halfWidth]) =>
    createRing([x, y, 0], [0, 0, halfWidth], [0, halfHeight, 0]),
  );
  const mesh = { positions: rings.flat(), indices: joinRows(rings, 0, true) };
  const isStripe = (_, column) => POD_STRIPE.includes(column);
  return {
    positions: mesh.positions,
    normals: computeNormals(mesh),
    parts: [
      { material: 'podStripe', indices: joinRows(rings, 0, true, isStripe) },
      { material: 'pod', indices: joinRows(rings, 0, true, (...quad) => !isStripe(...quad)) },
    ],
  };
}

function createBody() {
  const mesh = createMesh();
  addLimb(mesh, [-0.05, 0.55, 0], [-0.27, 0.98, 0], 0.13, 0.12, 1.6);
  addLimb(mesh, [-0.27, 1.02, 0], [-0.25, 1.18, 0], 0.07, 0.06);
  for (const side of [-1, 1]) {
    addLimb(mesh, onSide(SHOULDER, side), onSide(ELBOW, side), 0.075, 0.06);
    addLimb(mesh, onSide(ELBOW, side), onSide(HAND, side), 0.06, 0.045);
  }
  return mesh;
}

function createGloves() {
  const mesh = createMesh();
  for (const side of [-1, 1]) {
    addEllipsoid(mesh, onSide(HAND, side), [0.06, 0.07, 0.055]);
    addLimb(mesh, onSide(CARABINER, side), onSide(RISER_TOP, side), 0.018, 0.012);
  }
  return mesh;
}

function createHelmet() {
  const mesh = createMesh();
  addEllipsoid(mesh, [-0.24, 1.31, 0], [0.165, 0.15, 0.135]);
  // Chin guard.
  addEllipsoid(mesh, [-0.2, 1.225, 0], [0.155, 0.07, 0.115]);
  return mesh;
}

function createVisor() {
  const mesh = createMesh();
  addEllipsoid(mesh, [-0.2, 1.315, 0], [0.14, 0.055, 0.128]);
  return mesh;
}

// File

/** Collects binary data, and describes it with the bufferViews and accessors of glTF. */
class BinaryWriter {
  chunks = [];
  byteLength = 0;
  bufferViews = [];
  accessors = [];

  addVectors(vectors, withBounds) {
    const axes = [0, 1, 2];
    // Bounds must match the stored 32-bit values exactly.
    const rounded = vectors.map((vector) => vector.map(Math.fround));
    const bounds = withBounds && {
      min: axes.map((axis) => Math.min(...rounded.map((vector) => vector[axis]))),
      max: axes.map((axis) => Math.max(...rounded.map((vector) => vector[axis]))),
    };
    return this.add(new Float32Array(rounded.flat()), ARRAY_BUFFER, {
      componentType: FLOAT,
      count: vectors.length,
      type: 'VEC3',
      ...bounds,
    });
  }

  addIndices(indices) {
    return this.add(new Uint16Array(indices), ELEMENT_ARRAY_BUFFER, {
      componentType: UNSIGNED_SHORT,
      count: indices.length,
      type: 'SCALAR',
    });
  }

  add(data, target, accessor) {
    const bytes = Buffer.from(data.buffer);
    this.bufferViews.push({
      buffer: 0,
      byteOffset: this.byteLength,
      byteLength: bytes.length,
      target,
    });
    this.accessors.push({ bufferView: this.bufferViews.length - 1, ...accessor });
    const padding = Buffer.alloc((4 - (bytes.length % 4)) % 4);
    this.chunks.push(bytes, padding);
    this.byteLength += bytes.length + padding.length;
    return this.accessors.length - 1;
  }

  toBuffer() {
    const data = Buffer.concat(this.chunks).toString('base64');
    return {
      byteLength: this.byteLength,
      uri: `data:application/octet-stream;base64,${data}`,
    };
  }
}

/** Converts a #RRGGBB color to the linear values that glTF expects. */
function toLinearColor(hex) {
  return [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    return Number(linear.toFixed(4));
  });
}

function createMaterial([name, hex]) {
  const color = toLinearColor(hex);
  const isLine = name === 'line';
  return {
    name: `${name}Material`,
    pbrMetallicRoughness: {
      baseColorFactor: [...color, isLine ? LINE_OPACITY : 1],
      metallicFactor: 0,
      roughnessFactor: 0.8,
    },
    ...(name.startsWith('sail') && { emissiveFactor: scale(color, SAIL_GLOW) }),
    ...(isLine && { alphaMode: 'BLEND' }),
    doubleSided: true,
  };
}

/** A mesh in a single color, with the same shape as those that have several. */
function singleColor(mesh, material) {
  return {
    positions: mesh.positions,
    normals: computeNormals(mesh),
    parts: [{ material, indices: mesh.indices }],
  };
}

function createGltf() {
  const writer = new BinaryWriter();
  const materials = Object.entries(COLORS);
  const findMaterial = (name) => materials.findIndex(([key]) => key === name);
  const lines = createLines();
  const models = {
    wing: createWing(),
    lines: {
      positions: lines.positions,
      parts: [{ material: 'line', indices: lines.indices, mode: LINES }],
    },
    pod: createPod(),
    body: singleColor(createBody(), 'suit'),
    gloves: singleColor(createGloves(), 'glove'),
    helmet: singleColor(createHelmet(), 'helmet'),
    visor: singleColor(createVisor(), 'visor'),
  };
  const meshes = Object.entries(models).map(([name, { positions, normals, parts }]) => {
    const attributes = { POSITION: writer.addVectors(positions, true) };
    if (normals) {
      attributes.NORMAL = writer.addVectors(normals, false);
    }
    const primitives = parts.map(({ material, indices, mode = TRIANGLES }) => ({
      attributes,
      indices: writer.addIndices(indices),
      material: findMaterial(material),
      mode,
    }));
    return { name, primitives };
  });
  return {
    asset: { version: '2.0', generator: 'generateParagliderModel.mjs' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [
      {
        name: 'paraglider',
        rotation: FACE_FORWARD,
        children: meshes.map((_, index) => index + 1),
      },
      ...meshes.map(({ name }, mesh) => ({ name, mesh })),
    ],
    meshes,
    materials: materials.map(createMaterial),
    accessors: writer.accessors,
    bufferViews: writer.bufferViews,
    buffers: [writer.toBuffer()],
  };
}

mkdirSync(new URL('.', OUTPUT), { recursive: true });
writeFileSync(OUTPUT, `${JSON.stringify(createGltf())}\n`);
