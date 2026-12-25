// The prices of the auction house the window asks for (M18-F7): from prices.twinmap.app when it is
// asked, then about once an hour (when the hourly Action has written the next snapshot), kept on
// disk so they show without the network. Only the listing of one house is fetched, never anything
// about the player; one such for each house shown beside it (M26-F3). Their history for the chart (M18-F9) only when the window asks for it: the last
// 24 hours once a snapshot, a past day once; the lowest of each day for Deals (M26-F4) from the same files. Files older than KEEP_DAYS are taken away at the start.
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { writeAtomic } from './atomic'
import { join } from 'node:path'
import { chartDays, dayFrom, dayLows, historyOf, hoursFrom, KEEP_DAYS, listingFrom, nextPrices, nextScans, PRICES_URL, scanned, withListing, type DayFile, type DayLows, type History, type HoursFile, type Listing, type PricesTold } from '../shared/ah'
import { t } from '../shared/i18n'

// The Chinese servers (M30): their listing has no typical price, which the hours have. Those are fetched with each listing,
// and the listing is told with the typical of each kind (withTypical).

const AGAIN_SOON = 15 * 60_000 // the next snapshot is late: asked again this much later
const AFTER_FAILURE = 5 * 60_000
const WAIT = 30_000 // the longest one asking waits for
const DAY_DONE = 2 * 3_600_000 // a day's file fetched this long after the day is over has all of it

