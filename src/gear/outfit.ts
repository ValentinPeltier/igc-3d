import { HELMET_ROUGHNESS, LIP_TINT, POD_HEAD_SHIFT } from '../config';
import type { Colorway, GearModel } from './colorways';
import { HARNESSES, type HarnessModel } from './harnesses';
import { HELMET_FINISHES, HELMETS, type HelmetFinish, type HelmetId } from './helmets';
import { WING_MODELS, type WingModel } from './wings';

/** What the pilot flies with and wears. The colors are #RRGGBB. */
export interface Outfit {
  wingId: string;
  wingColorway: string;
  harnessId: string;
  harnessColorway: string;
  helmetId: HelmetId;
  helmetColor: string;
  helmetFinish: HelmetFinish;
  jacketColor: string;
  trousersColor: string;
  /** The gloves, without which the hands are bare. */
  hasGloves: boolean;
  glovesColor: string;
  /** The jacket has short sleeves instead of long ones. */
  hasShortSleeves: boolean;
  /** Shorts instead of trousers. */
  hasShorts: boolean;
  bootsColor: string;
  /** The neck gaiter, which the pilot can leave at home. */
  hasGaiter: boolean;
  gaiterColor: string;
  /** One of the `SKIN_TONES`. */
  skinColor: string;
}

/** The wing of that id, or the first one. */
export function findWing(id: string): WingModel {
  return WING_MODELS.find((wing) => wing.id === id) ?? WING_MODELS[0]!;
}

/** The harness of that id, or the first one. */
export function findHarness(id: string): HarnessModel {
  return HARNESSES.find((harness) => harness.id === id) ?? HARNESSES[0]!;
}

/** A move in the 3D model, in metres. */
export interface Shift {
  forward: number;
  up: number;
}

const NO_SHIFT: Shift = { forward: 0, up: 0 };

/** How far the harness moves the head from where it is in a seat. */
export function findHeadShift(outfit: Outfit): Shift {
  return findHarness(outfit.harnessId).kind === 'pod' ? POD_HEAD_SHIFT : NO_SHIFT;
}

/** The colorway of that id of a wing or harness, or its first one. */
export function findColorway(model: GearModel, id: string): Colorway {
  return model.colorways.find((colorway) => colorway.id === id) ?? model.colorways[0]!;
}

/** Tells whether a stored value names a colorway of one of the wings, or of one of the harnesses. */
export function isColorwayId(key: 'wingColorway' | 'harnessColorway', value: unknown): boolean {
  const models: readonly GearModel[] = key === 'wingColorway' ? WING_MODELS : HARNESSES;
  return models.some(({ colorways }) => colorways.some(({ id }) => id === value));
}

/** Tells whether a stored value names a piece of gear that the site has. */
export function isGearId(key: 'wingId' | 'harnessId' | 'helmetId', value: unknown): boolean {
  const ids = {
    wingId: WING_MODELS.map(({ id }) => id),
    harnessId: HARNESSES.map(({ id }) => id),
    helmetId: HELMETS as readonly string[],
  };
  return ids[key].some((id) => id === value);
}

/** Tells whether a stored value names a finish of the helmets. */
export function isHelmetFinish(value: unknown): value is HelmetFinish {
  return HELMET_FINISHES.some((finish) => finish === value);
}

/** Files that make up the paraglider, with all their details or for far away. */
export function findModelPaths(outfit: Outfit, isFar: boolean): string[] {
  const suffix = isFar ? '-far.gltf' : '.gltf';
  return [
    `models/wings/${findWing(outfit.wingId).id}`,
    `models/harnesses/${findHarness(outfit.harnessId).id}`,
    `models/helmets/${outfit.helmetId}`,
  ].map((path) => `${path}${suffix}`);
}

/** The lips follow the skin tone: a little darker, and redder. */
function tintLips(skin: string): string {
  const channels = LIP_TINT.map((factor, index) => {
    const channel = parseInt(skin.slice(1 + 2 * index, 3 + 2 * index), 16);
    return Math.round(channel * factor).toString(16).padStart(2, '0');
  });
  return `#${channels.join('')}`;
}

/** Color of each material of the model that the outfit paints. */
export function findMaterialColors(outfit: Outfit): Record<string, string> {
  const parts = {
    ...findColorway(findWing(outfit.wingId), outfit.wingColorway).colors,
    ...findColorway(findHarness(outfit.harnessId), outfit.harnessColorway).colors,
    helmet: outfit.helmetColor,
    jacket: outfit.jacketColor,
    jacketSleeve: outfit.jacketColor,
    sleeveCap: outfit.jacketColor,
    trousers: outfit.trousersColor,
    trousersShin: outfit.trousersColor,
    shortsCap: outfit.trousersColor,
    // Without gloves, the same hands are bare.
    gloves: outfit.hasGloves ? outfit.glovesColor : outfit.skinColor,
    glovesCuff: outfit.glovesColor,
    bareArm: outfit.skinColor,
    bareWrist: outfit.skinColor,
    bareLeg: outfit.skinColor,
    boots: outfit.bootsColor,
    gaiter: outfit.gaiterColor,
    face: outfit.skinColor,
    lips: tintLips(outfit.skinColor),
  };
  return Object.fromEntries(
    Object.entries(parts).map(([part, color]) => [`${part}Material`, color]),
  );
}

/** Roughness of each material of the model whose finish the outfit chooses. */
export function findMaterialRoughness(outfit: Outfit): Record<string, number> {
  return { helmetMaterial: HELMET_ROUGHNESS[outfit.helmetFinish] };
}

/** Materials of the parts that the pilot does not wear. */
export function findHiddenMaterials(outfit: Outfit): string[] {
  const { hasGaiter, hasGloves, hasShortSleeves, hasShorts } = outfit;
  const { hasSpeedBar = true } = findHarness(outfit.harnessId);
  const hidden = {
    // The chin strap of a helmet goes over the gaiter, or tighter on the skin without it.
    gaiter: !hasGaiter,
    gaiterStrap: !hasGaiter,
    bareStrap: hasGaiter,
    speed: !hasSpeedBar,
    glovesCuff: !hasGloves,
    jacketSleeve: hasShortSleeves,
    sleeveCap: !hasShortSleeves,
    bareArm: !hasShortSleeves,
    bareWrist: !hasShortSleeves && hasGloves,
    trousersShin: hasShorts,
    shortsCap: !hasShorts,
    bareLeg: !hasShorts,
  };
  return Object.entries(hidden).flatMap(([part, isHidden]) => (isHidden ? [`${part}Material`] : []));
}
