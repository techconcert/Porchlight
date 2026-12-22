// The sea-floor surround (Kelp Hollow, R13 #138 #143): the village sits on sand flats; round it the floor is a polar heightfield of the shore field: a flat band of rippled sand with rocks, coral heads and sea grass, then
// the sand darkens and falls away into a trench of deep blue-black beyond (no light shafts there). No waterline, surf or seabed distinction: the whole world is under water, so every water call is a no-op except
// the vents: a river cell is a cracked vent seam (the ground kit's `vent` look) and each of them sends up a stream of rising bubbles. Also drawn here: bioluminescent plankton motes (bright at night), a few jellyfish,
// fish schools, rays and a turtle, drifting in wide loops over the sand. Vertex colours, one merged decor mesh, a handful of instanced life: about ten draw calls, one CPU matrix write per animal per frame.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, Points, ShaderMaterial, type Scene } from 'three';
import type { Grid } from '../grid/grid';
import { WATERLINE } from '../grid/seabed';
import { Builder, V, mulc, blob, sweep, circleSec, col } from '../theme/geo';
import type { Surround } from './surround';
import { uw, withCaustics } from './underwater';

const hash2 = (x: number, y: number): number => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
const vnoise = (x: number, y: number): number => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  return (hash2(ix, iy) * (1 - ux) + hash2(ix + 1, iy) * ux) * (1 - uy) + (hash2(ix, iy + 1) * (1 - ux) + hash2(ix + 1, iy + 1) * ux) * uy;
};
const sst = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const SAND = new Color(0xf0dcae), SAND_D = new Color(0xc4a878), GREEN = new Color(0x4a8a6a), FAR = new Color(0x1a5a74), TRENCH = new Color(0x0a3550), ABYSS = new Color(0x031420);

