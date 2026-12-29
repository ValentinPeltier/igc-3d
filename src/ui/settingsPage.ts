import { MANUAL_OFFSET_MAX_M, MANUAL_OFFSET_MIN_M } from '../config';
import { formatNumber, t } from '../i18n';
import type { ParagliderColors } from '../map/paragliderModel';
import { TRACK_MODES } from '../map/track';
import type { Settings, SettingsStore } from '../settings';
import { ColorPicker } from './colorPicker';
import { createButton, createElement, setLabel, withUnit } from './dom';
import { createIcon } from './icons';

const OFFSET_STEP_M = 5;

type ColorKey = keyof ParagliderColors;
type NumberKey = 'pathSeconds' | 'pathMaxShiftM' | 'spikeMinSpeedChange';

interface Slider {
  key: NumberKey;
  label: string;
  help: string;
  min: number;
  max: number;
  unit: string;
  /** False when another setting makes this one useless. The line is then disabled. */
  isUseful?: (settings: Readonly<Settings>) => boolean;
}

/** A line of the page, and the function that shows the current setting in it. */
interface Field {
  element: HTMLElement;
  refresh: () => void;
}

export interface SettingsPage {
  open: () => void;
  /** Shows the offset computed for a new flight. */
  setOffset: (offsetM: number) => void;
}

/** Creates the page that holds all the settings, over the whole screen. */
export function createSettingsPage(
  parent: HTMLElement,
  store: SettingsStore,
  onOffsetChange: (offsetM: number) => void,
): SettingsPage {
  const page = createElement('dialog', 'settings');
  const offset = createOffsetField(onOffsetChange);
  const appearance = [
    createColorField(store, 'sailColor', t('settings.sailColor')),
    createColorField(store, 'harnessColor', t('settings.harnessColor')),
    createColorField(store, 'helmetColor', t('settings.helmetColor')),
    createColorField(store, 'clothesColor', t('settings.clothesColor')),
  ];
  const track = [
    createTrackModeField(store),
    createSwitchField(
      store,
      'stopsAtLanding',
      t('settings.stopAtLanding'),
      t('settings.stopAtLandingHelp'),
    ),
    createSliderField(store, {
      key: 'pathSeconds',
      label: t('settings.pathSmoothing'),
      help: t('settings.pathSmoothingHelp'),
      min: 0,
      max: 8,
      unit: t('units.second'),
    }),
    createSliderField(store, {
      key: 'pathMaxShiftM',
      label: t('settings.pathMaxShift'),
      help: t('settings.pathMaxShiftHelp'),
      min: 1,
      max: 15,
      unit: t('units.metre'),
      isUseful: ({ pathSeconds }) => pathSeconds > 0,
    }),
    createSwitchField(
      store,
      'fixesSpikes',
      t('settings.fixSpikes'),
      t('settings.fixSpikesHelp'),
    ),
    createSliderField(store, {
      key: 'spikeMinSpeedChange',
      label: t('settings.spikeThreshold'),
      help: t('settings.spikeThresholdHelp'),
      min: 3,
      max: 20,
      unit: t('units.metrePerSecond'),
      isUseful: ({ fixesSpikes }) => fixesSpikes,
    }),
  ];

  const content = createElement('div', 'settings-content');
  content.append(
    createHeader(page),
    createSection(t('settings.appearance'), appearance.map((field) => field.element)),
    createSection(t('settings.track'), [...track.map((field) => field.element), offset.element]),
    createButton('settings-reset', t('settings.reset'), () => store.reset()),
  );
  page.append(content);
  parent.append(page);

  const refresh = () => {
    for (const field of [...appearance, ...track]) {
      field.refresh();
    }
  };
  store.onChange(refresh);
  refresh();
  return { open: () => page.showModal(), setOffset: offset.set };
}

function createHeader(page: HTMLDialogElement): HTMLElement {
  const header = createElement('header', 'settings-header');
  const title = createElement('h1', 'settings-title', t('settings.title'));
  title.id = 'settings-title';
  page.setAttribute('aria-labelledby', title.id);
  const close = createButton('control-button', '', () => page.close());
  close.append(createIcon('close'));
  setLabel(close, t('common.close'));
  header.append(title, close);
  return header;
}

