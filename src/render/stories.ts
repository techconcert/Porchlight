// Drawing of story props (R15 #220): every standing prop in one merged mesh, one skinned mesh per running scene (rigid parts as bones; people and animals are split
// by the `aRig` part they already carry) and one instanced mesh of puffs for all of them. The posing itself is pure (town/stories.ts).
import { Bone, BufferAttribute, BufferGeometry, Color, DoubleSide, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, Object3D, Quaternion, Skeleton, SkinnedMesh, Uint16BufferAttribute, Vector3, type Scene } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { theme } from '../theme';
import { Builder, col } from '../theme/geo';
import { buildPerson, castMember, PART } from '../theme/people';
import { buildCreature, RIG } from '../theme/creatures';
import type { Actor, StoryProp, StorySound } from '../theme/stories';
import type { Bubble } from '../town/life';
import { pose, SAY_SECONDS, standY, toWorld, type ActorPose, type PartPose, type Pose, type Puff, type Standing, type StoryShow } from '../town/stories';
import type { Season } from '../town/season';
import { withPools } from './pools';
import { withSeason } from './season';
import { withSkyOcc } from './skyocc';

const PEOPLE_SCALE = 1.1, FAR = 60, PUFFS = 96;
const PUFF: Record<Puff['kind'], { colour: number; n: number; rise: number; spread: number; size: number; life: number }> = {
  smoke: { colour: 0xcfc8c4, n: 2, rise: 0.45, spread: 0.06, size: 0.04, life: 1.5 },
  dust: { colour: 0xcbb08a, n: 4, rise: 0.12, spread: 0.18, size: 0.03, life: 0.8 },
  splash: { colour: 0xbfe4f2, n: 6, rise: 0.25, spread: 0.2, size: 0.025, life: 0.7 },
  spark: { colour: 0xffb84a, n: 5, rise: 0.35, spread: 0.12, size: 0.014, life: 0.8 },
  heart: { colour: 0xe8607a, n: 2, rise: 0.22, spread: 0.07, size: 0.035, life: 1.4 },
  alarm: { colour: 0xffc928, n: 3, rise: 0.1, spread: 0.11, size: 0.03, life: 1.1 },
};

/** Bones of one actor: the rest pivots and parents (within the actor), and the skin of its geometry. */
interface Rigged {
  geo: BufferGeometry; pivots: [number, number, number][]; parents: number[];
  /** What the pose function needs to know. */
  kind: 'person' | 'beast' | 'thing'; scale: number; H: number;
  /** Where a held thing sits: a bone and a point in the actor's frame. */
  grip?: { bone: number; at: [number, number, number] };
}
const skin = (g: BufferGeometry, pairs: (i: number) => [number, number, number]): void => {
  const n = g.getAttribute('position')!.count, idx = new Uint16Array(n * 4), w = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const [a, b, k] = pairs(i); idx[i * 4] = a; idx[i * 4 + 1] = b; w[i * 4] = 1 - k; w[i * 4 + 1] = k; }
  g.setAttribute('skinIndex', new Uint16BufferAttribute(idx, 4));
  g.setAttribute('skinWeight', new BufferAttribute(w, 4));
  g.deleteAttribute('aRig'); g.deleteAttribute('aLeaf');
};
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Does a moving part show when the scene is at its start (that is how the prop rests)? */
const restVisible = (prop: StoryProp, name: string) => pose(prop, 0, 0).parts[name]?.visible !== false;

