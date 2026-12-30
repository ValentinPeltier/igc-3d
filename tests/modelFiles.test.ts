import { describe, expect, it } from 'vitest';
import pilotText from '../public/models/harnesses/supair-access-3.gltf?raw';
import { EYES } from '../scripts/paraglider/pilot.mjs';
import { PILOT_EYES } from '../src/config';

describe('the files of the 3D model', () => {
  it('put the eyes of the pilot view where the pilot is drawn', () => {
    const { nodes } = JSON.parse(pilotText) as { nodes: { name: string; translation?: number[] }[] };
    const [x, y] = nodes.find(({ name }) => name === 'paraglider')!.translation!;
    expect(PILOT_EYES.forward).toBeCloseTo(EYES[0] + x!, 3);
    expect(PILOT_EYES.up).toBeCloseTo(EYES[1] + y!, 3);
  });
});
