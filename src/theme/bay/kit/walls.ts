import { DOOR_H, DOOR_W, FLOOR_HEIGHT, GARAGE_H, GARAGE_W, QUAD, WINDOW_H, WINDOW_SILL, WINDOW_W } from '../../../config';
import { C, Frame, Kit, mid, norm, P, rnd, SLOT, type NV, type V3 } from '../../../modules/kit';
import { stoneDrum, stoneWall } from './stone';
import { roll } from './roofparts';
import { DECK_Z, STAIR_HW, STAIR_RUN } from '../../../modules/layout';
import { bar } from './stilts';
import { extras } from './extras';
import { band, plinth2, wallShell, type ArmFrame } from './walls2';

/** What a wall carries: windows, the front door, or a garage door. `blind` walls (facing another building) get no opening at all. */
export type Opening = 'window' | 'door' | 'garage' | 'blind';
/** Post at the centre end of a wall: none, a half post (straight run) or the one corner post (an outer or inner corner). */
export type CornerPost = 'none' | 'half' | 'full';

/**
 * Walls, authored in metres. A wall stands on an arm (the half line from the cell centre to an edge midpoint), 0.85 m
 * long, `a` along it, `o` outward, `z` up. Every part is soft: flat stacked stones on the plinth, plaster panels with a
 * slight pillow, bevelled timber beams, chamfered corner posts. Openings are recessed and framed inside their own outline.
 *
 * Ground floor: stone plinth up to the window sill (WINDOW_SILL), plaster above. Upper floors: plaster only. Each floor
 * ends in a head beam, so floors read as stacked bays; posts stand at both ends of every arm (neighbouring cells add
 * theirs, so a straight wall gets a post every 0.85 m).
 */
const LM = QUAD / 2;
const PL0 = WINDOW_SILL;
const PO = 0.022; // plinth proud of the plaster
const HEAD_H = 0.055;
const BULGE = 0.02; // wall swell (metres)
const BULGE_V = 0.036; // Viking: walls bow out like a ship's hull
const FB = 0.028; // frame width inside an opening
const DEP0 = 0.035; // recess of glass and doors in the far copy (the near copies use a deep reveal, 0.05)
const FH = FLOOR_HEIGHT;
const ARCH = 8; // segments in a round arch
/** Lowest window a hillside wall may keep (metres): 0.62 of the usual height, a squat window under the eave; shorter and the wall goes blind. */
const MIN_WINDOW_H = 0.17;
/** Rise of one stoop tread (metres) where a door stands above a lower street. */
const STOOP_RISE = 0.075;

interface Op { a1: number; a2: number; z0: number; z1: number }

/** Domed cobble: a rounded eight-sided outline on the surface with a low raised apex; dark rim and light crown bake the joint shade. */
export function dome(K: Kit, centre: V3, T: V3, N: V3, ra: number, rz: number, h: number, id: number, tone = 1, slot: number = SLOT.STONE): void {
  const ring: V3[] = [], sh: number[] = [], rad: V3[] = [];
  const ang0 = (rnd(id, 1) - 0.5) * 0.4;
  const ns = K.mid ? 5 : 8;
  for (let i = 0; i < ns; i++) {
    const th = ang0 + (i * 2 * Math.PI) / ns, r8 = 0.9 + 0.08 * rnd(id, 10 + i);
    const x = Math.cos(th) * ra * r8, y = Math.sin(th) * rz * r8;
    ring.push([centre[0] + T[0] * x, centre[1] + T[1] * x, centre[2] + y]);
    rad.push([T[0] * Math.cos(th), T[1] * Math.cos(th), Math.sin(th)]);
    sh.push((0.5 + 0.12 * rnd(id, 20 + i)) * tone);
  }
  const apex: V3 = [centre[0] + N[0] * h, centre[1] + N[1] * h, centre[2]];
  // A smooth pillow (normals tilt outward towards the rim, straight out at the apex).
  const a1 = (1.0 + 0.16 * rnd(id, 2)) * tone, nr = ring.map((_, i): NV => norm([N[0] + 0.8 * rad[i]![0], N[1] + 0.8 * rad[i]![1], N[2] + 0.8 * rad[i]![2]]));
  for (let i = 0; i < ns; i++) K.tri(ring[i]!, ring[(i + 1) % ns]!, apex, slot, N, sh[i]!, sh[(i + 1) % ns]!, a1, [nr[i]!, nr[(i + 1) % ns]!, N as NV]);
}

/** A wet-porch hatch set into the hull (render/domes.ts sweeps it 4.5 cm inside the wall line): a rounded steel collar round an arched dark teal door with a viewport and a wheel. (The arm is half a wall: the hatch sits at its middle.) */
function hatch(K: Kit, Pt: (s: number, o: number, z: number) => V3, N3: V3, U3: V3, hw: number, lod: boolean): void {
  const am = LM * 0.5, zs = 0.26, n = lod ? 6 : 14, door = 0.038, tube = 0.024, mid = 0.032;
  /** The collar's path: up the left jamb, round the arch, down the right one; each point with the direction away from the opening. */
  const path: { s: number; z: number; es: number; ez: number }[] = [{ s: -1, z: 0.02, es: -1, ez: 0 }];
  for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); path.push({ s: Math.cos(a), z: zs, es: Math.cos(a), ez: Math.sin(a) }); }
  path.push({ s: 1, z: 0.02, es: 1, ez: 0 });
  const at = (p: (typeof path)[number], r: number, o: number): V3 => Pt(am + p.s * hw + p.es * r, o, p.z + (p.z === zs ? p.ez * (hw + r) : 0));
  const m = lod ? 3 : 7, ring = (p: (typeof path)[number], k: number): [V3, V3] => { // (half a tube, its back sunk in the hull)
    const t = -0.35 + (k / m) * (Math.PI + 0.7), c = Math.cos(t), s = Math.sin(t);
    return [at(p, c * tube, mid + s * tube), norm([U3[0] * p.es * c + N3[0] * s, U3[1] * p.es * c + N3[1] * s, p.ez * c])];
  };
  for (let i = 0; i + 1 < path.length; i++) for (let k = 0; k < m; k++) {
    const a = ring(path[i]!, k), b = ring(path[i + 1]!, k), c = ring(path[i + 1]!, k + 1), d = ring(path[i]!, k + 1);
    K.quad(a[0], b[0], c[0], d[0], SLOT.RIB, a[1], [1, 1, 1, 1], [a[1], b[1], c[1], d[1]]);
  }
  for (let i = 0; i + 1 < path.length; i++) { // the short trunk from the collar back into the hull
    const p = path[i]!, q = path[i + 1]!, np = norm([U3[0] * p.es, U3[1] * p.es, p.ez]), nq = norm([U3[0] * q.es, U3[1] * q.es, q.ez]);
    K.quad(at(p, tube, -0.06), at(q, tube, -0.06), at(q, tube, mid), at(p, tube, mid), SLOT.RIB, np, [0.75, 0.75, 1, 1], [np, nq, nq, np]);
  }
  K.quad(Pt(am - hw, door, 0.02), Pt(am + hw, door, 0.02), Pt(am + hw, door, zs), Pt(am - hw, door, zs), SLOT.DOOR, N3, [0.45, 0.45, 0.58, 0.58]);
  const disc = (zc: number, r0: number, r1: number, o: number, slot: number, sh: number, from = 0, to = 1) => {
    const q = lod ? 8 : 18, p = (i: number, r: number): V3 => { const a = (from + ((to - from) * i) / q) * Math.PI * 2; return Pt(am + r * Math.cos(a), o, zc + r * Math.sin(a)); };
    for (let i = 0; i < q; i++) if (r0 > 0) K.quad(p(i, r0), p(i + 1, r0), p(i + 1, r1), p(i, r1), slot, N3, [sh, sh, sh, sh]); else K.tri(Pt(am, o, zc), p(i, r1), p(i + 1, r1), slot, N3, sh, sh, sh);
  };
  disc(zs, 0, hw, door, SLOT.DOOR, 0.57, 0, 0.5);
  disc(zs + 0.02, 0, 0.038, door + 0.004, SLOT.GLASS, 1.2); disc(zs + 0.02, 0.038, 0.056, door + 0.007, SLOT.RIB, 1.1);
  if (lod) return;
  disc(0.15, 0.04, 0.054, door + 0.008, SLOT.RIB, 1.1); disc(0.15, 0, 0.016, door + 0.012, SLOT.RAIL, 1.2);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI + 0.4; K.beam(Pt(am - 0.046 * Math.cos(a), door + 0.008, 0.15 - 0.046 * Math.sin(a)), Pt(am + 0.046 * Math.cos(a), door + 0.008, 0.15 + 0.046 * Math.sin(a)), N3, 0.011, 0.008, SLOT.RIB, 1, 0.004); }
}

