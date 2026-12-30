import { expect, test } from 'vitest'
import { addonOf, extAsks, extKeptOf, extOf, feedOf, hasFeeds, isBroker, isMarks, keptPanels, layoutId, marksOf, NAMED, noticesOf, offersOf, panelsIn, shownOf, unfolded, withMessage, type ExtPanel, type ExtTold } from './ext'
import { PANELS } from './workspaces'
import { createGame } from './game'
import type { Block } from './strip'

const row = (key: string, count: number): { key: string; count: number } => ({ key, count })
const whole = (r: number, ...rows: { key: string; count: number }[]): unknown => ({ id: 'A:q', r, w: [{ type: 'heading', text: 'Q' }, { type: 'list', key: 'l', title: 'L', rows }] })
const rows = (held: Record<string, ExtPanel>): unknown => held['A:q']!.blocks[1]!.rows

test('a panel is put together from the whole and what changed since', () => {
  const first = withMessage({}, whole(7, row('a', 1), row('b', 2), row('c', 3)), 100)
  expect(first['A:q']).toMatchObject({ rev: 7, at: 100 })
  // A row changed, one gone, a new one at the end, and the block's title.
  const then = withMessage(first, { id: 'A:q', r: 8, b: 7, n: 2, c: [[2, { f: { type: 'list', key: 'l', title: 'M' }, g: ['a'], s: [row('c', 4), row('d', 5)] }]] }, 200)
  expect(rows(then)).toEqual([row('b', 2), row('c', 4), row('d', 5)])
  expect(then['A:q']!.blocks[1]).toMatchObject({ type: 'list', title: 'M' })
  expect(then['A:q']!.blocks[0]).toBe(first['A:q']!.blocks[0])
  expect(rows(first), 'what was there is not touched').toHaveLength(3)
  // Another order, a block more, a block replaced, a block less.
  const moved = withMessage(then, { id: 'A:q', r: 9, b: 8, n: 3, c: [[2, { o: ['d', 'b', 'c'] }], [3, { type: 'text', text: 'x' }]] }, 300)
  expect(rows(moved)).toEqual([row('d', 5), row('b', 2), row('c', 4)])
  expect(moved['A:q']!.blocks).toHaveLength(3)
  expect(withMessage(moved, { id: 'A:q', r: 10, b: 9, n: 1, c: [[1, { type: 'text', text: 'y' }]] }, 400)['A:q']!.blocks).toEqual([{ type: 'text', text: 'y' }])
})

test('the last message said again changes nothing; one that does not follow marks the panel lost, until it comes whole', () => {
  const first = withMessage({}, whole(7, row('a', 1)), 100)
  const change = { id: 'A:q', r: 8, b: 7, n: 2, c: [[2, { s: [row('a', 2)] }]] }
  const then = withMessage(first, change, 200)
  expect(withMessage(then, change, 300)).toBe(then)
  const missed = withMessage(then, { id: 'A:q', r: 11, b: 10, n: 2, c: [] }, 400)
  expect(missed['A:q']).toMatchObject({ lost: true, rev: 8, at: 200 })
  expect(rows(missed)).toEqual([row('a', 2)])
  expect(withMessage(missed, whole(12, row('z', 1)), 500)['A:q']).toEqual({ rev: 12, at: 500, blocks: [{ type: 'heading', text: 'Q' }, { type: 'list', key: 'l', title: 'L', rows: [row('z', 1)] }] })
  expect(withMessage({}, change, 100)['A:q'], 'a change of a panel never had').toMatchObject({ lost: true, blocks: [] })
})

test('what is not a message, or holds odd things, breaks nothing', () => {
  const held = withMessage({}, whole(1, row('a', 1)), 0)
  for (const odd of [null, 3, [], {}, { id: 'A:q' }, { id: 3, r: 1, w: [] }]) expect(withMessage(held, odd, 1)).toBe(held)
  expect(withMessage({}, { id: 'x', r: 1, w: [3, null, { type: 'list', rows: [{ key: 5 }, {}, 'no'] }] }, 0).x!.blocks).toEqual([{}, {}, { type: 'list', rows: [{ key: '5' }] }])
  expect(withMessage(held, { id: 'A:q', r: 2, b: 1, n: 2, c: [[9, { type: 'x' }], ['a'], [0, {}], 4] }, 1)['A:q']!.blocks).toEqual(held['A:q']!.blocks)
  expect(withMessage({}, { id: '__proto__', r: 1, b: 0, n: 0, c: [] }, 0)).not.toHaveProperty('lost')
})

