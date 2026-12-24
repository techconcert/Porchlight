// The game's download failed (entry.ts). Its own module with no imports: it must work with nothing more to fetch, and it looks like the picker's panel.
const css = `position:fixed;inset:0;z-index:35;display:flex;align-items:center;justify-content:center;padding:16px;background:#6f9aa6;color:#3f2f49;font:600 .9375rem/1.4 ui-rounded,'SF Pro Rounded',system-ui,sans-serif`;
const card = `box-sizing:border-box;width:min(360px,100%);padding:20px 22px;border-radius:24px;background:#fff6e3;box-shadow:inset 0 0 0 1.5px #c59a68,0 8px 26px rgb(40 22 40 / 36%);text-align:center`;
const button = `min-width:132px;min-height:48px;padding:0 26px;border:0;border-radius:999px;background:#3f2f49;color:#fff6e3;font:700 1.0625rem ui-rounded,'SF Pro Rounded',system-ui,sans-serif;cursor:pointer;touch-action:manipulation`;

/** Cover the page with a message and a way to start again, in `world` when the player has just chosen one (without it the splash and map would come first). */
export function showLoadFailed(world?: string): void {
  const root = document.createElement('div'), box = document.createElement('div'), title = document.createElement('h2'), text = document.createElement('p'), go = document.createElement('button');
  root.id = 'loadfail';
  root.setAttribute('role', 'alert');
  root.style.cssText = css;
  box.style.cssText = card;
  title.textContent = 'The town did not load';
  title.style.cssText = 'margin:0 0 6px;font-size:1.25rem';
  text.textContent = 'Check your connection, then try again.';
  text.style.cssText = 'margin:0 0 14px;font-weight:500';
  go.type = 'button';
  go.textContent = 'Try again';
  go.style.cssText = button;
  go.onclick = () => {
    const u = new URL(location.href);
    if (world) u.searchParams.set('world', world);
    if (u.href === location.href) location.reload(); // (replace to the same address with a #code would not load anything)
    else location.replace(u.href);
  };
  box.append(title, text, go);
  root.append(box);
  document.body.append(root);
  go.focus();
}
