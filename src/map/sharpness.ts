import { SHARPNESS } from '../config';

/** Frames measured together: one slow frame, while a tile loads, says nothing. */
const BATCH_FRAMES = 24;
/** Longer pauses come from the browser, such as a tab in the background. */
const MAX_FRAME_MS = 400;
/** A lower sharpness must save at least this share of the time to be kept. */
const MIN_GAIN = 0.08;
/** Fast batches before trying to be sharper. It doubles after each failure. */
const FIRST_WAIT = 6;
const MAX_WAIT = 200;
/** Batches without a new try, once a lower sharpness has been useless. It doubles each time. */
const USELESS_WAIT = 60;

/** Finds how sharp the map can be while it moves, from the time that its frames take. */
export class Sharpness {
  private readonly min: number;
  private current: number;
  private frames: number[] = [];
  /** What the decreases in progress have to improve. */
  private trial: { scale: number; frameMs: number } | null = null;
  private fastBatches = 0;
  private wait = FIRST_WAIT;
  private pause = 0;
  private uselessWait = USELESS_WAIT;
  private hasJustRisen = false;

  constructor(private readonly full: number) {
    this.min = Math.min(full, Math.max(full * SHARPNESS.minShare, SHARPNESS.min));
    this.current = full;
  }

  /** Pixels drawn for each CSS pixel while the map moves. */
  get scale(): number {
    return this.current;
  }

  addFrame(frameMs: number): void {
    if (frameMs > MAX_FRAME_MS) {
      return;
    }
    this.frames.push(frameMs);
    if (this.frames.length === BATCH_FRAMES) {
      const typicalMs = this.frames.sort((a, b) => a - b)[BATCH_FRAMES / 2]!;
      this.frames = [];
      this.adapt(typicalMs);
    }
  }

  private adapt(frameMs: number): void {
    if (this.trial && frameMs <= this.trial.frameMs * (1 - MIN_GAIN)) {
      this.trial = null;
    }
    if (this.trial && this.current === this.min) {
      // The graphics card is not what slows the map down: blurring it would be for nothing.
      this.current = this.trial.scale;
      this.trial = null;
      this.pause = this.uselessWait;
      this.uselessWait *= 2;
    } else if (this.pause > 0) {
      this.pause -= 1;
    } else if (frameMs > SHARPNESS.slowMs) {
      this.lower(frameMs);
    } else if (frameMs < SHARPNESS.fastMs) {
      this.raise();
    } else {
      this.fastBatches = 0;
    }
  }

  private lower(frameMs: number): void {
    if (this.hasJustRisen) {
      this.wait = Math.min(this.wait * 2, MAX_WAIT);
    }
    this.hasJustRisen = false;
    this.fastBatches = 0;
    if (this.current > this.min) {
      // The frames of a screen come at fixed times: one step can be too small to show a gain.
      this.trial ??= { scale: this.current, frameMs };
      const lower = this.current * SHARPNESS.step;
      this.current = lower < this.min * 1.1 ? this.min : lower;
    }
  }

  private raise(): void {
    this.trial = null;
    this.fastBatches += 1;
    if (this.current < this.full && this.fastBatches >= this.wait) {
      this.fastBatches = 0;
      this.hasJustRisen = true;
      this.current = Math.min(this.current / SHARPNESS.step, this.full);
    }
  }
}
