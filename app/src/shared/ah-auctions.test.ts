import { expect, test } from 'vitest'
import type { Listing } from './ah'
import { auctionsAt, myAuctions, standing } from './ah-auctions'
import type { Sheets } from './sheet'

const sheet = (auctions: unknown): Sheets[string] => ({ code: 'c', rev: 1, pieces: { auctions }, at: {} })
const at = (snapshot: string, items: Listing['items']): Listing => ({ region: 'eu', house: 111, name: '', snapshot, items })
const STORMWIND = { region: 'EU', rs: 'Normal', side: 'A' }
const READ = 1796345507 // seconds of the server, 4 December 2026 00:51:47 UTC

// As the addon read them in the game (design/bnet/catalogo.md): buyout is the price of the whole lot.
const sheets: Sheets = {
  'Catubbio Sucameli': sheet({
    A: { at: READ, h: STORMWIND, a: [[418647041, 19933, 2, 2293, 1062], [418644763, 7910, 1, 6098, 1054], [419305769, 6567, 1, 5000, 43200, 'item:6567:::::::::::1:1:12718:1:28:5242']] },
    N: { at: READ, h: { ...STORMWIND, nh: true }, a: [] },
  }),
  'Padre Gaetano': sheet({ A: { at: READ, h: { region: 'EU' }, a: [[1, 2589, 1, 10, 100]] } }), // no ruleset told: no house
  Nobody: sheet('nonsense'),
}

test('the auctions of each house as the addon read them, the price of one rounded as the bucket rounds a lot', () => {
  const { auctions, reads } = myAuctions(sheets)
  expect(auctions.map((a) => [a.who, a.id, a.key, a.n, a.each, a.house, a.ends - a.read])).toEqual([
    ['Catubbio Sucameli', 418647041, '19933', 2, 1147, 111, 1_062_000],
    ['Catubbio Sucameli', 418644763, '7910', 1, 6098, 111, 1_054_000],
    ['Catubbio Sucameli', 419305769, '6567:12718', 1, 5000, 111, 43_200_000],
  ])
  expect(reads.map((r) => [r.who, r.house, r.read])).toEqual([['Catubbio Sucameli', 111, READ * 1000], ['Catubbio Sucameli', 117, READ * 1000]])
})

test('undercut by the lots cheaper than one, with one copper under the lowest to be first again; the lowest otherwise', () => {
  const listing = at('2026-12-04T00:17:00Z', { 19933: [[1100, 3], [1147, 2], [1180, 1]], 7910: [[6098, 1]], '6567:12718': [[4000, 1]], '6567:1': [[10, 1]] })
  const [blood, ruby, axe] = auctionsAt(myAuctions(sheets).auctions, listing)
  expect(standing(blood!, listing)).toEqual({ lowest: 1100, below: [[1100, 3]], pieces: 3, again: 1099 })
  expect(standing(ruby!, listing)).toEqual({ lowest: 6098, below: [], pieces: 0, again: null }) // its own lot only
  expect(standing(axe!, listing).again).toBe(3999) // its own kind only: a cheaper other kind does not count
  // With no link, every kind of the item counts; none on sale (put up after the prices were taken): the lowest.
  expect(standing({ item: 6567, key: '6567', each: 50 }, listing)).toMatchObject({ lowest: 10, pieces: 1, again: 9 })
  expect(standing({ item: 1, key: '1', each: 50 }, listing)).toEqual({ lowest: undefined, below: [], pieces: 0, again: null })
})

test('only the auctions of the house of the listing still on sale when its prices were taken', () => {
  const { auctions } = myAuctions(sheets)
  expect(auctionsAt(auctions, at('2026-12-04T01:17:00Z', {})).map((a) => a.id)).toEqual([419305769]) // the others ended at 01:09
  expect(auctionsAt(auctions, { ...at('2026-12-04T00:17:00Z', {}), house: 117 })).toEqual([])
})
