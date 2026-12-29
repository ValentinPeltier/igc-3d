import { DEFAULT_TRACK_MODE, MANUAL_OFFSET_MAX_M, MANUAL_OFFSET_MIN_M } from '../config';
import { t } from '../i18n';
import { TRACK_MODES, type TrackMode } from '../map/track';
import { createElement } from './dom';

const OFFSET_STEP_M = 5;

export interface SettingsActions {
  changeTrackMode: (mode: TrackMode) => void;
  changeOffset: (offsetM: number) => void;
}

export interface SettingsPanel {
  toggle: () => void;
  /** Shows the offset computed for a new flight. */
  setOffset: (offsetM: number) => void;
}

/** Creates the panel that changes the part of the track shown, and its altitude. */
export function createSettingsPanel(
  parent: HTMLElement,
  actions: SettingsActions,
): SettingsPanel {
  const panel = createElement('div', 'settings-panel');
  panel.hidden = true;
  const label = createElement('label', 'settings-row', t('settings.altitudeOffset'));
  const input = createElement('input', 'settings-input');
  input.type = 'number';
  input.step = String(OFFSET_STEP_M);
  input.min = String(MANUAL_OFFSET_MIN_M);
  input.max = String(MANUAL_OFFSET_MAX_M);
  label.append(input);
  panel.append(createTrackModeChoice(actions.changeTrackMode), label);
  parent.append(panel);

  input.addEventListener('input', () => {
    const value = Math.round(input.valueAsNumber);
    // The field is empty or incomplete while the user types.
    if (Number.isFinite(value)) {
      actions.changeOffset(Math.min(Math.max(value, MANUAL_OFFSET_MIN_M), MANUAL_OFFSET_MAX_M));
    }
  });

  return {
    toggle() {
      panel.hidden = !panel.hidden;
      // Not the number field, which would open the keyboard of the phone over the map.
      panel.querySelector<HTMLInputElement>('input:checked')?.focus();
    },
    setOffset(offsetM) {
      input.value = String(offsetM);
    },
  };
}

function createTrackModeChoice(onChange: (mode: TrackMode) => void): HTMLElement {
  const row = createElement('div', 'settings-row');
  row.setAttribute('role', 'radiogroup');
  row.setAttribute('aria-label', t('settings.track'));
  const choices = createElement('div', 'settings-choices');
  for (const mode of TRACK_MODES) {
    const choice = createElement('label', 'settings-choice');
    const radio = createElement('input', 'settings-radio');
    radio.type = 'radio';
    radio.name = 'track-mode';
    radio.checked = mode === DEFAULT_TRACK_MODE;
    radio.addEventListener('change', () => onChange(mode));
    choice.append(radio, t(`settings.trackModes.${mode}`));
    choices.append(choice);
  }
  row.append(createElement('span', '', t('settings.track')), choices);
  return row;
}
