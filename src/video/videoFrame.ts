import type { Viewer } from 'cesium';
import { VIDEO_MAX_SIZE_PX, VIDEO_OVERLAY_REFRESH_MS } from '../config';
import { drawPanels } from './drawPanels';
import type { VideoChoices } from './videoChoices';
import { findVideoSize } from './videoFormat';
import { type VideoMoment, VideoTimeline } from './videoTimeline';

/** The parts of the page that go over the map in a video. */
export interface VideoContent {
  /** The panel of the flight information. */
  statistics: () => HTMLElement | null;
  moment: () => VideoMoment | null;
}

/** The picture of a video: the map, and over it what the user chose. It knows nothing of the encoding. */
export class VideoFrame {
  readonly canvas = document.createElement('canvas');
  private readonly context: CanvasRenderingContext2D;
  /** The panels keep their own canvas, so that they are not read again for each frame. */
  private readonly overlay = document.createElement('canvas');
  private readonly timeline: VideoTimeline;
  private overlayDrawnMs = -Infinity;

  constructor(
    private readonly viewer: Viewer,
    private readonly content: VideoContent,
    private readonly choices: VideoChoices,
  ) {
    const map = viewer.scene.canvas;
    const maxSize = VIDEO_MAX_SIZE_PX[matchMedia('(pointer: coarse)').matches ? 'touch' : 'computer'];
    Object.assign(this.canvas, findVideoSize(map.width, map.height, maxSize));
    Object.assign(this.overlay, { width: this.canvas.width, height: this.canvas.height });
    this.context = this.canvas.getContext('2d')!;
    this.timeline = new VideoTimeline(choices);
  }

  /** Shows a change of the choices at the next picture. */
  refresh(): void {
    this.overlayDrawnMs = -Infinity;
  }

  /** Copies the map as it is now. To call right after one of its renderings. */
  draw(nowMs: number): void {
    const map = this.viewer.scene.canvas;
    const { width, height } = map.getBoundingClientRect();
    if (nowMs - this.overlayDrawnMs > VIDEO_OVERLAY_REFRESH_MS) {
      this.overlayDrawnMs = nowMs;
      this.drawOverlay(width);
    }
    const { canvas, context } = this;
    // The screen may have turned: the whole map stays in the video.
    const scale = Math.min(canvas.width / width, canvas.height / height);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(map, 0, 0, width * scale, height * scale);
    context.drawImage(this.overlay, 0, 0);
  }

  private drawOverlay(width: number): void {
    const context = this.overlay.getContext('2d')!;
    context.resetTransform();
    context.clearRect(0, 0, this.overlay.width, this.overlay.height);
    const scale = this.overlay.width / width;
    context.scale(scale, scale);
    const credits = this.viewer.bottomContainer as HTMLElement;
    const moment = this.content.moment();
    if (moment) {
      const height = this.overlay.height / scale;
      const bottom = Math.min(credits.getBoundingClientRect().top, height);
      this.timeline.draw(context, moment, { width, height, bottom }, scale);
    }
    const statistics = this.choices.statistics ? this.content.statistics() : null;
    drawPanels(context, [statistics, credits]);
  }
}
