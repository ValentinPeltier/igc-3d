import {
  CallbackPositionProperty,
  Cartesian3,
  ConstantProperty,
  Color,
  type Entity,
  HeadingPitchRange,
  Matrix3,
  Matrix4,
  ScreenSpaceEventType,
  type JulianDate,
  type Viewer,
} from 'cesium';
import { FOLLOW_VIEW_OFFSET, ZOOM_MIN_DISTANCE_M } from '../config';
import { measureHeading } from '../map/flightDirection';
import type { Gestures } from './gestures';
import type { Shift } from '../gear/outfit';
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
  private locksAngle = false;
  /** Heading of the paraglider that the camera has already turned with. */
  private lastHeading: number | null = null;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly viewer: Viewer,
    private readonly gestures: Gestures,
    private readonly findTarget: FindTarget,
    private readonly findDirection: (time: JulianDate) => Cartesian3 | null,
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
    // Until a flight opens, there is nothing to follow: the camera moves over the landscape.
    gestures.applyFreeGestures();
    viewer.scene.preUpdate.addEventListener(() => this.turnWithParaglider());
  }

  /** Follows the paraglider of a new flight, from the first view. */
  setParaglider(entity: Entity): void {
    this.paraglider = entity;
    this.offset = createFirstOffset();
    this.lastHeading = null;
    this.pilotView.resetZoom();
    this.changeMode('follow');
  }

  /** Puts the eyes of the pilot view where the harness holds the head. */
  setHeadShift(shift: Shift): void {
    this.pilotView.setHeadShift(shift);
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
      this.gestures.applyPilotGestures((strength) => this.pilotView.zoom(strength));
      this.pilotView.start(this.paraglider);
    }
    for (const listener of this.listeners) {
      listener();
    }
  }

  /** Keeps the camera on the same side of the pilot while they turn, or lets them turn in front of it. */
  setAngleLocked(isLocked: boolean): void {
    this.locksAngle = isLocked;
    this.lastHeading = null;
  }

  private turnWithParaglider(): void {
    const heading = this.locksAngle ? this.measureParagliderHeading() : null;
    const isStarting = this.mode === 'follow' && !this.isFollowing();
    if (heading === null || isStarting) {
      return;
    }
    const turn = heading - (this.lastHeading ?? heading);
    this.lastHeading = heading;
    if (turn === 0) {
      return;
    }
    if (this.mode === 'follow') {
      this.viewer.camera.rotate(Cartesian3.UNIT_Z, turn);
    } else {
      // For the view to come back on the same side.
      Matrix3.multiplyByVector(Matrix3.fromRotationZ(-turn), this.offset, this.offset);
    }
  }

  private measureParagliderHeading(): number | null {
    const time = this.viewer.clock.currentTime;
    const position = this.paraglider?.position?.getValue(time);
    const direction = this.findDirection(time);
    return position && direction ? measureHeading(position, direction) : null;
  }

  /** Moves the free camera back in front of the paraglider, with the same angle and the same zoom. */
  recenter(): void {
    if (this.mode !== 'free') {
      return;
    }
    this.saveOffset();
    const { heading, pitch } = this.viewer.camera;
    this.lookFrom(new HeadingPitchRange(heading, pitch, Cartesian3.magnitude(this.offset)));
    this.startFreeZoom();
  }

  /** Remembers the place of the camera around the paraglider, before it leaves it. */
  private saveOffset(): void {
    if (this.mode === 'free') {
      const distance = Math.max(this.gestures.freeZoom.stop(), ZOOM_MIN_DISTANCE_M);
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
