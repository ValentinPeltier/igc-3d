// Generates public/models/paraglider.gltf: a paraglider, its pilot and a seated harness.
// Everything is drawn by code, from general proportions. Model axes: +X forward, +Y up, +Z right.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createGltf, toLinearColor } from './paraglider/gltf.mjs';
import { brakeStarts, createStraps, harness, paintHarness, RISERS } from './paraglider/harness.mjs';
import {
  boots,
  EYES,
  footHeight,
  gloves,
  goggleLens,
  goggleStrap,
  hands,
  HEAD,
  head,
  helmetTrim,
  jacket,
  jacketYoke,
  jacketZip,
  trousers,
} from './paraglider/pilot.mjs';
import { inflate, union } from './paraglider/shapes.mjs';
import { keepTriangles, meshShape, mergeMeshes, paint, shadeHollows } from './paraglider/surface.mjs';
import { add, scale } from './paraglider/vector.mjs';
import { createLines, createWing } from './paraglider/wing.mjs';

const OUTPUT = new URL('../public/models/paraglider.gltf', import.meta.url);
/** Light shines through the fabric of the sail. */
const SAIL_GLOW = 0.25;

/**
 * Materials of the file. Those with a color can be changed by the settings of the site. The others
 * hold several fabrics, colored vertex by vertex: fewer materials are faster to draw.
 */
const MATERIALS = {
  sail: { color: '#FACC15', glow: SAIL_GLOW, roughness: 0.55 },
  sailTip: { color: '#F8FAFC', glow: SAIL_GLOW, roughness: 0.55 },
  harness: { color: '#1F2937', roughness: 0.7 },
  harnessStripe: { color: '#FACC15', roughness: 0.7 },
  jacket: { color: '#B91C1C', roughness: 0.65 },
  trousers: { color: '#2B3340', roughness: 0.8 },
  helmet: { color: '#F8FAFC', roughness: 0.25 },
  lens: { color: '#F59E0B', roughness: 0.08, metallic: 0.85 },
  metal: { color: '#C9CED6', roughness: 0.3, metallic: 0.9 },
  matte: { roughness: 0.75 },
  line: { opacity: 0.5 },
};
const MATTE_COLORS = {
  sailBand: '#111827',
  intake: '#111827',
  harnessSeam: '#0B0F14',
  protector: '#15171B',
  webbing: '#0C0D10',
  redWebbing: '#C81E1E',
  buckle: '#23262B',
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
const LINE_COLORS = { lineA: '#EF4444', lineB: '#2563EB', lineC: '#22C55E', brake: '#FDE047' };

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

/** Meshes a shape without what `cover` hides, and darkens its hollows. */
function build(shape, min, max, cell, cover = () => 1) {
  const visible = keepTriangles(meshShape(shape, min, max, cell), (point) => cover(point) > -0.006);
  return shadeHollows(visible, scene);
}

const around = (center, reach) => [center.map((v) => v - reach), center.map((v) => v + reach)];
const headBounds = around(HEAD, 0.24);

function createBoots() {
  const mesh = build(boots, [0.36, -0.13, -0.25], [0.8, 0.22, 0.25], 0.011, trousers);
  return paint(
    mesh,
    [
      { material: 'sole', field: (p) => footHeight(p)[1] + 0.084 },
      { material: 'bootTrim', field: (p) => footHeight(p)[1] + 0.0785 },
      {
        // Laces.
        material: 'webbing',
        field: (p) => {
          const [x, y, z] = footHeight(p);
          const row = Math.abs(((x - y) / 0.024 + 100) % 1) - 0.22;
          return Math.max(row * 0.024, Math.abs(z) - 0.022, Math.abs(x - y - 0.07) - 0.06, -y - 0.045);
        },
      },
    ],
    'boot',
  );
}

function createHead() {
  const { face, neckWarmer, goggles, helmet } = head;
  const covers = union(helmet, goggles, neckWarmer);
  return [
    { material: 'skin', mesh: build(face, ...headBounds, 0.009, covers) },
    { material: 'neckWarmer', mesh: build(neckWarmer, ...headBounds, 0.0095, union(helmet, jacket)) },
    ...paint(
      build(goggles, ...headBounds, 0.0065, union(helmet, inflate(face, -0.004))),
      [{ material: 'lens', field: goggleLens }],
      'goggles',
    ),
  ];
}

function createHelmet() {
  const { face, helmet } = head;
  return [
    ...paint(
      build(helmet, ...headBounds, 0.0095, inflate(face, -0.002)),
      [{ material: 'helmetTrim', field: helmetTrim }],
      'helmet',
    ),
    { material: 'webbing', mesh: build(goggleStrap, ...headBounds, 0.0085, helmet) },
  ];
}

function createBody() {
  const covers = union(harness, trousers, gloves[-1], gloves[1]);
  return [
    ...paint(
      build(jacket, [-0.5, 0.2, -0.5], [0.2, 1.08, 0.5], 0.0155, covers),
      [
        { material: 'harnessSeam', field: jacketZip },
        { material: 'jacketYoke', field: jacketYoke },
      ],
      'jacket',
    ),
    {
      material: 'trousers',
      mesh: build(trousers, [-0.3, -0.05, -0.3], [0.66, 0.56, 0.3], 0.0155, union(harness, jacket)),
    },
    ...[-1, 1].map((side) => ({
      material: 'glove',
      mesh: build(gloves[side], ...around(hands[side], 0.16), 0.0075, jacket),
    })),
  ];
}

function createHarness() {
  const cover = union(jacket, trousers);
  const mesh = build(harness, [-0.56, -0.03, -0.27], [0.34, 0.9, 0.27], 0.0165, cover);
  const straps = createStraps().map((part) => ({ ...part, mesh: shadeHollows(part.mesh, scene) }));
  return [...paintHarness(mesh), ...straps];
}

/** Joins the parts that share a material, and gives a color to each vertex. */
function groupByMaterial(parts) {
  const groups = new Map();
  for (const { material, mesh } of parts) {
    const matte = MATTE_COLORS[material];
    const base = matte ? toLinearColor(matte) : [1, 1, 1];
    const group = groups.get(matte ? 'matte' : material) ?? { meshes: [], colors: [] };
    group.meshes.push(mesh);
    group.colors = group.colors.concat(mesh.shades.map((shade) => scale(base, shade)));
    groups.set(matte ? 'matte' : material, group);
  }
  return [...groups].map(([material, { meshes, colors }]) => ({
    material,
    mesh: { ...mergeMeshes(meshes), colors },
  }));
}

function createLinePart() {
  const segments = { positions: [], colors: [] };
  for (const [name, lines] of Object.entries(createLines(RISERS, brakeStarts))) {
    segments.positions.push(...lines.flat());
    segments.colors.push(...lines.flat().map(() => toLinearColor(LINE_COLORS[name])));
  }
  return { material: 'line', segments };
}

const bootParts = createBoots();
const nodes = {
  body: [
    ...groupByMaterial([...createWing(), ...createHarness(), ...createBody(), ...bootParts]),
    createLinePart(),
  ],
  // Apart, because the view from the eyes of the pilot hides them.
  head: groupByMaterial(createHead()),
  helmet: groupByMaterial(createHelmet()),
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
