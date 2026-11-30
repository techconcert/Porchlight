// Rollout S0 measurement spike (docs/status/rollout-s0.md). Served by vite and imported from e2e/rollout-s0.mjs inside the page.
// Everything here measures CPU time with performance.now() (real) or GPU time through a synchronous readPixels in whatever GL the browser has
// (software SwiftShader in headless runs: relative numbers only, marked as such in the report).
import {
  BatchedMesh, BoxGeometry, Color, DirectionalLight, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, Vector3, type BufferGeometry,
} from 'three';
import { Builder } from '../src/hero/geo';
import { cottage, hall, townhouse } from '../src/hero/houses';
import { car, person, tree, type CarKind, type PersonKind, type TreeKind } from '../src/hero/props';

const ms = (f: () => void, reps: number, warm = 3) => {
  for (let i = 0; i < warm; i++) f();
  const xs: number[] = [];
  for (let i = 0; i < reps; i++) { const t = performance.now(); f(); xs.push(performance.now() - t); }
  xs.sort((a, b) => a - b);
  return { mean: +(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2), median: +xs[Math.floor(xs.length / 2)]!.toFixed(2), p95: +xs[Math.floor(xs.length * 0.95)]!.toFixed(2), n: reps };
};
const pct = (xs: number[], p: number) => xs[Math.min(xs.length - 1, Math.floor(xs.length * p))]!;
const r3 = (x: number) => +x.toFixed(3);

/** Edge length distribution of the real grid, in world units and as a fraction of the nominal quad edge, plus per-quad aspect and twist. */
export function gridStats(grid: { quadCount: number; quads: Uint32Array | number[]; positions: Float32Array | number[]; boundary: Uint8Array | number[]; neighbors: Int32Array | number[] }, QUAD: number) {
  const seen = new Set<number>(), len: number[] = [], inner: number[] = [], aspect: number[] = [], twist: number[] = [];
  const P = grid.positions, Q = grid.quads;
  for (let q = 0; q < grid.quadCount; q++) {
    const L: number[] = [];
    for (let e = 0; e < 4; e++) {
      const a = Q[q * 4 + e]!, b = Q[q * 4 + (e + 1) % 4]!, d = Math.hypot(P[a * 2]! - P[b * 2]!, P[a * 2 + 1]! - P[b * 2 + 1]!);
      L.push(d);
      const key = a < b ? a * 65536 + b : b * 65536 + a;
      if (!seen.has(key)) { seen.add(key); len.push(d); if (!grid.boundary[a] && !grid.boundary[b]) inner.push(d); }
    }
    aspect.push(Math.max(...L) / Math.min(...L));
    const x = (k: number) => P[Q[q * 4 + k]! * 2]!, y = (k: number) => P[Q[q * 4 + k]! * 2 + 1]!;
    twist.push(Math.hypot(x(0) - x(1) + x(2) - x(3), y(0) - y(1) + y(2) - y(3)) / (L.reduce((a, b) => a + b, 0) / 4));
  }
  const sum = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return { min: r3(s[0]!), p5: r3(pct(s, 0.05)), median: r3(pct(s, 0.5)), p95: r3(pct(s, 0.95)), max: r3(s[s.length - 1]!), n: s.length }; };
  return { quad: QUAD, edges: sum(len), interiorEdges: sum(inner), edgesOverQuad: sum(len.map((d) => d / QUAD)), aspect: sum(aspect), twist: sum(twist) };
}

