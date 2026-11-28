import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshLambertMaterial, Scene } from 'three';
import type { Grid } from '../grid/grid';
import { FLOOR_HEIGHT, PALETTE } from '../config';

/** Placeholder blocks: one extruded quad prism per (quad, level), flat shaded. */
export class Blocks {
  readonly group = new Group();
  private readonly meshes = new Map<number, Mesh>();
  private readonly pops: { mesh: Mesh; t0: number }[] = [];
  private readonly materials = PALETTE.walls.map((c) => new MeshLambertMaterial({ color: c, flatShading: true }));

  constructor(private readonly grid: Grid, scene: Scene) {
    scene.add(this.group);
  }

  private key = (quad: number, level: number) => level * this.grid.quadCount + quad;

  add(quad: number, level: number, now: number): void {
    const { positions: p, quads } = this.grid;
    const y0 = level * FLOOR_HEIGHT, y1 = y0 + FLOOR_HEIGHT;
    const c = Array.from({ length: 4 }, (_, i) => {
      const v = quads[quad * 4 + i]!;
      return [p[v * 2]!, -p[v * 2 + 1]!] as const;
    });
    const pos: number[] = [];
    const tri = (a: number[], b: number[], d: number[]) => pos.push(...a, ...b, ...d);
    const top = c.map(([x, z]) => [x, y1, z]);
    const bot = c.map(([x, z]) => [x, y0, z]);
    // Grid ccw stays ccw seen from above (world z = -y), so the top is wound 0,1,2.
    tri(top[0]!, top[1]!, top[2]!);
    tri(top[0]!, top[2]!, top[3]!);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      tri(bot[i]!, bot[j]!, top[j]!);
      tri(bot[i]!, top[j]!, top[i]!);
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const mesh = new Mesh(geo, this.materials[level % this.materials.length]!);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.quad = quad;
    // Pop-in: scale in Y from the block's base.
    mesh.position.y = y0;
    geo.translate(0, -y0, 0);
    mesh.scale.y = 0.001;
    this.pops.push({ mesh, t0: now });
    this.meshes.set(this.key(quad, level), mesh);
    this.group.add(mesh);
  }

  remove(quad: number, level: number): void {
    const k = this.key(quad, level);
    const mesh = this.meshes.get(k);
    if (!mesh) return;
    this.group.remove(mesh);
    mesh.geometry.dispose();
    this.meshes.delete(k);
  }

  /** Advance pop-in animations (easeOutBack, 220 ms). */
  update(now: number): void {
    for (let i = this.pops.length - 1; i >= 0; i--) {
      const { mesh, t0 } = this.pops[i]!;
      const t = Math.min((now - t0) / 220, 1);
      const c1 = 1.70158, c3 = c1 + 1;
      mesh.scale.y = Math.max(0.001, 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2));
      if (t >= 1) this.pops.splice(i, 1);
    }
  }
}
