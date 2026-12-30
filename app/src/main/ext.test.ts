// What main does with the panels of other addons (ext.ts): what it tells the screens, and what it asks of the game.
import { expect, test } from 'vitest'
import type { ExtKept, ExtTold } from '../shared/ext'
import { createGame } from '../shared/game'
import { LINGER, startExt } from './ext'

const offers = (...all: string[]): unknown => ({ v: 1, addons: all.map((id) => ({ id, title: `The ${id}`, all: [{ id: `${id}:p`, kind: 'panel', title: `Panel of ${id}` }] })) })

// The game as the strip tells it, and main's side: told, every word to the screens; asked, every part "ext" to the game.
function world(open: string[], kept: ExtKept = { off: [], feeds: [], known: [] }, feedsOpen = false) {
  const game = createGame(), told: ExtTold[] = [], asked: Record<string, number>[] = [], w = { open, kept, kepts: 0, way: true, now: 0 }
  let id = 0
  const ext = startExt({
    kept: () => w.kept,
    keep: (to) => ((w.kept = to), w.kepts++),
    open: () => w.open,
    feedsOpen: () => feedsOpen,
    tell: (it) => void told.push(it),
    ask: (part) => w.way && !!asked.push(part.open),
  })
  return {
    ...w, w, ext, told, asked,
    last: () => told.at(-1)!,
    login: () => void (id = 0),
    say(section: string, value: unknown) {
      game.feed({ kind: 'block', id: ++id, negative: false, section, version: ++w.now, part: 1, total: 1, text: JSON.stringify(value) }, w.now)
    },
    at(now: number) {
      w.now = now
      ext.look(game.state, now)
    },
  }
}
const panel = (id: string, r: number, text: string): unknown => ({ id, r, w: [{ type: 'text', text }] })

test('a panel in a workspace is told checked, only when something changed; one in no workspace is not', () => {
  const g = world(['A:p'])
  g.say('char', { level: 1, name: 'Castor' })
  g.say('ext', offers('A', 'B'))
  g.say('ext_a', { id: 'A:p', r: 1, w: [{ type: 'text', text: 'x', tone: 'pink' }, { type: 'later' }] })
  g.say('ext_b', panel('B:p', 1, 'y'))
  g.at(100)
  expect(g.last()).toMatchObject({ known: true, off: [], open: ['A:p'], addons: [{ id: 'A', here: true }, { id: 'B', here: true }] })
  expect(g.last().panels).toEqual({ 'A:p': { at: 3, blocks: [{ type: 'text', text: 'x' }], missing: 1 } })
  const n = g.told.length
  g.at(200)
  g.say('pos', { x: 1 })
  g.at(300)
  expect(g.told).toHaveLength(n)
})

test('the panels in sight are asked for, one out of sight a while longer, and a phone only while it says so', () => {
  const g = world(['A:p', 'B:p'])
  g.at(0)
  g.ext.sight(['B:p', 'A:p', 'C:p', 4], 0)
  expect(g.asked).toEqual([{ 'A:p': 1, 'B:p': 2 }])
  g.ext.sight(['A:p'], 1000)
  g.at(1000 + LINGER - 1)
  expect(g.asked, 'a tab gone through').toHaveLength(1)
  g.at(1000 + LINGER + 300)
  expect(g.asked.at(-1)).toEqual({ 'A:p': 1 })
  g.ext.sight('no', 40_000)
  g.ext.sight(['B:p'], 40_000, true)
  expect(g.asked.at(-1)).toEqual({ 'A:p': 1, 'B:p': 3 })
  g.at(80_000)
  expect(g.asked.at(-1), 'nobody looks any more').toEqual({})
})

test('while there is no way to the game what to ask waits for it, and a way made again asks all anew', () => {
  const g = world(['A:p'])
  g.w.way = false
  g.ext.sight(['A:p'], 0)
  g.at(1000)
  expect(g.asked).toEqual([])
  g.w.way = true
  g.at(2000)
  expect(g.asked).toEqual([{ 'A:p': 1 }])
  g.ext.again()
  g.at(3000)
  expect(g.asked).toEqual([{ 'A:p': 1 }, { 'A:p': 1 }])
})

