import { MANUAL_OFFSET_MAX_M, MANUAL_OFFSET_MIN_M } from '../config';
import { t } from '../i18n';
import { createElement } from './dom';

const OFFSET_STEP_M = 5;

export interface SettingsPanel {
  toggle: () => void;
  /** Shows the offset computed for a new flight. */
  setOffset: (offsetM: number) => void;
}

/** Creates the panel that changes the altitude of the track by hand. */
export function createSettingsPanel(
  parent: HTMLElement,
  onOffsetChange: (offsetM: number) => void,
): SettingsPanel {
  const panel = createElement('div', 'settings-panel');
  panel.hidden = true;
  const label = createElement('label', 'settings-label', t('settings.altitudeOffset'));
  const input = createElement('input', 'settings-input');
  input.type = 'number';
  input.step = String(OFFSET_STEP_M);
  input.min = String(MANUAL_OFFSET_MIN_M);
  input.max = String(MANUAL_OFFSET_MAX_M);
  label.append(input);
  panel.append(label);
  parent.append(panel);

  input.addEventListener('input', () => {
    const value = Math.round(input.valueAsNumber);
    // The field is empty or incomplete while the user types.
    if (Number.isFinite(value)) {
      onOffsetChange(Math.min(Math.max(value, MANUAL_OFFSET_MIN_M), MANUAL_OFFSET_MAX_M));
    }
  });

  return {
    toggle() {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) {
        input.focus();
      }
    },
    setOffset(offsetM) {
      input.value = String(offsetM);
    },
  };
}
