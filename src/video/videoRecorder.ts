import type { Viewer } from 'cesium';
import { VIDEO_FRAMES_PER_SECOND } from '../config';
import type { VideoChoices } from './videoChoices';
import { VideoFile } from './videoFile';
import { findVideoName } from './videoFormat';
import { type VideoContent, VideoFrame } from './videoFrame';

/** A little under the time between two frames, as renderings do not come at exact intervals. */
const MIN_FRAME_DELAY_MS = 900 / VIDEO_FRAMES_PER_SECOND;

interface Recording {
  file: VideoFile;
  stopDrawing: () => void;
}

/** The picture that a video would show, kept up to date. */
export interface VideoPreview {
  canvas: HTMLCanvasElement;
  /** Shows a change of the choices. */
  refresh: () => void;
  stop: () => void;
}

/** Records the map and what goes over it, without the controls, then downloads the video. */
export class VideoRecorder {
  private recording: Recording | null = null;

  constructor(
    private readonly viewer: Viewer,
    private readonly content: VideoContent,
  ) {}

  isRecording(): boolean {
    return this.recording !== null;
  }

  /** Draws what a video would show. It reads the choices again at each refresh. */
  preview(choices: Readonly<VideoChoices>): VideoPreview {
    const { scene } = this.viewer;
    const frame = new VideoFrame(this.viewer, this.content, choices);
    const refresh = () => {
      frame.refresh();
      scene.requestRender();
    };
    const stop = scene.postRender.addEventListener(() => frame.draw(performance.now()));
    refresh();
    return { canvas: frame.canvas, refresh, stop };
  }

  /** Starts once the encoder is loaded. Fails without a network the first time. */
  async start(choices: VideoChoices): Promise<void> {
    const frame = new VideoFrame(this.viewer, this.content, choices);
    const file = await VideoFile.create(frame.canvas);
    this.recording = { file, stopDrawing: this.drawFrames(frame, file) };
  }

  /** Finishes the video and downloads it. */
  async stop(): Promise<void> {
    const { recording } = this;
    this.recording = null;
    if (recording) {
      recording.stopDrawing();
      download(await recording.file.finish(), findVideoName(new Date()));
    }
  }

  /**
   * Takes a frame after the renderings of the map, no more often than the video needs, and returns the
   * function that stops.
   */
  private drawFrames(frame: VideoFrame, file: VideoFile): () => void {
    let drawnMs = -Infinity;
    return this.viewer.scene.postRender.addEventListener(() => {
      const nowMs = performance.now();
      if (nowMs - drawnMs >= MIN_FRAME_DELAY_MS && file.isReady()) {
        drawnMs = nowMs;
        frame.draw(nowMs);
        file.addFrame(nowMs);
      }
    });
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
