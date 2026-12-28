// The surface shader (docs/visual-guide.md section 5): tiles, thatch, turf, plaster, stone, planks, metal and paving drawn per pixel on the town, so they are there at every distance and cannot open gaps.
// Each vertex carries `srf`, its material code (theme/surfaces.ts). The two coordinates come from the world position and the face: `v` is the height (courses are level, parallel to the eave, and continuous over
// a whole roof), `u` runs horizontally along the face. A feature that shrinks towards 2 pixels fades to its own average tone, so nothing shimmers; course shadows last longest.
import type { Material } from 'three';
import { MAT, UV_CODE, type Mat } from '../theme/surfaces';
import { withLite } from './lite';

const PARS = `varying vec3 vSw; varying float vSrf; varying vec2 vSuv;
float sh1(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float sn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sh1(i), sh1(i + vec2(1.0, 0.0)), f.x), mix(sh1(i + vec2(0.0, 1.0)), sh1(i + 1.0), f.x), f.y); }
/* the finest noise: flat (its own average) at lite, and not computed */
float sfine(vec2 p) { if (uLite > 0.5) return 0.5; return sn(p); }
/* 1 while a feature of size s is several pixels wide (f: metres per pixel), 0 as it nears 'lo' pixels */
float vis(float s, float f, float lo) { return smoothstep(lo, lo * 2.2, s / max(f, 1e-5)); }
/* soft-edged band: 1 where x < e, filtered over f */
float below(float x, float e, float f) { return 1.0 - smoothstep(e - f, e + f, x); }
/* small round spots in a share (1 - th) of the cells of g: flowers, pebbles, flecks */
float dots(vec2 g, float th) { return step(th, sh1(floor(g))) * (1.0 - smoothstep(0.2, 0.42, length(fract(g) - 0.5))); }
/* One tiled course: m.x tile width, m.y course height, round = how round the lower edge is, ragged = how uneven. Returns tone (mean 1) and the normal bend. */
vec3 tiles(vec2 p, vec2 f, vec2 m, float round_, float ragged, float vary) {
  float row = floor(p.y / m.y), cols = vis(m.x, f.x, 1.8), rows = vis(m.y, f.y, 1.3);
  float x = p.x / m.x + 0.5 * mod(row, 2.0) + (sh1(vec2(row, 7.0)) - 0.5) * ragged, c = floor(x), fx = x - c - 0.5, fy = p.y / m.y - row;
  float h = sh1(vec2(c, row));
  float edge = round_ * fx * fx * 1.5 + (h - 0.5) * ragged * 0.4; /* where this tile ends, going down */
  float y = fy - edge, ff = f.y / m.y;
  float lap = below(fy, edge + 0.04, ff * 0.7);       /* the corner under the round edge: the tile below, in shade */
  float line = max(below(y, 0.2, ff), lap);           /* shadow under the lip */
  float joint = below(0.5 - abs(fx), 0.06, f.x / m.x);
  float tone = 1.0 + (0.22 - line * 0.55 - fy * 0.22 + 0.1) * rows;
  tone -= (joint * (1.0 - line) * 0.22 - 0.025) * cols * rows;
  tone *= 1.0 + (h - 0.5) * vary * cols * rows + (sh1(vec2(row, 3.0)) - 0.5) * 0.1 * rows;
  return vec3(tone, fx * 0.7 * cols * rows, (0.45 - fy) * 0.55 * rows);
}
/* Pillow stones (or bricks, setts) in courses: tone, bend. */
vec3 stones(vec2 p, vec2 f, vec2 m, float wob, float vary, float joint) {
  p += (vec2(sn(p * 7.0), sn(p * 7.0 + 19.0)) - 0.5) * wob;
  float row = floor(p.y / m.y), x = p.x / m.x + sh1(vec2(row, 5.0));
  float c = floor(x), h = sh1(vec2(c, row));
  vec2 d = vec2(x - c - 0.5, p.y / m.y - row - 0.5);
  float fade = vis(min(m.x, m.y), max(f.x, f.y), 1.6);
  vec2 q = d * d * 4.0;
  float r = q.x * q.x + q.y * q.y;                    /* rounded rectangle: 1 at the rim */
  float gap = smoothstep(0.62, 1.05, r + f.y / m.y);
  float tone = 1.0 + (0.1 - gap * joint - d.y * -0.08 + (h - 0.5) * vary) * fade;
  return vec3(tone, d.x * q.x * 1.2 * fade, d.y * q.y * 1.4 * fade);
}
/* Boards across p.x: grain, dark gaps, a tone each. */
vec3 boards(vec2 p, vec2 f) {
  const float W = 0.1;
  float x = p.x / W, c = floor(x), fx = x - c - 0.5, h = sh1(vec2(c, 2.0)), fade = vis(W, f.x, 1.7);
  float gap = below(0.5 - abs(fx), 0.09, f.x / W);
  float grain = (sfine(vec2(p.x * 70.0, p.y * 5.0 + h * 9.0)) - 0.5) * 0.14 * vis(0.02, f.x, 1.5);
  float end = below(fract(p.y / 0.9 + h), 0.02, f.y / 0.9) * vis(0.03, f.y, 1.0);
  return vec3(1.0 + (0.07 - gap * 0.4 + (h - 0.5) * 0.22 - end * 0.3) * fade + grain, fx * 0.5 * fade, 0.0);
}
/* kind, (u, v) in metres, metres per pixel of each, world position */
vec3 surfaceAt(int k, vec2 p, vec2 f, vec3 w, bool flat_) {
  vec3 r = vec3(1.0, 0.0, 0.0);
  float slow = (sn(w.xz * 0.55 + w.y * 0.3) - 0.5) * 0.1; /* drift over 2 to 4 metres */
  if (k == ${MAT.scallop}) r = tiles(p, f, vec2(0.16, 0.125), 1.0, 0.1, 0.2);
  else if (k == ${MAT.slate}) r = tiles(p, f, vec2(0.17, 0.13), 0.25, 0.25, 0.22);
  else if (k == ${MAT.shake}) {
    r = tiles(p + vec2((sn(vec2(p.x * 6.0, floor(p.y / 0.15))) - 0.5) * 0.09, 0.0), f, vec2(0.13, 0.15), 0.15, 0.8, 0.26);
    r.x += (sn(vec2(p.x * 55.0, p.y * 6.0)) - 0.5) * 0.18 * vis(0.025, f.x, 1.5);
  } else if (k == ${MAT.thatch}) {
    /* shaggy: each bundle of straw ends at its own height, so the layer edges are ragged teeth, not waves */
    float bundle = sn(vec2(p.x * 22.0, floor(p.y / 0.24) * 7.0)) - 0.5, v = p.y + bundle * 0.11 + (sn(vec2(p.x * 60.0, 9.0)) - 0.5) * 0.05;
    float fy = fract(v / 0.24), rows = vis(0.24, f.y, 1.4), ff = f.y / 0.24, fine = sfine(vec2(p.x * 190.0, v * 9.0)) - 0.5;
    float lip = below(fy, 0.16, ff); /* deep shade under the cut ends of the layer above */
    float tone = 1.0 + (0.1 - lip * 0.22 - fy * 0.12 + below(abs(fy - 0.25), 0.08, ff) * 0.1) * rows;
    float clump = sn(vec2(p.x * 20.0, v * 2.0)) - 0.5, strand = sn(vec2(p.x * 80.0, v * 5.0)) - 0.5;
    tone += clump * 0.24 * vis(0.05, f.x, 1.4) + strand * 0.34 * vis(0.018, f.x, 1.2) + fine * 0.3 * vis(0.008, f.x, 1.1) + bundle * 0.14 * rows;
    r = vec3(tone, (clump + strand * 0.6) * 0.9 * vis(0.05, f.x, 1.6), (0.4 - fy) * 0.6 * rows);
  } else if (k == ${MAT.turf}) {
    vec2 g = flat_ ? w.xz : p;
    float a = sn(g * 9.0) - 0.5, b = sn(g * 24.0 + 7.0) - 0.5, c = sn(g * 2.2 + 3.0) - 0.5;
    float fa = vis(0.11, max(f.x, f.y), 1.3), fb = vis(0.045, max(f.x, f.y), 1.3);
    float clump = sn(g * 4.2 + 19.0) - 0.5;
    r = vec3(1.0 + a * 0.55 * fa + b * 0.45 * fb + c * 0.5 + clump * 0.55 * vis(0.24, max(f.x, f.y), 1.3), a * 0.8 * fa, (sfine(g * 9.0 + 31.0) - 0.5) * 0.8 * fa);
    float bloom = dots(g * 12.0, 0.94) * vis(0.06, max(f.x, f.y), 1.2);
    r.x += bloom * 0.6;
  } else if (k == ${MAT.pan}) {
    /* Rounded tile columns running down the slope, a dark gutter between them. No courses and no tile-by-tile tones: with either, the roof read as stripes along the eave or as plaid. */
    const float W = 0.18;
    float x = p.x / W, fx = fract(x) - 0.5, cols = vis(W, f.x, 1.4);
    float pipe = sqrt(max(0.0, 1.0 - fx * fx * 5.2)); /* a round barrel over most of the width */
    float gutter = smoothstep(0.34, 0.46, abs(fx));
    r = vec3(1.0 + (pipe * 0.42 - gutter * 0.34 - 0.2) * cols, sin(fx * 3.1416) * -1.5 * (1.0 - gutter) * cols, 0.0);
  } else if (k == ${MAT.plaster}) {
    float a = sn(p * 2.6) - 0.5, b = sn(p * 8.0 + 11.0) - 0.5;
    float fb = vis(0.12, max(f.x, f.y), 1.5);
    r = vec3(1.0 + a * 0.13 + b * 0.09 * fb + (sfine(p * 40.0) - 0.5) * 0.07 * vis(0.025, f.x, 1.5), a * 0.25 + b * 0.3 * fb, (sfine(p * 6.0 + 5.0) - 0.5) * 0.3 * fb);
  } else if (k == ${MAT.mudbrick}) {
    /* sun-dried bricks smoothed over by hand: soft wavy joints, patches and straw flecks */
    vec2 g = flat_ ? w.xz : p;
    float a = sn(g * 2.0) - 0.5, b = sn(g * 7.0) - 0.5, fb = vis(0.14, max(f.x, f.y), 1.4);
    vec3 br = flat_ ? vec3(1.0, 0.0, 0.0) : stones(g, f, vec2(0.23, 0.12), 0.05, 0.16, 0.2);
    float fleck = dots(g * vec2(20.0, 45.0), 0.9) * 0.2 * vis(0.03, max(f.x, f.y), 1.2);
    r = vec3(br.x + a * (flat_ ? 0.24 : 0.14) + b * 0.11 * fb + fleck, br.y * 0.35 + b * 0.4 * fb, br.z * 0.35 + (sfine(g * 7.0 + 13.0) - 0.5) * 0.4 * fb);
  } else if (k == ${MAT.rubble}) r = stones(p, f, vec2(0.19, 0.125), 0.07, 0.34, 0.45);
  else if (k == ${MAT.ashlar}) r = stones(p, f, vec2(0.3, 0.14), 0.012, 0.2, 0.34);
  else if (k == ${MAT.planks}) r = flat_ ? boards(w.xz, f) : boards(p, f);
  else if (k == ${MAT.metal}) {
    vec2 g = flat_ ? w.xz : p;
    vec2 m = vec2(0.45, 0.3), q = g / m; q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 d = fract(q) - 0.5;
    float fade = vis(0.12, max(f.x, f.y), 1.4);
    float seam = max(below(0.5 - abs(d.x), 0.025, f.x / m.x), below(0.5 - abs(d.y), 0.035, f.y / m.y));
    float rivet = below(length((abs(d) - vec2(0.42, 0.36)) * m), 0.018, f.x) * vis(0.036, f.x, 1.0);
    r = vec3(1.0 + (0.03 - seam * 0.3 + d.y * 0.1 + (sh1(floor(q)) - 0.5) * 0.14 - rivet * 0.25) * fade + (sn(g * 1.7) - 0.5) * 0.08, d.x * smoothstep(0.35, 0.5, abs(d.x)) * fade, d.y * smoothstep(0.3, 0.5, abs(d.y)) * fade);
  } else if (k == ${MAT.paving}) r = stones(flat_ ? w.xz : p, f, vec2(0.16, 0.13), 0.05, 0.26, 0.34);
  else if (k == ${MAT.earth}) {
    vec2 g = flat_ ? w.xz : p;
    float a = sn(g * 1.6) - 0.5, b = sn(g * 6.0 + 4.0) - 0.5, fb = vis(0.16, max(f.x, f.y), 1.4);
    float peb = dots(g * 13.0, 0.88) * vis(0.06, max(f.x, f.y), 1.2);
    r = vec3(1.0 + a * 0.2 + b * 0.16 * fb + peb * (sh1(floor(g * 13.0) + 3.0) - 0.45) * 0.45, b * 0.4 * fb, (sfine(g * 6.0 + 23.0) - 0.5) * 0.4 * fb);
  }
  else if (k == ${MAT.grass}) {
    float patch_ = sn(w.xz * 0.9 + 4.0) - 0.5, a = sn(w.xz * 6.0) - 0.5, b = sn(w.xz * 17.0) - 0.5;
    float fa = vis(0.16, max(f.x, f.y), 1.3), fb = vis(0.06, max(f.x, f.y), 1.3);
    float daisy = dots(w.xz * 10.0, 0.975) * step(0.1, patch_) * vis(0.075, max(f.x, f.y), 1.2);
    r = vec3(1.0 + patch_ * 0.22 + a * 0.2 * fa + b * 0.26 * fb + daisy * 0.6, a * 0.5 * fa, (sfine(w.xz * 6.0 + 21.0) - 0.5) * 0.5 * fa);
  } else if (k == ${MAT.snow}) {
    float a = sn(w.xz * 0.8 + 2.0) - 0.5, b = sn(w.xz * 3.5) - 0.5, fb = vis(0.3, max(f.x, f.y), 1.5);
    r = vec3(1.0 + a * 0.07 + b * 0.04 * fb + dots(w.xz * 18.0, 0.975) * 0.12 * vis(0.05, max(f.x, f.y), 1.2), (sfine(w.xz * 2.2) - 0.5) * 0.45, (sfine(w.xz * 2.2 + 8.0) - 0.5) * 0.45);
  } else if (k == ${MAT.sand}) {
    /* wind ripples: crests across the wind, bent gently (a warp steeper than the wave folds them back into a herringbone), in uneven fields, on long soft dunes; the noise is turned off the world axes so no grid shows */
    vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * w.xz;
    float a = sn(q * vec2(0.32, 0.8)) - 0.5, bend = sn(q * 0.45 + 31.0), ph = dot(w.xz, vec2(9.5, 5.0)) + bend * 7.0 + sn(q.yx * 1.15 + 7.0) * 3.0;
    float fr = vis(0.5, max(f.x, f.y), 2.0), peb = dots(w.xz * 10.0, 0.95) * vis(0.08, max(f.x, f.y), 1.2);
    float rip = sin(ph) * fr * smoothstep(0.3, 0.75, sn(q * 0.6 + 17.0)) * (0.5 + bend);
    r = vec3(1.0 + a * 0.18 - peb * 0.25 + rip * 0.05, rip * 0.24 + a * 0.12, rip * 0.13);
  }
  r.x *= 1.0 + slow;
  return r;
}
`;

