import {
  Cartesian3,
  Math as CesiumMath,
  Matrix3,
  Matrix4,
  type PerspectiveFrustum,
  Transforms,
  type Viewer,
} from 'cesium';
import { WELCOME_GLIDER, WELCOME_VIEW } from '../config';
import type { Outfit } from '../gear/outfit';
import type { ModelUris } from '../map/paraglider';
import type { Settings } from '../settings';
import { findCircleFlight } from './circleFlight';
import { createElement } from './dom';
import { createViewLight, ModelScene } from './modelScene';
import { WINDOWED_PAGES_QUERY } from './page';

export interface WelcomeGlider {
  /** Resolves once the paraglider is drawn, or when there is none to wait for. */
  ready: Promise<void>;
  /** Follows the settings: the gear, the lean, and whether the model is shown. */
  update: () => void;
  /** Tells whether it moves on the screen. */
  isFlying: () => boolean;
  /** Takes it away with the welcome screen. */
  remove: () => void;
}

/**
 * A paraglider that circles in the landscape behind the welcome screen: it moves and changes size with the view.
 * It has its own canvas over the map, which then does not draw again at each frame.
 */
export function createWelcomeGlider(
  welcome: HTMLElement,
  viewer: Viewer,
  load: (outfit: Outfit) => Promise<ModelUris>,
  settings: () => Settings,
): WelcomeGlider {
  const element = createElement('div', 'welcome-glider');
  element.setAttribute('aria-hidden', 'true');
  // Under the welcome screen, which shades it like the landscape.
  welcome.before(element);
  let stage: Stage | undefined;
  try {
    stage = new Stage(element, viewer, load, settings);
  } catch (error) {
    // Without a 3D context, the welcome screen works as well.
    console.warn(error);
  }
  return {
    ready: stage?.ready ?? Promise.resolve(),
    update: () => stage?.update(),
    isFlying: () => stage?.isFlying() ?? false,
    remove() {
      stage?.destroy();
      stage = undefined;
      element.remove();
    },
  };
}

/** The point of the landscape around which it circles, ahead of the first view. */
function findFrame(): Matrix4 {
  const { longitude, latitude, height, headingDeg } = WELCOME_VIEW;
  const { distanceM, elevationDeg } = WELCOME_GLIDER;
  const camera = Transforms.eastNorthUpToFixedFrame(Cartesian3.fromDegrees(longitude, latitude, height));
  const heading = CesiumMath.toRadians(headingDeg);
  const elevation = CesiumMath.toRadians(elevationDeg);
  const ahead = new Cartesian3(
    distanceM * Math.cos(elevation) * Math.sin(heading),
    distanceM * Math.cos(elevation) * Math.cos(heading),
    distanceM * Math.sin(elevation),
  );
  return Transforms.eastNorthUpToFixedFrame(Matrix4.multiplyByPoint(camera, ahead, new Cartesian3()));
}

/** The 3D scene, and its flight. */
class Stage {
  private readonly scene: ModelScene;
  private turned = 0;
  private previousMs: number | undefined;
  readonly ready: Promise<void>;

  constructor(
    private readonly view: HTMLElement,
    private readonly viewer: Viewer,
    load: (outfit: Outfit) => Promise<ModelUris>,
    private readonly settings: () => Settings,
  ) {
    const { fov } = viewer.camera.frustum as PerspectiveFrustum;
    this.scene = new ModelScene(view, load, CesiumMath.toDegrees(fov!), findFrame(), WELCOME_GLIDER.scale);
    // The camera takes the axes of the map, those of the Earth.
    this.scene.widget.camera.lookAtTransform(Matrix4.IDENTITY);
    const shown = this.update();
    this.ready = settings().showsModel
      ? shown.then((isShown) => (isShown ? this.scene.firstModel : undefined))
      : Promise.resolve();
    // Just before each frame of this canvas is drawn: a frame of its own would show one frame late.
    this.scene.widget.scene.preUpdate.addEventListener(this.animate);
  }

  isFlying(): boolean {
    return (
      this.settings().showsModel && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  /** Resolves as `ModelScene.show`. */
  update(): Promise<boolean> {
    this.view.style.visibility = this.settings().showsModel ? '' : 'hidden';
    this.fly();
    return this.scene.show(this.settings());
  }

  destroy(): void {
    this.scene.destroy();
  }

  private readonly animate = (): void => {
    // The time of the frame, which is as regular as the screen, unlike the time of this call.
    const nowMs = Number(document.timeline.currentTime);
    const seconds = (nowMs - (this.previousMs ?? nowMs)) / 1000;
    this.previousMs = nowMs;
    // Not behind the page of a phone, which it would make jerky.
    const isCovered =
      !window.matchMedia(WINDOWED_PAGES_QUERY).matches && document.querySelector('dialog.page[open]') !== null;
    if (isCovered || !this.settings().showsModel) {
      return;
    }
    if (this.isFlying()) {
      this.turned += (2 * Math.PI * seconds) / WELCOME_GLIDER.turnSeconds;
      this.fly();
    }
    this.followMap();
  };

  private fly(): void {
    const { position, yaw, roll } = findCircleFlight(
      this.turned,
      WELCOME_GLIDER.circleRadiusM,
      this.settings().leans ? CesiumMath.toRadians(WELCOME_GLIDER.bankDeg) : 0,
    );
    const rotation = Matrix3.multiply(Matrix3.fromRotationZ(yaw), Matrix3.fromRotationX(roll), new Matrix3());
    this.scene.place(Matrix4.fromRotationTranslation(rotation, Cartesian3.fromArray(position)));
  }

  /** Looks from where the map is seen, as the user moves and zooms. */
  private followMap(): void {
    const { camera, scene } = this.scene.widget;
    const map = this.viewer.camera;
    Cartesian3.clone(map.positionWC, camera.position);
    Cartesian3.clone(map.directionWC, camera.direction);
    Cartesian3.clone(map.upWC, camera.up);
    Cartesian3.clone(map.rightWC, camera.right);
    scene.light = createViewLight(map.directionWC, map.upWC);
    scene.requestRender();
  }
}
