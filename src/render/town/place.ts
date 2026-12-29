import { UV_CODE } from '../../theme/surfaces';
import { Color } from 'three';
import type { Warp } from '../../modules/shell/roofinfo';
import type { Grid } from '../../grid/grid';
import type { Occupancy } from '../../grid/occupancy';
import { hash } from '../../grid/rng';
import { latticeField } from '../../grid/terrain';
import { SLOT, STONE_SLOTS, sandMix, type Template } from '../../modules/kit';
import type { Pick } from '../../modules/select';
import { FLOOR_HEIGHT, QUAD } from '../../config';
import { theme } from '../../theme';
import { MAT } from '../../theme/surfaces';
import { col } from '../../theme/geo';
import { bendField } from '../bend';
import { fallEdges, fallLift, liftWeight, subdivide } from '../falls';
import { meadowColor } from '../meadow';
import { creaseMask, FOUND_SINK, frameOf, KEEP_WHOLE, refineTemplate } from '../slope';
import { BANK_LIT, GROUND_LIT, ROAD_LIT, ROOF_LIT, SNOWCAP_LIT, WATER_LIT } from './shader';

/** What mapping a template onto a quad reads of the town. */
export interface PlaceCtx {
  readonly grid: Grid;
  readonly occ: Occupancy;
  readonly slots: number;
  /** Template cache by key (also holds the slope-refined and subdivided variants). */
  readonly cache: Map<string, Template>;
  /** Unit id per cell (level * V + vertex); the town reassigns it, so it is read through this view. */
  readonly unit: Int32Array;
  readonly groundAt: (x: number, y: number) => number;
  wallColour(v: number, level: number): [number, number, number];
  stoneRgb(v: number): [number, number, number];
  roofRgb(v: number): [number, number, number];
  /** Shingle style (0..3) of the building on vertex v. */
  shingleAt(v: number): number;
  /** Awning stripe colour of the shop on vertex v (R6 #70). */
  awningRgb(v: number): [number, number, number];
}

const baked = () => theme().palette.baked;
const tmp = new Color();
/** `lit` per vertex: 0 for most surfaces; window glass carries a switch-on threshold (negative for workplaces). */
/** `bid`: building id of the cell (index into the home-occupied texture). */
export interface Geo { pos: number[]; nor: number[]; col: number[]; lit: number[]; bid: number[]; sm: number[]; srf: number[]; /** Surface coordinates (metres along the course, up the slope) of vertices whose material code is raised by `UV_CODE`; else 0, 0. */ suv: number[]; /** QA only (src/qa/meshcheck.ts): when set, the colour slot of every triangle is recorded here; rendering never reads it. */ tag?: number[]; /** Set while building tier 2 buildings: small parts go to `det`. */ split?: boolean; /** Tier 2 buildings: the triangles of the small parts (DETAIL_SLOTS) go here and follow the rest in the far copy, which stops short of them at a distance. */ det?: Geo }
export const newGeo = (): Geo => ({ pos: [], nor: [], col: [], lit: [], bid: [], sm: [], srf: [], suv: [] });
/** Parts too small to see from afar (timber, rails, shutters, iron, steps, lanterns, blooms, foliage): the far copy of a chunk draws them only within TIERS.detail of the camera. */
export const DETAIL_SLOTS = new Set<number>([SLOT.TRIM, SLOT.SHUTTER, SLOT.LINE, SLOT.RIB, SLOT.TIMBER, SLOT.IRON, SLOT.STEP, SLOT.LEAF, SLOT.RAIL, SLOT.BLOOM, SLOT.LAMP]);
/** The slots of a waterfall quad that are cut finer (the meadow beside the fall). */
const FALL_MEADOW: ReadonlySet<number> = new Set([SLOT.MEADOW]);
const TWIST_LIMIT = 0.65;
const AO_Z = 0.2;

