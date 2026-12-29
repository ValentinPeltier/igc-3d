import {
  Cartesian3,
  createWorldImageryAsync,
  type Event,
  ImageryLayer,
  Ion,
  IonWorldImageryStyle,
  Math as CesiumMath,
  Terrain,
  Viewer,
} from 'cesium';
import { MAX_PIXEL_RATIO, WELCOME_VIEW } from '../config';
import { AppError } from '../errors';

/**
 * Creates the 3D map, with the world terrain and aerial imagery of Cesium ion.
 * onLoadError is called each time the terrain or the imagery fails to load.
 */
export function createViewer(container: HTMLElement, onLoadError: () => void): Viewer {
  const token = import.meta.env.VITE_CESIUM_ION_TOKEN;
  if (!token) {
    throw new AppError('errors.missingToken');
  }
  Ion.defaultAccessToken = token;

  const terrain = Terrain.fromWorldTerrain();
  const baseLayer = ImageryLayer.fromProviderAsync(
    createWorldImageryAsync({ style: IonWorldImageryStyle.AERIAL }),
  );
  for (const source of [terrain, baseLayer]) {
    source.errorEvent.addEventListener(onLoadError);
    source.readyEvent.addEventListener((provider: { errorEvent: Event }) => {
      provider.errorEvent.addEventListener(onLoadError);
    });
  }

  const viewer = new Viewer(container, {
    terrain,
    baseLayer,
    animation: false,
    timeline: false,
    baseLayerPicker: false,
    geocoder: false,
    homeButton: false,
    sceneModePicker: false,
    navigationHelpButton: false,
    fullscreenButton: false,
    infoBox: false,
    selectionIndicator: false,
    shouldAnimate: false,
  });
  // Mountains must hide the parts of the track that are behind them.
  viewer.scene.globe.depthTestAgainstTerrain = true;
  // Cesium ignores the screen density by default, which makes lines jagged on phones.
  viewer.resolutionScale = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  viewer.camera.setView({
    destination: Cartesian3.fromDegrees(
      WELCOME_VIEW.longitude,
      WELCOME_VIEW.latitude,
      WELCOME_VIEW.height,
    ),
    orientation: {
      heading: CesiumMath.toRadians(WELCOME_VIEW.headingDeg),
      pitch: CesiumMath.toRadians(WELCOME_VIEW.pitchDeg),
      roll: 0,
    },
  });
  return viewer;
}
