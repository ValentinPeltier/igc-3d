import type { Viewer } from 'cesium';
import { VIDEO_BITS_PER_SECOND, VIDEO_FRAMES_PER_SECOND } from '../config';
import type { VideoChoices } from './videoChoices';
import { findVideoName, findVideoType } from './videoFormat';
import { type VideoContent, VideoFrame } from './videoFrame';

/** A little under the time between two frames, as renderings do not come at exact intervals. */
const MIN_FRAME_DELAY_MS = 900 / VIDEO_FRAMES_PER_SECOND;

/** Records the map and what goes over it, without the controls, then downloads the video. */
export class VideoRecorder {
  private stopRecording: (() => void) | null = null;

  constructor(
    private readonly viewer: Viewer,
    private readonly content: VideoContent,
  ) {}

  isRecording(): boolean {
    return this.stopRecording !== null;
  }

  /** False when the browser cannot record videos. */
  isSupported(): boolean {
    return findType() !== null;
  }

  /** Returns false when the browser cannot record videos. */
  start(choices: VideoChoices): boolean {
    const type = findType();
    if (!type) {
      return false;
    }
    const frame = new VideoFrame(this.viewer, this.content, choices);
    const stopDrawing = this.drawFrames(frame);
    const stream = frame.canvas.captureStream(VIDEO_FRAMES_PER_SECOND);
    const recorder = new MediaRecorder(stream, {
      mimeType: type,
      videoBitsPerSecond: VIDEO_BITS_PER_SECOND,
    });
    const chunks: Blob[] = [];
    recorder.addEventListener('dataavailable', ({ data }) => chunks.push(data));
    recorder.addEventListener('stop', () => {
      download(new Blob(chunks, { type }), findVideoName(new Date(), type));
    });
    recorder.start();
    this.stopRecording = () => {
      stopDrawing();
      recorder.stop();
      stream.getTracks().forEach((track) => track.stop());
    };
    return true;
  }

  stop(): void {
    this.stopRecording?.();
    this.stopRecording = null;
  }

  /**
   * Draws the frame after the renderings of the map, no more often than the video takes frames, and
   * returns the function that stops.
   */
  private drawFrames(frame: VideoFrame): () => void {
    let drawnMs = -Infinity;
    return this.viewer.scene.postRender.addEventListener(() => {
      const nowMs = performance.now();
      if (nowMs - drawnMs >= MIN_FRAME_DELAY_MS) {
        drawnMs = nowMs;
        frame.draw(nowMs);
      }
    });
  }
}

function findType(): string | null {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) {
    return null;
  }
  return findVideoType((candidate) => MediaRecorder.isTypeSupported(candidate));
}

function download(blob: Blob, name: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  // The download starts after the click: the file must still be there.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
