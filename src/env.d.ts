/// <reference types="vite/client" />

/** Set once the script of the site runs: without it, the page says that it could not start. */
interface Window {
  siteStarted?: boolean;
}
