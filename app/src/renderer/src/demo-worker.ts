// The live demo's search and ways on foot (M31-F5), the prices of the visitor's own auction house (M32-F7) and the quests
// of the visitor's own character (M32-F5): the app's own code (main/questie.ts, main/walk.ts, shared/plan.ts, main/prices.ts),
// in a worker of the browser instead of the app's threads. What each needs lies beside the page and is fetched the first
// time it is asked for: QuestieDB for the search, the quests and who sells an item, the grid of Shortest Path Forever of a
// continent for a way on foot, the flights and ships (tiles/travel.json) for a journey. Asked { id, call, args }, it answers
// { id, answer }, or { id, none: true } when it has nothing to answer with. The prices come by themselves as well, once a
// house is asked for and then with every new listing: { prices }, what the app tells its window (PricesTold).
// The readers of the app reach for Node's Buffer when they are called (never as they load): it is there by then.
import { Buffer } from './demo-node'
;(globalThis as { Buffer?: unknown }).Buffer = Buffer
import { doerIndex, itemSources, questieOf, search, searchIndex, type Questie } from '../../main/questie'
import { ownQuests, type Told } from '../../main/own-quests'
import { walker, type Tracker, type Walker } from '../../main/walk'
import { startPrices } from '../../main/prices'
import { setLang } from '../../shared/i18n'
import { navFrom } from '../../shared/nav-data'
import { plan, planAskFrom, type Where } from '../../shared/plan'
import { unitsOfWorld, worldOfUnits } from '../../shared/geo'
import { farAskFrom, trackAskFrom, walkAskFrom, type FarAsk, type TrackAsk, type WalkAsk } from '../../shared/walk'
import type { Travel } from '../../shared/services'
import type { Found } from '../../shared/search'

const beside = (file: string): string => new URL(file, (self as unknown as { location: Location }).location.href.replace(/assets\/[^/]*$/, '')).href
const text = (file: string): Promise<string | null> => fetch(beside(file)).then((r) => (r.ok ? r.text() : null)).catch(() => null)

let questie: Promise<Questie | null> | null = null
const questieDb = (): NonNullable<typeof questie> => (questie ??= text('questie.txt').then((t) => (t ? questieOf(t, 'enUS') : null)))
let names: { index: ReturnType<typeof searchIndex>; doers: ReturnType<typeof doerIndex> } | null = null // made at the first search

// What Questie knows of the quests beside QuestieDB (scripts/demo-quests.js): those it never shows, as they are not in the
// game, and the XP of each, in a row (quest, level, XP). Without it no quest to take is shown, and no XP.
let questFacts: Promise<{ hidden: Set<number>; xp: number[] } | null> | null = null
const questsBeside = (): NonNullable<typeof questFacts> =>
  (questFacts ??= text('quests.json').then((t) => {
    const told = t ? (JSON.parse(t) as { hidden: number[]; xp: number[] }) : null
    return told && { hidden: new Set(told.hidden), xp: told.xp }
  }).catch(() => null))

const finders = new Map<number, Promise<Walker | null>>()
const finder = (continent: number): Promise<Walker | null> => {
  if (!finders.has(continent)) finders.set(continent, text(`nav/nav${continent}.json`).then((t) => {
        const nav = t ? navFrom(t) : null
        return nav && walker(nav)
      }).catch(() => null))
  return finders.get(continent)!
}
const trackers = new Map<number, Tracker>()
let travel: Promise<Travel | null> | null = null

// The prices, made at the first house asked for: until then nothing is asked of prices.twinmap.app. No price stays in the
// browser (design notes, M32-F1), its own cache of the network included: kept in this worker while the page is open.
let prices: ReturnType<typeof startPrices> | null = null
const pricesOf = (): ReturnType<typeof startPrices> => (prices ??= startPrices('', (told) => self.postMessage({ prices: told }), undefined, undefined, (url, init) => fetch(url, { ...init, cache: 'no-store' })))

