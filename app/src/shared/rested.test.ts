import { expect, test } from 'vitest'
import { restedNow, restOf, restsFrom, type Rest } from './rested'

const HOUR = 3_600_000
const rest: Rest = { level: 24, xp: 5000, max: 20_000, rested: 2000, resting: true, at: 0 }

test('logged out in an inn, 5% of a level every eight hours; a quarter of it elsewhere', () => {
  expect(restedNow(rest, 0, false)).toBeCloseTo(0.1)
  expect(restedNow(rest, 8 * HOUR, false)).toBeCloseTo(0.15)
  expect(restedNow({ ...rest, resting: false }, 32 * HOUR, false)).toBeCloseTo(0.15)
})

test('a level and a half at most, unless the game told more', () => {
  expect(restedNow(rest, 1000 * HOUR, false)).toBe(1.5)
  expect(restedNow({ ...rest, rested: 34_000 }, 1000 * HOUR, false)).toBe(1.7)
})

test('nothing is gained in game, nor when the clock went back', () => {
  expect(restedNow(rest, 80 * HOUR, true)).toBeCloseTo(0.1)
  expect(restedNow(rest, -80 * HOUR, false)).toBeCloseTo(0.1)
})

test('what the game tells is kept, but at the level cap; a file that is not ours is left out', () => {
  expect(restOf({ level: 24, xp: 5000, max: 20_000, rested: 2000, resting: true }, 0)).toEqual(rest)
  expect(restOf({ level: 24, xp: 5000, max: 20_000 }, 7)).toEqual({ ...rest, rested: 0, resting: false, at: 7 })
  expect(restOf({ level: 60 }, 0)).toBeNull()
  expect(restsFrom({ 'Ann Lee': rest, Bob: { level: 3 }, Cid: null, Dee: { ...rest, at: 'x' } })).toEqual({ 'Ann Lee': rest })
  expect(restsFrom([1])).toEqual({})
})
