import {
  ArcType,
  Cartesian3,
  Color,
  GeometryInstance,
  PolylineColorAppearance,
  PolylineGeometry,
  Primitive,
  type Viewer,
} from 'cesium';
import { PILOT_TRACK_GAP_S, TRACK_WIDTH_PX } from '../config';
import type { Flight } from '../igc/types';
import { addElapsedSeconds, createTrackAppearance, createTrackMaterial } from './trackAppearance';
import { varioColor } from './varioColors';

const MIN_POINT_DISTANCE_M = 0.05;
/** Longer than any flight. */
const WHOLE_TRACK_S = 1e9;

export const TRACK_MODES = ['flown', 'full', 'hidden'] as const;
/** Part of the track shown: already flown, all of it, or nothing. */
export type TrackMode = (typeof TRACK_MODES)[number];

/** The flight drawn in the air, colored by vertical speed. */
export class Track {
  private readonly material = createTrackMaterial(0);
  private primitive: Primitive | undefined;
  private elapsedSeconds = 0;
  private pilotDirection: Cartesian3 | null = null;
  /** Elapsed seconds of the points of the flight. */
  private pointSeconds: readonly number[] = [];

  constructor(
    private readonly viewer: Viewer,
    private mode: TrackMode,
  ) {}

  /** Draws a flight in place of the previous one. */
  draw(flight: Flight, offsetM: number): void {
    if (this.primitive) {
      this.viewer.scene.primitives.remove(this.primitive);
    }
    this.pointSeconds = flight.points.map((point) => (point.timeMs - flight.startMs) / 1000);
    this.primitive = createPrimitive(flight, offsetM);
    if (this.primitive) {
      this.primitive.appearance = createTrackAppearance(this.material);
      this.viewer.scene.primitives.add(this.primitive);
    }
    this.refresh();
  }

  setMode(mode: TrackMode): void {
    this.mode = mode;
    this.refresh();
  }

  /**
   * From the eyes of the pilot, the track must stay behind: also the previous turns of a thermal,
   * which are in front. Takes the direction of flight, or null in the other views.
   */
  setPilotDirection(direction: Cartesian3 | null): void {
    this.pilotDirection = direction;
    this.refresh();
  }

  /** Tells the track how far the paraglider has flown. */
  setElapsedSeconds(seconds: number): void {
    this.elapsedSeconds = seconds;
    this.refresh();
  }

  /**
   * In the pilot view, the part being flown is left out as a whole: it goes through the camera, where
   * the graphics card cannot cut it at the right place.
   */
  private findFlownSeconds(): number {
    if (!this.pilotDirection) {
      return this.elapsedSeconds;
    }
    const limit = this.elapsedSeconds - PILOT_TRACK_GAP_S;
    return findLastAtMost(this.pointSeconds, limit) ?? -1;
  }

  private refresh(): void {
    this.material.uniforms.visibleSeconds =
      this.mode === 'full' ? WHOLE_TRACK_S : this.findFlownSeconds();
    this.material.uniforms.hiddenSide = this.pilotDirection ?? Cartesian3.ZERO;
    if (this.primitive) {
      this.primitive.show = this.mode !== 'hidden';
    }
  }
}

/** Last value of a sorted list that is not above a limit. Runs at each frame, so by halves. */
function findLastAtMost(values: readonly number[], limit: number): number | undefined {
  let [low, high] = [0, values.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (values[middle]! <= limit) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return values[low - 1];
}

function createPrimitive(flight: Flight, offsetM: number): Primitive | undefined {
  const { positions, colors, elapsedSeconds } = createVertices(flight, offsetM);
  // A line needs two distinct points: a recording that never moves has none.
  if (positions.length < 2) {
    return undefined;
  }
  const geometry = PolylineGeometry.createGeometry(
    new PolylineGeometry({
      positions,
      colors,
      colorsPerVertex: true,
      width: TRACK_WIDTH_PX,
      arcType: ArcType.NONE,
      // Unused attributes would exceed the 16 that WebGL guarantees.
      vertexFormat: PolylineColorAppearance.VERTEX_FORMAT,
    }),
  );
  if (!geometry) {
    return undefined;
  }
  addElapsedSeconds(geometry, elapsedSeconds);
  return new Primitive({
    geometryInstances: new GeometryInstance({ geometry }),
    // The workers of Cesium only accept geometries that they create themselves.
    asynchronous: false,
  });
}

interface TrackVertices {
  positions: Cartesian3[];
  colors: Color[];
  elapsedSeconds: number[];
}

function createVertices(flight: Flight, offsetM: number): TrackVertices {
  const vertices: TrackVertices = { positions: [], colors: [], elapsedSeconds: [] };
  const { positions, colors, elapsedSeconds } = vertices;
  for (const point of flight.points) {
    const position = Cartesian3.fromDegrees(
      point.longitude,
      point.latitude,
      point.altitude + offsetM,
    );
    const previous = positions[positions.length - 1];
    // Cesium drops nearly identical positions but not their colors, which would shift the gradient.
    if (previous && Cartesian3.distance(previous, position) < MIN_POINT_DISTANCE_M) {
      continue;
    }
    const { r, g, b } = varioColor(point.verticalSpeed);
    positions.push(position);
    colors.push(new Color(r, g, b, 1));
    elapsedSeconds.push((point.timeMs - flight.startMs) / 1000);
  }
  return vertices;
}