export function wallArm(K: Kit, a: { arm: number; owner: number; other: number; variant: number; kind: Opening; ground: boolean; shop: boolean; lod: boolean; seed: number; post: CornerPost; flush?: boolean; band?: boolean; porch?: boolean; /** The neighbour across this wall is water: no contact-shade skirt (it would hang over the bank). */ wet?: boolean; /** Tower wall: window columns per face (stage 5 places them; 0 = not a tower). */ cols?: number; /** A door above the ground: a stair of plank treads on two dark stringers runs down from its sill to the pier deck. */ stair?: boolean; /** Ground floor on a slope: depth (metres) of the stone foundation below the floor line, down into the ground (the template is cut at the ground in `place`); 0 none. */ found?: number; /** Ground floor on a slope: lowest height (metres above the floor line) the opening may start at, so the uphill ground never buries it (0 = the usual sill). */ lift?: number; /** Jetty: the whole wall stands this far (metres) out from the wall line, over a moulded bressummer (upper floors of Hearthmoor); 0 = none. */ jet?: number; /** Jetty at a convex corner: the wall runs on this far past the cell centre so the two walls of the turn still meet. */ ext?: number; /** This arm owns the corner post of a convex turn (the post moves out with the jetty). */ turn?: boolean; /** Viking (Frostfjord): this wall carries a floor above, so it gets a tier skirt roof at its head; `skirtExt` runs the skirt on past the cell centre (a convex corner). */ tier?: boolean; skirtExt?: number; /** Viking: the skirt runs into a perpendicular wall of another building at its centre end (a concave notch): it tapers out to nothing there. */ skirtTaper?: boolean; /** Masonry wall: rough stone courses in place of plaster, small arched windows, stone bands (towers and keeps). */ stone?: boolean; /** Timber framing pattern over the plaster: 0 none, 1 close studding, 2 braces, 3 cross. */ frame?: number; /** Medieval peasant look (Hearthmoor): wattle-and-daub with a low rubble footing, no glass anywhere (dark openings with plank shutters, open or closed), a shop is a counter hatch, no awning or lantern. */ rustic?: boolean; /** Kelp hull: how the wall turns at its centre end (-1 convex corner, 1 concave, 0 straight or none); the normals lean round the turn so the hull reads as one curved shell. */ bend?: number; /** Kit v2 (docs/visual-guide.md M2): continuous wall shell and plinth (walls2.ts); the mitre of this arm at the cell centre. */ shell?: { turn: number }; /** A gallery with a rail round this storey (Lantern's pagoda); `turn2`: it runs on round a convex turn. */ balcony?: boolean; turn2?: boolean }): void {
  const { arm, owner, other, variant, kind, ground, lod, seed, post: corner } = a;
  const E = !!extras().eastern, V = !!extras().viking, shop = a.shop && !V, BU = V ? BULGE_V : BULGE;
  const jet = a.jet ?? 0, ext = jet > 0 ? a.ext ?? 0 : 0, stoneW = !!a.stone, band0 = (!!a.band && !E) || stoneW; // (eastern: no stone band on a tall storey)
  const WILD = !!extras().wild, MUD = !!(extras().mud || WILD), HULL = !!extras().hull, HAB = !!extras().hab || HULL, R = !!a.rustic, D = R && !stoneW, PL = HAB ? 0 : D ? 0.13 : PL0; // D: daub walls on a low rubble footing
  const MET = HAB && !HULL; // Red Dust (R13): metallic composite and aluminium panels, not printed regolith (Kelp returns early below)
  const flush = a.flush ?? corner !== 'none';
  const M = mid(arm);
  const ux = (M[0] - C[0]) / 0.5, uy = (M[1] - C[1]) / 0.5;
  const qc = (k: number) => [(P[k]![0] + C[0]) / 2, (P[k]![1] + C[1]) / 2];
  let nx = qc(other)[0]! - qc(owner)[0]!, ny = qc(other)[1]! - qc(owner)[1]!;
  const nl = Math.hypot(nx, ny);
  nx /= nl; ny /= nl;
  const cx = C[0] * QUAD, cy = C[1] * QUAD;
  const near = !lod, DEP = near ? 0.05 : DEP0; // the far copy (lod) keeps the flat, unswollen wall
  const N3: V3 = [nx, ny, 0], U3: V3 = [ux, uy, 0], UP: V3 = [0, 0, 1];
  // Shell: the wall swells outward by up to BULGE at the middle of the wall edge (this arm is half of it: zero at the corner post, a maximum with zero slope at
  // the edge midpoint, where the neighbouring cell's arm mirrors it) and at mid floor height (zero at every floor line). Every part is placed through Pt, so openings follow.
  const bulge = (s: number, z: number) => { const t = Math.min(1, Math.max(0, s / LM)); return near && !MUD ? BU * (1 - (1 - t) ** 2) * Math.sin(Math.PI * Math.min(1, Math.max(0, z / FH))) : 0; };
  const Pt = (s: number, o: number, z: number): V3 => { const b = o + bulge(s, z) + jet; return [cx + ux * s + nx * b, cy + uy * s + ny * b, z]; };
  if (extras().shell) return; // (render/shells.ts draws the whole wall, its openings and doors)
  if (HULL) { // Kelp Hollow: render/domes.ts sweeps the whole hull; the kit adds only the hatch, set into it (no wall swell)
    const flatPt = (s: number, o: number, z: number): V3 => [cx + ux * s + nx * (o + jet), cy + uy * s + ny * (o + jet), z];
    if (ground && (kind === 'door' || kind === 'garage')) hatch(K, flatPt, N3, U3, kind === 'door' ? 0.125 : 0.165, lod);
    return;
  }
  /** Smooth normal of the swollen wall surface at (s, z). */
  const BEND = MET && near ? a.bend ?? 0 : 0; // (the metal wall leans its normals round the turn at its centre end, over the first 0.45 m, so a corner shades as a curve)
  const wn = (s: number, z: number): NV => {
    const t = Math.min(1, Math.max(0, s / LM)), sn = Math.sin(Math.PI * Math.min(1, Math.max(0, z / FH))), cs = Math.cos(Math.PI * Math.min(1, Math.max(0, z / FH)));
    const bs = (BU * 2 * (1 - t) / LM) * sn, bz = BU * (1 - (1 - t) ** 2) * cs * (Math.PI / FH);
    const bw = BEND !== 0 ? (1 - Math.min(1, Math.max(0, s) / 0.45)) ** 2 * BEND : 0;
    const n: NV = norm([nx - bs * ux + bw * ux, ny - bs * uy + bw * uy, -bz]);
    n.f = [-(t * t * (3 - 2 * t)), 0, nx, ny]; // wall marker: the renderer tilts the normal onto the grid edge direction towards the middle of the wall edge (see town.ts)
    return n;
  };
  const shAt = (z: number) => (MUD ? 0.86 : 0.97) - (z > FH - 0.14 ? 0.14 * ((z - (FH - 0.14)) / 0.14) ** 2 : 0);
  /** Hand-plastered daub: soft patches of lighter and darker limewash and a few stains, a smooth function of the wall point (neighbouring cells and arms agree at the shared edges). */
  const dn = (s: number, z: number): number => {
    if (!D) return 1;
    const wx = cx + ux * s, wy = cy + uy * s;
    return 0.93 + 0.07 * Math.sin(wx * 31 + z * 19 + wy * 11) + 0.05 * Math.sin(wy * 27 - z * 33 + wx * 13) - 0.07 * Math.max(0, 1 - z / 0.22) * (0.5 + 0.5 * Math.sin(wx * 41 + wy * 37));
  };
  /** Plaster over (a0..a1, z0..z1): a grid following the swollen wall (rows at most 0.25 m apart), smooth normals, baked occlusion under the eave and the head beam. */
  const plaster = (a0: number, a1: number, z0: number, z1: number) => {
    if (MET) return panels(a0, a1, z0, z1);
    if (E && near && z0 < EZ - 1e-6) { // eastern: dark planks below the rail, plaster above
      boards(a0, a1, z0, Math.min(z1, EZ), SLOT.TRIM);
      if (z1 > EZ + 1e-6) plaster(a0, a1, EZ, z1);
      return;
    }
    if (extras().clad || board || HAB) return boards(a0, a1, z0, z1);
    if (V) return staves(a0, a1, z0, z1);
    const nu = Math.ceil((a1 - a0) / (K.mid ? 0.5 : D ? 0.16 : 0.25)), nv = Math.ceil((z1 - z0) / (K.mid ? 0.45 : 0.15));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const sa = a0 + ((a1 - a0) * i) / nu, sb = a0 + ((a1 - a0) * (i + 1)) / nu, za = z0 + ((z1 - z0) * j) / nv, zb2 = z0 + ((z1 - z0) * (j + 1)) / nv;
      K.quad(Pt(sa, 0, za), Pt(sb, 0, za), Pt(sb, 0, zb2), Pt(sa, 0, zb2), slot, N3, [shAt(za) * dn(sa, za), shAt(za) * dn(sb, za), shAt(zb2) * dn(sb, zb2), shAt(zb2) * dn(sa, zb2)], [wn(sa, za), wn(sb, za), wn(sb, zb2), wn(sa, zb2)]);
    }
  };
  /** Metal panels (Red Dust): flat composite panels in a global grid (so neighbouring walls line up), a recessed dark seam between them, and rivets along every other seam; a faint vertical sheen so the shell reads brushed. */
  const panels = (a0: number, a1: number, z0: number, z1: number) => {
    const rh = K.mid ? 0.52 : 0.26, nu = Math.max(1, Math.ceil((a1 - a0) / (K.mid ? 0.7 : 0.42))), sw = 0.0045;
    for (let b = Math.floor(z0 / rh + 1e-9); b * rh < z1 - 1e-6; b++) {
      const za = Math.max(z0, b * rh), zb2 = Math.min(z1, (b + 1) * rh);
      if (zb2 - za < 1e-4) continue;
      for (let i = 0; i < nu; i++) {
        const sa = a0 + ((a1 - a0) * i) / nu, sb = a0 + ((a1 - a0) * (i + 1)) / nu, v = 0.97 + 0.05 * rnd(seed * 31 + arm * 7 + b * 5 + i, 44);
        const g = (s: number, z: number) => shAt(z) * v * (0.96 + 0.08 * Math.sin((s / LM) * Math.PI)); // sheen: brighter mid-panel
        K.quad(Pt(sa, 0, za), Pt(sb, 0, za), Pt(sb, 0, zb2), Pt(sa, 0, zb2), slot, N3, [g((sa + sb) / 2, za), g((sa + sb) / 2, za), g((sa + sb) / 2, zb2), g((sa + sb) / 2, zb2)], [wn(sa, za), wn(sb, za), wn(sb, zb2), wn(sa, zb2)]);
        if (!lod && i > 0 && sa > a0 + 0.01) K.quad(Pt(sa - sw, 0.003, za), Pt(sa + sw, 0.003, za), Pt(sa + sw, 0.003, zb2), Pt(sa - sw, 0.003, zb2), SLOT.RIB, N3, [0.6, 0.6, 0.6, 0.6], [wn(sa, za), wn(sa, za), wn(sa, zb2), wn(sa, zb2)]); // vertical seam
      }
      if (b * rh > z0 + 0.01 && b * rh < z1 - 0.01 && !lod) { // horizontal seam at the panel row line, a rivet row on every other one
        const zz = b * rh, ns = Math.max(1, Math.ceil((a1 - a0) / 0.3));
        for (let i = 0; i < ns; i++) { const sa = a0 + ((a1 - a0) * i) / ns, sb = a0 + ((a1 - a0) * (i + 1)) / ns; K.quad(Pt(sa, 0.003, zz - sw), Pt(sb, 0.003, zz - sw), Pt(sb, 0.003, zz + sw), Pt(sa, 0.003, zz + sw), SLOT.RIB, N3, [0.6, 0.6, 0.6, 0.6]); }
        if (!K.mid && ((b % 2) + 2) % 2 === 0) for (let sx = a0 + 0.05; sx < a1 - 0.03; sx += 0.2) { const pl = 0.008; K.quad(Pt(sx - pl, 0.006, zz + 0.016 - pl), Pt(sx + pl, 0.006, zz + 0.016 - pl), Pt(sx + pl, 0.006, zz + 0.016 + pl), Pt(sx - pl, 0.006, zz + 0.016 + pl), SLOT.RIB, N3, [0.8, 0.8, 0.8, 0.8]); }
      }
    }
  };
  /** Lap boards (R10, `extras().clad`): horizontal boards, each lapping over the one below with a soft proud lip; the board grid is global in z so neighbouring panels line up. Near copies carry the lip and the dark joint under it. */
  const boards = (a0: number, a1: number, z0: number, z1: number, sl: number = slot) => {
    const bh = HAB ? (K.mid ? 0.12 : 0.06) : K.mid ? 0.12 : 0.075, lip = HAB ? 0.012 : 0.008, nu = Math.max(1, Math.ceil((a1 - a0) / (BEND !== 0 && !K.mid ? 0.19 : 0.3)));
    const off = (z: number) => lip * (1 - (z - Math.floor(z / bh + 1e-9) * bh) / bh);
    for (let b = Math.floor(z0 / bh + 1e-9); b * bh < z1 - 1e-6; b++) {
      const za = Math.max(z0, b * bh), zb2 = Math.min(z1, (b + 1) * bh);
      if (zb2 - za < 1e-4) continue;
      const band = HAB && (((b % 2) + 2) % 2 === 0) ? 0.93 : 1; // habitat print: alternate layers a shade darker
      const oa = off(za), ob = zb2 >= (b + 1) * bh - 1e-6 ? 0 : off(zb2);
      // face of the board, tilted a little (top tucked in, bottom proud): the normal leans up so each board catches its own light
      const tilt = (lip / bh) * 0.9;
      for (let i = 0; i < nu; i++) {
        const sa = a0 + ((a1 - a0) * i) / nu, sb = a0 + ((a1 - a0) * (i + 1)) / nu;
        const nA = wn(sa, za), nB = wn(sb, za), nC = wn(sb, zb2), nD = wn(sa, zb2);
        for (const n of [nA, nB, nC, nD]) { n[2] += tilt; const l = Math.hypot(n[0], n[1], n[2]); n[0] /= l; n[1] /= l; n[2] /= l; }
        K.quad(Pt(sa, oa, za), Pt(sb, oa, za), Pt(sb, ob, zb2), Pt(sa, ob, zb2), sl, N3, [shAt(za) * 1.05 * band, shAt(za) * 1.05 * band, shAt(zb2) * (HAB ? 0.78 : 0.86) * band, shAt(zb2) * (HAB ? 0.78 : 0.86) * band], [nA, nB, nC, nD]);
      }
      // the lip's underside above a joint (not at the panel's own bottom edge, where the plinth or sill meets it)
      if (zb2 >= (b + 1) * bh - 1e-6 && zb2 < z1 - 1e-6) K.quad(Pt(a0, 0, zb2), Pt(a1, 0, zb2), Pt(a1, lip, zb2), Pt(a0, lip, zb2), sl, [0, 0, -1], [0.55, 0.55, 0.55, 0.55]);
    }
  };
  /** Staves (Viking): vertical planks, each a soft round bulge between two grooves (the normal leans across the plank, the groove edge is shaded); the stave grid is global in s so neighbouring panels line up. */
  const staves = (a0: number, a1: number, z0: number, z1: number) => {
    const sw = K.mid ? 0.19 : 0.095, nv = Math.max(1, Math.ceil((z1 - z0) / (K.mid ? 0.5 : 0.22)));
    for (let b = Math.floor(a0 / sw + 1e-9); b * sw < a1 - 1e-6; b++) {
      const sa = Math.max(a0, b * sw), sb = Math.min(a1, (b + 1) * sw);
      if (sb - sa < 1e-4) continue;
      const fa = (sa - b * sw) / sw * 2 - 1, fb = (sb - b * sw) / sw * 2 - 1, tl = 0.8, ga = 0.5 + 0.5 * (1 - Math.abs(fa) ** 3), gb = 0.5 + 0.5 * (1 - Math.abs(fb) ** 3), tone = 0.88 + 0.2 * rnd(seed * 31 + b, owner + 7);
      for (let j = 0; j < nv; j++) {
        const za = z0 + ((z1 - z0) * j) / nv, zb2 = z0 + ((z1 - z0) * (j + 1)) / nv;
        const lean = (n: NV, f: number): NV => { const m: NV = norm([n[0] + U3[0] * f * tl, n[1] + U3[1] * f * tl, n[2]]); m.f = n.f; return m; };
        K.quad(Pt(sa, 0, za), Pt(sb, 0, za), Pt(sb, 0, zb2), Pt(sa, 0, zb2), slot, N3, [shAt(za) * ga * tone, shAt(za) * gb * tone, shAt(zb2) * gb * tone, shAt(zb2) * ga * tone], [lean(wn(sa, za), fa), lean(wn(sb, za), fb), lean(wn(sb, zb2), fb), lean(wn(sa, zb2), fa)]);
      }
    }
  };
  const neg = (v: V3): V3 => [-v[0], -v[1], -v[2]];
  const EZ = 0.3; // eastern: height of the plank skirt on the walls
  const AL = !!extras().alpine, board = AL && !ground && !stoneW;
  const slot = stoneW ? SLOT.STONEB + owner : board ? SLOT.TIMBER : SLOT.WALL + owner;
  const F = new Frame([cx, cy, 0], ux, uy);
  const sg = nx * -uy + ny * ux >= 0 ? 1 : -1; // outward = sg * (frame c axis)
  const bx = (a0: number, a1: number, o0: number, o1: number, z0: number, z1: number, sl: number, shade = 1, skip = 'b') => {
    const c0 = sg * o0, c1 = sg * o1;
    if (lod) { // far: only the front and the top of the box show
      K.quad(Pt(a0, o1, z0), Pt(a1, o1, z0), Pt(a1, o1, z1), Pt(a0, o1, z1), sl, N3, [shade * 0.7, shade * 0.7, shade, shade]);
      K.quad(Pt(a0, o0, z1), Pt(a1, o0, z1), Pt(a1, o1, z1), Pt(a0, o1, z1), sl, [0, 0, 1], [shade, shade, shade, shade]);
      return;
    }
    K.box(F, [a0, Math.min(c0, c1), z0], [a1, Math.max(c0, c1), z1], sl, shade, skip);
  };
  const r = (n: number) => rnd(seed * 97 + arm * 13 + n, owner + 3);
  const zb = ground ? PL : 0;
  const lift = ground ? a.lift ?? 0 : 0, fd = ground && !a.wet ? a.found ?? 0 : 0;

  /** Timber: a half round sweep along the points (smooth normals, bulging out of the wall), tone lit on top. */
  const swp = (pts: V3[], rad: number, sl: number, shade = 1) => roll(K, pts, null, rad, -0.1, Math.PI + 0.1, sl, (_i, phi) => shade * (0.78 + 0.32 * Math.sin(phi)), false, N3, 0);
  /** Points along a straight run on the wall, following the swell. */
  const ln = (s0: number, o: number, z0: number, s1: number, z1: number, n = 4): V3[] => Array.from({ length: n + 1 }, (_, i) => Pt(s0 + ((s1 - s0) * i) / n, o, z0 + ((z1 - z0) * i) / n));

  // Opening, if any.
  const cosy = !!a.shell && !R && !V && !AL && !E && !MUD && !HAB && !WILD && !MET;
  // Rhythm on the Bay's walls: most house walls carry a pair of windows (the second is laid on the wall, no hole).
  const twin = cosy && kind === 'window' && !shop && r(14) < 0.65;
  const ac = twin ? LM * 0.29 : LM / 2;
  let op: Op | null = null;
  if (kind === 'door') op = { a1: ac - DOOR_W / 2 - FB, a2: ac + DOOR_W / 2 + FB, z0: lift, z1: DOOR_H + FB };
  else if (kind === 'garage') op = { a1: ac - GARAGE_W / 2, a2: ac + GARAGE_W / 2, z0: lift, z1: GARAGE_H };
  else if (kind === 'window') {
    if (ground && shop && !AL) op = R ? { a1: 0.17, a2: LM - 0.17, z0: Math.max(0.24, lift), z1: DOOR_H - 0.02 } : { a1: 0.14, a2: LM - 0.14, z0: Math.max(PL + (near ? 0.04 : 0), lift), z1: DOOR_H };
    else if (D && !E) { const w = MUD ? (variant === 2 ? 0.085 : 0.07) : variant === 2 ? 0.1 : 0.085, z0 = Math.max(MUD ? 0.22 : 0.17, lift); op = { a1: ac - w, a2: ac + w, z0, z1: z0 + (MUD ? 0.2 : 0.19) }; } // a small opening: no glass, a shutter (mudbrick: 0.15 tall fell under MIN_WINDOW_H, so no ksar wall ever got a window: R14)
    else if (stoneW) op = { a1: ac - 0.07, a2: ac + 0.07, z0: Math.max(ground ? PL + 0.05 : 0.22, lift), z1: (ground ? PL + 0.05 : 0.22) + 0.33 };
    else {
      const f = AL ? (ground ? 0.78 : 0.88) : E ? (variant === 1 ? 1.25 : 1.6) : variant === 1 ? 0.8 : variant === 2 ? 1.15 : 1, z0 = ground ? PL : 0.24;
      op = { a1: ac - (WINDOW_W * f) / 2, a2: ac + (WINDOW_W * f) / 2, z0: Math.max(z0, lift), z1: z0 + WINDOW_H - (variant === 2 ? 0.02 : 0) };
    }
    // Viking: one tiny shuttered opening high under the eave, and many walls have none at all.
    if (V && op && kind === 'window') op = r(11) < 0.55 ? { a1: ac - 0.05, a2: ac + 0.05, z0: FH - 0.31 - (a.tier ? 0.04 : 0), z1: FH - 0.2 - (a.tier ? 0.04 : 0) } : null;
    if ((HAB && !(MET && shop && ground)) || WILD) op = null; // habitat: no cut window, a round viewport is laid on the wall below (a wild den has none at all)
    // (habitat comment continues): no cut window, a round viewport is laid on the wall below
    // Uphill ground over the sill squats the window; too little of it left, and the wall stays blind.
    if (op && op.z1 - op.z0 < MIN_WINDOW_H) op = null;
  }
  const arch = (kind === 'door' && !MET && !E) || (stoneW && kind === 'window'), isDoor = kind === 'door';
  /** Far copy of a window wall: one wall quad with the frame and the glass laid over it (1 and 1.2 cm proud, a recess is invisible at the distances of this copy): 3 quads instead of 9. */
  const ovl = lod && op !== null && kind === 'window';
  const shopWin = near && shop && ground && kind === 'window' && !AL;

  // Plaster: pillowed panels around the opening.
  const piece = (a0: number, a1: number, z0: number, z1: number) => {
    if (a1 - a0 < 0.004 || z1 - z0 < 0.004) return;
    if (near && stoneW) return stoneWall(K, { at: (s, z, o) => Pt(s, 0.012 + o, z), n: N3, u: U3, s0: a0, s1: a1, z0, z1, seed: seed * 211 + arm * 53 + Math.round(a0 * 97) + Math.round(z0 * 61) * 7, row: 0.1, len: 1.15, slot: SLOT.STONEB + owner });
    if (near) return plaster(a0, a1, z0, z1);
    const top = z1 >= FH - 0.001 ? 0.84 : 0.95; // far copy: one flat quad, shaded under the eave and the head beam
    K.quad(Pt(a0, 0, z0), Pt(a1, 0, z0), Pt(a1, 0, z1), Pt(a0, 0, z1), slot, N3, [0.97, 0.97, top, top]);
  };
  if (ext > 0) piece(-ext, 0, zb, FH); // a convex jetty corner: the wall runs on past the cell centre to meet the other wall of the turn
  const k2: ArmFrame | null = a.shell && !stoneW ? { Pt, wn, LM, turn: a.shell.turn, U3, N3 } : null;
  if (k2) {
    const h = op && !ovl ? op : null, hra = h ? (h.a2 - h.a1) / 2 : 0, ham = h ? (h.a1 + h.a2) / 2 : 0, na = lod ? 2 : ARCH;
    wallShell(K, k2, {
      zb, zt: FH, slot, lining: AL ? SLOT.TRIM : SLOT.TIMBER, shade: shAt, sStep: lod ? 9 : K.mid ? 0.4 : 0.2, zStep: lod ? 9 : K.mid ? 0.25 : 0.14, depth: DEP + 0.018, // (the reveals run on past the glass, so no chord or round-corner sag opens a slit beside it)
     
      hole: h ? {
        a1: h.a1, a2: h.a2, z0: h.z0,
        top: arch ? (s) => h.z1 - hra + Math.sqrt(Math.max(0, hra * hra - (s - ham) ** 2)) : () => h.z1,
        cuts: arch ? Array.from({ length: na - 1 }, (_, i) => ham + hra * Math.cos(Math.PI * (1 - (i + 1) / na))) : [],
      } : null,
    });
  } else if (!op || ovl) piece(0, LM, zb, FH);
  else {
    piece(0, op.a1, zb, FH);
    piece(op.a2, LM, zb, FH);
    if (!arch) { piece(op.a1, op.a2, zb, op.z0); piece(op.a1, op.a2, op.z1, FH); }
    else if (!isDoor) piece(op.a1, op.a2, zb, op.z0);
  }

  // Plinth: flat stacked stones (stone.ts) on a recessed dark mortar plane, with a ledge on top.
  if (ground) {
    const spans: [number, number][] = op && (kind === 'door' || kind === 'garage') ? [[0, op.a1], [op.a2, LM]] : [[0, LM]];
    for (const [x0, x1] of spans) {
      if (x1 - x0 < 0.004) continue;
      if (k2) {
        plinth2(K, k2, { s0: x0, s1: x1, top: PL, proud: PO, slot: SLOT.STONEB + owner, seed: seed * 211 + owner * 53, mid: K.mid, lod });
        // the plinth's cut face beside a door or garage: closes the band against the opening
        for (const [se, sg] of [[x1 < LM ? x1 : -1, 1], [x0 > 0 ? x0 : -1, -1]] as const) if (se >= 0) K.quad(Pt(se, -DEP - 0.004, 0), Pt(se, PO + 0.008, 0), Pt(se, PO + 0.008, PL), Pt(se, -DEP - 0.004, PL), SLOT.STONEB + owner, [U3[0] * sg, U3[1] * sg, 0], [0.6, 0.7, 0.8, 0.7]);
        continue;
      }
      if (HAB) { // regolith heaped against the lower wall: a rounded slope (lighter than the ground) from the wall to the soil; the slab runs 0.1 past each cell edge so neighbouring slabs overlap into one continuous berm ring (no wedge gaps at the joins)
        const e0 = x0 === 0 && ext <= 0 ? -0.1 : 0, e1 = x1 === LM ? 0.1 : 0, xa = x0 + e0, xb = x1 + e1;
        const pf: [number, number][] = MET ? (lod || K.mid ? [[-0.01, 0.15], [0.08, 0.06], [0.15, 0]] : [[-0.01, 0.15], [0.05, 0.1], [0.11, 0.03], [0.15, 0]]) : [[-0.01, 0.17], [0.03, 0.135], [0.075, 0.075], [0.125, 0.025], [0.15, 0]];
        for (let q = 0; q + 1 < pf.length; q++) { const [o0, h0] = pf[q]!, [o1, h1] = pf[q + 1]!, nn: V3 = [N3[0] * (h0 - h1), N3[1] * (h0 - h1), o1 - o0]; K.quad(Pt(xa, o0, h0), Pt(xb, o0, h0), Pt(xb, o1, h1), Pt(xa, o1, h1), SLOT.STEP, nn, [0.95 + 0.1 * q / (pf.length - 1), 0.95 + 0.1 * q / (pf.length - 1), 0.95 + 0.1 * (q + 1) / (pf.length - 1), 0.95 + 0.1 * (q + 1) / (pf.length - 1)] as [number, number, number, number]); }
        continue;
      }
      K.quad(Pt(x0, 0, PL), Pt(x1, 0, PL), Pt(x1, PO + 0.008, PL), Pt(x0, PO + 0.008, PL), WILD ? SLOT.WALL + owner : SLOT.STONEB + owner, UP, WILD ? [0.8, 0.8, 0.8, 0.8] : [1, 1, 1.05, 1.05]); // (a den's ledge is earth, in the wall's colour)
      if (MUD) K.quad(Pt(x0, PO, 0), Pt(x1, PO, 0), Pt(x1, PO, PL), Pt(x0, PO, PL), SLOT.WALL + owner, N3, [0.66, 0.66, 0.8, 0.8]); // (mudbrick: a darker earthen footing in the wall's own colour, no pale stone band)
      else if (lod) {
        // Light copy (tier 2, 28+ units away, where a stone is sub-pixel): the plinth as one toned quad, the mean of the stones over the mortar.
        K.quad(Pt(x0, PO, 0), Pt(x1, PO, 0), Pt(x1, PO, PL), Pt(x0, PO, PL), SLOT.STONEB + owner, N3, [0.78, 0.78, 1, 1]);
      } else stoneWall(K, { at: (s, z, o) => Pt(s, PO + o, z), n: N3, u: U3, s0: x0, s1: x1, z0: 0, z1: PL, seed: seed * 211 + arm * 53 + (x0 > 0 ? 1 : 0), row: V ? 0.13 : 0.1, len: V ? 1.35 : 1, slot: SLOT.STONEB + owner, rough: V });
    }
    // Hillside: the stone foundation runs from the floor line down into the ground (the template is cut at the ground in `place`: nothing hangs in the air, no gap), and under an opening
    // that the uphill ground lifted, a stone sill fills what the ground leaves open. The stoop of a door reaches the ground by itself (below).
    if (fd > 0 || lift > 0) {
      const dw = op && kind === 'door' ? [op.a1 - 0.03, op.a2 + 0.03] : null, bands: [number, number, number, number][] = [];
      if (fd > 0) { if (dw) bands.push([0, dw[0]!, -fd, 0], [dw[1]!, LM, -fd, 0]); else bands.push([0, LM, -fd, 0]); }
      if (lift > 0 && op && (kind === 'door' || kind === 'garage')) bands.push([op.a1, op.a2, kind === 'door' ? -fd : 0, lift]);
      bands.forEach(([x0, x1, z0, z1], bi) => {
        if (x1 - x0 < 0.004 || z1 - z0 < 0.004) return;
        if (MUD || HAB) K.quad(Pt(x0, PO, z0), Pt(x1, PO, z0), Pt(x1, PO, z1), Pt(x0, PO, z1), SLOT.WALL + owner, N3, [0.66, 0.66, 0.8, 0.8]);
        else if (lod) K.quad(Pt(x0, PO, z0), Pt(x1, PO, z0), Pt(x1, PO, z1), Pt(x0, PO, z1), SLOT.STONEB + owner, N3, [0.78, 0.78, 1, 1]); // (the same toned stone quad as the plinth above: no grey band at distance)
        else stoneWall(K, { at: (s, z, o) => Pt(s, PO + o, z), n: N3, u: U3, s0: x0, s1: x1, z0, z1, seed: seed * 211 + arm * 53 + 17 + bi, row: 0.1, slot: SLOT.STONEB + owner });
      });
    }
  }

  // Openings.
  if (op) {
    const { a1, a2, z0, z1 } = op;
    const glassSlot = kind === 'door' ? SLOT.DOOR : kind === 'garage' ? SLOT.GARAGE : V ? SLOT.SHUTTER : R ? (shop ? SLOT.SHOPGLASS : SLOT.GLASS) : shop ? SLOT.SHOPGLASS : SLOT.GLASS;
    const gs = R && !E ? 0.5 : 1; // an unglazed opening shows a dark room
    const ra = (a2 - a1) / 2, am = (a1 + a2) / 2, zs = z1 - ra;
    const na = lod ? 2 : ARCH;
    const archPt = (i: number, rad = ra): [number, number] => { const th = Math.PI * (1 - i / na); return [am + rad * Math.cos(th), zs + rad * Math.sin(th)]; };
    if (arch && !k2) {
      for (let i = 0; i < na; i++) {
        const [pa, za] = archPt(i), [pb, zb2] = archPt(i + 1);
        if (near) {
          for (let q = 0; q < 3; q++) {
            const f0 = q / 3, f1 = (q + 1) / 3, a0z = za + (FH - za) * f0, a1z = za + (FH - za) * f1, b0z = zb2 + (FH - zb2) * f0, b1z = zb2 + (FH - zb2) * f1;
            K.quad(Pt(pa, 0, a0z), Pt(pb, 0, b0z), Pt(pb, 0, b1z), Pt(pa, 0, a1z), slot, N3, [shAt(a0z), shAt(b0z), shAt(b1z), shAt(a1z)], [wn(pa, a0z), wn(pb, b0z), wn(pb, b1z), wn(pa, a1z)]);
          }
        } else K.quad(Pt(pa, 0, za), Pt(pb, 0, zb2), Pt(pb, 0, FH), Pt(pa, 0, FH), slot, N3, [0.85, 0.85, 1, 1]);
        const pm = (pa + pb) / 2, zm = (za + zb2) / 2;
        if (!lod) K.quad(Pt(pa, 0, za), Pt(pa, -DEP, za), Pt(pb, -DEP, zb2), Pt(pb, 0, zb2), slot, [(am - pm) * ux, (am - pm) * uy, zs - zm], [0.6, 0.6, 0.6, 0.6]);
      }
    }
    const zSide = arch ? zs : z1;
    // Reveal: the four faces inside the opening (jambs, sill and head).
    const ds = op.z0 === 0 && ground ? [[PL, PO]] : [];
    if (!lod && !k2) K.quad(Pt(a1, 0, z0), Pt(a1, -DEP, z0), Pt(a1, -DEP, zSide), Pt(a1, 0, zSide), slot, U3, [0.6, 0.55, 0.55, 0.6]);
    if (!lod && !k2) K.quad(Pt(a2, 0, z0), Pt(a2, -DEP, z0), Pt(a2, -DEP, zSide), Pt(a2, 0, zSide), slot, neg(U3), [0.6, 0.55, 0.55, 0.6]);
    if (ds.length && !lod && !k2) {
      K.quad(Pt(a1, PO, 0), Pt(a1, 0, 0), Pt(a1, 0, PL), Pt(a1, PO, PL), SLOT.STONEB + owner, U3, [0.6, 0.6, 0.7, 0.7]);
      K.quad(Pt(a2, PO, 0), Pt(a2, 0, 0), Pt(a2, 0, PL), Pt(a2, PO, PL), SLOT.STONEB + owner, neg(U3), [0.6, 0.6, 0.7, 0.7]);
    }
    if (!arch && !lod && !k2) {
      if (z0 > 0) K.quad(Pt(a1, 0, z0), Pt(a2, 0, z0), Pt(a2, -DEP, z0), Pt(a1, -DEP, z0), slot, UP, [0.9, 0.9, 0.8, 0.8]);
      K.quad(Pt(a1, 0, z1), Pt(a2, 0, z1), Pt(a2, -DEP, z1), Pt(a1, -DEP, z1), slot, [0, 0, -1], [0.55, 0.55, 0.45, 0.45]);
    }
    // Glass or door slab, recessed.
    if (kind === 'door') {
      // Oak planks with dark gaps, iron straps and a ring handle, inside the frame.
      const ri = ra - FB, topIn = (x: number) => zs + Math.sqrt(Math.max(0, ri * ri - (x - am) ** 2));
      if (MET) { // airlock hatch: a flat steel leaf in the steel frame, with an inset rounded plate, a round viewport and a hatch wheel; near copies only carry the plate
        K.quad(Pt(a1, -DEP, z0), Pt(a2, -DEP, z0), Pt(a2, -DEP, z1), Pt(a1, -DEP, z1), SLOT.DOOR, N3, [0.85, 0.85, 1, 1]);
        if (!lod) {
          const m = 0.05, o = -DEP + 0.006, hc = (z0 + z1) / 2;
          K.beam(Pt(a1 + m, o, z0 + 0.035), Pt(a2 - m, o, z0 + 0.035), N3, 0.014, 0.01, SLOT.RIB, 1.0, 0.004); K.beam(Pt(a1 + m, o, z1 - 0.045), Pt(a2 - m, o, z1 - 0.045), N3, 0.014, 0.01, SLOT.RIB, 1.0, 0.004);
          for (const x of [a1 + m, a2 - m]) K.beam(Pt(x, o, z0 + 0.035), Pt(x, o, z1 - 0.045), N3, 0.014, 0.01, SLOT.RIB, 1.0, 0.004);
          const wr = 0.036, wz = hc + 0.02, nw = K.mid ? 8 : 14; // viewport
          const vg = Array.from({ length: nw }, (_, i) => Pt(am + wr * Math.cos((i / nw) * Math.PI * 2), o + 0.002, wz + wr * Math.sin((i / nw) * Math.PI * 2)));
          K.fan(vg, Pt(am, o + 0.002, wz), SLOT.GLASS, N3, vg.map(() => 1), 1.1);
          const rg = Array.from({ length: nw }, (_, i) => Pt(am + wr * 1.35 * Math.cos((i / nw) * Math.PI * 2), o + 0.004, wz + wr * 1.35 * Math.sin((i / nw) * Math.PI * 2)));
          for (let i = 0; i < nw; i++) { const j = (i + 1) % nw; K.quad(vg[i]!, vg[j]!, rg[j]!, rg[i]!, SLOT.RIB, N3, [1, 1, 0.9, 0.9]); }
          if (!K.mid) { const hw = Pt(am, o + 0.01, hc - 0.1); K.prism(hw[0], hw[1], 0.034, hw[2] - 0.03, hw[2] + 0.03, SLOT.RIB, 0.012, 1); K.prism(hw[0], hw[1], 0.012, hw[2] - 0.04, hw[2] + 0.04, SLOT.RAIL, 0.004, 1.2); } // the hatch wheel
        }
      } else if (WILD) { // a den mouth: a plain dark opening (no planks, straps, frame or handle)
        K.quad(Pt(a1, -DEP, z0), Pt(a2, -DEP, z0), Pt(a2, -DEP, zs), Pt(a1, -DEP, zs), SLOT.DARK, N3, [0.25, 0.25, 0.3, 0.3]);
        for (let i = 0; i < na; i++) { const [pa, za] = archPt(i), [pb, zb2] = archPt(i + 1); K.tri(Pt(am, -DEP, zs), Pt(pa, -DEP, za), Pt(pb, -DEP, zb2), SLOT.DARK, N3, 0.3, 0.3, 0.3); }
      } else if (E) { // eastern: a sliding wooden door, vertical slats in a dark brown frame (no planks, straps or ring)
        const zt = z1 - FB * 0.5, ns = 7, d6 = -DEP + 0.006;
        K.quad(Pt(a1, -DEP, z0), Pt(a2, -DEP, z0), Pt(a2, -DEP, zt), Pt(a1, -DEP, zt), SLOT.DARK, N3, [0.5, 0.5, 0.6, 0.6]);
        for (let q = 0; q < ns; q++) { const xa = a1 + FB * 0.5 + ((a2 - a1 - FB) * q) / ns + 0.003, xb = a1 + FB * 0.5 + ((a2 - a1 - FB) * (q + 1)) / ns - 0.003, sh = [1, 0.86, 0.95][q % 3]!; K.quad(Pt(xa, d6, z0 + 0.01), Pt(xb, d6, z0 + 0.01), Pt(xb, d6, zt - 0.01), Pt(xa, d6, zt - 0.01), SLOT.DOOR, N3, [sh * 0.8, sh * 0.8, sh, sh]); }
        if (!lod) {
          K.beam(Pt(a1 + 0.004, d6 + 0.004, (z0 + zt) / 2), Pt(a2 - 0.004, d6 + 0.004, (z0 + zt) / 2), N3, 0.014, 0.01, SLOT.RAIL);
          for (const x of [a1 + 0.008, a2 - 0.008]) K.beam(Pt(x, d6 + 0.004, z0 + 0.005), Pt(x, d6 + 0.004, zt - 0.005), N3, 0.014, 0.01, SLOT.RAIL);
          K.beam(Pt(a1 + 0.004, d6 + 0.004, zt - 0.007), Pt(a2 - 0.004, d6 + 0.004, zt - 0.007), N3, 0.014, 0.01, SLOT.RAIL);
          K.beam(Pt(a2 - 0.03, d6 + 0.006, (z0 + zt) / 2 - 0.03), Pt(a2 - 0.03, d6 + 0.006, (z0 + zt) / 2 + 0.03), N3, 0.01, 0.012, SLOT.IRON);
        }
      } else {
      K.quad(Pt(a1, -DEP, z0), Pt(a2, -DEP, z0), Pt(a2, -DEP, zs), Pt(a1, -DEP, zs), SLOT.DOOR, N3, [0.35, 0.35, 0.45, 0.45]);
      for (let i = 0; i < na; i++) { const [pa, za] = archPt(i), [pb, zb2] = archPt(i + 1); K.tri(Pt(am, -DEP, zs), Pt(pa, -DEP, za), Pt(pb, -DEP, zb2), SLOT.DOOR, N3, 0.45, 0.45, 0.45); }
      for (let k = 0; k < 4 && !lod; k++) {
        const xa = am - ri + (k * 2 * ri) / 4 + 0.0015, xb = am - ri + ((k + 1) * 2 * ri) / 4 - 0.0015, sh = [1, 0.88, 0.96, 0.84][k]!;
        K.quad(Pt(xa, -DEP + 0.006, z0), Pt(xb, -DEP + 0.006, z0), Pt(xb, -DEP + 0.006, topIn(xb)), Pt(xa, -DEP + 0.006, topIn(xa)), SLOT.DOOR, N3, [sh * 0.75, sh * 0.75, sh, sh]);
      }
      if (!lod) {
        for (const f of [0.28, 0.72]) K.beam(Pt(am - ri, -DEP + 0.006, zs * f), Pt(am + ri, -DEP + 0.006, zs * f), N3, 0.022, 0.008, SLOT.IRON);
        K.beam(Pt(am + ri * 0.55, -DEP + 0.006, zs * 0.46), Pt(am + ri * 0.55, -DEP + 0.006, zs * 0.56), N3, 0.016, 0.018, SLOT.IRON);
        if (E && shop && ground) { // noren: a short split cloth curtain on a rod over the shop door
          const nw = 4, zt = z1 - 0.045, zl = zt - (z1 - z0) * 0.42;
          K.beam(Pt(a1 - 0.015, 0.03, zt + 0.006), Pt(a2 + 0.015, 0.03, zt + 0.006), N3, 0.014, 0.014, SLOT.TIMBER, 0.8, 0.006);
          for (let q = 0; q < nw; q++) { const xa = a1 + ((a2 - a1) * q) / nw + 0.004, xb = a1 + ((a2 - a1) * (q + 1)) / nw - 0.004, sw = (q % 2 ? 0.9 : 1) * 1.1; K.quad(Pt(xa, 0.032, zl), Pt(xb, 0.032, zl), Pt(xb, 0.032, zt), Pt(xa, 0.032, zt), SLOT.AWNING, N3, [sw * 0.85, sw * 0.85, sw, sw]); }
        }
        if (V) K.quad(Pt(am - 0.022, -DEP + 0.0085, zs * 0.6), Pt(am + 0.022, -DEP + 0.0085, zs * 0.6), Pt(am + 0.022, -DEP + 0.0085, zs * 0.6 + 0.085), Pt(am - 0.022, -DEP + 0.0085, zs * 0.6 + 0.085), SLOT.LAMP, N3, [1, 1, 1, 1]); // firelight through a slit in the door
      }
      }
    } else if (kind === 'garage') {
      const np = 6;
      for (let k = 0; k < (lod ? 1 : np); k++) {
        const xa = a1 + (k * (a2 - a1)) / np, xb = a1 + ((k + 1) * (a2 - a1)) / np, sh = k % 2 ? 0.9 : 1;
        K.quad(Pt(xa, -DEP, z0), Pt(lod ? a2 : xb, -DEP, z0), Pt(lod ? a2 : xb, -DEP, z1), Pt(xa, -DEP, z1), V ? SLOT.DARK : SLOT.GARAGE, N3, V ? [0.7, 0.7, 0.9, 0.9] : [sh * 0.85, sh * 0.85, sh, sh]); // Viking: a wide open boat door, dark inside
      }
      if (V && !lod) { // a faering's bow inside: a rounded stem curling up from the sill, and a gunwale running back into the dark
        const am = (a1 + a2) / 2, pr = (a2 - a1) * 0.22;
        swp([Pt(am - pr, -DEP - 0.01, z0 + 0.02), Pt(am - pr * 0.4, -DEP - 0.005, z0 + 0.035), Pt(am, -DEP - 0.002, z0 + 0.09), Pt(am, -DEP + 0.004, z0 + 0.15)], 0.017, SLOT.TIMBER);
        swp([Pt(am - pr, -DEP - 0.01, z0 + 0.02), Pt(am - pr * 0.4, -DEP + 0.04, z0 + 0.04), Pt(am - pr * 0.2, -DEP + 0.1, z0 + 0.075)], 0.014, SLOT.TIMBER);
        swp([Pt(am - pr, -DEP - 0.01, z0 + 0.02), Pt(am - pr * 1.6, -DEP + 0.04, z0 + 0.04), Pt(am - pr * 1.8, -DEP + 0.1, z0 + 0.075)], 0.014, SLOT.TIMBER);
      }
    } else if (ovl) {
      K.quad(Pt(a1, 0.006, z0), Pt(a2, 0.006, z0), Pt(a2, 0.006, z1), Pt(a1, 0.006, z1), E ? SLOT.RAIL : AL ? SLOT.TRIM : SLOT.TIMBER, N3);
      K.quad(Pt(a1 + FB, 0.012, z0 + FB), Pt(a2 - FB, 0.012, z0 + FB), Pt(a2 - FB, 0.012, z1 - FB), Pt(a1 + FB, 0.012, z1 - FB), glassSlot, N3, [0.9 * gs, 0.9 * gs, gs, gs]);
      if (E) { // far lattice: three vertical bars and two rails over the paper
        const bw = 0.012;
        for (let i = 1; i <= 3; i++) { const x = a1 + ((a2 - a1) * i) / 4; K.quad(Pt(x - bw, 0.016, z0 + FB), Pt(x + bw, 0.016, z0 + FB), Pt(x + bw, 0.016, z1 - FB), Pt(x - bw, 0.016, z1 - FB), SLOT.RAIL, N3); }
        for (const f of [1 / 3, 2 / 3]) { const zt = z0 + (z1 - z0) * f; K.quad(Pt(a1 + FB, 0.016, zt - bw), Pt(a2 - FB, 0.016, zt - bw), Pt(a2 - FB, 0.016, zt + bw), Pt(a1 + FB, 0.016, zt + bw), SLOT.RAIL, N3); }
      }
    } else K.quad(Pt(a1, -DEP, z0), Pt(a2, -DEP, z0), Pt(a2, -DEP, z1), Pt(a1, -DEP, z1), glassSlot, N3, [0.9 * gs, 0.9 * gs, gs, gs]);

    if (!lod && !WILD) {
      const tb = E ? SLOT.RAIL : AL ? SLOT.TRIM : SLOT.TIMBER, o0 = -0.012; // eastern: dark-brown wood frames and lattice, not black
      // Frame lining the opening: full-height jambs, head and sill between them.
      const oc = o0 + 0.008, fr = shopWin ? 0.036 : E ? 0.006 : AL ? 0.009 : 0.026, jb = shopWin ? fr * 0.8 : FB / 2;
      swp(ln(a1 + jb, oc, z0, a1 + jb, zSide), fr, tb);
      swp(ln(a2 - jb, oc, z0, a2 - jb, zSide), fr, tb);
      if (arch) {
        swp(Array.from({ length: ARCH + 1 }, (_, i) => { const [pa, za] = archPt(i, ra - FB / 2); return Pt(pa, oc, za); }), fr, tb);
        // Stone surround round the arch, then the step.
        roll(K, Array.from({ length: ARCH + 1 }, (_, i) => { const [pa, za] = archPt(i, ra + 0.012); return Pt(pa, 0, za); }), null, V ? 0.024 : 0.018, -0.1, Math.PI + 0.1, V ? SLOT.AWNINGB + owner : SLOT.STONEB + owner, (_i, phi) => 0.9 + 0.3 * Math.sin(phi), false, N3, 0, true); // fine: a door arch stays round at tier 1
        if (isDoor) bx(a1 - 0.03, a2 + 0.03, 0, 0.055, -fd, 0.092, SLOT.STEP, 0.95);
        if (isDoor) bx(a1 - 0.012, a2 + 0.012, 0, 0.03, 0.092, 0.114, SLOT.STEP, 1.02);
        // A door above a lower street: more treads, each lower and deeper, stand on the ground (cut at the ground in `place`; the ones below it vanish).
        for (let i = 1; isDoor && fd > 0 && i * STOOP_RISE < fd + 0.1 && 0.092 - STOOP_RISE * i > -fd + 0.005; i++) bx(a1 - 0.03 - 0.008 * i, a2 + 0.03 + 0.008 * i, 0, 0.055 + 0.06 * i, -fd, 0.092 - STOOP_RISE * i, SLOT.STEP, 0.95 - 0.02 * i);
      } else {
        const fe = k2 ? jb - fr * 0.5 : FB; // (kit2: head and sill run into the jambs, no notch at the corners)
        swp(ln(a1 + fe, oc, z1 - fr * 0.8, a2 - fe, z1 - fr * 0.8), fr, tb);
        if (E && isDoor) { // eastern sliding door: a stone step and a heavy dark lintel over the square frame
          bx(a1 - 0.03, a2 + 0.03, 0, 0.055, -fd, 0.092, SLOT.STEP, 0.95);
          K.beam(Pt(a1 - 0.02, 0.004, z1 + 0.012), Pt(a2 + 0.02, 0.004, z1 + 0.012), N3, 0.034, 0.03, tb, 0.9, 0.012);
        }
        if (kind === 'window') swp(ln(a1 + fe, oc, z0 + fr * 0.6, a2 - fe, z0 + fr * 0.6), fr * 1.15, tb);
        if (shopWin) K.beam(Pt(a1 - 0.03, 0.0, z0 - 0.034), Pt(a2 + 0.03, 0.0, z0 - 0.034), N3, 0.05, 0.062, MET ? SLOT.RIB : SLOT.STONEB + owner, MET ? 0.7 : 1.05, 0.018);
      }
      if (kind === 'window' && !V) {
        // Mullions (a vertical bar per ~0.14 m, one transom).
        const nm = E ? Math.max(3, Math.round((a2 - a1) / 0.07)) : AL ? 1 : Math.max(1, Math.round((a2 - a1) / (shopWin ? 0.13 : 0.17)) - 1), mr = E ? 0.0035 : shopWin ? 0.011 : AL ? 0.006 : 0.009;
        if (K.mid && E) { // mid tier: the lattice as flat bars (two vertical, two rails)
          const bw = 0.007;
          for (let i = 1; i <= 2; i++) { const x = a1 + ((a2 - a1) * i) / 3; K.quad(Pt(x - bw, -DEP + 0.004, z0 + FB), Pt(x + bw, -DEP + 0.004, z0 + FB), Pt(x + bw, -DEP + 0.004, z1 - FB), Pt(x - bw, -DEP + 0.004, z1 - FB), tb, N3); }
          for (const f of [1 / 3, 2 / 3]) { const zt = z0 + (z1 - z0) * f; K.quad(Pt(a1 + FB, -DEP + 0.004, zt - bw), Pt(a2 - FB, -DEP + 0.004, zt - bw), Pt(a2 - FB, -DEP + 0.004, zt + bw), Pt(a1 + FB, -DEP + 0.004, zt + bw), tb, N3); }
        }
        if (!K.mid && (!R || E)) { // tier 1 has no mullions (and an unglazed opening has no bars)
          for (let i = 1; i <= nm; i++) { const x = a1 + ((a2 - a1) * i) / (nm + 1); swp(ln(x, -DEP + 0.002, z0 + FB, x, z1 - FB, 2), mr, tb); }
          const zm = shopWin ? z0 + (z1 - z0) * 0.64 : (z0 + z1) / 2;
          if (E) for (const f of [1 / 3, 2 / 3]) { const zt = z0 + (z1 - z0) * f; swp(ln(a1 + FB, -DEP + 0.002, zt, a2 - FB, zt, 4), mr, tb); } // 4 x 3 lattice
          else if (AL) for (const f of [1 / 3, 2 / 3]) { const zt = z0 + (z1 - z0) * f; swp(ln(a1 + FB, -DEP + 0.002, zt, a2 - FB, zt, 4), mr, tb); } // 2 x 3 small panes
          else swp(ln(a1 + FB, -DEP + 0.002, zm, a2 - FB, zm, 4), mr, tb);
        }
        if (MUD && !shop && !lod && !K.mid) { // a whitewashed lime surround (jambs, lintel and a sill) round the dark opening
          const fw = 0.026, so = 0.004, sl = SLOT.STONEB + owner;
          K.beam(Pt(a1 - fw * 0.5, so, z0 - 0.01), Pt(a1 - fw * 0.5, so, z1 + fw * 0.5), N3, fw, 0.02, sl, 1, 0.008); K.beam(Pt(a2 + fw * 0.5, so, z0 - 0.01), Pt(a2 + fw * 0.5, so, z1 + fw * 0.5), N3, fw, 0.02, sl, 1, 0.008);
          K.beam(Pt(a1 - fw, so, z1 + fw * 0.5), Pt(a2 + fw, so, z1 + fw * 0.5), N3, fw, 0.02, sl, 1, 0.008); K.beam(Pt(a1 - fw, so, z0 - 0.012), Pt(a2 + fw, so, z0 - 0.012), N3, 0.02, 0.03, sl, 1, 0.008);
        }
        if (MUD && !shop && r(5) < 0.4) { // a carved wooden grille: turned spindles across the opening, a dark room behind
          const ns = Math.max(3, Math.round((a2 - a1) / 0.03));
          for (let i = 0; i <= ns; i++) { const x = a1 + ((a2 - a1) * i) / ns; K.beam(Pt(x, 0.004, z0 + 0.004), Pt(x, 0.004, z1 - 0.004), N3, 0.013, 0.02, tb, 0.85, 0.004); }
          K.beam(Pt(a1, 0.004, (z0 + z1) / 2), Pt(a2, 0.004, (z0 + z1) / 2), N3, 0.014, 0.024, tb, 0.85, 0.004);
        } else if (D && !shop && !E) {
          // Plank shutters on iron hinges: both leaves swung open against the wall (a dark room behind), or closed across the opening, a bar over them; one in three is ajar.
          const st = r(5), open = st < 0.45, ajar = !open && st < 0.65, tl = (r(6) - 0.5) * 0.016, hw = (a2 - a1) / 2;
          const leaf = (x0: number, x1: number, lean: number) => { for (let q = 0; q < 2; q++) { const xa = x0 + ((x1 - x0) * q) / 2 + (x1 > x0 ? 0.003 : -0.003), xb = x0 + ((x1 - x0) * (q + 1)) / 2 - (x1 > x0 ? 0.003 : -0.003), sh = q ? 0.9 : 1; K.beam(Pt((xa + xb) / 2 + lean, 0.006, z0 - 0.008), Pt((xa + xb) / 2 - lean, 0.006, z1 + 0.008), N3, Math.abs(xb - xa), 0.018, SLOT.SHUTTER, sh, 0.008); } };
          if (open) { leaf(a1 - 0.002 - 2 * hw * 0.5, a1 - 0.002, tl); leaf(a2 + 0.002, a2 + 0.002 + 2 * hw * 0.5, tl); }
          else { if (ajar) leaf(a1 - 0.002 - 2 * hw * 0.5, a1 - 0.002, tl); else leaf(a1 + 0.004, am - 0.002, 0); leaf(am + 0.002, a2 - 0.004, 0); if (!ajar) K.beam(Pt(a1 - 0.012, 0.022, (z0 + z1) / 2), Pt(a2 + 0.012, 0.022, (z0 + z1) / 2), N3, 0.022, 0.014, SLOT.TIMBER, 0.95, 0.006); }
        } else if (!shop && variant === 1 && !stoneW && !R && !a.shell) {
          // Shutters: broad leaves, each a few degrees off true (the right one swings a little out at the top).
          const tl = (r(5) - 0.5) * 0.02, tr = (r(6) - 0.5) * 0.02;
          K.beam(Pt(a1 - 0.045 + tl, 0.004, z0 - 0.01), Pt(a1 - 0.045 - tl, 0.004, z1 + 0.01), N3, 0.062, 0.022, SLOT.SHUTTER, 1, 0.014);
          K.beam(Pt(a2 + 0.045 + tr, 0.004, z0 - 0.01), Pt(a2 + 0.045 - tr, 0.004, z1 + 0.01), N3, 0.062, 0.022, SLOT.SHUTTER, 1, 0.014);
        } else if (!shop && variant === 2 && !R && !(k2 && ground)) K.beam(Pt(a1 - 0.02, 0, z0 - 0.014), Pt(a2 + 0.02, 0, z0 - 0.014), N3, 0.028, 0.04, SLOT.STONEB + owner, 1.0);
        // Flower box under an upper-floor window: a timber box with domed foliage and a few blooms.
        if (!ground && !shop && variant !== 2 && r(3) < 0.5 && !stoneW && !R && !a.shell) {
          const zc = z0 - 0.045, w0 = a1 - 0.005, w1 = a2 + 0.005;
          K.beam(Pt(w0, 0.0, zc), Pt(w1, 0.0, zc), N3, 0.07, 0.058, SLOT.TIMBER, 0.95, 0.016);
          const nb = Math.max(4, Math.round((w1 - w0) / 0.06));
          for (let i = 0; i < nb; i++) {
            const sc = w0 + 0.025 + ((w1 - w0 - 0.05) * i) / (nb - 1), id = seed * 313 + arm * 17 + i;
            dome(K, Pt(sc, 0.05, zc + 0.05), U3, N3, 0.034, 0.03, 0.026, id, 1.9, SLOT.LEAF);
            if (rnd(id, 7) < 0.55) dome(K, Pt(sc + 0.012, 0.075, zc + 0.062), U3, N3, 0.014, 0.014, 0.012, id + 99, 1.9, SLOT.BLOOM);
          }
        }
      } else if (kind === 'garage') {
        for (const f of [0.32, 0.68]) K.beam(Pt(a1 + FB, -DEP, z1 * f), Pt(a2 - FB, -DEP, z1 * f), N3, 0.03, 0.018, SLOT.RIB);
      }
    } else if (kind !== 'door' && !ovl) {
      // Light copy: the frame as four flat timber strips round the glass.
      const o = -0.003, tb = AL ? SLOT.TRIM : SLOT.TIMBER;
      K.quad(Pt(a1, o, z0), Pt(a1 + FB, o, z0), Pt(a1 + FB, o, z1), Pt(a1, o, z1), tb, N3);
      K.quad(Pt(a2 - FB, o, z0), Pt(a2, o, z0), Pt(a2, o, z1), Pt(a2 - FB, o, z1), tb, N3);
      K.quad(Pt(a1 + FB, o, z1 - FB), Pt(a2 - FB, o, z1 - FB), Pt(a2 - FB, o, z1), Pt(a1 + FB, o, z1), tb, N3);
      K.quad(Pt(a1 + FB, o, z0), Pt(a2 - FB, o, z0), Pt(a2 - FB, o, z0 + FB), Pt(a1 + FB, o, z0 + FB), tb, N3);
    }
  }

  // Habitat (R12): a round viewport with a metal ring on some walls, and a deep rounded airlock surround round the door (white frame, orange hatch inside).
  if (MET && kind === 'window' && !(shop && ground) && r(12) < 0.8) { // Red Dust: a lit strip window, a dark steel frame round a wide band of cool blue glass with a centre mullion
    const zc = FH * 0.56, hw = 0.15, hh = 0.04, o1 = 0.006;
    K.quad(Pt(ac - hw - 0.02, 0.004, zc - hh - 0.02), Pt(ac + hw + 0.02, 0.004, zc - hh - 0.02), Pt(ac + hw + 0.02, 0.004, zc + hh + 0.02), Pt(ac - hw - 0.02, 0.004, zc + hh + 0.02), SLOT.DARK, N3, [0.8, 0.8, 0.8, 0.8]);
    K.quad(Pt(ac - hw, o1, zc - hh), Pt(ac + hw, o1, zc - hh), Pt(ac + hw, o1, zc + hh), Pt(ac - hw, o1, zc + hh), SLOT.GLASS, N3, [1.25, 1.25, 1.4, 1.4]);
    if (!lod) K.quad(Pt(ac - 0.006, 0.008, zc - hh), Pt(ac + 0.006, 0.008, zc - hh), Pt(ac + 0.006, 0.008, zc + hh), Pt(ac - 0.006, 0.008, zc + hh), SLOT.DARK, N3, [0.8, 0.8, 0.8, 0.8]);
    if (!lod) for (const [x0, w] of [[-0.09, 0.03], [-0.03, 0.012]] as const) K.quad(Pt(ac + x0, o1 + 0.002, zc - hh), Pt(ac + x0 + w, o1 + 0.002, zc - hh), Pt(ac + x0 + w + 0.05, o1 + 0.002, zc + hh), Pt(ac + x0 + 0.05, o1 + 0.002, zc + hh), SLOT.TRIM, N3, [0.75, 0.75, 0.9, 0.9]); // reflection streaks on the glass
  }
  if (MET && near && isDoor && op) { // airlock surround: a steel frame, a warning-stripe lintel, a keypad with a status light, an orange sill
    const { a1: h1, a2: h2, z1: hz1 } = op, w = 0.05, dp = 0.07;
    K.beam(Pt(h1 - 0.02, 0, 0), Pt(h1 - 0.02, 0, hz1 + 0.02), N3, w, dp, SLOT.RIB, 1.0, 0.022);
    K.beam(Pt(h2 + 0.02, 0, 0), Pt(h2 + 0.02, 0, hz1 + 0.02), N3, w, dp, SLOT.RIB, 1.0, 0.022);
    K.beam(Pt(h1 - 0.045, 0, hz1 + 0.03), Pt(h2 + 0.045, 0, hz1 + 0.03), N3, 0.07, dp, SLOT.RIB, 1.0, 0.024);
    if (!lod) { const ns = 7, x0 = h1 - 0.03, x1 = h2 + 0.03, sw = (x1 - x0) / ns, zs0 = hz1 + 0.008, zs1 = hz1 + 0.053; // hazard stripes along the lintel face (leaning bars, orange and dark)
      for (let i = 0; i < ns; i += 1) { const xa = x0 + i * sw; K.quad(Pt(xa, dp / 2 + 0.003, zs0), Pt(xa + sw * 0.55, dp / 2 + 0.003, zs0), Pt(xa + sw * 0.55 + 0.02, dp / 2 + 0.003, zs1), Pt(xa + 0.02, dp / 2 + 0.003, zs1), SLOT.AWNING, N3, [1.1, 1.1, 1.1, 1.1]); } }
    if (!lod) { const kx = h2 + 0.11, kz = hz1 * 0.5; // keypad plate and a status light
      K.beam(Pt(kx, 0.0, kz - 0.03), Pt(kx, 0.0, kz + 0.03), N3, 0.05, 0.02, SLOT.RIB, 0.55, 0.008);
      for (let q = 0; q < 3; q++) K.beam(Pt(kx - 0.012, 0.012, kz - 0.016 + q * 0.014), Pt(kx + 0.012, 0.012, kz - 0.016 + q * 0.014), N3, 0.008, 0.006, SLOT.RIB, 1.0, 0.002);
      const lp = Pt(kx, 0.014, kz + 0.044); K.prism(lp[0], lp[1], 0.009, lp[2] - 0.006, lp[2] + 0.006, SLOT.LAMP, 0.004, 1.4);
    }
    K.beam(Pt(h1 - 0.03, 0.006, 0.02), Pt(h2 + 0.03, 0.006, 0.02), N3, 0.03, dp * 0.8, SLOT.AWNING, 1, 0.012); // orange sill ramp
  }
  if (MET && near && !K.mid && shop && ground && kind === 'window') { // lab frontage: a tidy conduit pair (steel and orange) along the head of the glazing, on brackets
    const cz = FH - 0.11;
    swp(ln(0.02, 0.03, cz, LM - 0.02, cz, 5), 0.016, SLOT.RIB, 1.0); swp(ln(0.02, 0.03, cz - 0.04, LM - 0.02, cz - 0.04, 5), 0.011, SLOT.AWNING, 1.0);
    for (const q of [0.1, LM / 2, LM - 0.1]) K.beam(Pt(q, 0.0, cz - 0.05), Pt(q, 0.0, cz + 0.02), N3, 0.02, 0.03, SLOT.RIB, 0.6, 0.006);
  }
  if (MET && near && !K.mid && kind !== 'garage' && rnd(seed * 5 + owner, 41) < 0.4) { // external ribs: a truss frame of aluminium ribs up the wall (on some modules)
    for (const sx of [0.12, LM - 0.1]) if (!op || sx < op.a1 - 0.05 || sx > op.a2 + 0.05) K.beam(Pt(sx, 0.02, zb + 0.02), Pt(sx, 0.02, FH - 0.06), N3, 0.03, 0.03, SLOT.RIB, 1.08, 0.012);
  }
  if (MET && near && !K.mid && kind !== 'door' && kind !== 'garage' && !(shop && ground)) { // wall bands: a dark or orange accent stripe a third of the way up (the colour is the building's)
    const dark = rnd(seed * 7, 40) < 0.4, bz = ground ? 0.3 : 0.28;
    for (let i = 0; i < 3; i++) { const sa = (-ext) + ((LM + ext) * i) / 3, sb = (-ext) + ((LM + ext) * (i + 1)) / 3; K.quad(Pt(sa, 0.005, bz), Pt(sb, 0.005, bz), Pt(sb, 0.005, bz + 0.045), Pt(sa, 0.005, bz + 0.045), dark ? SLOT.RIB : SLOT.AWNING, N3, [dark ? 0.55 : 1.05, dark ? 0.55 : 1.05, dark ? 0.55 : 1.05, dark ? 0.55 : 1.05]); }
  }

  // Timber frame: head beam and knee braces here; one post per junction (at the cell centre, below).
  const tb = SLOT.TIMBER;
  // Jetty: the floor stands out over a moulded bressummer (a rounded beam along the foot of the wall), its soffit boards, and the rounded joist ends under them.
  if (jet > 0) {
    const Pr = (s: number, o: number, z: number): V3 => Pt(s, o - jet, z), s0 = a.turn ? -ext : 0;
    K.quad(Pr(s0, 0, 0), Pr(LM, 0, 0), Pr(LM, jet, 0), Pr(s0, jet, 0), SLOT.TIMBER, [0, 0, -1], [0.55, 0.55, 0.62, 0.62]);
    if (!lod) {
      const sh = (_i: number, phi: number) => 0.78 + 0.32 * Math.sin(phi);
      roll(K, [Pr(-ext, jet, 0.046), Pr(LM / 2, jet, 0.046), Pr(LM, jet, 0.046)], null, 0.044, -0.1, Math.PI + 0.1, tb, sh, false, N3, 0);
      roll(K, [Pr(-ext, jet, 0.104), Pr(LM / 2, jet, 0.104), Pr(LM, jet, 0.104)], null, 0.017, -0.1, Math.PI + 0.1, tb, sh, false, N3, 0); // the bead above it
      if (!K.mid) for (const sj of [LM * 0.2, LM * 0.55, LM * 0.9]) roll(K, [Pr(sj, 0.0, -0.004), Pr(sj, jet * 0.55, -0.004), Pr(sj, jet, -0.004)], null, 0.014, -0.1, Math.PI + 0.1, tb, sh, false, [0, 0, -1], 0);
    }
  }
  // Daub on a footing: a dark sill beam along the foot of the wall (broken at a door).
  if (D && !E && !MUD && !lod && ground && kind !== 'blind') for (const [x0, x1] of (op && isDoor ? [[0, op.a1 - 0.03], [op.a2 + 0.03, LM]] : [[0, LM]]) as [number, number][]) if (x1 - x0 > 0.02) swp(ln(x0, 0.004, PL + 0.026, x1, PL + 0.026, 3), 0.02, tb);
  // Timber framing over the plaster (Hearthmoor): thin rounded beams on the wall, kept clear of the opening: close studding, a rail with braces, or a cross.
  if (a.frame && !stoneW && !lod && !K.mid && kind !== 'blind') {
    const sh = (_i: number, phi: number) => 0.78 + 0.32 * Math.sin(phi), fz0 = zb + 0.02, fz1 = FH - HEAD_H - 0.03, fr = 0.0105, clear = (x: number) => !op || x < op.a1 - 0.045 || x > op.a2 + 0.045;
    const stud = (x: number, z0: number, z1: number) => { if (clear(x) && z1 - z0 > 0.05) roll(K, ln(x, 0.004, z0, x, z1, 2), null, fr, -0.1, Math.PI + 0.1, SLOT.TIMBER, sh, false, N3, 0); };
    const diag = (x0: number, z0: number, x1: number, z1: number) => { if (clear(x0) && clear(x1)) roll(K, ln(x0, 0.004, z0, x1, z1, 4), null, fr * 1.15, -0.1, Math.PI + 0.1, SLOT.TIMBER, sh, false, N3, 0); };
    const zm = (fz0 + fz1) / 2;
    // The clear stretches of the wall either side of the opening; braces stay inside one of them, so nothing crosses a window.
    const spans: [number, number][] = op ? [[0, op.a1 - 0.045], [op.a2 + 0.045, LM]] : [[0, LM]];
    if (a.frame === 1) { for (let x = 0.07; x < LM - 0.03; x += 0.095) stud(x, fz0, fz1); }
    else {
      for (const [x0, x1] of spans) {
        const w = x1 - x0;
        if (w < 0.1) continue;
        if (a.frame === 2) roll(K, ln(Math.max(0.02, x0), 0.004, zm, Math.min(LM - 0.02, x1), zm, 3), null, fr, -0.1, Math.PI + 0.1, SLOT.TIMBER, sh, false, N3, 0);
        if (a.frame === 2) { diag(x0 + 0.03, zm, x1 - 0.03, fz0 + 0.04); if (w > 0.3) diag(x1 - 0.03, zm, x0 + 0.03, fz1 - 0.03); }
        else { diag(x0 + 0.03, fz0 + 0.03, x1 - 0.03, fz1 - 0.03); if (w > 0.2) diag(x1 - 0.03, fz0 + 0.03, x0 + 0.03, fz1 - 0.03); }
      }
      if (!op) stud(LM * 0.5, fz0, fz1);
    }
  }
  if (band0) {
    // Tower band (every second floor): a thick rounded stone course in place of the timber head beam.
    if (lod) K.quad(Pt(0, 0.004, FH - HEAD_H * 1.4), Pt(LM, 0.004, FH - HEAD_H * 1.4), Pt(LM, 0.004, FH), Pt(0, 0.004, FH), SLOT.STONEB + owner, N3, [1.1, 1.1, 1.1, 1.1]);
    else stoneWall(K, { at: (s, z, o) => Pt(s, 0.006 + o, z), n: N3, u: U3, s0: -ext, s1: LM, z0: FH - HEAD_H * 1.5, z1: FH - 0.004, seed: seed * 313 + arm * 29 + 7, row: HEAD_H * 1.5, len: 1.2, slot: SLOT.STONEB + owner });
  } else if (!lod) {
    const hz = FH - HEAD_H / 2 - 0.02; // the head beam stays under the roof slab at the eave
    if (MET) { swp(ln(-ext, 0, FH - 0.03, LM, FH - 0.03, 6), 0.03, SLOT.RIB, 1.12); if (!K.mid) swp(ln(-ext, 0, FH - 0.085, LM, FH - 0.085, 6), 0.014, SLOT.DARK, 0.9); // Red Dust: a thick aluminium rim ring under the lid with a graphite groove below
    } else if (HAB) swp(ln(-ext, 0, FH - 0.03, LM, FH - 0.03, 6), 0.016, SLOT.RIB, 1.05); // habitat: a thin aluminium ring where the dome meets the wall
    if (MUD || HAB) { // mudbrick: no timber band; round palm-trunk beam ends stick out under the roof line
      if (MUD && !WILD && !K.mid) for (let i = 0; i < 4; i++) { const sx = 0.09 + i * 0.2 + (r(20 + i) - 0.5) * 0.03; if (sx < LM - 0.03) K.beam(Pt(sx, 0, hz - 0.017), Pt(sx, 0, hz + 0.017), N3, 0.034, 0.03 + 0.01 * r(30 + i), tb, 0.9, 0.012); }
      if (MUD && !WILD && !K.mid && isDoor && op) K.beam(Pt(op.a1 - 0.05, 0.004, op.z1 + 0.012), Pt(op.a2 + 0.05, 0.004, op.z1 + 0.012), N3, 0.034, 0.03, tb, 0.9, 0.012); // palm-wood lintel over the arched door
    } else if (k2) { // one head beam per storey (the storey band), mitred round turns
      band(K, k2, 0, LM, FH - 0.031, 0.027, 0.031, tb, 1, K.mid ? 2 : 6); // (ends on the floor line: no sliver of plaster above it, and nothing poking into the storey above)
    } else swp(ln(-ext, 0, hz, LM, hz, 6), E ? 0.024 : AL ? 0.016 : 0.027, tb); // (alpine: a slim head beam, not a log; eastern: the eave beam, kamoi)
    const wide = op && (kind === 'garage' || (shop && ground && kind === 'window'));
    if (flush && !wide && r(1) < 0.6 && !K.mid && !extras().clad && !V && !MUD && !HAB && !E) {
      const bh = 0.17, zt = FH - HEAD_H + (k2 ? 0.018 : 0);
      swp([Pt(0.062, 0, zt - bh - 0.03), Pt(0.062 + bh, 0, zt - 0.03)], 0.017, tb);
    }
  } else if (E && !WILD) { // eastern far copy: the timber read in flat quads (dark eave beam, two edge posts, a plank skirt that skips the door), so the walls are not plain cream at overview distance
    const d = SLOT.RAIL, sk = op && (kind === 'door' || kind === 'garage') ? [[0, op.a1], [op.a2, LM]] as [number, number][] : [[0, LM]] as [number, number][];
    K.quad(Pt(0, 0.004, FH - HEAD_H * 1.1), Pt(LM, 0.004, FH - HEAD_H * 1.1), Pt(LM, 0.004, FH), Pt(0, 0.004, FH), d, N3, [0.85, 0.85, 0.8, 0.8]);
    for (const [x0, x1] of [[-ext, 0.03], [LM - 0.03, LM]] as [number, number][]) K.quad(Pt(x0, 0.004, zb), Pt(x1, 0.004, zb), Pt(x1, 0.004, FH), Pt(x0, 0.004, FH), d, N3, [0.9, 0.9, 0.85, 0.85]);
    if (ground) for (const [x0, x1] of sk) if (x1 - x0 > 0.02) K.quad(Pt(x0, 0.004, zb), Pt(x1, 0.004, zb), Pt(x1, 0.004, EZ), Pt(x0, 0.004, EZ), SLOT.TRIM, N3, [0.8, 0.8, 0.9, 0.9]);
    if (!ground || kind !== 'door') K.quad(Pt(0, 0.004, EZ), Pt(LM, 0.004, EZ), Pt(LM, 0.004, EZ + 0.02), Pt(0, 0.004, EZ + 0.02), d, N3, [0.9, 0.9, 0.9, 0.9]);
  } else if (!MUD && !HAB && !E) {
    K.quad(Pt(0, 0.003, FH - HEAD_H), Pt(LM, 0.003, FH - HEAD_H), Pt(LM, 0.003, FH), Pt(0, 0.003, FH), tb, N3);
  }
  // The Bay's life at the wall: shutters, a flower box or a little awning at a window, a hood over a door. Bold boxes, the same at every distance.
  if (twin && op) { // the second window: glass, frame and one mullion each way, proud of the plaster
    const { z0, z1 } = op, b1 = LM * 0.73 - WINDOW_W * 0.42, b2 = LM * 0.73 + WINDOW_W * 0.42, pane = (s0: number, s1: number, y0: number, y1: number, o: number, sl: number, sh: number) => K.quad(Pt(s0, o, y0), Pt(s1, o, y0), Pt(s1, o, y1), Pt(s0, o, y1), sl, N3, [sh, sh, sh, sh]);
    pane(b1 - FB, b2 + FB, z0, z1, 0.008, SLOT.TIMBER, 0.95);
    pane(b1, b2, z0 + FB, z1 - FB, 0.012, SLOT.GLASS, 1);
    if (!lod) { const m = (b1 + b2) / 2, zm = z0 + (z1 - z0) * 0.6; pane(m - 0.008, m + 0.008, z0 + FB, z1 - FB, 0.016, SLOT.TIMBER, 0.9); pane(b1, b2, zm - 0.007, zm + 0.007, 0.016, SLOT.TIMBER, 0.9); }
  }
  if (cosy && op && !shop && kind === 'window') for (const [a1, a2] of twin ? [[op.a1, op.a2], [LM * 0.73 - WINDOW_W * 0.42, LM * 0.73 + WINDOW_W * 0.42]] as const : [[op.a1, op.a2]] as const) {
    if (ovl) continue;
    const pick = r(3), { z0, z1 } = op;
    if (pick < 0.45 && a1 > 0.08 && a2 < LM - 0.08) for (const [s0, s1] of [[a1 - 0.085, a1 - 0.012], [a2 + 0.012, a2 + 0.085]] as [number, number][]) bx(s0, s1, 0, 0.032, z0 - 0.012, z1 + 0.012, SLOT.SHUTTER, 1, 'b');
    else if (pick < 0.68) {
      bx(a1 - 0.015, a2 + 0.015, 0, 0.085, z0 - 0.085, z0 - 0.015, SLOT.TIMBER, 0.95, '');
      bx(a1, a2, 0.01, 0.08, z0 - 0.02, z0 + 0.035, SLOT.LEAF, 1.05, 'b');
      if (!lod) for (const f of [0.2, 0.55, 0.85]) bx(a1 + (a2 - a1) * f - 0.022, a1 + (a2 - a1) * f + 0.022, 0.04, 0.095, z0 + 0.005, z0 + 0.055, SLOT.BLOOM, 1.1, 'b');
    } else if (pick < 0.82) K.quad(Pt(a1 - 0.03, -0.006, z1 + 0.075), Pt(a2 + 0.03, -0.006, z1 + 0.075), Pt(a2 + 0.03, 0.13, z1 + 0.005), Pt(a1 - 0.03, 0.13, z1 + 0.005), SLOT.AWNINGB + owner, [nx * 0.5, ny * 0.5, 1], [1, 1, 1.08, 1.08]);
    bx(a1 - 0.025, a2 + 0.025, 0, 0.045, z0 - 0.022, z0 + 0.004, SLOT.STONEB + owner, 1.1, 'b'); // a chunky sill
  }
  if (cosy && op && !shop && kind === 'door' && !a.porch) {
    const x0 = op.a1 - 0.07, x1 = op.a2 + 0.07, zb0 = DOOR_H + 0.07, zt0 = DOOR_H + 0.17, o1 = 0.19;
    const roof: [V3, V3, V3, V3] = [Pt(x0, -0.006, zt0), Pt(x1, -0.006, zt0), Pt(x1, o1, zb0), Pt(x0, o1, zb0)];
    K.quad(...roof, SLOT.ROOF + owner, [nx * 0.5, ny * 0.5, 1], [0.9, 0.9, 1.05, 1.05]);
    if (!lod) K.quad(...roof, SLOT.TIMBER, [-nx * 0.5, -ny * 0.5, -1], [0.55, 0.55, 0.65, 0.65]);
    bx(x0, x1, o1 - 0.03, o1, zb0 - 0.03, zb0, SLOT.TIMBER, 1, '');
    if (!lod) for (const s of [x0 + 0.02, x1 - 0.045]) K.beam(Pt(s + 0.012, 0.0, DOOR_H - 0.07), Pt(s + 0.012, o1 - 0.025, zb0 - 0.02), U3, 0.028, 0.026, SLOT.TIMBER, 0.9, 0.001);
  }
  if (!band0 && !lod) {
    // Half post at the middle of the wall edge: the neighbouring cell's arm builds the mirrored half, so a straight wall carries a post every arm length.
    if (!MUD && !HAB) edgePost(K, Pt, N3, U3, LM, zb, FH - 0.03, V ? 0.032 : AL ? 0.027 : E ? 0.03 : 0.04, V ? 0.026 : AL ? 0.023 : E ? 0.026 : 0.034, V && ground ? 0.13 : 0);
    const wide = op && (kind === 'garage' || (shop && ground && kind === 'window'));
    if (!wide && r(7) < 0.55 && !K.mid && !extras().clad && !V && !MUD && !HAB && !E) { const bh = 0.17, zt = FH - HEAD_H + (k2 ? 0.018 : 0); swp([Pt(LM - 0.058, 0, zt - bh - 0.03), Pt(LM - 0.058 - bh, 0, zt - 0.03)], 0.017, tb); }
  }
  // Eastern post-and-beam frame (R13): a rail along the top of the plank skirt (nuki), bracket sets under the eave on the half posts and the corner post, and on some ground walls an engawa (a raised plank veranda under the eave).
  if (E && near && !lod && !WILD) {
    const clearOf = op && (kind === 'door' || kind === 'garage' || (shop && ground && kind === 'window')) ? [[0, op.a1 - 0.03], [op.a2 + 0.03, LM]] as [number, number][] : [[0, LM]] as [number, number][];
    for (const [x0, x1] of clearOf) if (x1 - x0 > 0.03) swp(ln(x0, 0.004, EZ + 0.008, x1, EZ + 0.008, 3), 0.012, tb);
    // Plaster is an infill between timbers: slim studs every ~0.16 m above the skirt (not across an opening), and a second rail under the eave.
    if (K.mid) { // mid tier: studs as flat bars every ~0.4 m (the post-and-infill grid still reads)
      const hi = FH - 0.12, gap: [number, number] | null = op && kind !== 'blind' ? [op.a1 - 0.02, op.a2 + 0.02] : null;
      for (const [x0, x1] of clearOf) if (x1 - x0 >= 0.03) for (let x = 0.2; x < LM - 0.05; x += 0.4) if (x > x0 && x < x1 && !(gap && x > gap[0] && x < gap[1])) K.quad(Pt(x - 0.008, 0.005, EZ + 0.01), Pt(x + 0.008, 0.005, EZ + 0.01), Pt(x + 0.008, 0.005, hi), Pt(x - 0.008, 0.005, hi), tb, N3, [0.95, 0.95, 0.9, 0.9]);
    }
    if (!K.mid) {
      const hi = FH - 0.12, gap: [number, number] | null = op && kind !== 'blind' ? [op.a1 - 0.02, op.a2 + 0.02] : null;
      for (const [x0, x1] of clearOf) {
        if (x1 - x0 < 0.03) continue;
        swp(ln(x0, 0.004, hi, x1, hi, 3), 0.01, tb);
        for (let x = 0.12; x < LM - 0.04; x += 0.16) if (x > x0 && x < x1 && !(gap && x > gap[0] && x < gap[1])) swp(ln(x, 0.004, EZ + 0.01, x, hi, 2), 0.008, tb);
      }
    }
    if (!K.mid && !band0) {
      const bracket = (s0: number) => {
        const a = Pt(s0, 0, FH - 0.075), b = Pt(s0, 0.085, FH - 0.07), c2 = Pt(s0, 0, FH - 0.042), d = Pt(s0, 0.15, FH - 0.036);
        K.beam(a, b, UP, 0.05, 0.026, tb, 0.95, 0.008);
        K.beam(c2, d, UP, 0.034, 0.022, tb, 1.0, 0.008);
        K.prism(b[0], b[1], 0.02, b[2] - 0.016, b[2] + 0.044, tb, 0.006, 0.9); // the block between the two arms
      };
      bracket(LM);
      if (corner === 'full') bracket(0);
    }
    // Engawa: a plank veranda on short posts along some ground walls that face open space (never the door or a shop front).
    if (ground && kind === 'window' && !shop && !K.mid && r(40) < 0.34) {
      bx(0.03, LM - 0.03, 0, 0.15, PL - 0.04, PL - 0.012, SLOT.PLANK, 1, 'b');
      bx(0.03, LM - 0.03, 0.13, 0.15, PL - 0.012, PL + 0.012, SLOT.TIMBER, 1, 'b'); // the edge board
      for (const sp of [0.05, LM - 0.05]) { const q = Pt(sp, 0.13, 0); K.prism(q[0], q[1], 0.016, 0, PL - 0.012, SLOT.STONEB + owner, 0.006, 1); }
    }
  }
  if (corner === 'full') {
    // One corner post (and corner stone) at the cell centre, chamfered all round.
    const jx = a.turn ? jet * (nx - ux) : 0, jy = a.turn ? jet * (ny - uy) : 0; // a jetty corner post stands at the outer corner of the turn
    if (AL && near && !K.mid && op && kind === 'window') {
      // Alpine: green plank shutters either side of the window; on an upper floor often a carved balcony (slab, balusters, rail, a flower box) under it, else a flower box on the sill
      for (const [s0, s1] of [[op.a1 - 0.062, op.a1 - 0.008], [op.a2 + 0.008, op.a2 + 0.062]] as [number, number][]) bx(s0, s1, 0, 0.022, op.z0 - 0.01, op.z1 + 0.01, SLOT.SHUTTER, 1, 'b');
      const bal = !ground && r(5) < 0.42;
      if (bal) {
        const x0 = op.a1 - 0.03, x1 = op.a2 + 0.03, zs = op.z0 - 0.035;
        bx(x0, x1, 0, 0.14, zs, zs + 0.022, SLOT.RAIL, 1, 'b');
        for (let i = 0; i <= 6; i++) { const s = x0 + ((x1 - x0) * i) / 6; bx(s - 0.006, s + 0.006, 0.122, 0.134, zs + 0.02, zs + 0.105, SLOT.RAIL, 1, 'b'); }
        bx(x0, x1, 0.118, 0.138, zs + 0.1, zs + 0.118, SLOT.TIMBER, 1.1, 'b');
        for (const s of [x0, x1 - 0.012]) bx(s, s + 0.012, 0.0, 0.138, zs + 0.02, zs + 0.118, SLOT.RAIL, 1, 'b');
      } else if (r(6) < 0.7) {
        bx(op.a1 - 0.01, op.a2 + 0.01, 0, 0.05, op.z0 - 0.04, op.z0 - 0.002, SLOT.TIMBER, 0.9, 'b');
        bx(op.a1, op.a2, 0.005, 0.045, op.z0 - 0.004, op.z0 + 0.03, SLOT.LEAF, 1.05, 'b');
      }
    }
    if (near && !MUD && !HAB) post(K, cx + jx, cy + jy, zb, k2 ? FH : FH - 0.03, AL ? 0.046 : 0.068, AL ? 0.04 : 0.058, stoneW ? SLOT.STONEB + owner : SLOT.TIMBER, stoneW ? 0.95 : 1, false);
    if (MET && near && a.bend === -1) { post(K, cx + 0.03 * (ux - nx), cy + 0.03 * (uy - ny), zb, FH - 0.012, 0.075, 0.075, SLOT.RIB, 1.08, true); if (!K.mid) for (const zz of [FH * 0.34, FH * 0.7]) post(K, cx + 0.03 * (ux - nx), cy + 0.03 * (uy - ny), zz - 0.012, zz + 0.012, 0.086, 0.086, SLOT.DARK, 0.9, false); } // Red Dust: an aluminium corner pillar with graphite collars (the module reads as a capsule, not a box)
    if (ground && !WILD && !k2) { if (near && !K.mid) stoneDrum(K, cx, cy, -fd, PL + 0.008, 0.082, seed * 131 + arm, SLOT.STONEB + owner); else if (near) post(K, cx, cy, -fd, PL + 0.008, 0.082, 0.074, SLOT.STONEB + owner, 0.95, true); else K.prism(cx, cy, 0.082, -fd, PL + 0.008, SLOT.STONEB + owner, 0.034, 0.95); }
  }

  // Masonry of a medieval tower or keep: a battered plinth course at the foot (a soft bevelled stone band that steps out a little, the baked foot shade darkening it into the ground).
  if (near && R && stoneW && ground) for (const [x0, x1] of (op && isDoor ? [[0, op.a1 - 0.03], [op.a2 + 0.03, LM]] : [[0, LM]]) as [number, number][]) if (x1 - x0 > 0.05) K.beam(Pt(x0, 0.002, 0.045), Pt(x1, 0.002, 0.045), N3, 0.1, 0.032, SLOT.STONEB + owner, 0.9, 0.034);

  // Shop awning: a timber lean-to over the shopfront or the door.
  if (near && ground && shop && op && kind !== 'garage' && R) {
    // A counter hatch: the top shutter propped up on two poles as a canopy, the bottom one folded down flat as the counter (the shop's hanging sign is a street prop of its trade).
    const { a1: h1, a2: h2, z0: hz0, z1: hz1 } = op, up = 0.17, rise = 0.05;
    K.quad(Pt(h1 - 0.02, 0, hz1 + 0.01), Pt(h2 + 0.02, 0, hz1 + 0.01), Pt(h2 + 0.02, up, hz1 + rise), Pt(h1 - 0.02, up, hz1 + rise), SLOT.PLANK, [nx * 0.3, ny * 0.3, 1], [0.95, 0.95, 1.05, 1.05]);
    K.quad(Pt(h1 - 0.02, 0, hz1 + 0.01), Pt(h2 + 0.02, 0, hz1 + 0.01), Pt(h2 + 0.02, up, hz1 + rise), Pt(h1 - 0.02, up, hz1 + rise), SLOT.PLANK, [0, 0, -1], [0.45, 0.45, 0.55, 0.55]);
    for (const x of [h1 - 0.015, h2 + 0.015]) swp([Pt(x, up - 0.012, hz1 + rise - 0.006), Pt(x, up - 0.012, hz0 - 0.01)], 0.008, SLOT.TIMBER);
    K.quad(Pt(h1 - 0.02, 0.0, hz0 - 0.006), Pt(h2 + 0.02, 0.0, hz0 - 0.006), Pt(h2 + 0.02, 0.11, hz0 - 0.014), Pt(h1 - 0.02, 0.11, hz0 - 0.014), SLOT.PLANK, UP, [1, 1, 1.08, 1.08]);
    K.quad(Pt(h1 - 0.02, 0.0, hz0 - 0.006), Pt(h2 + 0.02, 0.0, hz0 - 0.006), Pt(h2 + 0.02, 0.11, hz0 - 0.014), Pt(h1 - 0.02, 0.11, hz0 - 0.014), SLOT.PLANK, [0, 0, -1], [0.5, 0.5, 0.5, 0.5]);
    // Goods on the counter: loaves, a jug and a folded cloth, soft round lumps.
    if (!lod) { const gs = [SLOT.GARAGE, SLOT.AWNINGB + owner, SLOT.DOOR, SLOT.TRIM], gw = h2 - h1; for (let i = 0; i < 4; i++) { const p = Pt(h1 + gw * (0.16 + 0.22 * i), 0.055 + 0.012 * (i % 2), hz0 - 0.008); K.prism(p[0], p[1], 0.017 + 0.003 * (i % 2), hz0 - 0.01, hz0 + 0.022 + 0.008 * (i % 3), gs[i]!, 0.012, 1); } }
  } else if (near && ground && shop && op && kind !== 'garage') {
    const a0 = kind === 'door' ? op.a1 - 0.07 : op.a1 - 0.02, a1 = kind === 'door' ? op.a2 + 0.07 : op.a2 + 0.02;
    if (MET) { K.beam(Pt(a0, 0.09, DOOR_H + 0.11), Pt(a1, 0.09, DOOR_H + 0.11), N3, 0.16, 0.02, SLOT.RIB, 0.95, 0.008); K.beam(Pt(a0, 0.165, DOOR_H + 0.1), Pt(a1, 0.165, DOOR_H + 0.1), N3, 0.014, 0.024, SLOT.AWNING, 1.05, 0.006); } // (Red Dust: a flat steel canopy with an orange lip)
    else awning(K, Pt, N3, U3, a0, a1, DOOR_H + 0.11, DOOR_H + 0.03, 0.17, swp, ln, SLOT.AWNINGB + owner); // (the shop's hanging sign is a street prop of its trade, R6 #70)
  } else if (ground && shop && op && kind !== 'garage' && lod && !R) {
    K.quad(Pt(op.a1, -0.006, DOOR_H + 0.115), Pt(op.a2, -0.006, DOOR_H + 0.115), Pt(op.a2, 0.15, DOOR_H + 0.045), Pt(op.a1, 0.15, DOOR_H + 0.045), SLOT.TIMBER, [nx * 0.35, ny * 0.35, 1], [0.9, 0.9, 1, 1]);
  }

  // Eastern shopfront (R13): an open timber front. A split noren curtain hangs across the top of the opening, and a paper lantern (chochin) hangs from a bracket at each end.
  if (E && near && ground && shop && op && kind === 'window' && !K.mid) {
    const { a1: h1, a2: h2, z1: hz1 } = op, nw = Math.max(4, Math.round((h2 - h1) / 0.07)), zt = hz1 - 0.012, zl = zt - 0.115;
    K.beam(Pt(h1 - 0.01, 0.034, zt + 0.006), Pt(h2 + 0.01, 0.034, zt + 0.006), N3, 0.016, 0.016, SLOT.TIMBER, 0.8, 0.006);
    for (let q = 0; q < nw; q++) { const xa = h1 + ((h2 - h1) * q) / nw + 0.004, xb = h1 + ((h2 - h1) * (q + 1)) / nw - 0.004, sw = (q % 2 ? 0.92 : 1) * 1.1; K.quad(Pt(xa, 0.038, zl), Pt(xb, 0.038, zl), Pt(xb, 0.038, zt), Pt(xa, 0.038, zt), SLOT.AWNING, N3, [sw * 0.85, sw * 0.85, sw, sw]); }
    for (const sx of [h1 - 0.075, h2 + 0.075]) {
      const at = Pt(sx, 0.07, hz1 - 0.06);
      swp([Pt(sx, 0, hz1 + 0.02), Pt(sx, 0.04, hz1 + 0.03), Pt(sx, 0.07, hz1 + 0.012)], 0.006, SLOT.IRON);
      post(K, at[0], at[1], hz1 - 0.1, hz1 - 0.01, 0.036, 0.034, SLOT.LAMP, 1.2, false, true); // a round paper lantern, glowing at night
      post(K, at[0], at[1], hz1 - 0.012, hz1 - 0.002, 0.02, 0.016, SLOT.RAIL, 1, true, true);
    }
  }

  // A hall's entrance (Frostfjord): carved jambs, two crossing gable boards over the door and a painted shield either side; the same at every distance, fewer sides far off.
  if (V && kind === 'door' && op) {
    const n = lod ? 6 : 10, face = (s: number, o: number, z: number) => Pt(s, o, z);
    for (const s of [op.a1 - 0.035, op.a2 + 0.035]) K.beam(face(s, 0.02, 0), face(s, 0.02, DOOR_H + 0.05), N3, 0.05, 0.04, SLOT.DOOR, 1.15, lod ? 0.001 : 0.014);
    for (const [from, to] of [[op.a1 - 0.11, ac + 0.05], [op.a2 + 0.11, ac - 0.05]] as const) K.beam(face(from, 0.045, DOOR_H + 0.015), face(to, 0.045, DOOR_H + 0.2), N3, 0.035, 0.045, SLOT.DOOR, 1.3, lod ? 0.001 : 0.012);
    for (const [s, sl] of [[op.a1 - 0.14, SLOT.AWNING], [op.a2 + 0.27, SLOT.SNOWCAP]] as const) {
      if (s < 0.1 || s > LM - 0.1 || (a.shop && sl === SLOT.AWNING)) continue; // (a shop hangs its sign there)
      const zc = 0.21, rim = (r: number, i: number, o: number) => face(s + r * Math.cos((i / n) * 6.2832), o, zc + r * Math.sin((i / n) * 6.2832));
      for (let i = 0; i < n; i++) {
        const quarter = Math.floor((i * 4) / n) % 2 ? sl : sl === SLOT.AWNING ? SLOT.SNOWCAP : SLOT.AWNING;
        K.tri(face(s, 0.062, zc), rim(0.105, i, 0.05), rim(0.105, i + 1, 0.05), quarter, N3, 1.05, 1, 1);
        K.quad(rim(0.105, i, 0.05), rim(0.125, i, 0.04), rim(0.125, i + 1, 0.04), rim(0.105, i + 1, 0.05), SLOT.TIMBER, N3, [0.9, 0.8, 0.8, 0.9]);
        K.tri(face(s, 0.09, zc), rim(0.028, i, 0.06), rim(0.028, i + 1, 0.06), SLOT.IRON, N3, 1.4, 1, 1);
      }
    }
  }

  // Lantern beside the door (hero lantern): an iron bracket arm, a warm glass body that glows after dusk, a dark iron cap and foot.
  if (near && V && kind === 'door' && op) torch(K, Pt, op.a2 + 0.12);
  else if (near && kind === 'door' && op && !R && !HAB && !WILD) {
    const sL = op.a2 + 0.09, zc = DOOR_H * 0.82, ob = 0.085;
    swp([Pt(sL, 0, zc + 0.03), Pt(sL, 0.03, zc + 0.052), Pt(sL, 0.062, zc + 0.058), Pt(sL, ob, zc + 0.045)], 0.007, SLOT.IRON);
    swp([Pt(sL, 0, zc - 0.04), Pt(sL, 0.045, zc + 0.045)], 0.005, SLOT.IRON);
    const at = Pt(sL, ob, zc);
    post(K, at[0], at[1], zc - 0.046, zc + 0.034, 0.03, 0.026, SLOT.LAMP, 1.15, false, true);
    post(K, at[0], at[1], zc + 0.032, zc + 0.05, 0.046, 0.016, SLOT.IRON, 1, true, true);
    post(K, at[0], at[1], zc - 0.06, zc - 0.044, 0.016, 0.03, SLOT.IRON, 0.9, true, true);
    for (let q = 0; q < 4; q++) { const th = (q * Math.PI) / 2 + Math.PI / 4; K.beam([at[0] + Math.cos(th) * 0.03, at[1] + Math.sin(th) * 0.03, zc - 0.046], [at[0] + Math.cos(th) * 0.03, at[1] + Math.sin(th) * 0.03, zc + 0.034], [Math.cos(th), Math.sin(th), 0], 0.008, 0.005, SLOT.IRON, 1, 0.002); }
  }

  if (near && kind === 'door' && op && a.porch) porch(K, Pt, N3, U3, (op.a1 + op.a2) / 2, SLOT.ROOF + owner, SLOT.WALL + owner, swp);

  // A door above the ground (a stilt house): a short stair of plank treads on two dark stringers runs outward and down from the sill to the pier deck, level with the sidewalk.
  if (a.stair && kind === 'door') {
    // A landing at the sill, then treads down; the deck is the last step down. Over the deck the treads are solid blocks standing on it, over the water thin treads on stringers.
    const N = lod ? 4 : 6, drop = FH - DECK_Z, rise = drop / N, land = 0.17, run = STAIR_RUN, tread = (run - land) / (N - 1), hw = STAIR_HW, deckO = 0.6;
    bx(ac - hw, ac + hw, 0.01, land, -0.045, 0, SLOT.PLANK, 1, '');
    for (let i = 0; i < N - 1; i++) {
      const o0 = land + i * tread, top = -rise * (i + 1);
      bx(ac - hw, ac + hw, o0, o0 + tread + 0.008, o0 > deckO ? -drop : top - 0.045, top, SLOT.PLANK, 1, '');
    }
    if (!lod) for (const e of [ac - hw + 0.025, ac + hw - 0.025]) bar(K, F.at(e, sg * 0.01, -0.07), F.at(e, sg * (run - 0.04), -drop - 0.03), 0.045, 0.1, SLOT.DARK, 1, 8, 0.45);
  }
  if (E && a.balcony && !lod) balcony(K, Pt, N3, LM, a.turn2 ?? false);
  if ((V || E) && a.tier && !a.stair) skirt(K, Pt, N3, LM, owner, a.skirtExt ?? 0, lod, !!a.skirtTaper);
  // Contact shade on the ground beside the wall.
  if (ground && !a.wet && !a.shell) K.quad(Pt(0, 0, 0.03 * FH), Pt(LM, 0, 0.03 * FH), Pt(LM, 0.13 * QUAD, 0.02 * FH), Pt(0, 0.13 * QUAD, 0.02 * FH), SLOT.SKIRT, UP);
}

