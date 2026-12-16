import { BackSide, MeshDepthMaterial, RGBADepthPacking, type MeshLambertMaterial, type Vector4 } from 'three';
import { withPools } from '../pools';
import { withWet } from '../wet';
import { withSeason } from '../season';

/**
 * River colour from its depth d (vertex colour red, 1 mid-stream, 0 at the bank): shallow warm turquoise near the stone ledge with a pale foam line
 * right at the bank, deep blue toward the middle.
 */
export const RIVER_TINT = `vec3 riverTint(vec3 w, float d) {
  d = clamp(d, 0.0, 1.0);
  vec3 c = mix(w * vec3(1.1, 1.08, 1.0), w * vec3(0.62, 0.74, 0.86), smoothstep(0.05, 0.9, d));
  c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 0.62) * vec3(0.97, 1.0, 1.05); // softer: less saturated
  return mix(c, w * vec3(1.55, 1.55, 1.5), (1.0 - smoothstep(0.0, 0.16, d)) * 0.6); // light shore highlight
}
/**
 * The living surface (issue #20), all in this fragment, no extra geometry or draw call: soft broad colour undulation, fine wind-ripple patches that fade in and out, glints that twinkle in place,
 * and a gentle pulsing foam edge at the bank. \`w\` is the water tint of the hour, so everything dims at night (moonlit glints stay, softer).
 * p: world position, t: seconds.
 */
vec3 riverFxV(vec3 w, vec3 vc, vec3 p, float t) {
  float d = vc.r;
  float day = smoothstep(0.08, 0.3, dot(w, vec3(0.3, 0.59, 0.11))), lvl = mix(0.3, 1.0, day);
  vec3 c = riverTint(w, d);
  c *= 1.0 + 0.03 * (sin(p.x * 4.0 + t * 0.9) + sin(p.z * 3.3 - t * 0.7) + sin((p.x - p.z) * 6.5 + t * 1.3));
  vec2 q = p.xz;
  // Broad soft undulation of colour (cool and warm drift, no shapes), wind-ripple patches that fade in and out, and fine glints that twinkle in place.
  float swell = (sin(q.x * 0.9 + sin(q.y * 0.7 + t * 0.2) * 1.6 + t * 0.25) + sin(q.y * 0.8 - sin(q.x * 0.6 - t * 0.17) * 1.4 - t * 0.2) + sin((q.x + q.y) * 0.55 + t * 0.15)) / 3.0;
  c *= 1.0 + 0.06 * swell;
  c += vec3(-0.012, 0.008, 0.03) * swell * lvl;
  float gust = smoothstep(0.35, 0.95, 0.5 + 0.5 * sin(q.x * 0.45 + sin(q.y * 0.5 + t * 0.1) * 2.0 - t * 0.08) * sin(q.y * 0.4 - q.x * 0.2 + t * 0.07));
  float rip = 0.5 * (sin(dot(q, vec2(11.0, 7.0)) + 2.5 * sin(q.y * 3.1 + t * 0.4) + 2.0 * sin(q.x * 2.3 - t * 0.3)) + sin(dot(q, vec2(-8.0, 12.0)) + 2.5 * sin(q.x * 2.7 - t * 0.35) + 2.0 * sin(q.y * 2.1 + t * 0.25)));
  c += vec3(0.05, 0.06, 0.07) * pow(0.5 + 0.5 * rip, 3.0) * gust * lvl * (0.5 + 0.5 * d);
  vec2 g = q * 9.0, id = floor(g), f = fract(g) - 0.5;
  vec3 h = fract(sin(vec3(dot(id, vec2(12.9, 78.2)), dot(id, vec2(39.3, 11.1)), dot(id, vec2(27.7, 53.9)))) * 43758.5);
  float glint = smoothstep(0.14, 0.0, length(f - (h.xy - 0.5) * 0.5)) * pow(max(0.0, sin(t * (1.2 + 1.6 * h.z) + h.x * 40.0)), 14.0) * step(0.8, h.y);
  c += vec3(0.5, 0.55, 0.55) * glint * mix(0.3, 1.0, day) * (0.4 + 0.6 * d);
  float foam = 1.0 - smoothstep(0.0, 0.07 + 0.07 * (0.5 + 0.5 * sin(p.x * 5.0 + p.z * 4.3 + t * 1.1)), d);
  float lace = 0.55 + 0.45 * sin(p.x * 11.0 - t * 0.8) * sin(p.z * 9.0 + t * 0.7);
  c = mix(c, w * vec3(1.9, 1.9, 1.8), foam * lace * 0.5 * mix(0.5, 1.0, day));
  // White water. Rapids: the slope of the land under the water, carried in the vertex colour (blue; zero on flat water, so flat towns are untouched). A waterfall quad carries the direction the water runs instead (green, blue),
  // its steepness comes from the surface under the pixel, the steep face gets streaks that run down it, and the churn of the plunge pool (the depth near the foot of the fall is small) is broken white.
  float fall = step(0.001, vc.g);
  vec3 sn = cross(dFdx(p), dFdy(p));
  float steep = mix(smoothstep(0.1, 0.45, vc.b), smoothstep(0.02, 0.12, 1.0 - abs(sn.y) / max(length(sn), 1e-6)), fall);
  vec2 dir = normalize(vc.gb * 2.0 - 1.0 + 1e-5);
  float blot = 0.5 + 0.5 * sin(p.x * 7.0 + 2.0 * sin(p.z * 5.0 + t * 1.3)) * sin(p.z * 6.5 + t * 0.9 + 1.7 * sin(p.x * 4.0 - t));
  float across = dot(p.xz, vec2(-dir.y, dir.x)), streak = mix(blot, 0.5 + 0.5 * sin(across * 30.0 + 1.6 * sin(p.y * 9.0 + t * 2.4) + 2.0 * sin(across * 8.0)), fall);
  vec3 white = mix(w * 1.85, vec3(1.0), 0.8) * mix(0.45, 1.0, day);
  float dayF = mix(0.7, 1.0, day), sk = pow(streak, 2.2);
  // The face of a fall: the blue of the water shows through, with bright streaks running down it and a bright rounded highlight where it rolls over the lip.
  c = mix(c, w * vec3(0.55, 0.78, 1.05), fall * steep * 0.6);
  c = mix(c, white, steep * mix(0.5 + 0.4 * streak, 0.12 + 0.88 * sk, fall) * dayF);
  c += vec3(0.5, 0.55, 0.55) * fall * 4.0 * steep * (1.0 - steep) * 0.5 * dayF;
  // The plunge pool: a solid white core at the foot and soft round blobs of foam that thin out downstream (the depth value grows with the distance from the foot).
  float churn = fall * (1.0 - smoothstep(0.0, 0.85, d)), core = fall * (1.0 - smoothstep(0.0, 0.22, d));
  return mix(c, white, max(core * 0.9, churn * smoothstep(0.55, 0.8, blot * 0.9 + churn * 0.45)) * dayF);
}
vec3 riverFx(vec3 w, float d, vec3 p, float t) {
  return riverFxV(w, vec3(d, 0.0, 0.0), p, t);
}
`;
/** Width of the home occupancy texture (rows as needed). */
export const OCC_WIDTH = 1024;
/** `lit` value that marks water vertices (animated and tinted in the shader; window thresholds are below 1). */
export const WATER_LIT = 100;
/** `lit` value that marks meadow and sand tops: the fragment shader multiplies them by the ground's night tint (`uGround`, the very Color the scene's plinth and shore plane use), so they match the plinth and the shore plane at every hour. */
export const GROUND_LIT = 200;
/** `lit` that marks roof tiles (snow settles on them, render/season.ts). */
export const ROOF_LIT = 60;
/** `lit` that marks a snow cap on a roof (R10): drawn in the snow colour, patchy as the snow thins, gone when no snow lies (render/season.ts). */
export const SNOWCAP_LIT = 62;
/** `lit` that marks asphalt and lane lines (wet in the rain, render/wet.ts); like every value above 50 it never glows. */
export const ROAD_LIT = 70;
/** `lit` of a bank vertex with no sand in it (stone: no ground tint); the value rises to GROUND_LIT with the sand mix, and the fragment shader scales the tint by it. Above 150, so it never takes the river's branch. */
export const BANK_LIT = 151;

