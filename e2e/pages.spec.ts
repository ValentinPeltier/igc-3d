import { boxOf, control, expect, expectOnScreen, openDemo, openSettings, test } from './support/app';

test('the pages are windows on a computer, and take the whole screen of a phone', async ({
  page,
  press,
  hasTouch,
}) => {
  await openDemo(page);
  const { width, height } = page.viewportSize()!;
  for (const name of ['Paramètres', 'À propos']) {
    await press(control(page, name));
    const dialog = page.getByRole('dialog', { name });
    const box = await boxOf(dialog);
    if (hasTouch) {
      expect([box.x, box.y, box.width, box.height]).toEqual([0, 0, width, height]);
    } else {
      expect(box.width).toBeLessThan(width * 0.7);
      expect(box.height).toBeLessThan(height);
      expect(Math.abs(box.centerX - width / 2)).toBeLessThan(1);
      expect(Math.abs(box.centerY - height / 2)).toBeLessThan(1);
    }
    await press(dialog.getByRole('button', { name: 'Fermer' }));
    await expect(dialog).toBeHidden();
  }
});

test('a question opens in a small window on every screen', async ({ page, press }) => {
  await openDemo(page);
  const settings = await openSettings(page, 'Lieux');
  await press(settings.getByRole('switch', { name: 'Lacs' }));
  await press(settings.getByRole('button', { name: 'Réinitialiser « Lieux »' }));
  const question = page.getByRole('dialog', { name: 'Réinitialiser « Lieux »' });
  await expectOnScreen(page, question);
  const { width, height } = page.viewportSize()!;
  const box = await boxOf(question);
  expect(box.width).toBeLessThan(width);
  expect(box.height).toBeLessThan(height / 2);
});

test('the escape key closes a page', async ({ page }) => {
  await openDemo(page);
  const settings = await openSettings(page);
  await page.keyboard.press('Escape');
  await expect(settings).toBeHidden();
});

test('a click beside a window closes it', async ({ page }) => {
  await openDemo(page);
  const settings = await openSettings(page);
  // A phone has nothing beside its pages, which take the whole screen.
  test.skip(page.viewportSize()!.width < 600);
  await page.mouse.click(5, 5);
  await expect(settings).toBeHidden();
});

