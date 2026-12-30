import type { Vector } from './previewCamera';

/** Where a paraglider is on its circle and how it is turned. East, north, up, in metres and radians. */
export interface CircleFlight {
  position: Vector;
  /** Around the vertical, from the east, toward the north. */
  yaw: number;
  /** Around the direction of flight, positive to the right. */
  roll: number;
}

/** A left turn around the origin, after the angle `turned`: the paraglider looks ahead and leans into it. */
export function findCircleFlight(turned: number, radius: number, bank: number): CircleFlight {
  return {
    position: [radius * Math.cos(turned), radius * Math.sin(turned), 0],
    yaw: turned + Math.PI / 2,
    roll: -bank,
  };
}
