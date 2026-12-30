import { CAMERA_MODES, type CameraMode, type CameraModes } from '../camera/cameraModes';
import { PLAYBACK_SPEEDS } from '../config';
import { formatDate, formatTime, onLanguageChange, t } from '../i18n';
import type { Flight } from '../igc/types';
import type { Player } from '../playback/player';
import {
  createButton,
  createElement,
  createIconButton,
  keepTranslated,
  setLabel,
  setText,
  throttleRefresh,
} from './dom';
import { createIcon } from './icons';
import { SeekSlider } from './seekSlider';

export interface ControlBarActions {
  showInfo: (isShown: boolean) => void;
  showPlaces: (isShown: boolean) => void;
  startFullscreenMode: () => void;
  /** Starts or stops the video, then calls `show` with whether it is recording. */
  toggleVideo: (show: (isRecording: boolean) => void) => void;
  openSettings: () => void;
  openAbout: () => void;
  openFilePicker: () => void;
  recenter: () => void;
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
  const date = createElement('span', 'control-date');
  const moment = createElement('div', 'control-moment');
  moment.append(time, date);
  const speedSelect = createSpeedSelect(player);
  const camera = createCameraSelect(cameraModes);
  const recenter = createIconButton('recenter', () => t('controls.recenter'), actions.recenter);
  const refreshRecenter = () => {
    recenter.hidden = cameraModes.getMode() !== 'free';
  };

  const pages = createElement('div', 'control-pages');
  pages.append(
    createRecordButton(actions.toggleVideo),
    createIconButton('otherFile', () => t('controls.otherFile'), actions.openFilePicker),
    createIconButton('settings', () => t('controls.settings'), actions.openSettings),
    createIconButton('about', () => t('controls.about'), actions.openAbout),
  );

  bar.append(
    createIconButton('restart', () => t('controls.restart'), () => player.restart()),
    playButton,
    seekSlider.element,
    moment,
    speedSelect,
    camera.element,
    recenter,
    createToggleButton('places', false, actions.showPlaces),
    createToggleButton('info', true, actions.showInfo),
    createIconButton('fullscreen', () => t('controls.fullscreen'), actions.startFullscreenMode),
    pages,
  );
  parent.append(bar);

  const refreshPosition = () => {
    seekSlider.refresh();
    setText(time, formatTime(player.currentTimeMs()));
  };
  const refreshState = () => {
    playButton.replaceChildren(createIcon(player.isPlaying() ? 'pause' : 'play'));
    setLabel(playButton, () => t(player.isPlaying() ? 'controls.pause' : 'controls.play'));
    speedSelect.value = String(player.speed());
    refreshPosition();
  };

  player.onChange(refreshState);
  onLanguageChange(refreshPosition);
  player.onTick(throttleRefresh(refreshPosition));
  cameraModes.onChange(camera.refresh);
  cameraModes.onChange(refreshRecenter);
  document.addEventListener('keydown', (event) => {
    if (!bar.hidden) {
      handleSpaceBar(event, player);
    }
  });

  return {
    setFlight(flight, isSameFlight) {
      bar.hidden = false;
      keepTranslated(date, () =>
        setText(date, flight.hasDate ? formatDate(flight.startMs) : ''),
      );
      seekSlider.setFlight(flight, isSameFlight);
      refreshState();
      camera.refresh();
      refreshRecenter();
    },
  };
}

/** Starts the video, then shows how to stop it. */
function createRecordButton(toggle: ControlBarActions['toggleVideo']): HTMLButtonElement {
  const button = createButton('control-button', '', () => toggle(show));
  const show = (isRecording: boolean) => {
    button.classList.toggle('is-recording', isRecording);
    button.replaceChildren(createIcon(isRecording ? 'stop' : 'record'));
    setLabel(button, () => t(isRecording ? 'controls.stopVideo' : 'controls.recordVideo'));
  };
  show(false);
  return button;
}

const TOGGLE_LABELS = {
  info: { shown: 'controls.hideInfo', hidden: 'controls.showInfo' },
  places: { shown: 'controls.hidePlaces', hidden: 'controls.showPlaces' },
} as const;

/** Button that shows or hides something on the screen, lit while it is shown. */
function createToggleButton(
  name: keyof typeof TOGGLE_LABELS,
  isShownAtStart: boolean,
  show: (isShown: boolean) => void,
): HTMLButtonElement {
  let isShown = isShownAtStart;
  const refresh = () => {
    button.classList.toggle('is-active', isShown);
    setLabel(button, () => t(TOGGLE_LABELS[name][isShown ? 'shown' : 'hidden']));
  };
  const button = createButton('control-button', '', () => {
    isShown = !isShown;
    show(isShown);
    refresh();
  });
  button.append(createIcon(name));
  refresh();
  return button;
}

/** List of camera modes, reduced to an icon. */
function createCameraSelect(cameraModes: CameraModes) {
  const element = createElement('label', 'control-camera');
  const select = createElement('select', 'control-select');
  setLabel(select, () => t('controls.camera'));
  for (const mode of CAMERA_MODES) {
    select.add(createOption(() => t(`controls.cameraModes.${mode}`), mode));
  }
  select.addEventListener('change', () =>
    cameraModes.setCameraMode(select.value as CameraMode),
  );
  element.append(createIcon('view'), select);
  return {
    element,
    refresh() {
      select.value = cameraModes.getMode();
    },
  };
}

function createOption(text: () => string, value: string): HTMLOptionElement {
  const option = new Option('', value);
  keepTranslated(option, () => (option.text = text()));
  return option;
}

function createSpeedSelect(player: Player): HTMLSelectElement {
  const select = createElement('select', 'control-select control-speed');
  setLabel(select, () => t('controls.speed'));
  for (const speed of PLAYBACK_SPEEDS) {
    select.add(createOption(() => t('controls.speedOption', { speed }), String(speed)));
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
