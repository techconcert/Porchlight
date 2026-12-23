import { BatchedMesh, BufferGeometry, Color, DataTexture, DoubleSide, FloatType, RGBAFormat, FrontSide, Matrix4, MeshBasicMaterial, Vector3, Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh, MeshLambertMaterial, Object3D, type PerspectiveCamera, type Scene } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MAX_CARS, MAX_VISIBLE_ANIMALS, MAX_VISIBLE_WALKERS, PROP_RINGS } from '../config';
import { beam, blob, Builder, col } from '../theme/geo';
import { theme } from '../theme';
import { BLUSH, FIGURE_SCALE, HAIRS, HIP, KID_SCALE, PART, handShift, neckScale } from '../theme/people';
import { CREATURES, placeCreature } from '../theme/creatures';
import { withPools } from './pools';
import type { VehicleKind } from '../theme/kits';
import type { Wear } from '../theme/ambience';
import type { Season } from '../town/season';
import type { Car } from '../town/traffic';
import type { Walker } from '../town/walkers';
import { MAX_OUT, type Outing } from '../town/outdoors';
import { allActs, type SiteWorker } from '../town/sites';
import { MAX_STROLL, type Stroller } from '../town/strolls';
import type { Roamer } from '../town/around';
import { MAX_GUESTS } from '../town/gathering';
import { withSkyOcc } from './skyocc';
import { lieDrop, rigAttributes, tickRig, withRig } from './rig';

/** What the person meshes read: a walker, or a resident standing outdoors (`squash` below 1 kneels or sits). */
type Figure = Pick<Walker, 'state' | 'look' | 'x' | 'y' | 'z' | 'dx' | 'dy' | 'sc' | 'phase'> & { squash?: number };

/**
 * People and cars: the default theme's meshes (3 people, hatchback and van), instanced per variant and detail level (0 detail, 1 mid, 2 far by camera distance),
 * with the coat or body colour per instance. The builders bake a magenta marker where the coat or body goes; the vertex shader swaps it for the instance colour
 * (keeping the baked shading). Walkers bob and swing their legs about the hip, cars light their head and tail lamps at night.
 */
const MARK = col(0xff00ff);
const SWAP = `{ float k = vColor.r; if (vColor.g < 0.01 && abs(vColor.r - vColor.b) < 0.01 && k > 0.15) vColor.rgb = aTint * k; }`;
const SWAP_P = `{ float k = vColor.r; if (vColor.g < 0.01 && abs(vColor.r - vColor.b) < 0.01 && k > 0.15) vColor.rgb = aTint * k;
  else if (vColor.r < 0.01 && abs(vColor.g - vColor.b) < 0.01 && vColor.g > 0.15) vColor.rgb = aSkin * vColor.g;
  else if (vColor.b < 0.01 && abs(vColor.r - vColor.g) < 0.01 && vColor.r > 0.15) vColor.rgb = aHair * vColor.r;
  else if (vColor.r < 0.01 && vColor.b < 0.01 && vColor.g > 0.15) vColor.rgb = aSkin * vec3(${BLUSH.map((v) => v.toFixed(2)).join(', ')}) * vColor.g; }`;
/** Work motion of the arms while at a job: 1 a sharp beat (hammer, chop, hoe), 2 a slow two-handed rhythm (sweep, wash, weave). */
const WORK_MOTION: Record<string, number> = { chop: 1, hoe: 1, mooring: 1, dust: 1, scrub: 1, geo: 1, sweep: 2, wash: 2, weave: 2, canvas: 2, gate: 2, shovel: 2, bake: 2 };
/**
 * The people's pose, in the model's frame (+z forward, feet at y = 0, H the hip height). A walker's legs swing from the hip so the stance foot stays put, the swinging knee bends, the arms swing against them and the
 * body dips as the legs spread. Standing people breathe, shift their weight and look round; `aAct` = (right arm lifted to hold, work motion: 1 a sharp beat, 2 a slow two-handed rhythm, crouch: 1 sits down).
 */
