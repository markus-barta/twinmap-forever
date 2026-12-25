import { expect, test } from 'vitest'
import * as ah from './ah'
import { ahItems, categoriesOf, chartDays, dayOfHours, nextScans, historyOf, withListing, gameAhNames, houseFrom, houseNumber, houseOf, listingFrom, nameRank, oneApart, priceOf, priceScale, search, typical, type AhNames, type Listing } from './ah'
import type { ItemFacts } from './items'
import { gameFolderFrom, openClientFiles, registryInstallPath } from '../main/client-files'
import { sentKeys } from '../main/keys'

test('the house comes from the region, the ruleset in any language of the game and the side, and the neutral town wins', () => {
  const at = (hints: Parameters<typeof houseOf>[0]): number | null => {
    const h = houseOf(hints)
    return h && houseNumber(h)
  }
  expect(at({ region: 'EU', rs: 'Normal', side: 'A' })).toBe(111)
  expect(at({ region: 'EU', rs: 'Normal', side: 'A', nh: true })).toBe(117)
  expect(at({ region: 'US', rs: 'Normal', side: 'H' })).toBe(114)
  expect(at({ region: 'EU', rs: 'Rollenspiel (PvP)', side: 'H' })).toBe(124)
  expect(at({ region: 'KR', rs: '롤플레이', side: 'A' })).toBe(119)
  expect(at({ region: 'eu', rs: 'jcj', side: 'H' })).toBe(113)
  // Something not told, or not known: no house.
  expect(at({ region: 'EU', rs: 'Hardcore', side: 'A' })).toBeNull()
  expect(at({ region: 'XX', rs: 'Normal', side: 'A' })).toBeNull()
  // The Chinese servers (M30), with the ruleset as their game names it.
  expect(at({ region: 'CN', rs: '普通', side: 'A' })).toBe(111)
  expect(at({ region: 'CN', rs: '角色扮演PvP', side: 'H', nh: true })).toBe(125)
  expect(at({ region: 'EU', rs: 'Normal' })).toBeNull()
  expect(at(undefined)).toBeNull()
  expect(houseFrom({ region: 'EU', ruleset: 2, side: 'N' })).toEqual({ region: 'EU', ruleset: 2, side: 'N' })
  expect(houseFrom({ region: 'EU', ruleset: 7, side: 'A' })).toBeNull()
})

test('the typical price is the median weighed by how many', () => {
  expect(typical([[100, 1], [200, 1], [300, 10]])).toBe(300)
  expect(typical([[100, 5], [200, 1], [300, 1]])).toBe(100)
  expect(typical([[100, 1], [200, 1]])).toBe(100)
})

const NAMES: AhNames = { classes: { 2: 'Weapon', 4: 'Armor', 7: 'Trade Goods' }, subs: { '2.1': 'Two-Handed Axes', '4.1': 'Cloth', '7.5': 'Cloth' }, suffixes: { 1: 'of the Bear', 2: 'of Magic' } }
const FACTS: ItemFacts = {
  2589: ['Linen Cloth', 1, 13, 7, 5, 55, 1, 0, 5, 0, 0, 20],
  3195: ['Barbaric Battle Axe', 2, 1500, 2, 1, 7500, 1, 0, 25, 20, 17, 1],
  4310: ['Heavy Woolen Gloves', 2, 300, 4, 1, 1500, 1, 0, 22, 17, 10, 1],
  4311: ['Heavy Woolen Cloak', 2, 300, 4, 1, 1500, 1, 0, 22, 17, 16, 1],
}
const LISTING: Listing = { region: 'eu', house: 111, name: 'Alliance Auction House', snapshot: '2026-11-21T16:23:13Z', items: { 2589: [[15, 200], [12, 40]], '3195:1': [[9000, 1]], '3195:2': [[12000, 2], [15000, 1]], 3195: [[8000, 1]], 4310: [[2500, 1]], 4311: [[3000, 3]] } }

