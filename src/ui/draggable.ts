import { WINDOWED_PAGES_QUERY } from './page';

type Offset = [x: number, y: number];
type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;

/**
 * Limits a move so that the whole window stays on the screen, to the pixel. `window` is where it is before the
 * move. A window larger than the screen does not move along that side.
 */
export function limitMove([x, y]: Offset, box: Box, [width, height]: Offset): Offset {
  const limit = (value: number, min: number, max: number) => (min > max ? 0 : Math.min(Math.max(value, min), max));
  return [limit(x, -box.left, width - box.right), limit(y, -box.top, height - box.bottom)];
}

/** Room for the windows: the scrollbar of the page is not part of it. */
const readScreen = (): Offset => [document.documentElement.clientWidth, document.documentElement.clientHeight];

/** Lets the user move a window by its title bar, on a computer: on a phone, the pages take the whole screen. */
export function makeDraggable(dialog: HTMLDialogElement, bar: HTMLElement): void {
  let offset: Offset = [0, 0];
  let drag: ((event: PointerEvent) => void) | null = null;
  const place = (next: Offset) => {
    offset = next;
    dialog.style.translate = `${next[0]}px ${next[1]}px`;
  };
  const stop = () => {
    if (drag) {
      bar.removeEventListener('pointermove', drag);
      drag = null;
    }
  };
  bar.classList.add('drag-bar');
  bar.addEventListener('pointerdown', (event) => {
    // The buttons of the bar keep their own job.
    if (event.button !== 0 || !window.matchMedia(WINDOWED_PAGES_QUERY).matches || (event.target as Element).closest('button')) {
      return;
    }
    // The default stays: it takes the focus off the buttons, which the space bar would press.
    stop();
    const from: Offset = [event.clientX, event.clientY];
    const [start, box] = [offset, dialog.getBoundingClientRect()];
    drag = ({ clientX, clientY }) => {
      const wanted: Offset = [clientX - from[0], clientY - from[1]];
      const [x, y] = limitMove(wanted, box, readScreen());
      place([start[0] + x, start[1] + y]);
    };
    bar.setPointerCapture(event.pointerId);
    bar.addEventListener('pointermove', drag);
  });
  bar.addEventListener('lostpointercapture', stop);
  // A window opens again in the middle, and a screen that changes size cannot leave it outside.
  dialog.addEventListener('close', () => place([0, 0]));
  window.addEventListener('resize', () => place([0, 0]));
  // A window that grows where it was moved comes back inside.
  new ResizeObserver(() => {
    if (dialog.open) {
      const [x, y] = limitMove([0, 0], dialog.getBoundingClientRect(), readScreen());
      place([offset[0] + x, offset[1] + y]);
    }
  }).observe(dialog);
}
