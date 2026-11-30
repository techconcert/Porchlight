import { DOOR_H, DOOR_W, FLOOR_HEIGHT, GARAGE_H, GARAGE_W, QUAD, WINDOW_H, WINDOW_SILL, WINDOW_W } from '../config';
import { C, Frame, Kit, mid, P, rnd, SLOT, type V3 } from './kit';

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
const POST_W = 0.045, POST_D = 0.03, HEAD_H = 0.055, BEAM_D = 0.028;
const FB = 0.028; // frame width inside an opening
const DEP = 0.035; // recess of glass and doors
const FH = FLOOR_HEIGHT;

interface Op { a1: number; a2: number; z0: number; z1: number }

/** Domed cobble: a flat hexagonal outline on the surface with a raised apex (six triangles, faceted like a pebble). */
export function dome(K: Kit, centre: V3, T: V3, N: V3, ra: number, rz: number, h: number, id: number, tone = 1): void {
  const ring: V3[] = [], sh: number[] = [];
  const ang0 = (rnd(id, 1) - 0.5) * 0.5;
  for (let i = 0; i < 6; i++) {
    const th = ang0 + (i * Math.PI) / 3, rad = 0.82 + 0.1 * rnd(id, 10 + i);
    const x = Math.cos(th) * ra * rad, y = Math.sin(th) * rz * rad;
    ring.push([centre[0] + T[0] * x, centre[1] + T[1] * x, centre[2] + y]);
    sh.push((0.58 + 0.1 * rnd(id, 20 + i)) * tone);
  }
  const apex: V3 = [centre[0] + N[0] * h, centre[1] + N[1] * h, centre[2]];
  K.fan(ring, apex, SLOT.STONE, N, sh, (0.95 + 0.17 * rnd(id, 2)) * tone);
}