test('an item with kinds keeps a ladder for each kind, as the house has them', () => {
  const items = ahItems(LISTING, FACTS, NAMES)
  const axe = items.find((it) => it.id === 3195)!
  expect(axe.kinds.map((k) => [k.key, k.suffix, k.lowest, k.typical, k.available])).toEqual([['3195', '', 8000, 8000, 1], ['3195:2', 'of Magic', 12000, 12000, 3], ['3195:1', 'of the Bear', 9000, 9000, 1]])
  expect(axe.kinds[1]!.ladder).toEqual(LISTING.items['3195:2'])
  expect(axe.lowest).toBe(8000)
  const linen = items.find((it) => it.id === 2589)!
  expect(linen.kinds[0]!.ladder).toEqual([[12, 40], [15, 200]])
  expect([linen.stack, linen.level, linen.itemLevel]).toEqual([20, 0, 5])
})

test('the categories are the game\'s, armour with where it is worn, each with its items', () => {
  const items = ahItems(LISTING, FACTS, NAMES)
  const cats = categoriesOf(items, NAMES)
  expect(cats.map((c) => [c.name, c.n])).toEqual([['Weapon', 1], ['Armor', 2], ['Trade Goods', 1]])
  expect(cats[1]!.kids[0]!.kids.map((c) => [c.key, c.name, c.n])).toEqual([['4.1.16', 'Back', 1], ['4.1.10', 'Hands', 1]])
  for (const c of cats.flatMap((c) => [c, ...c.kids, ...c.kids.flatMap((k) => k.kids)])) expect(search(items, { typed: '', category: c.key }).length).toBe(c.n)
})

test('the search finds a name with a letter wrong, a whole name in quotes, and filters', () => {
  const items = ahItems(LISTING, FACTS, NAMES)
  const found = (typed: string, more = {}): number[] => search(items, { typed, category: null, ...more }).map((it) => it.id)
  expect(found('barbaic axe')).toEqual([3195])
  expect(found('barbraic')).toEqual([3195]) // two letters swapped
  expect(found('lnen')).toEqual([2589])
  expect(found('lin')).toEqual([2589])
  expect(found('lyn')).toEqual([]) // short words are taken as typed
  expect(found('bear')).toEqual([3195]) // a kind's name
  expect(found('heavy woolen')).toEqual([4311, 4310])
  expect(found('"heavy woolen"')).toEqual([])
  expect(found('"Heavy Woolen Gloves"')).toEqual([4310])
  expect(found('"barbaric battle axe of magic"')).toEqual([3195])
  expect(found('', { category: '7' })).toEqual([2589])
  expect(found('', { minLevel: 18 })).toEqual([3195])
  expect(found('', { maxLevel: 17, quality: 2 })).toEqual([4311, 4310])
  expect(found('', { maxPrice: 2500 })).toEqual([2589, 4310])
  expect(found('', { minPrice: 3000, maxPrice: 9000 })).toEqual([3195, 4311]) // the most on sale first
  expect(nameRank('barbaric battle axe', 'barbaric')).toBe(0)
  expect(nameRank('barbaric battle axe', 'barbaic')).toBe(1)
})

test('one letter apart: changed, added, taken off, two swapped; not two', () => {
  expect(oneApart('linen', 'lnen')).toBe(true)
  expect(oneApart('linen', 'linne')).toBe(true)
  expect(oneApart('linen', 'linex')).toBe(true)
  expect(oneApart('linen', 'linens')).toBe(true)
  expect(oneApart('linen', 'lean')).toBe(false)
  expect(oneApart('linen', 'nilen')).toBe(false)
})

test('a price is typed in gold, silver and copper, or as gold alone', () => {
  expect(priceOf('1g 50s')).toBe(15000)
  expect(priceOf('75s')).toBe(7500)
  expect(priceOf('1.5')).toBe(15000)
  expect(priceOf('2g3c')).toBe(20003)
  expect(priceOf('')).toBeUndefined()
  expect(priceOf('cheap')).toBeUndefined()
  expect(priceOf('5g cheap')).toBeUndefined()
})

test('a listing is taken only in the shape the bucket writes', () => {
  expect(listingFrom(LISTING)).toEqual(LISTING)
  expect(listingFrom({ ...LISTING, snapshot: 'soon' })).toBeNull()
  expect(listingFrom({ ...LISTING, items: [] })).toBeNull()
  expect(listingFrom('<html>')).toBeNull()
})

