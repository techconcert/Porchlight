import {
  BufferGeometry, CircleGeometry, Color, DoubleSide, DataTexture, Float32BufferAttribute, InstancedMesh, LinearFilter, Matrix4, Mesh, MeshLambertMaterial, NearestFilter, PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, UniformsLib, UniformsUtils, UnsignedByteType,
} from 'three';
import type { Grid } from '../grid/grid';
import { BUILD_DEPTH, GROUND, SEA_Y } from '../config';
import { bedAt } from '../grid/seabed';

/**
 * The sea, the beach and the seabed (docs/specs/v3-infinity-island.md 6 and 7): global pieces, three draw calls.
 *  - Shore plane: a flat plane at meadow height (y = 0) that is the grass, the beach and the edge of the land, drawn per pixel from the same smooth distance texture as the sea: grass up to the smooth land edge,
 *    a thin sand strip, then it is discarded at the waterline, so the visible edge of the land is one smooth curve however coarse any mesh is. It uses the plinth's material, so lighting, shadows and the night tint match.
 *  - Seabed: one vertex-coloured polar mesh around the island (fine rings through the shallows, coarse beyond), heights and colours from `grid.seabed` (meadow fading to sand at the shore,
 *    wet sand at the waterline, clean seabed under the water, a darker bed in the deep). It runs just under the land, so it needs no clipping.
 *  - Sea surface: one big disc at sea level, a shader that reads a per-pixel depth texture baked from the same seabed: turquoise over exactly the buildable shallows (depth up to BUILD_DEPTH),
 *    clear blue beyond, deep blue as the natural limit, the seabed showing through the shallows, a soft foam line at the waterline. Beyond the texture everything is deep; the scene fog turns the far sea
 *    into the horizon, so the disc edge is never seen.
 *  - Post rings (v3 #35): one instanced draw of small soft foam rings at the sea surface, one at every stilt or pier post that stands in the water (`setPosts`); causeway embankments get a continuous foam ribbon instead (`setFoam`), dimmed at night with the rest of the foam.
 * Quality: SEA_TEXTURE is the depth texture edge in pixels (512 desktop; 256 for mobile later).
 */
export const SEA_TEXTURE = 512;
/** Day colours of the sea (proposal, docs/design-guidelines.md "v3: sea and coast"): shallows (the buildable band), clear mid, deep limit. */
export const SEA_COLOURS = { shallow: 0x68ddd0, mid: 0x3fb4cf, deep: 0x1c5fae, day: 0x66bfd0 };
const SAND = new Color(0xf1dcaa), WET = new Color(0xcfb888), BED = new Color(0xe9dcb2);
const DEPTH_MIN = -1, DEPTH_RANGE = 7, S_MIN = -3, S_RANGE = 10;
/** Signed distance at which the beach meets the sea (the bed reaches sea level). */
const WATERLINE = (() => { let lo = 0, hi = 3; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (bedAt(m) > SEA_Y) lo = m; else hi = m; } return (lo + hi) / 2; })();

