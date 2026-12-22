// Red Dust work sites (R12 #136): the open-land jobs of the outpost, done in suits. Solar array rows (dusting with a blower at dawn and after storms, then inspecting), the ice pit (mining water ice with a pick and hauling blocks),
// the print yard (a gantry printer laying the regolith walls of new buildings, bagging regolith), the weather mast (reading the sensors on a tablet) and a crater-rim geology spot (rock hammer, sample bag).
// Local frame: x along the long side, z toward the front (the sidewalk), origin on the ground, y up; a person is about 0.34 tall, a grid cell about 1.9. Everything rounded, no grass, no water: regolith, rock, aluminium, panel blue.
import { Builder, col, mulc, mixc, rnd, circleSec, roundRect, sweep, blob, beam } from '../geo';
import type { SiteAct, SiteKind, SiteBuild, WorkSiteKit } from '../sites';
import { props as hand } from './residents';

const reg = col(0x9c6b4e), regD = col(0x7e5238), printed = col(0xb8a58c), printedD = col(0xa08c72), alu = col(0xc9ced3), aluD = col(0x9aa0a8), panel = col(0x1c3f7c), panelL = col(0x6a84b8), orange = col(0xc0583a), white = col(0xedebe6);
const lampL = col(0xffd9a0);
const iceC = col(0xcfe6f0), iceD = col(0x9cc4d8), rockC = col(0x7a5a46), frost = col(0xece4de), pipe = col(0xe4e2dc), dark = col(0x1c2630), bagC = col(0xd8c8a8);
const DAY: readonly (readonly [number, number])[] = [[6, 18]];

const post = (b: Builder, x: number, z: number, y1: number, r = 0.022, c = aluD) => sweep(b, [[x, 0, z], [x, y1, z]], circleSec(r, 6), () => c, { up: [1, 0, 0], round: 0.5 });
const slab = (b: Builder, x0: number, x1: number, z: number, w: number, y: number, h: number, c: ReturnType<typeof col>) => beam(b, [x0, y, z], [x1, y, z], w, h, Math.min(w, h) * 0.45, () => c, { up: [0, 1, 0] });
const rock = (b: Builder, x: number, z: number, r: number, k: number) => blob(b, [x, r * 0.35, z], [r, r * 0.7, r * 0.9], () => mulc(rockC, 0.85 + 0.3 * rnd(k, 3)), { rows: 3, cols: 6, rot: rnd(k, 1) * 3 });
const frosted = (s: SiteBuild) => s.season === 'winter';

/** A pad of printed regolith under a site: low, rounded, frost-dusted in winter. */
function pad(b: Builder, w: number, d: number, s: SiteBuild): void { slab(b, -w / 2, w / 2, 0, d, 0.012, 0.03, frosted(s) ? mixc(printed, frost, 0.5) : printed); }

/** Solar array rows: three rows of tilted two-panel racks on posts, the panels dusted red (cleaner after the crew's pass); a cable run to the edge. */
function solar(b: Builder, s: SiteBuild): void {
  const L = 3.0, W = 1.5;
  pad(b, L + 0.2, W + 0.15, s);
  const rows = s.lod === 2 ? 2 : 3;
  for (let r = 0; r < rows; r++) {
    const z = -W / 2 + 0.28 + r * (W - 0.5) / Math.max(1, rows - 1), n = s.lod === 2 ? 3 : 6;
    for (let k = 0; k < n; k++) {
      const x = -L / 2 + 0.25 + k * (L - 0.5) / (n - 1), tint = mixc(panel, panelL, 0.1 * rnd(r, k));
      beam(b, [x - 0.21, 0.296, z + 0.1], [x + 0.21, 0.296, z + 0.1], 0.43, 0.03, 0.012, () => alu, { up: [0, 0.35, 0.94] }); // the silver frame
      beam(b, [x - 0.18, 0.31, z + 0.1], [x + 0.18, 0.31, z + 0.1], 0.37, 0.03, 0.012, () => tint, { up: [0, 0.35, 0.94] }); // the tilted blue cells
      if (s.lod < 2) { post(b, x - 0.15, z, 0.26); post(b, x + 0.15, z, 0.26); }
      if (s.lod === 0) for (let q = -1; q <= 1; q += 2) beam(b, [x + q * 0.07, 0.31, z + 0.1], [x + q * 0.07, 0.32, z + 0.1], 0.005, 0.4, 0.002, () => panelL, { up: [0, 1, 0] }); // cell lines
    }
  }
  if (s.lod === 0) for (const x of [-L / 2 - 0.1, L / 2 + 0.1]) rock(b, x, -W / 2 - 0.05, 0.07, Math.round(x * 5));
}

