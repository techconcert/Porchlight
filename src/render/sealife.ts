import {
  BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Quaternion, Scene, Vector3, type Material,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BUILD_DEPTH, PALETTE, SEA_Y } from '../config';
import type { Grid } from '../grid/grid';
import { DEEP_LIMIT, ball, bake, boatPose, mulberry, reachOf, sstep, type Plan } from './opensea';

/**
 * Sea life (v3 #40): rare, calm, readable events over the open sea, two draw calls in all.
 *  - solid (1): dolphin pods leaping in deep water, a whale that surfaces with a spout, a fish that jumps in the shallows, and gulls circling the lighthouse and a boat (by day);
 *    every creature is a rigid part re-posed each frame into one dynamic buffer (the same way the boats of render/opensea.ts are);
 *  - soft (1): splash rings where a creature leaves or enters the water, and the shadows of small fish schools drifting over the shallows.
 * Every event is a pure function of the map seed and a time slot (`SeaPlan.dolphin(n)` and so on): positions are sampled from the seabed (dolphins and whales only where the water is deep, well
 * past the deep limit; fish only in the buildable shallows), so the same seed always gives the same sea. Only one event of a kind is ever in progress. Rounded blobs in the game's palette, no realism.
 * Not built here: buoys, lobster pots, sparkle and moon glints (the issue lists them; they need the shore and the town's piers, left for a later pass).
 */
export const SEALIFE_CALL_BUDGET = 2;
const TAU = Math.PI * 2;
const DOLPHIN_PERIOD = 38, WHALE_PERIOD = 95, JUMP_PERIOD = 11;
const JUMP_FISH = 0.9, DOLPHIN_JUMP = 1.6, DOLPHIN_GAP = 0.4, DOLPHIN_LEN = 5.5, DOLPHIN_H = 1.3, WHALE_DUR = 9, RING_LIFE = 1.4;

export interface DolphinEvent { t0: number; dur: number; x: number; z: number; yaw: number; count: number }
export interface WhaleEvent { t0: number; dur: number; x: number; z: number; yaw: number }
export interface JumpEvent { t0: number; dur: number; x: number; z: number; yaw: number }
export interface School { x: number; z: number; fish: { r: number; w: number; phase: number; size: number }[] }
export interface Gull { cx: number; cz: number; y: number; r: number; w: number; phase: number; boat: number; flap: number }
export interface SeaPlan {
  seed: number;
  dolphin(n: number): DolphinEvent | null;
  whale(n: number): WhaleEvent | null;
  jump(n: number): JumpEvent | null;
  schools: School[];
  gulls: Gull[];
}

