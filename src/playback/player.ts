import { type Clock, ClockRange, ClockStep, JulianDate, type Viewer } from 'cesium';
import { DEFAULT_PLAYBACK_SPEED } from '../config';
import type { Flight } from '../igc/types';

/** Plays a flight by driving the clock of the viewer. */
export class Player {
  private readonly clock: Clock;
  private readonly listeners = new Set<() => void>();

  constructor(viewer: Viewer) {
    this.clock = viewer.clock;
    this.clock.onTick.addEventListener(() => this.stopAtEnd());
  }

  load(flight: Flight): void {
    this.setPeriod(flight);
    this.clock.currentTime = this.clock.startTime.clone();
    this.clock.clockRange = ClockRange.CLAMPED;
    this.clock.clockStep = ClockStep.SYSTEM_CLOCK_MULTIPLIER;
    this.clock.multiplier = DEFAULT_PLAYBACK_SPEED;
    this.clock.shouldAnimate = false;
    this.notify();
  }

  /** Changes the end of the current flight. The time only moves when it is past the new end. */
  resize(flight: Flight): void {
    this.setPeriod(flight);
    this.seek(this.elapsedSeconds());
  }

  play(): void {
    if (this.isAtEnd()) {
      this.clock.currentTime = this.clock.startTime.clone();
    }
    this.clock.shouldAnimate = true;
    this.notify();
  }

  pause(): void {
    this.clock.shouldAnimate = false;
    this.notify();
  }

  togglePlay(): void {
    if (this.isPlaying()) {
      this.pause();
    } else {
      this.play();
    }
  }

  restart(): void {
    this.seek(0);
  }

  seek(seconds: number): void {
    const elapsed = Math.min(Math.max(seconds, 0), this.durationSeconds());
    this.clock.currentTime = JulianDate.addSeconds(
      this.clock.startTime,
      elapsed,
      new JulianDate(),
    );
    this.notify();
  }

  setSpeed(multiplier: number): void {
    this.clock.multiplier = multiplier;
    this.notify();
  }

  speed(): number {
    return this.clock.multiplier;
  }

  isPlaying(): boolean {
    return this.clock.shouldAnimate;
  }

  elapsedSeconds(): number {
    return JulianDate.secondsDifference(this.clock.currentTime, this.clock.startTime);
  }

  durationSeconds(): number {
    return JulianDate.secondsDifference(this.clock.stopTime, this.clock.startTime);
  }

  currentTimeMs(): number {
    return JulianDate.toDate(this.clock.currentTime).getTime();
  }

  /** Calls the listener at each frame. Returns an unsubscribe function. */
  onTick(listener: () => void): () => void {
    return this.clock.onTick.addEventListener(listener);
  }

  /** Calls the listener when the playback state changes. Returns an unsubscribe function. */
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private setPeriod(flight: Flight): void {
    this.clock.startTime = JulianDate.fromDate(new Date(flight.startMs));
    this.clock.stopTime = JulianDate.fromDate(new Date(flight.endMs));
  }

  private isAtEnd(): boolean {
    return JulianDate.greaterThanOrEquals(this.clock.currentTime, this.clock.stopTime);
  }

  private stopAtEnd(): void {
    if (this.isPlaying() && this.isAtEnd()) {
      this.pause();
    }
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}
