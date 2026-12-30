import {
  DEFAULT_COLORS,
  DEFAULT_MODEL_LOOK,
  DEFAULT_PREPARATION,
  DEFAULT_SKY,
  MANUAL_OFFSET_MAX_M,
  MANUAL_OFFSET_MIN_M,
  MODEL_SIZES,
  SHOWS_CLOUDS,
} from '../config';
import { formatNumber, getLanguage, type Language, LANGUAGES, onLanguageChange, t } from '../i18n';
import type { ParagliderColors } from '../map/paragliderModel';
import type { SettingKey, Settings, SettingsStore } from '../settings';
import { WEATHER_CHOICES } from '../sky/weather';
import { ColorPicker } from './colorPicker';
import { createElement, createIconButton, keepTranslated, type Text, withUnit } from './dom';
import { addConfirmation, createPopup, showPopup } from './popup';
import { createPage } from './page';
import { SunChart } from './sunChart';
import { createTabs } from './tabs';

const OFFSET_STEP_M = 5;
/** In their own language, for those who cannot read the current one. */
const LANGUAGE_NAMES: Record<Language, string> = { fr: 'Français', en: 'English' };

type ColorKey = keyof ParagliderColors;
const PLACE_KEYS = [
  'showsTakeoffs',
  'showsLandings',
  'showsPeaks',
  'showsPasses',
  'showsTowns',
  'showsLakes',
] as const;

/** Settings of each tab, which its button resets. */
const TAB_KEYS = {
  paraglider: [...keysOf(DEFAULT_COLORS), ...keysOf(DEFAULT_MODEL_LOOK)],
  track: keysOf(DEFAULT_PREPARATION),
  places: PLACE_KEYS,
  sky: keysOf(DEFAULT_SKY),
} satisfies Record<string, readonly SettingKey[]>;

type NumberKey = 'modelSize' | 'pathSeconds' | 'pathMaxShiftM' | 'spikeMinSpeedChange' | 'cloudCover';

interface Slider {
  /** Values of the positions of the slider, when they are not evenly spaced. */
  values?: readonly number[];
  key: NumberKey;
  label: Text;
  help?: Text;
  min: number;
  max: number;
  format: (value: number) => string;
  /** False when another setting makes this one useless. The line is then disabled. */
  isUseful?: (settings: Readonly<Settings>) => boolean;
}

/** A line of the page, and the function that shows the current setting in it. */
interface Field {
  element: HTMLElement;
  refresh: () => void;
}

export interface SettingsActions {
  changeOffset: (offsetM: number) => void;
  changeLanguage: (language: Language) => void;
}

export interface SettingsPage {
  open: () => void;
  /** Shows the offset computed for a new flight. */
  setOffset: (offsetM: number) => void;
  /** Shows where the sun can go, seen from the place of a new flight. */
  setLatitude: (latitude: number) => void;
}

