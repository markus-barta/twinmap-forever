import { expect, test } from 'vitest'
import { wowheadOf, wowheadUrl } from './wowhead'

test('a page of Wowhead is in its Forever section, for a whole positive number only', () => {
  expect(wowheadUrl({ kind: 'quest', id: 783 })).toBe('https://www.wowhead.com/forever/quest=783')
  expect(wowheadUrl({ kind: 'npc', id: 197 })).toBe('https://www.wowhead.com/forever/npc=197')
  expect(wowheadOf('object', 900)).toEqual({ kind: 'object', id: 900 })
  for (const bad of [0, -3, 1.5, '12', null, undefined]) expect(wowheadOf('item', bad), String(bad)).toBeUndefined()
})
