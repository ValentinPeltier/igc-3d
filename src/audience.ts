/*
 * The audience measurement of Cloudflare, only loaded once the visitor accepts it. The choice has its own key in
 * `localStorage`: the settings file of another device must not accept for this one.
 */
import { AUDIENCE_SCRIPT_URL, AUDIENCE_TOKEN, CONSENT_KEPT_DAYS } from './config';

const STORAGE_KEY = 'audienceConsent';
const KEPT_MS = CONSENT_KEPT_DAYS * 24 * 60 * 60 * 1000;

type ConsentStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** The choice made on this device, unless there is none, or it is too old to still count. */
export function readConsent(storage: Pick<Storage, 'getItem'>, nowMs: number): boolean | undefined {
  try {
    const stored: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null');
    const { isAccepted, chosenMs } = (stored ?? {}) as { isAccepted?: unknown; chosenMs?: unknown };
    const isValid = typeof isAccepted === 'boolean' && typeof chosenMs === 'number' && nowMs - chosenMs < KEPT_MS;
    return isValid ? isAccepted : undefined;
  } catch {
    // Private browsing can block the storage, and the value may have been changed by hand.
    return undefined;
  }
}

/** Keeps the choice on the device. Returns false when it cannot. */
export function storeConsent(storage: Pick<Storage, 'setItem'>, isAccepted: boolean, nowMs: number): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ isAccepted, chosenMs: nowMs }));
    return true;
  } catch {
    return false;
  }
}

/** Adds the script of the measurement to the page. */
export function loadAudienceScript(): void {
  const script = document.createElement('script');
  script.defer = true;
  script.src = AUDIENCE_SCRIPT_URL;
  // The site has a single page: there are no other views to follow.
  script.dataset.cfBeacon = JSON.stringify({ token: AUDIENCE_TOKEN, spa: false });
  document.head.append(script);
}

/** The choice of the visitor about the measurement, which starts it once accepted. */
export class Audience {
  private isAccepted: boolean | undefined;
  private isLoaded = false;
  private readonly listeners: (() => void)[] = [];

  constructor(
    private readonly storage: ConsentStorage,
    private readonly load: () => void = loadAudienceScript,
  ) {
    this.isAccepted = readConsent(storage, Date.now());
    this.measure();
  }

  /** Undefined until the visitor answers, which counts as a refusal. */
  getChoice(): boolean | undefined {
    return this.isAccepted;
  }

  /** Applies a choice. Returns false when it cannot be kept for the next visits. */
  choose(isAccepted: boolean): boolean {
    this.isAccepted = isAccepted;
    const isSaved = storeConsent(this.storage, isAccepted, Date.now());
    this.measure();
    this.listeners.forEach((listener) => listener());
    return isSaved;
  }

  /** A script cannot be unloaded: after a withdrawal, it runs until the page is loaded again. */
  stopsAtNextLoad(): boolean {
    return this.isLoaded && this.isAccepted === false;
  }

  onChange(listener: () => void): void {
    this.listeners.push(listener);
  }

  private measure(): void {
    if (this.isAccepted && !this.isLoaded) {
      this.isLoaded = true;
      this.load();
    }
  }
}