type PtFn = (s: number, o: number, z: number) => V3;

/** A pagoda storey's gallery: a narrow plank deck just above the skirt below, posts and two lacquer rails; at a convex turn it runs on past the cell centre to meet the other wall's. */
function balcony(K: Kit, Pt: PtFn, N3: V3, LM: number, turn: boolean): void {
  const O = 0.12, s0 = turn ? -O : 0, z = 0.035;
  K.quad(Pt(s0, 0, z), Pt(LM, 0, z), Pt(LM, O + 0.01, z), Pt(s0, O + 0.01, z), SLOT.PLANK, [0, 0, 1], [0.8, 0.8, 1.05, 1.05]);
  K.quad(Pt(s0, O + 0.01, z), Pt(LM, O + 0.01, z), Pt(LM, O + 0.01, z - 0.03), Pt(s0, O + 0.01, z - 0.03), SLOT.TIMBER, N3);
  for (const h of [0.1, 0.165]) K.beam(Pt(s0, O, h), Pt(LM, O, h), N3, 0.016, 0.018, SLOT.TIMBER, 1.15, 0.004);
  if (K.mid) return;
  for (let s = s0; s < LM; s += 0.14) K.beam(Pt(s, O, z), Pt(s, O, 0.175), N3, 0.018, 0.018, SLOT.TIMBER, 1.05, 0.004);
}

