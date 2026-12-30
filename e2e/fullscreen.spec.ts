import { control, controlBar, expect, openDemo, repeatUntil, test } from './support/app';

test('the full screen only leaves the view and the credits, until a double press', async ({ page, press }) => {
  await openDemo(page);
  await press(control(page, 'Masquer les informations du vol'));
  await press(control(page, 'Plein écran'));
  await expect(controlBar(page)).toBeHidden();
  await expect(page.locator('.flight-info')).toBeHidden();
  const hint = page.locator('.fullscreen-hint');
  await expect(hint).toHaveText('Double-cliquez ou double-touchez l’écran pour quitter');
  await expect(hint).toHaveCount(0);
  await expect(page.locator('.cesium-viewer-bottom')).toContainText('© IGN');
  await repeatUntil(
    () => page.locator('#map canvas').first().dblclick({ position: { x: 150, y: 300 } }),
    () => controlBar(page).isVisible(),
  );
});