/** Time to build each hero house at each level of detail (arrays only, then BufferGeometry), and the floor cost of stamping the result (transform plus colour multiply into a merged buffer). */
export function buildTimes() {
  const out: Record<string, unknown> = {};
  for (const [name, make] of [['cottage', cottage], ['townhouse', townhouse], ['hall', hall]] as const) {
    for (const lod of [0, 1, 2]) {
      const reps = lod === 0 ? 12 : 30;
      const build = ms(() => { make([0, 0, 0], undefined, lod); }, reps);
      const h = make([0, 0, 0], undefined, lod);
      const geo = ms(() => { h.main.geometry(); if (h.glow.triangles) h.glow.geometry(); }, reps);
      const tris = h.main.triangles + h.glow.triangles;
      // Stamp floor: copy positions (rotate about y and translate), normals (rotate) and colours (multiply) into a big buffer, plus indices with an offset.
      const n = h.main.pos.length / 3, dst = new Float32Array(n * 9 * 40), idx = new Uint32Array(h.main.idx.length * 40);
      const pos = Float32Array.from(h.main.pos), nor = Float32Array.from(h.main.nor), col = Float32Array.from(h.main.colr), ix = Uint32Array.from(h.main.idx);
      const stamp = ms(() => {
        for (let k = 0; k < 40; k++) {
          const c = Math.cos(k * 0.7), s = Math.sin(k * 0.7), tx = k * 3, tint = 0.9 + 0.01 * k, base = k * n * 9;
          for (let i = 0; i < n; i++) {
            const x = pos[i * 3]!, y = pos[i * 3 + 1]!, z = pos[i * 3 + 2]!, nx = nor[i * 3]!, ny = nor[i * 3 + 1]!, nz = nor[i * 3 + 2]!;
            const o = base + i * 9;
            dst[o] = c * x + s * z + tx; dst[o + 1] = y; dst[o + 2] = -s * x + c * z;
            dst[o + 3] = c * nx + s * nz; dst[o + 4] = ny; dst[o + 5] = -s * nx + c * nz;
            dst[o + 6] = col[i * 3]! * tint; dst[o + 7] = col[i * 3 + 1]! * tint; dst[o + 8] = col[i * 3 + 2]! * tint;
          }
          for (let i = 0; i < ix.length; i++) idx[k * ix.length + i] = ix[i]! + k * n;
        }
      }, 10);
      (out[name] as Record<string, unknown> | undefined) ?? (out[name] = {});
      (out[name] as Record<string, unknown>)[`T${lod}`] = { tris, buildMs: build, geometryMs: geo, stampMsPer: { mean: +(stamp.mean / 40).toFixed(3), median: +(stamp.median / 40).toFixed(3) } };
    }
  }
  return out;
}

/** The current game kit: rebuild time of a dense town, and the latency of one edit (mutation, refresh, dirty chunk rebuilds). Needs the dense town to be built already. */
export function oldKitTimes(handle: any) {
  const { town, grid, occ, edit } = handle;
  const full = ms(() => { town.rebuildAll(); town.update(performance.now()); }, 3, 1);
  const cells = grid.quadCount;
  const vs: number[] = [];
  for (let v = 0; v < grid.vertexCount && vs.length < 30; v += 7) if (!grid.boundary[v] && occ.floors(v) > 0) vs.push(v);
  const free: number[] = [];
  for (let v = 0; v < grid.vertexCount && free.length < 30; v++) if (!grid.boundary[v] && occ.floors(v) === 0 && occ.ground(v) === 0) free.push(v);
  const editMs = (list: number[], mode: 'add' | 'remove') => {
    const xs: number[] = [];
    for (const v of list) {
      const t = performance.now();
      edit(v, mode, () => (mode === 'add' ? occ.addHouse(v, false) : occ.removeTop(v)));
      town.update(performance.now() + 1000); // finishes the pop animation and rebuilds every dirty chunk
      xs.push(performance.now() - t);
    }
    xs.sort((a, b) => a - b);
    return xs.length ? { mean: +(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1), median: +pct(xs, 0.5).toFixed(1), p95: +pct(xs, 0.95).toFixed(1), max: +xs[xs.length - 1]!.toFixed(1), n: xs.length } : null;
  };
  const removeMs = editMs(vs, 'remove'), addBack = editMs(vs, 'add'), addFree = editMs(free, 'add');
  return { rebuildAllMs: full, cells, editRemoveMs: removeMs, editAddMs: addBack, editAddOnFreeGroundMs: addFree };
}