// The player's game: the names of the categories and of the kinds (M18-F3: "of the Eagle").
const real = gameFolderFrom([registryInstallPath()])
test.skipIf(!real)('the game names its categories and the kinds of its items', () => {
  const names = gameAhNames(openClientFiles(real!, sentKeys(real!)))!
  expect([names.classes[2], names.classes[4], names.classes[7]]).toEqual(['Weapon', 'Armor', 'Trade Goods'])
  expect([names.subs['2.1'], names.subs['4.1'], names.subs['7.9']]).toEqual(['Two-Handed Axes', 'Cloth', 'Herb'])
  expect(Object.values(names.suffixes)).toContain('of the Eagle')
}, 60_000)

test('the key of an item held comes from its link: the bonuses, never the modifiers', () => {
  const { keyOfLink } = ah
  expect(keyOfLink(15212, 'item:15212::::::::::::1:12726:1:28:5242')).toBe('15212:12726')
  expect(keyOfLink(6567, 'item:6567:::::::::::1:1:12718:1:28:5242')).toBe('6567:12718')
  expect(keyOfLink(2034, 'item:2034:::::::::::1::1:28:5237')).toBe('2034')
  expect(keyOfLink(6948, 'item:6948:::::::::::75')).toBe('6948')
  expect(keyOfLink(1970)).toBe('1970')
})

test('what a character holds, by kind and place, and which characters sell at a house', () => {
  const { ownedOf, sellsAt, homeOf } = ah
  const pieces = {
    bags: [{ b: 0, n: 16, s: [[1, 2589, 20], [2, 2589, 7], [3, 15212, 1, 'item:15212::::::::::::1:12726:1:28:5242'], [4, 15212, 1]] }, { b: -1, n: 6, s: [[1, 5396, 1]] }],
    bank: [{ b: -1, s: [[1, 5396, 1]] }, { b: 6, n: 8, s: [[1, 2589, 3]] }],
    gear: [[16, 15212, 40, 45, 'item:15212::::::::::::1:12718']],
  }
  expect(ownedOf('Catubbio Sucameli', pieces).map((o) => `${o.place} ${o.key} ${o.n}`)).toEqual(['Bags 2589 27', 'Bags 15212:12726 1', 'Bags 15212 1', 'Bank 2589 3', 'Worn 15212:12718 1'])
  const home = homeOf({ region: 'EU', rs: 'Normal', side: 'A', nh: true })!
  expect(home).toEqual({ region: 'EU', ruleset: 2, side: 'A' })
  expect(sellsAt(home, { region: 'EU', ruleset: 2, side: 'A' })).toBe(true)
  expect(sellsAt(home, { region: 'EU', ruleset: 2, side: 'N' })).toBe(true)
  expect(sellsAt(home, { region: 'EU', ruleset: 2, side: 'H' })).toBe(false)
  expect(sellsAt(home, { region: 'US', ruleset: 2, side: 'A' })).toBe(false)
  // A character the game has not told the house of: by the side of its race.
  const { countsAt } = ah
  expect(countsAt(undefined, 'Gnome', { region: 'EU', ruleset: 2, side: 'A' })).toEqual({ counts: true, guessed: true })
  expect(countsAt(undefined, 'Orc', { region: 'EU', ruleset: 2, side: 'A' })).toEqual({ counts: false, guessed: true })
  expect(countsAt(undefined, 'Orc', { region: 'EU', ruleset: 2, side: 'N' })).toEqual({ counts: true, guessed: true })
  expect(countsAt(home, 'Gnome', { region: 'EU', ruleset: 1, side: 'A' })).toEqual({ counts: false, guessed: false })
})

