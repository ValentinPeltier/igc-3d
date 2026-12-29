import { formatNumber, formatSignedNumber, t } from '../i18n';
import { findPointIndex } from '../igc/findPointIndex';
import type { Flight } from '../igc/types';
import type { Player } from '../playback/player';
import { createElement, throttleRefresh } from './dom';
import { FlightStatsPanel } from './flightStatsPanel';

const KMH_PER_MS = 3.6;

/** Head-up display: the values of the current point, and the statistics on demand. */
export class FlightInfo {
  private readonly panel = createElement('div', 'flight-info');
  private readonly readings = createElement('dl', 'readings');
  private readonly altitude = this.addReading(t('flightInfo.altitude'), t('units.metre'));
  private readonly vario = this.addReading(t('flightInfo.verticalSpeed'), t('units.metrePerSecond'));
  private readonly speed = this.addReading(t('flightInfo.groundSpeed'), t('units.kilometrePerHour'));
  private readonly pilot = createElement('span', 'flight-info-pilot');
  private readonly stats: FlightStatsPanel;
  private flight: Flight | null = null;
  private isShown = true;

  constructor(
    parent: HTMLElement,
    private readonly player: Player,
    private readonly measureHeight: () => number | null,
  ) {
    this.stats = new FlightStatsPanel(() => this.refresh());
    const details = createElement('div', 'flight-info-details');
    details.append(this.pilot, this.stats.button);
    this.panel.append(this.readings, details, this.stats.element);
    this.panel.hidden = true;
    parent.append(this.panel);
    player.onChange(() => this.refresh());
    player.onTick(throttleRefresh(() => this.refresh()));
  }

  setFlight(flight: Flight): void {
    this.flight = flight;
    this.pilot.textContent = flight.pilot;
    this.panel.hidden = !this.isShown;
    this.stats.setFlight(flight);
    this.refresh();
  }

  /** Shows or hides the panel, including for the next flights. */
  setShown(isShown: boolean): void {
    this.isShown = isShown;
    this.panel.hidden = !isShown || !this.flight;
  }

  private refresh(): void {
    if (!this.flight) {
      return;
    }
    const timeMs = this.player.currentTimeMs();
    const point = this.flight.points[findPointIndex(this.flight.points, timeMs)]!;
    this.altitude.textContent = formatNumber(point.altitude, 0);
    this.vario.textContent = formatSignedNumber(point.verticalSpeed, 1);
    this.speed.textContent = formatNumber(point.groundSpeed * KMH_PER_MS, 0);
    if (this.stats.isOpen()) {
      this.stats.showHeight(this.measureHeight());
    }
  }

  private addReading(label: string, unit: string): HTMLElement {
    const reading = createElement('div', 'reading');
    const value = createElement('dd', 'reading-value');
    const number = createElement('span', 'reading-number');
    value.append(number, createElement('span', 'reading-unit', unit));
    reading.append(createElement('dt', 'reading-label', label), value);
    this.readings.append(reading);
    return number;
  }
}
