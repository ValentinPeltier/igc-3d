import type { Locator, Page } from '@playwright/test';
import {
  boxOf,
  choose,
  control,
  expect,
  expectOnScreen,
  expectOrder,
  openFlight,
  openSettings,
  repeatUntil,
  seek,
  test,
  waitForRest,
} from '../support/app';
import { createFingers, type Point, slide } from '../support/fingers';
import { distanceBetween, gapBetween, readCamera, waitForMap } from '../support/viewer';

const RESTART = 'Revenir au début';
const tooltip = (page: Page) => page.locator('.touch-tooltip');

async function middleOf(target: Locator): Promise<Point> {
  const { centerX, centerY } = await boxOf(target);
  return { x: centerX, y: centerY };
}

test('holding a button shows its name, and does nothing else', async ({ page }) => {
  await openFlight(page);
  await seek(page, 100);
  const time = (await page.locator('.control-time').textContent())!;
  const fingers = await createFingers(page);
  await fingers([await middleOf(control(page, RESTART))]);
  await expect(tooltip(page)).toBeVisible();
  await expect(tooltip(page)).toHaveText(RESTART);
  await expectOnScreen(page, tooltip(page));
  expect((await boxOf(tooltip(page))).bottom).toBeLessThanOrEqual((await boxOf(control(page, RESTART))).y);
  await fingers([]);
  await expect(tooltip(page)).toBeHidden();
  await expect(page.locator('.control-time')).toHaveText(time);
});

test('a button that opens a list or a page also only shows its name', async ({ page }) => {
  await openFlight(page);
  const fingers = await createFingers(page);
  for (const name of ['Caméra, Suivre le parapente', 'À propos', 'Statistiques']) {
    await fingers([await middleOf(page.getByRole('button', { name, exact: true }))]);
    await expect(tooltip(page)).toBeVisible();
    await expect(tooltip(page)).toHaveText(name);
    await expectOnScreen(page, tooltip(page));
    await fingers([]);
    await expect(tooltip(page)).toBeHidden();
  }
  await expect(page.locator('.select-list:popover-open, dialog[open]')).toHaveCount(0);
  await expect(page.locator('.stats')).toBeHidden();
});

test('the names also show over a page', async ({ page }) => {
  await openFlight(page);
  const settings = await openSettings(page);
  const fingers = await createFingers(page);
  await fingers([await middleOf(settings.getByRole('button', { name: 'Fermer' }))]);
  await expect(tooltip(page)).toBeVisible();
  await expect(tooltip(page)).toHaveText('Fermer');
  await fingers([]);
  await expect(settings).toBeVisible();
});

test('a short touch presses the button, and a finger that slides away shows nothing', async ({ page, press }) => {
  await openFlight(page);
  await seek(page, 100);
  const time = (await page.locator('.control-time').textContent())!;
  const fingers = await createFingers(page);
  const start = await middleOf(control(page, RESTART));
  await fingers([start]);
  await fingers([{ x: start.x + 30, y: start.y - 60 }]);
  // Twice the time that a name takes to show: there is no event to wait for when nothing must happen.
  await page.waitForTimeout(900);
  await expect(tooltip(page)).toBeHidden();
  await fingers([]);
  await press(control(page, RESTART));
  await expect(page.locator('.control-time')).not.toHaveText(time);
  await expect(tooltip(page)).toBeHidden();
});

test('one finger moves the free camera without turning it', async ({ page }) => {
  await openFlight(page);
  await choose(page, 'camera', 'Caméra libre');
  await waitForMap(page);
  const before = await readCamera(page);
  await slide(await createFingers(page), [{ x: 200, y: 520 }], [{ x: 260, y: 600 }]);
  const after = await readCamera(page);
  expect(Math.hypot(after.x - before.x, after.y - before.y, after.z - before.z)).toBeGreaterThan(5);
  expect(after.headingDeg).toBeCloseTo(before.headingDeg, 1);
  expect(after.rollDeg).toBeCloseTo(0, 1);
  expect(after.heightM).toBeCloseTo(before.heightM, 0);
});

test('one finger on the sky turns the view of the free camera, without moving it', async ({ page }) => {
  await openFlight(page);
  await choose(page, 'camera', 'Caméra libre');
  await waitForMap(page);
  const before = await readCamera(page);
  await slide(await createFingers(page), [{ x: 120, y: 120 }], [{ x: 260, y: 120 }]);
  const after = await readCamera(page);
  expect(gapBetween(after.headingDeg, before.headingDeg)).toBeGreaterThan(8);
  expect(distanceBetween(before, after)).toBeLessThan(1);
  expect(after.rollDeg).toBeCloseTo(0, 1);
});

