import {
  CylinderGeometry, Color, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, Shape, SphereGeometry, type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../../src/config';

const mats = new Map<number, MeshLambertMaterial>();
export const lam = (hex: number) => { let m = mats.get(hex); if (!m) { m = new MeshLambertMaterial({ color: hex }); mats.set(hex, m); } return m; };

/** Window glass: pale blue by day, warm light at night (one shared material, one colour for every lit window in the prototype). */
export const windowMat = new MeshBasicMaterial({ color: PALETTE.glass });
const glassDay = new Color(0x7fb2cc), glow = new Color(0xffd48a), tmp = new Color();
export const setWindowNight = (n: number) => { tmp.copy(glassDay).lerp(glow, n); windowMat.color.copy(tmp); };

const rbox = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const mesh = (g: BufferGeometry, m: MeshLambertMaterial | MeshBasicMaterial, x: number, y: number, z: number, shadow = true) => {
  const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; return o;
};

/** Softly bevelled gable roof over a w x d footprint (ridge along x), eaves at y = 0. */
function gable(w: number, d: number, rise: number, bevel: number): BufferGeometry {
  const sh = new Shape();
  const hw = d / 2 + bevel * 2.2;
  sh.moveTo(-hw, 0); sh.lineTo(0, rise); sh.lineTo(hw, 0); sh.lineTo(0, -0.0001 * rise); sh.closePath();
  const g = new ExtrudeGeometry(sh, { depth: w + bevel * 3, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 4 });
  g.translate(0, 0, -(w + bevel * 3) / 2);
  g.rotateY(Math.PI / 2); // ridge along x
  return g;
}

export interface CottageOpts { w: number; d: number; h: number; wall: number; roof: number; floors?: number; windows?: boolean; door?: boolean }
/** A small procedural cottage in the game's palette: rounded cream walls, bevelled slate roof, chimney, lit windows. Base at y = 0, centred. */
export function cottage(o: CottageOpts): Group {
  const g = new Group(), { w, d, h } = o, r = Math.min(w, d) * 0.07;
  g.add(mesh(rbox(w, h, d, r), lam(o.wall), 0, h / 2, 0));
  const rise = Math.min(w, d) * 0.55;
  g.add(mesh(gable(w, d, rise, r * 0.9), lam(o.roof), 0, h - r * 0.4, 0));
  if (Math.min(w, d) > 0.9) g.add(mesh(rbox(w * 0.14, rise * 0.9, w * 0.14, 0.03), lam(PALETTE.chimney), w * 0.3, h + rise * 0.55, d * 0.1));
  if (o.windows !== false) {
    const ww = Math.min(w, d) * 0.2, wh = ww * 1.05, rows = o.floors ?? 1;
    for (let f = 0; f < rows; f++) {
      const y = (h / rows) * (f + 0.58);
      for (const sgn of [1, -1]) {
        for (const x of w > 1.4 ? [-w * 0.26, w * 0.26] : [0]) g.add(mesh(rbox(ww, wh, 0.05, 0.015), windowMat, x, y, sgn * (d / 2 + 0.005), false));
        g.add(mesh(rbox(0.05, wh, ww, 0.015), windowMat, sgn * (w / 2 + 0.005), y, 0, false));
      }
    }
  }
  if (o.door !== false) g.add(mesh(rbox(Math.min(w, d) * 0.2, h * 0.55, 0.05, 0.02), lam(PALETTE.door), 0, h * 0.28, d / 2 + 0.01, false));
  return g;
}

/** House on stilts: a plank deck on timber posts that reach down to the seabed, a cottage on top, a rail and a lantern. */
export function stiltHouse(o: CottageOpts & { bed: number; deckY?: number; ladder?: boolean }): Group {
  const g = new Group(), deckY = o.deckY ?? 0.32, dw = o.w + 0.9, dd = o.d + 0.9;
  g.add(mesh(rbox(dw, 0.14, dd, 0.05), lam(0xdcc08e), 0, deckY - 0.07, 0));
  const cx = [-1, 1], post = new CylinderGeometry(0.075, 0.09, deckY - o.bed + 0.1, 10);
  for (const sx of cx) for (const sz of [-1, 0, 1]) g.add(mesh(post, lam(0x9a6a43), sx * (dw / 2 - 0.12), (deckY + o.bed) / 2 - 0.05, sz * (dd / 2 - 0.12)));
  const c = cottage(o);
  c.position.set(0, deckY, -0.15);
  g.add(c);
  // rail along the front edge, with round posts
  for (let i = 0; i <= 4; i++) g.add(mesh(new CylinderGeometry(0.028, 0.028, 0.28, 6), lam(PALETTE.iron), -dw / 2 + 0.1 + (i * (dw - 0.2)) / 4, deckY + 0.14, dd / 2 - 0.08));
  g.add(mesh(rbox(dw - 0.1, 0.05, 0.05, 0.02), lam(PALETTE.iron), 0, deckY + 0.29, dd / 2 - 0.08));
  g.add(mesh(new SphereGeometry(0.06, 8, 6), windowMat, dw / 2 - 0.15, deckY + 0.5, dd / 2 - 0.08, false));
  return g;
}

/** A boardwalk along a polyline with round posts every ~1.4 units; `bedAt` gives the ground height under a point. */
export function pier(pts: [number, number][], bedAt: (x: number, z: number) => number, width = 0.85, deckY = 0.2): Group {
  const g = new Group();
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i]!, [bx, bz] = pts[i + 1]!, L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az);
    const seg = mesh(rbox(width, 0.1, L + 0.12, 0.04), lam(0xdcc08e), (ax + bx) / 2, deckY, (az + bz) / 2);
    seg.rotation.y = ang;
    g.add(seg);
    for (let k = 0; k < L - 0.01; k += 1.4) {
      const t = k / L, x = ax + (bx - ax) * t, z = az + (bz - az) * t, nx = Math.cos(ang), nz = -Math.sin(ang);
      for (const sgn of [-1, 1]) {
        const px = x + nx * sgn * (width / 2 - 0.06), pz = z + nz * sgn * (width / 2 - 0.06), by = bedAt(px, pz);
        if (by > deckY - 0.3) continue;
        g.add(mesh(new CylinderGeometry(0.07, 0.085, deckY - by + 0.04, 8), lam(0x9a6a43), px, (deckY + by) / 2, pz));
      }
    }
  }
  return g;
}

