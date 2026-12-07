import * as THREE from 'three'
import { deflateSync } from 'node:zlib'
import { afterEach, expect, test, vi } from 'vitest'
import type { Placed } from '../../shared/buildings'
// As in the app's window (web.ts reads window.twinmap as it loads).
;(globalThis as { window?: unknown }).window = { twinmap: {} }
const { Buildings } = await import('./buildings3d')

// A building file as main/buildings.ts writes it: one triangle, no draws, deflated.
function building(): Uint8Array<ArrayBuffer> {
  const head = Buffer.from(JSON.stringify({ vertices: 3, indices: 3, radius: 50, floor: 0, draws: [] }))
  const length = Math.ceil(head.length / 4) * 4,
    body = Buffer.alloc(4 + length + 3 * 12 + 3 * 8 + 3 * 12 + 4 + 8)
  body.writeUInt32LE(head.length, 0)
  head.copy(body, 4)
  return new Uint8Array(deflateSync(body))
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test('a building whose file did not come once is asked again and comes in', async () => {
  let now = 1000_000
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  const list: Placed = { format: 1, placed: [['7', 0, 0, 0, 0, 1, 0]], radius: { '7': 50 } }
  let asked = 0
  vi.stubGlobal('fetch', async (url: string) => {
    if (url.endsWith('/buildings.json')) return new Response(JSON.stringify(list))
    asked++
    // the first time the app is making the map again: an empty answer
    return asked === 1 ? new Response(null, { status: 204 }) : new Response(building())
  })
  const b = new Buildings({} as THREE.WebGLRenderer, new THREE.Plane())
  b.show('kalimdor')
  const camera = new THREE.Vector3(0, 100, 100), target = new THREE.Vector3(),
    step = (): boolean => b.step(camera, target, 1000, 1000, null)
  await vi.waitFor(() => {
    step()
    expect(asked).toBe(1)
  })
  await new Promise((r) => setTimeout(r, 20))
  for (let k = 0; k < 10; k++) step()
  expect(asked).toBe(1) // not asked again at every frame
  expect(b.group.children.length).toBe(0)
  now += 31_000
  step()
  expect(asked).toBe(2)
  await vi.waitFor(() => {
    step()
    expect(b.group.children.length).toBe(1)
  })
})
