import type { GearModel } from './colorways';

/** A harness, seated or with a pod that hides the legs. */
export interface HarnessModel extends GearModel {
  kind: 'pod' | 'seated';
  /** False for a harness flown without accelerator: neither its file nor the risers draw one. */
  hasSpeedBar?: boolean;
}

/**
 * Harnesses with a 3D model, in `models/harnesses/<id>.gltf` and `<id>-far.gltf`. The first colorway is the one
 * of the file.
 */
export const HARNESSES: readonly HarnessModel[] = [
  {
    id: 'supair-delight-5',
    kind: 'pod',
    name: 'Supair Delight 5',
    colorways: [
      {
        id: 'standard',
        name: 'Standard',
        colors: { harnessShell: '#17191c', harnessFairing: '#1f5a73', harnessPanel: '#eef1f2', harnessStripe: '#55c4b5' },
      },
    ],
  },
  {
    id: 'advance-lightness-4',
    kind: 'pod',
    name: 'Advance Lightness 4',
    colorways: [{ id: 'standard', name: 'Standard', colors: { harnessShell: '#1a1c1f', harnessAccent: '#86b8a6' } }],
  },
  {
    id: 'gin-genie-lite-3',
    kind: 'pod',
    name: 'Gin Genie Lite 3',
    colorways: [
      {
        id: 'standard',
        name: 'Standard',
        colors: { harnessShell: '#3b3e43', harnessNose: '#1b1c20', harnessLining: '#c0252d' },
      },
    ],
  },
  {
    id: 'neo-string-3',
    kind: 'seated',
    name: 'Neo String 3.0',
    hasSpeedBar: false,
    colorways: [{ id: 'standard', name: 'Standard', colors: { harnessShell: '#e6e8ec', harnessTrim: '#a7abb2' } }],
  },
  {
    id: 'supair-access-3',
    kind: 'seated',
    name: 'Supair Access 3',
    colorways: [
      { id: 'petrol', name: 'Petrol', colors: { harnessShell: '#11606b', harnessStripe: '#c2a26c', harnessProtector: '#17191c' } },
      { id: 'black', name: 'Black', colors: { harnessShell: '#1e2023', harnessStripe: '#5d626a', harnessProtector: '#0f1012' } },
      { id: 'sand', name: 'Sand', colors: { harnessShell: '#bda274', harnessStripe: '#3a3d41', harnessProtector: '#17191c' } },
    ],
  },
  {
    id: 'advance-success-5',
    kind: 'seated',
    name: 'Advance Success 5',
    colorways: [
      { id: 'coral-blue', name: 'Coral Blue', colors: { harnessShell: '#5898aa', harnessSeat: '#1b1d20', harnessProtector: '#55585d' } },
      { id: 'sahara-brown', name: 'Sahara Brown', colors: { harnessShell: '#a08168', harnessSeat: '#1b1d20', harnessProtector: '#55585d' } },
    ],
  },
  {
    id: 'gin-verso-4',
    kind: 'seated',
    name: 'Gin Verso 4',
    colorways: [{ id: 'standard', name: 'Standard', colors: { harnessShell: '#3c3f43', harnessLining: '#a9351f' } }],
  },
  {
    id: 'supair-altirando-lite-2',
    kind: 'seated',
    name: 'Supair Altirando Lite 2',
    colorways: [
      { id: 'petrol', name: 'Petrol', colors: { harnessShell: '#0d484d', harnessAccent: '#2a9d8c', harnessFlap: '#13595d' } },
      { id: 'gold', name: 'Gold', colors: { harnessShell: '#3b3d40', harnessAccent: '#e7b416', harnessFlap: '#d9a612' } },
    ],
  },
];
