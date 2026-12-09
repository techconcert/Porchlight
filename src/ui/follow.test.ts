import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { FOLLOW_MAX, FOLLOW_PULL, ease, followStep } from './follow';
import { doingText, residentName } from '../town/life';
import { theme } from '../theme';

describe('follow camera (#67)', () => {
  const rig = (cam: [number, number, number]) => ({ controls: { target: new Vector3(0, 0, 0) }, camera: { position: new Vector3(...cam) } });
  it('eases the target toward the resident and moves the camera by the same step (angle and zoom kept)', () => {
    const { controls, camera } = rig([3, 4, 3]);
    const off = camera.position.clone().sub(controls.target);
    for (let i = 0; i < 20; i++) followStep(controls, camera, 5, -2, 0.1, 5);
    expect(controls.target.x).toBeGreaterThan(4);
    expect(controls.target.z).toBeLessThan(-1.5);
    expect(camera.position.clone().sub(controls.target).distanceTo(off)).toBeLessThan(1e-9);
    expect(controls.target.y).toBe(0);
  });
  it('pulls a far camera in during the first seconds only', () => {
    const a = rig([20, 20, 0]), b = rig([20, 20, 0]);
    for (let i = 0; i < 30; i++) followStep(a.controls, a.camera, 0, 0, 0.05, 0.1);
    expect(a.camera.position.distanceTo(a.controls.target)).toBeLessThan(FOLLOW_MAX + 1);
    for (let i = 0; i < 30; i++) followStep(b.controls, b.camera, 0, 0, 0.05, FOLLOW_PULL + 1);
    expect(b.camera.position.distanceTo(b.controls.target)).toBeCloseTo(Math.hypot(20, 20), 6);
  });
  it('ease is 0 at no time and approaches 1', () => {
    expect(ease(0)).toBe(0);
    expect(ease(10)).toBeGreaterThan(0.99);
  });
});

describe('resident names and activity text (#67)', () => {
  const L = () => theme().text.life;
  it('are stable, from the theme lists, and a household shares a surname', () => {
    expect(residentName(7, 3)).toBe(residentName(7, 3));
    const [first, family] = residentName(7, 3).split(' ');
    expect(L().names).toContain(first);
    expect(L().families).toContain(family);
    expect(residentName(8, 3).split(' ')[1]).toBe(family);
  });
  it('different residents get a spread of names', () => {
    expect(new Set(Array.from({ length: 100 }, (_, k) => residentName(k, k >> 1))).size).toBeGreaterThan(40);
  });
  it('every activity has a sentence', () => {
    for (const a of [...Object.keys(L().doing), ...theme().residents.acts.map((x) => x.id)]) expect(doingText(a).length).toBeGreaterThan(3);
  });
});
