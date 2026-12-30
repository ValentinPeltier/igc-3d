import {
  Cartesian3,
  type Entity,
  Math as CesiumMath,
  Matrix3,
  type PerspectiveFrustum,
  Quaternion,
  type Viewer,
} from 'cesium';
import {
  PILOT_EYES,
  PILOT_FIELD_OF_VIEW_DEG,
  PILOT_NEAR_M,
} from '../config';
import type { Shift } from '../gear/outfit';
import { measureHeading } from '../map/flightDirection';
import { zoomAngle } from './zoomSteps';

const MAX_PITCH = CesiumMath.toRadians(85);
const START_PITCH = CesiumMath.toRadians(-18);
const START_FIELD_OF_VIEW = CesiumMath.toRadians(PILOT_FIELD_OF_VIEW_DEG.start);
const MIN_FIELD_OF_VIEW = CesiumMath.toRadians(PILOT_FIELD_OF_VIEW_DEG.min);
const MAX_FIELD_OF_VIEW = CesiumMath.toRadians(PILOT_FIELD_OF_VIEW_DEG.max);

/** Camera at the eyes of the pilot: it moves with the paraglider, and the user turns it and zooms. */
export class PilotView {
  private stop: (() => void) | null = null;
  private yaw = 0;
  private pitch = START_PITCH;
  /** Along the longest side of the screen. The zoom changes it, because the eyes cannot move. */
  private fieldOfView = START_FIELD_OF_VIEW;
  private readonly eyes = new Cartesian3(PILOT_EYES.forward, 0, PILOT_EYES.up);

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
    this.stop = () => {
      stopFollowing();
      stopTurning();
      frustum.fov = fov;
      frustum.near = near;
      scene.screenSpaceCameraController.enableInputs = true;
    };
  }

  end(): void {
    this.stop?.();
    this.stop = null;
  }

  /** Puts the eyes where the harness holds the head. */
  setHeadShift({ forward, up }: Shift): void {
    this.eyes.x = PILOT_EYES.forward + forward;
    this.eyes.z = PILOT_EYES.up + up;
  }

  /** Widens or narrows what the pilot sees, always as fast. `strength` is under 0 to see closer. */
  zoom(strength: number): void {
    this.fieldOfView = CesiumMath.clamp(
      zoomAngle(this.fieldOfView, strength),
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
    const eyes = Matrix3.multiplyByVector(rotation, this.eyes, new Cartesian3());
    const heading = measureHeading(position, Matrix3.getColumn(rotation, 0, new Cartesian3()));
    this.viewer.camera.setView({
      destination: Cartesian3.add(position, eyes, eyes),
      // The horizon stays level: following the wing would shake the view.
      orientation: { heading: heading + this.yaw, pitch: this.pitch, roll: 0 },
    });
  }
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
