// The patterns of the wings, traced on the flat plan of each one from the renders of its maker, without the
// logos. A point is [u, c]: `u` from the middle (0) to the tip (1) of the flat span, `c` from the leading edge
// (0) to the trailing edge (1). Each half of a wing mirrors the other,
// unless it is `asymmetric`: `u` then goes from the left tip (-1) to the right tip (1).
//
// `top` and `below` list the zones of each side: the first one that holds a point gives it its color, and
// `rest` colors what is left. A zone is a part of the wing that a colorway paints.

import { DESIGNS as UNCLASSED_DESIGNS } from './brands/unclassed.mjs';
import { DESIGNS as SKYWALK_BGD_FLARE_DESIGNS } from './brands/skywalk-bgd-flare.mjs';
import { DESIGNS as CLOUD_MAC_777_DESIGNS } from './brands/cloud-mac-777.mjs';
import { DESIGNS as SKY_ALL_DESIGNS } from './brands/sky-all.mjs';
import { DESIGNS as AIRDESIGN_DUDEK_DESIGNS } from './brands/airdesign-dudek.mjs';
import { DESIGNS as SWING_UP_DESIGNS } from './brands/swing-up.mjs';
import { DESIGNS as OZONE_ADVANCE_DESIGNS } from './brands/ozone-advance.mjs';
import { DESIGNS as PHI_ALL_DESIGNS } from './brands/phi-all.mjs';
import { DESIGNS as NOVA_ALL_DESIGNS } from './brands/nova-all.mjs';
import { DESIGNS as NIVIUK_ALL_DESIGNS } from './brands/niviuk-all.mjs';
import { DESIGNS as GIN_ALL_DESIGNS } from './brands/gin-all.mjs';
import { DESIGNS as GAPS_DESIGNS } from './brands/gaps.mjs';
import { DESIGNS as BGD_DESIGNS } from './brands/bgd.mjs';
import { DESIGNS as SKYWALK_DESIGNS } from './brands/skywalk.mjs';
import { DESIGNS as NOVA_DESIGNS } from './brands/nova.mjs';
import { PARAKITE_ROWS, THREE_ROWS, TWO_ROWS } from './rows.mjs';

/** Points read on a flat plan of 1500 by 500, the middle of the wing at 750, one half on its left. */
const plan = (points) => points.map(([x, y]) => [(750 - x) / 750, y / 500]);
const zone = (name, ...outlines) => ({ name, outlines });

/** Sola: three darker blocks on each half, behind the leading edge. */
const sola = {
  top: [
    zone(
      'wingPatches',
      [[0.51, -0.1], [0.625, -0.1], [0.625, 0.3], [0.566, 0.39], [0.51, 0.51]],
      [[0.737, -0.1], [0.838, -0.1], [0.838, 0.3], [0.788, 0.39], [0.737, 0.56]],
      [[0.927, -0.1], [1.1, -0.1], [1.1, 0.28], [0.965, 0.39], [0.927, 0.62]],
    ),
  ],
  topRest: 'wingUpper',
  below: [],
  belowRest: 'wingLower',
};

/** Bolero 8: a front color, then a dark stripe that widens towards the tips. */
const boleroSide = [
  zone('wingFront', [
    [-0.1, -0.1], [0.83, -0.1], [0.82, 0.06], [0.77, 0.18], [0.68, 0.22], [0.55, 0.26], [-0.1, 0.27],
  ]),
  zone('wingStripe', [
    [-0.1, -0.1], [0.93, -0.1], [0.93, 0.12], [0.88, 0.36], [0.76, 0.47], [0.65, 0.5], [0.55, 0.48],
    [0.48, 0.45], [0.47, 0.39], [0.4, 0.34], [0.2, 0.31], [-0.1, 0.29],
  ]),
];
const bolero = { top: boleroSide, topRest: 'wingRear', below: boleroSide, belowRest: 'wingRear' };