/** A torch on a post stuck in the ground beside the door (Viking): a dark post, an iron cup and a warm flame that glows at night. */
function torch(K: Kit, Pt: PtFn, s: number): void {
  const p = Pt(s, 0.1, 0);
  post(K, p[0], p[1], -0.02, 0.3, 0.017, 0.013, SLOT.TIMBER, 1, false, true);
  post(K, p[0], p[1], 0.27, 0.32, 0.03, 0.036, SLOT.IRON, 0.9, false, true);
  post(K, p[0], p[1], 0.31, 0.37, 0.026, 0.006, SLOT.LAMP, 1.2, true, true);
}

/** Tier skirt (Viking): a shingled pent roof round the head of a wall that carries another floor, sloping out and down (stave halls and towers read as stacked roof tiers). Shingle rows alternate in tone.
 * It has body: a thick fascia board along the eave, a dark soffit and carved brackets under it. At a convex corner (`ext`) the two skirts meet in a real hip: the extended end is lowered to the neighbour's slope, so no cut edge shows. */
function skirt(K: Kit, Pt: PtFn, N3: V3, LM_: number, owner: number, ext: number, lod: boolean, taper: boolean): void {
  const EA = !!extras().eastern, OUT = EA ? 0.42 : 0.3, DROP = EA ? 0.2 : 0.16, LIFT = 0.25, STEP = 0.014, z0 = FH - 0.012, nR = lod ? 2 : EA ? 5 : 4, sl = SLOT.ROOF + owner, FAS = EA ? 0.026 : 0.05; // eastern: the pent roof sags, then its tip sweeps up
  const nz = OUT / Math.hypot(OUT, DROP + STEP * nR), nh = (DROP + STEP * nR) / Math.hypot(OUT, DROP + STEP * nR), s0 = -ext;
  const nMain = lod || K.mid ? 2 : 4, nExt = ext > 0 ? (lod || K.mid ? 1 : 3) : 0;
  // columns along the wall: the extended end (fine, it is the hip) then the main run
  const cols: number[] = [];
  for (let i = 0; i < nExt; i++) cols.push(s0 + (ext * i) / nExt);
  if (taper) { const nT = lod || K.mid ? 2 : 4; for (let i = 0; i < nT; i++) cols.push((OUT * i) / nT); for (let i = 0; i <= nMain; i++) { const x = (LM_ * i) / nMain; if (x > OUT * 1.05) cols.push(x); } if (!cols.includes(OUT)) cols.splice(cols.findIndex((x) => x > OUT), 0, OUT); }
  else for (let i = 0; i <= nMain; i++) cols.push((LM_ * i) / nMain);
  const fe = (s: number, f: number) => (s < 0 ? Math.max(f, -s / OUT) : f); // slope fraction at (s, f): the hip follows the neighbour's slope
  const tp = (s: number) => { if (!taper) return 1; const u = Math.min(1, Math.max(0, s / OUT)); return u * u * (3 - 2 * u); }; // concave end: the pent runs out into the other wall
  const at = (s: number, f: number, j = 0): V3 => Pt(s, OUT * f * tp(s), z0 - (EA ? DROP * fe(s, f) - LIFT * fe(s, f) ** 4 : DROP * fe(s, f) ** 1.15) * tp(s) - STEP * j * tp(s) * Math.max(f, 0.3)); // course j sits j steps lower: a butt edge shows between courses
  const nf = (s: number): V3 => (s < 0 ? [N3[0] * nh, N3[1] * nh, nz] : [N3[0] * nh, N3[1] * nh, nz]);
  for (let j = 0; j < nR; j++) for (let i = 0; i + 1 < cols.length; i++) {
    const f0 = j / nR, f1 = (j + 1) / nR, sa = cols[i]!, sb = cols[i + 1]!, t = (i + j) % 2 ? 1.0 : 0.86, lo = 0.78 + 0.22 * (1 - f0), hi = 0.78 + 0.22 * (1 - f1);
    K.quad(at(sa, f0, j), at(sb, f0, j), at(sb, f1, j), at(sa, f1, j), sl, nf(sa), [t * lo, t * lo, t * hi, t * hi]);
    if (j + 1 < nR) K.quad(at(sa, f1, j), at(sb, f1, j), at(sb, f1, j + 1), at(sa, f1, j + 1), sl, [N3[0], N3[1], 0], [0.5, 0.5, 0.42, 0.42]); // butt edge of the course: a dark shadow line
  }
  // the pent's head runs on into the wall, so the storey above, which stands a little back, shows no open slit over it
  if (!EA) K.quad(Pt(0, 0, z0), Pt(LM_, 0, z0), Pt(LM_, -0.16, FH + 0.03), Pt(0, -0.16, FH + 0.03), sl, [0, 0, 1], [0.8, 0.8, 0.6, 0.6]); // (not in the eastern world: it is at its triangle budget)
  // fascia board: a vertical face along the eave, and a dark soffit under the whole skirt (closed underneath, no gaps)
  const eave = (s: number, d = 0): V3 => { const p = at(s, 1, nR - 1); return [p[0], p[1], p[2] - d]; };
  for (let i = 0; i + 1 < cols.length; i++) K.quad(eave(cols[i]!), eave(cols[i + 1]!), eave(cols[i + 1]!, FAS), eave(cols[i]!, FAS), SLOT.TIMBER, N3, [1.1, 1.1, 0.8, 0.8]);
  K.quad(eave(cols[0]!, FAS), eave(LM_, FAS), Pt(LM_, 0, z0 - DROP * 0.7), Pt(cols[0]!, 0, z0 - DROP * 0.7), SLOT.DARK, [0, 0, -1], [0.4, 0.4, 0.28, 0.28]);
  if (lod || K.mid) return;
  // carved brackets: a strut from the wall up under the eave every so often
  const nB = Math.max(2, Math.round((LM_ - s0) / 0.3));
  for (let i = 0; i <= nB; i++) {
    const s = s0 + ((LM_ - s0) * i) / nB;
    if (s < -0.02) continue; // the neighbour's skirt carries the corner
    const a = EA ? Pt(s, 0.004, z0 - 0.2) : Pt(s, 0.004, z0 - DROP - STEP * nR - 0.1), b = EA ? (() => { const q = at(s, 0.9, nR - 1); return [q[0], q[1], q[2] - FAS - 0.004] as V3; })() : Pt(s, OUT * 0.92, z0 - DROP - STEP * (nR - 1) - FAS - 0.004);
    K.beam(a, b, [0, 0, 1], 0.02, 0.02, SLOT.TIMBER, 0.9, 0.006);
  }
}
type SwpFn = (pts: V3[], rad: number, sl: number, shade?: number) => void;
type LnFn = (s0: number, o: number, z0: number, s1: number, z1: number, n?: number) => V3[];

