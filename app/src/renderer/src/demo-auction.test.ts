// The auction house of the live demo (M32-F7): the worker's half with Node away as in a browser (demo-node.ts), the page's half.
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Alert, PricesTold } from '../../shared/ah'

vi.mock('node:fs', () => import('./demo-node'))
vi.mock('node:crypto', () => import('./demo-node'))
vi.mock('node:path', () => import('./demo-node'))

const NOW = '2026-12-22T18:30:00.000Z', EU = { region: 'EU', ruleset: 2, side: 'A' } as const
const LISTING = { region: 'eu', house: 111, name: '', snapshot: '2026-12-22T18:23:00.000Z', items: { '2589': [[12, 40]] } }

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers({ now: Date.parse(NOW) })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** The worker, with a bucket of these files behind it: what it asked for, what it told, and how to ask it. */
async function worker(files: Record<string, unknown>) {
  const asked: { url: string; tag: string | null; cache?: string }[] = [], told: PricesTold[] = [], answers = new Map<number, unknown>()
  const net = { up: true }
  const self = {
    location: { href: 'https://twinmap.app/demo/assets/demo-worker.js' },
    onmessage: null as unknown as (e: { data: { id: number; call: string; args: unknown[] } }) => Promise<void>,
    postMessage: (m: { prices?: PricesTold; id?: number }) => void (m.prices ? told.push(m.prices) : answers.set(m.id!, m)),
  }
  vi.stubGlobal('self', self)
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    const tag = (init.headers as Record<string, string> | undefined)?.['if-none-match'] ?? null
    asked.push({ url: url.replace('https://prices.twinmap.app/prices/', ''), tag, cache: init.cache })
    if (!net.up) return Promise.reject(new TypeError('Failed to fetch'))
    const body = files[asked.at(-1)!.url]
    return Promise.resolve(tag ? new Response(null, { status: 304 }) : body ? new Response(JSON.stringify(body), { headers: { etag: '"one"' } }) : new Response('', { status: 404 }))
  })
  const buffer = globalThis.Buffer
  await import('./demo-worker')
  globalThis.Buffer = buffer // the worker puts its own there, which the test runner cannot do with
  let id = 0
  const ask = async (call: string, ...args: unknown[]): Promise<unknown> => {
    await self.onmessage({ data: { id: ++id, call, args } })
    await vi.advanceTimersByTimeAsync(0)
    return answers.get(id)
  }
  return { asked, told, ask, net }
}

test('in the worker: nothing asked before a house is; its listing, then the hours and the days only when asked; no price left to the browser', async () => {
  const w = await worker({ 'eu/111.json': LISTING, 'eu/111/hours.json': { hours: ['2026-12-22T17:23:00.000Z'], keys: { '2589': [[10, 11, 30]] } } })
  await w.ask('ah-house', null)
  await w.ask('ah-again')
  expect(await w.ask('ah-history', ['2589'], 0)).toEqual({ id: 3, none: true })
  expect([w.asked, w.told]).toEqual([[], []])

  await w.ask('ah-house', 'EU', 111, 'enUS')
  expect(w.told.at(-1)).toMatchObject({ region: 'EU', house: 111, listing: LISTING, error: null })
  expect(w.asked.map((a) => a.url)).toEqual(['eu/111.json'])
  expect(await w.ask('ah-history', ['2589'], 0)).toMatchObject({ answer: { '2589': { hours: [{ p: [10, 11, 30] }, { p: [12, 12, 40] }], days: [] } } })
  expect(w.asked.map((a) => a.url)).toEqual(['eu/111.json', 'eu/111/hours.json'])
  await w.ask('ah-day-lows')
  expect(w.asked.slice(2).map((a) => a.url).sort()).toEqual([16, 17, 18, 19, 20, 21].map((d) => `eu/111/2026-12-${d}.json`))
  expect(new Set(w.asked.map((a) => a.cache))).toEqual(new Set(['no-store']))
})

