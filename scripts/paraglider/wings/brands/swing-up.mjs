// Patterns traced from the renders of the makers, without the logos, and published figures of a middle size.
// Same coordinates as designs.mjs.
import { PARAKITE_ROWS, THREE_ROWS, TWO_ROWS } from '../rows.mjs';

export const DESIGNS = {
  'swing-sphera-2-rs': {
    top: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.05], [-0.1, 0.05]]] },
      { name: 'wingAccent', outlines: [[[-0.1, 0.05], [1.1, 0.05], [1.1, 0.15], [-0.1, 0.15]]] },
      {
        name: 'wingUpper',
        outlines: [[[0.68, 0.36], [0.82, 0.4], [0.94, 0.62], [0.95, 0.92], [0.88, 0.92]]],
      },
      { name: 'wingPattern', outlines: [[[0.46, 0.12], [1.1, 0.12], [1.1, 1.1], [0.76, 1.1]]] },
      { name: 'wingTrailingEdge', outlines: [[[-0.1, 0.87], [1.1, 0.87], [1.1, 1.1], [-0.1, 1.1]]] },
    ],
    topRest: 'wingUpper',
    below: [{ name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.08], [-0.1, 0.08]]] }],
    belowRest: 'wingLower',
    rows: TWO_ROWS,
  },
  'swing-miura-2-rs': {
    top: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.09], [-0.1, 0.09]]] },
      { name: 'wingAccent', outlines: [[[-0.1, 0.09], [1.1, 0.09], [1.1, 0.19], [-0.1, 0.19]]] },
      {
        name: 'wingArrow',
        outlines: [
          [[-0.1, 0.3], [0.5, 0.3], [0.9, 0.33], [0.9, 0.44], [-0.1, 0.44]],
          [[0.24, 0.32], [0.65, 0.88], [0.56, 0.45], [0.88, 0.45], [0.92, 0.32]],
        ],
      },
    ],
    topRest: 'wingUpper',
    below: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] },
      {
        name: 'wingUnderArrow',
        outlines: [[[0.24, 0.32], [0.65, 0.88], [0.56, 0.45], [0.88, 0.45], [0.92, 0.32]]],
      },
    ],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'swing-miura-2-rs-d-lite': {
    top: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.09], [-0.1, 0.09]]] },
      { name: 'wingAccent', outlines: [[[-0.1, 0.09], [1.1, 0.09], [1.1, 0.19], [-0.1, 0.19]]] },
      {
        name: 'wingArrow',
        outlines: [
          [[-0.1, 0.3], [0.5, 0.3], [0.9, 0.33], [0.9, 0.44], [-0.1, 0.44]],
          [[0.24, 0.32], [0.65, 0.88], [0.56, 0.45], [0.88, 0.45], [0.92, 0.32]],
        ],
      },
    ],
    topRest: 'wingUpper',
    below: [{ name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'swing-nyra-rs': {
    top: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] },
      { name: 'wingAccent', outlines: [[[-0.1, 0.09], [1.1, 0.09], [1.1, 0.19], [-0.1, 0.19]]] },
      {
        name: 'wingArrow',
        outlines: [
          [[-0.1, 0.31], [0.5, 0.31], [0.9, 0.34], [0.9, 0.46], [-0.1, 0.46]],
          [[0.24, 0.32], [0.65, 0.88], [0.56, 0.45], [0.88, 0.45], [0.92, 0.32]],
        ],
      },
      { name: 'wingTrailingEdge', outlines: [[[-0.1, 0.86], [1.1, 0.86], [1.1, 1.1], [-0.1, 1.1]]] },
    ],
    topRest: 'wingUpper',
    below: [{ name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'swing-wave-rs-d-lite': {
    top: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.13], [-0.1, 0.13]]] },
      {
        name: 'wingLine',
        outlines: [
          [[0.92, 0.2], [0.97, 0.26], [0.51, 1.1], [0.42, 1.1]],
          [[0.91, 0.24], [0.96, 0.24], [0.95, 0.82], [0.9, 0.8]],
        ],
      },
    ],
    topRest: 'wingUpper',
    below: [{ name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.08], [-0.1, 0.08]]] }],
    belowRest: 'wingLower',
    rows: PARAKITE_ROWS,
  },
  'swing-stellar-rs': {
    top: [
      { name: 'wingTip', outlines: [[[0.95, -0.1], [1.1, -0.1], [1.1, 1.1], [0.95, 1.1]]] },
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.08], [-0.1, 0.08]]] },
      { name: 'wingAccent', outlines: [[[-0.1, 0.11], [1.1, 0.11], [1.1, 0.2], [-0.1, 0.2]]] },
      {
        name: 'wingArrow',
        outlines: [
          [[-0.1, 0.32], [0.5, 0.32], [0.9, 0.35], [0.9, 0.46], [-0.1, 0.46]],
          [[0.24, 0.32], [0.65, 0.88], [0.56, 0.45], [0.88, 0.45], [0.92, 0.32]],
        ],
      },
      { name: 'wingTrailingEdge', outlines: [[[-0.1, 0.87], [1.1, 0.87], [1.1, 1.1], [-0.1, 1.1]]] },
    ],
    topRest: 'wingUpper',
    below: [
      { name: 'wingTip', outlines: [[[0.95, -0.1], [1.1, -0.1], [1.1, 1.1], [0.95, 1.1]]] },
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] },
    ],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'swing-libra-rs': {
    top: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] },
      { name: 'wingAccent', outlines: [[[-0.1, 0.07], [1.1, 0.07], [1.1, 0.17], [-0.1, 0.17]]] },
      {
        name: 'wingArrow',
        outlines: [[[0.45, 0.3], [0.79, 0.86], [0.73, 0.46], [0.97, 0.46], [0.97, 0.32]]],
      },
      { name: 'wingTrailingEdge', outlines: [[[-0.1, 0.86], [1.1, 0.86], [1.1, 1.1], [-0.1, 1.1]]] },
    ],
    topRest: 'wingUpper',
    below: [{ name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    rows: TWO_ROWS,
  },
  'swing-verso-rs': {
    top: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.14], [-0.1, 0.14]]] },
      {
        name: 'wingArrow',
        outlines: [
          [[-0.1, 0.3], [0.9, 0.33], [0.9, 0.46], [-0.1, 0.44]],
          [[0.24, 0.32], [0.65, 0.88], [0.56, 0.45], [0.88, 0.45], [0.92, 0.32]],
        ],
      },
      { name: 'wingTrailingEdge', outlines: [[[-0.1, 0.88], [1.1, 0.88], [1.1, 1.1], [-0.1, 1.1]]] },
    ],
    topRest: 'wingUpper',
    below: [{ name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.08], [-0.1, 0.08]]] }],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'swing-mito-2-rs': {
    top: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.1], [-0.1, 0.1]]] },
      { name: 'wingAccent', outlines: [[[-0.1, 0.1], [1.1, 0.1], [1.1, 0.2], [-0.1, 0.2]]] },
      {
        name: 'wingArrow',
        outlines: [
          [[-0.1, 0.31], [0.9, 0.34], [0.9, 0.46], [-0.1, 0.44]],
          [[0.24, 0.32], [0.65, 0.88], [0.56, 0.45], [0.88, 0.45], [0.92, 0.32]],
        ],
      },
    ],
    topRest: 'wingUpper',
    below: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] },
      {
        name: 'wingUnderArrow',
        outlines: [[[0.24, 0.32], [0.65, 0.88], [0.56, 0.45], [0.88, 0.45], [0.92, 0.32]]],
      },
    ],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'swing-nyos-2-rs': {
    top: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.08], [-0.1, 0.08]]] },
      { name: 'wingAccent', outlines: [[[-0.1, 0.08], [1.1, 0.08], [1.1, 0.17], [-0.1, 0.17]]] },
      { name: 'wingArrow', outlines: [[[0.3, 0.28], [0.79, 0.92], [0.68, 0.45], [0.97, 0.48], [0.97, 0.3]]] },
      { name: 'wingTrailingEdge', outlines: [[[-0.1, 0.87], [1.1, 0.87], [1.1, 1.1], [-0.1, 1.1]]] },
    ],
    topRest: 'wingUpper',
    below: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] },
      {
        name: 'wingUnderArrow',
        outlines: [[[0.45, 0.3], [0.79, 0.86], [0.73, 0.46], [0.97, 0.46], [0.97, 0.32]]],
      },
    ],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'swing-serac-rs': {
    top: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] },
      { name: 'wingAccent', outlines: [[[-0.1, 0.07], [1.1, 0.07], [1.1, 0.17], [-0.1, 0.17]]] },
      {
        name: 'wingArrow',
        outlines: [
          [[-0.1, 0.3], [0.9, 0.33], [0.9, 0.45], [-0.1, 0.42]],
          [[0.24, 0.32], [0.65, 0.88], [0.56, 0.45], [0.88, 0.45], [0.92, 0.32]],
        ],
      },
      { name: 'wingTrailingEdge', outlines: [[[-0.1, 0.87], [1.1, 0.87], [1.1, 1.1], [-0.1, 1.1]]] },
    ],
    topRest: 'wingUpper',
    below: [{ name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'swing-sphera-rs': {
    top: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] },
      { name: 'wingAccent', outlines: [[[-0.1, 0.07], [1.1, 0.07], [1.1, 0.17], [-0.1, 0.17]]] },
      {
        name: 'wingArrow',
        outlines: [
          [[0.35, 0.28], [0.83, 0.88], [0.72, 0.45], [0.55, 0.3]],
          [[0.55, 0.3], [0.99, 0.45], [0.99, 0.34], [0.8, 0.26]],
        ],
      },
      { name: 'wingTrailingEdge', outlines: [[[-0.1, 0.86], [1.1, 0.86], [1.1, 1.1], [-0.1, 1.1]]] },
    ],
    topRest: 'wingUpper',
    below: [{ name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    rows: TWO_ROWS,
  },
  'swing-mito-3-rs': {
    top: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.05], [-0.1, 0.05]]] },
      { name: 'wingAccent', outlines: [[[-0.1, 0.05], [1.1, 0.05], [1.1, 0.15], [-0.1, 0.15]]] },
      { name: 'wingUpper', outlines: [[[0.74, 0.33], [0.95, 0.33], [0.95, 0.8], [0.9, 0.84]]] },
      { name: 'wingPattern', outlines: [[[0.46, 0.12], [1.1, 0.12], [1.1, 1.1], [0.76, 1.1]]] },
    ],
    topRest: 'wingUpper',
    below: [
      { name: 'wingLeadingEdge', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] },
      { name: 'wingUpper', outlines: [[[0.74, 0.33], [0.95, 0.33], [0.95, 0.8], [0.9, 0.84]]] },
      { name: 'wingPattern', outlines: [[[0.46, -0.1], [1.1, -0.1], [1.1, 1.1], [0.76, 1.1]]] },
    ],
    belowRest: 'wingUpper',
    rows: THREE_ROWS,
  },
  'up-torre': {
    top: [
      {
        name: 'wingDrop',
        outlines: [[[0.76, 0.56], [0.8, 0.6], [0.83, 0.72], [0.83, 0.82], [0.79, 0.76], [0.76, 0.66]]],
      },
      {
        name: 'wingSwoosh',
        outlines: [[[0.45, -0.1], [1.1, -0.1], [1.1, 0.17], [0.8, 0.16], [0.62, 0.11], [0.5, 0.05]]],
      },
      { name: 'wingFront', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.45], [-0.1, 0.45]]] },
      { name: 'wingStripe', outlines: [[[-0.1, 0.45], [1.1, 0.45], [1.1, 0.55], [-0.1, 0.55]]] },
    ],
    topRest: 'wingRear',
    below: [{ name: 'wingSwoosh', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    fin: { name: 'wingDrop', span: 0.8, from: 0.55, to: 0.82, height: 0.16 },
    rows: THREE_ROWS,
  },
  'up-makalu-5': {
    top: [
      {
        name: 'wingSwoosh',
        outlines: [[[0.45, -0.1], [1.1, -0.1], [1.1, 0.17], [0.8, 0.16], [0.62, 0.11], [0.5, 0.05]]],
      },
      { name: 'wingFront', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.45], [-0.1, 0.45]]] },
      { name: 'wingStripe', outlines: [[[-0.1, 0.45], [1.1, 0.45], [1.1, 0.57], [-0.1, 0.57]]] },
    ],
    topRest: 'wingRear',
    below: [{ name: 'wingSwoosh', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'up-lhotse-x': {
    top: [
      {
        name: 'wingSwoosh',
        outlines: [[[0.45, -0.1], [1.1, -0.1], [1.1, 0.17], [0.8, 0.16], [0.62, 0.11], [0.5, 0.05]]],
      },
      { name: 'wingFront', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.45], [-0.1, 0.45]]] },
      { name: 'wingStripe', outlines: [[[-0.1, 0.45], [1.1, 0.45], [1.1, 0.55], [-0.1, 0.55]]] },
    ],
    topRest: 'wingRear',
    below: [{ name: 'wingSwoosh', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'up-rimo-2': {
    top: [
      {
        name: 'wingSwoosh',
        outlines: [[[0.45, -0.1], [1.1, -0.1], [1.1, 0.17], [0.8, 0.16], [0.62, 0.11], [0.5, 0.05]]],
      },
      { name: 'wingFront', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.45], [-0.1, 0.45]]] },
      { name: 'wingStripe', outlines: [[[-0.1, 0.45], [1.1, 0.45], [1.1, 0.57], [-0.1, 0.57]]] },
    ],
    topRest: 'wingRear',
    below: [{ name: 'wingSwoosh', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'up-summit-x': {
    top: [
      {
        name: 'wingSwoosh',
        outlines: [[[0.45, -0.1], [1.1, -0.1], [1.1, 0.17], [0.8, 0.16], [0.62, 0.11], [0.5, 0.05]]],
      },
      { name: 'wingFront', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.46], [-0.1, 0.46]]] },
      { name: 'wingStripe', outlines: [[[-0.1, 0.46], [1.1, 0.46], [1.1, 0.52], [-0.1, 0.52]]] },
    ],
    topRest: 'wingRear',
    below: [{ name: 'wingSwoosh', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'up-trango-x': {
    top: [
      {
        name: 'wingSwoosh',
        outlines: [[[0.45, -0.1], [1.1, -0.1], [1.1, 0.17], [0.8, 0.16], [0.62, 0.11], [0.5, 0.05]]],
      },
      { name: 'wingFront', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.46], [-0.1, 0.46]]] },
      { name: 'wingStripe', outlines: [[[-0.1, 0.46], [1.1, 0.46], [1.1, 0.52], [-0.1, 0.52]]] },
    ],
    topRest: 'wingRear',
    below: [{ name: 'wingSwoosh', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'up-mana-2': {
    top: [
      {
        name: 'wingSwoosh',
        outlines: [[[0.45, -0.1], [1.1, -0.1], [1.1, 0.17], [0.8, 0.16], [0.62, 0.11], [0.5, 0.05]]],
      },
      { name: 'wingFront', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.45], [-0.1, 0.45]]] },
      { name: 'wingStripe', outlines: [[[-0.1, 0.45], [1.1, 0.45], [1.1, 0.57], [-0.1, 0.57]]] },
    ],
    topRest: 'wingRear',
    below: [{ name: 'wingSwoosh', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'up-cerro': {
    top: [
      {
        name: 'wingDrop',
        outlines: [[[0.76, 0.56], [0.8, 0.6], [0.83, 0.72], [0.83, 0.82], [0.79, 0.76], [0.76, 0.66]]],
      },
      {
        name: 'wingSwoosh',
        outlines: [[[0.45, -0.1], [1.1, -0.1], [1.1, 0.17], [0.8, 0.16], [0.62, 0.11], [0.5, 0.05]]],
      },
      { name: 'wingFront', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.46], [-0.1, 0.46]]] },
      { name: 'wingStripe', outlines: [[[-0.1, 0.46], [1.1, 0.46], [1.1, 0.52], [-0.1, 0.52]]] },
    ],
    topRest: 'wingRear',
    below: [{ name: 'wingSwoosh', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    fin: { name: 'wingDrop', span: 0.8, from: 0.55, to: 0.82, height: 0.16 },
    rows: THREE_ROWS,
  },
  'up-kailash': {
    top: [
      {
        name: 'wingSwoosh',
        outlines: [[[0.45, -0.1], [1.1, -0.1], [1.1, 0.17], [0.8, 0.16], [0.62, 0.11], [0.5, 0.05]]],
      },
      { name: 'wingFront', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.45], [-0.1, 0.45]]] },
      { name: 'wingStripe', outlines: [[[-0.1, 0.45], [1.1, 0.45], [1.1, 0.57], [-0.1, 0.57]]] },
    ],
    topRest: 'wingRear',
    below: [{ name: 'wingSwoosh', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'up-kangri-x': {
    top: [
      {
        name: 'wingSwoosh',
        outlines: [[[0.45, -0.1], [1.1, -0.1], [1.1, 0.17], [0.8, 0.16], [0.62, 0.11], [0.5, 0.05]]],
      },
      { name: 'wingFront', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.46], [-0.1, 0.46]]] },
      { name: 'wingStripe', outlines: [[[-0.1, 0.46], [1.1, 0.46], [1.1, 0.52], [-0.1, 0.52]]] },
    ],
    topRest: 'wingRear',
    below: [{ name: 'wingSwoosh', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'up-kibo-x': {
    top: [
      {
        name: 'wingSwoosh',
        outlines: [[[0.45, -0.1], [1.1, -0.1], [1.1, 0.17], [0.8, 0.16], [0.62, 0.11], [0.5, 0.05]]],
      },
      { name: 'wingFront', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.46], [-0.1, 0.46]]] },
      { name: 'wingStripe', outlines: [[[-0.1, 0.46], [1.1, 0.46], [1.1, 0.54], [-0.1, 0.54]]] },
    ],
    topRest: 'wingRear',
    below: [{ name: 'wingSwoosh', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
  'up-meru-2': {
    top: [
      {
        name: 'wingSwoosh',
        outlines: [[[0.45, -0.1], [1.1, -0.1], [1.1, 0.17], [0.8, 0.16], [0.62, 0.11], [0.5, 0.05]]],
      },
      { name: 'wingFront', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.46], [-0.1, 0.46]]] },
      { name: 'wingStripe', outlines: [[[-0.1, 0.46], [1.1, 0.46], [1.1, 0.52], [-0.1, 0.52]]] },
    ],
    topRest: 'wingRear',
    below: [{ name: 'wingSwoosh', outlines: [[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]]] }],
    belowRest: 'wingLower',
    rows: THREE_ROWS,
  },
};

