import { expect, test } from 'vitest'
import { addonRoutesFrom, askedFrom, hearAddons, stopOn, type Asked } from './addon-route'
import type { GameMap } from './maps'
import { advance, noRoute, type Route } from './route'

const zone = { id: 1429, name: 'Elwynn Forest', parent: 0, level: 'zone', continent: 0, rect: { minX: 0, maxX: 1000, minY: 0, maxY: 1000 }, area: 12 } as GameMap
const maps = [zone]
const goldshire = { map: 1429, x: 42.1, y: 65.9, title: 'Goldshire' }
const northshire = { map: 1429, x: 48.2, y: 42.0, title: 'Northshire' }
const stop = (s: typeof goldshire) => stopOn(zone, s.x, s.y, s.title)!
const player = (): Route => ({ stops: [stop(goldshire)], next: 0, sent: false })
const owned = (id = 'Questmeister'): Route => ({ stops: [stop(goldshire), stop(northshire)], next: 0, sent: false, owner: id })

const Q = 'Questmeister'
const ask = (row: object, id = Q, n = 1) => addonRoutesFrom({ all: [{ id, n, ...row }] })
/** What becomes of a route when this is asked for the first time. */
const after = (route: Route, asked: ReturnType<typeof ask>, on = maps, off: string[] = []): Route => hearAddons(route, {}, asked, on, off).route

test('the section of an addon route is checked, and a route with a broken stop is left out', () => {
  expect(addonRoutesFrom(null)).toEqual([])
  expect(ask({ stops: [goldshire, northshire], next: 2 })).toEqual([{ id: Q, n: 1, set: 1, stops: [goldshire, northshire], next: 2 }])
  expect(ask({ stops: [goldshire], least: 1 })).toEqual([{ id: Q, n: 1, set: 1, stops: [goldshire], next: 1, least: true }])
  expect(ask({ none: true })).toEqual([{ id: Q, n: 1, set: 1, next: 1 }])
  expect(addonRoutesFrom({ all: [{ id: Q, n: 1, none: true }, { id: Q, n: 2, stops: [goldshire], next: 1 }] })).toHaveLength(1)
  for (const bad of [{ stops: [goldshire, { map: 1 }], next: 1 }, { stops: [], next: 1 }, { stops: [goldshire] }, { stops: [goldshire], next: 1, n: 'x' }, { stops: [goldshire], next: 1, id: 'a:b' }]) expect(ask(bad)).toEqual([])
})

test('an addon fills an empty route, and Next stop is the first remaining stop', () => {
  const route = after(noRoute(), ask({ stops: [goldshire, northshire], least: 1 }))
  expect(route).toEqual({ stops: [stop(goldshire), stop(northshire)], next: 0, sent: false, owner: Q })
})

test('an addon never replaces a route the player made, nor one of another addon', () => {
  for (const asked of [ask({ stops: [northshire], next: 1 }), ask({ none: true })]) {
    expect(after(player(), asked)).toEqual(player())
    expect(after(owned('Other'), asked)).toEqual(owned('Other'))
  }
})

test('an addon replaces, moves and clears the route it set', () => {
  expect(after(owned(), ask({ stops: [northshire, goldshire], next: 2 }))).toEqual({ stops: [stop(northshire), stop(goldshire)], next: 1, sent: false, owner: Q })
  expect(after(owned(), ask({ none: true }))).toEqual(noRoute())
  const sent: Route = { ...owned(), sent: true, t: 9 }, same = { stops: [goldshire, northshire] }
  expect(after(sent, ask({ ...same, next: 1 }))).toBe(sent)
  expect(after(sent, ask({ ...same, least: 2 })), 'on: the game still has this route').toEqual({ ...sent, next: 1 })
  expect(after({ ...sent, next: 2 }, ask({ ...same, least: 2 })).next, 'the player is further on').toBe(2)
  expect(after({ ...sent, next: 2 }, ask({ ...same, next: 1 })), 'back: the game only walks on').toEqual(owned())
})

test('each thing asked is done once: not again when the link comes back, nor after a Clear', () => {
  const first = ask({ stops: [goldshire, northshire], next: 1 }), then = ask({ stops: [goldshire, northshire], least: 2, set: 1 }, Q, 2)
  let now: { route: Route; done: Asked } = { route: noRoute(), done: {} }
  const hear = (asked: ReturnType<typeof ask>) => (now = hearAddons(now.route, now.done, asked, maps))
  hear(first)
  now.route = advance(now.route) // the player skips
  hear([]) // the link is lost
  const before = now
  expect(hear(first)).toEqual(before)
  hear(then)
  expect(now.route.next).toBe(1)
  now.route = noRoute() // Clear
  now.done = askedFrom(JSON.stringify(now.done)) // the app starts again
  hear([])
  expect(hear(then).route).toEqual(noRoute())
  expect(hear(ask({ stops: [goldshire, northshire], least: 3, set: 1 }, Q, 3)).route, 'a step does not put it back').toEqual(noRoute())
  expect(hear(ask({ stops: [northshire], least: 1, set: 4 }, Q, 4)).route.stops, 'a new list is taken').toHaveLength(1)
  now = { route: noRoute(), done: {} }
  expect(hear(then).route.next, 'an app that hears only the last word has the whole route').toBe(1)
})

test('an addon turned off waits, and without the maps nothing is placed yet', () => {
  const asked = ask({ stops: [goldshire], next: 1 })
  for (const [on, off] of [[maps, [Q]], [[], []]] as const) expect(hearAddons(noRoute(), {}, asked, [...on], [...off])).toEqual({ route: noRoute(), done: {} })
  expect(after(noRoute(), asked).stops).toHaveLength(1)
})

test('a stop on a map the app does not draw is left out, and the stop to walk to stays the one asked', () => {
  const route = after(noRoute(), ask({ stops: [{ ...goldshire, map: 99999 }, goldshire, northshire], next: 3 }))
  expect(route.stops).toHaveLength(2)
  expect(route.stops[route.next]?.name).toBe('Northshire')
})

test('what was done is read back checked', () => {
  expect(askedFrom(null)).toEqual({})
  expect(askedFrom('[1]')).toEqual({})
  expect(askedFrom('{"A":3,"b:c":1,"D":"x"}')).toEqual({ A: 3 })
})
