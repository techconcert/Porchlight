import { Matrix4, type Material } from 'three';

/**
 * Rigid parts posed on the GPU (#233): every vertex carries `part`, and `pose[part]` places it (rotation, translation, uniform scale), so a moving
 * fleet or a pod costs a few matrices a frame instead of rewriting its vertices. A zero matrix hides a part. Keeps the patches the material already has.
 * The array is fixed in size (no recompile on a new map); `n` matrices take 4n vertex uniform vectors.
 */
export function rigidParts<M extends Material>(m: M, n: number): Matrix4[] {
  const pose = Array.from({ length: n }, () => new Matrix4()), before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}rigid${n}`;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.uniforms.uPart = { value: pose };
    s.vertexShader = `attribute float part;\nuniform mat4 uPart[${n}];\n` + s.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = mat3(uPart[int(part)]) * objectNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = (uPart[int(part)] * vec4(transformed, 1.0)).xyz;');
  };
  return pose;
}