/** Creates the page that holds all the settings, over the whole screen. */
export function createSettingsPage(
  parent: HTMLElement,
  store: SettingsStore,
  actions: SettingsActions,
): SettingsPage {
  const { dialog, content } = createPage(parent, 'settings', () => t('settings.title'));
  const offset = createOffsetField(actions.changeOffset);
  const language = createLanguageField(actions.changeLanguage);
  const appearance = [
    createColorField(store, 'sailColor', () => t('settings.sailColor')),
    createColorField(store, 'harnessColor', () => t('settings.harnessColor')),
    createColorField(store, 'helmetColor', () => t('settings.helmetColor')),
    createColorField(store, 'clothesColor', () => t('settings.clothesColor')),
  ];
  const model = [
    createSwitchField(
      store,
      'showsModel',
      () => t('settings.showModel'),
      () => t('settings.showModelHelp'),
    ),
    createSwitchField(
      store,
      'scalesModel',
      () => t('settings.scaleModel'),
      () => t('settings.scaleModelHelp'),
    ),
    createSliderField(store, {
      key: 'modelSize',
      label: () => t('settings.modelSize'),
      help: () => t('settings.modelSizeHelp'),
      min: 0,
      max: MODEL_SIZES.length - 1,
      values: MODEL_SIZES,
      format: formatWithUnit(() => t('units.percent')),
      isUseful: ({ showsModel }) => showsModel,
    }),
    createSwitchField(
      store,
      'leans',
      () => t('settings.lean'),
      () => t('settings.leanHelp'),
    ),
  ];
  const places = PLACE_KEYS.map((key) =>
    createSwitchField(store, key, () => t(`settings.placeKinds.${key}`)),
  );
  const sunChart = new SunChart(({ position, season }) =>
    store.update({ sunPosition: position, sunSeason: season }),
  );
  const sky = [
    ...(SHOWS_CLOUDS
      ? [
          createSwitchField(store, 'showsClouds', () => t('settings.showsClouds')),
          createWeatherField(store),
          createSliderField(store, {
            key: 'cloudCover',
            label: () => t('settings.cloudCover'),
            help: () => t('settings.cloudCoverHelp'),
            min: 0,
            max: 100,
            format: (value) => `${value} %`,
            isUseful: ({ showsClouds, weather }) => showsClouds && weather === 'manual',
          }),
        ]
      : [createComingWeatherField()]),
    createSwitchField(
      store,
      'usesFlightTime',
      () => t('settings.flightTimeLight'),
      () => t('settings.flightTimeLightHelp'),
    ),
    createSunField(store, sunChart),
  ];
  const track = [
    createSwitchField(
      store,
      'startsAtTakeoff',
      () => t('settings.startAtTakeoff'),
      () => t('settings.startAtTakeoffHelp'),
    ),
    createSwitchField(
      store,
      'stopsAtLanding',
      () => t('settings.stopAtLanding'),
      () => t('settings.stopAtLandingHelp'),
    ),
    createSliderField(store, {
      key: 'pathSeconds',
      label: () => t('settings.pathSmoothing'),
      help: () => t('settings.pathSmoothingHelp'),
      min: 0,
      max: 8,
      format: formatWithUnit(() => t('units.second')),
    }),
    createSliderField(store, {
      key: 'pathMaxShiftM',
      label: () => t('settings.pathMaxShift'),
      help: () => t('settings.pathMaxShiftHelp'),
      min: 1,
      max: 15,
      format: formatWithUnit(() => t('units.metre')),
      isUseful: ({ pathSeconds }) => pathSeconds > 0,
    }),
    createSwitchField(
      store,
      'fixesSpikes',
      () => t('settings.fixSpikes'),
      () => t('settings.fixSpikesHelp'),
    ),
    createSliderField(store, {
      key: 'spikeMinSpeedChange',
      label: () => t('settings.spikeThreshold'),
      help: () => t('settings.spikeThresholdHelp'),
      min: 3,
      max: 20,
      format: formatWithUnit(() => t('units.metrePerSecond')),
      isUseful: ({ fixesSpikes }) => fixesSpikes,
    }),
  ];

  const resets: Field[] = [];
  const createTab = (name: keyof typeof TAB_KEYS, elements: HTMLElement[]) => {
    const label = () => t(`settings.${name}`);
    const reset = createResetButton(store, label, TAB_KEYS[name]);
    resets.push(reset);
    return { name, label, content: elements, action: reset.element };
  };
  dialog.classList.add('settings-page');
  content.append(
    createTabs(dialog, [
      createTab('paraglider', [...appearance, ...model].map((field) => field.element)),
      createTab('track', [...track.map((field) => field.element), offset.element]),
      createTab('places', places.map((field) => field.element)),
      createTab('sky', sky.map((field) => field.element)),
      { name: 'general', label: () => t('settings.general'), content: [language] },
    ]),
  );

  const refresh = () => {
    for (const field of [...appearance, ...model, ...places, ...sky, ...track, ...resets]) {
      field.refresh();
    }
  };
  store.onChange(refresh);
  onLanguageChange(refresh);
  refresh();
  // The offset belongs to one flight: it appears once there is one.
  offset.element.hidden = true;
  return {
    open: () => dialog.showModal(),
    setOffset: (offsetM) => {
      offset.element.hidden = false;
      offset.set(offsetM);
    },
    setLatitude: (latitude) => sunChart.setLatitude(latitude),
  };
}

/** Button that resets one tab. It is off while there is nothing to reset. */
function createResetButton(
  store: SettingsStore,
  section: () => string,
  keys: readonly SettingKey[],
): Field {
  const element = createIconButton(
    'reset',
    () => t('settings.reset', { section: section() }),
    () => confirmReset(section(), () => store.reset(keys)),
  );
  element.classList.add('settings-reset');
  return {
    element,
    refresh: () => {
      element.disabled = !store.isChanged(keys);
    },
  };
}

/** Asks before the choices of the user are lost. */
function confirmReset(section: string, reset: () => void): void {
  const popup = createPopup(t('settings.reset', { section }));
  popup.dialog.append(createElement('p', 'popup-text', t('settings.resetQuestion')));
  addConfirmation(popup, t('settings.resetConfirm'), reset);
  showPopup(popup);
}

function keysOf<T extends object>(values: T): (keyof T)[] {
  return Object.keys(values) as (keyof T)[];
}

/** Creates a line with its label on the left and its control on the right. */
function createField(label: Text, control: HTMLElement, help: Text = ''): HTMLElement {
  const field = createElement('label', 'settings-field');
  const text = createElement('span', 'settings-field-text', label);
  if (help) {
    text.append(createElement('small', 'settings-field-help', help));
  }
  field.append(text, control);
  return field;
}

function createColorField(store: SettingsStore, key: ColorKey, label: () => string): Field {
  const picker = new ColorPicker(label, (hex) => store.update({ [key]: hex }));
  return { element: picker.element, refresh: () => picker.setColor(store.get()[key]) };
}

