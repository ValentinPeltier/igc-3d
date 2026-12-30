/** Drawing of the pilot, in plain JavaScript: only what the tests read. */
declare module '*/pilot.mjs' {
  export const EYES: readonly [forward: number, up: number, right: number];
}

declare module '*/harnesses/common.mjs' {
  export const podBody: { headShift: readonly [forward: number, up: number, right: number] };
}