test('the app says which panels are open, once for each change, and asks again for one lost', () => {
  const ask = extAsks(), fine = { a: { rev: 1, blocks: [], at: 0 } }, lost = { a: { rev: 1, blocks: [], at: 0, lost: true } }
  expect(ask([], {}, 0)).toBeNull()
  expect(ask(['a'], {}, 0)).toEqual({ open: { a: 1 }, row: true })
  expect(ask(['a'], fine, 1000)).toBeNull()
  expect(ask(['a', 'b'], fine, 2000)).toEqual({ open: { a: 1, b: 2 }, row: true })
  expect(ask(['a', 'b'], lost, 30_000)).toEqual({ open: { a: 3, b: 2 }, row: true })
  expect(ask(['a', 'b'], lost, 40_000), 'it is on its way').toBeNull()
  expect(ask(['a', 'b'], lost, 60_000)).toEqual({ open: { a: 4, b: 2 }, row: true })
  expect(ask(['b'], fine, 61_000)).toEqual({ open: { b: 2 }, row: true })
  expect(ask(['a', 'b'], fine, 62_000), 'opened again: whole').toEqual({ open: { a: 5, b: 2 }, row: true })
})

test('the messages come through the strip beside the sections, and another character starts with none of the panels of before', () => {
  const game = createGame()
  let id = 0
  const say = (section: string, value: unknown, now: number): void => game.feed({ kind: 'block', id: ++id, negative: false, section, version: id, part: 1, total: 1, text: JSON.stringify(value) } satisfies Block, now)
  say('char', { level: 10, name: 'Castor' }, 0)
  say('ext_a', whole(1, row('a', 1)), 10)
  say('ext_a', { id: 'A:q', r: 2, b: 1, n: 2, c: [[2, { s: [row('a', 2)] }]] }, 20)
  expect(rows(game.state.ext!)).toEqual([row('a', 2)])
  expect(game.state.sections).not.toHaveProperty('ext_a')
  expect(game.state.corrupt).toBe(0)
  id = 0 // the interface starts over, with another character
  say('pos', {}, 100)
  say('char', { level: 10, name: 'Pollux' }, 110)
  expect(game.state.ext).toEqual({})
})

const check = (...blocks: unknown[]): ReturnType<typeof shownOf> => shownOf(withMessage({}, { id: 'A:q', r: 1, w: blocks }, 5)['A:q']!)

test('what the addon sends goes through the check as it is', () => {
  const blocks = [
    { type: 'heading', text: 'Head' },
    { type: 'text', text: 'One\nTwo', tone: 'warn' },
    { type: 'stats', items: [{ label: 'Gold', value: { rate: { money: 184500 }, per: 'hour' }, note: 'best 22g', tone: 'accent' }, { label: 'Session', value: { since: 1797790000.5 } }] },
    { type: 'progress', what: { item: 2862 }, progress: { from: 10, ends: 20 }, note: 'Crafting' },
    { type: 'list', key: 'l', title: 'L', empty: 'None', rows: [{ key: '1', what: { npc: 5511, text: 'Therum' }, count: 3, value: { money: -5 }, progress: [8, 20], note: 'n', tone: 'good', done: true, place: { map: 1453, x: 56.8, y: 16.2 }, group: 'g' }] },
    { type: 'table', key: 't', columns: [{ title: 'A' }, { title: 'B' }], rows: [{ key: '1', cells: [{ place: { map: 1417, x: 46, y: 47 }, text: 'Here' }, ''], tone: 'dim' }] },
  ]
  expect(check(...blocks)).toEqual({ at: 5, blocks })
})

