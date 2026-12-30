import { describe, expect, it } from 'vitest';
import type { Entity, Viewer } from 'cesium';
import { PilotView } from '../src/camera/pilotView';

/** Only what the pilot view uses of the map. */
function createView() {
  const frustum = { fov: 1, near: 1 };
  const controller = { enableInputs: true };
  const viewer = {
    camera: { frustum },
    canvas: new EventTarget(),
    scene: { screenSpaceCameraController: controller, preUpdate: { addEventListener: () => () => undefined } },
  };
  const view = new PilotView(viewer as unknown as Viewer);
  return { view, frustum, controller, readAngle: () => Math.round((frustum.fov * 180) / Math.PI) };
}

const PARAGLIDER = {} as Entity;

describe('PilotView', () => {
  it('starts wide, and zooms between the limits that the owner chose', () => {
    const { view, readAngle } = createView();
    view.start(PARAGLIDER);
    expect(readAngle()).toBe(115);
    view.zoom(5);
    expect(readAngle()).toBe(135);
    view.zoom(-9);
    expect(readAngle()).toBe(15);
  });

  it('keeps its zoom when the user comes back, until it is reset for a new flight', () => {
    const { view, readAngle } = createView();
    view.start(PARAGLIDER);
    view.zoom(-0.7);
    const zoomed = readAngle();
    view.end();
    view.start(PARAGLIDER);
    expect(readAngle()).toBe(zoomed);
    view.end();
    view.resetZoom();
    view.start(PARAGLIDER);
    expect(readAngle()).toBe(115);
  });

  it('gives the camera back as it was', () => {
    const { view, frustum, controller } = createView();
    view.start(PARAGLIDER);
    expect(controller.enableInputs).toBe(false);
    view.end();
    expect(frustum).toEqual({ fov: 1, near: 1 });
    expect(controller.enableInputs).toBe(true);
  });
});
