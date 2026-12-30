/** Space kept between a floating element, its button and the edges of the screen, in pixels. */
export const FLOATING_GAP = 8;

/** Centers a floating element above its button, inside the screen. Below it if there is no room above. */
export function placeNear(element: HTMLElement, button: HTMLElement): void {
  const { left, top, bottom, width } = button.getBoundingClientRect();
  const isBelow = top < element.offsetHeight + 2 * FLOATING_GAP;
  element.style.top = isBelow ? `${bottom + FLOATING_GAP}px` : 'auto';
  element.style.bottom = isBelow ? 'auto' : `${window.innerHeight - top + FLOATING_GAP}px`;
  const center = left + width / 2;
  const furthest = document.documentElement.clientWidth - element.offsetWidth - FLOATING_GAP;
  const start = Math.max(Math.min(center - element.offsetWidth / 2, furthest), FLOATING_GAP);
  element.style.left = `${start}px`;
  // For an arrow that points to the button, also when the edge of the screen shifts the element.
  element.style.setProperty('--button-x', `${center - start}px`);
}
