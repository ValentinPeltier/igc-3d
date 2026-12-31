import { CAMERA_MODES, type CameraModes } from '../camera/cameraModes';
import { PLAYBACK_SPEEDS, SHOWS_CLOUDS } from '../config';
import { formatDate, formatTime, onLanguageChange, t } from '../i18n';
import type { Flight } from '../igc/types';
import { TRACK_MODES, type TrackMode } from '../map/track';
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
import { createIcon, type IconName } from './icons';
import { SeekSlider } from './seekSlider';
import { createSelect, type Select, type SelectChoice } from './select';

export interface ControlBarActions {
  changeTrackMode: (mode: TrackMode) => void;
  showInfo: (isShown: boolean) => void;
  showPlaces: (isShown: boolean) => void;
  showClouds: (isShown: boolean) => void;
  startFullscreenMode: () => void;
  /** Starts or stops the video, then calls `show` with whether it is recording. */
  toggleVideo: (show: (isRecording: boolean) => void) => void;
  openSettings: () => void;
  openAbout: () => void;
  share: () => void;
  openFilePicker: () => void;
  recenter: () => void;
  lockAngle: (isLocked: boolean) => void;
}

export interface ControlBar {
  /** Selects the part of the track that is shown, which an imported file can also change. */
  setTrackMode: (mode: TrackMode) => void;
  /** Shows the bar for a flight, new or prepared in another way. */
  setFlight: (flight: Flight, isSameFlight: boolean) => void;
  /** Lights the button of the clouds, which the settings can also turn on or off. */
  setCloudsShown: (isShown: boolean) => void;
  /**
   * Says in a bubble that the flight is the demo or comes from a link, and disables the sharing of both: the
   * demo is invented, and a shared flight belongs to the one who sent it.
   */
  setOrigin: (origin: 'file' | 'example' | 'link') => void;
}

