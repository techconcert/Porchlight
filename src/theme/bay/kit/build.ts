import { FLOOR_HEIGHT, GARAGE_W, PARAPET_H, PARAPET_W, DECK_H, QUAD, SIDEWALK_M, SIDEWALK_W, SLAB_T, WATER_Y, ROAD_DEPTH, SEA_Y } from '../../../config';

const cw = (m: number) => m / QUAD;
import type { States } from '../../../modules/select';
import { C, Kit, mid, P, rnd, SLOT, Tris, type Template, type V3 } from '../../../modules/kit';
import { roofCorner, type CellMarks } from './roof';
import { shellOn } from './roof2';
import { isRiver, isRoad, liftAt, type BuildingOpts, type PierOpts } from '../../../modules/layout';
import { pipelineLayer, ventLayer, waterLayer } from './ground';
import { rules } from '../rules';
import { extras } from './extras';
import { FADE_BUILDING, FADE_GROUND, ROUND_R, roundCorner, roundQuadrant } from './round';
import { pierLayer } from './pier';
import { chimney, louvre, smokeHole, wallArm, type CornerPost, type Opening } from './walls';

/**
 * Procedural modules, authored in a unit cell: X, Y span the quad (canonical corners
 * 0..3 at (0,0) (1,0) (1,1) (0,1), counter-clockwise), Z is height in cell units.
 * The renderer deforms them bilinearly onto real quads, then lifts by height.
 *
 * Every quad is cut into 4 quadrants, one per corner. A corner's quadrant is the
 * corner's share of the dual cell. "Arms" are the 4 half-lines from the cell centre to
 * the edge midpoints; they separate neighbouring quadrants and carry the walls.
 */
export { SLOT };
export type { Template };

const UP: V3 = [0, 0, 1];

export type { Opening } from './walls';

/** Options of the ground template a world may ask for (the Bay passes none). */
export interface GroundLook { /** Wildwood: a land road is a narrow worn earth path feathered into the grass (`trailPatch`): no kerbs, strips or ruts. */ trail?: boolean; /** Rope bridge (Cloudrest): rope handrails on posts, a plank deck, no stone parapet or arch. */ rope?: boolean; /** Packed-earth lane: soft verge edge, wheel ruts, no paint. */ unpaved?: boolean; /** Walks are plank boardwalks (visible seams) with a round log edge (Frostfjord). */ boards?: boolean; /** An unpaved lane laid with stone flags: rows of slightly different slabs with dark joints instead of earth blotches and ruts (Lantern Valley). */ flags?: boolean; /** Wildwood (R13): river banks are plain trodden earth, not a stone kerb. */ earth?: boolean; /** Palm Oasis: rivers are a narrow channel with earth either side. */ narrow?: boolean; /** Red Dust (R12): a river cell is a dry trench of regolith with an insulated water pipe on low trestles along the river path (no water surface, no banks). */ pipeline?: boolean; /** Kelp Hollow (R13): a river cell is bare sand with a cracked vent seam (no water surface, no banks); the bubbles are the surround's. */ vent?: boolean }


/** Grid lines of a trail quadrant (quadrant units), denser where the edge fades. */
const TRAIL_G = [0, 0.3, 0.5, 0.7, 1];
/**
 * A worn earth path over one road quadrant (Wildwood): the path follows the road vertex and its arms (u towards the next corner, t towards the previous), its colour is the meadow-to-earth mix per vertex (SLOT.MEADOW, so it
 * feathers into the grass with no edge), its width wavers inside the quadrant (never on a border, where the neighbour must agree). Pebbles, leaf litter and grass tufts break up the edges.
 */
function trailPatch(T: Tris, pt: (u: number, t: number, z: number) => V3, armU: boolean, armT: boolean, seed: number): void {
  const dist = (u: number, t: number) => {
    const a = armU ? t : Math.hypot(u, t), b = armT ? u : Math.hypot(u, t), K = 0.34, h = Math.max(0, K - Math.abs(a - b)) / K;
    return armU && armT ? Math.min(a, b) - h * h * K * 0.25 : Math.min(a, b);
  };
  const G = TRAIL_G, n = G.length - 1;
  const f = G.map((u, i) => G.map((t, j) => {
    const inner = i > 0 && j > 0 && i < n && j < n, d = dist(u, t) + (inner ? (rnd(seed, i * 11 + j) - 0.5) * 0.2 : 0), x = Math.min(1, Math.max(0, (0.62 - d) / 0.36));
    return x * x * (3 - 2 * x) * (inner ? 0.8 + 0.2 * rnd(seed + 3, i * 7 + j) : 0.93);
  }));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const a = f[i]![j]!, b = f[i + 1]![j]!, c = f[i + 1]![j + 1]!, d = f[i]![j + 1]!;
    if (a + b + c + d < 0.01) continue; // (plain grass: the plinth below is already there)
    T.face([pt(G[i]!, G[j]!, 0.008), pt(G[i + 1]!, G[j]!, 0.008), pt(G[i + 1]!, G[j + 1]!, 0.008), pt(G[i]!, G[j + 1]!, 0.008)], SLOT.MEADOW, UP, [1 + a, 1 + b, 1 + c, 1 + d]);
  }
  const arms = [armU, armT].filter(Boolean).length;
  for (let k = 0; k < 1 + arms; k++) { // pebbles (mostly near the edge) and fallen leaves
    const along = 0.08 + 0.84 * rnd(seed, k * 100 + 31), off = 0.12 + 0.45 * rnd(seed, k * 100 + 32), onU = armU && (!armT || k % 2 === 0);
    const u = onU ? along : armT ? off : off * Math.cos(along * 1.57), t = onU ? off : armT ? along : off * Math.sin(along * 1.57), r = 0.016 + 0.022 * rnd(seed, k * 100 + 33), a0 = rnd(seed, k * 100 + 34) * 6.28;
    const at = (a: number, rr: number, z: number) => pt(u + Math.cos(a) * rr, t + Math.sin(a) * rr, z);
    if (k % 2) { const slot = [SLOT.STONE1, SLOT.STONE2, SLOT.STONE][k % 3]!; for (let q = 0; q < 4; q++) T.tri(at(a0 + q * 1.5708, r, 0.008), at(a0 + (q + 1) * 1.5708, r, 0.008), pt(u, t, 0.022), slot, UP, [0.85, 0.85, 1.1]); }
    else { const slot = [SLOT.PLANK, SLOT.TIMBER, SLOT.PLANK][k % 3]!; T.face([at(a0, r * 1.7, 0.012), at(a0 + 1.57, r * 0.7, 0.013), at(a0 + 3.14, r * 1.7, 0.012), at(a0 + 4.71, r * 0.7, 0.013)], slot, UP, [1.1, 1, 0.9, 1]); }
  }
  for (let k = 0; k < arms + (arms ? 0 : 1); k++) { // grass tufts leaning over the edge
    const along = 0.12 + 0.76 * rnd(seed, k * 100 + 41), off = 0.5 + 0.12 * rnd(seed, k * 100 + 42), onU = armU && (!armT || k % 2 === 0);
    const u = onU ? along : armT ? off : off * Math.cos(along * 1.57), t = onU ? off : armT ? along : off * Math.sin(along * 1.57);
    for (let q = 0; q < 3; q++) {
      const a = q * 2.09 + rnd(seed, k * 100 + q) * 0.9, l = 0.035 + 0.02 * rnd(seed, q * 100 + 43), w = 0.012, h = 0.05 + 0.045 * rnd(seed, (q + k) * 100 + 44), bu = u + Math.cos(a) * 0.012, bt = t + Math.sin(a) * 0.012;
      T.tri(pt(bu - Math.sin(a) * w, bt + Math.cos(a) * w, 0.004), pt(bu + Math.sin(a) * w, bt - Math.cos(a) * w, 0.004), pt(bu + Math.cos(a) * l, bt + Math.sin(a) * l, h), SLOT.LEAF, [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 1], [1.05, 1.05, 1.35]);
    }
  }
}

