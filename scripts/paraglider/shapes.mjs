// Solid shapes as distance functions: the distance from a point to the surface, negative inside.
// Shapes made this way melt into each other, which suits bodies and fabric.
import { clamp, dot, length, subtract } from './vector.mjs';

export const union = (...shapes) => (p) => {
  let result = Infinity;
  for (const shape of shapes) {
    result = Math.min(result, shape(p));
  }
  return result;
};

const smoothMin = (a, b, radius) => {
  const h = Math.max(radius - Math.abs(a - b), 0) / radius;
  return Math.min(a, b) - (h * h * radius) / 4;
};

/** Union with a fillet of about `radius` where the shapes meet. */
export const blend = (radius, ...shapes) => (p) =>
  shapes.map((shape) => shape(p)).reduce((a, b) => smoothMin(a, b, radius));

/** Common part of two shapes, with a rounded edge. */
export const intersect = (radius, a, b) => (p) => -smoothMin(-a(p), -b(p), radius);

/** Removes `hole` from `shape`, with a rounded edge. */
export const carve = (radius, shape, hole) => (p) => -smoothMin(-shape(p), hole(p), radius);

export const inflate = (shape, thickness) => (p) => shape(p) - thickness;

/** Adds `relief(p)` metres to the surface. */
export const emboss = (shape, relief) => (p) => {
  const d = shape(p);
  // Far from the surface, the relief changes nothing and costs time.
  return Math.abs(d) > 0.06 ? d : d - relief(p);
};

/** Ellipsoid. The distance is approximate, but right near the surface. */
export const ellipsoid = (center, [rx, ry, rz]) => ([x, y, z]) => {
  const [dx, dy, dz] = [x - center[0], y - center[1], z - center[2]];
  const near = Math.hypot(dx / rx, dy / ry, dz / rz);
  const gradient = Math.hypot(dx / rx ** 2, dy / ry ** 2, dz / rz ** 2);
  return gradient === 0 ? -Math.min(rx, ry, rz) : (near * (near - 1)) / gradient;
};

/** Limb with round ends, whose radius changes along its axis. */
export const limb = (from, to, radiusFrom, radiusTo) => {
  const axis = subtract(to, from);
  const squared = dot(axis, axis);
  return (p) => {
    const relative = subtract(p, from);
    const ratio = clamp(dot(relative, axis) / squared, 0, 1);
    const [x, y, z] = relative;
    return (
      Math.hypot(x - axis[0] * ratio, y - axis[1] * ratio, z - axis[2] * ratio) -
      (radiusFrom + (radiusTo - radiusFrom) * ratio)
    );
  };
};

/** Box with rounded edges, in the axes given by `toLocal`. */
export const box = (toLocal, [hx, hy, hz], radius) => (p) => {
  const [x, y, z] = toLocal(p);
  const q = [Math.abs(x) - hx + radius, Math.abs(y) - hy + radius, Math.abs(z) - hz + radius];
  return length(q.map((value) => Math.max(value, 0))) + Math.min(Math.max(...q), 0) - radius;
};

/** Axes centered on a point: gives the coordinates of a point along three unit directions. */
export const createAxes = (center, axes) => (p) => {
  const relative = subtract(p, center);
  return axes.map((axis) => dot(relative, axis));
};

/** Signed distance to a closed outline in the (x, y) plane. */
export function outlineDistance(points, x, y) {
  let squared = Infinity;
  let sign = 1;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [ax, ay] = points[i];
    const [bx, by] = points[j];
    const [ex, ey] = [bx - ax, by - ay];
    const [wx, wy] = [x - ax, y - ay];
    const ratio = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1);
    squared = Math.min(squared, (wx - ex * ratio) ** 2 + (wy - ey * ratio) ** 2);
    const [above, below, left] = [y >= ay, y < by, ex * wy > ey * wx];
    if ((above && below && left) || (!above && !below && !left)) {
      sign = -sign;
    }
  }
  return sign * Math.sqrt(squared);
}

/** Outline seen from the side, extended sideways up to `halfWidth(p)`, with rounded edges. */
export const extrude = (outline, halfWidth, radius) => (p) => {
  const side = outlineDistance(outline, p[0], p[1]) + radius;
  const across = Math.abs(p[2]) - halfWidth(p) + radius;
  return Math.hypot(Math.max(side, 0), Math.max(across, 0)) + Math.min(Math.max(side, across), 0) - radius;
};

/** Direction in which the distance to the shape grows: the outside, on its surface. */
export function gradient(shape, [x, y, z], step = 0.002) {
  return [
    shape([x + step, y, z]) - shape([x - step, y, z]),
    shape([x, y + step, z]) - shape([x, y - step, z]),
    shape([x, y, z + step]) - shape([x, y, z - step]),
  ].map((value) => value / (2 * step));
}

/** Soft folds of fabric, between -1 and 1. Always the same for the same point. */
export function folds([x, y, z], size) {
  const [a, b, c] = [x / size, y / size, z / size];
  const bend = Math.sin(1.7 * b + 2.1 * c) + Math.sin(1.3 * a - 1.9 * c + 1);
  return 0.6 * Math.sin(2.3 * a + 2.9 * b + bend) + 0.4 * Math.sin(3.7 * c - 2.2 * b + 1.6 * bend);
}
