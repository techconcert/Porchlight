import type { Grid } from './grid';

/**
 * Occupancy for the dual-grid approach:
 *  - cells   = quads x levels  (a built block)
 *  - corners = vertices x levels (derived: what the corner/dual WFC will read)
 * Blocks stack from the ground with no gaps, so one height per quad is the whole state.
 */
export class Heights {
  private readonly h: Uint8Array;

  constructor(
    private readonly grid: Grid,
    readonly maxLevels: number,
  ) {
    this.h = new Uint8Array(grid.quadCount);
  }

  /** Number of blocks stacked on a quad. */
  height(quad: number): number {
    return this.h[quad]!;
  }

  hasCell(quad: number, level: number): boolean {
    return level >= 0 && level < this.h[quad]!;
  }

  /** Add a block at the next free level. Returns that level, or -1 if full. */
  add(quad: number): number {
    const level = this.h[quad]!;
    if (level >= this.maxLevels) return -1;
    this.h[quad] = level + 1;
    return level;
  }

  /** Remove the top block. Returns its level, or -1 if empty. */
  removeTop(quad: number): number {
    const top = this.h[quad]! - 1;
    if (top < 0) return -1;
    this.h[quad] = top;
    return top;
  }

  /** A corner at (vertex, level) is filled when any quad around the vertex has a block at that level. */
  cornerFilled(vertex: number, level: number): boolean {
    for (const q of this.grid.vertexQuads[vertex]!) if (this.hasCell(q, level)) return true;
    return false;
  }
}
