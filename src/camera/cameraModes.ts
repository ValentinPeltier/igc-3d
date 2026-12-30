import {
  type Entity,
  HeadingPitchRange,
  Matrix4,
  ScreenSpaceEventType,
  type Viewer,
} from 'cesium';
import { FOLLOW_VIEW_OFFSET } from '../config';
import type { Gestures } from './gestures';
import { PilotView } from './pilotView';

export const CAMERA_MODES = ['follow', 'pilot', 'free'] as const;
export type CameraMode = (typeof CAMERA_MODES)[number];

/** Switches between a camera that follows the paraglider, the eyes of the pilot and a free camera. */
export class CameraModes {
  private mode: CameraMode = 'follow';
  private paraglider: Entity | undefined;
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

  /** Follows the paraglider of a new flight. */
  setParaglider(entity: Entity): void {
    this.paraglider = entity;
    this.setCameraMode('follow');
  }

  getMode(): CameraMode {
    return this.mode;
  }

  setCameraMode(mode: CameraMode): void {
    this.mode = mode;
    this.pilotView.end();
    if (mode === 'follow') {
      this.gestures.applyFollowGestures();
      this.viewer.trackedEntity = this.paraglider;
    } else {
      this.viewer.trackedEntity = undefined;
      this.gestures.applyFreeGestures();
    }
    if (mode === 'pilot' && this.paraglider) {
      this.gestures.disableTouch();
      this.pilotView.start(this.paraglider);
    }
    for (const listener of this.listeners) {
      listener();
    }
  }

  /** Brings the free camera back to the paraglider, at the distance of the follow view. */
  recenter(): void {
    const position = this.paraglider?.position?.getValue(this.viewer.clock.currentTime);
    if (this.mode !== 'free' || !position) {
      return;
    }
    const { east, north, up } = FOLLOW_VIEW_OFFSET;
    const range = Math.hypot(east, north, up);
    const { camera } = this.viewer;
    camera.lookAt(position, new HeadingPitchRange(camera.heading, -Math.asin(up / range), range));
    camera.lookAtTransform(Matrix4.IDENTITY);
  }

  /** Calls the listener when the mode changes. Returns an unsubscribe function. */
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
