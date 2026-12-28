// The buildings of shells.ts and domes.ts in pieces (#255). One piece is what a roof region has inside one square of the plan, so an edit rebuilds only the squares it changed, over several frames. All pieces of one
// material share one mesh (a pool: one draw call, filled and freed in place, only the changed part uploaded). The finest level of detail is built only near the camera and dropped again.
import { Box3, BufferAttribute, BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Frustum, Mesh, Uint32BufferAttribute, Vector3, type Material } from 'three';
import { chooseRing } from './budget';

/** Side of a square of the plan. Shells take larger ones: painting any window of a region costs a walk over all of it. */
export const SQ = 4, SHELL_SQ = 12;
/** A window of the plan: what lies in it is built. Windows that tile the plane give everything exactly once. */
export interface Win { x0: number; x1: number; z0: number; z1: number; has: (x: number, z: number) => boolean }
export const windowOf = (i: number, j: number, size = SQ): Win => ({ x0: i * size, x1: (i + 1) * size, z0: j * size, z1: (j + 1) * size, has: (x, z) => Math.floor(x / size) === i && Math.floor(z / size) === j });
export const squareKey = (x: number, z: number, size = SQ) => `${Math.floor(x / size)},${Math.floor(z / size)}`;

/** A small running hash of numbers, for "did this piece change". */
export const mix = (h: number, v: number) => Math.imul(h ^ (v | 0), 16777619) >>> 0;

export interface Slot { at: number; n: number; ix: Uint16Array | Uint32Array; count: number }

/** An empty geometry, with the two attributes every pool has: a material built for one without normals is another shader. */
function blank(): BufferGeometry {
  const g = new BufferGeometry();
  for (const n of ['position', 'normal']) g.setAttribute(n, new Float32BufferAttribute(9, 3));
  g.setDrawRange(0, 0);
  return g;
}

/** One mesh that holds many geometries of the same attributes, added and removed in place. */
export class Pool {
  readonly mesh: Mesh;
  private cap = 0;
  private top = 0;
  /** Freed vertex ranges [start, length], in order. */
  private gaps: [number, number][] = [];
  private drawn = 0;
  constructor(material: Material, order: number) {
    this.mesh = new Mesh(blank(), material);
    this.mesh.renderOrder = order; this.mesh.frustumCulled = false; this.mesh.raycast = () => {};
  }
  private alloc(n: number): number {
    for (let i = 0; i < this.gaps.length; i++) {
      const g = this.gaps[i]!;
      if (g[1] < n) continue;
      const at = g[0];
      g[0] += n; g[1] -= n;
      if (!g[1]) this.gaps.splice(i, 1);
      return at;
    }
    const at = this.top;
    this.top += n;
    return at;
  }
  /** Larger buffers (a new geometry: the old one's GPU memory is let go). */
  private grow(need: number, like: BufferGeometry): void {
    const old = this.mesh.geometry, g = new BufferGeometry(), cap = Math.ceil(need * 1.15) + 60_000;
    for (const [name, a] of Object.entries(like.attributes) as [string, BufferAttribute][]) {
      const arr = new (a.array.constructor as new (n: number) => Float32Array)(cap * a.itemSize), was = old.getAttribute(name) as BufferAttribute | undefined;
      if (was) arr.set(was.array as Float32Array);
      g.setAttribute(name, new BufferAttribute(arr, a.itemSize, a.normalized).setUsage(DynamicDrawUsage));
    }
    if (old.index) g.setIndex(old.index);
    g.setDrawRange(old.drawRange.start, old.drawRange.count);
    old.index = null;
    old.dispose();
    this.mesh.geometry = g;
    this.cap = cap;
  }
  add(part: BufferGeometry): Slot {
    const n = part.getAttribute('position').count, at = this.alloc(n), count = part.index!.count;
    if (this.top > this.cap) this.grow(this.top, part);
    for (const [name, a] of Object.entries(part.attributes) as [string, BufferAttribute][]) {
      const to = this.mesh.geometry.getAttribute(name) as BufferAttribute;
      (to.array as Float32Array).set(a.array as Float32Array, at * a.itemSize);
      to.addUpdateRange(at * a.itemSize, n * a.itemSize);
      to.needsUpdate = true;
    }
    const src = part.index!.array, ix = n <= 65536 ? Uint16Array.from(src) : Uint32Array.from(src);
    return { at, n, ix, count };
  }
  remove(s: Slot): void {
    const g = this.gaps;
    let i = 0;
    while (i < g.length && g[i]![0] < s.at) i++;
    g.splice(i, 0, [s.at, s.n]);
    if (i + 1 < g.length && s.at + s.n === g[i + 1]![0]) { g[i]![1] += g[i + 1]![1]; g.splice(i + 1, 1); }
    if (i > 0 && g[i - 1]![0] + g[i - 1]![1] === s.at) { g[i - 1]![1] += g[i]![1]; g.splice(i, 1); i--; }
    const last = g[g.length - 1];
    if (last && last[0] + last[1] === this.top) { this.top = last[0]; g.pop(); }
  }
  /** Rewrite the index to draw these slots. */
  draw(slots: Slot[]): void {
    let total = 0;
    for (const s of slots) total += s.count;
    const geo = this.mesh.geometry;
    let ix = geo.index;
    if (total && (!ix || ix.array.length < total)) { // (it only grows, by half: the few buffers it leaves behind go with their attributes)
      ix = new Uint32BufferAttribute(new Uint32Array(Math.ceil(total * 1.5)), 1).setUsage(DynamicDrawUsage);
      geo.setIndex(ix);
    }
    if (total) {
      const arr = ix!.array as Uint32Array;
      let n = 0;
      for (const s of slots) { const a = s.ix, at = s.at; for (let i = 0; i < a.length; i++) arr[n++] = a[i]! + at; }
      ix!.clearUpdateRanges(); ix!.addUpdateRange(0, total); ix!.needsUpdate = true;
    }
    this.drawn = total;
    geo.setDrawRange(0, total);
  }
  get triangles(): number { return this.drawn / 3; }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.geometry = blank(); this.cap = this.top = this.drawn = 0; this.gaps = []; }
}

