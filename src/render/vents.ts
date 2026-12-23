// Vents (Kelp Hollow): the chimney clusters of the vent path (theme `vents`), their glowing mouths, a column of rising bubbles over each cluster and a faint warm glow on the sand along the seam, brighter at night.
// Draw calls: rock, mouths, seam, bubbles and two of glow.
import { AdditiveBlending, BufferGeometry, CircleGeometry, DoubleSide, Float32BufferAttribute, CustomBlending, InstancedMesh, Mesh, MinEquation, OneFactor, MeshBasicMaterial, MeshLambertMaterial, Object3D, Points, PointsMaterial, ShaderMaterial, type Texture } from 'three';
import { Builder, V } from '../theme/geo';
import type { VentKit } from '../theme/types';
import type { PlacedSeam, PlacedVent } from '../town/props';
import { createBatch } from './batch';
import { uw } from './underwater';

const CAP = 600, NEAR = 15, BUBBLES = 10;
/** Half the width of the seam, and the sand's colour along its middle (the seam only darkens: it takes the darker of itself and what lies under it, so overlaps never add up). */
const SEAM = 0.24, DARK = [0.34, 0.25, 0.16] as const, RIM = [1, 0.9, 0.55] as const;
const BUB_V = `attribute float aPh; attribute float aSp; uniform float uT; varying float vA;
void main() { float f = fract(uT * aSp + aPh); vec3 p = position; p.y += f * 1.7; p.x += sin(uT * 1.9 + aPh * 40.0) * (0.015 + 0.07 * f); p.z += cos(uT * 1.5 + aPh * 33.0) * (0.015 + 0.07 * f); vA = smoothstep(0.0, 0.08, f) * (1.0 - smoothstep(0.7, 1.0, f));
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = min(20.0, (1.8 + 2.8 * f + 1.6 * aPh) * (34.0 / max(6.0, -mv.z))); gl_Position = projectionMatrix * mv; }`;
const BUB_F = `varying float vA; void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; float rim = smoothstep(0.24, 0.44, d); gl_FragColor = vec4(mix(vec3(0.62, 0.9, 0.98), vec3(1.0), rim), (0.35 + 0.55 * rim) * vA); }`;

/** The seam: a soft crack that winds (both its offset and its strength are functions of the place, so stretches, bends and junctions join by themselves), broken where it is faint, and fading out
 *  towards an end of the vent line. */
function seamGeometry(seams: readonly PlacedSeam[]): BufferGeometry {
  const pos: number[] = [], colr: number[] = [], ix: number[] = [];
  const key = (s: PlacedSeam) => `${s.x},${s.y}`, arms = new Map<string, number>();
  for (const s of seams) arms.set(key(s), (arms.get(key(s)) ?? 0) + 1);
  const wx = (x: number, y: number) => x + 0.11 * Math.sin(y * 5.3 + x * 1.7) + 0.05 * Math.sin(y * 13.1 + x * 7.9);
  const wy = (x: number, y: number) => y + 0.11 * Math.sin(x * 4.7 - y * 2.1) + 0.05 * Math.sin(x * 12.3 - y * 8.7);
  const strength = (x: number, y: number) => Math.max(0.12, Math.min(1, 0.72 + 0.5 * Math.sin(x * 4.1 + y * 2.9) * Math.sin(y * 3.3 - x * 1.9 + 1)));
  const vert = (x: number, y: number, z: number, k: number) => { pos.push(x, z + 0.008, -y); colr.push(...RIM.map((r, c) => r + (DARK[c]! - r) * k)); return pos.length / 3 - 1; };
  for (const s of seams) {
    const dx = s.bx - s.x, dy = s.by - s.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, z = s.z ?? 0, bz = s.bz ?? 0, end = arms.get(key(s)) === 1;
    let last: number[] | null = null;
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, px = s.x + dx * t, py = s.y + dy * t, x = wx(px, py), y = wy(px, py), h = z + (bz - z) * t, fade = end ? t : 1;
      const w = SEAM * (0.75 + 0.45 * strength(py, px)) * (0.3 + 0.7 * fade), k = strength(px, py) * fade;
      const row = [vert(x + nx * w, y + ny * w, h, 0), vert(x + nx * w * 0.3, y + ny * w * 0.3, h, k * 0.55), vert(x, y, h, k), vert(x - nx * w * 0.3, y - ny * w * 0.3, h, k * 0.55), vert(x - nx * w, y - ny * w, h, 0)];
      if (last) for (let q = 0; q < 4; q++) ix.push(last[q]!, last[q + 1]!, row[q + 1]!, last[q]!, row[q + 1]!, row[q]!);
      last = row;
    }
  }
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(pos, 3)).setAttribute('color', new Float32BufferAttribute(colr, 3));
  g.setIndex(ix);
  return g;
}

