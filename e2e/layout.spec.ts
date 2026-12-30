import {
  boxOf,
  choose,
  control,
  controlBar,
  expect,
  expectOnScreen,
  FLIGHT_BUTTONS,
  openDemo,
  PAGE_BUTTONS,
  test,
} from './support/app';

test('the control bar has the same buttons on a phone and on a computer', async ({ page }) => {
  await openDemo(page);
  const buttons = controlBar(page).locator('button:visible');
  const names = await buttons.evaluateAll((all) => all.map((button) => button.getAttribute('aria-label')));
  expect(names).toEqual([...FLIGHT_BUTTONS, ...PAGE_BUTTONS]);
  // Icons only, apart from the speed.
  expect((await buttons.allTextContents()).filter(Boolean)).toEqual(['30×']);
  for (const name of [...FLIGHT_BUTTONS, ...PAGE_BUTTONS]) {
    await expect(control(page, name)).toHaveAttribute('title', name);
    await expectOnScreen(page, control(page, name));
  }
});

test('the small date is under the time', async ({ page }) => {
  await openDemo(page);
  const [time, date] = [page.locator('.control-time'), page.locator('.control-date')];
  expect((await boxOf(date)).centerY).toBeGreaterThan((await boxOf(time)).bottom - 1);
  const sizeOf = (selector: string) =>
    page.locator(selector).evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
  expect(await sizeOf('.control-date')).toBeLessThan(await sizeOf('.control-time'));
});

test('the credits of the map always show, under the buttons', async ({ page }) => {
  await openDemo(page);
  const credits = page.locator('.cesium-viewer-bottom');
  await expect(credits).toContainText('© Mapterhorn');
  await expect(credits).toContainText('© IGN');
  const icon = await boxOf(control(page, 'À propos').locator('svg'));
  expect((await boxOf(credits)).y).toBeGreaterThanOrEqual(icon.bottom);
});

test('every button stays on the screen of a small phone, upright or not', async ({ page }) => {
  await openDemo(page);
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [740, 360],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const mode of ['Caméra libre', 'Suivre le parapente']) {
      await choose(page, 'camera', mode);
      const buttons = controlBar(page).locator('button:visible');
      await expect(buttons).toHaveCount(FLIGHT_BUTTONS.length + PAGE_BUTTONS.length);
      for (const button of await buttons.all()) {
        await expectOnScreen(page, button);
      }
    }
  }
});
