// R7 keepsake shots: a small street with buildings on one side only (the camera looks across it, nothing in the way), and picking helpers.
export const street = (page) => page.evaluate(() => {
  const { grid, occ, edit, config, town } = window.porchlight, S = config.LATTICE_EDGE / 2, P = grid.positions;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const near = (x, y) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v] || !occ.buildable(v)) continue; const e = Math.hypot(P[v * 2] - x, P[v * 2 + 1] - y); if (e < d) { d = e; best = v; } } return best; };
  for (let v = 0; v < grid.vertexCount; v++) for (let i = 0; i < 5; i++) occ.lower(v);
  const path = (from, to) => { const prev = new Map([[from, -1]]), q = [from]; while (q.length) { const v = q.shift(); if (v === to) break; for (const n of adj[v]) if (!prev.has(n) && !grid.boundary[n] && occ.buildable(n)) { prev.set(n, v); q.push(n); } } const out = []; for (let v = to; v !== -1; v = prev.get(v)) out.push(v); return out; };
  const road = new Set(path(near(-7 * S, 0), near(7 * S, 0)));
  for (const v of road) edit(v, 'add', () => occ.addRoad(v));
  const side = [...new Set([...road].flatMap((r) => [...adj[r]].filter((n) => !road.has(n) && P[n * 2 + 1] > P[r * 2 + 1] + 0.5)))].sort((a, b) => P[a * 2] - P[b * 2]);
  const built = [];
  for (const v of side) { if (built.some((u) => adj[u].has(v) || [...adj[u]].some((m) => adj[v].has(m)))) continue; const shop = built.length % 2 === 1; if (edit(v, 'add', () => occ.addHouse(v, shop))) { if (!shop) edit(v, 'add', () => occ.addHouse(v, false)); built.push(v); } }
  town.rebuildAll();
  window.porchlight.view.setTerrain();
  return built;
});

/** Camera across the street from the door of the building at vertex v. */
export async function aim(f, v, kind, d = 3.4, up = 2.2) {
  const o = await f.page.evaluate(([v, kind]) => {
    const { data, grid, occ } = window.porchlight, P = grid.positions, b = data.buildings.find((x) => x.kind === kind && x.vertices.includes(v));
    return { x: b.door.x, y: b.door.y, nx: P[b.door.n * 2] - P[b.door.v * 2], ny: P[b.door.n * 2 + 1] - P[b.door.v * 2 + 1], g: occ.groundY(v) };
  }, [v, kind]);
  const l = Math.hypot(o.nx, o.ny);
  await f.view([o.x + (o.nx / l) * d, o.g + up, -o.y - (o.ny / l) * d], [o.x, o.g + 0.4, -o.y]);
  await f.wait(2500);
}

/** A screen point the game's own picking maps to vertex v (searched outward from the vertex's projection). */
export const screenOf = (page, v, y = 0.5) => page.evaluate(([v, y]) => {
  const { project, pick } = window.porchlight, [x0, y0] = project(v, y);
  for (let r = 0; r < 200; r += 6) for (let a = 0; a < 6.3; a += 0.4) { const x = x0 + r * Math.cos(a), yy = y0 + r * Math.sin(a); if (document.elementFromPoint(x, yy)?.tagName === 'CANVAS' && pick(x, yy) === v) return [x, yy]; }
  throw new Error('vertex ' + v + ' is not on screen');
}, [v, y]);