test('in the worker: the next listing is asked for when it should be there, with the tag of the one here, and no more once the house is taken off', async () => {
  const w = await worker({ 'eu/111.json': LISTING })
  await w.ask('ah-house', 'EU', 111, 'enUS')
  await vi.advanceTimersByTimeAsync(67 * 60_000) // 75 minutes after its snapshot, 68 from now
  expect(w.asked).toHaveLength(1)
  await vi.advanceTimersByTimeAsync(60_000)
  expect(w.asked.map((a) => a.tag)).toEqual([null, '"one"'])
  expect(w.told.at(-1)!.listing).toEqual(LISTING)

  // The network gone, in a browser's words: said in the language of the page.
  w.net.up = false
  await w.ask('ah-again')
  expect(w.told.at(-1)).toMatchObject({ listing: LISTING, error: 'Twinmap could not reach prices.twinmap.app.' })
  await w.ask('ah-house', null)
  expect(w.told.at(-1)).toMatchObject({ house: null, listing: null })
  const before = w.asked.length
  await vi.advanceTimersByTimeAsync(24 * 3_600_000)
  expect(w.asked).toHaveLength(before)
})

/** The page's half: what it asked of the worker, what it told the window, what this browser keeps. */
async function page(kept: Record<string, string> = {}) {
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => void (kept[k] = v) })
  const { startAuction } = await import('./demo-auction')
  const { demoAh } = await import('./demo-ah')
  const work = vi.fn((_call: string, _args: unknown[]) => Promise.resolve({ none: true as const }))
  const told: Record<string, unknown> = {}, toGame = vi.fn()
  const auction = startAuction(work, (channel, x) => void (told[channel] = x), toGame)
  return { auction, demoAh, work, told, toGame, kept, asked: () => work.mock.calls.map(([call, args]) => [call, ...args]) }
}

test('on the page: Castor asks nothing; a house is asked for once in sight, and taken off with the character', async () => {
  const p = await page()
  p.demoAh.show(null, true, 'Castor Twinmap')
  p.demoAh.show(EU, false, 'Aldric Fenwatch')
  expect(p.asked()).toEqual([])
  p.demoAh.show(EU, true, 'Aldric Fenwatch')
  p.demoAh.show(EU, false, 'Aldric Fenwatch') // the map again: the prices go on
  p.demoAh.show(EU, true, 'Aldric Fenwatch')
  expect(p.asked()).toEqual([['ah-house', 'EU', 111, 'enUS']])
  p.demoAh.show({ ...EU, side: 'H' }, false, 'Morga Ashhide') // another character: its house waits for the tab
  p.demoAh.show(null, true, 'Castor Twinmap')
  expect(p.asked()).toEqual([['ah-house', 'EU', 111, 'enUS'], ['ah-house', null]])
  expect(await p.auction.calls.ahHistory(['2589'], 0)).toEqual({})
  expect(await p.auction.calls.ahDayLows()).toBe(null)
})

test('on the page: alerts stay in the browser with no price of Blizzard and no name, and show for the character whose house it is', async () => {
  const p = await page()
  p.demoAh.show(EU, true, 'Aldric Fenwatch')
  p.auction.prices({ region: 'EU', house: 111, listing: LISTING as never, checked: 1, error: null })
  await p.auction.calls.ahAlert({ who: 'Aldric Fenwatch', region: 'EU', house: 111, item: 2589, key: null, name: 'Linen Cloth', when: 'below', price: 20, game: true })
  expect(p.told.alerts).toMatchObject([{ who: 'Aldric Fenwatch', met: LISTING.snapshot, at: 12 }])
  expect(p.toGame).toHaveBeenCalledTimes(0) // met, and never for the game: the demo has none
  expect(p.kept['demo-alerts']).not.toContain('Aldric')
  expect(JSON.parse(p.kept['demo-alerts']!)).toMatchObject([{ item: 2589, price: 20, at: null, game: false }])

  p.demoAh.show(null, true, 'Castor Twinmap')
  expect(p.told.alerts).toEqual([])
  // The page opened again, by another character of the same house.
  vi.resetModules()
  const again = await page(p.kept)
  again.demoAh.show(EU, true, 'Berrin Coldwell')
  const [alert] = again.told.alerts as Alert[]
  expect(alert).toMatchObject({ who: 'Berrin Coldwell', item: 2589, met: LISTING.snapshot })
  await again.auction.calls.ahUnalert(alert!.t)
  expect([again.told.alerts, again.kept['demo-alerts']]).toEqual([[], '[]'])
  expect(again.toGame).toHaveBeenCalledTimes(0)
})
