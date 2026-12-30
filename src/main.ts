import 'cesium/Build/Cesium/Widgets/widgets.css';
import './styles.css';
import type { Viewer } from 'cesium';
import { CameraModes } from './camera/cameraModes';
import { createGestures } from './camera/gestures';
import { keepAboveGround } from './camera/groundGuard';
import { smoothMouseInput } from './camera/inputSmoothing';
import { DEFAULT_PLACE_CHOICES, EXAMPLE_FLIGHT_PATH, MAX_FILE_SIZE_MB, PARAGLIDER_MODEL_PATH } from './config';
import { AppError } from './errors';
import { getLanguage, type Language, type Message, setLanguage, t } from './i18n';
import { findLanguage, storeLanguage } from './i18n/language';
import { parseIgc } from './igc/parseIgc';
import { prepareFlight } from './igc/prepareFlight';
import type { Flight, IgcParseResult } from './igc/types';
import { computeAltitudeOffset } from './map/altitudeCalibration';
import { createViewer } from './map/createViewer';
import { measureHeightAboveGround } from './map/heightAboveGround';
import { Paraglider } from './map/paraglider';
import { loadParagliderModel } from './map/paragliderModel';
import { pauseBehindPages } from './map/pauseBehindPages';
import { renderOnDemand } from './map/renderOnDemand';
import { preloadTilesAround } from './map/tilePreloader';
import { Track } from './map/track';
import { setViewDetail } from './map/viewDetail';
import { PlaceLabels } from './places/placeLabels';
import { PlaceLoader } from './places/placeLoader';
import { Player } from './playback/player';
import { keepForReload, type ReloadState, takeReloadState } from './reloadState';
import { type SettingKey, SettingsStore } from './settings';
import { Sky } from './sky/sky';
import { createAboutPage } from './ui/aboutPage';
import { createControlBar } from './ui/controlBar';
import { createFileDrop } from './ui/fileDrop';
import { FlightInfo } from './ui/flightInfo';
import { Notifications } from './ui/notifications';
import { VideoRecorder } from './video/videoRecorder';
import { createVideoToggle } from './video/videoToggle';
import { createFullscreenMode } from './ui/fullscreenMode';
import { createSettingsPage } from './ui/settingsPage';

const COLOR_KEYS: readonly SettingKey[] = ['sailColor', 'harnessColor', 'helmetColor', 'clothesColor'];
const PREPARATION_KEYS: readonly SettingKey[] = [
  'pathSeconds',
  'pathMaxShiftM',
  'fixesSpikes',
  'spikeMinSpeedChange',
  'startsAtTakeoff',
  'stopsAtLanding',
];

/** The flight on screen, with the file content needed to prepare it again. */
interface OpenedFlight {
  igc: string;
  source: IgcParseResult;
  flight: Flight;
  offsetM: number;
  isExample: boolean;
}

interface OpeningOptions {
  isExample: boolean;
  /** Where the flight was before the page was loaded again. */
  offsetM: number;
  elapsedSeconds: number;
}

