// Sky bridges (#203): timber-and-rope bridges between the floating islands. A sagging deck of rounded planks on two bearer ropes, rope handrails with droppers, at each end two rounded posts with
// brass caps, a crossbeam, a canvas pennant and a lantern. One merged mesh plus one for the lantern glass; rebuilt only when a bridge or the land changes.
import { AdditiveBlending, BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, MeshLambertMaterial, Points, PointsMaterial, type Scene } from 'three';
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { bridgeShape, BRIDGE_W } from '../town/bridges';
import { Builder, V, col, mulc, beam, blob, sweep, circleSec, rnd } from '../theme/geo';

const plank = col(0x9a6c42), plankL = col(0xb48454), timber = col(0x6e4a2c), rope = col(0xc9a66b), ropeD = col(0x9a7c4c), brass = col(0xb5893a), canvas = col(0xf0e6cc), red = col(0xa4503c), glow = col(0xffd890);

const glowDisc = (): CanvasTexture => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,205,130,1)'); gr.addColorStop(0.35, 'rgba(255,170,80,0.4)'); gr.addColorStop(1, 'rgba(255,150,60,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
};

function bridge(b: Builder, g: Builder, grid: Grid, occ: Occupancy, a: number, z: number, seed: number, halos: number[] = []): void {
  const s = bridgeShape(grid, occ, a, z), deck = s.pts.filter((p) => p.deck), W = BRIDGE_W / 2;
  const [p0, p1] = s.lips, dx = p1.x - p0.x, dy = p1.y - p0.y, l = Math.hypot(dx, dy) || 1;
  const fx = dx / l, fz = -dy / l, sx = -fz, sz = fx; // along and across, in world space
  const at = (p: { x: number; y: number; h: number }, side: number, up: number): V => [p.x + sx * side, p.h + up, -p.y + sz * side];
  // the line of the deck, resampled for the planks
  const cum = [0];
  for (let i = 1; i < deck.length; i++) cum.push(cum[i - 1]! + Math.hypot(deck[i]!.x - deck[i - 1]!.x, deck[i]!.y - deck[i - 1]!.y));
  const L = cum[cum.length - 1]!, along = (d: number) => {
    let i = 0;
    while (i < deck.length - 2 && cum[i + 1]! < d) i++;
    const t = Math.min(1, Math.max(0, (d - cum[i]!) / (cum[i + 1]! - cum[i]! || 1))), p = deck[i]!, q = deck[i + 1]!;
    return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, h: p.h + (q.h - p.h) * t };
  };
  const n = Math.max(3, Math.round(L / 0.17));
  for (let i = 0; i < n; i++) {
    const c = along(((i + 0.5) / n) * L), k = rnd(seed, i), w = W * (0.96 + 0.1 * k);
    beam(b, at(c, -w, -0.012), at(c, w, -0.012), (L / n) * 0.8, 0.032, 0.012, () => mulc(k < 0.3 ? plankL : plank, 0.86 + 0.26 * rnd(i, seed)));
  }
  const line = (side: number, up: number, sagExtra: number): V[] => deck.map((p, i) => at(p, side, up - sagExtra * 4 * (i / (deck.length - 1)) * (1 - i / (deck.length - 1))));
  const tube = (pts: V[], r: number, c = rope) => sweep(b, pts, circleSec(r, 5), (t) => mulc(c, 0.9 + 0.2 * rnd(Math.round(t * 60), 3)), { up: [0, 1, 0], round: 0.5 });
  for (const side of [-W * 0.86, W * 0.86]) tube(line(side, -0.036, 0), 0.018, ropeD);
  for (const side of [-W - 0.02, W + 0.02]) {
    tube(line(side, 0.27, 0.03), 0.017);
    for (let d = 0.34; d < L - 0.2; d += 0.34) { const c = along(d), u = d / L; beam(b, at(c, side, -0.03), at(c, side, 0.27 - 0.12 * u * (1 - u)), 0.012, 0.012, 0.005, () => rope, { up: [1, 0, 0] }); }
  }
  // lamp posts along the span, alternating sides, so a bridge reads as a string of lights at night
  const posts = Math.max(1, Math.round(L / 2.4));
  for (let i = 0; i < posts; i++) {
    const c = along(((i + 0.5) / posts) * L), side = (i % 2 ? 1 : -1) * (W + 0.035), head = at(c, side, 0.5);
    beam(b, at(c, side, -0.05), head, 0.045, 0.045, 0.018, () => timber, { up: [1, 0, 0] });
    blob(g, at(c, side, 0.54), [0.045, 0.055, 0.045], () => glow, { rows: 4, cols: 8 });
    blob(b, at(c, side, 0.605), [0.058, 0.022, 0.058], () => brass, { rows: 2, cols: 8 });
    halos.push(...at(c, side, 0.54));
  }
  // the ends: a walk of boards from the landing, posts, braces back to the ground, pennant and lantern
  [[s.pts[0]!, p0, 1], [s.pts[s.pts.length - 1]!, p1, -1]].forEach((end, e) => {
    const [from, lip, dir] = end as [{ x: number; y: number; h: number }, { x: number; y: number; h: number }, number];
    const run = Math.hypot(lip.x - from.x, lip.y - from.y), m = Math.max(1, Math.round(run / 0.2));
    for (let i = 0; i < m; i++) {
      if (((i + 0.5) / m) * run < 0.55) continue; // (the landing's own walk covers the first stretch)
      const t = (i + 0.5) / m, c = { x: from.x + (lip.x - from.x) * t, y: from.y + (lip.y - from.y) * t, h: lip.h };
      beam(b, at(c, -W * 0.9, 0.012), at(c, W * 0.9, 0.012), (run / m) * 0.82, 0.026, 0.01, () => mulc(plank, 0.9 + 0.2 * rnd(i, e)));
    }
    const top = 0.74;
    for (const side of [-W - 0.04, W + 0.04]) {
      beam(b, at(lip, side, -0.35), at(lip, side, top), 0.14, 0.14, 0.055, () => timber, { up: [1, 0, 0] });
      blob(b, at(lip, side, top + 0.03), [0.085, 0.07, 0.085], () => brass, { rows: 3, cols: 8 });
      const back = { x: lip.x - (fx * 0.42) * dir, y: lip.y + (fz * 0.42) * dir, h: lip.h };
      tube([at(lip, side, top - 0.08), at(back, side * 1.1, 0)], 0.012, ropeD);
      tube([at(lip, side, 0.27), at(lip, side, -0.04)], 0.014);
    }
    beam(b, at(lip, -W - 0.06, top - 0.09), at(lip, W + 0.06, top - 0.09), 0.055, 0.055, 0.02, () => timber);
    // a canvas pennant on one post and a lantern under the crossbeam's other end
    const mast = at(lip, -W - 0.04, top + 0.34);
    beam(b, at(lip, -W - 0.04, top), mast, 0.02, 0.02, 0.008, () => timber, { up: [1, 0, 0] });
    const flag: V[] = [0, 1, 2, 3, 4].map((i) => [mast[0] + fx * dir * -0.07 * i, mast[1] - 0.04 - 0.012 * i + 0.012 * Math.sin(i * 1.7 + e), mast[2] + fz * dir * -0.07 * i + sz * 0.012 * Math.sin(i * 2.1)] as V);
    sweep(b, flag, circleSec(1, 8).map((c) => [c[0] * 0.006, c[1] * 0.055]) as never, (t) => (t > 0.35 && t < 0.65 ? red : canvas), { up: [0, 1, 0], round: 0.4, scale: (t) => 1 - 0.75 * t });
    const lamp = at(lip, W - 0.02, top - 0.2);
    tube([at(lip, W - 0.02, top - 0.1), lamp], 0.006, ropeD);
    halos.push(...lamp);
    blob(g, lamp, [0.05, 0.065, 0.05], () => glow, { rows: 4, cols: 9 });
    blob(b, [lamp[0], lamp[1] + 0.048, lamp[2]], [0.045, 0.018, 0.045], () => brass, { rows: 2, cols: 8 });
  });
}

