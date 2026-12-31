import type { Plugin } from 'vite';
import { en } from '../src/i18n/en.ts';
import { fr } from '../src/i18n/fr.ts';

const TEXTS = { fr: fr.failure.notStarted, en: en.failure.notStarted };

/**
 * A script for the browsers that cannot even run the one of the site, hence written in old JavaScript: once the
 * page has loaded, it says so unless the site has set `siteStarted`.
 */
export const STARTUP_CHECK = `addEventListener('load', function () {
  if (window.siteStarted) return;
  var texts = ${JSON.stringify(TEXTS)};
  var language;
  try { language = localStorage.getItem('language'); } catch (e) {}
  if (!texts[language]) language = /^fr/i.test(navigator.language) ? 'fr' : 'en';
  var screen = document.createElement('div');
  screen.className = 'failure';
  screen.setAttribute('role', 'alert');
  var title = document.createElement('h1');
  title.className = 'failure-title';
  title.textContent = texts[language].title;
  var help = document.createElement('p');
  help.className = 'failure-help';
  help.textContent = texts[language].help;
  screen.appendChild(title);
  screen.appendChild(help);
  document.body.appendChild(screen);
});`;

/** Puts the check in the page. */
export function startupFailure(): Plugin {
  return {
    name: 'startup-failure',
    transformIndexHtml: () => [{ tag: 'script', children: STARTUP_CHECK, injectTo: 'head' }],
  };
}
