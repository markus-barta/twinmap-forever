import { expect, test } from 'vitest'
import { DUNGEON_PINS } from './dungeon-pins'
import { DUNGEON_ROUTES } from './dungeon-routes'
import { nameOfBoss } from './inside'
import { MORE_BOSS_PINS } from './more-boss-pins'
import { NEW_DUNGEON_PINS } from './new-dungeon-pins'

const pins = [...DUNGEON_PINS, ...NEW_DUNGEON_PINS]

test('every route is of a dungeon the map shows, and lies on it', () => {
  expect(DUNGEON_ROUTES).toHaveLength(43)
  for (const r of DUNGEON_ROUTES) {
    // The raids have no pins of ours: their routes show with discs of their own, and nothing to hold them to here.
    const here = pins.filter((p) => p.map === r.map)
    if (!here.length) continue
    // A floor laid with the wrong rectangle or the wrong fit lands far out of the dungeon.
    const [u1, v1, u2, v2] = here.reduce((a, d) => [Math.min(a[0], d.bounds[0]), Math.min(a[1], d.bounds[1]), Math.max(a[2], d.bounds[2]), Math.max(a[3], d.bounds[3])], [Infinity, Infinity, -Infinity, -Infinity])
    for (const line of r.lines) {
      expect(line.at.length % 2, r.key).toBe(0)
      expect(line.at.length, r.key).toBeGreaterThanOrEqual(4)
      for (let i = 0; i < line.at.length; i += 2) {
        const out = Math.max(u1 - line.at[i]!, line.at[i]! - u2, v1 - line.at[i + 1]!, line.at[i + 1]! - v2)
        expect(out, `${r.key}: a point ${Math.round(out)} yards out of the dungeon`).toBeLessThan(250)
      }
    }
    expect(r.lines.some((l) => !l.side), r.key).toBe(true)
    expect(r.stops.length, r.key).toBeGreaterThan(0)
  }
})

test('the bosses of the routes stand where our skulls are', () => {
  const off: number[] = []
  for (const r of DUNGEON_ROUTES) {
    const skulls = pins.filter((p) => p.map === r.map).flatMap((p) => p.bosses)
    for (const [, name, u, v] of r.stops) {
      const skull = skulls.find((b) => nameOfBoss(b[0]) === nameOfBoss(name))
      if (skull) off.push(Math.hypot(skull[1] - u, skull[2] - v))
    }
  }
  off.sort((a, b) => a - b)
  expect(off.length).toBeGreaterThan(200)
  expect(off[off.length >> 1]).toBeLessThan(20) // 15.6 yards with Forever Dungeon Routes 1.4.0
  expect(off[Math.floor(off.length * 0.75)]).toBeLessThan(50)
})

test('the Deadmines: from the door to VanCleef, on two floors, Miner Johnson a rare on a side way', () => {
  const r = DUNGEON_ROUTES.find((r) => r.key === 'deadmines')!, door = DUNGEON_PINS.find((p) => p.map === 36)!.entrance!
  expect(r.rough).toBeUndefined()
  expect(r.stops.filter((s) => s[0] !== 'rare').map((s) => s[1])).toEqual(["Rhahk'Zor", "Sneed's Shredder", 'Gilnid', 'Mr. Smite', 'Captain Greenskin', 'Cookie', 'Edwin VanCleef'])
  expect(r.stops.find((s) => s[1] === 'Miner Johnson')?.[0]).toBe('rare')
  expect(r.lines.filter((l) => l.side)).toHaveLength(2)
  const start = r.lines.find((l) => !l.side)!.at
  expect(Math.hypot(start[0]! - door[0], start[1]! - door[1])).toBeLessThan(60)
  // The dungeons Forever added are told approximate, as the addon tells them.
  expect(DUNGEON_ROUTES.find((r) => r.key === 'hallofthanes')?.rough).toBe(true)
})

test('the raids of 9 December 2026: every stop has its skull, named as the skull is and near enough for the number to go on it', () => {
  for (const [key, map, bosses] of [['hyjalsummit', 2981, 13], ['barrowdeeps', 3052, 9]] as const) {
    const r = DUNGEON_ROUTES.find((r) => r.key === key)!, skulls = MORE_BOSS_PINS.filter((p) => p[0] === map)
    expect(r.map).toBe(map)
    expect(r.stops.map((s) => s[1]).sort()).toEqual(skulls.map((s) => s[1]).sort())
    expect(r.stops).toHaveLength(bosses)
    for (const [, name, u, v] of r.stops) {
      const skull = skulls.find((s) => s[1] === name)!
      expect(Math.hypot(skull[2] - u, skull[3] - v), name).toBeLessThan(80) // Map.svelte puts the number on a skull within 150
    }
  }
  // Hyjal Summit: the open air is its last level, the ways through the caves are on the one before (wayShown in inside.ts).
  const hyjal = DUNGEON_ROUTES.find((r) => r.key === 'hyjalsummit')!
  expect(hyjal.lines.map((l) => l.level)).toEqual([1, 1, 1, 0, 1, 0])
  // The three wings leave from Bandalar's platform.
  const bandalar = hyjal.lines[0]!.at.slice(-2)
  expect([1, 2, 4].map((i) => hyjal.lines[i]!.at.slice(0, 2))).toEqual([bandalar, bandalar, bandalar])
})

test('Blackmaw Hold: Withermaw has its skull and its stop at the east end of its cave, where the players kill it', () => {
  const skull = NEW_DUNGEON_PINS.find((p) => p.map === 2974)!.bosses.find((b) => b[0] === 'Withermaw')!
  const stop = DUNGEON_ROUTES.find((r) => r.key === 'blackmawhold')!.stops.find((s) => s[1] === 'Withermaw')!
  // The median of the 51 sure kills the players shared, 21 November to 12 December 2026; the addon's stop was 232 yards west.
  expect(Math.hypot(skull[1] - 13691, skull[2] - 13348)).toBeLessThan(5)
  expect([stop[2], stop[3]]).toEqual([skull[1], skull[2]])
  // The line goes to it, not to the west end of the cave, where the addon has it.
  const points = DUNGEON_ROUTES.find((r) => r.key === 'blackmawhold')!.lines.flatMap((l) => Array.from({ length: l.at.length / 2 }, (_, i) => [l.at[2 * i]!, l.at[2 * i + 1]!] as const))
  expect(points).toContainEqual([skull[1], skull[2]])
  expect(Math.min(...points.map(([u, v]) => Math.hypot(u - 13459.8, v - 13405)))).toBeGreaterThan(60)
})
