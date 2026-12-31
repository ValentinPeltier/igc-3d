import 'cesium/Build/Cesium/Widgets/widgets.css';
import './styles.css';
import type { Viewer } from 'cesium';
import { Audience } from './audience';
import { CameraModes } from './camera/cameraModes';
import { findHeadShift } from './gear/outfit';
import { createGestures } from './camera/gestures';
import { keepAboveGround } from './camera/groundGuard';
import { smoothMouseInput } from './camera/inputSmoothing';
import {
  DEFAULT_MODEL_LOOK,
  DEFAULT_OUTFIT,
  DEFAULT_PLACE_CHOICES,
  DONATION_PROMPT_DELAY_MS,
  EXAMPLE_FLIGHT_PATH,
  LOADER_MAX_MS,
  MAX_FILE_SIZE_MB,
} from './config';
import { AppError } from './errors';
import { getLanguage, type Language, type Message, setLanguage, t } from './i18n';
import { findLanguage, storeLanguage } from './i18n/language';
import { parseIgc } from './igc/parseIgc';
import { prepareFlight } from './igc/prepareFlight';
import type { Flight, IgcParseResult } from './igc/types';
import type { LoadingStep } from './loadingProgress';
import { adaptSharpness } from './map/adaptSharpness';
import { computeAltitudeOffset } from './map/altitudeCalibration';
import { createViewer } from './map/createViewer';
import { waitForFirstView } from './map/firstView';
import { measureHeightAboveGround } from './map/heightAboveGround';
import { Paraglider } from './map/paraglider';
import { createModelLoader } from './map/paragliderModel';
import { pauseBehindPages } from './map/pauseBehindPages';
import { renderOnDemand } from './map/renderOnDemand';
import { preloadTilesAround } from './map/tilePreloader';
import { Track } from './map/track';
import { setViewDetail } from './map/viewDetail';
import { PlaceLabels } from './places/placeLabels';
import { PlaceLoader } from './places/placeLoader';
import { Player } from './playback/player';
import { type SettingKey, SettingsStore } from './settings';
import { Sky } from './sky/sky';
import { anonymizeFlight } from './share/anonymizeFlight';
import { createShareLink, findSharedFlight, readSharedFlight, readShareQuota } from './share/sharedFlight';
import { createAboutPage } from './ui/aboutPage';
import { showConsentBanner } from './ui/consentBanner';
import { createControlBar } from './ui/controlBar';
import { showFailure } from './ui/failureScreen';
import { createFileDrop } from './ui/fileDrop';
import { countFlightLoad, markDonationPromptShown } from './donation/donationPrompt';
import { openDonationPopup } from './ui/donationPopup';
import { isOnboardingDone, markOnboardingDone, showOnboarding } from './ui/onboarding';
import { FlightInfo } from './ui/flightInfo';
import { createWelcomeGlider } from './ui/welcomeGlider';
import { Notifications } from './ui/notifications';
import { VideoFraming } from './video/videoFraming';
import { VideoRecorder } from './video/videoRecorder';
import { createVideoToggle } from './video/videoToggle';
import { createFullscreenMode } from './ui/fullscreenMode';
import { createSettingsPage } from './ui/settingsPage';
import { findToastParent, showToast } from './ui/toast';
import { openSharePopup } from './ui/sharePopup';
import type { ShareQuota } from './share/shareLimits';
import { showNamesOnLongPress } from './ui/touchTooltip';

const OUTFIT_KEYS = Object.keys(DEFAULT_OUTFIT) as SettingKey[];
const PREPARATION_KEYS: readonly SettingKey[] = [
  'pathSeconds',
  'pathMaxShiftM',
  'fixesSpikes',
  'spikeMinSpeedChange',
  'startsAtTakeoff',
  'stopsAtLanding',
];

