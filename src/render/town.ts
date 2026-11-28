import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshLambertMaterial, type Scene } from 'three';
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { buildingTemplate, groundTemplate, SLOT, type Template } from '../modules/build';
import { pickModule, type States } from '../modules/select';
import { CHUNK_SIZE, FLOOR_HEIGHT, PALETTE } from '../config';

interface Geo { pos: number[]; nor: number[]; col: number[] }
const newGeo = (): Geo => ({ pos: [], nor: [], col: [] });
interface Chunk { quads: number[]; mesh: Mesh | null; dirty: boolean }
interface Anim { mesh: Mesh; t0: number; dur: number; add: boolean; cells: number[] }

const rgb = (hex: number) => new Color(hex).toArray() as [number, number, number];
const FIXED: Record<number, [number, number, number]> = {
  [SLOT.TRIM]: rgb(PALETTE.trim), [SLOT.GLASS]: rgb(PALETTE.glass), [SLOT.DOOR]: rgb(PALETTE.door),
  [SLOT.SHUTTER]: rgb(PALETTE.shutter), [SLOT.CHIMNEY]: rgb(PALETTE.chimney), [SLOT.ROAD]: rgb(PALETTE.road),
  [SLOT.SIDEWALK]: rgb(PALETTE.sidewalk), [SLOT.CURB]: rgb(PALETTE.curb),
};

/** Small integer hash: stable per (a, b), so variants never change when neighbours are edited. */
export function hash(a: number, b: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return h >>> 0;
}

const easeOutBack = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;

/**
 * Renders the town: for every quad, a ground slot plus one building slot per level, each
 * resolved from its 4 corner states and deformed onto the quad. All cells of a chunk are
 * merged into one mesh; only chunks touched by an edit are rebuilt. The cells an edit
 * changes animate as a small separate mesh (pop-in / pop-out) and merge back afterwards.
 */
export class Town {
  readonly group = new Group();
  private readonly chunks: Chunk[] = [];
  private readonly chunkOf: number[];
  private readonly slots: number;
  private readonly excluded = new Set<number>();
  private readonly anims: Anim[] = [];
  private readonly cache = new Map<string, Template>();
  private readonly wallRgb: [number, number, number][];
  private readonly roofRgb: [number, number, number][];
  private readonly material = new MeshLambertMaterial({ vertexColors: true });

  constructor(private readonly grid: Grid, private readonly occ: Occupancy, scene: Scene) {
    scene.add(this.group);
    this.slots = occ.maxFloors + 2; // ground slot + levels 0..maxFloors (top level is the roof)
    const byKey = new Map<string, Chunk>();
    this.chunkOf = new Array<number>(grid.quadCount);
    for (let q = 0; q < grid.quadCount; q++) {
      let cx = 0, cy = 0;
      for (let k = 0; k < 4; k++) {
        cx += grid.positions[grid.quads[q * 4 + k]! * 2]! / 4;
        cy += grid.positions[grid.quads[q * 4 + k]! * 2 + 1]! / 4;
      }
      const key = `${Math.floor(cx / CHUNK_SIZE)},${Math.floor(cy / CHUNK_SIZE)}`;
      let c = byKey.get(key);
      if (!c) {
        c = { quads: [], mesh: null, dirty: false };
        byKey.set(key, c);
        this.chunks.push(c);
      }
      c.quads.push(q);
      this.chunkOf[q] = this.chunks.indexOf(c);
    }
    const walls = PALETTE.walls.map(rgb), roofs = PALETTE.roofs.map(rgb);
    this.wallRgb = Array.from({ length: grid.vertexCount }, (_, v) => walls[hash(v, 1) % walls.length]!);
    // Roof colour hashes a coarse position cell, so neighbouring vertices mostly share a roof.
    this.roofRgb = Array.from({ length: grid.vertexCount }, (_, v) => {
      const cell = (i: number) => Math.floor(grid.positions[v * 2 + i]! / 3.2);
      return roofs[hash(cell(0), cell(1)) % roofs.length]!;
    });
  }

  /** Corner states of a slot (0 = ground slot, n = building level n-1). */
  private states(q: number, slot: number): States {
    const v = (k: number) => this.grid.quads[q * 4 + k]!;
    const s = (k: number) => (slot === 0 ? this.occ.ground(v(k)) : this.occ.corner(v(k), slot - 1));
    return [s(0), s(1), s(2), s(3)];
  }

