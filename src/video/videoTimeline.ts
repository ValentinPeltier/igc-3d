import { formatDate, formatTime } from '../i18n';
import type { Flight } from '../igc/types';
import { paintFlightProfile } from '../ui/flightProfile';
import type { VideoChoices } from './videoChoices';

/** What the bottom of a video says about the current moment. */
export interface VideoMoment {
  flight: Flight;
  elapsedSeconds: number;
  timeMs: number;
}

const MARGIN_PX = 12;
const PROFILE_HEIGHT_PX = 56;
const TIME_HEIGHT_PX = 36;
const TIME_WIDTH_PX = 100;

/**
 * Draws the altitude profile of the whole flight and the time, as the control bar shows them but
 * without any button. The profile is painted once, then copied.
 */
export class VideoTimeline {
  private readonly profile = document.createElement('canvas');
  private paintedFlight: Flight | null = null;

  constructor(private readonly choices: VideoChoices) {}

  /** `bottom` is the top of the map credits, and `scale` the video pixels per pixel of the page. */
  draw(
    context: CanvasRenderingContext2D,
    moment: VideoMoment,
    { width, height, bottom }: { width: number; height: number; bottom: number },
    scale: number,
  ): void {
    const { profile, time } = this.choices;
    if (!profile && !time) {
      return;
    }
    const inner = profile ? PROFILE_HEIGHT_PX : TIME_HEIGHT_PX;
    const top = bottom - inner - MARGIN_PX;
    context.save();
    context.fillStyle = 'rgba(0, 0, 0, 0.55)';
    // Down to the edge, behind the credits, as on the screen.
    context.fillRect(0, top, width, height - top);
    if (profile) {
      const room = width - 2 * MARGIN_PX - (time ? TIME_WIDTH_PX : 0);
      this.drawProfile(context, moment, MARGIN_PX, top + MARGIN_PX / 2, room, scale);
    }
    if (time) {
      drawTime(context, moment, width - MARGIN_PX, top + MARGIN_PX / 2 + inner / 2);
    }
    context.restore();
  }

  private drawProfile(
    context: CanvasRenderingContext2D,
    { flight, elapsedSeconds }: VideoMoment,
    left: number,
    top: number,
    width: number,
    scale: number,
  ): void {
    const duration = (flight.endMs - flight.startMs) / 1000;
    this.paintProfile(flight, duration, Math.round(width * scale), Math.round(PROFILE_HEIGHT_PX * scale));
    const share = Math.min(Math.max(elapsedSeconds / duration, 0), 1);
    const { profile } = this;
    context.globalAlpha = 0.4;
    context.drawImage(profile, left, top, width, PROFILE_HEIGHT_PX);
    context.globalAlpha = 1;
    if (share > 0) {
      const size = [profile.width * share, profile.height] as const;
      context.drawImage(profile, 0, 0, ...size, left, top, width * share, PROFILE_HEIGHT_PX);
    }
    context.fillStyle = '#000';
    context.fillRect(left + width * share - 3, top - 1, 6, PROFILE_HEIGHT_PX + 2);
    context.fillStyle = '#facc15';
    context.fillRect(left + width * share - 2, top, 4, PROFILE_HEIGHT_PX);
  }

  private paintProfile(flight: Flight, duration: number, width: number, height: number): void {
    const { profile } = this;
    if (this.paintedFlight === flight && profile.width === width && profile.height === height) {
      return;
    }
    this.paintedFlight = flight;
    profile.width = width;
    profile.height = height;
    const context = profile.getContext('2d')!;
    paintFlightProfile(context, flight, { start: 0, end: duration }, width, height);
  }
}

/** Draws the time over the date, against the right side. */
function drawTime(
  context: CanvasRenderingContext2D,
  { flight, timeMs }: VideoMoment,
  right: number,
  middle: number,
): void {
  const { fontFamily } = getComputedStyle(document.documentElement);
  context.textAlign = 'right';
  context.textBaseline = 'middle';
  context.fillStyle = '#fff';
  context.font = `700 20px ${fontFamily}`;
  context.fillText(formatTime(timeMs), right, flight.hasDate ? middle - 8 : middle);
  if (flight.hasDate) {
    context.fillStyle = 'rgba(255, 255, 255, 0.78)';
    context.font = `13px ${fontFamily}`;
    context.fillText(formatDate(flight.startMs), right, middle + 11);
  }
}