/** Surface material (theme `surfaces`, render/surface.ts) of a triangle of `slot`; `v` is the vertex that owns it (roofs). */
function surfaceOf(ctx: PlaceCtx, slot: number, v: number): number {
  const k = theme().surfaces;
  if (slot < 4) return MAT[k.wall];
  if (slot < 8) return MAT[k.roof[ctx.shingleAt(v)] ?? k.roof[0]];
  if (slot === SLOT.CHIMNEY || (STONE_SLOTS as number[]).includes(slot) || (slot >= SLOT.STONEB && slot < SLOT.STONEB + 4)) return MAT[k.stone];
  if (slot === SLOT.PLANK) return MAT[k.plank];
  if (slot === SLOT.SIDEWALK || slot === SLOT.CURB) return MAT[k.walk];
  if (slot === SLOT.ROAD) return MAT[k.road];
  if (slot === SLOT.MEADOW) return MAT[k.ground];
  return 0;
}

/** Map the template of `key` (built by `make` the first time) onto quad q at `slot`; the corners of the template sit on quad vertices vid[pick.perm]. */
export function place(ctx: PlaceCtx, key: string, make: () => Template, q: number, slot: number, pick: Pick, vid: number[], g: Geo,
  /** The underside of the roof standing over this cell (theme/bay/kit/roof2.ts `roofCeiling`): no vertex may rise above it. */
  under?: (x: number, z: number) => number): boolean {
  const { positions: gp } = ctx.grid, level = slot - 1, cell = q * ctx.slots + slot;
  let tpl = ctx.cache.get(key);
  if (!tpl) {
    tpl = make();
    ctx.cache.set(key, tpl);
  }
  if (!tpl.slot.length) return true;
  const keepTrim = !!tpl.keepTrim; // (read before the slope copies below)
  const V = ctx.grid.vertexCount, sv = vid.find((v) => ctx.occ.solid(v, level)), fv = vid.find((v) => ctx.occ.floors(v) > 0);
  const bid = slot === 0 ? 0 : sv !== undefined ? Math.max(0, ctx.unit[level * V + sv]!) : fv === undefined ? 0 : Math.max(0, ctx.unit[(ctx.occ.floors(fv) - 1) * V + fv]!);

  // Heights (v4 heights spec 2.3, 6.1): ground cells ride the smooth ground field of their four corners, building cells stand flat on the constant base of their level.
  const relief = ctx.occ.relief, hc = relief && slot === 0 ? vid.map((v) => ctx.occ.groundY(v)) : null;
  const flatG = hc !== null && hc[0] === hc[1] && hc[1] === hc[2] && hc[2] === hc[3], baseY = relief && slot > 0 ? ctx.occ.groundY(sv ?? fv ?? vid[0]!) : 0;
  // On a slope the ground template is cut along the creases of the plinth surface (render/slope.ts) and its vertices ride that surface (`latticeField`, in the quad's own frame `fr` with corner heights `hq`).
  const fr = hc !== null && !flatG ? frameOf(pick.perm) : null;
  const hq = fr ? [0, 1, 2, 3].map((c) => ctx.occ.groundY(ctx.grid.quads[q * 4 + c]!)) : null;
  if (fr) {
    const mask = creaseMask(hq!);
    if (mask) {
      const rk = `${key}|${fr.x0}${fr.ax}${fr.ay}${fr.y0}${fr.bx}${fr.by}|${mask}`;
      let rt = ctx.cache.get(rk);
      if (!rt) { rt = refineTemplate(tpl, fr, mask, KEEP_WHOLE); ctx.cache.set(rk, rt); }
      tpl = rt;
    }
  }
  // A waterfall quad: the water, its banks and the meadow beside them are lifted off the ground field (render/falls.ts), and the meadow is cut fine enough to follow.
  const fe = fr ? fallEdges(ctx.grid, ctx.occ, q) : null, lf = [0, 0], lg = [0, 0, 0, 0, 0, 0], lgOn = [false, false, false], fdir = fe ? fallDir(ctx, q, fe) : null;
  if (fe) {
    const sk = `${key}|${fr!.x0}${fr!.ax}${fr!.ay}${fr!.y0}${fr!.bx}${fr!.by}|${creaseMask(hq!)}|S`;
    let st = ctx.cache.get(sk);
    if (!st) { st = subdivide(tpl, FALL_MEADOW, 2); ctx.cache.set(sk, st); }
    tpl = st;
  }
  // A ground floor on a slope: the part of its template below the floor line (the foundation, the lower treads of a stoop) is cut at the plinth surface under it, and the contact shade rides that surface (`bfr`, `bhq`).
  const bfr = hc === null && relief && slot === 1 ? frameOf(pick.perm) : null, bhq = bfr ? [0, 1, 2, 3].map((c) => ctx.occ.groundY(ctx.grid.quads[q * 4 + c]!)) : null, onSlope = bhq !== null && !bhq.every((h) => h === baseY);
  const gx = vid.map((v) => gp[v * 2]!), gy = vid.map((v) => gp[v * 2 + 1]!);
  // Lantern buildings keep the plain bilinear warp: the street bend would bow a long roof's ridge and eaves along the relaxed grid (#185).
  const bend = slot > 0 && theme().id === 'lantern' ? null : bendField(ctx.grid, q, vid, gx, gy), dq = [0, 0];
  // Quads with a strong bilinear twist would pull wall details off the wall: drop the loose ones (shutters, trim, ribs, steps); timber and iron stay so frames, posts, awnings and lanterns survive.
  const mean = (Math.hypot(gx[1]! - gx[0]!, gy[1]! - gy[0]!) + Math.hypot(gx[2]! - gx[1]!, gy[2]! - gy[1]!) + Math.hypot(gx[3]! - gx[2]!, gy[3]! - gy[2]!) + Math.hypot(gx[0]! - gx[3]!, gy[0]! - gy[3]!)) / 4;
  const twisted = Math.hypot(gx[0]! - gx[1]! + gx[2]! - gx[3]!, gy[0]! - gy[1]! + gy[2]! - gy[3]!) > TWIST_LIMIT * mean;
  // Meadow tops in water cells blend the plinth's per-corner colours (the scene's plinth is cut out under them).
  const corner = tpl.slot.includes(SLOT.MEADOW) ? vid.map((_v, k) => plinthColor(gx[k]!, -gy[k]!)) : null;
  const mc = [0, 0, 0, 0, 0, 0, 0, 0, 0], sn = [0, 0, 0, 0, 0, 0, 0, 0, 0], tn = tpl.nrm, tf = tpl.fade, QM = 1 / QUAD, smc = [0, 0, 0];
  const t = tpl.pos, w = [0, 0, 0, 0], p = new Array<number>(9), zs = [0, 0, 0];
  for (let i = 0; i < tpl.slot.length; i++) {
    const isMeadow = tpl.slot[i] === SLOT.MEADOW;
    for (let j = 0; j < 3; j++) {
      const X = t[(i * 3 + j) * 3]!, Y = t[(i * 3 + j) * 3 + 1]!, Z = t[(i * 3 + j) * 3 + 2]!;
      w[0] = (1 - X) * (1 - Y); w[1] = X * (1 - Y); w[2] = X * Y; w[3] = (1 - X) * Y;
      const jj = pick.mirror ? (j === 0 ? 0 : 3 - j) : j; // mirrored placement flips winding
      lgOn[jj] = false;
      p[jj * 3] = w[0]! * gx[0]! + w[1]! * gx[1]! + w[2]! * gx[2]! + w[3]! * gx[3]!;
      p[jj * 3 + 2] = -(w[0]! * gy[0]! + w[1]! * gy[1]! + w[2]! * gy[2]! + w[3]! * gy[3]!);
      if (bend) { bend(X, Y, dq); p[jj * 3] = p[jj * 3]! + dq[0]!; p[jj * 3 + 2] = p[jj * 3 + 2]! - dq[1]!; }
      if (fr) {
        // The land under the point after the street bend moved it sideways: the cell coordinates it now sits at (one Jacobian step of the bilinear warp).
        let sX = X, sY = Y;
        if (bend) {
          const xX = (1 - Y) * (gx[1]! - gx[0]!) + Y * (gx[2]! - gx[3]!), xY = (1 - X) * (gx[3]! - gx[0]!) + X * (gx[2]! - gx[1]!), yX = (1 - Y) * (gy[1]! - gy[0]!) + Y * (gy[2]! - gy[3]!), yY = (1 - X) * (gy[3]! - gy[0]!) + X * (gy[2]! - gy[1]!);
          const dj = xX * yY - xY * yX || 1e-9;
          sX += (yY * dq[0]! - xY * dq[1]!) / dj; sY += (-yX * dq[0]! + xX * dq[1]!) / dj;
        }
        const xq = fr.x0 + fr.ax * sX + fr.ay * sY, yq = fr.y0 + fr.bx * sX + fr.by * sY;
        p[jj * 3 + 1] = Z + latticeField(hq![0]!, hq![1]!, hq![2]!, hq![3]!, xq, yq);
        if (fe) {
          const lw = liftWeight(tpl.slot[i]!, Z);
          if (lw >= 0) { fallLift(hq!, fe, xq, yq, lf); p[jj * 3 + 1] = p[jj * 3 + 1]! + lf[0]! + lw * (lf[1]! - lf[0]!); }
          if (tpl.slot[i] === SLOT.MEADOW) { lgOn[jj] = true; liftGrad(ctx, hq!, fe, q, xq, yq, lg, jj * 2); } // (the lifted meadow shades smooth)
        }
      } else {
        p[jj * 3 + 1] = slot === 0 ? Z + (hc === null ? 0 : hc[0]!) : baseY + (level + Z) * FLOOR_HEIGHT;
        if (onSlope && (Z < -1e-6 || tpl.slot[i] === SLOT.SKIRT)) {
          let sX = X, sY = Y;
          if (bend) { // (the land under the point after the street bend moved it, as for ground cells)
            const xX = (1 - Y) * (gx[1]! - gx[0]!) + Y * (gx[2]! - gx[3]!), xY = (1 - X) * (gx[3]! - gx[0]!) + X * (gx[2]! - gx[1]!), yX = (1 - Y) * (gy[1]! - gy[0]!) + Y * (gy[2]! - gy[3]!), yY = (1 - X) * (gy[3]! - gy[0]!) + X * (gy[2]! - gy[1]!);
            const dj = xX * yY - xY * yX || 1e-9;
            sX += (yY * dq[0]! - xY * dq[1]!) / dj; sY += (-yX * dq[0]! + xX * dq[1]!) / dj;
          }
          const g = latticeField(bhq![0]!, bhq![1]!, bhq![2]!, bhq![3]!, bfr!.x0 + bfr!.ax * sX + bfr!.ay * sY, bfr!.y0 + bfr!.bx * sX + bfr!.by * sY);
          p[jj * 3 + 1] = Z < -1e-6 ? Math.max(p[jj * 3 + 1]!, g - FOUND_SINK) : g + Z * FLOOR_HEIGHT;
        }
      }
      if (under) p[jj * 3 + 1] = Math.min(p[jj * 3 + 1]!, under(p[jj * 3]!, p[jj * 3 + 2]!));
      zs[jj] = Z;
      sn[jj * 3] = 0; sn[jj * 3 + 1] = 0; sn[jj * 3 + 2] = 0; smc[jj] = 0;
      if (tn) {
        const mx = tn[(i * 3 + j) * 3]!, my = tn[(i * 3 + j) * 3 + 1]!, mz = tn[(i * 3 + j) * 3 + 2]!;
        if (mx !== 0 || my !== 0 || mz !== 0) {
          // Smooth normal (metric cell frame) onto the real quad: inverse transpose of the bilinear warp's Jacobian.
          const a = ((1 - Y) * (gx[1]! - gx[0]!) + Y * (gx[2]! - gx[3]!)) * QM, b = ((1 - X) * (gx[3]! - gx[0]!) + X * (gx[2]! - gx[1]!)) * QM;
          const c = ((1 - Y) * (gy[1]! - gy[0]!) + Y * (gy[2]! - gy[3]!)) * QM, d = ((1 - X) * (gy[3]! - gy[0]!) + X * (gy[2]! - gy[1]!)) * QM;
          const det = a * d - b * c || 1e-9;
          smc[jj] = Math.round(Math.hypot(mx, my, mz));
          let hx = (d * mx - c * my) / det, hy = (-b * mx + a * my) / det;
          // Border fade in world space: remove (1 - f) of the slope across the world line of the border (the world perpendicular to the border's own direction, the same
          // for both cells that share it), keeping the slope along it: the normal on a shared border then depends on the border alone.
          const fo = (i * 3 + j) * 4, esx = tf?.[fo + 2] ?? 0, esy = tf?.[fo + 3] ?? 0;
          if (tf && tf[fo]! < 0) {
            // Plaster: towards the middle of the wall edge tilt the horizontal normal onto the world direction of the grid edge, which both cells that share the wall agree on (their arms meet at an angle on the irregular grid).
            const ex = a * esx + b * esy, ey = c * esx + d * esy, el = Math.hypot(ex, ey) || 1, hl = Math.hypot(hx, hy) || 1, k = -tf[fo]!;
            let tx = (1 - k) * (hx / hl) + k * (ex / el), ty = (1 - k) * (hy / hl) + k * (ey / el);
            const tl = Math.hypot(tx, ty) || 1;
            hx = (tx / tl) * hl; hy = (ty / tl) * hl;
          } else if (esx !== 0 || esy !== 0) {
            const cut = (ux: number, uy: number, keep: number) => { // u: canonical unit direction of the border line
              const ex = a * ux + b * uy, ey = c * ux + d * uy, el = Math.hypot(ex, ey) || 1, px = -ey / el, py = ex / el, dp = hx * px + hy * py;
              hx -= (1 - keep) * dp * px; hy -= (1 - keep) * dp * py;
            };
            cut(-esy, esx, tf![fo]!); // s = 0 border runs along the t axis (the s axis turned 90 degrees)
            cut(esx, esy, tf![fo + 1]!); // t = 0 border runs along the s axis
            const m = Math.max(tf![fo]!, tf![fo + 1]!); // near a corner of the border grid both borders are close: the roof flattens (the same factor from every cell that shares the corner)
            hx *= m; hy *= m;
          }
          smc[jj] = Math.round(Math.hypot(mx, my, mz));
          sn[jj * 3] = hx; sn[jj * 3 + 1] = mz; sn[jj * 3 + 2] = -hy;
        }
      }
      if (isMeadow) for (let n = 0; n < 3; n++) mc[jj * 3 + n] = w[0]! * corner![0]![n]! + w[1]! * corner![1]![n]! + w[2]! * corner![2]![n]! + w[3]! * corner![3]![n]!;
    }
    const ux = p[3]! - p[0]!, uy = p[4]! - p[1]!, uz = p[5]! - p[2]!, vx = p[6]! - p[0]!, vy = p[7]! - p[1]!, vz = p[8]! - p[2]!;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-12) continue;
    nx /= nl; ny /= nl; nz /= nl;
    const s = tpl.slot[i]!;
    if (twisted && (s === SLOT.SHUTTER || (s === SLOT.TRIM && !keepTrim) || s === SLOT.RIB || s === SLOT.STEP)) continue;
    const roof = s >= 4 && s < 8, skirt = s === SLOT.SKIRT;
    // Up-facing ground on a slope (road, kerb and sidewalk tops, lane lines, meadow) takes the plinth's smooth normal from the slope of the ground field, so the pieces it was cut into shade as one surface (and match the plinth). Ground cells with level corners take it too (it is straight up there): a road template's slight camber tilts single triangles by a few degrees, and flat shading shows them as facets at a low sun (R5 #87 follow-up).
    const lie = (fr !== null || slot === 0) && ny > 0.9 && (s === SLOT.ROAD || s === SLOT.SIDEWALK || s === SLOT.CURB || s === SLOT.LINE || s === SLOT.MEADOW);
    const o = g.split && DETAIL_SLOTS.has(s) ? (g.det ??= newGeo()) : g;
    const lit = s === SLOT.WATER ? WATER_LIT : s === SLOT.ROAD || s === SLOT.LINE ? ROAD_LIT : s === SLOT.SNOWCAP ? SNOWCAP_LIT : roof ? ROOF_LIT : s === SLOT.MEADOW || s === SLOT.SAND || s === SLOT.BANKMIX || s === SLOT.BANKWET ? GROUND_LIT : s === SLOT.GLASS || s === SLOT.SHOPGLASS ? (s === SLOT.GLASS ? 1 : -1) * (0.1 + 0.9 * ((hash(cell, i >> 1) % 1000) / 1000)) : s === SLOT.LAMP ? 0.04 + 0.1 * ((hash(cell, i >> 1) % 1000) / 1000) : 0;
    const base = s < 4 ? ctx.wallColour(vid[s]!, level) : s >= SLOT.STONEB && s < SLOT.STONEB + 4 ? ctx.stoneRgb(vid[s - SLOT.STONEB]!) : s >= SLOT.AWNINGB && s < SLOT.AWNINGB + 4 ? ctx.awningRgb(vid[s - SLOT.AWNINGB]!) : roof ? ctx.roofRgb(vid[s - 4]!) : skirt ? null : s === SLOT.MEADOW ? null : baked().slots[s]!;
    const srf = surfaceOf(ctx, s, s >= 4 && s < 8 ? vid[s - 4]! : vid[0]!);
    for (let j = 0; j < 3; j++) {
      // Baked ambient occlusion (warm, not grey): wall bases, the ground beside them; roofs and parts carry their own in `shade`.
      let occl = 0;
      let c = base ?? meadowColor(p[j * 3]!, p[j * 3 + 2]!, tmp).toArray(); // (meadow tops take the ground field at every vertex, as the shore plane does per pixel: no corner blend that could differ from it)
      if (skirt) occl = 0.7 * Math.min(1, Math.max(0, (zs[j]! - 0.02) / 0.01));
      else if (slot === 1 && s !== SLOT.ROAD && !roof && !(s === SLOT.MEADOW && theme().id === 'wildwood')) occl = 0.85 * Math.max(0, 1 - Math.max(0, zs[j]!) / AO_Z);
      let sh = tpl.shade[i * 3 + (j === 0 ? 0 : pick.mirror ? 3 - j : j)]!, mix = 0;
      if (s === SLOT.MEADOW || s === SLOT.BANKMIX || s === SLOT.BANKWET) { mix = sandMix(sh); sh = 1; }
      else if (s === SLOT.MOSSMIX) { mix = sandMix(sh); sh = Math.min(1, sh); } // (the shade of these carries the sand mix of a river bank easing into the beach)
      occl += Math.max(0, 1 - sh);
      const lighter = Math.max(1, sh);
      if (mix > 0) { const to = baked().mixTo[s]!; c = [c[0]! + (to[0] - c[0]!) * mix, c[1]! + (to[1] - c[1]!) * mix, c[2]! + (to[2] - c[2]!) * mix]; }
      o.pos.push(p[j * 3]!, p[j * 3 + 1]!, p[j * 3 + 2]!);
      const k3 = j * 3, sl = Math.hypot(sn[k3]!, sn[k3 + 1]!, sn[k3 + 2]!);
      if (sl > 1e-9 && (sn[k3]! * nx + sn[k3 + 1]! * ny + sn[k3 + 2]! * nz) > 0) { o.nor.push(sn[k3]! / sl, sn[k3 + 1]! / sl, sn[k3 + 2]! / sl); o.sm.push(smc[j]!); }
      else if (lgOn[j]) { const sx = p[j * 3]!, sy = -p[j * 3 + 2]!, gX = (ctx.groundAt(sx + 0.02, sy) - ctx.groundAt(sx - 0.02, sy)) / 0.04 + lg[j * 2]!, gZ = (ctx.groundAt(sx, sy - 0.02) - ctx.groundAt(sx, sy + 0.02)) / 0.04 - lg[j * 2 + 1]!, gl = Math.hypot(gX, 1, gZ); o.nor.push(-gX / gl, 1 / gl, -gZ / gl); o.sm.push(0); }
      else if (lie) { const sx = p[j * 3]!, sy = -p[j * 3 + 2]!, gX = (ctx.groundAt(sx + 0.02, sy) - ctx.groundAt(sx - 0.02, sy)) / 0.04, gZ = (ctx.groundAt(sx, sy - 0.02) - ctx.groundAt(sx, sy + 0.02)) / 0.04, gl = Math.hypot(gX, 1, gZ); o.nor.push(-gX / gl, 1 / gl, -gZ / gl); o.sm.push(0); }
      else { o.nor.push(nx, ny, nz); o.sm.push(0); }
      o.lit.push(s === SLOT.BANKMIX || s === SLOT.BANKWET ? BANK_LIT + (GROUND_LIT - BANK_LIT) * mix : lit); // (a bank takes the ground's night tint only as far as it has turned to sand: its stone part is lit like every other stone)
      o.bid.push(bid); o.srf.push(srf); o.suv.push(0, 0);
      if (j === 0 && g.tag) g.tag.push(s);
      if (s === SLOT.WATER) {
        // River depth in red. Green and blue (see RIVER_TINT): on a waterfall quad the direction the water runs (world x, z); elsewhere green is 0 and blue the slope of the land the water follows (the rapids' foam).
        let cg = 0, cb = 0;
        if (fdir) { cg = Math.max(0.01, 0.5 + 0.5 * fdir[0]); cb = 0.5 + 0.5 * fdir[1]; }
        else if (relief) { const sx = p[j * 3]!, sy = -p[j * 3 + 2]!; cb = Math.min(1, Math.hypot((ctx.groundAt(sx + 0.05, sy) - ctx.groundAt(sx - 0.05, sy)) / 0.1, (ctx.groundAt(sx, sy + 0.05) - ctx.groundAt(sx, sy - 0.05)) / 0.1)); }
        o.col.push(sh, cg, cb);
      }
      else o.col.push(Math.min(1, c[0]! * lighter) * (1 - 0.2 * occl), Math.min(1, c[1]! * lighter) * (1 - 0.27 * occl), Math.min(1, c[2]! * lighter) * (1 - 0.34 * occl));
    }
  }
  return true;
}

