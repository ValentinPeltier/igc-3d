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

export interface IgcHeader {
  date: { day: number; month: number; year: number } | null;
  pilot: string | null;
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
}

export interface Flight {
  points: FlightPoint[];    // at least 2, strictly increasing times
  startMs: number;
  endMs: number;
  pilot: string | null;
  altitudeSource: 'gps' | 'pressure';
  warnings: Message[];      // shown to the user through t()
}
