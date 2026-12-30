// Writes the example flight of the welcome screen: an invented tour of Lake Annecy.
// Usage: node scripts/generateExampleFlight.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const OUTPUT = new URL('../public/flights/example.igc', import.meta.url);
const START_SECONDS = 11 * 3600 + 42 * 60; // UTC
const METRES_PER_DEGREE = 111_200;

const TAKEOFF = { latitude: 45.8143, longitude: 6.2467, altitude: 1268 };
const LANDING = { latitude: 45.7817, longitude: 6.2222, altitude: 467 };

// A short and lively flight: strong thermals, a ridge run, a tour of the Tournette, a long glide over the
// lake and some acrobatics before landing. The altitudes were chosen by hand and stay above the relief.
const STEPS = [
  { kind: 'wait', seconds: 12 },
  { kind: 'run', headingDeg: 285, seconds: 5 },
  { kind: 'glide', latitude: 45.8175, longitude: 6.2415, altitude: 1215 },
  { kind: 'circle', until: 1800, climb: 4.8, turn: 1 },
  // North to the Dents de Lanfon.
  { kind: 'glide', latitude: 45.851, longitude: 6.2455, altitude: 1560 },
  { kind: 'circle', until: 1780, climb: 5.4, turn: -1 },
  // Soaring up and down their west face, each turn made away from the rocks.
  { kind: 'glide', latitude: 45.855, longitude: 6.2548, altitude: 1790 },
  { kind: 'glide', latitude: 45.8645, longitude: 6.2556, altitude: 1850 },
  { kind: 'glide', latitude: 45.8648, longitude: 6.2532, altitude: 1855 },
  { kind: 'glide', latitude: 45.8505, longitude: 6.2552, altitude: 1920 },
  { kind: 'glide', latitude: 45.8502, longitude: 6.2525, altitude: 1925 },
  { kind: 'glide', latitude: 45.8645, longitude: 6.2556, altitude: 2000 },
  { kind: 'glide', latitude: 45.8648, longitude: 6.2532, altitude: 2005 },
  { kind: 'glide', latitude: 45.849, longitude: 6.2552, altitude: 2070 },
  // The strongest thermal leads over the summit of the Tournette.
  { kind: 'glide', latitude: 45.838, longitude: 6.275, altitude: 1800 },
  { kind: 'circle', until: 2620, climb: 5.9, turn: 1 },
  { kind: 'glide', latitude: 45.829, longitude: 6.291, altitude: 2520 },
  { kind: 'glide', latitude: 45.822, longitude: 6.286, altitude: 2480 },
  { kind: 'glide', latitude: 45.826, longitude: 6.278, altitude: 2450 },
  // Across the lake with the speed bar, to the hills of its other shore.
  { kind: 'glide', latitude: 45.815, longitude: 6.235, altitude: 2000, speed: 14 },
  { kind: 'glide', latitude: 45.802, longitude: 6.197, altitude: 1450, speed: 14 },
  { kind: 'circle', until: 1980, climb: 5, turn: -1 },
  { kind: 'glide', latitude: 45.796, longitude: 6.21, altitude: 1650 },
  { kind: 'wingovers', seconds: 42 },
  { kind: 'glide', latitude: 45.787, longitude: 6.219, altitude: 1400 },
  { kind: 'spiral', until: 800, turn: 1 },
  { kind: 'glide', latitude: 45.7845, longitude: 6.2225, altitude: 720 },
  { kind: 'circle', until: 610, climb: -1.9, turn: -1 },
  { kind: 'glide', latitude: 45.7795, longitude: 6.226, altitude: 535 },
  { kind: 'glide', latitude: 45.7788, longitude: 6.2222, altitude: 505 },
  { kind: 'land', ...LANDING },
  { kind: 'wait', seconds: 10 },
];