/** The flight on screen, with what the file says to prepare it again. */
interface OpenedFlight {
  source: IgcParseResult;
  flight: Flight;
  offsetM: number;
  /** The file as read, which sharing sends. */
  text: string;
  /** The demo flight is invented: there is nothing to share. */
  isExample: boolean;
  /** Set once created, to send the same flight only once. */
  shareLink?: string;
}

type Report = (step: LoadingStep, share: number) => void;

showLanguage(findLanguage());

function showLanguage(language: Language): void {
  setLanguage(language);
  document.documentElement.lang = language;
  document.title = t('app.title');
}

/** Builds the site, and resolves once its first screen is ready to be seen. */
export async function startSite(report: Report): Promise<void> {
  report('engine', 1);
  const notifications = new Notifications(document.body);
  showNamesOnLongPress(document.body);
  const ready = startApp(document.querySelector<HTMLElement>('#map')!, notifications, report);
  await Promise.race([ready, new Promise((resolve) => setTimeout(resolve, LOADER_MAX_MS))]);
}

/** Returns a promise that resolves once the map and the paraglider of the welcome screen are drawn. */
function startApp(map: HTMLElement, notifications: Notifications, report: Report): Promise<void> {
  const viewer = createMap(map, notifications);
  const mapReady = waitForFirstView(viewer, (share) => report('map', share));
  pauseBehindPages(viewer);
  const paraglider = new Paraglider(viewer);
  const cameraModes = new CameraModes(
    viewer,
    createGestures(viewer),
    (time, distanceM) => paraglider.findTarget(time, distanceM),
    (time) => paraglider.findDirection(time),
  );
  keepAboveGround(viewer, () => cameraModes.getMode() !== 'pilot');
  const player = new Player(viewer);
  const settings = new SettingsStore(localStorage, warnNotSaved);
  const track = new Track(viewer, settings.get().trackMode, settings.get().trackTransparency);
  paraglider.setLook(settings.get());
  settings.onChange((changed) => {
    if ([...changed].some((key) => key in DEFAULT_MODEL_LOOK)) {
      paraglider.setLook(settings.get());
    }
  });
  player.onTick(() => {
    const { currentTime } = viewer.clock;
    track.setElapsedSeconds(player.elapsedSeconds());
    track.setPilotView(cameraModes.getMode() === 'pilot');
    track.setPilot(paraglider.findPosition(currentTime), paraglider.findDirection(currentTime));
  });
  let opened: OpenedFlight | null = null;
  let lastRequest = 0;

  const presentFeatures = () => showOnboarding(document.body, () => markOnboardingDone(localStorage));
  const audience = new Audience(localStorage);
  const chooseAudience = (isAccepted: boolean) => {
    if (!audience.choose(isAccepted)) {
      warnNotSaved();
    }
  };
  const about = createAboutPage(document.body, presentFeatures, audience, chooseAudience);
  const openAbout = () => about.open();
  const fileDrop = createFileDrop(document.body, {
    openFile: (file) => void open(() => readFile(file)),
    openExample: () => void open(readExample, 'example'),
    openSettings: () => settingsPage.open(),
    openAbout,
  });
  showConsentBanner(fileDrop.welcome, audience, { choose: chooseAudience, showDetails: about.showAudience });
  const flightInfo = new FlightInfo(document.body, player, () =>
    opened && measureHeightAboveGround(viewer, opened.flight, opened.offsetM),
  );
  const placeLabels = new PlaceLabels(
    viewer,
    new PlaceLoader(viewer.terrainProvider, getLanguage),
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
  const loadModel = createModelLoader();
  const welcomeGlider = createWelcomeGlider(fileDrop.welcome, viewer, loadModel, () => settings.get());
  settings.onChange((changed) => {
    if ([...OUTFIT_KEYS, 'showsModel', 'leans'].some((key) => changed.has(key as SettingKey))) {
      welcomeGlider.update();
    }
  });
  const settingsPage = createSettingsPage(document.body, settings, {
    loadModel,
    changeOffset: (offsetM) => {
      if (opened) {
        redrawFlight({ ...opened, offsetM });
      }
    },
    changeLanguage: (language) => {
      const isSaved = storeLanguage(language);
      showLanguage(language);
      if (!isSaved) {
        warnNotSaved();
      }
      return isSaved;
    },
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
  renderOnDemand(
    viewer,
    () => videoRecorder.isRecording(),
    () => welcomeGlider.isFlying(),
  );
  // The popup of the video shows a preview, whose size is that of the video.
  const videoFraming = new VideoFraming(viewer);
  adaptSharpness(
    viewer,
    () => videoRecorder.isRecording() || document.querySelector('dialog.popup:not(.onboarding)[open]') !== null,
    () => videoFraming.minResolutionScale(),
  );
  const controlBar = createControlBar(document.body, player, cameraModes, settings.get().trackMode, settings.get().showsClouds, {
    changeTrackMode: (trackMode) => settings.update({ trackMode }),
    showPlaces: (isShown) => placeLabels.setShown(isShown),
    showClouds: (showsClouds) => settings.update({ showsClouds }),
    showInfo: (isShown) => flightInfo.setShown(isShown),
    startFullscreenMode: createFullscreenMode(document.body, map),
    toggleVideo: createVideoToggle(videoRecorder, videoFraming, flightInfo, notifications),
    openSettings: settingsPage.open,
    openAbout,
    share: () => openSharePopup(shareFlight, readShareQuota),
    openFilePicker: fileDrop.openPicker,
    recenter: () => cameraModes.recenter(),
    lockAngle: (isLocked) => cameraModes.setAngleLocked(isLocked),
  });

  cameraModes.onChange(() => {
    const isPilotView = cameraModes.getMode() === 'pilot';
    paraglider.setHeadVisible(!isPilotView);
    setViewDetail(viewer, isPilotView ? 'pilot' : 'normal');
  });

  void showModel();
  const gliderReady = welcomeGlider.ready.then(() => report('glider', 1));

  /** Without the 3D model, the site still works with a point, or keeps the previous gear. */
  async function showModel(): Promise<void> {
    let latest = 0;
    const show = async () => {
      const request = ++latest;
      try {
        const uris = await loadModel(settings.get());
        // Another choice may have been made in the meantime.
        if (request === latest) {
          paraglider.setModel(uris);
          cameraModes.setHeadShift(findHeadShift(settings.get()));
        }
      } catch (error) {
        console.warn(error);
      }
    };
    settings.onChange((changed) => {
      if (OUTFIT_KEYS.some((key) => changed.has(key))) {
        void show();
      }
    });
    await show();
  }

  settings.onChange((changed) => {
    track.setMode(settings.get().trackMode);
    track.setTransparency(settings.get().trackTransparency);
    controlBar.setTrackMode(settings.get().trackMode);
    controlBar.setCloudsShown(settings.get().showsClouds);
    if (opened && PREPARATION_KEYS.some((key) => changed.has(key))) {
      const flight = prepareFlight(opened.source, settings.get());
      redrawFlight({ ...opened, flight });
      player.resize(flight);
      flightInfo.setFlight(flight);
      controlBar.setFlight(flight, true);
    }
  });

  async function shareFlight(showQuota: (quota: ShareQuota) => void): Promise<string> {
    const shared = opened!;
    // The friend gets the path, never the names that the file holds.
    shared.shareLink ??= await createShareLink(
      anonymizeFlight(shared.text),
      `${location.origin}${location.pathname}`,
      showQuota,
    );
    return shared.shareLink;
  }

  /** Opens the flight of a shared link, when the address of the page is one. */
  function openSharedFlight(): void {
    const reference = findSharedFlight(location.hash);
    if (reference) {
      void open(() => readSharedFlight(reference), 'link');
    }
  }

  async function open(
    read: () => Promise<string>,
    origin: 'file' | 'example' | 'link' = 'file',
  ): Promise<void> {
    lastRequest += 1;
    const request = lastRequest;
    notifications.clear();
    fileDrop.setBusy(true);
    try {
      const text = await read();
      const source = parseIgc(text);
      const flight = prepareFlight(source, settings.get());
      const { offsetM, warning } = await computeAltitudeOffset(viewer, flight);
      // Another file may have been chosen in the meantime.
      if (request === lastRequest) {
        showFlight({ source, flight, offsetM, text, isExample: origin === 'example' });
        // Reloading the page must not bring back the flight of the link over another one.
        if (origin !== 'link' && findSharedFlight(location.hash)) {
          history.replaceState(null, '', location.pathname + location.search);
        }
        notifications.showWarnings(warning ? [...flight.warnings, warning] : flight.warnings);
        // Neither the demo nor the flight of a friend's link: only the files opened here.
        if (origin === 'file' && countFlightLoad(localStorage)) {
          setTimeout(askForDonation, DONATION_PROMPT_DELAY_MS);
        }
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

  /** Waits for the next file if something else has the screen. */
  function askForDonation(): void {
    if (!videoRecorder.isRecording() && document.querySelector('dialog[open]') === null) {
      markDonationPromptShown(localStorage);
      openDonationPopup(document.body);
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
    const isFirst = !opened;
    if (isFirst) {
      // Not earlier, to download little on the welcome screen.
      // The video would show the views from the other directions. Behind a page or a popup, the passes
      // would make its animations jerky.
      preloadTilesAround(
        viewer,
        () =>
          cameraModes.getMode() !== 'pilot' &&
          !videoRecorder.isRecording() &&
          document.querySelector('dialog[open]') === null,
      );
      fileDrop.hideWelcome();
      welcomeGlider.remove();
    }
    opened = newFlight;
    track.draw(flight, offsetM);
    const entity = paraglider.place(flight, offsetM);
    player.load(flight);
    sky.setFlight(flight, offsetM);
    cameraModes.setParaglider(entity);
    settingsPage.setOffset(offsetM);
    settingsPage.setLatitude(flight.points[0]!.latitude);
    flightInfo.setFlight(flight);
    controlBar.setFlight(flight, false);
    controlBar.setShareable(!newFlight.isExample);
    // Once there is something on screen to try the features on.
    if (isFirst && !isOnboardingDone(localStorage)) {
      presentFeatures();
    }
  }

  openSharedFlight();
  // A link pasted in the address bar of an open page does not load it again.
  window.addEventListener('hashchange', openSharedFlight);

  return Promise.all([mapReady, gliderReady]).then(() => {});
}

function createMap(container: HTMLElement, notifications: Notifications): Viewer {
  let hasShownLoadError = false;
  const viewer = createViewer(container, () => {
    if (!hasShownLoadError) {
      hasShownLoadError = true;
      notifications.showError({ key: 'errors.mapLoadFailed' });
    }
  });
  // CesiumJS has stopped drawing for good.
  viewer.scene.renderError.addEventListener((_scene, error) => {
    console.error(error);
    showFailure('crashed');
  });
  smoothMouseInput(viewer);
  return viewer;
}

/** The choices still apply, until the page is closed. */
function warnNotSaved(): void {
  showToast(findToastParent(), () => t('warnings.settingsNotSaved'), 'warning');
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
  // From the corner of the map, which a video format moves away from that of the page.
  const map = document.querySelector('#map')!.getBoundingClientRect();
  return [...panels].map((panel) => {
    const { x, y, width, height } = panel.getBoundingClientRect();
    return new DOMRect(x - map.x, y - map.y, width, height);
  });
}

function toMessage(error: unknown): Message {
  if (error instanceof AppError) {
    return { key: error.messageKey, params: error.params };
  }
  console.error(error);
  return { key: 'errors.unexpected' };
}
