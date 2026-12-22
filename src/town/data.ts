import type { Grid } from '../grid/grid';
import { vertexNeighbors } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import type { Building } from './buildings';
import { components } from './graph';
import { buildRoadGraph, DEAD_END, INTERSECTION, type RoadGraph } from './roads';
import { buildWalkGraph, type WalkGraph } from './walks';
import { attachSites, placeSites, siteKit, type Site } from './sites';

/** The town's data layer: buildings (from the renderer's derivation) plus the two graphs, rebuilt lazily. */
export class TownData {
  roads!: RoadGraph;
  walks!: WalkGraph;
  /** Work sites on the free land (R9-TS-18; none in a world without `Theme.sites`), and the vertices they claim (no trees or gardens there). Derived from the town and the seed each rebuild. */
  sites: Site[] = [];
  siteVerts: ReadonlySet<number> = new Set();
  private readonly nbrs: number[][];
  private version = -1;
  private siteSeed = NaN;
  private bridgeVersion = 0;

  /** `seed`: the seed sites are placed by (the map seed, or the last Generate seed); `planted`: vertices the player planted, which stay clear. */
  constructor(private readonly grid: Grid, private readonly occ: Occupancy, private readonly source: { buildings: Building[]; version: number }, private readonly seed: () => number = () => 0, private readonly planted: () => ReadonlyMap<number, unknown> = () => new Map(), private readonly fields: () => ReadonlySet<number> = () => new Set()) {
    this.nbrs = vertexNeighbors(grid);
    this.update();
  }

  /** The player's fields changed: place the sites again on the next update. */
  invalidate(): void { this.version = -1; }

  get buildings(): Building[] {
    return this.source.buildings;
  }

  /** Rebuild the graphs if the town changed since last time (call once per frame). Returns true if rebuilt. */
  update(): boolean {
    const seed = this.seed();
    if (this.version === this.source.version && this.bridgeVersion === this.occ.bridgeVersion && (seed === this.siteSeed || !siteKit())) return false;
    this.version = this.source.version;
    this.bridgeVersion = this.occ.bridgeVersion;
    this.siteSeed = seed;
    this.roads = buildRoadGraph(this.grid, this.occ, this.nbrs, this.buildings);
    this.walks = buildWalkGraph(this.grid, this.occ, this.nbrs, this.buildings);
    if (siteKit()) {
      const planted = this.planted();
      this.sites = placeSites(this.grid, this.occ, this.nbrs, this.walks, this.buildings, seed, new Set(planted.keys()), this.fields());
      attachSites(this.walks, this.sites);
      this.siteVerts = new Set(this.sites.flatMap((s) => s.cells));
    }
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
