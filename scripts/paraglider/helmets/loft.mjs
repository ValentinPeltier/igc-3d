// Shells drawn as one smooth surface through cross sections, from the back to the front. Shapes melted together
// left kinks where one took over from the other, such as at the nose.
import { addVertex, createMesh, paint, splitMaterials } from '../surface.mjs';
import { add, cross, dot, normalize, scale, subtract } from '../vector.mjs';
import { atHead } from './common.mjs';

/** Squareness of the cross sections: 2 would be an ellipse. */
const POWER = 2.3;

/** Smooth curve through the keys (Catmull-Rom), at `u`, which counts the keys. */
function follow(keys, u) {
  const index = Math.min(Math.floor(u), keys.length - 2);
  const t = u - index;
  const [a, b, c, d] = [index - 1, index, index + 1, index + 2].map(
    (key) => keys[Math.min(Math.max(key, 0), keys.length - 1)],
  );
  return b.map(
    (value, part) =>
      value +
      0.5 *
        t *
        (c[part] - a[part] + t * (2 * a[part] - 5 * value + 4 * c[part] - d[part] + t * (3 * (value - c[part]) + d[part] - a[part]))),
  );
}

const bulge = (value) => Math.sign(value) * Math.abs(value) ** (2 / POWER);

/**
 * `keys` are [forward, top, bottom, halfWidth] of the sections, from the back to the front, from the middle of
 * the head. Returns the point of the surface at a section and an angle around it, and `size` times smaller.
 */
export const createSurface = (keys) => (u, angle, size = 1) => {
  const [forward, top, bottom, width] = follow(keys, u);
  const middle = (top + bottom) / 2;
  return atHead(
    forward * size,
    middle + ((top - bottom) / 2) * bulge(Math.sin(angle)) * size,
    Math.max(width, 0) * bulge(Math.cos(angle)) * size,
  );
};

function findNormal(surface, u, angle, last) {
  // The ends are points, where the sections have no direction: look just inside.
  const at = Math.min(Math.max(u, 0.02), last - 0.02);
  const along = subtract(surface(at + 0.01, angle), surface(at - 0.01, angle));
  const around = subtract(surface(at, angle + 0.01), surface(at, angle - 0.01));
  // Outwards: forward, then around from the right side to the top.
  return normalize(cross(along, around));
}

/** Even grid over the surface. `inward` draws its inside, a little smaller. */
export function meshSurface(keys, { sections = 6, around = 48, size = 1, inward = false } = {}) {
  const surface = createSurface(keys);
  const last = keys.length - 1;
  const rings = last * sections;
  const mesh = createMesh();
  for (let ring = 0; ring <= rings; ring += 1) {
    const u = ring / sections;
    for (let step = 0; step < around; step += 1) {
      const angle = (2 * Math.PI * step) / around;
      const normal = findNormal(surface, u, angle, last);
      addVertex(mesh, surface(u, angle, size), inward ? scale(normal, -1) : normal);
    }
  }
  for (let ring = 0; ring < rings; ring += 1) {
    for (let step = 0; step < around; step += 1) {
      const next = (step + 1) % around;
      const [a, b] = [ring * around + step, ring * around + next];
      addTriangle(mesh, a, b, b + around);
      addTriangle(mesh, a, b + around, a + around);
    }
  }
  return mesh;
}

/** Turns each triangle towards the side of its normals. */
function addTriangle(mesh, a, b, c) {
  const [p, q, r] = [a, b, c].map((vertex) => mesh.positions[vertex]);
  const face = cross(subtract(q, p), subtract(r, p));
  const outward = [a, b, c].map((vertex) => mesh.normals[vertex]).reduce(add);
  mesh.indices.push(...(dot(face, outward) < 0 ? [a, c, b] : [a, b, c]));
}

/** Cuts a mesh into the materials of `regions`, and throws away what is negative in `holes`. */
export function cutMesh(mesh, holes, regions, material) {
  const painted = paint(mesh, [{ material: 'hole', field: holes }, ...regions], material);
  return splitMaterials(painted).filter((part) => part.material !== 'hole');
}
