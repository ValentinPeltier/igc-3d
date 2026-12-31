import type { GearModel } from './colorways';

/** A model of wing: its sail and lines are in `models/wings/<id>.gltf`, and `<id>-far.gltf` for far away. */
export interface WingModel extends GearModel {
  /** Kind of risers, according to the maker. */
  risers: '2-line' | '3-line' | 'parakite';
  /** EN certification class, CCC for competition, or parakite for the wings flown with the brakes, that have none. */
  category: 'A' | 'B' | 'C' | 'D' | 'CCC' | 'parakite';
}

/** Wings to choose from, with the standard colorways on the websites of their makers on 2026-12-30 and 31. */
export const WING_MODELS: readonly WingModel[] = [
  {
    id: 'phi-sola',
    name: 'Phi Sola',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'blue--orange',
        name: 'Blue / Orange',
        colors: { wingUpper: '#009ee0', wingPatches: '#ff6a00', wingLower: '#009ee0' },
      },
      {
        id: 'orange--blue',
        name: 'Orange / Blue',
        colors: { wingUpper: '#ff6a00', wingPatches: '#009ee0', wingLower: '#ff6a00' },
      },
      {
        id: 'lime--black',
        name: 'Lime / Black',
        colors: { wingUpper: '#c6e86b', wingPatches: '#000000', wingLower: '#c6e86b' },
      },
      {
        // The last two are sold on the Sola GT, which has the same pattern: the owner wants them here.
        id: 'dark-blue--black',
        name: 'Dark blue / Black',
        colors: { wingUpper: '#0f52ba', wingPatches: '#101820', wingLower: '#0f52ba' },
      },
      {
        id: 'orange--black',
        name: 'Orange / Black',
        colors: { wingUpper: '#ff6a00', wingPatches: '#101820', wingLower: '#ff6a00' },
      },
    ],
  },
  {
    id: 'advance-alpha-dls',
    name: 'Advance Alpha DLS',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'lime',
        name: 'lime',
        colors: { wingLeadingEdge: '#003b6a', wingLeadingEdgeCenter: '#ffffff', wingUpper: '#c1cc26', wingUpperTrailingOuter: '#003b6a', wingUpperTrailingInner: '#ffffff', wingLower: '#ffffff', wingLowerTrailingOuter: '#003b6a', wingLowerTrailingInner: '#c1cc26', wingWinglet: '#ffffff' },
      },
      {
        id: 'fire',
        name: 'fire',
        colors: { wingLeadingEdge: '#c1cc26', wingLeadingEdgeCenter: '#ffffff', wingUpper: '#f73f08', wingUpperTrailingOuter: '#c1cc26', wingUpperTrailingInner: '#ffffff', wingLower: '#ffffff', wingLowerTrailingOuter: '#c1cc26', wingLowerTrailingInner: '#f73f08', wingWinglet: '#ffffff' },
      },
      {
        id: 'petrol',
        name: 'petrol',
        colors: { wingLeadingEdge: '#f73f08', wingLeadingEdgeCenter: '#ffffff', wingUpper: '#003b6a', wingUpperTrailingOuter: '#f73f08', wingUpperTrailingInner: '#ffffff', wingLower: '#ffffff', wingLowerTrailingOuter: '#f73f08', wingLowerTrailingInner: '#003b6a', wingWinglet: '#ffffff' },
      },
      {
        id: 'spectra',
        name: 'spectra',
        colors: { wingLeadingEdge: '#d90064', wingLeadingEdgeCenter: '#ffffff', wingUpper: '#05a69e', wingUpperTrailingOuter: '#d90064', wingUpperTrailingInner: '#ffffff', wingLower: '#ffffff', wingLowerTrailingOuter: '#d90064', wingLowerTrailingInner: '#05a69e', wingWinglet: '#ffffff' },
      },
    ],
  },
  {
    id: 'gin-bolero-8',
    name: 'Gin Bolero 8',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'turquoise',
        name: 'Turquoise',
        colors: { wingFront: '#eef0f3', wingStripe: '#1d1f22', wingRear: '#36c5cc' },
      },
      {
        id: 'lime',
        name: 'Lime',
        colors: { wingFront: '#bccb34', wingStripe: '#1d1f22', wingRear: '#eef0f3' },
      },
      {
        id: 'green',
        name: 'Green',
        colors: { wingFront: '#2fae78', wingStripe: '#1d1f22', wingRear: '#eef0f3' },
      },
      {
        id: 'sangria',
        name: 'Sangria',
        colors: { wingFront: '#eef0f3', wingStripe: '#1d1f22', wingRear: '#e8115f' },
      },
    ],
  },
  {
    id: 'niviuk-koyot-6',
    name: 'Niviuk Koyot 6',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'guava',
        name: 'Guava',
        colors: { wingUpper: '#00a890', wingStripe: '#ffffff', wingPatch: '#ff1a6e', wingLower: '#ffffff' },
      },
      {
        id: 'kyanite',
        name: 'Kyanite',
        colors: { wingUpper: '#05607e', wingStripe: '#ffffff', wingPatch: '#ff0a6a', wingLower: '#ffffff' },
      },
      {
        id: 'pitaya',
        name: 'Pitaya',
        colors: { wingUpper: '#ff1870', wingStripe: '#ffffff', wingPatch: '#8ac400', wingLower: '#ffffff' },
      },
      {
        id: 'mispel',
        name: 'Mispel',
        colors: { wingUpper: '#e8a800', wingStripe: '#ffffff', wingPatch: '#e83c00', wingLower: '#ffffff' },
      },
      {
        id: 'blueberry',
        name: 'Blueberry',
        colors: { wingUpper: '#0a6078', wingStripe: '#ffffff', wingPatch: '#a478d8', wingLower: '#ffffff' },
      },
    ],
  },
  {
    id: 'nova-aonic-2',
    name: 'Nova Aonic 2',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'blue-lime',
        name: 'Blue-Lime',
        colors: {
          wingEdges: '#003b6c',
          wingUpper: '#c0df16',
          wingBand: '#ffffff',
          wingLower: '#c0df16',
          wingLowerBand: '#ffffff',
        },
      },
      {
        id: 'gold-blue',
        name: 'Gold-Blue',
        colors: {
          wingEdges: '#dda600',
          wingUpper: '#0033cc',
          wingBand: '#ffffff',
          wingLower: '#0033cc',
          wingLowerBand: '#dda600',
        },
      },
      {
        id: 'red-gold',
        name: 'Red-Gold',
        colors: {
          wingEdges: '#ef3340',
          wingUpper: '#dda600',
          wingBand: '#ffffff',
          wingLower: '#dda600',
          wingLowerBand: '#ef3340',
        },
      },
    ],
  },
  {
    id: 'skywalk-mescal-7',
    name: 'Skywalk Mescal 7',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'deep-scarlet',
        name: 'Deep Scarlet',
        colors: {
          wingUpper: '#7b1535',
          wingPatch: '#fbfbfb',
          wingStripe: '#fb0a1c',
          wingTrailing: '#7b1535',
          wingLower: '#e8e8e8',
        },
      },
      {
        id: 'lime-soda',
        name: 'Lime Soda',
        colors: {
          wingUpper: '#fbfbfb',
          wingPatch: '#08233f',
          wingStripe: '#98a500',
          wingTrailing: '#08233f',
          wingLower: '#98a500',
        },
      },
      {
        id: 'frosted-grape',
        name: 'Frosted Grape',
        colors: {
          wingUpper: '#8501a3',
          wingPatch: '#fbfbfb',
          wingStripe: '#0099e5',
          wingTrailing: '#8501a3',
          wingLower: '#e8e8e8',
        },
      },
      {
        id: 'sweet-tangerine',
        name: 'Sweet Tangerine',
        colors: {
          wingUpper: '#f96a00',
          wingPatch: '#08233f',
          wingStripe: '#eeeeee',
          wingTrailing: '#08233f',
          wingLower: '#f96a00',
        },
      },
    ],
  },
  {
    id: 'bgd-magic-2',
    name: 'BGD Magic 2',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'aquarius',
        name: 'Aquarius',
        colors: {
          wingLeadingEdge: '#d0222c',
          wingUpper: '#9a2cd8',
          wingStripeLight: '#f4f4ee',
          wingStripe: '#7ed321',
          wingStripeCenter: '#e6e41c',
          wingPanels: '#2fb8e6',
          wingDarkPatch: '#d8305c',
          wingAccent: '#2a2ae8',
          wingTriangle: '#e0382c',
          wingLower: '#12607a',
          wingLowerTeeth: '#6a1018',
        },
      },
      {
        id: 'pisces',
        name: 'Pisces',
        colors: {
          wingLeadingEdge: '#178fb8',
          wingUpper: '#2cb02c',
          wingStripeLight: '#f4f4ee',
          wingStripe: '#d8282a',
          wingStripeCenter: '#c42a2c',
          wingPanels: '#9be83a',
          wingDarkPatch: '#2f6c80',
          wingAccent: '#2fd8a8',
          wingTriangle: '#34b8e8',
          wingLower: '#4a7a12',
          wingLowerTeeth: '#125a70',
        },
      },
      {
        id: 'taurus',
        name: 'Taurus',
        colors: {
          wingLeadingEdge: '#b8183c',
          wingUpper: '#e8282a',
          wingStripeLight: '#f4f4ee',
          wingStripe: '#2fd12a',
          wingStripeCenter: '#22c79a',
          wingPanels: '#f4ee32',
          wingDarkPatch: '#7c2a2c',
          wingAccent: '#f08a2e',
          wingTriangle: '#c22048',
          wingLower: '#9a8416',
          wingLowerTeeth: '#7a1422',
        },
      },
    ],
  },
  {
    id: 'ozone-moxie',
    name: 'Ozone Moxie',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'blue',
        name: 'Blue',
        colors: {
          wingUpper: '#2b8bc8',
          wingLower: '#2b8bc8',
          wingStripe: '#b5e61d',
          wingBand: '#ffffff',
          wingWinglet: '#ffffff',
        },
      },
      {
        id: 'lime',
        name: 'Lime',
        colors: {
          wingUpper: '#b5e61d',
          wingLower: '#b5e61d',
          wingStripe: '#2b4a68',
          wingBand: '#e62e93',
          wingWinglet: '#e62e93',
        },
      },
      {
        id: 'orange',
        name: 'Orange',
        colors: {
          wingUpper: '#f7930e',
          wingLower: '#f7930e',
          wingStripe: '#2b8bc8',
          wingBand: '#2b4a68',
          wingWinglet: '#2b4a68',
        },
      },
    ],
  },
  {
    id: 'gin-elise',
    name: 'Gin Elise',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'green',
        name: 'Green',
        colors: { wingRear: '#4fd39a', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#1d1f22' },
      },
      {
        id: 'flamingo',
        name: 'Flamingo',
        colors: { wingRear: '#f27f88', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#1d1f22' },
      },
      {
        id: 'atomic-blue',
        name: 'Atomic blue',
        colors: { wingRear: '#14a3d9', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#1d1f22' },
      },
    ],
  },
  {
    id: 'gin-yeti-6',
    name: 'Gin Yeti 6',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'lime',
        name: 'Lime',
        colors: { wingRear: '#d8e645', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#1d1f22' },
      },
      {
        id: 'turquoise',
        name: 'Turquoise',
        colors: { wingRear: '#c3c7cd', wingLower: '#eef0f3', wingFront: '#139a9c', wingStripe: '#1d1f22' },
      },
      {
        id: 'orange',
        name: 'Orange',
        colors: { wingRear: '#f5762f', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#1d1f22' },
      },
    ],
  },
  {
    id: 'gin-bolero-7',
    name: 'Gin Bolero 7',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'blue',
        name: 'Blue',
        colors: { wingRear: '#1673bd', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#ad1a28' },
      },
      {
        id: 'coral',
        name: 'Coral',
        colors: { wingRear: '#e53a34', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#ad1a28' },
      },
      {
        id: 'gold',
        name: 'Gold',
        colors: { wingRear: '#f6ae33', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#ad1a28' },
      },
      {
        id: 'green',
        name: 'Green',
        colors: { wingRear: '#05a05a', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#ad1a28' },
      },
    ],
  },
  {
    id: 'icaro-pica-2',
    name: 'Icaro Pica 2',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'lime-berry',
        name: 'Lime / berry',
        colors: { wingUpper: '#bdb221', wingLower: '#eef0f3', wingLeaves: '#87165a' },
      },
      {
        id: 'orange-petrol',
        name: 'Orange / petrol',
        colors: { wingUpper: '#ea6a2f', wingLower: '#eef0f3', wingLeaves: '#00597b' },
      },
      {
        id: 'blue-lime',
        name: 'Blue / lime',
        colors: { wingUpper: '#0083c1', wingLower: '#eef0f3', wingLeaves: '#bdb221' },
      },
    ],
  },
  {
    id: 'niviuk-hook-7',
    name: 'Niviuk Hook 7',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'motmot',
        name: 'Motmot',
        colors: {
          wingUpper: '#056e5e',
          wingLower: '#ffffff',
          wingStripe: '#ffffff',
          wingPatch: '#ba370b',
          wingLowerStripe: '#056e5e',
        },
      },
      {
        id: 'brick',
        name: 'Brick',
        colors: {
          wingUpper: '#d26515',
          wingLower: '#ffffff',
          wingStripe: '#ba370b',
          wingPatch: '#101010',
          wingLowerStripe: '#d26515',
        },
      },
      {
        id: 'petal',
        name: 'Petal',
        colors: {
          wingUpper: '#ab0955',
          wingLower: '#ffffff',
          wingStripe: '#daab00',
          wingPatch: '#101010',
          wingLowerStripe: '#ab0955',
        },
      },
      {
        id: 'tekno',
        name: 'Tekno',
        colors: {
          wingUpper: '#16445b',
          wingLower: '#ffffff',
          wingStripe: '#af9f13',
          wingPatch: '#ffffff',
          wingLowerStripe: '#16445b',
        },
      },
    ],
  },
  {
    id: 'niviuk-hook-7-p',
    name: 'Niviuk Hook 7 P',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'kaipi',
        name: 'Kaipi',
        colors: {
          wingUpper: '#84bd00',
          wingLower: '#ffffff',
          wingStripe: '#825699',
          wingPatch: '#ffffff',
          wingLowerStripe: '#84bd00',
        },
      },
      {
        id: 'antias',
        name: 'Antias',
        colors: {
          wingUpper: '#ab0955',
          wingLower: '#ffffff',
          wingStripe: '#16445b',
          wingPatch: '#ffffff',
          wingLowerStripe: '#ab0955',
        },
      },
      {
        id: 'koral',
        name: 'Koral',
        colors: {
          wingUpper: '#ba370b',
          wingLower: '#ffffff',
          wingStripe: '#16445b',
          wingPatch: '#ffffff',
          wingLowerStripe: '#ba370b',
        },
      },
    ],
  },
  {
    id: 'niviuk-kode-2-p',
    name: 'Niviuk Kode 2 P',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'teal',
        name: 'Teal',
        colors: {
          wingUpper: '#008a78',
          wingLower: '#ffffff',
          wingStripe: '#e8005a',
          wingPatch: '#101010',
          wingLowerStripe: '#008a78',
        },
      },
      {
        id: 'halo',
        name: 'Halo',
        colors: {
          wingUpper: '#e85a10',
          wingLower: '#ffffff',
          wingStripe: '#101010',
          wingPatch: '#ffffff',
          wingLowerStripe: '#e85a10',
        },
      },
      {
        id: 'antias',
        name: 'Antias',
        colors: {
          wingUpper: '#f0106a',
          wingLower: '#ffffff',
          wingStripe: '#1a6070',
          wingPatch: '#ffffff',
          wingLowerStripe: '#f0106a',
        },
      },
      {
        id: 'ink',
        name: 'Ink',
        colors: {
          wingUpper: '#16506e',
          wingLower: '#ffffff',
          wingStripe: '#6cc400',
          wingPatch: '#ffffff',
          wingLowerStripe: '#16506e',
        },
      },
    ],
  },
  {
    id: 'niviuk-koyot-6-p',
    name: 'Niviuk Koyot 6 P',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'tiger',
        name: 'Tiger',
        colors: {
          wingUpper: '#d26515',
          wingLower: '#ffffff',
          wingStripe: '#101010',
          wingPatch: '#daab00',
          wingLowerStripe: '#d26515',
        },
      },
      {
        id: 'gecko',
        name: 'Gecko',
        colors: {
          wingUpper: '#84bd00',
          wingLower: '#ffffff',
          wingStripe: '#ab0955',
          wingPatch: '#ffffff',
          wingLowerStripe: '#84bd00',
        },
      },
    ],
  },
  {
    id: 'niviuk-target',
    name: 'Niviuk Target',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'tropik',
        name: 'Tropik',
        colors: { wingUpper: '#ab0955', wingLower: '#ffffff', wingStripe: '#84bd00', wingPatch: '#101010' },
      },
      {
        id: 'skyfire',
        name: 'Skyfire',
        colors: { wingUpper: '#126aa8', wingLower: '#ffffff', wingStripe: '#ffffff', wingPatch: '#ba370b' },
      },
    ],
  },
  {
    id: 'niviuk-hook-6-p',
    name: 'Niviuk Hook 6 P',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'breeze',
        name: 'Breeze',
        colors: { wingUpper: '#2a8ee0', wingLower: '#ffffff', wingStripe: '#ffc82a', wingPatch: '#ffffff' },
      },
      {
        id: 'amber',
        name: 'Amber',
        colors: { wingUpper: '#f5922a', wingLower: '#ffffff', wingStripe: '#ffd028', wingPatch: '#1f9a8a' },
      },
    ],
  },
  {
    id: 'niviuk-koyot-5',
    name: 'Niviuk Koyot 5',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'volcano',
        name: 'Volcano',
        colors: { wingUpper: '#e8404a', wingLower: '#ffffff', wingStripe: '#ffffff', wingPatch: '#1f8a78' },
      },
      {
        id: 'matrix',
        name: 'Matrix',
        colors: { wingUpper: '#b8dc18', wingLower: '#ffffff', wingStripe: '#3a3a3c', wingPatch: '#1f8a78' },
      },
      {
        id: 'boreal',
        name: 'Boreal',
        colors: { wingUpper: '#2a8ee0', wingLower: '#ffffff', wingStripe: '#ffffff', wingPatch: '#b8dc18' },
      },
      {
        id: 'gum',
        name: 'Gum',
        colors: { wingUpper: '#ec2a7a', wingLower: '#ffffff', wingStripe: '#3a3a3c', wingPatch: '#ffffff' },
      },
    ],
  },
  {
    id: 'niviuk-koyot-5-p',
    name: 'Niviuk Koyot 5 P',
    category: 'A',
    risers: '3-line',
    colorways: [
      {
        id: 'krater',
        name: 'Krater',
        colors: { wingUpper: '#ee4a55', wingLower: '#ffffff', wingStripe: '#ffffff', wingPatch: '#3f6f88' },
      },
      {
        id: 'tekno',
        name: 'Tekno',
        colors: { wingUpper: '#3f6f8c', wingLower: '#ffffff', wingStripe: '#f0b82a', wingPatch: '#ffffff' },
      },
    ],
  },
  {
    id: 'advance-epsilon-dls',
    name: 'Advance Epsilon DLS',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'petrol-white-fire',
        name: 'petrol/white/fire',
        colors: { wingLeadingEdge: '#003b6a', wingLeadingEdgeCenter: '#ffffff', wingUpper: '#f73f08', wingUpperTrailingOuter: '#003b6a', wingUpperTrailingInner: '#ffffff', wingLower: '#ffffff', wingLowerTrailingOuter: '#003b6a', wingLowerTrailingInner: '#f73f08', wingWinglet: '#ffffff' },
      },
      {
        id: 'spectra',
        name: 'spectra',
        colors: { wingLeadingEdge: '#ff7000', wingLeadingEdgeCenter: '#ffffff', wingUpper: '#05a69e', wingUpperTrailingOuter: '#ff7000', wingUpperTrailingInner: '#ffffff', wingLower: '#ffffff', wingLowerTrailingOuter: '#ff7000', wingLowerTrailingInner: '#05a69e', wingWinglet: '#ffffff' },
      },
      {
        id: 'royal',
        name: 'royal',
        colors: { wingLeadingEdge: '#d90064', wingLeadingEdgeCenter: '#ffffff', wingUpper: '#1773c5', wingUpperTrailingOuter: '#d90064', wingUpperTrailingInner: '#ffffff', wingLower: '#ffffff', wingLowerTrailingOuter: '#d90064', wingLowerTrailingInner: '#1773c5', wingWinglet: '#ffffff' },
      },
      {
        id: 'gold',
        name: 'gold',
        colors: { wingLeadingEdge: '#05a69e', wingLeadingEdgeCenter: '#ffffff', wingUpper: '#ffc82f', wingUpperTrailingOuter: '#05a69e', wingUpperTrailingInner: '#ffffff', wingLower: '#ffffff', wingLowerTrailingOuter: '#05a69e', wingLowerTrailingInner: '#ffc82f', wingWinglet: '#ffffff' },
      },
    ],
  },
  {
    id: 'advance-iota-dls',
    name: 'Advance Iota DLS',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'grey',
        name: 'grey',
        colors: { wingLeadingEdge: '#d90064', wingLeadingEdgeCenter: '#ffffff', wingUpper: '#a5abaf', wingUpperTrailingOuter: '#d90064', wingUpperTrailingInner: '#ffffff', wingLower: '#ffffff', wingLowerTrailingOuter: '#d90064', wingLowerTrailingInner: '#a5abaf', wingWinglet: '#ffffff' },
      },
      {
        id: 'spectra',
        name: 'spectra',
        colors: { wingLeadingEdge: '#6f3e6d', wingLeadingEdgeCenter: '#ffffff', wingUpper: '#05a69e', wingUpperTrailingOuter: '#6f3e6d', wingUpperTrailingInner: '#ffffff', wingLower: '#ffffff', wingLowerTrailingOuter: '#6f3e6d', wingLowerTrailingInner: '#05a69e', wingWinglet: '#ffffff' },
      },
      {
        id: 'royal',
        name: 'royal',
        colors: { wingLeadingEdge: '#f73f08', wingLeadingEdgeCenter: '#ffffff', wingUpper: '#1773c5', wingUpperTrailingOuter: '#f73f08', wingUpperTrailingInner: '#ffffff', wingLower: '#ffffff', wingLowerTrailingOuter: '#f73f08', wingLowerTrailingInner: '#1773c5', wingWinglet: '#ffffff' },
      },
      {
        id: 'fire',
        name: 'fire',
        colors: { wingLeadingEdge: '#05a69e', wingLeadingEdgeCenter: '#ffffff', wingUpper: '#f73f08', wingUpperTrailingOuter: '#05a69e', wingUpperTrailingInner: '#ffffff', wingLower: '#ffffff', wingLowerTrailingOuter: '#05a69e', wingLowerTrailingInner: '#f73f08', wingWinglet: '#ffffff' },
      },
    ],
  },
  {
    id: 'ozone-rush-6',
    name: 'Ozone Rush 6',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'rua-r',
        name: 'RUA/R',
        colors: { wingUpper: '#f91a05', wingStripe: '#fdd800', wingBand: '#1e3f5f', wingLower: '#f91a05' },
      },
      {
        id: 'hib-h',
        name: 'HIB/H',
        colors: { wingUpper: '#b4e817', wingStripe: '#248ccc', wingBand: '#1e00a8', wingLower: '#b4e817' },
      },
      {
        id: 'ihk-i',
        name: 'IHK/I',
        colors: { wingUpper: '#248ccc', wingStripe: '#b4e817', wingBand: '#000000', wingLower: '#248ccc' },
      },
    ],
  },
  {
    id: 'niviuk-ikuma-3',
    name: 'Niviuk Ikuma 3',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'shaggy',
        name: 'Shaggy',
        colors: { wingUpper: '#72c800', wingStripe: '#e2501c', wingTips: '#141414', wingLower: '#ffffff' },
      },
      {
        id: 'duna',
        name: 'Duna',
        colors: { wingUpper: '#e6c700', wingStripe: '#ffffff', wingTips: '#141414', wingLower: '#ffffff' },
      },
      {
        id: 'dalia',
        name: 'Dalia',
        colors: { wingUpper: '#b8105e', wingStripe: '#ffffff', wingTips: '#e06a14', wingLower: '#ffffff' },
      },
      {
        id: 'ice',
        name: 'Ice',
        colors: { wingUpper: '#1b4c66', wingStripe: '#ffffff', wingTips: '#0f7a66', wingLower: '#ffffff' },
      },
    ],
  },
  {
    id: 'nova-nexo',
    name: 'Nova Nexo',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'blue-red',
        name: 'Blue-Red',
        colors: {
          wingEdges: '#003b6c',
          wingUpper: '#c8102e',
          wingBand: '#ffffff',
          wingLower: '#ffffff',
          wingLowerBand: '#c8102e',
        },
      },
      {
        id: 'apple-grey',
        name: 'Apple-Grey',
        colors: {
          wingEdges: '#a3d400',
          wingUpper: '#4f758b',
          wingBand: '#fedb00',
          wingLower: '#ffffff',
          wingLowerBand: '#4f758b',
        },
      },
      {
        id: 'gold-pink',
        name: 'Gold-Pink',
        colors: {
          wingEdges: '#dda600',
          wingUpper: '#c6007e',
          wingBand: '#ffffff',
          wingLower: '#ffffff',
          wingLowerBand: '#c6007e',
        },
      },
    ],
  },
  {
    id: 'skywalk-chili-6',
    name: 'Skywalk Chili 6',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'cool-ceramic',
        name: 'Cool Ceramic',
        colors: { wingLeadingEdge: '#fbfbfb', wingBand: '#233146', wingUpper: '#048581' },
      },
      {
        id: 'velvet-midnight',
        name: 'Velvet Midnight',
        colors: { wingLeadingEdge: '#e5156a', wingBand: '#fbfbfb', wingUpper: '#2f4055' },
      },
      {
        id: 'bright-horizon',
        name: 'Bright Horizon',
        colors: { wingLeadingEdge: '#fa5a20', wingBand: '#233247', wingUpper: '#fbfbfb' },
      },
    ],
  },
  {
    id: 'bgd-base-3',
    name: 'BGD Base 3',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'flame',
        name: 'Flame',
        colors: {
          wingLeadingEdgeTip: '#3b22c0',
          wingLeadingEdge: '#c81848',
          wingUpper: '#7d302c',
          wingStripeLight: '#f4f4ee',
          wingStripeTip: '#eacb30',
          wingStripe: '#27c434',
          wingStripeEnd: '#2f7f9a',
          wingStripeMid: '#2626d8',
          wingStripeCenter: '#8b34c9',
          wingDiamond: '#f6da45',
          wingChevron: '#f0423c',
          wingTrailingPatch: '#f89a5a',
          wingDiamondLarge: '#f7df45',
          wingFrontPatch: '#f0423c',
          wingBandOuter: '#e8221e',
          wingBandMid: '#ee7f1c',
          wingBandInner: '#eecb1d',
          wingCenter: '#ee7f1c',
          wingLower: '#e79a14',
          wingLowerTeeth: '#82121e',
          wingWinglet: '#eecb1d',
        },
      },
      {
        id: 'glacier',
        name: 'Glacier',
        colors: {
          wingLeadingEdgeTip: '#e07a18',
          wingLeadingEdge: '#d8204e',
          wingUpper: '#d63458',
          wingStripeLight: '#f4f4ee',
          wingStripeTip: '#3bdc2c',
          wingStripe: '#d6ee36',
          wingStripeEnd: '#efe31c',
          wingStripeMid: '#efe31c',
          wingStripeCenter: '#ee7f1c',
          wingDiamond: '#4a4ce0',
          wingChevron: '#a366e0',
          wingTrailingPatch: '#58cff2',
          wingDiamondLarge: '#4a4ce0',
          wingFrontPatch: '#2fbcea',
          wingBandOuter: '#8b34d0',
          wingBandMid: '#1fb0e8',
          wingBandInner: '#1c1ce0',
          wingCenter: '#1fb0e8',
          wingLower: '#12708c',
          wingLowerTeeth: '#a01218',
          wingWinglet: '#15159c',
        },
      },
      {
        id: 'terra',
        name: 'Terra',
        colors: {
          wingLeadingEdgeTip: '#3f8fe0',
          wingLeadingEdge: '#17687f',
          wingUpper: '#38697c',
          wingStripeLight: '#f4f4ee',
          wingStripeTip: '#eae535',
          wingStripe: '#f08a3c',
          wingStripeEnd: '#e8383a',
          wingStripeMid: '#e0204a',
          wingStripeCenter: '#8b34c9',
          wingDiamond: '#5cf0c8',
          wingChevron: '#4fd250',
          wingTrailingPatch: '#a8ee55',
          wingDiamondLarge: '#5cf0c8',
          wingFrontPatch: '#4fd250',
          wingBandOuter: '#2fd03a',
          wingBandMid: '#93ea22',
          wingBandInner: '#1fe8b4',
          wingCenter: '#93ea22',
          wingLower: '#55a018',
          wingLowerTeeth: '#16406e',
          wingWinglet: '#149a68',
        },
      },
    ],
  },
  {
    id: 'gin-explorer-3',
    name: 'Gin Explorer 3',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'honey',
        name: 'Honey',
        colors: {
          wingLeadingEdge: '#ffffff',
          wingBand: '#202022',
          wingUpper: '#f5a700',
          wingLowerBand: '#141416',
          wingLower: '#ffffff',
        },
      },
      {
        id: 'mint',
        name: 'Mint',
        colors: {
          wingLeadingEdge: '#ffffff',
          wingBand: '#202022',
          wingUpper: '#01b594',
          wingLowerBand: '#141416',
          wingLower: '#ffffff',
        },
      },
      {
        id: 'red',
        name: 'Red',
        colors: {
          wingLeadingEdge: '#ffffff',
          wingBand: '#202022',
          wingUpper: '#e01030',
          wingLowerBand: '#141416',
          wingLower: '#ffffff',
        },
      },
    ],
  },
  {
    id: 'gin-bandit-2',
    name: 'Gin Bandit 2',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'blue',
        name: 'Blue',
        colors: { wingRear: '#1c94e8', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#1d1f22' },
      },
      {
        id: 'lime',
        name: 'Lime',
        colors: { wingRear: '#d8e645', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#1d1f22' },
      },
      {
        id: 'red',
        name: 'Red',
        colors: { wingRear: '#dc1f3c', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#1d1f22' },
      },
    ],
  },
  {
    id: 'gin-calypso-2',
    name: 'Gin Calypso 2',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'sangria',
        name: 'Sangria',
        colors: { wingRear: '#f0246f', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#9c0d16' },
      },
      {
        id: 'lemon',
        name: 'Lemon',
        colors: { wingRear: '#f2d52e', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#9c0d16' },
      },
      {
        id: 'orange',
        name: 'Orange',
        colors: { wingRear: '#f5762f', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#9c0d16' },
      },
    ],
  },
  {
    id: 'gin-evora',
    name: 'Gin Evora',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'purple',
        name: 'Purple',
        colors: { wingRear: '#9c62e0', wingFront: '#eef0f3', wingStripe: '#9c0d16' },
      },
      {
        id: 'lime',
        name: 'Lime',
        colors: { wingRear: '#c6d631', wingFront: '#eef0f3', wingStripe: '#9c0d16' },
      },
      {
        id: 'royal-blue',
        name: 'Royal blue',
        colors: { wingRear: '#1670d8', wingFront: '#eef0f3', wingStripe: '#9c0d16' },
      },
    ],
  },
  {
    id: 'gin-avid',
    name: 'Gin Avid',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'coral',
        name: 'Coral',
        colors: { wingRear: '#f4564a', wingFront: '#eef0f3', wingStripe: '#9c0d16' },
      },
      {
        id: 'mustard',
        name: 'Mustard',
        colors: { wingRear: '#d3a41c', wingFront: '#eef0f3', wingStripe: '#9c0d16' },
      },
    ],
  },
  {
    id: 'icaro-pandion-2',
    name: 'Icaro Pandion 2',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'purple-yellow',
        name: 'Purple / yellow',
        colors: { wingUpper: '#ffc024', wingLower: '#eef0f3', wingDots: '#7a2d8f' },
      },
      {
        id: 'orange-blue',
        name: 'Orange / blue',
        colors: { wingUpper: '#163a93', wingLower: '#eef0f3', wingDots: '#ff5b0f' },
      },
      {
        id: 'navy-red',
        name: 'Navy / red',
        colors: { wingUpper: '#fa1e2d', wingLower: '#eef0f3', wingDots: '#1b3d63' },
      },
    ],
  },
  {
    id: 'niviuk-skin-4-p',
    name: 'Niviuk Skin 4 P',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'halo',
        name: 'Halo',
        colors: { wingUpper: '#e85a10', wingStripe: '#ffffff', wingPatch: '#101010' },
      },
      {
        id: 'swan',
        name: 'Swan',
        colors: { wingUpper: '#f4f4f4', wingStripe: '#e8005a', wingPatch: '#0a7a62' },
      },
    ],
  },
  {
    id: 'niviuk-hiko',
    name: 'Niviuk Hiko',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'river',
        name: 'River',
        colors: {
          wingUpper: '#126aa8',
          wingLower: '#ffffff',
          wingStripe: '#ffffff',
          wingPatch: '#101010',
          wingLowerStripe: '#126aa8',
        },
      },
      {
        id: 'clay',
        name: 'Clay',
        colors: {
          wingUpper: '#ba370b',
          wingLower: '#ffffff',
          wingStripe: '#84bd00',
          wingPatch: '#ffffff',
          wingLowerStripe: '#ba370b',
        },
      },
      {
        id: 'motmot',
        name: 'Motmot',
        colors: {
          wingUpper: '#056e5e',
          wingLower: '#ffffff',
          wingStripe: '#ba370b',
          wingPatch: '#ffffff',
          wingLowerStripe: '#056e5e',
        },
      },
      {
        id: 'pitaya',
        name: 'Pitaya',
        colors: {
          wingUpper: '#ab0955',
          wingLower: '#ffffff',
          wingStripe: '#84bd00',
          wingPatch: '#ffffff',
          wingLowerStripe: '#ab0955',
        },
      },
    ],
  },
  {
    id: 'niviuk-hiko-p',
    name: 'Niviuk Hiko P',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'tekno',
        name: 'Tekno',
        colors: {
          wingUpper: '#16445b',
          wingLower: '#ffffff',
          wingStripe: '#ffffff',
          wingPatch: '#daab00',
          wingLowerStripe: '#16445b',
        },
      },
      {
        id: 'citrik',
        name: 'Citrik',
        colors: {
          wingUpper: '#84bd00',
          wingLower: '#ffffff',
          wingStripe: '#ffffff',
          wingPatch: '#16445b',
          wingLowerStripe: '#84bd00',
        },
      },
      {
        id: 'flamingo',
        name: 'Flamingo',
        colors: {
          wingUpper: '#ab0955',
          wingLower: '#ffffff',
          wingStripe: '#daab00',
          wingPatch: '#ffffff',
          wingLowerStripe: '#ab0955',
        },
      },
    ],
  },
  {
    id: 'niviuk-ikuma-3-p',
    name: 'Niviuk Ikuma 3 P',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'tekno',
        name: 'Tekno',
        colors: {
          wingUpper: '#16445b',
          wingLower: '#ffffff',
          wingStripe: '#daab00',
          wingPatch: '#ffffff',
          wingLowerStripe: '#16445b',
        },
      },
      {
        id: 'tropical',
        name: 'Tropical',
        colors: {
          wingUpper: '#84bd00',
          wingLower: '#ffffff',
          wingStripe: '#d26515',
          wingPatch: '#ffffff',
          wingLowerStripe: '#84bd00',
        },
      },
      {
        id: 'neon',
        name: 'Neon',
        colors: {
          wingUpper: '#ab0955',
          wingLower: '#ffffff',
          wingStripe: '#ffffff',
          wingPatch: '#056e5e',
          wingLowerStripe: '#ab0955',
        },
      },
      {
        id: 'spicy',
        name: 'Spicy',
        colors: {
          wingUpper: '#b9041e',
          wingLower: '#ffffff',
          wingStripe: '#ffffff',
          wingPatch: '#056e5e',
          wingLowerStripe: '#b9041e',
        },
      },
    ],
  },
  {
    id: 'niviuk-hook-6',
    name: 'Niviuk Hook 6',
    category: 'B',
    risers: '3-line',
    colorways: [
      {
        id: 'neon',
        name: 'Neon',
        colors: { wingUpper: '#ff2080', wingLower: '#ffffff', wingStripe: '#ffffff', wingPatch: '#14a088' },
      },
      {
        id: 'tekno',
        name: 'Tekno',
        colors: { wingUpper: '#2e6a8a', wingLower: '#ffffff', wingStripe: '#e8aa10', wingPatch: '#ffffff' },
      },
      {
        id: 'spicy',
        name: 'Spicy',
        colors: { wingUpper: '#f0404a', wingLower: '#ffffff', wingStripe: '#2a8a74', wingPatch: '#ffffff' },
      },
      {
        id: 'matrix',
        name: 'Matrix',
        colors: { wingUpper: '#b8e010', wingLower: '#ffffff', wingStripe: '#1a9a6a', wingPatch: '#444444' },
      },
    ],
  },
  {
    id: 'ozone-delta-5',
    name: 'Ozone Delta 5',
    category: 'C',
    risers: '2-line',
    colorways: [
      {
        id: 'hxk-h',
        name: 'HXK/H',
        colors: { wingUpper: '#c6f028', wingStripe: '#1e9bb0', wingBand: '#000000', wingLower: '#c6f028' },
      },
      {
        id: 'xtk-x',
        name: 'XTK/X',
        colors: { wingUpper: '#00a3b4', wingStripe: '#e8268c', wingBand: '#000000', wingLower: '#00a3b4' },
      },
      {
        id: 'rya-r',
        name: 'RYA/R',
        colors: { wingUpper: '#f91a05', wingStripe: '#fbf933', wingBand: '#1e3f5f', wingLower: '#f91a05' },
      },
    ],
  },
  {
    id: 'ozone-photon',
    name: 'Ozone Photon',
    category: 'C',
    risers: '2-line',
    colorways: [
      {
        id: 'uia-u',
        name: 'UIA/U',
        colors: { wingUpper: '#fcd800', wingStripe: '#2f8cff', wingBand: '#1e3f5f', wingLower: '#fcd800' },
      },
      {
        id: 'rai-r',
        name: 'RAI/R',
        colors: { wingUpper: '#f91a05', wingStripe: '#1e3f5f', wingBand: '#2f8cff', wingLower: '#f91a05' },
      },
    ],
  },
  {
    id: 'advance-sigma-dls',
    name: 'Advance Sigma DLS',
    category: 'C',
    risers: '3-line',
    colorways: [
      {
        id: 'petrol',
        name: 'petrol',
        colors: { wingLeadingEdge: '#c1cc26', wingLeadingEdgeCenter: '#ffffff', wingUpper: '#003b6a', wingUpperTrailingOuter: '#c1cc26', wingUpperTrailingInner: '#ffffff', wingLower: '#ffffff', wingLowerTrailingOuter: '#c1cc26', wingLowerTrailingInner: '#003b6a', wingWinglet: '#ffffff' },
      },
      {
        id: 'fire',
        name: 'fire',
        colors: { wingLeadingEdge: '#003b6a', wingLeadingEdgeCenter: '#ffffff', wingUpper: '#f73f08', wingUpperTrailingOuter: '#003b6a', wingUpperTrailingInner: '#ffffff', wingLower: '#ffffff', wingLowerTrailingOuter: '#003b6a', wingLowerTrailingInner: '#f73f08', wingWinglet: '#ffffff' },
      },
      {
        id: 'spectra',
        name: 'spectra',
        colors: { wingLeadingEdge: '#000000', wingLeadingEdgeCenter: '#ffffff', wingUpper: '#05a69e', wingUpperTrailingOuter: '#000000', wingUpperTrailingInner: '#ffffff', wingLower: '#ffffff', wingLowerTrailingOuter: '#000000', wingLowerTrailingInner: '#05a69e', wingWinglet: '#ffffff' },
      },
    ],
  },
  {
    id: 'gin-bonanza-3',
    name: 'Gin Bonanza 3',
    category: 'C',
    risers: '2-line',
    colorways: [
      {
        id: 'mustard',
        name: 'Mustard',
        colors: { wingLeadingEdge: '#ffffff', wingBand: '#a80f1a', wingUpper: '#f6c64a', wingLowerSwoosh: '#8b0a14', wingLower: '#ffffff' },
      },
      {
        id: 'turquoise',
        name: 'Turquoise',
        colors: { wingLeadingEdge: '#ffffff', wingBand: '#a80f1a', wingUpper: '#45d8e8', wingLowerSwoosh: '#8b0a14', wingLower: '#ffffff' },
      },
      {
        id: 'white',
        name: 'White',
        colors: { wingLeadingEdge: '#ffffff', wingBand: '#a80f1a', wingUpper: '#ffffff', wingLowerSwoosh: '#8b0a14', wingLower: '#ffffff' },
      },
    ],
  },
  {
    id: 'nova-codex',
    name: 'Nova Codex',
    category: 'C',
    risers: '2-line',
    colorways: [
      {
        id: 'blue',
        name: 'Blue',
        colors: {
          wingLeadingEdge: '#b9d9e8',
          wingTrailingEdge: '#c0df16',
          wingUpper: '#4f758b',
          wingLower: '#ffffff',
        },
      },
      {
        id: 'gold',
        name: 'Gold',
        colors: {
          wingLeadingEdge: '#ff6900',
          wingTrailingEdge: '#4f758b',
          wingUpper: '#dda600',
          wingLower: '#ffffff',
        },
      },
      {
        id: 'white',
        name: 'White',
        colors: {
          wingLeadingEdge: '#c8102e',
          wingTrailingEdge: '#dda600',
          wingUpper: '#ffffff',
          wingLower: '#ffffff',
        },
      },
    ],
  },
  {
    id: 'skywalk-mint',
    name: 'Skywalk Mint',
    category: 'C',
    risers: '2-line',
    colorways: [
      {
        id: 'blueberry',
        name: 'Blueberry',
        colors: { wingUpper: '#3b505c', wingPatch: '#eeeeee', wingStripe: '#6e1a4b' },
      },
      {
        id: 'tropical-lime',
        name: 'Tropical Lime',
        colors: { wingUpper: '#adb93c', wingPatch: '#eeeeee', wingStripe: '#4e7a74' },
      },
      {
        id: 'frosted-orange',
        name: 'Frosted Orange',
        colors: { wingUpper: '#f2f2f2', wingPatch: '#2b3d47', wingStripe: '#c4661f' },
      },
    ],
  },
  {
    id: 'bgd-cure-3',
    name: 'BGD Cure 3',
    category: 'C',
    risers: '2-line',
    colorways: [
      {
        id: 'alkaline',
        name: 'Alkaline',
        colors: {
          wingTip: '#d8c018',
          wingFront: '#22c896',
          wingLeadingEdge: '#3c8ee8',
          wingLeadingEdgeCenter: '#2a22d8',
          wingStripeLight: '#f4f4ee',
          wingStripe: '#e0262c',
          wingStripeCenter: '#ee7f22',
          wingRear: '#2e6c88',
          wingTrailingLight: '#efd84a',
          wingTrailingDark: '#f2f22e',
          wingLower: '#c6e2f0',
          wingLowerPanels: '#f2e27a',
          wingLowerTeeth: '#1c6ab0',
          wingWinglet: '#12465a',
        },
      },
      {
        id: 'enzyme',
        name: 'Enzyme',
        colors: {
          wingTip: '#d8cc14',
          wingFront: '#8ce824',
          wingLeadingEdge: '#22b83c',
          wingLeadingEdgeCenter: '#22c8a0',
          wingStripeLight: '#f4f4ee',
          wingStripe: '#e0263c',
          wingStripeCenter: '#9040d0',
          wingRear: '#f2f23a',
          wingTrailingLight: '#48c4ee',
          wingTrailingDark: '#2424e0',
          wingLower: '#e6f0c8',
          wingLowerPanels: '#9ad8f0',
          wingLowerTeeth: '#2a8a30',
          wingWinglet: '#c8c410',
        },
      },
      {
        id: 'halogen',
        name: 'Halogen',
        colors: {
          wingTip: '#a81432',
          wingFront: '#f0307c',
          wingLeadingEdge: '#e8262c',
          wingLeadingEdgeCenter: '#ee8a22',
          wingStripeLight: '#f4f4ee',
          wingStripe: '#1fc87c',
          wingStripeCenter: '#8ce830',
          wingRear: '#e8485e',
          wingTrailingLight: '#a458e0',
          wingTrailingDark: '#2fdca4',
          wingLower: '#f4d4dc',
          wingLowerPanels: '#cdb4ee',
          wingLowerTeeth: '#b01c48',
          wingWinglet: '#9c1234',
        },
      },
    ],
  },
  {
    id: 'niviuk-artik-r-2',
    name: 'Niviuk Artik R 2',
    category: 'C',
    risers: '2-line',
    colorways: [
      {
        id: 'neon',
        name: 'Neon',
        colors: {
          wingUpper: '#f5105f',
          wingTips: '#f2f2f4',
          wingStripe: '#009b8a',
          wingLower: '#ffffff',
          wingLowerStripe: '#f5105f',
        },
      },
      {
        id: 'quetzal',
        name: 'Quetzal',
        colors: {
          wingUpper: '#f25c05',
          wingTips: '#00a896',
          wingStripe: '#f2f2f4',
          wingLower: '#ffffff',
          wingLowerStripe: '#f25c05',
        },
      },
      {
        id: 'glacier',
        name: 'Glacier',
        colors: {
          wingUpper: '#008bb0',
          wingTips: '#0d0d0f',
          wingStripe: '#f2f2f4',
          wingLower: '#ffffff',
          wingLowerStripe: '#008bb0',
        },
      },
    ],
  },
  {
    id: 'gin-gto-3',
    name: 'Gin GTO 3',
    category: 'C',
    risers: '2-line',
    colorways: [
      {
        id: 'grey',
        name: 'Grey',
        colors: { wingRear: '#72767c', wingLower: '#72767c', wingFront: '#eef0f3', wingStripe: '#9c0d16' },
      },
      {
        id: 'red',
        name: 'Red',
        colors: { wingRear: '#d5162c', wingLower: '#d5162c', wingFront: '#eef0f3', wingStripe: '#9c0d16' },
      },
      {
        id: 'orange',
        name: 'Orange',
        colors: { wingRear: '#eef0f3', wingLower: '#eef0f3', wingFront: '#ee6a0e', wingStripe: '#9c0d16' },
      },
    ],
  },
  {
    id: 'gin-camino-2',
    name: 'Gin Camino 2',
    category: 'C',
    risers: '2-line',
    colorways: [
      {
        id: 'flamingo',
        name: 'Flamingo',
        colors: { wingRear: '#f7868d', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#9c0d16' },
      },
      {
        id: 'lime',
        name: 'Lime',
        colors: { wingRear: '#cfe03c', wingLower: '#eef0f3', wingFront: '#eef0f3', wingStripe: '#9c0d16' },
      },
    ],
  },
  {
    id: 'gin-griffin',
    name: 'Gin Griffin',
    category: 'C',
    risers: '3-line',
    colorways: [
      {
        id: 'black',
        name: 'Black',
        colors: { wingUpper: '#24272c', wingLower: '#24272c', wingStripe: '#d8ea45' },
      },
      {
        id: 'blue',
        name: 'Blue',
        colors: { wingUpper: '#168a8a', wingLower: '#168a8a', wingStripe: '#f26a1c' },
      },
    ],
  },
  {
    id: 'niviuk-artik-7-p',
    name: 'Niviuk Artik 7 P',
    category: 'C',
    risers: '3-line',
    colorways: [
      {
        id: 'neon',
        name: 'Neon',
        colors: {
          wingUpper: '#ab0955',
          wingLower: '#ffffff',
          wingStripe: '#056e5e',
          wingPatch: '#ffffff',
          wingLowerStripe: '#ab0955',
        },
      },
      {
        id: 'earth',
        name: 'Earth',
        colors: {
          wingUpper: '#daab00',
          wingLower: '#ffffff',
          wingStripe: '#ffffff',
          wingPatch: '#056e5e',
          wingLowerStripe: '#daab00',
        },
      },
      {
        id: 'mint',
        name: 'Mint',
        colors: {
          wingUpper: '#056e5e',
          wingLower: '#ffffff',
          wingStripe: '#ffffff',
          wingPatch: '#84bd00',
          wingLowerStripe: '#056e5e',
        },
      },
    ],
  },
  {
    id: 'niviuk-artik-r',
    name: 'Niviuk Artik R',
    category: 'C',
    risers: '2-line',
    colorways: [
      {
        id: 'opak',
        name: 'Opak',
        colors: { wingUpper: '#16546e', wingLower: '#ffffff', wingStripe: '#e07a20', wingPatch: '#c8ccd0' },
      },
      {
        id: 'wasp',
        name: 'Wasp',
        colors: { wingUpper: '#d8b818', wingLower: '#ffffff', wingStripe: '#222226', wingPatch: '#137a62' },
      },
      {
        id: 'diskus',
        name: 'Diskus',
        colors: { wingUpper: '#13806a', wingLower: '#ffffff', wingStripe: '#c81e28', wingPatch: '#c8ccd0' },
      },
    ],
  },
  {
    id: 'ozone-zeno-2',
    name: 'Ozone Zeno 2',
    category: 'D',
    risers: '2-line',
    colorways: [
      {
        id: 'ruy-r',
        name: 'RUY/R',
        colors: { wingUpper: '#ff0016', wingStripe: '#ffcd2b', wingBand: '#dcd63c', wingLower: '#ff0016' },
      },
      {
        id: 'lou-l',
        name: 'LOU/L',
        colors: { wingUpper: '#2f8cff', wingStripe: '#ff9500', wingBand: '#dcbc00', wingLower: '#2f8cff' },
      },
      {
        id: 'yai-y',
        name: 'YAI/Y',
        colors: { wingUpper: '#fdfd35', wingStripe: '#1e3f5f', wingBand: '#1e77ac', wingLower: '#fdfd35' },
      },
    ],
  },
  {
    id: 'advance-omega-uls',
    name: 'Advance Omega ULS',
    category: 'D',
    risers: '2-line',
    colorways: [
      {
        id: 'white',
        name: 'white',
        colors: { wingLeadingEdge: '#d90064', wingUpper: '#ffffff', wingUpperTrailingOuter: '#a5abaf', wingUpperTrailingInner: '#d90064', wingLower: '#ffffff', wingLowerTrailingOuter: '#a5abaf', wingLowerTrailingInner: '#d90064', wingWinglet: '#d90064', wingLeadingEdgeOuter: '#a5abaf' },
      },
    ],
  },
  {
    id: 'niviuk-peak-7',
    name: 'Niviuk Peak 7',
    category: 'D',
    risers: '2-line',
    colorways: [
      {
        id: 'venus',
        name: 'Venus',
        colors: { wingUpper: '#daab00', wingUpperStripe: '#101010', wingUpperTip: '#ba370b', wingLower: '#ffffff', wingLowerMain: '#daab00', wingLowerTip: '#ba370b' },
      },
      {
        id: 'azara',
        name: 'Azara',
        colors: { wingUpper: '#84bd00', wingUpperStripe: '#056e5e', wingUpperTip: '#16445b', wingLower: '#ffffff', wingLowerMain: '#84bd00', wingLowerTip: '#16445b' },
      },
      {
        id: 'petal',
        name: 'Petal',
        colors: { wingUpper: '#ab0955', wingUpperStripe: '#101010', wingUpperTip: '#af9f13', wingLower: '#ffffff', wingLowerMain: '#ab0955', wingLowerTip: '#af9f13' },
      },
    ],
  },
  {
    id: 'gin-leopard',
    name: 'Gin Leopard',
    category: 'D',
    risers: '2-line',
    colorways: [
      {
        id: 'red',
        name: 'Red',
        colors: { wingLeadingEdge: '#ffffff', wingBand: '#a8061a', wingUpper: '#ee2a3c', wingLowerSwoosh: '#8b0a14', wingLower: '#e0102a' },
      },
      {
        id: 'white',
        name: 'White',
        colors: { wingLeadingEdge: '#ffffff', wingBand: '#b00a18', wingUpper: '#ffffff', wingLowerSwoosh: '#8b0a14', wingLower: '#ffffff' },
      },
    ],
  },
  {
    id: 'nova-xenon-3',
    name: 'Nova Xenon 3',
    category: 'D',
    risers: '2-line',
    colorways: [
      {
        id: 'green',
        name: 'Green',
        colors: {
          wingEdges: '#006975',
          wingUpper: '#ffffff',
          wingBand: '#ff6900',
          wingLower: '#ffffff',
          wingLowerBand: '#ff6900',
        },
      },
      {
        id: 'red',
        name: 'Red',
        colors: {
          wingEdges: '#c8102e',
          wingUpper: '#ffffff',
          wingBand: '#0085ad',
          wingLower: '#ffffff',
          wingLowerBand: '#0085ad',
        },
      },
    ],
  },
  {
    id: 'skywalk-poison-4',
    name: 'Skywalk Poison 4',
    category: 'D',
    risers: '2-line',
    colorways: [
      {
        id: 'deep-aqua',
        name: 'Deep Aqua',
        colors: { wingUpper: '#f4f4f4', wingPatch: '#1a8bd4', wingStripe: '#232f49', wingLower: '#e6e6e6' },
      },
      {
        id: 'lava',
        name: 'Lava',
        colors: { wingUpper: '#e5292b', wingPatch: '#f6f6f6', wingStripe: '#85201d', wingLower: '#e6e6e6' },
      },
    ],
  },
  {
    id: 'bgd-diva-2',
    name: 'BGD Diva 2',
    category: 'D',
    risers: '2-line',
    colorways: [
      {
        id: 'emerald',
        name: 'Emerald',
        colors: {
          wingUpper: '#e2385e',
          wingLeadingEdge: '#1fa81f',
          wingDark: '#eee428',
          wingRed: '#2cb42c',
          wingPink: '#a2ee38',
          wingMid: '#3cb840',
          wingOrange: '#48e0a8',
          wingLower: '#c8d8b0',
          wingLowerPanels: '#a8c870',
        },
      },
      {
        id: 'sapphire',
        name: 'Sapphire',
        colors: {
          wingUpper: '#f2d830',
          wingLeadingEdge: '#2a1ed0',
          wingDark: '#2c88b0',
          wingRed: '#2c24e0',
          wingPink: '#62a8f4',
          wingMid: '#5a52e8',
          wingOrange: '#f48050',
          wingLower: '#c8c8b0',
          wingLowerPanels: '#90a8c8',
        },
      },
      {
        id: 'ruby',
        name: 'Ruby',
        colors: {
          wingUpper: '#4b9cee',
          wingLeadingEdge: '#e8221e',
          wingDark: '#7c222a',
          wingRed: '#ee3430',
          wingPink: '#e8305a',
          wingMid: '#ee4a40',
          wingOrange: '#f48a5a',
          wingLower: '#b8c8dc',
          wingLowerPanels: '#c08478',
        },
      },
    ],
  },
  {
    id: 'niviuk-klimber-3-p',
    name: 'Niviuk Klimber 3 P',
    category: 'D',
    risers: '2-line',
    colorways: [
      {
        id: 'x-alps',
        name: 'X-Alps',
        colors: { wingUpper: '#ffffff', wingLower: '#ffffff', wingStripe: '#16445b', wingPatch: '#b9041e' },
      },
      {
        id: 'astral',
        name: 'Astral',
        colors: { wingUpper: '#056e5e', wingLower: '#ffffff', wingStripe: '#ffffff', wingPatch: '#b9041e' },
      },
      {
        id: 'ink',
        name: 'Ink',
        colors: { wingUpper: '#16445b', wingLower: '#ffffff', wingStripe: '#84bd00', wingPatch: '#ffffff' },
      },
    ],
  },
  {
    id: 'niviuk-peak-6',
    name: 'Niviuk Peak 6',
    category: 'D',
    risers: '2-line',
    colorways: [
      {
        id: 'lizard',
        name: 'Lizard',
        colors: { wingUpper: '#3f9c8a', wingLower: '#ffffff', wingStripe: '#c8ee3a', wingPatch: '#6a6a6a' },
      },
      {
        id: 'zura',
        name: 'Zura',
        colors: { wingUpper: '#4f80a0', wingLower: '#ffffff', wingStripe: '#ffffff', wingPatch: '#ff4f9a' },
      },
      {
        id: 'zeester',
        name: 'Zeester',
        colors: { wingUpper: '#f5a55c', wingLower: '#ffffff', wingStripe: '#3aa596', wingPatch: '#6a6a6a' },
      },
    ],
  },
  {
    id: 'ozone-enzo-3',
    name: 'Ozone Enzo 3',
    category: 'CCC',
    risers: '2-line',
    colorways: [
      {
        id: 'gold',
        name: 'Gold edition',
        colors: { wingLeadingEdge: '#f4ec2c', wingUpper: '#d6a400', wingLower: '#f4ec2c' },
      },
      {
        id: 'white--orange',
        name: 'White / Orange',
        colors: { wingLeadingEdge: '#ffffff', wingUpper: '#ff8200', wingLower: '#ffffff' },
      },
    ],
  },
  {
    id: 'gin-boomerang-12',
    name: 'Gin Boomerang 12',
    category: 'CCC',
    risers: '2-line',
    colorways: [
      {
        id: 'turquoise',
        name: 'Turquoise',
        colors: { wingLeadingEdge: '#ffffff', wingBand: '#a80f1a', wingUpper: '#45e0ec', wingLowerSwoosh: '#8b0a14', wingLower: '#ffffff' },
      },
      {
        id: 'orange',
        name: 'Orange',
        colors: { wingLeadingEdge: '#ffffff', wingBand: '#a80f1a', wingUpper: '#f87a2a', wingLowerSwoosh: '#8b0a14', wingLower: '#ffffff' },
      },
    ],
  },
  {
    id: 'niviuk-icepeak-x-one',
    name: 'Niviuk Icepeak X-One',
    category: 'CCC',
    risers: '2-line',
    colorways: [
      {
        id: 'kaira',
        name: 'Kaira',
        colors: { wingUpper: '#ff1380', wingStripe: '#1a1a1a', wingTips: '#9cf000', wingLower: '#ffffff' },
      },
      {
        id: 'pyrox',
        name: 'Pyrox',
        colors: { wingUpper: '#0f7064', wingStripe: '#161616', wingTips: '#c23a12', wingLower: '#ffffff' },
      },
      {
        id: 'tekno',
        name: 'Tekno',
        colors: { wingUpper: '#1b4a66', wingStripe: '#ffffff', wingTips: '#e0ac00', wingLower: '#ffffff' },
      },
    ],
  },
  {
    id: 'bgd-diva',
    name: 'BGD Diva',
    category: 'CCC',
    risers: '2-line',
    colorways: [
      {
        id: 'midnight',
        name: 'Midnight',
        colors: {
          wingUpper: '#18b4ec',
          wingLeadingEdgeTip: '#1c8c10',
          wingLeadingEdge: '#0a3ca0',
          wingStripeLight: '#f4f4f4',
          wingStripeTip: '#ded030',
          wingStripe: '#f08a1e',
          wingPanels: '#7a1ae0',
          wingDark: '#a01830',
          wingAccent: '#d030b0',
          wingLower: '#e4e4e4',
        },
      },
      {
        id: 'evening',
        name: 'Evening',
        colors: {
          wingUpper: '#f2ee18',
          wingLeadingEdgeTip: '#0a7060',
          wingLeadingEdge: '#c8920c',
          wingStripeLight: '#f4f4f4',
          wingStripeTip: '#1c44d8',
          wingStripe: '#7a1ae0',
          wingPanels: '#f7b51e',
          wingDark: '#e01818',
          wingAccent: '#f07c14',
          wingLower: '#e4e4e4',
        },
      },
      {
        id: 'dawn',
        name: 'Dawn',
        colors: {
          wingUpper: '#80e81c',
          wingLeadingEdgeTip: '#b0380c',
          wingLeadingEdge: '#a8900c',
          wingStripeLight: '#f4f4f4',
          wingStripeTip: '#c81c14',
          wingStripe: '#f08a1e',
          wingPanels: '#1cb01c',
          wingDark: '#18a8e0',
          wingAccent: '#1878c0',
          wingLower: '#e4e4e4',
        },
      },
    ],
  },
  {
    id: 'ozone-vapor',
    name: 'Ozone Vapor',
    category: 'parakite',
    risers: 'parakite',
    colorways: [
      {
        id: 'xw',
        name: 'XW',
        colors: { wingUpper: '#48a1b3', wingPanels: '#eef0f3', wingLower: '#48a1b3' },
      },
      {
        id: 'tw',
        name: 'TW',
        colors: { wingUpper: '#ea30a6', wingPanels: '#eef0f3', wingLower: '#ea30a6' },
      },
    ],
  },
  {
    id: 'phi-rowdy',
    name: 'Phi Rowdy',
    category: 'parakite',
    risers: 'parakite',
    colorways: [
      {
        id: 'cc01-spectra-green',
        name: 'CC01 Spectra Green',
        colors: { wingUpper: '#00a29e', wingPanels: '#ffffff', wingEdges: '#101010', wingLower: '#ffffff', wingLowerEdge: '#101010' },
      },
      {
        id: 'cc02-sangria',
        name: 'CC02 Sangria',
        colors: { wingUpper: '#c62a6b', wingPanels: '#ffffff', wingEdges: '#101010', wingLower: '#ffffff', wingLowerEdge: '#101010' },
      },
      {
        id: 'cc03-gold',
        name: 'CC03 Gold',
        colors: { wingUpper: '#ffc72c', wingPanels: '#ffffff', wingEdges: '#101010', wingLower: '#ffffff', wingLowerEdge: '#101010' },
      },
      {
        id: 'cc04-orange',
        name: 'CC04 Orange',
        colors: { wingUpper: '#ff6600', wingPanels: '#ffffff', wingEdges: '#101010', wingLower: '#ffffff', wingLowerEdge: '#101010' },
      },
    ],
  },
  {
    id: 'flare-moustache-2',
    name: 'Flare Moustache 2',
    category: 'parakite',
    risers: 'parakite',
    colorways: [
      {
        id: 'dove--ceramic',
        name: 'Dove / Ceramic',
        colors: { wingUpper: '#dfe4e6', wingMoustache: '#12bfa9', wingTipBand: '#12bfa9', wingTipStripe: '#14687a', wingLower: '#dfe4e6' },
      },
      {
        id: 'burgundy--ceramic',
        name: 'Burgundy / Ceramic',
        colors: { wingUpper: '#7f2f4e', wingMoustache: '#1fb5b0', wingTipBand: '#1fb5b0', wingTipStripe: '#eef0f3', wingLower: '#7f2f4e' },
      },
    ],
  },
  {
    id: 'swing-sonic-rs',
    name: 'Swing Sonic RS',
    category: 'parakite',
    risers: 'parakite',
    colorways: [
      {
        id: 'green',
        name: 'Green',
        colors: { wingEdges: '#3d5a80', wingUpper: '#b8e65a', wingLowerEdge: '#3d5a80', wingLower: '#ffffff' },
      },
      {
        id: 'sangria',
        name: 'Sangria',
        colors: { wingEdges: '#3d5a80', wingUpper: '#b8167a', wingLowerEdge: '#3d5a80', wingLower: '#ffffff' },
      },
    ],
  },
  {
    id: 'bgd-kiss-2',
    name: 'BGD Kiss 2',
    category: 'parakite',
    risers: 'parakite',
    colorways: [
      {
        id: 'flamingo',
        name: 'Flamingo',
        colors: {
          wingUpper: '#f4f5f2',
          wingLeadingEdge: '#ee8424',
          wingTips: '#ee8424',
          wingFront: '#dc2c5c',
          wingPanel: '#24708c',
          wingLower: '#eceee8',
        },
      },
      {
        id: 'lagoon',
        name: 'Lagoon',
        colors: {
          wingUpper: '#f4f5f2',
          wingLeadingEdge: '#2cc8a0',
          wingTips: '#2cc8a0',
          wingFront: '#2c6c8c',
          wingPanel: '#e8cc2c',
          wingLower: '#eceee8',
        },
      },
    ],
  },
  {
    id: 'niviuk-jester',
    name: 'Niviuk Jester',
    category: 'parakite',
    risers: 'parakite',
    colorways: [
      {
        id: 'belo',
        name: 'Belo',
        colors: {
          wingUpper: '#056e5e',
          wingStripe: '#101010',
          wingTips: '#af9f13',
          wingLower: '#ffffff',
          wingLowerStripe: '#af9f13',
        },
      },
      {
        id: 'pacific',
        name: 'Pacific',
        colors: {
          wingUpper: '#16445b',
          wingStripe: '#ffffff',
          wingTips: '#d26515',
          wingLower: '#ffffff',
          wingLowerStripe: '#d26515',
        },
      },
      {
        id: 'brick',
        name: 'Brick',
        colors: {
          wingUpper: '#d26515',
          wingStripe: '#101010',
          wingTips: '#ba370b',
          wingLower: '#ffffff',
          wingLowerStripe: '#ba370b',
        },
      },
    ],
  },
];
