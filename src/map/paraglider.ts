import {
  Cartesian2,
  Cartesian3,
  Color,
  Ellipsoid,
  type Entity,
  JulianDate,
  LinearApproximation,
  Matrix3,
  ModelGraphics,
  NodeTransformationProperty,
  PointGraphics,
  PropertyBag,
  Quaternion,
  SampledPositionProperty,
  SampledProperty,
  TimeInterval,
  TimeIntervalCollection,
  Transforms,
  type PerspectiveFrustum,
  type Viewer,
} from 'cesium';
import {
  DEFAULT_MODEL_LOOK,
  FOLLOW_TARGET_HEIGHT_M,
  PARAGLIDER_MIN_PIXEL_SIZE,
  PARAGLIDER_RADIUS_M,
} from '../config';
import type { Flight } from '../igc/types';
import { findDirections } from './flightDirection';

/** Parts of the model that would block the view from the eyes of the pilot. */
const HEAD_NODES = ['helmet', 'head'];
/** Not 0, which would make the matrices of the model impossible to invert. */
const HIDDEN_SCALE = 0.001;

/** How the 3D model of the paraglider is drawn. */
export interface ModelLook {
  showsModel: boolean;
  /** Keeps it visible from far away, larger than it is. */
  scalesModel: boolean;
  modelSize: number; // percentage of the real size
}

/** The paraglider that moves along the track. */
export class Paraglider {
  private entity: Entity | undefined;
  private modelUri: string | null = null;
  private showsHead = true;
  private look: ModelLook = DEFAULT_MODEL_LOOK;

  constructor(private readonly viewer: Viewer) {}

  /** Places the paraglider on a new flight, in place of the previous one. */
  place(flight: Flight, offsetM: number): Entity {
    if (this.entity) {
      this.viewer.entities.remove(this.entity);
    }
    this.entity = this.viewer.entities.add({
      availability: createAvailability(flight),
      ...createMotion(flight, offsetM),
    });
    this.refreshLook();
    return this.entity;
  }

  /** Changes the path or its altitude. The camera keeps its angle and its zoom. */
  move(flight: Flight, offsetM: number): void {
    if (this.entity) {
      const { position, orientation } = createMotion(flight, offsetM);
      this.entity.availability = createAvailability(flight);
      this.entity.position = position;
      this.entity.orientation = orientation;
    }
  }

  /** Changes the 3D model. Without one, the paraglider is a yellow point. */
  setModel(uri: string): void {
    const previous = this.modelUri;
    this.modelUri = uri;
    this.refreshLook();
    if (previous) {
      URL.revokeObjectURL(previous);
    }
  }

  /** Direction of flight at a time, or null when nothing is placed. */
  findDirection(time: JulianDate): Cartesian3 | null {
    const orientation: Quaternion | undefined = this.entity?.orientation?.getValue(time);
    return orientation
      ? Matrix3.getColumn(Matrix3.fromQuaternion(orientation), 0, new Cartesian3())
      : null;
  }

  /**
   * Point that the camera looks at from a distance: the lines, as high as they are drawn. Undefined out of
   * the time of the flight.
   */
  findTarget(time: JulianDate, distanceM: number): Cartesian3 | undefined {
    const position = this.entity?.position?.getValue(time);
    if (!position || !this.look.showsModel) {
      return position;
    }
    const up = Ellipsoid.WGS84.geodeticSurfaceNormal(position);
    const height = FOLLOW_TARGET_HEIGHT_M * this.findDrawnScale(distanceM);
    return Cartesian3.add(position, Cartesian3.multiplyByScalar(up, height, up), up);
  }

  /** From far away, CesiumJS enlarges the model to its minimum size in pixels. */
  private findDrawnScale(distanceM: number): number {
    const { camera, scene } = this.viewer;
    const { width, height, clientWidth } = scene.canvas;
    const { x, y } = (camera.frustum as PerspectiveFrustum).getPixelDimensions(
      width,
      height,
      Math.max(distanceM - PARAGLIDER_RADIUS_M, 1),
      width / clientWidth,
      new Cartesian2(),
    );
    const minScale = this.look.scalesModel
      ? (PARAGLIDER_MIN_PIXEL_SIZE * Math.max(x, y)) / (2 * PARAGLIDER_RADIUS_M)
      : 0;
    return (this.look.modelSize / 100) * Math.max(minScale, 1);
  }

  /** Without the model, the paraglider is a point. */
  setLook({ showsModel, scalesModel, modelSize }: ModelLook): void {
    this.look = { showsModel, scalesModel, modelSize };
    this.refreshLook();
  }

  setHeadVisible(isVisible: boolean): void {
    if (isVisible !== this.showsHead) {
      this.showsHead = isVisible;
      this.refreshLook();
    }
  }

  private refreshLook(): void {
    if (!this.entity) {
      return;
    }
    const uri = this.look.showsModel ? this.modelUri : null;
    // The pilot view has no point to show: the camera is where it would be.
    this.entity.point = !uri && this.showsHead ? createPoint() : undefined;
    this.entity.model = uri ? createModel(uri, this.showsHead, this.look) : undefined;
  }
}

function createAvailability({ startMs, endMs }: Flight): TimeIntervalCollection {
  const [start, stop] = [startMs, endMs].map((timeMs) => JulianDate.fromDate(new Date(timeMs)));
  return new TimeIntervalCollection([new TimeInterval({ start, stop })]);
}

/** `showsHead` is false in the pilot view, where the eyes are placed on the model at its real size. */
function createModel(uri: string, showsHead: boolean, look: ModelLook): ModelGraphics {
  const scale = showsHead ? 1 : HIDDEN_SCALE;
  const transformation = new NodeTransformationProperty({ scale: new Cartesian3(scale, scale, scale) });
  const size = showsHead ? look.modelSize / 100 : 1;
  return new ModelGraphics({
    uri,
    scale: size,
    minimumPixelSize: look.scalesModel ? PARAGLIDER_MIN_PIXEL_SIZE * size : 0,
    nodeTransformations: new PropertyBag(
      Object.fromEntries(HEAD_NODES.map((node) => [node, transformation])),
    ),
  });
}

function createPoint(): PointGraphics {
  return new PointGraphics({
    pixelSize: 14,
    color: Color.YELLOW,
    outlineColor: Color.BLACK,
    outlineWidth: 2,
  });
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
