import type { Page } from '@playwright/test';
import { boxOf, control, expect, FLIGHT_BUTTONS, openDemo, PAGE_BUTTONS, test } from './support/app';

/** Heights of the lines that hold these buttons. */
const readLines = async (page: Page, names: readonly string[]) => {
  const boxes = await Promise.all(names.map((name) => boxOf(control(page, name))));
  return [...new Set(boxes.map((box) => Math.round(box.centerY)))];
};

test('the buttons are on two lines, under the profile on a phone and on its right on a computer', async ({
  page,
  hasTouch,
}) => {
  await openDemo(page);
  const profile = await boxOf(page.locator('.seek'));
  const [flightLines, pageLines] = [await readLines(page, FLIGHT_BUTTONS), await readLines(page, PAGE_BUTTONS)];
  expect([flightLines.length, pageLines.length]).toEqual([1, 1]);
  // The statistics and the full screen are on the second line, with the pages.
  expect(pageLines[0]!).toBeGreaterThan(flightLines[0]!);
  if (hasTouch) {
    expect(flightLines[0]!).toBeGreaterThan(profile.bottom);
    return;
  }
  for (const name of [...FLIGHT_BUTTONS, ...PAGE_BUTTONS]) {
    expect((await boxOf(control(page, name))).x).toBeGreaterThan(profile.right);
  }
  // The profile is as high as both lines.
  expect(profile.y).toBeLessThan(flightLines[0]!);
  expect(profile.bottom).toBeGreaterThan(pageLines[0]!);
});
