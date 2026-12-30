import type { Page } from '@playwright/test';
import { boxOf, choose, control, expect, openFlight, repeatUntil, seek, test, waitForRest } from '../support/app';
import { distanceBetween, gapBetween, readCamera, waitForMap } from '../support/viewer';

/** Height of the ground in the tests. */
const GROUND_M = 467;

async function drag(page: Page, movedX: number, movedY: number): Promise<void> {
  await page.mouse.move(640, 400);
  await page.mouse.down();
  await page.mouse.move(640 + movedX, 400 + movedY, { steps: 10 });
  await page.mouse.up();
}

test('a drag turns the camera around the paraglider, and never tilts the horizon', async ({ page }) => {
  await openFlight(page);
  await seek(page, 120);
  const distance = await waitForRest(async () => (await readCamera(page)).distanceM);
  const { headingDeg } = await readCamera(page);
  await drag(page, 200, 0);
  await expect.poll(async () => gapBetween((await readCamera(page)).headingDeg, headingDeg)).toBeGreaterThan(10);
  await page.keyboard.down('Shift');
  await drag(page, 200, 60);
  await page.keyboard.up('Shift');
  await waitForRest(async () => (await readCamera(page)).headingDeg);
  const after = await readCamera(page);
  expect(after.rollDeg).toBeCloseTo(0, 1);
  expect(Math.abs(after.distanceM / distance - 1)).toBeLessThan(0.02);
});

test('Ctrl, Cmd, Shift and the button of the wheel move the free camera, without turning it', async ({ page }) => {
  await openFlight(page);
  await choose(page, 'camera', 'Caméra libre');
  await waitForMap(page);
  for (const [button, key] of [
    ['left', 'Control'],
    ['left', 'Shift'],
    ['left', 'Meta'],
    ['middle', null],
    ['middle', 'Control'],
  ] as const) {
    await waitForRest(async () => (await readCamera(page)).x);
    const before = await readCamera(page);
    if (key) {
      await page.keyboard.down(key);
    }
    await page.mouse.move(640, 400);
    await page.mouse.down({ button });
    await page.mouse.move(800, 480, { steps: 10 });
    await page.mouse.up({ button });
    if (key) {
      await page.keyboard.up(key);
    }
    await expect.poll(async () => distanceBetween(before, await readCamera(page))).toBeGreaterThan(10);
    await waitForRest(async () => (await readCamera(page)).x);
    // Moving over the globe changes the heading by a hair; turning changes it by tens of degrees.
    expect(gapBetween((await readCamera(page)).headingDeg, before.headingDeg)).toBeLessThan(2);
  }
});

test('the camera stays above the ground', async ({ page }) => {
  await openFlight(page);
  await waitForMap(page);
  for (const mode of ['Suivre le parapente', 'Caméra libre']) {
    if (mode !== 'Suivre le parapente') {
      await choose(page, 'camera', mode);
    }
    // Up on the screen: the camera goes down.
    await drag(page, 0, -330);
    await drag(page, 0, -330);
    const height = await waitForRest(async () => (await readCamera(page)).heightM);
    expect(height).toBeGreaterThan(GROUND_M + 1);
  }
});

test('the wheel zooms in the altitude profile, and a double click shows the whole flight', async ({ page }) => {
  await openFlight(page);
  const slider = page.locator('.seek-slider');
  const readSpan = async () => Number(await slider.getAttribute('max')) - Number(await slider.getAttribute('min'));
  const whole = await readSpan();
  await expect(page.locator('.seek-overview')).toBeHidden();
  const { centerX, centerY } = await boxOf(page.locator('.seek'));
  await page.mouse.move(centerX, centerY);
  await page.mouse.wheel(0, -300);
  await expect.poll(readSpan).toBeLessThan(whole * 0.8);
  await expect(page.locator('.seek-overview')).toBeVisible();
  await repeatUntil(
    () => page.mouse.dblclick(centerX, centerY),
    async () => (await readSpan()) === whole,
  );
});

test('a mouse held on a button presses it, without the name made for the fingers', async ({ page }) => {
  await openFlight(page);
  const { centerX, centerY } = await boxOf(control(page, 'À propos'));
  await page.mouse.move(centerX, centerY);
  await page.mouse.down();
  // Longer than a finger needs to show the name: there is no event to wait for when nothing must happen.
  await page.waitForTimeout(700);
  await expect(page.locator('.touch-tooltip')).toBeHidden();
  await page.mouse.up();
  await expect(page.getByRole('dialog', { name: 'À propos' })).toBeVisible();
});
