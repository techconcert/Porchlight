import { describe, expect, it } from 'vitest';
import { type Act, type Actor, BUBBLE_RANGE, Bubbles, MAX_BUBBLES, moodOf } from './life';

describe('mood from activity (#68)', () => {
  it('reads the routine: coffee going to work, bread coming home, sleepy late, outdoors chores', () => {
    expect(moodOf('work-walk', 7.5)).toBe('cup');
    expect(moodOf('work-walk', 11)).toBeNull();
    expect(moodOf('home-walk', 17.5)).toBe('bread');
    expect(moodOf('home-walk', 12)).toBeNull();
    expect(moodOf('stroll-home', 22)).toBe('zzz');
    expect(moodOf('stroll-home', 19.5)).toBe('note');
    expect(moodOf('water', 12)).toBe('drop');
    expect(moodOf('read', 12)).toBe('book');
    expect(moodOf('tend', 12)).toBe('flower');
    expect(moodOf('chat', 12)).toBe('chat');
  });
  it('nobody indoors or in a car has a mood', () => {
    for (const a of ['at-work', 'at-home', 'work-drive', 'home-drive'] as Act[]) expect(moodOf(a, 8)).toBeNull();
  });
});

describe('bubbles', () => {
  const crowd = (n: number, act: Act = 'work-walk'): Actor[] => Array.from({ length: n }, (_, i) => ({ key: i, x: i * 0.1, y: 0, z: 0, act }));
  const run = (actors: Actor[], seconds: number, focus: [number, number] = [0, 0]) => {
    const b = new Bubbles(), seen: number[] = [];
    for (let t = 0; t < seconds; t += 0.1) { b.update(0.1, 8, (k) => actors.find((a) => a.key === k), () => actors, focus); seen.push(b.list.length); }
    return { b, seen };
  };
  it('never exceeds the cap, gives each resident one bubble, and does show some', () => {
    const { b, seen } = run(crowd(40), 60);
    expect(Math.max(...seen)).toBeLessThanOrEqual(MAX_BUBBLES);
    expect(Math.max(...seen)).toBeGreaterThan(1);
    expect(new Set(b.list.map((x) => x.key)).size).toBe(b.list.length);
  });
  it('is deterministic', () => {
    expect(run(crowd(30), 30).b.list.map((x) => x.key)).toEqual(run(crowd(30), 30).b.list.map((x) => x.key));
  });
  it('skips residents without a mood and those out of range', () => {
    expect(run(crowd(10, 'at-home'), 30).seen.every((n) => n === 0)).toBe(true);
    expect(run(crowd(10), 30, [BUBBLE_RANGE + 50, 0]).seen.every((n) => n === 0)).toBe(true);
  });
  it('ends a bubble when its resident is gone, and bubbles end by time', () => {
    const b = new Bubbles(), a: Actor = { key: 1, x: 0, y: 0, z: 0, act: 'water' };
    b.add(a, 'drop', 5);
    b.update(0.1, 12, () => undefined, () => [], [0, 0]);
    expect(b.list.length).toBe(0);
    b.add(a, 'drop', 1);
    b.update(1.2, 12, () => a, () => [], [0, 0]);
    expect(b.list.length).toBe(0);
  });
});