/** BatchedMesh versus InstancedMesh for the crowd: 120 walkers, 40 cars, 150 trees over 24 geometries (8 kinds x 3 levels of detail), 160 moving each frame. */
export function batching(handle: any, frames = 120) {
  const { renderer } = handle;
  const kinds: { name: string; make: (b: Builder, lod: number, seed: number) => void; count: number[] }[] = [];
  for (const k of ['adult', 'kid', 'dress'] as PersonKind[]) kinds.push({ name: `person-${k}`, make: (b, l, s) => person(b, k, 0, 0, 0, l, s), count: [5, 15, 20] });
  for (const k of ['hatch', 'van'] as CarKind[]) kinds.push({ name: `car-${k}`, make: (b, l, s) => car(b, new Builder(), k, 0, 0, 0, l, s), count: [3, 7, 10] });
  for (const k of ['round', 'conifer', 'blossom'] as TreeKind[]) kinds.push({ name: `tree-${k}`, make: (b, l, s) => tree(b, k, 0, 0, 1, l, s), count: [7, 17, 26] });
  const geos: { geo: BufferGeometry; name: string; lod: number; count: number; moving: boolean }[] = [];
  for (const k of kinds) for (let lod = 0; lod < 3; lod++) { const b = new Builder(); k.make(b, lod, 1); geos.push({ geo: b.geometry(), name: k.name, lod, count: k.count[lod]!, moving: !k.name.startsWith('tree') }); }
  const total = geos.reduce((a, g) => a + g.count, 0), moving = geos.reduce((a, g) => a + (g.moving ? g.count : 0), 0);
  const tris = geos.reduce((a, g) => a + g.count * (g.geo.index!.count / 3), 0);

  const mk = () => {
    const scene = new Scene(); scene.background = new Color(0xcfe3e6);
    const sun = new DirectionalLight(0xffe2bc, 2.5); sun.position.set(-9, 11, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    const s = sun.shadow.camera; s.left = s.bottom = -22; s.right = s.top = 22; s.near = 1; s.far = 60;
    scene.add(sun, new HemisphereLight(0xbcd2f0, 0xf6dcc0, 1.6));
    const ground = new Mesh(new PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: 0x72b648 })); ground.receiveShadow = true; scene.add(ground);
    const cam = new PerspectiveCamera(46, 1400 / 880, 0.1, 400); cam.position.set(0, 9, 22); cam.lookAt(0, 0, 0);
    return { scene, cam };
  };
  const rng = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const inst: { g: number; x: number; z: number; moving: boolean; id: number }[] = [];
  geos.forEach((g, gi) => { for (let c = 0; c < g.count; c++) inst.push({ g: gi, x: (rng(inst.length * 2) - 0.5) * 36, z: (rng(inst.length * 2 + 1) - 0.5) * 24, moving: g.moving, id: 0 }); });
  const m4 = new Matrix4(), v3 = new Vector3(), col = new Color();
  const place = (m: Matrix4, i: { x: number; z: number; moving: boolean }, t: number) => m.makeTranslation(i.x + (i.moving ? Math.sin(t + i.x) * 0.5 : 0), 0, i.z + (i.moving ? Math.cos(t * 0.7 + i.z) * 0.5 : 0));
  const gl = renderer.getContext(), px = new Uint8Array(4);
  const run = (scene: Scene, cam: PerspectiveCamera, update: (t: number) => void) => {
    for (let i = 0; i < 5; i++) { update(i * 0.1); renderer.render(scene, cam); }
    let up = 0, rd = 0;
    for (let i = 0; i < frames; i++) {
      const t0 = performance.now(); update(i * 0.05); const t1 = performance.now();
      renderer.render(scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      up += t1 - t0; rd += performance.now() - t1;
    }
    const info = renderer.info.render;
    return { updateMsPerFrame: r3(up / frames), renderMsPerFrame: r3(rd / frames), calls: info.calls, triangles: info.triangles };
  };
  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const result: Record<string, unknown> = { instances: total, moving, geometries: geos.length, trianglesPerPass: Math.round(tris), multiDrawExtension: renderer.extensions.has('WEBGL_multi_draw'), gl: gl.getParameter(gl.RENDERER) };

  // A: InstancedMesh, one per geometry (24 meshes)
  {
    const { scene, cam } = mk(); const meshes: InstancedMesh[] = [], lists: typeof inst[] = [];
    geos.forEach((g, gi) => { const im = new InstancedMesh(g.geo, mat, g.count); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); meshes.push(im); lists.push(inst.filter((i) => i.g === gi)); });
    result.instanced24 = run(scene, cam, (t) => { lists.forEach((l, gi) => { if (!geos[gi]!.moving && t > 0.01) return; l.forEach((i, k) => meshes[gi]!.setMatrixAt(k, place(m4, i, t))); meshes[gi]!.instanceMatrix.needsUpdate = true; }); });
    for (const m of meshes) { scene.remove(m); m.dispose(); }
  }
  // A2: InstancedMesh with the plan's fallback shape: one per kind at the two lower tiers only (16 meshes: T0 stays unbatched as 'dedicated' singles, counted as 0 here)
  {
    const { scene, cam } = mk(); const meshes: InstancedMesh[] = [], lists: typeof inst[] = [];
    geos.forEach((g, gi) => { if (g.lod === 0) return; const im = new InstancedMesh(g.geo, mat, g.count); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); meshes.push(im); lists.push(inst.filter((i) => i.g === gi)); });
    const gsel = geos.map((g, gi) => [g, gi] as const).filter(([g]) => g.lod > 0).map(([, gi]) => gi);
    result.instanced16_noT0 = run(scene, cam, (t) => { lists.forEach((l, k) => { if (!geos[gsel[k]!]!.moving && t > 0.01) return; l.forEach((i, j) => meshes[k]!.setMatrixAt(j, place(m4, i, t))); meshes[k]!.instanceMatrix.needsUpdate = true; }); });
    for (const m of meshes) { scene.remove(m); m.dispose(); }
  }
  // B: BatchedMesh, one mesh, all 24 geometries
  const batched = (label: string, disableMultiDraw: boolean) => {
    const { scene, cam } = mk();
    const vtx = geos.reduce((a, g) => a + g.geo.getAttribute('position').count, 0), idx = geos.reduce((a, g) => a + g.geo.index!.count, 0);
    const bm = new BatchedMesh(total, vtx, idx, disableMultiDraw ? new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }) : mat);
    bm.castShadow = bm.receiveShadow = true;
    const gid = geos.map((g) => bm.addGeometry(g.geo));
    const ids = inst.map((i) => { const id = bm.addInstance(gid[i.g]!); bm.setColorAt(id, col.setHSL(rng(id), 0.4, 0.7)); return id; });
    scene.add(bm);
    const saved = renderer.extensions.get;
    if (disableMultiDraw) renderer.extensions.get = (n: string) => (n === 'WEBGL_multi_draw' ? null : saved.call(renderer.extensions, n));
    try {
      result[label] = run(scene, cam, (t) => { inst.forEach((i, k) => { if (i.moving || t < 0.01) bm.setMatrixAt(ids[k]!, place(m4, i, t)); }); });
    } catch (e) { result[label] = { error: String(e) }; }
    renderer.extensions.get = saved;
    scene.remove(bm); bm.dispose();
  };
  void v3;
  batched('batched1', false);
  batched('batched1_noMultiDrawExt', true);
  void BoxGeometry;
  return result;
}

