// Island codes (R7 #80, docs/engine-notes.md): the map seed plus everything the player (or Generate) put on it.
// R8 #99: new codes are a bit stream in base32: seed, optional Generate seed, and only what differs from the island those seeds make by themselves. The old 'PL1-' deflate codes still load.
// R9-TS-13: a code can name its world. A code for any world but the Bay starts with an escape (the flag bits 00100, which no Release 8 code has: it would mean a wide Generate seed without a Generate seed)
// and the world's index in the registry list (4 bits; the list only ever grows at the end); a Bay code has no tag, so it stays what it was in Release 8 and old codes load into the Bay.
// A code is untrusted input: sizes are capped, every number is range-checked, names are cleaned, and the contents must pass the building rules (Occupancy.sound).
import { MAX_FLOORS, MAX_LEVEL } from '../config';
import { LAND, SHALLOW, vertexNeighbors, type Grid } from '../grid/grid';
import { Occupancy, type RawCell } from '../grid/occupancy';
import { levelsFor } from '../grid/worldgrid';
import { landOf, setLandKeeping } from './islands';
import { theme } from '../theme';
import { WORLDS, activeWorld, type WorldId } from '../theme/registry';
import { cleanName } from './names';
import { generateTown } from './generate';
import { forgetSpots, primeSpots } from './props';

export const PREFIX = 'PL1-';
/** Caps on a code's text, on what it may inflate to, and on a name's bytes. */
export const MAX_CODE = 80_000, MAX_BYTES = 120_000, MAX_NAME_BYTES = 96;

/** Bits of a new map seed and of a new Generate seed (a code spends one character per 5 bits). Longer seeds (up to 31 bits) still load. */
export const SEED_BITS = 25, GEN_BITS = 20;
export const newSeed = (bits = SEED_BITS) => 1 + Math.floor(Math.random() * (2 ** bits - 1));
/** Code characters (R8 #99): 2-9 and A-Z without I, L, O, plus 1. Typed I or L read as 1; case and spaces and dashes are ignored. */
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' + '1';

export interface IslandState {
  /** The world of the code (default: the active world). */
  world?: WorldId;
  seed: number;
  /** The seed of the last Generate (-1: none), so a code can say "this town" in a few characters. */
  gen: number;
  treeSeed: number;
  grid: Grid;
  occ: Occupancy;
  planted: Map<number, 0 | 1 | 2>;
  /** Story props by vertex (R15). */
  stories?: Map<number, number>;
  /** Vertices of the player's fields (worlds with a Field tool; absent or empty elsewhere). */
  fields?: Set<number>;
  names: Map<number, string>;
  signs: Map<number, number>;
}

/** The player's land in an archipelago code (#203): vertices whose land differs from the seed's, and land vertices whose height step does. */
export interface LandDiff { flip: number[]; step: [number, number][] }

/** Spaces, dashes and case do not matter in a new code; I and L are read as 1. */
const squeeze = (t: string) => t.replace(/[\s-]/g, '').toUpperCase().replace(/[IL]/g, '1');

/** The code in a pasted text: a bare code or a link holding `#i=`. Null: not a code. A new code comes back squeezed (no spaces or dashes, upper case). */
export function extractCode(text: string): string | null {
  if (text.length > MAX_CODE + 2000) return null;
  const t = text.trim(), i = t.indexOf('#i='), code = i >= 0 ? t.slice(i + 3) : t;
  if (code.length > MAX_CODE) return null;
  if (/^PL1-/i.test(code)) return /^PL1-[A-Za-z0-9_-]+$/.test(code) ? code : null;
  const q = squeeze(code);
  return q.length > 0 && q.length <= MAX_CODE && [...q].every((c) => ALPHA.includes(c)) ? q : null;
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream, cap: number): Promise<Uint8Array> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(stream as TransformStream<Uint8Array, Uint8Array>).getReader(), parts: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((n += value.length) > cap) { void reader.cancel(); throw new Error('too large'); }
    parts.push(value);
  }
  const out = new Uint8Array(n);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/** A code read as far as its header: the seeds say which island to build before the rest can be read. `v1` holds the inflated bytes, `v2` the bits and where the diff starts. */
