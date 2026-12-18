import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import type { Placed } from '../shared/buildings'
import { BUILDINGS_FOLDER, buildingsMade, makeBuildings } from './buildings'
import { madeDamaged } from './damage'

// a chunk of a game file: its tag written backwards, its size, its data
const chunk = (tag: string, data: Buffer): Buffer => Buffer.concat([Buffer.from([...tag].reverse().join(''), 'latin1'), Buffer.from(new Uint32Array([data.length]).buffer), data])
// where a building stands: its file, its number in the world, and that it is named by number
const entry = (file: number, i: number): Buffer => {
  const b = Buffer.alloc(64)
  b.writeUInt32LE(file, 0), b.writeUInt32LE(i, 4), b.writeUInt16LE(8, 56)
  return b
}
// a building of one room with one triangle, and a texture
const building = (room: number, texture: number): Buffer => {
  const head = Buffer.alloc(64), material = Buffer.alloc(64)
  head.writeUInt32LE(1, 4), material.writeUInt32LE(texture, 12)
  return Buffer.concat([chunk('MOHD', head), chunk('GFID', Buffer.from(new Uint32Array([room]).buffer)), chunk('MOMT', material)])
}
const batch = Buffer.alloc(24)
batch.writeUInt16LE(3, 16)
const ROOM = chunk('MOGP', Buffer.concat([Buffer.alloc(68), chunk('MOVT', Buffer.from(new Float32Array([0, 0, 0, 9, 0, 0, 0, 9, 0]).buffer)), chunk('MOVI', Buffer.from(new Uint16Array([0, 1, 2]).buffer)), chunk('MOBA', batch)]))

test('a damaged file of the game leaves out what it is for and nothing else, until it is mended', () => {
  const folder = mkdtempSync(join(tmpdir(), 'twinmap-damage-')), dir = join(folder, BUILDINGS_FOLDER)
  const files: Record<number, Buffer> = { 100: building(101, 0), 101: ROOM, 200: building(101, 0), 300: building(101, 900), 400: building(101, 900), 900: Buffer.from('not a picture') }
  const world = [{ name: 'azeroth', wdt: chunk('MODF', Buffer.concat([100, 200, 300, 400].map(entry))) }]
  // as the worker reads them (tiles-worker.ts)
  const run = (bad: number[]): { read: number[]; placed: string[] } => {
    const damaged = new Set<number>(), read: number[] = []
    makeBuildings(world, (id) => (read.push(id), bad.includes(id) ? (damaged.add(id), null) : (files[id] ?? null)), folder, undefined, undefined, damaged)
    return { read, placed: (JSON.parse(readFileSync(join(folder, 'azeroth', 'buildings.json'), 'utf8')) as Placed).placed.map(([name]) => name) }
  }
  // a building damaged, and a texture two others share
  expect(run([200, 900]).placed).toEqual(['100', '300', '400'])
  expect(madeDamaged(dir)).toBe(true)
  expect(buildingsMade(folder, ['azeroth']), 'the next start tries again').toBe(false)
  // the next start, the texture mended: what was whole is not read again
  const second = run([200])
  expect(second.placed).toEqual(['100', '300', '400'])
  expect(second.read).not.toContain(100)
  expect(second.read).toEqual(expect.arrayContaining([200, 300, 400, 900]))
  // all mended
  const third = run([])
  expect(third.placed).toEqual(['100', '200', '300', '400'])
  expect(third.read).not.toContain(300)
  expect(buildingsMade(folder, ['azeroth'])).toBe(true)
  expect(existsSync(join(dir, 'damaged.json'))).toBe(false)
})
