import { describe, expect, it } from 'vitest';
import { readVideoChoices, storeVideoChoices } from '../src/video/videoChoices';

const storing = (value: string | null) => ({ getItem: () => value });

describe('video choices', () => {
  it('shows everything at first, and when the stored value is damaged', () => {
    const all = { statistics: true, profile: true, time: true };
    expect(readVideoChoices(storing(null))).toEqual(all);
    expect(readVideoChoices(storing('{'))).toEqual(all);
  });

  it('keeps the previous choices', () => {
    let stored = '';
    const choices = { statistics: false, profile: true, time: false };
    storeVideoChoices({ setItem: (_key, value) => (stored = value) }, choices);
    expect(readVideoChoices(storing(stored))).toEqual(choices);
  });
});
