/** Colors of a piece of gear as its maker sells it. */
export interface Colorway {
  id: string;
  /** Name given by the maker, or "Standard" when it sells a single unnamed one. */
  name: string;
  /** #RRGGBB of each part, named as its glTF material without `Material`. */
  colors: Record<string, string>;
}

/** A piece of gear that the user can choose. */
export interface GearModel {
  id: string;
  name: string;
  colorways: readonly Colorway[];
}
