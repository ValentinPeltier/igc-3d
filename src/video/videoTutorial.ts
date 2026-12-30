const STORAGE_KEY = 'videoTutorial';
const HIDDEN = 'hidden';

/** Whether the user asked not to see the explanation of the video again. */
export function isVideoTutorialHidden(storage: Pick<Storage, 'getItem'>): boolean {
  try {
    return storage.getItem(STORAGE_KEY) === HIDDEN;
  } catch {
    // Private browsing can block the storage: the explanation shows again.
    return false;
  }
}

/** Keeps on the device that the explanation is not to be shown again. */
export function hideVideoTutorial(storage: Pick<Storage, 'setItem'>): void {
  try {
    storage.setItem(STORAGE_KEY, HIDDEN);
  } catch {
    // It only comes back at the next video.
  }
}