test('an addon turned off: none of its panels told nor asked for, and it is kept so; on again, back as it was', () => {
  const g = world(['A:p', 'B:p'])
  g.say('ext', offers('A', 'B'))
  g.say('ext_a', panel('A:p', 1, 'x'))
  g.at(100)
  g.ext.sight(['A:p', 'B:p'], 100)
  g.ext.turn('A', false)
  g.ext.turn('Nobody', false)
  expect(g.last()).toMatchObject({ off: ['A'], panels: {} })
  expect(g.w.kept.off).toEqual(['A'])
  g.at(500)
  expect(g.asked.at(-1)).toEqual({ 'B:p': 2 })
  g.ext.turn('A', true)
  expect(g.last().panels).toHaveProperty('A:p')
  g.at(1000)
  expect(g.asked.at(-1)).toEqual({ 'A:p': 3, 'B:p': 2 })
})

test('an addon not running: known only a while after the interface started, kept by name while a workspace has a panel of it', () => {
  const g = world(['A:p'])
  g.say('char', { level: 1, name: 'Castor' })
  g.say('ext', offers('A', 'B'))
  g.say('ext_a', panel('A:p', 1, 'x'))
  g.at(100)
  expect(g.w.kept.known.map((a) => a.id)).toEqual(['A', 'B'])
  // A /reload with both turned off in the game's list: the same character, and no word of any addon.
  g.at(200_000)
  g.login()
  g.say('pos', { x: 1 })
  g.at(200_100)
  expect(g.last(), 'it may still come').toMatchObject({ known: false, panels: { 'A:p': {} } })
  g.at(220_000)
  g.say('pos', { x: 2 })
  g.at(220_100)
  expect(g.last()).toMatchObject({ known: true, addons: [{ id: 'A', title: 'The A', panels: [{ id: 'A:p', title: 'Panel of A' }] }] })
  expect(g.last().addons[0]).not.toHaveProperty('here')
  expect(g.w.kept.known.map((a) => a.id)).toEqual(['A'])
  // Back.
  g.say('ext', offers('A'))
  g.at(230_000)
  expect(g.last().addons[0]).toMatchObject({ here: true })
})

test('started again with the game closed: the names are there, and nothing is known of who runs', () => {
  const g = world(['A:p'], { off: [], feeds: [], known: [{ id: 'A', title: 'The A', panels: [{ id: 'A:p', title: 'Panel of A' }], feeds: [] }] })
  g.at(60_000)
  expect(g.last()).toMatchObject({ known: false, panels: {}, addons: [{ id: 'A', title: 'The A' }] })
  expect(g.w.kepts).toBe(0)
})

test('a fight that holds something back is said on its panel alone', () => {
  const g = world(['A:p', 'B:p'])
  g.say('ext', offers('A', 'B'))
  g.say('ext_a', panel('A:p', 1, 'x'))
  g.say('ext_b', panel('B:p', 1, 'y'))
  g.say('pos', { combat: true, held: ['ext_b'] })
  g.at(100)
  expect(g.last().panels['A:p']).not.toHaveProperty('held')
  expect(g.last().panels['B:p']).toMatchObject({ held: true })
  g.say('pos', { x: 1 })
  g.at(200)
  expect(g.last().panels['B:p']).not.toHaveProperty('held')
})

test('a new name of a panel is kept when the app closes, not at every change', () => {
  const g = world(['A:p'])
  g.say('ext', offers('A'))
  g.at(100)
  expect(g.w.kepts).toBe(1)
  g.say('ext', { addons: [{ id: 'A', title: 'The A', all: [{ id: 'A:p', kind: 'panel', title: 'Queue (3)' }] }] })
  g.at(200)
  expect(g.last().addons[0]!.panels[0]!.title).toBe('Queue (3)')
  expect(g.w.kepts).toBe(1)
  g.ext.flush()
  expect(g.w.kept.known[0]!.panels[0]!.title).toBe('Queue (3)')
})

