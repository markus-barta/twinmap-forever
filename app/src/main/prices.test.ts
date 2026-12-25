import { mkdtempSync, readFileSync, utimesSync, writeFileSync, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import type { PricesTold } from '../shared/ah'
import { startPrices } from './prices'

const LISTING = { region: 'eu', house: 111, name: 'Alliance Auction House', snapshot: new Date().toISOString(), items: { 2589: [[12, 40]] } }

test('the prices of a house come from the bucket, stay on disk for when the network is gone, and are not fetched again unchanged', async () => {
  let up = true
  const asked: string[] = []
  const server = createServer((req, res) => {
    asked.push(`${req.url} ${req.headers['if-none-match'] ?? ''}`)
    if (!up) return void req.socket.destroy()
    if (req.url !== '/eu/111.json') return void res.writeHead(404).end()
    if (req.headers['if-none-match'] === '"one"') return void res.writeHead(304).end()
    res.writeHead(200, { etag: '"one"', 'content-type': 'application/json' }).end(JSON.stringify(LISTING))
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
  const folder = mkdtempSync(join(tmpdir(), 'twinmap-prices-'))
  // A file from more than 30 days ago is taken away at the start.
  writeFileSync(join(folder, 'eu-110.json'), '{}')
  utimesSync(join(folder, 'eu-110.json'), new Date(Date.now() - 31 * 86_400_000), new Date(Date.now() - 31 * 86_400_000))
  let told: PricesTold | null = null
  const until = async (ok: () => boolean): Promise<void> => {
    for (let t = 0; !ok(); t++) {
      if (t > 100) throw new Error('never')
      await new Promise((r) => setTimeout(r, 20))
    }
  }
  try {
    const prices = startPrices(folder, (t) => (told = t), base)
    expect(existsSync(join(folder, 'eu-110.json'))).toBe(false)
    prices.want('EU', 111)
    await until(() => !!told?.listing)
    expect(told!.listing).toEqual(LISTING)
    expect(JSON.parse(readFileSync(join(folder, 'eu-111.json'), 'utf8'))).toEqual(LISTING)
    prices.stop()

    // The next start: what is on disk at once, and the bucket asked whether it changed.
    told = null
    const again = startPrices(folder, (t) => (told = t), base)
    again.want('EU', 111)
    expect(told!.listing).toEqual(LISTING)
    await until(() => told!.checked !== null)
    expect(asked.at(-1)).toBe('/eu/111.json "one"')
    // Without the network: the prices kept, and what went wrong.
    up = false
    again.again()
    await until(() => told!.error !== null)
    expect(told!.error).toBe('Twinmap could not reach prices.twinmap.app.')
    expect(told!.listing).toEqual(LISTING)
    // A house the bucket has nothing for.
    up = true
    again.want('EU', 112)
    await until(() => told!.error !== null)
    expect([told!.house, told!.listing, told!.error]).toEqual([112, null, 'This house has no prices.'])
    // A house taken off: nothing told of it, and asked for again it comes again.
    again.want(null, null)
    expect([told!.house, told!.listing]).toEqual([null, null])
    again.want('EU', 111)
    await until(() => told!.checked !== null)
    expect(told!.listing).toEqual(LISTING)
    again.stop()
  } finally {
    server.close()
  }
})

test('the history comes once: the hours once a snapshot, a past day once it is over, a day the bucket lacks kept as none; 30 days only when asked, nothing past 30 days stays', async () => {
  const now = Date.parse('2026-11-21T19:30:00Z'), snapshot = '2026-11-21T18:23:00.000Z'
  const listing = { region: 'eu', house: 111, name: '', snapshot, items: { '2589': [[12, 40]] } }
  const hours = { hours: ['2026-11-21T17:23:00.000Z'], keys: { '2589': [[10, 11, 30]] } }
  const day20 = { day: '2026-11-20', hours: ['2026-11-20T12:23:00.000Z'], keys: { '2589': [9, 10, 20, 1] } }
  const asked: string[] = []
  const server = createServer((req, res) => {
    asked.push(req.url!)
    const body = req.url === '/eu/111.json' ? listing : req.url === '/eu/111/hours.json' ? hours : req.url === '/eu/111/2026-11-20.json' ? day20 : null
    if (!body) return void res.writeHead(404).end()
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(body))
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
  const folder = mkdtempSync(join(tmpdir(), 'twinmap-history-'))
  // From 31 days ago: a day's file fetched yesterday, and anything else. From 29 days ago: a day's file, which stays.
  writeFileSync(join(folder, 'eu-111-2026-10-21.json'), '{}')
  writeFileSync(join(folder, 'eu-111-old.json'), '{}')
  utimesSync(join(folder, 'eu-111-old.json'), new Date(now - 31 * 86_400_000), new Date(now - 31 * 86_400_000))
  const day23 = { day: '2026-10-23', hours: ['2026-10-23T12:23:00.000Z'], keys: { '2589': [7, 8, 5, 1] } }
  writeFileSync(join(folder, 'eu-111-2026-10-23.json'), JSON.stringify(day23))
  let told = null as PricesTold | null
  try {
    const prices = startPrices(folder, (t) => (told = t), base, () => now)
    expect([existsSync(join(folder, 'eu-111-2026-10-21.json')), existsSync(join(folder, 'eu-111-old.json')), existsSync(join(folder, 'eu-111-2026-10-23.json'))]).toEqual([false, false, true])
    prices.want('EU', 111)
    while (!told?.listing) await new Promise((r) => setTimeout(r, 20))
    // The column: the hours alone, with the listing's own hour at the end.
    const column = await prices.history(['2589'], 0)
    expect(column['2589']!.hours).toEqual([{ at: '2026-11-21T17:23:00.000Z', p: [10, 11, 30] }, { at: snapshot, p: [12, 12, 40] }])
    expect(asked.filter((u) => u !== '/eu/111.json')).toEqual(['/eu/111/hours.json'])
    // The chart: the six days before, from their files; the day of the snapshot from the hours.
    const chart = await prices.history(['2589'], 7)
    expect(chart['2589']!.days).toEqual([{ day: '2026-11-20', p: [9, 10, 20, 1] }, { day: '2026-11-21', p: [10, 12, 35, 2] }])
    expect(asked.filter((u) => u.includes('-')).sort()).toEqual(['/eu/111/2026-11-15.json', '/eu/111/2026-11-16.json', '/eu/111/2026-11-17.json', '/eu/111/2026-11-18.json', '/eu/111/2026-11-19.json', '/eu/111/2026-11-20.json'])
    // The second time, and after a new start with what is on disk: nothing is asked.
    const before = asked.length
    expect(await prices.history(['2589'], 7)).toEqual(chart)
    prices.stop()
    const again = startPrices(folder, (t) => (told = t), base, () => now)
    again.want('EU', 111)
    expect(await again.history(['2589'], 7)).toEqual(chart)
    expect(asked.slice(before).filter((u) => u !== '/eu/111.json')).toEqual([])
    // 30 days: the 23 days before those, the one on disk not asked again; never more than 30.
    const month = await again.history(['2589'], 30)
    expect(month['2589']!.days).toEqual([{ day: '2026-10-23', p: [7, 8, 5, 1] }, ...chart['2589']!.days])
    const asked30 = asked.slice(before).filter((u) => u.includes('-')).sort()
    expect([asked30.length, asked30[0], asked30.at(-1)]).toEqual([22, '/eu/111/2026-10-24.json', '/eu/111/2026-11-14.json'])
    expect((await again.history(['2589'], 60))['2589']).toEqual(month['2589'])
    again.stop()
  } finally {
    server.close()
  }
})

test('a Chinese house is told with the typical price its hours have, asked again while they are behind', async () => {
  const snapshot = new Date(Date.now() - 3 * 3_600_000).toISOString() // a scan comes out long after it was made
  const listing = { region: 'cn', house: 111, name: '', snapshot, items: { 2589: [[90, 40]] } }
  let hours: unknown = { hours: [], keys: {} }
  const server = createServer((req, res) => {
    if (req.url === '/cn/111.json') return void (req.headers['if-none-match'] ? res.writeHead(304).end() : res.writeHead(200, { etag: '"a"' }).end(JSON.stringify(listing)))
    if (req.url === '/cn/111/hours.json') return void res.end(JSON.stringify(hours))
    res.writeHead(404).end()
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const told: PricesTold[] = []
  const folder = mkdtempSync(join(tmpdir(), 'twinmap-prices-'))
  const until = async (ok: () => boolean): Promise<void> => {
    for (let i = 0; !ok(); i++) {
      if (i > 100) throw new Error('never')
      await new Promise((r) => setTimeout(r, 20))
    }
  }
  const prices = startPrices(folder, (x) => told.push(x), `http://127.0.0.1:${(server.address() as { port: number }).port}`)
  try {
    prices.want('CN', 111)
    await until(() => !!told.at(-1)?.listing)
    expect(told.at(-1)!.listing!.typ).toBeUndefined() // the hours do not have the scan yet
    hours = { hours: [snapshot], keys: { 2589: [[90, 120, 40]] } }
    prices.again()
    await until(() => !!told.at(-1)?.listing?.typ)
    expect(told.at(-1)!.listing!.typ).toEqual({ 2589: 120 })
    expect((await prices.history(['2589']))['2589']!.hours).toEqual([{ at: snapshot, p: [90, 120, 40] }])
    // The next start has it at once, from the disk.
    const again = startPrices(folder, (x) => told.push(x), 'http://127.0.0.1:9')
    again.want('CN', 111)
    expect(again.told().listing!.typ).toEqual({ 2589: 120 })
    again.stop()
  } finally {
    prices.stop()
    server.close()
  }
})
