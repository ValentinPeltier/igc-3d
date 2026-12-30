// The welcome screen shows first, then the 3D engine loads: it takes most of the loading time, and
// main.ts needs it all. Its style sheets come first here, so that their order stays that of main.ts.
import 'cesium/Build/Cesium/Widgets/widgets.css';
import './styles.css';
import { setLanguage, t } from './i18n';
import { findLanguage } from './i18n/language';
import { createFileDrop } from './ui/fileDrop';
import { isOnboardingDone, markOnboardingDone, showOnboarding } from './ui/onboarding';

const nothing = () => {};

setLanguage(findLanguage());
document.title = t('app.title');
// Its buttons wait for the engine: main.ts then draws the real screen in its place.
const placeholder = document.createElement('div');
createFileDrop(placeholder, {
  openFile: nothing,
  openExample: nothing,
  openSettings: nothing,
  openAbout: nothing,
});
placeholder.querySelectorAll('button').forEach((button) => (button.disabled = true));
document.body.append(placeholder);
// Before the engine: the first visit has something to read while it loads.
if (!isOnboardingDone(localStorage)) {
  showOnboarding(document.body, () => markOnboardingDone(localStorage));
}
void import('./main').then(() => placeholder.remove());
