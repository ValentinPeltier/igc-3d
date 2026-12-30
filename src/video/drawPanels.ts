/**
 * Draws on a canvas the background and the texts of elements of the page, where they are on the screen.
 * The browser cannot put a part of the page in a video itself. Buttons are left out.
 */
export function drawPanels(
  context: CanvasRenderingContext2D,
  panels: readonly (HTMLElement | null)[],
): void {
  for (const panel of panels) {
    if (panel && panel.getClientRects().length > 0) {
      drawBackground(context, panel);
      drawTexts(context, panel);
    }
  }
}

function drawBackground(context: CanvasRenderingContext2D, panel: HTMLElement): void {
  const { left, top, width, height } = panel.getBoundingClientRect();
  context.fillStyle = getComputedStyle(panel).backgroundColor;
  context.fillRect(left, top, width, height);
}

function drawTexts(context: CanvasRenderingContext2D, panel: HTMLElement): void {
  const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  // A panel can be drawn smaller on the page, which the sizes of its style do not tell.
  const scale = panel.getBoundingClientRect().width / panel.offsetWidth;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node.parentElement!;
    const text = node.textContent?.replace(/\s+/g, ' ').trim();
    range.selectNodeContents(node);
    const box = range.getBoundingClientRect();
    if (text && box.width > 0 && !element.closest('button') && !isScrolledOut(box, element)) {
      drawText(context, text, box, element, scale);
    }
  }
}

/** The long statistics scroll: what the page hides must stay out of the video. */
function isScrolledOut(box: DOMRect, element: HTMLElement): boolean {
  const view = element.closest('.stats')?.getBoundingClientRect();
  return view !== undefined && (box.top < view.top || box.bottom > view.bottom);
}

function drawText(
  context: CanvasRenderingContext2D,
  text: string,
  box: DOMRect,
  element: HTMLElement,
  scale: number,
): void {
  const style = getComputedStyle(element);
  context.font = `${style.fontStyle} ${style.fontWeight} ${parseFloat(style.fontSize) * scale}px ${style.fontFamily}`;
  context.letterSpacing = style.letterSpacing === 'normal' ? '0px' : `${parseFloat(style.letterSpacing) * scale}px`;
  context.fillStyle = style.color;
  context.textBaseline = 'middle';
  // Some texts stand on the map without a background.
  context.shadowColor = 'rgba(0, 0, 0, 0.8)';
  context.shadowBlur = 3;
  // An ellipsis cuts the long texts of the page: they are narrowed here.
  const room = element.getBoundingClientRect().right - box.left;
  context.fillText(text, box.left, box.top + box.height / 2, room > 0 ? room : box.width);
  context.shadowBlur = 0;
}
