// Figures published by the makers, for a middle size of each wing: flat span, projected span and largest
// chord in metres, and number of cells. Read on their websites on 2026-12-30 and 31. `lines` is the published line
// length; without it, the lines are as long for their span as those of the makers who publish it.
import { SPECS as UNCLASSED_SPECS } from './brands/unclassed.mjs';
import { SPECS as SKYWALK_BGD_FLARE_SPECS } from './brands/skywalk-bgd-flare.mjs';
import { SPECS as CLOUD_MAC_777_SPECS } from './brands/cloud-mac-777.mjs';
import { SPECS as SKY_ALL_SPECS } from './brands/sky-all.mjs';
import { SPECS as AIRDESIGN_DUDEK_SPECS } from './brands/airdesign-dudek.mjs';
import { SPECS as SWING_UP_SPECS } from './brands/swing-up.mjs';
import { SPECS as OZONE_ADVANCE_SPECS } from './brands/ozone-advance.mjs';
import { SPECS as PHI_ALL_SPECS } from './brands/phi-all.mjs';
import { SPECS as NOVA_ALL_SPECS } from './brands/nova-all.mjs';
import { SPECS as NIVIUK_ALL_SPECS } from './brands/niviuk-all.mjs';
import { SPECS as GIN_ALL_SPECS } from './brands/gin-all.mjs';
import { SPECS as GAPS_SPECS } from './brands/gaps.mjs';
import { SPECS as BGD_SPECS } from './brands/bgd.mjs';
import { SPECS as SKYWALK_SPECS } from './brands/skywalk.mjs';
import { SPECS as NOVA_SPECS } from './brands/nova.mjs';

export const SPECS = {
  'phi-sola': { span: 11.08, projectedSpan: 8.85, chord: 2.93, cells: 36, lines: 6.77 },
  // The GT is the Sola in a standard fabric weight: same shape.
  'phi-sola-gt': { span: 11.08, projectedSpan: 8.85, chord: 2.93, cells: 36, lines: 6.77 },
  'niviuk-koyot-6': { span: 11.05, projectedSpan: 9.12, chord: 2.89, cells: 38 },
  'advance-alpha-dls': { span: 11.23, projectedSpan: 8.93, chord: 2.83, cells: 38 },
  'gin-bolero-8': { span: 11.23, projectedSpan: 8.89, chord: 2.89, cells: 36 },
  'advance-epsilon-dls': { span: 11.5, projectedSpan: 8.91, chord: 2.81, cells: 47 },
  'advance-iota-dls': { span: 11.88, projectedSpan: 9.42, chord: 2.63, cells: 59 },
  'niviuk-ikuma-3': { span: 11.65, projectedSpan: 9.45, chord: 2.51, cells: 62 },
  'ozone-rush-6': { span: 12.03, projectedSpan: 9.49, chord: 2.66, cells: 62 },
  'ozone-delta-5': { span: 12.16, projectedSpan: 9.73, chord: 2.53, cells: 65 },
  'ozone-photon': { span: 12.0, projectedSpan: 9.4, chord: 2.34, cells: 71 },
  'advance-sigma-dls': { span: 11.98, projectedSpan: 9.5, chord: 2.47, cells: 65 },
  'gin-bonanza-3': { span: 12.04, projectedSpan: 9.69, chord: 2.32, cells: 65 },
  'ozone-zeno-2': { span: 12.5, projectedSpan: 9.8, chord: 2.26, cells: 78 },
  'advance-omega-uls': { span: 12.37, projectedSpan: 9.77, chord: 2.27, cells: 63 },
  'niviuk-peak-7': { span: 12.46, projectedSpan: 9.8, chord: 2.29, cells: 80 },
  'gin-leopard': { span: 12.65, projectedSpan: 10.25, chord: 2.21, cells: 86 },
  'ozone-enzo-3': { span: 13.4, projectedSpan: 10.5, chord: 2.22, cells: 101 },
  // Gin gives no chord: it is the one of an elliptic wing of this area and span.
  'gin-boomerang-12': { span: 13.27, projectedSpan: 10.64, chord: 2.2, cells: 105 },
  'niviuk-icepeak-x-one': { span: 13.56, projectedSpan: 11, chord: 2.12, cells: 115 },
  'ozone-vapor': { span: 9.9, projectedSpan: 7.93, chord: 2.2, cells: 55 },
  'phi-rowdy': { span: 9.43, projectedSpan: 7.4, chord: 2.49, cells: 40, lines: 5.75 },
  'flare-moustache-2': { span: 10, projectedSpan: 7.95, chord: 2.16, cells: 52 },
  'swing-sonic-rs': { span: 10, projectedSpan: 7.9, chord: 2.1, cells: 52 },
  ...NOVA_SPECS,
  ...SKYWALK_SPECS,
  ...BGD_SPECS,
  ...GAPS_SPECS,
  ...GIN_ALL_SPECS,
  ...NIVIUK_ALL_SPECS,
  ...NOVA_ALL_SPECS,
  ...PHI_ALL_SPECS,
  ...OZONE_ADVANCE_SPECS,
  ...SWING_UP_SPECS,
  ...AIRDESIGN_DUDEK_SPECS,
  ...SKY_ALL_SPECS,
  ...CLOUD_MAC_777_SPECS,
  ...SKYWALK_BGD_FLARE_SPECS,
  ...UNCLASSED_SPECS,
};