/** Building cell: walls where a full corner meets a lesser one, roofs over roof-level corners. */
export function buildingTemplate(c: States, variant: number, o: BuildingOpts = {}): Template {
  const T = new Tris();
  const doorArm = o.doorArm ?? -1, doorMask = o.doorMask ?? 0, garageArm = o.garageArm ?? -1, blind = o.blind ?? 0, chimneyK = o.chimney ?? -1, ground = o.ground ?? false, work = o.work ?? 0;
  const gable = o.gable ?? 0, terr = o.terr ?? 0, seed = o.seed ?? 0, lod = o.lod ?? false;
  const look = o.look ?? {};
  const shop = (k: number) => ((work >> k) & 1) === 1;
  const base = (i: number): Opening => (doorArm === i || (doorMask >> i) & 1 ? 'door' : garageArm === i ? 'garage' : (blind >> i) & 1 ? 'blind' : 'window');
  // Viking boathouse: a ground-floor wall that faces a river (the corner across it is river) opens in a wide boat door
  const mudBlind = (i: number) => !!extras().mud && !(ground && work) && base(i) === 'window' && rnd(seed * 31 + i * 7, 91) < 0.1 && [0, 1, 2, 3].some((j) => j !== i && base(j) !== 'blind'); // (#187: never blank the last open wall of a cell)
  const wildBlind = (i: number) => !!extras().wild && base(i) !== 'door'; // (a den has a mouth and no windows or garages)
  const kind = (i: number): Opening => (wildBlind(i) ? 'blind' : mudBlind(i) ? 'blind' : extras().viking && o.ground && base(i) === 'window' && (((o.wet ?? 0) >> (c[i] === 2 ? (i + 1) % 4 : i)) & 1) === 1 ? 'garage' : base(i));
  // ...and so does one wall of a house on stilts over the sea (one per cell, never the door wall)
  const kind2 = (i: number): Opening => (extras().viking && o.over && base(i) === 'window' && i === ((seed + 1) & 3) ? 'garage' : kind(i));
  const isWall = (i: number) => { const a = c[i]!, b = c[(i + 1) % 4]!; return (a === 2 && b < 2) || (b === 2 && a < 2); };
  const K = new Kit(T);
  K.mid = !!o.mid;
  const rq = roundQuadrant(c);
  const allWalls = [0, 1, 2, 3].every(isWall);
  const viking = !!extras().viking;
  const skirted = viking || !!extras().eastern; // worlds that roof each storey of a stack in a pent skirt
  for (let i = 0; i < 4; i++) {
    if (!isWall(i)) continue;
    const a = c[i]!, owner = a === 2 ? i : (i + 1) % 4, other = a === 2 ? (i + 1) % 4 : i;
    // Centre end: a half post on a straight run, the one corner post where two walls turn.
    const next = isWall((i + 1) % 4), opp = isWall((i + 2) % 4);
    // One post per junction: a corner post where two walls turn; on a straight run the lower-numbered of the two arms owns it.
    const prev = isWall((i + 3) % 4);
    const post: CornerPost = allWalls ? (i === 0 ? 'full' : 'none') : next ? 'full' : opp && i < 2 ? 'full' : 'none';
    // Look options (a world's own wall styles; the Bay passes none): a jetty runs on past a convex turn, masonry per owner corner, one timber framing pattern per building.
    const sameTurn = (j: number) => isWall(j) && (c[j] === 2 ? j : (j + 1) % 4) === owner;
    const jet = look.jet && kind(i) !== 'blind' && !((look.stone ?? 0) >> owner & 1) ? look.jet : 0, convex = jet > 0 && (sameTurn((i + 1) % 4) || sameTurn((i + 3) % 4));
    // Kit v2: the mitre of this arm's offset courses at the cell centre (a turn with its pair on the same owner is convex).
    const shell = shellOn() ? { turn: (isWall((i + 1) % 4) && sameTurn((i + 1) % 4)) || (isWall((i + 3) % 4) && sameTurn((i + 3) % 4)) ? (next || prev ? -1 : 0) : next || prev ? 1 : 0 } : undefined;
    wallArm(K, { balcony: !!o.shrink && o.shrink[1] < 1, turn2: next || prev, shell, arm: i, owner, other, variant, kind: kind2(i), ground, shop: shop(owner), lod, seed, post, flush: next || prev || opp, band: (((o.bands ?? 0) >> owner) & 1) === 1, porch: !!o.porch, wet: (((o.wet ?? 0) >> other) & 1) === 1, cols: (((o.towerWalls ?? 0) >> owner) & 1) === 1 ? rules.towerWindowCols : 0, stair: !!o.stair, found: o.found ?? 0, lift: o.lifts?.[i] ?? 0, jet, ext: convex ? jet : 0, turn: convex && sameTurn((i + 1) % 4) && post === 'full', stone: look.stone ? ((look.stone >> owner) & 1) === 1 : false, frame: look.frame ?? 0, rustic: look.rustic, bend: extras().hull || extras().hab ? (next ? (sameTurn((i + 1) % 4) ? -1 : 1) : prev ? (sameTurn((i + 3) % 4) ? -1 : 1) : 0) : 0, tier: skirted && ((o.upper ?? 0) >> owner & 1) === 1, skirtTaper: skirted && ((o.upper ?? 0) >> owner & 1) === 1 && !sameTurn((i + 1) % 4) && !sameTurn((i + 3) % 4) && (next || prev || (opp && !sameTurn((i + 2) % 4))), skirtExt: skirted && ((o.upper ?? 0) >> owner & 1) === 1 && post === 'full' && (sameTurn((i + 1) % 4) || sameTurn((i + 3) % 4)) ? 0.3 : 0 });
  }
  const chimMode = o.chimMode ?? 0;
  const chimneyAt = (k: number) => k === chimneyK && c[k] === 1 && !((terr >> k) & 1) && (chimMode > 0 || c[(k + 1) % 4] === 0 || c[(k + 3) % 4] === 0);
  // One cell, one say: a cell with a chimney has no dormer, and a cell holds at most one dormer, so footprints never overlap.
  const cell: CellMarks = { chimney: [0, 1, 2, 3].some(chimneyAt), dormers: [], chimneys: [] };
  for (let k = 0; k < 4; k++) {
    if (c[k] !== 1) continue;
    const eaveS = c[(k + 1) % 4] === 0 && !((gable >> k) & 1), arm = eaveS ? k : (k + 3) % 4;
    const hasChimney = chimneyAt(k);
    const r = roofCorner(K, c, k, { lod, seed, gable, blind, chimney: hasChimney, terr, rise: o.rise, valley: o.valley, shoulder: o.shoulder, tower: o.tower, finial: o.finial === k, chimMode, chimSide: o.chimSide, shingle: o.shingle, cell, prof: o.prof, bell: o.bell, half: o.half, wide: o.wide, cupola: o.cupola === k, dormerP: o.dormerP, gw: o.gw, crenel: look.crenel, shell: shellOn() }, ((blind >> arm) & 1) === 1);
    if (hasChimney) {
      const [x, y] = r.xy(r.chimAt[0], r.chimAt[1]), hz = r.hf(r.chimAt[0], r.chimAt[1]) * FLOOR_HEIGHT;
      cell.chimneys.push({ x, y, r: 0.1 });
      if (viking) smokeHole(K, x, y, hz, lod);
      else if (look.rustic) louvre(K, x, y, hz, lod);
      else if (extras().eastern) louvre(K, x, y, hz, lod); // a small timber smoke hood on the ridge, no chimney box
      else chimney(K, x, y, hz - 0.14, hz + (chimMode === 1 ? 0.62 : 0.36), lod, k);
    }
  }
  if (rq >= 0 && !extras().eastern && !extras().alpine && !(lod && shellOn())) {
    const met = !!extras().hab && !extras().hull; // Red Dust: a capsule plan at every distance (the far copy gets a true arc, the mid copy a fine one)
    roundCorner(T, rq, ROUND_R, lod ? (met ? 0 : 1e9) : o.mid ? (met ? 0.22 : 0.4) : 0.2, FADE_BUILDING, lod && met);
  }
  const t = T.done();
  t.marks = { dormers: cell.dormers, chimneys: cell.chimneys };
  return t;
}


