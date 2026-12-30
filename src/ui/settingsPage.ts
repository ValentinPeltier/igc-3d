import {
  DEFAULT_MODEL_LOOK,
  DEFAULT_OUTFIT,
  DEFAULT_PREPARATION,
  DEFAULT_SKY,
  GEAR_PARTS,
  type GearPart,
  MANUAL_OFFSET_MAX_M,
  MANUAL_OFFSET_MIN_M,
  MODEL_SIZES,
  SETTING_RANGES,
  SHOWS_CLOUDS,
} from '../config';
import { HARNESSES } from '../gear/harnesses';
import { HELMET_FINISHES, HELMETS, type HelmetId } from '../gear/helmets';
import { findColorway, findHarness, findWing, type Outfit } from '../gear/outfit';
import { WING_MODELS } from '../gear/wings';
import { formatNumber, getLanguage, type Language, LANGUAGES, onLanguageChange, t } from '../i18n';
import type { ModelUris } from '../map/paraglider';
import type { SettingKey, Settings, SettingsStore } from '../settings';
import { WEATHER_CHOICES } from '../sky/weather';
import { ColorPicker } from './colorPicker';
import { createColorwayField } from './colorwayField';
import { createElement, createIconButton, keepTranslated, type Text, withUnit } from './dom';
import { createGearList, type GearChoice } from './gearList';
import { createGearPreview } from './gearPreview';
import { addConfirmation, createPopup, showPopup } from './popup';
import { createPage } from './page';
import { SunChart } from './sunChart';
import { createSettingsTransfer } from './settingsTransfer';
import { createSkinField } from './skinField';
import { createTabs } from './tabs';

const OFFSET_STEP_M = 5;
/** In their own language, for those who cannot read the current one. */
const LANGUAGE_NAMES: Record<Language, string> = { fr: 'Français', en: 'English' };

type ColorKey = `${'helmet' | 'jacket' | 'trousers' | 'gloves' | 'boots' | 'gaiter'}Color`;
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
  gear: keysOf(DEFAULT_OUTFIT),
  track: keysOf(DEFAULT_PREPARATION),
  places: PLACE_KEYS,
  sky: keysOf(DEFAULT_SKY),
  // The language is not one of the settings that a reset changes.
  general: keysOf(DEFAULT_MODEL_LOOK),
} satisfies Record<string, readonly SettingKey[]>;

