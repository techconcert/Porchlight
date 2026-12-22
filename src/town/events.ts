import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { makeGroundAt } from '../grid/terrain';
import { theme } from '../theme';
import type { Building } from './buildings';
import { Growth, placeBoxes, type PlacedBox } from './boxes';
import type { PlacedDecor } from './decor';
import { Gathering, routeOf } from './gathering';
import { gardenRoute } from './outdoors';
import { astar } from './graph';
import { festivalDay, festivalHour, planFestival, FESTIVAL_EVERY, FESTIVAL_LAST, type Festival, type FestivalKind } from './festival';
import type { PlacedString } from './decor';
import { findPlazas, marketPlan, type GuestSpot, type Stall } from './plaza';
import type { Planted } from './props';
import type { StrollRoute } from './strolls';
import type { WalkGraph } from './walks';

/** Market mornings: day 0 and every MARKET_EVERY days, from..to (hours). Guests stop arriving a little before the stalls close. The MARKETS largest squares hold them. */
export const MARKET_EVERY = 3, MARKET_HOURS = [7, 12.5] as const, MARKET_LAST = 12, MARKETS = 2;
/** The figure renderer lifts people by 0.07 (sidewalk height): on the grass they stand this much lower. */
export const FEET = 0.06;
/** People come from front doors within this distance of the square. */
const FROM_DOORS = 14;

export const marketDay = (day: number) => day % MARKET_EVERY === 0;
export const marketHour = (h: number) => h >= MARKET_HOURS[0] && h < MARKET_HOURS[1];

export interface EventTown { grid: Grid; occ: Occupancy; nbrs: number[][]; buildings: Building[]; walks: WalkGraph; planted: Planted; /** Street decor and the map seed, for the window boxes. */ decor?: PlacedDecor[]; seed?: number; /** Lamps and the everyday strings, so festival bunting fits round them. */ lamps?: { x: number; y: number }[]; strings?: PlacedString[]; /** Things nobody stands in (lamps, shop stands, bushes). */ obstacles?: readonly { x: number; y: number }[] }

/** The way to a standing place: from the front door of a building nearby over the sidewalks, then one short leg onto the open ground; heights included. */
export function wayIn(t: EventTown, spot: GuestSpot, pick: number): StrollRoute | null {
  const near = t.buildings.filter((b) => t.walks.doors.has(b.id) && b.door && Math.hypot(b.door.x - spot.x, b.door.y - spot.y) < FROM_DOORS)
    .sort((a, b) => Math.hypot(a.door!.x - spot.x, a.door!.y - spot.y) - Math.hypot(b.door!.x - spot.x, b.door!.y - spot.y));
  for (let k = 0; k < Math.min(3, near.length); k++) {
    const home = near[(pick + k) % near.length]!.id;
    const path = spot.node === undefined ? null : astar(t.walks, t.walks.doors.get(home)!, spot.node);
    const pts = path ? path.flatMap((n) => [t.walks.x[n]!, t.walks.y[n]!]) : spot.node === undefined ? gardenRoute(t.grid, t.occ, t.walks, home, spot.x, spot.y) : null;
    if (!pts || pts.length < 4) continue;
    const p: number[] = [], h = t.walks.h;
    for (let i = 0; i < pts.length; i += 2) p.push(pts[i]!, pts[i + 1]!, i + 2 === pts.length ? spot.z : h ? h(pts[i]!, pts[i + 1]!) : 0);
    return routeOf(p);
  }
  return null;
}

/**
 * The town's occasions: a day count (from the clock's hour wrapping round), market mornings on squares, the crowds, and the window boxes that grow day by day.
 * `setTown` after every edit, `update` every frame. `force` overrides the calendar (dev handle).
 */
const clearOf = (town: EventTown, s: { x: number; y: number }): boolean => !town.obstacles?.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < 0.2);

export class TownEvents {
  day = 0;
  readonly force: { market?: boolean; festival?: FestivalKind | null } = {};
  readonly market = new Gathering();
  readonly crowd = new Gathering(1e6);
  /** The festival under way (#86), or null. */
  festival: Festival | null = null;
  /** What `festival` was planned for ('' none): re-planned when it changes or the town does. */
  private planned = '';
  /** Window boxes (#72) and how far each has grown. */
  boxes: (PlacedBox & { stage: number })[] = [];
  private readonly growth = new Growth();
  private fresh = false;
  private checked = -1;
  /** Stalls standing now. */
  stalls: Stall[] = [];
  private town: EventTown | null = null;
  private plan: { stalls: Stall[]; spots: GuestSpot[] } = { stalls: [], spots: [] };
  private sig = '';
  private last = -1;
  private open = false;
  /** Bumped whenever the standing things change (the renderer re-places them). */
  version = 0;

