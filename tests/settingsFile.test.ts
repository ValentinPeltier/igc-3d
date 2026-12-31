import { describe, expect, it } from 'vitest';
import { SettingsStore } from '../src/settings';
import { readSettingsFile, writeSettingsFile } from '../src/settingsFile';

const createStore = () => new SettingsStore({ getItem: () => null, setItem: () => undefined });

describe('settings file', () => {
  it('carries the settings and the language to another device', () => {
    const source = createStore();
    source.update({ jacketColor: '#123456', trackMode: 'full', pathSeconds: 0 });
    const shared = readSettingsFile(writeSettingsFile(source.get(), 'en'))!;
    const target = createStore();
    target.update({ leans: false });
    target.replace(shared.settings);
    expect(target.get()).toEqual(source.get());
    expect(shared.language).toBe('en');
  });

  it('drops the values that the site does not know', () => {
    const content = '{"app":"igc-3d","language":"de","settings":{"jacketColor":"red","leans":false}}';
    expect(readSettingsFile(content)).toEqual({ settings: { leans: false }, language: undefined });
  });

  it.each([
    ['modelSize', 99],
    ['modelSize', 20001],
    ['pathSeconds', 9],
    ['pathMaxShiftM', 0],
    ['spikeMinSpeedChange', 21],
    ['cloudCover', 101],
    ['sunPosition', 1.1],
    ['sunSeason', -0.1],
    ['wingColorway', 'gone'],
    ['harnessColorway', 'gone'],
  ])('drops a value out of what the site offers: %s %s', (key, value) => {
    const content = JSON.stringify({ app: 'igc-3d', settings: { [key]: value, leans: false } });
    expect(readSettingsFile(content)!.settings).toEqual({ leans: false });
  });

  it.each(['', '{', 'null', '[]', '{"settings":{}}', '{"app":"igc-3d"}', '{"app":"other","settings":{}}', '{"app":"igc-3d","settings":{}}'])(
    'refuses another file: %s',
    (content) => {
      expect(readSettingsFile(content)).toBeNull();
    },
  );
});
