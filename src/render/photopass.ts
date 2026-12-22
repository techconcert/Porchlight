import {
  DepthTexture, FloatType, HalfFloatType, NearestFilter, PerspectiveCamera, ShaderMaterial, Vector2, WebGLRenderTarget, WebGLRenderer, type Scene,
} from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import type { gradeParams } from '../ui/photo-logic';

/** Photo mode only: tilt-shift depth of field and colour grade (docs/engine-notes.md). Built on first entry; normal play never touches it. */
export interface PassParams {
  /** View-space distance that is sharp. */
  focus: number;
  /** Blur radius at full circle of confusion, as a fraction of the image height. */
  radius: number;
  grade: ReturnType<typeof gradeParams>;
}

const TAPS = 32;
const vert = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** Distance along the view axis from the depth buffer. */
const depthLib = `
#include <packing>
uniform sampler2D tDepth; uniform float uNear, uFar;
float viewDist(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uNear, uFar); }`;

const frag = `
varying vec2 vUv;
uniform sampler2D tColor; uniform float uFocus, uRadius, uAspect, uSat, uCon, uLift, uVig, uMids; uniform vec3 uTint, uShadow;
${depthLib}
// Circle of confusion 0..1: sharp within 12% of the focus distance, full at 100% away (near or far).
float coc(float d) { float t = clamp((abs(d - uFocus) / uFocus - 0.12) / 0.88, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
void main() {
  float c0 = coc(viewDist(vUv));
  vec3 col = texture2D(tColor, vUv).rgb;
  if (c0 > 0.01) {
    vec2 r = vec2(uRadius / uAspect, uRadius) * c0;
    vec3 acc = col * 0.2; float ws = 0.2;
    float spin = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); // per-pixel turn: sparse taps become fine grain, not streaks
    for (int i = 0; i < ${TAPS}; i++) {
      float f = (float(i) + 0.5) / ${TAPS}.0, a = float(i) * 2.39996323 + spin;
      vec2 uv = vUv + vec2(cos(a), sin(a)) * sqrt(f) * r;
      float w = 0.15 + coc(viewDist(uv)); // sharp taps count less, so in-focus edges do not bleed into the blur
      acc += texture2D(tColor, uv).rgb * w; ws += w;
    }
    col = acc / ws;
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  vec3 g = pow(max(gl_FragColor.rgb, 0.0), vec3(1.0 / 2.2));
  float lum = dot(g, vec3(0.299, 0.587, 0.114));
  g = pow(g, vec3(1.0 / uMids));
  lum = dot(g, vec3(0.299, 0.587, 0.114));
  g = mix(vec3(lum), g, uSat);
  g = (g - 0.5) * uCon + 0.5;
  g = g * uTint + uShadow * uLift * (1.0 - lum);
  g *= 1.0 - uVig * smoothstep(0.3, 0.95, length((vUv - 0.5) * vec2(uAspect, 1.0)) / length(vec2(uAspect, 1.0)) * 1.9);
  gl_FragColor.rgb = pow(clamp(g, 0.0, 1.0), vec3(2.2));
  #include <colorspace_fragment>
}`;

const probeFrag = `
uniform vec2 uAt;
${depthLib}
void main() { gl_FragColor = vec4(viewDist(uAt), 0.0, 0.0, 1.0); }`;

export class PhotoPass {
  private rt: WebGLRenderTarget | null = null;
  private samples = -1;
  private readonly quad: FullScreenQuad;
  private readonly probe: FullScreenQuad;
  private readonly probeRt = new WebGLRenderTarget(1, 1, { type: FloatType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
  private readonly buf = new Float32Array(4);
  private readonly size = new Vector2();

  constructor(private readonly renderer: WebGLRenderer) {
    const u = { tColor: { value: null }, tDepth: { value: null }, uNear: { value: 0.1 }, uFar: { value: 1000 }, uFocus: { value: 50 }, uRadius: { value: 0.01 }, uAspect: { value: 1 }, uSat: { value: 1 }, uCon: { value: 1 }, uLift: { value: 0 }, uVig: { value: 0 }, uMids: { value: 1 }, uTint: { value: [1, 1, 1] }, uShadow: { value: [0, 0, 0] } };
    this.quad = new FullScreenQuad(new ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, depthTest: false, depthWrite: false }));
    this.probe = new FullScreenQuad(new ShaderMaterial({ uniforms: { tDepth: u.tDepth, uNear: u.uNear, uFar: u.uFar, uAt: { value: new Vector2() } }, vertexShader: vert, fragmentShader: probeFrag, depthTest: false, depthWrite: false }));
  }

  /** Render the scene to the offscreen target and the graded, blurred result to the canvas. `samples`: MSAA samples of the offscreen target (0 for the 2x save). */
  render(scene: Scene, camera: PerspectiveCamera, p: PassParams, samples = 4): void {
    const r = this.renderer, size = r.getDrawingBufferSize(this.size);
    if (!this.rt || this.samples !== samples) { this.rt?.dispose(); this.rt = new WebGLRenderTarget(size.x, size.y, { type: HalfFloatType, samples, depthTexture: new DepthTexture(size.x, size.y) }); this.samples = samples; }
    if (this.rt.width !== size.x || this.rt.height !== size.y) this.rt.setSize(size.x, size.y);
    r.setRenderTarget(this.rt);
    r.render(scene, camera);
    r.setRenderTarget(null);
    const m = this.quad.material as ShaderMaterial, u = m.uniforms;
    u.tColor!.value = this.rt.texture;
    u.tDepth!.value = this.rt.depthTexture;
    u.uNear!.value = camera.near; u.uFar!.value = camera.far;
    u.uFocus!.value = p.focus; u.uRadius!.value = p.radius; u.uAspect!.value = size.x / size.y;
    const g = p.grade;
    u.uSat!.value = g.sat; u.uCon!.value = g.contrast; u.uLift!.value = g.lift; u.uVig!.value = g.vignette; u.uMids!.value = g.mids; u.uTint!.value = g.tint; u.uShadow!.value = g.shadow;
    this.quad.render(r);
  }

  /** View distance at a point of the last rendered image (uv 0..1, y up), or -1 before the first render. */
  distanceAt(u: number, v: number): number {
    if (!this.rt) return -1;
    const r = this.renderer, pm = this.probe.material as ShaderMaterial;
    pm.uniforms.uAt!.value.set(u, v);
    r.setRenderTarget(this.probeRt);
    this.probe.render(r);
    r.readRenderTargetPixels(this.probeRt, 0, 0, 1, 1, this.buf);
    r.setRenderTarget(null);
    return this.buf[0]!;
  }

  /** Free the offscreen picture (full screen, multisampled: the large part); the next `render` makes it again. */
  release(): void { this.rt?.dispose(); this.rt = null; }

  dispose(): void { this.release(); this.probeRt.dispose(); this.quad.dispose(); this.probe.dispose(); }
}
