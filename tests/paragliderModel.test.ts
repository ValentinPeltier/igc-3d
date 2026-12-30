import { describe, expect, it } from 'vitest';
import { DEFAULT_OUTFIT } from '../src/config';
import { HARNESSES } from '../src/gear/harnesses';
import { HELMETS } from '../src/gear/helmets';
import {
  findColorway,
  findHiddenMaterials,
  findMaterialColors,
  findModelPaths,
  findWing,
  type Outfit,
} from '../src/gear/outfit';
import { WING_MODELS } from '../src/gear/wings';
import { type Gltf, hideMaterials, mergeModels, paintModel } from '../src/map/paragliderModel';

const files = import.meta.glob<string>('../public/models/**/*.gltf', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const read = (outfit: Outfit, isFar = false) =>
  findModelPaths(outfit, isFar).map((path) => JSON.parse(files[`../public/${path}`]!) as Gltf);

/** Every wing, harness and helmet, each one at least once. */
const OUTFITS: Outfit[] = WING_MODELS.map((wing, index) => ({
  ...DEFAULT_OUTFIT,
  wingId: wing.id,
  harnessId: HARNESSES[index % HARNESSES.length]!.id,
  helmetId: HELMETS[index % HELMETS.length]!,
}));

/** Names of the materials of each part of each mesh drawn. */
const drawn = (model: Gltf) =>
  model.nodes[0]!.children!.map((index) => {
    const { name, mesh } = model.nodes[index]!;
    return [name, model.meshes[mesh!]!.primitives.map(({ material }) => model.materials[material]!.name)];
  });

describe('mergeModels', () => {
  it.each(OUTFITS)('draws all the parts of $wingId with $harnessId', (outfit) => {
    for (const isFar of [false, true]) {
      const parts = read(outfit, isFar);
      const model = mergeModels(parts);
      expect(drawn(model)).toEqual(parts.flatMap(drawn));
      // Each index still leads to something.
      for (const { primitives } of model.meshes) {
        for (const { attributes, indices } of primitives) {
          for (const index of [...Object.values(attributes), indices!]) {
            const view = model.bufferViews[model.accessors[index]!.bufferView]!;
            expect(model.buffers[view.buffer]).toBeDefined();
          }
        }
      }
    }
  });

  it('has the head and the helmet apart, for the pilot view to hide them', () => {
    const names = drawn(mergeModels(read(DEFAULT_OUTFIT))).map(([name]) => name);
    expect(names).toEqual(expect.arrayContaining(['head', 'helmet']));
  });
});

describe('paintModel', () => {
  const merged = mergeModels(read(DEFAULT_OUTFIT));
  const painted = paintModel(merged, findMaterialColors({ ...DEFAULT_OUTFIT, jacketColor: '#ffffff' }));
  const find = (model: Gltf, name: string) => model.materials.find((material) => material.name === name)!;

  it('changes the colors chosen by the user', () => {
    expect(find(painted, 'jacketMaterial').pbrMetallicRoughness.baseColorFactor).toEqual([1, 1, 1, 1]);
  });

  it('paints each part of the colorway of the wing', () => {
    const wing = findWing(DEFAULT_OUTFIT.wingId);
    for (const part of Object.keys(findColorway(wing, DEFAULT_OUTFIT.wingColorway).colors)) {
      expect(find(merged, `${part}Material`)).toBeDefined();
    }
  });

  it('keeps the other colors', () => {
    expect(find(painted, 'matteMaterial')).toEqual(find(merged, 'matteMaterial'));
  });
});

describe('a harness without speed bar', () => {
  const outfit = { ...DEFAULT_OUTFIT, harnessId: 'neo-string-3' };
  const materialsShown = (worn: Outfit) =>
    drawn(hideMaterials(mergeModels(read(worn)), findHiddenMaterials(worn))).flatMap(([, materials]) => materials);

  it('hides the speed system of the risers', () => {
    expect(materialsShown(DEFAULT_OUTFIT)).toContain('speedMaterial');
    expect(materialsShown(outfit)).not.toContain('speedMaterial');
  });
});

describe('the clothes of the pilot', () => {
  const bare = { ...DEFAULT_OUTFIT, hasGloves: false, hasShortSleeves: true, hasShorts: true };

  it('hides the long sleeves and legs by default, and shows no bare limb', () => {
    expect(findHiddenMaterials(DEFAULT_OUTFIT)).toEqual(['bareStrapMaterial', 'sleeveCapMaterial', 'bareArmMaterial', 'bareWristMaterial', 'shortsCapMaterial', 'bareLegMaterial']);
  });

  it('gives way to the skin without gloves, with short sleeves and shorts', () => {
    expect(findHiddenMaterials(bare)).toEqual(['bareStrapMaterial', 'glovesCuffMaterial', 'jacketSleeveMaterial', 'trousersShinMaterial']);
    expect(findMaterialColors(bare).glovesMaterial).toBe(bare.skinColor);
  });

  it('shows bare wrists between long sleeves and bare hands', () => {
    expect(findHiddenMaterials({ ...DEFAULT_OUTFIT, hasGloves: false })).not.toContain('bareWristMaterial');
  });
});