const AIR_SPEED = 11;
const CIRCLE_SPEED = 10.4;
const CIRCLE_RADIUS_M = 28;
const SPIRAL_SPEED = 17;
const SPIRAL_TURN_RATE = 0.6; // rad/s
const SPIRAL_SINK = 9;
const WINGOVER_PERIOD_S = 14;
const WINGOVER_TURN_RATE = 0.6; // rad/s
const WIND = { east: 1.1, north: 1.4 };
const MAX_TURN_RATE = 0.28; // rad/s, on the way to a point
const ARRIVAL_M = 40;

const random = createRandom(20260712);
const lift = createWave(random, 3);
const wander = createWave(random, 3);

const fixes = [];
const pilot = { east: 0, north: 0, altitude: TAKEOFF.altitude, heading: 0, turnRate: 0 };
let time = 0;
const run = { wait, run: runDown, glide, circle, wingovers, spiral, land };
for (const step of STEPS) {
  run[step.kind](step);
}
mkdirSync(new URL('.', OUTPUT), { recursive: true });
writeFileSync(OUTPUT, formatFile(fixes));
console.log(`${fixes.length} points, ${(crossDistance() / 1000).toFixed(1)} km between the turn points`);

function wait({ seconds }) {
  for (let i = 0; i < seconds; i += 1) {
    record();
  }
}

function runDown({ headingDeg, seconds }) {
  pilot.heading = (headingDeg * Math.PI) / 180;
  for (let i = 1; i <= seconds; i += 1) {
    fly((AIR_SPEED * i) / (seconds + 1), -0.6, false);
  }
}

/** Flies to a point and reaches it at the given altitude, through rising and sinking air. */
function glide(step) {
  const target = toMetres(step);
  const speed = step.speed ?? AIR_SPEED;
  let remaining = distanceTo(target);
  while (remaining > ARRIVAL_M) {
    steerTo(target, 0.12 * wander(time / 40));
    const mean = (step.altitude - pilot.altitude) / (remaining / speed);
    // The air calms down at the end, to arrive at the right altitude.
    fly(speed, mean + 0.9 * lift(time / 18) * Math.min(remaining / 600, 1));
    remaining = distanceTo(target);
  }
}

/** Turns in a thermal that is stronger on one side, or in sinking air to lose altitude. */
function circle({ until, climb, turn }) {
  const start = time;
  const strongSide = random() * 2 * Math.PI;
  while ((until - pilot.altitude) * Math.sign(climb) > 0) {
    // A strong thermal is felt at once.
    const fadeIn = Math.min((time - start) / 8, 1);
    turnAt(((turn * CIRCLE_SPEED) / CIRCLE_RADIUS_M) * (1 + 0.12 * wander(time / 25)));
    const side = 0.15 * Math.cos(pilot.heading - strongSide);
    fly(CIRCLE_SPEED, climb * fadeIn * (1 + side + 0.15 * lift(time / 30)));
  }
}

/** Swings from one side to the other, diving in each turn and climbing back between two. */
function wingovers({ seconds }) {
  for (let i = 0; i < seconds; i += 1) {
    const swing = (2 * Math.PI * i) / WINGOVER_PERIOD_S;
    turnAt(WINGOVER_TURN_RATE * Math.sin(swing));
    fly(AIR_SPEED + 2, -1.8 + 3.2 * Math.cos(2 * swing));
  }
}

/** Loses altitude fast in a tight turn. */
function spiral({ until, turn }) {
  const start = time;
  while (pilot.altitude > until) {
    const fadeIn = Math.min((time - start) / 8, 1);
    turnAt(turn * SPIRAL_TURN_RATE * fadeIn);
    fly(SPIRAL_SPEED, -1.5 - (SPIRAL_SINK - 1.5) * fadeIn);
  }
}