// people: 0 root, 1 body, 2 head, 3 thigh L, 4 shin L, 5 thigh R, 6 shin R, 7 upper arm L, 8 forearm L, 9 upper arm R, 10 forearm R
function person(a: Extract<Actor, { person: unknown }>, lod: number): Rigged {
  const b = new Builder(), seed = typeof a.person === 'number' ? a.person : 1;
  const ch = typeof a.person === 'number' ? castMember(theme().residents.cast ?? [], seed, 'adult') : a.person;
  // (a real coat colour, so the skin and hair are baked, not the shader's markers)
  buildPerson(b, ch.kind, 0, 0, 0, lod, seed, col(a.coat ?? theme().palette.coats[seed % theme().palette.coats.length]!), ch);
  const g = b.geometry(), rig = g.getAttribute('aRig') as BufferAttribute, pos = g.getAttribute('position')!;
  let H = 0.12;
  for (let i = 0; i < rig.count; i++) if (rig.getX(i) === PART.LEG) { H = rig.getW(i); break; }
  skin(g, (i) => {
    const part = Math.round(rig.getX(i)), right = rig.getY(i) > 0, low = clamp01(rig.getZ(i));
    if (part === PART.LEG) return right ? [5, 6, low] : [3, 4, low];
    if (part === PART.ARM) return right ? [9, 10, low] : [7, 8, low];
    if (part === PART.PROP) return [10, 10, 0];
    if (part === PART.HEAD) return [2, 2, 0];
    if (part === PART.SKIRT) return [1, pos.getX(i) > 0 ? 5 : 3, low * 0.6];
    return part === PART.STILL ? [0, 0, 0] : [1, 1, 0];
  });
  return {
    geo: g, kind: 'person', scale: PEOPLE_SCALE, H,
    pivots: [[0, 0, 0], [0, H, 0], [0, H * 1.9, 0], [-H * 0.17, H, 0], [-H * 0.17, H * 0.56, 0], [H * 0.17, H, 0], [H * 0.17, H * 0.56, 0], [-H * 0.4, H * 1.71, 0], [-H * 0.5, H * 1.36, 0], [H * 0.4, H * 1.71, 0], [H * 0.5, H * 1.36, 0]],
    parents: [-1, 0, 1, 0, 3, 0, 5, 1, 7, 1, 9],
    grip: { bone: 10, at: [H * 0.62, H * 0.95, H * 0.12] },
  };
}

// animals: 0 root, 1 body, 2 head, 3 tail, 4..7 legs (by side and end), 8 and 9 wings
function beast(a: Extract<Actor, { beast: unknown }>, lod: number): Rigged {
  const b = new Builder();
  b.rig = () => [0, 0, 0, 0];
  buildCreature(b, a.beast(), lod);
  const g = b.geometry(), rig = g.getAttribute('aRig') as BufferAttribute, pos = g.getAttribute('position')!;
  const legs = [0, 1, 2, 3].map(() => ({ x: 0, z: 0, n: 0 }));
  const legOf = (i: number) => (pos.getX(i) > 0 ? 1 : 0) + (pos.getZ(i) > 0 ? 2 : 0);
  let hip = 0.1, head: [number, number] = [0, 0], tail: [number, number] = [0, 0], wing: [number, number] = [0, 0], nose = 0, noseY = 0;
  for (let i = 0; i < rig.count; i++) {
    const part = Math.round(rig.getX(i));
    if (part === RIG.LEG) { const l = legs[legOf(i)]!; l.x += pos.getX(i); l.z += pos.getZ(i); l.n++; hip = rig.getW(i); }
    else if (part === RIG.HEAD && rig.getZ(i) > 0) { head = [rig.getW(i), rig.getY(i)]; if (pos.getZ(i) > nose) { nose = pos.getZ(i); noseY = pos.getY(i); } }
    else if (part === RIG.TAIL) tail = [rig.getW(i), rig.getY(i)];
    else if (part === RIG.WING) wing = [rig.getW(i), Math.abs(rig.getZ(i))];
  }
  skin(g, (i) => {
    const part = Math.round(rig.getX(i)), k = clamp01(rig.getZ(i));
    if (part === RIG.LEG) return [4 + legOf(i), 4 + legOf(i), 0];
    if (part === RIG.HEAD) return [1, 2, k];
    if (part === RIG.TAIL) return [1, 3, k];
    if (part === RIG.WING) return rig.getY(i) > 0 ? [9, 9, 0] : [8, 8, 0];
    return [1, 1, 0];
  });
  return {
    geo: g, kind: 'beast', scale: a.scale ?? 1, H: hip,
    pivots: [[0, 0, 0], [0, hip, 0], [0, head[0], head[1]], [0, tail[0], tail[1]], ...legs.map((l): [number, number, number] => [l.x / (l.n || 1), hip, l.z / (l.n || 1)]), [-wing[1], wing[0], 0], [wing[1], wing[0], 0]],
    parents: [-1, 0, 1, 1, 1, 1, 1, 1, 1, 1],
    grip: { bone: 2, at: [0, noseY - 0.015, nose] },
  };
}

