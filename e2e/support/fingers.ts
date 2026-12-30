import type { Page } from '@playwright/test';

export interface Point {
  x: number;
  y: number;
}

/** Puts, moves and lifts fingers: each call gives the place of all of them. An empty list lifts them all. */
export type Fingers = (points: readonly Point[]) => Promise<void>;

/**
 * Playwright only knows how to tap. Chromium receives real touches from its debugger. Firefox has nothing like
 * it: the page receives there the same events, made by hand.
 */
export async function createFingers(page: Page): Promise<Fingers> {
  return page.context().browser()!.browserType().name() === 'chromium'
    ? createRealFingers(page)
    : createImitatedFingers(page);
}

async function createRealFingers(page: Page): Promise<Fingers> {
  const session = await page.context().newCDPSession(page);
  let count = 0;
  return async (points) => {
    const type = points.length > count ? 'touchStart' : points.length < count ? 'touchEnd' : 'touchMove';
    count = points.length;
    await session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map((point, id) => ({ ...point, id })),
    });
  };
}

function createImitatedFingers(page: Page): Fingers {
  let last: readonly Point[] = [];
  let isReady = false;
  return async (points) => {
    if (!isReady) {
      isReady = true;
      await page.evaluate(acceptImitatedFingers);
    }
    await page.evaluate(
      ([before, after]) => {
        const send = (type: string, id: number, { x, y }: { x: number; y: number }) => {
          const target = document.elementFromPoint(x, y) ?? document.body;
          const options = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y };
          target.dispatchEvent(
            new PointerEvent(type, { ...options, pointerId: id + 10, pointerType: 'touch', isPrimary: id === 0 }),
          );
          // The browser adds a click when a finger leaves the element that it touched.
          if (type === 'pointerup') {
            target.dispatchEvent(new MouseEvent('click', { ...options, detail: 1 }));
          }
        };
        after.forEach((point, id) => send(before[id] ? 'pointermove' : 'pointerdown', id, point));
        before.slice(after.length).forEach((point, id) => send('pointerup', after.length + id, point));
      },
      [last, points] as const,
    );
    last = points;
  };
}

/** CesiumJS asks the browser to follow each finger, which it refuses for one that it does not know. */
function acceptImitatedFingers(): void {
  const follow = Element.prototype.setPointerCapture;
  Element.prototype.setPointerCapture = function (id) {
    if (id < 10) {
      follow.call(this, id);
    }
  };
}

/** Slides the fingers from one place to another, in several steps as a hand does, then lifts them. */
export async function slide(
  fingers: Fingers,
  from: readonly Point[],
  to: readonly Point[],
  steps = 8,
): Promise<void> {
  await fingers(from);
  for (let step = 1; step <= steps; step += 1) {
    const share = step / steps;
    await fingers(
      from.map((point, i) => ({
        x: point.x + (to[i]!.x - point.x) * share,
        y: point.y + (to[i]!.y - point.y) * share,
      })),
    );
  }
  await fingers([]);
}
