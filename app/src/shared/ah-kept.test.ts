import { expect, test } from 'vitest'
import { ahKeptFrom, houseKey, remember, RECENT_MAX, sameSearch, saveSearch, toggleStar, type Search } from './ah-kept'
import { keep, keptFrom } from './kept'

const herbs: Search = { typed: '', category: '7.9', minLevel: '', maxLevel: '', quality: '', minPrice: '', maxPrice: '' }
const swords: Search = { ...herbs, typed: 'sword', category: null, quality: '2' }

test('each house keeps its own, and what comes back is what was kept, checked', () => {
  const all = { 'EU-111': { saved: [{ name: 'Herbs', ...herbs }], recent: [{ typed: 'arcanist', at: 5 }], stars: ['14047', '6567:12718'] }, 'EU-117': { saved: [], recent: [], stars: ['18358'] } }
  expect(ahKeptFrom(JSON.stringify(all))).toEqual(all)
  expect(houseKey({ region: 'EU', ruleset: 2, side: 'A' })).toBe('EU-111')
  expect(ahKeptFrom(null)).toEqual({})
  expect(ahKeptFrom('junk')).toEqual({})
  expect(ahKeptFrom(JSON.stringify({ 'not a house': { stars: ['1'] }, 'US-5': { saved: [{ name: ' ' }, { name: 'x', typed: 3 }, 7], recent: [{ typed: 'ok' }, { typed: 'ok', at: 1 }], stars: ['12', 'bad', '12', 9] } }))).toEqual({
    'US-5': { saved: [{ name: 'x', ...herbs, category: null }], recent: [{ typed: 'ok', at: 1 }], stars: ['12'] },
  })
  // Kept by the app beside the route and the pins, and changed by a screen like them.
  const kept = keep(keptFrom(null), 'auction', all)
  expect(kept.auction).toEqual(all)
  expect(keptFrom(JSON.parse(JSON.stringify(kept))).auction).toEqual(all)
})

test('a recent search goes on top, once, and the last 30 stay', () => {
  let recent = remember([], 'black lotus', 1)
  recent = remember(recent, ' arcanist ', 2)
  expect(remember(recent, 'a', 3), 'one letter is not a search').toBe(recent)
  expect(remember(recent, 'Black Lotus', 4)).toEqual([{ typed: 'Black Lotus', at: 4 }, { typed: 'arcanist', at: 2 }])
  for (let i = 0; i < 40; i++) recent = remember(recent, `item ${i}`, 10 + i)
  expect(recent.length).toBe(RECENT_MAX)
  expect(recent[0]!.typed).toBe('item 39')
})

test('a search is saved with a name, the same name takes the new one; a star goes on and off', () => {
  let saved = saveSearch([], 'Herbs', herbs)
  saved = saveSearch(saved, 'Green swords ', swords)
  expect(saveSearch(saved, '  ', swords)).toBe(saved)
  expect(saved.map((s) => s.name)).toEqual(['Herbs', 'Green swords'])
  expect(saveSearch(saved, 'Herbs', swords).map((s) => sameSearch(s, swords))).toEqual([true, true])
  expect(sameSearch(swords, { ...swords, typed: 'sword ' })).toBe(true)
  expect(sameSearch(swords, { ...swords, quality: '' })).toBe(false)
  expect(toggleStar(toggleStar(['1'], '2'), '1')).toEqual(['2'])
})
