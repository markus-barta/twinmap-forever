import * as THREE from 'three'
import { expect, test } from 'vitest'
// As in the app's window (web.ts reads window.twinmap as it loads).
;(globalThis as { window?: unknown }).window = { twinmap: {} }
const { Controls, Terrain, landOf } = await import('./terrain3d')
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

test('the land of a world over a void: what has a zone, and the lakes it closes in; not the void, nor a seam out in it', () => {
  // 6 x 6 chunks: an island of zone 7 with a lake (0) in it, and a seam of no zone out in the void.
  const zones = new Uint16Array([
    0, 0, 0, 0, 0, 0,
    0, 7, 7, 7, 0, 0,
    0, 7, 0, 7, 0, 0,
    0, 7, 7, 7, 0, 0,
    0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0,
  ])
  expect([...landOf(zones)]).toEqual([
    0, 0, 0, 0, 0, 0,
    0, 1, 1, 1, 0, 0,
    0, 1, 1, 1, 0, 0,
    0, 1, 1, 1, 0, 0,
    0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0,
  ])
})

// What MapControls asks of its canvas, and two fingers put on it: the distance of the view after each move of theirs.
function pinch(from: [number, number], moves: [number, number][]): number[] {
  const canvas = Object.assign(new EventTarget(), { style: {}, clientWidth: 800, clientHeight: 600, setPointerCapture() {}, releasePointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) })
  Object.assign(canvas, { ownerDocument: canvas, getRootNode: () => canvas })
  const camera = new THREE.PerspectiveCamera()
  camera.position.set(0, 100, 100)
  const controls = new Controls(camera, canvas as unknown as HTMLElement)
  const tell = (type: string, pointerId: number, x: number): void => void canvas.dispatchEvent(Object.assign(new Event(type), { pointerId, pointerType: 'touch', pageX: x, pageY: 300, clientX: x, clientY: 300 }))
  from.forEach((x, id) => tell('pointerdown', id, x))
  return moves.map((to) => {
    to.forEach((x, id) => tell('pointermove', id, x))
    return Math.round(camera.position.distanceTo(controls.target))
  })
}

test('two fingers that meet on one point leave the view where it was, and zoom it again as they part', () => {
  expect(pinch([400, 500], [[400, 450]])).toEqual([283]) // half as far apart, twice as far away
  expect(pinch([400, 500], [[400, 450], [400, 400], [400, 400]])).toEqual([283, 283, 283])
  expect(pinch([400, 400], [[400, 400], [400, 450], [400, 500]])).toEqual([141, 141, 71])
})