test('disenchanting: dust and essence by item level, swapped for a weapon; a shard for a rare; worth at the lowest prices', () => {
  const { disenchantOf, disenchantValue } = ah
  expect(disenchantOf({ cls: 4, quality: 2, itemLevel: 18 })).toEqual([[10940, 0.75, 2, 3], [10939, 0.2, 1, 2], [10978, 0.05, 1, 1]])
  expect(disenchantOf({ cls: 2, quality: 2, itemLevel: 18 })).toEqual([[10940, 0.2, 2, 3], [10939, 0.75, 1, 2], [10978, 0.05, 1, 1]])
  expect(disenchantOf({ cls: 2, quality: 3, itemLevel: 18 })).toEqual([[10978, 1, 1, 1]])
  expect(disenchantOf({ cls: 4, quality: 4, itemLevel: 66 })).toEqual([[20725, 1, 1, 2]])
  expect(disenchantOf({ cls: 7, quality: 2, itemLevel: 18 })).toBeNull()
  expect(disenchantOf({ cls: 4, quality: 1, itemLevel: 18 })).toBeNull()
  expect(disenchantOf({ cls: 4, quality: 2, itemLevel: 4 })).toBeNull()
  const listing: Listing = { ...LISTING, items: { 10940: [[100, 5]], 10939: [[1000, 2]], 10978: [[400, 1], [300, 9]] } }
  // 0.75 x 2.5 x 100 + 0.2 x 1.5 x 1000 + 0.05 x 1 x 300
  expect(disenchantValue(disenchantOf({ cls: 4, quality: 2, itemLevel: 18 }), listing)).toBe(503)
  expect(disenchantValue(disenchantOf({ cls: 4, quality: 2, itemLevel: 30 }), listing)).toBeNull()
})

test('the history of a key: the day from the hours is the day the server writes, a newer listing joins the hours', async () => {
  const { nextDay, nextHours } = await import('../../../server/prices/prices')
  const snaps: [string, Record<string, [number, number][]>][] = [
    ['2026-11-20T23:23:00.000Z', { '2589': [[10, 5]], '6567:12718': [[900, 1]] }],
    ['2026-11-21T00:23:00.000Z', { '2589': [[12, 3], [15, 9]] }],
    ['2026-11-21T01:23:00.000Z', { '2589': [[11, 2], [13, 2], [20, 7]], '6567:12718': [[950, 2]] }],
  ]
  let hours = null as ReturnType<typeof nextHours> | null, day = null as ReturnType<typeof nextDay> | null
  for (const [at, items] of snaps.slice(0, 2)) {
    hours = nextHours(hours, at, items)
    day = nextDay(day, at.slice(0, 10), at, items)
  }
  // The app has the listing of 01:23 before the bucket's hours have it.
  const [at, items] = snaps[2]!
  const merged = withListing(hours, { region: 'eu', house: 111, name: '', snapshot: at, items })!
  expect(merged).toEqual(nextHours(hours, at, items))
  day = nextDay(day, '2026-11-21', at, items)
  for (const key of ['2589', '6567:12718']) expect(dayOfHours(merged, key, '2026-11-21')).toEqual(day.keys[key])
  // Only the hours it was on sale; the past day from its file, the day of the snapshot from the hours.
  const before = { day: '2026-11-20', hours: [snaps[0]![0]], keys: { '6567:12718': [900, 900, 1, 1] as [number, number, number, number] } }
  const h = historyOf('6567:12718', merged, { '2026-11-19': null, '2026-11-20': before, '2026-11-21': null }, '2026-11-21')
  expect(h.hours.map((x) => x.at)).toEqual([snaps[0]![0], at])
  expect(h.days).toEqual([{ day: '2026-11-20', p: [900, 900, 1, 1] }, { day: '2026-11-21', p: [950, 950, 2, 1] }])
  expect(chartDays(at)).toEqual(['2026-11-15', '2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21'])
  expect([chartDays(at, 30).length, chartDays(at, 30)[0], chartDays(at, 30).at(-1)]).toEqual([30, '2026-10-23', '2026-11-21'])
})

test('the chart scale leaves out a spike on a few pieces and follows the rest (M26-F1)', () => {
  // The Arcanist's Cookbook of 3 December: 13.5g all day, then 60, 55 and 55g.
  const day = [...Array<number>(42).fill(135000), 600000, 550000, 550000]
  expect(priceScale(day)).toEqual({ hi: 200000, step: 50000 })
  expect(priceScale([100000, 120000])).toEqual({ hi: 150000, step: 50000 })
  expect(priceScale([3, 0])).toEqual({ hi: 4, step: 1 })
  expect(priceScale([]).hi).toBe(0)
})

