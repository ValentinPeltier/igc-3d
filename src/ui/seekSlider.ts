import { PROFILE_WHEEL_ZOOM } from '../config';
import { formatTime, t } from '../i18n';
import type { Flight } from '../igc/types';
import type { Player } from '../playback/player';
import { createElement, setLabel } from './dom';
import { onDoubleTap } from './doubleTap';
import { copyFlightProfile, drawFlightProfile } from './flightProfile';
import { panWindow, type ProfileWindow, revealTime, zoomWindow } from './profileWindow';

const WHEEL_NOTCH_PX = 100;

/** The slider that chooses the moment of the flight, drawn as its altitude profile. */
export class SeekSlider {
  readonly element = createElement('div', 'seek');
  private readonly upcoming = createElement('canvas', 'seek-profile seek-upcoming');
  private readonly elapsed = createElement('canvas', 'seek-profile seek-elapsed');
  private readonly overview = createElement('div', 'seek-overview');
  private readonly slider = createElement('input', 'seek-slider');
  private readonly touches = new Map<number, number>();
  private flight: Flight | null = null;
  private window: ProfileWindow = { start: 0, end: 1 };
  private isHeld = false;
  private isPinching = false;
  private timeBeforeTouch = 0;

  constructor(private readonly player: Player) {
    this.slider.type = 'range';
    this.slider.step = 'any';
    setLabel(this.slider, () => t('controls.seek'));
    this.element.append(this.upcoming, this.elapsed, this.slider, this.overview);
    this.listenToSlider();
    this.listenToPinch();
    this.element.addEventListener('wheel', (event) => this.onWheel(event), { passive: false });
    onDoubleTap(this.element, () => this.showWholeFlight());
    new ResizeObserver(() => this.draw()).observe(this.element);
  }

  /** Shows a flight. `keepsZoom` is for the same flight, prepared in another way. */
  setFlight(flight: Flight, keepsZoom: boolean): void {
    const isZoomed = !this.overview.hidden;
    this.flight = flight;
    if (keepsZoom && isZoomed) {
      // The flight may have become shorter.
      this.setWindow(panWindow(this.window, 0, this.player.durationSeconds()));
      this.draw();
    } else {
      this.showWholeFlight();
    }
  }

  /** Moves the cursor to the current time of the player. */
  refresh(): void {
    const time = this.player.elapsedSeconds();
    // The clock must not move the slider while the user holds it.
    if (this.isHeld) {
      return;
    }
    if (this.player.isPlaying()) {
      this.setWindow(revealTime(this.window, time, this.player.durationSeconds()));
    }
    this.slider.value = String(time);
    this.showElapsed();
  }

  private showWholeFlight(): void {
    this.setWindow({ start: 0, end: this.player.durationSeconds() });
    this.draw();
  }

  private setWindow(window: ProfileWindow): void {
    if (window.start === this.window.start && window.end === this.window.end) {
      return;
    }
    this.window = window;
    this.slider.min = String(window.start);
    this.slider.max = String(window.end);
    this.slider.value = String(this.player.elapsedSeconds());
    this.draw();
    this.showElapsed();
  }

  private draw(): void {
    if (!this.flight) {
      return;
    }
    drawFlightProfile(this.upcoming, this.flight, this.window);
    copyFlightProfile(this.upcoming, this.elapsed);
    const duration = this.player.durationSeconds();
    const { start, end } = this.window;
    this.overview.hidden = end - start >= duration;
    this.overview.style.setProperty('--from', String(start / duration));
    this.overview.style.setProperty('--share', String((end - start) / duration));
  }

  private showElapsed(): void {
    const time = this.player.elapsedSeconds();
    const { start, end } = this.window;
    const ratio = Math.min(Math.max((time - start) / (end - start), 0), 1);
    this.element.style.setProperty('--elapsed', String(ratio));
    // After zooming elsewhere, the browser would leave the cursor at the edge, at a wrong time.
    this.element.classList.toggle('is-elsewhere', time < start - 1 || time > end + 1);
    this.slider.setAttribute('aria-valuetext', formatTime(this.player.currentTimeMs()));
  }

  private listenToSlider(): void {
    this.slider.addEventListener('pointerdown', () => {
      this.isHeld = true;
    });
    for (const type of ['pointerup', 'pointercancel']) {
      this.slider.addEventListener(type, () => {
        this.isHeld = false;
      });
    }
    this.slider.addEventListener('input', () => {
      if (!this.isPinching) {
        this.player.seek(Number(this.slider.value));
        this.showElapsed();
      }
    });
  }

  private listenToPinch(): void {
    // Before the slider, which seeks as soon as the first finger touches it.
    this.element.addEventListener('pointerdown', (event) => this.onTouchStart(event), {
      capture: true,
    });
    this.element.addEventListener('pointermove', (event) => this.onTouchMove(event));
    for (const type of ['pointerup', 'pointercancel'] as const) {
      this.element.addEventListener(type, (event) => {
        this.touches.delete(event.pointerId);
        if (this.touches.size === 0) {
          this.isPinching = false;
          this.isHeld = false;
          this.refresh();
        }
      });
    }
  }

  private onTouchStart(event: PointerEvent): void {
    if (event.pointerType !== 'touch') {
      return;
    }
    if (this.touches.size === 0) {
      this.timeBeforeTouch = this.player.elapsedSeconds();
    }
    this.touches.set(event.pointerId, event.clientX);
    if (this.touches.size === 2 && !this.isPinching) {
      this.isPinching = true;
      // Cancels the move that the first finger caused.
      this.player.seek(this.timeBeforeTouch);
    }
  }

  private onTouchMove(event: PointerEvent): void {
    if (!this.touches.has(event.pointerId)) {
      return;
    }
    const before = this.measureFingers();
    this.touches.set(event.pointerId, event.clientX);
    const after = this.measureFingers();
    if (!before || !after) {
      return;
    }
    const duration = this.player.durationSeconds();
    const moved = panWindow(this.window, before.middle - after.middle, duration);
    this.setWindow(zoomWindow(moved, after.gap / before.gap, after.middle, duration));
  }

  /** Middle and gap of the two fingers, as shares of the width of the profile. */
  private measureFingers(): { middle: number; gap: number } | null {
    const [a, b] = [...this.touches.values()];
    if (a === undefined || b === undefined || this.touches.size !== 2) {
      return null;
    }
    const { left, width } = this.element.getBoundingClientRect();
    // Fingers one above the other would give a gap of zero.
    return { middle: ((a + b) / 2 - left) / width, gap: Math.max(Math.abs(a - b), 20) / width };
  }

  private onWheel(event: WheelEvent): void {
    event.preventDefault();
    const { left, width } = this.element.getBoundingClientRect();
    const duration = this.player.durationSeconds();
    const isSideways = Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey;
    if (isSideways) {
      const moved = (event.deltaX || event.deltaY) / width;
      this.setWindow(panWindow(this.window, moved, duration));
      return;
    }
    const pixels =
      event.deltaMode === WheelEvent.DOM_DELTA_PIXEL
        ? event.deltaY
        : Math.sign(event.deltaY) * WHEEL_NOTCH_PX;
    const factor = PROFILE_WHEEL_ZOOM ** (-pixels / WHEEL_NOTCH_PX);
    this.setWindow(zoomWindow(this.window, factor, (event.clientX - left) / width, duration));
  }
}
