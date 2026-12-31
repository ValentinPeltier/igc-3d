/** Read by the site and by the functions of the hosting (`functions/`), which run on Cloudflare. */

/** Days during which a shared flight can be opened. The hosting removes it afterwards. */
export const SHARE_DAYS = 30;

/** Largest encrypted flight that the hosting keeps: far more than a day of flight at one point a second. */
export const SHARE_MAX_BYTES = 1024 * 1024;

/** Letters and digits of an identifier or of a key, in base64url. */
export const SHARE_ID_PATTERN = /^[\w-]{16}$/;