/** What one region has inside one square: `sig` changes when its geometry would; `build` makes one level of detail, one geometry (or none) for each pool. */
export interface Piece { id: string; sig: string; box: Box3; build: (lod: 0 | 1 | 2) => (BufferGeometry | null)[] }

/** `stale`: what is shown until the piece is built again (one slot for each pool, or several such sets taken over from pieces that are gone). */
interface Rec { p: Piece; levels: ((Slot | null)[] | undefined)[]; stale: (Slot | null)[] | null; tier: number; show: number }

/** How far a packed town may pull its rings in, gentlest first: the near and mid ring as shares of their normal size (near 0: even the closest block takes the middle level; the far level never comes close). */
const RINGS: [near: number, mid: number][] = [[1, 1], [0.7, 0.7], [0.5, 0.5], [0, 0.7], [0, 0.35]];
/** Milliseconds a frame may spend building, and the longer slice taken at the edit itself. */
const FRAME = 12, AT_EDIT = 40;

/** The pieces of a town in their pools: what is built, when, and which level of each is drawn. The rings pull in when the pieces in view would cost more than `update` allows them (#247, #250). */
export function createChunks(pools: Pool[], near: number, mid: number, rings = RINGS) {
  const recs = new Map<string, Rec>();
  let ring = 0, changed = false;
  let plan: Generator<void, Piece[]> | null = null;
  const eye = new Vector3(), frustum = new Frustum();
  let seen = false;
  const free = (slots: (Slot | null)[] | null | undefined) => { slots?.forEach((s, i) => { if (s) pools[i % pools.length]!.remove(s); }); };
  const wantTier = (r: Rec, k: number) => {
    const d = seen ? r.p.box.distanceToPoint(eye) : near * 1.5, h = (t: number) => (r.tier <= t ? 1.05 : 0.95);
    return d < near * rings[k]![0] * h(0) ? 0 : d < mid * rings[k]![1] * h(1) ? 1 : 2;
  };
  const build = (r: Rec, lod: 0 | 1 | 2) => {
    r.levels[lod] = r.p.build(lod).map((g, i) => (g ? pools[i]!.add(g) : null));
    free(r.stale); r.stale = null; changed = true;
  };

  /** What a piece shows now, taken from it (the rest is let go). */
  function lift(r: Rec): (Slot | null)[] | null {
    const keep = r.stale ?? (r.show >= 0 ? r.levels[r.show] : r.levels[1]) ?? null;
    r.levels.forEach((l) => { if (l !== keep) free(l); });
    r.levels = [undefined, undefined, undefined]; r.stale = null;
    return keep;
  }

  /** Take the new pieces: unchanged ones keep what is built, changed ones show the old until rebuilt, and so does a new one where an old one stood (no hole while it waits). */
  function take(pieces: Piece[]): void {
    const next = new Set(pieces.map((p) => p.id)), gone = new Map<string, (Slot | null)[]>(), square = (id: string) => id.slice(id.indexOf('|') + 1);
    for (const [id, r] of recs) {
      if (next.has(id)) continue;
      const k = square(id), l = lift(r);
      if (l) gone.set(k, [...(gone.get(k) ?? []), ...l]);
      recs.delete(id); changed = true;
    }
    for (const p of pieces) {
      let r = recs.get(p.id);
      if (r?.p.sig === p.sig) { r.p = p; continue; }
      if (!r) recs.set(p.id, (r = { p, levels: [undefined, undefined, undefined], stale: null, tier: 1, show: -1 }));
      else r.stale = lift(r);
      const old = gone.get(square(p.id));
      if (old) { r.stale = [...(r.stale ?? []), ...old]; gone.delete(square(p.id)); }
      r.p = p; r.show = -1; changed = true;
    }
    for (const l of gone.values()) free(l);
  }

  /**
   * Build what is missing until `ms` have passed (at least one thing): changed pieces first, then each piece's wanted level and the other middle and far ones, then the near one; nearest first, in view first.
   * `opening` (an empty map): every far level and the middle ones within their ring, so the first picture can already leave the back of a large town at the far level (#247: it was all drawn at the middle one until built).
   */
  function work(ms: number, opening = false): void {
    const end = performance.now() + ms;
    if (plan) {
      for (;;) {
        const s = plan.next();
        if (s.done) { plan = null; take(s.value); break; }
        if (performance.now() >= end) return;
      }
    }
    const queue: [number, Rec, 0 | 1 | 2][] = [];
    for (const r of recs.values()) {
      const t = wantTier(r, ring), d = seen ? r.p.box.distanceToPoint(eye) + (frustum.intersectsBox(r.p.box) ? 0 : 1000) : 0;
      if (r.stale) queue.push([d - 1e6, r, t]);
      for (const l of (opening && t === 2 ? [2] : [1, 2]) as (1 | 2)[]) if (!r.levels[l] && !(r.stale && l === t)) queue.push([d + (l === t ? 0 : l * 1e4), r, l]);
      if (t === 0 && !r.levels[0] && !r.stale) queue.push([d, r, 0]);
    }
    queue.sort((a, b) => a[0] - b[0]);
    for (const [, r, l] of queue) {
      if (!r.levels[l]) build(r, l);
      if (performance.now() >= end) return;
    }
  }

  /** Choose each piece's level and rewrite the pools' indices if anything changed. */
  function select(allow: number): void {
    const cost = (k: number) => {
      let n = 0;
      for (const r of recs.values()) {
        if (!frustum.intersectsBox(r.p.box)) continue;
        const t = wantTier(r, k), l = r.levels[t] ?? r.levels[1] ?? r.levels[2];
        for (const s of l ?? []) if (s) n += s.count * (t === 0 && !r.levels[0] ? 3.5 : 1);
      }
      return n / 3;
    };
    ring = chooseRing(ring, rings.length, cost, allow);
    for (const r of recs.values()) {
      r.tier = wantTier(r, ring);
      // (the near level of a piece far off is let go)
      if (r.levels[0] && r.p.box.distanceToPoint(eye) > near * 1.6) { free(r.levels[0]); r.levels[0] = undefined; changed = true; }
      let show = -1;
      if (frustum.intersectsBox(r.p.box)) show = r.levels[r.tier] ? r.tier : r.stale ? 3 : [1, 2, 0].find((l) => r.levels[l]) ?? -1;
      if (show !== r.show) { r.show = show; changed = true; }
    }
    if (!changed) return;
    changed = false;
    const lists: Slot[][] = pools.map(() => []);
    for (const r of recs.values()) {
      if (r.show < 0) continue;
      (r.show === 3 ? r.stale : r.levels[r.show])?.forEach((s, i) => { if (s) lists[i % pools.length]!.push(s); });
    }
    pools.forEach((p, i) => p.draw(lists[i]!));
  }

  return {
    /** The town changed: `steps` plans the new pieces. Onto an empty map they are built whole; an edit is taken up over the next frames. */
    set(steps: Generator<void, Piece[]>): void {
      plan = steps;
      // (onto an empty map only the middle level at once: the far one, and the near one, follow over the next frames)
      if (recs.size) work(AT_EDIT); else work(Infinity, true);
    },
    /** `allow`: the triangles the pieces may take of this picture (render/budget.ts). */
    update(at: Vector3, view: Frustum, allow: number): void {
      eye.copy(at); frustum.copy(view); seen = true;
      work(FRAME);
      select(allow);
    },
    /** Triangles of the pieces as drawn. */
    get triangles(): number { let n = 0; for (const p of pools) n += p.triangles; return n; },
    /** Is anything still to be built for the view? (tests and screenshots) */
    get pending(): number {
      let n = plan ? 1 : 0;
      for (const r of recs.values()) if (r.stale || !r.levels[1] || !r.levels[2] || (r.tier === 0 && !r.levels[0])) n++;
      return n;
    },
    clear(): void { plan = null; ring = 0; recs.clear(); for (const p of pools) p.dispose(); },
  };
}
