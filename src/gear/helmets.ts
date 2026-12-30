/** Helmets with a 3D model, in `models/helmets/<id>.gltf` and `<id>-far.gltf`. The user colors them freely. */
export const HELMETS = ['jet', 'full-face', 'half-jet', 'competition'] as const;

/** A helmet that the user can choose. */
export type HelmetId = (typeof HELMETS)[number];

/** How the shell of a helmet reflects the light. */
export const HELMET_FINISHES = ['glossy', 'matte'] as const;

/** A finish that the user can choose. */
export type HelmetFinish = (typeof HELMET_FINISHES)[number];
