import {
  Cartesian3,
  type Entity,
  Math as CesiumMath,
  Matrix3,
  Matrix4,
  type PerspectiveFrustum,
  Quaternion,
  Transforms,
  type Viewer,
} from 'cesium';
import {
  PILOT_EYES,
  PILOT_FIELD_OF_VIEW_DEG,
  PILOT_NEAR_M,
  PILOT_WHEEL_ZOOM_PX,
} from '../config';

const MAX_PITCH = CesiumMath.toRadians(85);
const START_PITCH = CesiumMath.toRadians(-18);
const START_FIELD_OF_VIEW = CesiumMath.toRadians(PILOT_FIELD_OF_VIEW_DEG.start);
const MIN_FIELD_OF_VIEW = CesiumMath.toRadians(PILOT_FIELD_OF_VIEW_DEG.min);
const MAX_FIELD_OF_VIEW = CesiumMath.toRadians(PILOT_FIELD_OF_VIEW_DEG.max);
const EYES = new Cartesian3(PILOT_EYES.forward, 0, PILOT_EYES.up);

/** Camera at the eyes of the pilot: it moves with the paraglider, and the user turns it and zooms. */
export class PilotView {
  private stop: (() => void) | null = null;
  private yaw = 0;
  private pitch = START_PITCH;
  /** Along the longest side of the screen. The zoom changes it, because the eyes cannot move. */
  private fieldOfView = START_FIELD_OF_VIEW;

  constructor(private readonly viewer: Viewer) {}

  start(paraglider: Entity): void {
    this.end();
    const { scene, camera, canvas } = this.viewer;
    const frustum = camera.frustum as PerspectiveFrustum;
    const { fov, near } = frustum;
    this.yaw = 0;
    this.pitch = START_PITCH;
    frustum.fov = this.fieldOfView;
    // The arms and the harness are closer than the usual limit of 1 m.
    frustum.near = PILOT_NEAR_M;
    scene.screenSpaceCameraController.enableInputs = false;

    const stopFollowing = scene.preUpdate.addEventListener(() => this.placeCamera(paraglider));
    const stopTurning = onDrag(canvas, (x, y) => this.turn(x, y));
    const onWheel = ({ deltaY }: WheelEvent) => this.zoom(Math.exp(deltaY / PILOT_WHEEL_ZOOM_PX));
    canvas.addEventListener('wheel', onWheel, { passive: true });
    this.stop = () => {
      stopFollowing();
      stopTurning();
      canvas.removeEventListener('wheel', onWheel);
      frustum.fov = fov;
      frustum.near = near;
      scene.screenSpaceCameraController.enableInputs = true;
    };
  }

  end(): void {
    this.stop?.();
    this.stop = null;
  }

  /** Widens or narrows what the pilot sees. `factor` is under 1 to see closer. */
  zoom(factor: number): void {
    this.fieldOfView = CesiumMath.clamp(
      this.fieldOfView * factor,
      MIN_FIELD_OF_VIEW,
      MAX_FIELD_OF_VIEW,
    );
    if (this.stop) {
      (this.viewer.camera.frustum as PerspectiveFrustum).fov = this.fieldOfView;
    }
  }

  /** Gives back its first angle to the view. */
  resetZoom(): void {
    this.fieldOfView = START_FIELD_OF_VIEW;
  }

  /** Turns the view so that the landscape stays under the finger. */
  private turn(movedX: number, movedY: number): void {
    const { canvas } = this.viewer;
    const longestSide = Math.max(canvas.clientWidth, canvas.clientHeight);
    const radiansPerPixel = this.fieldOfView / longestSide;
    this.yaw = CesiumMath.negativePiToPi(this.yaw - movedX * radiansPerPixel);
    this.pitch = CesiumMath.clamp(this.pitch + movedY * radiansPerPixel, -MAX_PITCH, MAX_PITCH);
  }

  private placeCamera(paraglider: Entity): void {
    const time = this.viewer.clock.currentTime;
    const position = paraglider.position?.getValue(time);
    const orientation: Quaternion | undefined = paraglider.orientation?.getValue(time);
    if (!position || !orientation) {
      return;
    }
    const rotation = Matrix3.fromQuaternion(orientation);
    const eyes = Matrix3.multiplyByVector(rotation, EYES, new Cartesian3());
    const heading = measureHeading(position, Matrix3.getColumn(rotation, 0, new Cartesian3()));
    this.viewer.camera.setView({
      destination: Cartesian3.add(position, eyes, eyes),
      // The horizon stays level: following the pitch of the wing would shake the view.
      orientation: { heading: heading + this.yaw, pitch: this.pitch, roll: 0 },
    });
  }
}

/** Angle of a direction from the north, turning to the east. */
function measureHeading(position: Cartesian3, direction: Cartesian3): number {
  const toLocal = Transforms.eastNorthUpToFixedFrame(position);
  Matrix4.inverseTransformation(toLocal, toLocal);
  const local = Matrix4.multiplyByPointAsVector(toLocal, direction, new Cartesian3());
  return Math.atan2(local.x, local.y);
}

/**
 * Reports the moves of the mouse or of one finger. Returns an unsubscribe function. The moves of two fingers
 * never come here: the drag starts again from the finger that stays.
 */
function onDrag(element: HTMLElement, move: (x: number, y: number) => void): () => void {
  let last: { id: number; x: number; y: number } | null = null;
  const controller = new AbortController();
  const { signal } = controller;
  element.addEventListener(
    'pointerdown',
    (event) => {
      last ??= { id: event.pointerId, x: event.clientX, y: event.clientY };
    },
    { signal },
  );
  element.addEventListener(
    'pointermove',
    (event) => {
      if (last?.id === event.pointerId) {
        move(event.clientX - last.x, event.clientY - last.y);
      }
      if (last?.id === event.pointerId || (!last && event.buttons > 0)) {
        last = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }
    },
    { signal },
  );
  for (const type of ['pointerup', 'pointercancel'] as const) {
    element.addEventListener(
      type,
      () => {
        last = null;
      },
      { signal },
    );
  }
  return () => controller.abort();
}
