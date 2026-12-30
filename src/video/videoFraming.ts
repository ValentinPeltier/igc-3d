import type { Viewer } from 'cesium';
import { VIDEO_SHORT_SIDE_PX } from '../config';
import { findFormatSize, findFrame, findPanelScale, type VideoFormat } from './videoFormat';

/** Kind of device, which sets the size of the videos. */
export const findVideoDevice = () => (matchMedia('(pointer: coarse)').matches ? 'touch' : 'computer');

/**
 * Gives the map the shape of the video on the screen, above the control bar, so that what is seen is what is
 * recorded. The style sheet places the map, the panel of the flight and the credits from what is set here.
 */
export class VideoFraming {
  private format: VideoFormat = 'screen';
  // The control bar changes height with the language, the credits and full screen.
  private readonly barObserver = new ResizeObserver(() => this.layOut());

  constructor(private readonly viewer: Viewer) {
    window.addEventListener('resize', () => this.layOut());
  }

  set(format: VideoFormat): void {
    if (format !== this.format) {
      this.format = format;
      // It is not on the page yet when this object is made.
      this.barObserver.observe(document.querySelector('.control-bar')!);
      this.layOut();
    }
  }

  /** Pixels of the map for each pixel of the screen under which the video would be enlarged. */
  minResolutionScale(): number {
    if (this.format === 'screen') {
      return 0;
    }
    const size = findFormatSize(this.format, VIDEO_SHORT_SIDE_PX[findVideoDevice()]);
    return size.width / this.viewer.canvas.clientWidth;
  }

  private layOut(): void {
    const { classList, style } = document.body;
    const isFramed = this.format !== 'screen';
    if (!isFramed && !classList.contains('is-framed')) {
      return;
    }
    classList.toggle('is-framed', isFramed);
    if (this.format !== 'screen') {
      const bar = document.querySelector('.control-bar')!.getBoundingClientRect();
      const area = { width: window.innerWidth, height: window.innerHeight - bar.height };
      const frame = findFrame(this.format, area);
      for (const [name, value] of Object.entries(frame)) {
        style.setProperty(`--frame-${name}`, `${value}px`);
      }
      style.setProperty('--panel-scale', String(findPanelScale(frame)));
    }
    this.viewer.resize();
    this.viewer.scene.requestRender();
  }
}