/** The direction the water runs over the first fall edge of quad q (unit vector in world x, z). */
function fallDir(ctx: PlaceCtx, q: number, fe: readonly number[]): [number, number] {
  const e = fe.findIndex((c) => c > 0), { quads, positions: gp } = ctx.grid, u = quads[q * 4 + e]!, w = quads[q * 4 + (e + 1) % 4]!, sg = fe[e] === 1 ? 1 : -1;
  const dx = (gp[w * 2]! - gp[u * 2]!) * sg, dz = -(gp[w * 2 + 1]! - gp[u * 2 + 1]!) * sg, l = Math.hypot(dx, dz) || 1;
  return [dx / l, dz / l];
}

/** Slope of the bank-class lift of fall quad q at quad coordinates (x, y) in grid x, y (written to out[at], out[at + 1]): finite differences, mapped through the quad's bilinear warp. */
function liftGrad(ctx: PlaceCtx, h: readonly number[], fe: readonly number[], q: number, x: number, y: number, out: number[], at: number): void {
  const E = 0.01, a = [0, 0], b = [0, 0], x0 = Math.max(0, x - E), x1 = Math.min(1, x + E), y0 = Math.max(0, y - E), y1 = Math.min(1, y + E);
  fallLift(h, fe, x1, y, a); fallLift(h, fe, x0, y, b);
  const lx = (a[1]! - b[1]!) / (x1 - x0 || 1);
  fallLift(h, fe, x, y1, a); fallLift(h, fe, x, y0, b);
  const ly = (a[1]! - b[1]!) / (y1 - y0 || 1);
  const { quads, positions: gp } = ctx.grid, P = (c: number, k: number) => gp[quads[q * 4 + c]! * 2 + k]!;
  const px = [0, 1].map((k) => (1 - y) * (P(1, k) - P(0, k)) + y * (P(2, k) - P(3, k))), py = [0, 1].map((k) => (1 - x) * (P(3, k) - P(0, k)) + x * (P(2, k) - P(1, k)));
  const det = px[0]! * py[1]! - py[0]! * px[1]! || 1e-9;
  out[at] = (py[1]! * lx - px[1]! * ly) / det; out[at + 1] = (-py[0]! * lx + px[0]! * ly) / det;
}

