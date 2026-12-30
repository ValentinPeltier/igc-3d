import { control, expect, LISTS, openFlight, test } from '../support/app';

test('the keyboard opens a list, moves in it, chooses and closes it', async ({ page }) => {
  await openFlight(page);
  const button = control(page, LISTS.camera);
  const list = page.locator('.select-list:popover-open');
  const option = (name: string) => page.getByRole('option', { name, exact: true });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(option('Suivre le parapente')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(option('Vue du pilote')).toBeFocused();
  await page.keyboard.press('End');
  await expect(option('Caméra libre')).toBeFocused();
  // It stops at the ends.
  await page.keyboard.press('ArrowDown');
  await expect(option('Caméra libre')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(option('Suivre le parapente')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(option('Suivre le parapente')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(list).toHaveCount(0);
  await expect(button).toHaveAccessibleName('Caméra, Vue du pilote');
  await expect(button).toBeFocused();

  await page.keyboard.press('Space');
  await expect(option('Vue du pilote')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await expect(list).toHaveCount(0);
  await expect(button).toHaveAccessibleName('Caméra, Vue du pilote');
});

test('the space bar chooses in a list, without starting the flight', async ({ page }) => {
  await openFlight(page);
  const button = control(page, LISTS.speed);
  await button.focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('option', { name: '30×', exact: true })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  await expect(button).toHaveText('60×');
  await expect(control(page, 'Lire')).toBeVisible();
});

test('the space bar also chooses in a list opened with the mouse', async ({ page }) => {
  await openFlight(page);
  const button = control(page, LISTS.speed);
  await button.click();
  await expect(page.getByRole('option', { name: '30×', exact: true })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.locator('.select-list:popover-open')).toHaveCount(0);
  await expect(control(page, 'Lire')).toBeVisible();
});

test('the space bar presses the button reached with the keyboard, else it plays the flight', async ({ page }) => {
  await openFlight(page);
  await control(page, 'Revenir au début').focus();
  await page.keyboard.press('Tab');
  await expect(control(page, 'Lire')).toBeFocused();
  // Once only: the button and the shortcut would cancel each other.
  await page.keyboard.press('Space');
  await expect(control(page, 'Pause')).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.keyboard.press('Space');
  await expect(control(page, 'Lire')).toBeVisible();
});

test('the arrows change the tab of the settings', async ({ page }) => {
  await openFlight(page);
  await control(page, 'Paramètres').focus();
  await page.keyboard.press('Enter');
  const settings = page.getByRole('dialog', { name: 'Paramètres' });
  await settings.getByRole('tab', { name: 'Équipement' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(settings.getByRole('tab', { selected: true })).toHaveText('Transfert');
  await page.keyboard.press('ArrowRight');
  await expect(settings.getByRole('tab', { selected: true })).toHaveText('Équipement');
});
