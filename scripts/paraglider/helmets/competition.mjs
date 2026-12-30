// The competition helmet, in the style of the Charly No Limit: the visor runs down to a long chin that splits
// the air, in one line from the top of the head. A tail smooths the air behind.
import { around, build } from '../build.mjs';
import { ellipsoid, outlineDistance, union } from '../shapes.mjs';
import { atHead, fromHead, smoothStep } from './common.mjs';
import { cutMesh, meshSurface } from './loft.mjs';

const RIM = 0.007;

/** Sections from the tip of the tail to the tip of the chin: forward, top, bottom, half width. */
const SECTIONS = [
  [-0.252, 0.012, 0.01, 0.001],
  [-0.205, 0.056, -0.026, 0.042],
  [-0.145, 0.11, -0.064, 0.083],
  [-0.075, 0.15, -0.095, 0.112],
  [0, 0.161, -0.112, 0.123],
  [0.065, 0.141, -0.119, 0.118],
  [0.12, 0.097, -0.121, 0.103],
  [0.165, 0.038, -0.12, 0.08],
  [0.203, -0.026, -0.116, 0.053],
  [0.232, -0.077, -0.11, 0.025],
  [0.243, -0.101, -0.103, 0.001],
];

/** Outline of the visor seen from the side: a drop which ends near the tip of the chin. */
const VISOR = [
  [0.34, 0.09],
  [0.105, 0.088],
  [0.052, 0.068],
  [0.022, 0.03],
  [0.024, -0.012],
  [0.058, -0.038],
  [0.13, -0.064],
  [0.205, -0.081],
  [0.34, -0.09],
];

/** Negative on the visor, on both sides. */
const visor = (p) => outlineDistance(VISOR, ...fromHead(p).slice(0, 2));

/** Height above the lower edge, under which the neck goes in: it rises behind the ears. */
const aboveEdge = (p) => {
  const [forward, up] = fromHead(p);
  return up + 0.11 - 0.045 * smoothStep(-0.02, -0.16, forward) + 0.012 * smoothStep(0.08, 0.2, forward);
};

/** The screws of the visor, on the temples. */
const pivots = union(...[-1, 1].map((side) => ellipsoid(atHead(0.048, 0.012, 0.117 * side), [0.017, 0.017, 0.009])));

export function createCompetition() {
  const shell = meshSurface(SECTIONS, { around: 56 });
  const lining = meshSurface(SECTIONS, { sections: 2, around: 24, size: 0.93, inward: true });
  const trim = (p) => Math.min(aboveEdge(p) - RIM, visor(p) - RIM);
  return [
    ...cutMesh(shell, aboveEdge, [{ material: 'shield', field: visor }, { material: 'helmetTrim', field: trim }], 'helmet'),
    ...cutMesh(lining, aboveEdge, [], 'earPads'),
    ...build(pivots, pivots, around(atHead(0, 0), 0.15), 0.004, { material: 'helmet' }),
  ];
}
