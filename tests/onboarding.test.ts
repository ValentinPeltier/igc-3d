import { describe, expect, it } from 'vitest';
import { isOnboardingDone, markOnboardingDone } from '../src/ui/onboarding';

const blocked = () => {
  throw new Error('Blocked');
};

describe('introduction of the first visit', () => {
  it('is done once marked', () => {
    let stored: string | null = null;
    const storage = { getItem: () => stored, setItem: (_: string, value: string) => (stored = value) };
    expect(isOnboardingDone(storage)).toBe(false);
    markOnboardingDone(storage);
    expect(isOnboardingDone(storage)).toBe(true);
  });

  it('shows again when the browser blocks the storage', () => {
    expect(() => markOnboardingDone({ setItem: blocked })).not.toThrow();
    expect(isOnboardingDone({ getItem: blocked })).toBe(false);
  });
});