export type Unpacked = { v: 1; world: WorldId; seed: number; gen: number; treeSeed: number; bytes: Uint8Array; arch?: undefined; old?: undefined } | { v: 2; world: WorldId; seed: number; gen: number; treeSeed: number; bits: Uint8Array; at: number; edits: boolean;
  /** An archipelago island (#203); absent in older codes, which keep the one-island layout. */
  arch?: LandDiff;
  /** Set by `readable` for a broken code of an older release: how to read it (see there). */
  old?: 'spots' | 'salvage' };

/** Raise and break the land of a fresh archipelago grid as a code says. Call before an Occupancy is made over the grid. */
export function applyLand(u: Unpacked, grid: Grid): void {
  const d = u.arch;
  if (!d || (!d.flip.length && !d.step.length)) return;
  if (!grid.islands) throw new Error('bad value: not an archipelago');
  const { land, step } = landOf(grid);
  for (const v of d.flip) { if (v >= grid.vertexCount || grid.boundary[v]) throw new Error('bad value'); land[v] = land[v] ? 0 : 1; }
  for (const [v, k] of d.step) { if (v >= grid.vertexCount) throw new Error('bad value'); step[v] = k; }
  setLandKeeping(grid, land, step);
}

/** The escape that precedes a world index. */
const TAG = 0b00100;

class BitWriter {
  bits: number[] = [];
  put(n: number, width: number): void { for (let i = width - 1; i >= 0; i--) this.bits.push(Math.floor(n / 2 ** i) & 1); }
  /** Elias gamma, n >= 1: the length in zeros, then n itself. */
  gamma(n: number): void { const k = Math.floor(Math.log2(n)); this.put(0, k); this.put(n, k + 1); }
  /** To a string of code characters, the last one padded with zeros. */
  text(): string {
    let out = '';
    for (let i = 0; i < this.bits.length; i += 5) { let n = 0; for (let j = 0; j < 5; j++) n = (n << 1) | (this.bits[i + j] ?? 0); out += ALPHA[n]; }
    return out;
  }
}

class BitReader {
  at: number;
  constructor(readonly bits: Uint8Array, at = 0) { this.at = at; }
  get(width: number): number {
    if (this.at + width > this.bits.length) throw new Error('cut short');
    let n = 0;
    for (let i = 0; i < width; i++) n = n * 2 + this.bits[this.at++]!;
    return n;
  }
  gamma(): number {
    let k = 0;
    while (this.get(1) === 0) if (++k > 30) throw new Error('bad value');
    return 2 ** k + this.get(k);
  }
}

const bitsFor = (n: number) => Math.ceil(Math.log2(n + 1));
const F = bitsFor(MAX_FLOORS);
const zig = (d: number) => (d < 0 ? -2 * d : 2 * d + 1), unzig = (z: number) => (z & 1 ? (z - 1) / 2 : -z / 2);
const sameCell = (a: RawCell, b: RawCell) => a.floors === b.floors && a.road === b.road && a.river === b.river && a.pier === b.pier && a.generated === b.generated && a.level === b.level && a.shop === b.shop && a.gap === b.gap;
const FLAGS = ['road', 'river', 'pier', 'generated'] as const;

/** The island the seeds alone make: terrain, then (gen >= 0) the Generate on the empty map. */
function baseline(grid: Grid, seed: number, gen: number): Occupancy {
  const occ = new Occupancy(grid, MAX_FLOORS, levelsFor(grid, seed));
  if (gen >= 0) generateTown(grid, occ, vertexNeighbors(grid), gen);
  return occ;
}

/** The code of `s`: written against the island its seed makes and against the one its last Generate seed makes, whichever is shorter wins (both are lossless). */
export async function encodeIsland(s: IslandState): Promise<string> {
  return encodeIslandNow(s);
}

/** The same without waiting: a page that is closing gets no further turn, and the autosave must be written before it goes (#252). */
export function encodeIslandNow(s: IslandState): string {
  const a = encodeAgainst(s, -1);
  if (s.gen < 0) return pretty(a);
  const b = encodeAgainst(s, s.gen);
  return pretty(b.bits.length < a.bits.length ? b : a);
}

