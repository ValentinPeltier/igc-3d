const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

type Shape = [tag: 'path' | 'rect' | 'circle', attributes: Record<string, string | number>];

/** Drawings of the same square of ground, 30 m wide: one unit is one metre. */
const SAMPLES: Record<'sharp' | 'blurry', Shape[]> = {
  sharp: [
    ['rect', { width: 30, height: 30, fill: '#64803f' }],
    ['path', { d: 'M0 19L30 13V30H0z', fill: '#87994f' }],
    ['path', { d: 'M3 0C7 9 1 19 6 30', fill: 'none', stroke: '#d3c096', 'stroke-width': 1.6 }],
    ['circle', { cx: 24.5, cy: 5.5, r: 3, fill: '#2f4a27' }],
    ['circle', { cx: 27.5, cy: 8.5, r: 2.2, fill: '#3a5730' }],
    // Its shadow, then the wing: a crescent of 10 m seen from above.
    ['path', { d: 'M12 20.5Q17 15.9 22 20.5Q17 18.9 12 20.5z', fill: '#3f5228' }],
    ['path', { d: 'M10 16Q15 10.6 20 16Q15 13.8 10 16z', fill: '#facc15' }],
  ],
  // Each square of 10 m has the average color of the ground it covers.
  blurry: (
    [
      ['#748a49', '#64803f', '#4b6735'],
      ['#7d8e4b', '#8b9140', '#738a44'],
      ['#949d59', '#82954c', '#87994f'],
    ] as const
  ).flatMap((colors, row) =>
    colors.map((fill, column): Shape => [
      'rect',
      { x: column * 10, y: row * 10, width: 10, height: 10, fill },
    ]),
  ),
};

/** Draws what a photo shows of a square of ground, with a paraglider above it. */
export function createGroundSample(detail: keyof typeof SAMPLES): SVGSVGElement {
  const sample = document.createElementNS(SVG_NAMESPACE, 'svg');
  sample.setAttribute('class', 'ground-sample');
  sample.setAttribute('viewBox', '0 0 30 30');
  sample.setAttribute('aria-hidden', 'true');
  if (detail === 'blurry') {
    // Otherwise, thin lines can show between the squares.
    sample.setAttribute('shape-rendering', 'crispEdges');
  }
  for (const [tag, attributes] of SAMPLES[detail]) {
    const shape = document.createElementNS(SVG_NAMESPACE, tag);
    for (const [name, value] of Object.entries(attributes)) {
      shape.setAttribute(name, String(value));
    }
    sample.append(shape);
  }
  return sample;
}
