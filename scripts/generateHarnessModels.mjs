// Generates public/models/harnesses/<id>.gltf and <id>-far.gltf: the pilot in each harness, without wing, lines
// nor helmet. Same axes and origin as the other files, so that the wing and the helmet files line up with them.
import { mkdirSync, writeFileSync } from 'node:fs';
import { modelsToGenerate } from './parallelModels.mjs';
import { createGltf } from './paraglider/gltf.mjs';
import { around, build, createGlove, groupByMaterial, simplifyForFar } from './paraglider/build.mjs';
import { PODS } from './paraglider/harnesses/pods.mjs';
import { SEATED } from './paraglider/harnesses/seated.mjs';
import { STRINGS } from './paraglider/harnesses/strings.mjs';
import { podBody, rig } from './paraglider/harnesses/common.mjs';
import {
  boots,
  createGlassesArms,
  createLaces,
  createSoles,
  gloves,
  HEAD,
  HEM,
  collar,
  overHem,
  createTrim,
  lips,
  skull,
  head,
  jacket,
  pastCuffs,
  createSunglasses,
  seatedBody,
  trousers,
  trouserPieces,
} from './paraglider/pilot.mjs';
import {
  bareArms,
  bareLegs,
  bareWrist,
  longSleeve,
  pastHems,
  shortsCaps,
  bootHems,
  sleeveCaps,
  sleeveHems,
  trouserLegs,
} from './paraglider/limbs.mjs';
import { add } from './paraglider/vector.mjs';
import { inflate, intersect, blend, union } from './paraglider/shapes.mjs';
import { shadeHollows } from './paraglider/surface.mjs';
import { HARNESSES } from '../src/gear/harnesses.ts';

const OUTPUT = new URL('../public/models/harnesses/', import.meta.url);
/** Shared by all the files: the origin is at the buttocks. */
const TRACK_HEIGHT = 0.26;
/** What the user colors besides the harness: the clothes, the neck gaiter and the skin of the face. */
const CLOTHES = {
  jacket: '#B91C1C',
  jacketSleeve: '#B91C1C',
  sleeveCap: '#B91C1C',
  trousers: '#B91C1C',
  trousersShin: '#B91C1C',
  shortsCap: '#B91C1C',
  gloves: '#30343C',
  glovesCuff: '#30343C',
  bareArm: '#D9A07C',
  bareWrist: '#D9A07C',
  bareLeg: '#D9A07C',
  boots: '#2B2D32',
  face: '#D9A07C',
  lips: '#B87260',
  gaiter: '#1E3A5F',
};
/** Names of the parts in the shared helpers, and of their materials here. */
const WORN = { glove: 'gloves', boot: 'boots' };
const SEATED_BOUNDS = [[-0.6, -0.09, -0.35], [0.36, 0.9, 0.35]];

/** `bare` is the scene without the neck gaiter: the skin under it shows when the user takes it off. */
function createHead(scene, bare) {
  const { face, neck, neckWarmer, glasses } = head;
  const headBounds = around(HEAD, 0.24);
  return [
    ...build(bare, blend(0.008, skull, neck), headBounds, 0.007, { cover: union(glasses, jacket), material: 'face' }),
    // The nose and the lips are finer than the cells of the head: they have their own meshes, simplified less.
    ...build(bare, face, around(add(HEAD, [0.1, -0.014, 0]), 0.033), 0.0016, {
      cover: (point) => Math.min(skull(point) - 0.0062, glasses(point)),
      material: 'face',
      maxError: 0.0003,
    }),
    ...build(bare, lips, around(add(HEAD, [0.085, -0.057, 0]), 0.03), 0.0012, {
      cover: face,
      material: 'lips',
      maxError: 0.00025,
    }),
    ...build(scene, neckWarmer, headBounds, 0.01, { cover: jacket, material: 'gaiter' }),
    ...createSunglasses(),
    { material: 'glasses', mesh: createGlassesArms() },
  ];
}

/** Moves a part with the head, which is further back and lower in a cocoon. */
const shift = (part, by) => ({
  ...part,
  mesh: { ...part.mesh, positions: part.mesh.positions.map((point) => add(point, by)) },
});

/** Gives the gloves and the boots their own materials, so that the user colors them like the other clothes. */
const wear = (part) => ({ ...part, material: WORN[part.material] ?? part.material });

/**
 * The jacket and the gloves, and the legs when the harness does not hide them, with what a short or bare outfit
 * shows instead.
 */
