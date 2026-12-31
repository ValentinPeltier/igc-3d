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
import { MAX_PIXEL_RATIO } from '../config';
import type { Outfit } from '../gear/outfit';
import type { ModelUris } from '../map/paraglider';

/** Any place does: these scenes show no ground. */
export const FRAME = Transforms.eastNorthUpToFixedFrame(Cartesian3.fromDegrees(0, 0, 1000));
export const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The light comes from over the shoulder of who looks: every side turned to the camera is lit. */
export function createViewLight(direction: Cartesian3, up: Cartesian3): DirectionalLight {
  const tilted = Cartesian3.subtract(direction, Cartesian3.multiplyByScalar(up, 0.6, new Cartesian3()), new Cartesian3());
  return new DirectionalLight({ direction: Cartesian3.normalize(tilted, tilted), intensity: 2.5 });
}

/** A 3D scene with the paraglider alone, over the page behind it. */
export class ModelScene {
  readonly widget: CesiumWidget;
  private model: Model | undefined;
  private matrix: Matrix4;
  private latest = 0;
  private resolveFirstModel!: () => void;
  /** Resolves once a first model is ready to be drawn. */
  readonly firstModel = new Promise<void>((resolve) => (this.resolveFirstModel = resolve));

  constructor(
    view: HTMLElement,
    private readonly load: (outfit: Outfit) => Promise<ModelUris>,
    fieldOfViewDeg: number,
    /** Where the model is placed from. */
    private readonly frame = FRAME,
    private readonly scale = 1,
  ) {
    this.matrix = Matrix4.clone(frame);
    this.widget = new CesiumWidget(view, {
      baseLayer: false,
      globe: false,
      skyBox: false,
      skyAtmosphere: false,
      // What is behind is drawn by the page, through the canvas.
      contextOptions: { webgl: { alpha: true } },
      orderIndependentTranslucency: false,
      requestRenderMode: true,
      showRenderLoopErrors: false,
      maximumRenderTimeChange: Infinity,
      creditContainer: document.createElement('div'),
    });
    const { scene, camera } = this.widget;
    scene.backgroundColor = Color.TRANSPARENT;
    scene.sun = undefined;
    scene.moon = undefined;
    this.widget.resolutionScale = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
    scene.screenSpaceCameraController.enableInputs = false;
    camera.lookAtTransform(frame);
    (camera.frustum as PerspectiveFrustum).fov = radians(fieldOfViewDeg);
    camera.frustum.near = 0.05;
  }

  /** Shows the model of an outfit. Resolves to false when it cannot, or when another one was asked since. */
  async show(outfit: Outfit): Promise<boolean> {
    const request = ++this.latest;
    try {
      const { near, far } = await this.load(outfit);
      URL.revokeObjectURL(far);
      const model = await Model.fromGltfAsync({
        url: near,
        modelMatrix: this.matrix,
        scale: this.scale,
        environmentMapOptions: { enabled: false },
      });
      if (request !== this.latest || this.widget.isDestroyed()) {
        model.destroy();
        URL.revokeObjectURL(near);
        return false;
      }
      this.replaceModel(model, near);
      return true;
    } catch (error) {
      console.warn(error);
      return false;
    }
  }

  /** Moves the model, from the frame of the scene. */
  place(local: Matrix4): void {
    this.matrix = Matrix4.multiplyTransformation(this.frame, local, this.matrix);
    if (this.model) {
      this.model.modelMatrix = this.matrix;
    }
    this.widget.scene.requestRender();
  }

  /** Lights the model for a camera of these axes, from the frame of the scene. */
  light(direction: readonly number[], up: readonly number[]): void {
    const [toward, above] = [direction, up].map((axis) =>
      Matrix4.multiplyByPointAsVector(this.frame, Cartesian3.fromArray([...axis]), new Cartesian3()),
    );
    this.widget.scene.light = createViewLight(toward!, above!);
  }

  destroy(): void {
    this.latest += 1;
    this.widget.destroy();
  }

  /** The previous model stays on the screen until the new one is ready. */
  private replaceModel(model: Model, uri: string): void {
    const previous = this.model;
    this.model = model;
    model.modelMatrix = this.matrix;
    const { scene } = this.widget;
    model.readyEvent.addEventListener(() => {
      URL.revokeObjectURL(uri);
      if (previous && !scene.isDestroyed()) {
        scene.primitives.remove(previous);
      }
      scene.requestRender();
      this.resolveFirstModel();
    });
    // A file that the graphics card refuses never gets ready.
    model.errorEvent.addEventListener(() => this.resolveFirstModel());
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
}
