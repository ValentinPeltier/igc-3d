/** How to install the site depends on the system: each has its own menus. */
export type InstallPlatform = 'android' | 'ios';

export interface Device {
  userAgent: string;
  maxTouchPoints: number;
  /** True when the page already runs as an installed application. */
  isInstalled: boolean;
}

/** Tells how the site can be installed on a phone or a tablet, or null where it should not be offered. */
export function findInstallPlatform({ userAgent, maxTouchPoints, isInstalled }: Device): InstallPlatform | null {
  if (isInstalled) {
    return null;
  }
  // The browsers inside other apps cannot install: `wv` marks them on Android, the lack of `Safari` on iOS.
  if (/Android/.test(userAgent)) {
    return /; wv\)/.test(userAgent) ? null : 'android';
  }
  // An iPad says that it is a Mac, which has no touch screen.
  const isIos = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  return isIos && /Safari\//.test(userAgent) ? 'ios' : null;
}

/** Reads the device of the page. */
export function readDevice(): Device {
  return {
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    // Safari on iOS has its own property.
    isInstalled:
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
  };
}
