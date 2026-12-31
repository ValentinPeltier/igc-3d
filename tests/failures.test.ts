import { describe, expect, it, vi } from 'vitest';
import { STARTUP_CHECK } from '../scripts/startupFailurePlugin';
import { findLoadFailure, findStartFailure, hasWebGl } from '../src/failures';

describe('hasWebGl', () => {
  it('accepts either version of WebGL', () => {
    const canvas = (known: string) => ({ getContext: (name: string) => (name === known ? {} : null) });
    expect(hasWebGl(canvas('webgl2') as never)).toBe(true);
    expect(hasWebGl(canvas('webgl') as never)).toBe(true);
    expect(hasWebGl(canvas('none') as never)).toBe(false);
  });
});

describe('findLoadFailure and findStartFailure', () => {
  it('tells an old browser from a network error', () => {
    expect(findLoadFailure(new SyntaxError('Unexpected token'))).toBe('oldBrowser');
    expect(findLoadFailure(new TypeError('Failed to fetch dynamically imported module'))).toBe('notLoaded');
  });

  it('tells a refused 3D context from other errors', () => {
    expect(findStartFailure(new Error('The browser supports WebGL, but initialization failed.'))).toBe('noWebGl');
    expect(findStartFailure(new TypeError('x is not a function'))).toBe('crashed');
  });
});

describe('STARTUP_CHECK', () => {
  /** Runs the script of the page, and returns the texts that it adds. */
  function run(window: { siteStarted?: boolean }, language: string): string[] {
    const texts: string[] = [];
    const element = () => ({
      setAttribute: () => {},
      appendChild: () => {},
      set textContent(text: string) {
        texts.push(text);
      },
    });
    const load = vi.fn((_type: string, listener: () => void) => listener());
    new Function('addEventListener', 'window', 'localStorage', 'navigator', 'document', STARTUP_CHECK)(
      load,
      window,
      { getItem: () => null },
      { language },
      { createElement: element, body: element() },
    );
    return texts;
  }

  it('says that the page could not start, in the language of the browser', () => {
    expect(run({}, 'fr-CH')[0]).toBe('La page n’a pas pu démarrer');
    expect(run({}, 'de')[0]).toBe('The page could not start');
  });

  it('adds nothing when the site runs', () => {
    expect(run({ siteStarted: true }, 'fr')).toEqual([]);
  });

  it('is written for old browsers', () => {
    expect(STARTUP_CHECK).not.toMatch(/=>|\bconst\b|\blet\b|\?\./);
  });
});