test('the houses beside (M26-F3): Blackwater, the other side when asked, none beside Blackwater; what is worth buying there to sell here', () => {
  const home = { region: 'EU', ruleset: 2, side: 'A' } as const
  expect(ah.besideOf(home, false).map(houseNumber)).toEqual([117])
  expect(ah.besideOf(home, true).map(houseNumber)).toEqual([117, 114])
  expect(ah.besideOf({ ...home, side: 'H' }, true).map(houseNumber)).toEqual([117, 111])
  expect(ah.besideOf({ ...home, side: 'N' }, true)).toEqual([])
  const at = '2026-12-03T15:17:00.000Z'
  const here: Listing = { region: 'eu', house: 111, name: '', snapshot: at, items: { 1: [[1000, 4]], 2: [[100, 1]], 3: [[1000, 1]], 4: [[500, 2]] } }
  // 1: after 5% 950; lots there under it: 900 x 3, 940 x 1 (960 is not). 2: dearer there. 3: 960 is not under 950. 4: not there, 5: not here.
  const there: Listing = { ...here, house: 117, items: { 1: [[960, 5], [900, 3], [940, 1]], 2: [[200, 1]], 3: [[960, 1]], 5: [[1, 1]] } }
  expect(ah.cheaperAt(here, there)).toEqual([{ key: '1', here: 1000, there: 900, each: 50, pieces: 4, gain: 50 * 3 + 10 }])
})

test('deals (M26-F4): what it usually costs at least is the median of the lowest of each day; under the usual, the vendor, disenchanting', () => {
  const at = '2026-12-03T15:17:00.000Z'
  const day = (d: string, lows: Record<string, number>): ah.DayFile => ({ day: d, hours: [], keys: Object.fromEntries(Object.entries(lows).map(([k, p]) => [k, [p, p, 1, 1]])) })
  const days: Record<string, ah.DayFile | null> = {
    '2026-11-27': day('2026-11-27', { 100: 100, 200: 100, 300: 7 }),
    '2026-11-28': day('2026-11-28', { 100: 110, 200: 110, 300: 7 }),
    '2026-11-29': day('2026-11-29', { 100: 90, 200: 90, 300: 7 }),
    '2026-11-30': day('2026-11-30', { 100: 100, 200: 100 }),
    '2026-12-01': day('2026-12-01', { 100: 120, 200: 120 }),
    '2026-12-02': null, // not had: no network
  }
  // The day of the snapshot from its hours only: 80, not the 999 of the day before.
  const hours: ah.HoursFile = { hours: ['2026-12-02T23:17:00.000Z', '2026-12-03T14:17:00.000Z', at], keys: { 100: [[999, 1, 1], [95, 1, 1], [80, 1, 1]], 200: [null, null, [80, 1, 1]], 300: [null, null, [7, 1, 1]] } }
  const lows = ah.dayLows(hours, days, at)
  expect(lows.days).toEqual(chartDays(at))
  expect(lows.missing).toEqual(['2026-12-02'])
  expect(lows.lows['100']).toEqual([100, 110, 90, 100, 120, null, 80])
  expect(lows.lows['300']).toBeUndefined() // on sale 4 days of the 7
  // 80 90 100 100 110 120: the higher middle one.
  expect(ah.usualOf(lows.lows['100'])).toBe(100)
  expect(ah.usualOf([1, 2, 3, 4, null, null, null])).toBeNull()

  const facts: ItemFacts = {
    100: ['Cloth', 1, 10, 7, 5, 0, 1, 0, 5, 0, 0, 20],
    200: ['Junk', 0, 1, 15, 0, 0, 1, 0, 1, 0, 0, 1],
    300: ['Ore', 1, 0, 7, 7, 0, 1, 0, 5, 0, 0, 20],
    400: ['Trinket', 1, 500, 15, 0, 0, 1, 0, 1, 0, 0, 1],
    4310: ['Gloves', 2, 300, 4, 1, 1500, 1, 0, 18, 17, 10, 1],
  }
  const listing: Listing = {
    region: 'eu', house: 111, name: '', snapshot: at,
    items: { 100: [[75, 10], [80, 5], [90, 100]], 200: [[10, 5]], 300: [[1, 1]], 400: [[450, 2], [499, 1], [500, 3]], 4310: [[400, 1], [476, 2], [477, 1], [478, 1]], 10940: [[100, 5]], 10939: [[1000, 2]], 10978: [[300, 9]] },
  }
  const items = ahItems(listing, facts, NAMES), row = (d: ah.Deal): unknown[] => [d.key, d.worth, d.lowest, d.pieces, d.gain]
  // Under the usual: 20% under 100 is 80 at most, 75 x 10 and 80 x 5; the poor Junk left out, the Ore without 5 days.
  expect(ah.dealsOf('usual', items, listing, lows).map(row)).toEqual([['100', 100, 75, 15, 25 * 10 + 20 * 5]])
  expect(ah.dealsOf('usual', items, listing, null)).toEqual([])
  // Under the vendor: under 500, no cut.
  expect(ah.dealsOf('vendor', items, listing, lows).map(row)).toEqual([['400', 500, 450, 3, 50 * 2 + 1]])
  // Under disenchanting: 503 on average (see above), 477 after the cut: 400 x 1 and 476 x 2.
  expect(ah.dealsOf('disenchant', items, listing, lows).map(row)).toEqual([['4310', 477, 400, 3, 77 + 1 * 2]])
  expect(ah.dealLimit('usual', 100)).toBe(80)
  expect(ah.dealLimit('vendor', 500)).toBe(499)
})

