import { afterEach, describe, expect, it, vi } from 'vitest';
import { placeNear } from '../src/ui/placement';

const SCREEN = { width: 400, height: 800 };

/** Places an element near a button, and returns where it lands on the screen. */
function place(size: { width: number; height: number }, button: { left: number; top: number }) {
  vi.stubGlobal('window', { innerHeight: SCREEN.height });
  vi.stubGlobal('document', { documentElement: { clientWidth: SCREEN.width } });
  const style: Record<string, string> = {};
  const element = {
    offsetWidth: size.width,
    offsetHeight: size.height,
    style: Object.assign(style, { setProperty: (name: string, value: string) => (style[name] = value) }),
  };
  const bounds = { ...button, width: 40, bottom: button.top + 40 };
  placeNear(
    element as unknown as HTMLElement,
    { getBoundingClientRect: () => bounds } as unknown as HTMLElement,
  );
  const left = Number.parseFloat(style.left!);
  return { left, arrowX: left + Number.parseFloat(style['--button-x']!), top: style.top, bottom: style.bottom };
}

afterEach(() => vi.unstubAllGlobals());

describe('placeNear', () => {
  it('centers the element above the button', () => {
    expect(place({ width: 100, height: 50 }, { left: 180, top: 700 })).toEqual({
      left: 150,
      arrowX: 200,
      top: 'auto',
      bottom: '108px',
    });
  });

  it.each([
    ['left', 10, 8, 30],
    ['right', 350, 192, 370],
  ])('stays inside the %s edge, and still points to the button', (_side, left, expectedLeft, arrowX) => {
    expect(place({ width: 200, height: 50 }, { left, top: 700 })).toMatchObject({ left: expectedLeft, arrowX });
  });

  it('goes under the button when there is no room above', () => {
    expect(place({ width: 100, height: 50 }, { left: 180, top: 20 })).toMatchObject({
      top: '68px',
      bottom: 'auto',
    });
  });
});
