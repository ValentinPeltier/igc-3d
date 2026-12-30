// The string harnesses, only straps and thin fabric, after the photos of their makers, without their logos.
import { jacket, thighs } from '../pilot.mjs';
import { extrude, inflate, intersect, union } from '../shapes.mjs';
import { createBand, createWire } from '../surface.mjs';
import { curveThrough, onSide } from '../vector.mjs';
import { pilotBody, sewBothSides, smoothOutline } from './common.mjs';

/** Sling seen from the side: it goes around the lower back, under the arms, and under the buttocks. */
const BACK = smoothOutline([
  [-0.3, 0.54], [-0.44, 0.6], [-0.6, 0.56], [-0.6, 0.12], [-0.42, 0.06], [-0.1, 0.08], [-0.05, 0.27],
  [-0.19, 0.34],
]);
/** Cradle under each thigh, apart from the sling. */
const LEG = smoothOutline([
  [0.05, 0.22], [0.2, 0.24], [0.23, 0.39], [0.14, 0.37], [0.05, 0.34], [0.02, 0.27],
]);
/** The fabric goes from just inside to just outside the body: depths of its faces, and of its middle. */
const [INNER, OUTER] = [-0.006, 0.014];
const BINDING_DEPTH = OUTER - 0.004;
/**
 * Radius of the grey binding of the edges. It stands above the fabric, which stops under it: it hides the uneven
 * triangles of the edges.
 */
const BINDING = 0.011;
const INSET = 0.007;
/** Where the tapes start, on the loop that goes around the bottom of the carabiner. */
const HANG = [-0.045, 0.64, 0.195];

const fabric = (body) => (p) => {
  const depth = body(p);
  return Math.max(depth - OUTER, INNER - depth);
};

/** How far to the right the fabric on a body reaches at a point seen from the side, or nothing without body. */
function findSide(body, x, y) {
  for (let z = 0.35; z >= 0; z -= 0.001) {
    if (body([x, y, z]) <= BINDING_DEPTH) {
      return z;
    }
  }
  return undefined;
}

/** An edge that stops close to the middle of the back goes on to it, to meet its mirror. */
const closeOnSpine = (run) => {
  const [x, y, z] = run.at(-1);
  return z < 0.05 ? [...run, [x, y, 0]] : run;
};

/** The edge of the fabric along an outline, on the right side, cut where the outline leaves the body. */
function findEdges(outline, body) {
  const closed = [...outline, outline[0]].map(([x, y]) => [x, y, 0]);
  const runs = [[]];
  for (const [x, y] of curveThrough(closed, 4)) {
    const z = findSide(body, x, y);
    if (z === undefined) {
      runs.push([]);
    } else {
      runs.at(-1).push([x, y, z]);
    }
  }
  return runs.filter((run) => run.length > 1).map(closeOnSpine);
}

/** Point of the edges nearest to one seen from the side, for a strap to end right on the binding. */
function findOnEdges(edges, [x, y]) {
  const distance = (point) => Math.hypot(point[0] - x, point[1] - y);
  return edges.flat().reduce((best, point) => (distance(point) < distance(best) ? point : best));
}

const bind = (edges) =>
  [-1, 1].flatMap((side) =>
    edges.map((edge) => ({
      material: 'harnessTrim',
      mesh: createWire(edge.map((point) => onSide(point, side)), BINDING, 6),
    })),
  );

/** Flat tape from each carabiner to a point of the right side and its mirror. */
const hangingTapes = (ends) =>
  [-1, 1].flatMap((side) =>
    ends.map((end) => ({
      material: 'harnessTrim',
      mesh: createBand([HANG, end].map((point) => onSide(point, side)), [[0, 0, side], [0, 0, side]], 0.014, 0.004),
    })),
  );

function neoString3() {
  const sling = intersect(0.004, fabric(pilotBody), inflate(extrude(BACK, () => 0.26, 0.012), -INSET));
  const legs = intersect(0.004, fabric(thighs), inflate(extrude(LEG, () => 0.29, 0.012), -INSET));
  // The legs stay apart from each other.
  const cradles = (p) => Math.max(legs(p), 0.03 - Math.abs(p[2]));
  const slingEdges = findEdges(BACK, pilotBody);
  const legEdges = findEdges(LEG, thighs);
  // Where the shoulder strap leaves the top of the sling.
  const [x, y] = findOnEdges(slingEdges, [-0.32, 0.55]);
  const ends = [
    findOnEdges(legEdges, [0.2, 0.38]),
    findOnEdges(legEdges, [0.05, 0.33]),
    findOnEdges(slingEdges, [-0.33, 0.54]),
  ];
  return {
    id: 'neo-string-3',
    shell: union(sling, cradles),
    cell: 0.01,
    material: 'harnessShell',
    hasLegs: true,
    isString: true,
    details: [
      ...bind([...slingEdges, ...legEdges]),
      ...hangingTapes(ends),
      // Each thin shoulder strap comes up the back from the top of the sling.
      ...sewBothSides(jacket, [[x, y, 0.11], [-0.42, 0.7, 0.105], [-0.41, 0.8, 0.1]], 0.012, 0.003),
    ],
  };
}

export const STRINGS = [neoString3()];
