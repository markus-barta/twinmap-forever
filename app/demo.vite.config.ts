// The live demo of the site (M31): the window's page alone, built for a browser, in out/demo. Its own mode makes web.ts
// load demo.ts in place of the phone's link to the app; every path is relative, so the site can put it in any folder.
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { fileURLToPath } from 'node:url'

// The app's search and ways on foot run in the demo's worker (renderer/src/demo-worker.ts): what they take from Node is
// given by renderer/src/demo-node.ts.
const node = fileURLToPath(new URL('src/renderer/src/demo-node.ts', import.meta.url))
const NODE = ['fs', 'path', 'zlib', 'os', 'child_process', 'worker_threads']

export default defineConfig({
  root: 'src/renderer',
  base: './',
  mode: 'demo',
  plugins: [svelte()],
  resolve: { alias: NODE.flatMap((name) => [{ find: `node:${name}`, replacement: node }, { find: name, replacement: node }]).map((a) => ({ ...a, find: new RegExp(`^${a.find}$`) })) },
  worker: { format: 'es' },
  build: {
    outDir: '../../out/demo',
    emptyOutDir: true,
    target: 'es2022', // the page waits for its language and look at the top of main.ts
  },
})
