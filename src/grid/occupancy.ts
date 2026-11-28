import type { Grid } from './grid';

/** Corner states (vertex x level). Road exists only at ground level. */
export const EMPTY = 0, HOUSE = 1, ROAD = 2;

/**
 * Occupancy lives on grid vertices, not quads. A vertex holds a road or a stack of
 * house floors (always grown from the ground). Module cells (quad x level) derive
 * their 4 corners from it; see modules/select.ts.
 */
export class Occupancy {
  private readonly floors_: Uint8Array;
  private readonly road_: Uint8Array;
  private readonly shop_: Uint8Array;

  constructor(
    private readonly grid: Grid,
    readonly maxFloors: number,
  ) {
    this.floors_ = new Uint8Array(grid.vertexCount);
    this.road_ = new Uint8Array(grid.vertexCount);
    this.shop_ = new Uint8Array(grid.vertexCount);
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
  /** Shop vertices stack floors like houses; a building with any shop vertex is a workplace. */
  isShop(v: number): boolean {
    return this.shop_[v] === 1;
  }

  /** Ground-slot state of a vertex. */
  ground(v: number): number {
    return this.floors_[v]! > 0 ? HOUSE : this.road_[v] ? ROAD : EMPTY;
  }

  /**
   * Corner state of vertex v for building cell level L (cell between layers L and L+1,
   * layer 0 being the ground): 2 = wall continues up, 1 = roof level, 0 = empty.
   */
  corner(v: number, level: number): number {
    const h = this.floors_[v]!;
    return level < h ? 2 : level === h && h > 0 ? 1 : 0;
  }

  /** Add a floor (replacing a road); `shop` makes the whole stack a shop vertex. Returns false if not allowed. */
  addHouse(v: number, shop = false): boolean {
    if (!this.buildable(v) || this.floors_[v]! >= this.maxFloors) return false;
    this.road_[v] = 0;
    if (shop) this.shop_[v] = 1;
    this.floors_[v]!++;
    return true;
  }

  addRoad(v: number): boolean {
    if (!this.buildable(v) || this.floors_[v]! > 0 || this.road_[v]) return false;
    this.road_[v] = 1;
    return true;
  }

  /** Remove the top floor, or the road if there are no floors. */
  removeTop(v: number): boolean {
    if (this.floors_[v]! > 0) {
      if (--this.floors_[v]! === 0) this.shop_[v] = 0;
    } else if (this.road_[v]) this.road_[v] = 0;
    else return false;
    return true;
  }
}
