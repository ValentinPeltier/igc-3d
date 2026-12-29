// Writes parts as a glTF 2.0 file with its binary data embedded.

const BYTE = 5120;
const UNSIGNED_BYTE = 5121;
const SHORT = 5122;
const UNSIGNED_SHORT = 5123;
const ARRAY_BUFFER = 34962;
const ELEMENT_ARRAY_BUFFER = 34963;
const LINES = 1;
/** Quarter turn around Y: Cesium and glTF expect a model to face +Z. */
const FACE_FORWARD = [0, -Math.SQRT1_2, 0, Math.SQRT1_2];

/** Collects binary data, and describes it with the bufferViews and accessors of glTF. */
class BinaryWriter {
  chunks = [];
  byteLength = 0;
  bufferViews = [];
  accessors = [];

  /** 16 bits per axis, as shares of `size`: steps of 0.2 mm on the whole wing. */
  addPositions(positions, size) {
    const steps = positions.map((position) => position.map((value) => Math.round((value / size) * 32767)));
    const bound = (choose) =>
      [0, 1, 2].map((axis) => steps.reduce((best, p) => choose(best, p[axis]), steps[0][axis]));
    // A fourth value keeps the vertices aligned on 4 bytes, as glTF requires.
    return this.addVertices(Int16Array.from(steps.flatMap((step) => [...step, 0])), 8, {
      componentType: SHORT,
      normalized: true,
      count: positions.length,
      type: 'VEC3',
      min: bound(Math.min),
      max: bound(Math.max),
    });
  }

  addNormals(normals) {
    // A fourth byte keeps the vertices aligned on 4 bytes, as glTF requires.
    const bytes = normals.flatMap((normal) => [...normal.map((value) => Math.round(value * 127)), 0]);
    return this.addVertices(Int8Array.from(bytes), 4, {
      componentType: BYTE,
      normalized: true,
      count: normals.length,
      type: 'VEC3',
    });
  }

  /** Dark colors need 16 bits: they are linear here, and 8 would show steps. */
  addColors(colors, isPrecise) {
    const max = isPrecise ? 65535 : 255;
    const values = colors.flatMap((color) => [...color, 1].map((value) => Math.round(value * max)));
    const data = isPrecise ? Uint16Array.from(values) : Uint8Array.from(values);
    return this.addVertices(data, isPrecise ? 8 : 4, {
      componentType: isPrecise ? UNSIGNED_SHORT : UNSIGNED_BYTE,
      normalized: true,
      count: colors.length,
      type: 'VEC4',
    });
  }

  addVertices(data, byteStride, accessor) {
    return this.add(data, { target: ARRAY_BUFFER, byteStride }, accessor);
  }

  addIndices(indices) {
    const accessor = { componentType: UNSIGNED_SHORT, count: indices.length, type: 'SCALAR' };
    return this.add(Uint16Array.from(indices), { target: ELEMENT_ARRAY_BUFFER }, accessor);
  }

  add(data, view, accessor) {
    const bytes = Buffer.from(data.buffer);
    this.bufferViews.push({
      buffer: 0,
      byteOffset: this.byteLength,
      byteLength: bytes.length,
      ...view,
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
export function toLinearColor(hex) {
  return [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    return Number(linear.toFixed(4));
  });
}

function createMaterial(name, { color, roughness = 0.8, metallic = 0, glow = 0, opacity = 1, isSolid = false }) {
  const linear = color ? toLinearColor(color) : [1, 1, 1];
  return {
    name: `${name}Material`,
    pbrMetallicRoughness: {
      baseColorFactor: [...linear, opacity],
      metallicFactor: metallic,
      roughnessFactor: roughness,
    },
    ...(glow > 0 && { emissiveFactor: linear.map((value) => value * glow) }),
    ...(opacity < 1 && { alphaMode: 'BLEND' }),
    doubleSided: !isSolid,
  };
}

/** `nodes` gives the parts of each node, with one color per vertex, and `offset` moves the model. */
export function createGltf({ nodes, materials, offset }) {
  const writer = new BinaryWriter();
  const names = Object.keys(materials);
  const findMaterial = (name) => {
    const index = names.indexOf(name);
    if (index < 0) {
      throw new Error(`Unknown material: ${name}`);
    }
    return index;
  };
  const size = Math.max(
    ...Object.values(nodes)
      .flat()
      .flatMap(({ mesh, segments }) => (segments ?? mesh.positions).flat().map(Math.abs)),
  );
  const createPrimitive = ({ material, mesh, segments }) =>
    segments
      ? {
          attributes: {
            POSITION: writer.addPositions(segments, size),
          },
          indices: writer.addIndices(segments.map((_, index) => index)),
          material: findMaterial(material),
          mode: LINES,
        }
      : {
          attributes: {
            POSITION: writer.addPositions(mesh.positions, size),
            NORMAL: writer.addNormals(mesh.normals),
            // Without a color of its own, the material takes it from the vertices.
            COLOR_0: writer.addColors(mesh.colors, !materials[material].color),
          },
          indices: writer.addIndices(mesh.indices),
          material: findMaterial(material),
        };
  const meshes = Object.entries(nodes).map(([name, parts]) => ({
    name,
    primitives: parts.map(createPrimitive),
  }));
  return {
    asset: { version: '2.0', generator: 'generateParagliderModel.mjs' },
    extensionsUsed: ['KHR_mesh_quantization'],
    extensionsRequired: ['KHR_mesh_quantization'],
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [
      {
        name: 'paraglider',
        translation: offset,
        rotation: FACE_FORWARD,
        children: meshes.map((_, index) => index + 1),
      },
      ...meshes.map(({ name }, mesh) => ({ name, mesh, scale: [size, size, size] })),
    ],
    meshes,
    materials: names.map((name) => createMaterial(name, materials[name])),
    accessors: writer.accessors,
    bufferViews: writer.bufferViews,
    buffers: [writer.toBuffer()],
  };
}