/** A thing or a moving part: one bone under a root, turning about its own foot. */
function solid(build: (b: Builder) => void): Rigged {
  const b = new Builder();
  build(b);
  const g = b.geometry();
  g.computeBoundingBox();
  const box = g.boundingBox!, foot: [number, number, number] = [(box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2];
  skin(g, () => [1, 1, 0]);
  return { geo: g, kind: 'thing', scale: 1, H: 0, pivots: [[0, 0, 0], foot], parents: [-1, 0] };
}

const turnX = (bone: Object3D, a: number) => { bone.rotation.x = a; };
/** Pose a person's bones (the angles of the figure shader, render/figures.ts). `bones[0]` is placed by the caller. */
function posePerson(bones: Bone[], rest: Rigged, p: ActorPose, t: number): void {
  const H = rest.H, w = (n: keyof ActorPose['poses']) => p.poses[n] ?? 0;
  const amax = Math.asin(Math.min(0.9, 1 / (14 * H))), phase = (p.dist * 14) / rest.scale, sw = Math.sin(phase), walk = p.walking;
  const swim = w('swim'), sit = w('sit'), crouch = Math.max(w('crouch'), w('eat') * 0.8), cheer = w('cheer'), reach = w('reach'), point = w('point'), eat = w('eat');
  // on a seat the shins reach down for the ground; on the ground they lie out in front
  const hip = p.seat / rest.scale + 0.12 * H, seatShin = p.seat ? 1.5 - Math.acos(clamp01((hip - 0.44 * H * Math.cos(1.5)) / (0.56 * H))) : 0.55;
  for (const [s, leg, arm] of [[-1, 3, 7], [1, 5, 9]] as const) {
    const thigh = walk * s * amax * sw - (p.seat ? 1.5 : 1.75) * sit - 1.1 * crouch;
    const shin = walk * Math.max(0, s * Math.cos(phase)) * 0.95 + seatShin * sit + 2 * crouch;
    turnX(bones[leg]!, thigh); turnX(bones[leg + 1]!, shin);
    let up = -s * amax * sw * 0.75 * walk - 0.45 * sit - 0.9 * reach - 2.7 * cheer - 0.5 * crouch;
    let fore = -0.22 - 0.2 * walk * Math.max(0, s * sw) - 0.5 * sit - 0.2 * reach;
    if (s > 0) { up += -1.45 * point - 0.8 * eat; fore += -1.4 * eat - 0.25 * Math.sin(t * 9) * eat; }
    if (swim) { const c = Math.sin(t * 6 + s * 1.57); up += swim * (-1.9 + 1.2 * c - up); turnX(bones[leg]!, thigh + swim * 0.3 * s * Math.sin(t * 9)); }
    turnX(bones[arm]!, up); turnX(bones[arm + 1]!, fore);
    bones[arm]!.rotation.z = s * (0.25 * cheer);
  }
  const bend = 0.3 * crouch + 0.07 * walk;
  turnX(bones[1]!, bend);
  turnX(bones[2]!, -0.9 * swim);
  bones[2]!.rotation.y = walk || sit < 0.5 ? 0 : Math.sin(t * 0.9) * 0.4;
  // the hips drop so that the lowest foot stays on the ground
  const foot = (thigh: number, shin: number) => 0.44 * Math.cos(thigh) + 0.56 * Math.cos(thigh + shin);
  const reach2 = Math.max(foot(bones[3]!.rotation.x, bones[4]!.rotation.x), foot(bones[5]!.rotation.x, bones[6]!.rotation.x));
  const drop = p.seat ? (H - hip) * sit : H * Math.max(0, 1 - reach2);
  for (const i of [1, 3, 5]) bones[i]!.position.y = H - drop;
}
/** Pose an animal's bones: the gait and nod of render/rig.ts. */
function poseBeast(bones: Bone[], rest: Rigged, p: ActorPose, t: number): void {
  const H = rest.H, sc = rest.scale, walk = p.walking, w = (n: keyof ActorPose['poses']) => p.poses[n] ?? 0;
  const sit = w('sit'), down = Math.max(w('sleep'), w('crouch') * 0.6), graze = w('eat'), rear = Math.max(w('reach'), w('cheer'));
  const m = Math.max(1, 0.1122 / (14 * H * sc * 0.62)), A = 0.1122 / (14 * m * H * sc), phase = (p.dist * 14 * m) / sc;
  // sitting tips the body back about its middle until the forelegs stand straight under the chest and the haunches rest
  const fz = rest.pivots[6]![2], rz = rest.pivots[4]![2], long = fz - rz, tip = long > 0.3 * H ? Math.asin(Math.min(0.8, (1.05 * H) / long)) * sit : 0;
  for (let k = 0; k < 4; k++) {
    const leg = bones[4 + k]!, front = k >= 2, off = k === 0 || k === 3 ? 0 : Math.PI, u = (((phase + off) / (Math.PI * 2)) % 1 + 1) % 1;
    const tri = u < 0.5 ? 1 - 4 * u : -1 + 4 * (u - 0.5), lift = u < 0.5 ? 0 : Math.sin((u - 0.5) * Math.PI * 2);
    turnX(leg, -walk * Math.asin(tri * Math.sin(A)) - down * 1.45 + (front ? -0.5 * rear + tip : 0.65 * rear - 1.45 * sit + tip));
    leg.scale.y = front ? 1 + 0.35 * sit : 1; // (the chest is up: straight forelegs reach the ground)
    leg.position.y = rest.pivots[4 + k]![1] - rest.pivots[1]![1] + walk * lift * H * 0.25;
  }
  turnX(bones[1]!, -0.65 * rear - tip);
  bones[1]!.position.y = H * (1 - 0.72 * down) + sit * (0.3 * H - rz * Math.sin(tip) - H);
  turnX(bones[2]!, graze * (0.75 + 0.14 * Math.sin(t * 8)) + 0.45 * rear + 0.9 * tip + 0.04 * walk * Math.sin(phase * 2) + 0.2 * down);
  bones[2]!.rotation.y = (1 - walk) * (1 - graze) * Math.sin(t * 0.8) * 0.35;
  bones[3]!.rotation.y = Math.sin(walk > 0 ? phase * 0.8 : t * 2) * 0.22;
}

interface Skinned { mesh: SkinnedMesh; rigs: { name: string; part: boolean; rig: Rigged; bones: Bone[] }[] }
type Scene3 = Skinned & { seed: number; lod: number };
type Item = { name: string; part: boolean; rig: Rigged };

export function createStories(scene: Scene, groundAt: (x: number, y: number) => number, onSound: (name: StorySound, x: number, y: number, z: number) => void = () => {}) {
  const material = () => withSkyOcc(withSeason(withPools(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), 'prop'));
  const mat = material();
  let standing: Mesh | null = null, key = '';
  /** The town the props stand in (set each frame). */
  let land: StoryShow['land'];
  const heightAt = (x: number, z: number) => standY(land, x, z, groundAt);
  const scenes = new Map<number, Scene3>();
  const puffGeo = new IcosahedronGeometry(1, 1), puffs = new InstancedMesh(puffGeo, new MeshLambertMaterial({ emissive: 0x333333 }), PUFFS);
  puffs.setColorAt(0, new Color()); puffs.count = 0; puffs.frustumCulled = false; scene.add(puffs);
  const o = new Object3D(), v = new Vector3(), q = new Quaternion(), m = new Matrix4(), colour = new Color();
  /** Poofs where a scene was cut short. */
  const cuts: { x: number; y: number; z: number; t0: number }[] = [];
  let clock = 0;
  /** The moving parts of resting props that have an `idle`: one skinned mesh for all of them. */
  let idle: (Skinned & { key: string; of: Standing[] }) | null = null;
  /** Mood bubbles of the running scenes, this frame. */
  const bubbles: Bubble[] = [];
  /** How far each running scene's sounds have played. */
  const heard = new Map<number, { seed: number; t: number }>();
  const idles = (s: Standing, lod: number) => !!s.prop.idle && !!s.prop.moving && s.t < 0 && lod < 2;

  /** All standing props in one mesh; a running prop's moving parts are in its scene instead. */
  function rebuild(show: StoryShow, season: Season, lodOf: (s: Standing) => 0 | 1 | 2): void {
    const list = [...show.standing.values()];
    const next = `${show.version}|${season}|${list.map(lodOf).join('')}`;
    if (next === key) return;
    key = next;
    if (standing) { scene.remove(standing); standing.geometry.dispose(); standing = null; }
    if (!list.length) return;
    const parts = list.map((s) => {
      const b = new Builder(), lod = lodOf(s);
      s.prop.build(b, { lod, season, variant: s.v % 4 });
      if (s.t < 0 && lod < 2 && !idles(s, lod)) for (const [name, build] of Object.entries(s.prop.moving ?? {})) if (restVisible(s.prop, name)) build(b, { lod: lod as 0 | 1 });
      const g = b.geometry();
      g.deleteAttribute('aRig'); g.deleteAttribute('aLeaf');
      return g.applyMatrix4(m.makeRotationY(s.spot.yaw).setPosition(s.spot.x, heightAt(s.spot.x, s.spot.z), s.spot.z));
    });
    const mesh = new Mesh(mergeGeometries(parts)!, mat);
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.raycast = () => {};
    scene.add(mesh);
    standing = mesh;
  }

  const partItems = (s: Standing, lod: number): Item[] => Object.entries(s.prop.moving ?? {}).map(([name, build]) => ({ name, part: true, rig: solid((b) => build(b, { lod: lod as 0 | 1 })) }));
  const open = (s: Standing, lod: number): Scene3 => ({
    ...skinned([...partItems(s, lod), ...Object.entries(s.prop.cast).map(([name, a]) => ({ name, part: false, rig: 'person' in a ? person(a, lod) : 'beast' in a ? beast(a, lod) : solid((b) => a.thing(b, { lod: lod as 0 | 1 })) }))]),
    seed: s.seed, lod,
  });

  function skinned(items: Item[]): Skinned {
    const all: Bone[] = [], roots: Bone[] = [];
    const rigs = items.map((it) => {
      const base = all.length;
      const bones = it.rig.pivots.map((p, i) => {
        const bone = new Bone(), up = it.rig.parents[i]!, from = up >= 0 ? it.rig.pivots[up]! : [0, 0, 0];
        bone.position.set(p[0] - from[0]!, p[1] - from[1]!, p[2] - from[2]!);
        return bone;
      });
      bones.forEach((bone, i) => { const up = it.rig.parents[i]!; if (up >= 0) bones[up]!.add(bone); else roots.push(bone); });
      all.push(...bones);
      const si = it.rig.geo.getAttribute('skinIndex') as BufferAttribute;
      for (let i = 0; i < si.array.length; i++) si.array[i] = si.array[i]! + base;
      return { ...it, bones };
    });
    const mesh = new SkinnedMesh(mergeGeometries(rigs.map((r) => r.rig.geo))!, mat);
    mesh.add(...roots);
    mesh.updateMatrixWorld(true);
    mesh.bind(new Skeleton(all), new Matrix4());
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.raycast = () => {};
    scene.add(mesh);
    return { mesh, rigs };
  }
  const drop = (sk: Skinned) => { scene.remove(sk.mesh); sk.mesh.geometry.dispose(); sk.mesh.skeleton.dispose(); };
  const close = (v0: number) => { drop(scenes.get(v0)!); scenes.delete(v0); };

  function posePart(r: Skinned['rigs'][number], spot: Standing['spot'], y0: number, pp: PartPose | undefined): void {
    const root = r.bones[0]!, bone = r.bones[1]!, rest = r.rig.pivots[1]!;
    root.position.set(spot.x, y0, spot.z); root.rotation.set(0, spot.yaw, 0); root.scale.setScalar(pp?.visible === false ? 1e-4 : 1);
    bone.position.set(rest[0] + (pp?.move[0] ?? 0), rest[1] + (pp?.move[1] ?? 0), rest[2] + (pp?.move[2] ?? 0));
    bone.rotation.set(...(pp?.turn ?? [0, 0, 0])); bone.scale.setScalar(pp?.scale ?? 1);
  }
  function drawIdle(show: StoryShow, lodOf: (s: Standing) => 0 | 1 | 2): void {
    const of = [...show.standing.values()].filter((s) => idles(s, lodOf(s)));
    const next = `${show.version}|${of.map((s) => `${s.v}:${lodOf(s)}`).join()}`;
    if (idle?.key !== next) {
      if (idle) drop(idle);
      // (names carry the prop's number, so that each part finds its own pose)
      idle = of.length ? { ...skinned(of.flatMap((s, i) => partItems(s, lodOf(s)).map((it) => ({ ...it, name: `${i} ${it.name}` })))), key: next, of } : null;
      if (idle) idle.mesh.castShadow = false; // (flames and flags: not worth a second draw)
    }
    if (!idle) return;
    idle.of.forEach((s, i) => {
      const p = pose(s.prop, s.v, clock, 0, true), y0 = heightAt(s.spot.x, s.spot.z);
      for (const r of idle!.rigs) if (r.name.startsWith(`${i} `)) posePart(r, s.spot, y0, p.parts[r.name.slice(`${i} `.length)]);
      for (const f of p.puffs) { const [X, Z] = toWorld(s.spot, f.x, f.z); addPuff(X, y0 + f.y, Z, clock - f.t0, f.kind, f.t0 * 7); }
    });
  }

  let nPuffs = 0;
  const addPuff = (x: number, y: number, z: number, age: number, kind: Puff['kind'], salt: number) => {
    const k = PUFF[kind], u = age / k.life;
    if (u < 0 || u >= 1) return;
    colour.set(k.colour);
    for (let i = 0; i < k.n && nPuffs < PUFFS; i++) {
      const a = salt * 2.4 + (i / k.n) * Math.PI * 2;
      o.position.set(x + Math.cos(a) * k.spread * u, y + k.rise * u + (i % 2) * 0.03, z + Math.sin(a) * k.spread * u);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(k.size * Math.sin(Math.PI * Math.min(0.95, 0.15 + u * 0.85)) * (kind === 'smoke' ? 0.6 + u : 1));
      o.updateMatrix();
      puffs.setMatrixAt(nPuffs, o.matrix); puffs.setColorAt(nPuffs++, colour);
    }
  };

  function drawScene(s: Standing, sc: Scene3): Pose {
    const p = pose(s.prop, s.seed, s.t, s.spot.entry ?? 0), spot = s.spot, y0 = heightAt(spot.x, spot.z);
    const world = (x: number, z: number): [number, number, number] => { const [X, Z] = toWorld(spot, x, z), d = s.prop.deck?.(x, z); return [X, d === undefined ? heightAt(X, Z) : y0 + d, Z]; };
    for (const r of sc.rigs) {
      const root = r.bones[0]!;
      if (r.part) { posePart(r, spot, y0, p.parts[r.name]); continue; }
      const a = p.actors[r.name], scale = r.rig.scale * (a?.scale ?? 1);
      if (!a?.visible || scale < 1e-3) { root.scale.setScalar(1e-4); root.position.set(spot.x, y0 - 1, spot.z); continue; }
      const [X, Y, Z] = world(a.x, a.z);
      root.position.set(X, Y + a.y, Z);
      const lie = Math.max(a.poses.fall ?? 0, r.rig.kind === 'person' ? a.poses.sleep ?? 0 : 0);
      root.rotation.set(-1.5 * lie, spot.yaw + a.yaw, 0, 'YXZ'); root.position.y += 0.05 * lie;
      const swim = a.poses.swim ?? 0;
      if (swim && r.rig.kind === 'person') { // flat on the water, the hips about where the actor is
        root.rotation.x = 1.35 * swim;
        const back = r.rig.H * scale * swim, yaw = spot.yaw + a.yaw;
        root.position.x -= Math.sin(yaw) * back; root.position.z -= Math.cos(yaw) * back;
      } else root.position.y -= swim * r.rig.H * scale * 1.1; // an animal swims with its back awash
      root.scale.setScalar(scale);
      if (r.rig.kind === 'person') posePerson(r.bones, r.rig, a, s.t);
      else if (r.rig.kind === 'beast') poseBeast(r.bones, r.rig, a, s.t);
    }
    sc.mesh.updateMatrixWorld(true);
    // riders and followers go by their host's own matrix (turns and all)
    const host = (name: string) => sc.rigs.find((x) => x.name === name);
    const onHost = (name: string, at: [number, number, number]): Vector3 | null => {
      const h = host(name);
      if (!h) return null;
      const bone = h.part ? 1 : 0, foot = h.part ? h.rig.pivots[1]! : [0, 0, 0];
      return v.set(at[0] - foot[0]!, at[1] - foot[1]!, at[2] - foot[2]!).applyMatrix4(h.bones[bone]!.matrixWorld);
    };
    for (const r of sc.rigs) {
      const ride = r.part ? p.parts[r.name]?.follow : p.actors[r.name]?.riding;
      if (!ride || !onHost(ride.on, ride.at)) continue;
      const h = host(ride.on)!;
      if (r.part) r.bones[1]!.position.copy(r.bones[0]!.worldToLocal(v));
      else { r.bones[0]!.position.copy(v); h.bones[h.part ? 1 : 0]!.getWorldQuaternion(q); if (h.part) r.bones[0]!.quaternion.premultiply(q.multiply(h.bones[0]!.quaternion.clone().invert())); }
      r.bones[0]!.updateMatrixWorld(true);
    }
    // held things ride on the holder's hand or mouth
    for (const r of sc.rigs) {
      const a = p.actors[r.name];
      if (r.part || !a?.holding || !a.visible || !r.rig.grip) continue;
      const thing = sc.rigs.find((x) => x.name === a.holding), { bone, at } = r.rig.grip, pivot = r.rig.pivots[bone]!;
      if (!thing) continue;
      v.set(at[0] - pivot[0], at[1] - pivot[1], at[2] - pivot[2]).applyMatrix4(r.bones[bone]!.matrixWorld);
      thing.bones[0]!.position.copy(v); thing.bones[0]!.scale.setScalar(1); r.bones[0]!.getWorldQuaternion(q); thing.bones[0]!.quaternion.copy(q);
    }
    for (const f of p.puffs) {
      const [X, Y, Z] = world(f.x, f.z);
      addPuff(X, Y + f.y, Z, s.t - f.t0, f.kind, f.t0 * 7);
    }
    for (const say of p.says) {
      const a = p.actors[say.actor]!, r = sc.rigs.find((x) => !x.part && x.name === say.actor)!;
      r.rig.geo.boundingBox ?? r.rig.geo.computeBoundingBox();
      const [X, Y, Z] = world(a.x, a.z), top = r.rig.geo.boundingBox!.max.y * r.rig.scale;
      // (a bubble sits 0.43 above its z: render/bubbles.ts)
      bubbles.push({ key: -1, icon: say.mood, x: X, y: -Z, z: Y + a.y + top - 0.4, t: s.t - say.t0, dur: SAY_SECONDS, range: 2.5, big: true });
    }
    const last = heard.get(s.v);
    const from = last?.seed === s.seed ? last.t : s.t - 0.1;
    if (!s.held) for (const n of p.sounds) if (n.t0 > from && n.t0 <= s.t) onSound(n.name, spot.x, y0, spot.z);
    heard.set(s.v, { seed: s.seed, t: s.t });
    return p;
  }

  return {
    /** Call each frame. `dt` in seconds (0 while paused). */
    update(show: StoryShow, season: Season, cam: Vector3, dt: number): void {
      clock += dt;
      land = show.land;
      bubbles.length = 0;
      const dist = (s: Standing) => Math.hypot(cam.x - s.spot.x, cam.y, cam.z - s.spot.z);
      const lodOf = (s: Standing) => { const d = dist(s); return d < 18 ? 0 : d < 45 ? 1 : 2; };
      rebuild(show, season, lodOf);
      nPuffs = 0;
      drawIdle(show, lodOf);
      for (const [v0, sc] of scenes) {
        const s = show.standing.get(v0);
        if (s && s.t >= 0 && s.seed === sc.seed && dist(s) < FAR) continue;
        if (!s) cuts.push({ x: sc.mesh.userData.x, y: sc.mesh.userData.y, z: sc.mesh.userData.z, t0: clock });
        close(v0);
      }
      for (const s of show.running()) {
        const d = dist(s);
        if (d >= FAR) continue;
        const lod = d < 18 ? 0 : 1;
        if (scenes.get(s.v)?.lod !== lod && scenes.has(s.v)) close(s.v);
        let sc = scenes.get(s.v);
        if (!sc) { sc = open(s, lod); scenes.set(s.v, sc); Object.assign(sc.mesh.userData, { x: s.spot.x, y: heightAt(s.spot.x, s.spot.z), z: s.spot.z }); }
        drawScene(s, sc);
      }
      for (let i = cuts.length - 1; i >= 0; i--) { const c = cuts[i]!; if (clock - c.t0 > 0.8) cuts.splice(i, 1); else addPuff(c.x, c.y + 0.15, c.z, clock - c.t0, 'dust', i); }
      puffs.count = nPuffs; puffs.visible = nPuffs > 0; puffs.instanceMatrix.needsUpdate = true; if (puffs.instanceColor) puffs.instanceColor.needsUpdate = true;
    },
    /** Triangles of the standing mesh and of each running scene (for the budget). */
    bubbles,
    triangles: () => ({ idle: (idle?.mesh.geometry.index?.count ?? 0) / 3, standing: (standing?.geometry.index?.count ?? 0) / 3, scenes: [...scenes.values()].map((s) => s.mesh.geometry.index!.count / 3) }),
    /** Drop everything (a new world). */
    clear(): void { for (const v0 of [...scenes.keys()]) close(v0); if (idle) drop(idle); idle = null; heard.clear(); bubbles.length = 0; key = ''; if (standing) { scene.remove(standing); standing.geometry.dispose(); standing = null; } cuts.length = 0; puffs.count = 0; },
  };
}
