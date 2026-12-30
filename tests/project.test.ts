import { describe, expect, it } from 'vitest';
import licence from '../LICENSE?raw';
import packageText from '../package.json?raw';
import { LICENCE, MODEL_SIZES, SHOWS_CLOUDS } from '../src/config';

const SOURCES = import.meta.glob<string>('../src/**/*.ts', { query: '?raw', import: 'default', eager: true });

/** Choices of the owner that no other test would notice. */
describe('the project', () => {
  it('is under the MIT license everywhere', () => {
    expect(licence).toMatch(/^MIT License/);
    expect((JSON.parse(packageText) as { license: string }).license).toBe('MIT');
    expect(LICENCE).toEqual({ text: 'MIT', url: 'https://opensource.org/license/mit' });
  });

  it('holds no token and uses no Cesium ion', () => {
    expect(Object.keys(SOURCES).length).toBeGreaterThan(50);
    for (const [path, source] of Object.entries(SOURCES)) {
      // The start of a JSON Web Token, as those of Cesium ion.
      expect(source, path).not.toMatch(/eyJ[\w-]{10}|defaultAccessToken|import\.meta\.env/);
    }
  });

  it('keeps the clouds off until they look right', () => {
    expect(SHOWS_CLOUDS).toBe(false);
  });

  it('never offers a paraglider under its real size', () => {
    expect([MODEL_SIZES[0], MODEL_SIZES.at(-1)]).toEqual([100, 5000]);
    expect([...MODEL_SIZES].sort((a, b) => a - b)).toEqual(MODEL_SIZES);
  });
});