/* Runs before the lighting: tone on the colour, bend on the view-space normal. */
const BODY = `if (vSrf > 0.5) {
  vec3 dx = dFdx(vSw), dy = dFdy(vSw), wn = normalize(cross(dx, dy));
  bool flat_ = abs(wn.y) > 0.96;
  /* u runs along the face, in one of 16 directions so that it does not swim over a warped or curved surface */
  float ang = flat_ ? 0.0 : floor(atan(wn.x, -wn.z) * 2.5465 + 0.5) / 2.5465;
  vec2 t = vec2(cos(ang), sin(ang));
  int k = int(vSrf + 0.5);
  bool own = k >= ${UV_CODE}; /* the roof brings its own coordinates: rows parallel to the eave, one tile size */
  if (own) { k -= ${UV_CODE}; flat_ = false; }
  bool roof = k <= ${MAT.pan};
  float kv = roof ? 1.45 : 1.0; /* metres up a roof slope per metre of height */
  vec2 p = flat_ ? vSw.xz : vec2(dot(vSw.xz, t), vSw.y * kv);
  vec2 f = flat_ ? abs(dx.xz) + abs(dy.xz) : vec2(abs(dot(dx.xz, t)) + abs(dot(dy.xz, t)), (abs(dx.y) + abs(dy.y)) * kv);
  vec2 du = dFdx(vSuv), dv = dFdy(vSuv);
  if (own) { p = vSuv; f = abs(du) + abs(dv); }
  vec3 s = surfaceAt(k, p, f, vSw, flat_);
  if (k == ${MAT.grass}) s = mix(vec3(1.0, 0.0, 0.0), s, smoothstep(1.0, 1.2, diffuseColor.g / max(max(diffuseColor.r, diffuseColor.b), 0.001))); /* the beach and bare stone keep still */
  diffuseColor.rgb *= max(s.x, 0.3);
  if (uLite < 0.5 || max(f.x, f.y) < 0.03) { /* at lite only close up: further off the bend hardly shows */
  vec3 tu = mat3(viewMatrix) * (flat_ ? vec3(1.0, 0.0, 0.0) : vec3(t.x, 0.0, t.y));
  vec3 up_ = flat_ ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  float det = du.x * dv.y - dv.x * du.y;
  if (own && abs(det) > 1e-12) { tu = mat3(viewMatrix) * ((dx * dv.y - dy * du.y) / det); up_ = (dy * du.x - dx * dv.x) / det; }
  tu = normalize(tu - normal * dot(tu, normal));
  vec3 tv = cross(normal, tu);
  if (dot(tv, mat3(viewMatrix) * up_) < 0.0) tv = -tv;
  normal = normalize(normal + (tu * s.y + tv * s.z) * 0.6);
  }
}`;

