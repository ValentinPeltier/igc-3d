import type { Page } from '@playwright/test';
import { control, expect, openFlight, openSettings, seek, test } from './support/app';

const time = (page: Page) => page.locator('.control-time');
const isPlaying = (page: Page) => page.evaluate(() => window.testViewer.clock.shouldAnimate);

test('the flight plays, pauses, starts again and stops at its end', async ({ page, press }) => {
  await openFlight(page);
  const start = (await time(page).textContent())!;
  await press(control(page, 'Lire'));
  await expect(time(page)).not.toHaveText(start);
  await press(control(page, 'Pause'));
  await expect(control(page, 'Lire')).toBeVisible();
  await press(control(page, 'Revenir au début'));
  await expect(time(page)).toHaveText(start);

  await seek(page, 200);
  await press(control(page, 'Lire'));
  await expect(control(page, 'Pause')).toBeVisible();
  await expect(control(page, 'Lire')).toBeVisible();
  const end = (await time(page).textContent())!;
  // From the end, it starts from the beginning.
  await press(control(page, 'Lire'));
  await expect.poll(async () => (await time(page).textContent())! < end).toBe(true);
});

test('the space bar plays and pauses, except in a page', async ({ page }) => {
  await openFlight(page);
  await page.keyboard.press('Space');
  await expect(control(page, 'Pause')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(control(page, 'Lire')).toBeVisible();
  const settings = await openSettings(page);
  await settings.locator('.page-title').click();
  await page.keyboard.press('Space');
  await expect(settings).toBeVisible();
  expect(await isPlaying(page)).toBe(false);
});

test('a page that covers the map of a phone stops the flight, not a window of a computer', async ({
  page,
  press,
  hasTouch,
}) => {
  await openFlight(page);
  await press(control(page, 'Lire'));
  const settings = await openSettings(page);
  const isDrawing = () => page.evaluate(() => window.testViewer.useDefaultRenderLoop);
  await expect.poll(isDrawing).toBe(!hasTouch);
  await press(settings.getByRole('button', { name: 'Fermer' }));
  await expect.poll(isDrawing).toBe(true);
});
