import {
  CircleGeometry, Color, DataTexture, DoubleSide, Float32BufferAttribute, BufferGeometry, IcosahedronGeometry, LinearFilter, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, RGBAFormat, ShaderMaterial, UniformsLib, UniformsUtils, UnsignedByteType, Vector3, type Object3D, Group,
} from 'three';
import { meadowColor } from '../../src/render/meadow';
import { depthOf, fbm, groundY, SEA_Y, SIZE, sstep, type Shore } from './shape';

const TEX = 512;

/** Per-pixel depth map of the near sea (R8: -1..6 units), sampled by the water shader. */
export function depthTexture(shore: Shore): DataTexture {
  const data = new Uint8Array(TEX * TEX * 4);
  for (let iz = 0; iz < TEX; iz++) for (let ix = 0; ix < TEX; ix++) {
    const x = ((ix + 0.5) / TEX) * 2 * SIZE - SIZE, z = ((iz + 0.5) / TEX) * 2 * SIZE - SIZE;
    const d = depthOf(shore.s(x, z));
    const b = Math.round(Math.min(1, Math.max(0, (d + 1) / 7)) * 255), o = (iz * TEX + ix) * 4;
    data[o] = data[o + 1] = data[o + 2] = b; data[o + 3] = 255;
  }
  const t = new DataTexture(data, TEX, TEX, RGBAFormat, UnsignedByteType);
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Day colours of the sea: light turquoise shallows (the buildable band), a clear mid blue, then deep blue (the natural limit). */
export const SEA_COLOURS = { shallow: 0x74e2d2, mid: 0x3fb4cf, deep: 0x1c5fae, day: 0x66bfd0 };

/**
 * The endless sea: one big disc whose colour, opacity and shoreline foam come from the depth map per pixel (seabed shows through the shallows, deep water is opaque).
 * Beyond the map everything is deep; the scene fog turns the far sea into the horizon haze, so the disc edge is never seen.
 */
export function createWater(shore: Shore) {
  const uniforms = UniformsUtils.merge([UniformsLib.fog, {
    uDepth: { value: depthTexture(shore) }, uSize: { value: SIZE }, uTime: { value: 0 },
    uFoam: { value: new Color(1, 1, 1) }, uShallow: { value: new Color(SEA_COLOURS.shallow) }, uMid: { value: new Color(SEA_COLOURS.mid) }, uDeep: { value: new Color(SEA_COLOURS.deep) },
  }]);
  const mat = new ShaderMaterial({
    uniforms, fog: true, transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 vXZ;
      #include <fog_pars_vertex>
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vXZ = w.xz;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform sampler2D uDepth; uniform float uSize, uTime; uniform vec3 uShallow, uMid, uDeep, uFoam;
      varying vec2 vXZ;
      #include <fog_pars_fragment>
      void main() {
        vec2 p = vXZ;
        float d = texture2D(uDepth, p / (2.0 * uSize) + 0.5).r * 7.0 - 1.0;
        float rip = sin(p.x * 0.7 + uTime * 0.5) * sin(p.y * 0.6 - uTime * 0.4) + 0.5 * sin(p.x * 1.9 - p.y * 1.3 + uTime * 0.8);
        d += rip * 0.05;
        vec3 c = mix(uShallow, uMid, smoothstep(0.7, 2.1, d));
        c = mix(c, uDeep, smoothstep(2.3, 5.4, d));
        float a = mix(0.45, 0.78, smoothstep(0.0, 0.9, d));
        a = mix(a, 1.0, smoothstep(1.2, 3.0, d));
        float fw = 0.12 + 0.05 * rip;
        float foam = 1.0 - smoothstep(fw * 0.35, fw, d);
        float lap = 0.55 + 0.45 * sin(uTime * 0.9 + p.x * 0.35 + p.y * 0.3);
        foam *= 0.55 + 0.45 * lap;
        c = mix(c, uFoam, foam * 0.9);
        a = max(a, foam * 0.92);
        c *= 1.0 + 0.035 * rip * smoothstep(1.0, 3.0, d);
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const g = new CircleGeometry(1000, 64);
  g.rotateX(-Math.PI / 2);
  const mesh = new Mesh(g, mat);
  mesh.position.y = SEA_Y;
  mesh.renderOrder = 2;
  const k = new Color(), day = new Color(SEA_COLOURS.day);
  return {
    mesh,
    /** Tint the sea for the time of day: `water` is the game's daylight water colour. */
    setTime(water: Color, t: number) {
      k.setRGB(water.r / day.r, water.g / day.g, water.b / day.b);
      uniforms.uShallow!.value.set(SEA_COLOURS.shallow).multiply(k);
      uniforms.uMid!.value.set(SEA_COLOURS.mid).multiply(k);
      uniforms.uDeep!.value.set(SEA_COLOURS.deep).multiply(k);
      const f = Math.min(1, ((k.r + k.g + k.b) / 3) * 1.1);
      uniforms.uFoam!.value.setRGB(f, f, f);
      for (const m of foamMaterials) m.color.setRGB(f, f, f);
      uniforms.uTime!.value = t;
    },
  };
}

/** The seabed, beach and bank around the lawn: a coarse heightfield with painted vertex colours (grass, sand, wet sand, seabed with seagrass). */
export function createTerrain(shore: Shore) {
  const STEP = 0.7, N = Math.round((2 * SIZE) / STEP) + 1;
  const pos = new Float32Array(N * N * 3), col = new Float32Array(N * N * 3);
  const sand = new Color(0xf1dcaa), wet = new Color(0xcfb888), bed = new Color(0xe9dcb2), weed = new Color(0xa3c996), deepBed = new Color(0x7ba7a4), c = new Color(), g = new Color();
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
    const x = -SIZE + ix * STEP, z = -SIZE + iz * STEP, s = shore.s(x, z), y = groundY(s), d = depthOf(s), o = (iz * N + ix) * 3;
    pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
    meadowColor(x, z, g);
    // Grass fades to sand over the bank, sand to wet sand at the waterline, wet sand to seabed and seagrass under the water.
    c.copy(sand).lerp(wet, sstep(0.6, 1.2, s));
    c.lerp(bed, sstep(1.1, 2.6, s));
    const patch = sstep(0.52, 0.72, fbm(x * 0.14 + 11, z * 0.14 - 4));
    c.lerp(weed, patch * 0.7 * sstep(2.0, 4.0, s));
    c.lerp(deepBed, sstep(2.0, 6.0, d));
    c.lerp(g, 1 - sstep(0.12, 0.85, s));
    col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b;
  }
  const idx: number[] = [];
  for (let iz = 0; iz + 1 < N; iz++) for (let ix = 0; ix + 1 < N; ix++) {
    const a = iz * N + ix, b = a + 1, d = a + N, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new MeshLambertMaterial({ vertexColors: true });
  const mesh = new Mesh(geo, mat);
  mesh.receiveShadow = true;
  return { mesh, mat };
}

/** Point at world angle phi where the land signed distance first reaches `target` (marching out from the centre). */
export function pointAt(shore: Shore, phi: number, target: number): [number, number] {
  const cx = Math.cos(phi), cz = Math.sin(phi);
  for (let r = 6; r < SIZE; r += 0.15) if (shore.s(cx * r, cz * r) >= target) return [cx * r, cz * r];
  return [cx * SIZE, cz * SIZE];
}

export const foamMaterials: MeshBasicMaterial[] = [];
const rockMat = new MeshLambertMaterial({ vertexColors: true });
/** Soft, rounded rock: a displaced low-poly sphere, flattened, warm grey with a lighter top and a darker foot. */
export function rock(seed: number, radius: number, moss = false): Mesh {
  const geo = new IcosahedronGeometry(1, 2);
  const p = geo.getAttribute('position')!, cols = new Float32Array(p.count * 3), v = new Vector3(), c = new Color();
  const lo = new Color(0x9c918c), hi = new Color(0xe3d9cb), mo = new Color(0x86a864);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = fbm(v.x * 1.3 + seed * 7.1, v.z * 1.3 + v.y * 1.1 + seed * 3.7);
    v.multiplyScalar(0.8 + 0.5 * n);
    v.y *= 0.72;
    if (v.y < -0.25) v.y = -0.25 + (v.y + 0.25) * 0.2;
    p.setXYZ(i, v.x, v.y, v.z);
    c.copy(lo).lerp(hi, sstep(-0.3, 0.6, v.y));
    if (moss) c.lerp(mo, sstep(0.45, 0.62, v.y) * 0.9);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const m = new Mesh(geo, rockMat);
  m.scale.setScalar(radius);
  m.rotation.y = seed * 2.3;
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** A soft white foam ring lying on the water around a rock or islet (radial alpha, one draw). */
export function foamRing(radius: number, width = 0.5, alpha = 0.55): Mesh {
  const seg = 28, pos: number[] = [], col: number[] = [], idx: number[] = [];
  const rings: [number, number][] = [[radius - width * 0.6, 0], [radius - width * 0.15, alpha], [radius + width * 0.4, alpha * 0.55], [radius + width * 1.3, 0]];
  rings.forEach(([r, a]) => { for (let i = 0; i < seg; i++) { const t = (i / seg) * Math.PI * 2; pos.push(Math.cos(t) * r, 0, Math.sin(t) * r); col.push(1, 1, 1, a); } });
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < seg; i++) { const a = k * seg + i, b = k * seg + (i + 1) % seg, c = a + seg, d = b + seg; idx.push(a, c, b, b, c, d); }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  const fm = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide });
  foamMaterials.push(fm);
  const m = new Mesh(g, fm);
  m.renderOrder = 3;
  m.position.y = SEA_Y + 0.012;
  return m;
}

/** Rocks along the shore, in the shallows, and one sea stack at the edge of the buildable band. */
export function createRocks(shore: Shore): Object3D {
  const group = new Group();
  const put = (phi: number, s: number, r: number, seed: number, moss = false, ring = true) => {
    const [x, z] = pointAt(shore, phi, s);
    const m = rock(seed, r, moss);
    m.position.set(x, Math.max(groundY(shore.s(x, z)), SEA_Y - 0.4) + r * 0.12, z);
    group.add(m);
    if (ring) { const f = foamRing(r * 1.1, 0.5); f.position.set(x, SEA_Y + 0.012, z); group.add(f); }
  };
  for (const [phi, s, r, seed] of [[0.82, 1.2, 0.55, 1], [0.9, 1.6, 0.8, 2], [0.97, 1.1, 0.4, 3], [0.78, 2.4, 0.35, 4], [2.4, 1.4, 0.7, 5], [2.5, 2.2, 0.45, 6], [3.2, 1.2, 0.6, 7], [5.7, 1.4, 0.75, 8], [4.1, 1.0, 0.5, 9], [0.45, 3.2, 0.4, 10]] as const) put(phi, s, r, seed);
  put(2.1, 7.4, 1.5, 11, true); // sea stack at the edge of the buildable band
  put(5.0, 6.0, 1.0, 12, true);
  put(1.25, 5.0, 0.45, 13);
  return group;
}
