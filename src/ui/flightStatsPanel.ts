import { formatDuration, formatNumber, formatSignedNumber, t } from '../i18n';
import { computeFlightStats, type FlightStats } from '../igc/flightStats';
import type { Flight, FlightDetail, FlightDetails } from '../igc/types';
import { createButton, createElement, setLabel, setText, withUnit } from './dom';
import { createIcon } from './icons';

const KMH_PER_MS = 3.6;
const UNKNOWN = '–';

/** Order of the lines read from the file. */
const DETAILS: readonly FlightDetail[] = [
  'pilot',
  'passenger',
  'glider',
  'gliderId',
  'site',
  'club',
  'competitionId',
  'competitionClass',
  'instrument',
  'hardware',
  'firmware',
  'gps',
  'pressureSensor',
];

type Row = [label: string, value: string | HTMLElement];

/** Statistics of the flight, hidden until the user opens them. */
export class FlightStatsPanel {
  /** An arrow next to the readings, to keep the panel low. */
  readonly button = createButton('stats-button', '', () => this.toggle());
  readonly element = createElement('div', 'stats');
  private readonly height = createElement('span', '', UNKNOWN);

  constructor(private readonly onOpen: () => void) {
    this.button.append(createIcon('chevron'));
    setLabel(this.button, () => t('stats.title'));
    this.button.setAttribute('aria-expanded', 'false');
    this.element.hidden = true;
  }

  isOpen(): boolean {
    return !this.element.hidden;
  }

  setFlight(flight: Flight): void {
    const stats = computeFlightStats(flight.points);
    this.element.replaceChildren(
      createGroup(t('stats.altitude'), [
        [t('stats.heightAboveGround'), this.height],
        [t('stats.takeoff'), metres(stats.takeoffAltitude)],
        [t('stats.maximum'), metres(stats.maxAltitude)],
        [t('stats.landing'), metres(stats.landingAltitude)],
        [t('stats.maxAltitudeGain'), metres(stats.maxAltitudeGain)],
      ]),
      createGroup(t('stats.groundSpeed'), [
        [t('stats.average'), kilometresPerHour(stats.averageSpeed)],
        [t('stats.maximum'), kilometresPerHour(stats.maxSpeed)],
      ]),
      createGroup(t('stats.verticalSpeed'), [
        [t('stats.maxClimb'), metresPerSecond(stats.maxClimb)],
        [t('stats.maxSink'), metresPerSecond(stats.maxSink)],
      ]),
      createGroup(t('stats.flight'), describeFlight(stats)),
      ...createDetails(flight.details),
    );
  }

  /** Shows the current height above the ground, or a dash when the terrain is not loaded. */
  showHeight(heightM: number | null): void {
    setText(this.height, heightM === null ? UNKNOWN : metres(Math.max(heightM, 0)));
  }

  private toggle(): void {
    this.element.hidden = !this.element.hidden;
    this.button.setAttribute('aria-expanded', String(this.isOpen()));
    if (this.isOpen()) {
      this.onOpen();
    }
  }
}

function describeFlight(stats: FlightStats): Row[] {
  const kilometres = formatNumber(stats.distanceM / 1000, 1);
  return [
    [t('stats.duration'), formatDuration(stats.durationS)],
    [t('stats.distance'), withUnit(kilometres, t('units.kilometre'))],
  ];
}

/** What the file says about the pilot, the wing and the instrument. Nothing when it says nothing. */
function createDetails(details: FlightDetails): HTMLElement[] {
  const rows = DETAILS.flatMap((detail): Row[] => {
    const value = details[detail];
    return value ? [[t(`stats.details.${detail}`), value]] : [];
  });
  if (rows.length === 0) {
    return [];
  }
  const group = createGroup(t('stats.file'), rows);
  group.classList.add('stats-details');
  return [group];
}

function createGroup(title: string, rows: Row[]): HTMLElement {
  const group = createElement('section', 'stats-group');
  const list = createElement('dl', 'stats-list');
  for (const [label, content] of rows) {
    const row = createElement('div', 'stats-row');
    const value = createElement('dd', 'stats-value');
    value.append(content);
    row.append(createElement('dt', 'stats-label', label), value);
    list.append(row);
  }
  group.append(createElement('h2', 'stats-title', title), list);
  return group;
}

const metres = (value: number) => withUnit(formatNumber(value, 0), t('units.metre'));
const metresPerSecond = (value: number) =>
  withUnit(formatSignedNumber(value, 1), t('units.metrePerSecond'));
const kilometresPerHour = (value: number) =>
  withUnit(formatNumber(value * KMH_PER_MS, 0), t('units.kilometrePerHour'));
