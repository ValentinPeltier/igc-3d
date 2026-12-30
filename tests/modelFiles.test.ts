import { describe, expect, it } from 'vitest';
import pilotText from '../public/models/harnesses/supair-access-3.gltf?raw';
import { podBody } from '../scripts/paraglider/harnesses/common.mjs';
import { EYES } from '../scripts/paraglider/pilot.mjs';
import { PILOT_EYES, POD_HEAD_SHIFT } from '../src/config';

describe('the files of the 3D model', () => {
  it('move the helmet and the eyes as far as the head of a pilot in a cocoon', () => {
    expect(POD_HEAD_SHIFT.forward).toBeCloseTo(podBody.headShift[0]!, 3);
    expect(POD_HEAD_SHIFT.up).toBeCloseTo(podBody.headShift[1]!, 3);
  });

  it('put the eyes of the pilot view where the pilot is drawn', () => {
    const { nodes } = JSON.parse(pilotText) as { nodes: { name: string; translation?: number[] }[] };
    const [x, y] = nodes.find(({ name }) => name === 'paraglider')!.translation!;
    expect(PILOT_EYES.forward).toBeCloseTo(EYES[0] + x!, 3);
    expect(PILOT_EYES.up).toBeCloseTo(EYES[1] + y!, 3);
  });
});
