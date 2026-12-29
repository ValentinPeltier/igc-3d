import 'cesium/Build/Cesium/Widgets/widgets.css';
import './styles.css';
import type { Viewer } from 'cesium';
import { CameraModes } from './camera/cameraModes';
import { createGestures } from './camera/gestures';
import { smoothMouseInput } from './camera/inputSmoothing';
import { EXAMPLE_FLIGHT_PATH, MAX_FILE_SIZE_MB, PARAGLIDER_MODEL_PATH } from './config';
import { AppError } from './errors';
import { LANGUAGE, type Message, t } from './i18n';
import { parseIgc } from './igc/parseIgc';
import { prepareFlight } from './igc/prepareFlight';
import type { Flight, IgcParseResult } from './igc/types';
import { computeAltitudeOffset } from './map/altitudeCalibration';
import { createViewer } from './map/createViewer';
import { measureHeightAboveGround } from './map/heightAboveGround';
import { Paraglider } from './map/paraglider';
import { loadParagliderModel } from './map/paragliderModel';
import { preloadTilesAround } from './map/tilePreloader';
import { Track } from './map/track';
import { setViewDetail } from './map/viewDetail';
import { PlaceLabels } from './places/placeLabels';
import { PlaceLoader } from './places/placeLoader';
import { Player } from './playback/player';
import { type SettingKey, SettingsStore } from './settings';
import { createControlBar } from './ui/controlBar';
import { createFileDrop } from './ui/fileDrop';
import { FlightInfo } from './ui/flightInfo';
import { Notifications } from './ui/notifications';
import { createRecordingMode } from './ui/recordingMode';
import { createSettingsPage } from './ui/settingsPage';

const COLOR_KEYS: readonly SettingKey[] = ['sailColor', 'harnessColor', 'helmetColor', 'clothesColor'];
const PREPARATION_KEYS: readonly SettingKey[] = [
  'pathSeconds',
  'pathMaxShiftM',
  'fixesSpikes',
  'spikeMinSpeedChange',
  'stopsAtLanding',
];

/** The flight on screen, with the file content needed to prepare it again. */
interface OpenedFlight {
  source: IgcParseResult;
  flight: Flight;
  offsetM: number;
}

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
  const settings = new SettingsStore(localStorage);
  const track = new Track(viewer, settings.get().trackMode);
  const paraglider = new Paraglider(viewer);
  player.onTick(() => {
    const isPilotView = cameraModes.getMode() === 'pilot';
    track.setElapsedSeconds(player.elapsedSeconds());
    track.setPilotDirection(isPilotView ? paraglider.findDirection(viewer.clock.currentTime) : null);
  });
  let opened: OpenedFlight | null = null;

  const fileDrop = createFileDrop(document.body, (file) => void open(() => readFile(file)), () =>
    void open(readExample),
  );
  const flightInfo = new FlightInfo(document.body, player, () =>
    opened && measureHeightAboveGround(viewer, opened.flight, opened.offsetM),
  );
  const placeLabels = new PlaceLabels(
    viewer,
    new PlaceLoader(viewer.terrainProvider, LANGUAGE),
    findPanels,
    () => notifications.showWarnings([{ key: 'warnings.placesNotLoaded' }]),
  );
  const settingsPage = createSettingsPage(document.body, settings, (offsetM) => {
    if (opened) {
      redrawFlight({ ...opened, offsetM });
    }
  });
  const controlBar = createControlBar(document.body, player, cameraModes, {
    showPlaces: (isShown) => placeLabels.setShown(isShown),
    showInfo: (isShown) => flightInfo.setShown(isShown),
    startRecordingMode: createRecordingMode(document.body, map),
    openSettings: settingsPage.open,
    openFilePicker: fileDrop.openPicker,
  });

  cameraModes.onChange(() => {
    const isPilotView = cameraModes.getMode() === 'pilot';
    paraglider.setHeadVisible(!isPilotView);
    setViewDetail(viewer, isPilotView ? 'pilot' : 'normal');
  });

  void showModel();

  /** Without the 3D model, the site still works with a point. */
  async function showModel(): Promise<void> {
    try {
      const paint = await loadParagliderModel(PARAGLIDER_MODEL_PATH);
      paraglider.setModel(paint(settings.get()));
      settings.onChange((changed) => {
        if (COLOR_KEYS.some((key) => changed.has(key))) {
          paraglider.setModel(paint(settings.get()));
        }
      });
    } catch (error) {
      console.warn(error);
    }
  }

  settings.onChange((changed) => {
    track.setMode(settings.get().trackMode);
    if (opened && PREPARATION_KEYS.some((key) => changed.has(key))) {
      const flight = prepareFlight(opened.source, settings.get());
      redrawFlight({ ...opened, flight });
      player.resize(flight);
      flightInfo.setFlight(flight);
      controlBar.setFlight(flight, true);
    }
  });

  let lastRequest = 0;
  async function open(read: () => Promise<IgcParseResult>): Promise<void> {
    lastRequest += 1;
    const request = lastRequest;
    notifications.clear();
    fileDrop.setBusy(true);
    try {
      const source = await read();
      const flight = prepareFlight(source, settings.get());
      const { offsetM, warning } = await computeAltitudeOffset(viewer, flight);
      // Another file may have been chosen in the meantime.
      if (request === lastRequest) {
        showFlight({ source, flight, offsetM });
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

  /** Changes the path of the current flight, without moving the camera or the time. */
  function redrawFlight(changed: OpenedFlight): void {
    opened = changed;
    track.draw(changed.flight, changed.offsetM);
    paraglider.move(changed.flight, changed.offsetM);
  }

  function showFlight(newFlight: OpenedFlight): void {
    const { flight, offsetM } = newFlight;
    if (!opened) {
      // Not earlier, to download little on the welcome screen.
      preloadTilesAround(viewer, () => cameraModes.getMode() !== 'pilot');
      fileDrop.hideWelcome();
    }
    opened = newFlight;
    track.draw(flight, offsetM);
    const entity = paraglider.place(flight, offsetM);
    player.load(flight);
    cameraModes.setParaglider(entity);
    settingsPage.setOffset(offsetM);
    flightInfo.setFlight(flight);
    controlBar.setFlight(flight, false);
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

async function readFile(file: File): Promise<IgcParseResult> {
  if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
    throw new AppError('errors.fileTooLarge', { max: MAX_FILE_SIZE_MB });
  }
  return parseIgc(await file.text());
}

async function readExample(): Promise<IgcParseResult> {
  const response = await fetch(EXAMPLE_FLIGHT_PATH);
  if (!response.ok) {
    throw new AppError('errors.exampleNotLoaded');
  }
  return parseIgc(await response.text());
}

/** Parts of the screen that the interface covers. */
function findPanels(): DOMRect[] {
  const panels = document.querySelectorAll('.flight-info, .control-bar');
  return [...panels].map((panel) => panel.getBoundingClientRect());
}

function toMessage(error: unknown): Message {
  if (error instanceof AppError) {
    return { key: error.messageKey, params: error.params };
  }
  console.error(error);
  return { key: 'errors.unexpected' };
}
