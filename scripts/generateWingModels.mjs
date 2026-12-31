// Generates public/models/wings/<id>.gltf and <id>-far.gltf: the sail and the lines of each model of wing,
// with its risers, without the pilot nor the harness. Same axes and same origin as theirs, to be drawn with them.
import { mkdirSync, writeFileSync } from 'node:fs';
import { modelsToGenerate } from './parallelModels.mjs';
import { WING_MODELS } from '../src/gear/wings.ts';
import { createGltf } from './paraglider/gltf.mjs';
import { RISERS } from './paraglider/harness.mjs';
import { groupByMaterial as groupMatte } from './paraglider/build.mjs';
import { BRAKE_PULLEYS, WING_SHIFT } from './paraglider/pilot.mjs';
import { outlineDistance } from './paraglider/shapes.mjs';
import { simplify } from './paraglider/simplify.mjs';
import { compact, mergeMeshes, paint, splitMaterials } from './paraglider/surface.mjs';
import { add, normalize, scale } from './paraglider/vector.mjs';
import { DESIGNS } from './paraglider/wings/designs.mjs';
import { createCell, createFin, createLines, createShape, createTip } from './paraglider/wings/geometry.mjs';
import { createRisers, createSpeedSystem } from './paraglider/wings/risers.mjs';
import { SPECS } from './paraglider/wings/specs.mjs';

const OUTPUT = new URL('../public/models/wings/', import.meta.url);
/** The origin shared by all the files: the buttocks of the pilot. */
const OFFSET = [0, -0.26, 0];
/** How much the surface may move when its triangles are simplified, in metres: seen near, and far away. */
const MAX_ERROR = 0.004;
const FAR_MAX_ERROR = 0.038;
/**
 * Share of the cells of the sail drawn far away, and how much its surface may move. The next ones are tried for
 * the patterns that hold too many triangles.
 */
const FAR_DETAILS = [
  { share: 0.33, maxError: FAR_MAX_ERROR },
  { share: 0.25, maxError: 0.05 },
  { share: 0.18, maxError: 0.06 },
  { share: 0.12, maxError: 0.07 },
  { share: 0.08, maxError: 0.08 },
];
const FAR_MAX_TRIANGLES = 1900;
/** Light shines through the fabric of the sail. */
const SAIL = { glow: 0.25, roughness: 0.55 };

/**
 * Joins the vertices that two cells have at the same place. Apart, each cell loses its own vertices along
 * their seam when simplified, and slits open between them.
 */
function weld(mesh) {
  const places = Map.groupBy(mesh.positions.keys(), (vertex) => mesh.positions[vertex].map((v) => v.toFixed(5)).join());
  const target = [];
  const normals = [...mesh.normals];
  for (const [first, ...others] of places.values()) {
    for (const vertex of [first, ...others]) {
      target[vertex] = first;
    }
    normals[first] = normalize(others.reduce((sum, vertex) => add(sum, mesh.normals[vertex]), mesh.normals[first]));
  }
  return compact({ ...mesh, normals, indices: mesh.indices.map((vertex) => target[vertex]) });
}

/**
 * Cuts a side of the sail into its zones and simplifies it whole, for two zones to keep the same limit. Its
 * vertices have their place on the flat wing as parameters. A symmetric pattern is drawn on the right half only.
 */
function paintSide(mesh, shape, zones, rest, { asymmetric, maxError }) {
  const toMetres = ([u, c]) => [u * shape.halfSpan, c * shape.rootChord];
  const place = ([u, c]) => toMetres([asymmetric ? u : Math.abs(u), c]);
  const regions = zones.map(({ name, outlines }) => {
    const scaled = outlines.map((outline) => outline.map(toMetres));
    return {
      material: name,
      field: (_, params) => Math.min(...scaled.map((points) => outlineDistance(points, ...place(params)))),
    };
  });
  return splitMaterials(simplify(paint(weld(mesh), regions, rest), maxError));
}