/**
 * Lit windows: emissive Lamp Glow on glass whose per-window threshold is below the current level, and the river tint. `clip` (far copy) is the tier threshold
 * above which a column is not drawn: its triangles are collapsed in the vertex shader (tier texture, indexed by the `tq` attribute), so no fragment ever discards.
 * `tint` (debug) replaces the colour by (rgb, mix amount).
 */
export function patchTownMaterial(m: MeshLambertMaterial, glow: Record<string, { value: unknown }>, clip: number | null, tint: { value: Vector4 } | null): void {
  m.customProgramCacheKey = () => `town${clip ?? 'x'}${tint ? 't' : ''}`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, glow);
    if (tint) sh.uniforms.uTint = tint;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float lit;\nattribute float bid;\nvarying float vLit;\nvarying float vBid;\nvarying vec3 vWp;\n' + (clip === null ? '' : 'attribute float tq;\nuniform sampler2D uTier;\nuniform float uTierN;\n'))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit;\nvBid = bid;\nvWp = (modelMatrix * vec4(position, 1.0)).xyz;');
    if (clip !== null) sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\nif (texture2D(uTier, vec2((floor(tq + 0.5) + 0.5) / uTierN, 0.5)).r > ${clip.toFixed(2)}) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + RIVER_TINT + 'varying float vLit;\nvarying float vBid;\nuniform sampler2D uOcc;\nuniform vec2 uOccN;\nuniform float uHome;\nuniform float uShop;\nuniform vec3 uGlow;\nvarying vec3 vWp;\nuniform float uTime;\nuniform vec3 uWater;\nuniform vec3 uGround;' + (tint ? '\nuniform vec4 uTint;' : ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (vLit > 150.0) diffuseColor.rgb *= mix(vec3(1.0), uGround, clamp((vLit - 150.0) / 50.0, 0.0, 1.0));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat kLit = abs(vLit);\nfloat occ = vLit < 0.0 ? 1.0 : texture2D(uOcc, (vec2(mod(floor(vBid + 0.5), uOccN.x), floor(floor(vBid + 0.5) / uOccN.x)) + 0.5) / uOccN).r;\ntotalEmissiveRadiance += (vLit == 0.0 || vLit > 50.0) ? vec3(0.0) : uGlow * occ * smoothstep(kLit - 0.08, kLit, vLit < 0.0 ? uShop : uHome);')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (vLit > 90.0 && vLit < 150.0) gl_FragColor.rgb = riverFxV(uWater, vColor.rgb, vWp, uTime);\nif (vLit > 90.0 && vLit < 150.0 && uRiverIce > 0.001 && vColor.g < 0.001) { float n = 0.5 + 0.5 * sin(vWp.x * 7.0 + sin(vWp.z * 5.0) * 2.0) * sin(vWp.z * 6.0 + vWp.x * 2.3); float w = uRiverIce * (0.16 + 0.24 * n); float rim = 1.0 - smoothstep(w * 0.72, w, vColor.r); float dl = clamp(dot(uWater, vec3(0.3, 0.59, 0.11)) * 2.0 + 0.3, 0.35, 1.0); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.82, 0.9, 0.95) * dl, rim * 0.92); }' + (tint ? '\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uTint.rgb, uTint.a);' : ''));
  };
  withSeason(withWet(withPools(m, true), true), 'town');
}

/**
 * Depth material for the shadow pass of the far copy: the colour shader collapses the triangles of columns shown at a finer tier (`tq` into the tier texture), and the default depth
 * material would not, so those columns' far-tier triangles cast shadows over the near buildings (large dark arcs on the ground). Same clip test, same texture.
 */
export function townDepthMaterial(glow: Record<string, { value: unknown }>, clip: number): MeshDepthMaterial {
  const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: BackSide }); // the default shadow side for a front-sided material (a custom depth material is not flipped by three)
  m.customProgramCacheKey = () => `towndepth${clip}`;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTier = glow.uTier!; sh.uniforms.uTierN = glow.uTierN!;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float tq;\nuniform sampler2D uTier;\nuniform float uTierN;')
      .replace('#include <project_vertex>', `#include <project_vertex>\nif (texture2D(uTier, vec2((floor(tq + 0.5) + 0.5) / uTierN, 0.5)).r > ${clip.toFixed(2)}) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`);
  };
  return m;
}
