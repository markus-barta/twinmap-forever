// What Cloudflare runs: the worker and its Durable Object, and nothing else. The runtime takes no number or set among what
// the main file exports, and index.ts exports some for its tests.
export { Counter } from './character.ts'
export { default } from './index.ts'
