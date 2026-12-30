import type { Locator } from '@playwright/test';
import { control, expect, openDemo, openSettings, seek, test } from './support/app';

const RESET_PARAGLIDER = 'Réinitialiser « Parapente »';

const colorLine = (settings: Locator, label: string) => settings.locator('details.color', { hasText: label });

test('the settings are sorted into tabs, one shown at a time', async ({ page, press }) => {
  await openDemo(page);
  const settings = await openSettings(page);
  await expect(settings.getByRole('tab')).toHaveText(['Parapente', 'Trace', 'Lieux', 'Ciel', 'Général']);
  const contents = {
    Parapente: 'Couleur de la voile',
    Trace: 'Lissage de la trace',
    Lieux: 'Sommets',
    Ciel: 'Position du soleil',
    Général: 'Langue',
  };
  for (const [tab, content] of Object.entries(contents)) {
    await press(settings.getByRole('tab', { name: tab, exact: true }));
    await expect(settings.getByRole('tabpanel')).toHaveCount(1);
    await expect(settings.getByRole('tabpanel')).toContainText(content);
  }
  // The part of the track to show moved to the control bar.
  await expect(settings).not.toContainText('Trace parcourue');
});

test('the values are kept on the device', async ({ page, press }) => {
  await openDemo(page);
  const settings = await openSettings(page, 'Parapente');
  const sail = colorLine(settings, 'Couleur de la voile');
  await press(sail.locator('summary'));
  await sail.getByLabel('Code couleur').fill('#123456');
  await sail.getByLabel('Code couleur').blur();
  await press(settings.getByRole('switch', { name: /Mouvements naturels/ }));
  await settings.getByRole('slider', { name: /Taille du parapente/ }).fill('2');
  await press(settings.getByRole('tab', { name: 'Lieux' }));
  await press(settings.getByRole('switch', { name: 'Lacs' }));

  await page.reload();
  await expect(page.locator('.welcome-example')).toBeEnabled();
  await press(page.locator('.welcome').getByRole('button', { name: 'Paramètres' }));
  await expect(sail.locator('.color-code')).toHaveValue('#123456');
  await expect(settings.getByRole('switch', { name: /Mouvements naturels/ })).not.toBeChecked();
  await expect(settings.locator('output').first()).toHaveText(/^200\s%$/);
  await press(settings.getByRole('tab', { name: 'Lieux' }));
  await expect(settings.getByRole('switch', { name: 'Lacs' })).not.toBeChecked();
  await expect(settings.getByRole('switch', { name: 'Sommets' })).toBeChecked();
});

test('the default values come back for one tab only, after a confirmation', async ({ page, press }) => {
  await openDemo(page);
  const settings = await openSettings(page, 'Trace');
  await press(settings.getByRole('switch', { name: /Corriger les sauts d’altitude/ }));
  await press(settings.getByRole('tab', { name: 'Parapente' }));
  const reset = settings.getByRole('button', { name: RESET_PARAGLIDER });
  await expect(reset).toBeDisabled();
  const natural = settings.getByRole('switch', { name: /Mouvements naturels/ });
  await press(natural);

  await press(reset);
  const question = page.getByRole('dialog', { name: RESET_PARAGLIDER });
  await expect(question).toContainText('Vos réglages de cet onglet seront perdus.');
  await press(question.getByRole('button', { name: 'Annuler' }));
  await expect(question).toHaveCount(0);
  await expect(natural).not.toBeChecked();

  await press(reset);
  await press(question.getByRole('button', { name: 'Réinitialiser', exact: true }));
  await expect(natural).toBeChecked();
  await expect(reset).toBeDisabled();
  // The other tabs keep their values.
  await press(settings.getByRole('tab', { name: 'Trace' }));
  await expect(settings.getByRole('switch', { name: /Corriger les sauts/ })).not.toBeChecked();
  await press(settings.getByRole('tab', { name: 'Général' }));
  await expect(settings.getByRole('button', { name: /Réinitialiser/ })).toHaveCount(0);
});

test('a setting without effect because of another one is off', async ({ page, press }) => {
  await openDemo(page);
  const settings = await openSettings(page, 'Trace');
  const threshold = settings.getByRole('slider', { name: /Seuil de détection des sauts/ });
  await expect(threshold).toBeEnabled();
  await press(settings.getByRole('switch', { name: /Corriger les sauts d’altitude/ }));
  await expect(threshold).toBeDisabled();
  await settings.getByRole('slider', { name: /Lissage de la trace/ }).fill('0');
  await expect(settings.getByRole('slider', { name: /Écart maximal avec le GPS/ })).toBeDisabled();
});

test('the paraglider grows from its real size up to 5000 %', async ({ page }) => {
  await openDemo(page);
  const settings = await openSettings(page, 'Parapente');
  const slider = settings.getByRole('slider', { name: /Taille du parapente/ });
  const value = settings.locator('output').first();
  await slider.press('End');
  await expect(value).toHaveText(/^5\s?000\s%$/);
  await slider.press('Home');
  await expect(value).toHaveText(/^100\s%$/);
});

test('one setting holds the roll and the pitch, and the clouds can be chosen', async ({ page, press }) => {
  await openDemo(page);
  const settings = await openSettings(page, 'Parapente');
  const natural = settings.locator('.settings-field', { hasText: 'Mouvements naturels' });
  await expect(natural).toHaveCount(1);
  await expect(natural).toContainText('roulis');
  await expect(natural).toContainText('tangage');
  await press(settings.getByRole('tab', { name: 'Ciel' }));
  const clouds = settings.getByRole('radiogroup', { name: 'Météo' });
  await expect(clouds).toContainText('Réelle');
  await press(settings.getByRole('switch', { name: 'Afficher les nuages' }));
  await expect(clouds).toHaveClass(/is-disabled/);
});

test('the sun can be placed only when it does not follow the time of the flight', async ({ page, press }) => {
  await openDemo(page);
  const settings = await openSettings(page, 'Ciel');
  const place = settings.locator('.settings-field', { hasText: 'Position du soleil' });
  await expect(place).toHaveClass(/is-disabled/);
  await press(settings.getByRole('switch', { name: /Soleil à l’heure du vol/ }));
  await expect(place).not.toHaveClass(/is-disabled/);
});

test('a change of the track keeps the moment of the flight and the view', async ({ page, press }) => {
  await openDemo(page);
  await seek(page, 600);
  const time = (await page.locator('.control-time').textContent())!;
  const settings = await openSettings(page, 'Trace');
  await settings.getByRole('slider', { name: /Lissage de la trace/ }).fill('6');
  await press(settings.getByRole('button', { name: 'Fermer' }));
  await expect(page.locator('.control-time')).toHaveText(time);
  await expect(control(page, 'Caméra, Suivre le parapente')).toBeVisible();
});