/** The sail, as one mesh per zone, and the dark pockets of its air intakes. */
function createSail(shape, design, maxError) {
  const cells = Array.from({ length: shape.cells }, (_, cell) => createCell(shape, cell));
  const top = mergeMeshes(cells.map((cell) => cell.top));
  const below = mergeMeshes(cells.flatMap((cell) => [cell.below, cell.lip]));
  const parts = [
    ...paintSide(top, shape, design.top, design.topRest, { asymmetric: design.asymmetric, maxError }),
    ...paintSide(below, shape, design.below, design.belowRest, { asymmetric: design.asymmetric, maxError }),
  ];
  const others = [-1, 1].map((side) => ({ material: design.topRest, mesh: createTip(shape, side) }));
  if (design.fin) {
    const { name, span, ...outline } = design.fin;
    others.push(...[-1, 1].map((side) => ({ material: name, mesh: createFin(shape, side, span, outline) })));
  }
  const intakes = cells.flatMap((cell) => (cell.intake ? [cell.intake] : []));
  others.push({ material: 'wingIntake', mesh: mergeMeshes(intakes) });
  return [...parts, ...others.map(({ material, mesh }) => ({ material, mesh: simplify(mesh, maxError) }))];
}

/** Moves a part onto the carabiners. Its vertices move, as all the files share their root node and its place. */
function shiftPart({ material, mesh, segments }) {
  const shift = (point) => add(point, [WING_SHIFT, 0, 0]);
  return segments
    ? { material, segments: segments.map(shift) }
    : { material, mesh: { ...mesh, positions: mesh.positions.map(shift) } };
}

/** Joins the parts that share a material, and darkens their vertices. */
function groupByMaterial(parts) {
  const groups = Map.groupBy(parts, ({ material }) => material);
  return [...groups].map(([material, members]) => {
    const mesh = mergeMeshes(members.map((member) => member.mesh));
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
    speed: { roughness: 0.75 },
    line: { color: '#6B7280', opacity: 0.35 },
  };
}

const countTriangles = (parts) => parts.reduce((sum, { mesh }) => sum + mesh.indices.length / 3, 0);

/** The sail seen far away. The colors are cut along the ridges of its cells: fewer of them, as they do not show. */
function createFarSail(spec, design) {
  let parts;
  for (const { share, maxError } of FAR_DETAILS) {
    parts = createSail(createShape({ ...spec, cells: Math.ceil(spec.cells * share) }), design, maxError);
    if (countTriangles(parts) < FAR_MAX_TRIANGLES) {
      break;
    }
  }
  return parts;
}

mkdirSync(OUTPUT, { recursive: true });
const mine = await modelsToGenerate(import.meta.url, WING_MODELS.map(({ id }) => id));
for (const { id, risers, colorways } of WING_MODELS.filter(({ id }) => mine.includes(id))) {
  const shape = createShape(SPECS[id]);
  const design = DESIGNS[id];
  const lines = { material: 'line', segments: createLines(shape, design.rows, RISERS, BRAKE_PULLEYS).flat() };
  const materials = createMaterials(colorways[0], createSail(shape, design, MAX_ERROR));
  // Too small to show from far away.
  // The speed system has its own material, to be hidden with a harness that has no speed bar.
  const speed = groupMatte(createSpeedSystem(risers)).map((part) => ({ ...part, material: 'speed' }));
  const riserNode = { risers: [...groupMatte(createRisers(risers)), ...speed] };
  const sizes = [
    [`${id}.gltf`, () => createSail(shape, design, MAX_ERROR), riserNode],
    [`${id}-far.gltf`, () => createFarSail(SPECS[id], design), {}],
  ].map(([file, sail, extra]) => {
    const parts = groupByMaterial(sail());
    const nodes = Object.entries({ wing: [...parts, lines], ...extra });
    const shifted = Object.fromEntries(nodes.map(([name, members]) => [name, members.map(shiftPart)]));
    const model = createGltf({ nodes: shifted, materials, offset: OFFSET });
    const text = `${JSON.stringify(model)}\n`;
    writeFileSync(new URL(file, OUTPUT), text);
    const triangles = countTriangles(parts);
    return `${triangles} triangles (${Math.round(text.length / 1000)} kB)`;
  });
  console.log(`${id}: ${sizes.join(', far ')}`);
}
