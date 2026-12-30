// Generates public/models/wings/<id>.gltf and <id>-far.gltf: the sail and the lines of each model of wing,
// with its risers, without the pilot nor the harness. Same axes and same origin as paraglider.gltf, to be drawn with them.
import { mkdirSync, writeFileSync } from 'node:fs';
import { WING_MODELS } from '../src/gear/wings.ts';
import { createGltf } from './paraglider/gltf.mjs';
import { RISERS } from './paraglider/harness.mjs';
import { groupByMaterial as groupMatte } from './paraglider/build.mjs';
import { BRAKE_PULLEYS } from './paraglider/pilot.mjs';
import { outlineDistance } from './paraglider/shapes.mjs';
import { simplify } from './paraglider/simplify.mjs';
import { mergeMeshes, paint, splitMaterials } from './paraglider/surface.mjs';
import { scale } from './paraglider/vector.mjs';
import { DESIGNS } from './paraglider/wings/designs.mjs';
import { createCell, createFin, createLines, createShape, createTip } from './paraglider/wings/geometry.mjs';
import { createRisers } from './paraglider/wings/risers.mjs';
import { SPECS } from './paraglider/wings/specs.mjs';

const OUTPUT = new URL('../public/models/wings/', import.meta.url);
/** The same origin as paraglider.gltf: the middle of the back of the pilot. */
const OFFSET = [0, -0.451, 0];
/** How much the surface may move when its triangles are simplified, in metres: seen near, and far away. */
const MAX_ERROR = 0.004;
const FAR_MAX_ERROR = 0.03;
/** Light shines through the fabric of the sail. */
const SAIL = { glow: 0.25, roughness: 0.55 };

/** Cuts a side of the sail into its zones. Its vertices have their place on the flat wing as parameters. */
function paintSide(mesh, shape, zones, rest) {
  const toMetres = ([u, c]) => [u * shape.halfSpan, c * shape.rootChord];
  const regions = zones.map(({ name, outlines }) => {
    const scaled = outlines.map((outline) => outline.map(toMetres));
    return {
      material: name,
      field: (_, params) => Math.min(...scaled.map((points) => outlineDistance(points, ...toMetres(params)))),
    };
  });
  return splitMaterials(paint(mesh, regions, rest));
}

/** The sail, as one mesh per zone, and the dark pockets of its air intakes. */
function createSail(shape, design) {
  const cells = Array.from({ length: shape.cells }, (_, cell) => createCell(shape, cell));
  const top = mergeMeshes(cells.map((cell) => cell.top));
  const below = mergeMeshes(cells.flatMap((cell) => [cell.below, cell.lip]));
  const parts = [
    ...paintSide(top, shape, design.top, design.topRest),
    ...paintSide(below, shape, design.below, design.belowRest),
    ...[-1, 1].map((side) => ({ material: design.topRest, mesh: createTip(shape, side) })),
  ];
  if (design.fin) {
    const { name, span, from, to, height } = design.fin;
    const length = to - from;
    const outline = [[0, 0], [0.25, 0.7], [0.55, 1], [0.85, 0.85], [1, 0]].map(([x, h]) => [
      from + x * length,
      h * height,
    ]);
    parts.push(...[-1, 1].map((side) => ({ material: name, mesh: createFin(shape, side, span, outline) })));
  }
  const intakes = cells.flatMap((cell) => (cell.intake ? [cell.intake] : []));
  return [...parts, { material: 'wingIntake', mesh: mergeMeshes(intakes) }];
}

/** Joins the parts that share a material, simplifies them and darkens their vertices. */
function groupByMaterial(parts, maxError) {
  const groups = Map.groupBy(parts, ({ material }) => material);
  return [...groups].map(([material, members]) => {
    const mesh = simplify(mergeMeshes(members.map((member) => member.mesh)), maxError);
    return { material, mesh: { ...mesh, colors: mesh.shades.map((shade) => scale([1, 1, 1], shade)) } };
  });
}

/** The colors of the file are those of the first colorway, until the site paints it. */
function createMaterials(colorway, parts) {
  const zones = [...new Set(parts.map(({ material }) => material))].filter((name) => name !== 'wingIntake');
  const materials = Object.fromEntries(
    zones.map((name) => {
      const color = colorway.colors[name];
      if (!color) {
        throw new Error(`No color for ${name} in ${colorway.id}`);
      }
      return [name, { color, ...SAIL }];
    }),
  );
  return {
    ...materials,
    wingIntake: { color: '#111827', roughness: 0.75 },
    matte: { roughness: 0.75 },
    line: { color: '#E5E7EB', opacity: 0.55 },
  };
}

mkdirSync(OUTPUT, { recursive: true });
for (const { id, risers, colorways } of WING_MODELS) {
  const shape = createShape(SPECS[id]);
  const design = DESIGNS[id];
  const sail = createSail(shape, design);
  const lines = { material: 'line', segments: createLines(shape, design.rows, RISERS, BRAKE_PULLEYS).flat() };
  const materials = createMaterials(colorways[0], sail);
  // Too small to show from far away.
  const riserNode = { risers: groupMatte(createRisers(risers)) };
  const sizes = [
    [`${id}.gltf`, MAX_ERROR, riserNode],
    [`${id}-far.gltf`, FAR_MAX_ERROR, {}],
  ].map(([file, maxError, extra]) => {
    const parts = groupByMaterial(sail, maxError);
    const model = createGltf({ nodes: { wing: [...parts, lines], ...extra }, materials, offset: OFFSET });
    const text = `${JSON.stringify(model)}\n`;
    writeFileSync(new URL(file, OUTPUT), text);
    const triangles = parts.reduce((sum, { mesh }) => sum + mesh.indices.length / 3, 0);
    return `${triangles} triangles (${Math.round(text.length / 1000)} kB)`;
  });
  console.log(`${id}: ${sizes.join(', far ')}`);
}
