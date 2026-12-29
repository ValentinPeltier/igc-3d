import { describe, expect, it } from 'vitest';
import { paintModel } from '../src/map/paragliderModel';
import modelText from '../public/models/paraglider.gltf?raw';

const COLORS = {
  sailColor: '#ffffff',
  harnessColor: '#000000',
  helmetColor: '#808080',
  clothesColor: '#ffffff',
};

describe('paintModel', () => {
  const painted = paintModel(JSON.parse(modelText), COLORS);
  const find = (name: string) => painted.materials.find((material) => material.name === name)!;

  it('changes the colors chosen by the user', () => {
    expect(find('sailMaterial').pbrMetallicRoughness.baseColorFactor).toEqual([1, 1, 1, 1]);
    expect(find('sailMaterial').emissiveFactor).toEqual([0.25, 0.25, 0.25]);
    expect(find('harnessMaterial').pbrMetallicRoughness.baseColorFactor).toEqual([0, 0, 0, 1]);
    expect(find('helmetMaterial').pbrMetallicRoughness.baseColorFactor[0]).toBeCloseTo(0.216, 2);
  });

  it('keeps the model light', () => {
    const { meshes, accessors } = JSON.parse(modelText);
    const primitives = meshes.flatMap((mesh: { primitives: { indices: number }[] }) => mesh.primitives);
    const indices = primitives.reduce(
      (sum: number, { indices }: { indices: number }) => sum + accessors[indices].count,
      0,
    );
    expect(primitives.length).toBeLessThanOrEqual(9);
    expect(indices / 3).toBeLessThan(25_000);
  });

  it('keeps the other colors', () => {
    const original = JSON.parse(modelText).materials;
    expect(find('matteMaterial')).toEqual(
      original.find((material: { name: string }) => material.name === 'matteMaterial'),
    );
  });
});
