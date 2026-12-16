import { hash } from '../grid/rng';
import { BUILDING_CAPACITY_CAP } from '../config';
import { theme } from '../theme';
import { components } from './graph';
import type { Building } from './buildings';
import type { WalkGraph } from './walks';
import { isSiteJob, siteKit, type Site } from './sites';

export type Place = 'home' | 'work';
/** One stop of the daily schedule: from `hour` on, be at `place`. Add entries (e.g. a shop visit) to extend the day. */
export interface Stop { hour: number; place: Place }
export interface Resident {
  key: number;
  /** Building ids: the home, and the workplace or -1 when the resident has no reachable job. */
  home: number;
  work: number;
  /** Stops sorted by hour; the last one carries over midnight. */
  schedule: Stop[];
}

const frac = (a: number, b: number) => hash(a, b) / 4294967296;

/** Where a schedule says to be at an hour of day. */
export function placeAt(schedule: Stop[], hour: number): Place {
  let p = schedule[schedule.length - 1]!.place;
  for (const s of schedule) if (s.hour <= hour) p = s.place;
  return p;
}

/** Leave home and leave work inside the theme's day windows (the Bay: 07:00-09:00 and 16:30-18:00), staggered by a hash of the resident. */
const dailySchedule = (key: number): Stop[] => {
  const sp = theme().residents.species, { leaveHome: [h0, h1], leaveWork: [w0, w1] } = sp ? sp.day[sp.of(Math.floor(key / BUILDING_CAPACITY_CAP))]! : theme().residents.day;
  return [{ hour: h0 + (h1 - h0) * frac(key, 1), place: 'work' as Place }, { hour: w0 + (w1 - w0) * frac(key, 2), place: 'home' as Place }].sort((a, b) => a.hour - b.hour); // (sorted: a night animal returns before dawn and leaves at dusk)
};

/**
 * One resident per unit of home capacity. Each gets the nearest workplace (door distance, then lowest id)
 * that still has a free job and is reachable on the sidewalk graph. Earlier assignments in `prev` are kept
 * while still valid. Residents without a reachable job get work = -1 and stay home.
 */
export function assignJobs(town: { buildings: Building[]; walks: WalkGraph; sites?: readonly Site[] }, prev: Map<number, { work: number }>): Map<number, Resident> {
  const { walks } = town, comp = components(walks), door = (b: Building) => walks.doors.get(b.id);
  const by = (k: Building['kind']) => town.buildings.filter((b) => b.kind === k).sort((a, b) => a.id - b.id);
  const jobs = by('workplace'), free = new Map(jobs.map((w) => [w.id, w.capacity])), byId = new Map(jobs.map((w) => [w.id, w]));
  // Work sites (R9-TS-18): one slot per spot; a share of the residents prefers a slot to a shop. Without sites none of this runs.
  const share = siteKit()?.share ?? 0, slots = (town.sites ?? []).flatMap((s) => s.spots.map((p) => ({ id: p.id, x: p.x, y: p.y }))).filter((p) => door2(p.id) !== undefined);
  function door2(id: number) { return walks.doors.get(id); }
  const wants = (key: number) => slots.length > 0 && frac(key, 3) < share;
  const sfree = new Set(slots.map((s) => s.id));
  const out = new Map<number, Resident>(), todo: [Resident, number][] = [];
  for (const h of by('home')) {
    const hd = door(h);
    for (let i = 0; i < h.capacity; i++) {
      const key = h.id * BUILDING_CAPACITY_CAP + i, r: Resident = { key, home: h.id, work: -1, schedule: dailySchedule(key) };
      out.set(key, r);
      if (hd === undefined) continue;
      const old = prev.get(key)?.work ?? -1, w = byId.get(old), wd = w && door(w);
      if (isSiteJob(old)) { const sd = door2(old); if (sd !== undefined && sfree.has(old) && comp[sd] === comp[hd]) { r.work = old; sfree.delete(old); } else todo.push([r, hd]); } // (a slot whose site is gone falls through to a shop below)
      else if (!wants(key) && wd !== undefined && free.get(old)! > 0 && comp[wd] === comp[hd]) { r.work = old; free.set(old, free.get(old)! - 1); } else todo.push([r, hd]);
    }
  }
  for (const [r, hd] of todo) {
    if (wants(r.key)) {
      let bs = -1, sd = Infinity;
      for (const s of slots) {
        const d = door2(s.id)!;
        if (!sfree.has(s.id) || comp[d] !== comp[hd]) continue;
        const dd = Math.hypot(s.x - walks.x[hd]!, s.y - walks.y[hd]!);
        if (dd < sd || (dd === sd && s.id < bs)) { sd = dd; bs = s.id; }
      }
      if (bs >= 0) { r.work = bs; sfree.delete(bs); continue; }
      const old = prev.get(r.key)?.work ?? -1, ow = byId.get(old), od = ow && door(ow); // (no slot free: keep the old shop when it still has room)
      if (od !== undefined && free.get(old)! > 0 && comp[od] === comp[hd]) { r.work = old; free.set(old, free.get(old)! - 1); continue; }
    }
    let best: Building | null = null, bd = Infinity;
    for (const w of jobs) {
      const wd = door(w);
      if (wd === undefined || free.get(w.id)! <= 0 || comp[wd] !== comp[hd]) continue;
      const d = Math.hypot(walks.x[wd]! - walks.x[hd]!, walks.y[wd]! - walks.y[hd]!);
      if (d < bd) { bd = d; best = w; }
    }
    if (best) { r.work = best.id; free.set(best.id, free.get(best.id)! - 1); }
  }
  return out;
}
