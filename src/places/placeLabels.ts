import {
  Cartesian2,
  Cartesian3,
  Cartographic,
  Color,
  Credit,
  HorizontalOrigin,
  type Label,
  LabelCollection,
  LabelStyle,
  Math as CesiumMath,
  type PointPrimitive,
  PointPrimitiveCollection,
  Ray,
  SceneTransforms,
  VerticalOrigin,
  type Viewer,
} from 'cesium';
import {
  DEFAULT_PLACE_CHOICES,
  FLYING_SITES_CREDIT,
  PLACE_COLORS,
  PLACE_LIFT_M,
  PLACES_CREDIT,
  PLACES_MAX_CHECKS,
  PLACES_MAX_LABELS,
  PLACES_MAX_LABELS_PHONE,
  PLACES_REFRESH_MS,
  PLACES_RELOAD_DISTANCE_M,
} from '../config';
import { formatNumber, onLanguageChange, t } from '../i18n';
import { chooseLabels, type LabelBox, type LabelCandidate, overlaps } from './chooseLabels';
import type { PlaceLoader } from './placeLoader';
import { loadFlyingSites } from './flyingSites';
import { findReach, isChosen, type Place, type PlaceChoices } from './places';

const FONT_FAMILY = "'Roboto Condensed', 'Arial Narrow', Arial, sans-serif";
const FONT_SIZE_PX = 15;
/** The letters are drawn larger, then reduced, to stay sharp on dense screens. */
const FONT_SCALE = 2;
const LINE_HEIGHT_PX = 20;
const LABEL_GAP_PX = 7;
const MARGIN_PX = 6;
const PHONE_WIDTH_PX = 600;
/** Share of the distance that the ground may hide: distant terrain is drawn with less detail. */
const HIDDEN_TOLERANCE = 0.03;
/** The terrain may have loaded since the last check. */
const CHECK_LIFETIME_MS = 4000;
const CHECK_MOVE_RATIO = 0.03;
/** Keeps the labels on screen a little longer, so that they do not blink. */
const SHOWN_SCORE_FACTOR = 0.75;

interface LabelledPlace {
  place: Place;
  position: Cartesian3;
  reach: number;
  text: string;
  width: number;
  height: number;
  shown: { label: Label; point: PointPrimitive } | null;
  /** Last check of whether a mountain hides the place, and where the camera was. */
  check: { from: Cartesian3; timeMs: number; isHidden: boolean } | null;
}

interface Candidate extends LabelCandidate {
  item: LabelledPlace;
  distance: number;
}

/** Names and altitudes of the places around the camera. */
export class PlaceLabels {
  private readonly labels: LabelCollection;
  private readonly points: PointPrimitiveCollection;
  private readonly credit = new Credit(PLACES_CREDIT, true);
  private items: LabelledPlace[] = [];
  private isShown = false;
  private loadedAt: Cartesian3 | null = null;
  private lastRefreshMs = 0;
  private choices: PlaceChoices = DEFAULT_PLACE_CHOICES;
  private readonly sitesCredit = new Credit(FLYING_SITES_CREDIT, true);

  constructor(
    private readonly viewer: Viewer,
    private readonly loader: PlaceLoader,
    private readonly findPanels: () => LabelBox[],
    private readonly onLoadError: () => void,
    private readonly onSitesError: () => void,
  ) {
    const { scene, clock } = viewer;
    this.labels = scene.primitives.add(new LabelCollection({ scene })) as LabelCollection;
    this.points = scene.primitives.add(new PointPrimitiveCollection()) as PointPrimitiveCollection;
    // Not during the rendering: the preloading of the tiles also renders other directions.
    clock.onTick.addEventListener(() => this.update());
    onLanguageChange(() => this.reload());
  }

  setShown(isShown: boolean): void {
    this.isShown = isShown;
    const { creditDisplay } = this.viewer;
    if (isShown) {
      creditDisplay.addStaticCredit(this.credit);
    } else {
      creditDisplay.removeStaticCredit(this.credit);
      this.reload();
    }
    this.showSitesCredit();
  }

  /** Changes the kinds of places whose name shows. */
  setChoices(choices: PlaceChoices): void {
    this.choices = { ...choices };
    this.showSitesCredit();
    this.reload();
  }