/** Pure sea-life plan for a map seed, over the grid's seabed and (for the boats and lighthouse) the open-sea plan. */
export function planSeaLife(seed: number, grid: Grid, open: Plan | null): SeaPlan {
  const reach = reachOf(grid), rngFor = (kind: number, n: number) => { const r = mulberry((Math.imul(seed | 0, 2654435761) ^ Math.imul(kind, 40503) ^ Math.imul(n, 9973) ^ 0x6c8e9cf5) | 0); r(); return r; };
  const clearOfIslets = (x: number, z: number) => !open || open.islets.every((o) => Math.hypot(x - o.x, z - o.z) > o.cap + 10);
  /** A point in deep water (at least `margin` past the deep limit) between two radii from the island centre. */
  const deepPoint = (r: () => number, r0: number, r1: number, margin: number): [number, number] | null => {
    for (let k = 0; k < 60; k++) { const a = r() * TAU, d = r0 + r() * (r1 - r0), x = Math.cos(a) * d, z = Math.sin(a) * d; if (grid.seabed.dist(x, -z) >= DEEP_LIMIT + margin && clearOfIslets(x, z)) return [x, z]; }
    return null;
  };
  /** A point in the buildable shallows (the water is wet but no deeper than a house can stand in, with a little margin). */
  const shallowPoint = (r: () => number): [number, number] | null => {
    for (let k = 0; k < 80; k++) { const a = r() * TAU, d = r() * (reach + 6), x = Math.cos(a) * d, z = Math.sin(a) * d, depth = SEA_Y - grid.seabed.height(x, -z); if (depth >= 0.45 && depth <= BUILD_DEPTH + 0.3) return [x, z]; }
    return null;
  };
  /** True when a boat is within `d` of (x, z) at the start, middle or end of an event (the event is dropped: a pod never leaps through a hull). */
  const boatNear = (x: number, z: number, t0: number, dur: number, d: number) => !!open && open.boats.some((b) => [t0, t0 + dur / 2, t0 + dur].some((t) => { const p = boatPose(b, t); return Math.hypot(p.x - x, p.z - z) < d; }));
  const schools: School[] = [];
  for (let k = 0; k < 6; k++) {
    const r = rngFor(4, k), p = shallowPoint(r);
    if (p) schools.push({ x: p[0], z: p[1], fish: Array.from({ length: 3 }, () => ({ r: 0.8 + r() * 0.9, w: (0.25 + r() * 0.2) * (r() < 0.5 ? 1 : -1), phase: r() * TAU, size: 0.3 + r() * 0.15 })) });
  }
  const gulls: Gull[] = [];
  if (open?.lamp) for (let i = 0; i < 3; i++) gulls.push({ cx: open.lamp.x, cz: open.lamp.z, y: open.lamp.y + 0.5 + i * 0.9, r: 7 + i * 1.6, w: 0.5 * (i % 2 ? 0.85 : 1), phase: i * 2.1, boat: -1, flap: 5 + i });
  if (open && open.boats.length) for (let i = 0; i < 2; i++) gulls.push({ cx: 0, cz: 0, y: 2.6 + i * 0.5, r: 2.4 + i * 0.9, w: 0.9, phase: i * 3.1, boat: 0, flap: 6 + i });
  return {
    seed, schools, gulls,
    dolphin(n) {
      const r = rngFor(1, n);
      if (r() > 0.7) return null;
      const t0 = n * DOLPHIN_PERIOD + r() * 22, count = 2 + Math.floor(r() * 2), dur = DOLPHIN_JUMP + (count - 1) * DOLPHIN_GAP, p = deepPoint(r, reach + 22, reach + 95, 8);
      return p && !boatNear(p[0], p[1], t0, dur, 12) ? { t0, dur, x: p[0], z: p[1], yaw: r() * TAU, count } : null;
    },
    whale(n) {
      const r = rngFor(2, n);
      if (r() > 0.6) return null;
      const t0 = n * WHALE_PERIOD + r() * 40, p = deepPoint(r, reach + 60, reach + 125, 30);
      return p && !boatNear(p[0], p[1], t0, WHALE_DUR, 16) ? { t0, dur: WHALE_DUR, x: p[0], z: p[1], yaw: r() * TAU } : null;
    },
    jump(n) {
      const r = rngFor(3, n);
      if (r() > 0.8) return null;
      const p = shallowPoint(r);
      return p ? { t0: n * JUMP_PERIOD + r() * 6, dur: JUMP_FISH, x: p[0], z: p[1], yaw: r() * TAU } : null;
    },
  };
}

// ---------------------------------------------------------------- creatures (local frame: +x forward, y up)

interface Src { pos: Float32Array; nrm: Float32Array; col: Float32Array; count: number }
const SKIN = { dolphinBack: new Color(0x5b7cae), whaleBack: new Color(0x566c96), belly: new Color(PALETTE.trim), whaleBelly: new Color(0xdde7ef) };
const two = (back: Color, belly: Color, y0: number, y1: number) => (_x: number, y: number) => new Color().copy(belly).lerp(back, sstep(y0, y1, y));
const merged = (parts: BufferGeometry[]): Src => {
  const g = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  return { pos: Float32Array.from(g.getAttribute('position').array), nrm: Float32Array.from(g.getAttribute('normal').array), col: Float32Array.from(g.getAttribute('color').array), count: g.getAttribute('position').count };
};
/** A rounded blob of radii (rx, ry, rz) at (x, y, z), rolled by `roll` about z. */
const blob = (rx: number, ry: number, rz: number, x: number, y: number, z: number, colour: number | ((x: number, y: number, z: number) => Color), roll = 0) =>
  bake(ball(), colour, new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), roll), new Vector3(rx, ry, rz)));