/** Alpha, Epsilon, Iota and Sigma share one design. */
const advance = {
  top: [
    zone('wingLeadingEdge', [[-0.1, -0.1], [0.75, -0.1], [0.72, 0.06], [0.4, 0.24], [0.2, 0.19], [-0.1, 0.17]]),
    zone('wingLeadingEdgeCenter', [[-0.1, 0.13], [0.2, 0.17], [0.42, 0.23], [0, 0.44], [-0.1, 0.46]]),
    zone('wingUpperTrailingInner', [[0.25, 1.1], [0.25, 1], [0.54, 0.83], [0.57, 1.1]]),
    zone('wingUpperTrailingOuter', [[0.54, 0.83], [0.86, 0.65], [1.1, 0.65], [1.1, 1.1], [0.57, 1.1]]),
  ],
  topRest: 'wingUpper',
  below: [
    zone('wingLeadingEdge', [[-0.1, -0.1], [0.72, -0.1], [0.72, 0.07], [-0.1, 0.07]]),
    zone('wingUpper', [[0.72, -0.1], [1.1, -0.1], [1.1, 0.06], [0.72, 0.07]]),
    zone('wingLowerTrailingInner', [[0.2, 1.1], [0.2, 1], [0.45, 0.83], [0.47, 1.1]]),
    zone('wingLowerTrailingOuter', [[0.45, 0.83], [0.68, 0.68], [1.1, 0.7], [1.1, 1.1], [0.47, 1.1]]),
  ],
  belowRest: 'wingLower',
  fin: { name: 'wingWinglet', span: 0.8, from: 0.22, to: 1.08, height: 0.42 },
};

const omegaLeadingEdge = [
  zone('wingLeadingEdge', [[-0.1, -0.1], [0.36, -0.1], [0.44, 0.23], [0.2, 0.35], [-0.1, 0.47]]),
  zone('wingLeadingEdgeOuter', [[0.35, -0.1], [0.65, -0.1], [0.6, 0.12], [0.44, 0.23]]),
];
const omegaTrailing = (side) => [
  zone(`wing${side}TrailingOuter`, [
    [0.95, 1.1], [0.94, 0.98], [0.83, 0.73], [0.75, 0.7], [0.65, 0.75], [0.71, 1.1],
  ]),
  zone(`wing${side}TrailingInner`, [[0.65, 0.75], [0.4, 0.84], [0.12, 0.95], [0.1, 1.1], [0.71, 1.1]]),
];
const omega = {
  top: [...omegaLeadingEdge, ...omegaTrailing('Upper')],
  topRest: 'wingUpper',
  below: [
    zone('wingLeadingEdge', [[-0.1, -0.1], [0.4, -0.1], [0.4, 0.07], [-0.1, 0.07]]),
    zone('wingLeadingEdgeOuter', [[0.4, -0.1], [0.65, -0.1], [0.65, 0.07], [0.4, 0.07]]),
    ...omegaTrailing('Lower'),
  ],
  belowRest: 'wingLower',
  fin: { name: 'wingWinglet', span: 0.83, from: 0.22, to: 1.02, height: 0.4 },
};

/**
 * Ozone: on each half, two curved bands from the leading edge, one towards the middle and one towards the
 * tip, each cut in an inner piece and an outer one. `a` and `c` are the inner pieces, `b` and `d` the outer.
 */
function ozone({ a, b, c, d, winglet }) {
  return {
    top: [zone('wingStripe', plan(a), plan(c)), zone('wingBand', plan(b), plan(d))],
    topRest: 'wingUpper',
    below: [],
    belowRest: 'wingLower',
    ...(winglet && { fin: { name: 'wingBand', span: winglet, from: 0.2, to: 0.86, height: 0.34 } }),
  };
}

const rush = ozone({
  a: [[376, -20], [400, -20], [400, 70], [395, 190], [370, 215], [258, 245], [258, 150], [373, 115], [376, 40]],
  b: [[248, 152], [247, 225], [225, 260], [150, 285], [90, 315], [40, 370], [30, 490], [25, 450], [33, 300], [48, 240], [110, 205]],
  c: [[415, -20], [458, -20], [462, 60], [462, 125], [520, 175], [527, 292], [440, 240], [412, 200], [410, 120]],
  d: [[543, 208], [600, 262], [720, 385], [745, 470], [715, 420], [600, 335], [543, 305]],
});

const delta = ozone({
  a: [[338, -20], [362, -20], [365, 60], [360, 200], [335, 228], [232, 258], [235, 165], [335, 130], [342, 100]],
  b: [[190, 185], [185, 265], [120, 290], [60, 345], [25, 440], [15, 500], [15, 430], [35, 320], [80, 250], [140, 200]],
  c: [[385, -20], [440, -20], [447, 110], [460, 150], [500, 185], [507, 295], [440, 250], [400, 190], [395, 100]],
  d: [[525, 215], [600, 275], [715, 380], [730, 420], [660, 395], [585, 345], [522, 305]],
  winglet: 0.715,
});

