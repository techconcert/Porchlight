// The portrait composition: nine places down one tall screen.
import { type G } from '../02/paint';
import { ground, sky, riverShine, W, H, BL, FW } from './land';
import { frost, planet, cloudrest } from './north';
import { lanternValley, oasis, hearth, bay, wild } from './mid';
import { kelpDeep } from './deep';
import { farCountry, openSea } from './bleed';
import { flush, cluster, woods, tufts, birds, COUNTRY } from './kit';

export async function compose(g: G): Promise<void> {
  g.drawImage(ground(), -BL, 0, FW, H);
  riverShine(g);
  sky(g);
  openSea(g);
  farCountry(g);
  tufts(g);
  frost(g);
  await planet(g);
  // where snow gives way to the valley and the valley to the sand
  woods([['fir', 'deep'], ['fir'], ['pine']], [...cluster(150, 828, 110, 20, 12, 15), ...cluster(370, 826, 70, 22, 9, 15), ...cluster(470, 866, 26, 20, 3, 15), ...cluster(575, 935, 30, 30, 4, 15)], 42);
  flush(g);
  lanternValley(g); oasis(g); hearth(g); wild(g); bay(g);
  woods(COUNTRY, [...cluster(360, 1175, 14, 24, 2), ...cluster(150, 1190, 80, 12, 6), ...cluster(560, 1070, 30, 30, 4), ...cluster(748, 1140, 24, 30, 5, 14), ...cluster(520, 1130, 30, 16, 3)], 42);
  flush(g);
  g.save(); g.translate(0, -44); cloudrest(g); g.restore();
  birds(g, 40, 900, 3); birds(g, 950, 930, 3);
  // Kelp Hollow: the sea cut open across the whole front, down to its floor
  kelpDeep(g);
  // late autumn afternoon: warm low light from the upper left, cool far corner
  g.save(); g.globalCompositeOperation = 'soft-light';
  const light = g.createLinearGradient(0, 300, W * 0.6, 1600); light.addColorStop(0, 'rgba(255,190,100,0)'); light.addColorStop(0.22, 'rgba(255,190,100,0.75)'); light.addColorStop(0.6, 'rgba(255,214,150,0.3)'); light.addColorStop(1, 'rgba(80,60,130,0.25)');
  g.fillStyle = light; g.fillRect(-BL, 0, FW, 1600);
  g.restore();
}