// An addon with a panel and two feeds, one of them of LibDataBroker.
const feeds = (id: string, ...more: unknown[]): unknown => ({ v: 1, addons: [{ id, title: `The ${id}`, all: [{ id: `${id}:p`, kind: 'panel', title: 'P' }, { id: `${id}:feed:gold`, kind: 'feed', title: 'Gold' }, { id: `${id}:feed:ldb-bags-00ab12`, kind: 'feed', title: 'Bags' }, ...more] }] })
const feed = (id: string, r: number, value: unknown, lines?: unknown[]): unknown => ({ id, r, w: [{ type: 'feed', value }, ...(lines ? [{ type: 'lines', lines }] : [])] })

test('feeds: none chosen at first; one chosen is told and kept, with its name, and asked of the game while in sight', () => {
  const g = world([], undefined, true)
  g.say('char', { level: 1, name: 'Castor' })
  g.say('ext', feeds('A'))
  g.say('ext_a', feed('A:feed:gold', 1, { rate: { money: 184500 }, per: 'hour' }, ['Best: Stratholme', ['Session', { money: 900 }], { nope: 1 }]))
  g.at(100)
  expect(g.last()).toMatchObject({ feeds: [], feedsOpen: true, addons: [{ feeds: [{ id: 'A:feed:gold', title: 'Gold' }, { id: 'A:feed:ldb-bags-00ab12' }] }] })
  expect(g.last().panels).toEqual({})
  g.ext.choose('A:feed:gold', true)
  g.ext.choose('A:feed:nothing', true)
  expect(g.last().feeds).toEqual(['A:feed:gold'])
  expect(g.last().panels['A:feed:gold']).toEqual({ at: 3, blocks: [], feed: { value: { rate: { money: 184500 }, per: 'hour' }, lines: ['Best: Stratholme', ['Session', { money: 900 }]] } })
  expect(g.w.kept).toMatchObject({ feeds: ['A:feed:gold'], known: [{ id: 'A', panels: [{ id: 'A:p' }], feeds: [{ id: 'A:feed:gold', title: 'Gold' }] }] })
  g.ext.sight(['A:feed:gold'], 200)
  expect(g.asked.at(-1)).toEqual({ 'A:feed:gold': 1 })
  g.ext.choose('A:feed:gold', false)
  expect(g.w.kept.feeds).toEqual([])
})

test('the list to choose from: every feed asked while it is open, and told as it comes; a feed not offered now stays chosen, said away', () => {
  const g = world([])
  g.say('ext', feeds('A'))
  g.at(100)
  g.ext.sight(['A:feed:gold', 'A:feed:ldb-bags-00ab12'], 100)
  expect(g.asked.at(-1)).toEqual({ 'A:feed:gold': 1, 'A:feed:ldb-bags-00ab12': 2 })
  g.say('ext_a', feed('A:feed:ldb-bags-00ab12', 1, { said: ['12', 237618, '<b>'] }))
  g.at(200)
  expect(g.last().panels['A:feed:ldb-bags-00ab12']!.feed).toEqual({ value: { said: ['12', 237618, '<b>'] } })
  g.ext.choose('A:feed:ldb-bags-00ab12', true)
  g.ext.sight([], 300)
  g.say('ext', { v: 1, addons: [{ id: 'A', title: 'The A', all: [{ id: 'A:p', kind: 'panel', title: 'P' }] }] })
  g.at(400)
  expect(g.last().addons[0]!.feeds).toEqual([{ id: 'A:feed:ldb-bags-00ab12', title: 'Bags', away: true }])
  expect(g.last().panels).toHaveProperty(['A:feed:ldb-bags-00ab12'])
})

test('an addon not running keeps the names of the feeds chosen of it; one turned off has none told', () => {
  const g = world([])
  g.say('char', { level: 1, name: 'Castor' })
  g.say('ext', feeds('A'))
  g.say('ext_a', feed('A:feed:gold', 1, 5))
  g.at(100)
  g.ext.choose('A:feed:gold', true)
  g.ext.turn('A', false)
  expect(g.last().panels).toEqual({})
  g.ext.turn('A', true)
  g.at(200_000)
  g.login()
  g.say('pos', { x: 1 })
  g.at(220_000)
  g.say('pos', { x: 2 })
  g.at(220_100)
  expect(g.last()).toMatchObject({ known: true, feeds: ['A:feed:gold'], addons: [{ id: 'A', panels: [{ id: 'A:p' }], feeds: [{ id: 'A:feed:gold', title: 'Gold' }] }] })
})

