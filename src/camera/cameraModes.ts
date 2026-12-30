import {
  Cartesian3,
  ConstantProperty,
  type Entity,
  HeadingPitchRange,
  Matrix4,
  ScreenSpaceEventType,
  type Viewer,
} from 'cesium';
import { FOLLOW_VIEW_OFFSET, TOUCH_MIN_DISTANCE_M } from '../config';
import type { Gestures } from './gestures';
import { PilotView } from './pilotView';

export const CAMERA_MODES = ['follow', 'pilot', 'free'] as const;
export type CameraMode = (typeof CAMERA_MODES)[number];

/** Switches between a camera that follows the paraglider, the eyes of the pilot and a free camera. */
export class CameraModes {
  private mode: CameraMode = 'follow';
  private paraglider: Entity | undefined;
  /** Place of the camera around the paraglider: metres to the east, to the north and up. */
  private offset = createFirstOffset();
  private readonly pilotView: PilotView;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly viewer: Viewer,
    private readonly gestures: Gestures,
  ) {
    this.pilotView = new PilotView(viewer);
    // By default, a double click makes Cesium follow whatever is under the mouse.
    viewer.cesiumWidget.screenSpaceEventHandler.removeInputAction(
      ScreenSpaceEventType.LEFT_DOUBLE_CLICK,
    );
    gestures.applyFollowGestures();
  }

  /** Follows the paraglider of a new flight, from the first view. */
  setParaglider(entity: Entity): void {
    this.paraglider = entity;
    this.offset = createFirstOffset();
    this.changeMode('follow');
  }

  getMode(): CameraMode {
    return this.mode;
  }

  /** Changes the view. The zoom of the user stays the same from one to another. */
  setCameraMode(mode: CameraMode): void {
    if (mode !== this.mode) {
      this.saveOffset();
      this.changeMode(mode);
    }
  }

  private changeMode(mode: CameraMode): void {
    const previous = this.mode;
    this.mode = mode;
    this.pilotView.end();
    this.gestures.freeZoom.stop();
    if (mode === 'follow') {
      this.gestures.applyFollowGestures();
      this.follow();
    } else {
      this.viewer.trackedEntity = undefined;
      this.gestures.applyFreeGestures();
    }
    if (mode === 'free') {
      if (previous === 'pilot') {
        // The camera would stay at the eyes of the pilot, inside the paraglider.
        this.lookFrom(this.offset);
      }
      this.startFreeZoom();
    }
    if (mode === 'pilot' && this.paraglider) {
      this.gestures.disableTouch();
      this.pilotView.start(this.paraglider);
    }
    for (const listener of this.listeners) {
      listener();
    }
  }

  /** Brings the free camera back to the paraglider, with the same zoom. */
  recenter(): void {
    if (this.mode !== 'free') {
      return;
    }
    this.saveOffset();
    const { east, north, up } = FOLLOW_VIEW_OFFSET;
    const pitch = -Math.atan2(up, Math.hypot(east, north));
    const { heading } = this.viewer.camera;
    this.lookFrom(new HeadingPitchRange(heading, pitch, Cartesian3.magnitude(this.offset)));
    this.startFreeZoom();
  }

  /** Remembers the place of the camera around the paraglider, before it leaves it. */
  private saveOffset(): void {
    const { camera } = this.viewer;
    if (this.mode === 'free') {
      const distance = Math.max(this.gestures.freeZoom.stop(), TOUCH_MIN_DISTANCE_M);
      const scale = distance / Cartesian3.magnitude(this.offset);
      Cartesian3.multiplyByScalar(this.offset, scale, this.offset);
    } else if (this.mode === 'follow' && !Matrix4.equals(camera.transform, Matrix4.IDENTITY)) {
      // Cesium starts to follow at the next frame only: before it, the position is that on the Earth.
      Cartesian3.clone(camera.position, this.offset);
    }
  }

  private startFreeZoom(): void {
    const distance = Cartesian3.magnitude(this.offset);
    this.gestures.freeZoom.start(distance, () => this.findParaglider());
  }

  private findParaglider(): Cartesian3 | undefined {
    return this.paraglider?.position?.getValue(this.viewer.clock.currentTime);
  }

  private follow(): void {
    if (this.paraglider) {
      this.paraglider.viewFrom = new ConstantProperty(this.offset.clone());
    }
    this.viewer.trackedEntity = this.paraglider;
  }

  /** Turns the free camera to the paraglider, from a place around it. */
  private lookFrom(offset: Cartesian3 | HeadingPitchRange): void {
    const position = this.findParaglider();
    if (position) {
      this.viewer.camera.lookAt(position, offset);
      this.viewer.camera.lookAtTransform(Matrix4.IDENTITY);
    }
  }

  /** Calls the listener when the mode changes. Returns an unsubscribe function. */
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

function createFirstOffset(): Cartesian3 {
  const { east, north, up } = FOLLOW_VIEW_OFFSET;
  return new Cartesian3(east, north, up);
}
