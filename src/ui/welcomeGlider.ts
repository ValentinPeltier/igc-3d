import { Cartesian3, Matrix3, Matrix4 } from 'cesium';
import { WELCOME_GLIDER } from '../config';
import type { Outfit } from '../gear/outfit';
import type { ModelUris } from '../map/paraglider';
import type { Settings } from '../settings';
import { createElement } from './dom';
import { ModelScene, radians } from './modelScene';
import { WINDOWED_PAGES_QUERY } from './page';
import { findCircleFlight } from './circleFlight';
import { placeCamera } from './previewCamera';

export interface WelcomeGlider {
  element: HTMLElement;
  /** Follows the settings: the gear, the lean, and whether the model is shown. */
  update: () => void;
}

/**
 * A paraglider that circles above the welcome screen. It only holds a 3D context while that screen is there.
 */
export function createWelcomeGlider(
  load: (outfit: Outfit) => Promise<ModelUris>,
  settings: () => Settings,
): WelcomeGlider {
  const element = createElement('div', 'welcome-glider');
  element.setAttribute('aria-hidden', 'true');
  let stage: Stage | undefined;

  new IntersectionObserver(([entry]) => {
    if (entry!.isIntersecting && !stage) {
      try {
        stage = new Stage(element, load, settings);
      } catch (error) {
        // Without a 3D context, the welcome screen works as well.
        console.warn(error);
      }
    } else if (!entry!.isIntersecting && stage) {
      stage.destroy();
      stage = undefined;
    }
  }).observe(element);

  return {
    element,
    update: () => stage?.update(),
  };
}

/** The 3D scene, and its flight. */
class Stage {
  private readonly scene: ModelScene;
  private readonly resize: ResizeObserver;
  private frame: number | undefined;
  private turned = 0;
  private previousMs: number | undefined;

  constructor(
    private readonly view: HTMLElement,
    load: (outfit: Outfit) => Promise<ModelUris>,
    private readonly settings: () => Settings,
  ) {
    this.scene = new ModelScene(view, load, WELCOME_GLIDER.fieldOfViewDeg);
    this.resize = new ResizeObserver(() => this.frameCircle());
    this.resize.observe(view);
    this.update();
    this.animate(performance.now());
  }

  update(): void {
    const { showsModel } = this.settings();
    this.view.style.visibility = showsModel ? '' : 'hidden';
    this.fly();
    void this.scene.show(this.settings());
  }

  destroy(): void {
    cancelAnimationFrame(this.frame!);
    this.resize.disconnect();
    this.scene.destroy();
  }

  private readonly animate = (nowMs: number): void => {
    const seconds = (nowMs - (this.previousMs ?? nowMs)) / 1000;
    this.previousMs = nowMs;
    if (this.isMoving()) {
      this.turned += (2 * Math.PI * seconds) / WELCOME_GLIDER.turnSeconds;
      this.fly();
    }
    this.frame = requestAnimationFrame(this.animate);
  };

  /** Not behind the page of a phone, which it would make jerky, nor for who asks for less motion. */
  private isMoving(): boolean {
    const isCovered =
      !window.matchMedia(WINDOWED_PAGES_QUERY).matches && document.querySelector('dialog.page[open]') !== null;
    return (
      !isCovered &&
      this.settings().showsModel &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  private fly(): void {
    const { position, yaw, roll } = findCircleFlight(
      this.turned,
      WELCOME_GLIDER.circleRadiusM,
      this.settings().leans ? radians(WELCOME_GLIDER.bankDeg) : 0,
    );
    const rotation = Matrix3.multiply(Matrix3.fromRotationZ(yaw), Matrix3.fromRotationX(roll), new Matrix3());
    this.scene.place(Matrix4.fromRotationTranslation(rotation, Cartesian3.fromArray(position)));
  }

  /** Looks north, a little down, from where the whole circle fits in the view. */
  private frameCircle(): void {
    const { clientWidth, clientHeight } = this.view;
    if (!clientWidth || !clientHeight) {
      return;
    }
    const { fieldOfViewDeg, pitchDeg, targetUpM, frameRadiusM } = WELCOME_GLIDER;
    const aspect = clientWidth / clientHeight;
    // CesiumJS gives the field of view to the largest side.
    const smallest = Math.atan(Math.tan(radians(fieldOfViewDeg) / 2) * Math.min(aspect, 1 / aspect));
    const { position, direction, up, right } = placeCamera({
      target: [0, 0, targetUpM],
      heading: 0,
      pitch: radians(pitchDeg),
      range: frameRadiusM / Math.sin(smallest),
    });
    const { camera, scene } = this.scene.widget;
    camera.position = Cartesian3.fromArray(position);
    camera.direction = Cartesian3.fromArray(direction);
    camera.up = Cartesian3.fromArray(up);
    camera.right = Cartesian3.fromArray(right);
    this.scene.light(direction, up);
    scene.requestRender();
  }
}
