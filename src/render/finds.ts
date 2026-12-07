// Beach finds in the scene (R7 #81): what lies on the sand (slid up from the water), a slow ring under each so it can be spotted, and the heron.
import { Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, Quaternion, RingGeometry, Scene, Vector3 } from 'three';
import { Builder } from '../theme/geo';
import { theme } from '../theme';
import { FIND_KINDS } from '../theme/finds';
import { MAX_FINDS, WASH_TIME, type BeachFinds, type BeachSpot, type Find } from '../town/finds';

/** Finds are drawn larger than life so they read; the heron a little taller than a person (0.25). */
export const FIND_SCALE = 1.5, HERON_SCALE = 1.2;
const UP = new Vector3(0, 1, 0), SAND_Y = 0.004;

export function createFindsView(scene: Scene) {
  const kit = theme().finds, group = new Group();
  const solid = new MeshLambertMaterial({ vertexColors: true });
  const make = (fill: (b: Builder) => void) => { const b = new Builder(); fill(b); return b.geometry(); };
  const meshes = FIND_KINDS.map((k) => new InstancedMesh(make((b) => kit.build(b, k)), solid, MAX_FINDS));
  const ringGeo = new RingGeometry(0.19, 0.24, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new MeshBasicMaterial({ color: kit.glint, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const rings = new InstancedMesh(ringGeo, ringMat, MAX_FINDS);
  const heron = new Mesh(make((b) => kit.heron(b)), solid);
  heron.scale.setScalar(HERON_SCALE);
  heron.visible = false;
  for (const m of [...meshes, rings]) { m.count = 0; m.frustumCulled = false; m.raycast = () => {}; group.add(m); }
  heron.raycast = () => {};
  group.add(heron);
  scene.add(group);
  const M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), S = new Vector3(), tmp = new Vector3();
  /** World position of a find now: it slides up from the water's edge over WASH_TIME. */
  const place = (f: Find, out: Vector3) => {
    const u = Math.min(1, f.age / WASH_TIME), back = 0.22 * (1 - u) * (1 - u);
    return out.set(f.x + f.ox * back, SAND_Y, -(f.y + f.oy * back));
  };
  return {
    group,
    update(finds: BeachFinds, seconds: number) {
      const n = [0, 0, 0];
      let r = 0;
      for (const f of finds.items) {
        const k = FIND_KINDS.indexOf(f.kind);
        meshes[k]!.setMatrixAt(n[k]!++, M.compose(place(f, P), Q.setFromAxisAngle(UP, f.yaw), S.setScalar(FIND_SCALE)));
        const pulse = 0.5 + 0.5 * Math.sin(seconds * 2 + f.id * 1.7);
        P.y = SAND_Y + 0.004;
        rings.setMatrixAt(r++, M.compose(P, Q.identity(), S.setScalar(0.8 + 0.35 * pulse)));
      }
      meshes.forEach((m, k) => { m.count = n[k]!; m.instanceMatrix.needsUpdate = true; });
      rings.count = r;
      rings.instanceMatrix.needsUpdate = true;
      ringMat.opacity = 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(seconds * 2));
    },
    /** Stand the heron at a beach spot (side-on to the sea, dipping now and then), or take it away. */
    setHeron(p: BeachSpot | null, seconds: number) {
      heron.visible = !!p;
      if (!p) return;
      heron.position.set(p.x, SAND_Y, -p.y);
      heron.rotation.set(0, Math.atan2(p.oy, p.ox) + 1.2, -0.28 * Math.max(0, Math.sin(seconds * 0.9)) ** 6, 'YXZ');
    },
    /** Id of the find drawn within `px` CSS pixels of a screen point, or -1. */
    pick(finds: BeachFinds, camera: PerspectiveCamera, rect: DOMRect, x: number, y: number, px = 28): number {
      let best = -1, bd = px;
      for (const f of finds.items) {
        place(f, tmp).project(camera);
        if (tmp.z > 1) continue;
        const d = Math.hypot(((tmp.x + 1) / 2) * rect.width + rect.left - x, ((1 - tmp.y) / 2) * rect.height + rect.top - y);
        if (d < bd) { bd = d; best = f.id; }
      }
      return best;
    },
  };
}

const V = new Vector3();
/** Is the world point well inside the view and no farther than `far` (close enough to make out)? */
export function inView(camera: PerspectiveCamera, x: number, y: number, z: number, far: number): boolean {
  if (camera.position.distanceTo(V.set(x, y, z)) > far) return false;
  V.project(camera);
  return V.z < 1 && Math.abs(V.x) < 0.9 && Math.abs(V.y) < 0.9;
}