/** half post at wall position `s` (the part towards the arm's own side; the neighbouring cell builds the other half): a quarter round tube, three rows, belly and taper. */
function edgePost(K: Kit, Pt: PtFn, N3: V3, U3: V3, s: number, z0: number, z1: number, r0: number, r1: number, lean = 0): void {
  const NS = K.mid ? 2 : 3, rows = K.mid ? 1 : 3, th = (i: number) => Math.PI / 2 + ((Math.PI / 2) * i) / NS;
  const pt = (i: number, j: number): { p: V3; n: NV } => {
    const f = j / rows, rr = (r0 + (r1 - r0) * f) * (1 + 0.05 * Math.sin(Math.PI * f)), z = z0 + (z1 - z0) * f, c = Pt(s, lean * (1 - f), z), cs = Math.cos(th(i)), sn = Math.sin(th(i));
    return { p: [c[0] + (U3[0] * cs + N3[0] * sn) * rr, c[1] + (U3[1] * cs + N3[1] * sn) * rr, z], n: [U3[0] * cs + N3[0] * sn, U3[1] * cs + N3[1] * sn, 0] };
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < NS; i++) {
    const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1), sh = j === 0 ? 0.75 : 1;
    K.quad(a.p, b.p, c.p, d.p, SLOT.TIMBER, [a.n[0] + b.n[0], a.n[1] + b.n[1], 0], [sh, sh, 1, 1], [a.n, b.n, c.n, d.n]);
  }
}

