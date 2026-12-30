import { t } from '../i18n';
import { createElement, setLabel } from './dom';
import { fromHex, type Hsv, readHex, toHex } from './hsv';
import { WINDOWED_PAGES_QUERY } from './page';
import { createPhotoPicker } from './photoPicker';
import { createPopup, showPopup } from './popup';

const KEY_STEP = 0.02;
const KEY_MOVES: Partial<Record<string, readonly [saturation: number, brightness: number]>> = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, KEY_STEP],
  ArrowDown: [0, -KEY_STEP],
};

const limit = (value: number) => Math.min(Math.max(value, 0), 1);

/**
 * A line that opens a color map, a hue slider, a field for the code of the color and a photo to take it from:
 * under the line on a computer, in a popup on a phone, which has no room for them there. The pickers of the
 * browsers differ too much: some only offer a few colors.
 */
export class ColorPicker {
  readonly element = createElement('details', 'color');
  private readonly panel = createElement('div', 'color-panel');
  private readonly map = createElement('div', 'color-map');
  private readonly hue = createElement('input', 'color-hue');
  private readonly code = createElement('input', 'settings-input color-code');
  private color: Hsv = { hue: 0, saturation: 0, brightness: 0 };

  /** `onChange` is called once the user releases the color, not at each move. */
  constructor(
    label: () => string,
    private readonly onChange: (hex: string) => void,
  ) {
    // Only one color map is open at a time.
    this.element.name = 'color';
    const summary = createElement('summary', 'settings-field');
    summary.append(
      createElement('span', 'settings-field-text', label),
      createElement('span', 'color-swatch'),
    );
    const codeField = createElement('label', 'color-code-field', () => t('settings.colorCode'));
    codeField.append(this.code);
    const photo = createPhotoPicker((hex) => {
      this.setColor(hex);
      this.commit();
    });
    this.panel.append(this.map, this.hue, codeField, photo);
    this.element.append(summary, this.panel);
    this.listenToSummary(summary, label);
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

  private listenToSummary(summary: HTMLElement, label: () => string): void {
    summary.addEventListener('click', (event) => {
      if (!window.matchMedia(WINDOWED_PAGES_QUERY).matches) {
        event.preventDefault();
        this.openPopup(label());
      }
    });
  }

  private openPopup(title: string): void {
    const popup = createPopup(title, t('common.close'));
    popup.dialog.append(this.panel);
    // The popup removes itself once closed: the panel goes back under its line.
    popup.dialog.addEventListener('close', () => this.element.append(this.panel));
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
    this.map.addEventListener('lostpointercapture', () => this.commit());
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
    this.map.addEventListener('keyup', (event) => {
      if (KEY_MOVES[event.key]) {
        this.commit();
      }
    });
  }

  private listenToHue(): void {
    this.hue.type = 'range';
    this.hue.max = '360';
    setLabel(this.hue, () => t('settings.hue'));
    this.hue.addEventListener('input', () => this.change({ hue: Number(this.hue.value) }));
    this.hue.addEventListener('change', () => this.commit());
  }

  private listenToCode(): void {
    this.code.maxLength = 7;
    this.code.spellcheck = false;
    this.code.autocomplete = 'off';
    this.code.addEventListener('change', () => {
      const hex = readHex(this.code.value);
      if (hex) {
        this.setColor(hex);
        this.commit();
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

  private commit(): void {
    this.onChange(toHex(this.color));
  }

  private show(): void {
    const { hue, saturation, brightness } = this.color;
    const hex = toHex(this.color);
    // The panel leaves the line on a phone: both need the color.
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
