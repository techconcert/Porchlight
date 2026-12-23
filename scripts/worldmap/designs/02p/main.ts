import { SS } from '../02/sprites';
import { W, H } from './land';
import { compose } from './scene';

(async () => {
  const c = document.createElement('canvas'); c.width = W * SS; c.height = H * SS;
  const g = c.getContext('2d')!; g.scale(SS, SS);
  await compose(g);
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const o = out.getContext('2d')!; o.imageSmoothingQuality = 'high'; o.drawImage(c, 0, 0, W, H);
  (window as unknown as { __png: string }).__png = out.toDataURL('image/png');
})().catch((e) => { (window as unknown as { __err: string }).__err = String(e?.stack ?? e); });
