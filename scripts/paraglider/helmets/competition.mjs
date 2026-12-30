// The competition helmet: full face, with a dark visor and a teardrop tail that smooths the air.
import { around, build } from '../build.mjs';
import { HEAD, head } from '../pilot.mjs';
import { blend, ellipsoid, inflate, intersect, union } from '../shapes.mjs';
import { clamp } from '../vector.mjs';
import { atHead, fromHead, smoothStep, worn } from './common.mjs';

const TAIL_LENGTH = 0.245;
const RIM = 0.007;

/** Elliptic sections that shrink to a point, along a gently falling axis. */
function tail(p) {
  const [forward, up, across] = fromHead(p);
  const along = clamp((-0.01 - forward) / TAIL_LENGTH, 0, 1);
  // A round front end, hidden inside the shell: a flat one would leave a crease.
  const front = clamp((forward + 0.01) / 0.11, 0, 1);
  const size = Math.max(1 - along ** 1.8, 0) * Math.sqrt(1 - front * front);
  const high = 0.128 * size + 0.0015;
  const wide = 0.114 * size ** 1.1 + 0.0015;
  const middle = 0.03 - 0.02 * along + 0.012 * along * along;
  const round = (Math.hypot((up - middle) / high, across / wide) - 1) * Math.min(high, wide) * 0.8;
  return Math.max(round, -0.01 - TAIL_LENGTH - forward, forward - 0.11);
}

const shell = blend(
  0.035,
  ellipsoid(atHead(-0.005, 0.022), [0.148, 0.138, 0.12]),
  ellipsoid(atHead(0.045, -0.055), [0.122, 0.072, 0.106]),
  ellipsoid(atHead(-0.035, -0.035), [0.11, 0.085, 0.11]),
  tail,
);

/** Height above the lower edge, which goes up behind the neck. */
const aboveBottom = (p) => {
  const [forward, up] = fromHead(p);
  return up + 0.112 - 0.05 * smoothStep(-0.04, -0.15, forward);
};

/** Negative on the visor, seen from the front, with round corners, which curves down on the sides. */
function visor(p) {
  const [forward, up, across] = fromHead(p);
  const round = 0.028;
  const high = Math.abs(up - 0.006 + 0.9 * across * across) - 0.058 + round;
  const wide = Math.abs(across) - 0.108 + round;
  const outline = Math.hypot(Math.max(high, 0), Math.max(wide, 0)) + Math.min(Math.max(high, wide), 0) - round;
  return Math.max(outline, 0.02 - forward);
}

const helmet = intersect(0.012, shell, (p) => -aboveBottom(p));

export function createCompetition() {
  return build(union(worn, helmet), helmet, around(HEAD, 0.27), 0.0065, {
    cover: inflate(head.face, -0.002),
    regions: [
      { material: 'shield', field: visor },
      { material: 'helmetTrim', field: (p) => Math.min(aboveBottom(p) - RIM, visor(p) - RIM) },
    ],
    material: 'helmet',
  });
}
