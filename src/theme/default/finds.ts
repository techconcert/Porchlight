// Default theme beach finds (R7 #81): shell, driftwood, bottle and the heron.
import { Builder, RGB, V, blob, circleSec, col, mulc, mixc, sweep } from '../geo';
import type { FindKind, FindKit } from '../finds';

const shellA = col(0xf7d9c4), shellB = col(0xe9a58a), drift = col(0xc3a98a), driftD = col(0x9d8163);
const glass = col(0x74bfa6), glassL = col(0xb5e3d3), cork = col(0xb5854f), paper = col(0xf6ecd9);
const slate = col(0x7f93b8), slateD = col(0x55658c), white = col(0xf2f1ea), beak = col(0xe8a53a), leg = col(0x8a7a5a);

/** A smooth curve (Catmull-Rom) through the points, so bent parts have no kinks. */
const curve = (p: V[], steps = 5): V[] => {
  const out: V[] = [p[0]!];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!;
    for (let k = 1; k <= steps; k++) {
      const t = k / steps, f = (n: 0 | 1 | 2) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
      out.push([f(0), f(1), f(2)]);
    }
  }
  return out;
};
/** A round rod of radius r along a path, tapering by `scale`. `up` must not run along the path (the section's frame flips there). */
const tube = (b: Builder, path: V[], r: number, c: RGB, scale?: (t: number) => number, n = 10, up: V = [0, 1, 0]) => sweep(b, curve(path), circleSec(r, n), () => c, { scale, full: true, up });

function shell(b: Builder): void {
  // A fan of rounded ribs from a hinge, alternately toned, with two little ears.
  for (let i = 0; i < 7; i++) {
    const a = ((i - 3) / 3) * 1.15, c = i % 2 ? shellA : mixc(shellA, shellB, 0.6), ex = Math.sin(a) * 0.075, ez = Math.cos(a) * 0.082 - 0.04;
    tube(b, [[0, 0.016, -0.045], [ex * 0.55, 0.027, -0.045 + (ez + 0.045) * 0.55], [ex, 0.014, ez]], 0.014, c, (t) => 0.4 + 0.75 * t, 7);
  }
  for (const x of [-0.016, 0.016]) blob(b, [x, 0.012, -0.045], [0.017, 0.01, 0.011], () => shellB, { rows: 4, cols: 6 });
}

function driftwood(b: Builder): void {
  tube(b, [[-0.13, 0.022, 0.01], [-0.04, 0.03, -0.012], [0.05, 0.026, 0.006], [0.13, 0.02, -0.014]], 0.024, drift, (t) => 1 - 0.35 * t);
  tube(b, [[-0.02, 0.028, -0.006], [0.025, 0.045, 0.04], [0.065, 0.062, 0.058]], 0.012, driftD, (t) => 1 - 0.4 * t, 8);
  blob(b, [-0.135, 0.022, 0.01], [0.016, 0.022, 0.022], () => driftD, { rows: 4, cols: 7 });
}

function bottle(b: Builder): void {
  // Lying a little tilted in the sand: body, shoulder, neck and cork, with the rolled note inside showing as a pale band.
  const path: V[] = [[-0.08, 0.034, 0], [-0.04, 0.036, 0], [0.01, 0.04, 0], [0.04, 0.043, 0], [0.062, 0.047, 0], [0.095, 0.052, 0]];
  const radius = [1, 1, 1, 0.85, 0.44, 0.42];
  sweep(b, path, circleSec(0.034, 14), (t) => (t > 0.18 && t < 0.48 ? mixc(glassL, paper, 0.7) : t > 0.6 ? glassL : glass), { scale: (t) => radius[Math.round(t * (path.length - 1))]!, full: true, round: 0.5 });
  tube(b, [[0.095, 0.052, 0], [0.118, 0.055, 0]], 0.014, cork);
}

function heron(b: Builder): void {
  for (const z of [-0.022, 0.022]) {
    tube(b, [[0.004, 0, z], [-0.012, 0.062, z], [0.002, 0.125, z * 0.8]], 0.0055, leg, undefined, 6, [0, 0, 1]);
    tube(b, [[0.004, 0.004, z], [0.032, 0.004, z * 1.5]], 0.0045, leg, undefined, 5);
  }
  blob(b, [-0.005, 0.155, 0], [0.075, 0.042, 0.038], (_i, _j, p) => (p[1] > 0.16 ? slate : mulc(slate, 1.12)), { rows: 10, cols: 16 });
  for (const z of [-0.027, 0.027]) blob(b, [-0.022, 0.162, z], [0.066, 0.027, 0.017], () => slateD, { rows: 7, cols: 12 });
  tube(b, [[-0.065, 0.15, 0], [-0.12, 0.128, 0]], 0.016, slateD, (t) => 1 - 0.7 * t);
  // The S of the neck, the head with a black-slate crest, and the long beak.
  tube(b, [[0.045, 0.165, 0], [0.082, 0.19, 0], [0.066, 0.225, 0], [0.058, 0.252, 0], [0.074, 0.272, 0]], 0.0145, white, (t) => 1 - 0.3 * t, 12, [0, 0, 1]);
  blob(b, [0.082, 0.276, 0], [0.025, 0.019, 0.019], () => white, { rows: 9, cols: 12 });
  tube(b, [[0.082, 0.292, 0], [0.05, 0.296, 0], [0.025, 0.29, 0]], 0.006, slateD, (t) => 1 - 0.6 * t, 6);
  tube(b, [[0.1, 0.275, 0], [0.155, 0.264, 0]], 0.0075, beak, (t) => 1 - 0.8 * t, 6);
  for (const z of [-0.017, 0.017]) blob(b, [0.09, 0.281, z], [0.004, 0.004, 0.004], () => col(0x2e2b38), { rows: 3, cols: 5 });
}

const BUILD: Record<FindKind, (b: Builder) => void> = { shell, driftwood, bottle };

export const finds: FindKit = {
  build: (b, kind) => BUILD[kind](b),
  heron,
  glint: 0xfff3c4,
  text: {
    button: {
      hint: 'Beach finds',
      icon: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20 4 10c0-4 4-6 8-6s8 2 8 6z"/><path d="M12 20 8 7M12 20V5M12 20l4-13"/></svg>',
    },
    title: 'Beach finds', close: 'Close', notYet: 'Not yet', hint: 'Things wash up on the beach. Tap one to keep it.', seen: 'Seen',
    names: { shell: 'Shells', driftwood: 'Driftwood', bottle: 'Bottles', heron: 'Heron', whale: 'Whale' },
    found: {
      shell: 'You found a shell', driftwood: 'You found a piece of driftwood', bottle: 'You found a bottle with a note in it',
      heron: 'First sighting: a heron at the water’s edge', whale: 'First sighting: a whale out at sea',
    },
  },
};
