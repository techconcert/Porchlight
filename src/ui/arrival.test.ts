import { describe, expect, it } from 'vitest';
import { ARRIVE, moveEasing, zoomFor } from './arrival';
import { GRID, centre, fitMap, pickPicture } from './worldmap';

describe('the zoom into a land (#239)', () => {
  it('never shows past the painting, and brings the land near the middle of the screen', () => {
    for (const [vw, vh] of [[360, 640], [390, 844], [844, 390], [768, 1024], [1400, 880], [2560, 1080]] as const) {
      const p = pickPicture(vw, vh), fit = fitMap(p, vw, vh, 110, GRID.map(() => 50), [190, 60]);
      for (const id of GRID) {
        const at = centre(p.places[id].area), z = zoomFor(p, fit, at, vw, vh);
        const c = [fit.x + z.origin[0], fit.y + z.origin[1]], end = [c[0]! + z.dx, c[1]! + z.dy];
        expect(z.scale).toBeGreaterThanOrEqual(1.5);
        expect(z.scale).toBeLessThanOrEqual(2.4);
        [vw, vh].forEach((view, i) => {
          const lo = end[i]! - (at[i]! + p.off[i]!) * fit.s * z.scale, hi = lo + p.full[i]! * fit.s * z.scale;
          expect(lo, `${id} ${vw}x${vh}`).toBeLessThanOrEqual(0.5);
          expect(hi, `${id} ${vw}x${vh}`).toBeGreaterThanOrEqual(view - 0.5);
        });
        expect(Math.abs(end[0]! - vw / 2), `${id} ${vw}x${vh}`).toBeLessThan(vw * 0.25);
        expect(Math.abs(end[1]! - vh / 2), `${id} ${vw}x${vh}`).toBeLessThan(vh * 0.25);
      }
    }
  });
  it('arrives still moving, into the drift', () => {
    const y = Number(/([\d.]+)\)$/.exec(moveEasing(2))![1]);
    expect(y).toBeLessThan(1);
    expect(y).toBeGreaterThan(0.95);
    expect(ARRIVE.moveMs).toBeGreaterThanOrEqual(2000);
    expect(ARRIVE.moveMs).toBeLessThanOrEqual(3000);
  });
});