/** Meadow colour at world (x, z), as the plinth draws it. */
function plinthColor(x: number, z: number): number[] {
  return meadowColor(x, z).toArray();
}

/** Kit v2: the world position of a canonical point of building cell (q, slot): the same map `place` applies (bilinear warp, street bend, base height of the level). */
export function cellWarp(ctx: PlaceCtx, q: number, slot: number, vid: number[]): Warp {
  const gp = ctx.grid.positions, level = slot - 1, sv = vid.find((v) => ctx.occ.solid(v, level)), fv = vid.find((v) => ctx.occ.floors(v) > 0);
  const baseY = ctx.occ.relief && slot > 0 ? ctx.occ.groundY(sv ?? fv ?? vid[0]!) : 0;
  const gx = vid.map((v) => gp[v * 2]!), gy = vid.map((v) => gp[v * 2 + 1]!), bend = theme().id === 'lantern' ? null : bendField(ctx.grid, q, vid, gx, gy), dq = [0, 0];
  return (X, Y, Z, out) => {
    const w0 = (1 - X) * (1 - Y), w1 = X * (1 - Y), w2 = X * Y, w3 = (1 - X) * Y;
    let x = w0 * gx[0]! + w1 * gx[1]! + w2 * gx[2]! + w3 * gx[3]!, z = -(w0 * gy[0]! + w1 * gy[1]! + w2 * gy[2]! + w3 * gy[3]!);
    if (bend) { bend(X, Y, dq); x += dq[0]!; z -= dq[1]!; }
    out[0] = x; out[1] = baseY + (level + Z) * FLOOR_HEIGHT; out[2] = z;
  };
}

