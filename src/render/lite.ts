/**
 * Cheaper shading for phones (#233): 1 takes the short paths in the sky occlusion (render/skyocc.ts) and the surface shader (render/surface.ts).
 * One uniform shared by every program, so switching never recompiles. 0 is the desktop look.
 */
export const lite = { value: 0 };
/** Bind it to a shader being patched, declaring it once, whichever patch comes first. */
export function withLite(sh: { uniforms: Record<string, unknown>; fragmentShader: string }): void {
  sh.uniforms.uLite = lite;
  if (!sh.fragmentShader.includes('uniform float uLite;')) sh.fragmentShader = `uniform float uLite;\n${sh.fragmentShader}`;
}
