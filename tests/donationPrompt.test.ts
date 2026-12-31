import { describe, expect, it } from 'vitest';
import { DONATION_PROMPT_LOADS } from '../src/config';
import { countFlightLoad, markDonationPromptShown } from '../src/donation/donationPrompt';

function createStorage() {
  let stored: string | null = null;
  return { getItem: () => stored, setItem: (_key: string, value: string) => void (stored = value) };
}

describe('donation prompt', () => {
  it('is due from the tenth flight until it is shown, then never again', () => {
    const storage = createStorage();
    for (let load = 1; load < DONATION_PROMPT_LOADS; load += 1) {
      expect(countFlightLoad(storage)).toBe(false);
    }
    expect(countFlightLoad(storage)).toBe(true);
    expect(countFlightLoad(storage)).toBe(true);
    markDonationPromptShown(storage);
    expect(countFlightLoad(storage)).toBe(false);
  });

  it('never shows when the storage is blocked', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    expect(countFlightLoad({ getItem: blocked, setItem: blocked })).toBe(false);
    expect(() => markDonationPromptShown({ setItem: blocked })).not.toThrow();
  });
});