/** Creates the playback, camera and file controls, hidden until a flight is loaded. */
export function createControlBar(
  parent: HTMLElement,
  player: Player,
  cameraModes: CameraModes,
  trackMode: TrackMode,
  showsClouds: boolean,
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
  const camera = createIconSelect(
    'camera',
    () => t('controls.camera'),
    CAMERA_MODES.map((mode) => [mode, () => t(`controls.cameraModes.${mode}`)]),
    (mode) => cameraModes.setCameraMode(mode),
  );
  const refreshCamera = () => camera.select(cameraModes.getMode());
  const track = createIconSelect(
    'track',
    () => t('controls.track'),
    TRACK_MODES.map((mode) => [mode, () => t(`controls.trackModes.${mode}`)]),
    actions.changeTrackMode,
  );
  track.select(trackMode);
  const recenter = createIconButton('recenter', () => t('controls.recenter'), actions.recenter);
  const angle = createToggleButton('angle', false, actions.lockAngle).button;
  const clouds = createToggleButton('clouds', showsClouds, actions.showClouds);
  const refreshModeButtons = () => {
    recenter.hidden = cameraModes.getMode() !== 'free';
    angle.hidden = cameraModes.getMode() !== 'follow';
  };

  const share = createIconButton('shareLink', () => t('controls.share'), actions.share);
  const pages = createElement('div', 'control-pages');
  pages.append(
    createToggleButton('info', true, actions.showInfo).button,
    ...(SHOWS_CLOUDS ? [clouds.button] : []),
    createIconButton('fullscreen', () => t('controls.fullscreen'), actions.startFullscreenMode),
    createRecordButton(actions.toggleVideo),
    share,
    createIconButton('otherFile', () => t('controls.otherFile'), actions.openFilePicker),
    createIconButton('settings', () => t('controls.settings'), actions.openSettings),
    createIconButton('about', () => t('controls.about'), actions.openAbout),
  );

  const flightControls = createElement('div', 'control-flight');
  flightControls.append(
    createIconButton('restart', () => t('controls.restart'), () => player.restart()),
    playButton,
    ...speedSelect.elements,
    ...camera.elements,
    recenter,
    angle,
    ...track.elements,
    createToggleButton('places', false, actions.showPlaces).button,
  );
  // Above the bar, out of its lines.
  const badge = createElement('p', 'flight-origin');
  badge.hidden = true;
  bar.append(badge, seekSlider.element, moment, flightControls, pages);
  parent.append(bar);

  const refreshPosition = () => {
    seekSlider.refresh();
    setText(time, formatTime(player.currentTimeMs()));
  };
  const refreshState = () => {
    playButton.replaceChildren(createIcon(player.isPlaying() ? 'pause' : 'play'));
    setLabel(playButton, () => t(player.isPlaying() ? 'controls.pause' : 'controls.play'));
    speedSelect.select(player.speed());
    refreshPosition();
  };

  player.onChange(refreshState);
  onLanguageChange(refreshPosition);
  player.onTick(throttleRefresh(refreshPosition));
  cameraModes.onChange(refreshCamera);
  cameraModes.onChange(refreshModeButtons);
  document.addEventListener('keydown', (event) => {
    if (!bar.hidden) {
      handleSpaceBar(event, player);
    }
  });

  return {
    setCloudsShown: clouds.set,
    setOrigin(origin) {
      const isExample = origin === 'example';
      share.disabled = origin !== 'file';
      setLabel(share, () => t(SHARE_LABELS[origin]));
      badge.hidden = origin === 'file';
      keepTranslated(badge, () => setText(badge, t(isExample ? 'controls.exampleFlight' : 'controls.sharedFlight')));
    },
    setTrackMode: track.select,
    setFlight(flight, isSameFlight) {
      bar.hidden = false;
      keepTranslated(date, () =>
        setText(date, flight.hasDate ? formatDate(flight.startMs) : ''),
      );
      seekSlider.setFlight(flight, isSameFlight);
      refreshState();
      refreshCamera();
      refreshModeButtons();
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

const SHARE_LABELS = {
  file: 'controls.share',
  example: 'controls.shareExample',
  link: 'controls.shareShared',
} as const;

const TOGGLE_LABELS = {
  clouds: { shown: 'controls.hideClouds', hidden: 'controls.showClouds' },
  angle: { shown: 'controls.freeAngle', hidden: 'controls.lockAngle' },
  info: { shown: 'controls.hideInfo', hidden: 'controls.showInfo' },
  places: { shown: 'controls.hidePlaces', hidden: 'controls.showPlaces' },
} as const;

/** Button that shows or hides something on the screen, or turns it on or off, lit while it is on. */
function createToggleButton(
  name: keyof typeof TOGGLE_LABELS,
  isShownAtStart: boolean,
  show: (isShown: boolean) => void,
): { button: HTMLButtonElement; set: (isShown: boolean) => void } {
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
  const set = (next: boolean) => {
    isShown = next;
    refresh();
  };
  return { button, set };
}

/** List of choices, reduced to an icon. */
function createIconSelect<T>(
  icon: IconName,
  label: () => string,
  choices: readonly SelectChoice<T>[],
  onChange: (choice: T) => void,
): Select<T> {
  const select = createSelect('control-button', label, choices, onChange);
  select.elements[0].append(createIcon(icon));
  return select;
}

/** List of the playback speeds, whose button shows the current one. */
function createSpeedSelect(player: Player): Select<number> {
  const describe = (speed: number) => t('controls.speedOption', { speed });
  const { elements, select } = createSelect<number>(
    'control-button control-speed',
    () => t('controls.speed'),
    PLAYBACK_SPEEDS.map((speed) => [speed, () => describe(speed)]),
    (speed) => player.setSpeed(speed),
  );
  const value = createElement('span', '');
  elements[0].append(value, createIcon('chevron'));
  return {
    elements,
    select: (speed) => {
      select(speed);
      keepTranslated(value, () => setText(value, describe(speed)));
    },
  };
}

function handleSpaceBar(event: KeyboardEvent, player: Player): void {
  const target = event.target;
  const isTyping = target instanceof HTMLInputElement && target.type === 'number';
  // A button reached with the keyboard keeps the usual behavior of the space bar.
  const isOnButton = target instanceof HTMLButtonElement && target.matches(':focus-visible');
  const isInDialog = document.querySelector('dialog[open]') !== null;
  if (event.code !== 'Space' || isInDialog || event.repeat || isTyping || isOnButton) {
    return;
  }
  event.preventDefault();
  player.togglePlay();
}