  private codes(q: number): number[] {
    return Array.from({ length: this.slots }, (_, s) => {
      const st = this.states(q, s);
      return st[0] + st[1] * 3 + st[2] * 9 + st[3] * 27;
    });
  }

  /** Append the geometry of one cell. Returns false if the cell is empty. */
  private appendCell(q: number, slot: number, g: Geo): boolean {
    const st = this.states(q, slot);
    if (!(st[0] | st[1] | st[2] | st[3])) return false;
    const pick = pickModule(st);
    const level = slot - 1;
    const h = hash(q, slot);
    const variant = h % 3, door = slot === 1 && (h >> 8) % 4 === 0;
    const key = `${slot === 0 ? 'g' : 'b'}${pick.kind}:${variant}:${door ? 1 : 0}`;
    let tpl = this.cache.get(key);
    if (!tpl) {
      tpl = slot === 0 ? groundTemplate(pick.canon) : buildingTemplate(pick.canon, variant, door);
      this.cache.set(key, tpl);
    }
    if (!tpl.slot.length) return true;

    const { positions: gp, quads } = this.grid;
    const vid = [0, 1, 2, 3].map((k) => quads[q * 4 + pick.perm[k]!]!);
    const gx = vid.map((v) => gp[v * 2]!), gy = vid.map((v) => gp[v * 2 + 1]!);
    const t = tpl.pos, w = [0, 0, 0, 0], p = new Array<number>(9), zs = [0, 0, 0];
    for (let i = 0; i < tpl.slot.length; i++) {
      for (let j = 0; j < 3; j++) {
        const X = t[(i * 3 + j) * 3]!, Y = t[(i * 3 + j) * 3 + 1]!, Z = t[(i * 3 + j) * 3 + 2]!;
        w[0] = (1 - X) * (1 - Y); w[1] = X * (1 - Y); w[2] = X * Y; w[3] = (1 - X) * Y;
        const jj = pick.mirror ? (j === 0 ? 0 : 3 - j) : j; // mirrored placement flips winding
        p[jj * 3] = w[0]! * gx[0]! + w[1]! * gx[1]! + w[2]! * gx[2]! + w[3]! * gx[3]!;
        p[jj * 3 + 2] = -(w[0]! * gy[0]! + w[1]! * gy[1]! + w[2]! * gy[2]! + w[3]! * gy[3]!);
        p[jj * 3 + 1] = slot === 0 ? Z : (level + Z) * FLOOR_HEIGHT;
        zs[jj] = Z;
      }
      const ux = p[3]! - p[0]!, uy = p[4]! - p[1]!, uz = p[5]! - p[2]!, vx = p[6]! - p[0]!, vy = p[7]! - p[1]!, vz = p[8]! - p[2]!;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const nl = Math.hypot(nx, ny, nz);
      if (nl < 1e-12) continue;
      nx /= nl; ny /= nl; nz /= nl;
      const s = tpl.slot[i]!;
      const base = s < 4 ? this.wallRgb[vid[s]!]! : s < 8 ? this.roofRgb[vid[s - 4]!]! : FIXED[s]!;
      for (let j = 0; j < 3; j++) {
        // Ground-floor walls darken slightly toward the base (baked contact shade).
        const shade = slot === 1 && s < 4 ? 0.84 + 0.16 * Math.min(1, zs[j]! / 0.5) : 1;
        g.pos.push(p[j * 3]!, p[j * 3 + 1]!, p[j * 3 + 2]!);
        g.nor.push(nx, ny, nz);
        g.col.push(base[0] * shade, base[1] * shade, base[2] * shade);
      }
    }
    return true;
  }

  private toMesh(g: Geo, ox = 0, oy = 0, oz = 0): Mesh | null {
    if (!g.pos.length) return null;
    const geo = new BufferGeometry();
    const pos = g.pos.slice();
    for (let i = 0; i < pos.length; i += 3) { pos[i]! -= ox; pos[i + 1]! -= oy; pos[i + 2]! -= oz; }
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new Float32BufferAttribute(g.nor, 3));
    geo.setAttribute('color', new Float32BufferAttribute(g.col, 3));
    geo.computeBoundingSphere();
    const mesh = new Mesh(geo, this.material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.set(ox, oy, oz);
    return mesh;
  }

