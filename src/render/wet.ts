import { Color, type Material } from 'three';

/**
 * Wet streets (R7 #85): while it rains the ground darkens a little, and the asphalt takes puddles that mirror the sky, ripple, and catch the lamp light. Only the shader; `wet` 0 leaves every pixel as it was.
 */
export const wet = { uRain: { value: 0 }, uRainSky: { value: new Color() }, uRainTime: { value: 0 } };

/** Add the wet look to a lit material, keeping its patches (call after them). `town`: the town material, whose asphalt is marked by its `lit` value. */
export function withWet<M extends Material>(m: M, town = false): M {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + (town ? 'wett' : 'wet');
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    Object.assign(sh.uniforms, wet);
    const up = 'clamp(dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)), 0.0, 1.0)';
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uRain, uRainTime;\nuniform vec3 uRainSky;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ndiffuseColor.rgb *= 1.0 - uRain * ${up} * ${town ? '(vLit > 65.0 && vLit < 75.0 ? 0.32 : 0.16)' : '0.14'};`);
    if (town) sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', `if (uRain > 0.001 && vLit > 65.0 && vLit < 75.0) {
  vec2 q = vWp.xz;
  float n = sin(q.x * 2.3 + 1.7 * sin(q.y * 1.4)) * sin(q.y * 2.0 + 1.3 * sin(q.x * 1.1)) + 0.45 * sin(q.x * 5.1 - q.y * 4.3);
  float puddle = smoothstep(0.15, 0.55, n) * uRain;
  vec2 g = q * 5.0, id = floor(g), f = fract(g) - 0.5;
  float h = fract(sin(dot(id, vec2(12.9, 78.2))) * 43758.5), age = fract(uRainTime * 1.3 + h);
  float ring = smoothstep(0.06, 0.0, abs(length(f) - age * 0.45)) * (1.0 - age) * step(0.45, h);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uRainSky, puddle * 0.45 + 0.06 * uRain) + uRainSky * ring * puddle * 0.45;
  gl_FragColor.rgb += uPoolColor * poolAt(vWp) * puddle * 0.3;
}
#include <tonemapping_fragment>`);
  };
  return m;
}