const POSE_HEAD = `attribute vec3 aTint;
attribute vec3 aSkin;
attribute vec3 aHair;
attribute float aPhase;
attribute vec3 aAct;
attribute vec4 aRig;
uniform float uIdle;
vec3 posed;
void turnX(inout vec3 p, inout vec3 n, float a, float y0, float z0) {
  float c = cos(a), s = sin(a), y = p.y - y0, z = p.z - z0;
  p.y = y0 + y * c - z * s; p.z = z0 + y * s + z * c;
  n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c);
}`;
const POSE = `posed = position;
{
  float part = floor(aRig.x + 0.5), side = aRig.y, low = aRig.z, H = max(aRig.w, 0.05);
  float walk = aPhase == 0.0 ? 0.0 : 1.0, still = 1.0 - walk, off = instanceMatrix[3].x * 7.0 + instanceMatrix[3].z * 13.0;
  float amax = asin(min(0.9, 1.0 / (14.0 * H))), sw = sin(aPhase);
  float hold = aAct.x, work = still * floor(aAct.y + 0.5), sit = step(0.9, aAct.z), crouch = aAct.z * (1.0 - sit);
  float beat = work > 1.5 ? sin(uIdle * 2.6 + off) : pow(max(0.0, sin(uIdle * 4.5 + off)), 3.0);
  float thigh = mix(-1.1 * crouch, -1.5, sit), shin = mix(2.0 * crouch, 1.3, sit);
  float drop = H * (1.0 - 0.44 * cos(thigh) - 0.56 * cos(thigh + shin)) + walk * H * (1.0 - cos(amax * sw));
  // the arms: the swing, the right one lifted to hold, the work motion
  float armS = -side * amax * sw * 0.75, armE = -0.22 - 0.2 * walk * max(0.0, side * sw);
  float dS = 0.0, dE = 0.0;
  if (work > 0.5) { dS = work > 1.5 ? -0.12 - 0.22 * beat : -0.34 * beat; dE = work > 1.5 ? -0.2 * beat : 0.3 * beat; }
  if (side > 0.5) { armS = mix(armS, -0.15, hold); armE = mix(armE, -0.8, hold); armS += dS; armE += dE; }
  else if (work > 0.5) { armS += work > 1.5 ? -0.5 - 0.22 * beat : -0.18 * beat; armE += -0.5; }
  if (part == ${PART.LEG}.0) {
    float knee = walk * max(0.0, side * cos(aPhase)) * 0.95;
    turnX(posed, objectNormal, (knee + shin) * low, H * 0.56, 0.0);
    turnX(posed, objectNormal, side * amax * sw + thigh, H, 0.0);
  } else if (part == ${PART.SKIRT}.0) {
    float s = clamp(posed.x / (0.2 * H), -1.0, 1.0), hang = max(0.0, H - posed.y);
    turnX(posed, objectNormal, (s * amax * sw + thigh * 0.5 * (1.0 - sit)) * low, H, 0.0);
    // sitting, the cloth drapes forward over the lap (sheared, so it stays one closed surface)
    float front = sit * smoothstep(-0.25 * H, 0.2 * H, posed.z);
    float lap = min(hang, 0.55 * H);
    posed.y = mix(posed.y, H * 1.15 - lap * 0.1 - (hang - lap), front * smoothstep(0.0, 0.15 * H, hang)); // (over the thighs to the knee, then down before the shins)
    posed.z += front * lap;
  } else if (part == ${PART.ARM}.0) {
    turnX(posed, objectNormal, armE * low, H * 1.36, 0.0);
    turnX(posed, objectNormal, armS, H * 1.71, 0.0);
  } else if (part == ${PART.PROP}.0) { // (modelled in the held hand: only the work motion moves it)
    turnX(posed, objectNormal, dE, H * 1.38, H * 0.1);
    turnX(posed, objectNormal, dS, H * 1.71, 0.0);
  } else if (part == ${PART.HEAD}.0) {
    float look = still * (1.0 - step(0.5, work)) * sin(uIdle * 0.45 + off) * sin(uIdle * 0.23 + off * 1.7) * 0.8;
    float c = cos(look), s = sin(look);
    posed.xz = vec2(posed.x * c + posed.z * s, posed.z * c - posed.x * s);
    objectNormal.xz = vec2(objectNormal.x * c + objectNormal.z * s, objectNormal.z * c - objectNormal.x * s);
    posed.y += walk * 0.02 * H * sin(aPhase * 2.0);
  }
  if (part != ${PART.LEG}.0 && part != ${PART.STILL}.0) {
    float up = smoothstep(H * 0.95, H * 1.5, posed.y);
    if (part != ${PART.SKIRT}.0) turnX(posed, objectNormal, (0.3 * crouch + 0.07 * walk + 0.14 * step(0.5, work) * beat) * step(H, posed.y), H, 0.0);
    posed.x += still * 0.006 * sin(uIdle * 0.7 + off) * up; // a slow weight shift
    posed.y += still * 0.0022 * sin(uIdle * 2.1 + off) * up; // breathing
  }
  if (part != ${PART.STILL}.0) posed.y -= drop;
  if (part == ${PART.SKIRT}.0) posed.y = max(posed.y, 0.004);
}`;
/** People out and about are drawn a tenth larger than their build, to read from the play view (doors are still taller; vehicles stay, as two larger ones no longer pass in a lane). */
const PEOPLE_SCALE = 1.1;
/** The size of a young animal beside a grown one. */
const YOUNG = 0.58;
const RINGS_P = PROP_RINGS.person, RINGS_C = PROP_RINGS.car;
const lodOf = (d: number, rings: readonly number[]) => (d < rings[0]! ? 0 : d < rings[1]! ? 1 : 2);

