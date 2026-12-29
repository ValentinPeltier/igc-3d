import { type Entity, ScreenSpaceEventType, type Viewer } from 'cesium';
import type { Gestures } from './gestures';

export type CameraMode = 'follow' | 'free';

/** Switches between a camera that follows the paraglider and a free one. */
export class CameraModes {
  private mode: CameraMode = 'follow';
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
    if (mode === 'follow') {
      this.gestures.applyFollowGestures();
      this.viewer.trackedEntity = this.paraglider;
    } else {
      this.viewer.trackedEntity = undefined;
      this.gestures.applyFreeGestures();
    }
    for (const listener of this.listeners) {
      listener();
    }
  }

  /** Calls the listener when the mode changes. Returns an unsubscribe function. */
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
