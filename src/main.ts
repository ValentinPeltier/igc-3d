import 'cesium/Build/Cesium/Widgets/widgets.css';
import './styles.css';
import type { Viewer } from 'cesium';
import { CameraModes } from './camera/cameraModes';
import { createGestures } from './camera/gestures';
import { smoothMouseInput } from './camera/inputSmoothing';
import { MAX_FILE_SIZE_MB } from './config';
import { AppError } from './errors';
import { type Message, t } from './i18n';
import { parseIgc } from './igc/parseIgc';
import { prepareFlight } from './igc/prepareFlight';
import type { Flight } from './igc/types';
import { computeAltitudeOffset } from './map/altitudeCalibration';
import { createViewer } from './map/createViewer';
import { moveParaglider, placeParaglider } from './map/paraglider';
import { preloadTilesAround } from './map/tilePreloader';
import { Track } from './map/track';
import { Player } from './playback/player';
import { createControlBar } from './ui/controlBar';
import { createFileDrop } from './ui/fileDrop';
import { FlightInfo } from './ui/flightInfo';
import { Notifications } from './ui/notifications';
import { createRecordingMode } from './ui/recordingMode';
import { createSettingsPanel } from './ui/settingsPanel';

document.title = t('app.title');
start();

function start(): void {
  const notifications = new Notifications(document.body);
  try {
    startApp(document.querySelector<HTMLElement>('#map')!, notifications);
  } catch (error) {
    notifications.showError(toMessage(error));
  }
}

function startApp(map: HTMLElement, notifications: Notifications): void {
  const viewer = createMap(map, notifications);
  const cameraModes = new CameraModes(viewer, createGestures(viewer));
  const player = new Player(viewer);
  const track = new Track(viewer);
  player.onTick(() => track.setElapsedSeconds(player.elapsedSeconds()));
  let currentFlight: Flight | null = null;

  const fileDrop = createFileDrop(document.body, (file) => void openFile(file));
  const flightInfo = new FlightInfo(document.body, player);
  const settingsPanel = createSettingsPanel(document.body, {
    changeTrackMode: (mode) => track.setMode(mode),
    changeOffset(offsetM) {
      if (currentFlight) {
        track.draw(currentFlight, offsetM);
        moveParaglider(currentFlight, offsetM);
      }
    },
  });
  const controlBar = createControlBar(document.body, player, cameraModes, {
    startRecordingMode: createRecordingMode(document.body, map),
    toggleSettings: settingsPanel.toggle,
    openFilePicker: fileDrop.openPicker,
  });

  let lastRequest = 0;
  async function openFile(file: File): Promise<void> {
    lastRequest += 1;
    const request = lastRequest;
    notifications.clear();
    fileDrop.setBusy(true);
    try {
      const flight = await readFlight(file);
      const { offsetM, warning } = await computeAltitudeOffset(viewer, flight);
      // Another file may have been chosen in the meantime.
      if (request === lastRequest) {
        showFlight(flight, offsetM);
        notifications.showWarnings(warning ? [...flight.warnings, warning] : flight.warnings);
      }
    } catch (error) {
      if (request === lastRequest) {
        notifications.showError(toMessage(error));
      }
    } finally {
      if (request === lastRequest) {
        fileDrop.setBusy(false);
      }
    }
  }

  function showFlight(flight: Flight, offsetM: number): void {
    if (!currentFlight) {
      // Not earlier, to spare the Cesium ion quota on the welcome screen.
      preloadTilesAround(viewer);
      fileDrop.hideWelcome();
    }
    currentFlight = flight;
    track.draw(flight, offsetM);
    const paraglider = placeParaglider(viewer, flight, offsetM);
    player.load(flight);
    cameraModes.setParaglider(paraglider);
    settingsPanel.setOffset(offsetM);
    flightInfo.setFlight(flight);
    controlBar.setFlight(flight);
  }
}

function createMap(container: HTMLElement, notifications: Notifications): Viewer {
  let hasShownLoadError = false;
  const viewer = createViewer(container, () => {
    if (!hasShownLoadError) {
      hasShownLoadError = true;
      notifications.showError({ key: 'errors.mapLoadFailed' });
    }
  });
  smoothMouseInput(viewer);
  return viewer;
}

async function readFlight(file: File): Promise<Flight> {
  if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
    throw new AppError('errors.fileTooLarge', { max: MAX_FILE_SIZE_MB });
  }
  return prepareFlight(parseIgc(await file.text()));
}

function toMessage(error: unknown): Message {
  if (error instanceof AppError) {
    return { key: error.messageKey, params: error.params };
  }
  console.error(error);
  return { key: 'errors.unexpected' };
}