/** Groups of 4 with a dash, for long codes only (reading aloud, line breaks); the dashes mean nothing. */
const pretty = (w: BitWriter) => { const t = w.text(); return t.length > 12 ? t.replace(/(.{4})(?=.)/g, '$1-') : t; };

function encodeAgainst(s: IslandState, gen: number): BitWriter {
  const { grid, occ } = s, V = grid.vertexCount, base = baseline(grid, s.seed, gen), w = new BitWriter(), pb = bitsFor(theme().palette.wallFamilies.length);
  const treeSeed = gen >= 0 ? gen : s.seed;
  const changed: number[] = [];
  for (let v = 0; v < V; v++) {
    const c = occ.raw(v);
    let paintDiff = false;
    for (let l = 0; l < c.floors; l++) if (occ.paint(v, l) !== base.paint(v, l)) paintDiff = true;
    if (paintDiff || !sameCell(c, base.raw(v))) changed.push(v);
  }
  const tubes = theme().build.tubes ? occ.tubeList() : [];
  const bridgeKey = (l: Occupancy['bridges']) => l.map((b) => `${b.a},${b.b},${+b.generated}`).join(';');
  const edits = changed.length > 0 || s.planted.size > 0 || !!s.fields?.size || s.names.size > 0 || s.signs.size > 0 || !!s.stories?.size || tubes.length > 0 || bridgeKey(occ.bridges) !== bridgeKey(base.bridges);
  const wideSeed = s.seed >= 2 ** SEED_BITS, wideGen = gen >= 2 ** GEN_BITS, id = s.world ?? activeWorld().id;
  if (id !== 'bay') { w.put(TAG, 5); w.put(WORLDS.findIndex((x) => x.id === id), 4); }
  if (grid.islands) w.put(TAG, 5); // (#203: a second escape marks the archipelago layout)
  w.put(+wideSeed, 1); w.put(+(gen >= 0), 1); w.put(+wideGen, 1); w.put(+(s.treeSeed !== treeSeed), 1); w.put(+edits, 1);
  w.put(s.seed, wideSeed ? 31 : SEED_BITS);
  if (gen >= 0) w.put(gen, wideGen ? 31 : GEN_BITS);
  if (s.treeSeed !== treeSeed) w.put(s.treeSeed, 31);
  if (grid.islands) {
    const { base: land0, baseStep } = grid.islands, now = landOf(grid), flip: number[] = [], step: number[] = [];
    for (let v = 0; v < V; v++) { if (now.land[v] !== land0[v]) flip.push(v); if (now.land[v] && now.step[v] !== baseStep[v]) step.push(v); }
    w.gamma(flip.length + 1);
    let p = -1;
    for (const v of flip) { w.gamma(v - p); p = v; }
    w.gamma(step.length + 1);
    p = -1;
    for (const v of step) { w.gamma(v - p); p = v; w.gamma(zig(now.step[v]!) + 1); }
  }
  if (!edits) return w;
  w.gamma(changed.length + 1);
  let prev = -1;
  for (const v of changed) {
    const c = occ.raw(v), o = base.raw(v);
    w.gamma(v - prev); prev = v;
    for (const f of FLAGS) w.put(+(c[f] !== o[f]), 1);
    let paint = false;
    for (let l = 0; l < c.floors; l++) if (occ.paint(v, l) !== base.paint(v, l)) paint = true;
    const more = [c.floors !== o.floors, c.level !== o.level, c.shop !== o.shop, c.gap !== o.gap, paint];
    w.put(+more.some(Boolean), 1);
    if (!more.some(Boolean)) continue;
    for (const m of more) w.put(+m, 1);
    if (more[0]) w.put(c.floors, F);
    if (more[1]) w.gamma(zig(c.level - o.level) + 1);
    if (more[2]) w.put(c.shop, MAX_FLOORS);
    if (more[3]) w.put(c.gap, MAX_FLOORS);
    if (more[4]) for (let l = 0; l < c.floors; l++) { const d = occ.paint(v, l) !== base.paint(v, l); w.put(+d, 1); if (d) w.put(occ.paint(v, l) + 1, pb); }
  }
  const list = <T>(map: Map<number, T>, one: (x: T) => void) => {
    w.gamma(map.size + 1);
    let p = -1;
    for (const [v, x] of [...map].sort((a, b) => a[0] - b[0])) { w.gamma(v - p); p = v; one(x); }
  };
  list(s.planted, (k) => w.put(k, 2));
  list(s.names, (name) => { const b = new TextEncoder().encode(name); w.gamma(b.length); for (const x of b) w.put(x, 8); });
  list(s.signs, (t) => w.put(t, 6));
  const props = !!s.stories?.size; // (the props come last: the lists before them are then there, maybe empty)
  if (s.fields?.size || ((tubes.length || props) && theme().sites?.buildable)) list(new Map([...(s.fields ?? [])].map((v) => [v, 0] as const)), () => {}); // (a fifth list only when there are fields: every other code is unchanged; with tubes it is there, maybe empty, so the reader knows where they start)
  if (tubes.length || (props && theme().build.tubes)) list(new Map(tubes), (m) => w.put(m, theme().build.tubes!.maxLevel)); // (R13: a sixth list only in a world with tubes, only when there are some)
  if (grid.islands) { w.gamma(occ.bridges.length + 1); for (const b of occ.bridges) { w.gamma(b.a + 1); w.gamma(b.b + 1); w.put(+b.generated, 1); } }
  if (props) list(s.stories!, (i) => w.put(i, 4));
  return w;
}

