import { formatNumber, formatSignedNumber, formatTime, t } from '../i18n';
import { findPointIndex } from '../igc/findPointIndex';
import type { Flight } from '../igc/types';
import type { Player } from '../playback/player';
import { createElement, createValueRow, throttleRefresh, withUnit } from './dom';
import { FlightStatsPanel } from './flightStatsPanel';

const KMH_PER_MS = 3.6;

/** Shows the pilot, the values of the current point, and the statistics on demand. */
export class FlightInfo {
  private readonly panel = createElement('div', 'flight-info');
  private readonly values = createElement('dl', 'flight-info-values');
  private readonly pilot = this.addRow(t('flightInfo.pilot'), 'flight-info-pilot');
  private readonly altitude = this.addRow(t('flightInfo.altitude'), 'flight-info-main');
  private readonly verticalSpeed = this.addRow(t('flightInfo.verticalSpeed'), 'flight-info-main');
  private readonly groundSpeed = this.addRow(t('flightInfo.groundSpeed'), 'flight-info-main');
  private readonly time = this.addRow(t('flightInfo.time'), '');
  private readonly stats: FlightStatsPanel;
  private flight: Flight | null = null;

  constructor(
    parent: HTMLElement,
    private readonly player: Player,
    private readonly measureHeight: () => number | null,
  ) {
    this.stats = new FlightStatsPanel(() => this.refresh());
    this.panel.append(this.values, this.stats.button, this.stats.element);
    this.panel.hidden = true;
    parent.append(this.panel);
    player.onChange(() => this.refresh());
    player.onTick(throttleRefresh(() => this.refresh()));
  }

  setFlight(flight: Flight): void {
    this.flight = flight;
    this.pilot.row.hidden = flight.pilot === null;
    this.pilot.value.textContent = flight.pilot;
    this.panel.hidden = false;
    this.stats.setFlight(flight);
    this.refresh();
  }

  private refresh(): void {
    if (!this.flight) {
      return;
    }
    const timeMs = this.player.currentTimeMs();
    const point = this.flight.points[findPointIndex(this.flight.points, timeMs)]!;
    this.time.value.textContent = formatTime(timeMs);
    this.altitude.value.textContent = withUnit(formatNumber(point.altitude, 0), t('units.metre'));
    this.groundSpeed.value.textContent = withUnit(
      formatNumber(point.groundSpeed * KMH_PER_MS, 0),
      t('units.kilometrePerHour'),
    );
    this.verticalSpeed.value.textContent = withUnit(
      formatSignedNumber(point.verticalSpeed, 1),
      t('units.metrePerSecond'),
    );
    if (this.stats.isOpen()) {
      this.stats.showHeight(this.measureHeight());
    }
  }

  private addRow(label: string, className: string): { row: HTMLElement; value: HTMLElement } {
    const row = createValueRow(label, className);
    this.values.append(row.row);
    return row;
  }
}