test('buying N (M26-F7): the cheapest lots first, the last one in part; fewer on sale than asked takes them all', () => {
  const ladder: [number, number][] = [[95, 4], [100, 10], [120, 5], [400, 1]]
  // 12: 4 at 95 and 8 of the 10 at 100.
  expect(ah.buyN(ladder, 12)).toEqual({ got: 12, cost: 4 * 95 + 8 * 100, last: 100, taken: [4, 8] })
  // Exactly the first lot.
  expect(ah.buyN(ladder, 4)).toEqual({ got: 4, cost: 380, last: 95, taken: [4] })
  // More than the 20 on sale: all of them, short by 80.
  expect(ah.buyN(ladder, 100)).toEqual({ got: 20, cost: 380 + 1000 + 600 + 400, last: 400, taken: [4, 10, 5, 1] })
  expect(ah.buyN([], 5)).toEqual({ got: 0, cost: 0, last: 0, taken: [] })
})

test('the price to sell at (M26-F6): under the lowest, past a few far under the typical, the usual with none on sale', () => {
  const at = (lots: [number, number][] | undefined, usual: number | null): unknown[] => {
    const s = ah.sellAt(lots, usual)
    return [s.price, s.how, s.under, s.high]
  }
  // A lowest like the rest: 1 copper under it, nothing cheaper.
  expect(at([[105, 10], [100, 5], [110, 20]], 100)).toEqual([99, 'lowest', 0, false])
  // Two lots far under the typical (105): an exception, under the first lot that is not one; the two stay under it.
  const alone = ah.sellAt([[10, 1], [20, 1], [100, 10], [105, 10], [110, 20]], 100)
  expect([alone.price, alone.how, alone.base, alone.under]).toEqual([99, 'past', 100, 2])
  expect(alone.passed).toEqual({ lots: 2, pieces: 2, typical: 105, share: 2 / 42 })
  // Three far under, but 3 pieces of 100: still an exception.
  expect(at([[10, 1], [11, 1], [12, 1], [100, 97]], null)).toEqual([99, 'past', 3, false])
  // Three far under with a third of the pieces: they are the price now.
  expect(at([[50, 10], [55, 10], [60, 10], [100, 60]], null)).toEqual([49, 'lowest', 0, false])
  // All of them far under: nothing to go past.
  expect(at([[1, 1]], null)).toEqual([1, 'lowest', 0, false])
  // None on sale: what it usually costs at least; without that, nothing to say.
  expect(at(undefined, 120)).toEqual([120, 'usual', 0, false])
  expect(at([], null)).toEqual([null, 'none', 0, false])
  // Over 1.5 times the usual: it may not sell.
  expect(at([[300, 1], [310, 5]], 150)).toEqual([299, 'lowest', 0, true])
  expect(at([[300, 1], [310, 5]], 200)).toEqual([299, 'lowest', 0, false])
})