export function wallArm(K: Kit, a: { arm: number; owner: number; other: number; variant: number; kind: Opening; ground: boolean; shop: boolean; lod: boolean; seed: number; post: CornerPost }): void {
  const { arm, owner, other, variant, kind, ground, shop, lod, seed, post } = a;
  const M = mid(arm);
  const ux = (M[0] - C[0]) / 0.5, uy = (M[1] - C[1]) / 0.5;
  const qc = (k: number) => [(P[k]![0] + C[0]) / 2, (P[k]![1] + C[1]) / 2];
  let nx = qc(other)[0]! - qc(owner)[0]!, ny = qc(other)[1]! - qc(owner)[1]!;
  const nl = Math.hypot(nx, ny);
  nx /= nl; ny /= nl;
  const cx = C[0] * QUAD, cy = C[1] * QUAD;
  const Pt = (s: number, o: number, z: number): V3 => [cx + ux * s + nx * o, cy + uy * s + ny * o, z];
  const N3: V3 = [nx, ny, 0], U3: V3 = [ux, uy, 0], UP: V3 = [0, 0, 1];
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

  // Opening, if any.
  const ac = LM / 2;
  let op: Op | null = null;
  if (kind === 'door') op = { a1: ac - DOOR_W / 2, a2: ac + DOOR_W / 2, z0: 0, z1: DOOR_H };
  else if (kind === 'garage') op = { a1: ac - GARAGE_W / 2, a2: ac + GARAGE_W / 2, z0: 0, z1: GARAGE_H };
  else if (kind === 'window') {
    if (ground && shop) op = { a1: 0.14, a2: LM - 0.14, z0: PL, z1: DOOR_H };
    else {
      const f = variant === 1 ? 0.8 : variant === 2 ? 1.15 : 1, z0 = ground ? PL : 0.24;
      op = { a1: ac - (WINDOW_W * f) / 2, a2: ac + (WINDOW_W * f) / 2, z0, z1: z0 + WINDOW_H - (variant === 2 ? 0.02 : 0) };
    }
  }
  const arch = kind === 'door';

  // Plaster: pillowed panels around the opening.
  const piece = (a0: number, a1: number, z0: number, z1: number) => {
    if (a1 - a0 < 0.004 || z1 - z0 < 0.004) return;
    const ring: V3[] = [Pt(a0, 0, z0), Pt(a1, 0, z0), Pt(a1, 0, z1), Pt(a0, 0, z1)];
    if (lod) K.quad(ring[0]!, ring[1]!, ring[2]!, ring[3]!, slot, N3);
    else K.fan(ring, Pt((a0 + a1) / 2, 0, (z0 + z1) / 2), slot, N3, [0.93, 0.93, 0.94, 0.94], 1.02);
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
    if (!lod) {
      const rowH = PL / 2, n = 7, w = LM / n;
      for (let row = 0; row < 2; row++) {
        const items: [number, number][] = [];
        if (row === 0) for (let i = 0; i < n; i++) items.push([(i + 0.5) * w, w]);
        else { items.push([w / 4, w / 2]); for (let i = 1; i < n; i++) items.push([i * w, w]); items.push([LM - w / 4, w / 2]); }
        items.forEach(([c, wd], i) => {
          if (op && (kind === 'door' || kind === 'garage') && c + wd / 2 > op.a1 - 0.015 && c - wd / 2 < op.a2 + 0.015) return;
          dome(K, Pt(c, PO, rowH * (row + 0.5)), U3, N3, wd / 2, rowH / 2, 0.026 + 0.012 * rnd(seed + arm, row * 31 + i), seed * 211 + arm * 53 + row * 31 + i);
        });
      }
    }
  }

  // Openings.
  if (op) {
    const { a1, a2, z0, z1 } = op;
    const glassSlot = kind === 'door' ? SLOT.DOOR : kind === 'garage' ? SLOT.GARAGE : shop ? SLOT.SHOPGLASS : SLOT.GLASS;
    const ra = (a2 - a1) / 2, am = (a1 + a2) / 2, zs = z1 - ra;
    const archPt = (i: number, rad = ra): [number, number] => { const th = Math.PI * (1 - i / 4); return [am + rad * Math.cos(th), zs + rad * Math.sin(th)]; };
    const top = (x: number) => zs + Math.sqrt(Math.max(0, ra * ra - (x - am) ** 2));
    if (arch) {
      for (let i = 0; i < 4; i++) {
        const [pa, za] = archPt(i), [pb, zb2] = archPt(i + 1);
        K.quad(Pt(pa, 0, za), Pt(pb, 0, zb2), Pt(pb, 0, FH), Pt(pa, 0, FH), slot, N3, [0.85, 0.85, 1, 1]);
        const pm = (pa + pb) / 2, zm = (za + zb2) / 2;
        K.quad(Pt(pa, 0, za), Pt(pa, -DEP, za), Pt(pb, -DEP, zb2), Pt(pb, 0, zb2), slot, [(am - pm) * ux, (am - pm) * uy, zs - zm], [0.6, 0.6, 0.6, 0.6]);
      }
    }
    const zSide = arch ? zs : z1;
    // Reveal: the four faces inside the opening (jambs, sill and head).
    const ds = op.z0 === 0 && ground ? [[PL, PO]] : [];
    K.quad(Pt(a1, 0, z0), Pt(a1, -DEP, z0), Pt(a1, -DEP, zSide), Pt(a1, 0, zSide), slot, U3, [0.6, 0.55, 0.55, 0.6]);
    K.quad(Pt(a2, 0, z0), Pt(a2, -DEP, z0), Pt(a2, -DEP, zSide), Pt(a2, 0, zSide), slot, neg(U3), [0.6, 0.55, 0.55, 0.6]);
    if (ds.length) {
      K.quad(Pt(a1, PO, 0), Pt(a1, 0, 0), Pt(a1, 0, PL), Pt(a1, PO, PL), SLOT.STONE, U3, [0.6, 0.6, 0.7, 0.7]);
      K.quad(Pt(a2, PO, 0), Pt(a2, 0, 0), Pt(a2, 0, PL), Pt(a2, PO, PL), SLOT.STONE, neg(U3), [0.6, 0.6, 0.7, 0.7]);
    }
    if (!arch) {
      if (z0 > 0) K.quad(Pt(a1, 0, z0), Pt(a2, 0, z0), Pt(a2, -DEP, z0), Pt(a1, -DEP, z0), slot, UP, [0.9, 0.9, 0.8, 0.8]);
      K.quad(Pt(a1, 0, z1), Pt(a2, 0, z1), Pt(a2, -DEP, z1), Pt(a1, -DEP, z1), slot, [0, 0, -1], [0.55, 0.55, 0.45, 0.45]);
    }
    // Glass or door slab, recessed.
    if (kind === 'door') {
      for (let k = 0; k < 4; k++) {
        const xa = a1 + (k * (a2 - a1)) / 4, xb = a1 + ((k + 1) * (a2 - a1)) / 4, sh = k % 2 ? 0.88 : 1;
        K.quad(Pt(xa, -DEP, 0), Pt(xb, -DEP, 0), Pt(xb, -DEP, top(xb)), Pt(xa, -DEP, top(xa)), SLOT.DOOR, N3, [sh * 0.8, sh * 0.8, sh, sh]);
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
      K.beam(Pt(a1 + FB / 2, o0, z0), Pt(a1 + FB / 2, o0, zSide), N3, FB, fd, tb);
      K.beam(Pt(a2 - FB / 2, o0, z0), Pt(a2 - FB / 2, o0, zSide), N3, FB, fd, tb);
      if (arch) {
        for (let i = 0; i < 4; i++) {
          const [pa, za] = archPt(i, ra - FB / 2), [pb, zb2] = archPt(i + 1, ra - FB / 2);
          K.beam(Pt(pa, o0, za), Pt(pb, o0, zb2), N3, FB, fd, tb);
        }
        // Stone step.
        bx(a1 - 0.03, a2 + 0.03, 0, 0.055, 0, 0.092, SLOT.STONE, 0.95);
        bx(a1 - 0.012, a2 + 0.012, 0, 0.03, 0.092, 0.114, SLOT.STONE, 1.02);
      } else {
        K.beam(Pt(a1 + FB, o0, z1 - FB / 2), Pt(a2 - FB, o0, z1 - FB / 2), N3, FB, fd, tb);
        if (kind === 'window') K.beam(Pt(a1 + FB, o0, z0 + FB / 2), Pt(a2 - FB, o0, z0 + FB / 2), N3, FB, fd + 0.008, tb);
      }
      if (kind === 'window') {
        // Mullions (a vertical bar per ~0.14 m, one transom).
        const nm = Math.max(1, Math.round((a2 - a1) / 0.17) - 1);
        for (let i = 1; i <= nm; i++) { const x = a1 + ((a2 - a1) * i) / (nm + 1); K.beam(Pt(x, -DEP, z0 + FB), Pt(x, -DEP, z1 - FB), N3, 0.016, 0.014, tb); }
        K.beam(Pt(a1 + FB, -DEP, (z0 + z1) / 2), Pt(a2 - FB, -DEP, (z0 + z1) / 2), N3, 0.016, 0.014, tb);
        if (!shop && variant === 1) {
          K.beam(Pt(a1 - 0.04, 0, z0), Pt(a1 - 0.04, 0, z1), N3, 0.04, 0.018, SLOT.SHUTTER);
          K.beam(Pt(a2 + 0.04, 0, z0), Pt(a2 + 0.04, 0, z1), N3, 0.04, 0.018, SLOT.SHUTTER);
        } else if (!shop && variant === 2) K.beam(Pt(a1 - 0.02, 0, z0 - 0.014), Pt(a2 + 0.02, 0, z0 - 0.014), N3, 0.028, 0.04, SLOT.STONE, 1.0);
      } else if (kind === 'garage') {
        for (const f of [0.32, 0.68]) K.beam(Pt(a1 + FB, -DEP, z1 * f), Pt(a2 - FB, -DEP, z1 * f), N3, 0.03, 0.018, SLOT.RIB);
      }
    }
  }

  // Timber frame: head beam, posts, knee braces.
  if (!lod) {
    const tb = SLOT.TIMBER;
    K.beam(Pt(0, 0, FH - HEAD_H / 2), Pt(LM, 0, FH - HEAD_H / 2), N3, HEAD_H, BEAM_D, tb);
    K.beam(Pt(LM - POST_W / 2, 0, zb), Pt(LM - POST_W / 2, 0, FH - HEAD_H), N3, POST_W, POST_D, tb, 1, 0.008);
    if (post === 'half') K.beam(Pt(POST_W / 2, 0, zb), Pt(POST_W / 2, 0, FH - HEAD_H), N3, POST_W, POST_D, tb, 1, 0.008);
    const wide = op && (kind === 'garage' || (shop && ground && kind === 'window'));
    if (!wide && r(1) < 0.55) {
      const bh = 0.16, zt = FH - HEAD_H;
      K.beam(Pt(POST_W, 0, zt - bh), Pt(POST_W + bh, 0, zt), N3, 0.03, 0.02, tb);
      K.beam(Pt(LM - POST_W, 0, zt - bh), Pt(LM - POST_W - bh, 0, zt), N3, 0.03, 0.02, tb);
    }
  }
  if (post === 'full') {
    // One corner post (and corner stone) at the cell centre, chamfered all round.
    if (!lod) K.prism(cx, cy, 0.05, zb, FH - HEAD_H, SLOT.TIMBER, 0.017, 1);
    if (ground) K.prism(cx, cy, 0.056, 0, PL + 0.008, SLOT.STONE, 0.02, 0.95);
  }

  // Shop awning: a timber lean-to over the shopfront or the door.
  if (ground && shop && op && kind !== 'garage' && !lod) {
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

  // Contact shade on the ground beside the wall.
  if (ground) K.quad(Pt(0, 0, 0.03 * FH), Pt(LM, 0, 0.03 * FH), Pt(LM, 0.13 * QUAD, 0.02 * FH), Pt(0, 0.13 * QUAD, 0.02 * FH), SLOT.SKIRT, UP);
}

/** Stone chimney stack with a terracotta cap: a chamfered core with cobble domes on its four faces. */
export function chimney(K: Kit, x: number, y: number, zBase: number, zTop: number, lod: boolean): void {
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
