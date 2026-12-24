// The entry: the splash and the world map only. The game (main.ts: three.js and the town) is a separate download, fetched behind the map.
import { start } from './start';
import { showLoadFailed } from './ui/retry';
import { worldAccess } from './theme/access';
import { introFor } from './ui/worlds-flow';

// The iPhone and Android app (src/native/): saves are restored here, before anything reads them. Not in the web build.
const native = import.meta.env.MODE === 'native' ? await (await import('./native')).boot() : null;
// R9-WP-05: a cold load shows the splash and the picker first (skipped for direct `?world=` links, island links and automated browsers, see ui/worlds-flow.ts); the choice is stored and boot goes on in this page.
const intro = await (async () => {
  const mode = introFor({ search: location.search, hash: location.hash, webdriver: navigator.webdriver, playable: (id) => worldAccess(id) === 'playable' });
  if (mode === 'none') return null;
  const { runIntro } = await import('./ui/picker');
  // Once the map is painted: fetch the game (it waits for the choice before it runs anything). A failure shows at the import below.
  return runIntro(mode, () => void import('./main').catch(() => {}));
})();
start({ native, intro });
intro?.progress(); // (the choice is made: the cover's fallback counts the download from here)
// A lost signal leaves no game: say so over the map. A failed import stays failed for its address, so trying again is a new page, in the chosen world.
try {
  await import('./main');
} catch (e) {
  console.error(e);
  showLoadFailed(intro?.id);
  intro?.done();
}
