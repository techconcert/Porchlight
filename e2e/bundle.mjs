// The game as a bundle that keeps the dev handle (window.porchlight), served from memory: the swarm's sessions load it instead of Vite's dev server.
// One file per source module under its own name, not minified, so stacks and the `/src/...` imports of the page-side checks read as they do on the dev server.
import { build } from 'vite';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, resolve, normalize, join } from 'node:path';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.ts': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webm': 'audio/webm', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };

export async function serveBundle(outDir, port) {
  const root = resolve(new URL('..', import.meta.url).pathname), THREE = 'node_modules/.vite/deps/three';
  await build({
    root, logLevel: 'warn', define: { 'import.meta.env.DEV': 'true' },
    build: {
      outDir, emptyOutDir: true, minify: false, modulePreload: false, chunkSizeWarningLimit: 5000,
      rollupOptions: {
        preserveEntrySignatures: 'exports-only',
        input: { index: resolve(root, 'index.html'), [THREE]: resolve(root, 'node_modules/three/build/three.module.js'), 'src/qa/meshcheck': resolve(root, 'src/qa/meshcheck.ts'), 'src/grid/terrain': resolve(root, 'src/grid/terrain.ts') },
        output: { preserveModules: true, preserveModulesRoot: root, entryFileNames: (c) => (/three\.module$/.test(c.name) ? `${THREE}.js` : `${c.name}${c.facadeModuleId?.endsWith('.ts') ? '.ts' : '.js'}`) },
      },
    },
  });
  const files = new Map();
  const server = createServer((req, res) => {
    let path = normalize(decodeURIComponent(req.url.split('?')[0]));
    if (path === '/') path = '/index.html';
    let body = files.get(path);
    try { body ??= readFileSync(join(outDir, path)); } catch { res.writeHead(404); return res.end(); }
    files.set(path, body);
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'cache-control': 'max-age=3600' });
    res.end(body);
  });
  await new Promise((done, fail) => server.once('error', fail).listen(port, done));
  return { close: () => new Promise((done) => { server.closeAllConnections(); server.close(done); }) };
}
