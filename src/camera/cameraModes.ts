import {
  CallbackPositionProperty,
  Cartesian3,
  ConstantProperty,
  Color,
  type Entity,
  HeadingPitchRange,
  Matrix4,
  ScreenSpaceEventType,
  type JulianDate,
  type Viewer,
} from 'cesium';
import { FOLLOW_VIEW_OFFSET, TOUCH_MIN_DISTANCE_M } from '../config';
import type { Gestures } from './gestures';
import { PilotView } from './pilotView';

export const CAMERA_MODES = ['follow', 'pilot', 'free'] as const;
export type CameraMode = (typeof CAMERA_MODES)[number];

/** Finds what the camera looks at on the paraglider, from a distance in metres. */
export type FindTarget = (time: JulianDate, distanceM: number) => Cartesian3 | undefined;

/** Switches between a camera that follows the paraglider, the eyes of the pilot and a free camera. */
export class CameraModes {
  private mode: CameraMode = 'follow';
  private paraglider: Entity | undefined;
  /** What the camera follows: a point of the paraglider, which depends on the zoom. */
  private readonly target: Entity;
  /** Place of the camera around the target: metres to the east, to the north and up. */
  private offset = createFirstOffset();
  private readonly pilotView: PilotView;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly viewer: Viewer,
    private readonly gestures: Gestures,
    private readonly findTarget: FindTarget,
  ) {
    // Cesium only follows what is drawn on the map: an invisible point is enough.
    // Its outline is black by default, and shows as a dark dot even without a width.
    this.target = viewer.entities.add({
      point: { color: Color.TRANSPARENT, outlineColor: Color.TRANSPARENT },
      position: new CallbackPositionProperty(
        (time) => time && this.findTarget(time, this.measureDistance()),
        false,
      ),
    });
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
    this.pilotView.resetZoom();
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
      this.gestures.applyPilotGestures((factor) => this.pilotView.zoom(factor));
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
    if (this.mode === 'free') {
      const distance = Math.max(this.gestures.freeZoom.stop(), TOUCH_MIN_DISTANCE_M);
      const scale = distance / Cartesian3.magnitude(this.offset);
      Cartesian3.multiplyByScalar(this.offset, scale, this.offset);
    } else if (this.isFollowing()) {
      Cartesian3.clone(this.viewer.camera.position, this.offset);
    }
  }

  /** Cesium starts to follow at the next frame only: before it, the camera has its position on the Earth. */
  private isFollowing(): boolean {
    return (
      this.mode === 'follow' &&
      !Matrix4.equals(this.viewer.camera.transform, Matrix4.IDENTITY)
    );
  }

  private measureDistance(): number {
    return Cartesian3.magnitude(this.isFollowing() ? this.viewer.camera.position : this.offset);
  }

  private startFreeZoom(): void {
    const distance = Cartesian3.magnitude(this.offset);
    this.gestures.freeZoom.start(distance, () => this.locateTarget());
  }

  private locateTarget(): Cartesian3 | undefined {
    return this.findTarget(this.viewer.clock.currentTime, this.measureDistance());
  }

  private follow(): void {
    // Following the same point again would keep the previous place of the camera.
    this.viewer.trackedEntity = undefined;
    this.target.viewFrom = new ConstantProperty(this.offset.clone());
    this.viewer.trackedEntity = this.paraglider && this.target;
  }

  /** Turns the free camera to the paraglider, from a place around it. */
  private lookFrom(offset: Cartesian3 | HeadingPitchRange): void {
    const position = this.locateTarget();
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
