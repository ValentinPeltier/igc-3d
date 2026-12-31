import type { Page } from '@playwright/test';
import { boxOf, control, expect, expectOnScreen, LISTS, openDemo, test } from './support/app';

const OPTIONS = {
  speed: ['1×', '2×', '5×', '10×', '30×', '60×', '120×'],
  camera: ['Suivre le parapente', 'Vue du pilote', 'Caméra libre'],
  track: ['Trace parcourue', 'Trace entière', 'Trace masquée'],
} as const;
const SELECTED = { speed: '30×', camera: 'Suivre le parapente', track: 'Trace parcourue' } as const;
const NAMES = ['speed', 'camera', 'track'] as const;

/** The small arrow of the open list: its middle, and its place under the list. */
const readArrow = (page: Page) =>
  page.locator('.select-list:popover-open').evaluate((list) => {
    const style = getComputedStyle(list, '::after');
    return {
      x: list.getBoundingClientRect().left + Number.parseFloat(style.left),
      isDrawn: style.content !== 'none' && Number.parseFloat(style.width) > 0,
      bottom: Number.parseFloat(style.bottom),
    };
  });

for (const name of NAMES) {
  test(`the list of the ${name} opens above its button, points to it and changes it`, async ({ page, press }) => {
    await openDemo(page);
    // Not the one of the browser, which looks different everywhere.
    await expect(page.locator('.control-bar select')).toHaveCount(0);
    const button = control(page, LISTS[name]);
    await press(button);
    const list = page.locator('.select-list:popover-open');
    await expect(list).toBeVisible();
    await expect(list.getByRole('option')).toHaveText([...OPTIONS[name]]);
    const selected = list.getByRole('option', { selected: true });
    await expect(selected).toHaveText(SELECTED[name]);
    await expect(selected).toBeFocused();

    const place = await boxOf(button);
    expect((await boxOf(list)).bottom).toBeLessThanOrEqual(place.y);
    await expectOnScreen(page, list);
    const arrow = await readArrow(page);
    expect(arrow.isDrawn).toBe(true);
    expect(arrow.bottom).toBeLessThan(0);
    expect(Math.abs(arrow.x - place.centerX)).toBeLessThan(1);

    const last = OPTIONS[name].at(-1)!;
    await press(list.getByRole('option', { name: last, exact: true }));
    await expect(list).toHaveCount(0);
    await expect(button).toHaveAccessibleName(new RegExp(`, ${last}$`));
    await press(button);
    await expect(selected).toHaveText(last);
  });
}

test('a press elsewhere closes a list without any change', async ({ page, press }) => {
  await openDemo(page);
  await press(control(page, LISTS.camera));
  const list = page.locator('.select-list:popover-open');
  await expect(list).toBeVisible();
  await press(page.locator('.control-moment'));
  await expect(list).toHaveCount(0);
  await expect(control(page, 'Caméra, Suivre le parapente')).toBeVisible();
});

test('the lists stay on the narrowest and the lowest screens', async ({ page, press }) => {
  await openDemo(page);
  for (const [width, height] of [
    [320, 568],
    [740, 360],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const name of NAMES) {
      const button = control(page, LISTS[name]);
      await press(button);
      const list = page.locator('.select-list:popover-open');
      await expect(list.getByRole('option', { selected: true })).toBeFocused();
      await expectOnScreen(page, list);
      expect(Math.abs((await readArrow(page)).x - (await boxOf(button)).centerX)).toBeLessThan(1);
      await page.keyboard.press('Escape');
      await expect(list).toHaveCount(0);
    }
  }
});

test('the speed shows on its button, and applies to the flight', async ({ page, press }) => {
  await openDemo(page);
  const button = control(page, LISTS.speed);
  await expect(button).toHaveText('30×');
  await press(button);
  await press(page.getByRole('option', { name: '5×', exact: true }));
  await expect(button).toHaveText('5×');
  expect(await page.evaluate(() => window.testViewer.clock.multiplier)).toBe(5);
});
