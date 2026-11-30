import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, MeshLambertMaterial, Object3D, type Scene } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MAX_VISIBLE_WALKERS, PALETTE, PERSON_H } from '../config';
import type { Walker } from '../town/walkers';

/** Part ids: 0 torso, 1 head (skin), 2/3 legs (trousers), 4/5 arms (coat). Legs and arms swing about the hip / shoulder. */
const HIP = 0.14, SHOULDER = 0.27, FEET_Y = 0.07;
/** The figure is authored 0.368 tall (head top); it is scaled to the scale bible's person height P. */
const SCALE = PERSON_H / 0.368;

/** One small low-poly figure (92 triangles), about 0.36 tall, facing +z. */
function figure(): BufferGeometry {
  const part = (g: BufferGeometry, id: number, x = 0, y = 0) => {
    const n = g.index ? g.toNonIndexed() : g;
    n.deleteAttribute('uv');
    n.translate(x, y, 0);
    n.computeVertexNormals();
    n.setAttribute('part', new Float32BufferAttribute(new Float32Array(n.getAttribute('position')!.count).fill(id), 1));
    n.setAttribute('color', new Float32BufferAttribute(new Float32Array(n.getAttribute('position')!.count * 3).fill(1), 3));
    return n;
  };
  return mergeGeometries([
    part(new CylinderGeometry(0.05, 0.058, 0.14, 6), 0, 0, 0.21),
    part(new IcosahedronGeometry(0.048, 0), 1, 0, 0.32),
    part(new BoxGeometry(0.045, HIP, 0.05), 2, 0.027, HIP / 2),
    part(new BoxGeometry(0.045, HIP, 0.05), 3, -0.027, HIP / 2),
    part(new BoxGeometry(0.03, 0.12, 0.035), 4, 0.078, SHOULDER - 0.06),
    part(new BoxGeometry(0.03, 0.12, 0.035), 5, -0.078, SHOULDER - 0.06),
  ])!;
}

const rgb = (hexes: readonly number[]) => hexes.map((h) => new Color(h));

/**
 * All pedestrians in one InstancedMesh (cast shadows too): per-instance coat, trousers and skin colour,
 * walk phase drives a small bob and the leg/arm swing in the vertex shader.
 */
export function createPeds(scene: Scene) {
  const geo = figure(), N = MAX_VISIBLE_WALKERS;
  const attr = (size: number) => { const a = new InstancedBufferAttribute(new Float32Array(N * size), size); a.setUsage(35048); return a; };
  const shirt = attr(3), pants = attr(3), skin = attr(3), phase = attr(1);
  geo.setAttribute('aShirt', shirt); geo.setAttribute('aPants', pants); geo.setAttribute('aSkin', skin); geo.setAttribute('aPhase', phase);
  const mat = new MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float part;\nattribute vec3 aShirt;\nattribute vec3 aPants;\nattribute vec3 aSkin;\nattribute float aPhase;')
      .replace('#include <color_vertex>', `#include <color_vertex>\nvColor = vec4((part < 0.5 || part > 3.5) ? aShirt : part < 1.5 ? aSkin : aPants, 1.0);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
float sw = sin(aPhase);
if (part > 1.5) {
  bool leg = part < 3.5;
  float a = sw * ((part == 2.0 || part == 4.0) ? 1.0 : -1.0) * (leg ? 0.6 : -0.5);
  float py = leg ? ${HIP.toFixed(3)} : ${SHOULDER.toFixed(3)};
  float yy = transformed.y - py;
  transformed.y = py + yy * cos(a);
  transformed.z += yy * sin(a);
}
transformed.y += abs(sw) * 0.012;`);
  };
  const mesh = new InstancedMesh(geo, mat, N);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  const coats = rgb(PALETTE.coats), trousers = rgb(PALETTE.pants), skins = rgb(PALETTE.skin);
  const o = new Object3D();

  /** Draw the walking walkers (first MAX_VISIBLE_WALKERS of them). Grid (x, y) -> world (x, FEET_Y, -y). */
  function draw(walkers: Iterable<Walker>): number {
    let n = 0;
    for (const w of walkers) {
      if (w.state === 'rest' || w.state === 'drive') continue;
      if (n === N) break;
      o.position.set(w.x, FEET_Y + w.z, -w.y);
      o.rotation.y = Math.atan2(w.dx, -w.dy);
      o.scale.setScalar(Math.max(0.001, w.sc) * SCALE);
      o.updateMatrix();
      mesh.setMatrixAt(n, o.matrix);
      coats[w.look[0]]!.toArray(shirt.array, n * 3);
      trousers[w.look[1]]!.toArray(pants.array, n * 3);
      skins[w.look[2]]!.toArray(skin.array, n * 3);
      phase.setX(n, w.state === 'fade' ? 0 : w.phase);
      n++;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = shirt.needsUpdate = pants.needsUpdate = skin.needsUpdate = phase.needsUpdate = true;
    return n;
  }
  return { mesh, draw, triangles: geo.getAttribute('position')!.count / 3 };
}
