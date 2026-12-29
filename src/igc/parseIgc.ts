import { AppError } from '../errors';
import type { IgcFix, IgcHeader, IgcParseResult } from './types';

const DATE_RECORD = /^HFDTE(?:DATE:)?(\d{2})(\d{2})(\d{2})/;
const PILOT_RECORD = /^HFPLT[^:]*:(.*)$/;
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
  return { header: { date: findDate(lines), pilot: findPilot(lines) }, fixes, skippedLines };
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

function findPilot(lines: string[]): string | null {
  return findMatch(lines, PILOT_RECORD)?.[1]?.trim() || null;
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
