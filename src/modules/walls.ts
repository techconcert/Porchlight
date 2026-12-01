import { DOOR_H, DOOR_W, FLOOR_HEIGHT, GARAGE_H, GARAGE_W, QUAD, STYLE_V2, WINDOW_H, WINDOW_SILL, WINDOW_W } from '../config';
import { C, Frame, Kit, mid, norm, P, rnd, SLOT, type NV, type V3 } from './kit';
import { rollV2 } from './roof2';

/** What a wall carries: windows, the front door, or a garage door. `blind` walls (facing another building) get no opening at all. */
export type Opening = 'window' | 'door' | 'garage' | 'blind';
/** Post at the centre end of a wall: none, a half post (straight run) or the one corner post (an outer or inner corner). */
export type CornerPost = 'none' | 'half' | 'full';

/**
 * Walls, authored in metres. A wall stands on an arm (the half line from the cell centre to an edge midpoint), 0.85 m
 * long, `a` along it, `o` outward, `z` up. Every part is soft: cobblestone domes on the plinth, plaster panels with a
 * slight pillow, bevelled timber beams, chamfered corner posts. Openings are recessed and framed inside their own outline.
 *
 * Ground floor: stone plinth up to the window sill (WINDOW_SILL), plaster above. Upper floors: plaster only. Each floor
 * ends in a head beam, so floors read as stacked bays; posts stand at both ends of every arm (neighbouring cells add
 * theirs, so a straight wall gets a post every 0.85 m).
 */
const LM = QUAD / 2;
const PL = WINDOW_SILL;
const PO = 0.022; // plinth proud of the plaster
const HEAD_H = 0.055, BEAM_D = 0.028;
const BULGE = 0.02; // STYLE_V2 wall swell (metres)
const FB = 0.028; // frame width inside an opening
const DEP0 = 0.035; // recess of glass and doors (STYLE_V2: 0.05, a deep reveal)
const FH = FLOOR_HEIGHT;
const ARCH = 8; // segments in a round arch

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
  if (!STYLE_V2) return K.fan(ring, apex, slot, N, sh, (1.0 + 0.16 * rnd(id, 2)) * tone);
  // STYLE_V2: a smooth pillow (normals tilt outward towards the rim, straight out at the apex).
  const a1 = (1.0 + 0.16 * rnd(id, 2)) * tone, nr = ring.map((_, i): NV => norm([N[0] + 0.8 * rad[i]![0], N[1] + 0.8 * rad[i]![1], N[2] + 0.8 * rad[i]![2]]));
  for (let i = 0; i < ns; i++) K.tri(ring[i]!, ring[(i + 1) % ns]!, apex, slot, N, sh[i]!, sh[(i + 1) % ns]!, a1, [nr[i]!, nr[(i + 1) % ns]!, N as NV]);
}