type SectionName =
  | 'ends'
  | 'smoothing'
  | 'spikes'
  | 'altitude'
  | 'flyingSites'
  | 'landmarks'
  | 'clouds'
  | 'sun'
  | 'paraglider'
  | 'app';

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
  /** The 3D model of an outfit, for the preview. */
  loadModel: (outfit: Outfit) => Promise<ModelUris>;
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
  const transfer = createSettingsTransfer(store, actions.changeLanguage);
  const preview = createGearPreview(actions.loadModel, () => store.get());
  const gear = createGearFields(store, preview.focus);
  store.onChange((changed) => {
    if (keysOf(DEFAULT_OUTFIT).some((key) => changed.has(key))) {
      preview.show(store.get());
    }
  });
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
      format: formatTimes,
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
            ...SETTING_RANGES.cloudCover,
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
      ...SETTING_RANGES.pathSeconds,
      format: formatWithUnit(() => t('units.second')),
    }),
    createSliderField(store, {
      key: 'pathMaxShiftM',
      label: () => t('settings.pathMaxShift'),
      help: () => t('settings.pathMaxShiftHelp'),
      ...SETTING_RANGES.pathMaxShiftM,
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
      ...SETTING_RANGES.spikeMinSpeedChange,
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
  dialog.classList.add('settings-page', 'tabbed-page');
  content.append(
    createTabs([
      createTab('gear', [createGearStage(preview.element, gear)]),
      createTab('track', [
        createSection('ends', track.slice(0, 2)),
        createSection('smoothing', track.slice(2, 4)),
        createSection('spikes', track.slice(4)),
        createSection('altitude', [offset]),
      ]),
      createTab('places', [
        // In the order of `PLACE_KEYS`: the flying sites first.
        createSection('flyingSites', places.slice(0, 2)),
        createSection('landmarks', places.slice(2)),
      ]),
      createTab('sky', [
        createSection('clouds', sky.slice(0, -2)),
        createSection('sun', sky.slice(-2)),
      ]),
      createTab('general', [
        createSection('paraglider', model),
        createSection('app', [language]),
      ]),
      // Nothing of its own to reset.
      { name: 'transfer', label: () => t('settings.transferTab'), content: [transfer] },
    ]),
  );

  const refresh = () => {
    for (const field of [...gear.fields, ...model, language, ...places, ...sky, ...track, ...resets]) {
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

interface GearFields {
  /** Chooses which part of the gear to change. */
  parts: HTMLElement;
  panels: HTMLElement[];
  fields: Field[];
}

/** The wing, the harness and what the pilot wears, one part at a time under the preview. */
function createGearFields(store: SettingsStore, onPart: (part: GearPart) => void): GearFields {
  const color = (key: ColorKey) => createColorField(store, key, () => t(`settings.${key}`));
  const trousers = color('trousersColor');
  const boots = color('bootsColor');
  const legs = createCutField(store, 'hasShorts', 'legs');
  const fields: Record<GearPart, Field[]> = {
    wing: [createWingField(store)],
    harness: [createHarnessField(store)],
    helmet: [createHelmetField(store), color('helmetColor'), createFinishField(store)],
    outfit: [
      createSkin(store),
      ...createWorn(store, 'hasGaiter', color('gaiterColor')),
      createCutField(store, 'hasShortSleeves', 'sleeves'),
      color('jacketColor'),
      ...createWorn(store, 'hasGloves', color('glovesColor')),
      legs,
      trousers,
      boots,
      createPodNote(store, [legs, trousers, boots]),
    ],
  };
  const panels = GEAR_PARTS.map((part) => {
    const panel = createElement('div', 'gear-panel');
    panel.append(...fields[part].map((field) => field.element));
    return panel;
  });
  const show = (shown: GearPart) => {
    GEAR_PARTS.forEach((part, index) => (panels[index]!.hidden = part !== shown));
    onPart(shown);
  };
  const { element, select } = createChoiceField(
    'gear-part',
    () => t('settings.part'),
    GEAR_PARTS.map((part) => [part, () => t(`settings.parts.${part}`)]),
    show,
  );
  element.classList.add('gear-parts');
  select('wing');
  show('wing');
  return { parts: element, panels, fields: Object.values(fields).flat() };
}

/** The preview and the parts stay on the screen while the choices scroll, under them or beside them. */
function createGearStage(preview: HTMLElement, { parts, panels }: GearFields): HTMLElement {
  const element = createElement('div', 'gear-stage');
  const fixed = createElement('div', 'gear-fixed');
  fixed.append(preview, parts);
  const choices = createElement('div', 'gear-choices');
  choices.append(...panels);
  element.append(fixed, choices);
  return element;
}

function createWingField(store: SettingsStore): Field {
  const list = createGearList(
    'wing',
    () => t('settings.wing'),
    WING_MODELS.map(({ id, name, category }) => ({
      value: id,
      name,
      group: () => (category === 'parakite' ? t('settings.parakites') : `EN ${category}`),
    })),
    (wingId) => store.update({ wingId, wingColorway: findWing(wingId).colorways[0]!.id }),
  );
  const colorways = createColorwayField(
    'wing',
    () => t('settings.wingColorway'),
    (wingColorway) => store.update({ wingColorway }),
  );
  return createGroup([colorways.element, list.element], () => {
    const { wingId, wingColorway } = store.get();
    const wing = findWing(wingId);
    list.select(wing.id);
    colorways.show(wing, findColorway(wing, wingColorway));
  });
}

function createHarnessField(store: SettingsStore): Field {
  const choices: GearChoice[] = HARNESSES.map(({ id, name, kind }) => ({
    value: id,
    name,
    group: () => t(`settings.harnessKinds.${kind}`),
  }));
  const list = createGearList(
    'harness',
    () => t('settings.harness'),
    choices,
    (harnessId) =>
      store.update({ harnessId, harnessColorway: findHarness(harnessId).colorways[0]!.id }),
  );
  const colorways = createColorwayField(
    'harness',
    () => t('settings.harnessColorway'),
    (harnessColorway) => store.update({ harnessColorway }),
  );
  return createGroup([colorways.element, list.element], () => {
    const { harnessId, harnessColorway } = store.get();
    const harness = findHarness(harnessId);
    list.select(harness.id);
    colorways.show(harness, findColorway(harness, harnessColorway));
  });
}

function createHelmetField(store: SettingsStore): Field {
  const list = createGearList(
    'helmet',
    () => t('settings.helmet'),
    HELMETS.map((id) => ({ value: id, name: () => t(`settings.helmets.${id}`) })),
    (helmetId) => store.update({ helmetId: helmetId as HelmetId }),
  );
  return { element: list.element, refresh: () => list.select(store.get().helmetId) };
}

function createFinishField(store: SettingsStore): Field {
  const { element, select } = createChoiceField(
    'helmet-finish',
    () => t('settings.helmetFinish'),
    HELMET_FINISHES.map((finish) => [finish, () => t(`settings.helmetFinishes.${finish}`)]),
    (helmetFinish) => store.update({ helmetFinish }),
  );
  return { element, refresh: () => select(store.get().helmetFinish) };
}

function createSkin(store: SettingsStore): Field {
  const skin = createSkinField((skinColor) => store.update({ skinColor }));
  return { element: skin.element, refresh: () => skin.select(store.get().skinColor) };
}

/** A model and its colorways, which stay together. */
function createGroup(content: HTMLElement[], refresh: () => void): Field {
  const element = createElement('div', 'gear-set');
  element.append(...content);
  return { element, refresh };
}

/** A piece that the pilot can leave at home, and its color while it is worn. */
function createWorn(store: SettingsStore, key: 'hasGaiter' | 'hasGloves', color: Field): Field[] {
  const worn = createSwitchField(store, key, () => t(`settings.${key}`));
  const shown: Field = {
    element: color.element,
    refresh: () => {
      color.refresh();
      color.element.hidden = !store.get()[key];
    },
  };
  return [worn, shown];
}

/** Long or short: the sleeves of the jacket, or the legs of the trousers. */
function createCutField(store: SettingsStore, key: 'hasShortSleeves' | 'hasShorts', name: 'sleeves' | 'legs'): Field {
  const { element, select } = createChoiceField(
    name,
    () => t(`settings.${name}`),
    (['long', 'short'] as const).map((cut) => [cut, () => t(`settings.${name}Cuts.${cut}`)]),
    (cut) => store.update({ [key]: cut === 'short' }),
  );
  return { element, refresh: () => select(store.get()[key] ? 'short' : 'long') };
}

/** A pod hides the legs: their choices give way to a line that says so. */
function createPodNote(store: SettingsStore, hidden: readonly Field[]): Field {
  const element = createElement('p', 'gear-note', () => t('settings.podHidesLegs'));
  return {
    element,
    refresh: () => {
      const isPod = findHarness(store.get().harnessId).kind === 'pod';
      element.hidden = !isPod;
      for (const field of hidden) {
        field.element.hidden = isPod;
      }
    },
  };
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

/** Settings that go together, under their title. */
function createSection(name: SectionName, fields: readonly { element: HTMLElement }[]): HTMLElement {
  const element = createElement('section', 'settings-section');
  const title = createElement('h3', 'settings-section-title', () => t(`settings.sections.${name}`));
  element.append(title, ...fields.map((field) => field.element));
  return element;
}

function createSwitchField(
  store: SettingsStore,
  key:
    | (typeof PLACE_KEYS)[number]
    | 'showsClouds'
    | 'hasGaiter'
    | 'hasGloves'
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

/** A size in percents, written as a number of times the real size. */
function formatTimes(percent: number): string {
  return `${formatNumber(percent / 100, percent % 100 === 0 ? 0 : 1)}×`;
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

function createLanguageField(onChange: (language: Language) => void): Field {
  const { element, select } = createChoiceField(
    'language',
    () => t('settings.language'),
    LANGUAGES.map((language) => [language, LANGUAGE_NAMES[language]]),
    onChange,
  );
  return { element, refresh: () => select(getLanguage()) };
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
