const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const GEAR_TEETH = 8;

/** Outlines on a 24 x 24 grid. Drawn here because phones turn some symbols into emojis. */
const ICON_PATHS = {
  restart: 'M5 5h2.5v14H5z M20 5v14L9 12z',
  play: 'M7 4.5v15l12.5-7.5z',
  pause: 'M6.5 5h4v14h-4z M13.5 5h4v14h-4z',
  follow:
    'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 5a7 7 0 1 1 0 14a7 7 0 1 1 0-14z ' +
    'M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z',
  recording:
    'M4 4h6v2H6v4H4z M14 4h6v6h-2V6h-4z M4 14h2v4h4v2H4z M18 14h2v6h-6v-2h4z',
  settings: `${gearOutline()} M12 8.8a3.2 3.2 0 1 0 0 6.4a3.2 3.2 0 1 0 0-6.4z`,
  otherFile:
    'M5 2.5h9l5 5v14H5z M7 4.5v15h10V9.5h-5v-5z M14 5.3v2.2h2.2z ' +
    'M8.5 12h7v1.7h-7z M8.5 15.3h7V17h-7z',
  chevron: 'M5 8.5l1.5-1.5L12 12.5 17.5 7 19 8.5l-7 7z',
  infoShown: 'M3 4h18v16H3z M5 11v7h14v-7z',
  infoHidden: 'M3 4h18v16H3z M5 6v12h14V6z',
  placesShown: 'M2.5 20L9 7l4 8 2-3.5L21.5 20z M16.5 2.5a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
  placesHidden:
    'M2.5 20L9 7l4 8 2-3.5L21.5 20z M5.7 18h5.5L9 11.5z M16.5 2.5a3 3 0 1 0 0 6a3 3 0 1 0 0-6z ' +
    'M16.5 4.2a1.3 1.3 0 1 1 0 2.6a1.3 1.3 0 1 1 0-2.6z',
  close: 'M6.4 5L12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z',
  pilot:
    'M12 3.5a8 8 0 0 0-8 8v5.5h4l1.5 3h5L16 17h4v-5.5a8 8 0 0 0-8-8z M6 10.5h12v3.5H6z',
  free:
    'M12 2l3.5 3.5H13V11h5.5V8.5L22 12l-3.5 3.5V13H13v5.5h2.5L12 22l-3.5-3.5H11V13H5.5v2.5L2 12 ' +
    'l3.5-3.5V11H11V5.5H8.5z',
} as const;

export type IconName = keyof typeof ICON_PATHS;

/** Creates an icon in the color of the text around it. */
export function createIcon(name: IconName): SVGSVGElement {
  const icon = document.createElementNS(SVG_NAMESPACE, 'svg');
  icon.setAttribute('class', 'icon');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NAMESPACE, 'path');
  path.setAttribute('fill-rule', 'evenodd');
  path.setAttribute('d', ICON_PATHS[name]);
  icon.append(path);
  return icon;
}

function gearOutline(): string {
  const toothAngle = (2 * Math.PI) / GEAR_TEETH;
  // Position within a tooth, as a share of its angle, and distance from the centre.
  const corners = [
    [-0.32, 7],
    [-0.19, 9.5],
    [0.19, 9.5],
    [0.32, 7],
  ] as const;
  const points = Array.from({ length: GEAR_TEETH }, (_, tooth) =>
    corners.map(([share, radius]) => {
      const angle = (tooth + share) * toothAngle;
      const x = 12 + radius * Math.sin(angle);
      const y = 12 - radius * Math.cos(angle);
      return `${x.toFixed(2)} ${y.toFixed(2)}`;
    }),
  ).flat();
  return `M${points.join('L')}z`;
}
