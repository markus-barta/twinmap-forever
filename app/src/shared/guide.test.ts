import { expect, test } from 'vitest'
import { guideAskFrom, guideFrom, guideMarks, waypointFrom } from './guide'

// As the addon sends Polestar's guide (addon/tests/guide.test.js).
const ID = 'forever/alliance/human/01-elwynn-forest'
const SENT = {
  src: 'Polestar', v: '0.4.3.1', id: ID, title: 'Elwynn Forest', group: 'Leveling', cmds: ['prev', 'next', 'skip', 'unskip', 'goto', 'guide', 'fly'],
  steps: [
    { n: 1, title: 'Northshire Abbey', lines: [{ k: 'turnin', t: 'Turn in A Threat Within', q: 783, d: 1 }], at: { m: 1429, x: 48.6, y: 42.75 } },
    { n: 2, title: 'The Defias camp', note: 'East of the Abbey.', lines: [{ k: 'collect', t: 'Collect Red Burlap Bandana', q: 18, c: [3, 12] }, { k: 'dance', t: 'Dance' }], at: { m: 1429, x: 53, y: 49.15 } },
    { n: 3, title: 'The Big Picture', why: 'Only from level 5', lines: [], at: { m: 1429, x: 47.05, y: 32.28 } },
    { n: 4, title: 'Milly Osworth', lines: [], at: { m: 1429, x: 50, y: 30 } },
    { n: 5, title: 'Nowhere', lines: [] },
  ],
}
const LIVE = { id: ID, cur: 2, st: 'dcxnn', ln: [[2, [0, 5, 12], [1]]], target: { m: 1429, x: 52.5, y: 49.4, label: 'Kill Defias Thug', k: 'collect', q: 18 } }
const OFFERED = { src: 'Polestar', list: [{ id: ID, title: 'Elwynn Forest', group: 'Leveling', lo: 1, hi: 10 }] }

test('the guide, its steps as the addon numbers them and as they stand now', () => {
  const guide = guideFrom(SENT, LIVE, OFFERED)
  expect(guide?.kind).toBe('guide')
  if (guide?.kind !== 'guide') return
  expect(guide.commands, 'a command the app does not know is left out').toEqual(['prev', 'next', 'skip', 'unskip', 'goto', 'guide'])
  expect(guide.steps.map((s) => `${s.n}${s.state[0]}`).join(' ')).toBe('1d 2c 3l 4n 5n')
  expect(guide.current).toBe(2)
  expect(guide.done).toBe(1)
  expect(guide.steps[1]!.lines).toEqual([
    { kind: 'collect', text: 'Collect Red Burlap Bandana', quest: 18, done: false, count: [5, 12] },
    { kind: 'note', text: 'Dance', done: true },
  ])
  expect(guide.target).toEqual({ m: 1429, x: 52.5, y: 49.4, label: 'Kill Defias Thug', kind: 'collect', quest: 18 })
  expect(guide.guides).toEqual([{ id: ID, title: 'Elwynn Forest', group: 'Leveling', lo: 1, hi: 10 }])
})

test('the state of another guide, or of a guide of another length, is not taken', () => {
  for (const live of [{ ...LIVE, id: 'another' }, { ...LIVE, st: 'dc' }]) {
    const guide = guideFrom(SENT, live, null)
    if (guide?.kind !== 'guide') throw new Error('no guide')
    expect(guide.steps.filter((s) => s.state !== 'next').map((s) => s.n), JSON.stringify(live)).toEqual(live.id === ID ? [2] : [])
  }
})

test('no guide addon, no guide open, a guide addon that changed', () => {
  expect(guideFrom(undefined, undefined, undefined)).toBeUndefined()
  expect(guideFrom({ none: true }, null, null)).toEqual({ kind: 'none' })
  expect(guideFrom({ src: 'Polestar', v: '0.4.3.1', none: true }, null, null)).toEqual({ kind: 'none', source: 'Polestar', version: '0.4.3.1' })
  expect(guideFrom({ src: 'Polestar', unread: ['Engine.StepNumber'] }, null, null)).toEqual({ kind: 'unread', source: 'Polestar', missing: ['Engine.StepNumber'] })
})

