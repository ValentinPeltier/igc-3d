// What the harnesses share: the shapes to make them, and the details sewn on them.
import { createStraps, placeOnHarness } from '../harness.mjs';
import { createUpperBody, torso, trousers } from '../pilot.mjs';
import { blend, carve, extrude, gradient, inflate, intersect, union } from '../shapes.mjs';
import { createBand } from '../surface.mjs';
import { clamp, curveThrough, normalize, onSide } from '../vector.mjs';

const PADDING = 0.024;
/** How much further back the pilot leans in a cocoon than in a seat, in degrees. */
const POD_RECLINE_DEG = 22;
export const podBody = createUpperBody(POD_RECLINE_DEG);
export const pilotBody = blend(0.03, torso, trousers);

/** Outline seen from the side, smoothed and closed. */
export const smoothOutline = (points) =>
  curveThrough([...points, points[0]].map(([x, y]) => [x, y, 0]), 4).slice(0, -1);

/** Seated shell: a side outline with rounded sides that follow the body, open where the pilot sits. */
export function seatedShell(outline, opening, halfWidth) {
  const smooth = smoothOutline(outline);
  return carve(
    0.014,
    blend(
      0.03,
      extrude(smooth, halfWidth, 0.055),
      intersect(0.012, inflate(pilotBody, PADDING), extrude(smooth, () => 0.3, 0.02)),
    ),
    union(inflate(pilotBody, -0.012), extrude(opening, () => 0.17, 0.03)),
  );
}

/**
 * Smooth body through cross sections [x, bottom, top, half width], from back to front. `power` sets how square
 * the sections are.
 */
export function loft(stations, power = 2.6) {
  const heights = curveThrough(stations.map(([x, bottom, top]) => [x, bottom, top]), 6);
  const widths = curveThrough(stations.map(([x, , , width]) => [x, width, 0]), 6);
  const sections = heights.map(([x, bottom, top], index) => [x, bottom, top, widths[index][1]]);
  const [first, last] = [sections[0][0], sections.at(-1)[0]];
  return ([x, y, z]) => {
    const at = clamp(x, first, last);
    const next = Math.max(sections.findIndex(([end]) => end >= at), 1);
    const [from, to] = [sections[next - 1], sections[next]];
    const ratio = clamp((at - from[0]) / (to[0] - from[0] || 1), 0, 1);
    const [bottom, top, width] = [1, 2, 3].map((value) => from[value] + (to[value] - from[value]) * ratio);
    const half = Math.max((top - bottom) / 2, 0.012);
    const wide = Math.max(width, 0.012);
    const round = (Math.abs((y - (bottom + top) / 2) / half) ** power + Math.abs(z / wide) ** power) ** (1 / power);
    const across = (round - 1) * Math.min(half, wide);
    const along = Math.max(first - x, x - last);
    return along > 0 ? Math.hypot(Math.max(across, 0), along) : Math.max(across, along);
  };
}

/** Band sewn on a surface through a few points near it. */
export function sew(surface, points, width, thickness) {
  const place = (point) => placeOnHarness(point, surface);
  const path = curveThrough(points.map(place), 4).map(place);
  return createBand(path, path.map((point) => normalize(gradient(surface, point, 0.012))), width, thickness);
}

/** The same seam on both sides. */
export const sewBothSides = (surface, points, width = 0.008, thickness = 0.005) =>
  [-1, 1].map((side) => ({
    material: 'webbing',
    mesh: sew(surface, points.map((point) => onSide(point, side)), width, thickness),
  }));

/** Red handle of the reserve parachute, on the right side. */
export const reserveHandle = (surface, x, y, z) => ({
  material: 'redWebbing',
  mesh: sew(surface, [[x + 0.07, y + 0.035, z], [x + 0.04, y, z], [x - 0.02, y - 0.004, z], [x - 0.06, y + 0.03, z]], 0.024, 0.008),
});

/** Straps, carabiners and handles, fitted to a shell. The risers are in the files of the wings. */
export const rig = (shell, hasLegs, body, options) =>
  createStraps({ ...options, surface: shell, hasLegs, hasDetails: false, hasRisers: false, body });
