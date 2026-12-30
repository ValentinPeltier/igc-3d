// Generates public/models/helmets/<id>.gltf and <id>-far.gltf: each helmet alone, with its pads, strap and visor.
// Same axes and origin as the other files, so that it lines up with the pilot of any harness.
import { mkdirSync, writeFileSync } from 'node:fs';
import { modelsToGenerate } from './parallelModels.mjs';
import { createGltf } from './paraglider/gltf.mjs';
import { groupByMaterial, simplifyForFar } from './paraglider/build.mjs';
import { createCompetition } from './paraglider/helmets/competition.mjs';
import { createFullFace } from './paraglider/helmets/fullFace.mjs';
import { createHalfJet } from './paraglider/helmets/halfJet.mjs';
import { createJet } from './paraglider/helmets/jet.mjs';

const OUTPUT = new URL('../public/models/helmets/', import.meta.url);
/** Shared by all the files: the origin is at the buttocks. */
const TRACK_HEIGHT = 0.26;
/** The user colors the shell. The rest keeps its colors. */
const MATERIALS = {
  helmet: { color: '#F8FAFC', roughness: 0.25, isSolid: true },
  matte: { roughness: 0.75 },
  // The inside of the shells, drawn from one side only: it lies where the outside does.
  lining: { color: '#1D2026', roughness: 0.75, isSolid: true },
  bareStrap: { color: '#17191E', roughness: 0.75 },
  gaiterStrap: { color: '#17191E', roughness: 0.75 },
  shield: { color: '#26313F', roughness: 0.08, metallic: 0.5, isSolid: true },
  visor: { color: '#64748B', roughness: 0.08, metallic: 0.5, opacity: 0.4 },
};
const HELMETS = {
  jet: createJet,
  'full-face': createFullFace,
  'half-jet': createHalfJet,
  competition: createCompetition,
};

mkdirSync(OUTPUT, { recursive: true });
for (const id of await modelsToGenerate(import.meta.url, Object.keys(HELMETS))) {
  const parts = HELMETS[id]();
  for (const [name, drawn] of [[`${id}.gltf`, parts], [`${id}-far.gltf`, simplifyForFar(parts)]]) {
    const grouped = groupByMaterial(drawn);
    const materials = Object.fromEntries(grouped.map(({ material }) => [material, MATERIALS[material]]));
    const model = createGltf({ nodes: { helmet: grouped }, materials, offset: [0, -TRACK_HEIGHT, 0] });
    writeFileSync(new URL(name, OUTPUT), `${JSON.stringify(model)}\n`);
    console.log(`${name}: ${grouped.reduce((sum, { mesh }) => sum + mesh.indices.length / 3, 0)} triangles`);
  }
}
