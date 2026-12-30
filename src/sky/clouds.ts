import * as Cesium from 'cesium';
import {
  BlendingState,
  Cartesian2,
  Cartesian3,
  Ellipsoid,
  EllipsoidGeometry,
  GeometryInstance,
  Material,
  MaterialAppearance,
  Math as CesiumMath,
  Matrix4,
  Primitive,
  Transforms,
  VertexFormat,
  type Viewer,
} from 'cesium';
import {
  CLOUD_DEPTH_M,
  CLOUD_FADE_ALTITUDES_M,
  CLOUD_MIN_ABOVE_CAMERA_M,
  CLOUD_NOISE_PERIOD_M,
  MIDDLE_CLOUDS_M,
  MIDDLE_CLOUDS_MIN_GAP_M,
} from '../config';
import { createCloudNoise, NOISE_SIZE } from './cloudNoise';
import { CLOUD_SHADER } from './cloudShader';
import type { Lighting, Rgb } from './lighting';
import type { Weather } from './weather';

/** Farther than all the ground that the camera can see from the altitudes where clouds are drawn. */
const DOME_RADIUS_M = 900_000;
const MIN_COVER = 0.02;

/**
 * Clouds drawn on a dome around the camera, behind the whole landscape: they never hide the ground.
 * Their position in the dome is computed as if they were in the air, so they move as real ones.
 */
export class Clouds {
  private dome: { primitive: Primitive; material: Material } | null = null;
  /** Moves the noise, so that each day has its own clouds. */
  private shift = new Cartesian2();
  private metresPerRadian = new Cartesian2();

  constructor(private readonly viewer: Viewer) {}

  /** Chooses the clouds of a day, and the place that they are measured from. */
  setDay(day: number, latitudeDeg: number): void {
    const random = (seed: number) => CesiumMath.mod(Math.sin(day * seed) * 43758.5453, 1);
    this.shift = new Cartesian2(
      random(12.9898) * CLOUD_NOISE_PERIOD_M,
      random(78.233) * CLOUD_NOISE_PERIOD_M,
    );
    const radius = Ellipsoid.WGS84.maximumRadius;
    this.metresPerRadian = new Cartesian2(
      radius * Math.cos(CesiumMath.toRadians(latitudeDeg)),
      radius,
    );
  }

  /** Places the dome around the camera. To call before each rendering. */
  update(weather: Weather | null, lighting: Lighting, sunDirection: Cartesian3): void {
    const { scene, camera } = this.viewer;
    const { height: altitude, longitude, latitude } = camera.positionCartographic;
    const [fadeStart, fadeEnd] = CLOUD_FADE_ALTITUDES_M;
    const visibility = CesiumMath.clamp((fadeEnd - altitude) / (fadeEnd - fadeStart), 0, 1);
    const isEmpty =
      !weather || Math.max(weather.low, weather.middle, weather.high) < MIN_COVER;
    if (isEmpty || visibility === 0) {
      if (this.dome) {
        this.dome.primitive.show = false;
      }
      return;
    }

    const lowBase = Math.max(weather.baseM, altitude + CLOUD_MIN_ABOVE_CAMERA_M);
    this.dome ??= createDome(scene);
    const { primitive, material } = this.dome;
    primitive.show = true;
    const position = camera.positionWC;
    Matrix4.fromTranslation(position, primitive.modelMatrix);
    const frame = Transforms.eastNorthUpToFixedFrame(position);
    const findAxis = (index: number) =>
      Cartesian3.fromCartesian4(Matrix4.getColumn(frame, index, { x: 0, y: 0, z: 0, w: 0 } as never));
    const axes = [0, 1, 2].map(findAxis) as [Cartesian3, Cartesian3, Cartesian3];
    const [east, north, up] = axes;
    Object.assign(material.uniforms, {
      east,
      north,
      up,
      sunDirection: new Cartesian3(...axes.map((axis) => Cartesian3.dot(axis, sunDirection))),
      // Kept small, because the graphics card only has 7 digits.
      origin: new Cartesian2(
        CesiumMath.mod(longitude * this.metresPerRadian.x + this.shift.x, CLOUD_NOISE_PERIOD_M),
        CesiumMath.mod(latitude * this.metresPerRadian.y + this.shift.y, CLOUD_NOISE_PERIOD_M),
      ),
      altitude,
      lowCover: weather.low,
      // The camera that follows the pilot is often higher than the base: seen from the side, at their own
      // height, the clouds are shapeless walls. They stay above it instead.
      lowBase,
      lowDepth: CLOUD_DEPTH_M,
      middleCover: weather.middle,
      middleHeight: Math.max(MIDDLE_CLOUDS_M, lowBase + MIDDLE_CLOUDS_MIN_GAP_M),
      highCover: weather.high,
      lightColor: toCartesian(lighting.cloudLight),
      shadeColor: toCartesian(lighting.cloudShade),
      hazeColor: toCartesian(lighting.haze),
      visibility,
    });
  }
}

