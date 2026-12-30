import type { Page } from '@playwright/test';
import type { Cartesian3, Entity, Label, PerspectiveFrustum, Primitive, Viewer } from 'cesium';
import { FOLLOW_TARGET_HEIGHT_M } from '../../src/config';

declare global {
  interface Window {
    testViewer: Viewer;
  }
}

/**
 * Keeps the 3D map of the page for the tests, without anything in the site for it: CesiumJS defines the
 * properties of its class `Viewer` with a standard function, which is watched here. Runs in the page.
 */
export function keepViewer(): void {
  const define = Object.defineProperties;
  Object.defineProperties = <T>(target: T, properties: PropertyDescriptorMap & ThisType<unknown>): T => {
    const clock = properties.clock;
    if (clock?.get && properties.cesiumWidget && properties.trackedEntity) {
      const { get } = clock;
      properties.clock = {
        ...clock,
        get(this: Viewer) {
          if (window.testViewer !== this && this.scene) {
            window.testViewer = this;
            // Smooth edges and small tiles take most of the time without a graphics card, and no test looks at them.
            this.scene.msaaSamples = 1;
            Object.defineProperty(this.scene.globe, 'maximumScreenSpaceError', { get: () => 16, set: () => {} });
          }
          return get.call(this) as unknown;
        },
      };
    }
    return define(target, properties);
  };
}

export interface CameraState {
  fieldOfViewDeg: number;
  headingDeg: number;
  /** Under 0 when the camera looks down. */
  pitchDeg: number;
  /** From -180 to 180: 0 when the horizon is level. */
  rollDeg: number;
  heightM: number;
  /** From the camera to the paraglider. */
  distanceM: number;
  /** Side of the paraglider that the camera sees, from its direction of flight. */
  sideDeg: number;
  /** Angle between the middle of the view and the lines of the paraglider, which the camera looks at. */
  offCenterDeg: number;
  x: number;
  y: number;
  z: number;
}

/** Measures the camera, and its place around the paraglider. */
export function readCamera(page: Page): Promise<CameraState> {
  return page.evaluate((targetHeightM) => {
    const { camera, clock, entities, scene } = window.testViewer;
    const degrees = 180 / Math.PI;
    type Vector = Pick<Cartesian3, 'x' | 'y' | 'z'>;
    const subtract = (a: Vector, b: Vector) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
    const dot = (a: Vector, b: Vector) => a.x * b.x + a.y * b.y + a.z * b.z;
    const cross = (a: Vector, b: Vector) => ({
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x,
    });
    const size = (a: Vector) => Math.sqrt(dot(a, a));
    const paraglider = entities.values.find((entity: Entity) => entity.orientation)!;
    const position = paraglider.position!.getValue(clock.currentTime)!;
    // The first column of the rotation: the direction of flight.
    const { x, y, z, w } = paraglider.orientation!.getValue(clock.currentTime) as Vector & { w: number };
    const forward = { x: 1 - 2 * (y * y + z * z), y: 2 * (x * y + z * w), z: 2 * (x * z - y * w) };
    const radius = size(position);
    const up = { x: position.x / radius, y: position.y / radius, z: position.z / radius };
    const fromParaglider = subtract(camera.positionWC, position);
    const right = cross(forward, up);
    // As high above the pilot as the paraglider is drawn large.
    const height = targetHeightM * (paraglider.model?.scale?.getValue(clock.currentTime) ?? 0);
    const target = { x: position.x + up.x * height, y: position.y + up.y * height, z: position.z + up.z * height };
    const fromTarget = subtract(camera.positionWC, target);
    const roll = camera.roll * degrees;
    return {
      fieldOfViewDeg: (camera.frustum as PerspectiveFrustum).fov! * degrees,
      headingDeg: camera.heading * degrees,
      pitchDeg: camera.pitch * degrees,
      rollDeg: roll > 180 ? roll - 360 : roll,
      heightM: scene.globe.ellipsoid.cartesianToCartographic(camera.positionWC).height,
      distanceM: size(fromParaglider),
      sideDeg: Math.atan2(dot(fromParaglider, right), dot(fromParaglider, forward)) * degrees,
      offCenterDeg:
        Math.acos(Math.min(-dot(camera.directionWC, fromTarget) / size(fromTarget), 1)) * degrees,
      x: camera.positionWC.x,
      y: camera.positionWC.y,
      z: camera.positionWC.z,
    };
  }, FOLLOW_TARGET_HEIGHT_M);
}

/** Difference between two angles in degrees, from 0 to 180: a heading of 0 may read 359.999. */
export const gapBetween = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/** Metres between two places of the camera. */
export const distanceBetween = (a: CameraState, b: CameraState) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export interface TrackState {
  isShown: boolean;
  /** The line is drawn up to this time of the flight. */
  visibleSeconds: number;
  currentSeconds: number;
}

/** Reads what the map draws of the track. */
export function readTrack(page: Page): Promise<TrackState> {
  return page.evaluate(() => {
    const { primitives } = window.testViewer.scene;
    for (let index = 0; index < primitives.length; index += 1) {
      const primitive = primitives.get(index) as Primitive;
      const uniforms = primitive.appearance?.material?.uniforms as TrackState | undefined;
      if (uniforms?.visibleSeconds !== undefined) {
        const { visibleSeconds, currentSeconds } = uniforms;
        return { isShown: primitive.show, visibleSeconds, currentSeconds };
      }
    }
    throw new Error('No track');
  });
}

/** Texts of the names shown on the map. */
export function readPlaceNames(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const { primitives } = window.testViewer.scene;
    const names: string[] = [];
    for (let index = 0; index < primitives.length; index += 1) {
      const collection = primitives.get(index) as { length?: number; get?: (at: number) => Partial<Label> };
      for (let at = 0; collection.get && at < (collection.length ?? 0); at += 1) {
        const { text, show } = collection.get(at);
        if (text && show) {
          names.push(text);
        }
      }
    }
    return names;
  });
}

/** Draws the map before and after a change of the page, and counts the pixels that are not the same. */
export async function countChangedPixels(page: Page, change: () => Promise<void>): Promise<number> {
  const draw = () =>
    page.evaluateHandle(() => {
      const viewer = window.testViewer;
      viewer.scene.requestRender();
      viewer.render();
      // In the same task as the drawing: the browser empties the canvas after it.
      const copy = new OffscreenCanvas(viewer.canvas.width, viewer.canvas.height);
      const context = copy.getContext('2d')!;
      context.drawImage(viewer.canvas, 0, 0);
      return context.getImageData(0, 0, copy.width, copy.height).data;
    });
  await waitForMap(page);
  const before = await draw();
  await change();
  const after = await draw();
  return page.evaluate(
    ([first, second]) => {
      let count = 0;
      for (let at = 0; at < first!.length; at += 4) {
        const gap = [0, 1, 2].reduce((sum, i) => sum + Math.abs(first![at + i]! - second![at + i]!), 0);
        count += gap > 60 ? 1 : 0;
      }
      return count;
    },
    [before, after],
  );
}

/** Waits until the map has all its tiles. */
export async function waitForMap(page: Page): Promise<void> {
  await page.waitForFunction(() => window.testViewer.scene.globe.tilesLoaded);
}