/** striped awning: alternating red and cream stripes on a gently bellied slope, scalloped valance, a rolled top rod and two slim brackets. */
function awning(K: Kit, Pt: PtFn, N3: V3, U3: V3, a0: number, a1: number, top: number, low: number, out: number, swp: SwpFn, ln: LnFn, stripe: number): void {
  const ns = 2 * Math.round((a1 - a0) / 0.085 / 2) + 1, w = (a1 - a0) / ns, rows = 3;
  const zf = (f: number) => top + (low - top) * f + 0.012 * Math.sin(Math.PI * f), dz = (f: number) => (low - top + 0.012 * Math.PI * Math.cos(Math.PI * f)) / out;
  const nf = (f: number): NV => norm([N3[0] * -dz(f), N3[1] * -dz(f), 1]);
  for (let i = 0; i < ns; i++) {
    const sl = i % 2 ? SLOT.RIB : stripe, xa = a0 + i * w + 0.002, xb = a0 + (i + 1) * w - 0.002, sh = i % 2 ? 1.02 : 1;
    for (let j = 0; j < rows; j++) {
      const f0 = j / rows, f1 = (j + 1) / rows, q = (x: number, f: number): V3 => Pt(x, -0.006 + out * f, zf(f));
      K.quad(q(xa, f0), q(xb, f0), q(xb, f1), q(xa, f1), sl, [0, 0, 1], [sh * (0.8 + 0.2 * f0), sh * (0.8 + 0.2 * f0), sh * (0.8 + 0.2 * f1), sh * (0.8 + 0.2 * f1)], [nf(f0), nf(f0), nf(f1), nf(f1)]);
    }
    const xc = (xa + xb) / 2, rr = (xb - xa) / 2, zl = zf(1) - 0.004, ring: V3[] = [];
    for (let k = 0; k <= 6; k++) { const th = (Math.PI * k) / 6; ring.push(Pt(xc + rr * Math.cos(th), out - 0.006, zl - rr * 0.85 * Math.sin(th))); }
    const apex = Pt(xc, out - 0.006, zl);
    for (let k = 0; k < 6; k++) K.tri(apex, ring[k]!, ring[k + 1]!, sl, N3, sh, sh * 0.95, sh * 0.95);
    // Underside, in shade.
    K.quad(Pt(xa, 0, top - 0.012), Pt(xb, 0, top - 0.012), Pt(xb, out - 0.006, zl), Pt(xa, out - 0.006, zl), sl, [0, 0, -1], [0.4, 0.4, 0.5, 0.5]);
  }
  swp(ln(a0, -0.004, top + 0.004, a1, top + 0.004, 4), 0.015, SLOT.TIMBER);
  swp(ln(a0, out - 0.006, zl0(low), a1, zl0(low), 4), 0.012, SLOT.TIMBER);
  for (const x of [a0 + 0.02, a1 - 0.02]) swp([Pt(x, 0, low - 0.075), Pt(x, out * 0.55, low - 0.04), Pt(x, out - 0.01, low - 0.012)], 0.011, SLOT.TIMBER);
  void U3;
}
const zl0 = (low: number) => low - 0.014;

