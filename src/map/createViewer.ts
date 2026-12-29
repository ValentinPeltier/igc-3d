import {
  createWorldImageryAsync,
  ImageryLayer,
  Ion,
  IonWorldImageryStyle,
  Terrain,
  Viewer,
} from 'cesium';
import { MAX_PIXEL_RATIO } from '../config';
import { AppError } from '../errors';

/** Creates the 3D map, with the world terrain and aerial imagery of Cesium ion. */
export function createViewer(container: HTMLElement): Viewer {
  const token = import.meta.env.VITE_CESIUM_ION_TOKEN;
  if (!token) {
    throw new AppError('errors.missingToken');
  }
  Ion.defaultAccessToken = token;

  const viewer = new Viewer(container, {
    terrain: Terrain.fromWorldTerrain(),
    baseLayer: ImageryLayer.fromProviderAsync(
      createWorldImageryAsync({ style: IonWorldImageryStyle.AERIAL }),
    ),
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
  return viewer;
}