const dolphinSrc = (): Src => {
  const c = two(SKIN.dolphinBack, SKIN.belly, -0.1, 0.12);
  return merged([blob(0.85, 0.3, 0.3, 0, 0, 0, c), blob(0.32, 0.1, 0.11, 0.95, -0.04, 0, c), blob(0.5, 0.17, 0.17, -0.8, 0.02, 0, c), blob(0.26, 0.24, 0.05, -0.05, 0.28, 0, SKIN.dolphinBack.getHex(), 0.6),
    blob(0.14, 0.05, 0.4, -1.25, 0.05, 0, SKIN.dolphinBack.getHex()), blob(0.28, 0.04, 0.15, 0.3, -0.16, 0.3, SKIN.dolphinBack.getHex(), -0.4), blob(0.28, 0.04, 0.15, 0.3, -0.16, -0.3, SKIN.dolphinBack.getHex(), -0.4)]);
};
const whaleSrc = (): Src => {
  const c = two(SKIN.whaleBack, SKIN.whaleBelly, -0.5, 0.2);
  return merged([blob(3.4, 0.95, 1.15, 0, 0, 0, c), blob(1.3, 0.8, 1.0, 2.6, -0.05, 0, c), blob(0.35, 0.4, 0.07, -0.8, 0.95, 0, SKIN.whaleBack.getHex(), 0.5),
    blob(0.9, 0.1, 0.34, 1.0, -0.55, 0.95, SKIN.whaleBack.getHex(), -0.3), blob(0.9, 0.1, 0.34, 1.0, -0.55, -0.95, SKIN.whaleBack.getHex(), -0.3)]);
};
const puffSrc = () => merged([blob(1, 1, 1, 0, 0, 0, 0xf4fbff)]);
const fishSrc = () => merged([blob(0.2, 0.07, 0.07, 0, 0, 0, 0xdfe8ee), blob(0.08, 0.06, 0.02, -0.22, 0, 0, 0xb9c8d6)]);
const gullBody = () => merged([blob(0.3, 0.1, 0.1, 0, 0, 0, 0xf6f6f2), blob(0.1, 0.07, 0.07, 0.3, 0.06, 0, 0xf6f6f2), blob(0.07, 0.025, 0.03, 0.4, 0.05, 0, 0xf0a030), blob(0.14, 0.02, 0.06, -0.32, 0.01, 0, 0xb9bcc4)]);
const gullWing = () => merged([blob(0.2, 0.025, 0.46, 0, 0.04, 0.45, 0xc4c8d0)]);

// ---------------------------------------------------------------- scene object

interface Prim { src: Src; start: number }
const RINGS = 10, RING_SEG = 16, RING_VERTS = RING_SEG * 3, SHADOWS = 18, SHADOW_VERTS = 7, WATER_Y = SEA_Y + 0.05;

export interface SeaLife {
  group: Group;
  plan: SeaPlan | null;
  /** Build for a map (disposing the previous one); `open` is the open-sea plan (boats and lighthouse for the gulls). */
  set(seed: number, grid: Grid, open: Plan | null): SeaPlan;
  /** Advance to time t (seconds); `day` 0..1 (gulls fly by day). */
  update(t: number, day: number): void;
  stats(): { calls: number; triangles: number };
  dispose(): void;
}

