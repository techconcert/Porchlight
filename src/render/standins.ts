import { BufferGeometry, Float32BufferAttribute, Mesh, type Material } from 'three';

/**
 * Stand-ins (#233): a mesh with a real material and the real attribute names, all corners in one point, so nothing shows.
 * Drawn once under the map, its shaders (shadow ones too) are built there and not at the player's first edit, where a phone freezes for seconds.
 */
export function standIn(material: Material, attributes: Record<string, number>, cast = false, receive = false): Mesh {
  const geo = new BufferGeometry();
  for (const [name, size] of Object.entries(attributes)) geo.setAttribute(name, new Float32BufferAttribute(new Float32Array(3 * size), size));
  const mesh = new Mesh(geo, material);
  mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.frustumCulled = false;
  return mesh;
}
