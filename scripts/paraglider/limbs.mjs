// What the clothes of the pilot can leave bare: the arms under short sleeves, the legs under shorts, and the
// wrists without gloves. The files hold both, and the site hides the one that the pilot does not wear.
import { arms, legs } from './pilot.mjs';
import { bentTube, union } from './shapes.mjs';
import { createWire } from './surface.mjs';
import { add, cross, distance, dot, mix, perpendicular, scale, subtract } from './vector.mjs';

/** Where the short sleeves end, from the shoulder to the elbow. */
const SLEEVE_END = 0.65;
/** Where the shorts end, from the hip to the knee. */
const SHORTS_END = 0.8;
/** Length of the bare forearm that shows between a long sleeve and a bare hand, in metres. */
const WRIST_LENGTH = 0.075;
/** Where the hem of a long sleeve is, behind the wrist: hidden in the cuff of a glove. */
const WRIST_HEM = 0.058;

/** Nearest point of a path: how far it is, and how far along the path. */
function follow(path, p) {
  let nearest = { away: Infinity, along: 0 };
  let done = 0;
  for (let index = 1; index < path.length; index += 1) {
    const [from, to] = [path[index - 1], path[index]];
    const length = distance(from, to);
    const ratio = Math.min(Math.max(dot(subtract(p, from), subtract(to, from)) / length ** 2, 0), 1);
    const away = distance(p, mix(from, to, ratio));
    if (away < nearest.away) {
      nearest = { away, along: done + ratio * length };
    }
    done += length;
  }
  return nearest;
}

/** The nearest of the two arms. */
const followArms = (body, p) =>
  body.arms
    .map((arm) => ({ ...follow([arm.shoulder, arm.elbow, arm.wrist], p), arm }))
    .reduce((a, b) => (a.away < b.away ? a : b));

/** Negative on the part of the jacket that short sleeves leave out. The trunk is not part of it. */
export const longSleeve = (body) => (p) => {
  const { away, along, arm } = followArms(body, p);
  const end = SLEEVE_END * distance(arm.shoulder, arm.elbow);
  return Math.max(end - along, 0.012 - body.torso(p), away - 0.095);
};

const legPaths = () => [-1, 1].map((side) => [legs[side].hip, legs[side].knee, legs[side].ankle]);

/** Negative on the part of the trousers that shorts leave out. */
export function trouserLegs(p) {
  const [nearest] = legPaths()
    .map((path) => ({ ...follow(path, p), end: SHORTS_END * distance(path[0], path[1]) }))
    .sort((a, b) => a.away - b.away);
  return Math.max(nearest.end - nearest.along, nearest.away - 0.1);
}

/** Bare forearms, from inside the upper part of the sleeves to inside the hands. */
export const bareArms = (body) =>
  union(
    ...body.arms.map(({ shoulder, elbow, wrist, forearm }) =>
      bentTube(
        [
          [mix(shoulder, elbow, 0.45), 0.047],
          [elbow, 0.042],
          [mix(elbow, wrist, 0.3), 0.037],
          [wrist, 0.026],
          [add(wrist, scale(forearm, 0.02)), 0.024],
        ],
        0.06,
      ),
    ),
  );

/** Negative on the end of a bare arm, which shows even with long sleeves when the pilot has no gloves. */
export const bareWrist = (body) => (p) => {
  const { along, arm } = followArms(body, p);
  return distance(arm.shoulder, arm.elbow) + distance(arm.elbow, arm.wrist) - WRIST_LENGTH - along;
};

/** Bare legs, from inside the shorts to inside the boots. */
export const bareLegs = () =>
  union(
    ...legPaths().map(([hip, knee, ankle]) =>
      bentTube([
        [mix(hip, knee, 0.55), 0.069],
        [knee, 0.053],
        [mix(knee, ankle, 0.28), 0.051],
        [mix(knee, ankle, 0.75), 0.043],
        [ankle, 0.038],
      ]),
    ),
  );

/** Hems at the wrists of a jacket with long sleeves, which close it neatly around bare hands. */
export const sleeveHems = (body) =>
  body.arms.map(({ wrist, forearm }) => {
    const center = add(wrist, scale(forearm, -WRIST_HEM));
    const down = perpendicular([0, -1, 0], forearm);
    const across = cross(forearm, down);
    const loop = Array.from({ length: 19 }, (_, step) => {
      const angle = (step * Math.PI) / 9;
      const direction = add(scale(down, Math.cos(angle)), scale(across, Math.sin(angle)));
      let reach = 0.06;
      for (let pass = 0; pass < 10; pass += 1) {
        reach -= body.jacket(add(center, scale(direction, reach)));
      }
      return add(center, scale(direction, reach - 0.001));
    });
    return createWire(loop, 0.0028, 4);
  });

/** Gloves without their fingers: negative behind the wrist, on the cuff that a bare hand does not have. */
export const gloveCuff = (side) => (p) => 0.004 - dot(subtract(arms[side].wrist, p), arms[side].forearm);
