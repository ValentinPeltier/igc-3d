import {
  Cartesian3,
  CesiumWidget,
  Color,
  DirectionalLight,
  Matrix4,
  Model,
  type PerspectiveFrustum,
  Transforms,
} from 'cesium';
import {
  type GearPart,
  MAX_PIXEL_RATIO,
  PREVIEW_FIELD_OF_VIEW_DEG,
  PREVIEW_FRAMES,
  PREVIEW_MOVE_MS,
  PREVIEW_RANGE_M,
} from '../config';
import { t } from '../i18n';
import { findHeadShift, type Outfit, type Shift } from '../gear/outfit';
import type { ModelUris } from '../map/paraglider';
import { createElement, createIconButton, keepTranslated } from './dom';
import { listenToOrbit, type OrbitMoves } from './previewGestures';
import { moveToward, type Orbit, pan, placeCamera, turn, zoom } from './previewCamera';

/** Any place does: the preview shows no ground. */
const FRAME = Transforms.eastNorthUpToFixedFrame(Cartesian3.fromDegrees(0, 0, 1000));
const radians = (degrees: number) => (degrees * Math.PI) / 180;

export interface GearPreview {
  element: HTMLElement;
  /** Frames a part of the gear. */
  focus: (part: GearPart) => void;
  /** Shows another outfit, without moving the camera. */
  show: (outfit: Outfit) => void;
}

/**
 * A 3D view of the pilot and the wing, to turn around. It only holds a 3D context while it is on the screen:
 * phones allow few of them.
 */
export function createGearPreview(
  load: (outfit: Outfit) => Promise<ModelUris>,
  outfit: () => Outfit,
): GearPreview {
  const element = createElement('div', 'gear-preview');
  const view = createElement('div', 'gear-preview-view');
  view.tabIndex = 0;
  view.setAttribute('role', 'img');
  keepTranslated(view, () => view.setAttribute('aria-label', t('settings.preview')));
  let part: GearPart = 'wing';
  let stage: Stage | undefined;
  const recenter = createIconButton('recenter', () => t('settings.recenterPreview'), () => stage?.focus(part, true));
  recenter.classList.add('gear-recenter');
  element.append(view, recenter);

  new IntersectionObserver(([entry]) => {
    if (entry!.isIntersecting && !stage) {
      try {
        stage = new Stage(view, load);
        stage.focus(part);
        void stage.show(outfit());
      } catch (error) {
        // Without a 3D context, the choices still work.
        console.warn(error);
        element.hidden = true;
      }
    } else if (!entry!.isIntersecting && stage) {
      stage.destroy();
      stage = undefined;
    }
  }).observe(element);

  return {
    element,
    focus: (next) => {
      part = next;
      stage?.focus(part, true);
    },
    show: (next) => void stage?.show(next),
  };
}

/** The 3D scene of the preview. */
class Stage {
  private readonly widget: CesiumWidget;
  private model: Model | undefined;
  private part: GearPart = 'wing';
  private orbit: Orbit = { target: [0, 0, 0], heading: 0, pitch: 0, range: 1 };
  /** The next frame of a move of the camera, while it goes to a part. */
  private moving: number | undefined;
  private start: Orbit['target'] = [0, 0, 0];
  private latest = 0;
  /** Where the harness shown holds the head, which the helmet frame follows. */
  private headShift: Shift = { forward: 0, up: 0 };
  private readonly resize: ResizeObserver;
  private readonly stopListening: () => void;

  constructor(
    private readonly view: HTMLElement,
    private readonly load: (outfit: Outfit) => Promise<ModelUris>,
  ) {
    this.widget = new CesiumWidget(view, {
      baseLayer: false,
      globe: false,
      skyBox: false,
      skyAtmosphere: false,
      // The sky behind is drawn by the page, through the canvas.
      contextOptions: { webgl: { alpha: true } },
      orderIndependentTranslucency: false,
      requestRenderMode: true,
      maximumRenderTimeChange: Infinity,
      creditContainer: document.createElement('div'),
    });
    const { scene, camera } = this.widget;
    scene.backgroundColor = Color.TRANSPARENT;
    scene.sun = undefined;
    scene.moon = undefined;
    this.widget.resolutionScale = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
    scene.screenSpaceCameraController.enableInputs = false;
    camera.lookAtTransform(FRAME);
    (camera.frustum as PerspectiveFrustum).fov = radians(PREVIEW_FIELD_OF_VIEW_DEG);
    camera.frustum.near = 0.05;
    this.stopListening = listenToOrbit(view, this.createMoves());
    // A change of size during a move, such as a scrollbar that appears, does not cut it short.
    this.resize = new ResizeObserver(() => this.focus(this.part, this.moving !== undefined));
    this.resize.observe(view);
  }

