import { expect, test } from 'vitest'
import { battlePoints, FLAG_CELLS } from './battleground'
import { worldOfYards } from './inside'
import type { GameMap } from './maps'

// The game's maps of Arathi Basin and Darkspear Islands, as the files of build 1.60.1.71139 place them (design/battlegrounds.md).
const maps: GameMap[] = [
  { id: 1461, name: 'Arathi Basin', parent: 1417, level: 'other', continent: null, rect: { minX: 337.5, minY: 102.1, maxX: 1508.3, maxY: 1858.3 }, area: 0 },
  { id: 2524, name: 'Darkspear Islands', parent: 1414, level: 'other', continent: null, rect: { minX: -835.4, minY: 993.8, maxX: 447.9, maxY: 2918.8 }, area: 16606 },
]
const AB = { id: 529, kind: 'pvp' }

test("a base lands where the game's table of points puts it, with the picture the game gave it", () => {
  // The Gold Mine as the game told it in a real match, 59.0 28.2 of map 1461; the table has it at 1178 823 yards of the world.
  const [mine] = battlePoints({ id: 529, map: 1461, p: [[59, 28.2, 16, 'Gold Mine']], f: [] }, AB, maps)
  expect(mine).toMatchObject({ cell: 16, name: 'Gold Mine' })
  const world = worldOfYards(mine!.at)
  expect(Math.abs(world.x - 1178)).toBeLessThan(2)
  expect(Math.abs(world.y - 823)).toBeLessThan(2)
})

test('a flag shows whose it is by the picture the game gives, and one not known as of no side', () => {
  const points = battlePoints({ id: 529, map: 1461, p: [], f: [[50, 50, 137200], [50, 50, 137204], [50, 50, 1]] }, AB, maps)
  expect(points.map((p) => [p.flag, p.cell])).toEqual([['alliance', FLAG_CELLS.alliance], ['horde', FLAG_CELLS.horde], ['none', FLAG_CELLS.none]])
})

test('nothing for another instance, none, a map not known, or a section not as the addon makes it', () => {
  const bg = { id: 529, map: 1461, p: [[59, 28.2, 16, 'Gold Mine']], f: [] }
  expect(battlePoints(bg, { id: 30, kind: 'pvp' }, maps)).toEqual([])
  expect(battlePoints(bg, undefined, maps)).toEqual([])
  expect(battlePoints({ ...bg, map: 1 }, AB, maps)).toEqual([])
  expect(battlePoints('x', AB, maps)).toEqual([])
  expect(battlePoints({ id: 529, map: 1461, p: [[59, 'a', 16], null], f: 3 }, AB, maps)).toEqual([])
})

test("Darkspear Islands' flag in the middle lands where its file puts it", () => {
  // Its row of AreaPOI: -225 1936 yards of the world. In percent of map 2524, as the game would give it.
  const rect = maps[1]!.rect!, x = ((rect.maxY - 1936) / (rect.maxY - rect.minY)) * 100, y = ((rect.maxX - -225) / (rect.maxX - rect.minX)) * 100
  const [flag] = battlePoints({ id: 2997, map: 2524, p: [[x, y, 45, 'Darkspear Flag']], f: [] }, { id: 2997, kind: 'pvp' }, maps)
  const world = worldOfYards(flag!.at)
  expect([Math.round(world.x), Math.round(world.y), flag!.cell]).toEqual([-225, 1936, 45])
})
