import type { Grid } from './grid';

/** Corner states (vertex x level). Road and river exist only at ground level; a road on a river vertex is a bridge (water keeps flowing under it). */
export const EMPTY = 0, HOUSE = 1, ROAD = 2, RIVER = 3, BRIDGE = 4;

/**
 * Occupancy lives on grid vertices, not quads. A vertex holds a road or a stack of
 * house floors (always grown from the ground). Module cells (quad x level) derive
 * their 4 corners from it; see modules/select.ts.
 */
export class Occupancy {
  private readonly floors_: Uint8Array;
  private readonly road_: Uint8Array;
  /** Bit L: the floor at level L is a shop (kind is per cell, not per building). */
  private readonly shop_: Uint16Array;
  private readonly river_: Uint8Array;
  /** Wall colour family chosen by the player for the floor at (level * V + vertex): an index into WALL_FAMILIES, or -1 for the district palette (auto). */
  private readonly paint_: Int8Array;

  constructor(
    private readonly grid: Grid,
    readonly maxFloors: number,
  ) {
    this.floors_ = new Uint8Array(grid.vertexCount);
    this.road_ = new Uint8Array(grid.vertexCount);
    this.shop_ = new Uint16Array(grid.vertexCount);
    this.river_ = new Uint8Array(grid.vertexCount);
    this.paint_ = new Int8Array(grid.vertexCount * maxFloors).fill(-1);
  }

  /** Player-chosen wall family of a floor, or -1 (auto). */
  paint(v: number, level: number): number {
    return this.paint_[level * this.grid.vertexCount + v]!;
  }
  setPaint(v: number, level: number, family: number): void {
    this.paint_[level * this.grid.vertexCount + v] = family;
  }

  /** Boundary vertices stay meadow so every built vertex has a full dual cell. */
  buildable(v: number): boolean {
    return !this.grid.boundary[v];
  }
  floors(v: number): number {
    return this.floors_[v]!;
  }
  hasRoad(v: number): boolean {
    return this.road_[v] === 1;
  }
  hasRiver(v: number): boolean {
    return this.river_[v] === 1;
  }
  /** A road on a river vertex: a raised deck over the water. */
  isBridge(v: number): boolean {
    return this.road_[v] === 1 && this.river_[v] === 1;
  }
  /** Land road: a road vertex that is not a bridge. */
  isLandRoad(v: number): boolean {
    return this.road_[v] === 1 && this.river_[v] === 0;
  }
  /** Is the floor of vertex v at `level` a shop? Houses and shops mix freely in one stack and block. */
  isShopCell(v: number, level: number): boolean {
    return ((this.shop_[v]! >> level) & 1) === 1;
  }

  /** Ground-slot state of a vertex. */
  ground(v: number): number {
    return this.floors_[v]! > 0 ? HOUSE : this.road_[v] ? (this.river_[v] ? BRIDGE : ROAD) : this.river_[v] ? RIVER : EMPTY;
  }

  /**
   * Corner state of vertex v for building cell level L (cell between layers L and L+1,
   * layer 0 being the ground): 2 = wall continues up, 1 = roof level, 0 = empty.
   */
  corner(v: number, level: number): number {
    const h = this.floors_[v]!;
    return level < h ? 2 : level === h && h > 0 ? 1 : 0;
  }

  /** Add a floor (replacing a road); `shop` makes just this new floor a shop. Returns false if not allowed. */
  addHouse(v: number, shop = false): boolean {
    if (!this.buildable(v) || this.river_[v] || this.floors_[v]! >= this.maxFloors) return false;
    this.road_[v] = 0;
    if (shop) this.shop_[v]! |= 1 << this.floors_[v]!;
    this.floors_[v]!++;
    return true;
  }

  /** Would adding `kind` at v succeed? (The hover glow shows only for edits that can happen.) */
  canAdd(v: number, kind: 'house' | 'road' | 'river'): boolean {
    if (!this.buildable(v)) return false;
    if (kind === 'house') return !this.river_[v] && this.floors_[v]! < this.maxFloors;
    if (kind === 'road') return this.floors_[v] === 0 && !this.road_[v];
    return this.floors_[v] === 0 && !this.river_[v];
  }

  addRoad(v: number): boolean {
    if (!this.buildable(v) || this.floors_[v]! > 0 || this.road_[v]) return false;
    this.road_[v] = 1;
    return true;
  }

  /** Water on an empty or road vertex (a road becomes a bridge). Never under a house. */
  addRiver(v: number): boolean {
    if (!this.buildable(v) || this.floors_[v]! > 0 || this.river_[v]) return false;
    this.river_[v] = 1;
    return true;
  }

  /** Remove the top floor, else the road (a bridge becomes water again), else the river. */
  removeTop(v: number): boolean {
    if (this.floors_[v]! > 0) {
      this.shop_[v]! &= ~(1 << --this.floors_[v]!);
      this.paint_[this.floors_[v]! * this.grid.vertexCount + v] = -1;
    } else if (this.road_[v]) this.road_[v] = 0;
    else if (this.river_[v]) this.river_[v] = 0;
    else return false;
    return true;
  }
}