  /** Frames a part, at once or with a move of the camera. */
  focus(part: GearPart, isMoving = false): void {
    this.part = part;
    const { forward, up, radius, headingDeg, pitchDeg } = PREVIEW_FRAMES[part];
    const shift = part === 'helmet' ? this.headShift : { forward: 0, up: 0 };
    this.start = [forward + shift.forward, 0, up + shift.up];
    const end: Orbit = {
      target: this.start,
      range: this.fitRange(radius),
      heading: radians(headingDeg),
      pitch: radians(pitchDeg),
    };
    this.stopMoving();
    if (isMoving && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.moveTo(end);
      return;
    }
    this.orbit = end;
    this.apply();
  }

  async show(outfit: Outfit): Promise<void> {
    const request = ++this.latest;
    try {
      const { near, far } = await this.load(outfit);
      URL.revokeObjectURL(far);
      const model = await Model.fromGltfAsync({
        url: near,
        modelMatrix: FRAME,
        environmentMapOptions: { enabled: false },
      });
      if (request !== this.latest || this.widget.isDestroyed()) {
        model.destroy();
        URL.revokeObjectURL(near);
        return;
      }
      this.replaceModel(model, near);
      this.followHead(findHeadShift(outfit));
    } catch (error) {
      console.warn(error);
    }
  }

  destroy(): void {
    this.latest += 1;
    this.stopMoving();
    this.stopListening();
    this.resize.disconnect();
    this.widget.destroy();
  }

  /** Keeps the helmet in the middle of its frame when another harness moves it. */
  private followHead(shift: Shift): void {
    if (shift.up === this.headShift.up && shift.forward === this.headShift.forward) {
      return;
    }
    this.headShift = shift;
    if (this.part === 'helmet') {
      this.focus(this.part, true);
    }
  }

  private moveTo(end: Orbit): void {
    const from = this.orbit;
    const begin = performance.now();
    const step = (now: number) => {
      const share = (now - begin) / PREVIEW_MOVE_MS;
      this.orbit = moveToward(from, end, share);
      this.moving = share < 1 ? requestAnimationFrame(step) : undefined;
      this.apply();
    };
    this.moving = requestAnimationFrame(step);
  }

  private stopMoving(): void {
    if (this.moving !== undefined) {
      cancelAnimationFrame(this.moving);
      this.moving = undefined;
    }
  }

  /** The previous model stays on the screen until the new one is ready. */
  private replaceModel(model: Model, uri: string): void {
    const previous = this.model;
    this.model = model;
    const { scene } = this.widget;
    model.readyEvent.addEventListener(() => {
      URL.revokeObjectURL(uri);
      if (previous && !scene.isDestroyed()) {
        scene.primitives.remove(previous);
      }
      scene.requestRender();
    });
    scene.primitives.add(model);
    this.renderUntilReady(model);
  }

  /** A model only loads while frames are drawn. */
  private renderUntilReady(model: Model): void {
    if (this.widget.isDestroyed() || model.isDestroyed()) {
      return;
    }
    this.widget.scene.requestRender();
    if (!model.ready) {
      requestAnimationFrame(() => this.renderUntilReady(model));
    }
  }

  /** Distance from which a sphere of this radius fills the smallest side of the view. */
  private fitRange(radius: number): number {
    const { clientWidth, clientHeight } = this.view;
    const aspect = clientWidth / Math.max(clientHeight, 1);
    const half = radians(PREVIEW_FIELD_OF_VIEW_DEG) / 2;
    // CesiumJS gives the field of view to the largest side.
    const smallest = Math.atan(Math.tan(half) * Math.min(aspect, 1 / aspect));
    return radius / Math.sin(smallest || half);
  }

  private createMoves(): OrbitMoves {
    // A gesture takes over from a move of the camera.
    const move = (orbit: Orbit) => {
      this.stopMoving();
      this.orbit = orbit;
      this.apply();
    };
    return {
      turn: (heading, pitch) => move(turn(this.orbit, heading, pitch)),
      zoom: (factor) => move(zoom(this.orbit, factor, PREVIEW_RANGE_M)),
      pan: (share) => {
        const { clientWidth, clientHeight } = this.view;
        const longest = Math.max(clientWidth, clientHeight);
        const half = Math.tan(radians(PREVIEW_FIELD_OF_VIEW_DEG) / 2);
        const fieldOfView = 2 * Math.atan((half * clientHeight) / longest);
        move(pan(this.orbit, share, fieldOfView, this.start, PREVIEW_FRAMES.wing.radius));
      },
    };
  }

  private apply(): void {
    const { scene, camera } = this.widget;
    const { position, direction, up, right } = placeCamera(this.orbit);
    camera.position = Cartesian3.fromArray(position);
    camera.direction = Cartesian3.fromArray(direction);
    camera.up = Cartesian3.fromArray(up);
    camera.right = Cartesian3.fromArray(right);
    // The light comes from over the shoulder of who looks: every side turned to the camera is lit.
    const light = Cartesian3.fromArray(direction.map((value, axis) => value - 0.6 * up[axis]!));
    const world = Matrix4.multiplyByPointAsVector(FRAME, light, new Cartesian3());
    scene.light = new DirectionalLight({
      direction: Cartesian3.normalize(world, world),
      intensity: 2.5,
    });
    scene.requestRender();
  }
}
