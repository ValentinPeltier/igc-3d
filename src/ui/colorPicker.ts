import { t } from '../i18n';
import { createButton, createElement, setLabel } from './dom';
import { fromHex, type Hsv, readHex, toHex } from './hsv';
import { createPhotoPicker } from './photoPicker';
import { addConfirmation, createPopup, showPopup } from './popup';

const KEY_STEP = 0.02;
const KEY_MOVES: Partial<Record<string, readonly [saturation: number, brightness: number]>> = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, KEY_STEP],
  ArrowDown: [0, -KEY_STEP],
};

const limit = (value: number) => Math.min(Math.max(value, 0), 1);

/**
 * A line that opens a popup with a color map, a hue slider, a field for the code of the color and a photo to
 * take it from. The pickers of the browsers differ too much: some only offer a few colors.
 */
export class ColorPicker {
  readonly element = createElement('div', 'color');
  private readonly panel = createElement('div', 'color-panel');
  private readonly preview = createElement('div', 'color-preview');
  private readonly map = createElement('div', 'color-map');
  private readonly hue = createElement('input', 'color-hue');
  private readonly code = createElement('input', 'settings-input color-code');
  private color: Hsv = { hue: 0, saturation: 0, brightness: 0 };

  /** `onChange` is called once the user selects the color of the popup. */
  constructor(
    label: () => string,
    private readonly onChange: (hex: string) => void,
  ) {
    const line = createButton('settings-field color-line', '', () => this.openPopup(label()));
    line.setAttribute('aria-haspopup', 'dialog');
    line.append(
      createElement('span', 'settings-field-text', label),
      createElement('span', 'color-swatch'),
    );
    const codeField = createElement('label', 'color-code-field', () => t('settings.colorCode'));
    codeField.append(this.code);
    const photo = createPhotoPicker((hex) => {
      this.setColor(hex);
    });
    this.panel.append(this.preview, this.map, this.hue, codeField, photo);
    this.element.append(line);
    this.map.append(createElement('div', 'color-cursor'));
    this.listenToMap(label);
    this.listenToHue();
    this.listenToCode();
  }

  setColor(hex: string): void {
    // A grey has no hue: the one that the user chose must stay.
    if (hex !== toHex(this.color)) {
      this.color = fromHex(hex);
    }
    this.show();
  }

  /** Every way out but the button to select gives the previous color back. */
  private openPopup(title: string): void {
    const popup = createPopup(title, t('common.close'));
    let kept = this.color;
    addConfirmation(popup, t('common.select'), () => {
      kept = this.color;
      this.onChange(toHex(this.color));
    });
    popup.dialog.addEventListener('close', () => {
      this.color = kept;
      this.show();
    });
    popup.dialog.append(this.panel);
    showPopup(popup);
  }

  private listenToMap(label: () => string): void {
    this.map.tabIndex = 0;
    this.map.setAttribute('role', 'slider');
    setLabel(this.map, () => t('settings.colorMap', { label: label() }));
    this.map.addEventListener('pointerdown', (event) => {
      this.map.setPointerCapture(event.pointerId);
      this.pick(event);
    });
    this.map.addEventListener('pointermove', (event) => {
      if (this.map.hasPointerCapture(event.pointerId)) {
        this.pick(event);
      }
    });
    this.map.addEventListener('keydown', (event) => {
      const move = KEY_MOVES[event.key];
      if (move) {
        event.preventDefault();
        this.change({
          saturation: limit(this.color.saturation + move[0]),
          brightness: limit(this.color.brightness + move[1]),
        });
      }
    });
  }

  private listenToHue(): void {
    this.hue.type = 'range';
    this.hue.max = '360';
    setLabel(this.hue, () => t('settings.hue'));
    this.hue.addEventListener('input', () => this.change({ hue: Number(this.hue.value) }));
  }

  private listenToCode(): void {
    this.code.maxLength = 7;
    this.code.spellcheck = false;
    this.code.autocomplete = 'off';
    // The field is full: without its text selected, nothing could be typed in it. The click that gives the
    // focus would undo a selection made at once.
    this.code.addEventListener('focus', () => requestAnimationFrame(() => this.code.select()));
    this.code.addEventListener('input', () => {
      const hex = readHex(this.code.value);
      if (hex) {
        this.setColor(hex);
      }
    });
    this.code.addEventListener('change', () => {
      const hex = readHex(this.code.value);
      if (hex) {
        this.setColor(hex);
      } else {
        this.show();
      }
    });
  }

  private pick(event: PointerEvent): void {
    const { left, top, width, height } = this.map.getBoundingClientRect();
    this.change({
      saturation: limit((event.clientX - left) / width),
      brightness: limit(1 - (event.clientY - top) / height),
    });
  }

  private change(part: Partial<Hsv>): void {
    this.color = { ...this.color, ...part };
    this.show();
  }

  private show(): void {
    const { hue, saturation, brightness } = this.color;
    const hex = toHex(this.color);
    // The panel is in its popup, away from the swatch: both need the color.
    for (const { style } of [this.element, this.panel]) {
      style.setProperty('--color', hex);
      style.setProperty('--hue', String(hue));
      style.setProperty('--saturation', String(saturation));
      style.setProperty('--brightness', String(brightness));
    }
    this.hue.value = String(hue);
    this.code.value = hex;
    this.map.setAttribute('aria-valuenow', String(Math.round(brightness * 100)));
    this.map.setAttribute('aria-valuetext', hex);
  }
}
