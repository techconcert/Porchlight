import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Spherical, Vector3 } from 'three';
import { createArrival } from './arrival';
import { ARRIVE } from '../ui/arrival';

const setup = () => {
  const camera = new PerspectiveCamera(), controls = { target: new Vector3(1, 0, 2), minPolarAngle: 0.3, maxDistance: 100 }, input = new EventTarget();
  camera.position.set(11, 8, 14);
  const home = camera.position.clone();
  const offset = () => new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  return { camera, home, offset, homeOffset: offset(), input, arrival: createArrival(camera, controls, input) };
};

describe('the camera settling into a new town (#239)', () => {
  it('starts further out and steeper, waits for the map, and ends exactly in the opening view', () => {
    const { camera, home, offset, homeOffset, arrival } = setup();
    expect(offset().radius).toBeCloseTo(homeOffset.radius * ARRIVE.far);
    expect(offset().phi).toBeLessThan(homeOffset.phi);
    const start = camera.position.clone();
    arrival.step(500); // (not begun)
    expect(camera.position.equals(start)).toBe(true);
    arrival.begin();
    for (let t = 0; t <= ARRIVE.settleMs; t += 100) arrival.step(100);
    expect(camera.position.distanceTo(home)).toBeLessThan(1e-9);
  });
  it('input ends it where it is; before the map lifts it goes to the opening view', () => {
    const a = setup();
    a.arrival.begin();
    a.arrival.step(300);
    const here = a.camera.position.clone();
    a.input.dispatchEvent(new Event('wheel'));
    a.arrival.step(300);
    expect(a.camera.position.equals(here)).toBe(true);
    const b = setup();
    b.input.dispatchEvent(new Event('pointerdown'));
    expect(b.camera.position.distanceTo(b.home)).toBeLessThan(1e-9);
  });
});
