// What the clothes of the pilot can leave bare: the arms under short sleeves, the legs under shorts, and the
// wrists without gloves. The files hold both, and the site hides the one that the pilot does not wear.
import { arms, BOOT_COLLAR, legs } from './pilot.mjs';
import { bentTube, union } from './shapes.mjs';
import { addVertex, createMesh, createWire } from './surface.mjs';
import { add, cross, distance, dot, mix, normalize, perpendicular, scale, subtract } from './vector.mjs';

/** Where the short sleeves end, from the shoulder to the elbow. */
const SLEEVE_END = 0.65;
/** Where the shorts end, from the hip to the knee. */
const SHORTS_END = 0.87;
/** The widest the trousers are around the thigh, above the knee. */
const THIGH_REACH = 0.08;
/** Length of the bare forearm that shows between a long sleeve and a bare hand, in metres. */
const WRIST_LENGTH = 0.075;
/** How far behind the wrist a bare hand ends, under the strap of the brake. */
const BARE_END = 0.018;
/** Where the hem of a long sleeve is, behind the wrist: it covers the end of a glove. */
const WRIST_HEM = 0.058;
/** How far inside an opening its cap is, in the middle, and how dark it is. */
const CAP_DEPTH = 0.012;
const CAP_SHADE = 0.55;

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

/**
 * Negative on the part of the trousers that shorts leave out: past a plane across the thigh, the same one as their
 * hem, on what is away from the thigh under the bent knee, and on what is around the shin.
 */
export function trouserLegs(p) {
  const [nearest] = legPaths()
    .map(([hip, knee, ankle]) => ({ ...follow([hip, knee], p), hip, knee, ankle }))
    .sort((a, b) => a.away - b.away);
  const { hip, knee, away } = nearest;
  const length = distance(hip, knee);
  const along = dot(subtract(p, hip), normalize(subtract(knee, hip)));
  const thigh = Math.min(SHORTS_END * length - along, Math.max(0.5 * length - along, THIGH_REACH - away));
  // The foot comes back under the thigh: the lower shin is told by how near it is.
  const shin = Math.min(...legPaths().map((path) => follow([mix(path[1], path[2], 0.4), path[2]], p).away));
  return Math.min(thigh, Math.max(shin - 0.08, shin - away));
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
          [wrist, 0.028],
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

/**
 * Bare legs, from just inside the opening of the shorts to inside the boots: higher up, the skin would show through
 * what a harness presses on the thighs. One shape each, so that each is meshed on its own.
 */
export const bareLegs = () =>
  legPaths().map(([hip, knee, ankle]) =>
    bentTube([
      [mix(hip, knee, 0.8), 0.056],
      [knee, 0.053],
      [mix(knee, ankle, 0.28), 0.051],
      [mix(knee, ankle, 0.75), 0.043],
      [ankle, 0.038],
    ]),
  );

/** Points around an opening of a garment: where it ends, in the plane across `axis` at `center`. */
function findEdge(surface, center, axis, limit = 0.1) {
  const down = perpendicular([0, -1, 0], axis);
  const across = cross(axis, down);
  return Array.from({ length: 24 }, (_, step) => {
    const angle = (step * Math.PI) / 12;
    const direction = add(scale(down, Math.cos(angle)), scale(across, Math.sin(angle)));
    let far = 0;
    while (far < limit && surface(add(center, scale(direction, far))) < 0) {
      far += 0.001;
    }
    return add(center, scale(direction, far - 0.001));
  });
}

/** Closes an opening, a little inside it and darker, so that nobody sees through a garment. */
function createCap(edgePoints, center, axis) {
  const mesh = createMesh();
  const middle = addVertex(mesh, add(center, scale(axis, -CAP_DEPTH)), axis, CAP_SHADE);
  const edge = edgePoints.map((point) => addVertex(mesh, point, axis, CAP_SHADE));
  edge.forEach((vertex, index) => mesh.indices.push(middle, vertex, edge[(index + 1) % edge.length]));
  return mesh;
}

/** The point at a fraction of the way along a limb, and the direction of the limb there. */
const along = (from, to, fraction) => [mix(from, to, fraction), normalize(subtract(to, from))];

/** What closes the short sleeves around the arms. */
export const sleeveCaps = (body) =>
  body.arms.map(({ shoulder, elbow }) => {
    const [center, axis] = along(shoulder, elbow, SLEEVE_END);
    return createCap(findEdge(body.jacket, center, axis), center, axis);
  });

/** An opening without the points that stray further than its usual radius. */
function roundEdge(edge, center) {
  const radii = edge.map((point) => distance(point, center)).sort((a, b) => a - b);
  const widest = radii[radii.length >> 1] + 0.003;
  return edge.map((point) => mix(center, point, Math.min(1, widest / distance(point, center))));
}

/** What closes the shorts around the legs, with a thin hem that keeps their edge clean. */
export const shortsCaps = (trousers) =>
  legPaths().flatMap(([hip, knee]) => {
    const [center, axis] = along(hip, knee, SHORTS_END);
    // The plane also crosses the shin, under the bent knee: the edge must not follow it.
    const edge = roundEdge(findEdge(trousers, center, axis), center);
    return [createCap(edge, center, axis), createWire([...edge, edge[0]], 0.0016, 5)];
  });

/** A round hem around the top of each boot, which keeps its edge clean. */
export const bootHems = (boots) =>
  legPaths().map(([, knee, ankle]) => {
    const axis = normalize(subtract(knee, ankle));
    // Just under the cut: its rounded edge has no surface exactly there.
    const center = add(ankle, scale(axis, BOOT_COLLAR - 0.004));
    const edge = findEdge(boots, center, axis, 0.06);
    return createWire([...edge, edge[0]], 0.0038, 6);
  });

/** Negative past the hem of a long sleeve, toward the hand: the jacket is cut there. */
export const pastHems = (body) => (p) => {
  const ends = body.arms.map(({ wrist, forearm }) =>
    Math.max(dot(subtract(wrist, p), forearm) - WRIST_HEM, distance(p, wrist) - 0.09),
  );
  return Math.min(...ends);
};

/** The ends of long sleeves, closed around the wrists, with a thin hem. */
export const sleeveHems = (body) =>
  body.arms.flatMap(({ wrist, forearm }) => {
    const center = add(wrist, scale(forearm, -WRIST_HEM));
    const edge = findEdge(body.jacket, center, forearm);
    return [createWire([...edge, edge[0]], 0.0014, 4), createCap(edge, center, forearm)];
  });

/** Gloves without their fingers: negative behind the wrist, on the cuff that a bare hand does not have. */
export const gloveCuff = (side) => (p) => BARE_END - dot(subtract(arms[side].wrist, p), arms[side].forearm);
