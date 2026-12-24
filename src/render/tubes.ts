import { BoxGeometry, BufferGeometry, CylinderGeometry, Group, Matrix4, Mesh, MeshLambertMaterial, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3, Color, DoubleSide, type Scene } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { standIn } from './standins';
import { FLOOR_HEIGHT } from '../config';
import { theme } from '../theme';

/** Tube size (world units): glass radius, rib radius and spacing, floor width; the person is 0.325 tall, a storey 0.65. The axis rises CENTRE above the floor, so the circle dips just under the floor plate. */
export const TUBE = { R: 0.24, centre: 0.18, rib: 0.014, ribGap: 0.34, floorW: 0.35, floorT: 0.03, column: 0.032, foot: 0.002 };
/** Walkers stand this far above the storey line (the sidewalk height the figures are drawn at). */
const STAND = 0.07;

/** World height of the floor of a tube at storey s over vertex v. */
export const tubeBase = (occ: Occupancy, v: number, s: number) => occ.groundY(v) + s * FLOOR_HEIGHT + STAND;

/**
 * Vehicles that travel above the road (the subs): the height of the highest tube standing over (x, y), blended in over 0.4 of distance so a sub rises over a tube that spans its road and eases back down.
 * Returns the absolute top (0 = none). Rebuilt only when the tubes change. Storey 0 tubes stand on free ground (never a road), so only storeys 1 and up count.
 */
export function createTubeClearance(grid: Grid, occ: Occupancy) {
  let ver = -1, segs: number[] = [];
  const P = grid.positions;
  const build = () => {
    segs = [];
    for (const [v, mask] of occ.tubeList()) for (let s = 1; mask >> s; s++) {
      if (!((mask >> s) & 1)) continue;
      const top = tubeBase(occ, v, s) + TUBE.centre + TUBE.R * 1.05, nb = new Set<number>();
      for (const q of grid.vertexQuads[v]!) { const i = [0, 1, 2, 3].find((c) => grid.quads[q * 4 + c] === v)!; nb.add(grid.quads[q * 4 + (i + 1) % 4]!); nb.add(grid.quads[q * 4 + (i + 3) % 4]!); }
      segs.push(P[v * 2]!, P[v * 2 + 1]!, P[v * 2]!, P[v * 2 + 1]!, top);
      for (const w of nb) if (w > v && occ.hasTube(w, s)) segs.push(P[v * 2]!, P[v * 2 + 1]!, P[w * 2]!, P[w * 2 + 1]!, top);
    }
  };
  return (x: number, y: number): number => {
    if (ver !== occ.tubeVersion) { ver = occ.tubeVersion; build(); }
    let best = 0;
    for (let i = 0; i < segs.length; i += 5) {
      const ax = segs[i]!, ay = segs[i + 1]!, dx = segs[i + 2]! - ax, dy = segs[i + 3]! - ay, l2 = dx * dx + dy * dy;
      const t = l2 > 1e-9 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0, d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
      const w = Math.max(0, Math.min(1, (0.75 - d) / 0.4));
      if (w > 0) best = Math.max(best, segs[i + 4]! * w * w * (3 - 2 * w));
    }
    return best;
  };
}

