import {
  Cartesian3,
  EntityCollection,
  type Entity,
  JulianDate,
  Matrix3,
  type Quaternion,
  type Viewer,
} from 'cesium';
import { describe, expect, it } from 'vitest';
import { DEFAULT_MODEL_LOOK } from '../src/config';
import type { Flight } from '../src/igc/types';
import { Paraglider } from '../src/map/paraglider';

const SECONDS = 60;
const RADIUS_DEG = 0.0006;

/** Circles of 20 seconds, whose vertical speed jumps from -1 to 4 m/s in the middle. */
function createFlight(): Flight {
  const points = Array.from({ length: SECONDS }, (_, second) => {
    const angle = (2 * Math.PI * second) / 20;
    return {
      timeMs: second * 1000,
      latitude: 45.8 + RADIUS_DEG * Math.sin(angle),
      longitude: 6.2 + (RADIUS_DEG * Math.cos(angle)) / Math.cos((45.8 * Math.PI) / 180),
      altitude: 1000,
      verticalSpeed: second < SECONDS / 2 ? -1 : 4,
      groundSpeed: 20,
    };
  });
  return {
    points,
    startMs: 0,
    endMs: (SECONDS - 1) * 1000,
    hasDate: true,
    details: {},
    altitudeSource: 'gps',
    warnings: [],
  };
}

function placeParaglider() {
  const entities = new EntityCollection();
  const paraglider = new Paraglider({ entities } as unknown as Viewer);
  const entity = paraglider.place(createFlight(), 0);
  paraglider.setModel({ near: 'near.gltf', far: 'far.gltf' });
  return { paraglider, entity, far: entities.values[1]! };
}

/** Angles of the wing, in degrees, one per second: the side of its left tip and its nose above the horizon. */
function readAngles(entity: Entity) {
  return Array.from({ length: SECONDS }, (_, second) => {
    const time = JulianDate.fromDate(new Date(second * 1000));
    const rotation = Matrix3.fromQuaternion(entity.orientation!.getValue(time) as Quaternion);
    const up = Cartesian3.normalize(entity.position!.getValue(time)!, new Cartesian3());
    const rise = (column: number) =>
      (Math.asin(Cartesian3.dot(Matrix3.getColumn(rotation, column, new Cartesian3()), up)) * 180) / Math.PI;
    return { nose: rise(0), leftTip: rise(1) };
  });
}

describe('Paraglider', () => {
  it('leans into the turns, and pitches when the vertical speed changes', () => {
    const angles = readAngles(placeParaglider().entity);
    // To the left: its left tip is the lower one.
    expect(angles[20]!.leftTip).toBeLessThan(-20);
    expect(Math.abs(angles[20]!.nose)).toBeLessThan(1);
    expect(Math.max(...angles.map(({ nose }) => nose))).toBeGreaterThan(5);
  });

  it('stays level without the natural movements, with a single setting for both', () => {
    const { paraglider, entity } = placeParaglider();
    paraglider.setLook({ ...DEFAULT_MODEL_LOOK, leans: false });
    for (const { nose, leftTip } of readAngles(entity)) {
      expect(Math.abs(nose)).toBeLessThan(0.5);
      expect(Math.abs(leftTip)).toBeLessThan(0.5);
    }
  });

  it('hides the head from the eyes of the pilot, at its real size', () => {
    const { paraglider, entity, far } = placeParaglider();
    const time = new JulianDate();
    paraglider.setLook({ ...DEFAULT_MODEL_LOOK, modelSize: 300 });
    const readScale = () => entity.model!.scale!.getValue(time);
    const readHelmet = () => entity.model!.nodeTransformations!.getValue(time).helmet.scale.x as number;
    expect([readScale(), readHelmet()]).toEqual([3, 1]);
    paraglider.setHeadVisible(false);
    expect(readScale()).toBe(1);
    expect(readHelmet()).toBeLessThan(0.01);
    expect(far.model).toBeUndefined();
  });

  it('is a point without the 3D model, except in the pilot view', () => {
    const { paraglider, entity } = placeParaglider();
    expect(entity.model).toBeDefined();
    paraglider.setLook({ ...DEFAULT_MODEL_LOOK, showsModel: false });
    expect(entity.model).toBeUndefined();
    expect(entity.point).toBeDefined();
    paraglider.setHeadVisible(false);
    expect(entity.point).toBeUndefined();
  });

  it('stays visible from far away, unless the setting is off', () => {
    const { paraglider, entity } = placeParaglider();
    const readMinimum = () => entity.model!.minimumPixelSize!.getValue(new JulianDate());
    expect(readMinimum()).toBeGreaterThan(0);
    paraglider.setLook({ ...DEFAULT_MODEL_LOOK, scalesModel: false });
    expect(readMinimum()).toBe(0);
  });
});