/** Draw the materials on a lit material whose geometry has `srf`, or one material (`all`, the open ground) over the whole of it; keeps the patches it already has. */
export function withSurface<M extends Material>(m: M, all?: Mat): M {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey(), one = all === undefined ? null : `${MAT[all]}.0`;
  m.customProgramCacheKey = () => key + 'srf' + (one ?? '');
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${one ? '' : 'attribute float srf;\nattribute vec2 suv;\n'}varying vec3 vSw;\nvarying float vSrf;\nvarying vec2 vSuv;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvSrf = ${one ?? 'srf'};\nvSuv = ${one ? 'vec2(0.0)' : 'suv'};\nvSw = (modelMatrix * vec4(position, 1.0)).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${BODY}`);
    withLite(sh);
  };
  return m;
}

/** Faces closer than this are one curved surface (cosine of 44 degrees): ridges, eaves and wall corners stay sharp. */
const CREASE = 0.72;

/** Smooth the normals of curved roofs, domes and round walls: vertices of surfaced triangles at one point average the normals of the faces that nearly agree with their own. In place. */
export function smoothNormals(pos: ArrayLike<number>, nor: { [i: number]: number; length: number }, srf: ArrayLike<number>): void {
  const n = srf.length, from = Float32Array.from(nor as ArrayLike<number>);
  // Points (millimetre-fine cells) in an open-addressed table of typed arrays: `head` and `tail` hold the first and last vertex of a point (plus 1), `next` chains them in order. Kept between calls.
  let size = 1024;
  while (size < n * 2) size *= 2;
  if (size > scratch.head.length || n > scratch.next.length) scratch = { head: new Int32Array(size), tail: new Int32Array(size), next: new Int32Array(size), slot: new Int32Array(size), key: new Int32Array(size * 3) };
  const { head, tail, next, slot, key } = scratch, mask = size - 1;
  head.fill(0, 0, size);
  for (let i = 0; i < n; i++) {
    if (!srf[i]) continue;
    const x = Math.round(pos[i * 3]! * 500), y = Math.round(pos[i * 3 + 1]! * 500), z = Math.round(pos[i * 3 + 2]! * 500);
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & mask;
    while (head[h] && (key[h * 3] !== x || key[h * 3 + 1] !== y || key[h * 3 + 2] !== z)) h = (h + 1) & mask;
    if (head[h]) next[tail[h]! - 1] = i + 1;
    else { head[h] = i + 1; key[h * 3] = x; key[h * 3 + 1] = y; key[h * 3 + 2] = z; }
    tail[h] = i + 1; next[i] = 0; slot[i] = h;
  }
  for (let i = 0; i < n; i++) {
    if (!srf[i]) continue;
    const first = head[slot[i]!]!;
    if (!next[first - 1]) continue;
    const ax = from[i * 3]!, ay = from[i * 3 + 1]!, az = from[i * 3 + 2]!;
    let x = 0, y = 0, z = 0;
    for (let l = first; l; l = next[l - 1]!) {
      const j = l - 1, bx = from[j * 3]!, by = from[j * 3 + 1]!, bz = from[j * 3 + 2]!;
      if (srf[j] === srf[i] && ax * bx + ay * by + az * bz > CREASE) { x += bx; y += by; z += bz; }
    }
    const len = Math.hypot(x, y, z);
    if (len > 1e-6) { nor[i * 3] = x / len; nor[i * 3 + 1] = y / len; nor[i * 3 + 2] = z / len; }
  }
}
let scratch = { head: new Int32Array(0), tail: new Int32Array(0), next: new Int32Array(0), slot: new Int32Array(0), key: new Int32Array(0) };