const photon = ozone({
  a: [[346, -20], [368, -20], [370, 100], [362, 195], [340, 220], [250, 240], [252, 150], [343, 123]],
  b: [[212, 170], [205, 245], [150, 275], [80, 310], [40, 370], [22, 500], [20, 420], [35, 290], [70, 250], [130, 205]],
  c: [[392, -20], [440, -20], [440, 125], [500, 180], [500, 285], [430, 235], [397, 180], [393, 90]],
  d: [[522, 210], [580, 250], [710, 375], [725, 450], [690, 400], [600, 340], [522, 302]],
  winglet: 0.69,
});

const zeno = ozone({
  a: [[322, -20], [345, -20], [345, 60], [337, 110], [335, 190], [312, 210], [260, 215], [218, 235], [220, 150], [330, 122], [327, 30]],
  b: [[208, 165], [205, 245], [140, 262], [70, 290], [40, 360], [18, 470], [15, 430], [22, 330], [42, 275], [70, 240], [130, 195]],
  c: [[358, -20], [392, -20], [405, 50], [405, 110], [425, 140], [478, 182], [476, 270], [420, 240], [385, 210], [368, 180], [368, 50]],
  d: [[497, 203], [560, 260], [645, 345], [700, 420], [720, 450], [640, 385], [560, 330], [505, 298]],
});

/** Peak 7: a dark stripe that turns towards the tip, and a colored tip in front of it. */
const peak = {
  top: [
    zone('wingUpperStripe', plan([
      [420, 32], [525, 32], [420, 290], [300, 282], [180, 282], [110, 310], [68, 370], [68, 345],
      [95, 285], [160, 250], [330, 245],
    ])),
    zone('wingUpperTip', [
      [1.1, -0.1], [0.56, -0.1], [0.57, 0.02], [0.65, 0.41], [0.81, 0.47], [0.87, 0.53], [0.91, 0.62], [1.1, 0.62],
    ]),
  ],
  topRest: 'wingUpper',
  below: [
    zone('wingLowerTip', [[0.6, -0.1], [1.1, -0.1], [1.1, 0.1], [0.6, 0.07]]),
    zone('wingLowerMain', [
      [0.55, -0.1], [1.1, -0.1], [1.1, 0.3], [0.8, 0.35], [0.77, 0.75], [0.68, 0.75], [0.67, 0.3], [0.55, 0.2],
    ]),
  ],
  belowRest: 'wingLower',
  fin: { name: 'wingUpper', span: 0.88, from: 0.28, to: 0.92, height: 0.27 },
};

/** The same outlines read on the right half of a flat plan. */
const mirrored = (points) => plan(points.map(([x, y]) => [1500 - x, y]));

/** Vapor: a large white tip, and two white streaks that run from it towards the middle. */
const vaporZones = [
  zone(
    'wingPanels',
    mirrored([
      [1235, -20], [1478, -20], [1470, 220], [1400, 340], [1365, 470], [1360, 520], [965, 520], [975, 440],
      [1050, 340], [1190, 240], [1230, 180],
    ]),
    mirrored([
      [1130, -20], [1185, -20], [1175, 150], [1150, 175], [1000, 280], [995, 210], [1055, 160], [1115, 100],
    ]),
    mirrored([[985, 215], [975, 300], [790, 460], [755, 500], [770, 440], [820, 370]]),
  ),
];
const vapor = { top: vaporZones, topRest: 'wingUpper', below: vaporZones, belowRest: 'wingLower' };

/** Rowdy: dark leading and trailing edges, and a white wedge that opens towards each tip. */
const rowdy = {
  top: [
    zone(
      'wingEdges',
      [[-0.1, -0.1], [1.1, -0.1], [1.1, 0.17], [0.8, 0.14], [-0.1, 0.14]],
      [[-0.1, 0.81], [1.1, 0.81], [1.1, 1.1], [-0.1, 1.1]],
    ),
    zone('wingPanels', [[0.39, 0.41], [0.81, 0.17], [1.1, 0.16], [1.1, 0.83], [0.81, 0.81]]),
  ],
  topRest: 'wingUpper',
  below: [zone('wingLowerEdge', [[-0.1, 0.8], [1.1, 0.8], [1.1, 1.1], [-0.1, 1.1]])],
  belowRest: 'wingLower',
};

