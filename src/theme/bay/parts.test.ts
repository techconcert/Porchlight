import { describe, expect, it } from 'vitest';
import { moodOf, type Act } from '../../town/life';
import { theme } from '../index';

describe('the Bay fills the sub-kits with today\'s values', () => {
  it('residents: every outdoor act has the mood and sentence the engine uses', () => {
    const t = theme();
    for (const a of t.residents.acts) for (const h of [8, 12, 19.5, 21, 22]) expect(a.mood(h), `${a.id} at ${h}`).toBe(moodOf(a.id as Act, h));
    for (const a of t.residents.acts) expect(a.doing).toBe(t.text.life.doing[a.id as Act]);
  });
  it('mobility: shares sum to 100 and the vehicles park on the ground', () => {
    const v = theme().mobility.vehicles;
    expect(v.reduce((n, k) => n + k.share, 0)).toBe(100);
    expect(v.every((k) => k.parks && k.travelHeight === 0)).toBe(true);
  });
  it('sky and surround mirror the palette', () => {
    const t = theme();
    expect(t.sky.keys).toBe(t.palette.skyKeys);
    expect(t.surround.water).toBe(t.palette.sea);
  });
});
