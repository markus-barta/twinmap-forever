import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { t } from './i18n'
import { protocolMismatch, type GameState } from './game'
import { experience, forWindow, keptSections, linkKey, linkStatus, LOST_AFTER, WINDOW_SECTIONS, type LinkSnapshot } from './link'

const NOW = 1_000_000
const link = (game: LinkSnapshot['game'], state: Partial<GameState> = {}, seconds = 600): LinkSnapshot => ({
  game,
  seconds,
  reads: 0,
  cpu: 0,
  state: { sections: {}, updatedAt: {}, protocol: null, blocks: 0, lost: 0, corrupt: 0, ...state },
})
const heard = (ago: number, pos = {}): Partial<GameState> => ({ sections: { pos }, updatedAt: { pos: NOW - ago } })

test('with a fresh position the link is connected, and says nothing on the map', () => {
  expect(linkStatus(link('open', heard(3000)), NOW)).toEqual({ kind: 'connected', word: 'Connected', tone: 'done' })
})

test('in a fight it says the same as out of it', () => {
  expect(linkStatus(link('open', heard(3000, { combat: true })), NOW)).toEqual(linkStatus(link('open', heard(3000)), NOW))
})

test('game closed or minimized comes before anything the strip said earlier', () => {
  expect(linkStatus(link('closed', heard(1000)), NOW)).toMatchObject({ kind: 'closed', word: 'Game not running', tone: 'objective' })
  expect(linkStatus(link('minimized', heard(1000)), NOW)).toMatchObject({ kind: 'minimized', word: 'Game minimized' })
  expect(linkStatus(link('closed'), NOW).line).toContain('The map still works')
})

test('missing Screen Recording permission comes before the protocol, connecting and a fresh position', () => {
  for (const state of [{}, heard(1000), { protocol: protocolMismatch(3) }]) {
    const snapshot = link('open', state, 5)
    expect(linkStatus({ ...snapshot, screenRecording: false }, NOW)).toEqual({ kind: 'lost', word: 'Link lost', tone: 'objective', line: t('app.link.screenRecording') })
    expect(linkStatus({ ...snapshot, screenRecording: undefined }, NOW)).toEqual(linkStatus(snapshot, NOW))
  }
})

test('pause, closed and minimized still come before missing Screen Recording permission', () => {
  for (const game of ['closed', 'minimized'] as const) {
    expect(linkStatus({ ...link(game, heard(1000)), screenRecording: false }, NOW)).toEqual(linkStatus(link(game, heard(1000)), NOW))
  }
  expect(linkStatus({ ...link('open'), paused: true, screenRecording: false }, NOW)).toEqual({ kind: 'paused', word: 'Paused', tone: 'dim' })
})

test('a strip that stops, as when it is paused, is a lost link after two missed heartbeats', () => {
  expect(linkStatus(link('open', heard(LOST_AFTER)), NOW).kind).toBe('connected')
  expect(linkStatus(link('open', heard(LOST_AFTER + 1)), NOW)).toMatchObject({ kind: 'lost', word: 'Link lost', tone: 'objective' })
  expect(linkStatus(link('open', heard(LOST_AFTER + 1, { combat: true })), NOW).kind).toBe('lost')
})

test('a game that never sent anything: connecting at first, then a lost link', () => {
  expect(linkStatus(link('open', {}, 5), NOW)).toEqual({ kind: 'waiting', word: 'Connecting', tone: 'dim' })
  expect(linkStatus(link('open', {}, 60), NOW).kind).toBe('lost')
})

test('a strip that is seen and does not read says so: a filter on the picture, or a window over it', () => {
  const garbled = (ago: number, state: Partial<GameState> = {}): LinkSnapshot => link('open', { ...state, corrupt: 40, corruptAt: NOW - ago })
  expect(linkStatus(garbled(1000), NOW)).toEqual({ kind: 'unreadable', word: 'Link lost', tone: 'objective', line: t('app.link.unreadable') })
  expect(linkStatus(garbled(1000, heard(LOST_AFTER + 1)), NOW).kind).toBe('unreadable')
  // Read well meanwhile, or nothing seen for a while: as before.
  expect(linkStatus(garbled(1000, heard(3000)), NOW).kind).toBe('connected')
  expect(linkStatus(garbled(LOST_AFTER + 1), NOW).kind).toBe('lost')
  expect(linkStatus(link('open', { corrupt: 3, corruptAt: NOW - 1000 }, 5), NOW).kind).toBe('waiting')
})

