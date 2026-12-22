// Optional ideas (#77, docs/engine-notes.md): which three a session gets, and how each one is noticed as done. Pure; the card is ui/ideas.ts.
import type { Idea } from '../theme/keeps';
import type { Tally } from './tally';

export const PER_SESSION = 3, SUNSET = [17.5, 20] as const;

/** What an idea is judged by: the counts when it was offered and now, and what the player is doing. */
export interface Now { tally: Tally; named: number; hour: number; atPier: boolean; following: boolean; photo: boolean }

export const IDEAS: Readonly<Record<Idea, (then: Now, now: Now) => boolean>> = {
  grove: (a, b) => b.tally.trees >= a.tally.trees + 5,
  bridge: (a, b) => b.tally.bridges > a.tally.bridges,
  sunset: (_, b) => b.atPier && b.hour >= SUNSET[0] && b.hour < SUNSET[1],
  pier: (a, b) => b.tally.piers >= a.tally.piers + 3,
  name: (a, b) => b.named > a.named,
  paint: (a, b) => b.tally.painted > a.tally.painted,
  hill: (a, b) => b.tally.hills >= a.tally.hills + 3,
  follow: (_, b) => b.following,
  photo: (_, b) => b.photo,
};

/** PER_SESSION different ideas; `rnd` returns [0, 1). */
export function pickIdeas(rnd: () => number): Idea[] {
  const left = Object.keys(IDEAS) as Idea[];
  return Array.from({ length: PER_SESSION }, () => left.splice(Math.floor(rnd() * left.length), 1)[0]!);
}
