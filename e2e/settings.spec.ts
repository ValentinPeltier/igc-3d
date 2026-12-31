import type { Locator } from '@playwright/test';
import { control, expect, openDemo, openSettings, seek, test, waitForSite } from './support/app';

const RESET_GENERAL = 'Réinitialiser « Général »';

const colorLine = (settings: Locator, label: string) => settings.locator('.color', { hasText: label });

test('the settings are sorted into tabs, one shown at a time', async ({ page, press }) => {
  await openDemo(page);
  const settings = await openSettings(page);
  await expect(settings.getByRole('tab')).toHaveText(['Équipement', 'Trace', 'Lieux', 'Ciel', 'Général', 'Transfert']);
  const contents = {
    'Équipement': 'Coloris de la voile',
    Trace: 'Lissage de la trace',
    Lieux: 'Sommets',
    Ciel: 'Position du soleil',
    Général: 'Langue',
    Transfert: 'Copie des réglages',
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
  const settings = await openSettings(page, 'Équipement');
  const helmet = colorLine(settings, 'Couleur du casque');
  await press(settings.getByRole('radiogroup', { name: 'Partie à modifier' }).getByText('Casque'));
  await press(helmet.getByRole('button'));
  const popup = page.locator('.popup');
  const code = popup.getByLabel('Code couleur');
  await code.fill('#123456');
  await code.blur();
  await press(popup.getByRole('button', { name: 'Sélectionner' }));
  await press(settings.getByRole('tab', { name: 'Général' }));
  await press(settings.getByRole('switch', { name: /Mouvements naturels/ }));
  await settings.getByRole('slider', { name: /Taille du parapente/ }).fill('2');
  await press(settings.getByRole('tab', { name: 'Lieux' }));
  await press(settings.getByRole('switch', { name: 'Lacs' }));

  await page.reload();
  await waitForSite(page);
  await press(page.locator('.welcome').getByRole('button', { name: 'Paramètres' }));
  await press(settings.getByRole('radiogroup', { name: 'Partie à modifier' }).getByText('Casque'));
  await press(helmet.getByRole('button'));
  await expect(code).toHaveValue('#123456');
  await press(popup.getByRole('button', { name: 'Sélectionner' }));
  await press(settings.getByRole('tab', { name: 'Général' }));
  await expect(settings.getByRole('switch', { name: /Mouvements naturels/ })).not.toBeChecked();
  await expect(settings.getByRole('tabpanel').locator('output').first()).toHaveText('2×');
  await press(settings.getByRole('tab', { name: 'Lieux' }));
  await expect(settings.getByRole('switch', { name: 'Lacs' })).not.toBeChecked();
  await expect(settings.getByRole('switch', { name: 'Sommets' })).toBeChecked();
});

test('the gear is chosen under a 3D preview, with the colorways of its maker', async ({ page, press }) => {
  await openDemo(page);
  const settings = await openSettings(page, 'Équipement');
  await expect(settings.locator('.gear-preview canvas')).toBeVisible();
  const parts = settings.getByRole('radiogroup', { name: 'Partie à modifier' });
  const trousers = colorLine(settings, 'Couleur du pantalon');
  const wing = settings.getByRole('radio', { name: 'Ozone Zeno 2' });
  await settings.getByRole('searchbox', { name: 'Chercher une voile' }).fill('zeno2');
  await expect(settings.locator('.wing-empty')).toBeVisible();
  await press(settings.getByRole('button', { name: /Voir sans les filtres/ }));
  await press(settings.locator('.gear-choice', { hasText: 'Ozone Zeno 2' }));
  await expect(wing).toBeChecked();
  const second = settings.getByRole('radiogroup', { name: 'Coloris de la voile' }).locator('.colorway').nth(1);
  await press(second);
  await expect(second.getByRole('radio')).toBeChecked();
  await press(parts.getByText('Tenue'));
  await expect(trousers).toBeVisible();
  await press(settings.locator('.skin-tone').last());
  await expect(settings.getByRole('radio', { name: 'Teinte 8 sur 8' })).toBeChecked();
  await expect(colorLine(settings, 'Couleur du tour de cou')).toBeVisible();
  await press(settings.getByRole('switch', { name: 'Tour de cou' }));
  await expect(colorLine(settings, 'Couleur du tour de cou')).toBeHidden();
  await press(parts.getByText('Sellette'));
  await press(settings.getByText('Supair Delight 5'));
  await press(parts.getByText('Tenue'));
  await expect(trousers).toBeHidden();
  await expect(settings).toContainText('Le cocon cache les jambes et les chaussures');
  // On a phone, the preview gives its 3D context back once out of the screen. A computer keeps it.
  await press(settings.getByRole('tab', { name: 'Trace' }));
  const isPhone = page.viewportSize()!.width < 600;
  await expect(settings.locator('.gear-preview canvas')).toHaveCount(isPhone ? 0 : 1);

  await page.reload();
  await waitForSite(page);
  await press(page.locator('.welcome').getByRole('button', { name: 'Paramètres' }));
  await expect(wing).toBeChecked();
  await expect(second.getByRole('radio')).toBeChecked();
  await press(parts.getByText('Sellette'));
  await expect(settings.getByRole('radio', { name: 'Supair Delight 5' })).toBeChecked();
});

test('the default values come back for one tab only, after a confirmation', async ({ page, press }) => {
  await openDemo(page);
  const settings = await openSettings(page, 'Trace');
  await press(settings.getByRole('switch', { name: /Corriger les sauts d’altitude/ }));
  await press(settings.getByRole('tab', { name: 'Général' }));
  const reset = settings.getByRole('button', { name: RESET_GENERAL });
  await expect(reset).toBeDisabled();
  const natural = settings.getByRole('switch', { name: /Mouvements naturels/ });
  await press(natural);

  await press(reset);
  const question = page.getByRole('dialog', { name: RESET_GENERAL });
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
  await press(settings.getByRole('tab', { name: 'Équipement' }));
  await expect(settings.getByRole('button', { name: 'Réinitialiser « Équipement »' })).toBeDisabled();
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

test('the paraglider grows from its real size up to 200 times', async ({ page }) => {
  await openDemo(page);
  const settings = await openSettings(page, 'Général');
  const slider = settings.getByRole('slider', { name: /Taille du parapente/ });
  const value = settings.getByRole('tabpanel').locator('output').first();
  await slider.press('End');
  await expect(value).toHaveText('200×');
  await slider.press('Home');
  await expect(value).toHaveText('1×');
});

test('one setting holds the roll and the pitch, and the clouds can be chosen', async ({ page, press }) => {
  await openDemo(page);
  const settings = await openSettings(page, 'Général');
  const natural = settings.locator('.settings-field', { hasText: 'Mouvements naturels' });
  await expect(natural).toHaveCount(1);
  await expect(natural).toContainText('roulis');
  await expect(natural).toContainText('tangage');
  await press(settings.getByRole('tab', { name: 'Ciel' }));
  const clouds = settings.getByRole('radiogroup', { name: 'Météo' });
  await expect(clouds).toContainText('Réelle');
  // The clouds are shown or hidden from the control bar only.
  await expect(settings.getByRole('switch', { name: 'Afficher les nuages' })).toHaveCount(0);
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
