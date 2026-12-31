import { describe, expect, it, vi } from 'vitest';
import { Audience, readConsent, storeConsent } from '../src/audience';
import { CONSENT_KEPT_DAYS } from '../src/config';

const DAY_MS = 24 * 60 * 60 * 1000;

function memory() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

const blocked = () => {
  throw new Error('Blocked');
};

describe('consent to the audience measurement', () => {
  it('keeps an answer for 6 months, then asks again', () => {
    const storage = memory();
    expect(readConsent(storage, 0)).toBeUndefined();
    storeConsent(storage, false, 0);
    expect(readConsent(storage, (CONSENT_KEPT_DAYS - 1) * DAY_MS)).toBe(false);
    expect(readConsent(storage, CONSENT_KEPT_DAYS * DAY_MS)).toBeUndefined();
  });

  it('ignores a value it does not understand, and a blocked storage', () => {
    for (const value of ['yes', 'null', '{"isAccepted":"true","chosenMs":0}']) {
      expect(readConsent({ getItem: () => value }, 0)).toBeUndefined();
    }
    expect(readConsent({ getItem: blocked }, 0)).toBeUndefined();
    expect(storeConsent({ setItem: blocked }, true, 0)).toBe(false);
  });

  it('loads nothing without an acceptance', () => {
    const load = vi.fn();
    const audience = new Audience(memory(), load);
    audience.choose(false);
    expect(load).not.toHaveBeenCalled();
    expect(audience.stopsAtNextLoad()).toBe(false);
  });

  it('loads once after an acceptance, also at the next visit', () => {
    const storage = memory();
    const load = vi.fn();
    const audience = new Audience(storage, load);
    audience.choose(true);
    audience.choose(true);
    expect(load).toHaveBeenCalledTimes(1);
    new Audience(storage, load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('stops at the next load after a withdrawal', () => {
    const storage = memory();
    const audience = new Audience(storage, vi.fn());
    audience.choose(true);
    audience.choose(false);
    expect(audience.stopsAtNextLoad()).toBe(true);
    const load = vi.fn();
    new Audience(storage, load);
    expect(load).not.toHaveBeenCalled();
  });
});
