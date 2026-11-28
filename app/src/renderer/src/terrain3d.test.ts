import * as THREE from 'three'
import { expect, test } from 'vitest'
// As in the app's window (web.ts reads window.twinmap as it loads).
;(globalThis as { window?: unknown }).window = { twinmap: {} }
const { Terrain } = await import('./terrain3d')
type Terrain = InstanceType<typeof Terrain>

// A Terrain without its canvas: only what turn() moves.
function terrain(): { turn: Terrain['turn']; controls: { enabled: boolean; enableRotate: boolean }; turning: ((now: number) => void) | null } {
  const t = Object.create(Terrain.prototype)
  t.camera = new THREE.PerspectiveCamera()
  t.camera.position.set(0, 100, 100)
  t.controls = { enabled: true, enableRotate: true, target: new THREE.Vector3(), getPolarAngle: () => 0.9, getAzimuthalAngle: () => 0 }
  return t
}

test('after turning straight down the right button still tilts the view', async () => {
  const t = terrain()
  const turned = t.turn(0, 0)
  expect(t.controls.enabled).toBe(false)
  t.turning!(performance.now() + 1000)
  await turned
  expect(t.controls.enabled).toBe(true)
  expect(t.controls.enableRotate).toBe(true)
})
