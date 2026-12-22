// The live demo of the site (M31): the window's page alone, built for a browser, in out/demo. Its own mode makes web.ts
// load demo.ts in place of the phone's link to the app; every path is relative, so the site can put it in any folder.
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { fileURLToPath } from 'node:url'

// The app's search, ways on foot and prices run in the demo's worker (renderer/src/demo-worker.ts): what they take from Node is
// given by renderer/src/demo-node.ts.
const node = fileURLToPath(new URL('src/renderer/src/demo-node.ts', import.meta.url))
const NODE = ['fs', 'path', 'zlib', 'os', 'child_process', 'worker_threads', 'crypto']

// Where the page may ask and take pictures from, beyond its own folder: our server, the prices of its
// auction house and Blizzard's pictures, for the visitor's own character (M32). The app's page asks nobody (index.html).
const server = process.env.VITE_CHARACTERS ?? 'https://api.twinmap.app/character'
const reach = {
  name: 'demo-reach',
  transformIndexHtml: (html: string) =>
    html.replace("img-src 'self'", "img-src 'self' https://render.worldofwarcraft.com").replace("connect-src 'self'", `connect-src 'self' ${new URL(server).origin} https://prices.twinmap.app`),
}

export default defineConfig({
  root: 'src/renderer',
  base: './',
  mode: 'demo',
  plugins: [svelte(), reach],
  resolve: { alias: NODE.flatMap((name) => [{ find: `node:${name}`, replacement: node }, { find: name, replacement: node }]).map((a) => ({ ...a, find: new RegExp(`^${a.find}$`) })) },
  worker: { format: 'es' },
  build: {
    outDir: '../../out/demo',
    emptyOutDir: true,
    target: 'es2022', // the page waits for its language and look at the top of main.ts
  },
})
