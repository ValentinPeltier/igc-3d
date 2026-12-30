import { SUN_CHART } from '../config';
import { t } from '../i18n';
import {
  findSunDirection,
  findSunPlace,
  type SunDirection,
  type SunPlace,
} from '../sky/sunPath';
import { createElement, setLabel } from './dom';

const { minHeight, maxHeight, width, height, keyStep } = SUN_CHART;
const HEIGHT_RANGE = maxHeight - minHeight;
/** Points tried on each limit of the paths of the sun, to find the closest one. */
const LIMIT_POINTS = 720;
/** Softens the edges of the drawing, in shares of the seasons. */
const EDGE = 0.01;
const SKY = [250, 204, 21, 80] as const;
const GROUND = [120, 150, 200, 70] as const;
const KEY_MOVES: Partial<Record<string, readonly [azimuth: number, height: number]>> = {
  ArrowLeft: [-keyStep, 0],
  ArrowRight: [keyStep, 0],
  ArrowUp: [0, keyStep],
  ArrowDown: [0, -keyStep],
};
const DIRECTIONS = ['north', 'east', 'south', 'west'] as const;

const limit = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Finds the place of the sun in a direction, or the closest one where the sun can go. */
export function findNearestSunPlace(
  target: SunDirection,
  latitude: number,
  measure: (a: SunDirection, b: SunDirection) => number,
): SunPlace {
  const place = findSunPlace(target, latitude);
  if (place.season >= 0 && place.season <= 1) {
    return place;
  }
  let nearest: SunPlace = { position: 0.5, season: 1 };
  let shortest = Infinity;
  for (let index = 0; index <= LIMIT_POINTS; index += 1) {
    for (const season of [0, 1]) {
      const candidate = { position: index / LIMIT_POINTS, season };
      const direction = findSunDirection(candidate, latitude);
      const distance = measure(direction, target);
      if (direction.height >= minHeight && distance < shortest) {
        [nearest, shortest] = [candidate, distance];
      }
    }
  }
  return nearest;
}

/**
 * A chart of the sky where the user places the sun: its direction from left to right, and its height from
 * bottom to top. It shows where the sun can go in a year, seen from the place of the flight.
 */
export class SunChart {
  readonly element = createElement('div', 'sun-chart');
  private readonly map = createElement('div', 'sun-map');
  private readonly drawing = createElement('canvas', 'sun-area');
  private readonly compass = createElement('div', 'sun-compass');
  private latitude: number = SUN_CHART.latitude;
  private place: SunPlace = { position: 0.5, season: 1 };
  private isEnabled = true;

  /** `onChange` is called once the user releases the sun, not at each move. */
  constructor(private readonly onChange: (place: SunPlace) => void) {
    this.drawing.width = width;
    this.drawing.height = height;
    const horizon = createElement('div', 'sun-horizon', () => t('settings.horizon'));
    horizon.style.top = `${(maxHeight / HEIGHT_RANGE) * 100}%`;
    this.map.append(this.drawing, horizon, createElement('div', 'sun-cursor'));
    this.map.setAttribute('role', 'slider');
    setLabel(this.map, () => t('settings.sunPosition'));
    this.map.setAttribute('aria-valuemin', String(minHeight));
    this.map.setAttribute('aria-valuemax', String(maxHeight));
    this.compass.setAttribute('aria-hidden', 'true');
    this.element.append(this.map, this.compass);
    this.listenToPointer();
    this.listenToKeys();
    this.setLatitude(this.latitude);
  }

  /** Shows the paths of the sun seen from another place. */
  setLatitude(latitude: number): void {
    this.latitude = latitude;
    const letters = [0, 1, 2, 3, 4].map((quarter) => {
      const direction = DIRECTIONS[(quarter + this.leftAzimuth() / 90) % 4]!;
      return createElement('span', 'sun-direction', () =>
        t(`settings.directions.${direction}`),
      );
    });
    this.compass.replaceChildren(...letters);
    this.draw();
    this.show();
  }

