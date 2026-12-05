import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { servedFile } from './tiles'
import { terrainChunks } from './zone-grid'

test("a continent's zones are served from its folder, and nothing beside them", () => {
  const base = join(tmpdir(), 'build')
  expect(servedFile(base, '/azeroth/zones.bin')).toBe(join(base, 'azeroth', 'zones.bin'))
  for (const path of ['/../zones.bin', '/i33/zones.bin', '/azeroth/zones.json']) expect(servedFile(base, path), path).toBeNull()
})

// A world of one block (the first), its terrain file 1: each chunk at the height given (by its column and row), no liquid.
function world(height: (x: number, y: number) => number): { wdt: Buffer; read: (file: number) => Buffer | null } {
  const maid = Buffer.alloc(64 * 64 * 32)
  maid.writeUInt32LE(1, 0)
  const wdt = Buffer.concat([Buffer.from('DIAM', 'latin1'), Buffer.from(new Uint32Array([maid.length]).buffer), maid])
  const chunks: Buffer[] = []
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const header = Buffer.alloc(128), heights = Buffer.alloc(145 * 4)
    header.writeUInt32LE(x, 4), header.writeUInt32LE(y, 8), header.writeUInt32LE(7, 0x34), header.writeFloatLE(height(x, y), 0x70)
    const sub = Buffer.concat([Buffer.from('TVCM', 'latin1'), Buffer.from(new Uint32Array([heights.length]).buffer), heights])
    const body = Buffer.concat([header, sub])
    chunks.push(Buffer.concat([Buffer.from('KNCM', 'latin1'), Buffer.from(new Uint32Array([body.length]).buffer), body]))
  }
  const adt = Buffer.concat(chunks)
  return { wdt, read: (file) => (file === 1 ? adt : null) }
}

test('under a floor the ground is no land, nor a narrow piece out in the void (Zephras Isle)', () => {
  // A plain at 1.5 yards; on it an island of 6 x 6 chunks at 700 with a ledge at 30 beside it, a seam 2 chunks wide at
  // 900, and an islet of 5 x 5 at 300.
  const height = (x: number, y: number): number =>
    x >= 2 && x <= 7 && y >= 2 && y <= 7 ? 700 : x === 8 && y <= 7 ? 30 : (x === 11 || x === 12) && y <= 8 ? 900 : x >= 10 && x <= 14 && y >= 10 && y <= 14 ? 300 : 1.5
  const { wdt, read } = world(height)
  const land = (floor?: number): number[][] => {
    const out: number[][] = []
    terrainChunks(wdt, read, (i, area, water) => !water && out.push([i % 1024, Math.floor(i / 1024), area]), floor)
    return out
  }
  expect(land()).toHaveLength(256) // a continent's ground over the sea, as before
  const kept = land(50)
  expect(kept).toHaveLength(36 + 25)
  expect(kept.every(([x, y, area]) => area === 7 && height(x!, y!) >= 300)).toBe(true)
})
