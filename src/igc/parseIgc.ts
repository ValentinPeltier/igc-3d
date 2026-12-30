import { AppError } from '../errors';
import type { FlightDetail, FlightDetails, IgcFix, IgcHeader, IgcParseResult } from './types';

const DATE_RECORD = /^HFDTE(?:DATE:)?(\d{2})(\d{2})(\d{2})/;
/** Header lines: a source (F, O or P), a code of three letters or digits, a name, then the value after a colon. */
const HEADER_RECORD = /^H[FOP]([A-Z0-9]{3})[^:]*:(.*)$/i;
const DETAIL_CODES: Record<string, FlightDetail> = {
  PLT: 'pilot',
  CM2: 'passenger',
  GTY: 'glider',
  GID: 'gliderId',
  CID: 'competitionId',
  CCL: 'competitionClass',
  CLB: 'club',
  SIT: 'site',
  FTY: 'instrument',
  RHW: 'hardware',
  RFW: 'firmware',
  GPS: 'gps',
  PRS: 'pressureSensor',
};
/** What instruments write when they do not know a value. */
const UNKNOWN_VALUE = /^(?:nil|nkn|ntd|none|not ?set|not ?recorded|unknown|undefined|null|n\/?a|[-?.\s]*)$/i;
const B_RECORD =
  /^B(\d{2})(\d{2})(\d{2})(\d{2})(\d{5})([NS])(\d{3})(\d{5})([EW])([AV])([-\d]\d{4})([-\d]\d{4})/;

/** Reads the text of an IGC file. Throws an AppError when it contains no GPS point. */
export function parseIgc(text: string): IgcParseResult {
  const lines = text.split(/\r?\n/).map((line) => line.trim());
  const fixes: IgcFix[] = [];
  let skippedLines = 0;

  for (const line of lines) {
    if (!line.startsWith('B')) {
      continue;
    }
    const fix = parseFix(line);
    if (fix) {
      fixes.push(fix);
    } else {
      skippedLines += 1;
    }
  }

  if (fixes.length === 0) {
    throw new AppError('errors.noGpsFixes');
  }
  return { header: { date: findDate(lines), details: findDetails(lines) }, fixes, skippedLines };
}

function parseFix(line: string): IgcFix | null {
  const match = B_RECORD.exec(line);
  if (!match) {
    return null;
  }
  const latitude = toDegrees(match[4]!, match[5]!, match[6] === 'S');
  const longitude = toDegrees(match[7]!, match[8]!, match[9] === 'W');
  // Instruments write 0, 0 when they have no position yet.
  if (latitude === 0 && longitude === 0) {
    return null;
  }
  return {
    utcSeconds: Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]),
    latitude,
    longitude,
    has3dFix: match[10] === 'A',
    pressureAltitude: Number.parseInt(match[11]!, 10),
    gpsAltitude: Number.parseInt(match[12]!, 10),
  };
}

function toDegrees(degrees: string, thousandthsOfMinute: string, isNegative: boolean): number {
  const value = Number(degrees) + Number(thousandthsOfMinute) / 60000;
  // Avoids -0 on the equator and the Greenwich meridian.
  return isNegative && value !== 0 ? -value : value;
}

function findDate(lines: string[]): IgcHeader['date'] {
  const match = findMatch(lines, DATE_RECORD);
  if (!match) {
    return null;
  }
  const shortYear = Number(match[3]);
  return {
    day: Number(match[1]),
    month: Number(match[2]),
    year: shortYear < 80 ? 2000 + shortYear : 1900 + shortYear,
  };
}

function findDetails(lines: string[]): FlightDetails {
  const details: FlightDetails = {};
  for (const line of lines) {
    const match = HEADER_RECORD.exec(line);
    const detail = match && DETAIL_CODES[match[1]!.toUpperCase()];
    // Makes and models are often joined by a comma without a space.
    const value = match?.[2]!.trim().replace(/,(?=\S)/g, ', ') ?? '';
    if (detail && !details[detail] && !UNKNOWN_VALUE.test(value)) {
      details[detail] = value;
    }
  }
  return details;
}

function findMatch(lines: string[], pattern: RegExp): RegExpExecArray | null {
  for (const line of lines) {
    const match = pattern.exec(line);
    if (match) {
      return match;
    }
  }
  return null;
}
