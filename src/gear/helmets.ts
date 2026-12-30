/** Helmets with a 3D model, in `models/helmets/<id>.gltf` and `<id>-far.gltf`. The user colors them freely. */
export const HELMETS = ['jet', 'full-face', 'half-jet', 'competition'] as const;

/** A helmet that the user can choose. */
export type HelmetId = (typeof HELMETS)[number];
