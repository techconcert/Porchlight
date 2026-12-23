import { describe, expect, it } from 'vitest';
import { MeshLambertMaterial, Scene, ShaderLib, ShaderMaterial, Vector4, type Material, type Mesh } from 'three';
import { buildGrid } from '../grid/grid';
import { GRID_RADIUS, LATTICE_EDGE } from '../config';
import { createSea } from './sea';
import { patchTownMaterial } from './town/shader';
import { withPools } from './pools';
import { withWet } from './wet';
import { withSeason, type SeasonKind } from './season';

/** The patches (pools, wet, season and the materials' own) are stacked by text replacement: a name declared twice only fails in the browser, so check it here. */
const twice = (src: string) => {
  const seen = new Set<string>(), out: string[] = [];
  for (const [, kind, list] of src.replace(/\/\/.*$/gm, '').matchAll(/\b(uniform|varying|attribute)\s+\w+\s+([^;]+);/g)) for (const n of list!.split(',')) {
    const key = `${kind} ${n.trim().replace(/\[.*/, '')}`;
    if (seen.has(key)) out.push(key);
    seen.add(key);
  }
  return out;
};
const check = (m: Material) => {
  const sh = { uniforms: {}, vertexShader: ShaderLib.lambert.vertexShader, fragmentShader: ShaderLib.lambert.fragmentShader };
  m.onBeforeCompile(sh as never, null as never);
  expect(twice(sh.vertexShader)).toEqual([]);
  expect(twice(sh.fragmentShader)).toEqual([]);
};

describe('patched shaders declare nothing twice', () => {
  it('town materials', () => {
    for (const [clip, tint] of [[null, null], [0.25, { value: new Vector4() }]] as const) { const m = new MeshLambertMaterial(); patchTownMaterial(m, {}, clip, tint); check(m); }
  });
  it('shore, seabed and sea', () => {
    const scene = new Scene(), bed = new MeshLambertMaterial();
    createSea(scene, buildGrid({ radius: GRID_RADIUS, seed: 1, edge: LATTICE_EDGE, relaxIterations: 5 }), 100, bed);
    check(withSeason(withWet(withPools(bed)), 'ground'));
    const mats = scene.children.map((c) => (c as Mesh).material as Material).filter(Boolean);
    for (const m of mats) if (m instanceof ShaderMaterial) { expect(twice(m.vertexShader)).toEqual([]); expect(twice(m.fragmentShader)).toEqual([]); } else check(m);
    expect(mats.length).toBeGreaterThan(2);
  });
  it('props and trees', () => {
    for (const kind of ['prop', 'story', 'snow', 'leaf', 'blossom', 'conifer'] as SeasonKind[]) check(withSeason(withPools(new MeshLambertMaterial()), kind));
  });
});
