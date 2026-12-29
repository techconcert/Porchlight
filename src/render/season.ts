import { Color, MeshDepthMaterial, RGBADepthPacking, type Material } from 'three';
import { theme } from '../theme';
import type { Season } from '../town/season';

/**
 * Seasons in the shaders (R7 #84): the meadow and the leaves take the season's colours, trees blossom or turn, and in winter snow settles on whatever faces the sky (roofs most, streets least).
 * No geometry changes; in summer every amount is zero and each pixel is as it was. The change eases over a few seconds.
 */
const u = {
  uSeasonSnow: { value: 0 }, uRiverIce: { value: 0 }, uSeasonSnowColor: { value: new Color() },
  uSeasonMeadow: { value: new Color() }, uSeasonMeadowK: { value: 0 },
  uSeasonLeaf0: { value: new Color() }, uSeasonLeaf1: { value: new Color() }, uSeasonLeaf2: { value: new Color() }, uSeasonLeafK: { value: 0 },
  uSeasonPetal: { value: new Color() }, uSeasonBlossom: { value: 0 },
};

const CAP_SINK = 'if (lit > 61.5 && lit < 62.5) { float mn = 0.5 + 0.25 * sin(transformed.x * 5.3 + 1.7 * sin(transformed.z * 3.1)) + 0.15 * sin(transformed.z * 7.1 - transformed.x * 4.3) + 0.1 * sin((transformed.x + transformed.z) * 9.7); transformed -= normalize(normal) * (1.0 - uSeasonSnow) * 0.13 * (0.5 + mn); if (uSeasonSnow < 0.04) transformed = vec3(0.0); }';
let capDepth: MeshDepthMaterial | null = null;
/** Shadow-pass twin of the Frostfjord snow cap (sunk into the roof as the snow melts, gone when no snow lies), so the cap casts no ghost shadow on the bare roof. */
export function capDepthMaterial(): MeshDepthMaterial {
  if (capDepth) return capDepth;
  const m = capDepth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  m.customProgramCacheKey = () => 'capdepth';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSeasonSnow = u.uSeasonSnow;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float lit;\nuniform float uSeasonSnow;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${CAP_SINK}`);
  };
  return m;
}

/** What a material draws, which decides how the season takes to it. */
export type SeasonKind = 'ground' | 'town' | 'leaf' | 'blossom' | 'conifer' | 'prop' | 'story' | 'snow';

const PARS = `uniform float uRiverIce, uSeasonSnow, uSeasonMeadowK, uSeasonLeafK, uSeasonBlossom; uniform vec3 uSeasonSnowColor, uSeasonMeadow, uSeasonLeaf0, uSeasonLeaf1, uSeasonLeaf2, uSeasonPetal;
float driftHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float driftNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(driftHash(i), driftHash(i + vec2(1.0, 0.0)), f.x), mix(driftHash(i + vec2(0.0, 1.0)), driftHash(i + 1.0), f.x), f.y); }
float seasonGreen(vec3 c) { return smoothstep(1.08, 1.35, c.g / max(max(c.r, c.b), 0.001)); }
vec3 seasonTint(vec3 c, vec3 to, float ref) { return to * clamp(dot(c, vec3(0.3, 0.59, 0.11)) / ref, 0.45, 1.35); }
`;
const UP = 'float sUp = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));';
const MEADOW = (k: string) => `diffuseColor.rgb = mix(diffuseColor.rgb, seasonTint(diffuseColor.rgb, uSeasonMeadow, 0.4), seasonGreen(diffuseColor.rgb) * uSeasonMeadowK * ${k});`;
const SNOW = (amount: string, lo = '0.35', hi = '0.8') => `diffuseColor.rgb = mix(diffuseColor.rgb, uSeasonSnowColor, uSeasonSnow * smoothstep(${lo}, ${hi}, sUp) * ${amount});`;
/** A tree's leaves: which of the three leaf colours (or the blossom) this tree wears comes from where it stands. */
const FOLIAGE = (mask: string) => `float leaf = ${mask};
vec3 lc = vSeason < 0.34 ? uSeasonLeaf0 : vSeason < 0.67 ? uSeasonLeaf1 : uSeasonLeaf2;
diffuseColor.rgb = mix(diffuseColor.rgb, seasonTint(diffuseColor.rgb, lc, 0.3), leaf * uSeasonLeafK);
diffuseColor.rgb = mix(diffuseColor.rgb, seasonTint(diffuseColor.rgb, uSeasonPetal, 0.3), leaf * step(fract(vSeason * 7.13), uSeasonBlossom));`;

/** Where the snow lies on the open ground: patchy at the edges of a drift. Noise, not sines: a repeating sum shows as a herringbone across the plains. */
const DRIFT = (p: string) => `(0.5 + 0.34 * driftNoise(mat2(0.8, 0.6, -0.6, 0.8) * ${p}.xz * 0.45) + 0.16 * driftNoise(${p}.xz * 1.13 + 19.0))`;

const BODY: Record<SeasonKind, string> = {
  ground: `${MEADOW('1.0')}\n${SNOW(DRIFT('vSeasonW'), '0.55', '0.9')}`,
  // The town: `lit` says what the pixel is (render/town/shader.ts): 60 roofs, 70 asphalt, 90..150 water, above 150 the ground; window glass (up to 1 either way) stays clear.
  town: `if (vLit > 150.0) { ${MEADOW('1.0')} ${SNOW(DRIFT('vWp'), '0.55', '0.9')} }
