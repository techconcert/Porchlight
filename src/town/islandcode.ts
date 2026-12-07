// Island codes (R7 #80, docs/specs/r7-80.md): the map seed plus everything the player (or Generate) put on it, packed, deflated and written as base64url.
// A code is untrusted input: sizes are capped, every number is range-checked, names are cleaned, and the contents must pass the building rules (Occupancy.sound).
import { MAX_FLOORS } from '../config';
import type { Grid } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { makeTerrain } from '../grid/terrain';
import { theme } from '../theme';
import { cleanName } from './names';

export const PREFIX = 'PL1-';
/** Caps on a code's text, on what it may inflate to, and on a name's bytes. */
export const MAX_CODE = 80_000, MAX_BYTES = 120_000, MAX_NAME_BYTES = 96;

export interface IslandState {
  seed: number;
  treeSeed: number;
  grid: Grid;
  occ: Occupancy;
  planted: Map<number, 0 | 1 | 2>;
  names: Map<number, string>;
  signs: Map<number, number>;
}

/** The code in a pasted text: a bare code or a link holding `#i=`. Null: not a code. */
export function extractCode(text: string): string | null {
  if (text.length > MAX_CODE + 2000) return null;
  const t = text.trim(), i = t.indexOf('#i='), code = i >= 0 ? t.slice(i + 3) : t;
  return code.length <= MAX_CODE && /^PL1-[A-Za-z0-9_-]+$/.test(code) ? code : null;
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

export async function encodeIsland(s: IslandState): Promise<string> {
  const { grid, occ } = s, V = grid.vertexCount, base = new Occupancy(grid, MAX_FLOORS, makeTerrain(grid, s.seed)), out: number[] = [];
  const u8 = (n: number) => out.push(n & 255), u16 = (n: number) => { u8(n >> 8); u8(n); }, u32 = (n: number) => { u16(n >>> 16); u16(n); };
  u8(1); u16(V); u32(s.seed); u32(s.treeSeed);
  const raw = Array.from({ length: V }, (_, v) => occ.raw(v));
  for (const c of raw) u8(+c.road | (+c.river << 1) | (+c.pier << 2) | (+c.generated << 3));
  for (const c of raw) u8(c.floors);
  raw.forEach((c, v) => u8(c.level - base.level(v)));
  raw.forEach((c, v) => {
    if (!c.floors) return;
    u16(c.shop); u16(c.gap);
    for (let l = 0; l < c.floors; l++) u8(occ.paint(v, l) + 1);
  });
  u16(s.planted.size);
  for (const [v, k] of s.planted) { u16(v); u8(k); }
  u16(s.names.size);
  for (const [v, name] of s.names) { const b = new TextEncoder().encode(name); u16(v); u8(b.length); for (const x of b) u8(x); }
  u16(s.signs.size);
  for (const [v, t] of s.signs) { u16(v); u8(t); }
  const z = await pipe(Uint8Array.from(out), new CompressionStream('deflate-raw'), MAX_BYTES);
  return PREFIX + btoa(String.fromCharCode(...z)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export interface Unpacked { seed: number; treeSeed: number; bytes: Uint8Array }

/** Inflate a code and read its header (the seed says which island to build before the rest can be read). Throws on anything else than a code. */
export async function unpack(text: string): Promise<Unpacked> {
  const code = extractCode(text);
  if (!code) throw new Error('not a code');
  const bin = atob(code.slice(PREFIX.length).replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = await pipe(Uint8Array.from(bin, (c) => c.charCodeAt(0)), new DecompressionStream('deflate-raw'), MAX_BYTES);
  if (bytes.length < 11 || bytes[0] !== 1) throw new Error('unknown version');
  const d = new DataView(bytes.buffer, bytes.byteOffset), seed = d.getUint32(3), treeSeed = d.getUint32(7);
  if (seed > 0x7fffffff || treeSeed > 0x7fffffff) throw new Error('bad seed');
  return { seed, treeSeed, bytes };
}

/** Write an unpacked code into `s`, whose grid is the one of its seed and whose occupancy and maps are fresh. Throws on any fault; `s` is then half written and must be thrown away. */
export function applyIsland({ bytes, treeSeed }: Unpacked, s: IslandState): void {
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
}
