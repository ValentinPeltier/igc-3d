// The half jet helmet with a short visor, in the style of the Icaro Nerv or the Charly Loop.
import { around, build } from '../build.mjs';
import { createChinStraps, HEAD, head } from '../pilot.mjs';
import { blend, ellipsoid, inflate, intersect, union } from '../shapes.mjs';
import { addVertex, createMesh, turnInside } from '../surface.mjs';
import { normalize } from '../vector.mjs';
import { atHead, fromHead, slots, smoothStep, worn } from './common.mjs';

const shell = blend(
  0.04,
  ellipsoid(atHead(-0.012, 0.038), [0.138, 0.124, 0.118]),
  ellipsoid(atHead(-0.04, -0.012), [0.11, 0.075, 0.11]),
);

/** Height above the lower edge: over the eyes at the front, lower behind them. */
const aboveEdge = (p) => {
  const [forward, up] = fromHead(p);
  return up - 0.05 + 0.072 * smoothStep(0.04, -0.05, forward);
};

const helmet = intersect(0.006, shell, (p) => -aboveEdge(p));

const earPads = union(...[-1, 1].map((side) => ellipsoid(atHead(-0.012, -0.033, 0.089 * side), [0.042, 0.054, 0.02])));

/** The screws of the visor, on the temples. */
const pivots = union(...[-1, 1].map((side) => ellipsoid(atHead(0.038, 0.052, 0.119 * side), [0.014, 0.014, 0.007])));

const VENTS = slots(
  [
    [[0.07, 0.133, 0.03], [0.01, 0.158, 0.038]],
    [[-0.04, 0.155, 0.04], [-0.095, 0.128, 0.045]],
  ],
  0.01,
);

/** The visor is a part of an ellipsoid, a little larger than the shell. */
const VISOR = { center: [-0.008, 0.028], radii: [0.148, 0.132, 0.126], halfWidth: 0.11, top: 0.066 };

/** A thin sheet, drawn from both sides: meshing a solid this thin would leave holes. */
function createVisor(columns = 32, rows = 10) {
  const { center, radii, halfWidth, top } = VISOR;
  const mesh = createMesh();
  for (let column = 0; column <= columns; column += 1) {
    const across = halfWidth * ((2 * column) / columns - 1);
    // The lower edge goes up on the sides.
    const bottom = -0.038 + 2.2 * across * across;
    for (let row = 0; row <= rows; row += 1) {
      const up = bottom + ((top - bottom) * row) / rows;
      const reach = 1 - ((up - center[1]) / radii[1]) ** 2 - (across / radii[2]) ** 2;
      const forward = center[0] + radii[0] * Math.sqrt(Math.max(reach, 0));
      const normal = normalize([
        (forward - center[0]) / radii[0] ** 2,
        (up - center[1]) / radii[1] ** 2,
        across / radii[2] ** 2,
      ]);
      const vertex = addVertex(mesh, atHead(forward, up, across), normal);
      if (column > 0 && row > 0) {
        const left = vertex - rows - 1;
        mesh.indices.push(left - 1, vertex, vertex - 1, left - 1, left, vertex);
      }
    }
  }
  return mesh;
}

export function createHalfJet() {
  const scene = union(worn, earPads, helmet, pivots);
  const bounds = around(HEAD, 0.24);
  const outside = build(scene, helmet, bounds, 0.0075, {
    cover: inflate(head.face, -0.002),
    regions: [
      { material: 'helmetTrim', field: (p) => aboveEdge(p) - 0.009 },
      { material: 'helmetTrim', field: VENTS },
    ],
    material: 'helmet',
  });
  return [
    ...outside,
    // Seen from under the helmet.
    ...outside.map(({ mesh }) => ({ material: 'lining', mesh: turnInside(mesh) })),
    ...build(scene, earPads, bounds, 0.009, { cover: union(helmet, inflate(head.face, -0.004)), material: 'earPads' }),
    ...build(scene, pivots, bounds, 0.004, { cover: helmet, material: 'helmetTrim' }),
    ...createChinStraps(),
    { material: 'visor', mesh: createVisor() },
  ];
}