else if (vLit > 61.5 && vLit < 62.5) { if (uSeasonSnow < 0.04) discard; float shade = smoothstep(0.3, 0.85, sUp); diffuseColor.rgb = uSeasonSnowColor * mix(vec3(0.74, 0.82, 0.97), vec3(1.0), shade); }
else if (vLit > 55.0 && vLit < 65.0) { ${SNOW('0.93', '0.25', '0.7')} }
else if (vLit > 65.0 && vLit < 75.0) { ${SNOW('0.16', '0.6', '0.9')} }
else if (vLit == 0.0) { ${MEADOW('0.7')} ${SNOW('0.55', '0.6', '0.95')} }`,
  leaf: `${FOLIAGE('seasonGreen(diffuseColor.rgb)')}\n${SNOW('0.85', '0.05', '0.75')}`,
  blossom: `${FOLIAGE('smoothstep(0.24, 0.34, max(diffuseColor.r, diffuseColor.g))')}\n${SNOW('0.85', '0.05', '0.75')}`,
  conifer: SNOW('0.7', '-0.05', '0.45'),
  prop: `${MEADOW('0.8')}\n${SNOW('0.7', '0.5', '0.95')}`,
  // standing story props: a light dusting on real tops only; strong colours (water, a red cloth, a carrot) stay clean
  story: `${MEADOW('0.8')}\n${SNOW('0.3 * (1.0 - smoothstep(0.83, 0.9, 1.0 - min(min(diffuseColor.r, diffuseColor.g), diffuseColor.b) / max(max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b), 0.001)))', '0.8', '0.98')}`,
  snow: SNOW('0.6', '0.5', '0.95'), // painted things and paving: snow lies on them, their colours stay
};

/** Add the season to a lit material, keeping its patches (call after them). */
export function withSeason<M extends Material>(m: M, kind: SeasonKind): M {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + 'season-' + kind + (kind === 'town' && theme().id === 'frostfjord' ? 'f' : '');
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    Object.assign(sh.uniforms, u);
    const tree = kind === 'leaf' || kind === 'blossom', ground = kind === 'ground';
    // Frostfjord: the snow cap sinks into the roof as the snow melts (thin, ragged at the rim, no paint blobs) and the roof under it keeps its own colour.
    const cap = kind === 'town' && theme().id === 'frostfjord';
    if (cap) sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uSeasonSnow;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${CAP_SINK}`);
    if (tree) sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vSeason;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvSeason = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);\n#elif defined(USE_BATCHING)\nvSeason = fract(sin(dot(batchingMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);\n#else\nvSeason = 0.0;\n#endif');
    if (ground) sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSeasonW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeasonW = (modelMatrix * vec4(position, 1.0)).xyz;');
    const body = cap ? BODY[kind].replace('smoothstep(0.25, 0.7, sUp) * 0.93', 'smoothstep(0.25, 0.7, sUp) * 0.2') : BODY[kind];
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${tree ? 'varying float vSeason;\n' : ''}${ground ? 'varying vec3 vSeasonW;\n' : ''}${PARS}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ ${UP}\n${body} }`);
  };
  return m;
}

const now = { snow: 0, grassK: 0, leafK: 0, blossom: 0 };
const to = new Color();
/** Ease the shaders towards `season`; returns how much snow lies (0..1), which turns showers into snowfall. */
export function updateSeason(season: Season, dt: number): number {
  const s = theme().ambience.seasons[season], k = 1 - Math.exp(-dt / 2);
  const ease = (c: Color, hex: number) => c.lerp(to.set(hex), k);
  // (a colour that is not in use yet starts at its goal: nothing fades up from black)
  const grassNew = now.grassK < 0.01, leafNew = now.leafK < 0.01;
  if (s.grassK > 0) { if (grassNew) u.uSeasonMeadow.value.set(s.grass); else ease(u.uSeasonMeadow.value, s.grass); }
  if (s.leafK > 0) [u.uSeasonLeaf0, u.uSeasonLeaf1, u.uSeasonLeaf2].forEach((c, i) => { if (leafNew) c.value.set(s.leaves[i]!); else ease(c.value, s.leaves[i]!); });
  for (const key of ['snow', 'grassK', 'leafK', 'blossom'] as const) { now[key] += (s[key] - now[key]) * k; if (Math.abs(s[key] - now[key]) < 0.003) now[key] = s[key]; }
  u.uSeasonSnow.value = now.snow; u.uRiverIce.value = theme().surround.ice ? now.snow : 0; /* (Frostfjord: ice shelves grow from the river banks with the snow) */ u.uSeasonMeadowK.value = now.grassK; u.uSeasonLeafK.value = now.leafK; u.uSeasonBlossom.value = now.blossom;
  u.uSeasonSnowColor.value.set(theme().ambience.snow); u.uSeasonPetal.value.set(theme().ambience.petal);
  return now.snow;
}
