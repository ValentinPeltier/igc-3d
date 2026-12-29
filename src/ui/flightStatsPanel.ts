import { formatDuration, formatNumber, formatSignedNumber, t } from '../i18n';
import { computeFlightStats, type FlightStats } from '../igc/flightStats';
import type { Flight } from '../igc/types';
import { createButton, createElement, createValueRow, withUnit } from './dom';
import { createIcon } from './icons';

const KMH_PER_MS = 3.6;
const UNKNOWN = '–';

/** Statistics of the flight, hidden until the user opens them. */
export class FlightStatsPanel {
  readonly button = createButton('stats-button', t('stats.title'), () => this.toggle());
  readonly element = createElement('dl', 'stats');
  private readonly height = createValueRow(t('stats.heightAboveGround'));
  private readonly rows = createElement('div', 'stats-rows');

  constructor(private readonly onOpen: () => void) {
    this.button.append(createIcon('chevron'));
    this.button.setAttribute('aria-expanded', 'false');
    this.element.hidden = true;
    this.rows.append(this.height.row);
    this.element.append(this.rows);
  }

  isOpen(): boolean {
    return !this.element.hidden;
  }

  setFlight(flight: Flight): void {
    const rows = describeStats(computeFlightStats(flight.points)).map(([label, value]) => {
      const row = createValueRow(label);
      row.value.textContent = value;
      return row.row;
    });
    this.rows.replaceChildren(this.height.row, ...rows);
  }

  /** Shows the current height above the ground, or a dash when the terrain is not loaded. */
  showHeight(heightM: number | null): void {
    this.height.value.textContent = heightM === null ? UNKNOWN : metres(Math.max(heightM, 0));
  }

  private toggle(): void {
    this.element.hidden = !this.element.hidden;
    this.button.setAttribute('aria-expanded', String(this.isOpen()));
    if (this.isOpen()) {
      this.onOpen();
    }
  }
}

function describeStats(stats: FlightStats): [label: string, value: string][] {
  return [
    [t('stats.duration'), formatDuration(stats.durationS)],
    [
      t('stats.distance'),
      withUnit(formatNumber(stats.distanceM / 1000, 1), t('units.kilometre')),
    ],
    [t('stats.averageSpeed'), kilometresPerHour(stats.averageSpeed)],
    [t('stats.maxSpeed'), kilometresPerHour(stats.maxSpeed)],
    [t('stats.maxAltitude'), metres(stats.maxAltitude)],
    [t('stats.takeoffAltitude'), metres(stats.takeoffAltitude)],
    [t('stats.landingAltitude'), metres(stats.landingAltitude)],
    [t('stats.maxAltitudeGain'), metres(stats.maxAltitudeGain)],
    [t('stats.maxClimb'), metresPerSecond(stats.maxClimb)],
    [t('stats.maxSink'), metresPerSecond(stats.maxSink)],
  ];
}

const metres = (value: number) => withUnit(formatNumber(value, 0), t('units.metre'));
const metresPerSecond = (value: number) =>
  withUnit(formatSignedNumber(value, 1), t('units.metrePerSecond'));
const kilometresPerHour = (value: number) =>
  withUnit(formatNumber(value * KMH_PER_MS, 0), t('units.kilometrePerHour'));