export function createSkyBridges(scene: Scene) {
  const mat = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), lamp = new MeshBasicMaterial({ vertexColors: true });
  let mesh: Mesh | null = null, lamps: Mesh | null = null, key: unknown = null, version = '';
  // a soft warm glow round every bridge lantern after dusk
  const halo = new Points(new BufferGeometry(), new PointsMaterial({ map: glowDisc(), color: 0xffb860, size: 0.9, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false }));
  halo.frustumCulled = false; halo.raycast = () => {}; halo.visible = false; halo.renderOrder = 6; scene.add(halo); // (after the see-through cloud sea, which would paint over it)
  const ghostMat = new MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false, side: DoubleSide });
  let ghost: Mesh | null = null, shown = '';
  return {
    /** The Bridge tool's preview: a marker on the first landing `a` and, towards `z`, the bridge as it would hang, green when it can be tied and red when not. a < 0 clears it. */
    preview(grid: Grid, occ: Occupancy, a: number, z: number, ok: boolean) {
      const k = a < 0 ? '' : `${a}:${z}:${ok}`;
      if (k === shown) return;
      shown = k;
      if (ghost) { scene.remove(ghost); ghost.geometry.dispose(); ghost = null; }
      if (a < 0) return;
      const b = new Builder();
      const x = grid.positions[a * 2]!, y = -grid.positions[a * 2 + 1]!, h = occ.groundY(a);
      beam(b, [x, h, y], [x, h + 0.9, y], 0.07, 0.07, 0.03, () => canvas, { up: [1, 0, 0] });
      blob(b, [x, h + 1.05, y], [0.17, 0.17, 0.17], () => canvas, { rows: 6, cols: 10 });
      if (z >= 0 && z !== a) bridge(b, b, grid, occ, a, z, 1);
      ghostMat.color.setHex(z < 0 || z === a ? 0xffc46a : ok ? 0xfff0a0 : 0xe8503c);
      ghost = new Mesh(b.geometry(), ghostMat);
      ghost.raycast = () => {};
      ghost.renderOrder = 5;
      scene.add(ghost);
    },
    sync(grid: Grid, occ: Occupancy, townVersion: number) {
      const v = `${occ.bridgeVersion}:${occ.bridges.length ? townVersion : 0}`;
      if (key === occ && version === v) return;
      key = occ; version = v;
      for (const m of [mesh, lamps]) if (m) { scene.remove(m); m.geometry.dispose(); }
      mesh = lamps = null;
      halo.geometry.dispose(); halo.geometry = new BufferGeometry();
      if (!occ.bridges.length) return;
      const b = new Builder(), g = new Builder();
      const at: number[] = [];
      for (const br of occ.bridges) bridge(b, g, grid, occ, br.a, br.b, br.a * 31 + br.b, at);
      halo.geometry.setAttribute('position', new Float32BufferAttribute(at, 3));
      mesh = new Mesh(b.geometry(), mat);
      mesh.castShadow = mesh.receiveShadow = true;
      lamps = new Mesh(g.geometry(), lamp);
      for (const m of [mesh, lamps]) { m.raycast = () => {}; scene.add(m); }
    },
    setNight(k: number) { lamp.color.setScalar(0.75 + 0.75 * Math.min(1, k)); (halo.material as PointsMaterial).opacity = 0.75 * Math.min(1, k); halo.visible = k > 0.02 && !!mesh; },
  };
}
