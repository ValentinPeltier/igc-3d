import type { Player } from '../playback/player';
import { formatNumber, formatSignedNumber, formatTime, t } from '../i18n';
import { findPointIndex } from '../igc/findPointIndex';
import type { Flight } from '../igc/types';
import { createElement, throttleRefresh } from './dom';

const NO_BREAK_SPACE = '\u00A0';

/** Shows the pilot, and the time, altitude and vertical speed of the current point. */
export class FlightInfo {
  private readonly panel = createElement('dl', 'flight-info');
  private readonly pilot = this.addRow(t('flightInfo.pilot'), 'flight-info-pilot');
  private readonly altitude = this.addRow(t('flightInfo.altitude'), 'flight-info-main');
  private readonly verticalSpeed = this.addRow(t('flightInfo.verticalSpeed'), 'flight-info-main');
  private readonly time = this.addRow(t('flightInfo.time'), '');
  private flight: Flight | null = null;

  constructor(
    parent: HTMLElement,
    private readonly player: Player,
  ) {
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
    this.verticalSpeed.value.textContent = withUnit(
      formatSignedNumber(point.verticalSpeed, 1),
      t('units.metrePerSecond'),
    );
  }

  private addRow(label: string, className: string): { row: HTMLElement; value: HTMLElement } {
    const row = createElement('div', `flight-info-row ${className}`);
    const value = createElement('dd', 'flight-info-value');
    row.append(createElement('dt', 'flight-info-label', label), value);
    this.panel.append(row);
    return { row, value };
  }
}

function withUnit(value: string, unit: string): string {
  return `${value}${NO_BREAK_SPACE}${unit}`;
}