/** Building id (index into the home-occupied texture) of cell (q, slot), as `place` finds it. */
export function cellBid(ctx: PlaceCtx, slot: number, vid: number[]): number {
  const level = slot - 1, V = ctx.grid.vertexCount, sv = vid.find((v) => ctx.occ.solid(v, level)), fv = vid.find((v) => ctx.occ.floors(v) > 0);
  return slot === 0 ? 0 : sv !== undefined ? Math.max(0, ctx.unit[level * V + sv]!) : fv === undefined ? 0 : Math.max(0, ctx.unit[(ctx.occ.floors(fv) - 1) * V + fv]!);
}

/** Append a roof built by theme/bay/kit/roof2.ts to a geometry. `base` is the roof colour; shade acts as in `place` (below 1 darkens a little, above 1 lightens). */
/** Bare roof timber and drifted snow (the hall roofs of Frostfjord, roof2.ts). */
const ROOF_WOOD = col(0x5a432f), ROOF_SNOW = col(0xeef3f8);
export function appendRoof(g: Geo, roof: { tris: readonly (readonly { p: number[]; n: number[]; s: number; uv?: readonly [number, number]; wood?: boolean; snow?: number; o?: number }[])[] }, rgb: (v: number | undefined) => [number, number, number], bid: number, srf: number): void {
  for (const tri of roof.tris) {
    const wood = tri[0]!.wood, white = (tri[0]!.snow ?? 0) + (tri[1]!.snow ?? 0) + (tri[2]!.snow ?? 0) > 1.5;
    for (const v of tri) {
      const occl = Math.max(0, 1 - v.s), lighter = Math.max(1, v.s), k = v.snow ?? 0, raw = v.wood ? ROOF_WOOD : rgb(v.o);
      const base = k ? [raw[0] + (ROOF_SNOW[0] - raw[0]) * k, raw[1] + (ROOF_SNOW[1] - raw[1]) * k, raw[2] + (ROOF_SNOW[2] - raw[2]) * k] as const : raw;
      g.pos.push(v.p[0]!, v.p[1]!, v.p[2]!); g.nor.push(v.n[0]!, v.n[1]!, v.n[2]!);
      g.col.push(Math.min(1, base[0] * lighter) * (1 - 0.42 * occl), Math.min(1, base[1] * lighter) * (1 - 0.48 * occl), Math.min(1, base[2] * lighter) * (1 - 0.54 * occl)); // (kit v2: stronger course shadow so pale roofs read too)
      const s = white ? MAT.snow : wood ? MAT.planks : srf;
      g.lit.push(ROOF_LIT); g.bid.push(bid); g.sm.push(0); g.srf.push(v.uv && !white && !wood ? s + UV_CODE : s); g.suv.push(v.uv?.[0] ?? 0, v.uv?.[1] ?? 0);
    }
    g.tag?.push(SLOT.ROOF);
  }
}
