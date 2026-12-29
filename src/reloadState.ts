const STORAGE_KEY = 'reload';

/** What the page needs to look the same after it is loaded again. */
export interface ReloadState {
  flight: { igc: string; isExample: boolean; offsetM: number; elapsedSeconds: number } | null;
  showsSettings: boolean;
}

/** Keeps the state in this tab only. The flight never leaves the device. */
export function keepForReload(
  storage: Pick<Storage, 'setItem'>,
  state: ReloadState,
): void {
  for (const kept of [state, { ...state, flight: null }]) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(kept));
      return;
    } catch {
      // A very long flight can exceed the storage of the browser: the rest is kept without it.
    }
  }
}

/** Returns the state kept before the page was loaded again, once. */
export function takeReloadState(
  storage: Pick<Storage, 'getItem' | 'removeItem'>,
): ReloadState | null {
  try {
    const stored = storage.getItem(STORAGE_KEY);
    storage.removeItem(STORAGE_KEY);
    return stored ? (JSON.parse(stored) as ReloadState) : null;
  } catch {
    return null;
  }
}
