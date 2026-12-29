import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_COLORS, DEFAULT_PREPARATION } from '../src/config';
import { SettingsStore } from '../src/settings';

function createStorage(content: string | null = null) {
  let stored = content;
  return {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  };
}

describe('SettingsStore', () => {
  it('keeps the changes on the device', () => {
    const storage = createStorage();
    new SettingsStore(storage).update({ sailColor: '#123456', pathSeconds: 0 });
    const restored = new SettingsStore(storage).get();
    expect(restored.sailColor).toBe('#123456');
    expect(restored.pathSeconds).toBe(0);
  });

  it.each(['{', 'null', '{"sailColor":"red","pathSeconds":"2","trackMode":"other","extra":1}'])(
    'ignores a damaged content: %s',
    (content) => {
      const settings = new SettingsStore(createStorage(content)).get();
      expect(settings).toEqual({ ...DEFAULT_COLORS, ...DEFAULT_PREPARATION, trackMode: 'flown' });
    },
  );

  it('only reports what changed', () => {
    const store = new SettingsStore(createStorage());
    const listener = vi.fn();
    store.onChange(listener);
    store.update({ sailColor: '#123456', trackMode: 'flown' });
    store.reset();
    store.reset();
    expect(listener.mock.calls).toEqual([[new Set(['sailColor'])], [new Set(['sailColor'])]]);
  });
});
