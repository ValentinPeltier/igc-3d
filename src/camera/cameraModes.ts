import { type Entity, ScreenSpaceEventType, type Viewer } from 'cesium';
import { getTrackBoundingSphere } from '../map/track';
import type { Gestures } from './gestures';

export type CameraMode = 'overview' | 'follow' | 'free';

const OVERVIEW_DURATION_S = 1.5;

/** Switches between the view of the whole track, the paraglider, and a free camera. */
export class CameraModes {
  private mode: CameraMode = 'overview';
  private paraglider: Entity | undefined;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly viewer: Viewer,
    private readonly gestures: Gestures,
  ) {
    // By default, a double click makes Cesium follow whatever is under the mouse.
    viewer.cesiumWidget.screenSpaceEventHandler.removeInputAction(
      ScreenSpaceEventType.LEFT_DOUBLE_CLICK,
    );
    gestures.applyFreeGestures();
  }

  setParaglider(entity: Entity): void {
    this.paraglider = entity;
    if (this.mode === 'follow') {
      this.viewer.trackedEntity = entity;
    }
  }

  getMode(): CameraMode {
    return this.mode;
  }

  setCameraMode(mode: CameraMode): void {
    this.mode = mode;
    if (mode === 'follow') {
      this.viewer.camera.cancelFlight();
      this.gestures.applyFollowGestures();
      this.viewer.trackedEntity = this.paraglider;
    } else {
      this.viewer.trackedEntity = undefined;
      this.gestures.applyFreeGestures();
    }
    if (mode === 'overview') {
      this.showWholeTrack();
    }
    for (const listener of this.listeners) {
      listener();
    }
  }

  /** Follows the paraglider when playback starts, unless the user has released the camera. */
  followOnPlay(): void {
    if (this.mode === 'overview') {
      this.setCameraMode('follow');
    }
  }

  /** Calls the listener when the mode changes. Returns an unsubscribe function. */
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private showWholeTrack(): void {
    const sphere = getTrackBoundingSphere();
    if (sphere) {
      this.viewer.camera.flyToBoundingSphere(sphere, { duration: OVERVIEW_DURATION_S });
    }
  }
}
