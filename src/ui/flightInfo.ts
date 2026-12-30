import { UI_REFRESH_HZ } from '../config';
import { formatNumber, formatSignedNumber, onLanguageChange, t } from '../i18n';
import { findPointIndex } from '../igc/findPointIndex';
import type { Flight } from '../igc/types';
import type { Player } from '../playback/player';
import { createElement, setText, type Text, throttleRefresh } from './dom';
import { FlightStatsPanel } from './flightStatsPanel';

const KMH_PER_MS = 3.6;
/*
 * The height above the ground is slow to measure, as it reads the triangles of the terrain. While the
 * user drags the slider, it keeps the pace of the other values. While the time stands still, it only
 * changes when a finer terrain arrives.
 */
const MOVING_HEIGHT_DELAY_MS = 900 / UI_REFRESH_HZ;
const STILL_HEIGHT_DELAY_MS = 1000;

/** Head-up display: the values of the current point, and the statistics on demand. */
export class FlightInfo {
  readonly element = createElement('div', 'flight-info');
  private readonly readings = createElement('dl', 'readings');
  private readonly altitude = this.addReading(() => t('flightInfo.altitude'), () => t('units.metre'));
  private readonly vario = this.addReading(() => t('flightInfo.verticalSpeed'), () => t('units.metrePerSecond'));
  private readonly speed = this.addReading(() => t('flightInfo.groundSpeed'), () => t('units.kilometrePerHour'));
  private readonly stats: FlightStatsPanel;
  private flight: Flight | null = null;
  private isShown = true;
  private isRecorded = false;
  private heightTimeMs = 0;
  private heightMeasuredMs = -Infinity;

  constructor(
    parent: HTMLElement,
    private readonly player: Player,
    private readonly measureHeight: () => number | null,
  ) {
    this.stats = new FlightStatsPanel(() => {
      this.heightMeasuredMs = -Infinity;
      this.refresh();
    });
    const row = createElement('div', 'flight-info-row');
    row.append(this.readings, this.stats.button);
    this.element.append(row, this.stats.element);
    this.element.hidden = true;
    parent.append(this.element);
    player.onChange(() => this.refresh());
    player.onTick(throttleRefresh(() => this.refresh()));
    onLanguageChange(() => this.flight && this.setFlight(this.flight));
  }

  setFlight(flight: Flight): void {
    this.flight = flight;
    this.heightMeasuredMs = -Infinity;
    this.stats.setFlight(flight);
    this.layOut();
    this.refresh();
  }

  /** Shows or hides the panel, including for the next flights. */
  setShown(isShown: boolean): void {
    this.isShown = isShown;
    this.layOut();
  }

  /** While a video shows the panel, it stays laid out, unseen if the user has hidden it. */
  setRecorded(isRecorded: boolean): void {
    this.isRecorded = isRecorded;
    this.layOut();
  }

  private layOut(): void {
    this.element.hidden = !this.flight || !(this.isShown || this.isRecorded);
    this.element.classList.toggle('is-concealed', !this.isShown && this.isRecorded);
  }

  private refresh(): void {
    if (!this.flight) {
      return;
    }
    const timeMs = this.player.currentTimeMs();
    const point = this.flight.points[findPointIndex(this.flight.points, timeMs)]!;
    setText(this.altitude, formatNumber(point.altitude, 0));
    setText(this.vario, formatSignedNumber(point.verticalSpeed, 1));
    setText(this.speed, formatNumber(point.groundSpeed * KMH_PER_MS, 0));
    if (this.stats.isOpen()) {
      this.refreshHeight(timeMs);
    }
  }

  private refreshHeight(timeMs: number): void {
    const nowMs = performance.now();
    const delayMs = timeMs === this.heightTimeMs ? STILL_HEIGHT_DELAY_MS : MOVING_HEIGHT_DELAY_MS;
    if (nowMs - this.heightMeasuredMs >= delayMs) {
      this.heightTimeMs = timeMs;
      this.heightMeasuredMs = nowMs;
      this.stats.showHeight(this.measureHeight());
    }
  }

  private addReading(label: Text, unit: Text): HTMLElement {
    const reading = createElement('div', 'reading');
    const value = createElement('dd', 'reading-value');
    const number = createElement('span', 'reading-number');
    value.append(number, createElement('span', 'reading-unit', unit));
    reading.append(createElement('dt', 'reading-label', label), value);
    this.readings.append(reading);
    return number;
  }
}
