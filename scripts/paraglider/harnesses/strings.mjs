// The string harnesses, only straps and thin fabric, after the photos of their makers, without their logos.
// Their fabric is drawn as smooth sheets around the body, so that its edges are clean.
import { placeOnHarness, pullTight } from '../harness.mjs';
import { HIP, jacket, LIMBS, trousers } from '../pilot.mjs';
import { gradient } from '../shapes.mjs';
import { simplify } from '../simplify.mjs';
import { addVertex, createBand, createMesh, createWire } from '../surface.mjs';
import { add, cross, curveThrough, dot, normalize, onSide, scale, subtract } from '../vector.mjs';

/** Depth of the fabric out of the clothes, and radius of the grey binding of its edges. */
const OUTER_DEPTH = 0.011;
const BINDING = 0.007;
/** Where the tapes and the shoulder straps start, on the loop that goes around the bottom of the carabiner. */
const HANG = [-0.045, 0.64, 0.195];
/** Middle of the hips, around which the sling is drawn. */
const CENTER = [-0.12, 0.37, 0];
/**
 * The sling, from the top of the back to the front of the seat: the angle of each cross section seen from the
 * side, and how far it wraps the body on each side, both in degrees.
 */
const SLING = [
  [144, 52], [162, 54], [182, 56], [208, 58], [236, 66], [265, 68], [292, 52],
];
/** Each thigh loop: the part of the thigh that it goes around, and how far up it comes on both sides. */
const LOOP = { from: 0.42, to: 0.76, angle: 100 };

const clothes = (p) => Math.min(jacket(p), trousers(p));
const radians = (degrees) => (degrees * Math.PI) / 180;

/** Point at a depth out of the clothes, going from a point inside the body in a direction. */
function reach(from, direction, depth) {
  let distance = 0;
  while (distance < 0.5 && clothes(add(from, scale(direction, distance))) < depth) {
    distance += 0.001;
  }
  return add(from, scale(direction, distance));
}

/** Point of the sling: `along` it from 0 to 1, and `across` it from -1 on the left to 1 on the right. */
function slingPoint(along, across, depth) {
  const at = along * (SLING.length - 1);
  const index = Math.min(Math.floor(at), SLING.length - 2);
  const [angle, wrap] = [0, 1].map((value) => SLING[index][value] + (SLING[index + 1][value] - SLING[index][value]) * (at - index));
  const [phi, beta] = [radians(angle), radians(across * wrap)];
  const direction = [Math.cos(phi) * Math.cos(beta), Math.sin(phi) * Math.cos(beta), Math.sin(beta)];
  return reach(CENTER, direction, depth);
}

/** Point of the loop of the right thigh: `across` goes from the inside, under the thigh, to the outside. */
function loopPoint(along, across, depth) {
  const axis = subtract(LIMBS[1].knee, HIP);
  const from = add(HIP, scale(axis, LOOP.from + (LOOP.to - LOOP.from) * along));
  const forward = normalize(axis);
  const right = normalize(cross(forward, [0, 1, 0]));
  const down = cross(forward, right);
  const angle = radians(across * LOOP.angle);
  return reach(from, add(scale(down, Math.cos(angle)), scale(right, Math.sin(angle))), depth);
}

/** A grid of points of a surface, rows by columns. */
const sample = (surface, depth, rows, columns) =>
  Array.from({ length: rows + 1 }, (_, row) =>
    Array.from({ length: columns + 1 }, (_, column) => surface(row / rows, (2 * column) / columns - 1, depth)),
  );

