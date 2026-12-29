const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const GEAR_TEETH = 8;

/** Outlines on a 24 x 24 grid. Drawn here because phones turn some symbols into emojis. */
const ICON_PATHS = {
  restart: 'M5 5h2.5v14H5z M20 5v14L9 12z',
  play: 'M7 4.5v15l12.5-7.5z',
  pause: 'M6.5 5h4v14h-4z M13.5 5h4v14h-4z',
  recording:
    'M4 4h6v2H6v4H4z M14 4h6v6h-2V6h-4z M4 14h2v4h4v2H4z M18 14h2v6h-6v-2h4z',
  settings: `${gearOutline()} M12 8.8a3.2 3.2 0 1 0 0 6.4a3.2 3.2 0 1 0 0-6.4z`,
  otherFile:
    'M5 2.5h9l5 5v14H5z M7 4.5v15h10V9.5h-5v-5z M14 5.3v2.2h2.2z ' +
    'M8.5 12h7v1.7h-7z M8.5 15.3h7V17h-7z',
  chevron: 'M5 8.5l1.5-1.5L12 12.5 17.5 7 19 8.5l-7 7z',
  info: 'M3 4h18v16H3z M5 11v7h14v-7z',
  places: 'M2.5 20L9 7l4 8 2-3.5L21.5 20z M16.5 2.5a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
  close: 'M6.4 5L12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z',
  about:
    'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z M12 4a8 8 0 1 1 0 16a8 8 0 1 1 0-16z ' +
    'M10.8 10.5h2.4V17h-2.4z M12 6.6a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0-3z',
  view:
    'M12 5C6.5 5 2.8 9 1.5 12c1.3 3 5 7 10.5 7s9.2-4 10.5-7C21.2 9 17.5 5 12 5z ' +
    'M12 7a5 5 0 1 1 0 10a5 5 0 1 1 0-10z M12 9.3a2.7 2.7 0 1 0 0 5.4a2.7 2.7 0 1 0 0-5.4z',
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
