// Triangle meshes: { positions, normals, shades, params, indices }.
// `shades` darken the color of each vertex, `params` are free values used to cut the mesh.
import { gradient } from './shapes.mjs';
import { add, clamp, cross, curveThrough, dot, mix, normalize, perpendicular, scale, subtract } from './vector.mjs';

const AXES = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

export const createMesh = () => ({
  positions: [],
  normals: [],
  shades: [],
  params: [],
  indices: [],
});

export function addVertex(mesh, position, normal, shade = 1, params = []) {
  mesh.positions.push(position);
  mesh.normals.push(normal);
  mesh.shades.push(shade);
  mesh.params.push(params);
  return mesh.positions.length - 1;
}

export function mergeMeshes(meshes) {
  const merged = createMesh();
  for (const mesh of meshes) {
    const first = merged.positions.length;
    for (const key of ['positions', 'normals', 'shades', 'params']) {
      merged[key] = merged[key].concat(mesh[key]);
    }
    merged.indices = merged.indices.concat(mesh.indices.map((index) => index + first));
  }
  return merged;
}

/**
 * The other side of a thin surface, at the same place. Cesium draws only the front of a shell: without this, one
 * sees the sky through it from inside.
 */
export function turnInside(mesh) {
  return {
    ...mesh,
    normals: mesh.normals.map((normal) => normal.map((value) => -value)),
    indices: mesh.indices.flatMap((_, index, all) => (index % 3 ? [] : [all[index], all[index + 2], all[index + 1]])),
  };
}

/**
 * Covers a shape with triangles of about `cell` metres, between two corners (surface nets).
 * The vertices are then moved exactly onto the surface.
 */
export function meshShape(shape, min, max, cell) {
  const size = AXES.map((_, axis) => Math.ceil((max[axis] - min[axis]) / cell) + 1);
  const strides = [1, size[0], size[0] * size[1]];
  const at = (index) => {
    const x = index % size[0];
    const y = Math.floor(index / strides[1]) % size[1];
    return [x, y, Math.floor(index / strides[2])];
  };
  const toPoint = (grid) => grid.map((value, axis) => min[axis] + value * cell);
  const distances = Float64Array.from({ length: strides[2] * size[2] }, (_, index) =>
    shape(toPoint(at(index))),
  );
  const mesh = createMesh();
  const vertexOf = new Map();
  const corners = Array.from({ length: 8 }, (_, corner) => [corner & 1, (corner >> 1) & 1, corner >> 2]);
  const offsets = corners.map((corner) => dot(corner, strides));

  for (let index = 0; index < distances.length; index += 1) {
    const grid = at(index);
    if (grid.some((value, axis) => value >= size[axis] - 1)) {
      continue;
    }
    const values = offsets.map((offset) => distances[index + offset]);
    const crossings = findCrossings(corners, values);
    if (crossings.length > 0) {
      const middle = scale(crossings.reduce(add), 1 / crossings.length);
      const position = moveToSurface(shape, toPoint(add(grid, middle)), cell);
      vertexOf.set(index, addVertex(mesh, position, normalize(gradient(shape, position))));
    }
  }
  joinCells(mesh, vertexOf, distances, strides, at);
  return mesh;
}

/** Points where the surface crosses the edges of a cell. */
function findCrossings(corners, values) {
  const crossings = [];
  for (let a = 0; a < 8; a += 1) {
    for (const bit of [1, 2, 4]) {
      const b = a | bit;
      if (b !== a && values[a] < 0 !== values[b] < 0) {
        crossings.push(mix(corners[a], corners[b], values[a] / (values[a] - values[b])));
      }
    }
  }
  return crossings;
}

function moveToSurface(shape, start, cell) {
  let position = start;
  for (let step = 0; step < 3; step += 1) {
    const slope = gradient(shape, position);
    const move = -shape(position) / Math.max(dot(slope, slope), 0.25);
    position = add(position, scale(slope, clamp(move, -cell / 3, cell / 3)));
  }
  return position;
}