  private showSitesCredit(): void {
    const { creditDisplay } = this.viewer;
    if (this.isShown && wantsSites(this.choices)) {
      creditDisplay.addStaticCredit(this.sitesCredit);
    } else {
      creditDisplay.removeStaticCredit(this.sitesCredit);
    }
  }

  private reload(): void {
    this.loadedAt = null;
    this.replaceItems([]);
  }

  private update(): void {
    const nowMs = performance.now();
    if (!this.isShown || nowMs - this.lastRefreshMs < PLACES_REFRESH_MS) {
      return;
    }
    this.lastRefreshMs = nowMs;
    const position = this.viewer.camera.positionWC;
    if (!this.loadedAt || Cartesian3.distance(position, this.loadedAt) > PLACES_RELOAD_DISTANCE_M) {
      void this.load(Cartesian3.clone(position));
    }
    this.refresh();
  }

  private async load(position: Cartesian3): Promise<void> {
    this.loadedAt = position;
    const { longitude, latitude } = Cartographic.fromCartesian(position);
    try {
      const [places, sites] = await Promise.all([
        this.loader.loadAround(CesiumMath.toDegrees(longitude), CesiumMath.toDegrees(latitude)),
        this.findSitesAround(position),
      ]);
      // The camera may have moved again, or the names may be hidden.
      if (this.loadedAt === position) {
        const chosen = places.filter((place) => isChosen(place, this.choices));
        this.replaceItems([...sites, ...chosen].map(prepareLabel));
      }
    } catch (error) {
      console.warn(error);
      this.onLoadError();
    }
  }

  /** The take-offs and landings that could show before the next loading. */
  private async findSitesAround(position: Cartesian3): Promise<Place[]> {
    if (!wantsSites(this.choices)) {
      return [];
    }
    // Without this list, the other names still show.
    const sites = await loadFlyingSites().catch((error: unknown) => {
      console.warn(error);
      this.onSitesError();
      return [];
    });
    return sites.filter(
      (site) =>
        isChosen(site, this.choices) &&
        Cartesian3.distance(position, Cartesian3.fromDegrees(site.longitude, site.latitude)) <
          findReach(site) + PLACES_RELOAD_DISTANCE_M,
    );
  }

  private replaceItems(items: LabelledPlace[]): void {
    this.labels.removeAll();
    this.points.removeAll();
    this.items = items;
    this.refresh();
    // Also for the labels removed above.
    this.viewer.scene.requestRender();
  }

  private refresh(): void {
    const { scene, canvas } = this.viewer;
    const panels = this.findPanels();
    const candidates = this.items
      .flatMap((item) => this.findCandidate(item) ?? [])
      .filter((candidate) => !panels.some((panel) => overlaps(panel, candidate)));
    const isPhone = Math.min(canvas.clientWidth, canvas.clientHeight) < PHONE_WIDTH_PX;
    const maxCount = isPhone ? PLACES_MAX_LABELS_PHONE : PLACES_MAX_LABELS;
    let checksLeft = PLACES_MAX_CHECKS;
    const isVisible = ({ item, distance }: Candidate) => {
      if (checksLeft > 0 && isCheckOutdated(this.viewer, item, distance)) {
        checksLeft -= 1;
        item.check = checkHidden(this.viewer, item, distance);
      }
      return item.check?.isHidden === false;
    };
    const chosen = new Set(chooseLabels(candidates, maxCount, isVisible).map(({ item }) => item));
    let hasChanged = false;
    for (const item of this.items) {
      hasChanged ||= chosen.has(item) !== (item.shown !== null);
      if (item.shown && !chosen.has(item)) {
        this.labels.remove(item.shown.label);
        this.points.remove(item.shown.point);
        item.shown = null;
      } else if (!item.shown && chosen.has(item)) {
        item.shown = this.draw(item);
      }
    }
    if (hasChanged) {
      scene.requestRender();
    }
  }