test('the corner the strip starts at off the screens or covered: said once the link is lost, not before', () => {
  const hidden = { ...link('open'), cornerHidden: true as const }
  expect(linkStatus(hidden, NOW)).toEqual({ kind: 'hidden', word: 'Link lost', tone: 'objective', line: t('app.link.cornerHidden') })
  expect(linkStatus({ ...hidden, seconds: 5 }, NOW).kind).toBe('waiting')
  expect(linkStatus({ ...hidden, paused: true }, NOW).kind).toBe('paused')
  expect(linkStatus({ ...link('open', heard(3000)), cornerHidden: true }, NOW).kind).toBe('connected')
})

test('the strip spoiled by a filter says so once the link is lost', () => {
  expect(linkStatus({ ...link('open'), filtered: true }, NOW)).toEqual({ kind: 'unreadable', word: 'Link lost', tone: 'objective', line: t('app.link.unreadable') })
  expect(linkStatus({ ...link('open', heard(3000)), filtered: true }, NOW).kind).toBe('connected')
})

test('a different protocol says which of the two to update, whatever else is true', () => {
  expect(linkStatus(link('open', { ...heard(1000), protocol: protocolMismatch(3) }), NOW)).toMatchObject({ kind: 'update-app', word: 'Update the app', tone: 'objective' })
  const older = linkStatus(link('open', { protocol: protocolMismatch(0) }, 5), NOW)
  expect(older).toMatchObject({ kind: 'update-addon', word: 'Update the addon' })
  expect(older.line).toContain('Update the addon')
})

test('the experience bar: percent done, and the rested part never past the end of the level', () => {
  expect(experience({ xp: 8432, max: 13600, rested: 2040 })).toEqual({ percent: 62, rested: 15, ready: 0 })
  expect(experience({ xp: 12000, max: 13600, rested: 9000 })!.rested).toBeCloseTo(100 - (12000 / 13600) * 100)
  expect(experience({ xp: 0, max: 400 })).toEqual({ percent: 0, rested: 0, ready: 0 })
  // The XP ready to hand in, from the same end as the rest; more than the level still asks stops at the end of the bar.
  expect(experience({ xp: 50, max: 200, rested: 20 }, 60)).toEqual({ percent: 25, rested: 10, ready: 30 })
  expect(experience({ xp: 50, max: 200 }, 900)!.ready).toBe(75)
  expect(experience({}, 900), 'at the level cap').toBeNull()
  expect(experience({})).toBeNull()
  expect(experience({ xp: 0, max: 0 })).toBeNull()
})

test('inside a dungeon a missing place has its reason on the map, and the link stays connected', () => {
  const inside = (why?: string, lostFor = 0): LinkSnapshot => ({ ...link('open', heard(1000)), inside: { why, lostFor } })
  expect(linkStatus(inside(), NOW), 'the place is known').toEqual({ kind: 'connected', word: 'Connected', tone: 'done' })
  expect(linkStatus(inside('minimap turns'), NOW)).toMatchObject({ kind: 'connected', word: 'Connected' })
  expect(linkStatus(inside('minimap turns'), NOW).line).toContain('Rotate Minimap')
  expect(linkStatus(inside('no rooms'), NOW).line).toContain('no pictures of this dungeon')
  expect(linkStatus(inside('no minimap told'), NOW).line).toContain('update the Twinmap Forever addon')
  // The arrow on the place from the flight masters: nothing said of the minimap.
  expect(linkStatus({ ...link('open', heard(1000, { inst: { id: 230, z: -68.4 } })), inside: { why: 'no minimap told' } }, NOW).line).toBeUndefined()
  // Still looking is said only once it lasts.
  expect(linkStatus(inside('not sure', 4000), NOW).line).toBeUndefined()
  expect(linkStatus(inside('not sure', 12000), NOW).line).toContain('Looking for your place')
  expect(linkStatus(inside('screen not read', 12000), NOW).line).toContain('nothing over it')
  // In a fight too.
  expect(linkStatus({ ...link('open', heard(1000, { combat: true })), inside: { why: 'minimap turns' } }, NOW)).toMatchObject({ kind: 'connected', line: expect.stringContaining('Rotate Minimap') })
  expect(linkStatus({ ...link('open', heard(1000)), inside: null }, NOW).line).toBeUndefined()
})

