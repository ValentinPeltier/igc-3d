// Removes the vertices that a mesh does not need: flat areas keep few triangles, curved ones more.
import { compact } from './surface.mjs';
import { cross, distance, dot, normalize, scale, subtract } from './vector.mjs';

/** Largest turn of a triangle when one of its vertices moves, as a cosine. */
const MAX_TURN = 0.6;
/** Weights of the changes of light, against the distance to the original surface in metres. */
const NORMAL_WEIGHT = 0.05;
const SHADE_WEIGHT = 0.01;

/**
 * Merges vertices into their neighbors while the surface moves by less than `maxError` metres. The
 * limits between the materials and the open edges keep their shape.
 */
export function simplify(mesh, maxError) {
  let current = { ...mesh, materials: mesh.materials ?? mesh.indices.map(() => '') };
  const planes = measurePlanes(current);
  for (;;) {
    const next = simplifyOnce(current, planes, maxError);
    if (next.indices.length === current.indices.length) {
      break;
    }
    current = next;
  }
  return mesh.materials ? current : compact(current);
}

const trianglesOf = ({ indices }) =>
  Array.from({ length: indices.length / 3 }, (_, index) => indices.slice(index * 3, index * 3 + 3));

const normalOf = (positions, [a, b, c]) =>
  cross(subtract(positions[b], positions[a]), subtract(positions[c], positions[a]));

/** Planes that each vertex must stay close to, as weighted sums (quadric error metrics). */
function measurePlanes(mesh) {
  const planes = mesh.positions.map(() => new Float64Array(11));
  const addPlane = (vertex, normal, weight) => {
    const plane = [...normal, -dot(normal, mesh.positions[vertex])];
    let slot = 0;
    for (let row = 0; row < 4; row += 1) {
      for (let column = row; column < 4; column += 1) {
        planes[vertex][slot] += weight * plane[row] * plane[column];
        slot += 1;
      }
    }
    planes[vertex][10] += weight;
  };
  const triangles = trianglesOf(mesh);
  const { limits } = findLimits(mesh, triangles);
  for (const triangle of triangles) {
    const normal = normalOf(mesh.positions, triangle);
    const area = Math.hypot(...normal);
    for (const vertex of triangle) {
      addPlane(vertex, normalize(normal), area);
    }
    triangle.forEach((a, corner) => {
      const b = triangle[(corner + 1) % 3];
      if (limits.get(a)?.has(b)) {
        const edge = subtract(mesh.positions[b], mesh.positions[a]);
        const across = normalize(cross(edge, normal));
        for (const vertex of [a, b]) {
          addPlane(vertex, across, dot(edge, edge));
        }
      }
    });
  }
  return planes;
}

/** Distance between a point and the planes gathered in `sum`. */
function measureError(sum, [x, y, z]) {
  const [xx, xy, xz, x1, yy, yz, y1, zz, z1, one, weight] = sum;
  const squared =
    xx * x * x + yy * y * y + zz * z * z + one +
    2 * (xy * x * y + xz * x * z + yz * y * z + x1 * x + y1 * y + z1 * z);
  return Math.sqrt(Math.max(squared, 0) / Math.max(weight, 1e-12));
}

/** Edges between two materials or on an opening, as the neighbors of each vertex along them. */
function findLimits(mesh, triangles) {
  const edges = new Map();
  const neighbors = new Map();
  const link = (map, a, b) => map.set(a, (map.get(a) ?? new Set()).add(b));
  triangles.forEach((triangle, index) => {
    triangle.forEach((a, corner) => {
      const b = triangle[(corner + 1) % 3];
      const key = a < b ? `${a}/${b}` : `${b}/${a}`;
      edges.set(key, [...(edges.get(key) ?? []), mesh.materials[index]]);
      link(neighbors, a, b);
      link(neighbors, b, a);
    });
  });
  const limits = new Map();
  for (const [key, sides] of edges) {
    if (sides.length !== 2 || sides[0] !== sides[1]) {
      const [a, b] = key.split('/').map(Number);
      link(limits, a, b);
      link(limits, b, a);
    }
  }
  return { limits, neighbors };
}

/** Merges the vertices with the smallest changes first. Two merges never touch the same triangle. */
function simplifyOnce(mesh, planes, maxError) {
  const { positions, normals, shades } = mesh;
  const triangles = trianglesOf(mesh);
  const { limits, neighbors } = findLimits(mesh, triangles);
  const around = positions.map(() => []);
  triangles.forEach((triangle) => triangle.forEach((vertex) => around[vertex].push(triangle)));

  const merges = [];
  for (const [vertex, linked] of neighbors) {
    const limit = limits.get(vertex);
    if (limit && limit.size !== 2) {
      continue;
    }
    for (const target of limit ?? linked) {
      const cost =
        measureError(planes[vertex], positions[target]) +
        NORMAL_WEIGHT *
          distance(positions[vertex], positions[target]) *
          (1 - dot(normals[vertex], normals[target])) +
        SHADE_WEIGHT * Math.abs(shades[vertex] - shades[target]);
      if (cost < maxError) {
        merges.push({ vertex, target, cost });
      }
    }
  }
  merges.sort((a, b) => a.cost - b.cost);

  const isTouched = new Uint8Array(positions.length);
  const movedTo = new Map();
  for (const { vertex, target } of merges) {
    const touched = [vertex, ...neighbors.get(vertex)];
    if (
      touched.some((other) => isTouched[other]) ||
      !keepsShape(positions, around[vertex], vertex, target) ||
      countShared(neighbors, vertex, target) !== countJoined(around[vertex], target)
    ) {
      continue;
    }
    for (const other of touched) {
      isTouched[other] = 1;
    }
    movedTo.set(vertex, target);
    planes[vertex].forEach((value, slot) => {
      planes[target][slot] += value;
    });
  }

  const result = { ...mesh, indices: [], materials: [] };
  triangles.forEach((triangle, index) => {
    const moved = triangle.map((vertex) => movedTo.get(vertex) ?? vertex);
    if (new Set(moved).size === 3) {
      result.indices.push(...moved);
      result.materials.push(mesh.materials[index]);
    }
  });
  return result;
}

/** Whether no triangle turns over or becomes a splinter when a vertex moves onto another. */
function keepsShape(positions, triangles, vertex, target) {
  return triangles.every((triangle) => {
    if (triangle.includes(target)) {
      return true;
    }
    const before = normalOf(positions, triangle);
    const moved = triangle.map((other) => (other === vertex ? target : other));
    const after = normalOf(positions, moved);
    const area = Math.hypot(...after);
    const longest = Math.max(
      ...moved.map((a, corner) => distance(positions[a], positions[moved[(corner + 1) % 3]])),
    );
    if (area < 0.06 * longest ** 2) {
      return area > Math.hypot(...before) && dot(normalize(before), scale(after, 1 / area)) > MAX_TURN;
    }
    return Math.hypot(...before) < 1e-9 || dot(normalize(before), scale(after, 1 / area)) > MAX_TURN;
  });
}

const countShared = (neighbors, a, b) =>
  [...neighbors.get(a)].filter((vertex) => neighbors.get(b).has(vertex)).length;
const countJoined = (triangles, target) =>
  triangles.filter((triangle) => triangle.includes(target)).length;
