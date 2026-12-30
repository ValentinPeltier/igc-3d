import { LOADING_WEIGHTS } from './config';

export type LoadingStep = keyof typeof LOADING_WEIGHTS;

/** Gives a function that takes the progress of a step, from 0 to 1, and returns that of the whole loading. */
export function createLoadingProgress(): (step: LoadingStep, share: number) => number {
  const shares: Record<LoadingStep, number> = { engine: 0, map: 0, glider: 0 };
  return (step, share) => {
    // The bar never goes back, as when the map finds more tiles to load.
    shares[step] = Math.max(shares[step], Math.min(share, 1));
    return Object.entries(LOADING_WEIGHTS).reduce(
      (total, [name, weight]) => total + weight * shares[name as LoadingStep],
      0,
    );
  };
}
