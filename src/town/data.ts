import type { Grid } from '../grid/grid';
import { vertexNeighbors } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import type { Building } from './buildings';
import { components } from './graph';
import { buildRoadGraph, DEAD_END, INTERSECTION, type RoadGraph } from './roads';
import { buildWalkGraph, type WalkGraph } from './walks';

/** The town's data layer: buildings (from the renderer's derivation) plus the two graphs, rebuilt lazily. */
export class TownData {
  roads!: RoadGraph;
  walks!: WalkGraph;
  private readonly nbrs: number[][];
  private version = -1;

  constructor(private readonly grid: Grid, private readonly occ: Occupancy, private readonly source: { buildings: Building[]; version: number }) {
    this.nbrs = vertexNeighbors(grid);
    this.update();
  }

  get buildings(): Building[] {
    return this.source.buildings;
  }

  /** Rebuild the graphs if the town changed since last time (call once per frame). Returns true if rebuilt. */
  update(): boolean {
    if (this.version === this.source.version) return false;
    this.version = this.source.version;
    this.roads = buildRoadGraph(this.grid, this.occ, this.nbrs, this.buildings);
    this.walks = buildWalkGraph(this.grid, this.occ, this.nbrs, this.buildings);
    return true;
  }

  stats() {
    const homes = this.buildings.filter((b) => b.kind === 'home'), work = this.buildings.filter((b) => b.kind === 'workplace');
    const comp = components(this.walks), reach = (b: Building) => this.walks.doors.get(b.id);
    let pairs = 0;
    for (const h of homes) for (const w of work) {
      const a = reach(h), b = reach(w);
      if (a !== undefined && b !== undefined && comp[a] === comp[b]) pairs++;
    }
    const sum = (l: Building[]) => l.reduce((s, b) => s + b.capacity, 0);
    return {
      homes: homes.length, workplaces: work.length, residents: sum(homes), jobs: sum(work), pairs,
      roadNodes: this.roads.x.length, intersections: this.roads.kind.filter((k) => k === INTERSECTION).length, deadEnds: this.roads.kind.filter((k) => k === DEAD_END).length,
      spots: this.roads.spots.length, walkNodes: this.walks.x.length,
    };
  }
}