/** The ice pit: a round pit in the regolith with terraced walls, pale blocks stacked beside it, a small crane with a hook and a conveyor chute. */
function icePit(b: Builder, s: SiteBuild): void {
  const seg = s.lod ? 12 : 20, ring = (r: number, y: number) => Array.from({ length: seg + 1 }, (_, i) => { const a = (i / seg) * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r * 0.8 - 0.15] as [number, number, number]; });
  sweep(b, ring(0.62, 0.05), roundRect(0.1, 0.1, 0.035), (t) => mulc(reg, 0.9 + 0.15 * rnd(Math.round(t * 24), 2)), { up: [0, 1, 0], round: 0.6 }); // the rim
  blob(b, [0, 0.02, -0.15], [0.5, 0.012, 0.4], () => (frosted(s) ? iceC : iceD), { rows: 2, cols: s.lod ? 8 : 14 }); // the bottom: ice
  if (s.lod === 2) return;
  for (let i = 0; i < 4; i++) beam(b, [0.62 + (i % 2) * 0.13, 0.04 + 0.07 * Math.floor(i / 2), 0.12 + 0.02 * i], [0.62 + (i % 2) * 0.13 + 0.1, 0.04 + 0.07 * Math.floor(i / 2), 0.12 + 0.02 * i], 0.1, 0.07, 0.02, (_t, m) => (m % 3 ? iceC : iceD), { up: [0, 1, 0] }); // stacked blocks
  post(b, -0.7, 0.1, 0.55, 0.03, alu); beam(b, [-0.7, 0.55, 0.1], [-0.2, 0.55, -0.1], 0.04, 0.04, 0.015, () => orange, { up: [0, 1, 0] }); // crane
  beam(b, [-0.25, 0.55, -0.08], [-0.25, 0.3, -0.08], 0.006, 0.006, 0.002, () => aluD);
  blob(b, [-0.25, 0.28, -0.08], [0.03, 0.022, 0.03], () => iceC, { rows: 2, cols: 6 });
  if (s.lod === 0) { beam(b, [0.1, 0.1, 0.55], [0.7, 0.04, 0.58], 0.09, 0.03, 0.012, () => alu, { up: [0, 1, 0] }); for (let k = 0; k < 5; k++) rock(b, Math.cos(k) * 0.8, Math.sin(k) * 0.6 - 0.1, 0.05, k + 11); }
}

