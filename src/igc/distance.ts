interface Position {
  latitude: number;
  longitude: number;
}

/** Length of a degree of latitude, in metres. */
export const METRES_PER_DEGREE = 111_320;

/** Horizontal distance between two close positions, in metres. */
export function measureDistance(a: Position, b: Position): number {
  const north = (b.latitude - a.latitude) * METRES_PER_DEGREE;
  const metresPerDegreeEast = METRES_PER_DEGREE * Math.cos((a.latitude * Math.PI) / 180);
  return Math.hypot(north, (b.longitude - a.longitude) * metresPerDegreeEast);
}

/** Distance flown from the first point to each point, in metres. */
export function accumulateDistances(points: readonly Position[]): number[] {
  let total = 0;
  return points.map((point, index) => {
    total += index > 0 ? measureDistance(points[index - 1]!, point) : 0;
    return total;
  });
}