/** Makes two triangles around each edge of the grid that the surface crosses. */
function joinCells(mesh, vertexOf, distances, strides, at) {
  for (let index = 0; index < distances.length; index += 1) {
    const grid = at(index);
    for (let axis = 0; axis < 3; axis += 1) {
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
      const isInside = distances[index] < 0;
      if (grid[u] === 0 || grid[v] === 0 || isInside === distances[index + strides[axis]] < 0) {
        continue;
      }
      const [a, b, c, d] = [
        index - strides[u] - strides[v],
        index - strides[v],
        index,
        index - strides[u],
      ].map((cell) => vertexOf.get(cell));
      if ([a, b, c, d].includes(undefined)) {
        continue;
      }
      mesh.indices.push(...(isInside ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
    }
  }
}

/** Keeps only the triangles that have at least one vertex accepted by the test. */
export function keepTriangles(mesh, test) {
  const isKept = mesh.positions.map(test);
  const indices = [];
  for (let index = 0; index < mesh.indices.length; index += 3) {
    const triangle = mesh.indices.slice(index, index + 3);
    if (triangle.some((vertex) => isKept[vertex])) {
      indices.push(...triangle);
    }
  }
  return compact({ ...mesh, indices });
}

/** Removes the vertices that no triangle uses. */
export function compact(mesh) {
  const result = createMesh();
  const moved = new Map();
  result.indices = mesh.indices.map((vertex) => {
    if (!moved.has(vertex)) {
      moved.set(
        vertex,
        addVertex(
          result,
          mesh.positions[vertex],
          mesh.normals[vertex],
          mesh.shades[vertex],
          mesh.params[vertex],
        ),
      );
    }
    return moved.get(vertex);
  });
  return result;
}

/**
 * Gives a material to each triangle, in `mesh.materials`. Each region takes what is negative in its
 * field, in order. The triangles are cut along the limits, and stay joined to each other.
 */
export function paint(mesh, regions, restMaterial) {
  return regions.reduce(paintRegion, {
    ...mesh,
    materials: Array.from({ length: mesh.indices.length / 3 }, () => restMaterial),
    isRest: Array.from({ length: mesh.indices.length / 3 }, () => true),
  });
}

function paintRegion(mesh, { material, field }) {
  const values = mesh.positions.map((position, vertex) => field(position, mesh.params[vertex]));
  if (values.every((value) => value >= 0)) {
    return mesh;
  }
  const result = { ...mesh, indices: [], materials: [], isRest: [] };
  for (const key of ['positions', 'normals', 'shades', 'params']) {
    result[key] = [...mesh[key]];
  }
  const crossings = new Map();
  const crossEdge = (a, b) => {
    const [from, to] = a < b ? [a, b] : [b, a];
    const key = `${from}/${to}`;
    if (!crossings.has(key)) {
      crossings.set(key, addMiddle(result, from, to, values[from] / (values[from] - values[to])));
    }
    return crossings.get(key);
  };
  for (let index = 0; index < mesh.indices.length; index += 3) {
    const triangle = mesh.indices.slice(index, index + 3);
    const wasRest = mesh.isRest[index / 3];
    for (const isInside of [true, false]) {
      const polygon = clipTriangle(triangle, (vertex) => values[vertex] < 0 === isInside, crossEdge);
      for (let corner = 2; corner < polygon.length; corner += 1) {
        result.indices.push(polygon[0], polygon[corner - 1], polygon[corner]);
        result.materials.push(wasRest && isInside ? material : mesh.materials[index / 3]);
        result.isRest.push(wasRest && !isInside);
      }
    }
  }
  return result;
}

/** Separates a painted mesh into one part per material. */
export function splitMaterials(mesh) {
  return [...new Set(mesh.materials)].map((material) => ({
    material,
    mesh: compact({
      ...mesh,
      indices: mesh.indices.filter((_, index) => mesh.materials[Math.floor(index / 3)] === material),
    }),
  }));
}

function clipTriangle(triangle, isInside, crossEdge) {
  return triangle.flatMap((vertex, corner) => {
    const next = triangle[(corner + 1) % 3];
    const kept = isInside(vertex) ? [vertex] : [];
    return isInside(vertex) === isInside(next) ? kept : [...kept, crossEdge(vertex, next)];
  });
}

function addMiddle(mesh, a, b, ratio) {
  const between = (values) => values[a] * (1 - ratio) + values[b] * ratio;
  return addVertex(
    mesh,
    mix(mesh.positions[a], mesh.positions[b], ratio),
    normalize(mix(mesh.normals[a], mesh.normals[b], ratio)),
    between(mesh.shades),
    mesh.params[a].map((_, index) => between(mesh.params.map((params) => params?.[index]))),
  );
}

/** Darkens the hollows: the closer the other surfaces above a vertex, the less light it gets. */
export function shadeHollows(mesh, scene) {
  const reaches = [0.012, 0.03, 0.06, 0.11, 0.18];
  mesh.shades = mesh.positions.map((position, vertex) => {
    let hidden = 0;
    reaches.forEach((reach, step) => {
      const free = scene(add(position, scale(mesh.normals[vertex], reach)));
      hidden += (Math.max(reach - free, 0) / reach) * 0.75 ** step;
    });
    return mesh.shades[vertex] * clamp(1 - 0.3 * hidden, 0.25, 1);
  });
  return mesh;
}

/** Flat band along a path. `outward[i]` is the direction that the flat side faces. */
export function createBand(path, outward, width, thickness) {
  const mesh = createMesh();
  const corners = [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ];
  const rings = path.map((point, index) => {
    const before = path[Math.max(index - 1, 0)];
    const after = path[Math.min(index + 1, path.length - 1)];
    const up = perpendicular(outward[index], normalize(subtract(after, before)));
    const side = normalize(cross(normalize(subtract(after, before)), up));
    return { up, side, corners: corners.map(([s, u]) =>
      add(point, add(scale(side, (s * width) / 2), scale(up, (u * thickness) / 2)))) };
  });
  // Each face has its own vertices, to keep sharp edges.
  const faces = [
    [0, 1, 'up', 1],
    [1, 2, 'side', 1],
    [2, 3, 'up', -1],
    [3, 0, 'side', -1],
  ];
  for (const [a, b, direction, sign] of faces) {
    rings.forEach((ring, index) => {
      const normal = scale(ring[direction], sign);
      const first = addVertex(mesh, ring.corners[a], normal);
      addVertex(mesh, ring.corners[b], normal);
      if (index > 0) {
        mesh.indices.push(first - 2, first - 1, first + 1, first - 2, first + 1, first);
      }
    });
  }
  return mesh;
}

/** Round wire along a path. */
export function createWire(path, radius, steps = 8) {
  const mesh = createMesh();
  let side = [0, 0, 1];
  path.forEach((point, index) => {
    const before = path[Math.max(index - 1, 0)];
    const after = path[Math.min(index + 1, path.length - 1)];
    const axis = normalize(subtract(after, before));
    side = perpendicular(Math.abs(dot(side, axis)) > 0.95 ? [axis[1], axis[2], axis[0]] : side, axis);
    const other = cross(axis, side);
    for (let step = 0; step < steps; step += 1) {
      const angle = (2 * Math.PI * step) / steps;
      const normal = add(scale(side, Math.cos(angle)), scale(other, Math.sin(angle)));
      const vertex = addVertex(mesh, add(point, scale(normal, radius)), normal);
      const next = vertex - step + ((step + 1) % steps);
      if (index > 0) {
        mesh.indices.push(vertex - steps, next - steps, next, vertex - steps, next, vertex);
      }
    }
  });
  return mesh;
}

/** Finger: a round tube through `joints`, which are [position, radius], with a round tip. */
export function createFinger(joints, sides = 8, steps = 3) {
  const path = curveThrough(joints.map(([point]) => point), steps);
  const radii = path.map((_, index) => {
    const joint = Math.min(Math.floor(index / steps), joints.length - 2);
    const ratio = index / steps - joint;
    return joints[joint][1] * (1 - ratio) + joints[joint + 1][1] * ratio;
  });
  const [tip, tipRadius] = [path.at(-1), radii.at(-1)];
  const ahead = normalize(subtract(tip, path.at(-2)));
  const body = path.length;
  for (const angle of [45, 89].map((degrees) => (degrees * Math.PI) / 180)) {
    path.push(add(tip, scale(ahead, tipRadius * Math.sin(angle))));
    radii.push(tipRadius * Math.cos(angle));
  }
  const mesh = createWire(path, 1, sides);
  mesh.positions = mesh.normals.map((normal, vertex) => {
    const ring = Math.floor(vertex / sides);
    return add(path[ring], scale(normal, radii[ring]));
  });
  mesh.normals = mesh.normals.map((normal, vertex) =>
    vertex < body * sides ? normal : normalize(subtract(mesh.positions[vertex], tip)),
  );
  return mesh;
}

/** Closed round bar along a path. */
export function createRod(path, radius, steps = 10) {
  const mesh = createWire(path, radius, steps);
  for (const [point, next, first] of [
    [path[0], path[1], 0],
    [path.at(-1), path.at(-2), (path.length - 1) * steps],
  ]) {
    const normal = normalize(subtract(point, next));
    const ring = Array.from({ length: steps }, (_, step) =>
      addVertex(mesh, mesh.positions[first + step], normal),
    );
    for (let step = 2; step < steps; step += 1) {
      const [b, c] = first === 0 ? [ring[step], ring[step - 1]] : [ring[step - 1], ring[step]];
      mesh.indices.push(ring[0], b, c);
    }
  }
  return mesh;
}
