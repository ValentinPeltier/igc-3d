import { DEFAULT_PREPARATION, VARIO_WINDOW_S } from '../config';
import { AppError } from '../errors';
import type { Message } from '../i18n';
import { accumulateDistances } from './distance';
import { findLanding, findTakeoff } from './landing';
import { smoothAltitudeSpikes } from './smoothAltitude';
import { smoothPath } from './smoothPath';
import type {
  Flight,
  FlightPoint,
  IgcFix,
  IgcHeader,
  IgcParseResult,
  Preparation,
} from './types';

const DAY_S = 86400;
const HALF_DAY_S = DAY_S / 2;
const MIN_GPS_ALTITUDE_RATIO = 0.9;

type TimedFix = IgcFix & { timeMs: number };
type TimedPoint = Omit<FlightPoint, 'verticalSpeed' | 'groundSpeed'>;

/** Turns the raw points of an IGC file into a flight ready for display. */
export function prepareFlight(
  result: IgcParseResult,
  preparation: Preparation = DEFAULT_PREPARATION,
): Flight {
  const warnings: Message[] = [];
  if (!result.header.date) {
    warnings.push({ key: 'warnings.missingDate' });
  }

  const fixes = removeDuplicates(addTimes(result.fixes, result.header.date));
  if (fixes.length < 2) {
    throw new AppError('errors.notEnoughPoints');
  }

  const altitudeSource = chooseAltitudeSource(fixes);
  if (altitudeSource === 'pressure') {
    warnings.push({ key: 'warnings.pressureAltitudeUsed' });
  }
  if (result.skippedLines === 1) {
    warnings.push({ key: 'warnings.skippedLine' });
  } else if (result.skippedLines > 1) {
    warnings.push({ key: 'warnings.skippedLines', params: { count: result.skippedLines } });
  }

  const rawPoints = fixes.map((fix) => toPoint(fix, altitudeSource));
  const correctedPoints = preparation.fixesSpikes
    ? smoothAltitudeSpikes(rawPoints, preparation.spikeMinSpeedChange)
    : rawPoints;
  const recorded = addSpeeds(smoothPath(correctedPoints, preparation));
  const points = recorded.slice(
    preparation.startsAtTakeoff ? findTakeoff(recorded) : 0,
    preparation.stopsAtLanding ? findLanding(recorded) + 1 : recorded.length,
  );
  return {
    points,
    startMs: points[0]!.timeMs,
    endMs: points[points.length - 1]!.timeMs,
    hasDate: result.header.date !== null,
    details: result.header.details,
    altitudeSource,
    warnings,
  };
}

function addTimes(fixes: IgcFix[], date: IgcHeader['date']): TimedFix[] {
  const { year, month, day } = date ?? { year: 2000, month: 1, day: 1 };
  const midnightMs = Date.UTC(year, month - 1, day);
  let dayOffsetSeconds = 0;
  let previousSeconds = Number.NEGATIVE_INFINITY;

  return fixes.map((fix) => {
    // A large step back in time means that the flight went past midnight UTC.
    if (fix.utcSeconds + dayOffsetSeconds < previousSeconds - HALF_DAY_S) {
      dayOffsetSeconds += DAY_S;
    }
    const seconds = fix.utcSeconds + dayOffsetSeconds;
    previousSeconds = seconds;
    return { ...fix, timeMs: midnightMs + seconds * 1000 };
  });
}

function removeDuplicates(fixes: TimedFix[]): TimedFix[] {
  let lastTimeMs = Number.NEGATIVE_INFINITY;
  return fixes.filter((fix) => {
    if (fix.timeMs <= lastTimeMs) {
      return false;
    }
    lastTimeMs = fix.timeMs;
    return true;
  });
}

function chooseAltitudeSource(fixes: IgcFix[]): Flight['altitudeSource'] {
  const withGpsAltitude = fixes.filter((fix) => fix.gpsAltitude !== 0).length;
  return withGpsAltitude >= fixes.length * MIN_GPS_ALTITUDE_RATIO ? 'gps' : 'pressure';
}

function toPoint(fix: TimedFix, source: Flight['altitudeSource']): TimedPoint {
  return {
    timeMs: fix.timeMs,
    latitude: fix.latitude,
    longitude: fix.longitude,
    altitude: source === 'gps' ? fix.gpsAltitude : fix.pressureAltitude,
  };
}

function addSpeeds(points: TimedPoint[]): FlightPoint[] {
  const halfWindowMs = (VARIO_WINDOW_S * 1000) / 2;
  const distances = accumulateDistances(points);
  let from = 0;
  let to = 0;
  return points.map((point) => {
    while (points[from]!.timeMs < point.timeMs - halfWindowMs) {
      from += 1;
    }
    while (to + 1 < points.length && points[to + 1]!.timeMs <= point.timeMs + halfWindowMs) {
      to += 1;
    }
    const a = points[from]!;
    const b = points[to]!;
    const durationS = (b.timeMs - a.timeMs) / 1000;
    if (durationS === 0) {
      return { ...point, verticalSpeed: 0, groundSpeed: 0 };
    }
    return {
      ...point,
      verticalSpeed: (b.altitude - a.altitude) / durationS,
      groundSpeed: (distances[to]! - distances[from]!) / durationS,
    };
  });
}
