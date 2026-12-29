import {
  ArcType,
  BoundingSphere,
  Cartesian3,
  Color,
  GeometryInstance,
  PolylineColorAppearance,
  PolylineGeometry,
  Primitive,
  type Viewer,
} from 'cesium';
import { TRACK_WIDTH_PX } from '../config';
import type { Flight } from '../igc/types';
import { varioColor } from './varioColors';

const MIN_POINT_DISTANCE_M = 0.05;

let trackPrimitive: Primitive | undefined;
let boundingSphere: BoundingSphere | undefined;

/** Draws the flight in the air, colored by vertical speed, in place of the previous one. */
export function drawTrack(viewer: Viewer, flight: Flight, offsetsM: readonly number[]): void {
  if (trackPrimitive) {
    viewer.scene.primitives.remove(trackPrimitive);
    trackPrimitive = undefined;
  }

  const { positions, colors } = createVertices(flight, offsetsM);
  boundingSphere = BoundingSphere.fromPoints(positions);
  // A line needs two distinct points: a recording that never moves has none.
  if (positions.length < 2) {
    return;
  }

  trackPrimitive = new Primitive({
    geometryInstances: new GeometryInstance({
      geometry: new PolylineGeometry({
        positions,
        colors,
        colorsPerVertex: true,
        width: TRACK_WIDTH_PX,
        arcType: ArcType.NONE,
      }),
    }),
    appearance: new PolylineColorAppearance(),
  });
  viewer.scene.primitives.add(trackPrimitive);
}

/** Returns the sphere around the current track, used to frame it. */
export function getTrackBoundingSphere(): BoundingSphere | undefined {
  return boundingSphere;
}

function createVertices(
  flight: Flight,
  offsetsM: readonly number[],
): { positions: Cartesian3[]; colors: Color[] } {
  const positions: Cartesian3[] = [];
  const colors: Color[] = [];
  for (const [i, point] of flight.points.entries()) {
    const position = Cartesian3.fromDegrees(
      point.longitude,
      point.latitude,
      point.altitude + offsetsM[i]!,
    );
    const previous = positions[positions.length - 1];
    // Cesium drops nearly identical positions but not their colors, which would shift the gradient.
    if (previous && Cartesian3.distance(previous, position) < MIN_POINT_DISTANCE_M) {
      continue;
    }
    const { r, g, b } = varioColor(point.verticalSpeed);
    positions.push(position);
    colors.push(new Color(r, g, b, 1));
  }
  return { positions, colors };
}