/** Tier texture: the town material gains one nearest R8 fetch at (bid) plus a discard. Measured on the live dense town; `flagged` is the share of buildings discarded. */
export function tierCost(handle: any, flagged: number, frames = 60) {
  const { town, renderer, view } = handle;
  const mat = town.material;
  const gl = renderer.getContext(), px = new Uint8Array(4);
  const orig = mat.onBeforeCompile;
  const N = town.glow.uOccN.value as number;
  const tex = town.occTex.clone(); // same size and format as the occupancy texture
  const data = new Uint8Array(N); for (let i = 0; i < N; i++) data[i] = (i * 2654435761 % 1000) / 1000 < flagged ? 255 : 0;
  tex.image = { data, width: N, height: 1 }; tex.needsUpdate = true;
  const frame = () => { for (let i = 0; i < 5; i++) renderer.render(view.scene, view.camera); const t = performance.now(); for (let i = 0; i < frames; i++) { renderer.render(view.scene, view.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return r3((performance.now() - t) / frames); };
  mat.customProgramCacheKey = () => 'base'; mat.needsUpdate = true;
  const base = frame();
  mat.onBeforeCompile = (sh: any, r: any) => {
    orig(sh, r);
    sh.uniforms.uTier = { value: tex };
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform sampler2D uTier;\nvoid main() {\nif (texture2D(uTier, vec2((floor(vBid + 0.5) + 0.5) / uOccN, 0.5)).r > 0.5) discard;');
  };
  mat.customProgramCacheKey = () => 'tier'; mat.needsUpdate = true;
  const tier = frame();
  mat.onBeforeCompile = orig; mat.customProgramCacheKey = () => 'base'; mat.needsUpdate = true;
  return { frameMsBase: base, frameMsWithTierFetchAndDiscard: tier, flagged, trianglesDrawn: renderer.info.render.triangles, gl: gl.getParameter(gl.RENDERER) };
}

/** Shadow window: texel size, triangles in both passes and frame time for the old whole-island frustum and followed windows. */
export function shadowWindows(handle: any, halves: number[], frames = 40) {
  const { renderer, view } = handle;
  const gl = renderer.getContext(), px = new Uint8Array(4);
  const out: Record<string, unknown>[] = [];
  for (const h of halves) {
    view.shadow.half = h;
    view.followCamera();
    for (let i = 0; i < 4; i++) renderer.render(view.scene, view.camera);
    const t = performance.now();
    for (let i = 0; i < frames; i++) { renderer.render(view.scene, view.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    const half = h === 0 ? 'island' : h;
    const used = view.shadow.last as number;
    out.push({ half, windowUnits: +(used * 2).toFixed(1), texelCm: +(((used * 2) / 2048) * 100).toFixed(2), frameMs: r3((performance.now() - t) / frames), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles });
  }
  view.shadow.half = -1;
  return out;
}
