import type { Material } from 'three';

/**
 * The leaf texture of every crown, bush and hedge (docs/visual-guide.md 8): two scales of leaf cells in the plant's own space, each with its own tone, a lit upper side and a shaded gap, and a bend of the normal,
 * so a crown reads leafy at play distance. Only vertices with `aLeaf` take it (trunks and fruit stay plain); a cell that shrinks towards 2 pixels fades to its average, so nothing shimmers.
 */
const PARS = `varying vec3 vLeafP; varying float vLeaf;
vec3 lh(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
/* nearest leaf cell: offset from its centre (xyz) and its tone (w) */
vec4 leafCell(vec3 p) {
  vec3 i = floor(p - 0.5), f = p - i; float best = 9.0; vec4 r = vec4(0.0);
  for (int k = 0; k < 8; k++) {
    vec3 o = vec3(float(k & 1), float((k >> 1) & 1), float(k >> 2)), h = lh(i + o), d = f - o - 0.5 - (h - 0.5) * 0.7;
    float l = dot(d, d); if (l < best) { best = l; r = vec4(d, h.x); }
  }
  return r;
}
`;
const BODY = `if (vLeaf > 0.05) { /* (aLeaf is the strength: 1 full, less on soft crowns) */
  float px = length(fwidth(vLeafP));
  vec3 bend = vec3(0.0); float tone = 1.0;
  for (int s = 0; s < 2; s++) {
    float size = s == 0 ? 0.17 : 0.075, fade = smoothstep(1.4, 3.2, size / max(px, 1e-5));
    if (fade <= 0.0) continue;
    vec4 c = leafCell(vLeafP / size + float(s) * 7.3);
    float gap = smoothstep(0.28, 0.75, length(c.xyz));
    tone *= 1.0 + ((c.w - 0.5) * 0.34 + c.y * 0.3 - gap * 0.3 + 0.07) * fade * (s == 0 ? 1.0 : 0.75);
    bend += c.xyz * fade * (s == 0 ? 0.8 : 0.5);
  }
  tone = mix(1.0, tone, min(vLeaf, 1.0)); bend *= min(vLeaf, 1.0);
  diffuseColor.rgb *= tone * mix(vec3(0.97, 0.98, 1.04), vec3(1.05, 1.03, 0.9), clamp(tone - 0.5, 0.0, 1.0));
  normal = normalize(normal + mat3(viewMatrix) * bend * 0.7);
}`;

export function withLeaves<M extends Material>(m: M): M {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + 'leaves';
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aLeaf;\nvarying vec3 vLeafP;\nvarying float vLeaf;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf = aLeaf;\nvLeafP = position;\n#ifdef USE_INSTANCING\nvLeafP += instanceMatrix[3].xyz * 0.37;\n#endif\n#ifdef USE_BATCHING\nvLeafP += batchingMatrix[3].xyz * 0.37;\n#endif');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${BODY}`);
  };
  return m;
}
