import type { CameraModes } from '../camera/cameraModes';
import { PLAYBACK_SPEEDS } from '../config';
import { formatTime, t } from '../i18n';
import type { Flight } from '../igc/types';
import type { Player } from '../playback/player';
import { createButton, createElement, setLabel, throttleRefresh } from './dom';
import { drawFlightProfile } from './flightProfile';

// The last character asks for the plain symbol instead of the colored emoji.
const RESTART_SYMBOL = '⏮\uFE0E';
const PLAY_SYMBOL = '▶\uFE0E';
const PAUSE_SYMBOL = '⏸\uFE0E';
const RECORDING_SYMBOL = '⛶';
const SETTINGS_SYMBOL = '⚙\uFE0E';
const CAMERA_SYMBOL = '◎';
const OTHER_FILE_SYMBOL = '+';

export interface ControlBarActions {
  startRecordingMode: () => void;
  toggleSettings: () => void;
  openFilePicker: () => void;
}

export interface ControlBar {
  /** Shows the bar for a new flight. */
  setFlight: (flight: Flight) => void;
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
  const seekSlider = createSeekSlider(player);
  const time = createElement('span', 'control-time');
  const speedSelect = createSpeedSelect(player);
  const camera = createWideButton(CAMERA_SYMBOL, () =>
    cameraModes.setCameraMode(cameraModes.getMode() === 'follow' ? 'free' : 'follow'),
  );
  const otherFile = createWideButton(OTHER_FILE_SYMBOL, actions.openFilePicker);
  otherFile.setText(t('controls.otherFile'));

  bar.append(
    createSymbolButton(RESTART_SYMBOL, t('controls.restart'), () => player.restart()),
    playButton,
    seekSlider.element,
    time,
    speedSelect,
    camera.element,
    createSymbolButton(RECORDING_SYMBOL, t('controls.recordingMode'), actions.startRecordingMode),
    createSymbolButton(SETTINGS_SYMBOL, t('controls.settings'), actions.toggleSettings),
    otherFile.element,
  );
  parent.append(bar);

  const refreshPosition = () => {
    seekSlider.refresh();
    time.textContent = formatTime(player.currentTimeMs());
  };
  const refreshState = () => {
    playButton.textContent = player.isPlaying() ? PAUSE_SYMBOL : PLAY_SYMBOL;
    setLabel(playButton, t(player.isPlaying() ? 'controls.pause' : 'controls.play'));
    speedSelect.value = String(player.speed());
    refreshPosition();
  };
  const refreshCamera = () => {
    const isFollowing = cameraModes.getMode() === 'follow';
    camera.element.classList.toggle('is-following', isFollowing);
    camera.setText(t(isFollowing ? 'controls.releaseCamera' : 'controls.followParaglider'));
  };

  player.onChange(refreshState);
  player.onTick(throttleRefresh(refreshPosition));
  cameraModes.onChange(refreshCamera);
  document.addEventListener('keydown', (event) => {
    if (!bar.hidden) {
      handleSpaceBar(event, player);
    }
  });

  return {
    setFlight(flight) {
      bar.hidden = false;
      seekSlider.setFlight(flight);
      refreshState();
      refreshCamera();
    },
  };
}

function createSymbolButton(
  symbol: string,
  label: string,
  onClick: () => void,
): HTMLButtonElement {
  const button = createButton('control-button', symbol, onClick);
  setLabel(button, label);
  return button;
}

/** Button that shows its text on wide screens, and only a symbol on phones. */
function createWideButton(
  symbol: string,
  onClick: () => void,
): { element: HTMLButtonElement; setText: (text: string) => void } {
  const element = createButton('control-button control-wide', '', onClick);
  const icon = createElement('span', 'control-symbol', symbol);
  icon.setAttribute('aria-hidden', 'true');
  const text = createElement('span', 'control-text');
  element.append(icon, text);
  return {
    element,
    setText(value) {
      text.textContent = value;
      setLabel(element, value);
    },
  };
}

function createSeekSlider(player: Player) {
  const element = createElement('div', 'seek');
  const upcoming = createElement('canvas', 'seek-profile seek-upcoming');
  const elapsed = createElement('canvas', 'seek-profile seek-elapsed');
  const slider = createElement('input', 'seek-slider');
  slider.type = 'range';
  slider.min = '0';
  slider.step = '1';
  setLabel(slider, t('controls.seek'));
  element.append(upcoming, elapsed, slider);

  let flight: Flight | null = null;
  let isHeld = false;
  const showElapsed = () => {
    const ratio = Number(slider.value) / Number(slider.max);
    element.style.setProperty('--elapsed', String(ratio));
    slider.setAttribute('aria-valuetext', formatTime(player.currentTimeMs()));
  };
  const drawProfile = () => {
    if (flight) {
      drawFlightProfile(upcoming, flight);
      drawFlightProfile(elapsed, flight);
    }
  };

  slider.addEventListener('pointerdown', () => {
    isHeld = true;
  });
  for (const type of ['pointerup', 'pointercancel']) {
    slider.addEventListener(type, () => {
      isHeld = false;
    });
  }
  slider.addEventListener('input', () => {
    player.seek(Number(slider.value));
    showElapsed();
  });
  new ResizeObserver(drawProfile).observe(element);

  return {
    element,
    setFlight(newFlight: Flight) {
      flight = newFlight;
      slider.max = String(player.durationSeconds());
      drawProfile();
    },
    refresh() {
      // The clock must not move the slider while the user holds it.
      if (!isHeld) {
        slider.value = String(player.elapsedSeconds());
        showElapsed();
      }
    },
  };
}

function createSpeedSelect(player: Player): HTMLSelectElement {
  const select = createElement('select', 'control-speed');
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
  if (event.code !== 'Space' || event.repeat || isTyping || isOnButton) {
    return;
  }
  event.preventDefault();
  player.togglePlay();
}
