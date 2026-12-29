// The game camera's end of the way in from the map (#239): it starts higher and further out than the opening view and settles into exactly that view. Any input ends it where it is.
import { Spherical, Vector3, type PerspectiveCamera } from 'three';
import { ARRIVE } from '../ui/arrival';

interface Orbit { target: Vector3; minPolarAngle: number; maxDistance: number }

/** Takes the camera as it stands for the view to end in, and moves it out to the start. `input` is where the player's input is heard. */
export function createArrival(camera: PerspectiveCamera, controls: Orbit, input: EventTarget) {
  const home = new Spherical().setFromVector3(camera.position.clone().sub(controls.target)), at = new Spherical(), v = new Vector3();
  const far = Math.min(home.radius * ARRIVE.far, Math.max(home.radius, controls.maxDistance));
  const steep = Math.max(home.phi - ARRIVE.tilt, Math.min(home.phi, controls.minPolarAngle));
  let t = 0, going = false, over = false;
  /** Put the camera at `k` of the way (0 the start, 1 the opening view). */
  const place = (k: number) => {
    const rest = (1 - k) ** 3; // (ease out)
    at.set(home.radius + (far - home.radius) * rest, home.phi + (steep - home.phi) * rest, home.theta);
    camera.position.copy(controls.target).add(v.setFromSpherical(at));
    camera.lookAt(controls.target);
  };
  const events = ['pointerdown', 'wheel', 'keydown'] as const;
  const stop = () => { over = true; for (const e of events) input.removeEventListener(e, touched, true); };
  /** `home`: go straight to the opening view (nobody has seen the start yet, or the view is about to be saved). */
  const end = (goHome = false) => { if (over) return; if (goHome || !going) place(1); stop(); };
  const touched = () => end();
  for (const e of events) input.addEventListener(e, touched, { capture: true, passive: true });
  place(0);
  return {
    /** The map starts to lift. */
    begin: () => { going = true; },
    step: (ms: number) => {
      if (!going || over) return;
      t += ms;
      place(Math.min(1, t / ARRIVE.settleMs));
      if (t >= ARRIVE.settleMs) stop();
    },
    end,
  };
}
