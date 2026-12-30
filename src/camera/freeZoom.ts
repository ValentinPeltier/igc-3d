import { Cartesian3, type Viewer } from 'cesium';

const RIGHT_BUTTON = 2;

/**
 * Returns the distance to follow the paraglider from, after a zoom of the free camera that changed its
 * distance to the paraglider. It is the distance seen, unless the camera was already elsewhere.
 */
export function updateFollowDistance(kept: number, before: number, after: number): number {
  return after < before
    ? Math.min(kept, after)
    : Math.min((kept * after) / before, Math.max(kept, after));
}

/**
 * Follows the zooms of the free camera. Its distance to the paraglider does not tell them alone: the user
 * also moves the map, and the paraglider flies away.
 */
export class FreeZoom {
  private distance = 0;
  private findParaglider: (() => Cartesian3 | undefined) | null = null;
  /** The state before a zoom of the mouse, which CesiumJS only applies at the next frame. */
  private before: { paraglider: Cartesian3; distance: number } | null = null;

  constructor(private readonly viewer: Viewer) {
    const options = { capture: true, passive: true };
    const { canvas, scene } = viewer;
    canvas.addEventListener(
      'pointermove',
      ({ buttons, pointerType }) => {
        if (pointerType === 'mouse' && buttons & RIGHT_BUTTON) {
          this.begin();
        }
      },
      options,
    );
    scene.preUpdate.addEventListener(() => this.end());
  }

  /** Starts from the distance of the follow view. */
  start(distance: number, findParaglider: () => Cartesian3 | undefined): void {
    this.distance = distance;
    this.findParaglider = findParaglider;
    this.before = null;
  }

  /** Returns the distance to follow the paraglider from, and stops until the next start. */
  stop(): number {
    this.end();
    this.findParaglider = null;
    return this.distance;
  }

  /** Where the paraglider is, or nothing before a flight and outside of the free camera. */
  locate(): Cartesian3 | undefined {
    return this.findParaglider?.();
  }

  /** Runs a zoom that moves the camera at once, and gives it the distance to the paraglider. */
  measure(zoom: (distanceM: number) => void): void {
    this.end();
    this.begin();
    zoom(this.before?.distance ?? Infinity);
    this.end();
  }

  private begin(): void {
    const paraglider = this.before ? undefined : this.findParaglider?.();
    if (paraglider) {
      this.before = { paraglider, distance: this.measureDistance(paraglider) };
    }
  }

  private end(): void {
    if (this.before) {
      const { paraglider, distance } = this.before;
      this.before = null;
      const after = this.measureDistance(paraglider);
      this.distance = updateFollowDistance(this.distance, distance, after);
    }
  }

  private measureDistance(paraglider: Cartesian3): number {
    return Cartesian3.distance(this.viewer.camera.positionWC, paraglider);
  }
}
