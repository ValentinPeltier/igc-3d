import type { Viewer } from 'cesium';
import { VIDEO_MAX_SIZE_PX, VIDEO_OVERLAY_REFRESH_MS, VIDEO_SHORT_SIDE_PX } from '../config';
import { drawPanels } from './drawPanels';
import type { VideoChoices } from './videoChoices';
import { findFormatSize, findPanelScale, findVideoSize } from './videoFormat';
import { findVideoDevice } from './videoFraming';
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
    this.resize();
    this.context = this.canvas.getContext('2d')!;
    this.timeline = new VideoTimeline(choices);
  }

  /** Shows a change of the choices at the next picture. */
  refresh(): void {
    this.resize();
    this.overlayDrawnMs = -Infinity;
  }

  private resize(): void {
    const { format } = this.choices;
    const map = this.viewer.scene.canvas;
    const device = findVideoDevice();
    const size =
      format === 'screen'
        ? findVideoSize(map.width, map.height, VIDEO_MAX_SIZE_PX[device])
        : findFormatSize(format, VIDEO_SHORT_SIDE_PX[device]);
    // Writing the same size would empty the canvas.
    if (size.width !== this.canvas.width || size.height !== this.canvas.height) {
      Object.assign(this.canvas, size);
      Object.assign(this.overlay, size);
    }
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
    const map = this.viewer.scene.canvas.getBoundingClientRect();
    const credits = this.viewer.bottomContainer as HTMLElement;
    const moment = this.content.moment();
    if (moment) {
      const panelScale = this.choices.format === 'screen' ? 1 : findPanelScale(map);
      const height = this.overlay.height / scale;
      const bottom = Math.min(credits.getBoundingClientRect().top - map.top, height);
      const room = { width: width / panelScale, height: height / panelScale, bottom: bottom / panelScale };
      context.save();
      context.scale(panelScale, panelScale);
      this.timeline.draw(context, moment, room, scale * panelScale);
      context.restore();
    }
    const statistics = this.choices.statistics ? this.content.statistics() : null;
    // The panels are read where they are on the page.
    context.translate(-map.left, -map.top);
    drawPanels(context, [statistics, credits]);
  }
}