test('a guide addon that keeps its guide to itself: the command that shows it, and only where its arrow points', () => {
  expect(guideFrom({ src: 'Guidelime', v: '6.026', private: '/lime debug true' }, { target: { m: 1429, x: 43.8, y: 65.8 } }, null)).toEqual({
    kind: 'private', source: 'Guidelime', version: '6.026', command: '/lime debug true', target: { m: 1429, x: 43.8, y: 65.8 },
  })
  expect(guideFrom({ src: 'Guidelime', private: '/lime debug true' }, null, null)).toEqual({ kind: 'private', source: 'Guidelime', command: '/lime debug true' })
})

test('the map shows the current step and the three after it that have a place', () => {
  expect(guideMarks(guideFrom(SENT, LIVE, null))).toEqual([
    { n: 2, title: 'The Defias camp', at: { m: 1429, x: 53, y: 49.15 }, current: true },
    { n: 4, title: 'Milly Osworth', at: { m: 1429, x: 50, y: 30 }, current: false },
  ])
  expect(guideMarks(guideFrom(SENT, null, null)), 'no step known as current').toEqual([])
})

test('a command asked by the window is checked', () => {
  expect(guideAskFrom({ c: 'next', g: ID })).toEqual({ c: 'next', g: ID })
  expect(guideAskFrom({ c: 'goto', g: ID, n: 3 })).toEqual({ c: 'goto', g: ID, n: 3 })
  expect(guideAskFrom({ c: 'goto', g: ID })).toBeNull()
  expect(guideAskFrom({ c: 'guide', to: 'RestedXP Forever Guide (A)||01-06 Northshire' })).toEqual({ c: 'guide', to: 'RestedXP Forever Guide (A)||01-06 Northshire' })
  expect(guideAskFrom({ c: 'next' }), 'on no guide').toBeNull()
  expect(guideAskFrom({ c: 'cast', g: ID })).toBeNull()
  expect(guideAskFrom({ c: 'next', g: 'a\nb' })).toBeNull()
})

test("TomTom's arrow and the game's map pin, as the addon sends them (addon/tests/guide-waypoint.test.js)", () => {
  expect(waypointFrom({ m: 1429, x: 47.69, y: 41.42, label: 'Sell Junk and Repair', from: 'WoWPro' })).toEqual({ m: 1429, x: 47.69, y: 41.42, label: 'Sell Junk and Repair', source: 'WoWPro' })
  expect(waypointFrom({ m: 1429, x: 47.19, y: 32.23 })).toEqual({ m: 1429, x: 47.19, y: 32.23, source: 'TomTom' })
  expect(waypointFrom({ m: 1429, x: 47.49, y: 41.56, pin: true })).toEqual({ m: 1429, x: 47.49, y: 41.56 })
  expect(waypointFrom([]), 'gone').toBeNull()
  expect(waypointFrom(undefined)).toBeNull()
})

test("chapters and levels, as the addon sends Pathfinder's guide (addon/tests/guide-pathfinder.test.js): a chapter named where it starts", () => {
  const sent = {
    src: 'Forever Pathfinder', v: '1.10.26', id: 'human-priest/a10', title: 'Human Priest', cmds: [],
    steps: [
      { n: 1, title: 'Trainer: Smite', ch: '1. Northshire Valley', lv: 1 },
      { n: 2, title: 'Class letter', lv: 1 },
      { n: 3, title: 'Wand at 5', ch: '2. Goldshire and farms', lv: 5 },
      { n: 4, title: 'No level' },
    ],
  }
  const guide = guideFrom(sent, { id: 'human-priest/a10', cur: 3, st: 'ddcn' }, null)
  if (guide?.kind !== 'guide') throw new Error('no guide')
  expect(guide.steps.map((s) => [s.n, s.chapter, s.level])).toEqual([[1, '1. Northshire Valley', 1], [2, '1. Northshire Valley', 1], [3, '2. Goldshire and farms', 5], [4, '2. Goldshire and farms', undefined]])
  expect(guide.commands).toEqual([])
  expect(guide.current).toBe(3)
})
