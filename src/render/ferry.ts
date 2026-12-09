// The ferry in the scene (R7 #82): follows the town (a route appears with a pier and goes with it), sails the timetable and waits for boats ahead.
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, MeshLambertMaterial, Scene } from 'three';
import { SEA_Y } from '../config';
import { theme } from '../theme';
import { FERRY_LENGTH } from '../theme/ferry';
import { hasOpenSea } from '../theme/surround';
import { Builder } from '../theme/geo';
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { ferryAt, planFerry, routeClear, timetable, type Route } from '../town/ferry';
import type { OpenSea } from './opensea';

/** A boat closer than this ahead of the ferry makes it wait. */
const GIVE_WAY = 5;

/** A soft wake: a widening fan behind the stern, along -x. */
function wakeGeometry(): BufferGeometry {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], N = 8;
  for (let k = 0; k <= N; k++) {
    const x = -(FERRY_LENGTH / 2 - 0.2) - k * 0.8, w = 0.5 + k * 0.22, a = 0.55 * (1 - k / N) ** 1.5;
    pos.push(x, 0, w, x, 0, 0, x, 0, -w);
    col.push(1, 1, 1, 0, 1, 1, 1, a, 1, 1, 1, 0);
  }
  for (let k = 0; k < N; k++) { const a = k * 3, d = a + 3; idx.push(a, d, a + 1, a + 1, d, d + 1, a + 1, d + 1, a + 2, a + 2, d + 1, d + 2); }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  return g;
}

export function createFerry(scene: Scene, openSea: OpenSea) {
  const b = new Builder();
  theme().ferry.boat(b);
  const boat = new Mesh(b.geometry(), openSea.haze(new MeshLambertMaterial({ vertexColors: true })));
  const wake = new Mesh(wakeGeometry(), openSea.haze(new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
  boat.visible = wake.visible = false;
  boat.raycast = wake.raycast = () => {};
  wake.renderOrder = 5;
  scene.add(boat, wake);
  let route: Route | null = null, grid: Grid | null = null, t = 0;
  return {
    boat,
    get route() { return route; },
    /** Seconds into the timetable (settable for screenshots). */
    get time() { return t; }, set time(v: number) { t = v; },
    /** After the town or the map changed. True when a ferry starts where there was none. */
    refresh(g: Grid, occ: Occupancy): boolean {
      const plan = openSea.plan;
      if (!plan || !hasOpenSea('ferry')) return false; // (no ferry in this theme, or no islets or water for one)
      const fresh = g !== grid;
      if (fresh) { grid = g; route = null; }
      const had = route;
      if (!route || !routeClear(g, occ, plan, route)) route = planFerry(g, occ, plan);
      if (route !== had) {
        if (route?.islet !== had?.islet) openSea.serve(route ? route.islet : null);
        t = 0;
      }
      boat.visible = wake.visible = !!route;
      return !had && !!route;
    },
    /** `dt` seconds of play, `sea` the open sea's clock (for the other boats). */
    update(dt: number, sea: number) {
      const plan = openSea.plan;
      if (!route || !plan) return;
      const L = route.cum[route.cum.length - 1]!, now = timetable(t, L), p = ferryAt(route, now.s);
      const ahead = now.way !== 0 && plan.boats.some((_, i) => { const o = openSea.boatPose(i, sea), x = o.x - p.x, z = o.z - p.z; return Math.hypot(x, z) < GIVE_WAY && (x * p.dx + z * p.dz) * now.way > 0; });
      if (!ahead) t += dt;
      const bob = 0.04 * Math.sin(sea * 1.4), yaw = Math.atan2(-p.dz, p.dx);
      boat.position.set(p.x, SEA_Y + 0.08 + bob, p.z);
      boat.rotation.set(0.025 * Math.sin(sea * 0.9), yaw, 0.015 * Math.sin(sea * 1.1), 'YXZ');
      wake.visible = now.way !== 0 && !ahead;
      wake.position.set(p.x, SEA_Y + 0.05, p.z);
      wake.rotation.y = now.way < 0 ? yaw + Math.PI : yaw;
    },
  };
}