test('two fingers on the paraglider zoom on it, not on the ground behind', async ({ page }) => {
  await openFlight(page);
  await choose(page, 'camera', 'Caméra libre');
  await waitForMap(page);
  const before = await readCamera(page);
  // The paraglider is in the middle of the screen.
  const together = [{ x: 175, y: 410 }, { x: 215, y: 410 }];
  const apart = [{ x: 110, y: 410 }, { x: 280, y: 410 }];
  await slide(await createFingers(page), together, apart);
  const after = await readCamera(page);
  expect(after.distanceM).toBeLessThan(before.distanceM * 0.6);
  // The camera aims at the lines, above the pilot whose place is measured: the angle grows from close.
  expect(after.offCenterDeg).toBeLessThan(15);
});

test('two fingers zoom the free camera, with a level horizon', async ({ page }) => {
  await openFlight(page);
  await choose(page, 'camera', 'Caméra libre');
  await waitForMap(page);
  const before = await readCamera(page);
  const together = [{ x: 180, y: 480 }, { x: 220, y: 480 }];
  const apart = [{ x: 110, y: 480 }, { x: 290, y: 480 }];
  await slide(await createFingers(page), together, apart);
  const after = await readCamera(page);
  expect(after.heightM).toBeLessThan(before.heightM - 20);
  expect(after.rollDeg).toBeCloseTo(0, 1);
});

test('a double tap then a slide zooms the follow view with one finger', async ({ page }) => {
  await openFlight(page);
  const measure = async () => (await readCamera(page)).distanceM;
  const before = await waitForRest(measure);
  const fingers = await createFingers(page);
  const middle = { x: 200, y: 400 };
  // Down to get closer: about half of the distance for 90 pixels.
  await repeatUntil(
    async () => {
      await fingers([middle]);
      await fingers([]);
      await slide(fingers, [middle], [{ x: 200, y: 490 }]);
    },
    async () => (await measure()) < before * 0.65,
  );
  await expect.poll(async () => (await readCamera(page)).offCenterDeg).toBeLessThan(5);
});

for (const [mode, text] of [
  ['follow view', 'Suivre le parapente'],
  ['free camera', 'Caméra libre'],
] as const) {
  test(`the same pinch covers fewer metres on the way in, and more on the way out: ${mode}`, async ({ page }) => {
    await openFlight(page);
    if (mode === 'free camera') {
      await choose(page, 'camera', text);
    }
    await waitForMap(page);
    await waitForRest(async () => (await readCamera(page)).distanceM);
    const fingers = await createFingers(page);
    const together = [{ x: 160, y: 480 }, { x: 240, y: 480 }];
    const apart = [{ x: 140, y: 480 }, { x: 260, y: 480 }];
    const pinch = async (from: readonly Point[], to: readonly Point[]) => {
      const before = await readCamera(page);
      await slide(fingers, from, to);
      return distanceBetween(before, await readCamera(page));
    };
    const measure = async (from: readonly Point[], to: readonly Point[]) => [
      await pinch(from, to),
      await pinch(from, to),
      await pinch(from, to),
    ];
    expectOrder(await measure(together, apart), 'falling');
    expectOrder(await measure(apart, together), 'rising');
  });
}

test('a fast pinch zooms as much as a slow one', async ({ page }) => {
  const measure = async () => (await readCamera(page)).distanceM;
  const pinch = async (steps: number) => {
    await openFlight(page);
    const before = await waitForRest(measure);
    const together = [{ x: 160, y: 480 }, { x: 240, y: 480 }];
    const apart = [{ x: 120, y: 480 }, { x: 280, y: 480 }];
    await slide(await createFingers(page), together, apart, steps);
    return (await waitForRest(measure)) / before;
  };
  const fast = await pinch(3);
  expect(fast).toBeLessThan(0.6);
  expect(Math.abs((await pinch(24)) / fast - 1)).toBeLessThan(0.03);
});

test('two fingers zoom the pilot view, up to its limits', async ({ page }) => {
  await openFlight(page);
  await choose(page, 'camera', 'Vue du pilote');
  const measure = async () => (await readCamera(page)).fieldOfViewDeg;
  await expect.poll(measure).toBeCloseTo(115, 1);
  const fingers = await createFingers(page);
  const together = [{ x: 190, y: 400 }, { x: 210, y: 400 }];
  const apart = [{ x: 40, y: 400 }, { x: 350, y: 400 }];
  await slide(fingers, apart, together);
  await expect.poll(measure).toBeCloseTo(135, 1);
  await slide(fingers, together, apart);
  await expect.poll(measure).toBeCloseTo(15, 1);
});
