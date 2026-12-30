// Generates public/models/paraglider.gltf: a paraglider, its pilot and a seated harness.
// Everything is drawn by code, from general proportions. Model axes: +X forward, +Y up, +Z right.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createGltf, toLinearColor } from './paraglider/gltf.mjs';
import { createStraps, harness, RISERS } from './paraglider/harness.mjs';
import {
  boots,
  BRAKE_PULLEYS,
  createChinStrap,
  createFingers,
  createGlassesArms,
  createHem,
  createLaces,
  createSoles,
  createVents,
  EYES,
  gloves,
  hands,
  HEAD,
  head,
  helmetTrim,
  jacket,
  palms,
  pastCuffs,
  sunglassLens,
  trousers,
} from './paraglider/pilot.mjs';
import { inflate, intersect, union } from './paraglider/shapes.mjs';
import { simplify } from './paraglider/simplify.mjs';
import {
  keepTriangles,
  meshShape,
  mergeMeshes,
  paint,
  shadeHollows,
  splitMaterials,
} from './paraglider/surface.mjs';
import { add, scale } from './paraglider/vector.mjs';
import { createLines, createWing } from './paraglider/wing.mjs';

const OUTPUT = new URL('../public/models/paraglider.gltf', import.meta.url);
const FAR_OUTPUT = new URL('../public/models/paraglider-far.gltf', import.meta.url);
/** For the model seen from far away: how much its surface may move, and the smallest part kept, in metres. */
const FAR_MAX_ERROR = 0.02;
const FAR_MIN_SIZE = 0.25;
/** Light shines through the fabric of the sail. */
const SAIL_GLOW = 0.25;

/** The surfaces move by less than this when their triangles are simplified, in metres. */
const MAX_ERROR = 0.0016;
/** The hands are close to the eyes in the pilot view. */
const HAND_MAX_ERROR = 0.0014;

/**
 * Materials of the file. Those with a color can be changed by the settings of the site, except the
 * tips, the glass and the lines. `matte` holds the other fabrics, colored vertex by vertex: fewer
 * materials are faster to draw. The inside of solid parts is never seen, so it is not drawn.
 */