/** The outer face of a grid: the body hides the other one. */
function createFace(grid) {
  const mesh = createMesh();
  const width = grid[0].length;
  const normals = grid.flat().map((point) => normalize(gradient(clothes, point, 0.012)));
  grid.flat().forEach((point, vertex) => addVertex(mesh, point, normals[vertex]));
  for (let row = 0; row < grid.length - 1; row += 1) {
    for (let column = 0; column < width - 1; column += 1) {
      const first = row * width + column;
      for (const triangle of [[first, first + 1, first + width + 1], [first, first + width + 1, first + width]]) {
        const [a, b, c] = triangle.map((vertex) => mesh.positions[vertex]);
        const isOutward = dot(cross(subtract(b, a), subtract(c, a)), normals[first]) > 0;
        mesh.indices.push(...(isOutward ? triangle : [triangle[0], triangle[2], triangle[1]]));
      }
    }
  }
  return mesh;
}

/** The fabric of a surface, with the binding all around it. */
function createSheet(surface, rows, columns) {
  const outer = sample(surface, OUTER_DEPTH, rows, columns);
  const edge = [
    ...outer[0],
    ...outer.map((row) => row.at(-1)),
    ...outer.at(-1).toReversed(),
    ...outer.map((row) => row[0]).toReversed(),
  ];
  return [
    { material: 'harnessShell', mesh: simplify(createFace(outer), 0.0012) },
    { material: 'harnessTrim', mesh: createWire(edge, BINDING, 6) },
  ];
}

const mirrorParts = (parts) =>
  parts.map(({ material, mesh }) => {
    const flip = (points) => points.map((point) => onSide(point, -1));
    const indices = mesh.indices.map((_, i) => mesh.indices[i - (i % 3) + [0, 2, 1][i % 3]]);
    return { material, mesh: { ...mesh, positions: flip(mesh.positions), normals: flip(mesh.normals), indices } };
  });

/** Flat tape from each carabiner to a point of the right side and its mirror. */
const hangingTapes = (ends) =>
  [-1, 1].flatMap((side) =>
    ends.map((end) => ({
      material: 'harnessTrim',
      mesh: createBand([HANG, end].map((point) => onSide(point, side)), [[0, 0, side], [0, 0, side]], 0.014, 0.004),
    })),
  );

/**
 * Thin strap of each shoulder, in one piece: from the top of the sling up the back and over the shoulder, then
 * pulled tight to the carabiner.
 */
function shoulderStraps() {
  const above = (p) => jacket(p) - 0.005;
  const way = [
    slingPoint(0, 0.7, OUTER_DEPTH), [-0.42, 0.64, 0.11], [-0.43, 0.74, 0.11], [-0.39, 0.83, 0.108],
    [-0.31, 0.87, 0.11],
  ];
  const back = curveThrough(way, 5).map((point) => placeOnHarness(point, above));
  const front = pullTight([back.at(-1), HANG], above, [0.3, 1, 0]);
  const path = [...back, ...front.path.slice(1)];
  const outward = [...back.map((point) => normalize(gradient(jacket, point, 0.012))), ...front.outward.slice(1)];
  return [-1, 1].map((side) => ({
    material: 'webbing',
    mesh: createBand(path.map((point) => onSide(point, side)), outward.map((o) => onSide(o, side)), 0.012, 0.003),
  }));
}

function neoString3() {
  const loop = createSheet(loopPoint, 8, 24);
  const ends = [
    loopPoint(1, 1, OUTER_DEPTH),
    loopPoint(0, 1, OUTER_DEPTH),
    // On the inner side of the thigh.
    loopPoint(1, -1, OUTER_DEPTH),
    loopPoint(0, -1, OUTER_DEPTH),
    slingPoint(0, 1, OUTER_DEPTH),
  ];
  return {
    id: 'neo-string-3',
    // No shape to mesh: the fabric is in the details, and hides nothing of the clothes.
    shell: () => 1,
    material: 'harnessShell',
    hasLegs: true,
    isString: true,
    details: [
      ...createSheet(slingPoint, 36, 30),
      ...loop,
      ...mirrorParts(loop),
      ...hangingTapes(ends),
      ...shoulderStraps(),
    ],
  };
}

export const STRINGS = [neoString3()];
