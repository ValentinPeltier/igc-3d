import type { H264MP4WorkerEncoder } from 'h264-mp4-encoder';
import {
  VIDEO_BITS_PER_SECOND,
  VIDEO_ENCODING_SPEED,
  VIDEO_FRAMES_PER_SECOND,
  VIDEO_MAX_FRAME_S,
  VIDEO_MAX_WORKERS,
} from '../config';

/** An MP4 file being written, from the successive states of a canvas. */
export class VideoFile {
  private lastFrameMs: number | null = null;
  private isFull = false;
  private error: unknown = null;

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly encoder: H264MP4WorkerEncoder,
  ) {}

  /** The encoder is only downloaded for the first video. */
  static async create(canvas: HTMLCanvasElement): Promise<VideoFile> {
    const { createH264MP4WorkerEncoder } = await import('h264-mp4-encoder');
    const encoder = await createH264MP4WorkerEncoder({
      width: canvas.width,
      height: canvas.height,
      frameRate: VIDEO_FRAMES_PER_SECOND,
      kbps: VIDEO_BITS_PER_SECOND / 1000,
      speed: VIDEO_ENCODING_SPEED,
      workers: Math.min(Math.max(navigator.hardwareConcurrency - 1, 1), VIDEO_MAX_WORKERS),
      // The encoder of the device where there is one, as it is easier on the battery.
      backend: 'auto',
    });
    return new VideoFile(canvas, encoder);
  }

  /** False while the encoder is late: the map would otherwise wait for it. */
  isReady(): boolean {
    return !this.isFull && this.error === null;
  }

  /** Adds the canvas as it is now. The frames left out only make the video less smooth, not faster. */
  addFrame(nowMs: number): void {
    const elapsedS = this.lastFrameMs === null ? 0 : (nowMs - this.lastFrameMs) / 1000;
    // The map stops behind the pages of the phone and in the background: the video skips these pauses.
    const duration = Math.min(elapsedS || 1 / VIDEO_FRAMES_PER_SECOND, VIDEO_MAX_FRAME_S);
    this.lastFrameMs = nowMs;
    this.isFull = true;
    this.encoder.addFrame(this.canvas, { duration }).then(
      () => {
        this.isFull = false;
      },
      (error: unknown) => {
        this.error = error;
      },
    );
  }

  /** Returns the finished video, and frees the encoder. */
  async finish(): Promise<Blob> {
    try {
      if (this.error !== null) {
        throw this.error;
      }
      const bytes = await this.encoder.finalize();
      return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'video/mp4' });
    } finally {
      this.encoder.delete();
    }
  }
}