/** Moustache 2: a curled moustache from the middle, and a colored band with a dark stripe at each tip. */
const moustacheZones = [
  zone(
    'wingMoustache',
    plan([
      [388, 212], [370, 170], [345, 140], [312, 133], [280, 150], [260, 185], [255, 240], [275, 300],
      [310, 330], [380, 357], [470, 372], [560, 372], [650, 362], [750, 325], [790, 305], [790, 150],
      [750, 148], [700, 160], [640, 190], [560, 240], [470, 268], [380, 280], [320, 262], [295, 235],
      [288, 205], [300, 180], [322, 162], [345, 160], [365, 175],
    ]),
  ),
  zone(
    'wingTipStripe',
    plan([[200, -20], [230, -20], [228, 90], [170, 120], [135, 190], [135, 140], [200, 80]]),
    plan([[35, 350], [75, 255], [80, 290], [40, 400], [25, 480]]),
  ),
  zone('wingTipBand', plan([[85, -20], [200, -20], [200, 80], [140, 180], [125, 520], [25, 520], [35, 350], [80, 260]])),
];
const moustache = { top: moustacheZones, topRest: 'wingUpper', below: moustacheZones, belowRest: 'wingLower' };

/**
 * Niviuk: a light stripe that leaves the trailing edge near the tip and widens towards the middle, a colored
 * leading edge near the tip, and a swoosh of the main color below.
 */
function niviuk({ patch, stripe, winglet }) {
  const below = zone('wingUpper', [[0.6, -0.1], [0.74, -0.1], [0.72, 0.4], [0.92, 1.1], [0.8, 1.1], [0.62, 0.45]]);
  return {
    top: [zone('wingStripe', ...stripe), zone(patch.name, patch.outline)],
    topRest: 'wingUpper',
    below: [zone(patch.name, [[0.74, -0.1], [1.1, -0.1], [1.1, 0.25], [0.73, 0.2]]), below],
    belowRest: 'wingLower',
    ...(winglet && { fin: winglet }),
  };
}

const koyot = niviuk({
  patch: {
    name: 'wingPatch',
    outline: [[0.42, -0.1], [1.1, -0.1], [1.1, 0.55], [0.9, 0.55], [0.66, 0.42], [0.5, 0.2]],
  },
  // Two white blocks behind the leading edge, the outer one running on into the stripe.
  stripe: [
    [[0.04, 0.28], [0.18, 0.2], [0.2, 0.38], [0.05, 0.44]],
    [
      [0.22, 0.18], [0.36, 0.13], [0.46, 0.14], [0.52, 0.24], [0.68, 0.44], [0.9, 0.58], [1.1, 0.6],
      [1.1, 0.68], [0.88, 0.67], [0.64, 0.54], [0.46, 0.38], [0.24, 0.4],
    ],
  ],
  winglet: { name: 'wingPatch', span: 0.74, from: 0.4, to: 0.78, height: 0.14 },
});

const ikuma = niviuk({
  patch: {
    name: 'wingTips',
    outline: [[0.5, -0.1], [1.1, -0.1], [1.1, 0.42], [0.86, 0.5], [0.66, 0.4], [0.52, 0.2]],
  },
  stripe: [
    [
      [0.08, 0.2], [0.3, 0.12], [0.46, 0.1], [0.54, 0.24], [0.7, 0.46], [0.9, 0.64], [1.1, 0.72],
      [1.1, 0.8], [0.88, 0.75], [0.66, 0.6], [0.48, 0.38], [0.36, 0.3], [0.1, 0.32],
    ],
  ],
});

/**
 * Gin: a light band along the leading edge, and behind it a dark one that comes to a point towards the trailing
 * edge and runs on to the leading edge near each tip. `corner` is that point.
 */
function gin(corner) {
  const [u, c] = corner;
  return {
    top: [
      zone('wingLeadingEdge', [[-0.1, -0.1], [0.68, -0.1], [0.6, 0.08], [0.45, 0.17], [-0.1, 0.17]]),
      zone('wingBand', [
        [-0.1, -0.1], [0.9, -0.1], [0.87, 0.05], [0.75, 0.22], [0.62, 0.36], corner, [u - 0.06, c - 0.11],
        [u - 0.2, 0.33], [-0.1, 0.32],
      ]),
    ],
    topRest: 'wingUpper',
    below: [zone('wingLowerSwoosh', [[0.56, -0.1], [0.9, -0.1], [0.84, 0.3], [0.74, 0.46], [0.66, 0.4], [0.58, 0.2]])],
    belowRest: 'wingLower',
  };
}
const bonanza = gin([0.46, 0.53]);
const leopard = gin([0.47, 0.62]);

