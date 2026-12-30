// The competition helmet, in the style of the Charly No Limit: the visor runs down to a chin that reaches
// forward, in one line from the top of the head. The back ends in a short point, low on the neck.
import { around, build } from '../build.mjs';
import { ellipsoid, outlineDistance, union } from '../shapes.mjs';
import { atHead, fromHead, smoothStep } from './common.mjs';
import { cutMesh, meshSurface } from './loft.mjs';

const RIM = 0.007;
/** The inside lies against the shell: further in, the sky showed through the gap along the edges. */
const LINING_SIZE = 0.99;

/** Sections from the tip of the tail to the tip of the chin: forward, top, bottom, half width. */
const SECTIONS = [
  [-0.192, -0.022, -0.026, 0.001],
  [-0.16, 0.05, -0.055, 0.048],
  [-0.12, 0.106, -0.084, 0.087],
  [-0.065, 0.143, -0.103, 0.106],
  [0, 0.152, -0.114, 0.111],
  [0.065, 0.136, -0.12, 0.106],
  [0.115, 0.1, -0.122, 0.093],
  [0.152, 0.048, -0.121, 0.075],
  [0.18, -0.013, -0.117, 0.054],
  [0.197, -0.064, -0.11, 0.029],
  [0.204, -0.089, -0.095, 0.001],
];

/** Outline of the visor seen from the side: a drop which ends near the tip of the chin. */
const VISOR = [
  [0.34, 0.085],
  [0.098, 0.082],
  [0.05, 0.063],
  [0.022, 0.028],
  [0.024, -0.012],
  [0.054, -0.036],
  [0.112, -0.059],
  [0.172, -0.074],
  [0.34, -0.085],
];

/** Negative on the visor, on both sides. */
const visor = (p) => outlineDistance(VISOR, ...fromHead(p).slice(0, 2));

/** Height above the lower edge, under which the neck goes in: it rises behind the ears. */
const aboveEdge = (p) => {
  const [forward, up] = fromHead(p);
  return up + 0.11 - 0.045 * smoothStep(-0.02, -0.16, forward) + 0.012 * smoothStep(0.07, 0.17, forward);
};

/** The screws of the visor, on the temples. */
const pivots = union(...[-1, 1].map((side) => ellipsoid(atHead(0.048, 0.012, 0.105 * side), [0.016, 0.016, 0.008])));

export function createCompetition() {
  const shell = meshSurface(SECTIONS, { around: 56 });
  const lining = meshSurface(SECTIONS, { sections: 2, around: 24, size: LINING_SIZE, inward: true });
  const trim = (p) => Math.min(aboveEdge(p) - RIM, visor(p) - RIM);
  return [
    ...cutMesh(shell, aboveEdge, [{ material: 'shield', field: visor }, { material: 'helmetTrim', field: trim }], 'helmet'),
    ...cutMesh(lining, aboveEdge, [], 'earPads'),
    ...build(pivots, pivots, around(atHead(0, 0), 0.15), 0.004, { material: 'helmet' }),
  ];
}