/** Glides straight to the ground, then brakes. */
function land(step) {
  const target = toMetres(step);
  let remaining = distanceTo(target);
  while (remaining > 3) {
    steerTo(target, 0);
    const speed = Math.min(AIR_SPEED - 1.5, Math.max(remaining / 3, 1.5));
    const vertical = (step.altitude - pilot.altitude) / Math.max(remaining / speed, 1);
    fly(speed, vertical, false);
    remaining = distanceTo(target);
  }
  pilot.altitude = step.altitude;
}

function steerTo(target, deviation) {
  const wanted = Math.atan2(target.east - pilot.east, target.north - pilot.north) + deviation;
  const error = Math.atan2(Math.sin(wanted - pilot.heading), Math.cos(wanted - pilot.heading));
  turnAt(Math.max(-MAX_TURN_RATE, Math.min(MAX_TURN_RATE, error * 0.35)));
}

/** A paraglider needs a few seconds to lean into a turn. */
function turnAt(rate) {
  pilot.turnRate += (rate - pilot.turnRate) * 0.45;
}

function fly(speed, verticalSpeed, hasWind = true) {
  pilot.heading += pilot.turnRate;
  pilot.east += speed * Math.sin(pilot.heading) + (hasWind ? WIND.east : 0);
  pilot.north += speed * Math.cos(pilot.heading) + (hasWind ? WIND.north : 0);
  pilot.altitude += verticalSpeed;
  record();
}

function record() {
  fixes.push({ time, ...toDegrees(pilot), altitude: pilot.altitude });
  time += 1;
}

function toMetres({ latitude, longitude }) {
  return {
    east: (longitude - TAKEOFF.longitude) * METRES_PER_DEGREE * eastScale(),
    north: (latitude - TAKEOFF.latitude) * METRES_PER_DEGREE,
  };
}

function toDegrees({ east, north }) {
  return {
    latitude: TAKEOFF.latitude + north / METRES_PER_DEGREE,
    longitude: TAKEOFF.longitude + east / (METRES_PER_DEGREE * eastScale()),
  };
}

function eastScale() {
  return Math.cos((TAKEOFF.latitude * Math.PI) / 180);
}

function distanceTo({ east, north }) {
  return Math.hypot(east - pilot.east, north - pilot.north);
}

function crossDistance() {
  const points = [TAKEOFF, ...STEPS.filter((step) => step.latitude)].map(toMetres);
  return points
    .slice(1)
    .reduce(
      (sum, point, i) =>
        sum + Math.hypot(point.east - points[i].east, point.north - points[i].north),
      0,
    );
}

/** Always gives the same numbers, so that the file only changes with this script. */
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

/** Creates a smooth irregular wave between -1 and 1. */
function createWave(randomNumber, count) {
  const parts = Array.from({ length: count }, (_, i) => ({
    frequency: 1 + i * 0.73 + randomNumber() * 0.4,
    phase: randomNumber() * 2 * Math.PI,
  }));
  return (x) =>
    parts.reduce((sum, { frequency, phase }) => sum + Math.sin(x * frequency + phase), 0) / count;
}

function formatFile(points) {
  return [
    'AXXXEXAMPLE',
    'HFDTE120726',
    'HFPLTPILOTINCHARGE:Demo',
    'LXXXInvented flight, written by scripts/generateExampleFlight.mjs',
    ...points.map(formatFix),
    '',
  ].join('\r\n');
}

function formatFix({ time: seconds, latitude, longitude, altitude }) {
  const utc = START_SECONDS + seconds;
  const clock = [utc / 3600, (utc / 60) % 60, utc % 60].map((part) => pad(Math.floor(part), 2));
  const height = pad(Math.round(altitude), 5);
  return `B${clock.join('')}${formatAngle(latitude, 2)}N${formatAngle(longitude, 3)}EA${height}${height}`;
}

function formatAngle(degrees, digits) {
  const thousandths = Math.round(degrees * 60_000);
  return pad(Math.floor(thousandths / 60_000), digits) + pad(thousandths % 60_000, 5);
}

function pad(value, length) {
  return String(value).padStart(length, '0');
}