/** round post: a 12-sided tube with smooth normals, a slight belly and a taper (`r0` at the foot, `r1` at the top); `cap` closes the top with a low dome (stone corner pillow). */
export function post(K: Kit, cx: number, cy: number, z0: number, z1: number, r0: number, r1: number, slot: number, shade: number, cap: boolean, fine = false): void {
  const coarse = K.mid && !fine, N = coarse ? 6 : 12, rows = coarse ? 1 : 3;
  const ring = (j: number): { p: V3; n: NV }[] => {
    const f = j / rows, rr = (r0 + (r1 - r0) * f) * (1 + 0.05 * Math.sin(Math.PI * f)), z = z0 + (z1 - z0) * f;
    return Array.from({ length: N }, (_, i) => { const th = (i * 2 * Math.PI) / N, c = Math.cos(th), s = Math.sin(th); return { p: [cx + c * rr, cy + s * rr, z] as V3, n: [c, s, 0] as NV }; });
  };
  const rs = Array.from({ length: rows + 1 }, (_, j) => ring(j));
  for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) {
    const a = rs[j]![i]!, b = rs[j]![(i + 1) % N]!, c = rs[j + 1]![(i + 1) % N]!, d = rs[j + 1]![i]!, sh = shade * (j === 0 ? 0.75 : 1);
    K.quad(a.p, b.p, c.p, d.p, slot, [a.n[0] + b.n[0], a.n[1] + b.n[1], 0], [sh, sh, shade, shade], [a.n, b.n, c.n, d.n]);
  }
  if (cap) {
    const top = rs[rows]!, apex: V3 = [cx, cy, z1 + r1 * 0.3];
    for (let i = 0; i < N; i++) { const a = top[i]!, b = top[(i + 1) % N]!; K.tri(a.p, b.p, apex, slot, [0, 0, 1], shade, shade, shade * 1.1, [norm([a.n[0], a.n[1], 0.7]), norm([b.n[0], b.n[1], 0.7]), [0, 0, 1]]); }
  }
}

