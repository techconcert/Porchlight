import { AdditiveBlending, Color, DoubleSide, FrontSide, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, Vector3, type Material, type Object3D } from 'three';

/**
 * Underwater look (R13, Kelp Hollow `sky.kind: 'waterSurface'`): the shared clock and strengths of the effects, the caustic term, the tree sway, and the water-surface sky (a rippling bright surface seen from below
 * with the sun as a soft bright patch). Every effect is opt-in: a theme without the `waterSurface` sky never calls `withCaustics`, `withSway` or `createWaterSky`, so the Bay's shaders and meshes are untouched.
 */
export const uw = { uCaT: { value: 0 }, uCaK: { value: 0 }, uNight: { value: 0 }, uStorm: { value: 0 } };

const CAUSTIC = `float caustic(vec2 p, float t) {
  float a = sin(p.x * 3.1 + sin(p.y * 2.3 + t * 0.8) * 1.6 + t * 0.6), b = sin(p.y * 2.7 + sin(p.x * 3.7 - t * 0.7) * 1.4 - t * 0.5);
  float v = 1.0 - abs(a * b + 0.45 * sin((p.x + p.y) * 4.1 + t));
  return pow(clamp(v, 0.0, 1.0), 5.0);
}`;

/** Add rippling caustics to a lit material (call after its patches): light on up-facing surfaces by day, fading with depth below the surface and with the night. */
export function withCaustics<M extends Material>(m: M): M {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + 'caustic';
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    Object.assign(sh.uniforms, { uCaT: uw.uCaT, uCaK: uw.uCaK });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCaW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvCaW = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;\n#else\nvCaW = (modelMatrix * vec4(position, 1.0)).xyz;\n#endif');
    const up = 'clamp(dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)), 0.0, 1.0)';
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vCaW;\nuniform float uCaT, uCaK;\n${CAUSTIC}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ndiffuseColor.rgb *= 1.0 + uCaK * ${up} * (0.55 * caustic(vCaW.xz * 0.9, uCaT) + 0.3 * caustic(vCaW.xz * 1.7 + 4.0, uCaT * 1.3)) * (1.0 - smoothstep(0.2, 3.0, vCaW.y));\ndiffuseColor.rgb *= 1.0 + uCaK * ${up} * 0.22 * (0.15 + pow(0.5 + 0.5 * sin(dot(vCaW.xz, vec2(0.24, 0.15)) + uCaT * 0.12 + 1.6 * sin(vCaW.x * 0.06 + vCaW.z * 0.04)), 3.0)); // soft light shafts: broad slow bands from above`);
  };
  return m;
}

/** Sway of kelp and fans: instances lean with a slow wave along the height above their base (the local y), phase from the instance position. */
export function withSway<M extends Material>(m: M): M {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + 'sway';
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    sh.uniforms.uCaT = uw.uCaT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uCaT;').replace('#include <begin_vertex>', `#include <begin_vertex>
#if defined(USE_INSTANCING) || defined(USE_BATCHING)
#ifdef USE_INSTANCING
vec3 swayAt = instanceMatrix[3].xyz;
#else
vec3 swayAt = batchingMatrix[3].xyz;
#endif
{ float ph = swayAt.x * 1.3 + swayAt.z * 0.9, h = max(position.y, 0.0), k = h * h * 0.22;
  transformed.x += sin(uCaT * 0.9 + ph + h * 2.2) * k; transformed.z += cos(uCaT * 0.7 + ph * 1.3 + h * 1.8) * k * 0.7; }
#endif`);
  };
  return m;
}

