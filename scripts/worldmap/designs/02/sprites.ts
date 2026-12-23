// Renders one model (or a small group) from the game as a cut-out sprite: orthographic, seen from 25 degrees above, one soft light, warm-brown outline.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { setTheme, type Theme } from '../../../../src/theme';
import { Builder } from '../../../../src/theme/geo';

export const SS = 2; // canvas pixels per picture pixel
const ELEV = (11 * Math.PI) / 180;
const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const sun = new THREE.DirectionalLight(0xfff0d4, 2.2);
sun.position.set(-5, 6, 4);
scene.add(sun, new THREE.HemisphereLight(0xeef6ff, 0xc8a888, 1.75));
const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const normalMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const compose = new THREE.ShaderMaterial({
  uniforms: { tC: { value: null }, tN: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, line: { value: 0 }, inner: { value: 1 } },
  vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform sampler2D tC, tN, tD; uniform vec2 px; uniform float line, inner; varying vec2 u;
    vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(max(c,0.0),vec3(1.0/2.4))-0.055, step(0.0031308,c)); }
    void main(){
      // 3x3 box filter of a double-size render
      vec4 s = vec4(0.0); for(int i=0;i<2;i++) for(int j=0;j<2;j++){ vec4 c = texture2D(tC, u + (vec2(i,j)-0.5)*px*0.5); s += vec4(c.rgb*c.a, c.a); }
      float a = s.a/4.0; vec3 c = s.a > 0.0 ? s.rgb/s.a : vec3(0.0);
      c = srgb(c);
      float l = dot(c, vec3(0.3,0.55,0.15));
      float q = (floor(l*6.0) + smoothstep(0.25,0.75,fract(l*6.0)))/6.0;
      c *= mix(1.0, (q+0.02)/(l+0.02), 0.45);
      c = mix(vec3(dot(c, vec3(0.3,0.55,0.15))), c, 1.12);
      c = c*0.95 + vec3(0.045,0.035,0.02);
      float d0 = texture2D(tD,u).r; vec3 n0 = texture2D(tN,u).rgb;
      float edge = 0.0, ring = 0.0;
      for(int i=0;i<8;i++){ float an = float(i)*0.785398; vec2 o = vec2(cos(an), sin(an))*px;
        ring = max(ring, texture2D(tC, u+o*line).a); ring = max(ring, texture2D(tC, u+o*line*0.6).a);
        if(i<4){ float d1 = texture2D(tD,u+o*1.3).r, d2 = texture2D(tD,u-o*1.3).r;
          edge = max(edge, smoothstep(0.0012, 0.004, abs(d1+d2-2.0*d0)));
          edge = max(edge, 0.55*smoothstep(0.55, 1.0, length(texture2D(tN,u+o).rgb - n0))); } }
      vec3 ink = vec3(0.30,0.17,0.11);
      c = mix(c, c*vec3(0.5,0.38,0.32), edge*inner*step(0.5,a));
      float oa = line > 0.0 ? ring*(1.0-a)*0.92 : 0.0;
      float A = a + oa;
      gl_FragColor = vec4(A > 0.0 ? (c*a + ink*oa)/A : ink, A);
    }`,
  depthTest: false, depthWrite: false,
});
const quad = new THREE.Scene();
quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compose));

export interface Sprite { c: HTMLCanvasElement; ax: number; ay: number; w: number; h: number }
export interface Opts { w?: number; h?: number; ppu?: number; yaw?: number; line?: number; inner?: number; elev?: number; squash?: number }

/** `w` or `h`: the wanted size in picture pixels (else `ppu`, pixels per world unit). Anchor: where the model's origin lands. */
export function sprite(obj: THREE.BufferGeometry | THREE.Object3D, o: Opts): Sprite {
  const root = new THREE.Group(), m = obj instanceof THREE.BufferGeometry ? new THREE.Mesh(obj, mat) : obj;
  root.add(m); root.rotation.y = o.yaw ?? 0; root.scale.y = o.squash ?? 1; scene.add(root);
  root.updateMatrixWorld(true);
  const e = o.elev !== undefined ? o.elev : ELEV;
  camera.position.set(0, Math.sin(e) * 60, Math.cos(e) * 60); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
  const box = new THREE.Box2(), v = new THREE.Vector3();
  root.traverse((n) => {
    const g = (n as THREE.Mesh).geometry;
    if (!g) return;
    const p = g.attributes.position!;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(n.matrixWorld).applyMatrix4(camera.matrixWorldInverse); box.expandByPoint(v as unknown as THREE.Vector2); }
  });
  const bw = box.max.x - box.min.x, bh = box.max.y - box.min.y;
  const ppu = (o.w ? o.w / bw : o.h ? o.h / bh : o.ppu!) * SS, pad = 6;
  const W = Math.ceil(bw * ppu) + pad * 2, H = Math.ceil(bh * ppu) + pad * 2;
  camera.left = box.min.x - pad / ppu; camera.right = camera.left + W / ppu;
  camera.bottom = box.min.y - pad / ppu; camera.top = camera.bottom + H / ppu;
  camera.updateProjectionMatrix();
  const rtC = new THREE.WebGLRenderTarget(W * 2, H * 2, { type: THREE.HalfFloatType });
  const rtN = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  rtN.depthTexture = new THREE.DepthTexture(W, H, THREE.FloatType);
  renderer.setRenderTarget(rtC); renderer.clear(); renderer.render(scene, camera);
  scene.overrideMaterial = normalMat;
  renderer.setRenderTarget(rtN); renderer.clear(); renderer.render(scene, camera);
  scene.overrideMaterial = null;
  renderer.setRenderTarget(null); renderer.setSize(W, H, false);
  const u = compose.uniforms;
  u.tC!.value = rtC.texture; u.tN!.value = rtN.texture; u.tD!.value = rtN.depthTexture; u.px!.value.set(1 / W, 1 / H);
  u.line!.value = 0; // gouache: no outlines u.inner!.value = (o.inner ?? 1) * 0.6;
  renderer.clear(); renderer.render(quad, quadCam);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  c.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
  const origin = new THREE.Vector3(0, 0, 0).applyMatrix4(camera.matrixWorldInverse);
  scene.remove(root); rtC.dispose(); rtN.depthTexture.dispose(); rtN.dispose();
  return { c, ax: (origin.x - camera.left) * ppu / SS, ay: (camera.top - origin.y) * ppu / SS, w: W / SS, h: H / SS };
}

/** Run a theme builder under its own theme and return its geometry. */
export function build(theme: Theme, fn: (b: Builder, g: Builder) => void): THREE.BufferGeometry {
  setTheme(theme);
  const b = new Builder(), glow = new Builder();
  fn(b, glow);
  return b.geometry();
}

export interface House { g: THREE.BufferGeometry; w: number }
/** The buildings lifted out of the running game, recentred on their footprint, base at y = 0. */
export async function load(id: string): Promise<House[]> {
  const bin = atob(await (window as unknown as { readBin(id: string): Promise<string> }).readBin(id));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const f = new Float32Array(bytes.buffer);
  let o = 1 + f[0]!;
  return Array.from({ length: f[0]! }, (_, i) => i).filter((i) => f[1 + i]! > 0).map((i) => {
    const d = f.subarray(o, (o += f[1 + i]!)), pos = new Float32Array(d.length / 2), color = new Float32Array(d.length / 2);
    for (let k = 0; k < d.length / 6; k++) { pos.set(d.subarray(k * 6, k * 6 + 3), k * 3); color.set(d.subarray(k * 6 + 3, k * 6 + 6), k * 3); }
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    g = toCreasedNormals(g, 0.8);
    g.computeBoundingBox();
    const bb = g.boundingBox!, mid = bb.getCenter(new THREE.Vector3());
    g.translate(-mid.x, -bb.min.y, -mid.z);
    return { g, w: Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) };
  });
}
/** A recoloured copy (ny: how far the face looks up; t: height as a share of the model's). */
export function paint(src: THREE.BufferGeometry, fn: (c: THREE.Color, ny: number, t: number) => void): THREE.BufferGeometry {
  const g = src.clone(), n = g.attributes.normal as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute, k = g.attributes.color as THREE.BufferAttribute, c = new THREE.Color();
  g.computeBoundingBox();
  for (let i = 0; i < p.count; i++) { c.fromBufferAttribute(k, i); fn(c, n.getY(i), p.getY(i) / g.boundingBox!.max.y); k.setXYZ(i, c.r, c.g, c.b); }
  return g;
}
