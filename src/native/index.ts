// Everything that only the iPhone and Android app needs. entry.ts loads it in `--mode native` builds alone, so the web build does not carry it.
// Where the web has an API (vibrate, share, download) the app provides it, so the game's own code stays as it is.
import { App } from '@capacitor/app';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Preferences } from '@capacitor/preferences';
import { Share } from '@capacitor/share';
import { createLifecycle } from './lifecycle';
import { mirrorStorage } from './mirror';

/** Clear of the notch and rounded corners (the bottom bar already is, in index.html). */
const SAFE_AREAS = `#topright { top: max(12px, env(safe-area-inset-top)); right: max(12px, env(safe-area-inset-right)); }
#follow { top: max(12px, env(safe-area-inset-top)); left: max(12px, env(safe-area-inset-left)); }`;

const base64 = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]!); r.onerror = () => rej(r.error); r.readAsDataURL(b); });

async function shareFile(href: string, name: string): Promise<void> {
  const data = await base64(await (await fetch(href)).blob());
  const { uri } = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache });
  await Share.share({ files: [uri] });
}

/** Call before anything reads localStorage. */
export async function boot() {
  // iPhone: an "ambient" session obeys the silent switch (AppDelegate.swift sets the same natively).
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'ambient';
  await mirrorStorage(Storage.prototype, localStorage, Preferences);

  navigator.vibrate = () => { void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {}); return true; };
  navigator.share = async (d) => { await Share.share({ title: 'Porchlight', text: d?.url ?? d?.text }); };
  // A WebView ignores <a download>: offer the picture (photo mode) on the share sheet instead.
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
    if (this.download && this.href.startsWith('blob:')) void shareFile(this.href, this.download).catch(() => {});
    else click.call(this);
  };
  const style = document.createElement('style');
  style.textContent = SAFE_AREAS;
  document.head.appendChild(style);

  const life = createLifecycle();
  void App.addListener('appStateChange', ({ isActive }) => life.active(isActive));
  // Android back: close the top layer (ui/back.ts and the picker's sheet each hold a history entry), else leave the app.
  void App.addListener('backButton', () => {
    const s = history.state as object | null;
    if (s && ('plLayer' in s || 'plSheet' in s)) history.back();
    else void App.minimizeApp();
  });
  return life;
}
