import type { Message } from '../i18n';

/** One B record of the IGC file, as read. */
export interface IgcFix {
  utcSeconds: number;       // seconds since UTC midnight, 0 to 86399
  latitude: number;         // decimal degrees, negative south
  longitude: number;        // decimal degrees, negative west
  pressureAltitude: number; // metres
  gpsAltitude: number;      // metres
  has3dFix: boolean;        // true when the validity flag is 'A'
}

/** What the file says about the flight, without the lines that are missing or empty. */
export type FlightDetails = Partial<Record<FlightDetail, string>>;

export type FlightDetail =
  | 'pilot'
  | 'passenger'
  | 'glider'
  | 'gliderId'
  | 'competitionId'
  | 'competitionClass'
  | 'club'
  | 'site'
  | 'instrument'
  | 'hardware'
  | 'firmware'
  | 'gps'
  | 'pressureSensor';

export interface IgcHeader {
  date: { day: number; month: number; year: number } | null;
  details: FlightDetails;
}

export interface IgcParseResult {
  header: IgcHeader;
  fixes: IgcFix[];
  skippedLines: number;     // unreadable B records
}

/** A point ready for display. */
export interface FlightPoint {
  timeMs: number;           // milliseconds since epoch, UTC
  latitude: number;
  longitude: number;
  altitude: number;         // metres, before offset
  verticalSpeed: number;    // m/s, averaged
  groundSpeed: number;      // m/s, averaged, wind included
}

export interface Flight {
  points: FlightPoint[];    // at least 2, strictly increasing times
  startMs: number;
  endMs: number;
  hasDate: boolean;         // false when the file has no date: only the time of day is right
  details: FlightDetails;
  altitudeSource: 'gps' | 'pressure';
  warnings: Message[];      // shown to the user through t()
}

/** How a recording is turned into a flight. */
export interface Preparation extends Smoothing {
  startsAtTakeoff: boolean;    // removes what comes before the take-off
  stopsAtLanding: boolean;     // removes what follows the landing
}

/** How the errors and the jolts of the GPS are removed. */
export interface Smoothing {
  pathSeconds: number;         // width of the path smoothing, 0 to keep the raw path
  pathMaxShiftM: number;       // the path never moves away from the GPS points by more than this
  fixesSpikes: boolean;        // removes the sudden altitude errors
  spikeMinSpeedChange: number; // vertical speed change that reveals an error, in m/s
}