const GLASS_VERT = `varying vec3 vN; varying vec3 vV;
void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
/** Soft translucent acrylic: nearly clear face-on, a pale rim at the silhouette (cheap fresnel), a faint warm inner glow at night. */
const GLASS_FRAG = `uniform vec3 uColor; uniform float uLight; uniform float uNight; uniform float uBold; varying vec3 vN; varying vec3 vV;
void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), mix(2.2, 1.6, uBold)); vec3 c = mix(uColor * uLight, vec3(1.0, 0.86, 0.6) * 0.55, uNight * 0.5); vec3 rim = mix(vec3(1.0), vec3(0.55, 1.0, 0.95), uNight); gl_FragColor = vec4(mix(c, rim, clamp(f * (0.35 + 0.5 * uBold) * uLight + f * uNight * 1.1, 0.0, 1.0)), 0.1 + 0.5 * f + 0.04 * uNight + uNight * 0.55 * f + uBold * (0.12 + 0.35 * f)); }`;

/** Acrylic walk-through tubes on steel ribs (R13). Three draw calls: glass, steel, floor plates. `sync` rebuilds from the occupancy; `setLight` dims the glass at night. */
export function createTubeView(scene: Scene) {
  const group = new Group();
  group.name = 'tubes';
  scene.add(group);
  const glass = new ShaderMaterial({ vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, uniforms: { uColor: { value: new Color(0xbfe9f0) }, uLight: { value: 1 }, uNight: { value: 0 }, uBold: { value: 0 } }, transparent: true, depthWrite: false, side: DoubleSide });
  const steel = new MeshLambertMaterial({ color: 0x5f6b73 }), plate = new MeshLambertMaterial({ color: 0x8a9399 });
  /** Rings of storey 1, 2, 3...: the steel colour pulled toward a level tint, so the decks read apart at a glance (storey 0 keeps the plain steel). */
  const LEVEL_TINT = [0x4fb3c8, 0xe0a640, 0xd9695f], ringMats: MeshLambertMaterial[] = [];
  const ring = (s: number) => ringMats[s] ??= new MeshLambertMaterial({ color: 0x5f6b73 });
  let key = '', meshes: Mesh[] = [], lastOcc: Occupancy | null = null;
  const dispose = () => { for (const m of meshes) { group.remove(m); m.geometry.dispose(); } meshes = []; };

  /** A frame with local Y along `f`, local Z up, local X to the right, origin at `o`. */
  const frame = (o: Vector3, f: Vector3) => {
    const up = new Vector3(0, 1, 0).addScaledVector(f, -f.y).normalize(), r = new Vector3().crossVectors(f, up);
    return new Matrix4().makeBasis(r, f, up).setPosition(o);
  };

  function sync(grid: Grid, occ: Occupancy, version: number): void {
    const rules = theme().build.tubes, k = `${version}:${occ.tubeVersion}`;
    if (!rules || (k === key && occ === lastOcc)) return;
    key = k;
    lastOcc = occ;
    dispose();
    for (let i = 1; i <= 8; i++) ring(i);
    glass.uniforms.uColor!.value.set(rules.acrylic);
    steel.color.set(rules.steel);
    ringMats.forEach((m, i) => m && m.color.set(rules.steel).lerp(new Color(LEVEL_TINT[(i - 1) % LEVEL_TINT.length]!), 0.7));
    plate.color.set(rules.plate ?? 0x8a9399);
    glass.uniforms.uBold!.value = rules.bold ? 1 : 0;
    const rb = rules.bold ? 1.8 : 1, rg = rules.bold ? 0.8 : 1; // (bold: thicker ribs, more of them)
    const G: BufferGeometry[] = [], S: BufferGeometry[] = [], RS: BufferGeometry[][] = [], F: BufferGeometry[] = [], P = grid.positions, list = occ.tubeList();
    const at = (v: number, s: number) => new Vector3(P[v * 2]!, tubeBase(occ, v, s) + TUBE.centre, -P[v * 2 + 1]!);
    const put = (g: BufferGeometry, m: Matrix4, into: BufferGeometry[]) => { into.push(g.applyMatrix4(m)); };
    const ringsOf = (s: number) => s > 0 ? (RS[s] ??= []) : S;
    const adjacent = (v: number) => { const set = new Set<number>(); for (const q of grid.vertexQuads[v]!) { const i = [0, 1, 2, 3].find((c) => grid.quads[q * 4 + c] === v)!; set.add(grid.quads[q * 4 + (i + 1) % 4]!); set.add(grid.quads[q * 4 + (i + 3) % 4]!); } return [...set]; };
    for (const [v, mask] of list) for (let s = 0; mask >> s; s++) {
      if (!((mask >> s) & 1)) continue;
      const a = at(v, s);
      // Joint: a slightly larger acrylic sphere hides the meeting of the cylinders (rounded joints) and a steel collar ring marks it.
      put(new SphereGeometry(TUBE.R * 1.05, 12, 7), new Matrix4().setPosition(a), G);
      for (const w of adjacent(v)) {
        if (!occ.hasTube(w, s)) continue;
        if (w < v) continue;
        const b = at(w, s), d = b.clone().sub(a), len = d.length(), f = d.clone().divideScalar(len), mid = a.clone().add(b).multiplyScalar(0.5), M = frame(mid, f);
        put(new CylinderGeometry(TUBE.R, TUBE.R, len, 16, 1, true), M, G);
        put(new BoxGeometry(TUBE.floorW, len, TUBE.floorT).translate(0, 0, -TUBE.centre - TUBE.floorT / 2 + 0.0), M, F);
        const n = Math.max(1, Math.round(len / (TUBE.ribGap * rg)));
        for (let i = 1; i < n; i++) put(new TorusGeometry(TUBE.R * 1.005, TUBE.rib * rb, 3, 14).rotateX(Math.PI / 2).translate(0, -len / 2 + (len * i) / n, 0), M, ringsOf(s));
      }
      // A steel ring at the joint itself.
      put(new TorusGeometry(TUBE.R * 1.02, TUBE.rib * 1.4 * rb, 3, 14).rotateX(Math.PI / 2), new Matrix4().setPosition(a), ringsOf(s));
      // Lift shaft: where this vertex holds a tube at a higher storey too, a rounded glass shaft with steel rings links the two decks (the walk graph links them the same way).
      const up = (mask >> (s + 1)) === 0 ? -1 : [...Array(8).keys()].map((k) => s + 1 + k).find((t) => (mask >> t) & 1) ?? -1;
      if (up > s) {
        const top = at(v, up), y0 = a.y - TUBE.centre + TUBE.floorT, y1 = top.y - TUBE.centre, hh = y1 - y0, rs = TUBE.R * 0.82;
        put(new CylinderGeometry(rs, rs, hh, 16, 1, true), new Matrix4().setPosition(a.x, (y0 + y1) / 2, a.z), G);
        put(new CylinderGeometry(rs * 1.06, rs * 1.06, hh + 0.01, 16, 1, true), new Matrix4().setPosition(a.x, (y0 + y1) / 2, a.z), G);
        for (const f of [0.02, 0.35, 0.65, 0.98]) put(new TorusGeometry(rs * 1.03, TUBE.rib * 1.6, 3, 14).rotateX(Math.PI / 2), new Matrix4().setPosition(a.x, y0 + hh * f, a.z), ringsOf(up));
        put(new CylinderGeometry(rs * 0.92, rs * 0.92, 0.012, 16), new Matrix4().setPosition(a.x, y1 + 0.006, a.z), F);
      }
      // Support: an end or a corner with no building to land on (storey 0 lies on the ground and needs none): a steel column down to the ground, a building roof or the tube beneath.
      if (s > 0 && !occ.solid(v, s)) {
        let top = tubeBase(occ, v, 0) - STAND + occ.floors(v) * FLOOR_HEIGHT;
        for (let l = s - 1; l >= 0; l--) if (occ.hasTube(v, l)) { top = Math.max(top, tubeBase(occ, v, l) + TUBE.centre + TUBE.R * 1.05); break; }
        top = Math.max(top, occ.groundY(v));
        const y0 = top, y1 = a.y - TUBE.R * 0.9;
        if (y1 > y0 + 0.02) {
          put(new CylinderGeometry(TUBE.column, TUBE.column * 1.15, y1 - y0, 8, 1), new Matrix4().setPosition(a.x, (y0 + y1) / 2, a.z), S);
          if (y0 <= occ.groundY(v) + 0.001) put(new CylinderGeometry(TUBE.column * 2.6, TUBE.column * 3.2, 0.05, 10), new Matrix4().setPosition(a.x, y0 + 0.025, a.z), S);
        }
      }
    }
    const make = (parts: BufferGeometry[], mat: ShaderMaterial | MeshLambertMaterial, order: number) => {
      if (!parts.length) return;
      const g = mergeGeometries(parts, false);
      for (const p of parts) p.dispose();
      const m = new Mesh(g, mat);
      m.renderOrder = order;
      m.frustumCulled = false;
      group.add(m);
      meshes.push(m);
    };
    make(S, steel, 0); make(F, plate, 0); RS.forEach((parts, i) => parts && make(parts, ring(i), 0)); make(G, glass, 5);
  }

  return {
    group, sync, dispose,
    standIns: () => [steel, glass].map((m) => standIn(m, { position: 3, normal: 3, uv: 2 })),
    /** `day` 0..1 (the sun's strength) dims the glass tint toward dusk and fades in the warm inner glow at night. */
    setLight(day: number) { const n = 1 - Math.min(1, day); glass.uniforms.uLight!.value = 0.45 + 0.55 * Math.min(1, day); glass.uniforms.uNight!.value = n; for (const m of [steel, plate, ...ringMats]) m?.emissive.set(0x2a6a6a).multiplyScalar(n * 0.6); },
    get count() { return meshes.length; },
  };
}
