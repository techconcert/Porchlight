// The portrait composition: nine places down one tall screen.
import { type G, hash, shape, blobPts, ellipse, line } from '../02/paint';
import { thatch } from '../02/houses2d';
import { ground, sky, riverShine, W, H } from './land';
import { frost, planet, cloudrest } from './north';
import { lanternValley, oasis, hearth, bay, wild } from './mid';
import { kelpCove } from '../02/kelp';
import { deco, flush, cluster, woods, tufts, birds, COUNTRY } from './kit';

export async function compose(g: G): Promise<void> {
  g.drawImage(ground(), 0, 0, W, H);
  riverShine(g);
  sky(g);
  tufts(g);
  frost(g);
  await planet(g);
  // where snow gives way to the valley and the valley to the sand
  woods([['fir', 'deep'], ['fir'], ['pine']], [...cluster(150, 828, 110, 20, 12, 15), ...cluster(370, 826, 70, 22, 9, 15), ...cluster(470, 866, 26, 20, 3, 15), ...cluster(580, 955, 30, 30, 4, 15)], 42);
  flush(g);
  lanternValley(g); oasis(g); g.save(); g.translate(0, -20); hearth(g); g.restore();
  g.save(); g.translate(0, -45); bay(g); wild(g); g.restore();
  woods(COUNTRY, [...cluster(380, 1170, 40, 30, 5), ...cluster(180, 1215, 80, 14, 6), ...cluster(592, 1000, 24, 40, 4), ...cluster(748, 1140, 22, 54, 9, 14), ...cluster(712, 1062, 20, 34, 4, 14), ...cluster(772, 1224, 46, 18, 6, 16), ...cluster(580, 1420, 30, 8, 2)], 42);
  for (const [x, y] of [[268, 1228]] as const) deco(y, (q) => thatch(q, x, y, 0.95, x % 4, x));
  flush(g);
  cloudrest(g);
  birds(g, 40, 900, 3); birds(g, 950, 930, 3);
  // Kelp Hollow: the cutaway of ../02, across the whole front; open sea below it
  g.fillStyle = 'rgb(12,46,90)'; g.fillRect(0, 1940, W, H - 1940);
  kelpCove(g, -8, 1458, W + 16, 338 * 1.5);
  seabed(g);
  // late autumn afternoon: warm low light from the upper left, cool far corner
  g.save(); g.globalCompositeOperation = 'soft-light';
  const light = g.createLinearGradient(0, 300, W * 0.6, 1600); light.addColorStop(0, 'rgba(255,190,100,0)'); light.addColorStop(0.22, 'rgba(255,190,100,0.75)'); light.addColorStop(0.6, 'rgba(255,214,150,0.3)'); light.addColorStop(1, 'rgba(80,60,130,0.25)');
  g.fillStyle = light; g.fillRect(0, 0, W, 1600);
  g.restore();
}
/** The reef runs on down into the deep, under where the game's panel sits. */
function seabed(g: G): void {
  const gr = g.createLinearGradient(0, 1900, 0, H); gr.addColorStop(0, 'rgba(23,60,96,0)'); gr.addColorStop(0.22, '#163a5e'); gr.addColorStop(1, '#0a1c38');
  g.fillStyle = gr; g.fillRect(0, 1900, W, H - 1900);
  for (let i = 0; i < 70; i++) { const x = hash(i, 301) * W, y = 1945 + hash(302, i) * 200, r = 16 + hash(i, 303) * 38; shape(g, blobPts(x, y, r, r * 0.55, i, 0.4, 12), ['rgba(30,74,100,0.7)', 'rgba(14,46,78,0.8)', 'rgba(40,90,110,0.55)'][i % 3]!); ellipse(g, x - r * 0.2, y - r * 0.3, r * 0.5, r * 0.12, 'rgba(150,220,215,0.18)'); }
  for (let i = 0; i < 46; i++) { const x = (i % 9) * 135 + hash(i, 311) * 60 - 20 + (i % 2) * 40, y = 1965 + Math.floor(i / 9) * 42 + hash(312, i) * 30, h = 30 + hash(i, 313) * 80, c = ['rgba(58,122,104,0.85)', 'rgba(92,128,86,0.75)', 'rgba(46,100,112,0.85)', 'rgba(150,100,130,0.65)', 'rgba(176,116,96,0.6)'][i % 5]!; for (let j = 0; j < 3; j++) { const d = (j - 1) * h * 0.25; line(g, [[x + j * 3, y], [x + d * 0.5 + Math.sin(i) * 5, y - h * 0.55], [x + d, y - h * (1 - Math.abs(j - 1) * 0.25)]], c, 3.2); } }
}