/**
 * parapet section, swept along a row of stations: u across the wall (0 inner face, 1 outer face, in wall widths), h as a fraction of the parapet height.
 * Rounded coping: a lip on both sides, a shoulder and a crest, in a lighter stone.
 */
const COPING: [number, number][] = [[0, 0], [0, 0.66], [-0.22, 0.66], [-0.22, 0.82], [0.1, 0.98], [0.5, 1], [0.9, 0.98], [1.22, 0.82], [1.22, 0.66], [1, 0.66], [1, 0]];
/** `at(i, u, h)` gives the point of station i; `dir(i)` the horizontal outward direction (towards u = 1); widthM the wall width in metres (for the normals). */
function parapetSweep(T: Tris, n: number, at: (i: number, u: number, h: number) => V3, dir: (i: number) => V3, widthM: number, ends = false): void {
  for (let i = 0; i < n; i++) {
    const d = dir(i);
    for (let j = 0; j + 1 < COPING.length; j++) {
      const [u0, h0] = COPING[j]!, [u1, h1] = COPING[j + 1]!;
      if (u0 === u1 && h0 === h1) continue;
      const nu = -(h1 - h0) * PARAPET_H, nz = (u1 - u0) * widthM, l = Math.hypot(nu, nz) || 1;
      const dr: V3 = [(d[0] * nu) / l, (d[1] * nu) / l, nz / l];
      const sh = dr[2] > 0.6 ? 1.22 : dr[2] < -0.3 ? 0.6 : nu > 0 ? 0.98 : 0.86;
      const lowA = h0 < 0.7 && h1 < 0.7 ? 0.9 : 1;
      T.face([at(i, u0, h0), at(i + 1, u0, h0), at(i + 1, u1, h1), at(i, u1, h1)], SLOT.STONE, dr, [sh * lowA, sh * lowA, sh, sh]);
    }
  }
  if (!ends) return;
  for (const [i, sgn] of [[0, -1], [n, 1]] as const) {
    const d = dir(i === 0 ? 0 : n - 1);
    const ring = COPING.map(([u, h]) => at(i, u, h));
    const ctr: V3 = [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length, ring.reduce((a, p) => a + p[2], 0) / ring.length];
    const along: V3 = [-d[1] * sgn, d[0] * sgn, 0];
    for (let j = 0; j < ring.length; j++) T.tri(ctr, ring[j]!, ring[(j + 1) % ring.length]!, SLOT.STONE, along, [0.9, 0.9, 0.9]);
  }
}

/**
 * voussoir: one arch stone on the fascia, a bevelled block that stands proud of the wall. `base(t, z)` is a point on the fascia plane, `front(t, z)` the same
 * point proud of it, t the arch parameter, lo and hi the stone's lower (intrados) and upper heights at both ends.
 */
function voussoir(T: Tris, base: (t: number, z: number) => V3, front: (t: number, z: number) => V3, t0: number, t1: number, lo0: number, lo1: number, hi0: number, hi1: number, sh: number, out: V3, along: V3): void {
  const g = (t1 - t0) * 0.07, zi = Math.max(0.006, (hi0 - lo0) * 0.09), gb = g * 0.45;
  const f = [front(t0 + g, lo0 + zi), front(t1 - g, lo1 + zi), front(t1 - g, hi1 - zi), front(t0 + g, hi0 - zi)];
  const b = [base(t0 + gb, lo0), base(t1 - gb, lo1), base(t1 - gb, hi1), base(t0 + gb, hi0)];
  T.face(f, SLOT.STONE, out, [sh, sh, sh * 1.05, sh * 1.05]);
  const side = (i: number, dir: V3, k: number) => { const j = (i + 1) % 4; T.face([b[i]!, b[j]!, f[j]!, f[i]!], SLOT.STONE, dir, [sh * k, sh * k, sh * k * 1.1, sh * k * 1.1]); };
  side(0, [out[0] * 0.3, out[1] * 0.3, -1], 0.55); // intrados edge (faces down)
  side(1, [along[0], along[1], 0], 0.7);
  side(2, [out[0] * 0.3, out[1] * 0.3, 1], 1.1); // extrados edge (faces up)
  side(3, [-along[0], -along[1], 0], 0.62);
}

const ARC_N = 12; // segments in a rounded curb quarter circle
/** Radius of the paved roundel in the turning head at a road end on the coast, and the width of the painted ring at its edge (quadrant units). */
const HEAD_R = 0.5, HEAD_LINE = 0.045;
/** bridge pier: half width of the stone pier between two arches, as a fraction of the half edge (0.095 m). */
const PIER = 0.1;
/** bridge arches: voussoir ring width (metres), its offset proud of the fascia (cell units), and segments of a corner arch. */
const RING_W = 0.12, RING_OUT = 0.008, CORNER_N = 12;
/** Inner corner of a concave bend (the curb turning round a corner of empty ground), as a multiple of the strip width: the whole corner square, a full quarter circle. */
const CONCAVE_R = 1;
/** Kerb bevel: width as a share of the strip width, and height (metres). */
const BEVEL_W0 = 0.12, BEVEL_H0 = 0.016;
const ROAD_Z = 0.02, SIDEWALK_Z = 0.07, CURB_Z = 0.06, STRIP_W = SIDEWALK_W;
/**
 * Causeway embankment (v3 #37), the river bank's look: a rounded coping (bullnose) at the sidewalk edge, a stone wall down to a ledge just above the water, a step out, and a darker wet wall to the foot.
 * The foot is one fixed depth under the deepest seabed a causeway may stand on, so the template never depends on the depth and every foot is inside the opaque seabed (a test checks it).
 * Offsets are in half-edge units outward from the dual-cell boundary, heights in metres.
 */
export const CAUSEWAY_FOOT = SEA_Y - ROAD_DEPTH - 0.35;
const unit2 = (v: readonly number[]): V3 => { const l = Math.hypot(v[0]!, v[1]!) || 1; return [v[0]! / l, v[1]! / l, 0]; };
/** Seam tilt weight along a wall of fraction f: 1 at a wall end that sits on an edge midpoint, falling to 0 over `w` (one-sided: only the start f = 0 is a seam). */
const seamK = (f: number, w: number, oneSided = false) => Math.max(0, 1 - (oneSided ? f : Math.min(f, 1 - f)) / w);
const BANK_ROUND_O = 0.05, BANK_ROUND_Z = 0.045, BANK_ROUND_N = 4, BANK_BATTER = 0.16, BANK_SM = 4;
/** The wall below the bullnose: (height, shade) rows, lighter above the water, darker and wet below it. */
const BANK_WALL_ROWS: [number, number][] = [[-0.03, 1.0], [-0.09, 0.9], [SEA_Y, 0.8], [-0.3, 0.6], [CAUSEWAY_FOOT, 0.45]];
/** Outward offset of the wall at height z (it leans out towards the foot, like a battered revetment; the lean also keeps the wall off the grazing angle to the sun, where the shadow map would stripe it). */
const bankO = (z: number) => BANK_ROUND_O + BANK_BATTER * ((0.025 - z) / (0.025 - CAUSEWAY_FOOT)) ** 0.75;
/** The foam ribbon along the waterline of the wall: width outward (half-edge units) and station spacing. */
const FOAM_W = 0.2, FOAM_STEP = 0.25;
/** Radius (half-edge units) of the fillet that rounds the inner corner of a causeway bend. */
const FILLET_SEA = 0.5;
/** The dropped-curb apron spans the garage door's width (c = 1 - 2s along the wall) plus a little. */
const APRON: [number, number] = [1 - 2 * (0.25 + cw(GARAGE_W) / 2) - 0.03, 1 - 2 * (0.25 - cw(GARAGE_W) / 2) + 0.03];