test('what does not hold is left out, and the rest goes through', () => {
  const out = check(
    'no', { type: 3 }, { type: 'heading' }, { type: 'text', text: '   ' },
    { type: 'text', text: 'x', tone: 'pink', colour: '#f00', html: '<b>' },
    { type: 'stats', items: [{ label: 'A', value: null }, { label: 'B', value: 2, note: {} }, 7] },
    { type: 'progress', what: 'x', progress: [1, 0] }, { type: 'progress', what: 'x', progress: { from: 5, ends: 5 } },
    { type: 'list', key: 'l', rows: [{ key: 'a', what: { money: 'much' } }, { key: 'b', what: { item: 1.5 } }, { key: 'c', what: 'C', progress: [1], place: { map: 1, x: 101, y: 3 }, tone: 4 }, { key: 'c', what: 'twice' }] },
    { type: 'list', key: 'l', rows: [] },
    { type: 'table', key: 't', columns: 'no', rows: [] },
  )
  expect(out.blocks).toEqual([{ type: 'text', text: 'x' }, { type: 'stats', items: [{ label: 'B', value: 2 }] }, { type: 'list', key: 'l', rows: [{ key: 'c', what: 'C' }] }])
  expect(out).not.toHaveProperty('missing')
  // A name every object has is no type, no kind of value and no field.
  expect(check({ type: 'constructor' }, { type: 'list', key: 'k', rows: [{ key: 'a', what: JSON.parse('{"__proto__": {"money": 3}}') }] }).blocks).toEqual([{ type: 'list', key: 'k', rows: [] }])
})

test('a text stays a text, whatever is written in it, without the signs that hide or turn it, and no longer than it may be', () => {
  expect(check({ type: 'text', text: '<img src=x onerror=alert(1)>' }).blocks).toEqual([{ type: 'text', text: '<img src=x onerror=alert(1)>' }])
  expect(check({ type: 'heading', text: 'a\u202eb\u0000c\nd' }).blocks).toEqual([{ type: 'heading', text: 'a b c d' }])
  expect(check({ type: 'heading', text: '\u{1F600}'.repeat(80) }).blocks).toEqual([{ type: 'heading', text: '\u{1F600}'.repeat(60) }])
  const one = check({ type: 'text', text: 'x'.repeat(9000) }).blocks[0]!
  expect(one.type === 'text' && one.text.length).toBe(600)
})

test('a part or a value of a later version: the part is counted, the value shows its name', () => {
  const out = check({ type: 'chart', points: [1] }, { type: 'list', key: 'l', rows: [{ key: 'a', what: { currency: 241, text: 'Seal' } }, { key: 'b', what: { currency: 241 } }] }, { type: 'cut', shown: 1, of: 3, skipped: 2 })
  expect(out).toMatchObject({ missing: 3, blocks: [{ type: 'list', rows: [{ key: 'a', what: 'Seal' }] }] })
  expect(out).not.toHaveProperty('cut')
  // It may hold itself: no deeper than two.
  expect(check({ type: 'stats', items: [{ label: 'a', value: { rate: { rate: { rate: 1, per: 'day' }, per: 'day' }, per: 'day' } }] }).blocks).toEqual([{ type: 'stats', items: [] }])
})

test('what was cut says so, with how much there was', () => {
  const many = Array.from({ length: 250 }, (_, i) => ({ key: i, what: 'x' }))
  expect(check({ type: 'list', key: 'l', rows: many, of: 312 }).cut).toEqual({ what: 'rows', shown: 200, of: 312 })
  expect(check({ type: 'table', key: 't', columns: Array(8).fill({ title: 'c' }), rows: [], ofColumns: 11 }).cut).toEqual({ what: 'parts', shown: 8, of: 11 })
  expect(check(...Array(30).fill({ type: 'heading', text: 'h' }), { type: 'cut', shown: 30, of: 42 })).toMatchObject({ cut: { what: 'parts', shown: 30, of: 42 }, blocks: { length: 30 } })
  expect(check({ type: 'list', key: 'l', rows: many.slice(0, 3), of: 3 })).not.toHaveProperty('cut')
})

