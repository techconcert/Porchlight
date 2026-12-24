import { BatchedMesh, BufferGeometry, Float32BufferAttribute, InstancedBufferGeometry, InstancedMesh, Line, Mesh, Points, type Material, type Object3D } from 'three';

/**
 * Stand-ins and the warm draw (#233). A phone builds a shader, and on Apple's graphics also a pipeline (shader + vertex formats + blend state), at the first DRAW that needs it,
 * and freezes for seconds. So everything is drawn once under the map: meshes that only an edit makes get a stand-in (all corners in one point) with the very attribute formats of the real one,
 * and meshes that exist but are hidden or empty are drawn as they are (`warmDraw`).
 */
export function standIn(material: Material, like: BufferGeometry | Record<string, number>, cast = false, receive = false): Mesh {
  let geo = like as BufferGeometry;
  if (!(like instanceof BufferGeometry)) { // (plain floats)
    geo = new BufferGeometry();
    for (const [name, size] of Object.entries(like)) geo.setAttribute(name, new Float32BufferAttribute(new Float32Array(3 * size), size));
  }
  const mesh = new Mesh(geo, material);
  mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.frustumCulled = false;
  return mesh;
}

/** Call `render` with every mesh of the scene showing at least one copy, hidden and empty ones too, then put all back. The picture it makes is to be drawn over. */
export function warmDraw(scene: Object3D, render: () => void): void {
  const undo: (() => void)[] = [];
  const set = <T, K extends keyof T>(o: T, k: K, v: T[K]) => { const old = o[k]; o[k] = v; undo.push(() => { o[k] = old; }); };
  scene.traverse((o) => {
    if (!(o instanceof Mesh || o instanceof Line || o instanceof Points)) return;
    const geo = o.geometry as BufferGeometry;
    if (!geo.getAttribute('position')?.count) return;
    if (o instanceof BatchedMesh) {
      if (!geo.index?.count) return;
      set(o as BatchedMesh, 'perObjectFrustumCulled', false);
      if (o.instanceCount === 0) { const id = o.addInstance(0); undo.push(() => o.deleteInstance(id)); }
      else if (!o.visible) { const was = o.getVisibleAt(0); o.setVisibleAt(0, true); undo.push(() => o.setVisibleAt(0, was)); } // (an unused batch: all copies hidden)
    }
    if (o instanceof InstancedMesh && o.count === 0) set(o as InstancedMesh, 'count', 1);
    if (geo instanceof InstancedBufferGeometry && geo.instanceCount === 0) set(geo, 'instanceCount', 1);
    if (geo.drawRange.count === 0) { set(geo.drawRange, 'start', 0); set(geo.drawRange, 'count', 3); }
    set(o as Object3D, 'frustumCulled', false);
    for (let p: Object3D | null = o; p; p = p.parent) if (!p.visible) set(p, 'visible', true);
  });
  render();
  for (let i = undo.length - 1; i >= 0; i--) undo[i]!();
}
