import type { Viewer } from 'cesium';
import {
  VIDEO_BITS_PER_SECOND,
  VIDEO_FRAMES_PER_SECOND,
  VIDEO_OVERLAY_REFRESH_MS,
} from '../config';
import { drawPanels } from './drawPanels';
import { findVideoName, findVideoSize, findVideoType } from './videoFormat';

/** Records the map and the panels over it, without the controls, then downloads the video. */
export class VideoRecorder {
  private stopRecording: (() => void) | null = null;

  constructor(
    private readonly viewer: Viewer,
    private readonly findPanels: () => (HTMLElement | null)[],
  ) {}

  isRecording(): boolean {
    return this.stopRecording !== null;
  }

  /** Returns false when the browser cannot record videos. */
  start(): boolean {
    if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) {
      return false;
    }
    const type = findVideoType((candidate) => MediaRecorder.isTypeSupported(candidate));
    if (!type) {
      return false;
    }
    const map = this.viewer.scene.canvas;
    const video = document.createElement('canvas');
    Object.assign(video, findVideoSize(map.width, map.height));
    const stopDrawing = this.drawFrames(video);
    const stream = video.captureStream(VIDEO_FRAMES_PER_SECOND);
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

  /** Copies the map after each of its renderings, and returns the function that stops. */
  private drawFrames(video: HTMLCanvasElement): () => void {
    const context = video.getContext('2d')!;
    const panels = document.createElement('canvas');
    let drawnMs = -Infinity;
    return this.viewer.scene.postRender.addEventListener(() => {
      const map = this.viewer.scene.canvas;
      const { width, height } = map.getBoundingClientRect();
      if (performance.now() - drawnMs > VIDEO_OVERLAY_REFRESH_MS) {
        drawnMs = performance.now();
        this.drawOverlay(panels, video, width);
      }
      // The screen may have turned: the whole map stays in the video.
      const scale = Math.min(video.width / width, video.height / height);
      context.clearRect(0, 0, video.width, video.height);
      context.drawImage(map, 0, 0, width * scale, height * scale);
      context.drawImage(panels, 0, 0);
    });
  }

  /** The panels keep their own canvas, so that they are not read again for each frame. */
  private drawOverlay(panels: HTMLCanvasElement, video: HTMLCanvasElement, width: number): void {
    // Also clears the canvas.
    panels.width = video.width;
    panels.height = video.height;
    const context = panels.getContext('2d')!;
    const scale = video.width / width;
    context.scale(scale, scale);
    drawPanels(context, this.findPanels());
  }
}

function download(blob: Blob, name: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  // The download starts after the click: the file must still be there.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