function createDome(scene: Viewer['scene']) {
  const material = new Material({
    fabric: {
      uniforms: {
        noise: Material.DefaultImageId,
        east: new Cartesian3(),
        north: new Cartesian3(),
        up: new Cartesian3(),
        sunDirection: new Cartesian3(),
        origin: new Cartesian2(),
        altitude: 0,
        lowCover: 0,
        lowBase: 0,
        lowDepth: 1,
        middleCover: 0,
        middleHeight: 0,
        highCover: 0,
        lightColor: new Cartesian3(),
        shadeColor: new Cartesian3(),
        hazeColor: new Cartesian3(),
        visibility: 0,
      },
      source: CLOUD_SHADER,
    },
  });
  material.uniforms.noise = createNoiseTexture(scene);
  const appearance = new MaterialAppearance({
    material,
    flat: true,
    materialSupport: MaterialAppearance.MaterialSupport.BASIC,
    // Drawn with the solid objects, so that the track and the names come after.
    translucent: false,
  });
  // CesiumJS would write the depth of a solid object, and hide what comes after it.
  appearance.getRenderState = () => ({
    depthTest: { enabled: true },
    depthMask: false,
    blending: BlendingState.ALPHA_BLEND,
  });
  const primitive = new Primitive({
    geometryInstances: new GeometryInstance({
      geometry: new EllipsoidGeometry({
        radii: new Cartesian3(DOME_RADIUS_M, DOME_RADIUS_M, DOME_RADIUS_M),
        stackPartitions: 16,
        slicePartitions: 24,
        vertexFormat: VertexFormat.POSITION_AND_NORMAL,
      }),
    }),
    appearance,
    asynchronous: false,
    allowPicking: false,
  });
  scene.primitives.add(primitive);
  return { primitive, material };
}

/**
 * Creates a texture that repeats and that has blurred copies for the distance. The materials of CesiumJS
 * cannot do it from an image, so this uses a part of CesiumJS that is not documented: check it when
 * upgrading.
 */
function createNoiseTexture(scene: Viewer['scene']): unknown {
  const { Sampler, Texture } = Cesium as unknown as UndocumentedCesium;
  const texture = new Texture({
    context: (scene as unknown as { context: unknown }).context,
    source: { arrayBufferView: createCloudNoise(), width: NOISE_SIZE, height: NOISE_SIZE },
    flipY: false,
    sampler: new Sampler({
      wrapS: WebGLRenderingContext.REPEAT,
      wrapT: WebGLRenderingContext.REPEAT,
      minificationFilter: Cesium.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR,
      magnificationFilter: Cesium.TextureMagnificationFilter.LINEAR,
    }),
  });
  texture.generateMipmap();
  return texture;
}

interface UndocumentedCesium {
  Sampler: new (options: object) => unknown;
  Texture: new (options: object) => { generateMipmap(): void };
}

function toCartesian([red, green, blue]: Rgb): Cartesian3 {
  return new Cartesian3(red, green, blue);
}