test('what the addons offer: their panels and their feeds, whose ids are theirs', () => {
  const said = { v: 1, addons: [{ id: 'MyFarm', title: 'My Farm', all: [{ id: 'MyFarm:session', kind: 'panel', title: 'Farming', about: 'What', off: true, err: 'build failed' }, { id: 'MyFarm:feed:hourly', kind: 'feed', title: 'Gold' }, { id: 'Other:x', kind: 'panel', title: 'Not mine' }, { id: 'MyFarm:y', kind: 'panel' }] }, { id: 'MyFarm', title: 'again' }, { id: 'a:b', title: 'c' }, 4] }
  expect(offersOf(said)).toEqual([{ id: 'MyFarm', title: 'My Farm', panels: [{ id: 'MyFarm:session', title: 'Farming', about: 'What', off: true, err: 'build failed' }], feeds: [{ id: 'MyFarm:feed:hourly', title: 'Gold' }] }])
  const many = { addons: [{ id: 'LibDataBroker', title: 'LibDataBroker', all: Array.from({ length: 70 }, (_, i) => ({ id: `LibDataBroker:feed:ldb-x-${i}`, kind: 'feed', title: `${i}` })) }] }
  expect(offersOf(many)![0]!.feeds).toHaveLength(60)
  expect([addonOf('A:feed:b'), addonOf('A:b'), isBroker('A:feed:ldb-b-000001'), isBroker('A:feed:b')]).toEqual(['A', 'A', true, false])
  for (const odd of [undefined, null, 3, {}, { addons: {} }]) expect(offersOf(odd)).toBeNull()
})

test('a panel of another addon in a workspace: its id there, and those in all of them, once each', () => {
  expect(extOf(layoutId('!My Addon-2:zone_1'))).toBe('!My Addon-2:zone_1')
  for (const id of ['map', 'ext:', 'ext:A', 'ext:A:B', 'ext::a', 'ext:../x:a', 'ext:A:feed:a', 'ext:<b>:a']) expect(extOf(id), id).toBeNull()
  const layout = (...ids: string[]): unknown => ({ grid: {}, panels: Object.fromEntries(ids.map((id) => [id, {}])) })
  expect(panelsIn({ spaces: [{ layout: layout('map', 'ext:B:x') }, { layout: layout('ext:A:q', 'ext:B:x') }, { layout: null }] })).toEqual(['B:x', 'A:q'])
  expect(panelsIn(undefined)).toEqual([])
})

test('what is kept of them between runs is read back, and nothing else', () => {
  const kept = { off: ['MyBank'], feeds: ['MyFarm:feed:hourly'], known: [{ id: 'MyBank', title: 'My Bank', panels: [{ id: 'MyBank:stock', title: 'Stock' }], feeds: [] }, { id: 'MyFarm', title: 'My Farm', panels: [], feeds: [{ id: 'MyFarm:feed:hourly', title: 'Gold' }] }] }
  expect(extKeptOf(JSON.parse(JSON.stringify(kept)))).toEqual(kept)
  expect(extKeptOf({ off: ['a/b', 3, 'A', 'A'], feeds: ['A:p', 'A:feed:x', 'A:feed:x', 4], known: [3, { id: 'x:y' }] })).toEqual({ off: ['A'], feeds: ['A:feed:x'], known: [] })
  expect(extKeptOf(undefined)).toEqual({ off: [], feeds: [], known: [] })
})

test('told again whole, a panel that has not changed is the same object', () => {
  const told = (at: number, held?: true): ExtTold => ({ addons: [], known: true, off: [], open: [], feeds: [], feedsOpen: false, notices: [], acts: {}, panels: { a: { at: 1, blocks: [] }, b: { at, blocks: [], ...(held && { held }) } } })
  const before = told(1), next = keptPanels(before, told(2)), fight = keptPanels(next, told(2, true))
  expect(next.panels.a).toBe(before.panels.a)
  expect(next.panels.b).not.toBe(before.panels.b)
  expect([fight.panels.a === before.panels.a, fight.panels.b!.held]).toEqual([true, true])
  expect(keptPanels(null, next)).toBe(next)
})

