// Generates public/models/paraglider.gltf, a glTF 2.0 file with its binary data embedded.
// Model axes: +X forward, +Y up, +Z to the right of the pilot. Unit: metre.
import { mkdirSync, writeFileSync } from 'node:fs';

const OUTPUT = new URL('../public/models/paraglider.gltf', import.meta.url);

const WING_RADIUS = 6;
const WING_CELLS = 12;
const WING_HALF_ANGLE_DEG = 50;
const WING_CHORD = 2.5;
const WING_THICKNESS = 0.3;
const PILOT_CENTER_Y = -7;
const PILOT_SIZE = [0.5, 0.8, 0.5];
/** Quarter turn around Y: Cesium and glTF expect a model to face +Z. */
const FACE_FORWARD = [0, -Math.SQRT1_2, 0, Math.SQRT1_2];
/** Lines on each side of the wing, at the front and at the back. */
const LINE_ANGLES_DEG = [-42, -16, 16, 42];
const LINE_X = [0.8, -0.6];

const FLOAT = 5126;
const UNSIGNED_SHORT = 5123;
const ARRAY_BUFFER = 34962;
const ELEMENT_ARRAY_BUFFER = 34963;
const LINES = 1;
const TRIANGLES = 4;

const toRadians = (degrees) => (degrees * Math.PI) / 180;
const subtract = (a, b) => a.map((value, axis) => value - b[axis]);
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (vector) => vector.map((value) => value / Math.hypot(...vector));

/** Point of the wing arc, seen from the front, at a distance from its centre. */
function arcPoint(x, angle, radius) {
  return [x, radius * Math.cos(angle) - WING_RADIUS, radius * Math.sin(angle)];
}

/** Adds a box to a mesh. Corners: bit 0 is +X, bit 1 is +Y, bit 2 is +Z. */
function addBox(mesh, corners) {
  const faces = [
    [0, 4, 6, 2], // back
    [1, 3, 7, 5], // front
    [0, 1, 5, 4], // bottom
    [2, 6, 7, 3], // top
    [0, 2, 3, 1], // left
    [4, 5, 7, 6], // right
  ];
  for (const face of faces) {
    const points = face.map((corner) => corners[corner]);
    // Vertices are not shared between faces, so that each face is lit flat.
    const normal = normalize(
      cross(subtract(points[1], points[0]), subtract(points[2], points[0])),
    );
    const first = mesh.positions.length;
    mesh.positions.push(...points);
    mesh.normals.push(normal, normal, normal, normal);
    mesh.indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
}

function createWing() {
  const mesh = { positions: [], normals: [], indices: [] };
  const edgeAngle = (edge) => toRadians((edge / WING_CELLS) * 2 - 1) * WING_HALF_ANGLE_DEG;
  for (let cell = 0; cell < WING_CELLS; cell += 1) {
    const corners = Array.from({ length: 8 }, (_, corner) =>
      arcPoint(
        corner & 1 ? WING_CHORD / 2 : -WING_CHORD / 2,
        edgeAngle(corner & 4 ? cell + 1 : cell),
        corner & 2 ? WING_RADIUS : WING_RADIUS - WING_THICKNESS,
      ),
    );
    addBox(mesh, corners);
  }
  return mesh;
}

function createPilot() {
  const mesh = { positions: [], normals: [], indices: [] };
  const [length, height, width] = PILOT_SIZE;
  const corners = Array.from({ length: 8 }, (_, corner) => [
    corner & 1 ? length / 2 : -length / 2,
    PILOT_CENTER_Y + (corner & 2 ? height / 2 : -height / 2),
    corner & 4 ? width / 2 : -width / 2,
  ]);
  addBox(mesh, corners);
  return mesh;
}

function createLines() {
  const mesh = { positions: [], indices: [] };
  const [, height, width] = PILOT_SIZE;
  for (const angleDeg of LINE_ANGLES_DEG) {
    for (const x of LINE_X) {
      const shoulder = [0, PILOT_CENTER_Y + height / 2, (Math.sign(angleDeg) * width) / 2];
      const first = mesh.positions.length;
      mesh.positions.push(
        shoulder,
        arcPoint(x, toRadians(angleDeg), WING_RADIUS - WING_THICKNESS),
      );
      mesh.indices.push(first, first + 1);
    }
  }
  return mesh;
}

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
  const channels = [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    return Number(linear.toFixed(4));
  });
  return [...channels, 1];
}

function createMaterial(name, color) {
  return {
    name,
    pbrMetallicRoughness: {
      baseColorFactor: toLinearColor(color),
      metallicFactor: 0,
      roughnessFactor: 0.8,
    },
    doubleSided: true,
  };
}

function createGltf() {
  const writer = new BinaryWriter();
  const parts = [
    { name: 'wing', mesh: createWing(), color: '#FACC15', mode: TRIANGLES },
    { name: 'pilot', mesh: createPilot(), color: '#374151', mode: TRIANGLES },
    { name: 'lines', mesh: createLines(), color: '#000000', mode: LINES },
  ];
  const meshes = parts.map(({ name, mesh, mode }, material) => {
    const attributes = { POSITION: writer.addVectors(mesh.positions, true) };
    if (mesh.normals) {
      attributes.NORMAL = writer.addVectors(mesh.normals, false);
    }
    const indices = writer.addIndices(mesh.indices);
    return { name, primitives: [{ attributes, indices, material, mode }] };
  });
  return {
    asset: { version: '2.0', generator: 'generateParagliderModel.mjs' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [
      {
        name: 'paraglider',
        rotation: FACE_FORWARD,
        children: parts.map((_, index) => index + 1),
      },
      ...parts.map(({ name }, mesh) => ({ name, mesh })),
    ],
    meshes,
    materials: parts.map(({ name, color }) =>
      createMaterial(`${name.replace(/s$/, '')}Material`, color),
    ),
    accessors: writer.accessors,
    bufferViews: writer.bufferViews,
    buffers: [writer.toBuffer()],
  };
}

mkdirSync(new URL('.', OUTPUT), { recursive: true });
writeFileSync(OUTPUT, `${JSON.stringify(createGltf(), null, 2)}\n`);
