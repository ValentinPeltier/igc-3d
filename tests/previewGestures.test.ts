import { describe, expect, it, vi } from 'vitest';
import { listenToOrbit } from '../src/ui/previewGestures';

/** Drags the preview with a mouse, and tells what the drag asked for. */
function drag(held: { buttons: number; ctrlKey?: boolean; shiftKey?: boolean; metaKey?: boolean }): string[] {
  const element = Object.assign(new EventTarget(), { clientHeight: 100, setPointerCapture: () => {} });
  const moves = { turn: vi.fn(), pan: vi.fn(), zoom: vi.fn() };
  listenToOrbit(element as unknown as HTMLElement, moves);
  for (const [type, clientX] of [['pointerdown', 0], ['pointermove', 10]] as const) {
    element.dispatchEvent(Object.assign(new Event(type), { pointerId: 1, clientX, clientY: 0, ...held }));
  }
  return Object.entries(moves).flatMap(([name, move]) => (move.mock.calls.length ? [name] : []));
}

describe('listenToOrbit', () => {
  it('turns with a drag, and moves with Ctrl, Cmd, Shift or the button of the wheel', () => {
    expect(drag({ buttons: 1 })).toEqual(['turn']);
    expect(drag({ buttons: 1, ctrlKey: true })).toEqual(['pan']);
    expect(drag({ buttons: 1, shiftKey: true })).toEqual(['pan']);
    expect(drag({ buttons: 1, metaKey: true })).toEqual(['pan']);
    expect(drag({ buttons: 4 })).toEqual(['pan']);
  });
});
