import { PHOTO_MAX_SIZE_PX, PHOTO_SAMPLE_RADIUS_PX } from '../config';
import { t } from '../i18n';
import { createButton, createElement, setLabel } from './dom';
import { averageColor, findDominantColors } from './dominantColors';

/**
 * Creates a button that takes a color from a photo: the dominant one first, then any other that the
 * user touches. The photo stays in the browser.
 */
export function createPhotoPicker(onPick: (hex: string) => void): HTMLElement {
  const element = createElement('div', 'photo');
  const input = createElement('input', 'file-input');
  input.type = 'file';
  input.accept = 'image/*';
  input.hidden = true;
  const button = createButton('photo-button', t('settings.photo'), () => input.click());
  const result = createElement('div', 'photo-result');
  result.setAttribute('aria-live', 'polite');
  element.append(button, input, result);

  let lastRequest = 0;
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    // Allows choosing the same photo again.
    input.value = '';
    if (!file) {
      return;
    }
    lastRequest += 1;
    const request = lastRequest;
    const canvas = await drawPhoto(file).catch(() => null);
    // Another photo may have been chosen in the meantime.
    if (request !== lastRequest) {
      return;
    }
    if (canvas) {
      showPhoto(result, canvas, onPick);
    } else {
      result.replaceChildren(createElement('p', 'photo-hint', t('settings.photoUnreadable')));
    }
  });
  return element;
}

/** Draws the photo at a reduced size, which is enough to choose a color. */
async function drawPhoto(file: File): Promise<HTMLCanvasElement> {
  const image = await createImageBitmap(file);
  const scale = Math.min(PHOTO_MAX_SIZE_PX / Math.max(image.width, image.height), 1);
  const canvas = createElement('canvas', 'photo-image');
  canvas.width = Math.max(Math.round(image.width * scale), 1);
  canvas.height = Math.max(Math.round(image.height * scale), 1);
  getContext(canvas).drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas;
}

function showPhoto(
  result: HTMLElement,
  canvas: HTMLCanvasElement,
  onPick: (hex: string) => void,
): void {
  const image = getContext(canvas).getImageData(0, 0, canvas.width, canvas.height);
  const colors = findDominantColors(image);
  const swatches = createElement('div', 'photo-colors');
  swatches.append(...colors.map((hex) => createSwatch(hex, onPick)));
  setLabel(canvas, t('settings.photoHint'));
  canvas.addEventListener('click', (event) => onPick(readColorAt(canvas, event)));
  result.replaceChildren(createElement('p', 'photo-hint', t('settings.photoHint')), canvas, swatches);
  if (colors[0]) {
    onPick(colors[0]);
  }
}

function createSwatch(hex: string, onPick: (hex: string) => void): HTMLElement {
  const swatch = createButton('photo-color', '', () => onPick(hex));
  swatch.style.background = hex;
  setLabel(swatch, hex);
  return swatch;
}

function readColorAt(canvas: HTMLCanvasElement, event: MouseEvent): string {
  const { left, top, width, height } = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - left) / width) * canvas.width);
  const y = Math.floor(((event.clientY - top) / height) * canvas.height);
  const [fromX, toX] = findSpan(x, canvas.width);
  const [fromY, toY] = findSpan(y, canvas.height);
  return averageColor(getContext(canvas).getImageData(fromX, fromY, toX - fromX, toY - fromY));
}

/** Pixels around a position, without those outside the photo, which would count as black. */
function findSpan(position: number, size: number): [from: number, to: number] {
  const center = Math.min(Math.max(position, 0), size - 1);
  return [
    Math.max(center - PHOTO_SAMPLE_RADIUS_PX, 0),
    Math.min(center + PHOTO_SAMPLE_RADIUS_PX + 1, size),
  ];
}

function getContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  return canvas.getContext('2d', { willReadFrequently: true })!;
}
