const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const GEAR_TEETH = 8;

/** Outlines on a 24 x 24 grid. Drawn here because phones turn some symbols into emojis. */
const ICON_PATHS = {
  restart: 'M5 5h2.5v14H5z M20 5v14L9 12z',
  // A cup and its steam, for the donations.
  coffee:
    'M4 9h13v1h1a3.5 3.5 0 0 1 0 7h-1.400A6 6 0 0 1 11 21h-1a6 6 0 0 1-6-6z M17 12v3h1a1.500 1.500 0 0 0 0-3z ' +
    'M7 2h2v5H7z M11.500 2h2v5h-2z',
  play: 'M7 4.5v15l12.5-7.5z',
  record:
    'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 5a7 7 0 1 1 0 14a7 7 0 1 1 0-14z ' +
    'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z',
  stop: 'M6 6h12v12H6z',
  film:
    'M3 4h18v16H3z M5 6v2h2V6z M5 11v2h2v-2z M5 16v2h2v-2z M17 6v2h2V6z M17 11v2h2v-2z M17 16v2h2v-2z ' +
    'M9 6v5h6V6z M9 13v5h6v-5z',
  pause: 'M6.5 5h4v14h-4z M13.5 5h4v14h-4z',
  fullscreen:
    'M4 4h6v2H6v4H4z M14 4h6v6h-2V6h-4z M4 14h2v4h4v2H4z M18 14h2v6h-6v-2h4z',
  settings: `${gearOutline()} M12 8.8a3.2 3.2 0 1 0 0 6.4a3.2 3.2 0 1 0 0-6.4z`,
  recenter:
    'M11 2h2v3.1a7 7 0 0 1 5.9 5.9H22v2h-3.1a7 7 0 0 1-5.9 5.9V22h-2v-3.1A7 7 0 0 1 5.1 13H2v-2h3.1' +
    'A7 7 0 0 1 11 5.100z M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10z M12 9.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0-5z',
  otherFile: 'M2.5 5h7l2 2.5h10V19h-19z M4.5 9.5V17h15V9.5z',
  install: 'M11 3h2v9.200l3.300-3.300 1.400 1.400L12 16l-5.700-5.700 1.400-1.400 3.300 3.300z M4 18h16v2H4z',
  share: 'M12 2l4.500 4.500-1.400 1.400L13 5.800V15h-2V5.800L8.900 7.900 7.500 6.500z M5 10h4v2H7v8h10v-8h-2v-2h4v12H5z',
  // Sharing a flight. `share` is the symbol of Safari, which the installation on an iPhone points to.
  shareLink:
    'M18 2a3 3 0 1 0 0 6a3 3 0 1 0 0-6z M6 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z M18 16a3 3 0 1 0 0 6a3 3 0 1 0 0-6z ' +
    'M8.95 11.44L16.06 7.29A3 3 0 0 1 15.05 5.56L7.94 9.71A3 3 0 0 1 8.95 11.44z ' +
    'M8.95 12.56L16.06 16.71A3 3 0 0 0 15.05 18.44L7.94 14.29A3 3 0 0 0 8.95 12.56z',
  arrowDown: 'M11 4h2v12.200l4.600-4.600L19 13l-7 7-7-7 1.400-1.400 4.600 4.600z',
  search:
    'M10.5 3a7.500 7.500 0 1 0 0 15a7.500 7.500 0 1 0 0-15z M10.5 5.500a5 5 0 1 1 0 10a5 5 0 1 1 0-10z ' +
    'M14.600 16.400l1.800-1.800 5 5-1.800 1.800z',
  chevron: 'M5 8.5l1.5-1.5L12 12.5 17.5 7 19 8.5l-7 7z',
  info: 'M3 4h18v16H3z M5 11v7h14v-7z',
  places: 'M2.5 20L9 7l4 8 2-3.5L21.5 20z M16.5 2.5a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
  clouds: 'M7 19a5 5 0 0 1-.8-9.94A6 6 0 0 1 17.9 10.5 4.25 4.25 0 0 1 17.5 19z',
  reset:
    'M12 4.500a8 8 0 1 1-7.750 6h2.100a6 6 0 1 0 5.650-4v3L6.500 5.500 12 1.500z',
  check: 'M9.5 15.6L4.9 11 3 12.9l6.5 6.5L21 7.9 19.1 6z',
  warning: 'M12 3L22.5 21h-21z M11 9.5v5.5h2V9.5z M11 16.5v2h2v-2z',
  close: 'M6.4 5L12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z',
  about:
    'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z M12 4a8 8 0 1 1 0 16a8 8 0 1 1 0-16z ' +
    'M10.8 10.5h2.4V17h-2.4z M12 6.6a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0-3z',
  angle:
    'M5 10h2V8a5 5 0 0 1 10 0v2h2v11H5z M9 10h6V8a3 3 0 0 0-6 0z ' +
    'M12 13.500a2 2 0 1 0 0 4a2 2 0 1 0 0-4z',
  track:
    'M7 20h8.5a4.5 4.5 0 0 0 0-9h-7a2.5 2.5 0 0 1 0-5H17V4H8.5a4.5 4.5 0 0 0 0 9h7a2.5 2.5 0 0 1 0 5H7z ' +
    'M4.5 16.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z M19.5 2.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z',
  camera:
    'M4 6h9a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z M16.5 10.5L22 7v10l-5.5-3.5z',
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