/** The print yard: a gantry over a half-built wall of printed regolith (visible print layers), a hopper and bagged-regolith stacks. */
function printYard(b: Builder, s: SiteBuild): void {
  pad(b, 3.1, 1.5, s);
  const layers = s.lod === 2 ? 2 : 9;
  for (let i = 0; i < layers; i++) { // a curved printed wall, built up layer by layer (each a slightly proud ring segment)
    const a0 = -0.9, a1 = 0.9, n = s.lod === 2 ? 4 : s.lod ? 7 : 12, pts = Array.from({ length: n + 1 }, (_, k) => { const a = a0 + ((a1 - a0) * k) / n; return [Math.sin(a) * 0.62, 0.035 + i * 0.026, -0.2 + 0.2 * (1 - Math.cos(a))] as [number, number, number]; });
    sweep(b, pts, roundRect(0.04, 0.026, 0.01), (t) => mulc(i % 2 ? printed : printedD, 0.92 + 0.1 * rnd(i, Math.round(t * 9))), { up: [0, 1, 0], round: 0.7 });
  }
  if (s.lod === 2) return;
  for (const x of [-1.0, 1.0]) { post(b, x, -0.2, 0.55, 0.03, orange); post(b, x, 0.4, 0.55, 0.03, orange); }
  beam(b, [-1.0, 0.56, -0.2], [1.0, 0.56, -0.2], 0.05, 0.05, 0.02, () => orange, { up: [0, 1, 0] }); beam(b, [-1.0, 0.56, 0.4], [1.0, 0.56, 0.4], 0.05, 0.05, 0.02, () => orange, { up: [0, 1, 0] });
  beam(b, [0.3, 0.57, -0.2], [0.3, 0.57, 0.4], 0.04, 0.04, 0.015, () => alu, { up: [0, 1, 0] }); // the print arm
  beam(b, [0.3, 0.55, 0.1], [0.3, 0.3, 0.1], 0.02, 0.02, 0.008, () => aluD, { up: [1, 0, 0] });
  blob(b, [1.2, 0.2, 0.2], [0.15, 0.2, 0.15], () => alu, { rows: 3, cols: s.lod ? 7 : 10 }); // the hopper
  for (let k = 0; k < 5; k++) blob(b, [-1.3 + 0.17 * (k % 3), 0.06 + 0.1 * Math.floor(k / 3), 0.55], [0.08, 0.05, 0.06], () => bagC, { rows: 2, cols: 6 });
}

/** The weather mast: a slim aluminium lattice mast with a cup anemometer, a sensor box and a small dish, a status cabinet at the foot. */
function mast(b: Builder, s: SiteBuild): void {
  blob(b, [0, 0.02, 0], [0.45, 0.02, 0.45], () => printed, { rows: 2, cols: s.lod ? 8 : 14 });
  sweep(b, [[0, 0, 0], [0, 0.9, 0], [0, 1.5, 0]], circleSec(0.04, s.lod ? 5 : 7), () => alu, { up: [1, 0, 0], round: 0.4, scale: (t) => 1.2 - 0.5 * t });
  if (s.lod === 2) return;
  blob(b, [0, 1.52, 0], [0.05, 0.05, 0.05], () => white, { rows: 2, cols: 6 });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; blob(b, [Math.cos(a) * 0.1, 1.55, Math.sin(a) * 0.1], [0.025, 0.02, 0.025], () => orange, { rows: 2, cols: 5 }); } // the cups
  beam(b, [-0.15, 1.2, 0], [0.15, 1.2, 0], 0.03, 0.03, 0.01, () => aluD, { up: [0, 1, 0] });
  blob(b, [0.2, 1.1, 0.04], [0.06, 0.05, 0.06], () => white, { rows: 3, cols: 7 });
  blob(b, [-0.16, 1.28, 0], [0.09, 0.09, 0.025], () => alu, { rows: 3, cols: s.lod ? 7 : 10, tilt: [0, 0.4, 0] }); // the dish
  blob(b, [0.0, 0.14, 0.34], [0.14, 0.13, 0.08], (i) => mulc(white, 0.9 + 0.1 * (1 - i / 3)), { rows: 3, cols: 8 }); // the cabinet
  blob(b, [0.0, 0.17, 0.42], [0.06, 0.04, 0.01], () => dark, { rows: 2, cols: 6 });
}

