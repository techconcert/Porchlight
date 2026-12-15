import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial, ShaderMaterial, SphereGeometry, Vector3, type Object3D } from 'three';

/**
 * The Mars sky (R12, Red Dust `sky.kind: 'space'`): over the dome the scene already draws, a small sun disc with a glow that turns BLUE near the horizon at sunrise and sunset (fine dust scatters red light
 * away from the sun's own direction, JPL PIA00917), a field of stars and two tiny moons by night: Phobos crossing the sky fast (it circles Mars in about 7.7 hours) and Deimos slowly. No planet, no ringed planet.
 * Built once, a handful of draw calls; `update` moves the discs and sets the night fade. The scene moves the group with the camera. A theme without `space` never builds this (the Bay is untouched).
 */
const GLOW_V = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const GLOW_F = `uniform vec3 uCol; uniform float uI; varying vec2 vUv;
void main() { float d = length(vUv - 0.5) * 2.0; float core = smoothstep(0.1, 0.0, d - 0.04); float halo = pow(max(0.0, 1.0 - d), 2.4) * 0.8 + pow(max(0.0, 1.0 - d), 8.0) * 0.6;
  gl_FragColor = vec4(uCol * (halo + core * 1.4) * uI, 1.0); }`;

export interface MarsSky { object: Object3D; update(hour: number, sunI: number): void }
const sstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function createMarsSky(R: number): MarsSky {
  const group = new Mesh();
  // stars: a seeded scatter on the upper sky, a few brighter ones
  const N = 900, pos = new Float32Array(N * 3), colr = new Float32Array(N * 3);
  let s = 12345;
  const rnd = (): number => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < N; i++) {
    const y = 0.03 + 0.97 * Math.pow(rnd(), 0.8), a = rnd() * Math.PI * 2, r = Math.sqrt(1 - y * y), k = 0.55 + 0.45 * rnd() * rnd();
    pos.set([Math.cos(a) * r * R * 0.95, y * R * 0.95, Math.sin(a) * r * R * 0.95], i * 3);
    const warm = rnd();
    colr.set([k, k * (0.92 + 0.08 * warm), k * (0.85 + 0.15 * (1 - warm))], i * 3);
  }
  const sg = new BufferGeometry();
  sg.setAttribute('position', new Float32BufferAttribute(pos, 3));
  sg.setAttribute('color', new Float32BufferAttribute(colr, 3));
  const starMat = new PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
  const stars = new Points(sg, starMat);
  stars.frustumCulled = false; stars.renderOrder = 0;
  group.add(stars);
  // the sun: a small glow quad facing the camera (always at the centre of the group)
  const glowMat = new ShaderMaterial({ uniforms: { uCol: { value: new Color(1, 0.9, 0.7) }, uI: { value: 1 } }, vertexShader: GLOW_V, fragmentShader: GLOW_F, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false });
  const glow = new Mesh(new PlaneGeometry(R * 0.5, R * 0.5), glowMat);
  glow.frustumCulled = false; glow.renderOrder = 0;
  group.add(glow);
  const moon = (rad: number, hex: number, sq: number): { mesh: Mesh; mat: MeshBasicMaterial } => {
    const mat = new MeshBasicMaterial({ color: hex, transparent: true, opacity: 0, fog: false, depthWrite: false, toneMapped: false });
    const mesh = new Mesh(new SphereGeometry(rad, 12, 8), mat);
    mesh.scale.set(1, sq, 0.9); mesh.frustumCulled = false; mesh.renderOrder = 0;
    group.add(mesh);
    return { mesh, mat };
  };
  const phobos = moon(R * 0.012, 0xcdbfae, 0.82), deimos = moon(R * 0.008, 0xb7aa9a, 0.9);
  const v = new Vector3(), up = new Vector3(0, 0, 1);
  const place = (m: Mesh, ang: number, tilt: number, z: number): number => {
    const el = Math.sin(ang);
    v.set(Math.cos(ang), el * (0.55 + tilt), z * el).normalize();
    m.position.copy(v).multiplyScalar(R * 0.9);
    return el;
  };
  group.visible = false;
  return {
    object: group,
    update(hour, sunI) {
      const h = ((hour % 24) + 24) % 24, night = 1 - sstep(1.0, 1.9, sunI);
      group.visible = true;
      starMat.opacity = night;
      // sun along the day arc (as render/daylight.ts: sun from 6 to 18); the glow is blue when it is low
      const day = h > 5.4 && h < 18.6, ang = ((h - 6) / 12) * Math.PI, sy = Math.sin(ang);
      glow.visible = day;
      if (day) {
        const el = Math.max(Math.abs(sy), 0.18) * 0.78, x = Math.cos(ang), z = 0.4, n = Math.hypot(x, el, z);
        glow.position.set((x / n) * R * 0.9, (el / n) * R * 0.9, (z / n) * R * 0.9);
        glow.lookAt(0, 0, 0);
        const low = 1 - sstep(0.12, 0.6, Math.max(0, sy));
        (glowMat.uniforms.uCol!.value as Color).setRGB(1, 0.9, 0.72).lerp(new Color(0.35, 0.58, 1.0), low);
        glowMat.uniforms.uI!.value = 0.55 + 0.5 * low;
        glow.scale.setScalar(0.22 + 0.5 * low); // a small sun by day, a wide blue glow at the horizon
      }
      // moons at night: Phobos across the sky about every 7.7 hours (it rises in the west on Mars; no matter), Deimos about every 30
      const a1 = (h / 7.7) * Math.PI * 2 + 1.1, a2 = (h / 30.3) * Math.PI * 2 + 2.6;
      const e1 = place(phobos.mesh, a1, 0.1, -0.35), e2 = place(deimos.mesh, a2, 0.3, 0.5);
      phobos.mat.opacity = night * sstep(0.04, 0.2, e1); deimos.mat.opacity = night * sstep(0.04, 0.2, e2);
      phobos.mesh.visible = phobos.mat.opacity > 0.01; deimos.mesh.visible = deimos.mat.opacity > 0.01;
      void up;
    },
  };
}
