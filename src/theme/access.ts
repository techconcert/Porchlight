// Who may play which world (R9-WP-04): the only place access is decided. Release 9: the Bay is playable, every other world is coming soon, nothing is locked and nothing is sold.
import { WORLDS, type World } from './registry';

export type WorldAccess = 'playable' | 'comingSoon' | 'locked';

/** Developer flag `?worlds=all`: every implemented world is playable (locked ones too). */
export const allWorldsFlag = (search: string = typeof location !== 'undefined' ? location.search : ''): boolean => new URLSearchParams(search).get('worlds') === 'all';

/** Access to world `id`: a `dev` world is playable only with the flag, no loader means coming soon, a `locked` world is locked, anything else is playable. An unknown id is coming soon. */
export function worldAccess(id: string, o: { all?: boolean; worlds?: readonly World[] } = {}): WorldAccess {
  const w = (o.worlds ?? WORLDS).find((x) => x.id === id);
  if (!w || !w.load || w.status !== 'playable') return 'comingSoon';
  const all = o.all ?? allWorldsFlag();
  if (w.dev && !all) return 'comingSoon'; // (a developer world needs the flag, and is never locked or sold)
  return w.locked && !all ? 'locked' : 'playable';
}