/** chimney (hero style): a rounded-rectangle tube with a slight taper, flat stacked stones on its faces, a terracotta collar and a round flue pot. */
function chimneyStack(K: Kit, x: number, y: number, zb: number, zt: number, k0: number): void {
  const stout = extras().stout, hw = stout ? 0.108 : 0.08, hd = stout ? 0.092 : 0.066, rc = stout ? 0.04 : 0.026, N = stout ? 4 : 3;
  const white = !!stout?.render && (k0 + Math.round(zt * 50)) % 2 === 0; // white-rendered stack: one cream tube, no stones
  const ring = (grow: number) => {
    const pts: { p: [number, number]; n: [number, number] }[] = [];
    for (let c = 0; c < 4; c++) {
      const cx = (c === 0 || c === 3 ? 1 : -1) * (hw + grow - rc), cy = (c < 2 ? 1 : -1) * (hd + grow - rc);
      for (let i = 0; i <= N; i++) { const th = (c * Math.PI) / 2 + ((Math.PI / 2) * i) / N; pts.push({ p: [cx + rc * Math.cos(th), cy + rc * Math.sin(th)], n: [Math.cos(th), Math.sin(th)] }); }
    }
    return pts;
  };
  const tube = (r: { p: [number, number]; n: [number, number] }[], z0: number, z1: number, k0: number, k1: number, slot: number, sh: number, nr: number) => {
    for (let j = 0; j < nr; j++) {
      const f0 = j / nr, f1 = (j + 1) / nr, s0 = 1 - k0 * f0 - (k1 - k0) * 0, s1 = 1 - k0 * f1;
      for (let i = 0; i < r.length; i++) {
        const a = r[i]!, b = r[(i + 1) % r.length]!;
        const P = (q: { p: [number, number] }, sc: number, f: number): V3 => [x + q.p[0] * sc, y + q.p[1] * sc, z0 + (z1 - z0) * f];
        const nv = (q: { n: [number, number] }): NV => [q.n[0], q.n[1], 0.12];
        K.quad(P(a, s0, f0), P(b, s0, f0), P(b, s1, f1), P(a, s1, f1), slot, [a.n[0] + b.n[0], a.n[1] + b.n[1], 0], [sh * (0.8 + 0.2 * f0), sh * (0.8 + 0.2 * f0), sh * (0.8 + 0.2 * f1), sh * (0.8 + 0.2 * f1)], [nv(a), nv(b), nv(b), nv(a)]);
      }
    }
  };
  tube(ring(0), zb, zt, 0.07, 0.07, white ? SLOT.TIMBER : SLOT.MORTAR, white ? 0.98 : 1, white ? 3 : 1); // the dark mortar under the stones (or the white render)
  // Flat stacked stones in whole courses on each face (the tube tapers, so the strip follows the same scale at its height). Courses alternate which faces run on round the
  // rounded corners, so the corners are interlocked like quoins and the stone covers every face edge to edge.
  const sc = (z: number) => 1 - 0.07 * ((z - zb) / (zt - zb));
  let zc = zb + 0.1, row = 0;
  while (!white && zt - 0.02 - zc > 0.03) {
    const hr = Math.min(0.05 + 0.014 * rnd(41, row), zt - 0.02 - zc), z0 = zc, z1 = z0 + hr;
    zc = z1; row++;
    for (let f = 0; f < 4; f++) {
      const n: V3 = [f === 0 ? 1 : f === 2 ? -1 : 0, f === 1 ? 1 : f === 3 ? -1 : 0, 0], t: V3 = [-n[1], n[0], 0], hh = f % 2 === 0 ? hw : hd, half = (f % 2 === 0 ? hd : hw) - rc + ((f + row) % 2 ? rc * 0.9 : 0);
      stoneWall(K, { at: (s, z, o) => { const k = sc(z); return [x + n[0] * (hh * k + o) + t[0] * s * k, y + n[1] * (hh * k + o) + t[1] * s * k, z]; }, n, u: t, s0: -half, s1: half, z0, z1, seed: f * 977 + row * 31 + 41, row: hr, len: 0.4, mortar: false, slot: SLOT.STONEB + k0 });
    }
  }
  tube(ring(0.02), zt - 0.004, zt + 0.045, 0, 0, SLOT.CHIMNEY, 1, 2);
  K.fan(ring(0.02).map((q): V3 => [x + q.p[0], y + q.p[1], zt + 0.045]), [x, y, zt + 0.05], SLOT.CHIMNEY, [0, 0, 1], new Array(16).fill(1.05), 1.1);
  if (!extras().alpine) post(K, x, y, zt + 0.04, zt + 0.13, 0.034, 0.03, SLOT.CHIMNEY, 0.85, true);
}

/** gabled porch over a front door: two round posts, a beam, knee braces and a small shingled gable roof with rolled rims (the hero townhouse porch). */
function porch(K: Kit, Pt: PtFn, N3: V3, U3: V3, ac: number, roofSlot: number, wallSlot: number, swp: SwpFn): void {
  const out = 0.22, hwp = 0.19, zr = DOOR_H + 0.06, rh = 0.092, fo = out + 0.03, e0 = ac - hwp - 0.05, e1 = ac + hwp + 0.05, ze = zr + 0.014;
  const T = SLOT.TIMBER;
  for (const s of [ac - hwp, ac + hwp]) {
    const p = Pt(s, out - 0.02, 0);
    post(K, p[0], p[1], 0.0, zr, 0.027, 0.022, T, 1, false);
    post(K, p[0], p[1], 0.0, 0.03, 0.04, 0.036, SLOT.STONE, 0.95, true);
    const dir = s < ac ? 1 : -1;
    swp([Pt(s, out - 0.02, zr - 0.1), Pt(s + dir * 0.06, out - 0.02, zr - 0.03), Pt(s + dir * 0.09, out - 0.02, zr)], 0.012, T);
    swp([Pt(s, 0.0, zr), Pt(s, (out - 0.02) / 2, zr), Pt(s, out - 0.02, zr)], 0.013, T);
  }
  swp([Pt(ac - hwp - 0.035, out - 0.02, zr), Pt(ac, out - 0.02, zr), Pt(ac + hwp + 0.035, out - 0.02, zr)], 0.02, T);
  swp([Pt(ac - hwp - 0.035, 0.0, zr), Pt(ac, 0.0, zr), Pt(ac + hwp + 0.035, 0.0, zr)], 0.018, T);
  const roofAt = (sd: number, o: number): V3 => Pt(sd, o, ze + rh * (1 - Math.abs(sd - ac) / (hwp + 0.05)));
  const nc = 4, nr = 2;
  for (let side = 0; side < 2; side++) {
    const sa = side ? ac : e0, sb = side ? e1 : ac;
    for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) {
      const s0 = sa + ((sb - sa) * i) / nc, s1 = sa + ((sb - sa) * (i + 1)) / nc, o0 = (fo * j) / nr, o1 = (fo * (j + 1)) / nr, c = (i + j) % 2 ? 1.08 : 0.94, tone = side ? c : c * 0.96;
      K.quad(roofAt(s0, o0), roofAt(s1, o0), roofAt(s1, o1), roofAt(s0, o1), roofSlot, [0, 0, 1], [tone, tone, tone, tone]);
    }
  }
  const neg = (v: V3): V3 => [-v[0], -v[1], -v[2]];
  const rimShade = (_i: number, phi: number) => 0.9 + 0.3 * Math.sin(phi);
  for (const [sd, dir] of [[e0, neg(U3)], [e1, U3]] as const) roll(K, [Pt(sd, 0, ze), Pt(sd, fo / 2, ze), Pt(sd, fo, ze)], null, 0.013, -0.1, Math.PI + 0.1, roofSlot, rimShade, false, dir, 0);
  roll(K, [Pt(ac, 0, ze + rh + 0.004), Pt(ac, fo / 2, ze + rh + 0.004), Pt(ac, fo, ze + rh + 0.004)], null, 0.018, -0.1, Math.PI + 0.1, roofSlot, rimShade, false, null, 0);
  K.tri(Pt(e0, fo, ze), Pt(e1, fo, ze), Pt(ac, fo, ze + rh), wallSlot, N3, 0.85, 0.85, 1);
  swp([Pt(e0 - 0.004, fo, ze - 0.012), Pt(ac, fo, ze + rh - 0.004)], 0.011, T);
  swp([Pt(e1 + 0.004, fo, ze - 0.012), Pt(ac, fo, ze + rh - 0.004)], 0.011, T);
}

/** cupola on a roof apex (hero hall): a cream round drum with four glass windows, a terracotta cone and a bead on top. */
export function cupola(K: Kit, [x, y, z]: V3, wallSlot: number, seed: number): void {
  if (extras().airy) return lookout(K, [x, y, z]);
  post(K, x, y, z - 0.02, z + 0.17, 0.098, 0.092, wallSlot, 1, false);
  for (let q = 0; q < 4; q++) {
    const th = (q * Math.PI) / 2 + Math.PI / 4, c = Math.cos(th), sn = Math.sin(th);
    dome(K, [x + c * 0.094, y + sn * 0.094, z + 0.09], [-sn, c, 0], [c, sn, 0], 0.026, 0.04, 0.012, seed + q, 1.1, SLOT.GLASS);
  }
  post(K, x, y, z + 0.165, z + 0.19, 0.125, 0.12, SLOT.CHIMNEY, 1.05, false);
  post(K, x, y, z + 0.185, z + 0.42, 0.13, 0.012, SLOT.CHIMNEY, 1, true);
  post(K, x, y, z + 0.41, z + 0.45, 0.02, 0.016, SLOT.STEP, 1.2, true);
}

/** Cloudrest: a round glass lookout on the ridge: a light timber collar, a ring of lit panes, a domed cap and a weather vane. */
function lookout(K: Kit, [x, y, z]: V3): void {
  post(K, x, y, z - 0.07, z + 0.06, 0.15, 0.14, SLOT.TIMBER, 1, false, true);
  post(K, x, y, z + 0.06, z + 0.2, 0.12, 0.12, SLOT.GLASS, 1.15, false);
  for (let q = 0; q < 6; q++) { const a = (q / 6) * 6.2832; post(K, x + Math.cos(a) * 0.122, y + Math.sin(a) * 0.122, z + 0.05, z + 0.21, 0.012, 0.012, SLOT.TIMBER, 1.1, false); }
  post(K, x, y, z + 0.2, z + 0.23, 0.165, 0.16, SLOT.TRIM, 1.05, false);
  post(K, x, y, z + 0.225, z + 0.31, 0.15, 0.09, SLOT.RIB, 1, false);
  post(K, x, y, z + 0.305, z + 0.355, 0.092, 0.015, SLOT.RIB, 1.15, true);
  post(K, x, y, z + 0.34, z + 0.52, 0.008, 0.006, SLOT.DARK, 1, false);
  K.quad([x, y, z + 0.5], [x + 0.14, y, z + 0.48], [x + 0.12, y, z + 0.445], [x, y, z + 0.46], SLOT.AWNING, [0, -1, 0]);
  K.quad([x, y, z + 0.46], [x + 0.12, y, z + 0.445], [x + 0.14, y, z + 0.48], [x, y, z + 0.5], SLOT.AWNING, [0, 1, 0]);
}

/** Smoke hole (Viking): a low wood-lined opening on the ridge, a dark rounded timber rim round a glowing mouth (the hearth fire below shows at night), instead of a chimney. */
export function smokeHole(K: Kit, x: number, y: number, z: number, lod: boolean): void {
  const r = 0.085;
  if (lod) { K.prism(x, y, r, z - 0.02, z + 0.07, SLOT.DARK, 0.03, 0.8); return; }
  post(K, x, y, z - 0.03, z + 0.07, r, r * 0.9, SLOT.TIMBER, 0.9, false, true);
  post(K, x, y, z + 0.065, z + 0.09, r * 1.04, r * 0.72, SLOT.DARK, 0.85, false, true);
  // glowing slits in the hood's four sides: the smoke hole reads by day and lights up at night
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * 6.2832 + 0.39, q = (da: number, rr: number, zz: number): V3 => [x + Math.cos(a + da) * rr, y + Math.sin(a + da) * rr, zz];
    K.quad(q(-0.3, r * 0.99, z + 0.0), q(0.3, r * 0.99, z + 0.0), q(0.3, r * 0.95, z + 0.05), q(-0.3, r * 0.95, z + 0.05), SLOT.LAMP, [Math.cos(a), Math.sin(a), 0], [1, 1, 1, 1]);
  }
}

/** Stone chimney stack with a terracotta cap: the far copy: a chamfered core. */
/** `k`: canonical corner of the roof corner that carries it, whose building gives the stone family (build.ts passes it; default corner 0). */
export function chimney(K: Kit, x: number, y: number, zBase: number, zTop: number, lod: boolean, k = 0): void {
  if (!lod) return chimneyStack(K, x, y, zBase, zTop, k);
  const hw = 0.075, ch = 0.02;
  K.prism(x, y, hw, zBase, zTop, SLOT.STONEB + k, ch, 0.8);
  K.prism(x, y, hw + 0.022, zTop, zTop + 0.05, SLOT.CHIMNEY, 0.018, 1);
}

/** Smoke louvre on a ridge (Hearthmoor, in place of the chimney): a little timber hood on four posts with a dark slatted gap, a low pitched cap, soft all round. */
export function louvre(K: Kit, x: number, y: number, zBase: number, lod: boolean): void {
  const hw = 0.052, z0 = zBase + 0.03; // stands proud of a thick thatch; the stack runs on down into the roof
  K.prism(x, y, hw, z0 - 0.14, z0 + 0.06, SLOT.TIMBER, 0.014, 0.82);
  if (!lod) K.prism(x, y, hw + 0.004, z0 + 0.024, z0 + 0.046, SLOT.DARK, 0.012, 0.55); // the slats: a dark gap the smoke leaves by
  const c = z0 + 0.06, r = hw + 0.03, ring: V3[] = Array.from({ length: 8 }, (_, i) => [x + r * Math.cos((i / 8) * 2 * Math.PI + 0.39), y + r * Math.sin((i / 8) * 2 * Math.PI + 0.39), c] as V3);
  K.fan(ring, [x, y, c + 0.045], SLOT.TIMBER, [0, 0, 1], new Array(8).fill(0.95), 1.12);
}
