// What the helmets share: places around the head, dark slots and the parts that hold them.
import { HEAD, head } from '../pilot.mjs';
import { limb, union } from '../shapes.mjs';
import { add, smoothStep } from '../vector.mjs';

export { smoothStep };

/** Point at a place given from the middle of the head: forward, up, to the right. */
export const atHead = (forward, up, across = 0) => add(HEAD, [forward, up, across]);

/** Coordinates of a point from the middle of the head. */
export const fromHead = (p) => [p[0] - HEAD[0], p[1] - HEAD[1], p[2] - HEAD[2]];

/** Negative within `halfWidth` of the paths, given from the head for the right side and mirrored on the left. */
export function slots(paths, halfWidth) {
  const segments = [-1, 1].flatMap((side) =>
    paths.flatMap((path) => {
      const points = path.map(([forward, up, across]) => atHead(forward, up, across * side));
      return points.slice(1).map((to, index) => limb(points[index], to, halfWidth, halfWidth));
    }),
  );
  return union(...segments);
}

/** The parts of the pilot around the head, which every helmet hides in part and takes its shadows from. */
export const worn = union(head.face, head.neckWarmer, head.glasses);
