import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_OUTFIT,
  DEFAULT_MODEL_LOOK,
  DEFAULT_PLACE_CHOICES,
  DEFAULT_PREPARATION,
  DEFAULT_SKY,
  DEFAULT_TRACK_LOOK,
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
    new SettingsStore(storage).update({ jacketColor: '#123456', pathSeconds: 0 });
    const restored = new SettingsStore(storage).get();
    expect(restored.jacketColor).toBe('#123456');
    expect(restored.pathSeconds).toBe(0);
  });

  it.each(['{', 'null', '{"jacketColor":"red","pathSeconds":"2","trackMode":"other","wingId":"gone","helmetId":3,"extra":1}'])(
    'ignores a damaged content: %s',
    (content) => {
      const settings = new SettingsStore(createStorage(content)).get();
      expect(settings).toEqual({
        ...DEFAULT_OUTFIT,
        ...DEFAULT_PREPARATION,
        ...DEFAULT_MODEL_LOOK,
        ...DEFAULT_PLACE_CHOICES,
        ...DEFAULT_SKY,
        ...DEFAULT_TRACK_LOOK,
        trackMode: 'flown',
      });
    },
  );

  it('keeps the chosen weather and position of the sun', () => {
    const storage = createStorage();
    new SettingsStore(storage).update({ weather: 'manual', usesFlightTime: false, sunSeason: 0.3 });
    const restored = new SettingsStore(storage).get();
    expect([restored.weather, restored.usesFlightTime, restored.sunSeason]).toEqual([
      'manual',
      false,
      0.3,
    ]);
  });

  it('keeps the chosen gear', () => {
    const storage = createStorage();
    new SettingsStore(storage).update({ wingId: 'ozone-zeno-2', harnessId: 'supair-delight-5' });
    const restored = new SettingsStore(storage).get();
    expect([restored.wingId, restored.harnessId]).toEqual(['ozone-zeno-2', 'supair-delight-5']);
  });

  it('resets a part of the settings only', () => {
    const store = new SettingsStore(createStorage());
    store.update({ jacketColor: '#123456', pathSeconds: 0 });
    store.reset(['jacketColor', 'helmetColor']);
    expect(store.get().jacketColor).toBe(DEFAULT_OUTFIT.jacketColor);
    expect(store.get().pathSeconds).toBe(0);
    expect([store.isChanged(['jacketColor']), store.isChanged(['pathSeconds'])]).toEqual([false, true]);
  });

  it('starts with the choices of the owner', () => {
    expect(new SettingsStore(createStorage()).get()).toMatchObject({
      trackMode: 'flown',
      leans: true,
      scalesModel: false,
      modelSize: 2000,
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

  it('drops the sizes of the paraglider that are no longer offered', () => {
    const readSize = (size: number) =>
      new SettingsStore(createStorage(`{"modelSize":${size}}`)).get().modelSize;
    expect([readSize(50), readSize(100), readSize(20000), readSize(30000)]).toEqual([2000, 100, 20000, 2000]);
  });

  it('works when the browser blocks the storage', () => {
    const block = () => {
      throw new Error('blocked');
    };
    const store = new SettingsStore({ getItem: block, setItem: block });
    store.update({ leans: false });
    expect(store.get().leans).toBe(false);
  });

  it('tells when a change cannot be kept on the device', () => {
    let isFull = true;
    const onSaveError = vi.fn();
    const setItem = () => {
      if (isFull) {
        throw new Error('full');
      }
    };
    const store = new SettingsStore({ getItem: () => null, setItem }, onSaveError);
    store.update({ leans: false });
    expect([onSaveError.mock.calls.length, store.isSaved]).toEqual([1, false]);
    isFull = false;
    store.update({ leans: true });
    expect([onSaveError.mock.calls.length, store.isSaved]).toEqual([1, true]);
  });

  it('only reports what changed', () => {
    const store = new SettingsStore(createStorage());
    const listener = vi.fn();
    store.onChange(listener);
    store.update({ jacketColor: '#123456', trackMode: 'flown' });
    store.reset(['jacketColor']);
    store.reset(['jacketColor']);
    expect(listener.mock.calls).toEqual([[new Set(['jacketColor'])], [new Set(['jacketColor'])]]);
  });
});
