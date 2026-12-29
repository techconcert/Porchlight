import { BufferGeometry, Color, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, LineSegments, Mesh, PlaneGeometry, Points, ShaderMaterial, type Fog, type PerspectiveCamera, type Scene, type Vector3 } from 'three';
import type { Grid } from '../grid/grid';
import { LAND } from '../grid/grid';
import { theme } from '../theme';
import type { Daylight } from './daylight';
import type { Weather } from '../town/weather';
import { wet } from './wet';
import { uw } from './underwater';

/** Rain drops at full strength, and the soft banks of the sea fog. */
const DROPS = 2600, BANKS = 44;
const lum = (c: Color) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
const rand = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

/**
 * The weather in the scene (R7 #85): rain streaks round the view (one line draw), an overcast sky, haze closing in, banks of fog lying on the sea round the island (one instanced draw), and wet streets.
 * Levels ease towards the wanted weather. `grade` tints the daylight (before the scene applies it), `update` runs after the camera has moved.
 */
export function createWeather(scene: Scene) {
  const now: Weather = { rain: 0, fog: 0 };
  /** Snow lying (0..1): showers fall as snow, and nothing gets wet. */
  let snowy = 0;
  const kit = theme().ambience.weather;
  /** Does precipitation fall as flakes: a snowy season, or a theme that dresses it so (R9-TS-12). */
  const flakesOn = () => snowy > 0.5 || kit.dress.precip === 'flakes';

  // Rain: each drop is a short line that falls through a box round the camera target and wraps. The box is wider than the view at every zoom, and drops fade
  // towards its rim and top, so no edge or corner of it ever shows.
  const pos = new Float32Array(DROPS * 6), seed = new Float32Array(DROPS * 8);
  for (let i = 0; i < DROPS; i++) for (let e = 0; e < 2; e++) seed.set([rand(i, 1), rand(i, 2), rand(i, 3), e], (i * 2 + e) * 4);
  const rainGeo = new BufferGeometry();
  rainGeo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  rainGeo.setAttribute('seed', new Float32BufferAttribute(seed, 4));
  const rainU = { uTime: { value: 0 }, uCenter: { value: [0, 0] }, uBox: { value: 30 }, uAlpha: { value: 0 }, uColor: { value: new Color(kit.rain) } };
  const rain = new LineSegments(rainGeo, new ShaderMaterial({
    uniforms: rainU, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 seed; uniform float uTime, uBox; uniform vec2 uCenter; varying float vA;
      void main() {
        float H = uBox * 0.55, y = fract(seed.y - uTime * (0.55 + 0.2 * seed.z) * 14.0 / H) * H;
        vec2 xz = uCenter + (fract(vec2(seed.x, seed.z) - uCenter / uBox) - 0.5) * uBox; // (the drops stay put in the world while the view pans)
        float len = uBox * 0.01;
        float rim = 1.0 - smoothstep(0.55, 1.0, length(xz - uCenter) / (uBox * 0.5));
        vec3 p = vec3(xz.x + seed.w * len * 0.18, y + seed.w * len, xz.y);
        vA = (0.4 + 0.6 * seed.w) * (1.0 - smoothstep(0.45, 1.0, y / H)) * rim;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform float uAlpha; uniform vec3 uColor; varying float vA;
      void main() { gl_FragColor = vec4(uColor, vA * uAlpha); }`,
  }));
  rain.frustumCulled = false; rain.visible = false; rain.renderOrder = 8;
  scene.add(rain);

  // Snowfall (R7 #84): the same drops as soft flakes that drift down slowly.
  const flakes = new Points(rainGeo, new ShaderMaterial({
    uniforms: rainU, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 seed; uniform float uTime, uBox; uniform vec2 uCenter; varying float vA;
      void main() {
        float H = uBox * 0.55, y = fract(seed.y - uTime * (0.55 + 0.4 * seed.z) * 1.4 / H) * H;
        vec2 xz = uCenter + (fract(vec2(seed.x, seed.z) - uCenter / uBox) - 0.5) * uBox + 0.35 * vec2(sin(uTime * 0.8 + seed.y * 40.0), cos(uTime * 0.6 + seed.x * 40.0));
        vA = (1.0 - smoothstep(0.45, 1.0, y / H)) * (1.0 - smoothstep(0.55, 1.0, length(xz - uCenter) / (uBox * 0.5)));
        vec4 mv = viewMatrix * vec4(xz.x, y, xz.y, 1.0);
        gl_PointSize = clamp(60.0 / -mv.z, 2.0, 7.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform float uAlpha; uniform vec3 uColor; varying float vA;
      void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uColor, (1.0 - smoothstep(0.4, 1.0, d)) * vA * min(1.0, uAlpha * 1.8)); }`,
  }));
  flakes.frustumCulled = false; flakes.visible = false; flakes.renderOrder = 8;
  scene.add(flakes);

  // Fog banks: soft billboards drifting slowly round the coast, low over the water.
  const quad = new PlaneGeometry(1, 1), bankGeo = new InstancedBufferGeometry();
  bankGeo.index = quad.index; bankGeo.setAttribute('position', quad.getAttribute('position')!); bankGeo.setAttribute('uv', quad.getAttribute('uv')!);
  const bank = new InstancedBufferAttribute(new Float32Array(BANKS * 4), 4);
  bankGeo.setAttribute('bank', bank);
  const bankU = { uTime: { value: 0 }, uAlpha: { value: 0 }, uColor: { value: new Color(kit.fog) } };
  const banks = new Mesh(bankGeo, new ShaderMaterial({
    uniforms: bankU, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 bank; uniform float uTime; varying vec2 vUv; varying float vFade;
      void main() {
        float a = bank.x + uTime * 0.006 * (bank.w - 0.5);
        vec3 c = vec3(cos(a) * bank.y, 0.7 + bank.w * 0.9, sin(a) * bank.y);
        vec4 mv = viewMatrix * vec4(c, 1.0);
        mv.xy += position.xy * vec2(bank.z, bank.z * 0.28);
        vUv = uv - 0.5;
        vFade = smoothstep(4.0, 22.0, -mv.z); // (a bank the camera flies through fades out)
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform float uAlpha; uniform vec3 uColor; varying vec2 vUv; varying float vFade;
      void main() { float d = length(vUv) * 2.0; gl_FragColor = vec4(uColor, (1.0 - smoothstep(0.0, 1.0, d)) * uAlpha * vFade); }`,
  }));
  banks.frustumCulled = false; banks.visible = false; banks.renderOrder = 7;
  scene.add(banks);

  function setGrid(grid: Grid): void {
    let r = 0;
    for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === LAND) r = Math.max(r, Math.hypot(grid.positions[v * 2]!, grid.positions[v * 2 + 1]!));
    for (let i = 0; i < BANKS; i++) bank.setXYZW(i, (i / BANKS) * Math.PI * 2 + rand(i, 5) * 0.3, r * (0.88 + 0.6 * rand(i, 6)), r * (0.3 + 0.35 * rand(i, 7)), rand(i, 8));
    bank.needsUpdate = true;
    bankGeo.instanceCount = BANKS;
  }

  const grey = new Color(), top = new Color(), water = new Color();
  /** At night the fog is a thin blue veil and the sea's banks a moonlit mist, never the day's grey or brown dimmed (#254). */
  const veil = new Color(0x46598c), mist = new Color(0x8496c4);
  let night = 0;
  /** Overcast and fog colour the hour's light; at night they stay as dark as the hour. */
  function grade(l: Daylight): void {
    const k = Math.max(now.rain, now.fog * 0.75);
    const day = Math.min(1, lum(l.horizon) / 0.75);
    night = l.night;
    if (k > 0.001) {
      grey.set(now.fog > now.rain ? kit.fog : kit.overcast).multiplyScalar(day);
      if (now.fog > now.rain && theme().sky.kind !== 'waterSurface') grey.lerp(veil, night);
      l.horizon.lerp(grey, k * 0.85);
      l.top.lerp(top.set(kit.overcastTop).multiplyScalar(day), k * 0.8);
      l.water.lerp(water.set(kit.water).multiplyScalar(day), k * 0.5);
      l.sunI *= 1 - 0.62 * now.rain - 0.2 * now.fog;
      l.hemiI *= 1 - 0.1 * now.rain + 0.08 * now.fog;
    }
    wet.uRainSky.value.copy(l.horizon).lerp(l.top, 0.35);
    rainU.uColor.value.set(flakesOn() ? theme().ambience.snow : kit.rain).multiplyScalar(0.45 + 0.55 * day);
    bankU.uColor.value.set(kit.fog).multiplyScalar(0.25 + 0.75 * day).lerp(mist, night);
  }

  /** Ease towards `want` and draw it. `base` is the scene's clear-weather fog range. */
  function update(want: Weather, dt: number, seconds: number, camera: PerspectiveCamera, target: Vector3, base: { near: number; far: number }, snow = 0): void {
    snowy = snow;
    const k = 1 - Math.exp(-dt / 1.5);
    now.rain += (want.rain - now.rain) * k; now.fog += (want.fog - now.fog) * k;
    if (now.rain < 0.002 && !want.rain) now.rain = 0;
    if (now.fog < 0.002 && !want.fog) now.fog = 0;
    uw.uStorm.value = now.rain; // (Kelp Hollow: a storm surge darkens the surface overhead; nothing else reads it)
    const d = camera.position.distanceTo(target), fog = scene.fog as Fog, mix = (a: number, b: number, t: number) => a + (b - a) * t;
    fog.near = mix(mix(base.near, d + 12, now.rain), d * (0.55 + 0.25 * night), now.fog); // (at night the veil is thinner: the lamps and windows glow through it)
    fog.far = mix(mix(base.far, d + 110, now.rain), d + 48 + 46 * night, now.fog);
    rain.visible = now.rain > 0 && !flakesOn();
    flakes.visible = now.rain > 0 && flakesOn();
    if (now.rain > 0) {
      rainU.uTime.value = seconds; rainU.uCenter.value = [target.x, target.z]; rainU.uBox.value = Math.max(20, d * 2.4); rainU.uAlpha.value = 0.65 * now.rain * (1 - 0.4 * Math.min(1, Math.max(0, (d - 50) / 80))); // (thinner from far)
      rainGeo.setDrawRange(0, Math.ceil(DROPS * now.rain) * 2);
    }
    banks.visible = now.fog > 0 && kit.dress.fog === 'banks';
    bankU.uTime.value = seconds; bankU.uAlpha.value = (0.5 - 0.22 * night) * now.fog;
    wet.uRain.value = now.rain * (kit.dress.precip === 'flakes' ? 0 : 1 - snow); wet.uRainTime.value = seconds;
  }
  return { now, setGrid, grade, update };
}