export function createSeaLife(scene: Scene): SeaLife {
  const group = new Group();
  const solidMat = new MeshLambertMaterial({ vertexColors: true });
  const softMat = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const mats: Material[] = [solidMat, softMat];
  let meshes: Mesh[] = [], openRef: Plan | null = null;
  let prims: Prim[] = [], shown: boolean[] = [], pos: Float32Array = new Float32Array(0), nrm: Float32Array = new Float32Array(0), solidGeo: BufferGeometry | null = null;
  let softPos: Float32Array = new Float32Array(0), softCol: Float32Array = new Float32Array(0), softGeo: BufferGeometry | null = null, ringsUsed = 0;
  // Prim slots: [0..2] dolphins, [3] whale, [4..9] spout puffs, [10] jumping fish, then per gull (body, left wing, right wing).
  const D0 = 0, W0 = 3, P0 = 4, F0 = 10, G0 = 11;
  const M = new Matrix4(), Q = new Quaternion(), Qa = new Quaternion(), V = new Vector3(), S = new Vector3(), ONE = new Vector3(1.7, 1.7, 1.7), UP = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1);
  const put = (k: number, m: Matrix4) => {
    const p = prims[k]!, s = p.src;
    for (let i = 0; i < s.count; i++) {
      const o = (p.start + i) * 3;
      V.set(s.pos[i * 3]!, s.pos[i * 3 + 1]!, s.pos[i * 3 + 2]!).applyMatrix4(m); pos[o] = V.x; pos[o + 1] = V.y; pos[o + 2] = V.z;
      V.set(s.nrm[i * 3]!, s.nrm[i * 3 + 1]!, s.nrm[i * 3 + 2]!).transformDirection(m); nrm[o] = V.x; nrm[o + 1] = V.y; nrm[o + 2] = V.z;
    }
    shown[k] = true;
  };
  const hide = (k: number) => {
    if (!shown[k]) return;
    const p = prims[k]!;
    pos.fill(0, p.start * 3, (p.start + p.src.count) * 3);
    shown[k] = false;
  };
  /** Pose prim k at (x, y, z) heading `yaw` (+x forward), pitched about z, rolled about x, uniformly scaled. */
  const pose = (k: number, x: number, y: number, z: number, yaw: number, pitch = 0, roll = 0, scale = 1) => {
    Q.setFromAxisAngle(UP, yaw).multiply(Qa.setFromAxisAngle(Z, pitch)).multiply(Qa.setFromAxisAngle(X, roll));
    put(k, M.compose(V.set(x, y, z), Q, S.set(scale, scale, scale)));
  };
  const ringAt = (x: number, z: number, age: number, size: number) => {
    if (age < 0 || age > RING_LIFE || ringsUsed >= RINGS) return;
    const k = ringsUsed++, u = age / RING_LIFE, r = size * (0.25 + 1.4 * Math.sqrt(u)), a = 0.7 * (1 - u) * (1 - u), base = k * RING_VERTS;
    for (let row = 0; row < 3; row++) for (let j = 0; j < RING_SEG; j++) {
      const ang = (j / RING_SEG) * TAU, rr = r * [0.6, 0.85, 1][row]!, v = base + row * RING_SEG + j;
      softPos[v * 3] = x + Math.cos(ang) * rr; softPos[v * 3 + 1] = WATER_Y; softPos[v * 3 + 2] = z + Math.sin(ang) * rr;
      softCol[v * 4 + 3] = row === 1 ? a : 0;
    }
  };
  const api: SeaLife = {
    group, plan: null,
    set(seed, grid, open) {
      clear();
      openRef = open;
      const plan = planSeaLife(seed, grid, open);
      api.plan = plan;
      const srcs: Src[] = [dolphinSrc(), dolphinSrc(), dolphinSrc(), whaleSrc(), ...Array.from({ length: 6 }, puffSrc), fishSrc()];
      const wing = gullWing(), body = gullBody();
      for (let i = 0; i < plan.gulls.length; i++) srcs.push(body, wing, wing);
      let total = 0;
      prims = srcs.map((src) => { const p = { src, start: total }; total += src.count; return p; });
      shown = prims.map(() => false);
      pos = new Float32Array(total * 3); nrm = new Float32Array(total * 3);
      const col = new Float32Array(total * 3);
      prims.forEach((p) => col.set(p.src.col, p.start * 3));
      solidGeo = new BufferGeometry();
      solidGeo.setAttribute('position', new Float32BufferAttribute(pos, 3).setUsage(DynamicDrawUsage));
      solidGeo.setAttribute('normal', new Float32BufferAttribute(nrm, 3).setUsage(DynamicDrawUsage));
      solidGeo.setAttribute('color', new Float32BufferAttribute(col, 3));
      pos = solidGeo.getAttribute('position').array as Float32Array; nrm = solidGeo.getAttribute('normal').array as Float32Array; // (attributes copy what they are given: pose into their own arrays)
      // Soft mesh: rings then shadows, all white with a per-vertex alpha (dark for the shadows).
      const nv = RINGS * RING_VERTS + SHADOWS * SHADOW_VERTS, idx: number[] = [];
      softCol = new Float32Array(nv * 4);
      for (let k = 0; k < RINGS; k++) for (let j = 0; j < RING_VERTS; j++) softCol.set([1, 1, 1, 0], (k * RING_VERTS + j) * 4);
      for (let k = 0; k < RINGS; k++) for (let row = 0; row < 2; row++) for (let j = 0; j < RING_SEG; j++) {
        const a = k * RING_VERTS + row * RING_SEG + j, b = k * RING_VERTS + row * RING_SEG + (j + 1) % RING_SEG;
        idx.push(a, a + RING_SEG, b, b, a + RING_SEG, b + RING_SEG);
      }
      for (let k = 0; k < SHADOWS; k++) {
        const base = RINGS * RING_VERTS + k * SHADOW_VERTS;
        for (let j = 0; j < SHADOW_VERTS; j++) softCol.set([0.05, 0.12, 0.2, 0], (base + j) * 4);
        for (let j = 0; j < 6; j++) idx.push(base, base + 1 + j, base + 1 + (j + 1) % 6);
      }
      softGeo = new BufferGeometry();
      softGeo.setAttribute('position', new Float32BufferAttribute(nv * 3, 3).setUsage(DynamicDrawUsage));
      softGeo.setAttribute('color', new Float32BufferAttribute(softCol, 4).setUsage(DynamicDrawUsage));
      softGeo.setIndex(idx);
      softPos = softGeo.getAttribute('position').array as Float32Array; softCol = softGeo.getAttribute('color').array as Float32Array;
      for (const [g, m, order] of [[solidGeo, solidMat, 3], [softGeo, softMat, 4]] as const) { const o = new Mesh(g, m); o.renderOrder = order; o.frustumCulled = false; group.add(o); meshes.push(o); }
      scene.add(group);
      api.update(0, 1);
      return plan;
    },
    update(t, day) {
      const plan = api.plan;
      if (!plan || !solidGeo || !softGeo) return;
      ringsUsed = 0;
      softPos.fill(0, 0, RINGS * RING_VERTS * 3);
      for (let k = 0; k < RINGS; k++) for (let j = 0; j < RING_VERTS; j++) softCol[(k * RING_VERTS + j) * 4 + 3] = 0;
      // Dolphins: each leaps in an arc along the pod's heading, one after the other, side by side.
      const d = plan.dolphin(Math.floor(t / DOLPHIN_PERIOD)), dx = d ? Math.cos(d.yaw) : 0, dz = d ? -Math.sin(d.yaw) : 0;
      for (let i = 0; i < 3; i++) {
        const u = d && i < d.count ? (t - d.t0 - i * DOLPHIN_GAP) / DOLPHIN_JUMP : -1;
        if (d && i < d.count) { ringAt(d.x + dx * -DOLPHIN_LEN / 2 - dz * (i - (d.count - 1) / 2) * 1.3, d.z + dz * -DOLPHIN_LEN / 2 + dx * (i - (d.count - 1) / 2) * 1.3, t - d.t0 - i * DOLPHIN_GAP, 0.7); ringAt(d.x + dx * DOLPHIN_LEN / 2 - dz * (i - (d.count - 1) / 2) * 1.3, d.z + dz * DOLPHIN_LEN / 2 + dx * (i - (d.count - 1) / 2) * 1.3, t - d.t0 - i * DOLPHIN_GAP - DOLPHIN_JUMP, 0.7); }
        if (d && u > 0 && u < 1) {
          const lat = (i - (d.count - 1) / 2) * 1.3, s = (u - 0.5) * DOLPHIN_LEN;
          pose(D0 + i, d.x + dx * s - dz * lat, SEA_Y - 0.15 + DOLPHIN_H * 4 * u * (1 - u), d.z + dz * s + dx * lat, d.yaw, Math.atan((DOLPHIN_H * 4 * (1 - 2 * u)) / DOLPHIN_LEN), 0, 1);
        } else hide(D0 + i);
      }
      // Whale: rises slowly until its back breaks the surface, glides, blows (a fountain of puffs), then sinks.
      const w = plan.whale(Math.floor(t / WHALE_PERIOD)), tau = w ? t - w.t0 : -1;
      if (w && tau > 0 && tau < w.dur) {
        const lift = sstep(0, 2.5, tau) * (1 - sstep(6.5, 9, tau)), wx = Math.cos(w.yaw), wz = -Math.sin(w.yaw), fx = w.x + wx * 0.25 * tau, fz = w.z + wz * 0.25 * tau, by = SEA_Y - 1.5 + 1.5 * lift;
        pose(W0, fx, by, fz, w.yaw, 0.1 * (1 - 2 * sstep(0, 9, tau)), 0, 1);
        for (let i = 0; i < 6; i++) {
          const age = (tau - 3 - i * 0.22) / 1.3;
          if (age > 0 && age < 1) pose(P0 + i, fx + wx * 2.4 + wz * (i % 2 ? 1 : -1) * 0.9 * age * age, SEA_Y + 1.0 + age * 2.4 - age * age * 0.8, fz + wz * 2.4 - wx * (i % 2 ? 1 : -1) * 0.9 * age * age, 0, 0, 0, 0.12 + 0.34 * Math.sin(Math.PI * age));
          else hide(P0 + i);
        }
        ringAt(w.x + wx * 0.25 * 1.5, w.z + wz * 0.25 * 1.5, tau - 1.5, 2.2); ringAt(w.x + wx * 0.25 * 8, w.z + wz * 0.25 * 8, tau - 8, 2.2);
      } else { hide(W0); for (let i = 0; i < 6; i++) hide(P0 + i); if (w) { ringAt(w.x, w.z, tau - 1.5, 2.2); ringAt(w.x, w.z, tau - 8, 2.2); } }
      // The jumping fish in the shallows.
      const j = plan.jump(Math.floor(t / JUMP_PERIOD)), uj = j ? (t - j.t0) / j.dur : -1;
      if (j && uj > 0 && uj < 1) {
        const s = (uj - 0.5) * 1.0, jx = Math.cos(j.yaw), jz = -Math.sin(j.yaw);
        pose(F0, j.x + jx * s, SEA_Y - 0.03 + 0.55 * 4 * uj * (1 - uj), j.z + jz * s, j.yaw, Math.atan((0.55 * 4 * (1 - 2 * uj)) / 1.0), 0, 1);
      } else hide(F0);
      if (j) { ringAt(j.x + Math.cos(j.yaw) * 0.5, j.z - Math.sin(j.yaw) * 0.5, t - j.t0 - j.dur, 0.35); ringAt(j.x - Math.cos(j.yaw) * 0.5, j.z + Math.sin(j.yaw) * 0.5, t - j.t0, 0.3); }
      // Gulls (by day): circles round the lamp and round a boat, wings beating, banking into the turn.
      plan.gulls.forEach((g, i) => {
        const k = G0 + i * 3;
        if (day < 0.5) { hide(k); hide(k + 1); hide(k + 2); return; }
        const th = g.phase + g.w * t;
        let cx = g.cx, cz = g.cz;
        if (g.boat >= 0) { const b = boatPose(openRef!.boats[g.boat]!, t); cx = b.x; cz = b.z; }
        const sg = Math.sign(g.w), x = cx + Math.cos(th) * g.r, z = cz + Math.sin(th) * g.r, y = g.y + 0.25 * Math.sin(t * 0.7 + g.phase), yaw = Math.atan2(-Math.cos(th) * sg, -Math.sin(th) * sg);
        const flap = 0.5 * Math.sin(t * g.flap + g.phase) - 0.1, bank = 0.35 * Math.sign(g.w);
        Q.setFromAxisAngle(UP, yaw).multiply(Qa.setFromAxisAngle(X, bank));
        put(k, M.compose(V.set(x, y, z), Q, ONE));
        for (const side of [0, 1]) {
          const q2 = new Quaternion().copy(Q).multiply(Qa.setFromAxisAngle(X, side ? Math.PI - flap : flap));
          put(k + 1 + side, M.compose(V.set(x, y, z), q2, ONE));
        }
      });
      // Fish shadows over the shallows: small soft ellipses circling inside their school.
      let sh = 0;
      for (const s of plan.schools) for (const f of s.fish) {
        if (sh >= SHADOWS) break;
        const a = f.phase + f.w * t, fx = s.x + Math.cos(a) * f.r, fz = s.z + Math.sin(a) * f.r, head = Math.atan2(Math.cos(a) * f.w, -Math.sin(a) * f.w), base = RINGS * RING_VERTS + sh * SHADOW_VERTS;
        const cs = Math.cos(head), sn = Math.sin(head);
        const put2 = (v: number, lx: number, lz: number, al: number) => { softPos[(base + v) * 3] = fx + lx * cs + lz * sn; softPos[(base + v) * 3 + 1] = WATER_Y; softPos[(base + v) * 3 + 2] = fz - lx * sn + lz * cs; softCol[(base + v) * 4 + 3] = al; };
        put2(0, 0, 0, 0.3);
        for (let q = 0; q < 6; q++) { const ang = (q / 6) * TAU; put2(1 + q, Math.cos(ang) * f.size, Math.sin(ang) * f.size * 0.38, 0); }
        sh++;
      }
      solidGeo.getAttribute('position').needsUpdate = true; solidGeo.getAttribute('normal').needsUpdate = true;
      softGeo.getAttribute('position').needsUpdate = true; softGeo.getAttribute('color').needsUpdate = true;
    },
    stats() {
      let triangles = 0;
      for (const m of meshes) { const g = m.geometry; triangles += (g.index ? g.index.count : g.getAttribute('position').count) / 3; }
      return { calls: meshes.length, triangles };
    },
    dispose() { clear(); for (const m of mats) m.dispose(); },
  };
  function clear() {
    for (const m of meshes) { group.remove(m); m.geometry.dispose(); }
    meshes = []; solidGeo = null; softGeo = null; prims = []; shown = []; api.plan = null;
    scene.remove(group);
  }
  return api;
}
