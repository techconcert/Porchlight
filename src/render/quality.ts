import { readStore, writeStore } from '../storage';

/**
 * Quality level (#233): High, Medium, Low, or Auto (default), saved for all worlds. Auto starts from a cheap guess about the device and then
 * follows the measured frame time, one step at a time, never while a finger or button is down. Levers in order of cost to the look: render
 * resolution, shadow map size and update rate, detail distance, people and animals drawn. High is the desktop look.
 *
 * Phones have their own ladder (PHONE): 60 frames a second first, never under pixel ratio 1.25, and if that does not hold a steady 30 with a
 * better-looking step, for the rest of the session (heat). Leaving 60 takes two slow windows in a row on the last 60 step. Low Power Mode draws at 30 whatever the load, and so ends there too.
 */
export interface Levers { ratio: number; shadow: number; shadowEvery: number; detail: number; crowd: number; lite?: boolean; fps?: 30 | 60 }
const L = (ratio: number, shadow: number, shadowEvery: number, detail: number, crowd: number, lite = false): Levers => ({ ratio, shadow, shadowEvery, detail, crowd, lite });
/** Auto's ladder, best first. */
export const LADDER = [L(2, 4096, 1, 1, 1), L(1.5, 4096, 1, 1, 1), L(1.25, 4096, 1, 1, 1), L(1.25, 2048, 2, 1, 1), L(1.25, 2048, 2, 0.75, 1), L(1, 1024, 3, 0.75, 0.75), L(1, 1024, 4, 0.5, 0.5)];
/** A phone's Auto ladder, best first: the 60 part, then the 30 part. Detail distance and crowd measured as nothing, so they go last. */
const at = (fps: 30 | 60, l: Levers): Levers => ({ ...l, fps });
export const PHONE = [
  at(60, L(2, 4096, 1, 1, 1)), at(60, L(1.5, 4096, 1, 1, 1)), at(60, L(1.5, 2048, 2, 1, 1, true)), at(60, L(1.25, 2048, 2, 1, 1, true)),
  at(30, L(1.5, 2048, 1, 1, 1, true)), at(30, L(1.25, 2048, 2, 1, 1, true)), at(30, L(1, 1024, 3, 0.75, 0.75, true)), at(30, L(1, 1024, 4, 0.5, 0.5, true)),
];
/** Shortest time between drawn frames on a phone: at 60, a 60 Hz screen gives 60, 90 Hz 90 and 120 Hz 60; at 30, every screen gives 30. */
export const minGap = (fps: 30 | 60) => (fps === 60 ? 10.5 : 31);
const FIXED = { high: 0, medium: 4, low: 6 } as const;
export type Choice = 'auto' | keyof typeof FIXED;
export const CHOICES: Choice[] = ['auto', 'high', 'medium', 'low'];
const KEY = 'porchlight.graphics';

export interface Device { coarse: boolean; small: number; memory?: number }
export const guess = (d: Device): number => (!d.coarse ? 0 : (d.memory ?? 4) <= 3 ? 3 : 2);

/** The auto ladder's memory: the step held, and how good it may get again. `phone`: the PHONE ladder, which reacts sooner and skips the loading seconds. */
export function createAuto(step: number, frameCap: number, phone = false) {
  const ladder = phone ? PHONE : LADDER, window_ = phone ? 3000 : 5000, patience = phone ? 10 : 6;
  let sum = 0, n = 0, calm = 0, slow = 0, ceiling = 0, skip = phone ? 3000 : 0;
  return {
    get step() { return step; },
    /** `ms`: time since the last drawn frame. True when the step changed. */
    sample(ms: number, busy: boolean): boolean {
      if (ms > 250) return false; // (a hidden tab or a long load is not the frame rate)
      if (skip > 0) { skip -= ms; return false; }
      sum += ms; n++;
      if (sum < window_ || busy) return false;
      const mean = sum / n, was = step, fps = ladder[step]!.fps, cap = fps ? 1000 / fps : frameCap;
      sum = n = 0;
      const toThirty = fps === 60 && ladder[step + 1]?.fps === 30; // (a town being built or a world loading is one slow window: it must not cost 60 for the session)
      slow = mean > cap * 1.2 ? slow + 1 : 0;
      if (slow) { calm = 0; if (step < ladder.length - 1 && (!toThirty || slow > 1)) { step++; ceiling = step; slow = 0; } } // too slow: down, and never back up past here
      else if (mean < cap * 1.05) { if (++calm >= patience && step > ceiling) { step--; calm = 0; } } // half a minute without a slow window: up
      else calm = 0;
      return step !== was;
    },
  };
}

export function createQuality(apply: (l: Levers) => void, frameCap: number, search = location.search) {
  const asked = new URLSearchParams(search).get('quality') as Choice | null;
  const saved = readStore(KEY) as Choice | null;
  // An automated browser (tests, screenshots) stays on High unless the URL says otherwise.
  let choice: Choice = asked && CHOICES.includes(asked) ? asked : navigator.webdriver ? 'high' : saved && CHOICES.includes(saved) ? saved : 'auto';
  const phone = matchMedia('(pointer: coarse)').matches;
  const auto = createAuto(guess({ coarse: phone, small: Math.min(screen.width, screen.height), memory: (navigator as { deviceMemory?: number }).deviceMemory }), frameCap, phone);
  let levers = LADDER[0]!;
  const use = () => {
    if (choice === 'auto') levers = (phone ? PHONE : LADDER)[auto.step]!;
    else levers = { ...LADDER[FIXED[choice]]!, lite: phone && choice !== 'high', fps: 60 };
    apply(levers);
  };
  use();
  return {
    get levers() { return levers; },
    get choice() { return choice; },
    /** The rung of the ladder in use (of the desktop's, for a fixed choice). */
    get step() { return choice === 'auto' ? auto.step : FIXED[choice]; },
    cycle() { choice = CHOICES[(CHOICES.indexOf(choice) + 1) % CHOICES.length]!; writeStore(KEY, choice); use(); },
    frame(ms: number, busy: boolean) { if (choice === 'auto' && auto.sample(ms, busy)) use(); },
  };
}