test('a feed: its value, note and tone, and lines that are values or two of them; what does not hold is left out', () => {
  const at = (blocks: unknown[]): ReturnType<typeof feedOf> => feedOf(withMessage({}, { id: 'A:feed:f', r: 1, w: blocks }, 5)['A:feed:f']!)
  expect(at([{ type: 'feed', value: { money: 5 }, note: 'n', tone: 'good' }, { type: 'lines', lines: ['a', ['b', { seconds: 4 }], ['c'], [1, 2, 3], { odd: 1 }, null] }])).toEqual({ at: 5, blocks: [], feed: { value: { money: 5 }, note: 'n', tone: 'good', lines: ['a', ['b', { seconds: 4 }], [1, 2]] } })
  expect(at([{ type: 'feed' }]).feed, 'no value now').toEqual({})
  expect(at([{ type: 'feed', value: 1, tone: 'pink', colour: 'red' }, { type: 'lines', lines: Array(50).fill('x') }]).feed).toEqual({ value: 1, lines: Array(30).fill('x') })
  expect(at([]).feed).toEqual({})
  // A text with pictures of the game: words and the numbers of their files, no more than forty.
  expect(at([{ type: 'feed', value: { said: ['12', 237618, '<img src=x>', 1.5, -3, {}, 'x'.repeat(300)] } }]).feed!.value).toEqual({ said: ['12', 237618, '<img src=x>', 'x'.repeat(200)] })
  expect(at([{ type: 'feed', value: { said: Array(50).fill(1) } }]).feed!.value).toEqual({ said: Array(40).fill(1) })
  expect(at([{ type: 'feed', value: { said: [] } }]).feed).toEqual({})
})

test('whether a workspace has the panel of the feeds', () => {
  expect(hasFeeds({ spaces: [{ layout: { panels: { map: {} } } }, { layout: { panels: { feeds: {} } } }] })).toBe(true)
  expect(hasFeeds({ spaces: [{ layout: { panels: { map: {} } } }, { layout: null }] })).toBe(false)
  expect(hasFeeds(undefined)).toBe(false)
})

test("an addon's guides are offered beside its panels and feeds and kept between runs; the addons turned off are told to the game", () => {
  const said = { addons: [{ id: 'Herbs', title: 'Herbs', all: [{ id: 'Herbs:guide:main', kind: 'guide', title: 'Herbalism', err: 'guide failed: x' }, { id: 'Herbs:main', kind: 'guide', title: 'Not the id of a guide' }, { id: 'Other:guide:x', kind: 'guide', title: 'Not mine' }] }] }
  expect(offersOf(said)).toEqual([{ id: 'Herbs', title: 'Herbs', panels: [], feeds: [], guides: [{ id: 'Herbs:guide:main', title: 'Herbalism', err: 'guide failed: x' }] }])
  const kept = { off: ['Herbs'], feeds: [], known: [{ id: 'Herbs', title: 'Herbs', panels: [], feeds: [], guides: [{ id: 'Herbs:guide:main', title: 'Herbalism' }] }] }
  expect(extKeptOf(JSON.parse(JSON.stringify(kept)))).toEqual(kept)
  const ask = extAsks()
  expect(ask([], {}, 0, [])).toBeNull()
  expect(ask([], {}, 0, ['B', 'A'])).toEqual({ open: {}, off: ['A', 'B'] })
  expect(ask([], {}, 1, ['A', 'B'])).toBeNull()
  expect(ask(['x'], {}, 2, ['A', 'B'])).toEqual({ open: { x: 1 }, row: true, off: ['A', 'B'] })
  expect(ask(['x'], {}, 3), 'all on again').toEqual({ open: { x: 1 }, row: true })
})

