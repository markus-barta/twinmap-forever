import { expect, test } from 'vitest'
import { BOSS_FACES } from './boss-faces'
import { BOSS_LOOT } from './boss-loot'
import { DUNGEON_PINS } from './dungeon-pins'
import { bossesDone, bossesOn, facePath } from './dungeon-bosses'
import { killedIn } from './inside'
import { NEW_DUNGEON_PINS } from './new-dungeon-pins'

const names = (map: number): string[] => bossesOn(map).flatMap((w) => w.bosses.map((b) => b.name))

test('the bosses of a dungeon, each once, a creature of another fight left out', () => {
  expect(names(36)).toEqual(["Rhahk'Zor", 'Sneed', 'Miner Johnson', 'Gilnid', 'Captain Greenskin', 'Mr. Smite', 'Cookie', 'Edwin VanCleef'])
  for (const map of new Set([...DUNGEON_PINS, ...NEW_DUNGEON_PINS].map((d) => d.map))) {
    const all = bossesOn(map).flatMap((w) => w.bosses.map((b) => `${w.place} ${b.name}`))
    expect(all.length, String(map)).toBeGreaterThan(0)
    expect(new Set(all).size, String(map)).toBe(all.length)
  }
})

test('the wings of a dungeon apart, and a raid with no skulls by its way through', () => {
  expect(bossesOn(189).map((w) => w.place).length).toBe(4)
  expect(names(189)).toContain('Herod')
  for (const raid of [309, 409, 469, 509, 531, 533, 2981, 3052]) expect(names(raid).length, String(raid)).toBeGreaterThan(4)
  expect(names(409)).toContain('Ragnaros')
  expect(bossesOn(1)).toEqual([])
  for (const map of Object.keys(BOSS_LOOT)) expect(names(+map).length, map).toBeGreaterThan(0)
})

test('how many are killed: the rare ones do not count, a fight of another name does', () => {
  const wings = bossesOn(36)
  expect(bossesDone(wings, new Set())).toEqual({ killed: 0, all: 7 })
  expect(bossesDone(wings, killedIn({ map: 36, list: ['Sneed', 'Miner Johnson', "Rhahk'Zor"] }, 36))).toEqual({ killed: 2, all: 7 })
  expect(bossesDone(bossesOn(48), killedIn({ map: 48, list: ['Geilhast'] }, 48)).killed).toBe(1)
})

test('a portrait is Blizzard\'s own, or drawn from the look of the boss, or none', () => {
  expect(facePath('Edwin VanCleef')).toBe('pictures/5875507.png')
  expect(facePath('Herod')).toMatch(/^faces\/\d+\.png$/)
  expect(facePath('Nobody')).toBeNull()
  // The bosses new in Forever have theirs, but for two that are several creatures.
  const without = [2959, 2970, 2974, 2981, 2994, 2998, 2999, 3001, 3039, 3052, 3065].flatMap(names).filter((name) => !facePath(name))
  expect(without).toEqual(['Deathless Guardians', 'Ravasaur Hunters'])
  expect(Object.values(BOSS_FACES).every((n) => Number.isInteger(n) && n !== 0)).toBe(true)
})