/** The crater rim: a raised ring of rock and dust with a fresh dark bowl behind, boulders to sample, a flag and a sample rack. */
function craterRim(b: Builder, s: SiteBuild): void {
  const seg = s.lod ? 12 : 22;
  sweep(b, Array.from({ length: seg + 1 }, (_, i) => { const a = Math.PI * (0.1 + 0.8 * i / seg); return [Math.cos(a) * 0.95, 0.05, -Math.sin(a) * 0.7 - 0.1] as [number, number, number]; }), roundRect(0.12, 0.1, 0.04), (t) => mulc(reg, 0.85 + 0.2 * rnd(Math.round(t * 30), 4)), { up: [0, 1, 0], round: 0.6 });
  blob(b, [0, 0.01, -0.4], [0.7, 0.012, 0.4], () => regD, { rows: 2, cols: s.lod ? 7 : 12 });
  const n = s.lod === 2 ? 3 : s.lod ? 5 : 9;
  for (let k = 0; k < n; k++) rock(b, Math.cos(k * 1.7 + 0.5) * (0.5 + 0.7 * rnd(k, 1)), Math.sin(k * 1.7 + 0.5) * 0.3 + 0.1, 0.05 + 0.06 * rnd(k, 2), k + 3);
  if (s.lod === 2) return;
  post(b, 0.9, 0.35, 0.5, 0.012, aluD); blob(b, [0.96, 0.43, 0.35], [0.06, 0.04, 0.004], () => orange, { rows: 2, cols: 6 }); // flag
  beam(b, [-0.9, 0.12, 0.45], [-0.5, 0.12, 0.45], 0.1, 0.05, 0.02, () => white, { up: [0, 1, 0] }); // sample rack
  for (let k = 0; k < 3; k++) blob(b, [-0.85 + 0.15 * k, 0.17, 0.45], [0.025, 0.03, 0.025], () => bagC, { rows: 2, cols: 5 });
}


/** The landing pad (#135, in place of the Pier): a round pad of sintered regolith with painted rings, a blast berm heaped round the back, pad lights and a lander on legs (flame-scorched plate, hatch, a ladder). */
function landingPad(b: Builder, s: SiteBuild): void {
  const seg = s.lod === 2 ? 8 : s.lod ? 14 : 28, ring = (r: number, y: number, a0 = 0, a1 = Math.PI * 2) => Array.from({ length: seg + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / seg; return [Math.cos(a) * r, y, Math.sin(a) * r - 0.1] as [number, number, number]; });
  const R = 1.25;
  blob(b, [0, 0.014, -0.1], [R, 0.028, R], (i) => mulc(frosted(s) ? mixc(printedD, frost, 0.4) : printedD, 0.96 + 0.06 * (i % 2)), { rows: s.lod === 2 ? 2 : 3, cols: seg }); // the sintered disc
  sweep(b, ring(R * 0.82, 0.032), roundRect(0.05, 0.008, 0.003), () => white, { up: [0, 1, 0], round: 0.5 }); // painted rings
  blob(b, [0, 0.03, -0.1], [0.34, 0.006, 0.34], () => mulc(dark, 3), { rows: 2, cols: 12 }); // scorch under the lander
  sweep(b, ring(R + 0.22, 0.05, Math.PI * 1.08, Math.PI * 1.92), roundRect(0.3, 0.12, 0.05, 1), (t) => mulc(reg, 0.88 + 0.16 * rnd(Math.round(t * 20), 7)), { up: [0, 1, 0], round: 0.7, scale: (t) => 0.75 + 0.45 * Math.sin(Math.PI * t) }); // the blast berm, round the back
  if (s.lod === 2) { blob(b, [0, 0.35, -0.1], [0.17, 0.3, 0.17], () => white, { rows: 3, cols: 7 }); return; }
  const lc = [0.25, 0.25]; // the lander: three legs, a squat body, a cone top, a nozzle
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.5, x = Math.cos(a) * lc[0]!, z = Math.sin(a) * lc[1]! - 0.1; sweep(b, [[x * 0.45, 0.24, z * 0.45 - 0.045], [x, 0.03, z]], circleSec(0.014, 5), () => aluD, { up: [0, 1, 0], round: 0.4 }); blob(b, [x, 0.02, z], [0.04, 0.012, 0.04], () => alu, { rows: 2, cols: 6 }); }
  blob(b, [0, 0.33, -0.1], [0.17, 0.12, 0.17], (i) => mulc(alu, 0.92 + 0.1 * (1 - i / 3)), { rows: 4, cols: s.lod ? 8 : 14 });
  blob(b, [0, 0.5, -0.1], [0.12, 0.15, 0.12], () => white, { rows: 4, cols: s.lod ? 7 : 12 });
  blob(b, [0, 0.14, -0.1], [0.07, 0.05, 0.07], () => mulc(dark, 2.4), { rows: 2, cols: 8 });
  blob(b, [0.12, 0.35, 0.02], [0.045, 0.06, 0.012], () => orange, { rows: 2, cols: 6 }); // the hatch
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.8; blob(b, [Math.cos(a) * (R * 0.95), 0.03, Math.sin(a) * R * 0.95 - 0.1], [0.025, 0.012, 0.025], () => lampL, { rows: 2, cols: 6 }); } // pad lights
}

