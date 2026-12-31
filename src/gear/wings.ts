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
];