test('paused, the link says so before anything else, and back from a pause it is connecting until the strip comes', () => {
  expect(linkStatus({ ...link('closed', heard(1000)), paused: true }, NOW)).toEqual({ kind: 'paused', word: 'Paused', tone: 'dim' })
  const back = { ...link('open', heard(LOST_AFTER * 2)), resumedAt: NOW - 3000 }
  expect(linkStatus(back, NOW)).toMatchObject({ kind: 'waiting', word: 'Connecting' })
  expect(linkStatus(back, NOW + LOST_AFTER).kind).toBe('lost')
  expect(linkStatus({ ...link('open', heard(1000)), resumedAt: NOW - 3000 }, NOW).kind).toBe('connected')
})

test('a section that has not arrived again stays the same object, one that arrived is the new one', () => {
  const before = link('open', { sections: { char: { name: 'A', level: 24 }, pos: { x: 1 } }, updatedAt: { char: 5, pos: 7 } })
  // As the window gets the next snapshot: a copy, every object new; only the position arrived again.
  const next = link('open', { sections: { char: { name: 'A', level: 24 }, pos: { x: 2 }, kills: { list: [] } }, updatedAt: { char: 5, pos: 9, kills: 9 } })
  const kept = keptSections(before, next)
  expect(kept.state.sections.char).toBe(before.state.sections.char)
  expect(kept.state.sections.pos).toBe(next.state.sections.pos)
  expect(kept.state.sections.kills).toBe(next.state.sections.kills)
  expect(kept.seconds).toBe(next.seconds)
  expect(keptSections(null, next)).toBe(next)
})

test('the window and the phones get the sections the window reads, and only those', () => {
  // Every section the window's code reads (and linkStatus, which it runs): one more read there and this list must have it too.
  const files = [join(__dirname, 'link.ts'), ...readdirSync(join(__dirname, '../renderer/src'), { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && /\.(svelte|ts)$/.test(f.name) && !f.name.endsWith('.test.ts')).map((f) => join(f.parentPath, f.name))]
  const read = new Set<string>()
  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    expect(text, file).not.toMatch(/state\.sections\??\.?\[/) // a section asked for by a name worked out: the list could not know it
    for (const [, name] of text.matchAll(/state\.sections\??\.(\w+)/g)) read.add(name!)
  }
  expect([...read].sort()).toEqual([...WINDOW_SECTIONS].sort())
  expect(WINDOW_SECTIONS).toEqual(['addonroute', 'bg', 'char', 'dead', 'follow', 'friends', 'group', 'guide', 'guidelive', 'guides', 'inbox', 'journey', 'journeyway', 'kills', 'marks', 'mates', 'pos', 'route', 'time', 'waypoint'])

  const all = { pos: { x: 1 }, char: { level: 24 }, sheet: { p: {} }, questie: [], quests: {}, model: {} }
  const told = forWindow(link('open', { sections: all, updatedAt: { pos: 1, char: 2, sheet: 3, questie: 4, quests: 5, model: 6 } }))
  expect(Object.keys(told.state.sections).sort()).toEqual(['char', 'pos'])
  expect(told.state.sections.pos).toBe(all.pos)
  // The panels of other addons go on their own, once checked (main/ext.ts): never with the snapshot.
  expect(forWindow(link('open', { sections: all, ext: { 'A:q': { rev: 1, blocks: [], at: 1 } } })).state).not.toHaveProperty('ext')
  expect(told.state.updatedAt).toEqual({ pos: 1, char: 2, sheet: 3, questie: 4, quests: 5, model: 6 }) // when anything came: linkStatus
})

test('a snapshot is worth sending when a section came or the link changed, not for its clock', () => {
  const base = link('open', heard(1000))
  expect(linkKey({ ...base, seconds: 999, reads: 12345, cpu: 3.2 })).toBe(linkKey(base))
  for (const other of [link('open', heard(500)), link('minimized', heard(1000)), { ...base, paused: true }, { ...base, resumedAt: NOW }, { ...base, cornerHidden: true as const }, { ...base, filtered: true as const }, { ...base, inside: { why: 'no rooms' } }])
    expect(linkKey(other)).not.toBe(linkKey(base))
})
