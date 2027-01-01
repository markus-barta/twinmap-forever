import { expect, test } from 'vitest'
import { unknownKinds } from './demo-fixed'

test('a kind the page does not know is told, as the fishing group "chest" of old data', () => {
  expect(unknownKinds([{ layers: ['fishing'], kind: 'firefin' }, { layers: ['fishing'] }, { layers: ['ore'], kind: 'copper' }, { layers: ['herbs'], kind: 'Silverleaf' }, { layers: ['lockpicking'], kind: 'Mossy Footlocker' }, { layers: ['vendors', 'trainers'], trains: 'Cooking' }])).toEqual([])
  expect(unknownKinds([{ layers: ['fishing'], kind: 'chest' }, { layers: ['fishing'], kind: 'chest' }, { layers: ['trainers'], trains: 'juggling' }])).toEqual(['fishing:chest', 'trainers:juggling'])
})
