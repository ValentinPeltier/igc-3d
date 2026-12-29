// Generates public/models/paraglider.gltf: a paraglider, its pilot and a seated harness.
// Everything is drawn by code, from general proportions. Model axes: +X forward, +Y up, +Z right.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createGltf, toLinearColor } from './paraglider/gltf.mjs';
import { brakeStarts, createStraps, harness, harnessRegions, RISERS } from './paraglider/harness.mjs';
import {
  boots,
  createGoggleStrap,
  EYES,
  footHeight,
  gloves,
  goggleLens,
  hands,
  HEAD,
  head,
  helmetTrim,
  jacket,
  jacketYoke,
  trousers,
} from './paraglider/pilot.mjs';
import { inflate, union } from './paraglider/shapes.mjs';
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
/** Light shines through the fabric of the sail. */
const SAIL_GLOW = 0.25;

/** The surfaces move by less than this when their triangles are simplified, in metres. */
const MAX_ERROR = 0.0016;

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
/** Parts that take the color of another material, darkened. */
const SHADES = {
  harnessStripe: { material: 'sail', shade: 0.8 },
  trousers: { material: 'jacket', shade: 0.3 },
};
const MATTE_COLORS = {
  sailBand: '#111827',
  intake: '#111827',
  protector: '#15171B',
  webbing: '#0C0D10',
  redWebbing: '#C81E1E',
  buckle: '#23262B',
  metal: '#AEB4BD',
  jacketYoke: '#1B1E24',
  glove: '#111318',
  boot: '#26282D',
  bootTrim: '#C81E1E',
  sole: '#0B0B0D',
  skin: '#D9A07C',
  neckWarmer: '#1E3A5F',
  helmetTrim: '#15171B',
  goggles: '#15171B',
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
  head.goggles,
  head.helmet,
);

/**
 * Meshes a shape without what `cover` hides, and darkens its hollows. The fine mesh is cut into the
 * materials of `regions`, then simplified.
 */
function build(shape, [min, max], cell, { cover = () => 1, regions = [], material }) {
  const visible = keepTriangles(meshShape(shape, min, max, cell), (point) => cover(point) > -0.006);
  const painted = paint(shadeHollows(visible, scene), regions, material);
  return splitMaterials(simplify(painted, MAX_ERROR));
}

const around = (center, reach) => [center.map((v) => v - reach), center.map((v) => v + reach)];
const headBounds = around(HEAD, 0.24);

function createBoots() {
  return build(boots, [[0.36, -0.13, -0.25], [0.8, 0.22, 0.25]], 0.011, {
    cover: trousers,
    regions: [
      { material: 'sole', field: (p) => footHeight(p)[1] + 0.084 },
      { material: 'bootTrim', field: (p) => footHeight(p)[1] + 0.0785 },
    ],
    material: 'boot',
  });
}

function createHead() {
  const { face, neckWarmer, goggles, helmet } = head;
  return [
    ...build(face, headBounds, 0.01, { cover: union(helmet, goggles, neckWarmer), material: 'skin' }),
    ...build(neckWarmer, headBounds, 0.01, { cover: union(helmet, jacket), material: 'neckWarmer' }),
    ...build(goggles, headBounds, 0.0075, {
      cover: union(helmet, inflate(face, -0.004)),
      regions: [{ material: 'lens', field: goggleLens }],
      material: 'goggles',
    }),
    { material: 'webbing', mesh: createGoggleStrap() },
  ];
}

function createHelmet() {
  return build(head.helmet, headBounds, 0.0095, {
    cover: inflate(head.face, -0.002),
    regions: [{ material: 'helmetTrim', field: helmetTrim }],
    material: 'helmet',
  });
}

function createBody() {
  return [
    ...build(jacket, [[-0.5, 0.2, -0.5], [0.2, 1.08, 0.5]], 0.0135, {
      cover: union(harness, trousers, gloves[-1], gloves[1]),
      regions: [{ material: 'jacketYoke', field: jacketYoke }],
      material: 'jacket',
    }),
    ...build(trousers, [[-0.3, -0.05, -0.3], [0.66, 0.56, 0.3]], 0.0135, {
      cover: union(harness, jacket),
      material: 'trousers',
    }),
    ...[-1, 1].flatMap((side) =>
      build(gloves[side], around(hands[side], 0.16), 0.009, { cover: jacket, material: 'glove' }),
    ),
  ];
}

function createHarness() {
  const fabrics = build(harness, [[-0.56, -0.03, -0.27], [0.34, 0.9, 0.27]], 0.0115, {
    cover: union(jacket, trousers),
    regions: harnessRegions,
    material: 'harness',
  });
  const straps = createStraps().map((part) => ({ ...part, mesh: shadeHollows(part.mesh, scene) }));
  return [...fabrics, ...straps];
}

/** Joins the parts that share a material, and gives a color to each vertex. */
function groupByMaterial(parts) {
  const groups = new Map();
  for (const { material: name, mesh } of parts) {
    const matte = MATTE_COLORS[name];
    const { material, shade: tint } = matte
      ? { material: 'matte', shade: 1 }
      : (SHADES[name] ?? { material: name, shade: 1 });
    const base = matte ? toLinearColor(matte) : [tint, tint, tint];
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
const nodes = {
  body: [
    ...groupByMaterial([...createWing(), ...createHarness(), ...createBody(), ...bootParts]),
    { material: 'line', segments: createLines(RISERS, brakeStarts).flat() },
  ],
  // Apart, because the view from the eyes of the pilot hides them.
  head: groupByMaterial(headParts.filter((part) => !isShell(part))),
  helmet: groupByMaterial(headParts.filter(isShell)),
};

// The origin is under the feet, so that the pilot stands on the ground at take-off and landing.
const lowest = Math.min(...bootParts.flatMap(({ mesh }) => mesh.positions.map((point) => point[1])));
const offset = [0, -lowest, 0];
const eyes = add(EYES, offset);

mkdirSync(new URL('.', OUTPUT), { recursive: true });
writeFileSync(OUTPUT, `${JSON.stringify(createGltf({ nodes, materials: MATERIALS, offset }))}\n`);

for (const [name, parts] of Object.entries(nodes)) {
  const triangles = parts.reduce((sum, { mesh }) => sum + (mesh?.indices.length ?? 0) / 3, 0);
  console.log(`${name}: ${triangles} triangles`);
}
console.log(`PILOT_EYES: forward ${eyes[0].toFixed(3)}, up ${eyes[1].toFixed(3)}`);