const SURF_V = `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SURF_F = `uniform float uT, uStorm, uNight, uSun; uniform vec3 uHor, uTop, uCam; varying vec3 vW;
${CAUSTIC}
void main() {
  vec3 d = vW - uCam; float dist = length(d.xz), el = d.y / max(length(d), 1e-3);
  vec2 p = vW.xz * 0.05;
  float r = caustic(p, uT * (0.6 + uStorm)) * 0.7 + caustic(p * 2.3 + 5.0, uT * 0.9) * 0.4;
  float rough = 0.5 + 0.5 * sin(p.x * 11.0 + uT * 1.3 + sin(p.y * 7.0 - uT)) * sin(p.y * 9.0 - uT * 1.1);
  vec3 bright = mix(vec3(0.62, 0.95, 0.92), vec3(0.8, 1.0, 0.95), r) * (0.7 + 0.3 * rough);
  bright = mix(bright, vec3(0.28, 0.42, 0.44) * (0.7 + 0.3 * rough), uStorm * 0.7);
  vec3 base = mix(uTop, bright, uSun);
  float f = smoothstep(0.02, 0.45, el);          // near the horizon the surface melts into the water colour
  vec3 col = mix(uHor, base, f * 0.9);
  col = mix(col, uTop * (0.5 + 0.5 * r), uNight);
  gl_FragColor = vec4(col, 1.0);
}`;
const GLOW_V = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const GLOW_F = `uniform vec3 uCol; uniform float uI; varying vec2 vUv;
void main() { float d = length(vUv - 0.5) * 2.0; float halo = pow(max(0.0, 1.0 - d), 2.0) * 0.55 + pow(max(0.0, 1.0 - d), 6.0) * 0.7; gl_FragColor = vec4(uCol * halo * uI, 1.0); }`;

export interface WaterSky { object: Object3D; update(hour: number, sunI: number, horizon: Color, top: Color, camera: Vector3): void }
const sstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * The water surface seen from below (R13 #138): one big plane above the whole town, facing down (culled from above, so an overview camera sees straight through it), with a ripple shader (bright caustic-like crests
 * on a teal field, melting into the horizon colour near the horizon, dark at night, dull and rough in a storm surge), and the sun as a soft bright patch glowing through it. Two draw calls.
 */
export function createWaterSky(R: number, height: number): WaterSky {
  const group = new Mesh();
  const mat = new ShaderMaterial({ uniforms: { uT: uw.uCaT, uStorm: uw.uStorm, uNight: uw.uNight, uSun: { value: 1 }, uHor: { value: new Color() }, uTop: { value: new Color() }, uCam: { value: new Vector3() } }, vertexShader: SURF_V, fragmentShader: SURF_F, side: FrontSide, depthWrite: false, fog: false });
  const plane = new Mesh(new PlaneGeometry(R * 1.2, R * 1.2, 1, 1), mat);
  plane.rotation.x = Math.PI / 2; // faces down
  plane.frustumCulled = false; plane.renderOrder = -0.5;
  group.add(plane);
  const glowMat = new ShaderMaterial({ uniforms: { uCol: { value: new Color(0.85, 1, 0.9) }, uI: { value: 1 } }, vertexShader: GLOW_V, fragmentShader: GLOW_F, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false, side: DoubleSide });
  const glow = new Mesh(new PlaneGeometry(R * 0.7, R * 0.7), glowMat);
  glow.frustumCulled = false; glow.renderOrder = -0.4;
  group.add(glow);
  void MeshBasicMaterial;
  group.visible = false;
  return {
    object: group,
    update(hour, sunI, horizon, top, camera) {
      const h = ((hour % 24) + 24) % 24, day = sstep(0.6, 1.8, sunI);
      group.visible = true;
      plane.position.set(0, height, 0); // (the group follows the camera in x and z only: the surface stays where it is)
      mat.uniforms.uHor!.value.copy(horizon); mat.uniforms.uTop!.value.copy(top); mat.uniforms.uCam!.value.copy(camera);
      mat.uniforms.uSun!.value = day;
      const ang = ((h - 6) / 12) * Math.PI, sy = Math.sin(ang), x = Math.cos(ang), el = Math.max(Math.abs(sy), 0.18) * 0.78 + 0.2, n = Math.hypot(x, el, 0.4);
      glow.visible = h > 5.2 && h < 18.8;
      glow.position.set((x / n) * R * 0.9, (el / n) * R * 0.9, (0.4 / n) * R * 0.9);
      glow.lookAt(0, 0, 0);
      glowMat.uniforms.uI!.value = (0.35 + 0.6 * Math.max(0, sy)) * (1 - uw.uStorm.value * 0.8);
    },
  };
}
