import { CAMERA_MODES, type CameraMode, type CameraModes } from '../camera/cameraModes';
import { PLAYBACK_SPEEDS } from '../config';
import { formatTime, t } from '../i18n';
import type { Flight } from '../igc/types';
import type { Player } from '../playback/player';
import { createButton, createElement, setLabel, throttleRefresh } from './dom';
import { createIcon, type IconName } from './icons';
import { SeekSlider } from './seekSlider';

export interface ControlBarActions {
  showInfo: (isShown: boolean) => void;
  showPlaces: (isShown: boolean) => void;
  startRecordingMode: () => void;
  openSettings: () => void;
  openFilePicker: () => void;
}

export interface ControlBar {
  /** Shows the bar for a flight, new or prepared in another way. */
  setFlight: (flight: Flight, isSameFlight: boolean) => void;
}

/** Creates the playback, camera and file controls, hidden until a flight is loaded. */
export function createControlBar(
  parent: HTMLElement,
  player: Player,
  cameraModes: CameraModes,
  actions: ControlBarActions,
): ControlBar {
  const bar = createElement('div', 'control-bar');
  bar.hidden = true;
  const playButton = createButton('control-button', '', () => player.togglePlay());
  const seekSlider = new SeekSlider(player);
  const time = createElement('span', 'control-time');
  const speedSelect = createSpeedSelect(player);
  const camera = createCameraSelect(cameraModes);

  bar.append(
    createIconButton('restart', t('controls.restart'), () => player.restart()),
    playButton,
    seekSlider.element,
    time,
    speedSelect,
    camera.element,
    createToggleButton('places', false, actions.showPlaces),
    createToggleButton('info', true, actions.showInfo),
    createIconButton('recording', t('controls.recordingMode'), actions.startRecordingMode),
    createIconButton('settings', t('controls.settings'), actions.openSettings),
    createWideButton('otherFile', t('controls.otherFile'), actions.openFilePicker),
  );
  parent.append(bar);

  const refreshPosition = () => {
    seekSlider.refresh();
    time.textContent = formatTime(player.currentTimeMs());
  };
  const refreshState = () => {
    playButton.replaceChildren(createIcon(player.isPlaying() ? 'pause' : 'play'));
    setLabel(playButton, t(player.isPlaying() ? 'controls.pause' : 'controls.play'));
    speedSelect.value = String(player.speed());
    refreshPosition();
  };

  player.onChange(refreshState);
  player.onTick(throttleRefresh(refreshPosition));
  cameraModes.onChange(camera.refresh);
  document.addEventListener('keydown', (event) => {
    if (!bar.hidden) {
      handleSpaceBar(event, player);
    }
  });

  return {
    setFlight(flight, isSameFlight) {
      bar.hidden = false;
      seekSlider.setFlight(flight, isSameFlight);
      refreshState();
      camera.refresh();
    },
  };
}

function createIconButton(
  icon: IconName,
  label: string,
  onClick: () => void,
): HTMLButtonElement {
  const button = createButton('control-button', '', onClick);
  button.append(createIcon(icon));
  setLabel(button, label);
  return button;
}

const TOGGLES = {
  info: {
    icons: { shown: 'infoShown', hidden: 'infoHidden' },
    labels: { shown: 'controls.hideInfo', hidden: 'controls.showInfo' },
  },
  places: {
    icons: { shown: 'placesShown', hidden: 'placesHidden' },
    labels: { shown: 'controls.hidePlaces', hidden: 'controls.showPlaces' },
  },
} as const;

/** Button that shows or hides something on the screen. */
function createToggleButton(
  name: keyof typeof TOGGLES,
  isShownAtStart: boolean,
  show: (isShown: boolean) => void,
): HTMLButtonElement {
  const { icons, labels } = TOGGLES[name];
  let isShown = isShownAtStart;
  const refresh = () => {
    const state = isShown ? 'shown' : 'hidden';
    button.replaceChildren(createIcon(icons[state]));
    setLabel(button, t(labels[state]));
  };
  const button = createButton('control-button', '', () => {
    isShown = !isShown;
    show(isShown);
    refresh();
  });
  refresh();
  return button;
}

/** Button that shows its text on wide screens, and only an icon on phones. */
function createWideButton(
  icon: IconName,
  label: string,
  onClick: () => void,
): HTMLButtonElement {
  const button = createButton('control-button control-wide', '', onClick);
  button.append(createIcon(icon), createElement('span', 'control-text', label));
  setLabel(button, label);
  return button;
}

/** List of camera modes, reduced to the icon of the current one on phones. */
function createCameraSelect(cameraModes: CameraModes) {
  const element = createElement('label', 'control-camera');
  const select = createElement('select', 'control-select');
  setLabel(select, t('controls.camera'));
  for (const mode of CAMERA_MODES) {
    select.add(new Option(t(`controls.cameraModes.${mode}`), mode));
  }
  select.addEventListener('change', () =>
    cameraModes.setCameraMode(select.value as CameraMode),
  );
  let icon = createIcon('follow');
  element.append(icon, select);
  return {
    element,
    refresh() {
      const mode = cameraModes.getMode();
      select.value = mode;
      const newIcon = createIcon(mode);
      icon.replaceWith(newIcon);
      icon = newIcon;
      element.classList.toggle('is-following', mode !== 'free');
    },
  };
}

function createSpeedSelect(player: Player): HTMLSelectElement {
  const select = createElement('select', 'control-select control-speed');
  setLabel(select, t('controls.speed'));
  for (const speed of PLAYBACK_SPEEDS) {
    select.add(new Option(t('controls.speedOption', { speed }), String(speed)));
  }
  select.addEventListener('change', () => player.setSpeed(Number(select.value)));
  return select;
}

function handleSpaceBar(event: KeyboardEvent, player: Player): void {
  const target = event.target;
  const isTyping =
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLInputElement && target.type === 'number');
  // A button reached with the keyboard keeps the usual behavior of the space bar.
  const isOnButton = target instanceof HTMLButtonElement && target.matches(':focus-visible');
  const isInDialog = document.querySelector('dialog[open]') !== null;
  if (event.code !== 'Space' || isInDialog || event.repeat || isTyping || isOnButton) {
    return;
  }
  event.preventDefault();
  player.togglePlay();
}
