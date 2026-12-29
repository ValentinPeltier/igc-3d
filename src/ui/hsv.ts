/** Color as hue (0 to 360), saturation and brightness (0 to 1): the axes of a color map. */
export interface Hsv {
  hue: number;
  saturation: number;
  brightness: number;
}

/** Converts a color to #rrggbb. */
export function toHex({ hue, saturation, brightness }: Hsv): string {
  const component = (shift: number) => {
    const sector = (shift + hue / 60) % 6;
    const light = brightness * (1 - saturation * Math.max(0, Math.min(sector, 4 - sector, 1)));
    return Math.round(light * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${component(5)}${component(3)}${component(1)}`;
}

/** Converts a #rrggbb color. The hue of a grey is 0. */
export function fromHex(hex: string): Hsv {
  const [r, g, b] = [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255) as [
    number,
    number,
    number,
  ];
  const brightness = Math.max(r, g, b);
  const range = brightness - Math.min(r, g, b);
  return {
    hue: range === 0 ? 0 : findHue(r, g, b, brightness, range),
    saturation: brightness === 0 ? 0 : range / brightness,
    brightness,
  };
}

function findHue(r: number, g: number, b: number, max: number, range: number): number {
  if (max === r) {
    return (60 * ((g - b) / range) + 360) % 360;
  }
  return max === g ? 60 * ((b - r) / range + 2) : 60 * ((r - g) / range + 4);
}

/** Reads a color typed by the user, with or without #, or returns null. */
export function readHex(text: string): string | null {
  const digits = /^#?([0-9a-f]{6})$/i.exec(text.trim())?.[1];
  return digits ? `#${digits.toLowerCase()}` : null;
}