export const SPECS = {
  'swing-sphera-2-rs': { span: 12.5, projectedSpan: 10.1, chord: 2.3, cells: 75 },
  'swing-miura-2-rs': { span: 11.5, projectedSpan: 9.4, chord: 2.88, cells: 48 },
  'swing-miura-2-rs-d-lite': { span: 11.5, projectedSpan: 9.4, chord: 2.88, cells: 48 },
  'swing-nyra-rs': { span: 11.8, projectedSpan: 9.5, chord: 2.8, cells: 51 },
  'swing-wave-rs-d-lite': { span: 8.4, projectedSpan: 6.9, chord: 1.9, cells: 52 },
  'swing-stellar-rs': { span: 12, projectedSpan: 9.7, chord: 2.6, cells: 57 },
  'swing-libra-rs': { span: 12.4, projectedSpan: 9.9, chord: 2.31, cells: 65 },
  'swing-verso-rs': { span: 10.5, projectedSpan: 8.3, chord: 2.73, cells: 34 },
  'swing-mito-2-rs': { span: 11.4, projectedSpan: 9, chord: 3, cells: 34 },
  'swing-nyos-2-rs': { span: 12, projectedSpan: 9.5, chord: 2.65, cells: 61 },
  'swing-serac-rs': { span: 11.4, projectedSpan: 9.3, chord: 2.75, cells: 42 },
  'swing-sphera-rs': { span: 12.4, projectedSpan: 10, chord: 2.31, cells: 75 },
  'swing-mito-3-rs': { span: 11.4, projectedSpan: 9, chord: 3, cells: 34 },
  'up-torre': { span: 12.7, projectedSpan: 10.3, chord: 2.5, cells: 67 },
  'up-makalu-5': { span: 11.6, projectedSpan: 9.1, chord: 2.78, cells: 46 },
  'up-lhotse-x': { span: 11.2, projectedSpan: 9.2, chord: 2.56, cells: 51 },
  'up-rimo-2': { span: 11.4, projectedSpan: 8.7, chord: 2.93, cells: 42 },
  'up-summit-x': { span: 11.65, projectedSpan: 9.55, chord: 2.52, cells: 55 },
  'up-trango-x': { span: 12.2, projectedSpan: 10, chord: 2.42, cells: 65 },
  'up-mana-2': { span: 11.1, projectedSpan: 8.6, chord: 2.9, cells: 33 },
  'up-cerro': { span: 11.9, projectedSpan: 9.5, chord: 2.47, cells: 63 },
  'up-kailash': { span: 9.6, projectedSpan: 7.4, chord: 2.51, cells: 33 },
  'up-kangri-x': { span: 11.7, projectedSpan: 9.6, chord: 2.51, cells: 55 },
  'up-kibo-x': { span: 11.7, projectedSpan: 9.6, chord: 2.64, cells: 51 },
  'up-meru-2': { span: 12.7, projectedSpan: 10.2, chord: 2.34, cells: 84 },
};