const attr = (n: number, size: number) => { const a = new InstancedBufferAttribute(new Float32Array(n * size), size); a.setUsage(35048); return a; };

/** `siteOf` says which work site spot a resident (by walker key) staffs, if any: the first spot is drawn as the cast member for that job, the others as fellow working folk, each in another colour. */
export function createPeds(scene: Scene, camera: PerspectiveCamera, siteOf: (key: number) => { kind: string; site: number; spot: number } | undefined = () => undefined) {
  const species = theme().residents.species, N = species ? MAX_VISIBLE_ANIMALS : MAX_VISIBLE_WALKERS, cast = theme().residents.cast ?? [], nv = species?.count ?? cast.length, o = new Object3D(), everyday = theme().props.coats.map((c) => new Color().setRGB(c[0], c[1], c[2]));
  let coats = everyday;
  const idle = { value: 0 };
  const skins = theme().palette.skin.map((c) => new Color(c)), hairs = (theme().residents.hairs ?? HAIRS).map((c) => new Color(c));
  // People share one material with their pose (theme/people.ts `aRig`); animals share the rig of theme/creatures.ts.
  const pedMat = () => {
    const m = new MeshLambertMaterial({ vertexColors: true, side: species ? FrontSide : DoubleSide });
    if (species) return withSkyOcc(withPools(withRig(m)));
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${POSE_HEAD}`)
        .replace('#include <color_vertex>', `#include <color_vertex>\n${SWAP_P}`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${POSE}`)
        .replace('#include <begin_vertex>', 'vec3 transformed = vec3(posed);');
      sh.uniforms.uIdle = idle;
    };
    return withSkyOcc(withPools(m));
  };
  const mat = pedMat();
  const kid = cast.map((m) => m.kind === 'kid'), shifts = cast.map((m) => new Matrix4().makeTranslation(...handShift(m))), necks = cast.map(neckScale);
  const grown = cast.flatMap((_, v) => (kid[v] ? [] : [v]));
  const jobs = new Map<string, number[]>();
  cast.forEach((m, v) => m.jobs?.forEach((job) => jobs.set(job, [...(jobs.get(job) ?? []), v])));
  const hands = grown.filter((v) => cast[v]!.jobs); // (those with a trade out of doors: who helps at another's site)
  const moved = new Matrix4();
  // meshes[variant][lod]; each has its own per-instance attributes. With animals, a household's member walking may have a young one at its heels.
  const cap = species ? N * 2 : N;
  const meshes = Array.from({ length: nv }, (_, v) => [0, 1, 2].map((lod) => {
    const b = new Builder(); theme().residents.figure(b, cast[v]?.kind ?? 'adult', 0, 0, 0, lod, v + 1, MARK);
    const g = b.geometry();
    if (species) rigAttributes(g, cap); else for (const [name, size] of [['aTint', 3], ['aPhase', 1], ['aSkin', 3], ['aHair', 3], ['aAct', 3]] as const) g.setAttribute(name, attr(N, size));
    const m = new InstancedMesh(g, mat, cap);
    if (species) m.setColorAt(0, new Color(1, 1, 1));
    m.castShadow = lod < 2; m.frustumCulled = false; m.count = 0; scene.add(m);
    return m;
  }));
  const drops = species ? meshes.map((row) => lieDrop(row[0]!.geometry)) : [];
  // Hand props of residents outdoors (the theme's acts: a watering can, a book), built in the person's local frame and drawn with the person's own transform.
  const propMesh = (fill: (b: Builder) => void, cap = MAX_OUT) => { const b = new Builder(); fill(b); const m = new InstancedMesh(b.geometry(), withSkyOcc(new MeshLambertMaterial({ vertexColors: true })), cap); m.frustumCulled = false; m.count = 0; scene.add(m); return m; }; // (no shadow pass for hand-held things and dogs: a draw call each for a few pixels)
  // A thing held in the right hand follows the arm: it takes the people's own shader, moved so that it passes through the hand; a thing on the ground stays where it was built.
  const heldMesh = (fill: (b: Builder) => void, cap: number) => {
    const m = propMesh(fill, cap), g = m.geometry, p = g.getAttribute('position')!;
    g.computeBoundingBox();
    const box = g.boundingBox!, held = !species && (box.min.x + box.max.x) / 2 > 0.05 && box.max.x - box.min.x < 0.14, H = HIP * FIGURE_SCALE;
    if (held) {
      // the hand holds a long tool where it crosses the hand's height; a small thing hangs from the hand by its top
      const hand = new Vector3(0.087, 0.127, 0.05), grip = new Vector3(), a = new Vector3(), b = new Vector3(), ix = g.index!;
      let hits = 0;
      for (let t = 0; t < ix.count; t++) {
        a.fromBufferAttribute(p, ix.getX(t)); b.fromBufferAttribute(p, ix.getX(t % 3 === 2 ? t - 2 : t + 1));
        if ((a.y - hand.y) * (b.y - hand.y) < 0) { grip.add(a.lerp(b, (hand.y - a.y) / (b.y - a.y))); hits++; }
      }
      if (hits) grip.divideScalar(hits).y = hand.y;
      else {
        for (let i = 0; i < p.count; i++) if (p.getY(i) > box.max.y - 0.006) { grip.add(a.fromBufferAttribute(p, i)); hits++; }
        grip.divideScalar(hits);
      }
      g.translate(hand.x - grip.x, hand.y - grip.y, hand.z - grip.z);
    }
    if (!species) {
      g.setAttribute('aRig', new Float32BufferAttribute(Array.from({ length: p.count }, () => [held ? PART.PROP : PART.STILL, 1, 1, H]).flat(), 4));
      for (const [name, size] of [['aTint', 3], ['aSkin', 3], ['aHair', 3], ['aAct', 3], ['aPhase', 1]] as const) g.setAttribute(name, attr(cap, size));
      m.material = mat;
    } else g.translate(0, 0, 0.12).scale(1.3, 1.3, 1.3); // (in front of a muzzle, not inside the body)
    return { mesh: m, hand: held };
  };
  const siteCap = theme().sites ? MAX_OUT + 12 : MAX_OUT; // (the crews at work sites hold props too)
  const actProps = allActs().filter((a) => a.prop).map((a) => ({ id: a.id, ...heldMesh(a.prop!, siteCap), n: 0, cap: siteCap }));
  const propOf = new Map(actProps.map((p) => [p.id as string, p])); // (looked up per outing each frame: no closure, no search)
  // Evening companions (#75), in the person's frame: a dog on a leash ahead of the left hand, a lantern in the right hand (unlit material, so it keeps its colour at dusk; its halo is a sprite, see render/bubbles.ts).
  const pal = theme().palette, ironC = col(pal.iron), lampC = col(pal.lamp), leash = col(pal.awning);
  const dogB = new Builder();
  dogB.rig = () => [0, 0, 0, 0];
  placeCreature(dogB, CREATURES.dog(), 0, { x: -0.085, z: 0.23, k: 0.95 });
  beam(dogB, [-0.088, 0.105, 0.012], [-0.085, 0.092, 0.24], 0.0025, 0.0025, 0.001, () => leash);
  const dogCap = MAX_STROLL + MAX_GUESTS, dog = new InstancedMesh(rigAttributes(dogB.geometry(), dogCap), withSkyOcc(withRig(new MeshLambertMaterial({ vertexColors: true }))), dogCap);
  dog.frustumCulled = false; dog.count = 0; scene.add(dog);
  const lantern = new Builder();
  beam(lantern, [0.084, 0.12, 0.066], [0.084, 0.11, 0.088], 0.004, 0.004, 0.001, () => ironC);
  blob(lantern, [0.084, 0.082, 0.088], [0.017, 0.022, 0.017], () => lampC, { rows: 3, cols: 7 });
  blob(lantern, [0.084, 0.11, 0.088], [0.015, 0.006, 0.015], () => ironC, { rows: 2, cols: 6 });
  const lamp = new InstancedMesh(lantern.geometry(), new MeshBasicMaterial({ vertexColors: true }), MAX_STROLL + MAX_GUESTS);
  lamp.frustumCulled = false; lamp.count = 0; scene.add(lamp);
  // Umbrellas (R7 #85): one instanced mesh, the canopy takes a colour per resident; they open with the rain.
  const rk = theme().ambience.weather, ub = new Builder(); rk.umbrella(ub);
  const umbrella = new InstancedMesh(ub.geometry(), withSkyOcc(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), N), shade = rk.umbrellas.map((c) => new Color(c));
  umbrella.setColorAt(0, shade[0]!); umbrella.frustumCulled = false; umbrella.count = 0; umbrella.castShadow = true; scene.add(umbrella);
  let open = 0;
  // Dress for the season (R7 #84): other coats, and a scarf in the cold (one instanced mesh, near people only).
  const ak = theme().ambience, worn = Object.fromEntries((Object.keys(ak.wear) as Wear[]).map((key) => {
    const b = new Builder(); ak.wear[key](b);
    const m = new InstancedMesh(b.geometry(), withSkyOcc(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), N);
    m.setColorAt(0, new Color()); m.frustumCulled = false; m.count = 0; scene.add(m);
    return [key, m];
  })) as unknown as Record<Wear, InstancedMesh>;
  let season: Season | null = null, wear: Wear | null = null, wearShade: Color[] = [], nWorn = 0;
  function setSeason(next: Season): void {
    if (next === season) return;
    season = next;
    const look = ak.seasons[next];
    coats = look.coats ? look.coats.map((c) => new Color(c)) : everyday;
    wear = look.wear; wearShade = look.wearColours.map((c) => new Color(c));
    for (const m of Object.values(worn)) m.count = 0;
  }
  setSeason('summer');
  const handle = { count: 0, lanterns: [] as number[] };
  // Coat shades, so neighbours of one kind differ a little.
  const shadesOf = [0xffffff, 0xfff0e0, 0xe9e4e0, 0xf6e8d8].map((h) => new Color(h));
  /** An animal's instance: standing at a feeding spot it grazes, or now and then lies down for a while. */
  function putAnimal(m: InstancedMesh, i: number, w: Figure, v: number, phase: number, kind: string | undefined, young = false): void {
    const still = phase === 0, t = idle.value + (w.look[0] * 7 + v * 3 + w.look[2]) * 4.1;
    const grazing = kind === 'graze' || kind === 'forage' || kind === 'nut';

    const rest = still && !grazing && kind !== 'chat' ? Math.max(0, Math.min(1, Math.sin(t * 0.14) * 5 - 3)) : 0;
    const graze = still && !rest ? (grazing ? Math.max(0, Math.min(1, Math.sin(t * 0.6) * 3 + 0.8)) : Math.max(0, Math.min(1, Math.sin(t * 0.23) * 4 - 3))) : 0;
    const g = m.geometry;
    if (rest) { o.position.y -= rest * drops[v]! * o.scale.y; o.updateMatrix(); m.setMatrixAt(i, o.matrix); o.position.y += rest * drops[v]! * o.scale.y; }
    g.getAttribute('aPhase').setX(i, young ? phase * 1.4 : phase);
    (g.getAttribute('aPose') as InstancedBufferAttribute).setXYZW(i, rest, graze, young ? 1 : 0, 0);
    m.setColorAt(i, shadesOf[w.look[0] % shadesOf.length]!);
  }
  const hand = new Vector3(0.084, 0.082, 0.088);
  /** Draw the walking walkers (first MAX_VISIBLE_WALKERS) and the residents outdoors. Grid (x, y) -> world (x, z, -y). */
  const keep = new Vector3(), at = new Vector3();
  // turns are eased: the heading a figure is drawn with follows the one it has
  const facing = new WeakMap<Figure, number>();
  let last = performance.now(), ease = 1;
  function draw(walkers: Iterable<Figure>, outdoors: readonly Outing[] = [], strolls: readonly Stroller[] = [], guests: readonly Figure[] = [], crew: readonly SiteWorker[] = [], around: readonly Roamer[] = []): number {
    const n = Array.from({ length: nv }, () => [0, 0, 0]), cp = camera.position;
    nWorn = 0;
    const now = performance.now();
    idle.value = (now / 1000) % 1000;
    tickRig();
    ease = 1 - Math.exp(-Math.min(0.1, (now - last) / 1000) * 9); last = now;
    let total = 0, nDog = 0, nLamp = 0;
    for (let k = 0; k < actProps.length; k++) actProps[k]!.n = 0;
    handle.lanterns.length = 0;
    const put = (m: InstancedMesh, i: number) => m.setMatrixAt(i, o.matrix);
    const on: Wear | null = wear;
    for (const list of [guests, walkers, outdoors, crew, around, strolls] as Iterable<Figure>[]) for (const w of list) { // (read in place: no copy of the crowd each frame)
      if (w.state === 'rest' || w.state === 'drive') continue;
      if (total === N) break; // (full: the later lists stop at their first figure too)
      const kind = (w as Outing).kind, roam = species ? (w as Roamer) : undefined;
      let job: ReturnType<typeof siteOf>;
      let v = species ? w.look[1] % nv : (w.look[1] * 3 + w.look[2] + w.look[0]) % nv;
      if (!species) {
        job = siteOf((w as Walker).key);
        const lead = job && jobs.get(job.kind);
        if (lead) {
          const mates = hands.filter((h) => !lead.includes(h));
          v = job!.spot === 0 || !mates.length ? lead[w.look[0] % lead.length]! : mates[(job!.site + job!.spot - 1) % mates.length]!;
        } else if (job && kid[v]) v = grown[w.look[0] % grown.length]!; // (children hold no site job; at play or on a chore outdoors they keep their own look)
      }
      const lod = lodOf(Math.hypot(cp.x - w.x, cp.y - 0.15, cp.z + w.y), RINGS_P), m = meshes[v]![lod]!, i = n[v]![lod]!++;
      let heading = Math.atan2(w.dx, -w.dy);
      const was = facing.get(w);
      if (was !== undefined) heading = was + Math.atan2(Math.sin(heading - was), Math.cos(heading - was)) * ease;
      facing.set(w, heading);
      o.position.set(w.x, (theme().id === 'wildwood' ? 0.012 : 0.07) + w.z, -w.y); o.rotation.set(0, heading, 0); const sc = Math.max(0.001, w.sc), tall = species ? 1 : 0.95 + 0.1 * (((w.look[0] * 7 + w.look[2] * 3) % 11) / 10), wide = species ? 1 : 0.95 + 0.1 * (((w.look[1] * 5 + w.look[0]) % 7) / 6); // (each resident a little taller or broader)
      o.scale.set(sc * wide, sc * tall, sc * wide); if (!species) o.scale.multiplyScalar(PEOPLE_SCALE); if (roam?.young) o.scale.multiplyScalar(YOUNG); o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      const held = kind === undefined ? undefined : propOf.get(kind);
      const phase = w.state === 'fade' || ((w as Walker).pause ?? 0) > 0 ? 0 : w.phase;
      const hold = held ? 1 : 0, motion = held ? WORK_MOTION[kind!] ?? 0 : 0, crouch = Math.min(1, Math.max(0, (1 - (w.squash ?? 1)) * 2));
      if (held && held.n < held.cap) {
        if (!species) { const g = held.mesh.geometry; g.getAttribute('aAct').setXYZ(held.n, hold, motion, crouch); g.getAttribute('aPhase').setX(held.n, phase); }
        if (!species && held.hand) held.mesh.setMatrixAt(held.n++, moved.multiplyMatrices(o.matrix, shifts[v]!)); else put(held.mesh, held.n++);
      }
      const mate = (w as Stroller).companion;
      if (mate === 'dog') { dog.geometry.getAttribute('aPhase').setX(nDog, phase); put(dog, nDog++); }
      else if (mate === 'lantern') { lamp.setMatrixAt(nLamp++, o.matrix); const p = at.copy(hand).applyMatrix4(o.matrix); handle.lanterns.push(p.x, p.y, p.z); }
      if (species) {
        putAnimal(m, i, w, v, phase, kind ?? roam!.rig, roam!.young);
        // one household member in three has a young one at its heels
        const key = (w as Walker).key ?? 0;
        if (kind === undefined && roam!.rig === undefined && key % 3 === 0 && sc > 0.5) {
          const dx = Math.sin(heading), dz = Math.cos(heading), j = n[v]![lod]!++;
          o.position.x -= dx * 0.36 * sc + dz * 0.07; o.position.z -= dz * 0.36 * sc - dx * 0.07; o.scale.setScalar(sc * YOUNG); o.updateMatrix();
          m.setMatrixAt(j, o.matrix);
          putAnimal(m, j, w, v, phase, kind, true);
        }
        total++;
        continue;
      }
      if (on && lod < 2) { // (a child's neck sits lower)
        const m2 = worn[on]; keep.copy(o.scale); const [wide2, high] = necks[v]!; o.scale.x *= wide2; o.scale.z *= wide2; o.scale.y *= high; if (kid[v]) o.scale.multiplyScalar(KID_SCALE); o.updateMatrix();
        m2.setColorAt(nWorn, wearShade[(w.look[1] + w.look[0] * 3) % wearShade.length]!); m2.setMatrixAt(nWorn++, o.matrix);
        o.scale.copy(keep); o.updateMatrix();
      }
      if (open > 0.05) {
        keep.copy(o.scale); o.scale.set(sc * open, sc * (1.17 * necks[v]![1] + (cast[v]!.tall ?? 0) * 3), sc * open); if (kid[v]) o.scale.multiplyScalar(0.8); o.updateMatrix();
        umbrella.setColorAt(total, shade[(w.look[0] + w.look[1]) % shade.length]!); umbrella.setMatrixAt(total, o.matrix);
        o.scale.copy(keep); o.updateMatrix();
      }
      const g = m.geometry; coats[(job ? job.site + job.spot * 3 : w.look[0]) % coats.length]!.toArray((g.getAttribute('aTint') as InstancedBufferAttribute).array, i * 3);
      skins[w.look[2] % skins.length]!.toArray((g.getAttribute('aSkin') as InstancedBufferAttribute).array, i * 3);
      hairs[(w.look[0] * 5 + w.look[1] * 3 + w.look[2]) % hairs.length]!.toArray((g.getAttribute('aHair') as InstancedBufferAttribute).array, i * 3);
      g.getAttribute('aAct').setXYZ(i, mate === 'lantern' ? 0.6 : hold, motion, crouch);
      g.getAttribute('aPhase').setX(i, phase);
      total++;
    }
    for (let v = 0; v < nv; v++) for (let l = 0; l < 3; l++) {
      const m = meshes[v]![l]!, g = m.geometry;
      m.count = n[v]![l]!; m.instanceMatrix.needsUpdate = true; g.getAttribute('aPhase').needsUpdate = true;
      if (species) { g.getAttribute('aPose').needsUpdate = true; m.instanceColor!.needsUpdate = true; }
      else for (const a of ['aTint', 'aSkin', 'aHair', 'aAct']) (g.getAttribute(a) as InstancedBufferAttribute).needsUpdate = true;
    }
    for (let k = 0; k < actProps.length; k++) { const p = actProps[k]!; p.mesh.count = p.n; p.mesh.instanceMatrix.needsUpdate = true; if (!species && p.n) { p.mesh.geometry.getAttribute('aAct').needsUpdate = true; p.mesh.geometry.getAttribute('aPhase').needsUpdate = true; } }
    dog.count = nDog; dog.instanceMatrix.needsUpdate = true; dog.geometry.getAttribute('aPhase').needsUpdate = true; lamp.count = nLamp; lamp.instanceMatrix.needsUpdate = true;
    if (on) { const m2 = worn[on]; m2.count = nWorn; m2.instanceMatrix.needsUpdate = true; m2.instanceColor!.needsUpdate = true; }
    umbrella.count = open > 0.05 ? total : 0; umbrella.instanceMatrix.needsUpdate = true; umbrella.instanceColor!.needsUpdate = true;
    handle.count = total;
    return total;
  }
  const triangles = meshes.flat().map((m) => m.geometry.index!.count / 3);
  return { mesh: handle, meshes: meshes.flat(), umbrella, draw, triangles, setSeason, setRain: (r: number) => { open = Math.min(1, r * 1.6); } };
}

