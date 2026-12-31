/** Read by the site and by the functions of the hosting (`functions/`), which run on Cloudflare. */

/** Days during which a shared flight can be opened. The hosting removes it afterwards. */
export const SHARE_DAYS = 30;

/** Largest encrypted flight that the hosting keeps: far more than a day of flight at one point a second. */
export const SHARE_MAX_BYTES = 1024 * 1024;

/** Letters and digits of an identifier or of a key, in base64url. */
export const SHARE_ID_PATTERN = /^[\w-]{16}$/;

/** Shares that one sender, known by the IP address, can create in 24 hours. */
export const SHARES_PER_SENDER = 20;

/** Shares that the whole site can create in 24 hours, to keep the storage from filling up. */
export const SHARES_PER_SITE = 60;

/** Why the hosting refused a share: a limit of the site, or one of its free plan. */
export type ShareRefusal = 'sender' | 'site' | 'storage' | 'quota';

/** What a sender has used of the limits, over the last 24 hours. */
export interface ShareQuota {
  used: number;
  max: number;
  /** Shares that are left to the whole site. */
  siteLeft: number;
  /** When the oldest share of the sender stops counting, in milliseconds since 1970. */
  nextAt: number | null;
}