const MATERIALS = {
  sail: { color: '#FACC15', glow: SAIL_GLOW, roughness: 0.55 },
  sailTip: { color: '#F8FAFC', glow: SAIL_GLOW, roughness: 0.55 },
  harness: { color: '#1F2937', roughness: 0.7, isSolid: true },
  jacket: { color: '#B91C1C', roughness: 0.7, isSolid: true },
  helmet: { color: '#F8FAFC', roughness: 0.25, isSolid: true },
  lens: { color: '#F59E0B', roughness: 0.08, metallic: 0.85 },
  matte: { roughness: 0.75 },
  // Visible against the sky and the ground, and never mistaken for the colors of the track. More
  // opaque, the lines would hide the paraglider from afar, where they touch each other.
  line: { color: '#E5E7EB', opacity: 0.55 },
};
const MATTE_COLORS = {
  sailBand: '#111827',
  intake: '#111827',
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

const scene = union(
  jacket,
  trousers,
  harness,
  boots,
  gloves[-1],
  gloves[1],
  head.face,
  head.neckWarmer,
  head.glasses,
  head.earPads,
  head.helmet,
);

/**
 * Meshes a shape without what `cover` hides, and darkens its hollows. The fine mesh is cut into the
 * materials of `regions`, then simplified.
 */
function build(shape, [min, max], cell, { cover = () => 1, regions = [], material, maxError = MAX_ERROR }) {
  const visible = keepTriangles(meshShape(shape, min, max, cell), (point) => cover(point) > -0.006);
  const painted = paint(shadeHollows(visible, scene), regions, material);
  return splitMaterials(simplify(painted, maxError));
}

const around = (center, reach) => [center.map((v) => v - reach), center.map((v) => v + reach)];
const headBounds = around(HEAD, 0.24);

function createBoots() {
  return [
    ...build(boots, [[0.36, -0.13, -0.25], [0.8, 0.22, 0.25]], 0.009, {
      cover: trousers,
      material: 'boot',
    }),
    { material: 'sole', mesh: createSoles() },
    { material: 'laces', mesh: createLaces() },
  ];
}

function createHead() {
  const { face, neckWarmer, glasses, earPads, helmet } = head;
  return [
    ...build(face, headBounds, 0.01, { cover: union(helmet, glasses, earPads, neckWarmer), material: 'skin' }),
    ...build(neckWarmer, headBounds, 0.01, { cover: union(helmet, earPads, jacket), material: 'neckWarmer' }),
    ...build(earPads, headBounds, 0.009, { cover: union(helmet, inflate(face, -0.004)), material: 'earPads' }),
    ...build(glasses, headBounds, 0.0045, {
      cover: union(helmet, inflate(face, -0.004)),
      regions: [{ material: 'lens', field: sunglassLens }],
      material: 'glasses',
    }),
    { material: 'glasses', mesh: createGlassesArms() },
    { material: 'helmetTrim', mesh: createVents() },
    { material: 'webbing', mesh: createChinStrap() },
  ];
}

function createHelmet() {
  return build(head.helmet, headBounds, 0.0075, {
    cover: inflate(head.face, -0.002),
    regions: [{ material: 'helmetTrim', field: helmetTrim }],
    material: 'helmet',
  });
}

function createGlove(side) {
  const parts = build(palms[side], around(hands[side], 0.19), 0.0055, {
    regions: [{ material: 'cut', field: pastCuffs[side] }],
    material: 'glove',
    maxError: HAND_MAX_ERROR,
  });
  return [
    ...parts.filter(({ material }) => material !== 'cut'),
    { material: 'glove', mesh: shadeHollows(createFingers(side), scene) },
    { material: 'glove', mesh: createHem(side) },
  ];
}

function createBody() {
  return [
    ...build(jacket, [[-0.5, 0.2, -0.5], [0.2, 1.08, 0.5]], 0.0135, {
      cover: union(harness, trousers, ...[-1, 1].map((side) => intersect(0.001, gloves[side], (p) => -pastCuffs[side](p)))),
      material: 'jacket',
    }),
    ...build(trousers, [[-0.3, -0.05, -0.3], [0.66, 0.56, 0.3]], 0.0135, {
      cover: union(harness, jacket),
      material: 'jacket',
    }),
    ...[-1, 1].flatMap(createGlove),
  ];
}

function createHarness() {
  const fabrics = build(harness, [[-0.56, -0.03, -0.27], [0.34, 0.9, 0.27]], 0.0115, {
    cover: union(jacket, trousers),
    material: 'harness',
  });
  const straps = createStraps().map((part) => ({ ...part, mesh: shadeHollows(part.mesh, scene) }));
  return [...fabrics, ...straps];
}

/** Keeps what shows from far away: the large parts, with few triangles. */
function simplifyForFar(parts) {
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
function groupByMaterial(parts) {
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

const bootParts = createBoots();
const headParts = [...createHead(), ...createHelmet()];
const isShell = ({ material }) => material === 'helmet';
const bodyParts = [...createWing(), ...createHarness(), ...createBody(), ...bootParts];
const lines = { material: 'line', segments: createLines(RISERS, BRAKE_PULLEYS).flat() };
const nodes = {
  body: [...groupByMaterial(bodyParts), lines],
  // Apart, because the view from the eyes of the pilot hides them.
  head: groupByMaterial(headParts.filter((part) => !isShell(part))),
  helmet: groupByMaterial(headParts.filter(isShell)),
};
const farNodes = {
  paraglider: [...groupByMaterial(simplifyForFar([...bodyParts, ...headParts])), lines],
};

// The origin is where the track reaches the pilot: at the middle of the back, above the feet.
const TRACK_HEIGHT = 0.55;
const lowest = Math.min(...bootParts.flatMap(({ mesh }) => mesh.positions.map((point) => point[1])));
const offset = [0, -lowest - TRACK_HEIGHT, 0];
const eyes = add(EYES, offset);

mkdirSync(new URL('.', OUTPUT), { recursive: true });
for (const [output, drawn] of [[OUTPUT, nodes], [FAR_OUTPUT, farNodes]]) {
  const model = createGltf({ nodes: drawn, materials: MATERIALS, offset });
  writeFileSync(output, `${JSON.stringify(model)}\n`);
}

for (const [name, parts] of Object.entries({ ...nodes, ...farNodes })) {
  const triangles = parts.reduce((sum, { mesh }) => sum + (mesh?.indices.length ?? 0) / 3, 0);
  console.log(`${name}: ${triangles} triangles`);
}
console.log(`PILOT_EYES: forward ${eyes[0].toFixed(3)}, up ${eyes[1].toFixed(3)}`);