export function createCars(scene: Scene, camera: PerspectiveCamera) {
  const o = new Object3D(), night = { value: 0 };
  const kinds = theme().mobility.vehicles;
  const geo = (kind: VehicleKind, lod: number): BufferGeometry => {
    const b = new Builder(), g = new Builder();
    b.rig = g.rig = () => [0, 0, 0, 0]; // (still, unless a wheel, a leg or a head says otherwise)
    kind.build(b, g, 0, 0, 0, lod, 0, MARK);
    const parts = [b, g].map((x, i) => {
      const p = x.geometry(), n = p.getAttribute('position')!.count;
      if (!p.getAttribute('aRig')) p.setAttribute('aRig', new Float32BufferAttribute(new Float32Array(n * 4), 4));
      p.setAttribute('aGlow', new Float32BufferAttribute(new Float32Array(n).fill(i), 1));
      return p;
    });
    const m = mergeGeometries(parts.filter((p) => p.getAttribute('position')!.count))!;
    m.rotateY(-Math.PI / 2); // theme vehicles head along +x; the game's face +z
    return m;
  };
  const models = kinds.map((k) => [0, 1, 2].map((lod) => geo(k, lod)));
  // Every kind at every level of detail in one batch per shadow rule (near and mid cast, far does not): the draw calls stay at three however many kinds a world has, and cars out of view are not drawn.
  // What an instanced mesh would keep in attributes (roll distance, stopped or parked, body colour) sits in a small texture, one column per instance.
  const batch = (lods: number[], cast: boolean) => {
    const data = new DataTexture(new Float32Array(MAX_CARS * 8), MAX_CARS, 2, RGBAFormat, FloatType), mat = new MeshLambertMaterial({ vertexColors: true });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uNight = night;
      sh.uniforms.uCar = { value: data };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform highp sampler2D uCar;\nattribute float aGlow;\nvarying vec3 vGlow;')
        .replace('#include <uv_vertex>', `#include <uv_vertex>
int carId = int(getIndirectIndex(gl_DrawID));
float aPhase = texelFetch(uCar, ivec2(carId, 0), 0).x;
vec4 aPose = vec4(0.0, 0.0, 0.0, texelFetch(uCar, ivec2(carId, 0), 0).y);
vec3 aTint = texelFetch(uCar, ivec2(carId, 1), 0).rgb;`)
        .replace('#include <color_vertex>', `#include <color_vertex>\n${SWAP}\nvGlow = aGlow > 0.5 ? vColor.rgb : vec3(0.0);`)
        .replace('#include <batching_vertex>', '#include <batching_vertex>\nmat4 instanceMatrix = batchingMatrix;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGlow;\nuniform float uNight;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow * uNight * 2.4;');
    };
    mat.customProgramCacheKey = () => 'car';
    withSkyOcc(withPools(withRig(mat, true)));
    const geos = models.flatMap((m) => lods.map((l) => m[l]!));
    const mesh = new BatchedMesh(MAX_CARS, geos.reduce((n, g) => n + g.getAttribute('position')!.count, 0), geos.reduce((n, g) => n + g.index!.count, 0), mat);
    const ids = geos.map((g) => mesh.addGeometry(g));
    mesh.sortObjects = false; mesh.frustumCulled = false; mesh.castShadow = cast; mesh.visible = false; mesh.raycast = () => {};
    scene.add(mesh);
    let n = 0, made = 0;
    return {
      mesh,
      begin() { n = 0; },
      put(kind: number, lod: number, matrix: Object3D['matrix'], phase: number, stopped: number, tint: Color) {
        if (n >= MAX_CARS) return;
        const id = ids[kind * lods.length + lods.indexOf(lod)]!;
        if (n === made) { mesh.addInstance(id); made++; }
        mesh.setGeometryIdAt(n, id);
        mesh.setMatrixAt(n, matrix);
        mesh.setVisibleAt(n, true);
        const d = data.image.data as Float32Array;
        d[n * 4] = phase; d[n * 4 + 1] = stopped;
        tint.toArray(d, (MAX_CARS + n) * 4);
        n++;
      },
      end() { for (let i = n; i < made; i++) mesh.setVisibleAt(i, false); mesh.visible = n > 0; data.needsUpdate = true; },
    };
  };
  const batches = [batch([0, 1], true), batch([2], false)];
  const palette = [0xdc5a45, 0x5b83c7, 0xf2c24a, 0x6fae92, 0xf2eadc, 0xd98c7a, 0x9a6bc0, 0x7fb86a].map((c) => new Color(c));
  // How far each car has rolled (wheels and legs) and how it leans in a bend.
  const state = new WeakMap<Car, { x: number; y: number; heading: number; dist: number; lean: number; still: number }>();
  let last = performance.now();
  /** Draw every car (parked, driving, fading). Grid (x, y) -> world (x, z, -y). */
  function draw(cars: Iterable<Car>, clear?: (x: number, y: number) => number): void {
    const cp = camera.position, now = performance.now(), dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    tickRig();
    for (const b of batches) b.begin();
    for (const c of cars) {
      const lod = lodOf(Math.hypot(cp.x - c.x, cp.y - 0.15, cp.z + c.y), RINGS_C);
      const th = kinds[c.kind]!.travelHeight, up = clear && th > 0 ? clear(c.x, c.y) : 0; // (a hovering vehicle rises over a tube that spans its road)
      const heading = Math.atan2(c.dx, -c.dy);
      let s = state.get(c);
      if (!s) state.set(c, (s = { x: c.x, y: c.y, heading, dist: (c.id % 17) * 0.11, lean: 0, still: 1 }));
      const step = Math.hypot(c.x - s.x, c.y - s.y), turn = Math.atan2(Math.sin(heading - s.heading), Math.cos(heading - s.heading));
      if (step < 0.5) s.dist += step;
      if (dt > 0.001) {
        s.still = step > 0.0004 ? 0 : 1;
        const want = step > 0.0004 ? Math.max(-0.09, Math.min(0.09, (turn / dt) * 0.04)) : 0; // (the body rolls out of the bend)
        s.lean += (want - s.lean) * Math.min(1, dt * 6);
      }
      s.x = c.x; s.y = c.y; s.heading = heading;
      o.position.set(c.x, 0.02 + c.z + Math.max(th, up > 0 ? up + 0.08 - c.z : 0), -c.y); o.rotation.set(0, heading, s.lean, 'YXZ'); o.scale.setScalar(Math.max(0.001, c.sc)); o.updateMatrix();
      batches[lod === 2 ? 1 : 0]!.put(c.kind, lod, o.matrix, s.dist * 14, c.state === 'parked' ? 2 : s.still, palette[c.body % palette.length]!);
    }
    for (const b of batches) b.end();
  }
  const triangles = models.map((row) => row.map((m) => m.index!.count / 3));
  return { draw, setNight: (v: number) => { night.value = v; }, triangles, meshes: batches.map((b) => b.mesh) };
}