/** The floor: ground level inside the shore field, flat rippled sand to a band beyond the land, then falling into the trench. */
function floorGeometry(grid: Grid, discRadius: number): BufferGeometry {
  const ext = discRadius / 40, bnd = grid.seabed.bounds, RA = 3.6 * ext, NL = 26, NG = 22, NS = 120;
  const landDist = (x: number, y: number): number => {
    const cx = Math.min(bnd.x1, Math.max(bnd.x0, x)), cy = Math.min(bnd.y1, Math.max(bnd.y0, y));
    return grid.seabed.dist(cx, cy) + Math.hypot(x - cx, y - cy);
  };
  const radii: number[] = [];
  for (let i = 0; i <= NL; i++) radii.push((RA * i) / NL);
  for (let i = 1; i <= NG; i++) radii.push(RA * Math.pow(discRadius / RA, i / NG));
  const rings = radii.length, pos = new Float32Array(rings * NS * 3), colr = new Float32Array(rings * NS * 3), idx: number[] = [], tmp = new Color();
  const band = ext * 1.4; // the flats reach this far past the land, then the floor falls
  for (let i = 0; i < rings; i++) for (let j = 0; j < NS; j++) {
    const a = (j / NS) * Math.PI * 2, r = radii[i]!, x = Math.cos(a) * r, z = Math.sin(a) * r, d = Math.max(0, landDist(x, -z) - WATERLINE);
    const ripple = (vnoise(x * 1.7 + z * 0.4, z * 0.35) - 0.5) * 0.05 * sst(0.5, 3, d); // sand ripples (a soft ridge field)
    const swell = (vnoise(x / (ext * 0.5) + 3, z / (ext * 0.5)) - 0.5) * ext * 0.12 * sst(ext * 0.4, band, d);
    const drop = sst(band, band + ext * 1.6, d); // the shelf edge: the floor falls away
    const y = -0.02 + ripple + swell - drop * ext * 3.2 - sst(band + ext * 1.6, band + ext * 6, d) * ext * 6;
    pos.set([x, y, z], (i * NS + j) * 3);
    const rip = 0.5 + 0.5 * Math.sin((x * 2.6 + z * 0.9 + vnoise(x * 0.5, z * 0.5) * 5) * 1.6); // wide sand ripples, pale crests and warm troughs
    tmp.copy(SAND).lerp(SAND_D, 0.15 + 0.6 * rip * (0.4 + vnoise(x * 0.3 + 5, z * 0.3)));
    tmp.lerp(GREEN, 0.4 * sst(ext * 0.3, band, d) * vnoise(x * 0.6 + 9, z * 0.6)); // sea-grass stain
    tmp.lerp(FAR, sst(1.5, band * 0.85, d) * 0.6); // the light falls off with distance from the town: a deep blue-teal vignette round it
    tmp.lerp(TRENCH, sst(band * 0.6, band + ext * 1.5, d) * 0.85);
    tmp.lerp(ABYSS, sst(band + ext * 1.5, band + ext * 5, d));
    colr.set([tmp.r, tmp.g, tmp.b], (i * NS + j) * 3);
  }
  for (let i = 0; i + 1 < rings; i++) for (let j = 0; j < NS; j++) {
    const a = i * NS + j, b = i * NS + ((j + 1) % NS), c = (i + 1) * NS + j, d = (i + 1) * NS + ((j + 1) % NS);
    idx.push(a, b, c, b, d, c);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('color', new BufferAttribute(colr, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

const rock = [col(0x7a8a86), col(0x6a7a78), col(0x8a9a94)], coral = [col(0xff8f80), col(0x9a8ae0), col(0xf08ab8), col(0x80d8d0)], grass = col(0x2f8a68), grassL = col(0x3fae80), fan = col(0xe8837a);
/** Rocks, coral heads, sea grass and a few kelp-like tufts scattered on the flats (deterministic from the map seed's grid extent), merged into one mesh. */
function decorGeometry(grid: Grid, discRadius: number): BufferGeometry {
  const b = new Builder(), ext = discRadius / 40, bnd = grid.seabed.bounds;
  const landDist = (x: number, y: number): number => {
    const cx = Math.min(bnd.x1, Math.max(bnd.x0, x)), cy = Math.min(bnd.y1, Math.max(bnd.y0, y));
    return grid.seabed.dist(cx, cy) + Math.hypot(x - cx, y - cy);
  };
  const R = ext * 5, band = ext * 1.4;
  for (let n = 0, placed = 0; n < 1500 && placed < 140; n++) {
    const a = hash2(n, 1.7) * Math.PI * 2, rr = R * Math.sqrt(hash2(n, 4.1)), x = Math.cos(a) * rr, z = Math.sin(a) * rr, d = landDist(x, -z) - WATERLINE;
    if (d < 0.5 || d > band * 1.1) continue; // only on the flats, never in the village
    placed++;
    const k = hash2(n, 8.3), s = 0.5 + 1.2 * hash2(n, 2.9), xf = b.xf;
    b.xf = (p: V) => [p[0] * s + x, p[1] * s - 0.02, p[2] * s + z];
    if (k < 0.34) { blob(b, [0, 0.07, 0], [0.22, 0.12, 0.18], (i) => mulc(rock[n % 3]!, 0.8 + 0.3 * (1 - i / 3)), { rows: 3, cols: 7 }); if (k < 0.1) blob(b, [0.16, 0.05, 0.07], [0.1, 0.07, 0.09], () => rock[(n + 1) % 3]!, { rows: 2, cols: 6 }); }
    else if (k < 0.58) { const cc = coral[n % 4]!; for (let q = 0; q < 4; q++) { const aa = q * 1.6 + n, dd = q ? 0.13 : 0; blob(b, [Math.cos(aa) * dd, 0.07 + 0.04 * (q === 0 ? 1.4 : 0.8), Math.sin(aa) * dd], [0.1, 0.09, 0.1], (i) => mulc(cc, 0.82 + 0.3 * (1 - i / 3)), { rows: 3, cols: 7 }); } }
    else if (k < 0.9) { for (let q = 0; q < 5; q++) { const aa = q * 2.1 + n, dd = 0.05 + 0.04 * (q % 3); sweep(b, [[Math.cos(aa) * dd, 0, Math.sin(aa) * dd], [Math.cos(aa) * (dd + 0.04), 0.15 + 0.05 * (q % 2), Math.sin(aa) * (dd + 0.04)], [Math.cos(aa) * (dd + 0.1), 0.28 + 0.06 * (q % 3), Math.sin(aa) * (dd + 0.1)]], circleSec(0.012, 4), (t) => mulc(q % 2 ? grass : grassL, 0.8 + 0.3 * t), { up: [0, 0, 1], round: 0.3, scale: (t) => 1 - 0.7 * t }); } }
    else { sweep(b, [[0, 0, 0], [0, 0.1, 0]], circleSec(0.012, 5), () => rock[0]!, { up: [1, 0, 0], round: 0.3 }); blob(b, [0, 0.22, 0], [0.16 * (hash2(n, 1) > 0.5 ? 1 : 0.3), 0.13, 0.16 * (hash2(n, 1) > 0.5 ? 0.3 : 1)], () => fan, { rows: 2, cols: 8 }); }
    b.xf = xf;
  }
  return b.geometry();
}

// ---- animals (one InstancedMesh per kind; matrices written per frame)
function fishGeo(): BufferGeometry { const b = new Builder(); const c = col(0xffffff); blob(b, [0, 0, 0], [0.09, 0.035, 0.02], (i) => mulc(c, 0.85 + 0.25 * (1 - i / 2)), { rows: 3, cols: 7 }); blob(b, [-0.1, 0, 0], [0.035, 0.03, 0.006], () => mulc(c, 0.9), { rows: 2, cols: 5 }); return b.geometry(); }
function rayGeo(): BufferGeometry { const b = new Builder(); const c = col(0x6a8a98); blob(b, [0, 0, 0], [0.32, 0.03, 0.34], (i) => mulc(c, 0.8 + 0.3 * (1 - i / 2)), { rows: 3, cols: 10 }); sweep(b, [[-0.28, 0, 0], [-0.6, 0, 0]], circleSec(0.012, 4), () => c, { up: [0, 1, 0], round: 0.3 }); return b.geometry(); }
function turtleGeo(): BufferGeometry {
  const b = new Builder(), shell = col(0x3a7a6a), skin = col(0x78a898);
  blob(b, [0, 0, 0], [0.16, 0.06, 0.12], (i) => mulc(shell, 0.8 + 0.3 * (1 - i / 3)), { rows: 3, cols: 9 });
  blob(b, [0.17, 0, 0], [0.05, 0.035, 0.035], () => skin, { rows: 2, cols: 6 });
  for (const sz of [-1, 1]) { blob(b, [0.06, -0.01, sz * 0.15], [0.09, 0.012, 0.035], () => skin, { rows: 2, cols: 6 }); blob(b, [-0.11, -0.01, sz * 0.08], [0.04, 0.01, 0.025], () => skin, { rows: 2, cols: 5 }); }
  return b.geometry();
}
function jellyGeo(): BufferGeometry {
  const b = new Builder(), bell = col(0x9ff2e0);
  blob(b, [0, 0, 0], [0.16, 0.11, 0.16], (i) => mulc(bell, 0.6 + 0.4 * (1 - i / 3)), { rows: 3, cols: 9 });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; sweep(b, [[Math.cos(a) * 0.09, -0.02, Math.sin(a) * 0.09], [Math.cos(a) * 0.1, -0.2, Math.sin(a) * 0.1], [Math.cos(a) * 0.07, -0.34, Math.sin(a) * 0.07]], circleSec(0.006, 3), () => mulc(bell, 0.6), { up: [0, 0, 1], round: 0.2 }); }
  return b.geometry();
}

const BUB_V = `attribute float aPh; attribute float aSp; uniform float uT; uniform float uH; varying float vA;
void main() { float f = fract(uT * aSp + aPh); vec3 p = position; p.y += f * uH; p.x += sin(uT * 1.7 + aPh * 40.0) * 0.05 * f; p.z += cos(uT * 1.3 + aPh * 33.0) * 0.05 * f; vA = sin(f * 3.14159);
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = min(18.0, (2.5 + 3.5 * aPh) * (40.0 / max(6.0, -mv.z))); gl_Position = projectionMatrix * mv; }`;
const BUB_F = `varying float vA; void main() { vec2 q = gl_PointCoord - 0.5; float d = length(q); if (d > 0.5) discard; float rim = smoothstep(0.3, 0.48, d); gl_FragColor = vec4(mix(vec3(0.7, 0.95, 1.0), vec3(1.0), rim), (0.25 + 0.5 * rim) * vA); }`;
const SPARK_V = `attribute float aPh; uniform float uT; uniform float uN; varying float vA;
void main() { vec3 p = position; p.y += mod(uT * (0.05 + 0.08 * aPh) + aPh * 7.0, 2.0) - 1.0; p.x += sin(uT * 0.3 + aPh * 50.0) * 0.4; p.z += cos(uT * 0.25 + aPh * 37.0) * 0.4;
  vA = (0.5 + 0.5 * sin(uT * (1.0 + aPh * 2.0) + aPh * 90.0)) * (0.08 + 0.92 * uN);
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (2.5 + 4.0 * aPh) * (50.0 / max(6.0, -mv.z)); gl_Position = projectionMatrix * mv; }`;
const SPARK_F = `uniform vec3 uCol; varying float vA; void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(uCol * (1.0 - d * 2.0) * 1.4, vA); }`;

export function createSeaFloor(scene: Scene, grid: Grid, discRadius: number, bedMat: MeshLambertMaterial): Surround {
  const group = new Object3D(); scene.add(group);
  const mat = bedMat.clone(); mat.vertexColors = true; mat.polygonOffset = true; mat.polygonOffsetFactor = 0; mat.polygonOffsetUnits = 4; withCaustics(mat);
  const decorMat = withCaustics(new MeshLambertMaterial({ vertexColors: true }));
  let floor = new Mesh(floorGeometry(grid, discRadius), mat), decor = new Mesh(decorGeometry(grid, discRadius), decorMat);
  floor.receiveShadow = true; decor.receiveShadow = true; decor.castShadow = true;
  scene.add(floor); group.add(decor);
  const ext = discRadius / 40;
  let cur = grid;

  // life
  const lamb = () => new MeshLambertMaterial({ vertexColors: true });
  const mkInst = (geo: BufferGeometry, n: number, material: MeshLambertMaterial | MeshBasicMaterial) => { const m = new InstancedMesh(geo, material, n); m.frustumCulled = false; group.add(m); return m; };
  const FISH = 112, fish = mkInst(fishGeo(), FISH, lamb()), rays = mkInst(rayGeo(), 3, lamb()), turtle = mkInst(turtleGeo(), 1, lamb());
  const jellyMat = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false });
  const JELLY = 7, jelly = mkInst(jellyGeo(), JELLY, jellyMat);
  const o = new Object3D();
  // one colour per school of eight: gold, coral, silver blue, lilac (they tint the grey fish)
  const SCHOOL = [0xf4c455, 0xee8a6c, 0x8cc4e0, 0xb49ae0].map((c) => new Color(c));
  for (let i = 0; i < FISH; i++) fish.setColorAt(i, SCHOOL[(i >> 3) % SCHOOL.length]!);
  const ellipse = (t: number, rx: number, rz: number, ph: number, k = 1): [number, number, number, number] => [Math.cos(t * k + ph) * rx, Math.sin(t * k + ph) * rz, -Math.sin(t * k + ph) * rx, Math.cos(t * k + ph) * rz];

  // plankton motes in a box over the village and the flats
  const NP = 900, ppos = new Float32Array(NP * 3), pph = new Float32Array(NP);
  for (let i = 0; i < NP; i++) { const a = hash2(i, 1) * Math.PI * 2, r = ext * 2.6 * Math.sqrt(hash2(i, 2)); ppos.set([Math.cos(a) * r, 0.2 + hash2(i, 3) * 3.4, Math.sin(a) * r], i * 3); pph[i] = hash2(i, 4); }
  const pg = new BufferGeometry(); pg.setAttribute('position', new Float32BufferAttribute(ppos, 3)); pg.setAttribute('aPh', new Float32BufferAttribute(pph, 1));
  const spark = new Points(pg, new ShaderMaterial({ uniforms: { uT: uw.uCaT, uN: uw.uNight, uCol: { value: new Color(0x9ff2e0) } }, vertexShader: SPARK_V, fragmentShader: SPARK_F, transparent: true, blending: AdditiveBlending, depthWrite: false }));
  spark.frustumCulled = false; group.add(spark);

  // bubble streams of the vents
  const vents = new Set<number>();
  let bub: Points | null = null, dirty = true;
  const bubU = { uT: uw.uCaT, uH: { value: 2.4 } };
  function rebuildBubbles() {
    if (bub) { group.remove(bub); bub.geometry.dispose(); bub = null; }
    if (!vents.size) return;
    const per = 12, pos = new Float32Array(vents.size * per * 3), ph = new Float32Array(vents.size * per), sp = new Float32Array(vents.size * per);
    let n = 0;
    for (const q of vents) {
      let cx = 0, cy = 0; for (let k = 0; k < 4; k++) { const v = cur.quads[q * 4 + k]!; cx += cur.positions[v * 2]! / 4; cy += cur.positions[v * 2 + 1]! / 4; }
      for (let i = 0; i < per; i++) { pos.set([cx + (hash2(q, i) - 0.5) * 0.7, 0.03, -cy + (hash2(q, i + 40) - 0.5) * 0.7], n * 3); ph[n] = hash2(q + 7, i); sp[n] = 0.18 + 0.2 * hash2(q, i + 80); n++; }
    }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('aPh', new Float32BufferAttribute(ph, 1)); g.setAttribute('aSp', new Float32BufferAttribute(sp, 1));
    bub = new Points(g, new ShaderMaterial({ uniforms: bubU, vertexShader: BUB_V, fragmentShader: BUB_F, transparent: true, depthWrite: false }));
    bub.frustumCulled = false; group.add(bub);
  }

  return {
    shore: floor, shoreMaterial: mat,
    setGrid(g) { cur = g; scene.remove(floor); group.remove(decor); floor.geometry.dispose(); decor.geometry.dispose(); floor = new Mesh(floorGeometry(g, discRadius), mat); decor = new Mesh(decorGeometry(g, discRadius), decorMat); floor.receiveShadow = true; decor.receiveShadow = true; decor.castShadow = true; scene.add(floor); group.add(decor); vents.clear(); dirty = true; this.shore = floor; },
    setRiverQuad(q, on) { if (on ? !vents.has(q) : vents.delete(q)) { if (on) vents.add(q); dirty = true; } },
    setMouth() {}, riverAt: () => false, setPosts() {}, setFoam() {}, setIce() {}, setHuts() {},
    update(_water, seconds) {
      uw.uCaT.value = seconds;
      if (dirty) { dirty = false; rebuildBubbles(); }
      const t = seconds;
      for (let i = 0; i < FISH; i++) { // schools: seven schools of eight, each circling its own loop
        const s = i >> 3, ph = s * 1.9, inner = s >= 7, [x, z, dx, dz] = ellipse(t * 0.08, ext * (inner ? 0.25 + 0.1 * (s % 4) : 0.9 + 0.35 * (s % 4)), ext * (inner ? 0.2 + 0.12 * ((s + 1) % 4) : 0.8 + 0.3 * ((s + 1) % 4)), ph, s % 2 ? -1 : 1); // (half the schools keep over the village)
        const w = (i & 7) / 8 * 6.28, ox = Math.cos(w + t * 0.4) * 0.5 + Math.sin(w * 3) * 0.25, oz = Math.sin(w * 1.3 + t * 0.3) * 0.5;
        o.position.set(x + ox, 1.0 + (s % 3) * 0.9 + 0.2 * Math.sin(t * 0.5 + w), z + oz); o.rotation.set(0, Math.atan2(-dz, dx) + 0.2 * Math.sin(t * 3 + w), 0); o.scale.setScalar(1.8); o.updateMatrix(); fish.setMatrixAt(i, o.matrix);
      }
      fish.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 3; i++) { const [x, z, dx, dz] = ellipse(t * 0.05, ext * (1.2 + 0.3 * i), ext * (1.0 + 0.25 * i), i * 2.3, i % 2 ? -1 : 1); o.position.set(x, 0.5 + 0.1 * Math.sin(t * 0.8 + i), z); o.rotation.set(0, Math.atan2(-dz, dx), 0.12 * Math.sin(t * 0.9 + i)); o.scale.setScalar(2); o.updateMatrix(); rays.setMatrixAt(i, o.matrix); }
      rays.instanceMatrix.needsUpdate = true;
      { const [x, z, dx, dz] = ellipse(t * 0.035, ext * 1.5, ext * 1.3, 0.7, -1); o.position.set(x, 1.6 + 0.4 * Math.sin(t * 0.3), z); o.rotation.set(0, Math.atan2(-dz, dx), 0.08 * Math.sin(t * 1.1)); o.scale.setScalar(2.4); o.updateMatrix(); turtle.setMatrixAt(0, o.matrix); turtle.instanceMatrix.needsUpdate = true; }
      for (let i = 0; i < JELLY; i++) { const a = hash2(i, 5) * 6.28, r = ext * (0.4 + 1.5 * hash2(i, 6)); o.position.set(Math.cos(a) * r + Math.sin(t * 0.15 + i) * 0.6, 2.2 + 1.6 * hash2(i, 7) + 0.4 * Math.sin(t * 0.4 + i * 2), Math.sin(a) * r + Math.cos(t * 0.13 + i) * 0.6); o.rotation.set(0, 0, 0); o.scale.set(1 + 0.12 * Math.sin(t * 1.6 + i), 1 - 0.12 * Math.sin(t * 1.6 + i), 1 + 0.12 * Math.sin(t * 1.6 + i)); o.scale.multiplyScalar(2.2); o.updateMatrix(); jelly.setMatrixAt(i, o.matrix); }
      jelly.instanceMatrix.needsUpdate = true;
      jellyMat.opacity = 0.4 + 0.5 * uw.uNight.value;
    },
    dispose() { scene.remove(floor); scene.remove(group); floor.geometry.dispose(); decor.geometry.dispose(); mat.dispose(); decorMat.dispose(); fish.geometry.dispose(); rays.geometry.dispose(); turtle.geometry.dispose(); jelly.geometry.dispose(); pg.dispose(); if (bub) bub.geometry.dispose(); },
  };
}
void Matrix4;