function createSection(title: string, fields: HTMLElement[]): HTMLElement {
  const section = createElement('section', 'settings-section');
  section.append(createElement('h2', 'settings-section-title', title), ...fields);
  return section;
}

/** Creates a line with its label on the left and its control on the right. */
function createField(label: string, control: HTMLElement, help = ''): HTMLElement {
  const field = createElement('label', 'settings-field');
  const text = createElement('span', 'settings-field-text', label);
  if (help) {
    text.append(createElement('small', 'settings-field-help', help));
  }
  field.append(text, control);
  return field;
}

function createColorField(store: SettingsStore, key: ColorKey, label: string): Field {
  const picker = new ColorPicker(label, (hex) => store.update({ [key]: hex }));
  return { element: picker.element, refresh: () => picker.setColor(store.get()[key]) };
}

function createSliderField(store: SettingsStore, slider: Slider): Field {
  const control = createElement('span', 'settings-slider');
  const input = createElement('input', 'settings-range');
  input.type = 'range';
  input.min = String(slider.min);
  input.max = String(slider.max);
  const value = createElement('output', 'settings-value');
  const showValue = () => {
    const isOff = Number(input.value) === 0;
    value.textContent = isOff
      ? t('settings.off')
      : withUnit(formatNumber(Number(input.value), 0), slider.unit);
  };
  input.addEventListener('input', showValue);
  // Only once released, because the whole flight is computed again.
  input.addEventListener('change', () => store.update({ [slider.key]: Number(input.value) }));
  control.append(input, value);
  const element = createField(slider.label, control, slider.help);
  return {
    element,
    refresh: () => {
      input.disabled = !(slider.isUseful?.(store.get()) ?? true);
      element.classList.toggle('is-disabled', input.disabled);
      input.value = String(store.get()[slider.key]);
      showValue();
    },
  };
}

function createSwitchField(
  store: SettingsStore,
  key: 'fixesSpikes' | 'stopsAtLanding',
  label: string,
  help: string,
): Field {
  const input = createElement('input', 'settings-switch');
  input.type = 'checkbox';
  input.setAttribute('role', 'switch');
  input.addEventListener('change', () => store.update({ [key]: input.checked }));
  return {
    element: createField(label, input, help),
    refresh: () => {
      input.checked = store.get()[key];
    },
  };
}

function createTrackModeField(store: SettingsStore): Field {
  const element = createElement('div', 'settings-field');
  element.setAttribute('role', 'radiogroup');
  element.setAttribute('aria-label', t('settings.trackMode'));
  const choices = createElement('div', 'settings-choices');
  const radios = TRACK_MODES.map((mode) => {
    const choice = createElement('label', 'settings-choice');
    const radio = createElement('input', 'settings-radio');
    radio.type = 'radio';
    radio.name = 'track-mode';
    radio.addEventListener('change', () => store.update({ trackMode: mode }));
    choice.append(radio, t(`settings.trackModes.${mode}`));
    choices.append(choice);
    return { mode, radio };
  });
  element.append(createElement('span', 'settings-field-text', t('settings.trackMode')), choices);
  return {
    element,
    refresh: () => {
      for (const { mode, radio } of radios) {
        radio.checked = store.get().trackMode === mode;
      }
    },
  };
}

function createOffsetField(onChange: (offsetM: number) => void) {
  const input = createElement('input', 'settings-input');
  input.type = 'number';
  input.step = String(OFFSET_STEP_M);
  input.min = String(MANUAL_OFFSET_MIN_M);
  input.max = String(MANUAL_OFFSET_MAX_M);
  input.addEventListener('input', () => {
    const value = Math.round(input.valueAsNumber);
    // The field is empty or incomplete while the user types.
    if (Number.isFinite(value)) {
      onChange(Math.min(Math.max(value, MANUAL_OFFSET_MIN_M), MANUAL_OFFSET_MAX_M));
    }
  });
  return {
    element: createField(t('settings.altitudeOffset'), input, t('settings.altitudeOffsetHelp')),
    set: (offsetM: number) => {
      input.value = String(offsetM);
    },
  };
}