/**
 * Ground slot: road surface over road corners, with sidewalk (beside houses) or curb (beside
 * empty) strips of one constant width. Where both neighbours of a road corner are not road
 * (a bend or end), the edge is cut on the diagonal so it reads as one smooth line.
 * `lines` bit i marks canonical edge i (corner i to i+1) as carrying a dashed centre line.
 * `apron` bit i: a garage door on arm i, so the sidewalk strip beside it dips to the asphalt (a dropped curb).
 */
export function groundTemplate(states: States, lines = 0, apron = 0, pier?: PierOpts, head = 0, fall = 0, look?: GroundLook): Template {
  const T = new Tris();
  // An unpaved lane (Hearthmoor): the edge of the verge is a soft slope instead of a kerb, no paint on the turning head, wheel ruts instead of the dashed line.
  const unpaved = !!look?.unpaved, BEVEL_W = unpaved ? 0.7 : BEVEL_W0, BEVEL_H = unpaved ? 0.04 : BEVEL_H0;
  // Boardwalk (Frostfjord): a walk strip beside a house is planks with dark seams and a round log edge on the lane side; the strip beside open ground stays a soft bank.
  const boards = !!look?.boards, logW = 0.2, logH = 0.034, PLANKS = 9;
  const foam: { x: number; y: number; ox: number; oy: number }[][] = [];
  // A stilt house in the shallows (state 6) is a house to the paving beside it: same sidewalk, same rounded outline. Its own foundation is the building layer's (stilts.ts).
  const s = states.map((x) => (x === 6 ? 1 : x)) as unknown as States;
  const w = STRIP_W / 0.5;
  // One non-road corner among three road corners (a house or a green block at a street corner): the paving round it follows the same rounded outline as the wall (round.ts): its kerb
  // corner is laid square here and the map turns it into the concentric arc, the sidewalk fills the pocket the rounded wall leaves.
  const free = ([0, 1, 2, 3] as const).filter((k) => !isRoad(s[k]!) && s[k]! < 2);
  const rounded = free.length === 1 && [0, 1, 2, 3].every((k) => k === free[0] || isRoad(s[k]!) || (s[free[0]!] === 1 && isRiver(s[k]!))); // (a house corner in water: the bank wraps its walls)
  if (look?.pipeline) pipelineLayer(T, s); else if (look?.vent) ventLayer(T, s); else waterLayer(T, s, fall, !!look?.narrow, !!look?.earth);
  for (let k = 0; k < 4; k++) {
    if (!isRoad(s[k]!)) continue;
    const bridge = s[k] === 4, cause = s[k] === 8, logBridge = !!look?.earth && !look?.rope, deckPlank = bridge && (!!look?.rope || logBridge), ROADSLOT = deckPlank ? SLOT.PLANK : SLOT.ROAD; // (a rope bridge is laid with planks end to end)
    const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4);
    const xy = (u: number, t: number) => [A[0] + u * (Ma[0] - A[0]) + t * (Mb[0] - A[0]), A[1] + u * (Ma[1] - A[1]) + t * (Mb[1] - A[1])] as const;
    // Heights above ground are lifted by the road's bilinear rise (bridge ramps); z = 0 stays on the ground (curb feet).
    const pt = (u: number, t: number, z: number): V3 => { const [x, y] = xy(u, t); return [x, y, z > 0 ? z + lift(u, t) : z]; };
    const lift = (u: number, t: number) => { const [x, y] = xy(u, t); return liftAt(s, x, y); };
    const raw = (u: number, t: number, z: number): V3 => { const [x, y] = xy(u, t); return [x, y, z]; };
    const dS: V3 = [Math.sign(Ma[0] - A[0]), Math.sign(Ma[1] - A[1]), 0], dT: V3 = [Math.sign(Mb[0] - A[0]), Math.sign(Mb[1] - A[1]), 0];
    const neg = (v: V3): V3 => [-v[0], -v[1], -v[2]];

    // Turning head (v3 #38): the end of a road at the coast has a paved roundel (a quarter of it in each quadrant of the end vertex), flush with the road, with a painted ring at its edge.
    if (((head >> k) & 1) && !bridge && !cause && !look?.trail) {
      const ang = (i: number) => (Math.PI / 2) * (i / ARC_N), ring = (r: number, i: number, z: number) => pt(r * Math.cos(ang(i)), r * Math.sin(ang(i)), z);
      for (let i = 0; i < ARC_N; i++) {
        T.tri(pt(0, 0, ROAD_Z + 0.004), ring(HEAD_R, i, ROAD_Z + 0.004), ring(HEAD_R, i + 1, ROAD_Z + 0.004), unpaved ? SLOT.STONE : SLOT.SIDEWALK, UP, unpaved ? [0.9, 0.9, 0.9] : undefined);
        if (!unpaved) T.face([ring(HEAD_R, i, ROAD_Z + 0.008), ring(HEAD_R, i + 1, ROAD_Z + 0.008), ring(HEAD_R + HEAD_LINE, i + 1, ROAD_Z + 0.008), ring(HEAD_R + HEAD_LINE, i, ROAD_Z + 0.008)], SLOT.LINE, UP);
      }
    }
    // Earthy noise on an unpaved lane: a few soft blotches (darker or paler earth fading to the lane colour at their rim) near the road vertex.
    if (look?.trail) { /* (the trail draws its own surface below) */ } else if (look?.flags && unpaved && !bridge && !cause) {
      // Stone flags: a 3 x 3 field of slabs near the road vertex, each a little different in tone and size, with the mortar tone of the lane showing between them.
      const G = 3, W = 0.15, g = 0.016;
      for (let a = 0; a < G; a++) for (let c = 0; c < G; c++) {
        const u0 = 0.035 + a * W + (rnd(k * 7 + a, c * 3 + 1) - 0.5) * 0.012, t0 = 0.035 + c * W + (rnd(k * 5 + c, a * 3 + 2) - 0.5) * 0.012, u1 = u0 + W - g, t1 = t0 + W - g;
        const tn = 0.9 + 0.2 * rnd(k * 13 + a * 3 + c, s[0]! + s[2]! * 3), z = ROAD_Z + 0.003;
        T.face([pt(u0, t0, z), pt(u1, t0, z), pt(u1, t1, z), pt(u0, t1, z)], SLOT.ROAD, UP, [tn, tn, tn * 0.97, tn * 0.97]);
      }
    } else if (unpaved && !bridge && !cause) {
      const tone = [0.88, 1.07, 0.92, 1.05];
      for (let j = 0; j < 3; j++) {
        const cu = 0.1 + 0.3 * rnd(k * 31 + s.join('').length + (s[0]! * 7 + s[1]! * 13 + s[2]! * 17 + s[3]! * 19), j * 3), ct = 0.1 + 0.3 * rnd(k + 5, j * 3 + 1 + s[0]! * 3), r = 0.1 + 0.07 * rnd(k, j * 3 + 2 + s[1]! * 5), n = 7, c0 = tone[(j + k) % 4]!;
        for (let q = 0; q < n; q++) {
          const a0 = (q / n) * 2 * Math.PI, a1 = ((q + 1) / n) * 2 * Math.PI;
          T.tri(pt(cu, ct, ROAD_Z + 0.002), pt(cu + r * Math.cos(a0), ct + r * Math.sin(a0), ROAD_Z + 0.002), pt(cu + r * Math.cos(a1), ct + r * Math.sin(a1), ROAD_Z + 0.002), SLOT.ROAD, UP, [c0, 1, 1]);
        }
      }
    }
    const nA = s[(k + 1) % 4]!, nB = s[(k + 3) % 4]!, nD = s[(k + 2) % 4]!;
    if (look?.trail && !bridge && !cause) { trailPatch(T, (u, t, z) => pt(u, t, z), isRoad(nA), isRoad(nB), s.reduce((h, x) => h * 9 + x, 0) * 4 + k); continue; }
    const sw1 = (n: number) => n === 1 || n === 7; // (a pier beside a road: its sidewalk is the one beside a house, flush with the deck)
    // A strip on a causeway edge is a sidewalk whatever lies beside it, and so is the strip of a land road on an edge that leads to a causeway: the paving is flush where they meet.
    // The strip beside nA runs along the road edge toward corner k + 3, the strip beside nB along the edge toward corner k + 1.
    const edgeA = cause || s[(k + 3) % 4] === 8, edgeB = cause || s[(k + 1) % 4] === 8;
    const strip = (n: number, c = false) => ({ z: sw1(n) || bridge || c ? SIDEWALK_Z : CURB_Z, slot: deckPlank ? SLOT.PLANK : sw1(n) || bridge || c ? SLOT.SIDEWALK : SLOT.CURB });
    const a = !isRoad(nA) ? strip(nA, edgeA) : null, b = !isRoad(nB) ? strip(nB, edgeB) : null;
    // Land curb beside empty ground or water drops to the ground; a bridge has its own parapet and fascia instead.
    const drops = (n: number) => !bridge && (n === 0 || n === 3 || n === 5 || n === 7);
    // Beside the sea or a pier, the edge of a causeway's paving drops into the water as a stone embankment instead.
    const bank = (n: number, c: boolean) => c && (n === 5 || n === 7);
    /**
     * Stone embankment along a wall line: `edge(f, o, z)` is the point at fraction f along it, o half-edge units outward, z metres; `n` segments; `top(f)` the paving height; `hdir(f)` the unit horizontal outward
     * direction in the cell frame; `seam(f)` how much of the wall's horizontal normal is tilted onto the grid edge it crosses (1 where the wall ends at an edge midpoint, 0 inside the cell: the renderer
     * turns the normal onto that world direction, which both cells that share the seam agree on, so the wall shades as one surface across cell borders). `len` is the wall's length in half-edge units.
     * Profile: one smooth curve, a bullnose rolling into a slightly battered wall down to the foot, with a smooth normal at every row.
     * Also lays the foam ribbon (a polyline of inner and outer points on the waterline).
     */
    const embank = (edge: (f: number, o: number, z: number) => V3, n: number, top: (f: number) => number, hdir: (f: number) => V3, seam: (f: number) => number, len: number, capStart = false, capEnd = false) => {
      const rows: { o: number; z: (f: number) => number; sh: number }[] = [];
      for (let j = 0; j <= BANK_ROUND_N; j++) { const t = (Math.PI / 2) * (j / BANK_ROUND_N); rows.push({ o: BANK_ROUND_O * Math.sin(t), z: (f) => top(f) - BANK_ROUND_Z * (1 - Math.cos(t)), sh: 1.25 - 0.25 * (j / BANK_ROUND_N) }); }
      for (const [z, sh] of BANK_WALL_ROWS) rows.push({ o: bankO(z), z: () => z, sh });
      // Row normals (profile plane): from the neighbouring rows' tangents, in metres.
      const nz0 = (f: number, r: number) => { const q = (k: number) => rows[Math.min(rows.length - 1, Math.max(0, k))]!; const a = q(r - 1), b = q(r + 1), dz = b.z(f) - a.z(f), dO = (b.o - a.o) * QUAD * 0.5, l = Math.hypot(dO, dz) || 1; return [-dz / l, dO / l] as const; }; // (horizontal, vertical)
      const vert = (f: number, r: number): { nrm: V3; fade: number[] } => {
        const [nh0, nv] = nz0(f, r), nh = Math.max(nh0, 0.03), h = hdir(f), k = seam(f); // (never exactly vertical: the renderer needs a horizontal part to tilt)
        return { nrm: [h[0] * nh * BANK_SM, h[1] * nh * BANK_SM, nv * BANK_SM], fade: [-k, 0, h[0], h[1]] };
      };
      for (let i = 0; i < n; i++) {
        const f0 = i / n, f1 = (i + 1) / n;
        for (let r = 0; r + 1 < rows.length; r++) {
          const R0 = rows[r]!, R1 = rows[r + 1]!, z00 = R0.z(f0), z01 = R0.z(f1), z10 = R1.z(f0), z11 = R1.z(f1);
          const dz = z10 - z00, dO = (R1.o - R0.o) * QUAD * 0.5, l = Math.hypot(dO, dz) || 1, nh = -dz / l, h = hdir((f0 + f1) / 2);
          const v = [vert(f0, r), vert(f1, r), vert(f1, r + 1), vert(f0, r + 1)];
          T.face([edge(f0, R0.o, z00), edge(f1, R0.o, z01), edge(f1, R1.o, z11), edge(f0, R1.o, z10)], SLOT.STONE, [h[0] * nh, h[1] * nh, dO / l], [R0.sh, R0.sh, R1.sh, R1.sh], v.map((x) => x.nrm), v.map((x) => x.fade));
        }
      }
      // End caps close the profile at both ends (only where the wall truly ends (a land road's strip on a causeway edge, a wall that stops at a cell centre with nothing to continue it); never at a seam with a neighbouring causeway cell.
      const outline = (f: number): V3[] => [edge(f, 0, top(f)), ...rows.map((r) => edge(f, r.o, r.z(f))), edge(f, 0, CAUSEWAY_FOOT)];
      for (const [f, e] of [[0, 0.002], [1, -0.002]] as const) {
        if (f === 0 ? !capStart : !capEnd) continue; // (no cap where the wall continues into a neighbouring cell or piece: nothing can show through a seam)
        const ring = outline(f), kp = edge(f, 0, -0.05), a = edge(f, 0, 0), b = edge(f + e, 0, 0), dir: V3 = [a[0] - b[0], a[1] - b[1], 0];
        for (let i = 0; i < ring.length; i++) T.tri(kp, ring[i]!, ring[(i + 1) % ring.length]!, SLOT.STONE, dir, [0.9, 0.9, 0.9]);
      }
      const m = Math.max(1, Math.round(len / FOAM_STEP)), line: { x: number; y: number; ox: number; oy: number }[] = [];
      for (let j = 0; j <= m; j++) { const p = edge(j / m, bankO(SEA_Y) + 0.02, SEA_Y), q = edge(j / m, bankO(SEA_Y) + 0.02 + FOAM_W, SEA_Y); line.push({ x: p[0], y: p[1], ox: q[0], oy: q[1] }); }
      foam.push(line);
    };
    if (bridge) {
      // Deck underside: flat slab bottom under the whole quadrant.
      const zb = ROAD_Z - SLAB_T, lo = (u: number, t: number): V3 => { const [x, y] = xy(u, t); return [x, y, zb + lift(u, t)]; };
      T.face([lo(0, 0), lo(1, 0), lo(1, 1), lo(0, 1)], look?.rope || logBridge ? SLOT.TIMBER : SLOT.STONE, [0, 0, -1], [0.6, 0.6, 0.6, 0.6]);
    }
    if (a && b) {
      // Outer side of a bend (or a dead end): the curb and sidewalk follow a quarter circle round the road vertex,
      // radius = half an edge (tangent to the straight curbs of the neighbouring quads at both edge midpoints).
      const sw = sw1(nA) || sw1(nB) || bridge || cause, z = sw ? SIDEWALK_Z : CURB_Z, slot = deckPlank ? SLOT.PLANK : sw ? SLOT.SIDEWALK : SLOT.CURB;
      const rin = 1 - w, arc = (i: number, r: number, zz: number) => { const th = (Math.PI / 2) * (i / ARC_N); return pt(r * Math.cos(th), r * Math.sin(th), zz); };
      const radial = (i: number): V3 => { const th = (Math.PI / 2) * ((i + 0.5) / ARC_N); return [dS[0] * Math.cos(th) + dT[0] * Math.sin(th), dS[1] * Math.cos(th) + dT[1] * Math.sin(th), 0]; };
      // The strip beside each straight neighbour keeps its own height (sidewalk beside a house, curb beside empty ground or water), so the arc tapers from one to the other:
      // both edge midpoints then match the straight cells next door exactly (tested in ground.test.ts).
      const zA = strip(nA, edgeA).z, zB = strip(nB, edgeB).z, zt = (i: number) => (bridge ? z : zA + (zB - zA) * (i / ARC_N));
      const pw = w * (PARAPET_W / SIDEWALK_M), rp = 1 - pw;
      for (let i = 0; i < ARC_N; i++) {
        const z0 = zt(i), z1 = zt(i + 1);
        T.tri(pt(0, 0, ROAD_Z), arc(i, 1, ROAD_Z), arc(i + 1, 1, ROAD_Z), ROADSLOT, UP);
        // The road-side edge of the strip is bevelled (a 45 degree chamfer, BEVEL high) so the kerb has no sharp top edge.
        const plank = boards && slot === SLOT.SIDEWALK, bw = plank ? logW : BEVEL_W, bh = plank ? logH : BEVEL_H, cs = plank ? SLOT.TIMBER : slot, rb = rin + bw * w;
        if (plank) { const sh = 0.9 + 0.2 * rnd(i, k * 5 + 7); T.face([arc(i, 1, z0), arc(i + 1, 1, z1), arc(i + 1, rb, z1), arc(i, rb, z0)], slot, UP, [sh, sh, sh, sh]); }
        else T.face([arc(i, 1, z0), arc(i + 1, 1, z1), arc(i + 1, rb, z1), arc(i, rb, z0)], slot, UP);
        T.face([arc(i, rb, z0), arc(i + 1, rb, z1), arc(i + 1, rin, z1 - bh), arc(i, rin, z0 - bh)], cs, [-radial(i)[0], -radial(i)[1], 1], plank ? [1.15, 1.15, 0.9, 0.9] : undefined);
        T.face([arc(i, rin, ROAD_Z), arc(i + 1, rin, ROAD_Z), arc(i + 1, rin, z1 - bh), arc(i, rin, z0 - bh)], cs, neg(radial(i)));
        if (!(bank(nA, edgeA) || bank(nB, edgeB)) && (drops(nA) || drops(nB))) T.face([arc(i, 1, 0), arc(i + 1, 1, 0), arc(i + 1, 1, z1), arc(i, 1, z0)], SLOT.CURB, radial(i));
      }
      if (bank(nA, edgeA) || bank(nB, edgeB)) embank((f, o, zz) => raw((1 + o) * Math.cos((Math.PI / 2) * f), (1 + o) * Math.sin((Math.PI / 2) * f), zz), ARC_N, (f) => zA + (zB - zA) * f, (f) => unit2([dS[0] * Math.cos((Math.PI / 2) * f) + dT[0] * Math.sin((Math.PI / 2) * f), dS[1] * Math.cos((Math.PI / 2) * f) + dT[1] * Math.sin((Math.PI / 2) * f)]), (f) => seamK(f, 0.3), Math.PI / 2, !cause, !cause);
      if (bridge && logBridge) { // Wildwood fallen-log bridge: no parapet or arch, a log along the outer edge of the bend and the deck's side in timber
        const zb = ROAD_Z - SLAB_T, RK = new Kit(T);
        for (let i = 0; i < ARC_N; i++) T.face([arc(i, 1, zt(i)), arc(i + 1, 1, zt(i + 1)), arc(i + 1, 1, zb), arc(i, 1, zb)], SLOT.TIMBER, radial(i), [1, 1, 0.7, 0.7]);
        for (let i = 0; i < ARC_N; i += 2) { const a0 = arc(i, 0.93, zt(i) + 0.03), a1 = arc(Math.min(ARC_N, i + 2), 0.93, zt(Math.min(ARC_N, i + 2)) + 0.03); RK.beam(a0, a1, [0, 0, 1], 0.05, 0.05, SLOT.TIMBER, 0.9 + 0.1 * (i % 4), 0.02); }
      }
      if (bridge && !look?.rope && !logBridge) parapetSweep(T, ARC_N, (i, u, h) => arc(i, rp + u * pw, zt(i) + h * PARAPET_H), (i) => radial(Math.min(i, ARC_N - 1)), pw * QUAD);
      if (bridge && !look?.rope && !logBridge) {
        // Arch under a bend or a dead end: one arch over the whole quarter circle (springing at the water at both ends, where the straight arches of the
        // neighbouring cells end too), a voussoir ring on the outer face and a conical soffit up to the vertex.
        const zs = WATER_Y - 0.03, jp = (PIER / (Math.PI / 2)) * CORNER_N; // the pier at each end, in segments
        const at = (j: number, r: number) => { const th = (Math.PI / 2) * (j / CORNER_N); return [r * Math.cos(th), r * Math.sin(th)] as const; };
        const crownAt = (j: number) => { const [u, t] = at(j, 1); return lift(u, t) + ROAD_Z - SLAB_T - 0.01; };
        const low = (j: number) => { if (j <= jp || j >= CORNER_N - jp) return zs; const x = (j - CORNER_N / 2) / (CORNER_N / 2 - jp); return zs + (crownAt(j) - zs) * Math.sqrt(Math.max(0, 1 - x * x)); };
        const P3 = (j: number, r: number, zz: number): V3 => { const [u, t] = at(j, r); return raw(u, t, zz); };
        const rad = (j: number): V3 => { const th = (Math.PI / 2) * (j / CORNER_N); return [dS[0] * Math.cos(th) + dT[0] * Math.sin(th), dS[1] * Math.cos(th) + dT[1] * Math.sin(th), 0]; };
        const along = (j: number): V3 => { const th = (Math.PI / 2) * (j / CORNER_N); return [-dS[0] * Math.sin(th) + dT[0] * Math.cos(th), -dS[1] * Math.sin(th) + dT[1] * Math.cos(th), 0]; };
        const NA = CORNER_N - 2, js = [0, jp, ...Array.from({ length: NA }, (_, i) => jp + ((i + 1) * (CORNER_N - 2 * jp)) / NA), CORNER_N];
        for (let q = 0; q + 1 < js.length; q++) {
          const ja = js[q]!, jb = js[q + 1]!, pier = q === 0 || q === js.length - 2, jm = (ja + jb) / 2;
          T.face([P3(ja, 1, low(ja)), P3(jb, 1, low(jb)), pt(...at(jb, 1), z), pt(...at(ja, 1), z)], SLOT.STONE, rad(jm), [0.7, 0.7, 1, 1]);
          if (pier) continue;
          const sh = 0.7 + 0.75 * rnd(q, 91), k = q === 1 || q === js.length - 3 ? 1.4 : 1;
          voussoir(T, (t, zz) => P3(t, 1, zz), (t, zz) => P3(t, 1 + RING_OUT, zz), ja, jb, low(ja), low(jb), Math.min(low(ja) + RING_W * k, z), Math.min(low(jb) + RING_W * k, z), sh, rad(jm), along(jm));
          T.tri(P3(0, 0, crownAt(0)), P3(ja, 1, low(ja)), P3(jb, 1, low(jb)), SLOT.STONE, [0, 0, -1], [0.28, 0.62, 0.62]);
        }
      }
      continue;
    }
    T.face([pt(0, 0, ROAD_Z), pt(1, 0, ROAD_Z), pt(1, 1, ROAD_Z), pt(0, 1, ROAD_Z)], ROADSLOT, UP);
    // One strip beside the arm `arm` of this corner. c runs along the wall (0 at the edge midpoint), d across the strip (1 at the wall).
    const side = (isA: boolean, st: { z: number; slot: number }, n: number, arm: number, onCause: boolean) => {
      const at = (c: number, d: number, z: number) => (isA ? pt(d, c, z) : pt(c, d, z));
      const dc = isA ? dT : dS, dd = isA ? dS : dT, d0 = 1 - w, [c0, c1] = (apron >> arm) & 1 ? APRON : [0, 0];
      const flat = (ca: number, cb: number) => {
        if (cb - ca < 1e-6) return;
        const plank = boards && st.slot === SLOT.SIDEWALK, bw = plank ? logW : BEVEL_W, bh = plank ? logH : BEVEL_H, cs = plank ? SLOT.TIMBER : st.slot;
        const db = d0 + bw * w; // the road-side edge is bevelled, as on the arcs (a round log on a boardwalk)
        if (plank) {
          // planks across the walk with a dark seam between them (a dark floor a hair lower shows through the gaps)
          T.face([at(ca, db, st.z - 0.006), at(cb, db, st.z - 0.006), at(cb, 1, st.z - 0.006), at(ca, 1, st.z - 0.006)], SLOT.TIMBER, UP, [0.5, 0.5, 0.5, 0.5]);
          const n = Math.max(1, Math.round((cb - ca) * PLANKS));
          for (let q = 0; q < n; q++) {
            const c0 = ca + ((cb - ca) * q) / n, c1 = ca + ((cb - ca) * (q + 1)) / n, g = (c1 - c0) * 0.07, sh = 0.9 + 0.2 * rnd(q + arm * 11, k * 5 + 3);
            T.face([at(c0 + g, db, st.z), at(c1 - g, db, st.z), at(c1 - g, 1, st.z), at(c0 + g, 1, st.z)], st.slot, UP, [sh, sh, sh, sh]);
          }
        } else T.face([at(ca, db, st.z), at(cb, db, st.z), at(cb, 1, st.z), at(ca, 1, st.z)], st.slot, UP);
        T.face([at(ca, db, st.z), at(cb, db, st.z), at(cb, d0, st.z - bh), at(ca, d0, st.z - bh)], cs, [-dd[0], -dd[1], 1], plank ? [1.15, 1.15, 0.9, 0.9] : undefined);
        T.face([at(ca, d0, ROAD_Z), at(cb, d0, ROAD_Z), at(cb, d0, st.z - bh), at(ca, d0, st.z - bh)], cs, neg(dd));
      };
      if (!c1) flat(0, 1);
      else {
        flat(0, c0);
        flat(c1, 1);
        T.face([at(c0, d0, ROAD_Z), at(c1, d0, ROAD_Z), at(c1, 1, st.z), at(c0, 1, st.z)], SLOT.CURB, UP);
        T.tri(at(c0, d0, ROAD_Z), at(c0, d0, st.z), at(c0, 1, st.z), st.slot, dc);
        T.tri(at(c1, d0, ROAD_Z), at(c1, d0, st.z), at(c1, 1, st.z), st.slot, neg(dc));
      }
      // Does the wall go on past the cell centre? Into the same wall of the road corner further along (the sea beyond it), or round the inner-corner fillet.
      const kk = isA ? (k + 3) % 4 : (k + 1) % 4, far = s[(k + 2) % 4]!, cont = isRoad(s[kk]!) && (far === 5 || far === 7 || (isRoad(far) && n === 5));
      if (bank(n, onCause)) embank((f, o, zz) => (isA ? raw(1 + o, f, zz) : raw(f, 1 + o, zz)), 1, () => st.z, () => unit2(dd), (f) => seamK(f, 0.5, true), 1, !cause, !cont);
      else if (drops(n)) T.face(isA ? [pt(1, 0, 0), pt(1, 1, 0), pt(1, 1, st.z), pt(1, 0, st.z)] : [pt(0, 1, 0), pt(1, 1, 0), pt(1, 1, st.z), pt(0, 1, st.z)], SLOT.CURB, dd);
      if (bridge && look?.rope) {
        // Rope bridge (Cloudrest): a plank deck, a post at the end of every run with two ropes hung between them (a handrail that sags, a lower one), no stone parapet or arch.
        const RK = new Kit(T), N = 6, rz = (c: number, h: number): V3 => at(c, 0.97, st.z + h - 0.035 * Math.sin(Math.PI * c));
        const p0 = at(0, 0.97, st.z);
        RK.prism(p0[0], p0[1], 0.026, st.z - 0.02, st.z + 0.27, SLOT.TIMBER, 0.006, 0.9);
        for (let i = 0; i < N; i++) for (const h of [0.24, 0.1]) RK.beam(rz(i / N, h), rz((i + 1) / N, h), [0, 0, 1], 0.016, 0.016, SLOT.PLANK, 0.95, 0.004);
        for (let i = 1; i < N; i++) { const a = rz(i / N, 0.24), b = rz(i / N, 0.1); RK.beam(a, b, dd, 0.008, 0.008, SLOT.PLANK, 0.9, 0.002); }
      } else if (bridge && logBridge) {
        // Wildwood fallen-log bridge: the deck is laid logs (planks end to end); a thick round log lies along each outer edge and the deck's side is timber. No parapet, no stone arch.
        const LK = new Kit(T), zb = ROAD_Z - SLAB_T;
        T.face([at(0, 1, st.z), at(1, 1, st.z), at(1, 1, zb), at(0, 1, zb)], SLOT.TIMBER, dd, [1, 1, 0.7, 0.7]);
        LK.beam(at(0, 0.92, st.z + 0.035), at(1, 0.92, st.z + 0.035), [0, 0, 1], 0.055, 0.055, SLOT.TIMBER, 0.95, 0.025);
      } else if (bridge) {
        // Low parapet along the outer edge, and below it the fascia: a stone wall with an arch (crown at c = 0 over the vertex, springing at the water at c = 1).
        const pw = w * (PARAPET_W / SIDEWALK_M);
        parapetSweep(T, 1, (i, u, h) => at(i, 1 - pw + u * pw, st.z + h * PARAPET_H), () => dd, pw * QUAD, true);
        const rawAt = (c: number, d: number, z: number) => (isA ? raw(d, c, z) : raw(c, d, z));
        // The arch springs from a pier PIER wide (half of the stone pier that stands where two arches meet at the edge midpoint), so there is no cusp at the water.
        const cp = 1 - PIER;
        const zlow = (c: number) => { const crown = (isA ? lift(1, c) : lift(c, 1)) + ROAD_Z - SLAB_T - 0.01, zs = WATER_Y - 0.03; return c >= cp ? zs : zs + (crown - zs) * Math.sqrt(Math.max(0, 1 - (c / cp) ** 2)); };
        const arch = (c: number): [V3, V3] => [rawAt(c, 1, zlow(c)), at(c, 1, st.z)];
        const N = 12;
        for (let i = 0; i < N + 1; i++) {
          const pier = i === N, cc0 = pier ? cp : (i / N) * cp, cc1 = pier ? 1 : ((i + 1) / N) * cp;
          const [l0, h0] = arch(cc0), [l1, h1] = arch(cc1);
          // Fascia in masonry courses (alternating tone, a dark joint between), lighter towards the deck, wet and dark at the water.
          const NC = 5, lerpP = (a: V3, b: V3, f: number): V3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
          for (let q = 0; q < NC; q++) {
            const f0 = q / NC, fj = f0 + 0.14 / NC, f1 = (q + 1) / NC, tone = (q % 2 ? 0.95 : 1.06) * (0.62 + 0.4 * ((f0 + f1) / 2));
            const quad = (fa: number, fb: number, sh: number, dir: V3) => T.face([lerpP(l0, h0, fa), lerpP(l1, h1, fa), lerpP(l1, h1, fb), lerpP(l0, h0, fb)], SLOT.STONE, dir, [sh, sh, sh, sh]);
            quad(f0, fj, tone * 0.55, dd); quad(fj, f1, tone, dd); quad(f0, f1, 0.6, neg(dd));
          }
          if (pier) continue;
          // Voussoirs: chunky bevelled stones standing proud of the fascia (the crown stone is bigger); soffit: the arch profile run across to the road's centre line, darker towards the middle.
          const c0 = cc0, c1 = cc1, sh = 0.7 + 0.75 * rnd(i + 7 * k, 93), kk = i === 0 ? 1.4 : 1, top0 = Math.min(zlow(c0) + RING_W * kk, st.z), top1 = Math.min(zlow(c1) + RING_W * kk, st.z);
          const out: V3 = dd, alongC: V3 = isA ? dT : dS;
          voussoir(T, (t, zz) => rawAt(t, 1, zz), (t, zz) => rawAt(t, 1 + RING_OUT, zz), c0, c1, zlow(c0), zlow(c1), top0, top1, sh, out, alongC);
          const ds = [1, 0.66, 0.33, 0], dk = (d: number) => 0.28 + 0.5 * d;
          for (let q = 0; q < 3; q++) T.face([rawAt(c0, ds[q]!, zlow(c0)), rawAt(c1, ds[q]!, zlow(c1)), rawAt(c1, ds[q + 1]!, zlow(c1)), rawAt(c0, ds[q + 1]!, zlow(c0))], SLOT.STONE, [0, 0, -1], [dk(ds[q]!), dk(ds[q]!), dk(ds[q + 1]!), dk(ds[q + 1]!)]);
        }
      }
    };
    if (a) side(true, a, nA, k, edgeA);
    if (b) side(false, b, nB, (k + 3) % 4, edgeB);
    if (!a && !b && !isRoad(nD)) {
      // Concave bend: fill the curb corner at the cell centre, its inner corner rounded by a quarter circle.
      const d = strip(nD, edgeA || edgeB), e = 1 - w, rr = rounded ? 0 : CONCAVE_R * w, cc = e + rr;
      const ring: [number, number][] = [];
      for (let i = 0; i <= ARC_N; i++) { const th = Math.PI + ((Math.PI / 2) * i) / ARC_N; ring.push([cc + rr * Math.cos(th), cc + rr * Math.sin(th)]); }
      const top = (q: [number, number]) => pt(q[0], q[1], d.z), foot = (q: [number, number]) => pt(q[0], q[1], ROAD_Z);
      for (let i = 0; i + 1 < ring.length; i++) {
        T.tri(pt(1, 1, d.z), top(ring[i]!), top(ring[i + 1]!), d.slot, UP);
        const mx = (ring[i]![0] + ring[i + 1]![0]) / 2 - cc, my = (ring[i]![1] + ring[i + 1]![1]) / 2 - cc;
        T.face([foot(ring[i]!), foot(ring[i + 1]!), top(ring[i + 1]!), top(ring[i]!)], d.slot, [dS[0] * mx + dT[0] * my, dS[1] * mx + dT[1] * my, 0]);
      }
      const first = ring[0]!, last = ring[ring.length - 1]!;
      T.tri(pt(1, 1, d.z), top(last), pt(1, e, d.z), d.slot, UP);
      T.tri(pt(1, 1, d.z), pt(e, 1, d.z), top(first), d.slot, UP);
      T.face([foot(last), pt(1, e, ROAD_Z), pt(1, e, d.z), top(last)], d.slot, neg(dT));
      T.face([foot(first), pt(e, 1, ROAD_Z), pt(e, 1, d.z), top(first)], d.slot, neg(dS));
      // Inner corner of a causeway bend: the two embankments (along the arms at the cell centre) meet at a right angle with the sea in the notch. Fill the notch with a quarter-round fillet of
      // sidewalk and run the embankment round it, so the water edge has no sharp inner corner. (u, t) beyond 1 run on into the sea corner's quadrant.
      if (nD === 5 && (cause || (s[(k + 1) % 4] === 8 && s[(k + 3) % 4] === 8))) {
        const r = FILLET_SEA, arcAt = (phi: number, o: number): [number, number] => [1 + r + (r - o) * Math.cos(phi), 1 + r + (r - o) * Math.sin(phi)];
        const phis = Array.from({ length: ARC_N + 1 }, (_, i) => Math.PI * 1.5 - (Math.PI / 2) * (i / ARC_N));
        const zt = d.z;
        for (let i = 0; i < ARC_N; i++) {
          const a0 = arcAt(phis[i]!, 0), a1 = arcAt(phis[i + 1]!, 0);
          T.tri(raw(1, 1, zt), raw(a0[0], a0[1], zt), raw(a1[0], a1[1], zt), SLOT.SIDEWALK, UP);
        }
        T.tri(raw(1, 1, zt), raw(1 + r, 1, zt), raw(...arcAt(phis[0]!, 0), zt), SLOT.SIDEWALK, UP);
        T.tri(raw(1, 1, zt), raw(...arcAt(phis[ARC_N]!, 0), zt), raw(1, 1 + r, zt), SLOT.SIDEWALK, UP);
        const toD = (f: number): V3 => { const phi = Math.PI * 1.5 - (Math.PI / 2) * f; return [-(Math.cos(phi) * dS[0] + Math.sin(phi) * dT[0]), -(Math.cos(phi) * dS[1] + Math.sin(phi) * dT[1]), 0]; };
        embank((f, o, zz) => raw(1 + o, 1 + f * r, zz), 1, () => zt, () => unit2(dS), () => 0, r);
        embank((f, o, zz) => raw(1 + f * r, 1 + o, zz), 1, () => zt, () => unit2(dT), () => 0, r);
        embank((f, o, zz) => { const q = arcAt(phis[0]! + (phis[ARC_N]! - phis[0]!) * f, o); return raw(q[0], q[1], zz); }, ARC_N, () => zt, toD, () => 0, r * (Math.PI / 2));
      }
    }
  }
  // Dashed centre line: one dash on the cell's half of each flagged edge (the neighbour draws the other half).
  for (let i = 0; i < 4; i++) {
    if (!((lines >> i) & 1)) continue;
    const A = P[i]!, B = P[(i + 1) % 4]!, M = mid(i);
    const nx = (C[0] - M[0]) / 0.5, ny = (C[1] - M[1]) / 0.5, hw = 0.02;
    const hv = (n: number) => (n === 4 ? DECK_H : 0), h0 = hv(s[i]!), h1 = hv(s[(i + 1) % 4]!);
    const at = (t: number, o: number): V3 => [A[0] + (B[0] - A[0]) * t + nx * o, A[1] + (B[1] - A[1]) * t + ny * o, ROAD_Z + 0.004 + h0 + (h1 - h0) * t];
    if (look?.trail || (unpaved && look?.flags)) continue; // (stone flags have no ruts)
    if (unpaved) {
      // Cart ruts: two soft depressions a wheel gauge from the middle of the lane (this cell draws its side, the neighbour the other): earth darkened towards the track's middle and fading to the lane at its sides (no hard outline), running on to both cell borders so they join, with a gentle wobble that is zero at the borders.
      const T0 = [0, 0.2, 0.4, 0.6, 0.8, 1], gauge = 0.1, wob = (t: number) => 0.014 * Math.sin(t * 6.3) * Math.sin(Math.PI * t) * (rnd(i, 17) - 0.5) * 2;
      const wpt = (t: number, o: number): V3 => at(t, gauge + wob(t) + o);
      for (let j = 0; j + 1 < T0.length; j++) {
        const t0 = T0[j]!, t1 = T0[j + 1]!, hw = 0.036;
        T.face([wpt(t0, -hw), wpt(t1, -hw), wpt(t1, 0), wpt(t0, 0)], SLOT.ROAD, UP, [1, 1, 0.8, 0.8]);
        T.face([wpt(t0, 0), wpt(t1, 0), wpt(t1, hw), wpt(t0, hw)], SLOT.ROAD, UP, [0.8, 0.8, 1, 1]);
      }
      continue;
    }
    T.face([at(0.2, 0), at(0.8, 0), at(0.8, hw), at(0.2, hw)], SLOT.LINE, UP);
  }
  if (rounded) roundCorner(T, free[0]!, ROUND_R, 0.35, FADE_GROUND);
  const posts = pier && states.includes(7) ? pierLayer(T, states, pier) : undefined;
  const t = T.done();
  if (posts) t.posts = posts;
  if (foam.length) t.foam = foam;
  return t;
}
