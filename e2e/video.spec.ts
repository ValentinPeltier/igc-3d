import type { Page } from '@playwright/test';
import { control, expect, openFlight, test } from './support/app';

declare global {
  interface Window {
    lastFile?: Blob;
  }
}

const RECORD = 'Enregistrer une vidéo';
const CHOICES = ['Statistiques', 'Profil d’altitude', 'Heure'];

const question = (page: Page) => page.getByRole('dialog', { name: RECORD });
const tutorial = (page: Page) => page.getByRole('dialog', { name: 'Avant d’enregistrer' });

/** As a user who asked not to see the explanation of the video again. */
const hideTutorial = (page: Page) => page.addInitScript(() => localStorage.setItem('videoTutorial', 'hidden'));

test('the first video is explained, until the user asks not to see it again', async ({ page, press }) => {
  await openFlight(page);
  const askAgain = async () => {
    await press(question(page).getByRole('button', { name: 'Annuler' }));
    await press(control(page, RECORD));
  };
  await press(control(page, RECORD));
  await press(tutorial(page).getByRole('button', { name: 'Fermer' }));
  await askAgain();
  await press(tutorial(page).getByRole('button', { name: 'Ne plus afficher' }));
  await askAgain();
  await expect(question(page)).toBeVisible();
  await expect(tutorial(page)).toHaveCount(0);
});

test('the video first asks what to show, with a preview, and can be cancelled', async ({ page, press }) => {
  await hideTutorial(page);
  await openFlight(page);
  await press(control(page, RECORD));
  await expect(question(page).getByRole('img', { name: 'Aperçu de la vidéo' })).toBeVisible();
  for (const name of CHOICES) {
    await expect(question(page).getByRole('switch', { name })).toBeChecked();
  }
  await expect(question(page).getByText('cliquez sur le carré rouge')).toBeVisible();
  await press(question(page).getByRole('button', { name: 'Annuler' }));
  await expect(question(page)).toHaveCount(0);
  await expect(control(page, RECORD)).toBeVisible();
});

test('the map takes the format of the video, until the video is cancelled', async ({ page, press }) => {
  await hideTutorial(page);
  await openFlight(page);
  const screen = page.viewportSize()!;
  const map = page.locator('#map');
  const ratio = async () => {
    const box = (await map.boundingBox())!;
    return box.width / box.height;
  };
  await press(control(page, RECORD));
  await press(question(page).getByText('9:16', { exact: true }));
  await expect.poll(ratio).toBeCloseTo(9 / 16, 1);
  await press(question(page).getByText('16:9', { exact: true }));
  await expect.poll(ratio).toBeCloseTo(16 / 9, 1);
  await press(question(page).getByRole('button', { name: 'Annuler' }));
  await expect.poll(ratio).toBeCloseTo(screen.width / screen.height, 1);
});

test('the video is an MP4 file, and the choices are kept for the next one', async ({ page, press }) => {
  await hideTutorial(page);
  await page.addInitScript(() => {
    const create = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (file: Blob | MediaSource) => {
      if (file instanceof Blob) {
        window.lastFile = file;
      }
      return create(file);
    };
  });
  await openFlight(page);
  const start = (await page.locator('.control-time').textContent())!;
  await press(control(page, RECORD));
  await press(question(page).getByRole('switch', { name: 'Heure' }));
  await press(question(page).getByRole('button', { name: 'Démarrer' }));
  const stop = control(page, 'Arrêter la vidéo');
  await expect(stop).toBeVisible();
  await press(control(page, 'Lire'));
  await expect(page.locator('.control-time')).not.toHaveText(start);
  const download = page.waitForEvent('download');
  await press(stop);
  expect((await download).suggestedFilename()).toMatch(/^igc-3d-.*\.mp4$/);
  // The mark of the format, at the start of the file.
  const mark = await page.evaluate(() => window.lastFile!.slice(4, 8).text());
  expect(mark).toBe('ftyp');

  const saved = page.getByRole('dialog', { name: 'Vidéo enregistrée' });
  await press(saved.getByRole('button', { name: 'Fermer' }));
  await expect(saved).toHaveCount(0);
  await press(control(page, RECORD));
  await expect(question(page).getByRole('switch', { name: 'Heure' })).not.toBeChecked();
  await expect(question(page).getByRole('switch', { name: 'Statistiques' })).toBeChecked();
});