  private rebuild(c: Chunk): void {
    c.dirty = false;
    const g = newGeo();
    for (const q of c.quads) {
      let maxH = 0, any = false;
      for (let k = 0; k < 4; k++) {
        const v = this.grid.quads[q * 4 + k]!;
        maxH = Math.max(maxH, this.occ.floors(v));
        any ||= this.occ.ground(v) !== 0;
      }
      if (!any) continue;
      for (let s = 0; s <= maxH + 1; s++) if (!this.excluded.has(q * this.slots + s)) this.appendCell(q, s, g);
    }
    if (c.mesh) {
      this.group.remove(c.mesh);
      c.mesh.geometry.dispose();
    }
    c.mesh = this.toMesh(g);
    if (c.mesh) this.group.add(c.mesh);
  }

  /** Mark everything for rebuild (after bulk changes to occupancy). */
  rebuildAll(): void {
    for (const c of this.chunks) c.dirty = true;
  }

  /**
   * Apply an occupancy change at vertex v (mutate returns false if nothing changed) and
   * animate the cells it changed. Only the quads around v can change.
   */
  edit(v: number, mode: 'add' | 'remove', mutate: () => boolean, now: number): boolean {
    const qs = this.grid.vertexQuads[v]!;
    this.finishAnims(qs);
    const before = qs.map((q) => this.codes(q));
    const oldCells = mode === 'remove' ? qs.map((q) => Array.from({ length: this.slots }, (_, s) => { const g = newGeo(); return this.appendCell(q, s, g) ? g : null; })) : null;
    if (!mutate()) return false;

    const cells: number[] = [];
    const anim = newGeo();
    let lowest = this.slots;
    qs.forEach((q, i) => {
      const after = this.codes(q);
      this.chunks[this.chunkOf[q]!]!.dirty = true;
      for (let s = 0; s < this.slots; s++) {
        if (after[s] === before[i]![s]) continue;
        cells.push(q * this.slots + s);
        lowest = Math.min(lowest, s);
        if (mode === 'add') this.appendCell(q, s, anim);
        else {
          const og = oldCells![i]![s];
          if (og) { anim.pos.push(...og.pos); anim.nor.push(...og.nor); anim.col.push(...og.col); }
        }
      }
    });
    for (const k of cells) this.excluded.add(k);
    const mesh = this.toMesh(anim, this.grid.positions[v * 2]!, Math.max(0, lowest - 1) * FLOOR_HEIGHT, -this.grid.positions[v * 2 + 1]!);
    if (mesh) {
      mesh.scale.setScalar(0.001);
      this.group.add(mesh);
      this.anims.push({ mesh, t0: now, dur: mode === 'add' ? 220 : 120, add: mode === 'add', cells });
    } else for (const k of cells) this.excluded.delete(k);
    return true;
  }

  private finishAnims(quads: number[]): void {
    for (let i = this.anims.length - 1; i >= 0; i--) {
      const a = this.anims[i]!;
      if (a.cells.some((k) => quads.includes(Math.floor(k / this.slots)))) this.endAnim(i);
    }
  }

  private endAnim(i: number): void {
    const a = this.anims[i]!;
    this.anims.splice(i, 1);
    this.group.remove(a.mesh);
    a.mesh.geometry.dispose();
    for (const k of a.cells) {
      this.excluded.delete(k);
      this.chunks[this.chunkOf[Math.floor(k / this.slots)]!]!.dirty = true;
    }
  }

  /** Advance animations (pop-in easeOutBack 220 ms, pop-out easeInQuad 120 ms) and rebuild dirty chunks. */
  update(now: number): void {
    for (let i = this.anims.length - 1; i >= 0; i--) {
      const a = this.anims[i]!;
      const t = Math.min((now - a.t0) / a.dur, 1);
      if (t >= 1) this.endAnim(i);
      else a.mesh.scale.setScalar(Math.max(0.001, a.add ? easeOutBack(t) : 1 - t * t));
    }
    for (const c of this.chunks) if (c.dirty) this.rebuild(c);
  }
}
