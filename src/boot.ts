// The loader shows first, then the 3D engine loads: it takes most of the loading time, and main.ts
// needs it all. Its style sheets come first here, so that their order stays that of main.ts.
import 'cesium/Build/Cesium/Widgets/widgets.css';
import './styles.css';
import { type Failure, findLoadFailure, findStartFailure, hasWebGl } from './failures';
import { setLanguage, t } from './i18n';
import { findLanguage } from './i18n/language';
import { showFailure } from './ui/failureScreen';
import { createLoader } from './ui/loader';

window.siteStarted = true;
setLanguage(findLanguage());
document.title = t('app.title');
// Before the engine, which is large and of no use without 3D.
if (hasWebGl(document.createElement('canvas'))) {
  void load();
} else {
  showFailure('noWebGl');
}

/** Loads the engine and builds the site, under the loader. */
async function load(): Promise<void> {
  const loader = createLoader(document.body);
  let main: typeof import('./main');
  try {
    main = await import('./main');
  } catch (error) {
    fail(findLoadFailure(error), error);
    return;
  }
  try {
    await main.startSite(loader.report);
    loader.remove();
  } catch (error) {
    fail(findStartFailure(error), error);
  }

  function fail(failure: Failure, error: unknown): void {
    console.error(error);
    loader.remove();
    showFailure(failure);
  }
}