/** The fission reactor (#135, outside the town): a fenced compound with a white containment dome, a cooling stack, a hazard band, a switch yard box and the buried cable: a low trenched strip running to the front, marked with posts. */
function reactor(b: Builder, s: SiteBuild): void {
  const W = 1.5, D = 1.0;
  blob(b, [0, 0.012, -0.1], [W, 0.024, D], () => printedD, { rows: 2, cols: s.lod ? 8 : 14 }); // the compound floor
  blob(b, [-0.15, 0.2, -0.25], [0.46, 0.3, 0.46], (i) => mulc(white, 0.92 + 0.1 * (1 - i / 4)), { rows: 5, cols: s.lod ? 8 : 16 }); // the containment dome
  sweep(b, [[-0.15, 0.17, -0.25], [-0.15, 0.2, -0.25]], circleSec(0.47, s.lod ? 8 : 16), () => orange, { up: [1, 0, 0], round: 0.4, full: true }); // the hazard band
  sweep(b, [[0.7, 0, -0.45], [0.7, 0.4, -0.45], [0.7, 0.62, -0.45]], circleSec(0.11, s.lod ? 7 : 10), (t) => (t > 0.9 ? orange : alu), { up: [1, 0, 0], round: 0.5, scale: (t) => 1 - 0.25 * t, full: true }); // the cooling stack
  beam(b, [-0.9, 0.1, 0.2], [-0.5, 0.1, 0.2], 0.2, 0.18, 0.04, () => aluD, { up: [0, 1, 0] }); // the switch yard
  const trench = [[0.1, 0.012, 0.15], [0.12, 0.012, 0.6], [0.35, 0.012, 1.2], [0.4, 0.012, 2.0], [0.2, 0.012, 2.9], [0.2, 0.012, 3.8]] as [number, number, number][]; // the buried cable: a low rounded mound, marker posts above it
  sweep(b, trench, roundRect(0.07, 0.03, 0.012, 1), () => mulc(reg, 0.8), { up: [0, 1, 0], round: 0.7 });
  if (s.lod === 2) return;
  for (const [x, , z] of trench.slice(1)) { post(b, x, z, 0.1, 0.01, aluD); blob(b, [x, 0.108, z], [0.014, 0.012, 0.014], () => orange, { rows: 2, cols: 5 }); post(b, x + 0.12, z - 0.02, 0.07, 0.008, aluD); blob(b, [x + 0.12, 0.076, z - 0.02], [0.011, 0.01, 0.011], () => orange, { rows: 2, cols: 5 }); } // metal marker beacons
  const fence = (x0: number, z0: number, x1: number, z1: number) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.2)); for (let i = 0; i <= n; i++) post(b, x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, 0.17, 0.008, aluD); beam(b, [x0, 0.14, z0], [x1, 0.14, z1], 0.01, 0.01, 0.004, () => alu, { up: [0, 1, 0] }); };
  fence(-W, -D - 0.1, W, -D - 0.1); fence(-W, -D - 0.1, -W, D - 0.1); fence(W, -D - 0.1, W, D - 0.1); fence(-W, D - 0.1, -0.15, D - 0.1); fence(0.35, D - 0.1, W, D - 0.1); // (a gate gap at the front)
  blob(b, [0.1, 0.17, D - 0.1], [0.04, 0.04, 0.005], () => orange, { rows: 2, cols: 6 }); // a warning sign
}

const act = (id: string, doing: string, mood: SiteAct['mood'], squash: number, prop: SiteAct['prop'], extra: Partial<SiteAct> = {}): SiteAct => ({ id, hours: DAY, mood, doing, squash, prop, ...extra });
const along = (x: number, z: number, f: 1 | -1) => ({ x, z, fx: f, fz: 0 });