function createSunField(store: SettingsStore, chart: SunChart): Field {
  const element = createElement('div', 'settings-field');
  const text = createElement('span', 'settings-field-text', () => t('settings.sunPosition'));
  text.append(createElement('small', 'settings-field-help', () => t('settings.sunPositionHelp')));
  element.append(text, chart.element);
  return {
    element,
    refresh: () => {
      const { usesFlightTime, sunPosition, sunSeason } = store.get();
      element.classList.toggle('is-disabled', usesFlightTime);
      chart.setPlace({ position: sunPosition, season: sunSeason }, !usesFlightTime);
    },
  };
}

function createSliderField(store: SettingsStore, slider: Slider): Field {
  const control = createElement('span', 'settings-slider');
  const input = createElement('input', 'settings-range');
  input.type = 'range';
  input.min = String(slider.min);
  input.max = String(slider.max);
  input.step = '1';
  const value = createElement('output', 'settings-value');
  const { values } = slider;
  const readValue = () => (values ? values[Number(input.value)]! : Number(input.value));
  const showValue = () => {
    value.textContent = slider.format(readValue());
  };
  input.addEventListener('input', showValue);
  // Only once released, because the whole flight is computed again.
  input.addEventListener('change', () => store.update({ [slider.key]: readValue() }));
  control.append(input, value);
  const element = createField(slider.label, control, slider.help);
  return {
    element,
    refresh: () => {
      input.disabled = !(slider.isUseful?.(store.get()) ?? true);
      element.classList.toggle('is-disabled', input.disabled);
      const current = store.get()[slider.key];
      input.value = String(values ? findNearest(values, current) : current);
      showValue();
    },
  };
}

function createSwitchField(
  store: SettingsStore,
  key:
    | (typeof PLACE_KEYS)[number]
    | 'showsClouds'
    | 'showsModel'
    | 'scalesModel'
    | 'leans'
    | 'fixesSpikes'
    | 'startsAtTakeoff'
    | 'stopsAtLanding'
    | 'usesFlightTime',
  label: Text,
  help: Text = '',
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

/** The line of a feature that is not ready yet. */
function createComingWeatherField(): Field {
  const element = createElement('div', 'settings-field');
  element.append(
    createElement('span', 'settings-field-text', () => t('settings.clouds')),
    createElement('span', 'settings-soon', () => t('settings.comingSoon')),
  );
  return { element, refresh: () => undefined };
}

function createWeatherField(store: SettingsStore): Field {
  const { element, select } = createChoiceField(
    'weather',
    () => t('settings.weather'),
    WEATHER_CHOICES.map((choice) => [choice, () => t(`settings.weatherChoices.${choice}`)]),
    (weather) => store.update({ weather }),
  );
  return {
    element,
    refresh: () => {
      const { showsClouds, weather } = store.get();
      element.classList.toggle('is-disabled', !showsClouds);
      for (const radio of element.querySelectorAll('input')) {
        radio.disabled = !showsClouds;
      }
      select(weather);
    },
  };
}

function createLanguageField(onChange: (language: Language) => void): HTMLElement {
  const { element, select } = createChoiceField(
    'language',
    () => t('settings.language'),
    LANGUAGES.map((language) => [language, LANGUAGE_NAMES[language]]),
    onChange,
  );
  select(getLanguage());
  return element;
}

/** Creates a line where the user picks one of a few choices, all visible. */
function createChoiceField<T extends string>(
  name: string,
  label: () => string,
  options: readonly (readonly [value: T, text: Text])[],
  onChange: (value: T) => void,
) {
  const element = createElement('div', 'settings-field');
  element.setAttribute('role', 'radiogroup');
  keepTranslated(element, () => element.setAttribute('aria-label', label()));
  const choices = createElement('div', 'settings-choices');
  const radios = options.map(([value, text]) => {
    const choice = createElement('label', 'settings-choice');
    const radio = createElement('input', 'settings-radio');
    radio.type = 'radio';
    radio.name = name;
    // Without this, Firefox restores the previous choice when the user loads the page again.
    radio.autocomplete = 'off';
    radio.addEventListener('change', () => onChange(value));
    choice.append(radio, createElement('span', '', text));
    choices.append(choice);
    return { value, radio };
  });
  element.append(createElement('span', 'settings-field-text', label), choices);
  return {
    element,
    select: (selected: T) => {
      for (const { value, radio } of radios) {
        radio.checked = value === selected;
      }
    },
  };
}

/** Position of the value of a list that is the closest to the given one. */
function findNearest(values: readonly number[], target: number): number {
  const gaps = values.map((value) => Math.abs(value - target));
  return gaps.indexOf(Math.min(...gaps));
}

/** Formats the value of a slider where 0 means that the feature is off. */
function formatWithUnit(unit: () => string): (value: number) => string {
  return (value) => (value === 0 ? t('settings.off') : withUnit(formatNumber(value, 0), unit()));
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
    element: createField(
      () => t('settings.altitudeOffset'),
      input,
      () => t('settings.altitudeOffsetHelp'),
    ),
    set: (offsetM: number) => {
      input.value = String(offsetM);
    },
  };
}