async function answer(call: string, args: unknown[]): Promise<unknown> {
  if (call === 'search') {
    const db = await questieDb()
    if (!db || typeof args[0] !== 'string') return undefined
    names ??= { index: searchIndex(db), doers: doerIndex(db) }
    return search(db, names.index, args[0].slice(0, 80), undefined, names.doers) as Found[]
  }
  if (call === 'item-sources') {
    const db = await questieDb()
    return db && Number.isInteger(args[0]) ? itemSources(db, args[0] as number) : undefined
  }
  // The quests of the visitor's own character (Told in main/own-quests.ts): the pins and the log, as the app tells its window.
  if (call === 'quests') {
    const [db, facts] = await Promise.all([questieDb(), questsBeside()])
    if (!db) return undefined
    const xp = facts?.xp ?? []
    if (!db.xp.size) for (let i = 0; i + 2 < xp.length; i += 3) db.xp.set(xp[i]!, [xp[i + 1]!, xp[i + 2]!])
    return ownQuests(db, args[0] as Told, facts?.hidden ?? null)
  }
  if (call === 'walk') {
    const ask = walkAskFrom(args[0]) as WalkAsk | null
    const find = ask && (await finder(ask.continent))
    if (!ask || !find) return undefined
    const walk = find(worldOfUnits(ask.from), worldOfUnits(ask.to), ask.fromZ, ask.toZ, undefined, ask.side)
    return walk ? { points: walk.points.map(([x, y], i) => ({ ...unitsOfWorld(x, y), z: Math.round(walk.heights[i]!) })), yards: walk.yards } : null
  }
  if (call === 'walk-far') {
    const ask = farAskFrom(args[0]) as FarAsk | null
    const find = ask && (await finder(ask.continent))
    if (!ask || !find) return undefined
    return find.far(worldOfUnits(ask.from), ask.to.map(worldOfUnits), ask.reach)
  }
  if (call === 'walk-track') {
    const ask = trackAskFrom(args[0]) as TrackAsk | null
    const find = ask && (await finder(ask.continent))
    if (!ask || !find) return undefined
    if (!trackers.has(ask.continent)) trackers.set(ask.continent, find.track())
    const told = trackers.get(ask.continent)!(worldOfUnits(ask.at), ask.indoors)
    return told ? { over: told.over, under: told.under, z: told.z } : null
  }
  if (call === 'plan') {
    const ask = planAskFrom(args[0])
    if (!ask) return undefined
    const flights = await (travel ??= text('tiles/travel.json').then((t) => (t ? (JSON.parse(t) as Travel) : null)))
    if (!flights) return undefined
    const walks = new Map<number, Walker | null>()
    for (const continent of new Set([ask.from[0], ask.to[0]])) walks.set(continent, await finder(continent))
    return plan(ask, flights, (a, b, reach) => {
      const walk = walks.get(a[0])?.([a[1], a[2]], [b[1], b[2]], a[3], b[3], reach, ask.side)
      return walk ? { yards: walk.yards, points: walk.points.map(([x, y], i): Where => [a[0], x, y, walk.heights[i]!]) } : null
    })
  }
  // A house (region, number, the language what goes wrong is said in), or null for none: nothing more is asked then.
  if (call === 'ah-house') {
    setLang(args[2])
    if (args[0] !== null || prices) pricesOf().want(args[0], args[1])
    return null
  }
  if (call === 'ah-again') return (prices?.again(), null)
  if (call === 'ah-history') return prices ? prices.history(args[0], args[1]) : undefined
  if (call === 'ah-day-lows') return prices ? prices.dayLows() : undefined
  return undefined
}

self.onmessage = async (e: MessageEvent<{ id: number; call: string; args: unknown[] }>) => {
  const { id, call, args } = e.data
  try {
    const out = await answer(call, args)
    self.postMessage(out === undefined ? { id, none: true } : { id, answer: out })
  } catch {
    self.postMessage({ id, none: true })
  }
}