test('marks (M35-F10): the maps in sight go with the panels open, and what does not hold of a mark is left out', () => {
  const ask = extAsks()
  expect(ask(['A:marks:m'], {}, 0, [], [1453, 1429])).toEqual({ open: { 'A:marks:m': 1 }, row: true, maps: [1453, 1429] })
  expect(ask(['A:marks:m'], {}, 1, [], [1453, 1429])).toBeNull()
  expect(ask(['A:marks:m'], {}, 2, [], [1437])).toEqual({ open: { 'A:marks:m': 1 }, row: true, maps: [1437] })
  expect(ask([], {}, 3)).toEqual({ open: {} })
  expect([isMarks('A:marks:m'), isMarks('A:m'), isMarks('A:feed:m')]).toEqual([true, false, false])
  const rows = [{ key: 'a', x: 10, y: 20, t: 'Book', n: 'Note', i: 133741 }, { key: 'b', x: 101, y: 5 }, { key: 'a', x: 1, y: 1 }, { key: 'c', x: 5, y: 5, t: '<b>x</b>', i: -1 }, { x: 1, y: 1 }]
  const shown = marksOf({ rev: 1, at: 0, blocks: [{ type: 'marks', key: 1453, rows: rows as never }, { type: 'marks', key: 'no', rows: rows as never }, { type: 'list', key: 'l', rows: [] }] })
  expect(shown.marks).toEqual([{ key: 'a', map: 1453, x: 10, y: 20, title: 'Book', note: 'Note', icon: 133741 }, { key: 'c', map: 1453, x: 5, y: 5, title: '<b>x</b>' }])
  expect(offersOf({ addons: [{ id: 'A', title: 'A', all: [{ id: 'A:marks:m', kind: 'marks', title: 'M', icon: 1 }, { id: 'A:marks:n', kind: 'marks', title: 'N' }] }] })![0]!.marks).toEqual([{ id: 'A:marks:m', title: 'M', icon: 1 }])
})

test('buttons and boxes: what holds of them, one key once in a whole panel, twelve at most', () => {
  const items = Array.from({ length: 14 }, (_, i) => ({ key: `k${i}`, label: `L${i}` }))
  const { blocks } = shownOf({ rev: 1, at: 0, blocks: [
    { type: 'actions', items: [{ key: 'a', label: 'A' }, { key: 'b' }, { key: 'c', label: '<b>C</b>', check: true, on: true, colour: 'red' }, { key: 'd', label: 'D', check: 'yes' }] },
    { type: 'actions', items: [{ key: 'a', label: 'A again' }] },
    { type: 'actions', items },
  ] })
  expect(blocks[0]).toEqual({ type: 'actions', items: [{ key: 'a', label: 'A' }, { key: 'c', label: '<b>C</b>', check: true, on: true }, { key: 'd', label: 'D' }] })
  expect(blocks).toHaveLength(2)
  expect((blocks[1] as { items: unknown[] }).items).toHaveLength(9)
})

test('buttons that are one choice: only a true pick, and the one that is on', () => {
  const items = [{ key: 'a', label: 'A', on: true }, { key: 'b', label: 'B' }]
  const { blocks } = shownOf({ rev: 1, at: 0, blocks: [{ type: 'actions', pick: true, items }, { type: 'actions', pick: 1, items: [{ key: 'c', label: 'C' }] }] })
  expect(blocks).toEqual([{ type: 'actions', pick: true, items }, { type: 'actions', items: [{ key: 'c', label: 'C' }] }])
})

test('rows to select: only a true select, and buttons for a row only with the list they name there to select from', () => {
  const rows = [{ key: 7, what: 'Seven' }], items = [{ key: 'a', label: 'A' }]
  const shown = (blocks: object[]): object[] => shownOf({ rev: 1, at: 0, blocks: blocks as never }).blocks
  const list = { type: 'list', key: 'l', select: true, rows: [{ key: '7', what: 'Seven' }] }
  expect(shown([{ type: 'actions', row: 'l', items }, { type: 'list', key: 'l', select: true, rows }])).toEqual([{ type: 'actions', row: 'l', items }, list])
  expect(shown([{ type: 'list', key: 'l', select: 1, rows }, { type: 'actions', row: 'l', items }, { type: 'actions', items: [{ key: 'b', label: 'B' }] }])).toEqual([{ type: 'list', key: 'l', rows: list.rows }, { type: 'actions', items: [{ key: 'b', label: 'B' }] }])
  const table = { type: 'table', key: 't', select: true, columns: [{ title: 'Zone' }], rows: [{ key: 'x', cells: ['Felwood'] }] }
  expect(shown([table, { type: 'actions', row: 't', items }])).toEqual([table, { type: 'actions', row: 't', items }])
})

