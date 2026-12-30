import { Cartesian3, Cartographic, Matrix4, type Viewer } from 'cesium';
import { CAMERA_CLOSE_GROUND_SHARE, CAMERA_GROUND_MARGIN_M } from '../config';

/** Going around the paraglider also moves the camera over another point of the ground. */
const FOLLOW_STEPS = 12;
/** Highest place around the paraglider: the camera cannot tell its sides straight above. */
const MAX_SLOPE = Math.tan((85 * Math.PI) / 180);

/**
 * Keeps the camera above the ground. CesiumJS only leaves it 1 m, which shows the inside of a steep slope,
 * and does it before the paraglider takes the camera along. `isEnabled` is false in the pilot view.
 */
export function keepAboveGround(viewer: Viewer, isEnabled: () => boolean): void {
  const { scene, camera } = viewer;
  // After the gestures and the move of the paraglider, and before the picture.
  scene.preUpdate.addEventListener(() => {
    if (!isEnabled()) {
      return;
    }
    if (Matrix4.equals(camera.transform, Matrix4.IDENTITY)) {
      raiseFreeCamera(viewer);
    } else {
      raiseFollowingCamera(viewer);
    }
  });
}

function raiseFreeCamera(viewer: Viewer): void {
  const { camera } = viewer;
  const missing = measureMissingHeight(viewer, CAMERA_GROUND_MARGIN_M);
  if (missing > 0) {
    camera.move(viewer.scene.globe.ellipsoid.geodeticSurfaceNormal(camera.positionWC), missing);
  }
}

/** Lifts the camera around the paraglider, at the same distance: the zoom belongs to the user. */
function raiseFollowingCamera(viewer: Viewer): void {
  const { camera } = viewer;
  const distance = Cartesian3.magnitude(camera.position);
  const margin = Math.min(CAMERA_GROUND_MARGIN_M, distance * CAMERA_CLOSE_GROUND_SHARE);
  for (let step = 0; step < FOLLOW_STEPS; step += 1) {
    const missing = measureMissingHeight(viewer, margin);
    const { x, y, z } = camera.position;
    const highest = Math.hypot(x, y) * MAX_SLOPE;
    if (missing <= 0 || z >= highest) {
      return;
    }
    const raised = new Cartesian3(x, y, Math.min(z + missing, highest));
    Cartesian3.multiplyByScalar(raised, distance / Cartesian3.magnitude(raised), camera.position);
    Cartesian3.normalize(Cartesian3.negate(camera.position, camera.direction), camera.direction);
    Cartesian3.normalize(
      Cartesian3.cross(camera.direction, Cartesian3.UNIT_Z, camera.right),
      camera.right,
    );
    Cartesian3.cross(camera.right, camera.direction, camera.up);
  }
}

/** Metres that the camera lacks to be at the margin above the ground, or a negative number. */
function measureMissingHeight({ scene, camera }: Viewer, margin: number): number {
  const position = Cartographic.fromCartesian(camera.positionWC);
  const ground = position && scene.globe.getHeight(position);
  return ground === undefined ? 0 : ground + margin - position.height;
}