  clear(): void { this.day = 0; this.last = -1; this.sig = ''; this.open = false; this.town = null; this.stalls = []; this.plan = { stalls: [], spots: [] }; this.market.clear(); this.crowd.clear(); this.festival = null; this.planned = ''; this.boxes = []; this.growth.clear(); this.fresh = false; this.checked = -1; this.version++; }

  /** All guests of every crowd, for the figure renderer. */
  get guests() { return this.crowd.guests.length ? [...this.market.guests, ...this.crowd.guests] : this.market.guests; }

  setTown(town: EventTown): void {
    this.town = town;
    const edited = this.planned !== '';
    this.planned = edited ? 'edited' : '';
    const G = makeGroundAt(town.grid, town.occ), stalls: Stall[] = [], spots: GuestSpot[] = [];
    for (const region of theme().props.wild ? [] : findPlazas(town.grid, town.occ).slice(0, MARKETS)) {
      const p = marketPlan(town.grid, town.nbrs, region, town.planted, theme().events.stalls);
      stalls.push(...p.stalls); spots.push(...p.spots);
    }
    const before = this.boxes;
    this.boxes = theme().props.wild ? [] : placeBoxes(town.grid, town.occ, town.buildings, town.decor ?? [], town.seed ?? 0, theme().events.boxes).map((b) => ({ ...b, z: G(b.x, b.y), stage: before.find((o) => o.id === b.id)?.stage ?? 0 }));
    this.fresh = true; // (growth is dated at the next update, which knows the hour)
    this.version++;
    for (const s of stalls) s.z = G(s.x, s.y);
    spots.splice(0, spots.length, ...spots.filter((s) => s.stay || clearOf(town, s)));
    for (const s of spots) s.z = G(s.x, s.y) - FEET;
    const sig = JSON.stringify([stalls.map((s) => [s.v, s.z]), spots.length]);
    if (sig === this.sig) return;
    this.sig = sig;
    this.plan = { stalls, spots };
    this.market.set(spots, (i) => wayIn(this.town!, spots[i]!, i), (a, b) => a === b || this.town!.nbrs[a]!.includes(b));
    this.stalls = this.open ? stalls : [];
    if (this.open) this.market.settle(); // (an edit during the market: no second walk-in)
    this.version++;
  }

  update(hour: number, dt: number): void {
    if (this.last >= 0 && hour < this.last - 12) this.day++; // (past midnight)
    this.last = hour;
    const now = this.day + hour / 24;
    if (this.fresh || Math.floor(now * 24) !== this.checked) {
      if (this.fresh) { this.growth.sync(this.boxes, now); this.fresh = false; }
      this.checked = Math.floor(now * 24);
      for (const b of this.boxes) { const stage = this.growth.stage(b.id, now); if (stage !== b.stage) { b.stage = stage; this.version++; } }
    }
    const open = (this.force.market ?? (marketDay(this.day) && marketHour(hour))) && this.plan.stalls.length > 0;
    if (open !== this.open) { this.open = open; this.stalls = open ? this.plan.stalls : []; this.version++; }
    this.market.update(dt, open && (this.force.market === true || hour < MARKET_LAST));
    this.celebrate(hour);
    this.crowd.update(dt, !!this.festival && (!!this.force.festival || hour < FESTIVAL_LAST));
  }

  /** Put up or take down the festival. */
  private celebrate(hour: number): void {
    const want = this.force.festival;
    const on = theme().props.wild ? false : want !== undefined ? want !== null : festivalDay(this.day) && festivalHour(hour);
    const key = on && this.town ? `${this.day}:${want ?? ''}` : '';
    if (key === this.planned) return;
    const edited = this.planned === 'edited';
    this.planned = key;
    const t = this.town;
    this.festival = key && t ? planFestival(t, makeGroundAt(t.grid, t.occ), Math.floor(this.day / FESTIVAL_EVERY), want ?? undefined) : null;
    this.version++;
    const f = this.festival;
    if (f) f.spots = f.spots.filter((s) => clearOf(t!, s));
    if (!f) { if (edited) this.crowd.clear(); return; } // (the evening's end: the crowd walks home)
    this.crowd.lanterns = f.kind === 'lantern';
    this.crowd.set(f.spots, (i) => wayIn(this.town!, f.spots[i]!, i), () => false);
    if (edited) this.crowd.settle();
  }

  /** Everybody in place at once (screenshots, tests). */
  settle(): void { if (this.open) this.market.settle(); if (this.festival) this.crowd.settle(); }

  /** Greeting bubbles raised by the crowds since the last call. */
  takeBubbles() { return [...this.market.events.splice(0), ...this.crowd.events.splice(0)]; }

  actor(key: number) { return this.market.actor(key) ?? this.crowd.actor(key); }
}
