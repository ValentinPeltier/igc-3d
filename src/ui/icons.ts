const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const GEAR_TEETH = 8;

/** Outlines on a 24 x 24 grid. Drawn here because phones turn some symbols into emojis. */
const ICON_PATHS = {
  restart: 'M5 5h2.5v14H5z M20 5v14L9 12z',
  play: 'M7 4.5v15l12.5-7.5z',
  pause: 'M6.5 5h4v14h-4z M13.5 5h4v14h-4z',
  camera:
    'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 5a7 7 0 1 1 0 14a7 7 0 1 1 0-14z ' +
    'M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z',
  recording:
    'M4 4h6v2H6v4H4z M14 4h6v6h-2V6h-4z M4 14h2v4h4v2H4z M18 14h2v6h-6v-2h4z',
  settings: `${gearOutline()} M12 8.8a3.2 3.2 0 1 0 0 6.4a3.2 3.2 0 1 0 0-6.4z`,
  otherFile: 'M11 4.5h2V11h6.5v2H13v6.5h-2V13H4.5v-2H11z',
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
