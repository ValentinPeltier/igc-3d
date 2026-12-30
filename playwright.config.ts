import { defineConfig } from '@playwright/test';

// Without the types of Node.js, which nothing else in the project needs.
declare const process: { env: Record<string, string | undefined> };

/** A port of its own: 5173 is the one of the development server. */
const PORT = Number(process.env.E2E_PORT ?? 4179);
const SITE_URL = `http://127.0.0.1:${PORT}`;
const isCi = Boolean(process.env.CI);

/** The real services must never be reached, even by a request that the tests forgot to replace. */
const MAP_HOSTS = 'tiles.mapterhorn.com,data.geopf.fr,tiles.openfreemap.org,www.data.gouv.fr';

const firefox = {
  browserName: 'firefox',
  launchOptions: {
    firefoxUserPrefs: {
      // The map needs WebGL, which Firefox refuses to some graphics cards, or without any.
      'webgl.force-enabled': true,
      // `index.html` opens connections to the map servers in advance.
      'network.http.speculative-parallel-limit': 0,
      'network.dns.localDomains': MAP_HOSTS,
    },
  },
} as const;

const chromium = {
  browserName: 'chromium' as const,
  launchOptions: {
    args: [
      // The headless one draws without the graphics card by default, 20 times slower.
      '--use-angle=gl-egl',
      '--ignore-gpu-blocklist',
      '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1',
    ],
  },
};

const phone = { viewport: { width: 390, height: 844 }, hasTouch: true } as const;
const computer = { viewport: { width: 1280, height: 800 } } as const;

export default defineConfig({
  testDir: 'e2e',
  // Drawing the map without a graphics card takes a whole core or more for each browser.
  // The computer of the owner has 16 of them, shared with the agents. CI has a machine for each shard.
  workers: isCi ? 2 : 4,
  fullyParallel: true,
  forbidOnly: isCi,
  // A test that only passes the second time hides a problem.
  retries: 0,
  timeout: isCi ? 120_000 : 60_000,
  expect: { timeout: 15_000 },
  reporter: isCi ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: SITE_URL,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    screenshot: 'only-on-failure',
    trace: 'off',
    // Its cache would answer in place of the replaced services, and keep files from one test to the next.
    serviceWorkers: 'block',
  },
  projects: [
    // The owner uses Firefox on a phone. This is Firefox for computers, with a small touch screen.
    { name: 'phone', testIgnore: 'computer/**', use: { ...firefox, ...phone } },
    { name: 'computer', testIgnore: 'phone/**', use: { ...firefox, ...computer } },
    // Real fingers only exist in Chromium: see `e2e/support/fingers.ts`.
    { name: 'phone-chromium', testMatch: 'phone/gestures.spec.ts', use: { ...chromium, ...phone } },
    { name: 'computer-chromium', testMatch: 'computer/keyboard.spec.ts', use: { ...chromium, ...computer } },
  ],
  webServer: {
    command: `npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: SITE_URL,
    reuseExistingServer: false,
  },
});
