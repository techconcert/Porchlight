// What the entry (entry.ts) hands to the game (main.ts). The game's code is fetched while the world map is up, so main.ts waits here until the player has chosen.
// A module of its own: main.ts importing entry.ts would be a cycle that never resolves.
import type { IntroResult } from './ui/picker';

export interface Start {
  /** The app's lifecycle hooks (native build only). */
  native: Awaited<ReturnType<typeof import('./native').boot>> | null;
  /** The picker, still up over the game until the first frame; null when it was skipped. */
  intro: IntroResult | null;
}

let resolve!: (s: Start) => void;
export const started = new Promise<Start>((r) => { resolve = r; });
export const start = (s: Start): void => resolve(s);
