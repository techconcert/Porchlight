// The shared motion of animals and vehicles (R14, #207): one vertex shader patch for every instanced mesh built with the rig of theme/creatures.ts (`aRig`). Per instance: `aPhase` the distance travelled times 14 (0 while
// standing), `aPose` = (rest: lies down, graze: head to the ground, young: bigger head, stopped: stands still whatever the distance). Feet do not slide: a leg in stance swings back at the speed the body moves forward, whatever the instance's size.
import { InstancedBufferAttribute, type BufferGeometry, type MeshLambertMaterial } from 'three';
import { RIG } from '../theme/creatures';

/** Seconds, shared by every rigged material. */
export const rigTime = { value: 0 };
export const tickRig = (): void => { rigTime.value = (performance.now() / 1000) % 1000; };

const HEAD = `attribute vec4 aRig;
uniform float uRigTime;
vec3 posed;
void turn2(inout float a, inout float b, float ang) { float c = cos(ang), s = sin(ang), x = a; a = x * c - b * s; b = x * s + b * c; }`;

const POSE = `posed = position;
{
  float part = floor(aRig.x + 0.5), still = aPhase == 0.0 || aPose.w > 0.5 ? 1.0 : 0.0, sc = length(instanceMatrix[0].xyz);
  float off = instanceMatrix[3].x * 7.0 + instanceMatrix[3].z * 13.0, rest = aPose.x, graze = aPose.y, young = aPose.z;
  if (part == ${RIG.WHEEL}.0) {
    float ang = aPhase / (14.0 * max(0.005, aRig.z) * max(0.01, sc));
    vec2 q = vec2(posed.y - aRig.w, posed.z - aRig.y);
    turn2(q.x, q.y, ang); turn2(objectNormal.y, objectNormal.z, ang);
    posed.y = aRig.w + q.x; posed.z = aRig.y + q.y;
  } else if (part == ${RIG.PROP}.0) {
    float ang = aPose.w > 1.5 ? 0.0 : uRigTime * 11.0 + off;
    if (aRig.z < 0.5) { vec2 q = vec2(posed.x - aRig.y, posed.y - aRig.w); turn2(q.x, q.y, ang); turn2(objectNormal.x, objectNormal.y, ang); posed.xy = vec2(aRig.y, aRig.w) + q; }
    else { vec2 q = vec2(posed.x - aRig.w, posed.z - aRig.y); turn2(q.x, q.y, ang); turn2(objectNormal.x, objectNormal.z, ang); posed.xz = vec2(aRig.w, aRig.y) + q; }
  } else if (part == ${RIG.RIDER}.0) {
    if (aPose.w > 1.5) posed = vec3(0.0);
  } else if (part == ${RIG.LEG}.0) {
    float H = max(0.01, aRig.w);
    float m = max(1.0, 0.1122 / (14.0 * H * max(0.01, sc) * 0.62)), A = 0.1122 / (14.0 * m * H * max(0.01, sc));
    float ph = aPhase * m + aRig.y, u = fract(ph / 6.28318), walk = 1.0 - still;
    // stance (first half): the foot goes back at the body's speed; swing: forward again, lifted
    float tri = u < 0.5 ? 1.0 - 4.0 * u : -1.0 + 4.0 * (u - 0.5);
    float lift = u < 0.5 ? 0.0 : sin((u - 0.5) * 6.28318);
    float down = max(0.0, H - posed.y);
    posed.z += walk * tri * sin(A) * down;
    posed.y += walk * lift * H * 0.3 * clamp(down / H, 0.0, 1.0);
    // lying down (the renderer lowers the whole animal by 0.72 hips): the legs fold under, the feet pushed forward
    posed.z += rest * down * 0.55;
    posed.y = mix(posed.y, max(posed.y, H * 0.72 + 0.006), rest);
  } else {
    if (part == ${RIG.HEAD}.0) {
      float w = aRig.z;
      float look = still * (1.0 - graze) * sin(uRigTime * 0.5 + off) * sin(uRigTime * 0.27 + off * 1.7) * 0.9;
      float nod = graze * (0.75 + 0.1 * still * sin(uRigTime * 5.0 + off)) + rest * 0.18 + (1.0 - still) * 0.04 * sin(aPhase * 2.0);
      vec3 q = posed - vec3(0.0, aRig.w, aRig.y);
      q *= 1.0 + 0.3 * young * step(0.99, w);
      turn2(q.y, q.z, nod * w); turn2(objectNormal.y, objectNormal.z, nod * w);
      turn2(q.x, q.z, -look * w); turn2(objectNormal.x, objectNormal.z, -look * w);
      posed = q + vec3(0.0, aRig.w, aRig.y);
      posed.y += still * 0.0025 * sin(uRigTime * 2.1 + off) * (1.0 - w); // breathing
    } else if (part == ${RIG.TAIL}.0) {
      float w = aRig.z, sway = (still > 0.5 ? sin(uRigTime * 1.7 + off) * 0.28 : sin(aPhase * 0.8) * 0.2) * w;
      vec3 q = posed - vec3(0.0, aRig.w, aRig.y);
      turn2(q.x, q.z, sway); turn2(objectNormal.x, objectNormal.z, sway);
      posed = q + vec3(0.0, aRig.w, aRig.y);
    } else if (part == ${RIG.WING}.0) {
      // (a side under 0.5 is a slow, soft flap that grows towards the tip: the Kelp manta glider)
      float ang = abs(aRig.y) < 0.5 ? aRig.y * sin(uRigTime * 2.4 + off) * min(1.0, abs(posed.x - aRig.z) * 8.0) : aRig.y * (sin(uRigTime * 17.0 + off) * 0.75 + 0.15);
      vec2 q = vec2(posed.x - aRig.z, posed.y - aRig.w);
      turn2(q.x, q.y, ang); turn2(objectNormal.x, objectNormal.y, ang);
      posed.x = aRig.z + q.x; posed.y = aRig.w + q.y;
    }
  }
}`;

/**
 * Patch a Lambert material (keeping whatever `onBeforeCompile` it already has) so that its meshes move. Instanced meshes read `aPhase` and `aPose` as attributes; a batched mesh (`batched`) has neither,
 * its own patch declares them as locals of `main` (with `instanceMatrix`).
 */
export function withRig(m: MeshLambertMaterial, batched = false): MeshLambertMaterial {
  const before = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    before(sh, r);
    sh.uniforms.uRigTime = rigTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${batched ? '' : 'attribute float aPhase;\nattribute vec4 aPose;\n'}${HEAD}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${POSE}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(posed);');
  };
  m.customProgramCacheKey = () => key() + (batched ? 'rigb' : 'rig');
  return m;
}

/** How far the renderer lowers an animal that lies down: from the hip height its legs were built with, in the geometry's units. */
export function lieDrop(g: BufferGeometry): number {
  const rig = g.getAttribute('aRig');
  let hip = 0;
  if (rig) for (let i = 0; i < rig.count; i++) if (rig.getX(i) === RIG.LEG) hip = Math.max(hip, rig.getW(i));
  return hip * 0.72;
}

/** Give a geometry the per-instance attributes of the rig, for up to `cap` instances (and a still rig to parts built without one). */
export function rigAttributes(g: BufferGeometry, cap: number): BufferGeometry {
  const dyn = (size: number) => { const a = new InstancedBufferAttribute(new Float32Array(cap * size), size); a.setUsage(35048); return a; };
  g.setAttribute('aPhase', dyn(1));
  g.setAttribute('aPose', dyn(4));
  return g;
}
