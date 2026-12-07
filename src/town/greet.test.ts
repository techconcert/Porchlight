import { describe, expect, it } from 'vitest';
import { GREET_COOL, GREET_DIST, GREET_EVERY, type Greeter, Greetings } from './greet';

const walker = (key: number, x: number, y: number, over: Partial<Greeter> = {}): Greeter => ({ key, state: 'walk', sc: 1, x, y, dx: 1, dy: 0, pause: 0, route: {}, seg: 0, ...over });
/** Run the greeter for `seconds` of game time with fresh walkers each tick (nobody moves), counting events. */
const run = (make: () => Greeter[], seconds: number, g = new Greetings()) => {
  const all = make();
  for (let t = 0; t < seconds; t += GREET_EVERY) g.update(GREET_EVERY, all);
  return { g, all };
};
const pair = () => [walker(1, 0, 0), walker(2, GREET_DIST * 0.5, 0)];

describe('neighbour greetings (#69)', () => {
  it('a close pair eventually greets: one bubble over the lower key', () => {
    const { g } = run(pair, 20);
    expect(g.events.length).toBeGreaterThanOrEqual(1);
    expect(g.events[0]!.key).toBe(1);
  });
  it('nobody far apart ever greets', () => {
    expect(run(() => [walker(1, 0, 0), walker(2, GREET_DIST * 3, 0)], 60).g.events.length).toBe(0);
  });
  it('skips residents at a door, on a crossing, indoors or already chatting', () => {
    for (const over of [{ sc: 0.5 }, { route: { cross: [true] } }, { state: 'rest' }, { pause: 2 }]) {
      expect(run(() => [walker(1, 0, 0, over), walker(2, 0.05, 0, over)], 60).g.events.length).toBe(0);
    }
  });
  it('keeps a cooldown per resident, then may greet again', () => {
    const g = new Greetings(), all = pair();
    let first = -1, again = -1;
    for (let t = 0; t < GREET_COOL * 4; t += GREET_EVERY) {
      const n = g.events.length;
      g.update(GREET_EVERY, all);
      all.forEach((w) => { w.pause = 0; }); // (let a chat end at once)
      if (g.events.length > n) { if (first < 0) first = t; else if (again < 0) again = t; }
    }
    expect(first).toBeGreaterThanOrEqual(0);
    expect(again - first).toBeGreaterThanOrEqual(GREET_COOL - GREET_EVERY);
  });
  it('a chat stops both, faces them at each other, and never moves them', () => {
    let chat: Greeter[] | null = null;
    for (let k = 0; k < 200 && !chat; k++) {
      const { g, all } = run(() => [walker(k * 2 + 1, 0, 0), walker(k * 2 + 2, 0.1, 0)], 10);
      if (g.events.some((e) => e.icon === 'chat')) chat = all;
    }
    expect(chat).not.toBeNull();
    const [a, b] = chat!;
    expect(a!.pause).toBeGreaterThan(2);
    expect(b!.pause).toBe(a!.pause);
    expect([a!.dx, a!.dy]).toEqual([1, 0]);
    expect([b!.dx, b!.dy]).toEqual([-1, -0]);
    expect([a!.x, a!.y, b!.x, b!.y]).toEqual([0, 0, 0.1, 0]);
  });
  it('is deterministic', () => {
    const f = () => run(pair, 30).g.events.map((e) => `${e.key}${e.icon}`).join();
    expect(f()).toBe(f());
  });
});
