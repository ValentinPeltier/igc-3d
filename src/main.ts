import 'cesium/Build/Cesium/Widgets/widgets.css';
import './styles.css';
import {
  ArcType,
  Cartesian3,
  ClockRange,
  Color,
  GeometryInstance,
  JulianDate,
  PolylineColorAppearance,
  PolylineGeometry,
  Primitive,
  SampledPositionProperty,
  type Viewer,
} from 'cesium';
import { tuneCameraSensitivity } from './camera/gestures';
import { FOLLOW_VIEW_OFFSET, TRACK_WIDTH_PX } from './config';
import { AppError } from './errors';
import { t } from './i18n';
import { createViewer } from './map/createViewer';

document.title = t('app.title');
start();

function start(): void {
  const container = document.querySelector<HTMLElement>('#map')!;
  try {
    const viewer = createViewer(container);
    tuneCameraSensitivity(viewer);
    showPrototype(viewer);
  } catch (error) {
    if (!(error instanceof AppError)) {
      throw error;
    }
    container.textContent = t(error.messageKey, error.params);
  }
}

// Temporary prototype, removed in milestone 4: a line in the air above Annecy and a followed point.
function showPrototype(viewer: Viewer): void {
  const durationS = 60;
  const positions = [
    [6.11, 45.89],
    [6.12, 45.905],
    [6.13, 45.9],
    [6.14, 45.91],
    [6.15, 45.9],
  ].map(([longitude, latitude]) => Cartesian3.fromDegrees(longitude!, latitude!, 2500));
  const colors = [Color.BLUE, Color.CYAN, Color.WHITE, Color.ORANGE, Color.RED];

  viewer.scene.primitives.add(
    new Primitive({
      geometryInstances: new GeometryInstance({
        geometry: new PolylineGeometry({
          positions,
          colors,
          colorsPerVertex: true,
          width: TRACK_WIDTH_PX,
          arcType: ArcType.NONE,
        }),
      }),
      appearance: new PolylineColorAppearance(),
    }),
  );

  const startTime = JulianDate.now();
  const atRatio = (ratio: number) =>
    JulianDate.addSeconds(startTime, ratio * durationS, new JulianDate());
  const position = new SampledPositionProperty();
  positions.forEach((sample, index) =>
    position.addSample(atRatio(index / (positions.length - 1)), sample),
  );

  viewer.trackedEntity = viewer.entities.add({
    position,
    point: { pixelSize: 14, color: Color.YELLOW, outlineColor: Color.BLACK, outlineWidth: 2 },
    viewFrom: new Cartesian3(
      FOLLOW_VIEW_OFFSET.east,
      FOLLOW_VIEW_OFFSET.north,
      FOLLOW_VIEW_OFFSET.up,
    ),
  });

  viewer.clock.startTime = startTime;
  viewer.clock.stopTime = atRatio(1);
  viewer.clock.currentTime = startTime;
  viewer.clock.clockRange = ClockRange.LOOP_STOP;
  viewer.clock.shouldAnimate = true;
}
