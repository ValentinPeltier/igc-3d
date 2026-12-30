import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_COLORS,
  DEFAULT_MODEL_LOOK,
  DEFAULT_PLACE_CHOICES,
  DEFAULT_PREPARATION,
  DEFAULT_SKY,
} from '../src/config';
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
      expect(settings).toEqual({
        ...DEFAULT_COLORS,
        ...DEFAULT_PREPARATION,
        ...DEFAULT_MODEL_LOOK,
        ...DEFAULT_PLACE_CHOICES,
        ...DEFAULT_SKY,
        trackMode: 'flown',
      });
    },
  );

  it('keeps the chosen weather and position of the sun', () => {
    const storage = createStorage();
    new SettingsStore(storage).update({ weather: 'overcast', usesFlightTime: false, sunSeason: 0.3 });
    const restored = new SettingsStore(storage).get();
    expect([restored.weather, restored.usesFlightTime, restored.sunSeason]).toEqual([
      'overcast',
      false,
      0.3,
    ]);
  });

  it('resets a part of the settings only', () => {
    const store = new SettingsStore(createStorage());
    store.update({ sailColor: '#123456', pathSeconds: 0 });
    store.reset(['sailColor', 'helmetColor']);
    expect(store.get().sailColor).toBe(DEFAULT_COLORS.sailColor);
    expect(store.get().pathSeconds).toBe(0);
    expect([store.isChanged(['sailColor']), store.isChanged(['pathSeconds'])]).toEqual([false, true]);
  });

  it('starts with the choices of the owner', () => {
    expect(new SettingsStore(createStorage()).get()).toMatchObject({
      trackMode: 'flown',
      leans: true,
      modelSize: 100,
      startsAtTakeoff: true,
      stopsAtLanding: true,
      fixesSpikes: true,
      usesFlightTime: true,
    });
  });

  it.each(['flown', 'full', 'hidden'] as const)('keeps the chosen part of the track: %s', (trackMode) => {
    const storage = createStorage('{"trackMode":"full"}');
    new SettingsStore(storage).update({ trackMode });
    expect(new SettingsStore(storage).get().trackMode).toBe(trackMode);
  });

  it('drops a paraglider smaller than its real size, which was offered before', () => {
    const readSize = (size: number) =>
      new SettingsStore(createStorage(`{"modelSize":${size}}`)).get().modelSize;
    expect([readSize(50), readSize(99), readSize(100), readSize(5000)]).toEqual([100, 100, 100, 5000]);
  });

  it('works when the browser blocks the storage', () => {
    const block = () => {
      throw new Error('blocked');
    };
    const store = new SettingsStore({ getItem: block, setItem: block });
    store.update({ leans: false });
    expect(store.get().leans).toBe(false);
  });

  it('only reports what changed', () => {
    const store = new SettingsStore(createStorage());
    const listener = vi.fn();
    store.onChange(listener);
    store.update({ sailColor: '#123456', trackMode: 'flown' });
    store.reset(['sailColor']);
    store.reset(['sailColor']);
    expect(listener.mock.calls).toEqual([[new Set(['sailColor'])], [new Set(['sailColor'])]]);
  });
});
