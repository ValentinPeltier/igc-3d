// The loader shows first, then the 3D engine loads: it takes most of the loading time, and main.ts
// needs it all. Its style sheets come first here, so that their order stays that of main.ts.
import 'cesium/Build/Cesium/Widgets/widgets.css';
import './styles.css';
import { setLanguage, t } from './i18n';
import { findLanguage } from './i18n/language';
import { createLoader } from './ui/loader';

setLanguage(findLanguage());
document.title = t('app.title');
const loader = createLoader(document.body);
void import('./main').then(async ({ startSite }) => {
  await startSite(loader.report);
  loader.remove();
});
