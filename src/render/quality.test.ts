import { describe, expect, it } from 'vitest';
import { createAuto, guess, LADDER, minGap, PHONE } from './quality';

const run = (a: ReturnType<typeof createAuto>, ms: number, seconds: number, busy = false) => { for (let t = 0; t < seconds * 1000; t += ms) a.sample(ms, busy); };

describe('auto quality', () => {
  it('starts high on a desktop and lower on a phone', () => {
    expect(guess({ coarse: false, small: 1080 })).toBe(0);
    expect(guess({ coarse: true, small: 390 })).toBeGreaterThan(0);
  });
  it('steps down when slow, not during a gesture, and does not climb back past where it failed', () => {
    const a = createAuto(0, 16.7);
    run(a, 40, 6, true);
    expect(a.step).toBe(0);
    run(a, 40, 6);
    expect(a.step).toBeGreaterThan(0);
    const low = a.step;
    run(a, 16.7, 120);
    expect(a.step).toBe(low);
  });
  it('climbs from a low guess while frames stay fast', () => {
    const a = createAuto(3, 33.3);
    run(a, 33.3, 40);
    expect(a.step).toBe(2);
    expect(LADDER[a.step]!.ratio).toBeLessThanOrEqual(2);
  });
});

/** Frames on a screen of `hz`, each costing `cost` ms of work: the gate of main.ts, then the next screen refresh the work allows. */
const run_ = (a: ReturnType<typeof createAuto>, seconds: number, cost: (step: number, t: number) => number, hz = 60) => {
  const tick = 1000 / hz;
  for (let t = 0; t < seconds * 1000;) {
    const gap = Math.ceil(Math.max(cost(a.step, t), minGap(PHONE[a.step]!.fps!)) / tick - 1e-6) * tick;
    t += gap; a.sample(gap, false);
  }
};
const at30 = PHONE.findIndex((l) => l.fps === 30), start = guess({ coarse: true, small: 390 });
const phoneAuto = () => createAuto(start, 1000 / 60, true);

describe('auto quality on a phone', () => {
  it('starts at 60, never under pixel ratio 1.25 there, and the gate gives 60, 90 and 60 on 60, 90 and 120 Hz screens', () => {
    expect(PHONE[start]).toMatchObject({ ratio: 1.5, shadow: 2048, shadowEvery: 2, lite: true, fps: 60 });
    for (const l of PHONE.slice(0, at30)) expect(l.ratio).toBeGreaterThanOrEqual(1.25);
    const drawn = (hz: number, fps: 30 | 60) => hz / Math.ceil(minGap(fps) / (1000 / hz));
    expect([60, 90, 120].map((hz) => drawn(hz, 60))).toEqual([60, 90, 60]);
    expect([60, 90, 120].map((hz) => drawn(hz, 30))).toEqual([30, 30, 30]);
  });
  it('keeps 60 when 60 holds', () => {
    const a = phoneAuto();
    run_(a, 120, (s) => (s < start ? 24 : 14));
    expect(a.step).toBe(start);
  });
  it('goes to a steady 30 with a good step when 60 does not hold, within seconds', () => {
    const a = phoneAuto();
    run_(a, 15, () => 22);
    expect(a.step).toBe(at30);
    expect(PHONE[a.step]).toMatchObject({ ratio: 1.5, fps: 30 });
  });
  it('does not lose 60 to a single slow window on the last 60 step', () => {
    const a = createAuto(at30 - 1, 1000 / 60, true);
    run(a, 16, 3); // (the seconds skipped at the start)
    run(a, 40, 3.05);
    run(a, 16, 30);
    run(a, 40, 3.05);
    run(a, 16, 30);
    expect(a.step).toBe(at30 - 1);
    run(a, 40, 9);
    expect(a.step).toBe(at30);
  });
  it('ends at the same good step under Low Power Mode (30 Hz calls, whatever the load) within 15 s', () => {
    const a = phoneAuto();
    run_(a, 15, () => 8, 30);
    expect(a.step).toBe(at30);
    run_(a, 300, () => 8, 30);
    expect(a.step).toBe(at30);
  });
  it('steps down as a warm phone slows, and never returns to 60', () => {
    const a = phoneAuto();
    run_(a, 600, (s, t) => (s < at30 ? 14 : 30) * (1 + t / 400_000));
    expect(a.step).toBeGreaterThan(at30);
    const low = a.step;
    run_(a, 120, () => 8);
    expect(a.step).toBe(low);
  });
  it('does not flap', () => {
    const a = phoneAuto();
    let changes = 0, was = a.step;
    for (let s = 0; s < 900; s++) { run_(a, 1, (i) => (i < start ? 24 : 14)); if (a.step !== was) { changes++; was = a.step; } }
    expect(changes).toBeLessThanOrEqual(3);
    expect(a.step).toBe(start);
  });
});
