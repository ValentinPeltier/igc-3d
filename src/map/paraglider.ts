import {
  BoundingSphere,
  Cartesian2,
  Cartesian3,
  Color,
  DistanceDisplayCondition,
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
  MODEL_SKY_LIGHT_INTENSITY,
  PARAGLIDER_FAR_DISTANCE_M,
  PARAGLIDER_FAR_MAX_SIZE,
  PARAGLIDER_MIN_PIXEL_SIZE,
  PARAGLIDER_RADIUS_M,
  TRACK_CLEARANCE_M,
} from '../config';
import type { Flight } from '../igc/types';
import { findDirections, measureHeading } from './flightDirection';
import { findTilts, type Tilt } from './tilt';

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
  /** Into the turns, and nose up or down when the vertical speed changes. */
  leans: boolean;
}

/** Addresses of the 3D model, and of its copy for far away. */
export interface ModelUris {
  near: string;
  far: string;
}

/** The paraglider that moves along the track. */
export class Paraglider {
  private entity: Entity | undefined;
  /** The same paraglider with few triangles. The camera and the direction only use the first one. */
  private farEntity: Entity | undefined;
  private modelUris: ModelUris | null = null;
  private flown: { flight: Flight; offsetM: number } | undefined;
  private showsHead = true;
  private look: ModelLook = DEFAULT_MODEL_LOOK;

  constructor(private readonly viewer: Viewer) {}

  /** Places the paraglider on a new flight, in place of the previous one. */
  place(flight: Flight, offsetM: number): Entity {
    const { entities } = this.viewer;
    for (const entity of [this.entity, this.farEntity]) {
      if (entity) {
        entities.remove(entity);
      }
    }
    this.flown = { flight, offsetM };
    const motion = {
      availability: createAvailability(flight),
      ...createMotion(flight, offsetM, this.look.leans),
    };
    this.entity = entities.add(motion);
    this.farEntity = entities.add(motion);
    this.refreshLook();
    return this.entity;
  }

  /** Changes the path or its altitude. The camera keeps its angle and its zoom. */
  move(flight: Flight, offsetM: number): void {
    this.flown = { flight, offsetM };
    const { position, orientation } = createMotion(flight, offsetM, this.look.leans);
    for (const entity of [this.entity, this.farEntity]) {
      if (entity) {
        entity.availability = createAvailability(flight);
        entity.position = position;
        entity.orientation = orientation;
      }
    }
  }

  /** Changes the 3D model. Without one, the paraglider is a yellow point. */
  setModel(uris: ModelUris): void {
    const previous = this.modelUris;
    this.modelUris = uris;
    this.refreshLook();
    if (previous) {
      URL.revokeObjectURL(previous.near);
      URL.revokeObjectURL(previous.far);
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

  /** Sphere around the pilot that the track being drawn must not enter. It has no size without the 3D model. */
  findClearance(time: JulianDate): BoundingSphere | null {
    const position = this.entity?.position?.getValue(time);
    if (!position) {
      return null;
    }
    const distanceM = Cartesian3.distance(this.viewer.camera.positionWC, position);
    const scale = this.look.showsModel ? this.findDrawnScale(distanceM) : 0;
    return new BoundingSphere(position, TRACK_CLEARANCE_M * scale);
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
  setLook({ showsModel, scalesModel, modelSize, leans }: ModelLook): void {
    const changesMotion = leans !== this.look.leans;
    this.look = { showsModel, scalesModel, modelSize, leans };
    if (changesMotion && this.flown) {
      this.move(this.flown.flight, this.flown.offsetM);
    }
    this.refreshLook();
  }

  setHeadVisible(isVisible: boolean): void {
    if (isVisible !== this.showsHead) {
      this.showsHead = isVisible;
      this.refreshLook();
    }
  }

  private refreshLook(): void {
    if (!this.entity || !this.farEntity) {
      return;
    }
    const uris = this.look.showsModel ? this.modelUris : null;
    const hasFar = this.showsHead && this.look.modelSize <= PARAGLIDER_FAR_MAX_SIZE;
    const limitM = hasFar ? PARAGLIDER_FAR_DISTANCE_M : Infinity;
    // The pilot view has no point to show: the camera is where it would be.
    this.entity.point = !uris && this.showsHead ? createPoint() : undefined;
    this.entity.model = uris
      ? createModel(uris.near, this.showsHead, this.look, [0, limitM])
      : undefined;
    this.farEntity.model =
      uris && hasFar ? createModel(uris.far, true, this.look, [limitM, Infinity]) : undefined;
  }
}

function createAvailability({ startMs, endMs }: Flight): TimeIntervalCollection {
  const [start, stop] = [startMs, endMs].map((timeMs) => JulianDate.fromDate(new Date(timeMs)));
  return new TimeIntervalCollection([new TimeInterval({ start, stop })]);
}

/** `showsHead` is false in the pilot view, where the eyes are placed on the model at its real size. */
function createModel(
  uri: string,
  showsHead: boolean,
  look: ModelLook,
  [nearM, farM]: readonly [number, number],
): ModelGraphics {
  const scale = showsHead ? 1 : HIDDEN_SCALE;
  const transformation = new NodeTransformationProperty({ scale: new Cartesian3(scale, scale, scale) });
  const size = showsHead ? look.modelSize / 100 : 1;
  return new ModelGraphics({
    uri,
    scale: size,
    environmentMapOptions: { atmosphereScatteringIntensity: MODEL_SKY_LIGHT_INTENSITY },
    distanceDisplayCondition: new DistanceDisplayCondition(nearM, farM),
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

function createMotion(flight: Flight, offsetM: number, leans: boolean): Motion {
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
  const headings = directions.map((direction, index) => measureHeading(positions[index]!, direction));
  const tilts = leans
    ? findTilts(flight.points, headings)
    : headings.map(() => ({ bank: 0, pitch: 0 }));
  flight.points.forEach((point, index) => {
    const time = JulianDate.fromDate(new Date(point.timeMs));
    position.addSample(time, positions[index]!);
    orientation.addSample(time, createOrientation(positions[index]!, directions[index]!, tilts[index]!));
  });
  return { position, orientation };
}

/** The model looks along +X, with +Y on its left and +Z up. */
function createOrientation(
  position: Cartesian3,
  direction: Cartesian3,
  { bank, pitch }: Tilt,
): Quaternion {
  const rotation = Transforms.rotationMatrixFromPositionVelocity(position, direction);
  Matrix3.multiply(rotation, Matrix3.fromRotationY(-pitch), rotation);
  Matrix3.multiply(rotation, Matrix3.fromRotationX(bank), rotation);
  return Quaternion.fromRotationMatrix(rotation);
}