function createBody(scene, { shell, hasLegs, isString }, body) {
  const { jacket, collar } = body;
  // The two colors part along a straight line, whatever the way the jacket and the trousers cross.
  const under = hasLegs ? [{ material: 'trousers', field: overHem }] : [];
  const cuffs = [-1, 1].map((side) => intersect(0.001, gloves[side], (p) => -pastCuffs[side](p)));
  const skin = union(shell, bareArms(body), ...(hasLegs ? [...bareLegs(), boots] : []), gloves[-1], gloves[1]);
  const armsBounds = [[-0.5, 0.45, -0.4], [0.1, 1.05, 0.4]];
  const legs = hasLegs
    ? [
        ...trouserPieces().flatMap((piece) =>
          build(scene, piece, [[-0.3, 0, -0.36], [0.52, 0.56, 0.36]], 0.0135, {
            // The thin fabric of a string harness does not close what would be cut under it.
            cover: isString ? jacket : union(shell, jacket),
            regions: [{ material: 'jacket', field: (point) => -overHem(point) }, { material: 'trousersShin', field: trouserLegs }],
            material: 'trousers',
          }),
        ),
        ...bareLegs().flatMap((leg) =>
          build(skin, leg, [[-0.05, 0, -0.3], [0.45, 0.55, 0.3]], 0.015, {
            cover: union(shell, boots),
            maxError: 0.004,
            material: 'bareLeg',
          }),
        ),
        ...shortsCaps(trousers).map((mesh) => ({ material: 'shortsCap', mesh })),
        ...build(scene, boots, [[0.1, -0.08, -0.26], [0.68, 0.3, 0.26]], 0.009, { material: 'boot' }),
        ...bootHems(boots).map((mesh) => ({ material: 'boot', mesh })),
        { material: 'sole', mesh: createSoles() },
        { material: 'laces', mesh: createLaces() },
      ]
    : [];
  return [
    ...build(scene, jacket, [[hasLegs ? -0.5 : -0.65, 0.2, -0.5], [0.2, 1.08, 0.5]], 0.0135, {
      cover: hasLegs ? union(shell, trousers, ...cuffs) : union(shell, ...cuffs),
      regions: [{ material: 'cut', field: pastHems(body) }, ...under, { material: 'jacketSleeve', field: longSleeve(body) }],
      material: 'jacket',
    }).filter(({ material }) => material !== 'cut'),
    { material: 'jacket', mesh: createTrim(jacket, { ...collar, center: add(collar.center, collar.axis.map((v) => -0.004 * v)) }, 0.0028) },
    ...(hasLegs ? [{ material: 'jacket', mesh: createTrim(union(jacket, trousers), HEM, 0.0028) }] : []),
    ...sleeveHems(body).map((mesh) => ({ material: 'jacketSleeve', mesh: shadeHollows(mesh, scene) })),
    ...sleeveCaps(body).map((mesh) => ({ material: 'sleeveCap', mesh })),
    ...build(skin, bareArms(body), armsBounds, 0.012, {
      cover: shell,
      maxError: 0.004,
      regions: [{ material: 'bareWrist', field: bareWrist(body) }],
      material: 'bareArm',
    }),
    ...[-1, 1].flatMap((side) => createGlove(scene, side)),
    ...legs,
  ].map(wear);
}

function createHarness(scene, { id, shell, hasLegs, isString, regions = [], material, details, bounds = SEATED_BOUNDS, cell = 0.0125 }, body) {
  const { jacket } = body;
  const fabrics = build(scene, shell, bounds, cell, {
    cover: hasLegs ? union(jacket, trousers) : jacket,
    regions,
    material,
    maxError: 0.002,
  });
  const { hasSpeedBar = true } = HARNESSES.find((model) => model.id === id);
  const sewn = [...rig(shell, hasLegs, body, { hasSpeedBar, isString }), ...details].map((part) => ({ ...part, mesh: shadeHollows(part.mesh, scene) }));
  return [...fabrics, ...sewn];
}

/** The harness in the colors of its first colorway, the clothes, then the rest. */
function createMaterials(colors, parts) {
  // The pod of a cocoon hides the trousers and the boots: their files have no material for them.
  const worn = Object.entries(CLOTHES).filter(([name]) => parts.some(({ material }) => material === name));
  const recolorable = [...Object.entries(colors), ...worn].map(([name, color]) => [
    name,
    { color, roughness: 0.7, isSolid: true },
  ]);
  return {
    ...Object.fromEntries(recolorable),
    lens: { color: '#F59E0B', roughness: 0.08, metallic: 0.85 },
    matte: { roughness: 0.75 },
    // The inside of the sunglasses, drawn from one side only: it lies where the outside does.
    lining: { color: '#15171B', roughness: 0.75, isSolid: true },
  };
}

mkdirSync(OUTPUT, { recursive: true });
const harnesses = [...PODS, ...SEATED, ...STRINGS];
const mine = await modelsToGenerate(import.meta.url, harnesses.map(({ id }) => id));
for (const harness of harnesses.filter(({ id }) => mine.includes(id))) {
  const { id, shell, hasLegs } = harness;
  // The pod of a cocoon goes with a pilot who leans back.
  const body = hasLegs ? seatedBody : podBody;
  const bare = union(
    body.jacket,
    ...(hasLegs ? [trousers, boots] : []),
    shell,
    gloves[-1],
    gloves[1],
    head.face,
    head.glasses,
  );
  const scene = union(bare, head.neckWarmer);
  // The head of a reclined pilot is shaped in its seated place, then moved.
  const seatedBare = union(jacket, head.face, head.glasses);
  const headParts = (hasLegs ? createHead(scene, bare) : createHead(union(seatedBare, head.neckWarmer), seatedBare))
    .map((part) => shift(part, body.headShift));
  const bodyParts = [...createHarness(scene, harness, body), ...createBody(scene, harness, body)];
  const nodes = { body: groupByMaterial(bodyParts), head: groupByMaterial(headParts) };
  const farNodes = { paraglider: groupByMaterial(simplifyForFar([...bodyParts, ...headParts])) };
  const materials = createMaterials(HARNESSES.find((model) => model.id === id).colorways[0].colors, [
    ...nodes.body,
    ...nodes.head,
  ]);
  for (const [name, drawn] of [[`${id}.gltf`, nodes], [`${id}-far.gltf`, farNodes]]) {
    const model = createGltf({ nodes: drawn, materials, offset: [0, -TRACK_HEIGHT, 0] });
    writeFileSync(new URL(name, OUTPUT), `${JSON.stringify(model)}\n`);
    const triangles = drawn === nodes ? Object.values(nodes).flat() : drawn.paraglider;
    console.log(`${name}: ${triangles.reduce((sum, { mesh }) => sum + mesh.indices.length / 3, 0)} triangles`);
  }
}
