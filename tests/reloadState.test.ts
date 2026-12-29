import { describe, expect, it } from 'vitest';
import { keepForReload, takeReloadState } from '../src/reloadState';

function createStorage(maxLength = Infinity) {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    removeItem: (key: string) => void items.delete(key),
    setItem: (key: string, value: string) => {
      if (value.length > maxLength) {
        throw new Error('Full');
      }
      items.set(key, value);
    },
  };
}

const STATE = {
  flight: { igc: 'B1234'.repeat(100), isExample: false, offsetM: 5, elapsedSeconds: 60 },
  showsSettings: true,
};

describe('reload state', () => {
  it('is given back once', () => {
    const storage = createStorage();
    keepForReload(storage, STATE);
    expect(takeReloadState(storage)).toEqual(STATE);
    expect(takeReloadState(storage)).toBeNull();
  });

  it('leaves out a flight that is too long', () => {
    const storage = createStorage(100);
    keepForReload(storage, STATE);
    expect(takeReloadState(storage)).toEqual({ flight: null, showsSettings: true });
  });
});
