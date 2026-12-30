// The jet helmet, in the style of the Supair Pilot: open face, short peak and soft ear pads.
import { around, build } from '../build.mjs';
import { createChinStrap, createVents, HEAD, head, helmetTrim } from '../pilot.mjs';
import { inflate, union } from '../shapes.mjs';
import { worn } from './common.mjs';

/** Parts of the helmet of `paraglider.gltf`, without what belongs to the pilot. */
export function createJet() {
  const { face, earPads, helmet } = head;
  const scene = union(worn, earPads, helmet);
  const bounds = around(HEAD, 0.24);
  return [
    ...build(scene, helmet, bounds, 0.0075, {
      cover: inflate(face, -0.002),
      regions: [{ material: 'helmetTrim', field: helmetTrim }],
      material: 'helmet',
    }),
    ...build(scene, earPads, bounds, 0.009, { cover: union(helmet, inflate(face, -0.004)), material: 'earPads' }),
    { material: 'helmetTrim', mesh: createVents() },
    { material: 'webbing', mesh: createChinStrap() },
  ];
}