  /** Returns null when the place is too far for its importance, or outside the screen. */
  private findCandidate(item: LabelledPlace): Candidate | null {
    const { scene, camera, canvas } = this.viewer;
    const { reach } = item;
    const distance = Cartesian3.distance(camera.positionWC, item.position);
    if (distance > reach) {
      return null;
    }
    const at = SceneTransforms.worldToWindowCoordinates(scene, item.position, new Cartesian2());
    if (!at || at.x < 0 || at.y < 0 || at.x > canvas.clientWidth || at.y > canvas.clientHeight) {
      return null;
    }
    return {
      item,
      distance,
      score: (distance / reach) * (item.shown ? SHOWN_SCORE_FACTOR : 1),
      left: at.x - item.width / 2 - MARGIN_PX,
      top: at.y - LABEL_GAP_PX - item.height - MARGIN_PX,
      width: item.width + 2 * MARGIN_PX,
      height: item.height + LABEL_GAP_PX + 2 * MARGIN_PX,
    };
  }

  private draw(item: LabelledPlace): NonNullable<LabelledPlace['shown']> {
    const color = Color.fromCssColorString(PLACE_COLORS[item.place.kind]);
    const { position } = item;
    return {
      label: this.labels.add({
        position,
        text: item.text,
        font: `600 ${FONT_SIZE_PX * FONT_SCALE}px ${FONT_FAMILY}`,
        scale: 1 / FONT_SCALE,
        style: LabelStyle.FILL_AND_OUTLINE,
        fillColor: color,
        outlineColor: Color.BLACK.withAlpha(0.8),
        outlineWidth: 3 * FONT_SCALE,
        horizontalOrigin: HorizontalOrigin.CENTER,
        verticalOrigin: VerticalOrigin.BOTTOM,
        pixelOffset: new Cartesian2(0, -LABEL_GAP_PX),
      }),
      point: this.points.add({
        position,
        pixelSize: 6,
        color,
        outlineColor: Color.BLACK.withAlpha(0.7),
        outlineWidth: 1.5,
      }),
    };
  }
}

function wantsSites({ showsTakeoffs, showsLandings }: PlaceChoices): boolean {
  return showsTakeoffs || showsLandings;
}

const measuring = document.createElement('canvas').getContext('2d')!;

function prepareLabel(place: Place): LabelledPlace {
  const altitude =
    place.altitude === null
      ? ''
      : t('places.altitude', { altitude: formatNumber(place.altitude, 0) });
  const use =
    place.kind === 'takeoff' || place.kind === 'landing' ? t(`places.${place.kind}`) : '';
  const details = [use, altitude].filter(Boolean).join(' · ');
  const lines = [place.name, ...(details ? [details] : [])];
  measuring.font = `600 ${FONT_SIZE_PX}px ${FONT_FAMILY}`;
  return {
    place,
    position: Cartesian3.fromDegrees(
      place.longitude,
      place.latitude,
      (place.altitude ?? 0) + PLACE_LIFT_M,
    ),
    reach: findReach(place),
    text: lines.join('\n'),
    width: Math.max(...lines.map((line) => measuring.measureText(line).width)),
    height: lines.length * LINE_HEIGHT_PX,
    shown: null,
    check: null,
  };
}

/** Turning the camera changes nothing: only its position matters. */
function isCheckOutdated(viewer: Viewer, { check }: LabelledPlace, distance: number): boolean {
  if (!check) {
    return true;
  }
  const moved = Cartesian3.distance(viewer.camera.positionWC, check.from);
  return moved > distance * CHECK_MOVE_RATIO || performance.now() - check.timeMs > CHECK_LIFETIME_MS;
}

/** Tells whether a mountain is between the camera and the place. */
function checkHidden(
  viewer: Viewer,
  { position }: LabelledPlace,
  distance: number,
): NonNullable<LabelledPlace['check']> {
  const { scene, camera } = viewer;
  const from = Cartesian3.clone(camera.positionWC);
  const direction = Cartesian3.subtract(position, from, new Cartesian3());
  const ray = new Ray(from, Cartesian3.normalize(direction, direction));
  const ground = scene.globe.pick(ray, scene);
  const isHidden =
    ground !== undefined &&
    Cartesian3.distance(from, ground) < distance * (1 - HIDDEN_TOLERANCE) - 2 * PLACE_LIFT_M;
  return { from, timeMs: performance.now(), isHidden };
}