setLanguage(findLanguage());
document.documentElement.lang = getLanguage();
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
  pauseBehindPages(viewer);
  const paraglider = new Paraglider(viewer);
  const cameraModes = new CameraModes(viewer, createGestures(viewer), (time, distanceM) =>
    paraglider.findTarget(time, distanceM),
  );
  keepAboveGround(viewer, () => cameraModes.getMode() !== 'pilot');
  const player = new Player(viewer);
  const settings = new SettingsStore(localStorage);
  const track = new Track(viewer, settings.get().trackMode);
  paraglider.setLook(settings.get());
  settings.onChange((changed) => {
    if (changed.has('showsModel') || changed.has('scalesModel') || changed.has('modelSize')) {
      paraglider.setLook(settings.get());
    }
  });
  player.onTick(() => {
    const isPilotView = cameraModes.getMode() === 'pilot';
    track.setElapsedSeconds(player.elapsedSeconds());
    track.setPilotDirection(isPilotView ? paraglider.findDirection(viewer.clock.currentTime) : null);
  });
  let opened: OpenedFlight | null = null;
  let lastRequest = 0;

  const openAbout = createAboutPage(document.body);
  const fileDrop = createFileDrop(document.body, {
    openFile: (file) => void open(() => readFile(file)),
    openExample: () => void open(readExample, { isExample: true }),
    openSettings: () => settingsPage.open(),
    openAbout,
  });
  const flightInfo = new FlightInfo(document.body, player, () =>
    opened && measureHeightAboveGround(viewer, opened.flight, opened.offsetM),
  );
  const placeLabels = new PlaceLabels(
    viewer,
    new PlaceLoader(viewer.terrainProvider, getLanguage()),
    findPanels,
    () => notifications.showWarnings([{ key: 'warnings.placesNotLoaded' }]),
    () => notifications.showWarnings([{ key: 'warnings.sitesNotLoaded' }]),
  );
  placeLabels.setChoices(settings.get());
  settings.onChange((changed) => {
    if ([...changed].some((key) => key in DEFAULT_PLACE_CHOICES)) {
      placeLabels.setChoices(settings.get());
    }
  });
  const sky = new Sky(viewer, settings, () =>
    notifications.showWarnings([{ key: 'warnings.weatherNotLoaded' }]),
  );
  const settingsPage = createSettingsPage(document.body, settings, {
    changeOffset: (offsetM) => {
      if (opened) {
        redrawFlight({ ...opened, offsetM });
      }
    },
    changeLanguage,
  });
  const videoRecorder = new VideoRecorder(viewer, {
    statistics: () => flightInfo.element,
    moment: () =>
      opened && {
        flight: opened.flight,
        elapsedSeconds: player.elapsedSeconds(),
        timeMs: player.currentTimeMs(),
      },
  });
  renderOnDemand(viewer, () => videoRecorder.isRecording());
  const controlBar = createControlBar(document.body, player, cameraModes, {
    showPlaces: (isShown) => placeLabels.setShown(isShown),
    showInfo: (isShown) => flightInfo.setShown(isShown),
    startFullscreenMode: createFullscreenMode(document.body, map),
    toggleVideo: createVideoToggle(videoRecorder, flightInfo, notifications),
    openSettings: settingsPage.open,
    openAbout,
    openFilePicker: fileDrop.openPicker,
    recenter: () => cameraModes.recenter(),
  });

  cameraModes.onChange(() => {
    const isPilotView = cameraModes.getMode() === 'pilot';
    paraglider.setHeadVisible(!isPilotView);
    setViewDetail(viewer, isPilotView ? 'pilot' : 'normal');
  });

  void showModel();
  restore(takeReloadState(sessionStorage));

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

  /** Loads the page again, because its texts are written once, then shows the same flight. */
  function changeLanguage(language: Language): void {
    storeLanguage(language);
    keepForReload(sessionStorage, {
      flight: opened && {
        igc: opened.igc,
        isExample: opened.isExample,
        offsetM: opened.offsetM,
        elapsedSeconds: player.elapsedSeconds(),
      },
      // The language is chosen there.
      showsSettings: true,
    });
    location.reload();
  }

  function restore(state: ReloadState | null): void {
    if (state?.showsSettings) {
      settingsPage.open();
    }
    if (state?.flight) {
      const { igc, ...previous } = state.flight;
      void open(async () => igc, previous);
    }
  }

  async function open(
    read: () => Promise<string>,
    { isExample = false, offsetM: previousOffsetM, elapsedSeconds = 0 }: Partial<OpeningOptions> = {},
  ): Promise<void> {
    lastRequest += 1;
    const request = lastRequest;
    notifications.clear();
    fileDrop.setBusy(true);
    try {
      const igc = await read();
      const source = parseIgc(igc);
      const flight = prepareFlight(source, settings.get());
      const { offsetM, warning } = await computeAltitudeOffset(viewer, flight);
      // Another file may have been chosen in the meantime.
      if (request === lastRequest) {
        showFlight({ igc, source, flight, offsetM: previousOffsetM ?? offsetM, isExample });
        player.seek(elapsedSeconds);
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
    const { flight, offsetM, isExample } = newFlight;
    if (!opened) {
      // Not earlier, to download little on the welcome screen.
      // The video would show the views from the other directions.
      preloadTilesAround(
        viewer,
        () => cameraModes.getMode() !== 'pilot' && !videoRecorder.isRecording(),
      );
      fileDrop.hideWelcome();
    }
    opened = newFlight;
    track.draw(flight, offsetM);
    const entity = paraglider.place(flight, offsetM);
    player.load(flight);
    sky.setFlight(flight, offsetM, isExample);
    cameraModes.setParaglider(entity);
    settingsPage.setOffset(offsetM);
    settingsPage.setLatitude(flight.points[0]!.latitude);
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

async function readFile(file: File): Promise<string> {
  if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
    throw new AppError('errors.fileTooLarge', { max: MAX_FILE_SIZE_MB });
  }
  return file.text();
}

async function readExample(): Promise<string> {
  const response = await fetch(EXAMPLE_FLIGHT_PATH);
  if (!response.ok) {
    throw new AppError('errors.exampleNotLoaded');
  }
  return response.text();
}

/** Parts of the screen that the interface covers. */
function findPanels(): DOMRect[] {
  const panels = document.querySelectorAll('.flight-info:not(.is-concealed), .control-bar');
  return [...panels].map((panel) => panel.getBoundingClientRect());
}

function toMessage(error: unknown): Message {
  if (error instanceof AppError) {
    return { key: error.messageKey, params: error.params };
  }
  console.error(error);
  return { key: 'errors.unexpected' };
}