/** Read a code and its header. Throws on anything else than a code. */
export async function unpack(text: string): Promise<Unpacked> {
  const code = extractCode(text);
  if (!code) throw new Error('not a code');
  if (/^PL1-/i.test(code)) {
    const bin = atob(code.slice(PREFIX.length).replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = await pipe(Uint8Array.from(bin, (c) => c.charCodeAt(0)), new DecompressionStream('deflate-raw'), MAX_BYTES);
    if (bytes.length < 11 || bytes[0] !== 1) throw new Error('unknown version');
    const d = new DataView(bytes.buffer, bytes.byteOffset), seed = d.getUint32(3), treeSeed = d.getUint32(7);
    if (seed > 0x7fffffff || treeSeed > 0x7fffffff) throw new Error('bad seed');
    return { v: 1, world: 'bay', seed, gen: -1, treeSeed, bytes };
  }
  const bits = new Uint8Array(code.length * 5);
  for (let i = 0; i < code.length; i++) { const n = ALPHA.indexOf(code[i]!); for (let j = 0; j < 5; j++) bits[i * 5 + j] = (n >> (4 - j)) & 1; }
  const r = new BitReader(bits);
  let world: WorldId = 'bay';
  if (r.get(5) === TAG) { const w = WORLDS[r.get(4)]; if (!w) throw new Error('bad value: unknown world'); world = w.id; } else r.at = 0;
  const mark = r.at, isArch = r.get(5) === TAG;
  if (!isArch) r.at = mark;
  const wideSeed = r.get(1), hasGen = r.get(1), wideGen = r.get(1), ownTree = r.get(1), edits = r.get(1) === 1;
  const seed = r.get(wideSeed ? 31 : SEED_BITS), gen = hasGen ? r.get(wideGen ? 31 : GEN_BITS) : -1, treeSeed = ownTree ? r.get(31) : gen >= 0 ? gen : seed;
  let arch: LandDiff | undefined;
  if (isArch) {
    arch = { flip: [], step: [] };
    const count = () => { const n = r.gamma() - 1; if (n > 20000) throw new Error('bad value'); return n; };
    for (let i = count(), p = -1; i > 0; i--) arch.flip.push((p += r.gamma()));
    for (let i = count(), p = -1; i > 0; i--) { p += r.gamma(); const k = unzig(r.gamma() - 1); if (Math.abs(k) > 20) throw new Error('bad value'); arch.step.push([p, k]); }
  }
  if (!edits && bits.length - r.at >= 5) throw new Error('trailing bits');
  return { v: 2, world, seed, gen, treeSeed, bits, at: r.at, edits, arch };
}

/**
 * How to read `u`: tried on a spare state from `spare` (a fresh grid with `applyLand`, empty maps) each time. Returns what `applyIsland` then takes; throws when it cannot be read.
 *
 * Before d2f7d87 (Release 16 too) an archipelago town that was generated and then raised or broken was written against a town with the grove spots of the earlier land, and a fresh load refused it.
 * Only such a code (generated, land edited, edits) gets two more tries after the normal reading failed: 'spots' rebuilds the grove spots of the unedited land, which restores the town exactly when Generate
 * ran on that land; 'salvage' (Generate ran on land already edited, which no code holds) reads the same bits and drops the cells that are then unsound, if they are few.
 */
export function readable(u: Unpacked, spare: () => IslandState): Unpacked {
  const tries: Unpacked[] = u.v === 2 && u.gen >= 0 && u.edits && u.arch?.flip.length ? [u, { ...u, old: 'spots' }, { ...u, old: 'salvage' }] : [u];
  let first: unknown;
  for (const t of tries) {
    try { applyIsland(t, spare()); return t; } catch (e) { first ??= e; }
  }
  throw first;
}

/** Write an unpacked code into `s`, whose grid is the one of its seed and whose occupancy and maps are fresh. Throws on any fault; `s` is then half written and must be thrown away. */
export function applyIsland(u: Unpacked, s: IslandState): void {
  if (u.v === 1) return applyV1(u, s);
  const { grid, occ } = s, V = grid.vertexCount, r = new BitReader(u.bits, u.at), pb = bitsFor(theme().palette.wallFamilies.length);
  const check = (ok: boolean) => { if (!ok) throw new Error('bad value'); };
  const salvage = u.old === 'salvage';
  if (u.gen >= 0) {
    const nbrs = vertexNeighbors(grid);
    if (u.old === 'spots') primeSpots(grid, nbrs, u.gen, Uint8Array.from(grid.islands!.base, (l) => (l ? LAND : SHALLOW)));
    try { generateTown(grid, occ, nbrs, u.gen); } finally { if (u.old) forgetSpots(grid); }
  }
  if (u.edits) {
    const n = r.gamma() - 1;
    check(n <= V);
    let v = -1;
    for (let i = 0; i < n; i++) {
      v += r.gamma();
      check(v < V);
      const c = occ.raw(v), flags = FLAGS.map(() => r.get(1)), floors0 = c.floors;
      FLAGS.forEach((f, k) => { if (flags[k]) c[f] = !c[f]; });
      const paints: [number, number][] = [];
      if (r.get(1)) {
        const more = [0, 1, 2, 3, 4].map(() => r.get(1));
        if (more[0]) c.floors = r.get(F);
        if (more[1]) c.level += unzig(r.gamma() - 1);
        if (more[2]) c.shop = r.get(MAX_FLOORS);
        if (more[3]) c.gap = r.get(MAX_FLOORS);
        if (salvage) c.level = Math.max(1, Math.min(MAX_LEVEL, c.level)); // (a difference from another cell than the writer's)
        check(c.floors <= occ.maxFloors && c.level >= 1 && c.level <= 255);
        if (more[4]) for (let l = 0; l < c.floors; l++) if (r.get(1)) { const p = r.get(pb) - 1; check(p < theme().palette.wallFamilies.length); paints.push([l, p]); }
      }
      occ.setRaw(v, c);
      if (c.floors !== floors0) for (let l = c.floors; l < occ.maxFloors; l++) occ.setPaint(v, l, -1);
      for (const [l, p] of paints) occ.setPaint(v, l, p);
    }
    if (salvage) dropUnsound(occ, V);
    check(occ.sound());
    const list = (read: (v: number) => void) => { const n = r.gamma() - 1; check(n <= V); let p = -1; for (let i = 0; i < n; i++) { p += r.gamma(); check(p < V); read(p); } };
    list((v) => { const k = r.get(2); check(k <= 2); s.planted.set(v, k as 0 | 1 | 2); });
    list((v) => {
      const n = r.gamma();
      check(n <= MAX_NAME_BYTES);
      const b = Uint8Array.from({ length: n }, () => r.get(8)), name = cleanName(new TextDecoder().decode(b));
      if (name) s.names.set(v, name);
    });
    list((v) => { const t = r.get(6); check(t < theme().trades.trades.length); s.signs.set(v, t); });
    if (theme().sites?.buildable && u.bits.slice(r.at).some((b) => b === 1)) list((v) => { (s.fields ??= new Set()).add(v); }); // (older codes end after the signs: only padding zeros are left; a gamma code always holds a 1)
    const tubes = theme().build.tubes;
    if (tubes && u.bits.slice(r.at).some((b) => b === 1)) {
      list((v) => { const m = r.get(tubes.maxLevel); check(m > 0); occ.setTubes(v, m); });
      check(occ.tubesSound(tubes.maxLevel));
    }
    if (u.arch) {
      occ.removeBridges(() => true);
      const n = r.gamma() - 1;
      check(n <= 200);
      for (let i = 0; i < n; i++) {
        const a = r.gamma() - 1, b = r.gamma() - 1, generated = r.get(1) === 1;
        check(a < V && b < V && a !== b);
        if (salvage && (grid.terrain[a] !== LAND || grid.terrain[b] !== LAND)) continue;
        check(grid.terrain[a] === LAND && grid.terrain[b] === LAND);
        occ.bridges.push({ a, b, generated });
        occ.bridgeVersion++;
      }
    }
    const kit = theme().stories;
    if (kit && u.bits.slice(r.at).some((b) => b === 1)) list((v) => { const k = r.get(4); check((k & 7) < kit.props.length); (s.stories ??= new Map()).set(v, k); });
  } else check(occ.sound());
  check(u.bits.length - r.at < 5 && u.bits.slice(r.at).every((b) => b === 0)); // (only the padding of the last character is left)
  s.treeSeed = u.treeSeed;
  s.gen = u.gen;
}

/** The most cells a salvaged town may lose: more than this and the code is damaged, not merely old. */
const MAX_DROPPED = 40;
function dropUnsound(occ: Occupancy, V: number): void {
  const before = Array.from({ length: V }, (_, v) => JSON.stringify(occ.raw(v)));
  occ.prune();
  if (before.filter((c, v) => c !== JSON.stringify(occ.raw(v))).length > MAX_DROPPED) throw new Error('bad value');
}

function applyV1({ bytes, treeSeed }: Extract<Unpacked, { v: 1 }>, s: IslandState): void {
  const { grid, occ } = s, V = grid.vertexCount;
  let at = 1;
  const u8 = () => { if (at >= bytes.length) throw new Error('cut short'); return bytes[at++]!; };
  const u16 = () => (u8() << 8) | u8();
  const check = (ok: boolean) => { if (!ok) throw new Error('bad value'); };
  if (u16() !== V) throw new Error('another island shape');
  at += 8;
  const flags = Array.from({ length: V }, u8), floors = Array.from({ length: V }, u8), level = Array.from({ length: V }, u8);
  for (let v = 0; v < V; v++) {
    const f = flags[v]!, n = floors[v]!, l = occ.level(v) + ((level[v]! << 24) >> 24);
    check(f < 16 && n <= occ.maxFloors && l >= 1 && l <= 255);
    const shop = n ? u16() : 0, gap = n ? u16() : 0;
    occ.setRaw(v, { floors: n, road: !!(f & 1), river: !!(f & 2), pier: !!(f & 4), generated: !!(f & 8), level: l, shop, gap });
    for (let i = 0; i < n; i++) { const p = u8() - 1; check(p >= -1 && p < theme().palette.wallFamilies.length); occ.setPaint(v, i, p); }
  }
  check(occ.sound());
  const entries = (read: (v: number) => void) => { const n = u16(); check(n <= V); for (let i = 0; i < n; i++) { const v = u16(); check(v < V); read(v); } };
  entries((v) => { const k = u8(); check(k <= 2); s.planted.set(v, k as 0 | 1 | 2); });
  entries((v) => {
    const n = u8();
    check(n <= MAX_NAME_BYTES && at + n <= bytes.length);
    const name = cleanName(new TextDecoder().decode(bytes.subarray(at, (at += n))));
    if (name) s.names.set(v, name);
  });
  entries((v) => { const t = u8(); check(t < theme().trades.trades.length); s.signs.set(v, t); });
  check(at === bytes.length);
  s.treeSeed = treeSeed;
  s.gen = -1;
}