  setPlace(place: SunPlace, isEnabled: boolean): void {
    this.place = place;
    this.isEnabled = isEnabled;
    this.map.tabIndex = isEnabled ? 0 : -1;
    this.map.setAttribute('aria-disabled', String(!isEnabled));
    this.show();
  }

  /** The middle of the chart is where the sun is the highest: the north in the southern hemisphere. */
  private leftAzimuth(): number {
    return this.latitude < 0 ? 180 : 0;
  }

  private listenToPointer(): void {
    this.map.addEventListener('pointerdown', (event) => {
      if (this.isEnabled) {
        this.map.setPointerCapture(event.pointerId);
        this.pick(event);
      }
    });
    this.map.addEventListener('pointermove', (event) => {
      if (this.map.hasPointerCapture(event.pointerId)) {
        this.pick(event);
      }
    });
    this.map.addEventListener('lostpointercapture', () => this.onChange(this.place));
  }

  private listenToKeys(): void {
    this.map.addEventListener('keydown', (event) => {
      const move = KEY_MOVES[event.key];
      if (move && this.isEnabled) {
        event.preventDefault();
        const { azimuth, height: sunHeight } = findSunDirection(this.place, this.latitude);
        this.moveTo(this.toX(azimuth) + move[0] / 360, sunHeight + move[1]);
      }
    });
    this.map.addEventListener('keyup', (event) => {
      if (KEY_MOVES[event.key] && this.isEnabled) {
        this.onChange(this.place);
      }
    });
  }

  private pick(event: PointerEvent): void {
    const box = this.map.getBoundingClientRect();
    const y = (event.clientY - box.top) / box.height;
    this.moveTo((event.clientX - box.left) / box.width, maxHeight - y * HEIGHT_RANGE);
  }

  /** `x` goes from 0 to 1, from left to right. */
  private moveTo(x: number, sunHeight: number): void {
    const target = {
      azimuth: this.toAzimuth(limit(x, 0, 1)),
      height: limit(sunHeight, minHeight, maxHeight),
    };
    // As seen on the chart, which is not at the same scale in both directions.
    this.place = findNearestSunPlace(target, this.latitude, (a, b) =>
      Math.hypot(
        (this.toX(a.azimuth) - limit(x, 0, 1)) * width,
        ((a.height - b.height) / HEIGHT_RANGE) * height,
      ),
    );
    this.show();
  }

  private toX(azimuth: number): number {
    return ((azimuth - this.leftAzimuth() + 360) % 360) / 360;
  }

  private toAzimuth(x: number): number {
    return (x * 360 + this.leftAzimuth()) % 360;
  }

  private show(): void {
    const { azimuth, height: sunHeight } = findSunDirection(this.place, this.latitude);
    const { style } = this.map;
    style.setProperty('--x', String(this.toX(azimuth)));
    style.setProperty('--y', String(limit((maxHeight - sunHeight) / HEIGHT_RANGE, 0, 1)));
    this.map.classList.toggle('is-night', sunHeight < 0);
    const degrees = String(Math.round(sunHeight));
    this.map.setAttribute('aria-valuenow', degrees);
    this.map.setAttribute(
      'aria-valuetext',
      t('settings.sunDirection', { azimuth: String(Math.round(azimuth)), height: degrees }),
    );
  }

  /** Colors the directions where the sun can go, and leaves the others empty. */
  private draw(): void {
    const context = this.drawing.getContext('2d')!;
    const image = context.createImageData(width, height);
    for (let row = 0; row < height; row += 1) {
      const sunHeight = maxHeight - ((row + 0.5) / height) * HEIGHT_RANGE;
      const color = sunHeight >= 0 ? SKY : GROUND;
      for (let column = 0; column < width; column += 1) {
        const azimuth = this.toAzimuth((column + 0.5) / width);
        const { season } = findSunPlace({ azimuth, height: sunHeight }, this.latitude);
        const share = limit(Math.min(season, 1 - season) / EDGE, 0, 1);
        image.data.set([color[0], color[1], color[2], color[3] * share], (row * width + column) * 4);
      }
    }
    context.putImageData(image, 0, 0);
  }
}
