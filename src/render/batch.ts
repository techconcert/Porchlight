import { BatchedMesh, BufferAttribute, Color, type BufferGeometry, type Material, type Matrix4 } from 'three';

const white = new Color(1, 1, 1);

/**
 * Many copies of many small models in one draw call (trees at every level of detail, yard things): a BatchedMesh refilled like an InstancedMesh. `begin`, then `put` a model by its index, then `end`.
 * Copies outside the view (or the shadow window) are not drawn.
 */
export function createBatch(geos: BufferGeometry[], material: Material, cap: number) {
  // (all geometries of a batch must carry the same attributes)
  const leafy = geos.some((g) => g.getAttribute('aLeaf'));
  for (const g of geos) if (leafy && !g.getAttribute('aLeaf')) g.setAttribute('aLeaf', new BufferAttribute(new Float32Array(g.getAttribute('position').count), 1));
  const verts = geos.reduce((n, g) => n + g.getAttribute('position').count, 0), indices = geos.reduce((n, g) => n + g.index!.count, 0);
  const mesh = new BatchedMesh(cap, Math.max(3, verts), Math.max(3, indices), material);
  const ids = geos.map((g) => mesh.addGeometry(g));
  mesh.sortObjects = false; mesh.frustumCulled = false; mesh.visible = false;
  let n = 0, made = 0;
  return {
    mesh,
    begin() { n = 0; },
    put(model: number, matrix: Matrix4, color?: Color) {
      if (n >= cap) return;
      if (n === made) { mesh.addInstance(ids[model]!); made++; }
      mesh.setGeometryIdAt(n, ids[model]!);
      mesh.setMatrixAt(n, matrix);
      if (color) mesh.setColorAt(n, color);
      mesh.setVisibleAt(n, true);
      n++;
    },
    end() { for (let i = n; i < made; i++) mesh.setVisibleAt(i, false); mesh.visible = n > 0; },
    /** A one-point copy that carries a colour (see standins.ts): the first coloured copy of a batch needs a shader of its own. */
    standIn() {
      const g = geos[0]!.clone(), m = new BatchedMesh(1, g.getAttribute('position').count, g.index!.count, material);
      g.getAttribute('position').array.fill(0);
      m.setColorAt(m.addInstance(m.addGeometry(g)), white);
      g.dispose();
      m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; m.frustumCulled = m.perObjectFrustumCulled = false;
      return m;
    },
  };
}