test('a click on a button or a box of a panel shown goes with the clicks of the last minute; anything else is refused', () => {
  const g = world(['A:p'])
  g.say('char', { level: 1, name: 'Castor' })
  g.say('ext', offers('A'))
  g.say('ext_a', { id: 'A:p', r: 1, w: [{ type: 'actions', items: [{ key: 'new', label: 'New' }, { key: 'zone', label: 'Zone', check: true }] }] })
  g.at(100)
  const one = g.ext.click({ id: 'A:p', k: 'new' }, 1000)
  expect(one).toEqual({ t: 1000, act: [{ t: 1000, id: 'A:p', k: 'new' }] })
  expect(g.ext.click({ id: 'A:p', k: 'zone', on: true }, 1000)?.act).toEqual([{ t: 1000, id: 'A:p', k: 'new' }, { t: 1001, id: 'A:p', k: 'zone', on: true }])
  expect(g.ext.click({ id: 'A:p', k: 'new' }, 70_000)?.act, 'a minute later the old ones are gone').toEqual([{ t: 70_000, id: 'A:p', k: 'new' }])
  for (const asked of [{ id: 'A:p', k: 'gone' }, { id: 'A:p', k: 'new', on: true }, { id: 'A:p', k: 'zone' }, { id: 'B:p', k: 'new' }, null, 'new'])
    expect(g.ext.click(asked, 80_000), JSON.stringify(asked)).toBeNull()
  g.ext.turn('A', false)
  expect(g.ext.click({ id: 'A:p', k: 'new' }, 90_000), 'an addon turned off').toBeNull()
})

test('a button for a row goes with a row of its list, and with nothing else', () => {
  const g = world(['A:p'])
  g.say('char', { level: 1, name: 'Castor' })
  g.say('ext', offers('A'))
  g.say('ext_a', { id: 'A:p', r: 1, w: [
    { type: 'list', key: 'alts', select: true, rows: [{ key: 'Ysolde', what: 'Ysolde' }, { key: 12, what: 'Twelve' }] },
    { type: 'actions', row: 'alts', items: [{ key: 'bags', label: 'Bags' }] },
    { type: 'actions', items: [{ key: 'new', label: 'New' }] },
  ] })
  g.at(100)
  expect(g.ext.click({ id: 'A:p', k: 'bags', r: 'Ysolde' }, 1000)?.act).toEqual([{ t: 1000, id: 'A:p', k: 'bags', r: 'Ysolde' }])
  expect(g.ext.click({ id: 'A:p', k: 'bags', r: '12' }, 100_000)?.act).toEqual([{ t: 100_000, id: 'A:p', k: 'bags', r: '12' }])
  for (const asked of [{ id: 'A:p', k: 'bags' }, { id: 'A:p', k: 'bags', r: 'Nobody' }, { id: 'A:p', k: 'bags', r: 12 }, { id: 'A:p', k: 'new', r: 'Ysolde' }])
    expect(g.ext.click(asked, 200_000), JSON.stringify(asked)).toBeNull()
})

test('the notices of the addons running and not turned off, and what became of the clicks, from this run of the interface', () => {
  const g = world([])
  g.say('char', { level: 1, name: 'Castor' })
  g.say('ext', offers('A', 'B'))
  g.say('notices', { all: [{ id: 'A:done', text: 'Queue done', tone: 'good' }, { id: 'B:rare', text: 'Rare up', place: { map: 1436, x: 50, y: 25 } }, { id: 'C:x', text: 'Not running' }, { id: 'A:bad', text: '' }] })
  g.say('acts', { all: [{ t: 5, s: 'd' }, { t: 6, s: 'x', why: 'no', say: 'Nothing to count' }, { t: 7, s: 'maybe' }] })
  g.at(100)
  expect(g.last().notices).toEqual([{ id: 'A:done', text: 'Queue done', tone: 'good' }, { id: 'B:rare', text: 'Rare up', place: { map: 1436, x: 50, y: 25 } }])
  expect(g.last().acts).toEqual({ 5: { s: 'd' }, 6: { s: 'x', why: 'no', say: 'Nothing to count' } })
  g.ext.turn('B', false)
  expect(g.last().notices.map((n) => n.id)).toEqual(['A:done'])
})