/** get: how a file is asked for. In the live demo of the site (renderer/src/demo-worker.ts) there is no disk: what is kept is kept in memory. */
export function startPrices(folder: string, tell: (told: PricesTold) => void, base = PRICES_URL, now = Date.now, get: typeof fetch = fetch): { want: (region: unknown, house: unknown) => void; again: () => void; told: () => PricesTold; history: (keys: unknown, days?: unknown) => Promise<Record<string, History>>; dayLows: () => Promise<DayLows | null>; stop: () => void } {
  mkdirSync(folder, { recursive: true })
  for (const name of readdirSync(folder))
    try {
      const day = name.match(/-(\d{4}-\d\d-\d\d)\.json$/)?.[1] // a day's file goes by its day, whenever it was fetched
      if (now() - Math.min(statSync(join(folder, name)).mtimeMs, day ? Date.parse(day) : Infinity) > KEEP_DAYS * 86_400_000) rmSync(join(folder, name))
    } catch {
      // gone already
    }
  let told: PricesTold = { region: null, house: null, listing: null, checked: null, error: null }
  let timer: ReturnType<typeof setTimeout> | undefined
  let asking = 0 // which asking is the latest: an answer to an older one is thrown away
  let last: { listing: Listing; tag: string } | null = null // the tag of the listing on show, for when no disk keeps it
  const fileOf = (region: string, house: number): string => join(folder, `${region.toLowerCase()}-${house}.json`)
  const say = (next: Partial<PricesTold>): void => tell((told = { ...told, ...next }))

  async function ask(region: string, house: number): Promise<void> {
    clearTimeout(timer)
    const mine = ++asking, file = fileOf(region, house)
    let tag = last && last.listing === told.listing ? last.tag : null
    if (!tag)
      try {
        tag = readFileSync(`${file}.tag`, 'utf8')
      } catch {
        // never fetched
      }
    let wait = AFTER_FAILURE
    try {
      const answer = await get(`${base}/${region.toLowerCase()}/${house}.json`, { headers: tag && told.listing ? { 'if-none-match': tag } : {}, signal: AbortSignal.timeout(WAIT) })
      if (mine !== asking) return
      if (answer.status === 304) {
        const listing = told.listing && (await withTypical(told.listing))
        if (mine !== asking) return
        if (last && last.listing === told.listing && listing) last.listing = listing
        say({ listing, checked: now(), error: null })
      }
      else if (!answer.ok) throw new Error(answer.status === 404 ? t('auction.errors.noHouse') : t('auction.errors.answered', { status: answer.status }))
      else {
        const text = await answer.text(), read = listingFrom(JSON.parse(text))
        if (mine !== asking) return
        if (!read || read.house !== house) throw new Error(t('auction.errors.notPrices'))
        const listing = await withTypical(read)
        if (mine !== asking) return
        const etag = answer.headers.get('etag')
        last = etag ? { listing, tag: etag } : null
        try {
          writeAtomic(file, text)
          if (etag) writeFileSync(`${file}.tag`, etag)
        } catch {
          // kept for this run only
        }
        say({ listing, checked: now(), error: null })
      }
      const next = scanned(region) ? nextScans(now()) - now() : told.listing ? nextPrices(told.listing.snapshot) - now() : AGAIN_SOON
      wait = scanned(region) && told.listing && !told.listing.typ ? AFTER_FAILURE : next > 0 ? next : AGAIN_SOON
    } catch (e) {
      if (mine !== asking) return
      // A TypeError is the network, each with its own words: "fetch failed" in the app, "Failed to fetch" in a browser.
      say({ error: e instanceof Error && !(e instanceof SyntaxError || e instanceof TypeError) && e.name !== 'TimeoutError' ? e.message : t('auction.errors.unreachable') })
    }
    timer = setTimeout(() => void ask(region, house), wait)
  }

  // The history, kept on disk beside the listing and in memory.
  const files = new Map<string, { data: unknown; at: number }>() // by file name: what it holds, when it was fetched
  const fetching = new Map<string, Promise<void>>()
  let merged: { file: unknown; listing: unknown; hours: HoursFile | null } = { file: null, listing: null, hours: null } // the hours with the listing, made once for both
  function keptOf(name: string): { data: unknown; at: number } | undefined {
    if (!files.has(name))
      try {
        const file = join(folder, name)
        files.set(name, { data: JSON.parse(readFileSync(file, 'utf8')), at: statSync(file).mtimeMs })
      } catch {
        // not kept
      }
    return files.get(name)
  }
  // One file of the bucket to the disk; a file the bucket does not have kept as none. Two askings for it share one fetch.
  function fetchKept(name: string, path: string, none: unknown): Promise<void> {
    const going = fetching.get(name)
    if (going) return going
    const done = (async (): Promise<void> => {
      try {
        const answer = await get(`${base}/${path}`, { signal: AbortSignal.timeout(WAIT) })
        if (!answer.ok && answer.status !== 404) return
        const text = answer.ok ? await answer.text() : JSON.stringify(none)
        files.set(name, { data: JSON.parse(text) as unknown, at: now() })
        try {
          writeAtomic(join(folder, name), text)
        } catch {
          // kept for this run only
        }
      } catch {
        // no network: what is kept, or nothing
      } finally {
        fetching.delete(name)
      }
    })()
    fetching.set(name, done)
    return done
  }

  const hoursName = (region: string, house: number): string => `${region.toLowerCase()}-${house}-hours.json`
  /** A listing of a scanned region with the typical of its kinds from the hours kept, or as it is while they do not have its scan. */
  function typicalKept(listing: Listing): Listing {
    const hours = hoursFrom(keptOf(hoursName(listing.region, listing.house))?.data), i = hours?.hours.indexOf(listing.snapshot) ?? -1
    return hours && i >= 0 ? { ...listing, typ: Object.fromEntries(Object.keys(listing.items).map((key) => [key, hours.keys[key]?.[i]?.[1] ?? 0])) } : listing
  }
  async function withTypical(listing: Listing): Promise<Listing> {
    if (!scanned(listing.region) || listing.typ) return listing
    const kept = typicalKept(listing)
    if (kept.typ) return kept
    await fetchKept(hoursName(listing.region, listing.house), `${listing.region.toLowerCase()}/${listing.house}/hours.json`, { hours: [], keys: {} })
    return typicalKept(listing)
  }

  // The hours and, with days, the days back from the day of the snapshot: 7 or 30 for the chart, 0 for the hours alone.
  async function hoursAndDays(days: unknown): Promise<{ hours: HoursFile | null; days: Record<string, DayFile | null>; today: string; listing: Listing } | null> {
    const { region, house, listing } = told
    if (!region || !house || !listing) return null
    const r = region.toLowerCase(), stem = `${r}-${house}`
    // The last 24 hours: fetched again when the listing is newer than the hours kept, once after its snapshot.
    // Hours still behind then (the bucket's cache) take the listing's own hour at their end.
    const name = hoursName(region, house), kept = keptOf(name)
    if ((hoursFrom(kept?.data)?.hours.at(-1) ?? '') < listing.snapshot && (kept?.at ?? 0) < (scanned(region) ? now() - AFTER_FAILURE : Date.parse(listing.snapshot))) await fetchKept(name, `${r}/${house}/hours.json`, { hours: [], keys: {} })
    const file = keptOf(name)?.data
    if (merged.file !== file || merged.listing !== listing) merged = { file, listing, hours: withListing(hoursFrom(file), listing) }
    const hours = merged.hours
    // The days before the day of the snapshot: each fetched until it is fetched after its end.
    const count = typeof days === 'number' ? Math.min(KEEP_DAYS, Math.floor(days)) : 0
    const of: Record<string, DayFile | null> = {}
    const today = listing.snapshot.slice(0, 10)
    if (count > 1) {
      const past = chartDays(listing.snapshot, count).filter((d) => d !== today)
      const name = (d: string): string => `${stem}-${d}.json`
      await Promise.all(past.filter((d) => (keptOf(name(d))?.at ?? 0) < Date.parse(d) + 86_400_000 + DAY_DONE).map((d) => fetchKept(name(d), `${r}/${house}/${d}.json`, { day: d, hours: [], keys: {} })))
      for (const d of past) of[d] = dayFrom(keptOf(name(d))?.data, d)
      of[today] = null
    }
    return { hours, days: of, today, listing }
  }

  async function history(keys: unknown, days: unknown): Promise<Record<string, History>> {
    const got = Array.isArray(keys) ? await hoursAndDays(days) : null
    if (!got || !Array.isArray(keys)) return {}
    return Object.fromEntries(keys.filter((k): k is string => typeof k === 'string').map((k) => [k, historyOf(k, got.hours, got.days, got.today, scanned(got.listing.region))]))
  }

  // The lowest of each of the 7 days of every key (M26-F4), made again when the hours or a day change.
  let lows: { hours: HoursFile | null; days: unknown[]; made: DayLows } | null = null
  async function dayLowsNow(): Promise<DayLows | null> {
    const got = await hoursAndDays(7)
    if (!got) return null
    const days = Object.values(got.days)
    if (lows?.hours !== got.hours || lows.days.some((d, i) => d !== days[i])) lows = { hours: got.hours, days, made: dayLows(got.hours, got.days, got.listing.snapshot) }
    return lows.made
  }

  return {
    history,
    dayLows: dayLowsNow,
    // A house asked for; none (null) to stop asking: the other side's house when it is taken off (M26-F3).
    want(region, house) {
      if (region === null) {
        asking++
        clearTimeout(timer)
        if (told.house !== null) say({ region: null, house: null, listing: null, checked: null, error: null })
        return
      }
      if (typeof region !== 'string' || !/^[a-z]{2}$/i.test(region) || !Number.isInteger(house)) return
      if (region === told.region && house === told.house) return
      let listing = null
      try {
        listing = listingFrom(JSON.parse(readFileSync(fileOf(region, house as number), 'utf8')))
        if (listing && scanned(region)) listing = typicalKept(listing)
      } catch {
        // not kept yet
      }
      say({ region, house: house as number, listing, checked: null, error: null })
      void ask(region, house as number)
    },
    // Try again, now: the window's button when the network was not there.
    again: () => {
      if (told.region && told.house) void ask(told.region, told.house)
    },
    told: () => told,
    stop: () => {
      asking++
      clearTimeout(timer)
    },
  }
}
