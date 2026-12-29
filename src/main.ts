import 'cesium/Build/Cesium/Widgets/widgets.css';
import './styles.css';
import type { Viewer } from 'cesium';
import shortFlight from '../tests/fixtures/short-flight.igc?raw';
import { CameraModes } from './camera/cameraModes';
import { createGestures } from './camera/gestures';
import { smoothMouseInput } from './camera/inputSmoothing';
import { AppError } from './errors';
import { t } from './i18n';
import { parseIgc } from './igc/parseIgc';
import { prepareFlight } from './igc/prepareFlight';
import { computeAltitudeOffset } from './map/altitudeCalibration';
import { createViewer } from './map/createViewer';
import { placeParaglider } from './map/paraglider';
import { preloadTilesAround } from './map/tilePreloader';
import { drawTrack } from './map/track';
import { Player } from './playback/player';
import { createControlBar } from './ui/controlBar';

document.title = t('app.title');
void start();

async function start(): Promise<void> {
  const container = document.querySelector<HTMLElement>('#map')!;
  try {
    const viewer = createViewer(container);
    preloadTilesAround(viewer);
    smoothMouseInput(viewer);
    const cameraModes = new CameraModes(viewer, createGestures(viewer));
    const player = new Player(viewer);
    await showFlight(viewer, player, cameraModes, await loadSampleText());
    createControlBar(document.body, viewer, player, cameraModes);
    player.onChange(() => {
      if (player.isPlaying()) {
        cameraModes.followOnPlay();
      }
    });
  } catch (error) {
    if (!(error instanceof AppError)) {
      throw error;
    }
    container.textContent = t(error.messageKey, error.params);
  }
}

async function showFlight(
  viewer: Viewer,
  player: Player,
  cameraModes: CameraModes,
  text: string,
): Promise<void> {
  const flight = prepareFlight(parseIgc(text));
  const { offsetM } = await computeAltitudeOffset(viewer, flight);
  drawTrack(viewer, flight, offsetM);
  cameraModes.setParaglider(placeParaglider(viewer, flight, offsetM));
  player.load(flight);
  cameraModes.setCameraMode('overview');
}

// Temporary, until the file picker of milestone 7: in development, ?flight=1 opens the first file of
// flights.local/. Real flights must not end up in the production build.
async function loadSampleText(): Promise<string> {
  if (!import.meta.env.DEV) {
    return shortFlight;
  }
  const files = import.meta.glob<string>('../flights.local/*.igc', {
    query: '?raw',
    import: 'default',
  });
  const index = Number(new URLSearchParams(location.search).get('flight') ?? 1) - 1;
  const load = Object.values(files)[index];
  return load ? load() : shortFlight;
}
