import { BufferGeometry, Color, Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh, MeshLambertMaterial, Object3D, type Scene } from 'three';
import { CAR_L, CAR_W, MAX_CARS, PALETTE } from '../config';
import type { Car } from '../town/traffic';

/** Part ids: 0 body (per-instance colour), 1 glass, 2 wheel / trim, 3 headlight, 4 tail light. Cars face +z. */
type V = [number, number, number];

/** Flat-shaded solid from quads/triangles; each face is wound to point away from `c` (the solid's centre). */
class Solid {
  pos: number[] = [];
  part: number[] = [];
  col: number[] = [];
  constructor(private readonly c: V) {}
  face(pts: V[], part: number, color: number): void {
    const [a, b, d] = pts as [V, V, V];
    const n: V = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])];
    const out = n[0] * (a[0] - this.c[0]) + n[1] * (a[1] - this.c[1]) + n[2] * (a[2] - this.c[2]) > 0;
    const p = out ? pts : [...pts].reverse();
    const rgb = new Color(color).toArray();
    for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0]!, p[i]!, p[i + 1]!]) { this.pos.push(...q); this.part.push(part); this.col.push(...rgb); }
  }
  /** Frustum (bottom y0 z[zb0,zb1] half-width wb; top y1 z[zt0,zt1] half-width wt); parts for front, back, left, right, top, bottom is open. */
  frustum(y0: number, y1: number, zb: [number, number], wb: number, zt: [number, number], wt: number, parts: [number, number, number, number, number], colors: number[]): void {
    const B = (x: number, z: number): V => [x, y0, z], T = (x: number, z: number): V => [x, y1, z];
    const f = [[B(-wb, zb[1]), B(wb, zb[1]), T(wt, zt[1]), T(-wt, zt[1])], [B(-wb, zb[0]), B(wb, zb[0]), T(wt, zt[0]), T(-wt, zt[0])],
      [B(-wb, zb[0]), B(-wb, zb[1]), T(-wt, zt[1]), T(-wt, zt[0])], [B(wb, zb[0]), B(wb, zb[1]), T(wt, zt[1]), T(wt, zt[0])],
      [T(-wt, zt[0]), T(wt, zt[0]), T(wt, zt[1]), T(-wt, zt[1])]];
    f.forEach((q, i) => this.face(q, parts[i]!, colors[i]!));
  }
  /** Wheel: 8-sided prism about the x axis (outer cap and rim only). */
  wheel(x: number, y: number, z: number, r: number, w: number): void {
    const ring = (dx: number): V[] => Array.from({ length: 8 }, (_, i) => [x + dx, y + Math.cos((i / 8) * Math.PI * 2) * r, z + Math.sin((i / 8) * Math.PI * 2) * r] as V);
    const o = ring(Math.sign(x) * w / 2), n = ring(-Math.sign(x) * w / 2);
    this.face(o, 2, PALETTE.wheel);
    for (let i = 0; i < 8; i++) this.face([o[i]!, o[(i + 1) % 8]!, n[(i + 1) % 8]!, n[i]!], 2, PALETTE.wheel);
  }
  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('part', new Float32BufferAttribute(this.part, 1));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}

const GL = PALETTE.carGlass, DARK = PALETTE.wheel, W = CAR_W / 2, L = CAR_L / 2, GAP = 0.02;

/** Rounded boxy hatchback, about 150 triangles. */
function hatchback(): BufferGeometry {
  const s = new Solid([0, 0.08, 0]);
  s.frustum(0.03, 0.075, [-L, L], W, [-L, L], W, [0, 0, 0, 0, 0], [0, 0, 0, 0, 0].map(() => 0xffffff));
  s.frustum(0.075, 0.1, [-L, L], W, [-L + 0.02, L - 0.03], W * 0.9, [0, 0, 0, 0, 0], Array(5).fill(0xffffff));
  s.frustum(0.1, 0.165, [-L * 0.62, L * 0.4], W * 0.88, [-L * 0.42, L * 0.12], W * 0.7, [1, 1, 1, 1, 0], [GL, GL, GL, GL, 0xffffff]);
  s.face([[-W * 0.6, 0.05, L + 0.002], [-W * 0.25, 0.05, L + 0.002], [-W * 0.25, 0.07, L + 0.002], [-W * 0.6, 0.07, L + 0.002]], 3, PALETTE.lamp);
  s.face([[W * 0.25, 0.05, L + 0.002], [W * 0.6, 0.05, L + 0.002], [W * 0.6, 0.07, L + 0.002], [W * 0.25, 0.07, L + 0.002]], 3, PALETTE.lamp);
  s.face([[-W * 0.6, 0.05, -L - 0.002], [-W * 0.25, 0.05, -L - 0.002], [-W * 0.25, 0.07, -L - 0.002], [-W * 0.6, 0.07, -L - 0.002]], 4, PALETTE.tail);
  s.face([[W * 0.25, 0.05, -L - 0.002], [W * 0.6, 0.05, -L - 0.002], [W * 0.6, 0.07, -L - 0.002], [W * 0.25, 0.07, -L - 0.002]], 4, PALETTE.tail);
  for (const z of [-1, 1]) s.frustum(0.03, 0.05, [z * (L + GAP) - 0.012, z * (L + GAP) + 0.012], W * 0.95, [z * (L + GAP) - 0.012, z * (L + GAP) + 0.012], W * 0.95, [2, 2, 2, 2, 2], Array(5).fill(DARK));
  for (const x of [-1, 1]) for (const z of [-0.55, 0.55]) s.wheel(x * (W + 0.004), 0.03, z * L, 0.03, 0.022);
  return s.geometry();
}