export function createVents(group: Object3D, kit: VentKit, halo: Texture) {
  const rockGeo: BufferGeometry[] = [], glowGeo: BufferGeometry[] = [], mouths: V[][] = [];
  for (const variant of [0, 1]) for (const lod of [0, 1]) {
    const b = new Builder(), g = new Builder();
    mouths[variant] = kit.cluster(b, g, variant, lod);
    rockGeo.push(b.geometry()); glowGeo.push(g.geometry());
  }
  const rocks = createBatch(rockGeo, new MeshLambertMaterial({ vertexColors: true }), CAP), lit = createBatch(glowGeo, new MeshBasicMaterial({ vertexColors: true }), CAP);
  rocks.mesh.castShadow = rocks.mesh.receiveShadow = true;
  group.add(rocks.mesh, lit.mesh);
  const bubbles = new Points(new BufferGeometry(), new ShaderMaterial({ uniforms: { uT: uw.uCaT }, vertexShader: BUB_V, fragmentShader: BUB_F, transparent: true, depthWrite: false }));
  const mouthGlow = new Points(new BufferGeometry(), new PointsMaterial({ map: halo, color: 0xff8a30, size: 0.3, transparent: true, opacity: 0.14, blending: AdditiveBlending, depthWrite: false, fog: false }));
  const seam = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ vertexColors: true, depthWrite: false, side: DoubleSide, fog: false, blending: CustomBlending, blendEquation: MinEquation, blendSrc: OneFactor, blendDst: OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  seam.renderOrder = 1; group.add(seam);
  const disc = new CircleGeometry(1, 20).rotateX(-Math.PI / 2);
  const sandMat = new MeshBasicMaterial({ map: halo, color: 0xff6a18, transparent: true, opacity: 0.08, blending: AdditiveBlending, depthWrite: false, fog: false });
  const sand = new InstancedMesh(disc, sandMat, CAP * 2);
  for (const m of [bubbles, mouthGlow, sand, seam]) m.frustumCulled = false;
  sand.count = 0; group.add(bubbles, mouthGlow, sand);
  let clusters: readonly PlacedVent[] = [];
  const o = new Object3D();

  function set(list: readonly PlacedVent[], seams: readonly PlacedSeam[]): void {
    clusters = list.slice(0, CAP);
    const pos: number[] = [], ph: number[] = [], sp: number[] = [], tips: number[] = [];
    clusters.forEach((c, i) => {
      const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
      const world = (p: V): V => [c.x + (p[0] * cs + p[2] * sn) * c.s, (c.z ?? 0) + p[1] * c.s, -c.y + (-p[0] * sn + p[2] * cs) * c.s];
      mouths[c.variant]!.forEach((m, k) => {
        const w = world(m);
        tips.push(w[0], w[1] + 0.02, w[2]);
        for (let n = 0, per = k ? BUBBLES / 2 : BUBBLES; n < per; n++) { pos.push(...w); ph.push((n + ((i * 7 + k) % 5) / 5) / per); sp.push(0.2 + 0.03 * ((i + k) % 4)); }
      });
    });
    const points = (position: number[]) => new BufferGeometry().setAttribute('position', new Float32BufferAttribute(position, 3));
    bubbles.geometry.dispose(); bubbles.geometry = points(pos).setAttribute('aPh', new Float32BufferAttribute(ph, 1)).setAttribute('aSp', new Float32BufferAttribute(sp, 1));
    mouthGlow.geometry.dispose(); mouthGlow.geometry = points(tips);
    let n = 0;
    const spot = (x: number, y: number, z: number, r: number) => { if (n >= CAP * 2) return; o.position.set(x, z + 0.02, -y); o.scale.setScalar(r); o.updateMatrix(); sand.setMatrixAt(n++, o.matrix); };
    for (const c of clusters) spot(c.x, c.y, c.z ?? 0, 0.5 * c.s);
    for (const s of seams) spot((s.x + s.bx) / 2, (s.y + s.by) / 2, ((s.z ?? 0) + (s.bz ?? 0)) / 2, 0.36);
    seam.geometry.dispose(); seam.geometry = seamGeometry(seams);
    seam.visible = seams.length > 0;
    sand.count = n; sand.instanceMatrix.needsUpdate = true;
    bubbles.visible = mouthGlow.visible = clusters.length > 0;
  }
  /** The detail of each cluster by its distance. */
  function update(cx: number, cy: number, cz: number): void {
    rocks.begin(); lit.begin();
    for (const c of clusters) {
      const lod = Math.hypot(cx - c.x, cy - (c.z ?? 0), cz + c.y) < NEAR ? 0 : 1, model = c.variant * 2 + lod;
      o.position.set(c.x, c.z ?? 0, -c.y); o.rotation.set(0, c.yaw, 0); o.scale.setScalar(c.s); o.updateMatrix();
      rocks.put(model, o.matrix); lit.put(model, o.matrix);
      o.rotation.set(0, 0, 0);
    }
    rocks.end(); lit.end();
  }
  function setNight(v: number): void {
    (mouthGlow.material as PointsMaterial).opacity = 0.14 + 0.66 * v;
    sandMat.opacity = 0.08 + 0.34 * v;
  }
  return { set, update, setNight };
}
