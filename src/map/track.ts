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
/** Cuts a position in two parts like Cesium does, for the graphics card. */
const SPLIT_M = 65536;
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
  private isPilotView = false;

  constructor(
    private readonly viewer: Viewer,
    private mode: TrackMode,
    transparency: number,
  ) {
    this.setTransparency(transparency);
  }

  /** Draws a flight in place of the previous one. */
  draw(flight: Flight, offsetM: number): void {
    if (this.primitive) {
      this.viewer.scene.primitives.remove(this.primitive);
    }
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

  /** Lets the landscape show through the line, from 0 for an opaque one to 100 for an invisible one. */
  setTransparency(percent: number): void {
    this.material.uniforms.opacity = 1 - percent / 100;
  }

  /** From the eyes of the pilot, the line stops further behind, and what comes next is never shown. */
  setPilotView(isPilotView: boolean): void {
    this.isPilotView = isPilotView;
    this.refresh();
  }

  /** Ends the part being drawn at the pilot: it never goes past them. The older turns stay whole. */
  setPilot(position: Cartesian3 | null, direction: Cartesian3 | null): void {
    const { uniforms } = this.material;
    // The whole track goes on ahead of the pilot.
    const endsAtPilot = this.mode === 'flown' || this.isPilotView;
    uniforms.flightDirection = (position && endsAtPilot && direction) || Cartesian3.ZERO;
    if (position) {
      const { x, y, z } = position;
      const high = [x, y, z].map((value) => Math.trunc(value / SPLIT_M) * SPLIT_M);
      uniforms.pilotHigh = Cartesian3.fromArray(high);
      uniforms.pilotLow = Cartesian3.subtract(position, uniforms.pilotHigh, new Cartesian3());
    }
  }

  /** Tells the track how far the paraglider has flown. */
  setElapsedSeconds(seconds: number): void {
    this.elapsedSeconds = seconds;
    this.refresh();
  }

  private refresh(): void {
    const { uniforms } = this.material;
    const showsAll = this.mode === 'full' && !this.isPilotView;
    const gap = this.isPilotView ? PILOT_TRACK_GAP_S : 0;
    uniforms.visibleSeconds = showsAll ? WHOLE_TRACK_S : this.elapsedSeconds - gap;
    uniforms.currentSeconds = this.elapsedSeconds;
    if (this.primitive) {
      this.primitive.show = this.mode !== 'hidden';
    }
  }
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