/** Little van: tall cargo box, short cab, about 150 triangles. */
function van(): BufferGeometry {
  const s = new Solid([0, 0.1, 0]), l = L * 1.12, w = W * 1.05;
  s.frustum(0.03, 0.11, [-l, l], w, [-l, l], w, [0, 0, 0, 0, 0], Array(5).fill(0xffffff));
  s.frustum(0.11, 0.225, [-l, l * 0.2], w * 0.96, [-l * 0.97, l * 0.12], w * 0.9, [0, 0, 0, 0, 0], Array(5).fill(0xffffff));
  s.frustum(0.11, 0.185, [l * 0.2, l], w * 0.94, [l * 0.2, l * 0.5], w * 0.8, [1, 1, 1, 1, 0], [GL, GL, GL, GL, 0xffffff]);
  for (const x of [-1, 1]) {
    s.face([[x * w * 0.62, 0.05, l + 0.002], [x * w * 0.25, 0.05, l + 0.002], [x * w * 0.25, 0.075, l + 0.002], [x * w * 0.62, 0.075, l + 0.002]], 3, PALETTE.lamp);
    s.face([[x * w * 0.62, 0.05, -l - 0.002], [x * w * 0.25, 0.05, -l - 0.002], [x * w * 0.25, 0.075, -l - 0.002], [x * w * 0.62, 0.075, -l - 0.002]], 4, PALETTE.tail);
  }
  for (const z of [-1, 1]) s.frustum(0.03, 0.055, [z * (l + GAP) - 0.012, z * (l + GAP) + 0.012], w * 0.95, [z * (l + GAP) - 0.012, z * (l + GAP) + 0.012], w * 0.95, [2, 2, 2, 2, 2], Array(5).fill(DARK));
  for (const x of [-1, 1]) for (const z of [-0.55, 0.55]) s.wheel(x * (w + 0.004), 0.03, z * l, 0.03, 0.022);
  return s.geometry();
}

/**
 * Cars in two InstancedMeshes (hatchback, van), up to MAX_CARS each. Body colour per instance;
 * head and tail lights are emissive and glow with `setNight(0..1)` (no real lights).
 */
export function createCars(scene: Scene) {
  const night = { value: 0 }, tmp = new Object3D(), palette = PALETTE.cars.map((c) => new Color(c));
  const make = (geo: BufferGeometry) => {
    const body = new InstancedBufferAttribute(new Float32Array(MAX_CARS * 3), 3);
    body.setUsage(35048);
    geo.setAttribute('aBody', body);
    const mat = new MeshLambertMaterial({ vertexColors: true });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uNight = night;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float part;\nattribute vec3 aBody;\nvarying vec3 vGlow;')
        .replace('#include <color_vertex>', '#include <color_vertex>\nif (part < 0.5) vColor = vec4(aBody, 1.0);\nvGlow = part > 2.5 && part < 3.5 ? vec3(1.0, 0.86, 0.5) : part > 3.5 ? vec3(1.0, 0.3, 0.22) : vec3(0.0);');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGlow;\nuniform float uNight;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow * uNight * 1.6;');
    };
    const mesh = new InstancedMesh(geo, mat, MAX_CARS);
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
    return { mesh, body, tris: geo.getAttribute('position')!.count / 3 };
  };
  const kinds = [make(hatchback()), make(van())];

  /** Draw every car (parked, driving, fading). Grid (x, y) -> world (x, 0.02, -y). */
  function draw(cars: Iterable<Car>): void {
    const n = [0, 0];
    for (const c of cars) {
      const k = kinds[c.kind]!, i = n[c.kind]!;
      if (i >= MAX_CARS) continue;
      tmp.position.set(c.x, 0.02, -c.y);
      tmp.rotation.y = Math.atan2(c.dx, -c.dy);
      tmp.scale.setScalar(Math.max(0.001, c.sc));
      tmp.updateMatrix();
      k.mesh.setMatrixAt(i, tmp.matrix);
      palette[c.body]!.toArray(k.body.array, i * 3);
      n[c.kind]!++;
    }
    kinds.forEach((k, j) => { k.mesh.count = n[j]!; k.mesh.instanceMatrix.needsUpdate = k.body.needsUpdate = true; });
  }
  return { draw, setNight: (v: number) => { night.value = v; }, triangles: kinds.map((k) => k.tris), meshes: kinds.map((k) => k.mesh) };
}
