import { expect, test } from 'vitest'
import { friendsFrom } from './friends'

test('the friends as the addon tells them, each once', () => {
  expect(friendsFrom({ list: [{ n: 'Maelis Dawnbrook', c: 'DRUID', v: 34, z: 'Duskwood', s: 'A' }, { n: 'Orrin Stagg', s: 'B' }, { n: 'Orrin Stagg', v: 31 }] })).toEqual([
    { name: 'Maelis Dawnbrook', cls: 'DRUID', level: 34, zone: 'Duskwood', state: 'away' },
    { name: 'Orrin Stagg', level: 31 },
  ])
})

test('no one online is not nothing told, and what is not a friend is left out', () => {
  expect(friendsFrom({ list: [] })).toEqual([])
  for (const odd of [undefined, null, 'x', [], {}]) expect(friendsFrom(odd)).toBeNull()
  expect(friendsFrom({ list: [null, 3, {}, { n: '' }, { n: 'A', c: 4, v: 'x', z: '', s: 'Z' }] })).toEqual([{ name: 'A' }])
})