test('a recipe costs its materials at the lowest or a vendor, sells at the lower of lowest and usual after the cut', () => {
  const listing: Listing = { region: 'eu', house: 111, name: '', snapshot: '2026-12-04T10:00:00Z', items: { 1: [[50, 3], [40, 10]], 2: [[30, 1]], 9: [[1000, 2], [1200, 2]] } }
  const usual = (key: string): number | null => (key === '9' ? 900 : null)
  const vendor = (item: number): number | null => (item === 2 ? 25 : item === 3 ? 4 : null)
  const c = ah.craftOf({ spell: 18560, line: 197, item: 9, makes: 2, takes: [[1, 2], [2, 1], [3, 5]] }, listing, usual, vendor)
  // 2 x 40 at the AH, 1 x 25 from a vendor (under 30), 5 x 4 from a vendor (not on sale here).
  expect(c.materials.map((m) => [m.item, m.each, m.from])).toEqual([[1, 40, 'ah'], [2, 25, 'vendor'], [3, 4, 'vendor']])
  expect(c.cost).toBe(80 + 25 + 20)
  // Usually 900 under 1000 now: 855 after the cut, two made.
  expect([c.at, c.sells, c.profit, c.onSale, c.cooldown]).toEqual([900, 1710, 1710 - 125, 4, true])
  // A material nobody sells: no cost; what is not on sale: no price.
  const none = ah.craftOf({ spell: 1, line: 171, item: 8, makes: 1, takes: [[7, 1]] }, listing, usual, vendor)
  expect([none.cost, none.sells, none.profit, none.cooldown]).toEqual([null, null, null, false])
  // From the cheapest lots: 12 is 10 at 40 and 2 at 50; more than on sale takes all there is.
  expect(ah.cheapestOf(listing, '1', 12)).toEqual({ got: 12, cost: 500, lots: [[40, 10], [50, 2]] })
  expect(ah.cheapestOf(listing, '1', 99).got).toBe(13)
})

test('the prices of the Chinese servers: the typical is the one of the scans, none under four of them, and the next ones go by the clock', () => {
  const at = (h: number): string => `2026-12-23T0${h}:10:00.000Z`
  const listing = { region: 'cn', house: 111, name: '', snapshot: at(5), items: { 2589: [[90, 40]], 2592: [[50, 3]] } as Record<string, [number, number][]> }
  const names = { classes: {}, subs: {}, suffixes: {} }
  const typicals = (typ?: Record<string, number>): number[] => ahItems({ ...listing, ...(typ && { typ }) }, {}, names).map((it) => it.kinds[0]!.typical)
  expect(typicals()).toEqual([0, 0])
  expect(typicals({ 2589: 120 })).toEqual([120, 0])
  const hours = { hours: [at(3), at(4)], keys: { 2589: [[100, 0, 5], [110, 130, 6]] as [number, number, number][] } }
  expect(withListing(hours, { ...listing, typ: { 2589: 120 } })!.keys['2589']!.at(-1)).toEqual([90, 120, 40])
  expect(withListing(hours, listing)!.keys['2589']!.at(-1)).toEqual([90, 0, 40])
  expect(dayOfHours(withListing(hours, listing)!, '2589', '2026-12-23', true)!.slice(0, 2)).toEqual([90, 130]) // the last there was, never a mean with zeros
  expect(new Date(nextScans(Date.parse('2026-12-23T05:20:00Z'))).toISOString()).toBe('2026-12-23T05:46:00.000Z')
  expect(new Date(nextScans(Date.parse('2026-12-23T05:46:00Z'))).toISOString()).toBe('2026-12-23T06:46:00.000Z')
})