const solarKind: SiteKind = {
  id: 'solar', cells: 2, job: 'Tends the solar arrays', build: solar,
  rule: { near: 'town', ground: 'flat', per: 4, max: 3, gap: 3.4 },
  spots: [along(-0.7, 0.95, 1), along(0.75, 0.95, -1)],
  acts: [
    act('rd-dust', 'Blowing the dust off the solar panels', () => 'note', 0.9, hand.blower, { hours: [[6, 11]], pace: 0.7 }),
    act('rd-inspect', 'Checking the array on a tablet', () => 'note', 1, hand.tablet, { hours: [[11, 18]] }),
  ],
};
const iceKind: SiteKind = {
  id: 'ice-pit', cells: 1, job: 'Mines water ice at the pit', build: icePit,
  rule: { near: 'town', ground: 'flat', per: 6, max: 2, gap: 5 },
  spots: [{ x: 0.1, z: 0.76, fx: 0, fz: -1 }, { x: -0.5, z: 0.4, fx: 0.6, fz: -0.8 }],
  acts: [
    act('rd-pick', 'Chipping ice out of the pit', () => 'drop', 0.9, hand.hammer, { spots: [0] }),
    act('rd-haul', 'Hauling a block of ice to the plant', () => 'drop', 1, hand.ice, { pace: 0.5 }),
  ],
};
const printKind: SiteKind = {
  id: 'print-yard', cells: 2, job: 'Prints walls at the print yard', build: printYard,
  rule: { near: 'road', ground: 'flat', per: 7, max: 2, gap: 4 },
  spots: [along(-0.5, 0.7, 1), along(0.7, 0.75, -1)],
  acts: [act('rd-bag', 'Bagging regolith for the printer', () => 'cup', 0.8, hand.ice, { hours: [[7, 17]] }), act('rd-print', 'Watching the printer lay a wall', () => 'note', 1, hand.tablet)],
};
const mastKind: SiteKind = {
  id: 'weather-mast', cells: 1, job: 'Reads the weather mast', build: mast,
  rule: { near: 'road', ground: 'any', per: 8, max: 2, gap: 5 },
  spots: [{ x: 0.1, z: 0.62, fx: 0, fz: -1 }],
  acts: [act('rd-mast', 'Reading the weather mast', () => 'note', 1, hand.tablet)],
};
const rimKind: SiteKind = {
  id: 'crater-rim', cells: 1, job: 'Samples rock at the crater rim', build: craterRim,
  rule: { near: 'town', ground: 'any', per: 6, max: 2, gap: 5 },
  spots: [{ x: 0.1, z: 0.5, fx: 0, fz: -1 }, { x: -0.5, z: 0.65, fx: 0.7, fz: -0.7 }],
  acts: [act('rd-hammer', 'Out on EVA, hammering a rock sample', () => 'note', 0.7, hand.hammer, { hours: [[6, 14]] }), act('rd-label', 'Labelling samples', () => 'note', 1, hand.tablet, { hours: [[14, 18]] })],
};

const padKind: SiteKind = {
  id: 'landing-pad', cells: 2, job: 'Looks after the landing pad', build: landingPad,
  rule: { near: 'town', ground: 'flat', per: 8, max: 1, gap: 6 },
  spots: [{ x: 1.4, z: 0.9, fx: -1, fz: 0 }, { x: -1.3, z: 0.9, fx: 1, fz: 0 }],
  acts: [act('rd-pad', 'Checking the lander on the pad', () => 'note', 1, hand.tablet)],
};
const reactorKind: SiteKind = {
  id: 'reactor', cells: 2, job: 'Watches the reactor gauges', build: reactor,
  rule: { near: 'town', ground: 'flat', per: 10, max: 1, gap: 6, farFromHomes: 3.6, reach: 7 },
  spots: [{ x: 0.1, z: 1.05, fx: 0, fz: -1 }],
  acts: [act('rd-reactor', 'Reading the reactor gauges', () => 'note', 1, hand.tablet)],
};
export const sites: WorkSiteKit = { kinds: [solarKind, iceKind, printKind, mastKind, rimKind, padKind, reactorKind], share: 0.45, minHomes: 3, path: 0x9c7a62 };
void pipe;
