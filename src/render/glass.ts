// Clear acrylic (domes.ts, shells.ts).
export const GLASS_VERT = `attribute float aRib; varying float vRib; varying vec3 vW; varying vec3 vNW; varying vec3 vN; varying vec3 vV;
#include <fog_pars_vertex>
void main() { vRib = aRib; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vNW = normal; vW = position; vV = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
/** Clear acrylic: almost invisible face on, a bright fresnel edge, a sharp and a broad glint, thin ribs on a world lattice (width kept constant on the curved skin), a warm glow from inside at night. */
export const GLASS_FRAG = `uniform vec3 uColor; uniform vec3 uSteel; uniform float uLight; uniform float uNight; varying vec3 vW; varying vec3 vNW; varying vec3 vN; varying vec3 vV; varying float vRib;
#include <fog_pars_fragment>
void main() {
  vec3 v = normalize(vV), n = normalize(vN);
  float f = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);
  vec3 L = normalize(vec3(-0.35, 0.8, 0.5)); float rd = max(dot(reflect(-L, n), v), 0.0), spec = pow(rd, 70.0) * 0.8 + pow(rd, 12.0) * 0.1;
  vec3 c = mix(uColor, vec3(1.0), min(1.0, f * 1.2)) * (0.35 + 0.65 * uLight);
  c = mix(c, vec3(1.0, 0.74, 0.4), uNight * 0.35);
  float a = 0.08 + 0.5 * f + uNight * 0.03;
  c = mix(c, vec3(1.0), min(1.0, spec) * uLight); a = min(0.9, a + spec * uLight);
  vec3 nw = normalize(vNW); vec2 q = abs(fract(vW.xz / 0.72 + 0.5) - 0.5) * 0.72;
  vec2 fw = fwidth(vW.xz) + 1e-5; vec2 w = 0.0065 * max(vec2(0.25), sqrt(max(vec2(0.0), 1.0 - nw.xz * nw.xz)));
  vec2 r = 1.0 - smoothstep(w - 0.6 * fw, w + 1.4 * fw, q); float rib = max(r.x, r.y) * vRib;
  c = mix(c, uSteel * (0.45 + 0.55 * uLight), rib); a = mix(a, 0.55, rib);
  gl_FragColor = vec4(c, a);
#include <fog_fragment>
}`;
