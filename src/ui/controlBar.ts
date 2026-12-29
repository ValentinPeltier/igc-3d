import { JulianDate, type Viewer } from 'cesium';
import type { CameraModes } from '../camera/cameraModes';
import { PLAYBACK_SPEEDS, UI_REFRESH_HZ } from '../config';
import { formatTime, t } from '../i18n';
import type { Player } from '../playback/player';

/** Shows the playback and camera controls of the current flight. */
export function createControlBar(
  parent: HTMLElement,
  viewer: Viewer,
  player: Player,
  cameraModes: CameraModes,
): void {
  const bar = document.createElement('div');
  bar.className = 'control-bar';
  const restartButton = createButton('⏮\uFE0E', () => player.restart());
  setLabel(restartButton, t('controls.restart'));
  const playButton = createButton('', () => player.togglePlay());
  const seekSlider = createSeekSlider(player);
  const time = document.createElement('span');
  time.className = 'control-time';
  const speedSelect = createSpeedSelect(player);
  const cameraButton = createButton('', () =>
    cameraModes.setCameraMode(cameraModes.getMode() === 'follow' ? 'free' : 'follow'),
  );
  bar.append(restartButton, playButton, seekSlider.element, time, speedSelect, cameraButton);
  parent.append(bar);

  const refreshPosition = () => {
    seekSlider.refresh();
    time.textContent = formatTime(toTimeMs(viewer));
  };
  const refreshState = () => {
    playButton.textContent = player.isPlaying() ? '⏸\uFE0E' : '▶\uFE0E';
    setLabel(playButton, t(player.isPlaying() ? 'controls.pause' : 'controls.play'));
    speedSelect.value = String(player.speed());
    refreshPosition();
  };
  const refreshCamera = () => {
    const isFollowing = cameraModes.getMode() === 'follow';
    cameraButton.textContent = t(
      isFollowing ? 'controls.releaseCamera' : 'controls.followParaglider',
    );
  };

  player.onChange(refreshState);
  cameraModes.onChange(refreshCamera);
  viewer.clock.onTick.addEventListener(throttle(refreshPosition));
  document.addEventListener('keydown', (event) => handleSpaceBar(event, player));
  refreshState();
  refreshCamera();
}

function createButton(symbol: string, onClick: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = symbol;
  button.addEventListener('click', onClick);
  return button;
}

function setLabel(element: HTMLElement, label: string): void {
  element.setAttribute('aria-label', label);
  element.title = label;
}

function createSeekSlider(player: Player): { element: HTMLInputElement; refresh: () => void } {
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.step = '1';
  setLabel(slider, t('controls.seek'));

  let isHeld = false;
  slider.addEventListener('pointerdown', () => {
    isHeld = true;
  });
  for (const type of ['pointerup', 'pointercancel']) {
    slider.addEventListener(type, () => {
      isHeld = false;
    });
  }
  slider.addEventListener('input', () => player.seek(Number(slider.value)));

  const refresh = () => {
    if (isHeld) {
      return;
    }
    slider.max = String(player.durationSeconds());
    slider.value = String(player.elapsedSeconds());
  };
  return { element: slider, refresh };
}

function createSpeedSelect(player: Player): HTMLSelectElement {
  const select = document.createElement('select');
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
    (target instanceof HTMLInputElement && target.type !== 'range');
  // A button reached with the keyboard keeps the usual behavior of the space bar.
  const isOnButton = target instanceof HTMLButtonElement && target.matches(':focus-visible');
  if (event.code !== 'Space' || event.repeat || isTyping || isOnButton) {
    return;
  }
  event.preventDefault();
  player.togglePlay();
}

function toTimeMs(viewer: Viewer): number {
  return JulianDate.toDate(viewer.clock.currentTime).getTime();
}

function throttle(action: () => void): () => void {
  let lastRunMs = 0;
  return () => {
    const nowMs = performance.now();
    if (nowMs - lastRunMs >= 1000 / UI_REFRESH_HZ) {
      lastRunMs = nowMs;
      action();
    }
  };
}
