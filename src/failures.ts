/** Why the site cannot be used. */
export type Failure = 'noWebGl' | 'oldBrowser' | 'notLoaded' | 'crashed';

/** Tells whether the browser can draw in 3D: it may not, without a graphics card or with it turned off. */
export function hasWebGl(canvas: Pick<HTMLCanvasElement, 'getContext'>): boolean {
  return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
}

/** Why the script of the engine did not load: an old browser cannot read it. */
export function findLoadFailure(error: unknown): Failure {
  return error instanceof SyntaxError ? 'oldBrowser' : 'notLoaded';
}

/** Why the engine did not start: CesiumJS names WebGL when the browser refuses it a 3D context. */
export function findStartFailure(error: unknown): Failure {
  return error instanceof Error && error.message.includes('WebGL') ? 'noWebGl' : 'crashed';
}
