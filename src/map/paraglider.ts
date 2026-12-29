import {
  Cartesian3,
  Color,
  type Entity,
  JulianDate,
  LinearApproximation,
  SampledPositionProperty,
  TimeInterval,
  TimeIntervalCollection,
  VelocityOrientationProperty,
  type Viewer,
} from 'cesium';
import {
  FOLLOW_VIEW_OFFSET,
  PARAGLIDER_MIN_PIXEL_SIZE,
  PARAGLIDER_MODEL_PATH,
} from '../config';
import type { Flight } from '../igc/types';

let paraglider: Entity | undefined;

/** Adds the paraglider that moves along the track, in place of the previous one. */
export function placeParaglider(
  viewer: Viewer,
  flight: Flight,
  offsetsM: readonly number[],
): Entity {
  if (paraglider) {
    viewer.entities.remove(paraglider);
  }

  const position = new SampledPositionProperty();
  position.setInterpolationOptions({
    interpolationDegree: 1,
    interpolationAlgorithm: LinearApproximation,
  });
  for (const [i, point] of flight.points.entries()) {
    position.addSample(
      JulianDate.fromDate(new Date(point.timeMs)),
      Cartesian3.fromDegrees(point.longitude, point.latitude, point.altitude + offsetsM[i]!),
    );
  }

  const start = JulianDate.fromDate(new Date(flight.startMs));
  const stop = JulianDate.fromDate(new Date(flight.endMs));
  paraglider = viewer.entities.add({
    availability: new TimeIntervalCollection([new TimeInterval({ start, stop })]),
    position,
    orientation: new VelocityOrientationProperty(position),
    viewFrom: new Cartesian3(
      FOLLOW_VIEW_OFFSET.east,
      FOLLOW_VIEW_OFFSET.north,
      FOLLOW_VIEW_OFFSET.up,
    ),
    ...(PARAGLIDER_MODEL_PATH
      ? { model: { uri: PARAGLIDER_MODEL_PATH, minimumPixelSize: PARAGLIDER_MIN_PIXEL_SIZE } }
      : {
          point: {
            pixelSize: 14,
            color: Color.YELLOW,
            outlineColor: Color.BLACK,
            outlineWidth: 2,
          },
        }),
  });
  return paraglider;
}
