import { expect, test } from 'vitest'
import { runFor } from './demo-run'

test('the session of the side, by level, the edges in the lower one', () => {
  const runs = (side: string) => [1, 20, 21, 40, 41, 60].map((level) => runFor({ side, level }))
  expect(runs('H')).toEqual(['horde-20', 'horde-20', 'horde-40', 'horde-40', 'horde-60', 'horde-60'])
  expect(runs('A')).toEqual([null, null, 'alliance-40', 'alliance-40', 'alliance-60', 'alliance-60'])
})

test('no side told: the session of Castor, never one of the other side', () => {
  for (const level of [10, 30, 60]) expect(runFor({ level })).toBeNull()
  expect(runFor({ side: 'N', level: 30 })).toBeNull()
})
