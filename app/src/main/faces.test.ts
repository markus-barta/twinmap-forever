import { expect, test } from 'vitest'
import { BOSS_FACES } from '../shared/boss-faces'
import { cameraOf, faceAsked, faceFile, hollow, painted } from './faces'
import type { MadePiece } from './props'

// A square of two triangles facing the eye, two yards before it, in the axes of the 3D view (x = -y, y = z, z = -x of the file).
const square = (away: number, half: number, texture: number, blend = 0, opacity = 1): MadePiece => ({
  piece: { points: 4, indices: 6, texture, kind: 'dxt1', blend, flags: 1, opacity },
  data: [[-half, -half, 0, 1], [half, -half, 1, 1], [half, half, 1, 0], [-half, half, 0, 0]].flatMap(([y, z, u, v]) => [-y!, z!, away, 0, 0, -1, u!, v!]),
  idx: [0, 1, 2, 0, 2, 3],
})
const plain = (...rgba: number[]) => ({ width: 1, height: 1, rgba: new Uint8Array(rgba) })
const pictures: Record<number, ReturnType<typeof plain>> = { 1: plain(200, 0, 0, 255), 2: plain(0, 0, 200, 255), 3: plain(0, 0, 200, 0) }
const view = { eye: [0, 0, 0] as [number, number, number], at: [-1, 0, 0] as [number, number, number], half: 1 }
const at = (c: { width: number; rgba: Uint8Array } | null, x: number, y: number): number[] => [...c!.rgba.subarray((y * c!.width + x) * 4, (y * c!.width + x) * 4 + 4)]
const paint = (...pieces: MadePiece[]) => painted(pieces, undefined, view, (id) => pictures[id] ?? null)

test('what is nearer hides what is behind, whatever comes first, and around it nothing is painted', () => {
  for (const both of [[square(2, 0.5, 1), square(3, 2, 2)], [square(3, 2, 2), square(2, 0.5, 1)]]) {
    const c = paint(...both)
    expect([c!.width, c!.height]).toEqual([128, 64])
    expect(at(c, 64, 32)).toEqual([200, 0, 0, 255])
    expect(at(c, 64, 14)).toEqual([0, 0, 200, 255])
    expect(at(c, 20, 32)).toEqual([0, 0, 0, 0])
  }
})

test('a hole cut in a picture shows what is behind it; what is half seen through is mixed', () => {
  expect(at(paint(square(2, 0.5, 3, 1), square(3, 2, 1)), 64, 32)).toEqual([200, 0, 0, 255])
  expect(at(paint(square(2, 0.5, 2, 2, 0.5), square(3, 2, 1)), 64, 32)).toEqual([100, 0, 100, 255])
})

test('a portrait cut at its top with nothing at its foot is told from one of a head, or of one in the middle', () => {
  const rows = (shown: (y: number) => boolean) => ({ width: 128, height: 64, rgba: new Uint8Array(128 * 64 * 4).map((_, i) => (i % 4 === 3 && shown(Math.floor(i / 512)) ? 255 : 0)) })
  expect(hollow(rows((y) => y < 40))).toBe(true)
  expect(hollow(rows((y) => y > 5))).toBe(false)
  expect(hollow(rows((y) => y > 20 && y < 40))).toBe(false)
  expect(hollow(rows(() => true))).toBe(false)
})

test('nothing in view is no portrait', () => {
  expect(paint(square(-2, 1, 1))).toBeNull()
  expect(paint()).toBeNull()
})

test('only the looks of bosses are drawn', () => {
  const look = -Object.values(BOSS_FACES).find((n) => n < 0)!
  expect(faceAsked(`/faces/${look}.png`)).toBe(look)
  expect(faceAsked('/faces/../x.png')).toBeNull()
  expect(faceFile('base', look)).toMatch(/faces.1-\d+\.png$/)
  expect(faceFile('base', 1)).toBeNull()
  expect(cameraOf(Buffer.alloc(16))).toBeNull()
})
