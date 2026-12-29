/** Rectangle of a label on the screen, in pixels. */
export interface LabelBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface LabelCandidate extends LabelBox {
  /** Lower is more important. */
  score: number;
}

/**
 * Chooses the most important labels that do not overlap. `isVisible` is slow, so it is called last,
 * and only for the labels that have room.
 */
export function chooseLabels<T extends LabelCandidate>(
  candidates: readonly T[],
  maxCount: number,
  isVisible: (candidate: T) => boolean,
): T[] {
  const chosen: T[] = [];
  for (const candidate of [...candidates].sort((a, b) => a.score - b.score)) {
    if (chosen.length >= maxCount) {
      break;
    }
    if (!chosen.some((other) => overlaps(other, candidate)) && isVisible(candidate)) {
      chosen.push(candidate);
    }
  }
  return chosen;
}

/** Tells whether two rectangles share a part of the screen. */
export function overlaps(a: LabelBox, b: LabelBox): boolean {
  return (
    a.left < b.left + b.width &&
    b.left < a.left + a.width &&
    a.top < b.top + b.height &&
    b.top < a.top + a.height
  );
}
