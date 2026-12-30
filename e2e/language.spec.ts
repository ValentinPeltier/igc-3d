import { control, expect, openDemo, openSettings, openSite, test } from './support/app';

declare global {
  interface Window {
    isSamePage?: boolean;
  }
}

test('the language changes at once, without loading the page again, and stays', async ({ page, press }) => {
  await openDemo(page);
  await page.evaluate(() => (window.isSamePage = true));
  const settings = await openSettings(page, 'Général');
  await expect(settings.getByRole('radio', { name: 'Français' })).toBeChecked();
  await press(settings.getByText('English'));

  const translated = page.getByRole('dialog', { name: 'Settings' });
  await expect(translated.getByRole('tab')).toHaveText(['Gear', 'Track', 'Places', 'Sky', 'General', 'Transfer']);
  await press(translated.getByRole('button', { name: 'Close' }));
  await expect(control(page, 'Play')).toBeVisible();
  await expect(control(page, 'Camera, Follow the paraglider')).toBeVisible();
  await expect(page.locator('.control-date')).toHaveText('12 Jul 2026');
  await expect(page.locator('.flight-info')).toContainText('1,268');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  // The flight is still open.
  expect(await page.evaluate(() => window.isSamePage)).toBe(true);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Watch a demo flight' })).toBeEnabled();
});

for (const [locale, demo] of [
  ['fr-CA', 'Voir un vol de démo'],
  ['en-US', 'Watch a demo flight'],
  ['de-DE', 'Watch a demo flight'],
] as const) {
  test.describe(`a browser in ${locale}`, () => {
    test.use({ locale });
    test('chooses the first language', async ({ page }) => {
      await openSite(page);
      await expect(page.locator('.welcome-example')).toHaveText(demo);
    });
  });
}
