import {
  Cartesian3,
  Credit,
  CreditDisplay,
  FeatureDetection,
  ImageryLayer,
  Math as CesiumMath,
  Viewer,
} from 'cesium';
import { MAX_PIXEL_RATIO, MSAA_SAMPLES, SITE_ADDRESS, WELCOME_VIEW } from '../config';
import { PhotoImageryProvider } from './imageryProvider';
import { fitTileCache } from './tileCache';
import { setViewDetail } from './viewDetail';
import { MapterhornTerrainProvider } from './terrainProvider';

const CESIUM_CREDIT =
  '<a href="https://cesium.com/platform/cesiumjs/" target="_blank" rel="noopener">CesiumJS</a>';

/**
 * Creates the 3D map, with its terrain and aerial imagery.
 * onLoadError is called each time the terrain or the imagery fails to load.
 */
export function createViewer(container: HTMLElement, onLoadError: () => void): Viewer {
  const terrainProvider = new MapterhornTerrainProvider();
  const imageryProvider = new PhotoImageryProvider();
  terrainProvider.errorEvent.addEventListener(onLoadError);
  imageryProvider.loadFailed.addEventListener(onLoadError);
  // In Firefox, CesiumJS listens to the touch and mouse events because of a bug of 2018. The gestures of
  // the site, which hold the pointer events back, would have no effect there.
  Object.assign(FeatureDetection, { supportsPointerEvents: () => true });
  // The default one shows the logo of Cesium ion, which the site does not use.
  CreditDisplay.cesiumCredit = new Credit(CESIUM_CREDIT, true);

  const viewer = new Viewer(container, {
    terrainProvider,
    baseLayer: new ImageryLayer(imageryProvider),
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
    msaaSamples:
      window.devicePixelRatio >= MAX_PIXEL_RATIO ? MSAA_SAMPLES.dense : MSAA_SAMPLES.normal,
    // Only the track, the names and the model are translucent: sorting them exactly would cost passes
    // over the whole screen.
    orderIndependentTranslucency: false,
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
  // By day, CesiumJS draws its unlit side as a black dot in the sky.
  viewer.scene.moon = undefined;
  setViewDetail(viewer, 'welcome');
  fitTileCache(viewer);
  signSite(viewer.bottomContainer as HTMLElement);
  followCreditsHeight(viewer.bottomContainer as HTMLElement);
  return viewer;
}

/** In the strip of the credits, so that it is in the videos too, but apart from them. */
function signSite(strip: HTMLElement): void {
  const link = document.createElement('a');
  link.className = 'site-signature';
  link.href = `https://${SITE_ADDRESS}`;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = SITE_ADDRESS;
  strip.append(link);
}

/** The interface leaves under it exactly the room the credits take: one line, or two with more sources. */
function followCreditsHeight(credits: HTMLElement): void {
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--credits-height', `${credits.offsetHeight}px`);
  }).observe(credits);
}