/** Enzo 3: a light leading edge, and a darker rear with a point in the middle and a hook on each half. */
const enzoRear = zone('wingUpper', [
  [-0.1, 0.77], [0, 0.77], [0.09, 0.48], [0.2, 0.39], [0.42, 0.43], [0.53, 0.36], [0.59, 0.2], [0.57, 0.4],
  [0.63, 0.5], [0.75, 0.53], [0.9, 0.55], [1.1, 0.62], [1.1, 1.1], [-0.1, 1.1],
]);
const enzo = { top: [enzoRear], topRest: 'wingLeadingEdge', below: [], belowRest: 'wingLower' };

const boomerang = gin([0.47, 0.6]);

const icepeak = niviuk({
  patch: {
    name: 'wingTips',
    outline: [[0.62, -0.1], [1.1, -0.1], [1.1, 0.5], [0.9, 0.52], [0.72, 0.4], [0.63, 0.18]],
  },
  stripe: [
    [
      [0.36, 0.1], [0.55, 0.12], [0.56, 0.24], [0.66, 0.42], [0.9, 0.62], [1.1, 0.72], [1.1, 0.78], [0.88, 0.69],
      [0.62, 0.5], [0.5, 0.34], [0.36, 0.3],
    ],
  ],
});

/** Sonic RS: a dark leading edge that goes round the tips, and on each half a long wedge that points inwards. */
const sonic = {
  top: [
    zone(
      'wingEdges',
      [[-0.1, -0.1], [1.1, -0.1], [1.1, 1.1], [0.975, 1.1], [0.965, 0.18], [0.9, 0.15], [-0.1, 0.15]],
      [[0.93, 0.22], [0.92, 0.86], [0.83, 0.7], [0.44, 0.8], [0.79, 0.5]],
    ),
  ],
  topRest: 'wingUpper',
  below: [zone('wingLowerEdge', [[-0.1, -0.1], [1.1, -0.1], [1.1, 0.07], [-0.1, 0.07]])],
  belowRest: 'wingLower',
};

export const DESIGNS = {
  'phi-sola': { ...sola, rows: THREE_ROWS },
  'phi-sola-gt': { ...sola, rows: THREE_ROWS },
  'niviuk-koyot-6': { ...koyot, rows: THREE_ROWS },
  'advance-alpha-dls': { ...advance, rows: THREE_ROWS },
  'gin-bolero-8': { ...bolero, rows: THREE_ROWS },
  'advance-epsilon-dls': { ...advance, rows: THREE_ROWS },
  'advance-iota-dls': { ...advance, rows: THREE_ROWS },
  'niviuk-ikuma-3': { ...ikuma, rows: THREE_ROWS },
  'ozone-rush-6': { ...rush, rows: THREE_ROWS },
  'ozone-delta-5': { ...delta, rows: TWO_ROWS },
  'ozone-photon': { ...photon, rows: TWO_ROWS },
  'advance-sigma-dls': { ...advance, rows: THREE_ROWS },
  'gin-bonanza-3': { ...bonanza, rows: TWO_ROWS },
  'ozone-zeno-2': { ...zeno, rows: TWO_ROWS },
  'advance-omega-uls': { ...omega, rows: TWO_ROWS },
  'niviuk-peak-7': { ...peak, rows: TWO_ROWS },
  'gin-leopard': { ...leopard, rows: TWO_ROWS },
  'ozone-enzo-3': { ...enzo, rows: TWO_ROWS },
  'gin-boomerang-12': { ...boomerang, rows: TWO_ROWS },
  'niviuk-icepeak-x-one': { ...icepeak, rows: TWO_ROWS },
  'ozone-vapor': { ...vapor, rows: PARAKITE_ROWS },
  'phi-rowdy': { ...rowdy, rows: PARAKITE_ROWS },
  'flare-moustache-2': { ...moustache, rows: PARAKITE_ROWS },
  'swing-sonic-rs': { ...sonic, rows: PARAKITE_ROWS },
  ...NOVA_DESIGNS,
  ...SKYWALK_DESIGNS,
  ...BGD_DESIGNS,
  ...GAPS_DESIGNS,
  ...GIN_ALL_DESIGNS,
  ...NIVIUK_ALL_DESIGNS,
  ...NOVA_ALL_DESIGNS,
  ...PHI_ALL_DESIGNS,
  ...OZONE_ADVANCE_DESIGNS,
  ...SWING_UP_DESIGNS,
  ...AIRDESIGN_DUDEK_DESIGNS,
  ...SKY_ALL_DESIGNS,
  ...CLOUD_MAC_777_DESIGNS,
  ...SKYWALK_BGD_FLARE_DESIGNS,
  ...UNCLASSED_DESIGNS,
};