test('a heading that folds takes the blocks down to the next heading out of sight, and nothing else', () => {
  const { blocks } = shownOf({ rev: 1, at: 0, blocks: [
    { type: 'text', text: 'Top' },
    { type: 'heading', key: 'a', text: 'A', fold: true },
    { type: 'text', text: 'In A' },
    { type: 'list', key: 'l', rows: [] },
    { type: 'heading', key: 5, text: 'B', fold: true },
    { type: 'text', text: 'In B' },
    { type: 'heading', text: 'C', fold: 'yes' },
    { type: 'text', text: 'In C' },
  ] })
  expect(blocks[4]).toEqual({ type: 'heading', key: '5', text: 'B', fold: true })
  expect(blocks[6]).toEqual({ type: 'heading', text: 'C' })
  const seen = (...shut: string[]): string[] => unfolded(blocks, (key) => shut.includes(key)).map((b) => ('text' in b ? b.text : b.type))
  expect(seen()).toHaveLength(8)
  expect(seen('a')).toEqual(['Top', 'A', 'B', 'In B', 'C', 'In C'])
  expect(seen('a', '5')).toEqual(['Top', 'A', 'B', 'C', 'In C'])
})

test('the notices: three of an addon at most, each once, the text as a text', () => {
  expect(noticesOf({ all: [
    { id: 'A:a', text: 'One' }, { id: 'A:a', text: 'Again' }, { id: 'A:b', text: '<i>Two</i>', tone: 'pink' }, { id: 'A:c', text: 'Three', place: { map: 1, x: 200, y: 1 } }, { id: 'A:d', text: 'Four' },
    { id: 'B:a', text: 'x'.repeat(300) }, { id: 'nofolder', text: 'x' }, { id: 'B:b' },
  ] })).toEqual([{ id: 'A:a', text: 'One' }, { id: 'A:b', text: '<i>Two</i>' }, { id: 'A:c', text: 'Three' }, { id: 'B:a', text: 'x'.repeat(100) }])
  expect(noticesOf(null)).toEqual([])
})

test('a workspace an addon suggests: its columns with the panels there are, each once; ours by the names of the API', () => {
  const offer = (cols: unknown, more: object = {}): unknown => offersOf({ addons: [{ id: 'A', title: 'A', all: [{ id: 'A:planner', kind: 'panel', title: 'P' }, { id: 'A:workspace:w', kind: 'workspace', title: 'Questing', cols, ...more }] }] })![0]!.workspaces
  expect(offer([{ w: 65, cells: [{ p: ['map'] }] }, { cells: [{ h: 25, p: ['next'] }, { p: ['my:planner', 'guide'] }] }], { about: 'What' })).toEqual([
    { id: 'A:workspace:w', title: 'Questing', about: 'What', columns: [{ width: 65, cells: [{ panels: ['map'] }] }, { cells: [{ height: 25, panels: ['next'] }, { panels: ['ext:A:planner', 'guide'] }] }] },
  ])
  // Not known, not the addon's own, there twice, a size that is none: only that goes, and what is left empty with it.
  expect(offer([{ w: 0, cells: [{ h: 'x', p: ['auction', 'chart', 'constructor', 7, 'my:other', 'search'] }] }, { cells: [{ p: ['auction'] }] }, 4])).toEqual([{ id: 'A:workspace:w', title: 'Questing', columns: [{ cells: [{ panels: ['search'] }] }] }])
  for (const none of [undefined, 3, [], [{ cells: [] }], [{ cells: [{ p: ['my:other'] }] }]]) expect(offer(none)).toBeUndefined()
  const many = (offer(Array.from({ length: 6 }, (_, i) => ({ cells: [{ p: Object.keys(NAMED).slice(i * 4, i * 4 + 4) }] }))) as { columns: { cells: { panels: string[] }[] }[] }[])[0]!
  expect(many.columns.flatMap((c) => c.cells.flatMap((k) => k.panels))).toHaveLength(12)
  expect(offersOf({ addons: [{ id: 'A', title: 'A', all: Array.from({ length: 5 }, (_, i) => ({ id: `A:workspace:w${i}`, kind: 'workspace', title: 'W', cols: [{ cells: [{ p: ['map'] }] }] })) }] })![0]!.workspaces).toHaveLength(3)
})

test('every panel the API names is one of the app', () => {
  expect(Object.values(NAMED).filter((id) => !(PANELS as readonly string[]).includes(id))).toEqual([])
})