const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Seabed mesh: polar rings around the origin, x = grid x, z = -grid y. */
function seabedGeometry(grid: Grid): BufferGeometry {
  let reach = 0;
  for (let v = 0; v < grid.vertexCount; v++) reach = Math.max(reach, Math.hypot(grid.positions[v * 2]!, grid.positions[v * 2 + 1]!));
  const radii = [0, 8, 16];
  for (let r = 20; r < reach + 2; r += 1.2) radii.push(r);
  for (let r = reach + 5; r < reach + 35; r += 3) radii.push(r);
  radii.push(reach + 60, reach + 120, reach + 300);
  const SEG = 160, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new Color();
  for (let k = 0; k < radii.length; k++) {
    for (let i = 0; i < (k === 0 ? 1 : SEG); i++) {
      const a = (i / SEG) * Math.PI * 2, r = radii[k]!, x = Math.cos(a) * r, z = Math.sin(a) * r, s = grid.seabed.dist(x, -z), y = Math.min(grid.seabed.height(x, -z), SEA_Y - 0.02); // (always under the sea: the dry beach is the shore plane's, so no coarse facet of this mesh can show on the waterline)
      pos.push(x, y, z);
      // Wet sand at the waterline, clean seabed under the water.
      c.copy(WET).lerp(BED, sstep(0.3, 1.8, s));
      col.push(c.r, c.g, c.b);
    }
  }
  const at = (k: number, i: number) => (k === 0 ? 0 : 1 + (k - 1) * SEG + (i % SEG));
  for (let k = 1; k < radii.length; k++) for (let i = 0; i < SEG; i++) {
    // Wound so the faces look up (+y): x runs right and z towards the viewer, so the angle runs clockwise seen from above.
    if (k === 1) idx.push(0, at(1, i + 1), at(1, i));
    else idx.push(at(k - 1, i), at(k - 1, i + 1), at(k, i), at(k - 1, i + 1), at(k, i + 1), at(k, i));
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Depth map of the near sea (depth of the water over the bed, -1..6 world units) over the grid's bounds plus a margin, from `grid.seabed`. */
function depthTexture(grid: Grid): { tex: DataTexture; x0: number; z0: number; size: number } {
  const b = grid.seabed.bounds, M = 30, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, size = Math.max(b.x1 - b.x0, b.y1 - b.y0) + 2 * M, N = SEA_TEXTURE;
  const x0 = cx - size / 2, z0 = -cy - size / 2, data = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = x0 + ((i + 0.5) / N) * size, z = z0 + ((j + 0.5) / N) * size, d = SEA_Y - grid.seabed.height(x, -z);
    const v = Math.round(Math.min(1, Math.max(0, (d - DEPTH_MIN) / DEPTH_RANGE)) * 255), o = (j * N + i) * 4, sd = grid.seabed.dist(x, -z);
    data[o] = v; data[o + 1] = Math.round(Math.min(1, Math.max(0, (sd - S_MIN) / S_RANGE)) * 255); data[o + 2] = 0; data[o + 3] = 255; // R: depth of the water over the bed, G: signed distance to the land edge
  }
  const tex = new DataTexture(data, N, N, RGBAFormat, UnsignedByteType);
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return { tex, x0, z0, size };
}

export function createSea(scene: Scene, initial: Grid, discRadius: number, bedMat: MeshLambertMaterial) {
  const uniforms = UniformsUtils.merge([UniformsLib.fog, {
    uDepth: { value: null as DataTexture | null }, uOrigin: { value: [0, 0] }, uSize: { value: 1 }, uTime: { value: 0 }, uBuild: { value: BUILD_DEPTH }, uWaterline: { value: WATERLINE },
    uFoam: { value: new Color(1, 1, 1) }, uShallow: { value: new Color(SEA_COLOURS.shallow) }, uMid: { value: new Color(SEA_COLOURS.mid) }, uDeep: { value: new Color(SEA_COLOURS.deep) },
  }]);
  const seaMat = new ShaderMaterial({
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
      uniform sampler2D uDepth; uniform vec2 uOrigin; uniform float uSize, uTime, uBuild, uWaterline; uniform vec3 uShallow, uMid, uDeep, uFoam;
      varying vec2 vXZ;
      #include <fog_pars_fragment>
      void main() {
        vec2 p = vXZ, uv = (p - uOrigin) / uSize;
        vec4 tx = texture2D(uDepth, clamp(uv, 0.0, 1.0));
        if (tx.g * ${S_RANGE.toFixed(1)} + (${S_MIN.toFixed(1)}) < uWaterline - 0.03) discard; // dry land: the shore plane is there, whatever the depth order
        float d = tx.r * ${DEPTH_RANGE.toFixed(1)} + (${DEPTH_MIN.toFixed(1)});
        float rip = sin(p.x * 0.7 + uTime * 0.5) * sin(p.y * 0.6 - uTime * 0.4) + 0.5 * sin(p.x * 1.9 - p.y * 1.3 + uTime * 0.8);
        d += rip * 0.04;
        vec3 c = mix(uShallow, uMid, smoothstep(uBuild * 0.9, uBuild * 1.5, d));
        c = mix(c, uDeep, smoothstep(uBuild + 1.2, uBuild + 4.4, d));
        float a = mix(0.7, 0.9, smoothstep(0.0, 0.8, d));
        a = mix(a, 1.0, smoothstep(uBuild + 0.6, uBuild + 2.4, d));
        float fw = 0.11 + 0.04 * rip;
        float foam = 1.0 - smoothstep(fw * 0.35, fw, d);
        float lap = 0.55 + 0.45 * sin(uTime * 0.9 + p.x * 0.35 + p.y * 0.3);
        foam *= 0.55 + 0.45 * lap;
        c = mix(c, uFoam, foam * 0.9);
        a = max(a, foam * 0.92);
        c *= 1.0 + 0.035 * rip * smoothstep(uBuild, uBuild + 2.0, d);
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
        #ifdef USE_FOG
        // Grazing haze: seen from near the surface the whole fogged band is a few pixels under the horizon, so the saturated sea would end in a hard line against the sky (worst at dusk and night). Towards the horizon the sea takes the fog (horizon) colour by view elevation, so it melts into the sky at any camera height and time; from a high camera it is zero.
        float elev = (cameraPosition.y - ${SEA_Y.toFixed(3)}) / length(cameraPosition - vec3(p.x, ${SEA_Y.toFixed(3)}, p.y));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, pow(1.0 - smoothstep(0.0, 0.07, elev), 2.0));
        #endif
      }`,
  });
  // Foam rings at the posts: a flat disc whose fragment shader draws a soft ring that breathes slowly, at the sea surface, over the water and under the fog.
  const RING_MAX = 4096, RING_R = 0.2;
  const ringUniforms = UniformsUtils.merge([UniformsLib.fog, { uFoam: { value: new Color(1, 1, 1) }, uTime: { value: 0 } }]);
  ringUniforms.uFoam = uniforms.uFoam!; ringUniforms.uTime = uniforms.uTime!;
  const ringGeo = new CircleGeometry(RING_R, 20);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new ShaderMaterial({
    uniforms: ringUniforms, fog: true, transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 vRing; varying float vPhase;
      #include <fog_pars_vertex>
      void main() {
        vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vRing = position.xz / ${RING_R.toFixed(3)};
        vPhase = ip.x * 3.1 + ip.z * 1.7;
        vec4 mvPosition = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 uFoam; uniform float uTime;
      varying vec2 vRing; varying float vPhase;
      #include <fog_pars_fragment>
      void main() {
        float d = length(vRing), breathe = 0.5 + 0.5 * sin(uTime * 1.1 + vPhase);
        float a = smoothstep(0.34, 0.5, d) * (1.0 - smoothstep(0.6 + 0.2 * breathe, 1.0, d)) * (0.55 + 0.3 * breathe);
        if (a < 0.01) discard;
        gl_FragColor = vec4(uFoam, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const rings = new InstancedMesh(ringGeo, ringMat, RING_MAX);
  rings.count = 0;
  rings.frustumCulled = false;
  rings.renderOrder = 3;
  rings.raycast = () => {};
  const mx = new Matrix4();
  scene.add(rings);
  // Foam ribbons (v3 #37): one merged mesh of soft bands along the waterline of the causeway embankments: bright at the wall, a wavy fade outward, breathing like the shore foam, dimmed at night with the rest of the foam.
  const ribbonMat = new ShaderMaterial({
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uFoam: uniforms.uFoam!, uTime: uniforms.uTime! }]), fog: true, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4, // (a constant pull towards the camera, never slope-scaled, so the band never z-fights the battered wall)
    vertexShader: `
      attribute vec2 aRib; varying vec2 vRib;
      #include <fog_pars_vertex>
      void main() {
        vRib = aRib;
        vec4 mvPosition = viewMatrix * modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 uFoam; uniform float uTime; varying vec2 vRib;
      #include <fog_pars_fragment>
      void main() {
        float s = vRib.x, v = vRib.y;
        float breathe = 0.55 + 0.45 * sin(uTime * 0.9 + s * 1.7);
        float edge = 0.55 + 0.3 * sin(s * 7.0 + uTime * 0.6) + 0.15 * sin(s * 17.0 - uTime * 0.9); // wavy outer limit
        float a = (1.0 - smoothstep(0.0, edge, v)) * (0.5 + 0.4 * breathe);
        a *= smoothstep(0.0, 0.08, v) * 0.4 + 0.6; // (a little less right at the wall, where the stone is wet)
        if (a < 0.01) discard;
        gl_FragColor = vec4(uFoam, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  let ribbons: Mesh | null = null;

  const disc = new CircleGeometry(discRadius, 64);
  disc.rotateX(-Math.PI / 2);
  const sea = new Mesh(disc, seaMat);
  sea.position.y = SEA_Y;
  sea.renderOrder = 2;
  // The shore plane: the plinth's material (lighting, shadows, night tint) with the colour and the cut-off at the waterline done per pixel from the distance texture.
  const shoreUniforms = {
    uDepth: uniforms.uDepth!, uOrigin: uniforms.uOrigin!, uSize: uniforms.uSize!, uWaterline: { value: WATERLINE }, uRiver: { value: null as DataTexture | null },
    uGrass: { value: new Color(GROUND.grass) }, uWarm: { value: new Color(GROUND.warm) }, uCool: { value: new Color(GROUND.cool) }, uSand: { value: SAND.clone() }, uWet: { value: WET.clone() },
  };
  const shoreMat = bedMat.clone();
  shoreMat.vertexColors = false;
  shoreMat.polygonOffset = true; shoreMat.polygonOffsetFactor = 0; shoreMat.polygonOffsetUnits = 4; // pushed back by a constant (never slope-scaled: at a grazing angle, the far side of the island, a slope-scaled offset grows large enough to sink the plane under the sea): the plinth, coplanar with it, wins
  shoreMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shoreUniforms);
    sh.vertexShader = 'varying vec2 vShoreXZ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vShoreXZ = (modelMatrix * vec4(position, 1.0)).xz;');
    sh.fragmentShader = `varying vec2 vShoreXZ; uniform sampler2D uDepth, uRiver; uniform vec2 uOrigin; uniform float uSize, uWaterline; uniform vec3 uGrass, uWarm, uCool, uSand, uWet;\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float shoreS = texture2D(uDepth, clamp((vShoreXZ - uOrigin) / uSize, 0.0, 1.0)).g * ${S_RANGE.toFixed(1)} + (${S_MIN.toFixed(1)});
      if (shoreS > uWaterline) discard;
      if (texture2D(uRiver, clamp((vShoreXZ - uOrigin) / uSize, 0.0, 1.0)).r > 0.5) discard; // inside a river cell: the town draws that ground (meadow, banks, water) itself
      float mn = sin(vShoreXZ.x * 0.23 + 1.3) * sin(vShoreXZ.y * 0.19 + 0.7) + 0.6 * sin(vShoreXZ.x * 0.11 - vShoreXZ.y * 0.14 + 2.1);
      vec3 shoreCol = mix(uGrass, mn > 0.0 ? uWarm : uCool, min(1.0, abs(mn) * 0.9));
      shoreCol = mix(shoreCol, uSand, smoothstep(0.0, 0.1, shoreS));
      shoreCol = mix(shoreCol, uWet, smoothstep(uWaterline * 0.5, uWaterline, shoreS));
      diffuseColor.rgb *= shoreCol;`);
  };
  let bed: Mesh | null = null, shore: Mesh | null = null, tex: DataTexture | null = null, riverTex: DataTexture | null = null, grid = initial, origin = { x0: 0, z0: 0, size: 1 }, riverCount = new Uint8Array(0);
  scene.add(sea);

  function setGrid(g: Grid) {
    if (bed) { scene.remove(bed); bed.geometry.dispose(); }
    if (shore) { scene.remove(shore); shore.geometry.dispose(); }
    tex?.dispose(); riverTex?.dispose();
    grid = g;
    bed = new Mesh(seabedGeometry(g), bedMat);
    bed.receiveShadow = true;
    scene.add(bed);
    const d = depthTexture(g);
    tex = d.tex;
    uniforms.uDepth!.value = tex;
    uniforms.uOrigin!.value = [d.x0, d.z0];
    uniforms.uSize!.value = d.size;
    origin = d;
    riverTex = new DataTexture(new Uint8Array(SEA_TEXTURE * SEA_TEXTURE * 4), SEA_TEXTURE, SEA_TEXTURE, RGBAFormat, UnsignedByteType);
    riverTex.minFilter = riverTex.magFilter = NearestFilter;
    riverCount = new Uint8Array(SEA_TEXTURE * SEA_TEXTURE);
    riverTex.needsUpdate = true;
    shoreUniforms.uRiver.value = riverTex;
    // The plane covers the grid's bounds (beyond them everything is water, which the shader discards).
    const plane = new PlaneGeometry(d.size, d.size);
    plane.rotateX(-Math.PI / 2);
    plane.translate(d.x0 + d.size / 2, 0, d.z0 + d.size / 2);
    shore = new Mesh(plane, shoreMat);
    shore.receiveShadow = true;
    scene.add(shore);
  }
  /**
   * Cut the shore plane out under a river cell (quad q), or put it back: the plane is meadow height over all the land and would hide the water, the banks and the pocket below it.
   * The mask is dilated by about a texel: where it spills over the plinth beside the cut-out the plinth hides it, and no sliver of the plane is left over the water. A texel can belong to two neighbouring cells, so it counts them.
   */
  function setRiverQuad(q: number, on: boolean) {
    if (!riverTex) return;
    const px = [0, 1, 2, 3].map((k) => grid.positions[grid.quads[q * 4 + k]! * 2]!), pz = [0, 1, 2, 3].map((k) => -grid.positions[grid.quads[q * 4 + k]! * 2 + 1]!);
    const N = SEA_TEXTURE, texel = origin.size / N, e = texel * 1.2, pad = 2;
    const inTri = (x: number, z: number, a: number, b: number, c: number) => {
      const d1 = (x - px[b]!) * (pz[a]! - pz[b]!) - (px[a]! - px[b]!) * (z - pz[b]!), d2 = (x - px[c]!) * (pz[b]! - pz[c]!) - (px[b]! - px[c]!) * (z - pz[c]!), d3 = (x - px[a]!) * (pz[c]! - pz[a]!) - (px[c]! - px[a]!) * (z - pz[a]!);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    };
    const inside = (x: number, z: number) => inTri(x, z, 0, 1, 2) || inTri(x, z, 0, 2, 3);
    const i0 = Math.max(0, Math.floor((Math.min(...px) - origin.x0) / texel) - pad), i1 = Math.min(N - 1, Math.ceil((Math.max(...px) - origin.x0) / texel) + pad);
    const j0 = Math.max(0, Math.floor((Math.min(...pz) - origin.z0) / texel) - pad), j1 = Math.min(N - 1, Math.ceil((Math.max(...pz) - origin.z0) / texel) + pad);
    const data = riverTex.image.data as Uint8Array;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = origin.x0 + (i + 0.5) * texel, z = origin.z0 + (j + 0.5) * texel;
      if (!(inside(x, z) || inside(x + e, z) || inside(x - e, z) || inside(x, z + e) || inside(x, z - e))) continue;
      const c = (riverCount[j * N + i] = riverCount[j * N + i]! + (on ? 1 : -1));
      data[(j * N + i) * 4] = c > 0 ? 255 : 0;
    }
    riverTex.needsUpdate = true;
  }
  setGrid(initial);

  const k = new Color(), day = new Color(SEA_COLOURS.day);
  return {
    sea,
    get bed() { return bed!; },
    get shore() { return shore!; },
    shoreMaterial: shoreMat,
    setGrid,
    setRiverQuad,
    /** True where the shore plane is cut out at world (x, z) (inside a river cell). */
    riverAt(x: number, z: number) {
      const N = SEA_TEXTURE, i = Math.floor(((x - origin.x0) / origin.size) * N), j = Math.floor(((z - origin.z0) / origin.size) * N);
      return i >= 0 && j >= 0 && i < N && j < N && riverCount[j * N + i]! > 0;
    },
    /** Foam rings at the sea surface under these (x, z) points (the stilt posts that stand in the water). */
    setPosts(points: { x: number; z: number }[]) {
      const n = Math.min(points.length, RING_MAX);
      for (let i = 0; i < n; i++) rings.setMatrixAt(i, mx.makeTranslation(points[i]!.x, SEA_Y + 0.006, points[i]!.z));
      rings.count = n;
      rings.instanceMatrix.needsUpdate = true;
    },
    /** Foam ribbons along the waterline of the causeway embankments: per wall a polyline of stations (world x, z) with the inner and outer point of the band. */
    setFoam(lines: { x: number; z: number; ox: number; oz: number }[][]) {
      if (ribbons) { scene.remove(ribbons); ribbons.geometry.dispose(); ribbons = null; }
      const pos: number[] = [], rib: number[] = [], idx: number[] = [], y = SEA_Y + 0.012;
      for (const line of lines) {
        let d = 0, base = pos.length / 3;
        line.forEach((p, i) => {
          if (i > 0) d += Math.hypot(p.x - line[i - 1]!.x, p.z - line[i - 1]!.z);
          pos.push(p.x, y, p.z, p.ox, y, p.oz);
          rib.push(d, 0, d, 1);
          if (i > 0) { const a = base + (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        });
      }
      if (!idx.length) return;
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
      geo.setAttribute('aRib', new Float32BufferAttribute(rib, 2));
      geo.setIndex(idx);
      ribbons = new Mesh(geo, ribbonMat);
      ribbons.frustumCulled = false; ribbons.renderOrder = 3; ribbons.raycast = () => {};
      scene.add(ribbons);
    },
    /** Tint the sea for the time of day (`water` is the game's daylight water colour) and advance the ripples. */
    update(water: Color, seconds: number) {
      k.setRGB(water.r / day.r, water.g / day.g, water.b / day.b);
      uniforms.uShallow!.value.set(SEA_COLOURS.shallow).multiply(k);
      uniforms.uMid!.value.set(SEA_COLOURS.mid).multiply(k);
      uniforms.uDeep!.value.set(SEA_COLOURS.deep).multiply(k);
      const f = Math.min(1, ((k.r + k.g + k.b) / 3) * 1.1);
      uniforms.uFoam!.value.setRGB(f, f, f);
      uniforms.uTime!.value = seconds;
    },
    dispose() {
      scene.remove(sea); sea.geometry.dispose(); seaMat.dispose();
      if (ribbons) { scene.remove(ribbons); ribbons.geometry.dispose(); }
      ribbonMat.dispose();
      scene.remove(rings); rings.dispose(); ringGeo.dispose(); ringMat.dispose();
      if (bed) { scene.remove(bed); bed.geometry.dispose(); }
      if (shore) { scene.remove(shore); shore.geometry.dispose(); }
      shoreMat.dispose(); tex?.dispose(); riverTex?.dispose();
    },
  };
}
