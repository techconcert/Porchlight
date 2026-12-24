/**
 * Quality level (#233): High, Medium, Low, or Auto (default), saved for all worlds. Auto starts from a cheap guess about the device and then
 * follows the measured frame time, one step at a time, never while a finger or button is down. Levers in order of cost to the look: render
 * resolution, shadow map size and update rate, detail distance, people and animals drawn. High is the desktop look.
 */
export interface Levers { ratio: number; shadow: number; shadowEvery: number; detail: number; crowd: number }
const L = (ratio: number, shadow: number, shadowEvery: number, detail: number, crowd: number): Levers => ({ ratio, shadow, shadowEvery, detail, crowd });
/** Auto's ladder, best first. */
export const LADDER = [L(2, 4096, 1, 1, 1), L(1.5, 4096, 1, 1, 1), L(1.25, 4096, 1, 1, 1), L(1.25, 2048, 2, 1, 1), L(1.25, 2048, 2, 0.75, 1), L(1, 1024, 3, 0.75, 0.75), L(1, 1024, 4, 0.5, 0.5)];
const FIXED = { high: 0, medium: 4, low: 6 } as const;
export type Choice = 'auto' | keyof typeof FIXED;
export const CHOICES: Choice[] = ['auto', 'high', 'medium', 'low'];
const KEY = 'porchlight.graphics';

export interface Device { coarse: boolean; small: number; memory?: number }
export const guess = (d: Device): number => (!d.coarse ? 0 : (d.memory ?? 4) <= 3 ? 5 : d.small <= 500 ? 3 : 1);

/** The auto ladder's memory: the step held, and how good it may get again. */
export function createAuto(step: number, frameCap: number) {
  let sum = 0, n = 0, calm = 0, ceiling = 0;
  return {
    get step() { return step; },
    /** `ms`: time since the last drawn frame. True when the step changed. */
    sample(ms: number, busy: boolean): boolean {
      if (ms > 250) return false; // (a hidden tab or a long load is not the frame rate)
      sum += ms; n++;
      if (sum < 5000 || busy) return false;
      const mean = sum / n, was = step;
      sum = n = 0;
      if (mean > frameCap * 1.2) { calm = 0; if (step < LADDER.length - 1) { step++; ceiling = step; } } // too slow: down, and never back up past here
      else if (mean < frameCap * 1.05) { if (++calm >= 6 && step > ceiling) { step--; calm = 0; } } // half a minute without a slow window: up
      else calm = 0;
      return step !== was;
    },
  };
}

export function createQuality(apply: (l: Levers) => void, frameCap: number, search = location.search) {
  const asked = new URLSearchParams(search).get('quality') as Choice | null;
  const saved = localStorage.getItem(KEY) as Choice | null;
  // An automated browser (tests, screenshots) stays on High unless the URL says otherwise.
  let choice: Choice = asked && CHOICES.includes(asked) ? asked : navigator.webdriver ? 'high' : saved && CHOICES.includes(saved) ? saved : 'auto';
  const auto = createAuto(guess({ coarse: matchMedia('(pointer: coarse)').matches, small: Math.min(screen.width, screen.height), memory: (navigator as { deviceMemory?: number }).deviceMemory }), frameCap);
  let levers = LADDER[0]!;
  const use = () => { levers = LADDER[choice === 'auto' ? auto.step : FIXED[choice]]!; apply(levers); };
  use();
  return {
    get levers() { return levers; },
    get choice() { return choice; },
    cycle() { choice = CHOICES[(CHOICES.indexOf(choice) + 1) % CHOICES.length]!; localStorage.setItem(KEY, choice); use(); },
    frame(ms: number, busy: boolean) { if (choice === 'auto' && auto.sample(ms, busy)) use(); },
  };
}
