import { DONATION_PROMPT_LOADS } from '../config';

/** Not a setting: the settings file of another device must not bring the popup back. */
const STORAGE_KEY = 'donationPrompt';
const SHOWN = 'shown';

/**
 * Counts one more flight file opened on this device, and says whether it is time to ask for a donation. It stays
 * time until the popup is shown, in case something else was on screen.
 */
export function countFlightLoad(storage: Pick<Storage, 'getItem' | 'setItem'>): boolean {
  try {
    const stored = storage.getItem(STORAGE_KEY);
    if (stored === SHOWN) {
      return false;
    }
    const count = Math.min((Number(stored) || 0) + 1, DONATION_PROMPT_LOADS);
    storage.setItem(STORAGE_KEY, String(count));
    return count === DONATION_PROMPT_LOADS;
  } catch {
    // Without a storage, the popup could not be kept from coming back: it never shows.
    return false;
  }
}

/** Keeps the popup from showing again. */
export function markDonationPromptShown(storage: Pick<Storage, 'setItem'>): void {
  try {
    storage.setItem(STORAGE_KEY, SHOWN);
  } catch {
    // The count could not be read either.
  }
}
