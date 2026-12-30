// Generates public/models/paraglider.gltf: a paraglider, its pilot and a seated harness.
// Everything is drawn by code, from general proportions. Model axes: +X forward, +Y up, +Z right.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createGltf } from './paraglider/gltf.mjs';
import { createStraps, harness, reinforcement, RISERS } from './paraglider/harness.mjs';
import {
  boots,
  BRAKE_PULLEYS,
  createChinStrap,
  createGlassesArms,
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
  pastCuffs,
  sunglassLens,
  trousers,
} from './paraglider/pilot.mjs';
import { inflate, intersect, union } from './paraglider/shapes.mjs';
import { around, build, createGlove, groupByMaterial, simplifyForFar } from './paraglider/build.mjs';
import { shadeHollows } from './paraglider/surface.mjs';
import { add } from './paraglider/vector.mjs';
import { createLines, createWing } from './paraglider/wing.mjs';

const OUTPUT = new URL('../public/models/paraglider.gltf', import.meta.url);
const FAR_OUTPUT = new URL('../public/models/paraglider-far.gltf', import.meta.url);
/** Light shines through the fabric of the sail. */
const SAIL_GLOW = 0.25;

/**
 * Materials of the file. Those with a color can be changed by the settings of the site, except the
 * glass and the lines. `matte` holds the other fabrics, colored vertex by vertex: fewer
 * materials are faster to draw. The inside of solid parts is never seen, so it is not drawn.
 */
const MATERIALS = {
  sail: { color: '#FACC15', glow: SAIL_GLOW, roughness: 0.55 },
  harness: { color: '#1F2937', roughness: 0.7, isSolid: true },
  jacket: { color: '#B91C1C', roughness: 0.7, isSolid: true },
  helmet: { color: '#F8FAFC', roughness: 0.25, isSolid: true },
  lens: { color: '#F59E0B', roughness: 0.08, metallic: 0.85 },
  matte: { roughness: 0.75 },
  // Visible against the sky and the ground, and never mistaken for the colors of the track. More
  // opaque, the lines would hide the paraglider from afar, where they touch each other.
  line: { color: '#E5E7EB', opacity: 0.55 },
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

const headBounds = around(HEAD, 0.24);

function createBoots() {
  return [
    ...build(scene, boots, [[0.1, -0.08, -0.26], [0.68, 0.3, 0.26]], 0.009, {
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
    ...build(scene, face, headBounds, 0.01, { cover: union(helmet, glasses, earPads, neckWarmer), material: 'skin' }),
    ...build(scene, neckWarmer, headBounds, 0.01, { cover: union(helmet, earPads, jacket), material: 'neckWarmer' }),
    ...build(scene, earPads, headBounds, 0.009, { cover: union(helmet, inflate(face, -0.004)), material: 'earPads' }),
    ...build(scene, glasses, headBounds, 0.0045, {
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
  return build(scene, head.helmet, headBounds, 0.0075, {
    cover: inflate(head.face, -0.002),
    regions: [{ material: 'helmetTrim', field: helmetTrim }],
    material: 'helmet',
  });
}

function createBody() {
  return [
    ...build(scene, jacket, [[-0.5, 0.2, -0.5], [0.2, 1.08, 0.5]], 0.0135, {
      cover: union(harness, trousers, ...[-1, 1].map((side) => intersect(0.001, gloves[side], (p) => -pastCuffs[side](p)))),
      material: 'jacket',
    }),
    ...build(scene, trousers, [[-0.3, 0, -0.36], [0.52, 0.56, 0.36]], 0.0135, {
      cover: union(harness, jacket),
      material: 'jacket',
    }),
    ...[-1, 1].flatMap((side) => createGlove(scene, side)),
  ];
}

function createHarness() {
  const fabrics = build(scene, harness, [[-0.56, -0.03, -0.35], [0.36, 0.9, 0.35]], 0.0115, {
    cover: union(jacket, trousers),
    regions: [{ material: 'reinforcement', field: reinforcement }],
    material: 'harness',
  });
  const straps = createStraps().map((part) => ({ ...part, mesh: shadeHollows(part.mesh, scene) }));
  return [...fabrics, ...straps];
}

const headParts = [...createHead(), ...createHelmet()];
const isShell = ({ material }) => material === 'helmet';
const bodyParts = [...createWing(), ...createHarness(), ...createBody(), ...createBoots()];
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

// The origin is where the track reaches the pilot: at the middle of the back.
const TRACK_HEIGHT = 0.451;
const offset = [0, -TRACK_HEIGHT, 0];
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