export function wallArm(K: Kit, a: { arm: number; owner: number; other: number; variant: number; kind: Opening; ground: boolean; shop: boolean; lod: boolean; seed: number; post: CornerPost; flush?: boolean; band?: boolean; porch?: boolean; /** Tower wall: window columns per face (stage 5 places them; 0 = not a tower). */ cols?: number }): void {
  const { arm, owner, other, variant, kind, ground, shop, lod, seed, post } = a;
  const flush = a.flush ?? post !== 'none';
  const M = mid(arm);
  const ux = (M[0] - C[0]) / 0.5, uy = (M[1] - C[1]) / 0.5;
  const qc = (k: number) => [(P[k]![0] + C[0]) / 2, (P[k]![1] + C[1]) / 2];
  let nx = qc(other)[0]! - qc(owner)[0]!, ny = qc(other)[1]! - qc(owner)[1]!;
  const nl = Math.hypot(nx, ny);
  nx /= nl; ny /= nl;
  const cx = C[0] * QUAD, cy = C[1] * QUAD;
  const v2 = STYLE_V2 && !lod, DEP = v2 ? 0.05 : DEP0;
  const N3: V3 = [nx, ny, 0], U3: V3 = [ux, uy, 0], UP: V3 = [0, 0, 1];
  // STYLE_V2 shell: the wall swells outward by up to BULGE at the middle of the wall edge (this arm is half of it: zero at the corner post, a maximum with zero slope at
  // the edge midpoint, where the neighbouring cell's arm mirrors it) and at mid floor height (zero at every floor line). Every part is placed through Pt, so openings follow.
  const bulge = (s: number, z: number) => { const t = Math.min(1, Math.max(0, s / LM)); return v2 ? BULGE * (1 - (1 - t) ** 2) * Math.sin(Math.PI * Math.min(1, Math.max(0, z / FH))) : 0; };
  const Pt = (s: number, o: number, z: number): V3 => { const b = o + bulge(s, z); return [cx + ux * s + nx * b, cy + uy * s + ny * b, z]; };
  /** Smooth normal of the swollen wall surface at (s, z). */
  const wn = (s: number, z: number): NV => {
    const t = Math.min(1, Math.max(0, s / LM)), sn = Math.sin(Math.PI * Math.min(1, Math.max(0, z / FH))), cs = Math.cos(Math.PI * Math.min(1, Math.max(0, z / FH)));
    const bs = (BULGE * 2 * (1 - t) / LM) * sn, bz = BULGE * (1 - (1 - t) ** 2) * cs * (Math.PI / FH);
    const n: NV = norm([nx - bs * ux, ny - bs * uy, -bz]);
    n.f = [-(t * t * (3 - 2 * t)), 0, nx, ny]; // wall marker: the renderer tilts the normal onto the grid edge direction towards the middle of the wall edge (see town.ts)
    return n;
  };
  const shAt = (z: number) => 0.97 - (z > FH - 0.14 ? 0.14 * ((z - (FH - 0.14)) / 0.14) ** 2 : 0);
  /** Plaster over (a0..a1, z0..z1): a grid following the swollen wall (rows at most 0.25 m apart), smooth normals, baked occlusion under the eave and the head beam. */
  const plaster = (a0: number, a1: number, z0: number, z1: number) => {
    const nu = Math.ceil((a1 - a0) / (K.mid ? 0.5 : 0.25)), nv = Math.ceil((z1 - z0) / (K.mid ? 0.45 : 0.15));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const sa = a0 + ((a1 - a0) * i) / nu, sb = a0 + ((a1 - a0) * (i + 1)) / nu, za = z0 + ((z1 - z0) * j) / nv, zb2 = z0 + ((z1 - z0) * (j + 1)) / nv;
      K.quad(Pt(sa, 0, za), Pt(sb, 0, za), Pt(sb, 0, zb2), Pt(sa, 0, zb2), slot, N3, [shAt(za), shAt(za), shAt(zb2), shAt(zb2)], [wn(sa, za), wn(sb, za), wn(sb, zb2), wn(sa, zb2)]);
    }
  };
  const neg = (v: V3): V3 => [-v[0], -v[1], -v[2]];
  const slot = SLOT.WALL + owner;
  const F = new Frame([cx, cy, 0], ux, uy);
  const sg = nx * -uy + ny * ux >= 0 ? 1 : -1; // outward = sg * (frame c axis)
  const bx = (a0: number, a1: number, o0: number, o1: number, z0: number, z1: number, sl: number, shade = 1, skip = 'b') => {
    const c0 = sg * o0, c1 = sg * o1;
    K.box(F, [a0, Math.min(c0, c1), z0], [a1, Math.max(c0, c1), z1], sl, shade, skip);
  };
  const r = (n: number) => rnd(seed * 97 + arm * 13 + n, owner + 3);
  const zb = ground ? PL : 0;

  /** STYLE_V2 timber: a half round sweep along the points (smooth normals, bulging out of the wall), tone lit on top. */
  const swp = (pts: V3[], rad: number, sl: number, shade = 1) => rollV2(K, pts, null, rad, -0.1, Math.PI + 0.1, sl, (_i, phi) => shade * (0.78 + 0.32 * Math.sin(phi)), false, N3, 0);
  /** Points along a straight run on the wall, following the swell. */
  const ln = (s0: number, o: number, z0: number, s1: number, z1: number, n = 4): V3[] => Array.from({ length: n + 1 }, (_, i) => Pt(s0 + ((s1 - s0) * i) / n, o, z0 + ((z1 - z0) * i) / n));

  // Opening, if any.
  const ac = LM / 2;
  let op: Op | null = null;
  if (kind === 'door') op = { a1: ac - DOOR_W / 2 - FB, a2: ac + DOOR_W / 2 + FB, z0: 0, z1: DOOR_H + FB };
  else if (kind === 'garage') op = { a1: ac - GARAGE_W / 2, a2: ac + GARAGE_W / 2, z0: 0, z1: GARAGE_H };
  else if (kind === 'window') {
    if (ground && shop) op = { a1: 0.14, a2: LM - 0.14, z0: PL + (v2 ? 0.04 : 0), z1: DOOR_H };
    else {
      const f = variant === 1 ? 0.8 : variant === 2 ? 1.15 : 1, z0 = ground ? PL : 0.24;
      op = { a1: ac - (WINDOW_W * f) / 2, a2: ac + (WINDOW_W * f) / 2, z0, z1: z0 + WINDOW_H - (variant === 2 ? 0.02 : 0) };
    }
  }
  const arch = kind === 'door';
  const shopWin = v2 && shop && ground && kind === 'window';

  // Plaster: pillowed panels around the opening.
  const piece = (a0: number, a1: number, z0: number, z1: number) => {
    if (a1 - a0 < 0.004 || z1 - z0 < 0.004) return;
    if (v2) return plaster(a0, a1, z0, z1);
    const ring: V3[] = [Pt(a0, 0, z0), Pt(a1, 0, z0), Pt(a1, 0, z1), Pt(a0, 0, z1)];
    const top = z1 >= FH - 0.001 ? 0.84 : 0.95; // shade under the eave and the head beam
    if (lod) K.quad(ring[0]!, ring[1]!, ring[2]!, ring[3]!, slot, N3, [0.97, 0.97, top, top]);
    else K.fan(ring, Pt((a0 + a1) / 2, 0, (z0 + z1) / 2), slot, N3, [0.96, 0.96, top, top], 1.02);
  };
  if (!op) piece(0, LM, zb, FH);
  else {
    piece(0, op.a1, zb, FH);
    piece(op.a2, LM, zb, FH);
    if (!arch) { piece(op.a1, op.a2, zb, op.z0); piece(op.a1, op.a2, op.z1, FH); }
  }

  // Plinth: dark mortar plane, a ledge on top, cobble domes.
  if (ground) {
    const spans: [number, number][] = op && (kind === 'door' || kind === 'garage') ? [[0, op.a1], [op.a2, LM]] : [[0, LM]];
    for (const [x0, x1] of spans) {
      if (x1 - x0 < 0.004) continue;
      K.quad(Pt(x0, PO, 0), Pt(x1, PO, 0), Pt(x1, PO, PL), Pt(x0, PO, PL), SLOT.STONE, N3, [0.5, 0.5, 0.7, 0.7]);
      K.quad(Pt(x0, 0, PL), Pt(x1, 0, PL), Pt(x1, PO, PL), Pt(x0, PO, PL), SLOT.STONE, UP, [1, 1, 1.05, 1.05]);
    }
    if (lod) {
      // Light copy: the plinth as a band of differently toned stones.
      for (const [x0, x1] of spans) {
        const n = Math.max(1, Math.ceil((x1 - x0) / 0.2));
        for (let i = 0; i < n; i++) {
          const xa = x0 + ((x1 - x0) * i) / n, xb = x0 + ((x1 - x0) * (i + 1)) / n, sh = 0.62 + 0.4 * rnd(seed * 7 + arm * 3 + i, 77);
          K.quad(Pt(xa, PO + 0.004, 0.004), Pt(xb, PO + 0.004, 0.004), Pt(xb, PO + 0.004, PL), Pt(xa, PO + 0.004, PL), SLOT.STONE, N3, [sh * 0.7, sh * 0.7, sh * 1.1, sh * 1.1]);
        }
      }
    } else {
      // Packed cobbles in two courses of varied size, tight joints, dark rims baked as occlusion.
      const h0 = PL * (0.44 + 0.12 * r(2));
      const courses: [number, number][] = K.mid ? [[0, PL]] : [[0, h0], [h0, PL]]; // tier 1: one course of larger stones
      courses.forEach(([z0, z1], row) => {
        let acc = 0, i = 0;
        while (acc < LM - 0.012) {
          let w = (0.085 + 0.075 * rnd(seed * 31 + arm * 7 + row * 101, i + 5)) * (K.mid ? 1.8 : 1);
          if (LM - (acc + w) < 0.075) w = LM - acc;
          let lo = acc, hi = acc + w;
          acc = hi; i++;
          if (op && (kind === 'door' || kind === 'garage') && hi > op.a1 && lo < op.a2) {
            if (lo < op.a1) hi = op.a1; else if (hi > op.a2) lo = op.a2; else continue;
            if (hi - lo < 0.04) continue;
          }
          const hz = z1 - z0, id = seed * 211 + arm * 53 + row * 31 + i;
          dome(K, Pt((lo + hi) / 2, PO, (z0 + z1) / 2), U3, N3, ((hi - lo) / 2) * 0.97, (hz / 2) * (0.93 + 0.07 * rnd(id, 3)), 0.018 + 0.01 * rnd(id, 4), id);
        }
      });
    }
  }

  // Openings.
  if (op) {
    const { a1, a2, z0, z1 } = op;
    const glassSlot = kind === 'door' ? SLOT.DOOR : kind === 'garage' ? SLOT.GARAGE : shop ? SLOT.SHOPGLASS : SLOT.GLASS;
    const ra = (a2 - a1) / 2, am = (a1 + a2) / 2, zs = z1 - ra;
    const na = lod ? 4 : ARCH;
    const archPt = (i: number, rad = ra): [number, number] => { const th = Math.PI * (1 - i / na); return [am + rad * Math.cos(th), zs + rad * Math.sin(th)]; };
    if (arch) {
      for (let i = 0; i < na; i++) {
        const [pa, za] = archPt(i), [pb, zb2] = archPt(i + 1);
        if (v2) {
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
    if (!lod) K.quad(Pt(a1, 0, z0), Pt(a1, -DEP, z0), Pt(a1, -DEP, zSide), Pt(a1, 0, zSide), slot, U3, [0.6, 0.55, 0.55, 0.6]);
    if (!lod) K.quad(Pt(a2, 0, z0), Pt(a2, -DEP, z0), Pt(a2, -DEP, zSide), Pt(a2, 0, zSide), slot, neg(U3), [0.6, 0.55, 0.55, 0.6]);
    if (ds.length && !lod) {
      K.quad(Pt(a1, PO, 0), Pt(a1, 0, 0), Pt(a1, 0, PL), Pt(a1, PO, PL), SLOT.STONE, U3, [0.6, 0.6, 0.7, 0.7]);
      K.quad(Pt(a2, PO, 0), Pt(a2, 0, 0), Pt(a2, 0, PL), Pt(a2, PO, PL), SLOT.STONE, neg(U3), [0.6, 0.6, 0.7, 0.7]);
    }
    if (!arch && !lod) {
      if (z0 > 0) K.quad(Pt(a1, 0, z0), Pt(a2, 0, z0), Pt(a2, -DEP, z0), Pt(a1, -DEP, z0), slot, UP, [0.9, 0.9, 0.8, 0.8]);
      K.quad(Pt(a1, 0, z1), Pt(a2, 0, z1), Pt(a2, -DEP, z1), Pt(a1, -DEP, z1), slot, [0, 0, -1], [0.55, 0.55, 0.45, 0.45]);
    }
    // Glass or door slab, recessed.
    if (kind === 'door') {
      // Oak planks with dark gaps, iron straps and a ring handle, inside the frame.
      const ri = ra - FB, topIn = (x: number) => zs + Math.sqrt(Math.max(0, ri * ri - (x - am) ** 2));
      K.quad(Pt(a1, -DEP, 0), Pt(a2, -DEP, 0), Pt(a2, -DEP, zs), Pt(a1, -DEP, zs), SLOT.DOOR, N3, [0.35, 0.35, 0.45, 0.45]);
      for (let i = 0; i < na; i++) { const [pa, za] = archPt(i), [pb, zb2] = archPt(i + 1); K.tri(Pt(am, -DEP, zs), Pt(pa, -DEP, za), Pt(pb, -DEP, zb2), SLOT.DOOR, N3, 0.45, 0.45, 0.45); }
      for (let k = 0; k < 4; k++) {
        const xa = am - ri + (k * 2 * ri) / 4 + 0.0015, xb = am - ri + ((k + 1) * 2 * ri) / 4 - 0.0015, sh = [1, 0.88, 0.96, 0.84][k]!;
        K.quad(Pt(xa, -DEP + 0.006, 0), Pt(xb, -DEP + 0.006, 0), Pt(xb, -DEP + 0.006, topIn(xb)), Pt(xa, -DEP + 0.006, topIn(xa)), SLOT.DOOR, N3, [sh * 0.75, sh * 0.75, sh, sh]);
      }
      if (!lod) {
        for (const f of [0.28, 0.72]) K.beam(Pt(am - ri, -DEP + 0.006, zs * f), Pt(am + ri, -DEP + 0.006, zs * f), N3, 0.022, 0.008, SLOT.IRON);
        K.beam(Pt(am + ri * 0.55, -DEP + 0.006, zs * 0.46), Pt(am + ri * 0.55, -DEP + 0.006, zs * 0.56), N3, 0.016, 0.018, SLOT.IRON);
      }
    } else if (kind === 'garage') {
      const np = 6;
      for (let k = 0; k < np; k++) {
        const xa = a1 + (k * (a2 - a1)) / np, xb = a1 + ((k + 1) * (a2 - a1)) / np, sh = k % 2 ? 0.9 : 1;
        K.quad(Pt(xa, -DEP, 0), Pt(xb, -DEP, 0), Pt(xb, -DEP, z1), Pt(xa, -DEP, z1), SLOT.GARAGE, N3, [sh * 0.85, sh * 0.85, sh, sh]);
      }
    } else K.quad(Pt(a1, -DEP, z0), Pt(a2, -DEP, z0), Pt(a2, -DEP, z1), Pt(a1, -DEP, z1), glassSlot, N3, [0.9, 0.9, 1, 1]);

    if (!lod) {
      const tb = SLOT.TIMBER, o0 = -0.012, fd = 0.022;
      // Frame lining the opening: full-height jambs, head and sill between them.
      if (v2) {
        const oc = o0 + 0.008, fr = shopWin ? 0.03 : 0.019, jb = shopWin ? fr * 0.8 : FB / 2;
        swp(ln(a1 + jb, oc, z0, a1 + jb, zSide), fr, tb);
        swp(ln(a2 - jb, oc, z0, a2 - jb, zSide), fr, tb);
        if (arch) {
          swp(Array.from({ length: ARCH + 1 }, (_, i) => { const [pa, za] = archPt(i, ra - FB / 2); return Pt(pa, oc, za); }), fr, tb);
          // Stone surround round the arch, then the step.
          rollV2(K, Array.from({ length: ARCH + 1 }, (_, i) => { const [pa, za] = archPt(i, ra + 0.012); return Pt(pa, 0, za); }), null, 0.018, -0.1, Math.PI + 0.1, SLOT.STONE, (_i, phi) => 0.9 + 0.3 * Math.sin(phi), false, N3, 0, true); // fine: a door arch stays round at tier 1
          bx(a1 - 0.03, a2 + 0.03, 0, 0.055, 0, 0.092, SLOT.STEP, 0.95);
          bx(a1 - 0.012, a2 + 0.012, 0, 0.03, 0.092, 0.114, SLOT.STEP, 1.02);
        } else {
          swp(ln(a1 + FB, oc, z1 - fr * 0.8, a2 - FB, z1 - fr * 0.8), fr, tb);
          if (kind === 'window') swp(ln(a1 + FB, oc, z0 + fr * 0.6, a2 - FB, z0 + fr * 0.6), fr * 1.15, tb);
          if (shopWin) K.beam(Pt(a1 - 0.03, 0.0, z0 - 0.034), Pt(a2 + 0.03, 0.0, z0 - 0.034), N3, 0.05, 0.062, SLOT.STONE, 1.05, 0.018);
        }
      } else {
      K.beam(Pt(a1 + FB / 2, o0, z0), Pt(a1 + FB / 2, o0, zSide), N3, FB, fd, tb);
      K.beam(Pt(a2 - FB / 2, o0, z0), Pt(a2 - FB / 2, o0, zSide), N3, FB, fd, tb);
      if (arch) {
        for (let i = 0; i < ARCH; i++) {
          const [pa, za] = archPt(i, ra - FB / 2), [pb, zb2] = archPt(i + 1, ra - FB / 2);
          K.beam(Pt(pa, o0, za), Pt(pb, o0, zb2), N3, FB, fd, tb);
        }
        // Stone step.
        bx(a1 - 0.03, a2 + 0.03, 0, 0.055, 0, 0.092, SLOT.STEP, 0.95);
        bx(a1 - 0.012, a2 + 0.012, 0, 0.03, 0.092, 0.114, SLOT.STEP, 1.02);
      } else {
        K.beam(Pt(a1 + FB, o0, z1 - FB / 2), Pt(a2 - FB, o0, z1 - FB / 2), N3, FB, fd, tb);
        if (kind === 'window') K.beam(Pt(a1 + FB, o0, z0 + FB / 2), Pt(a2 - FB, o0, z0 + FB / 2), N3, FB, fd + 0.008, tb);
      }
      }
      if (kind === 'window') {
        // Mullions (a vertical bar per ~0.14 m, one transom).
        const nm = Math.max(1, Math.round((a2 - a1) / (shopWin ? 0.13 : 0.17)) - 1), mr = shopWin ? 0.011 : 0.009;
        if (v2) {
          if (!K.mid) { // tier 1 has no mullions
            for (let i = 1; i <= nm; i++) { const x = a1 + ((a2 - a1) * i) / (nm + 1); swp(ln(x, -DEP + 0.002, z0 + FB, x, z1 - FB, 2), mr, tb); }
            const zm = shopWin ? z0 + (z1 - z0) * 0.64 : (z0 + z1) / 2;
            swp(ln(a1 + FB, -DEP + 0.002, zm, a2 - FB, zm, 4), mr, tb);
          }
        } else {
          for (let i = 1; i <= nm; i++) { const x = a1 + ((a2 - a1) * i) / (nm + 1); K.beam(Pt(x, -DEP, z0 + FB), Pt(x, -DEP, z1 - FB), N3, 0.016, 0.014, tb); }
          K.beam(Pt(a1 + FB, -DEP, (z0 + z1) / 2), Pt(a2 - FB, -DEP, (z0 + z1) / 2), N3, 0.016, 0.014, tb);
        }
        if (!shop && variant === 1) {
          if (v2) {
            // Shutters: broad leaves, each a few degrees off true (the right one swings a little out at the top).
            const tl = (r(5) - 0.5) * 0.02, tr = (r(6) - 0.5) * 0.02;
            K.beam(Pt(a1 - 0.045 + tl, 0.004, z0 - 0.01), Pt(a1 - 0.045 - tl, 0.004, z1 + 0.01), N3, 0.062, 0.022, SLOT.SHUTTER, 1, 0.014);
            K.beam(Pt(a2 + 0.045 + tr, 0.004, z0 - 0.01), Pt(a2 + 0.045 - tr, 0.004, z1 + 0.01), N3, 0.062, 0.022, SLOT.SHUTTER, 1, 0.014);
          } else {
            K.beam(Pt(a1 - 0.04, 0, z0), Pt(a1 - 0.04, 0, z1), N3, 0.04, 0.018, SLOT.SHUTTER);
            K.beam(Pt(a2 + 0.04, 0, z0), Pt(a2 + 0.04, 0, z1), N3, 0.04, 0.018, SLOT.SHUTTER);
          }
        } else if (!shop && variant === 2) K.beam(Pt(a1 - 0.02, 0, z0 - 0.014), Pt(a2 + 0.02, 0, z0 - 0.014), N3, 0.028, 0.04, SLOT.STONE, 1.0);
        // STYLE_V2 flower box under an upper-floor window: a timber box with domed foliage and a few blooms.
        if (v2 && !ground && !shop && variant !== 2 && r(3) < 0.5) {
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
    } else if (kind !== 'door') {
      // Light copy: the frame as four flat timber strips round the glass.
      const o = -0.003, tb = SLOT.TIMBER;
      K.quad(Pt(a1, o, z0), Pt(a1 + FB, o, z0), Pt(a1 + FB, o, z1), Pt(a1, o, z1), tb, N3);
      K.quad(Pt(a2 - FB, o, z0), Pt(a2, o, z0), Pt(a2, o, z1), Pt(a2 - FB, o, z1), tb, N3);
      K.quad(Pt(a1 + FB, o, z1 - FB), Pt(a2 - FB, o, z1 - FB), Pt(a2 - FB, o, z1), Pt(a1 + FB, o, z1), tb, N3);
      K.quad(Pt(a1 + FB, o, z0), Pt(a2 - FB, o, z0), Pt(a2 - FB, o, z0 + FB), Pt(a1 + FB, o, z0 + FB), tb, N3);
    }
  }

  // Timber frame: head beam and knee braces here; one post per junction (at the cell centre, below).
  const tb = SLOT.TIMBER;
  if (a.band) {
    // Tower band (every second floor): a thick rounded stone course in place of the timber head beam.
    if (lod) K.quad(Pt(0, 0.004, FH - HEAD_H * 1.4), Pt(LM, 0.004, FH - HEAD_H * 1.4), Pt(LM, 0.004, FH), Pt(0, 0.004, FH), SLOT.STONE, N3, [1.1, 1.1, 1.1, 1.1]);
    else K.beam(Pt(0, 0, FH - HEAD_H * 0.7), Pt(LM, 0, FH - HEAD_H * 0.7), N3, HEAD_H * 1.4, BEAM_D * 1.7, SLOT.STONE, 1.05, 0.016);
  } else if (!lod) {
    const hz = FH - HEAD_H / 2 - (STYLE_V2 ? 0.02 : 0); // V2: the head beam stays under the roof slab at the eave
    if (v2) swp(ln(0, 0, hz, LM, hz, 6), 0.027, tb);
    else K.beam(Pt(0, 0, hz), Pt(LM, 0, hz), N3, HEAD_H, BEAM_D, tb);
    const wide = op && (kind === 'garage' || (shop && ground && kind === 'window'));
    if (flush && !wide && r(1) < 0.6 && !K.mid) {
      const bh = 0.17, zt = FH - HEAD_H;
      if (v2) swp([Pt(0.062, 0, zt - bh - 0.03), Pt(0.062 + bh, 0, zt - 0.03)], 0.017, tb);
      else K.beam(Pt(0.062, 0, zt - bh), Pt(0.062 + bh, 0, zt), N3, 0.032, 0.02, tb);
    }
  } else {
    K.quad(Pt(0, 0.003, FH - HEAD_H), Pt(LM, 0.003, FH - HEAD_H), Pt(LM, 0.003, FH), Pt(0, 0.003, FH), tb, N3);
    if (flush) K.quad(Pt(0, 0.003, zb), Pt(0.06, 0.003, zb), Pt(0.06, 0.003, FH - HEAD_H), Pt(0, 0.003, FH - HEAD_H), tb, N3);
  }
  if (v2 && !a.band && !lod) {
    // Half post at the middle of the wall edge: the neighbouring cell's arm builds the mirrored half, so a straight wall carries a post every arm length.
    edgePostV2(K, Pt, N3, U3, LM, zb, FH - 0.03, 0.04, 0.034);
    const wide = op && (kind === 'garage' || (shop && ground && kind === 'window'));
    if (!wide && r(7) < 0.55 && !K.mid) { const bh = 0.17, zt = FH - HEAD_H; swp([Pt(LM - 0.058, 0, zt - bh - 0.03), Pt(LM - 0.058 - bh, 0, zt - 0.03)], 0.017, tb); }
  }
  if (post === 'full') {
    // One corner post (and corner stone) at the cell centre, chamfered all round.
    if (v2) postV2(K, cx, cy, zb, FH - 0.03, 0.054, 0.046, SLOT.TIMBER, 1, false);
    else if (!lod) K.prism(cx, cy, 0.058, zb, FH - HEAD_H, SLOT.TIMBER, 0.022, 1);
    if (ground) { if (v2) postV2(K, cx, cy, 0, PL + 0.008, 0.066, 0.06, SLOT.STONE, 0.95, true); else K.prism(cx, cy, 0.066, 0, PL + 0.008, SLOT.STONE, 0.026, 0.95); }
  }

  // Shop awning: a timber lean-to over the shopfront or the door.
  if (v2 && ground && shop && op && kind !== 'garage') {
    const a0 = kind === 'door' ? op.a1 - 0.07 : op.a1 - 0.02, a1 = kind === 'door' ? op.a2 + 0.07 : op.a2 + 0.02;
    awningV2(K, Pt, N3, U3, a0, a1, DOOR_H + 0.11, DOOR_H + 0.03, 0.17, swp, ln);
    if (kind === 'window') signV2(K, Pt, N3, U3, LM - 0.09, DOOR_H + 0.045, swp, seed * 17 + arm);
  } else if (ground && shop && op && kind !== 'garage' && !lod) {
    const a0 = kind === 'door' ? op.a1 - 0.07 : op.a1, a1 = kind === 'door' ? op.a2 + 0.07 : op.a2;
    const top = DOOR_H + 0.115, low = DOOR_H + 0.045, out = 0.15, tb = SLOT.TIMBER;
    const np = 5;
    for (let i = 0; i < np; i++) {
      const xa = a0 + ((a1 - a0) * i) / np, xb = a0 + ((a1 - a0) * (i + 1)) / np, sh = i % 2 ? 0.88 : 1;
      K.quad(Pt(xa, -0.006, top), Pt(xb, -0.006, top), Pt(xb, out, low), Pt(xa, out, low), tb, [nx * 0.35, ny * 0.35, 1], [sh * 0.9, sh * 0.9, sh, sh]);
    }
    K.quad(Pt(a0, 0, top - 0.02), Pt(a1, 0, top - 0.02), Pt(a1, out, low - 0.02), Pt(a0, out, low - 0.02), tb, [0, 0, -1], [0.5, 0.5, 0.6, 0.6]);
    K.beam(Pt(a0, out - 0.01, low), Pt(a1, out - 0.01, low), N3, 0.055, 0.022, tb);
    K.beam(Pt(a0, -0.01, top + 0.005), Pt(a1, -0.01, top + 0.005), N3, 0.05, 0.03, tb);
    K.tri(Pt(a0, 0, top - 0.02), Pt(a0, out, low - 0.02), Pt(a0, 0, low - 0.02), tb, neg(U3), 0.8, 0.8, 0.8);
    K.tri(Pt(a1, 0, top - 0.02), Pt(a1, out, low - 0.02), Pt(a1, 0, low - 0.02), tb, U3, 0.8, 0.8, 0.8);
    for (const ab of [a0 + 0.03, a1 - 0.03]) K.beam(Pt(ab, 0, top - 0.04), Pt(ab, out - 0.01, low - 0.04), ab === a0 + 0.03 ? neg(U3) : U3, 0.03, 0.016, tb);
  } else if (ground && shop && op && kind !== 'garage' && lod) {
    K.quad(Pt(op.a1, -0.006, DOOR_H + 0.115), Pt(op.a2, -0.006, DOOR_H + 0.115), Pt(op.a2, 0.15, DOOR_H + 0.045), Pt(op.a1, 0.15, DOOR_H + 0.045), SLOT.TIMBER, [nx * 0.35, ny * 0.35, 1], [0.9, 0.9, 1, 1]);
  }

  // STYLE_V2 lantern beside the door (hero lantern): an iron bracket arm, a warm glass body that glows after dusk, a dark iron cap and foot.
  if (v2 && kind === 'door' && op) {
    const sL = op.a2 + 0.09, zc = DOOR_H * 0.82, ob = 0.085;
    swp([Pt(sL, 0, zc + 0.03), Pt(sL, 0.03, zc + 0.052), Pt(sL, 0.062, zc + 0.058), Pt(sL, ob, zc + 0.045)], 0.007, SLOT.IRON);
    swp([Pt(sL, 0, zc - 0.04), Pt(sL, 0.045, zc + 0.045)], 0.005, SLOT.IRON);
    const at = Pt(sL, ob, zc);
    postV2(K, at[0], at[1], zc - 0.046, zc + 0.034, 0.03, 0.026, SLOT.LAMP, 1.15, false, true);
    postV2(K, at[0], at[1], zc + 0.032, zc + 0.05, 0.046, 0.016, SLOT.IRON, 1, true, true);
    postV2(K, at[0], at[1], zc - 0.06, zc - 0.044, 0.016, 0.03, SLOT.IRON, 0.9, true, true);
    for (let q = 0; q < 4; q++) { const th = (q * Math.PI) / 2 + Math.PI / 4; K.beam([at[0] + Math.cos(th) * 0.03, at[1] + Math.sin(th) * 0.03, zc - 0.046], [at[0] + Math.cos(th) * 0.03, at[1] + Math.sin(th) * 0.03, zc + 0.034], [Math.cos(th), Math.sin(th), 0], 0.008, 0.005, SLOT.IRON, 1, 0.002); }
  }

  if (v2 && kind === 'door' && op && a.porch) porchV2(K, Pt, N3, U3, (op.a1 + op.a2) / 2, SLOT.ROOF + owner, SLOT.WALL + owner, swp);

  // Contact shade on the ground beside the wall.
  if (ground) K.quad(Pt(0, 0, 0.03 * FH), Pt(LM, 0, 0.03 * FH), Pt(LM, 0.13 * QUAD, 0.02 * FH), Pt(0, 0.13 * QUAD, 0.02 * FH), SLOT.SKIRT, UP);
}

type PtFn = (s: number, o: number, z: number) => V3;
type SwpFn = (pts: V3[], rad: number, sl: number, shade?: number) => void;
type LnFn = (s0: number, o: number, z0: number, s1: number, z1: number, n?: number) => V3[];

/** STYLE_V2 half post at wall position `s` (the part towards the arm's own side; the neighbouring cell builds the other half): a quarter round tube, three rows, belly and taper. */
function edgePostV2(K: Kit, Pt: PtFn, N3: V3, U3: V3, s: number, z0: number, z1: number, r0: number, r1: number): void {
  const NS = K.mid ? 2 : 3, rows = K.mid ? 1 : 3, th = (i: number) => Math.PI / 2 + ((Math.PI / 2) * i) / NS;
  const pt = (i: number, j: number): { p: V3; n: NV } => {
    const f = j / rows, rr = (r0 + (r1 - r0) * f) * (1 + 0.05 * Math.sin(Math.PI * f)), z = z0 + (z1 - z0) * f, c = Pt(s, 0, z), cs = Math.cos(th(i)), sn = Math.sin(th(i));
    return { p: [c[0] + (U3[0] * cs + N3[0] * sn) * rr, c[1] + (U3[1] * cs + N3[1] * sn) * rr, z], n: [U3[0] * cs + N3[0] * sn, U3[1] * cs + N3[1] * sn, 0] };
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < NS; i++) {
    const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1), sh = j === 0 ? 0.75 : 1;
    K.quad(a.p, b.p, c.p, d.p, SLOT.TIMBER, [a.n[0] + b.n[0], a.n[1] + b.n[1], 0], [sh, sh, 1, 1], [a.n, b.n, c.n, d.n]);
  }
}

/** STYLE_V2 striped awning: alternating red and cream stripes on a gently bellied slope, scalloped valance, a rolled top rod and two slim brackets. */
function awningV2(K: Kit, Pt: PtFn, N3: V3, U3: V3, a0: number, a1: number, top: number, low: number, out: number, swp: SwpFn, ln: LnFn): void {
  const ns = 2 * Math.round((a1 - a0) / 0.085 / 2) + 1, w = (a1 - a0) / ns, rows = 3;
  const zf = (f: number) => top + (low - top) * f + 0.012 * Math.sin(Math.PI * f), dz = (f: number) => (low - top + 0.012 * Math.PI * Math.cos(Math.PI * f)) / out;
  const nf = (f: number): NV => norm([N3[0] * -dz(f), N3[1] * -dz(f), 1]);
  for (let i = 0; i < ns; i++) {
    const sl = i % 2 ? SLOT.RIB : SLOT.AWNING, xa = a0 + i * w + 0.002, xb = a0 + (i + 1) * w - 0.002, sh = i % 2 ? 1.02 : 1;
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

/** STYLE_V2 sign: an iron arm out from the wall, and a small board hanging from its tip on a short rod, facing the street (pillow boards on both faces with a red emblem). */
function signV2(K: Kit, Pt: PtFn, N3: V3, U3: V3, s: number, z: number, swp: SwpFn, id: number): void {
  const oa = 0.13;
  swp([Pt(s, 0, z), Pt(s, oa * 0.5, z + 0.006), Pt(s, oa, z)], 0.007, SLOT.IRON);
  swp([Pt(s, 0.02, z - 0.045), Pt(s, oa * 0.5, z + 0.004)], 0.005, SLOT.IRON);
  swp([Pt(s, oa, z - 0.002), Pt(s, oa, z - 0.03)], 0.004, SLOT.IRON);
  const c = Pt(s, oa, z - 0.075), neg = (v: V3): V3 => [-v[0], -v[1], -v[2]];
  for (const f of [1, -1]) {
    const nrm: V3 = f > 0 ? N3 : neg(N3), at: V3 = [c[0] + nrm[0] * 0.01, c[1] + nrm[1] * 0.01, c[2]];
    dome(K, at, U3, nrm, 0.062, 0.046, 0.014, id + (f > 0 ? 1 : 2), 1.1, SLOT.TIMBER);
    dome(K, [at[0] + nrm[0] * 0.012, at[1] + nrm[1] * 0.012, at[2]], U3, nrm, 0.024, 0.024, 0.008, id + 5, 1.1, SLOT.AWNING);
  }
}

/** STYLE_V2 round post: a 12-sided tube with smooth normals, a slight belly and a taper (`r0` at the foot, `r1` at the top); `cap` closes the top with a low dome (stone corner pillow). */
export function postV2(K: Kit, cx: number, cy: number, z0: number, z1: number, r0: number, r1: number, slot: number, shade: number, cap: boolean, fine = false): void {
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

/** STYLE_V2 chimney (hero style): a rounded-rectangle stone tube with a slight taper, domed cobbles on its faces, a terracotta collar and a round flue pot. */
function chimneyV2(K: Kit, x: number, y: number, zb: number, zt: number): void {
  const hw = 0.08, hd = 0.066, rc = 0.026, N = 3, rows = 5;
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
  tube(ring(0), zb, zt, 0.07, 0.07, SLOT.STONE, 0.9, rows);
  const rowsC = Math.max(1, Math.round((zt - zb - 0.2) / 0.062));
  for (let f = 0; f < 4; f++) {
    const n: V3 = [f === 0 ? 1 : f === 2 ? -1 : 0, f === 1 ? 1 : f === 3 ? -1 : 0, 0], t: V3 = [-n[1], n[0], 0], hh = f % 2 === 0 ? hw : hd, span = (f % 2 === 0 ? hd : hw) - rc * 0.4;
    for (let row = 0; row < rowsC; row++) {
      const cz = zb + 0.14 + row * 0.062 + (zt - zb - 0.2 - rowsC * 0.062) / 2, sc = 1 - 0.07 * ((cz - zb) / (zt - zb));
      for (let i = 0; i < 2; i++) {
        const off = (i - 0.5 + (row % 2 ? 0.25 : -0.25)) * (span * 1.15);
        dome(K, [x + n[0] * hh * sc + t[0] * off, y + n[1] * hh * sc + t[1] * off, cz], t, n, 0.028, 0.03, 0.016, f * 977 + row * 31 + i);
      }
    }
  }
  tube(ring(0.02), zt - 0.004, zt + 0.045, 0, 0, SLOT.CHIMNEY, 1, 2);
  K.fan(ring(0.02).map((q): V3 => [x + q.p[0], y + q.p[1], zt + 0.045]), [x, y, zt + 0.05], SLOT.CHIMNEY, [0, 0, 1], new Array(16).fill(1.05), 1.1);
  postV2(K, x, y, zt + 0.04, zt + 0.13, 0.034, 0.03, SLOT.CHIMNEY, 0.85, true);
}

/** STYLE_V2 gabled porch over a front door: two round posts, a beam, knee braces and a small shingled gable roof with rolled rims (the hero townhouse porch). */
function porchV2(K: Kit, Pt: PtFn, N3: V3, U3: V3, ac: number, roofSlot: number, wallSlot: number, swp: SwpFn): void {
  const out = 0.22, hwp = 0.19, zr = DOOR_H + 0.06, rh = 0.092, fo = out + 0.03, e0 = ac - hwp - 0.05, e1 = ac + hwp + 0.05, ze = zr + 0.014;
  const T = SLOT.TIMBER;
  for (const s of [ac - hwp, ac + hwp]) {
    const p = Pt(s, out - 0.02, 0);
    postV2(K, p[0], p[1], 0.0, zr, 0.027, 0.022, T, 1, false);
    postV2(K, p[0], p[1], 0.0, 0.03, 0.04, 0.036, SLOT.STONE, 0.95, true);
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
  for (const [sd, dir] of [[e0, neg(U3)], [e1, U3]] as const) rollV2(K, [Pt(sd, 0, ze), Pt(sd, fo / 2, ze), Pt(sd, fo, ze)], null, 0.013, -0.1, Math.PI + 0.1, roofSlot, rimShade, false, dir, 0);
  rollV2(K, [Pt(ac, 0, ze + rh + 0.004), Pt(ac, fo / 2, ze + rh + 0.004), Pt(ac, fo, ze + rh + 0.004)], null, 0.018, -0.1, Math.PI + 0.1, roofSlot, rimShade, false, null, 0);
  K.tri(Pt(e0, fo, ze), Pt(e1, fo, ze), Pt(ac, fo, ze + rh), wallSlot, N3, 0.85, 0.85, 1);
  swp([Pt(e0 - 0.004, fo, ze - 0.012), Pt(ac, fo, ze + rh - 0.004)], 0.011, T);
  swp([Pt(e1 + 0.004, fo, ze - 0.012), Pt(ac, fo, ze + rh - 0.004)], 0.011, T);
}

/** STYLE_V2 cupola on a roof apex (hero hall): a cream round drum with four glass windows, a terracotta cone and a bead on top. */
export function cupolaV2(K: Kit, [x, y, z]: V3, wallSlot: number, seed: number): void {
  postV2(K, x, y, z - 0.02, z + 0.17, 0.098, 0.092, wallSlot, 1, false);
  for (let q = 0; q < 4; q++) {
    const th = (q * Math.PI) / 2 + Math.PI / 4, c = Math.cos(th), sn = Math.sin(th);
    dome(K, [x + c * 0.094, y + sn * 0.094, z + 0.09], [-sn, c, 0], [c, sn, 0], 0.026, 0.04, 0.012, seed + q, 1.1, SLOT.GLASS);
  }
  postV2(K, x, y, z + 0.165, z + 0.19, 0.125, 0.12, SLOT.CHIMNEY, 1.05, false);
  postV2(K, x, y, z + 0.185, z + 0.42, 0.13, 0.012, SLOT.CHIMNEY, 1, true);
  postV2(K, x, y, z + 0.41, z + 0.45, 0.02, 0.016, SLOT.STEP, 1.2, true);
}

/** Stone chimney stack with a terracotta cap: a chamfered core with cobble domes on its four faces. */
export function chimney(K: Kit, x: number, y: number, zBase: number, zTop: number, lod: boolean): void {
  if (STYLE_V2 && !lod) return chimneyV2(K, x, y, zBase, zTop);
  const hw = 0.075, ch = 0.02;
  K.prism(x, y, hw, zBase, zTop, SLOT.STONE, ch, 0.8);
  if (!lod) {
    const rows = Math.max(1, Math.round((zTop - zBase - 0.2) / 0.062));
    for (let f = 0; f < 4; f++) {
      const n: V3 = [f === 0 ? 1 : f === 2 ? -1 : 0, f === 1 ? 1 : f === 3 ? -1 : 0, 0], t: V3 = [-n[1], n[0], 0];
      for (let row = 0; row < rows; row++) {
        const cz = zBase + 0.14 + row * 0.062 + (zTop - zBase - 0.2 - rows * 0.062) / 2;
        for (let i = 0; i < 2; i++) {
          const off = (i - 0.5 + (row % 2 ? 0.25 : -0.25)) * 0.056;
          dome(K, [x + n[0] * hw + t[0] * off, y + n[1] * hw + t[1] * off, cz], t, n, 0.028, 0.03, 0.016, f * 977 + row * 31 + i);
        }
      }
    }
  }
  K.prism(x, y, hw + 0.022, zTop, zTop + 0.05, SLOT.CHIMNEY, 0.018, 1);
}
