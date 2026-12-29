import {
  Cartesian3,
  Color,
  type Entity,
  JulianDate,
  LinearApproximation,
  Quaternion,
  SampledPositionProperty,
  SampledProperty,
  TimeInterval,
  TimeIntervalCollection,
  Transforms,
  type Viewer,
} from 'cesium';
import {
  FOLLOW_VIEW_OFFSET,
  PARAGLIDER_MIN_PIXEL_SIZE,
  PARAGLIDER_MODEL_PATH,
} from '../config';
import type { Flight } from '../igc/types';
import { findDirections } from './flightDirection';

let paraglider: Entity | undefined;

/** Adds the paraglider that moves along the track, in place of the previous one. */
export function placeParaglider(viewer: Viewer, flight: Flight, offsetM: number): Entity {
  if (paraglider) {
    viewer.entities.remove(paraglider);
  }

  const start = JulianDate.fromDate(new Date(flight.startMs));
  const stop = JulianDate.fromDate(new Date(flight.endMs));
  paraglider = viewer.entities.add({
    availability: new TimeIntervalCollection([new TimeInterval({ start, stop })]),
    ...createMotion(flight, offsetM),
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

/** Changes the altitude offset of the paraglider. The camera keeps its angle and its zoom. */
export function moveParaglider(flight: Flight, offsetM: number): void {
  if (paraglider) {
    const { position, orientation } = createMotion(flight, offsetM);
    paraglider.position = position;
    paraglider.orientation = orientation;
  }
}

interface Motion {
  position: SampledPositionProperty;
  orientation: SampledProperty;
}

function createMotion(flight: Flight, offsetM: number): Motion {
  const position = new SampledPositionProperty();
  const orientation = new SampledProperty(Quaternion);
  for (const property of [position, orientation]) {
    property.setInterpolationOptions({
      interpolationDegree: 1,
      interpolationAlgorithm: LinearApproximation,
    });
  }
  const positions = flight.points.map((point) =>
    Cartesian3.fromDegrees(point.longitude, point.latitude, point.altitude + offsetM),
  );
  const directions = findDirections(
    positions,
    flight.points.map((point) => point.timeMs),
  );
  flight.points.forEach((point, index) => {
    const time = JulianDate.fromDate(new Date(point.timeMs));
    position.addSample(time, positions[index]!);
    orientation.addSample(time, createOrientation(positions[index]!, directions[index]!));
  });
  return { position, orientation };
}

function createOrientation(position: Cartesian3, direction: Cartesian3): Quaternion {
  const rotation = Transforms.rotationMatrixFromPositionVelocity(position, direction);
  return Quaternion.fromRotationMatrix(rotation);
}
