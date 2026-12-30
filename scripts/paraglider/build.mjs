// Turns shapes into the parts of a model, shared by the generators of the pilot and of the harnesses.
import { toLinearColor } from './gltf.mjs';
import {
  createFingers,
  createHem,
  hands,
  palms,
  pastCuffs,
} from './pilot.mjs';
import { gloveCuff } from './limbs.mjs';
import { simplify } from './simplify.mjs';
import { keepTriangles, meshShape, mergeMeshes, paint, shadeHollows, splitMaterials } from './surface.mjs';
import { scale } from './vector.mjs';

/** For the model seen from far away: how much its surface may move, and the smallest part kept, in metres. */
const FAR_MAX_ERROR = 0.02;
const FAR_MIN_SIZE = 0.25;
/** The surfaces move by less than this when their triangles are simplified, in metres. */
const MAX_ERROR = 0.0016;
/** The hands are close to the eyes in the pilot view. */
const HAND_MAX_ERROR = 0.0014;

/** The corners of a box of a given reach around a point. */
export const around = (center, reach) => [center.map((v) => v - reach), center.map((v) => v + reach)];

/** Colors of the parts that the user cannot change. */
export const MATTE_COLORS = {
  intake: '#111827',
  reinforcement: '#14161A',
  webbing: '#17191E',
  redWebbing: '#C81E1E',
  buckle: '#23262B',
  metal: '#AEB4BD',
  stitching: '#6B717D',
  cord: '#D5D9E0',
  glove: '#30343C',
  boot: '#2B2D32',
  laces: '#8B9099',
  sole: '#0B0B0D',
  skin: '#D9A07C',
  neckWarmer: '#1E3A5F',
  helmetTrim: '#15171B',
  glasses: '#15171B',
  earPads: '#1D2026',
};

/**
 * Meshes a shape without what `cover` hides, and darkens its hollows. The fine mesh is cut into the
 * materials of `regions`, then simplified.
 */
export function build(scene, shape, [min, max], cell, { cover = () => 1, regions = [], material, maxError = MAX_ERROR }) {
  const visible = keepTriangles(meshShape(shape, min, max, cell), (point) => cover(point) > -0.006);
  const painted = paint(shadeHollows(visible, scene), regions, material);
  return splitMaterials(simplify(painted, maxError));
}

/** Both parts of a glove, cut at the cuff. */
export function createGlove(scene, side) {
  const parts = build(scene, palms[side], around(hands[side], 0.19), 0.0055, {
    regions: [
      { material: 'cut', field: pastCuffs[side] },
      { material: 'glovesCuff', field: gloveCuff(side) },
    ],
    material: 'glove',
    maxError: HAND_MAX_ERROR,
  });
  return [
    ...parts.filter(({ material }) => material !== 'cut'),
    { material: 'glove', mesh: shadeHollows(createFingers(side), scene) },
    { material: 'glovesCuff', mesh: createHem(side) },
  ];
}

/** Keeps what shows from far away: the large parts, with few triangles. */
export function simplifyForFar(parts) {
  return parts
    .filter(({ mesh }) => measureSize(mesh) > FAR_MIN_SIZE)
    .map((part) => ({ ...part, mesh: simplify(part.mesh, FAR_MAX_ERROR) }));
}

/** Longest side of the box around a mesh. */
function measureSize({ positions }) {
  const sides = [0, 1, 2].map((axis) => {
    const values = positions.map((point) => point[axis]);
    return Math.max(...values) - Math.min(...values);
  });
  return Math.max(...sides);
}

/** Joins the parts that share a material, and gives a color to each vertex. */
export function groupByMaterial(parts) {
  const groups = new Map();
  for (const { material: name, mesh } of parts) {
    const matte = MATTE_COLORS[name];
    const material = matte ? 'matte' : name;
    const base = matte ? toLinearColor(matte) : [1, 1, 1];
    const group = groups.get(material) ?? { meshes: [], colors: [] };
    group.meshes.push(mesh);
    group.colors = group.colors.concat(mesh.shades.map((shade) => scale(base, shade)));
    groups.set(material, group);
  }
  return [...groups].map(([material, { meshes, colors }]) => ({
    material,
    mesh: { ...mergeMeshes(meshes), colors },
  }));
}
