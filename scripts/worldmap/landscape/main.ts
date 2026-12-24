import { SS } from './sprites';
import { W, H } from './paint';
import { compose } from './worlds';

// the picture bleeds past the 1920x1080 core on every side: 210 px left and right, 180 above and below
const OX = 210, OY = 180;
(async () => {
  const c = document.createElement('canvas'); c.width = (W + 2 * OX) * SS; c.height = (H + 2 * OY) * SS;
  const g = c.getContext('2d')!; g.scale(SS, SS); g.translate(OX, OY);
  await compose(g);
  const out = document.createElement('canvas'); out.width = W + 2 * OX; out.height = H + 2 * OY;
  const o = out.getContext('2d')!; o.imageSmoothingQuality = 'high'; o.drawImage(c, 0, 0, out.width, out.height);
  (window as unknown as { __png: string }).__png = out.toDataURL('image/png');
})().catch((e) => { (window as unknown as { __err: string }).__err = String(e?.stack ?? e); });
