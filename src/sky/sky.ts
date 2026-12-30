import {
  Cartesian3,
  Color,
  Credit,
  DirectionalLight,
  DynamicAtmosphereLightingType,
  Ellipsoid,
  JulianDate,
  Math as CesiumMath,
  Matrix3,
  Simon1994PlanetaryPositions,
  Transforms,
  type Viewer,
} from 'cesium';
import {
  EXAMPLE_WEATHER,
  IMPOSED_WEATHERS,
  NIGHT_LIGHT_INTENSITY,
  SHOWS_CLOUDS,
  SUN_LIGHT_INTENSITY,
  WEATHER_CREDIT,
  WELCOME_LIGHT_TIME,
} from '../config';
import type { Flight } from '../igc/types';
import type { Settings, SettingsStore } from '../settings';
import { Clouds } from './clouds';
import { computeLighting, type Lighting } from './lighting';
import { findLightTime } from './lightTime';
import { findSunTime } from './sunPath';
import { findWeather, type Weather, type WeatherSample } from './weather';
import { loadWeather } from './weatherLoader';

/** Flight that the sky belongs to. The weather is null until it is known. */
interface SkyFlight {
  flight: Flight;
  offsetM: number;
  isExample: boolean;
  samples: WeatherSample[] | null;
  isRequested: boolean;
}

/** Sun, light and clouds of the place, day and hour of the flight. */
export class Sky {
  private readonly clouds: Clouds | null;
  private readonly credit = new Credit(WEATHER_CREDIT, true);
  private readonly light = new DirectionalLight({ direction: Cartesian3.UNIT_X });
  private readonly lightTime = JulianDate.fromDate(new Date(WELCOME_LIGHT_TIME));
  private readonly sunDirection = new Cartesian3();
  private current: SkyFlight | null = null;

  constructor(
    private readonly viewer: Viewer,
    private readonly settings: SettingsStore,
    private readonly onLoadError: () => void,
  ) {
    this.clouds = SHOWS_CLOUDS ? new Clouds(viewer) : null;
    const { scene } = viewer;
    scene.light = this.light;
    // The glare of the sun costs a pass over the whole screen, and the sun keeps its halo without it.
    scene.sunBloom = false;
    scene.globe.enableLighting = true;
    // The light of the map comes from above at night, but the sky must stay dark.
    scene.globe.dynamicAtmosphereLightingFromSun = true;
    scene.atmosphere.dynamicLighting = DynamicAtmosphereLightingType.SUNLIGHT;
    // CesiumJS places the sun, the moon and the stars at the time of the rendering, which can differ from
    // the time of the flight. Nothing else on the map depends on it.
    const render = scene.render.bind(scene);
    scene.render = () => {
      this.update();
      render(this.lightTime);
    };
    settings.onChange(() => this.refreshWeather());
  }

  /** Shows the sky of a new flight. */
  setFlight(flight: Flight, offsetM: number, isExample: boolean): void {
    this.current = { flight, offsetM, isExample, samples: null, isRequested: false };
    const { latitude } = flight.points[0]!;
    this.clouds?.setDay(Math.floor(flight.startMs / 86_400_000), latitude);
    this.refreshWeather();
  }

  /** Loads the weather only when it is shown, and once for each flight. */
  private refreshWeather(): void {
    const { current } = this;
    const { creditDisplay } = this.viewer;
    const showsReal = SHOWS_CLOUDS && this.settings.get().weather === 'real';
    if (showsReal && current?.samples) {
      creditDisplay.addStaticCredit(this.credit);
    } else {
      creditDisplay.removeStaticCredit(this.credit);
    }
    if (showsReal && current?.flight.hasDate && !current.isExample && !current.isRequested) {
      current.isRequested = true;
      void this.load(current);
    }
  }

  private async load(target: SkyFlight): Promise<void> {
    const { flight, offsetM } = target;
    const highestM = flight.points.reduce((highest, { altitude }) => Math.max(highest, altitude), 0);
    try {
      target.samples = await loadWeather(flight, highestM + offsetM);
      this.refreshWeather();
    } catch (error) {
      console.warn(error);
      // Another flight may have been opened in the meantime.
      if (this.current === target) {
        this.onLoadError();
      }
    }
  }

  private update(): void {
    const settings = this.settings.get();
    const timeMs = JulianDate.toDate(this.viewer.clock.currentTime).getTime();
    JulianDate.fromDate(new Date(this.findLightTime(settings, timeMs)), this.lightTime);
    findSunDirection(this.lightTime, this.sunDirection);

    const weather = this.findWeather(settings, timeMs);
    const up = Ellipsoid.WGS84.geodeticSurfaceNormal(this.viewer.camera.positionWC);
    const sunHeight = CesiumMath.toDegrees(Math.asin(Cartesian3.dot(this.sunDirection, up)));
    const lighting = computeLighting(sunHeight, weather);
    this.applyLight(lighting, up);
    this.clouds?.update(weather, lighting, this.sunDirection);
  }

  private findLightTime(settings: Readonly<Settings>, timeMs: number): number {
    if (!this.current) {
      return WELCOME_LIGHT_TIME;
    }
    const { flight } = this.current;
    return settings.usesFlightTime
      ? findLightTime(flight, timeMs)
      : findSunTime(
          { position: settings.sunPosition, season: settings.sunSeason },
          flight.points[0]!.longitude,
        );
  }

  private findWeather(settings: Readonly<Settings>, timeMs: number): Weather | null {
    if (!SHOWS_CLOUDS || !this.current) {
      return null;
    }
    if (settings.weather !== 'real') {
      return IMPOSED_WEATHERS[settings.weather];
    }
    const { isExample, samples } = this.current;
    return isExample ? EXAMPLE_WEATHER : samples && findWeather(samples, timeMs);
  }

  private applyLight({ isNight, direct, ambient, color, hazeBrightness }: Lighting, up: Cartesian3): void {
    const { globe, fog } = this.viewer.scene;
    globe.lambertDiffuseMultiplier = direct;
    globe.vertexShadowDarkness = ambient;
    fog.minimumBrightness = hazeBrightness;
    const towardsLight = isNight ? findNightDirection(up) : this.sunDirection;
    Cartesian3.negate(towardsLight, this.light.direction);
    this.light.color = new Color(...color);
    this.light.intensity = isNight ? NIGHT_LIGHT_INTENSITY : SUN_LIGHT_INTENSITY;
  }
}

function findSunDirection(time: JulianDate, result: Cartesian3): void {
  const toFixed =
    Transforms.computeIcrfToFixedMatrix(time) ?? Transforms.computeTemeToPseudoFixedMatrix(time);
  Simon1994PlanetaryPositions.computeSunPositionInEarthInertialFrame(time, result);
  Matrix3.multiplyByVector(toFixed, result, result);
  Cartesian3.normalize(result, result);
}

/** Halfway between the top of the sky and the south-west, as on the shaded maps of the mountains. */
function findNightDirection(up: Cartesian3): Cartesian3 {
  const east = Cartesian3.normalize(new Cartesian3(-up.y, up.x, 0), new Cartesian3());
  const north = Cartesian3.cross(up, east, new Cartesian3());
  const horizontal = Cartesian3.add(east, north, new Cartesian3());
  const direction = Cartesian3.subtract(
    Cartesian3.multiplyByScalar(up, Math.SQRT2, new Cartesian3()),
    horizontal,
    horizontal,
  );
  return Cartesian3.normalize(direction, direction);
}
