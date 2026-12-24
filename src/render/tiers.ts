import { BufferGeometry, Float32BufferAttribute, Mesh, type Material } from 'three';

/**
 * Distance tiers (docs/visual-guide.md 5.2): every quad column (a quad and the floors stacked on it) shows tier 0 (full detail), 1 (mid) or 2 (far).
 * Tier 2 is always resident in the chunk meshes; tiers 0 and 1 are merged into one near mesh each.
 */

/** Merged cell geometry of one quad column at one tier, world coordinates. */
export interface QGeo { pos: Float32Array; nor: Float32Array; col: Float32Array; lit: Float32Array; bid: Float32Array; sm: Float32Array; srf: Float32Array; suv: Float32Array;
  /** Tier 2 buildings: vertices of the main part; the small parts (timber, rails, shutters and the like) follow. Undefined when there are none. */
  core?: number }
/** Vertex attributes of a QGeo: [geometry attribute name, key, item size]. */
export const QATTRS = [['position', 'pos', 3], ['normal', 'nor', 3], ['color', 'col', 3], ['lit', 'lit', 1], ['bid', 'bid', 1], ['sm', 'sm', 1], ['srf', 'srf', 1], ['suv', 'suv', 2]] as const;
export const vertsOf = (g: QGeo) => g.pos.length / 3;

export interface TierCfg {
  /** Ring radii (world units from the camera) of tier 0 and tier 1. */
  r0: number; r1: number;
  /** Hysteresis: a column that holds a tier keeps it until the distance passes the ring radius by this fraction. */
  hyst: number;
  /** Most building cells (quad x floor) shown at tier 0 and tier 1 at once; the nearest columns win. */
  cap0: number; cap1: number;
}

/**
 * Tier per quad column from its distance to the camera (`dist`), its number of building cells (`cells`, 0 = nothing built, always tier 2) and the tier
 * it holds now (`prev`). Rings with hysteresis, then the caps: nearest first, a column that does not fit drops to the next tier.
 */
export function assignTiers(dist: ArrayLike<number>, cells: ArrayLike<number>, prev: ArrayLike<number>, cfg: TierCfg): Uint8Array {
  const n = dist.length, out = new Uint8Array(n).fill(2), h = cfg.hyst, order: number[] = [];
  const inside = (q: number, t: number, r: number) => dist[q]! < r * (prev[q]! <= t ? 1 + h : 1 - h);
  for (let q = 0; q < n; q++) if (cells[q]! > 0 && inside(q, 1, cfg.r1)) order.push(q);
  const key = (q: number) => dist[q]! * (prev[q]! === 0 ? 1 - h : 1); // under a cap the current tier 0 columns count as a bit closer
  order.sort((a, b) => key(a) - key(b));
  let used0 = 0, used1 = 0, full0 = false, full1 = false;
  for (const q of order) {
    const c = cells[q]!;
    if (!full0 && inside(q, 0, cfg.r0)) { if (used0 + c <= cfg.cap0) { out[q] = 0; used0 += c; continue; } full0 = true; }
    if (!full1) { if (used1 + c <= cfg.cap1) { out[q] = 1; used1 += c; } else full1 = true; }
  }
  return out;
}

/** One merged mesh with preallocated buffers: `set` copies the parts in and draws exactly them (buffers grow by half when needed). */
export class NearMesh {
  readonly mesh: Mesh;
  private geo = new BufferGeometry();
  private cap = 0;
  private held: QGeo[] = [];
  count = 0;
  constructor(material: Material, cast: boolean) {
    // (the attributes are there while still empty: without normals the start-up compile builds a flat-shaded shader that is never used)
    for (const [name, , size] of QATTRS) this.geo.setAttribute(name, new Float32BufferAttribute(new Float32Array(0), size));
    this.mesh = new Mesh(this.geo, material);
    this.mesh.castShadow = cast; this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false; this.mesh.raycast = () => {}; // picking uses the far copy
    this.mesh.visible = false;
  }

  set(parts: QGeo[]): void {
    let n = 0;
    for (const p of parts) n += vertsOf(p);
    const grown = n > this.cap || !this.cap;
    if (grown) {
      this.cap = Math.max(4096, Math.ceil(n * 1.5));
      this.geo.dispose();
      for (const [name, , size] of QATTRS) this.geo.setAttribute(name, new Float32BufferAttribute(new Float32Array(this.cap * size), size));
    }
    // Only from the first part that changed: what stands before it is in the buffers (and on the GPU) already, and copying a whole town after one click is felt.
    let same = 0, from = 0;
    while (!grown && same < parts.length && parts[same] === this.held[same]) from += vertsOf(parts[same++]!);
    this.held = parts.slice();
    for (const [name, key, size] of QATTRS) {
      const a = this.geo.getAttribute(name) as Float32BufferAttribute, arr = a.array as Float32Array;
      let o = from * size;
      for (let i = same; i < parts.length; i++) { arr.set(parts[i]![key], o); o += parts[i]![key].length; }
      const start = Math.min(from * size, a.updateRanges[0]?.start ?? Infinity); // (a set since the last frame drawn is not on the GPU yet)
      a.clearUpdateRanges(); a.addUpdateRange(start, n * size - start); if (n > from) a.needsUpdate = true;
    }
    this.count = n;
    this.geo.setDrawRange(0, n);
    this.mesh.visible = n > 0;
  }

  dispose(): void { this.geo.dispose(); }
}
