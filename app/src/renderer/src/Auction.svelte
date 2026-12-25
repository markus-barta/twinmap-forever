<script module lang="ts">
  let alertsTaken = 0 // the last asking of Now for the Alerts view that was answered, across openings of the tab
</script>

<script lang="ts">
  // Auction House (M18-F7): the prices of the house the character sells at, as wide as the window,
  // as approved on design/ah/mock.html (design/ui.md, section 5). The game's categories on the left,
  // a row for each item with its kinds, the page of an item with what is on sale cheapest first, a
  // search that forgives a letter, and the line Blizzard's terms ask for. Data: shared/ah.ts.
  import { afterCut, sellAt, ahItems, buyN, cheaperAt, dealLimit, dealsOf, DEAL_KINDS, typical, usualOf, type DayLows, type DealKind, ALERT_WHEN, alertLowest, type Alert, type AlertWhen, categoriesOf, disenchantOf, disenchantValue, houseLine, houseNumber, lowestOf, nextPrices, countsAt, ownedOf, priceOf, scanned, SELL_FAR_UNDER, suffixOf, REGIONS, rulesetName, rulesetOf, RULESETS, search, sideName, type AhItem, type AhNames, type Category, type History, type Home, type House, type HouseHints, type Kind, type Listing, type Owned, type OwnedPlace, type PricesTold, type Region, type Side, cheapestOf, craftOf, materialOf, FEW_ON_SALE, VENDORS_AT_LEAST, type Craft } from '../../shared/ah'
  import { coins, QUALITY_TEXT as QUALITY_COLORS, typeOf, type ItemFacts } from '../../shared/items'
  import { firstName, type Known } from '../../shared/characters'
  import { heldBy, planOf, recipeOf, type ShoppingLists } from '../../shared/shopping'
  import { holdersOf } from '../../shared/tips'
  import { serves } from '../../shared/services'
  import type { Sheets } from '../../shared/sheet'
  import Chart, { placed, type Range } from './Chart.svelte'
  import { columns } from './columns'
  import { untrack } from 'svelte'
  import Glyph from './Glyph.svelte'
  import Stops from './Stops.svelte'
  import { openWowhead } from './wowhead.svelte'
  import Why from './Why.svelte'
  import { AUCTION } from '../../shared/workspaces'
  import { auctionsAt, myAuctions, standing } from '../../shared/ah-auctions'
  import { demo, TILES } from './web'
  import { demoAh } from './demo-ah'
  import { around, clock, day, langTag, num, t, type Key } from '../../shared/i18n'
  import { frame, section } from './frame.svelte'
  import { chosen as clicked } from './item-tip.svelte'
  import { kept } from './kept.svelte'
  import { ahKeptFrom, houseKey, NO_KEPT, NO_SEARCH, RECENT_MAX, remember, sameSearch, saveSearch, toggleStar, type HouseKept, type Search } from '../../shared/ah-kept'
  // In panels (M20-F9): this is the search (the tools, the categories, the list); the page of an item, My items and Alerts
  // are sections of their own whose home is here, shown in place of the list as before, until a panel of the open
  // workspace holds them. Then the list stays, and what is chosen in it shows in that panel.

  // listing: the prices of the house on show (App.svelte). homes: each character's own house, as the game told it.
  // alerts: of every character (M18-F10); showAlerts: a number new each time Now asks for the Alerts view.
  // besides: the houses shown beside it with their prices (M26-F3), Blackwater first; otherSide: the other side's among them, asked for.
  // In the live demo of the site (M32-F7, demo) the house is the visitor's character's and no other: nothing beside it, nothing to choose.
  // china: someone plays on a Chinese server (M30); shares: whether they share its prices, undefined while never asked.
  let { house, china, shares, besides: besidesTold, otherSide, onotherside, chosen, hints, who, prices, listing, sheets, known, homes, now, alerts, showAlerts, onchoose, lists }: { house: House | null; china: boolean; shares: boolean | undefined; besides: { house: House; listing: Listing | null }[]; otherSide: boolean; onotherside: (on: boolean) => void; chosen: boolean; hints: HouseHints | null; who: string | null; prices: PricesTold | null; listing: Listing | null; sheets: Sheets; known: Known[]; homes: Record<string, Home>; now: number; alerts: Alert[]; showAlerts: number; onchoose: (h: House | null) => void; lists: ShoppingLists } = $props()

  // The prices of the Chinese servers come from the players' scans (M30): the lowest of each kind and how many, no lots.
  // What counts the pieces under a price is not shown, and Blackwater only once someone has scanned it.
  const scans = $derived(scanned(house?.region))
  const besides = $derived(demo ? [] : scans ? besidesTold.filter((b) => b.listing) : besidesTold)

  // What the game says of each item and the names of its categories and kinds, made beside the map.
  let facts = $state.raw<ItemFacts>({})
  let names = $state.raw<AhNames>({ classes: {}, subs: {}, suffixes: {} })
  $effect(() => {
    void fetch(`${TILES}/items.json`).then((r) => (r.ok ? r.json() : {})).then((f: ItemFacts) => (facts = f)).catch(() => {})
    void fetch(`${TILES}/ah-names.json`).then((r) => (r.ok ? r.json() : null)).then((n: AhNames | null) => n && (names = n)).catch(() => {})
  })

  const items = $derived(listing ? ahItems(listing, facts, names) : [])
  const cats = $derived(categoriesOf(items, names))

  let typed = $state('')
  let category = $state<string | null>(null)
  let filtersOpen = $state(false)
  let minLevel = $state(''), maxLevel = $state(''), quality = $state(''), minPrice = $state(''), maxPrice = $state('')
  const level = (v: string): number | undefined => (/^\d+$/.test(v.trim()) ? Number(v) : undefined)
  const filters = $derived({ typed, category, minLevel: level(minLevel), maxLevel: level(maxLevel), quality: quality === '' ? undefined : Number(quality), minPrice: priceOf(minPrice), maxPrice: priceOf(maxPrice) })
  const active = $derived([minLevel, maxLevel, quality, minPrice, maxPrice].filter((v) => v.trim() !== '').length)
  // Saved searches, recent ones and favorites (M26-F8): this house's own, kept by the app from one start to the next.
  const keptAh = kept('auction', ahKeptFrom)
  const ours_ = $derived<HouseKept>((house && keptAh.value[houseKey(house)]) || NO_KEPT)
  const change = (to: Partial<HouseKept>): void => {
    if (house) keptAh.value = { ...keptAh.value, [houseKey(house)]: { ...ours_, ...to } }
  }
  const searchNow = $derived<Search>({ typed, category, minLevel, maxLevel, quality, minPrice, maxPrice })
  const savedAs = $derived(ours_.saved.find((s) => sameSearch(s, searchNow)))
  let naming = $state<string | null>(null) // the name of the search being saved, while it is typed
  function saveNow(): void {
    if (naming?.trim()) change({ saved: saveSearch(ours_.saved, naming, searchNow) })
    naming = null
  }
  function restore(s: Search): void {
    clearTimeout(still)
    typed = s.typed
    category = s.category
    minLevel = s.minLevel
    maxLevel = s.maxLevel
    quality = s.quality
    minPrice = s.minPrice
    maxPrice = s.maxPrice
    filtersOpen = [s.minLevel, s.maxLevel, s.quality, s.minPrice, s.maxPrice].some((v) => v.trim() !== '')
    view = 'list'
  }
  // A search is recent after Enter, or once its text has stood still for a second and a half.
  let still: ReturnType<typeof setTimeout> | undefined
  const rememberNow = (): void => {
    clearTimeout(still)
    change({ recent: remember(ours_.recent, typed, Date.now()) })
  }
  $effect(() => {
    void house
    return () => clearTimeout(still) // typed at another house: recent there, not here
  })
  let allRecent = $state(false)
  const ago = (at: number): string => {
    const m = Math.max(0, Math.round((now - at) / 60_000))
    return m < 60 ? t('auction.kept.minutes', { count: m }) : m < 2880 ? t('auction.kept.hours', { count: Math.round(m / 60) }) : t('auction.kept.days', { count: Math.round(m / 1440) })
  }
  const starred = (key: string): boolean => ours_.stars.includes(key)
  const focusIt = (node: HTMLElement): void => node.focus()
  // A click on a heading sorts by its column; another turns it round. Names from A, numbers from the most.
  type Sort = { by: string; up: boolean } | null
  let browseSort = $state<Sort>(null), mineSort = $state<Sort>(null)
  const turn = (now: Sort, by: string, text: boolean): Sort => (now?.by === by ? { by, up: !now.up } : { by, up: text })
  const order = <T,>(rows: T[], sort: Sort, value: (row: T, by: string) => string | number): T[] => {
    if (!sort) return rows
    const words = new Intl.Collator(langTag()) // in the order of the language the app speaks
    const by = (a: T, b: T): number => {
      const x = value(a, sort.by), y = value(b, sort.by)
      return typeof x === 'number' && typeof y === 'number' ? x - y : words.compare(String(x), String(y))
    }
    return [...rows].sort((a, b) => (sort.up ? by(a, b) : by(b, a)))
  }
  const found = $derived(
    order(search(items, filters), browseSort, (it, by) => (by === 'star' ? Number(it.kinds.some((k) => starred(k.key))) : by === 'name' ? it.name : by === 'lowest' ? it.lowest : by === 'typical' ? Math.min(...it.kinds.map((k) => k.typical)) : by === 'available' ? it.available : by === 'beside' ? (lowAt(bw?.listing, it.kinds.map((k) => k.key)) ?? Infinity) / it.lowest : it.vendor)),
  )
  const SHOWN = 300 // rows drawn at once: more on asking
  let most = $state(SHOWN)
  $effect(() => {
    void filters
    void dealKind
    most = SHOWN
  })
  let open = $state(new Set<number>())
  let perStack = $state(localStorage.getItem('ahStack') === 'yes')
  $effect(() => localStorage.setItem('ahStack', perStack ? 'yes' : 'no'))
  const times = (it: AhItem): number => (perStack ? it.stack : 1)

  // The page of an item, and which of its kinds.
  let page = $state<{ id: number; key: string } | null>(null)
  // What the search shows in place of its list: the page of the item, My items or Alerts; the list again where that one is
  // in a panel of the open workspace.
  // Other houses (M26-F3), Deals (M26-F4), Crafting (M26-F5), Favorites (M26-F8) and My auctions (M26-F9) are lists of the search, never panels of their own.
  type View = 'list' | 'houses' | 'deals' | 'crafting' | 'fav' | 'auctions' | 'item' | 'mine' | 'alerts'
  let view = $state<View>('list')
  const out = (id: string): boolean => !frame.missing.includes(id)
  const shown = $derived<View>(view === 'houses' || view === 'deals' || view === 'crafting' || view === 'fav' || view === 'auctions' ? view : view === 'list' || out(view) ? 'list' : view)
  // An item chosen here, in My items, in Alerts or elsewhere (Bags, Inventory): its page in the Item panel if the open
  // workspace has one, else in the search instead of the list, with Back to where it was chosen.
  function pick(id: number, key: string, origin: View): void {
    page = { id, key }
    if (out('item')) return
    from = origin === 'houses' || origin === 'deals' || origin === 'crafting' || origin === 'fav' || origin === 'auctions' ? origin : origin === 'list' || origin === 'item' || out(origin) ? null : origin
    view = 'item'
  }
  let taken = clicked.n
  $effect(() => {
    if (clicked.n <= taken) return
    taken = clicked.n
    untrack(() => (out('item') || out('search')) && pick(clicked.item, clicked.key ?? '', shown))
  })
  const pageItem = $derived(page ? items.find((it) => it.id === page!.id) : undefined)
  const pageKind = $derived(pageItem?.kinds.find((k) => k.key === page!.key) ?? pageItem?.kinds[0])
  // Buying N (M26-F7): how many, written under the chart, kept from item to item; the lots it takes from the cheapest.
  let buyText = $state('20')
  const buyWant = $derived(Math.max(1, Number(buyText.replace(/\D/g, '')) || 1))
  const bought = $derived(pageKind ? buyN(pageKind.ladder, buyWant) : null)

  // The days of the chart: 30 fetched only once the chart shows them (M26-F11), in the demo the 7 too.
  let chartRange = $state<Range>('24h')
  const chartDays = $derived(chartRange === '30d' ? 30 : demo && chartRange === '24h' ? 0 : 7)
  let chartOf = $state.raw<{ key: string; snapshot: string; history: History | null } | null>(null)
  $effect(() => {
    const key = pageKind?.key, snapshot = listing?.snapshot, days = chartDays
    if (!key || !snapshot) return
    let gone = false
    void window.twinmap.ahHistory([key], days).then((of) => !gone && (chartOf = { key, snapshot, history: of[key] ?? null }))
    return () => (gone = true)
  })
  // The lowest of the houses beside on the same chart (M26-F3), once each has its prices.
  let chartBeside = $state.raw<{ key: string; of: { k: string; name: string; history: History | null }[] } | null>(null)
  $effect(() => {
    const key = pageKind?.key, them = besides.filter((b) => b.listing), days = chartDays
    if (!key || !them.length) return
    let gone = false
    void Promise.all(them.map((b) => window.twinmap.ahHistory([key], days, besidesTold.indexOf(b)))).then((all) => !gone && (chartBeside = { key, of: them.map((b, i) => ({ k: b.house.side === 'N' ? 'bw' : 'other', name: nameOf(b.house), history: all[i]![key] ?? null })) }))
    return () => (gone = true)
  })

  // Favorites (M26-F8): each kind starred, on sale or not, with how its lowest went in 24 hours and its typical in 7 days.
  let favHistory = $state.raw<{ snapshot: string; of: Record<string, History> }>({ snapshot: '', of: {} })
  $effect(() => {
    const snapshot = listing?.snapshot ?? '', keys = shown === 'fav' ? ours_.stars : []
    if (!snapshot || !keys.length) return
    let gone = false
    void window.twinmap.ahHistory(keys, 7).then((of) => !gone && (favHistory = { snapshot, of }))
    return () => (gone = true)
  })
  let favSort = $state<Sort>(null)
  const favRows = $derived(
    order(
      ours_.stars.map((key) => {
        const id = Number.parseInt(key, 10), it = items.find((x) => x.id === id), k = it?.kinds.find((x) => x.key === key), f = facts[id], suffix = suffixOf(key, names)
        const h = listing && favHistory.snapshot === listing.snapshot ? favHistory.of[key] : undefined
        const first = h ? placed(h, '24h', listing!.snapshot)[0] : undefined, week = h ? placed(h, '7d', listing!.snapshot).find((x) => x.typ) : undefined
        return {
          key, id, h, k, name: `${f?.[0] ?? t('auction.unknownItem', { id })}${suffix ? ` ${suffix}` : ''}`, quality: f?.[1] ?? 1,
          day: k && first ? { then: first.low, at: first.at, now: k.lowest } : null,
          week: k?.typical && week ? { then: week.typ, at: week.at, now: k.typical } : null,
        }
      }),
      favSort,
      (r, by) => (by === 'name' ? r.name : by === 'lowest' ? (r.k?.lowest ?? -1) : by === 'typical' ? (r.k?.typical ?? -1) : ((tr) => (tr ? tr.now / tr.then : -Infinity))(by === 'day' ? r.day : r.week)),
    ),
  )

  // The house chooser: asked for, or shown by itself when the house is not known.
  let choosing = $state(false)
  // The consent, asked once over the prices, or from a house nobody scanned.
  let askShare = $state(false)
  const card = $derived(china && scans && !choosing && (askShare || (shares === undefined && !!listing)))
  const share = (yes: boolean): void => {
    askShare = false
    void window.twinmap.setShareAuction(yes)
  }
  const told = $derived(rulesetOf(hints?.rs))
  let region = $state<Region>('EU'), ruleset = $state(2), side = $state<'A' | 'H'>('A'), neutral = $state(false)
  function startChoosing(): void {
    const h = house
    region = h?.region ?? ((String(hints?.region ?? '').toUpperCase() as Region) || 'EU')
    if (!REGIONS.includes(region)) region = 'EU'
    ruleset = h?.ruleset ?? told ?? 2
    side = h?.side === 'H' || (!h && hints?.side === 'H') ? 'H' : 'A'
    neutral = h?.side === 'N'
    choosing = true
  }
  // Shown before the game told the character, it is filled in again once it has: its region is not to be left at the first of the list.
  let unasked = false
  $effect(() => {
    if (demo || (house ? !unasked : choosing)) return
    unasked = !house
    if (!house || choosing) untrack(startChoosing)
  })
  // The demo asks for the prices only once a panel of the auction is in sight.
  $effect(() => {
    if (!demo) return
    const inSight = frame.laid > 0 && (out('search') || AUCTION.some(out)), h = house, name = who
    untrack(() => demoAh.show(h, inSight, name))
  })
  // The house known and its prices here: the search shows its list, or the view chosen.
  const ready = $derived(!!house && !!listing && !choosing)
  // The line Blizzard's terms ask for, once in a workspace: at the foot of the search where it has it, else of the first
  // part of the auction it has in a panel. The player may hide it for good (chosen by Catubba in M20-F9), not in the demo.
  let sourceShut = $state(!demo && localStorage.getItem('ahSource') === 'shut')
  const sourceAt = $derived(out('search') ? 'search' : AUCTION.find(out))
  const shutSource = (): void => {
    sourceShut = true
    localStorage.setItem('ahSource', 'shut')
  }
  function choose(): void {
    onchoose({ region, ruleset, side: neutral ? 'N' : (side as Side) })
    choosing = false
    page = null
    if (view === 'item') view = 'list'
  }

  const snapshot = $derived(listing ? Date.parse(listing.snapshot) : 0)
  const old = $derived(listing ? now - snapshot : 0)
  // When the prices are of: a scan may be days old, and says its day then.
  const asOf = $derived(scans && old >= 86_400_000 ? `${day(snapshot, { day: 'numeric', month: 'short' })}, ${clock(snapshot)}` : clock(snapshot))
  const age = (ms: number): string => (ms < 2 * 3_600_000 ? t('auction.age.minutes', { count: Math.round(ms / 60_000) }) : ms < 48 * 3_600_000 ? t('auction.age.hours', { count: Math.round(ms / 3_600_000) }) : t('auction.age.days', { count: Math.round(ms / 86_400_000) }))
  // A text with two {names} cut around them, for the fields put in the middle of it: before, between, after.
  const cut2 = (key: Key, a: string, b: string): [string, string, string] => {
    const [before, rest] = around(key, a, { [b]: '' })
    const [between = '', after = ''] = rest.split('')
    return [before, between, after]
  }
  // Texts cut around a field or an element put in the middle of them, the same at every drawing.
  const lv = cut2('auction.filters.level', 'from', 'to'), pr = cut2('auction.filters.lowestPrice', 'from', 'to')
  const whenCut = around('auction.page.whenLowest', 'when'), footOf = { api: around('auction.foot.attribution', 'source'), scans: around('auction.scans.foot', 'source') }
  const foot = $derived(scans ? footOf.scans : footOf.api)
  const category_ = (key: string | null): string => {
    if (!key) return t('auction.nav.all')
    const parts = key.split('.')
    const top = cats.find((c) => c.key === parts[0]), mid = top?.kids.find((c) => c.key === parts.slice(0, 2).join('.')), low = mid?.kids.find((c) => c.key === key)
    return [top, mid, low].filter(Boolean).map((c) => c!.name).join(' · ')
  }
  // After the name of a kind, as the game's list has it: the level the item asks for, between brackets.
  const levelOf = (it: AhItem): string => (it.level ? ` (${it.level})` : '')
  const kindName = (it: AhItem, k: Kind): string => (k.suffix ? `${it.name} ${k.suffix}` : it.name)
  // The houses beside (M26-F3): their names, the lowest of some kinds at one of them, how far from here.
  const nameOf = (h: House): string => (h.side === 'N' ? t('auction.beside.blackwater') : sideName(h.side))
  const houseLabel = (h: House): string => t('auction.beside.house', { name: nameOf(h), number: houseNumber(h) })
  const lowAt = (l: Listing | null | undefined, keys: string[]): number | undefined => {
    const v = keys.map((k) => lowestOf(l, k)).filter((x) => x !== undefined)
    return v.length ? Math.min(...v) : undefined
  }
  const pct = (r: number): string => num(r, { style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 0 })
  const bw = $derived(besides.find((b) => b.house.side === 'N')) // Blackwater, where the house on show has houses beside it
  // Other houses: what costs less at the house chosen there than it sells for here, the most gain first.
  let besideAt = $state(0)
  const there = $derived(besides[besideAt] ?? besides[0])
  let housesSorted = $state<Sort>({ by: 'gain', up: false })
  const housesSort = $derived<Sort>(scans && housesSorted?.by === 'gain' ? { by: 'each', up: false } : housesSorted)
  const cheaper = $derived(
    order(
      listing && there?.listing
        ? cheaperAt(listing, there.listing).map((c) => {
            const id = Number.parseInt(c.key, 10), f = facts[id], suffix = suffixOf(c.key, names)
            return { ...c, id, name: `${f?.[0] ?? t('auction.unknownItem', { id })}${suffix ? ` ${suffix}` : ''}`, quality: f?.[1] ?? 1 }
          })
        : [],
      housesSort,
      (c, by) => (by === 'name' ? c.name : by === 'difference' ? c.there / c.here : (c[by as 'here' | 'there' | 'each' | 'pieces' | 'gain'] ?? 0)),
    ),
  )
  // Deals (M26-F4): what is on sale under what it is worth, a tab for each worth, the most gain first. Under the usual
  // asks for the lowest of each of the last 7 days, once a snapshot.
  let dealKind = $state<DealKind>('usual')
  let dealsSorted = $state<Sort>({ by: 'gain', up: false })
  const dealsSort = $derived<Sort>(scans && dealsSorted?.by === 'gain' ? { by: 'under', up: false } : dealsSorted)
  let lows = $state.raw<{ snapshot: string; of: DayLows | null } | null>(null)
  $effect(() => {
    const snapshot = listing?.snapshot
    if (!((shown === 'deals' && dealKind === 'usual') || shown === 'mine' || shown === 'crafting') || !snapshot || lows?.snapshot === snapshot) return
    let gone = false
    void window.twinmap.ahDayLows().then((of) => !gone && (lows = { snapshot, of }))
    return () => (gone = true)
  })
  const byId = $derived(new Map(items.map((it) => [it.id, it])))
  const deals = $derived.by(() => {
    if (!listing || (dealKind === 'usual' && lows?.snapshot !== listing.snapshot)) return null
    const rows = dealsOf(dealKind, items, listing, lows?.of ?? null).map((d) => {
      const it = byId.get(d.id)!, k = it.kinds.find((x) => x.key === d.key)!
      return { ...d, it, name: kindName(it, k), under: 1 - d.lowest / d.worth }
    })
    return order(rows, dealsSort, (d, by) => (by === 'name' ? d.name : d[by as 'lowest' | 'worth' | 'under' | 'pieces' | 'gain']))
  })
  const dayName = (d: string, last: boolean): string => (last ? t('auction.chart.today') : day(Date.parse(d), { day: 'numeric', month: 'short', timeZone: 'UTC' }))
  // My items (M18-F8): what the characters of this house hold, each kind at the price to put it up at (M26-F6).
  let from = $state<'mine' | 'alerts' | 'houses' | 'deals' | 'crafting' | 'fav' | 'auctions' | null>(null) // the page of an item was opened from there: Back goes there
  const YOURS = { mine: (): string => t('auction.nav.mine'), alerts: (): string => t('auction.nav.alerts'), houses: (): string => t('auction.nav.otherHouses'), deals: (): string => t('auction.nav.deals'), crafting: (): string => t('auction.nav.crafting'), fav: (): string => t('auction.kept.favorites'), auctions: (): string => t('auction.auctions.nav') }
  let where = $state<OwnedPlace | null>(null)
  // The word shown of a place: auction.place.<it>, auction.held.<it>. The place itself stays the identifier, for the filter and the sort.
  const PLACE = { Bags: 'bags', Bank: 'bank', Worn: 'worn' } as const
  const race = (key: string): unknown => (sheets[key]?.pieces.who as { race?: unknown } | undefined)?.race
  const ours = $derived(house ? Object.keys(sheets).filter((key) => countsAt(homes[key], race(key), house!).counts) : [])
  // Counted by the side of their race: the game has not told their ruleset yet (an addon older than M18-F7 when they last played).
  const guessed = $derived(ours.filter((key) => !homes[key]))
  const owned = $derived(ours.flatMap((key) => ownedOf(key, sheets[key]!.pieces)))
  // Selling (M26-F6): the price to put each up at, its trends over 24 hours and 7 days, and what does better, each after
  // the cut: the AH, a vendor, disenchanting. The days come with the usual price (Deals), the trends from the history.
  let mineHistory = $state.raw<{ snapshot: string; of: Record<string, History> } | null>(null)
  $effect(() => {
    const snapshot = listing?.snapshot, keys = [...new Set(owned.map((o) => o.key))]
    if (shown !== 'mine' || !snapshot || !keys.length || (mineHistory?.snapshot === snapshot && keys.every((k) => k in mineHistory!.of))) return
    let gone = false
    void window.twinmap.ahHistory(keys, 7).then((of) => !gone && (mineHistory = { snapshot, of }))
    return () => (gone = true)
  })
  // The history (M18-F9): the last 24 hours of the rows on show for their column, and the days too for the page's chart.
  // In the demo the list waits for a chart, Deals or another view that asks for them: the hours are five times the listing.
  let sparks = $state.raw<{ snapshot: string; of: Record<string, History> }>({ snapshot: '', of: {} })
  const hoursHere = $derived(!demo || [chartOf, favHistory, mineHistory, lows].some((x) => x && x.snapshot === listing?.snapshot))
  $effect(() => {
    if (shown === 'list' && !hoursHere) return
    const snapshot = listing?.snapshot ?? '', keys = shown === 'list' ? found.slice(0, most).map((it) => it.kinds[0]!.key) : shown === 'deals' ? (deals ?? []).slice(0, most).map((d) => d.key) : []
    if (!snapshot || !keys.length) return
    let gone = false
    void window.twinmap.ahHistory(keys, 0).then((of) => !gone && (sparks = { snapshot, of: sparks.snapshot === snapshot ? { ...sparks.of, ...of } : of }))
    return () => (gone = true)
  })
  const mineDays = $derived(lows?.snapshot === listing?.snapshot ? lows?.of : null)
  const ownedRows = $derived(
    owned
      .filter((o) => !where || o.place === where)
      .map((o) => {
        const f = facts[o.id], lots = listing?.items[o.key], h = mineHistory?.snapshot === listing?.snapshot ? mineHistory?.of[o.key] : undefined
        const sell = sellAt(lots, usualOf(mineDays?.lows[o.key]))
        const de = disenchantValue(disenchantOf({ cls: f?.[3] ?? -1, quality: f?.[1] ?? 1, itemLevel: f?.[8] ?? 0 }), listing)
        const each = { AH: sell.price ? afterCut(sell.price) : 0, VENDOR: f?.[2] ?? 0, DISENCHANT: de ? afterCut(de) : 0 }
        const better = (['AH', 'VENDOR', 'DISENCHANT'] as const).reduce((a, b) => (each[b] > each[a] ? b : a))
        const now = lots?.length ? { low: Math.min(...lots.map((l) => l[0])), typ: scans ? (listing!.typ?.[o.key] ?? 0) : typical([...lots].sort((a, b) => a[0] - b[0])) } : null
        const hour = h?.hours[0], dayFirst = h?.days.find((d) => d.p[1])
        return {
          ...o,
          name: f?.[0] ?? t('auction.unknownItem', { id: o.id }),
          suffix: suffixOf(o.key, names),
          quality: f?.[1] ?? 1,
          sell,
          typ: now?.typ ?? 0,
          far: scans && !!now && now.low < SELL_FAR_UNDER * now.typ,
          each,
          better: each[better] ? better : '',
          all: each[better] * o.n,
          hours: now && hour ? { then: hour.p[0], at: hour.at, now: now.low } : null,
          days: now?.typ && dayFirst ? { then: dayFirst.p[1], at: dayFirst.day, now: now.typ } : null,
        }
      })
      .sort((a, b) => ours.indexOf(a.who) - ours.indexOf(b.who) || b.all - a.all || a.name.localeCompare(b.name)),
  )
  // Sorted by the heading clicked, each character's items kept together.
  const ownedSorted = $derived(
    order(ownedRows, mineSort, (o, by) => (by === 'name' ? `${o.name} ${o.suffix}` : by === 'place' ? t(`auction.place.${PLACE[o.place]}`) : by === 'n' ? o.n : by === 'sell' ? (o.sell.price ?? -1) : by === 'under' ? (scans ? o.typ : o.sell.under) : by === 'hours' ? (o.hours ? o.hours.now / o.hours.then : -Infinity) : by === 'days' ? (o.days ? o.days.now / o.days.then : -Infinity) : by === 'all' ? o.all : o.better)).sort((a, b) => ours.indexOf(a.who) - ours.indexOf(b.who)),
  )
  const colorOf = (key: string): string | undefined => known.find((k) => k.key === key)?.color
  // Crafting (M26-F5): the recipes the characters of this house know, with what they cost, sell for and leave (craftOf),
  // and one character's shopping list with what is missing bought at the AH. The recipes are the game's (trainers.json).
  let crafts = $state.raw<Record<string, number[]>>({}), lines = $state.raw<Record<string, string>>({})
  $effect(() => {
    if (shown !== 'crafting' || Object.keys(crafts).length) return
    void fetch(`${TILES}/trainers.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((v: { crafts?: Record<string, number[]>; lines?: Record<string, string> } | null) => v && ((crafts = v.crafts ?? {}), (lines = v.lines ?? {})))
      .catch(() => {})
  })
  let craftTab = $state<'recipes' | 'list'>('recipes')
  let craftWho = $state<string | null>(null) // Recipes: null for all of them; the shopping list is always one character's
  let craftSort = $state<Sort>({ by: 'profit', up: false }), shopSort = $state<Sort>(null)
  let craftOpen = $state(new Set<number>())
  const knownOf = (key: string): number[] => {
    const r = (sheets[key]?.pieces.recipes ?? {}) as { known?: unknown }
    return Array.isArray(r.known) ? (r.known as number[]).filter((s) => crafts[s]) : []
  }
  const crafters = $derived(ours.filter((key) => knownOf(key).length))
  const tradesOf = (key: string): string => [...new Set(knownOf(key).map((s) => lines[crafts[s]![0]!] ?? ''))].filter(Boolean).join(', ')
  const shoppers = $derived(ours.filter((key) => lists[key]?.length))
  const shopKey = $derived(craftWho && shoppers.includes(craftWho) ? craftWho : who && shoppers.includes(who) ? who : (shoppers[0] ?? null))
  const plan = $derived(shopKey && Object.keys(crafts).length ? planOf(lists[shopKey]!, crafts, new Set(knownOf(shopKey)), (item) => heldBy(holdersOf(sheets, item), shopKey)) : null)
  const spellsShown = $derived([...new Set((craftWho && crafters.includes(craftWho) ? [craftWho] : crafters).flatMap(knownOf))])
  // How many vendors of the side sell each material, asked once of QuestieDB as the shopping list does; the price is the
  // game's, for perBuy of them.
  let sold = $state.raw<Record<number, number>>({})
  const asked = new Set<number>()
  const sellable = (item: number): boolean => !!facts[item] && facts[item]![5] > 0 && !facts[item]![7]
  const vendorOf = (item: number): number | null => ((sold[item] ?? 0) >= VENDORS_AT_LEAST && sellable(item) ? facts[item]![5] / facts[item]![6] : null)
  const wanted = $derived(shown !== 'crafting' ? [] : [...new Set([...spellsShown.flatMap((s) => recipeOf(crafts, s)?.takes.map(([i]) => i) ?? []), ...(plan ? [...plan.missing, ...plan.ready].map((m) => m.item) : [])])].filter(sellable))
  const asking = $derived(wanted.some((item) => !(item in sold)))
  $effect(() => {
    const side = house?.side === 'N' ? undefined : house?.side
    for (const item of wanted)
      if (!asked.has(item)) {
        asked.add(item)
        void window.twinmap.itemSources(item).then((s) => (sold = { ...sold, [item]: s.sold.filter((x) => serves(x, side)).length }))
      }
  })
  const usualAt = (key: string): number | null => usualOf(lows?.of?.lows[key])
  const nameOfItem = (id: number): string => facts[id]?.[0] ?? t('auction.unknownItem', { id })
  // Ready once the days are had (the usual) and every vendor asked: before, the sums would move under the pointer.
  const craftReady = $derived(!!listing && lows?.snapshot === listing.snapshot && !asking && !!Object.keys(crafts).length)
  const recipeRows = $derived.by(() => {
    if (!craftReady) return []
    const rows = spellsShown.flatMap((s) => {
      const r = recipeOf(crafts, s)
      if (!r) return []
      const c = craftOf(r, listing!, usualAt, vendorOf)
      return [{ ...c, name: nameOfItem(c.item), quality: facts[c.item]?.[1] ?? 1, margin: c.profit !== null && c.cost ? c.profit / c.cost : null }]
    })
    return order(rows, craftSort, (c, by) => (by === 'name' ? c.name : by === 'line' ? (lines[c.line] ?? '') : (c[by as 'cost' | 'sells' | 'profit' | 'margin' | 'onSale'] ?? -Infinity)))
  })
  const shopRows = $derived.by(() => {
    if (!plan || !craftReady) return []
    const rows = [...plan.missing, ...plan.ready].map((m) => {
      const has = m.bags + m.bank, miss = Math.max(0, m.need - has), mat = materialOf(m.item, miss, listing!, vendorOf)
      const lots = miss && mat.from === 'ah' ? cheapestOf(listing, `${m.item}`, miss) : null
      return { ...m, has, miss, each: mat.each, from: mat.from, lots, cost: !miss ? 0 : lots ? lots.cost : mat.each !== null ? mat.each * miss : null, name: nameOfItem(m.item), quality: facts[m.item]?.[1] ?? 1 }
    })
    return order(rows, shopSort, (r, by) => (by === 'name' ? r.name : (r[by as 'need' | 'has' | 'miss' | 'each' | 'cost'] ?? -Infinity)))
  })
  const shopTotal = $derived(shopRows.reduce((n, r) => n + (r.cost ?? 0), 0))
  let copied = $state(false)
  function copy(text: string): void {
    void navigator.clipboard.writeText(text).then(() => {
      copied = true
      setTimeout(() => (copied = false), 1500)
    })
  }
  // Alerts (M18-F10): every character's at the house on show, the one in game first.
  const here = $derived(house ? alerts.filter((a) => a.region === house!.region && a.house === houseNumber(house!)).sort((a, b) => (a.who === b.who ? a.t - b.t : a.who === who ? -1 : b.who === who ? 1 : a.who.localeCompare(b.who))) : [])
  $effect(() => {
    if (showAlerts <= alertsTaken) return
    alertsTaken = showAlerts
    view = 'alerts'
  })
  let alertWhen = $state<AlertWhen>('below'), alertPrice = $state(''), alertKind = $state(true), alertGame = $state(true), alertSet = $state('')
  // The price asked for in silver, as the field says: "3.2" is 3 silver 20 copper.
  const silver = (typed: string): number | undefined => (/^\d+([.,]\d{1,2})?$/.test(typed.trim()) ? Math.round(Number(typed.trim().replace(',', '.')) * 100) : undefined)
  const alertPriceOk = $derived(alertWhen === 'appears' || !!silver(alertPrice))
  $effect(() => {
    const key = pageKind?.key
    if (key) untrack(() => ((alertPrice = (Math.round(pageKind!.lowest * 0.9) / 100).toFixed(2)), (alertSet = '')))
  })
  // My auctions (M26-F9): every character's at the house on show, still on sale, against its prices; the one in game first.
  const mineRead = $derived(myAuctions(sheets))
  const firstWho = (a: string, b: string): number => (a === b ? 0 : a === who ? -1 : b === who ? 1 : a.localeCompare(b))
  const auctionRows = $derived(
    listing
      ? auctionsAt(mineRead.auctions, listing)
          .filter((a) => a.ends > now)
          .map((a) => ({ ...a, ...standing(a, listing!), name: facts[a.item]?.[0] ?? t('auction.unknownItem', { id: a.item }), suffix: suffixOf(a.key, names), quality: facts[a.item]?.[1] ?? 1 }))
      : [],
  )
  const undercutCount = $derived(auctionRows.filter((a) => a.again !== null).length)
  const reads = $derived(listing ? auctionsAt(mineRead.reads, listing).sort((a, b) => firstWho(a.who, b.who)) : [])
  let auctionsSort = $state<Sort>(null)
  const auctionsSorted = $derived(
    order(
      [...auctionRows].sort((a, b) => (a.again === null ? 1 : 0) - (b.again === null ? 1 : 0) || a.ends - b.ends),
      auctionsSort,
      (a, by) => (by === 'name' ? `${a.name} ${a.suffix}` : by === 'each' ? a.each : by === 'lowest' ? (a.lowest ?? -1) : by === 'status' ? (a.again === null ? 1 : 0) : by === 'ends' ? a.ends : (a.again ?? -1)),
    ).sort((a, b) => firstWho(a.who, b.who)),
  )
  const endsIn = (ms: number): string => (ms < 3_600_000 ? t('auction.auctions.endsMinutes', { count: Math.max(1, Math.round(ms / 60_000)) }) : t('auction.auctions.endsHours', { count: Math.round(ms / 3_600_000) }))
  const readAt = (ms: number): string => new Date(ms).toLocaleString(langTag(), { weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  // Whether an auction undercut is told as an alert (main/undercut.ts): asked once, set on a tick.
  let tellUndercut = $state(true)
  $effect(() => void window.twinmap.ahUndercut().then((on) => (tellUndercut = on)))

  function setAlert(it: AhItem, k: Kind): void {
    const price = alertWhen === 'appears' ? 0 : silver(alertPrice)
    if (!house || !who || price === undefined || !alertPriceOk) return
    void window.twinmap.ahAlert({ who, region: house.region, house: houseNumber(house), item: it.id, key: alertKind ? k.key : null, name: alertKind ? kindName(it, k) : it.name, when: alertWhen, price, game: alertGame })
    alertSet = k.key
  }
</script>

{#snippet money(copper: number | null | undefined)}
  {#if copper}{#each coins(Math.round(copper)) as [n, coin] (coin)}{n}<i class="coin {coin}"></i>{/each}{:else}<span class="off">-</span>{/if}
{/snippet}

{#snippet icon(id: number, big = false)}
  <span class="ico" class:big><img src="{TILES}/items/{id}.png" alt="" onerror={(e) => e.currentTarget.remove()} /></span>
{/snippet}

{#snippet head(by: string, label: string, sort: Sort, set: (now: Sort) => void)}
  <th aria-sort={sort?.by === by ? (sort.up ? 'ascending' : 'descending') : undefined}><button class="sort" class:on={sort?.by === by} onclick={() => set(sort)}>{label}{#if sort?.by === by}<svg viewBox="0 0 10 10" aria-hidden="true"><path d={sort.up ? 'M1 7h8L5 2z' : 'M1 3h8L5 8z'} /></svg>{/if}</button></th>
{/snippet}

{#snippet spark(h: History | undefined)}
  {@const pts = placed(h, '24h', listing!.snapshot)}
  {@const lo = Math.min(...pts.map((x) => x.low))}
  {@const hi = Math.max(...pts.map((x) => x.low))}
  {@const Y = (y: number): number => (hi > lo ? 17 - ((y - lo) / (hi - lo)) * 14 : 10)}
  {@const X = (i: number): number => 2 + (i / 23) * 86}
  {@const color = pts.length < 2 ? 'var(--text-dim)' : pts.at(-1)!.low >= pts[0]!.low ? 'var(--rise)' : 'var(--fall)'}
  <svg class="spark" viewBox="0 0 90 20" aria-hidden="true">
    {#if pts.length > 1}<polyline fill="none" style:stroke={color} stroke-width="1.5" points={pts.map((x) => `${X(x.i)},${Y(x.low)}`).join(' ')} />{/if}
    {#if pts.length}<circle cx={X(pts.at(-1)!.i)} cy={Y(pts.at(-1)!.low)} r="2.5" fill={color} />{/if}
  </svg>
{/snippet}

<!-- The houses beside (M26-F3). Where the lowest of some kinds comes from: each house's lowest, and what one bought at
     Blackwater leaves sold here. -->
{#snippet lowestTip(keys: string[])}
  {@const here = lowAt(listing, keys)}
  {@const bwLow = lowAt(bw?.listing, keys)}
  <b>{besides.length > 1 ? t('auction.beside.lowestThree') : t('auction.beside.lowestTwo')}</b>
  <span class="row"><span>{t('auction.beside.here', { number: house ? houseNumber(house) : '' })}</span><span>{@render money(here)}</span></span>
  {#each besides as b (b.house.side)}
    {@const low = lowAt(b.listing, keys)}
    <span class="row"><span>{houseLabel(b.house)}</span><span>{#if low !== undefined}{@render money(low)}{:else}{t('auction.beside.notOnSale')}{/if}</span></span>
  {/each}
  {#if here !== undefined && bwLow !== undefined && afterCut(here) > bwLow}{@render afterTheCut(here, bwLow)}{/if}
{/snippet}

{#snippet afterTheCut(here: number, low: number)}
  {@const [before, after] = around('auction.beside.eachAfterCut', 'price')}
  <span class="row"><span>{t('auction.beside.soldHere')}</span><span>{@render money(afterCut(here))}</span></span>
  <span class="row"><span>{t('auction.beside.boughtThere', { name: t('auction.beside.blackwater') })}</span><span>-{@render money(low)}</span></span>
  <span class="row"><span>{t('auction.beside.each')}</span><span>{before}{@render money(afterCut(here) - low)}{after}</span></span>
{/snippet}

<!-- The column Blackwater of the list: its lowest and how far from here, green where it costs less. -->
{#snippet besideCell(keys: string[], here: number, times: number)}
  {@const low = lowAt(bw?.listing, keys)}
  {#if low !== undefined}
    <Why>{@render money(low * times)} <span class={low < here ? 'up' : low > here ? 'down' : 'dim'}>{pct(low / here - 1)}</span>{#snippet tip()}{@render lowestTip(keys)}{/snippet}</Why>
  {:else if bw?.listing}<span class="off">-</span>{/if}
{/snippet}

<!-- A house on the page of an item: its lowest, how far from here, its typical and how many; at Blackwater what one bought there leaves sold here. -->
{#snippet houseCard(label: string, l: Listing | null, key: string, here: number | null, neutral: boolean)}
  {@const ladder = (l?.items[key] ?? []).filter(([p, q]) => p > 0 && q > 0).sort((a, b) => a[0] - b[0])}
  <div class="hcard">
    <small>{label}</small>
    {#if ladder.length}
      {@const low = ladder[0]![0]}
      {@const [before, after] = around('auction.beside.typicalOnSale', 'price', { count: num(ladder.reduce((n, [, q]) => n + q, 0)) })}
      <span class="v">{@render money(low)}{#if here !== null}{' '}<span class={low < here ? 'up' : low > here ? 'down' : 'dim'}>{pct(low / here - 1)}</span>{/if}</span>
      <span class="dim">{before}{@render money(scans ? l?.typ?.[key] : typical(ladder))}{after}</span>
      {#if neutral && here !== null && afterCut(here) > low}
        {@const [b2, a2] = around('auction.beside.eachAfterCut', 'price')}
        <span><Why>{b2}{@render money(afterCut(here) - low)}{a2}{#snippet tip()}{@render afterTheCut(here, low)}{/snippet}</Why></span>
      {/if}
    {:else}
      <span class="dim">{t('auction.beside.notOnSale')}</span>
    {/if}
  </div>
{/snippet}

<!-- Deals (M26-F4): where the worth of a row comes from, how far under it is, and the lots that make its gain. -->
{#snippet usualTip(key: string, worth: number)}
  {@const [before, after] = around('auction.deals.usualTip', 'price')}
  {@const ds = lows!.of!.days}
  <b>{before}{@render money(worth)}{after}</b>{t('auction.deals.usualHow')}
  {#each lows!.of!.lows[key] ?? [] as low, i (i)}<span class="row"><span>{dayName(ds[i]!, i === ds.length - 1)}</span><span>{#if low !== null}{@render money(low)}{:else}{t('auction.beside.notOnSale')}{/if}</span></span>{/each}
{/snippet}

{#snippet worthTip(d: { kind: DealKind; key: string; worth: number; it: AhItem })}
  {#if d.kind === 'usual' && lows?.of}
    {@render usualTip(d.key, d.worth)}
  {:else if d.kind === 'vendor'}
    {@const [before, after] = around('auction.deals.vendorTip', 'price')}
    <b>{before}{@render money(d.worth)}{after}</b>{t('auction.deals.vendorHow')}
  {:else if d.kind === 'disenchant'}
    {@const draws = disenchantOf(d.it) ?? []}
    {@const [before, after] = around('auction.deals.disenchantTip', 'price')}
    <b>{before}{@render money(disenchantValue(draws, listing))}{after}</b>{t('auction.deals.disenchantHow')}
    {#each draws as [id, chance, least, most] (id)}<span class="row"><span>{t('auction.page.draw', { item: facts[id]?.[0] ?? t('auction.unknownItem', { id }), count: least === most ? least : `${least}-${most}`, chance: num(Math.round(chance * 1000) / 10) })}</span><span>{@render money(lowestOf(listing, `${id}`))}</span></span>{/each}
    <span class="row"><span>{t('auction.deals.afterCut')}</span><span>{@render money(d.worth)}</span></span>
  {/if}
{/snippet}

{#snippet lotsTip(d: { kind: DealKind; worth: number; lots: [number, number][]; gain: number })}
  {@const [before, after] = around('auction.deals.gainTip', 'price')}
  {@const [howBefore, howAfter] = around('auction.deals.gainHow', 'price')}
  <b>{before}{@render money(d.gain)}{after}</b>{howBefore}{@render money(dealLimit(d.kind, d.worth))}{howAfter}
  {#each d.lots.slice(0, 6) as [p, q] (p)}
    {@const [lotBefore, lotAfter] = around('auction.deals.lot', 'price', { count: num(q) })}
    <span class="row"><span>{lotBefore}{@render money(p)}{lotAfter}</span><span>{@render money((d.worth - p) * q)}</span></span>
  {/each}
  {#if d.lots.length > 6}<span class="dim">{t('auction.deals.moreLots', { count: d.lots.length - 6 })}</span>{/if}
{/snippet}

<!-- Crafting (M26-F5): where the cost of the materials and the price of what is made come from. -->
{#snippet costTip(c: Craft)}
  {@const [before, after] = around('auction.crafting.costTip', 'price')}
  <b>{before}{@render money(c.cost)}{after}</b>
  {#each c.materials as m (m.item)}
    <span class="row"><span>{t('auction.crafting.times', { count: m.n, item: nameOfItem(m.item) })} <span class="dim">{m.from === 'vendor' ? t('auction.crafting.vendor') : t('auction.crafting.lowest')}</span></span><span>{@render money(m.n * (m.each ?? 0))}</span></span>
  {/each}
{/snippet}

{#snippet sellsTip(c: Craft)}
  {@const [before, after] = around('auction.crafting.sellsTip', 'price')}
  <b>{before}{@render money(c.sells)}{after}</b>
  <span class="row"><span>{t('auction.deals.lowestNow')}</span><span>{@render money(c.lowest)}</span></span>
  <span class="row"><span>{t('auction.deals.worth.usual')}</span><span>{#if c.usual !== null}{@render money(c.usual)}{:else}<span class="off">-</span>{/if}</span></span>
  <span class="row"><span>{t('auction.crafting.theLower')}</span><span>{@render money(c.at)}</span></span>
  <span class="row"><span>{c.makes > 1 ? t('auction.crafting.afterCutFor', { count: c.makes }) : t('auction.deals.afterCut')}</span><span>{@render money(c.sells)}</span></span>
  {#if c.onSale < FEW_ON_SALE}<span class="few">{t('auction.crafting.few', { count: c.onSale })}</span>{/if}
{/snippet}

{#snippet shopCostTip(r: { miss: number; each: number | null; from: 'ah' | 'vendor' | null; lots: { got: number; lots: [number, number][] } | null })}
  {#if r.lots}
    <b>{t('auction.crafting.fromLots', { count: r.miss })}</b>
    {#each r.lots.lots.slice(0, 6) as [p, q] (p)}
      {@const [lotBefore, lotAfter] = around('auction.deals.lot', 'price', { count: num(q) })}
      <span class="row"><span>{lotBefore}{@render money(p)}{lotAfter}</span><span>{@render money(p * q)}</span></span>
    {/each}
    {#if r.lots.lots.length > 6}<span class="dim">{t('auction.deals.moreLots', { count: r.lots.lots.length - 6 })}</span>{/if}
    {#if r.lots.got < r.miss}<span class="few">{t('auction.crafting.onlyOnSale', { count: r.lots.got })}</span>{/if}
  {:else if r.from === 'vendor'}
    {@const [before, after] = around('auction.crafting.fromVendor', 'price', { count: r.miss })}
    {before}{@render money(r.each)}{after}
  {/if}
{/snippet}

<!-- The star of a kind (M26-F8): on, it is among the favorites of this house. -->
{#snippet starOf(key: string)}
  {@const on = starred(key)}
  <button class="star" class:on aria-pressed={on} aria-label={t('auction.kept.star')} title={t('auction.kept.star')} onclick={(e) => (e.stopPropagation(), change({ stars: toggleStar(ours_.stars, key) }))}>{on ? '★' : '☆'}</button>
{/snippet}

{#snippet tree(list: Category[], depth: number)}
  {#each list as c (c.key)}
    <button class="cat" class:on={category === c.key} style:padding-left="{16 + depth * 16}px" onclick={() => ((category = category === c.key && !c.kids.length ? null : c.key), (view = 'list'))}>{c.name} <small>{c.n}</small></button>
    {#if c.kids.length && category?.split('.').slice(0, depth + 1).join('.') === c.key}{@render tree(c.kids, depth + 1)}{/if}
  {/each}
{/snippet}

<!-- In a panel of its own, a part shows the line Blizzard's terms ask for under what it shows. -->
{#snippet shut()}
  {#if !demo}<button class="hide" aria-label={t('auction.foot.hide')} title={t('auction.foot.hide')} onclick={shutSource}><Glyph name="close" size={12} /></button>{/if}
{/snippet}

{#snippet source(id: string)}
  {#if !sourceShut && sourceAt === id}<p class="src">{foot[0]}<b>{t(scans ? 'auction.scans.source' : 'auction.foot.source')}</b>{foot[1]}{@render shut()}</p>{/if}
{/snippet}

<!-- Who holds an item, of the characters of this house; the kind on show given, the others say theirs. -->
{#snippet holding(id: number, key: string | null)}
  <h5 class="first">{t('auction.page.youHave')}</h5>
  {#each owned.filter((o) => o.id === id) as o (o.who + o.place + o.key)}
    {@const [before, after] = around('auction.page.have', 'who', { count: o.n, place: t(`auction.held.${PLACE[o.place]}`) })}
    <div>{before}<span style:color={colorOf(o.who)}>{o.who}</span>{after}{#if key !== null && o.key !== key}<span class="dim">{' '}{t('auction.page.otherKind', { kind: suffixOf(o.key, names) || t('auction.page.plain') })}</span>{/if}</div>
  {:else}
    <div class="dim">{t('auction.page.none')}</div>
  {/each}
{/snippet}

{#snippet findIt(name: string, id: number)}
  <h5>{t('auction.page.findInGame')}</h5>
  <div class="dim">{t('auction.page.quoted', { name })} · <button class="link" onclick={() => copy(name)}>{copied ? t('auction.page.copied') : t('auction.page.copy')}</button></div>
  <!-- Open on Wowhead (M28-F3): the item's page, in the Web panel if the workspace has one. -->
  <button class="wowhead" onclick={() => openWowhead({ kind: 'item', id })}>{t('map.label.wowhead')}<Glyph name="outside" size={14} /></button>
{/snippet}

<!-- The page of an item chosen that is not on sale here now, or with no prices yet: what the game and the sheets say of it. -->
{#snippet lone(id: number)}
  {@const f = facts[id]}
  <div class="lone">
    <div class="head">
      {@render icon(id, true)}
      <div><h2 style:color={QUALITY_COLORS[f?.[1] ?? 1]}>{f?.[0] ?? t('auction.unknownItem', { id })}</h2>{#if f}<span class="dim">{typeOf(f[3], f[4])}</span>{/if}</div>
    </div>
    <p class="dim">{listing ? t('auction.page.notOnSale') : t('auction.wait.noPrices')}</p>
    <div class="facts"><div><small>{t('auction.page.vendorGives')}</small><span>{@render money(f?.[2])}</span></div></div>
    {@render holding(id, null)}
    {#if f}{@render findIt(f[0], id)}{/if}
  </div>
{/snippet}

{#snippet itemPart()}
  {#if !page}
    <p class="block-empty"><b>{t('app.top.item')}</b>{t('app.panel.emptyItem')}</p>
  {:else if listing && pageItem && pageKind}
    {@const it = pageItem}
    {@const k = pageKind}
    {@const draws = disenchantOf(it)}
    <div class="itempage">
      <div class="kinds">
        {#if !out('item')}<button class="back" onclick={() => ((view = from ?? 'list'), (from = null))}>‹ {t('auction.page.back', { place: from ? YOURS[from]() : typed.trim() ? t('auction.page.theSearch') : category_(category) })}</button>{/if}
        {#each it.kinds as x (x.key)}
          <button class="kind" class:on={x.key === k.key} onclick={() => (page = { id: it.id, key: x.key })}><span style:color={QUALITY_COLORS[it.quality]}>{x.suffix || it.name}{levelOf(it)}</span><span>{@render money(x.lowest)}</span></button>
        {/each}
      </div>
      <div class="mid">
        <div class="head">
          {@render icon(it.id, true)}
          <div class="title"><h2 style:color={QUALITY_COLORS[it.quality]}>{kindName(it, k)}</h2><span class="dim">{names.subs[`${it.cls}.${it.sub}`] ? `${names.classes[it.cls]} · ${names.subs[`${it.cls}.${it.sub}`]}` : typeOf(it.cls, it.sub)}{it.level ? ` · ${t('auction.page.requiresLevel', { level: it.level })}` : ''}{it.itemLevel ? ` · ${t('auction.page.itemLevel', { level: it.itemLevel })}` : ''}</span></div>
          {@render starOf(k.key)}
        </div>
        <div class="facts">
          <div><small>{t('auction.page.lowest')}</small><span>{@render money(k.lowest)}</span></div>
          <div><small>{t('auction.page.typical')}</small><span>{#if scans}<Why>{@render money(k.typical)}{#snippet tip()}{t('auction.scans.typicalTip')}{/snippet}</Why>{:else}{@render money(k.typical)}{/if}</span></div>
          <div><small>{t('auction.page.available')}</small><span>{num(k.available)}</span></div>
          <div><small>{t('auction.page.vendorGives')}</small><span>{@render money(it.vendor)}</span></div>
        </div>
        {#if besides.length && house}
          <div class="hs">
            {@render houseCard(t('auction.beside.here', { number: houseNumber(house) }), listing, k.key, null, false)}
            {#each besides as b (b.house.side)}{@render houseCard(houseLabel(b.house), b.listing, k.key, k.lowest, b.house.side === 'N')}{/each}
          </div>
        {/if}
        <Chart history={chartOf?.key === k.key && chartOf.snapshot === listing.snapshot ? chartOf.history : null} others={chartBeside?.key === k.key ? chartBeside.of.filter((o) => besides.some((b) => nameOf(b.house) === o.name)) : []} bought={bought?.got && !scans ? { count: bought.got, price: bought.last } : null} snapshot={listing.snapshot} {now} {scans} bind:range={chartRange} />
        {#if scans}
          {@const [fromBefore, fromAfter] = around('auction.scans.from', 'price', { count: num(k.available) })}
          <h5>{t('auction.scans.onSale')}</h5>
          <p class="scanned">{fromBefore}{@render money(k.lowest)}{fromAfter}</p>
          <p class="note">{t('auction.scans.noLots')}</p>
        {:else}
        {#if bought}
          {@const b = bought}
          {@const [forBefore, forAfter] = around('auction.page.buyFor', 'price', { count: num(b.got) })}
          {@const [avgBefore, avgAfter] = around('auction.page.buyAverage', 'price')}
          {@const [lastBefore, lastAfter] = around('auction.page.buyLast', 'price')}
          <h5>{t('auction.page.buy')}</h5>
          <div class="buy">
            <label>{t('auction.page.buyCount')} <input class="field" inputmode="numeric" bind:value={buyText} /></label>
            {#if b.got}
              <span class="res"><Why>{forBefore}{@render money(b.cost)}{forAfter}{#snippet tip()}
                <b>{t('auction.page.buyFrom', { count: num(b.got) })}</b>
                {#each b.taken as n, i (i)}
                  {#if b.taken.length <= 8 || i < 6 || i === b.taken.length - 1}
                    {@const [lotBefore, lotAfter] = around('auction.page.buyLot', 'price', { count: num(n) })}
                    <span class="row"><span>{lotBefore}{@render money(k.ladder[i]![0])}{lotAfter}</span><span>{@render money(n * k.ladder[i]![0])}</span></span>
                  {:else if i === 6}
                    {@const rest = b.taken.slice(6, -1)}
                    <span class="row"><span>{t('auction.page.buyMore', { count: num(rest.length), pieces: num(rest.reduce((a, x) => a + x, 0)) })}</span><span>{@render money(rest.reduce((a, x, j) => a + x * k.ladder[6 + j]![0], 0))}</span></span>
                  {/if}
                {/each}
                <span class="row"><span>{t('auction.page.buyTotal')}</span><span>{@render money(b.cost)}</span></span>
              {/snippet}</Why></span>
              <span class="dim">
                <Why>{avgBefore}{@render money(b.cost / b.got)}{avgAfter}{#snippet tip()}
                  <b>{t('auction.page.buyAverageWhy')}</b>
                  <span class="row"><span>{t('auction.page.buyTotal')}</span><span>{@render money(b.cost)}</span></span>
                  <span class="row"><span>{t('auction.page.buyPieces')}</span><span>{num(b.got)}</span></span>
                {/snippet}</Why>
                ·
                <Why>{lastBefore}{@render money(b.last)}{lastAfter}{#snippet tip()}{t('auction.page.buyLastWhy', { count: num(b.taken.at(-1)!), all: num(k.ladder[b.taken.length - 1]![1]) })}{/snippet}</Why>
              </span>
              {#if b.got < buyWant}<span class="tag bad">{t('auction.page.buyShort', { count: num(b.got) })}</span>{/if}
            {/if}
          </div>
        {/if}
        <h5>{t('auction.page.onSale')}</h5>
        <table class="list" use:columns={'ah-ladder'}>
          <thead><tr><th>{t('auction.page.priceEach')}</th><th>{t('auction.page.howMany')}</th><th>{t('auction.page.upToHere')}</th><th>{t('auction.page.costUpToHere')}</th></tr></thead>
          <tbody>
            {#each k.ladder.reduce<[number, number, number, number][]>((rows, [p, q]) => [...rows, [p, q, (rows.at(-1)?.[2] ?? 0) + q, (rows.at(-1)?.[3] ?? 0) + p * q]], []) as [p, q, upTo, cost], i (i)}
              <tr class:taken={i < (bought?.taken.length ?? 0)}><td>{@render money(p)}</td><td>{num(q)}</td><td>{num(upTo)}</td><td>{@render money(cost)}</td></tr>
            {/each}
          </tbody>
        </table>
        <p class="note">{t('auction.page.asAt', { time: asOf })}{#if bought?.got}{' '}{t('auction.page.buyNote', { count: num(bought.got) })}{/if}</p>
        {/if}
      </div>
      <div class="side">
        {@render holding(it.id, k.key)}
        {#if draws}
          {@const worth = disenchantValue(draws, listing)}
          <h5>{t('auction.page.disenchant')}</h5>
          <div class="facts two">
            <div><small>{t('auction.page.expected')}</small><span>{#if worth !== null}{@render money(worth)}{:else}<span class="dim small">{t('auction.page.notAllOnSale')}</span>{/if}</span></div>
            <div><small>{t('auction.page.best')}</small><span class="dim small">{worth !== null && worth > afterCut(k.lowest) && worth > it.vendor ? t('auction.page.disenchantIt') : afterCut(k.lowest) >= it.vendor ? t('auction.page.sellIt') : t('auction.page.vendorIt')}</span></div>
          </div>
          <div class="note">{t('auction.page.draws', { draws: draws.map(([id, chance, least, most]) => t('auction.page.draw', { item: facts[id]?.[0] ?? t('auction.unknownItem', { id }), count: least === most ? least : `${least}-${most}`, chance: num(Math.round(chance * 1000) / 10) })).join(', '), time: asOf })}</div>
        {/if}
        <h5>{t('auction.page.alert')}</h5>
        <div class="alert">
          <label class="line">{whenCut[0]}<select class="field sel" bind:value={alertWhen}>{#each ALERT_WHEN as w (w)}<option value={w}>{t(`auction.when.${w}`)}</option>{/each}</select>{whenCut[1]}</label>
          {#if alertWhen !== 'appears'}
            {@const [fieldBefore, fieldAfter] = around('auction.page.silver', 'field')}
            {@const [nowBefore, nowAfter] = around('auction.page.now', 'price')}
            <div class="line">{fieldBefore}<input class="field price" inputmode="decimal" aria-label={t('auction.page.priceLabel')} aria-invalid={!alertPriceOk} bind:value={alertPrice} />{fieldAfter} <span class="dim">{nowBefore}{@render money(k.lowest)}{nowAfter}</span></div>
          {:else}
            <div class="dim">{t('auction.page.appearsNote')}</div>
          {/if}
          <label class="opt"><input type="checkbox" bind:checked={alertKind} /> {t('auction.page.kindOnly', { kind: k.suffix || t('auction.page.plain') })}</label>
          {#if !demo}<label class="opt"><input type="checkbox" bind:checked={alertGame} /> {t('auction.page.inGame')}</label>{/if}
          {#if alertSet === k.key}
            {@const [setBefore, setAfter] = around('auction.page.alertSet', 'see')}
            <div>{setBefore}<button class="link" onclick={() => ((view = 'alerts'), (from = null))}>{t('auction.page.seeAlerts')}</button>{setAfter}</div>
          {:else}
            <div><button class="btn" disabled={!who || !alertPriceOk} onclick={() => setAlert(it, k)}>{t('auction.page.setAlert')}</button></div>
          {/if}
          <div class="note">{who ? t(demo ? 'auction.demo.checked' : scans ? 'auction.scans.checked' : 'auction.page.checked') : t('auction.page.playFirst')}</div>
        </div>
        {@render findIt(it.name, it.id)}
      </div>
    </div>
  {:else}
    {@render lone(page.id)}
  {/if}
{/snippet}

<!-- Selling (M26-F6): where the price to put it up at comes from, and how a trend was made. -->
{#snippet sellTip(o: (typeof ownedRows)[number])}
  {@const s = o.sell}
  {#if s.how === 'lowest'}
    {@const [before, after] = around('auction.mine.sellLowest', 'price')}
    <b>{before}{@render money(s.base)}{after}</b>
  {:else if s.how === 'past' && s.passed}
    {@const [before, after] = around('auction.mine.sellPast', 'price')}
    <b>{before}{@render money(s.base)}{after}</b>{t('auction.mine.sellPastHow', { count: s.passed.pieces, share: num(s.passed.share, { style: 'percent', maximumFractionDigits: 0 }) })}
    <span class="row"><span>{t('auction.deals.lowestNow')}</span><span>{@render money(Math.min(...(listing?.items[o.key] ?? []).map((l) => l[0])))}</span></span>
    <span class="row"><span>{t('auction.mine.typicalNow')}</span><span>{@render money(s.passed.typical)}</span></span>
  {:else if s.how === 'usual'}
    <b>{t('auction.mine.sellNobody')}</b>{@render usualTip(o.key, s.usual!)}
  {:else}
    {t('auction.mine.sellNone')}
  {/if}
  {#if s.high}
    {@const [before, after] = around('auction.mine.sellHigh', 'price')}
    <span class="high">{before}{@render money(s.usual)}{after}</span>
  {/if}
{/snippet}

{#snippet trend(tr: { then: number; at: string; now: number } | null, head: string, when: string)}
  {#if tr}
    <Why><span class={tr.now > tr.then ? 'down' : tr.now < tr.then ? 'up' : 'dim'}>{tr.now > tr.then ? '▲' : tr.now < tr.then ? '▼' : '='} {pct(tr.now / tr.then - 1)}</span>{#snippet tip()}<b>{head}</b><span class="row"><span>{when}</span><span>{@render money(tr.then)}</span></span><span class="row"><span>{t('auction.mine.now')}</span><span>{@render money(tr.now)}</span></span>{/snippet}</Why>
  {:else}<span class="off">-</span>{/if}
{/snippet}

{#snippet minePart()}
  {#if house && listing}
      {@const ah = ownedRows.reduce((n, o) => n + o.each.AH * o.n, 0)}
      {@const vendor = ownedRows.reduce((n, o) => n + o.each.VENDOR * o.n, 0)}
      <div class="main">
        <div class="tot">
          <div><small>{t('auction.mine.worthAh')}</small><span><Why>{@render money(ah)}{#snippet tip()}{t('auction.mine.worthAhTip')}{/snippet}</Why></span></div>
          <div><small>{t('auction.mine.atVendor')}</small><span>{@render money(vendor)}</span></div>
          <div><small>{t('auction.mine.notOnSale')}</small><span>{t('auction.mine.items', { count: ownedRows.filter((o) => !listing!.items[o.key]?.length).length })}</span></div>
          <span class="seg" role="group" aria-label={t('auction.mine.where')}>{#each [null, 'Bags', 'Bank', 'Worn'] as const as p (p)}<button aria-pressed={where === p} onclick={() => (where = p)}>{p ? t(`auction.place.${PLACE[p]}`) : t('auction.mine.everything')}</button>{/each}</span>
        </div>
        <p class="note pad">{t(scans ? 'auction.scans.sellNote' : 'auction.mine.sellNote')}</p>
        <table class="list" use:columns={'ah-mine'}>
          <thead><tr>{#each [['name', t('auction.mine.colItem'), true], ['place', t('auction.mine.colWhere'), true], ['n', t('auction.mine.colHowMany')], ['sell', t('auction.mine.colPutUp')], ['under', scans ? t('auction.browse.typical') : t('auction.mine.colUnder')], ['hours', t('auction.mine.colHours')], ['days', t('auction.mine.colDays')], ['all', t('auction.mine.colAll')], ['better', t('auction.mine.colBetter'), true]] as [by, label, text] (by)}{@render head(by as string, label as string, mineSort, (s) => (mineSort = turn(s, by as string, !!text)))}{/each}</tr></thead>
          <tbody>
            {#each ownedSorted as o, i (o.who + o.place + o.key)}
              {@const onSale = !!byId.get(o.id)}
              {#if o.who !== ownedSorted[i - 1]?.who}<tr class="who"><td colspan="9" style:color={colorOf(o.who)}>{o.who}</td></tr>{/if}
              <tr data-key={o.key} data-who={o.who} data-place={o.place} class:item={onSale} tabindex={onSale ? 0 : undefined} onclick={() => onSale && pick(o.id, o.key, 'mine')} onkeydown={(e) => onSale && e.key === 'Enter' && pick(o.id, o.key, 'mine')}>
                <td><span class="nm">{@render icon(o.id)}<span class="n" style:color={QUALITY_COLORS[o.quality]}>{o.name}{o.suffix ? ` ${o.suffix}` : ''}</span></span></td>
                <td class="dim">{t(`auction.place.${PLACE[o.place]}`)}</td>
                <td>{num(o.n)}</td>
                <td><Why>{#if o.sell.price}{@render money(o.sell.price)}{:else}<span class="off">{t('auction.mine.setOwn')}</span>{/if}{#if o.far}{' '}<span class="few">!</span>{/if}{#snippet tip()}{@render sellTip(o)}{#if o.far}{@const [farBefore, farAfter] = around('auction.scans.sellLow', 'price')}<span class="few">{farBefore}{@render money(o.typ)}{farAfter}</span>{/if}{/snippet}</Why></td>
                <td>{#if scans}{@render money(o.typ)}{:else if o.sell.under}<Why>{num(o.sell.under)}{#snippet tip()}{t('auction.mine.underTip')}{/snippet}</Why>{:else}<span class="off">0</span>{/if}</td>
                <td>{@render trend(o.hours, t('auction.mine.hoursTip'), o.hours ? clock(Date.parse(o.hours.at)) : '')}</td>
                <td>{@render trend(o.days, t('auction.mine.daysTip'), o.days ? dayName(o.days.at, false) : '')}</td>
                <td>{@render money(o.all)}</td>
                <td>{#if o.better}<Why><span class="tag {o.better.toLowerCase()}">{t(`auction.mine.better.${o.better === 'AH' ? 'ah' : o.better === 'VENDOR' ? 'vendor' : 'disenchant'}`)}</span>{#snippet tip()}<b>{t('auction.mine.betterTip')}</b><span class="row"><span>{t('auction.mine.betterAh')}</span><span>{@render money(o.each.AH)}</span></span><span class="row"><span>{t('auction.mine.betterVendor')}</span><span>{@render money(o.each.VENDOR)}</span></span><span class="row"><span>{t('auction.mine.betterDisenchant')}</span><span>{@render money(o.each.DISENCHANT)}</span></span>{/snippet}</Why>{/if}</td>
              </tr>
            {/each}
          </tbody>
        </table>
        {#if !ours.length}<p class="none">{t('auction.mine.none')}</p>{/if}
        <p class="note pad">{t('auction.mine.betterNote')}{#if guessed.length && house}{' '}{t('auction.mine.guessed', { count: guessed.length, names: guessed.join(', '), region: house.region, ruleset: rulesetName(house.ruleset) })}{/if}</p>
      </div>
  {:else}
    <p class="none">{t('auction.wait.noPrices')}</p>
  {/if}
{/snippet}

{#snippet auctionsPart()}
  {#if demo}
    <div class="main"><div class="tell"><h2>{t('app.visitor.onlyApp')}</h2><p>{t('auction.demo.auctions')}</p></div></div>
  {:else}
  <div class="main">
    <div class="tot">
      <span class={undercutCount ? 'down' : 'up'}>{t('auction.auctions.undercutAt', { count: undercutCount, total: auctionRows.length, time: asOf })}</span>
      <label class="opt dim"><input type="checkbox" checked={tellUndercut} onchange={(e) => void window.twinmap.ahUndercut((tellUndercut = e.currentTarget.checked))} /> {t('auction.auctions.tell')}</label>
    </div>
    <p class="note pad">{t('auction.auctions.readBy')}{#if reads.length}{' '}{t('auction.auctions.lastRead', { list: reads.map((r) => t('auction.auctions.readOne', { who: r.who, time: readAt(r.read) })).join(', ') })}{/if}</p>
    <table class="list" use:columns={'ah-auctions'}>
      <thead><tr>{#each [['name', t('auction.auctions.colName'), true], ['each', t('auction.auctions.colEach')], ['lowest', t('auction.auctions.colLowest')], ['status', t('auction.auctions.colStatus'), true], ['ends', t('auction.auctions.colEnds')], ['again', t('auction.auctions.colAgain')]] as [by, label, text] (by)}{@render head(by as string, label as string, auctionsSort, (s) => (auctionsSort = turn(s, by as string, !!text)))}{/each}</tr></thead>
      <tbody>
        {#each auctionsSorted as a, i (a.who + a.id)}
          {#if a.who !== auctionsSorted[i - 1]?.who}<tr class="who"><td colspan="6" style:color={colorOf(a.who)}>{a.who}</td></tr>{/if}
          <tr class="item" class:under={a.again !== null} data-auction={a.id} onclick={() => pick(a.item, a.key, 'auctions')}>
            <td><span class="nm">{@render icon(a.item)}<span class="n" style:color={QUALITY_COLORS[a.quality]}>{a.name}{a.suffix ? ` ${a.suffix}` : ''}</span>{#if a.n > 1}<span class="more">× {num(a.n)}</span>{/if}</span></td>
            <td>{@render money(a.each)}</td>
            <td>{@render money(a.lowest)}</td>
            <td>
              {#if a.again !== null}
                <Why><span class="tag bad">{t('auction.auctions.undercut')}</span>{#if !scans}{' '}<span class="dim">{t('auction.auctions.under', { count: num(a.pieces) })}</span>{/if}{#snippet tip()}
                    {#if scans}<span class="row"><span>{t('auction.deals.lowestNow')}</span><span>{@render money(a.lowest)}</span></span>{:else}<b>{t('auction.auctions.whyLots', { count: a.below.length })}</b>{/if}
                    {#each scans ? [] : a.below.slice(0, 5) as [p, q], j (j)}<span class="row"><span>{t('auction.auctions.lot', { count: num(q) })}</span><span>{@render money(p)}</span></span>{/each}
                    <span class="row"><span>{t('auction.auctions.again')}</span><span>{@render money(a.again)}</span></span>
                  {/snippet}</Why>
              {:else}
                <span class="tag ah">{t('auction.auctions.lowest')}</span>
              {/if}
            </td>
            <td><span class={a.ends - now < 2 * 3_600_000 ? 'down' : 'dim'}>{endsIn(a.ends - now)}</span></td>
            <td>{#if a.again !== null}{@render money(a.again)}{/if}</td>
          </tr>
        {/each}
      </tbody>
    </table>
    {#if !auctionRows.length}<p class="none">{t('auction.auctions.none')}</p>{/if}
  </div>
  {/if}
{/snippet}

{#snippet alertsPart()}
  {#if house && listing}
      <div class="main">
        <table class="list" use:columns={'ah-alerts'}>
          <thead><tr><th>{t('auction.alerts.item')}</th><th>{t('auction.alerts.whenLowest')}</th><th>{t('auction.alerts.now')}</th><th>{t('auction.alerts.state')}</th>{#if !demo}<th>{t('auction.alerts.inGame')}</th>{/if}<th></th></tr></thead>
          <tbody>
            {#each here as a, i (a.t)}
              {@const f = facts[a.item]}
              {@const lowest = alertLowest(a, listing)}
              {#if a.who !== here[i - 1]?.who}<tr class="who"><td colspan={demo ? 5 : 6} style:color={colorOf(a.who)}>{a.who}</td></tr>{/if}
              <tr data-alert={a.t} data-met={a.met ?? ''} class:item={lowest !== undefined} onclick={(e) => lowest !== undefined && !(e.target as Element).closest('button') && pick(a.item, a.key ?? items.find((it) => it.id === a.item)?.kinds[0]?.key ?? '', 'alerts')}>
                <td><span class="nm">{@render icon(a.item)}<span class="n" style:color={QUALITY_COLORS[f?.[1] ?? 1]}>{a.name}</span>{#if a.key === null}<span class="more">{t('auction.alerts.anyKind')}</span>{/if}</span></td>
                <td>{#if a.when === 'appears'}{t('auction.when.appears')}{:else}{@const [before, after] = around(`auction.alerts.${a.when}`, 'price')}{before}{@render money(a.price)}{after}{/if}</td>
                <td>{#if lowest !== undefined}{@render money(lowest)}{:else}<span class="off">{t('auction.alerts.notOnSale')}</span>{/if}</td>
                <td>{#if a.met}{@const time = clock(Date.parse(a.met))}{@const [before, after] = around('auction.alerts.metAt', 'price', { time })}<span class="met">● {#if a.at !== null}{before}{@render money(a.at)}{after}{:else}{t('auction.alerts.met', { time })}{/if}</span>{:else}<span class="dim">{t('auction.alerts.waiting')}</span>{/if}</td>
                {#if !demo}<td class="dim">{a.game ? (a.met ? t('auction.alerts.sent') : t('auction.alerts.on')) : t('auction.alerts.off')}</td>{/if}
                <td><button class="btn small" onclick={() => window.twinmap.ahUnalert(a.t)}>{t('auction.alerts.remove')}</button></td>
              </tr>
            {/each}
          </tbody>
        </table>
        {#if !here.length}<p class="none">{t('auction.alerts.none')}</p>{/if}
        <p class="note pad">{t(demo ? 'auction.demo.alertsNote' : 'auction.alerts.note')}</p>
      </div>
  {:else}
    <p class="none">{t('auction.wait.noPrices')}</p>
  {/if}
{/snippet}

<main class="surface" class:shut={sourceShut} class:demo class:nobody={demo && !house}>
  <div class="tools">
    <span class="srch"><span class="glass"><Glyph name="search" /></span><input class="field" type="search" placeholder={t('auction.tools.searchPlaceholder')} aria-label={t('auction.tools.searchLabel')} bind:value={typed} oninput={() => ((view === 'item' || view === 'fav') && (view = 'list'), clearTimeout(still), (still = setTimeout(rememberNow, 1500)))} onkeydown={(e) => e.key === 'Enter' && rememberNow()} /></span>
    <button class="btn" aria-pressed={filtersOpen} onclick={() => (filtersOpen = !filtersOpen)}>{active ? t('auction.tools.filtersOn', { count: active }) : t('auction.tools.filters')}</button>
    <span class="seg" role="group" aria-label={t('auction.tools.prices')}><button aria-pressed={!perStack} onclick={() => (perStack = false)}>{t('auction.tools.perUnit')}</button><button aria-pressed={perStack} onclick={() => (perStack = true)}>{t('auction.tools.perStack')}</button></span>
    <div class="house">
      {#if listing}
        <div class="when">
          <b>{t(scans ? 'auction.tools.scannedAt' : 'auction.tools.pricesOf', { time: asOf })}</b>
          {#if scans}<span class:bad={old > 86_400_000} title={prices?.error}>{age(old)}</span>{:else if prices?.error}<span class="bad" title={prices.error}>{t('auction.tools.notUpdated', { age: age(old) })}</span>{:else if now < nextPrices(listing.snapshot)}{t('auction.tools.nextAround', { time: clock(snapshot + 3_600_000) })}{:else}{age(old)}{/if}
        </div>
      {/if}
      {#if house && demo}<span class="itshouse">{houseLine(house)}</span>{:else if house}<button class="pickhouse" aria-expanded={choosing} onclick={() => (choosing ? (choosing = false) : startChoosing())}>{houseLine(house)}</button>{/if}
    </div>
  </div>
  <div class="above">
  {#if filtersOpen}
    <div class="filters">
      <label>{lv[0]}<input class="field num" inputmode="numeric" placeholder={t('auction.filters.from')} bind:value={minLevel} />{lv[1]}<input class="field num" inputmode="numeric" placeholder={t('auction.filters.to')} bind:value={maxLevel} />{lv[2]}</label>
      <label>{t('auction.filters.quality')} <select class="field sel" bind:value={quality}><option value="">{t('auction.filters.any')}</option>{#each ['poor', 'common', 'uncommon', 'rare', 'epic', 'legendary'] as const as q, i (q)}<option value={String(i)}>{t(`auction.filters.atLeast.${q}`)}</option>{/each}</select></label>
      <label>{pr[0]}<input class="field price" placeholder={t('auction.filters.from')} aria-invalid={!!minPrice.trim() && priceOf(minPrice) === undefined} bind:value={minPrice} />{pr[1]}<input class="field price" placeholder={t('auction.filters.priceExample')} aria-invalid={!!maxPrice.trim() && priceOf(maxPrice) === undefined} bind:value={maxPrice} />{pr[2]}</label>
      {#if active}<button class="link" onclick={() => (minLevel = maxLevel = quality = minPrice = maxPrice = '')}>{t('auction.filters.clear')}</button>{/if}
    </div>
  {/if}

  <!-- The consent (M30), over the prices: the words approved with its notice (site/privacy.html, "share-prices"). -->
  {#if card}
    <section class="share" aria-labelledby="share-title">
      <div>
        <h2 id="share-title">{t('auction.share.title')}</h2>
        <p>{t('auction.share.what')}</p>
        <p>{t('auction.share.sent')}</p>
        <p class="dim">{t('auction.share.later')} <button class="link" onclick={() => void window.twinmap.openFeedback('sharePrices', '')}>{t('participate.full')}</button></p>
      </div>
      <div class="line"><button class="btn" onclick={() => share(true)}>{t('participate.yes')}</button><button class="btn" onclick={() => share(false)}>{t('participate.no')}</button></div>
    </section>
  {/if}
  </div>
  <div class="body">
    {#if demo && !house}
      <div class="tell">
        <h2>{t('auction.demo.noPrices')}</h2>
        <p>{t('auction.demo.noPricesWhy')}</p>
        <button class="btn" onclick={() => demoAh.write()}>{t('auction.demo.write')}</button>
      </div>
    {:else if choosing || !house}
      <div class="center">
        <div class="ask">
          <h2>{t('auction.choose.title')}</h2>
          <p>{t('auction.choose.intro')}{#if told && who}{@const [before, after] = hints?.side === 'A' || hints?.side === 'H' ? around('auction.choose.toldSide', 'ruleset', { who, side: sideName(hints.side) }) : around('auction.choose.told', 'ruleset', { who })}{' '}{before}<b>{rulesetName(told)}</b>{after}{/if}</p>
          <div class="choices">
            <label class="line">{t('auction.choose.region')} <select class="field sel" bind:value={region}>{#each REGIONS as r (r)}<option value={r}>{r}</option>{/each}</select></label>
            {#each RULESETS as r (r.id)}
              <label><input type="radio" name="ruleset" value={r.id} bind:group={ruleset} /> {rulesetName(r.id)}{#if r.id === told}<span class="dim">{' '}{t('auction.choose.readFromGame')}</span>{/if}</label>
            {/each}
            <span class="line">
              <label><input type="radio" name="side" value="A" bind:group={side} disabled={neutral} /> {sideName('A')}</label>
              <label><input type="radio" name="side" value="H" bind:group={side} disabled={neutral} /> {sideName('H')}</label>
            </span>
            <label><input type="checkbox" bind:checked={neutral} /> {t('auction.choose.neutral')}</label>
            {#if !neutral}
              {@const other = side === 'A' ? 'H' : 'A'}
              <label><input type="checkbox" checked={otherSide} onchange={(e) => onotherside(e.currentTarget.checked)} /> {t('auction.choose.otherSide', { side: sideName(other), number: houseNumber({ region, ruleset, side: other }) })}</label>
              <p class="note">{t('auction.choose.otherSideNote')}</p>
            {/if}
          </div>
          <p class="note">{t(scanned(region) ? 'auction.scans.download' : 'auction.choose.download')}</p>
          <div class="line">
            <button class="btn" onclick={choose}>{t('auction.choose.show')}</button>
            {#if chosen}<button class="link" onclick={() => ((choosing = false), onchoose(null))}>{t('auction.choose.follow')}</button>{/if}
            {#if house}<button class="link" onclick={() => (choosing = false)}>{t('auction.choose.cancel')}</button>{/if}
          </div>
        </div>
      </div>
    {:else if !listing}
      <div class="center">
        <div class="ask">
          {#if scans && prices?.error === t('auction.errors.noHouse')}
            <h2>{t('auction.scans.none')}</h2>
            <p>{t('auction.scans.noneWhy')}</p>
            {#if china && shares}
              <p>{t('auction.scans.noneOn')}</p>
            {:else if china && !card}
              <p>{t('auction.scans.noneOff')}</p>
              <button class="btn" onclick={() => (askShare = true)}>{t('auction.share.title')}</button>
            {/if}
          {:else if prices?.error}
            <h2>{t('auction.wait.noPrices')}</h2>
            <p>{prices.error} {prices.error === t('auction.errors.unreachable') ? t('auction.wait.noEarlier') : ''}</p>
            <p class="note">{t('auction.wait.worksAsBefore')}</p>
            <button class="btn" onclick={() => window.twinmap.ahAgain()}>{t('auction.wait.again')}</button>
          {:else}
            <h2>{t('auction.wait.getting')}</h2>
            <p>{t('auction.wait.of', { house: houseLine(house) })}</p>
          {/if}
        </div>
      </div>
    {:else}
      <nav class="cats" aria-label={t('auction.nav.categories')}>
        <h4>{t('auction.nav.yours')}</h4>
        <button class="cat" class:on={shown === 'mine'} onclick={() => (view = 'mine')}>{t('auction.nav.mine')} <small>{owned.length}</small></button>
        <button class="cat" class:on={shown === 'auctions'} onclick={() => (view = 'auctions')}>{t('auction.auctions.nav')} {#if undercutCount}<span class="badge">{t('auction.auctions.badge', { count: undercutCount })}</span>{:else}<small>{auctionRows.length}</small>{/if}</button>
        <button class="cat" class:on={shown === 'alerts'} onclick={() => (view = 'alerts')}>{t('auction.nav.alerts')} <small>{here.length}</small></button>
        <button class="cat" class:on={shown === 'fav'} onclick={() => (view = 'fav')}>★ {t('auction.kept.favorites')} <small>{ours_.stars.length}</small></button>
        <h4>{t('auction.nav.find')}</h4>
        <button class="cat" class:on={shown === 'deals'} onclick={() => (view = 'deals')}>{t('auction.nav.deals')}</button>
        <button class="cat" class:on={shown === 'crafting'} onclick={() => (view = 'crafting')}>{t('auction.nav.crafting')}</button>
        {#if besides.length}<button class="cat" class:on={shown === 'houses'} onclick={() => (view = 'houses')}>{t('auction.nav.otherHouses')}</button>{/if}
        <h4>{t('auction.kept.saved')}</h4>
        {#each ours_.saved as s (s.name)}
          <div class="kept"><button class="cat" class:on={shown === 'list' && sameSearch(s, searchNow)} onclick={() => restore(s)}>{s.name}</button><button class="x" aria-label={t('auction.kept.unsave', { name: s.name })} title={t('auction.kept.unsave', { name: s.name })} onclick={() => change({ saved: ours_.saved.filter((x) => x !== s) })}><Glyph name="close" size={10} /></button></div>
        {:else}
          <p class="cat off">{t('auction.kept.noneSaved')}</p>
        {/each}
        <h4 class="split">{t('auction.kept.recent')}{#if ours_.recent.length}<button onclick={() => change({ recent: [] })}>{t('auction.kept.clear')}</button>{/if}</h4>
        {#each ours_.recent.slice(0, allRecent ? RECENT_MAX : 6) as r (r.typed)}
          <button class="cat" onclick={() => restore({ ...NO_SEARCH, typed: r.typed })}><span class="n">{r.typed}</span><small>{ago(r.at)}</small></button>
        {:else}
          <p class="cat off">{t('auction.kept.noneRecent')}</p>
        {/each}
        {#if ours_.recent.length > 6}<button class="cat dim" onclick={() => (allRecent = !allRecent)}>{allRecent ? t('auction.kept.fewerRecent') : t('auction.kept.allRecent', { count: ours_.recent.length })}</button>{/if}
        <h4>{t('auction.nav.categories')}</h4>
        <button class="cat" class:on={!category && shown === 'list'} onclick={() => ((category = null), (view = 'list'))}>{t('auction.nav.all')} <small>{items.length}</small></button>
        {@render tree(cats, 0)}
      </nav>
      {#if shown === 'auctions'}{@render auctionsPart()}{/if}
      {#if shown === 'list'}
        <div class="main">
          {#if typed.trim() || category || active}
            <div class="vbar">
              <span class="dim">{t('auction.kept.found', { count: found.length })}</span>
              {#if naming !== null}
                <span class="save"><input class="field" aria-label={t('auction.kept.name')} placeholder={t('auction.kept.name')} bind:value={naming} use:focusIt onkeydown={(e) => (e.key === 'Enter' ? saveNow() : e.key === 'Escape' && (naming = null))} /><button class="btn" disabled={!naming.trim()} onclick={saveNow}>{t('auction.kept.save')}</button><button class="link" onclick={() => (naming = null)}>{t('auction.choose.cancel')}</button></span>
              {:else if savedAs}
                <span class="dim">★ {t('auction.kept.savedAs', { name: savedAs.name })}</span>
              {:else}
                <button class="btn" onclick={() => (naming = typed.trim() || category_(category).split(' · ').at(-1) || '')}>☆ {t('auction.kept.saveThis')}</button>
              {/if}
            </div>
          {/if}
          <table class="list" use:columns={'ah-browse'}>
            <thead><tr>{#each [['name', t('auction.browse.name'), true], ['lowest', t('auction.browse.lowest')], ['typical', t('auction.browse.typical')], ['available', t('auction.browse.available')], ['vendor', t('auction.browse.vendor')], ...(bw ? [['beside', t('auction.beside.blackwater'), true]] : [])] as [by, label, text] (by)}{@render head(by as string, label as string, browseSort, (s) => (browseSort = turn(s, by as string, !!text)))}{/each}<th>{t('auction.browse.hours')}</th>{@render head('star', '★', browseSort, (s) => (browseSort = turn(s, 'star', false)))}</tr></thead>
            <tbody>
              {#each found.slice(0, most) as it (it.id)}
                {@const many = it.kinds.length > 1}
                {@const k = it.kinds[0]!}
                <tr class="item" data-id={it.id} onclick={() => (many ? ((open = new Set(open.has(it.id) ? [...open].filter((x) => x !== it.id) : [...open, it.id]))) : pick(it.id, k.key, 'list'))}>
                  <td><span class="nm">{@render icon(it.id)}<span class="n" style:color={QUALITY_COLORS[it.quality]}>{it.name}</span>{#if many}<span class="more">{open.has(it.id) ? '▾' : '▸'} {t('auction.browse.kinds', { count: it.kinds.length })}</span>{/if}</span></td>
                  <td>{#if many}<span class="dim">{t('auction.browse.from')}&nbsp;</span>{/if}{@render money(it.lowest * times(it))}</td>
                  <td>{#if !many}{@render money(k.typical * times(it))}{/if}</td>
                  <td>{num(it.available)}</td>
                  <td>{@render money(it.vendor * times(it))}</td>
                  {#if bw}<td>{@render besideCell(it.kinds.map((x) => x.key), it.lowest, times(it))}</td>{/if}
                  <td class="sp">{#if sparks.snapshot === listing.snapshot && sparks.of[k.key]}{@render spark(sparks.of[k.key])}{/if}</td>
                  <td class="st">{#if !many}{@render starOf(k.key)}{/if}</td>
                </tr>
                {#if many && open.has(it.id)}
                  {#each it.kinds as x (x.key)}
                    <tr class="item kind" onclick={() => pick(it.id, x.key, 'list')}><td style:color={QUALITY_COLORS[it.quality]}>{x.suffix || t('auction.browse.plainRow')}{levelOf(it)}</td><td>{@render money(x.lowest * times(it))}</td><td>{@render money(x.typical * times(it))}</td><td>{num(x.available)}</td><td></td>{#if bw}<td>{@render besideCell([x.key], x.lowest, times(it))}</td>{/if}<td></td><td class="st">{@render starOf(x.key)}</td></tr>
                  {/each}
                {/if}
              {/each}
            </tbody>
          </table>
          {#if scans && found.length}<p class="note pad">{t('auction.scans.typicalNote')}</p>{/if}
          {#if !found.length}<p class="none">{t(`auction.browse.nothing.${typed.trim() ? 'typed' : 'filters'}${category ? 'In' : ''}`, { typed: typed.trim(), category: category_(category) })}</p>{/if}
          {#if found.length > most}<p class="none"><button class="btn" onclick={() => (most += SHOWN)}>{t('auction.browse.more', { count: num(Math.min(SHOWN, found.length - most)), total: num(found.length) })}</button></p>{/if}
        </div>
      {:else if shown === 'houses' && there}
        <div class="main">
          <div class="tot houses">
            {#if besides.length > 1}<span class="seg" role="group" aria-label={t('auction.nav.otherHouses')}>{#each besides as b, i (b.house.side)}<button aria-pressed={b === there} onclick={() => (besideAt = i)}>{houseLabel(b.house)}</button>{/each}</span>{/if}
            <p class="note">{t('auction.otherHouses.note', { time: asOf })}{there.house.side !== 'N' ? ` ${t('auction.otherHouses.otherSide')}` : ''}</p>
          </div>
          {#if !there.listing}
            <p class="none">{t('auction.wait.getting')}</p>
          {:else}
            <table class="list" use:columns={'ah-houses'}>
              <thead><tr>{#each [['name', t('auction.otherHouses.name'), true], ['here', t('auction.otherHouses.here')], ['there', nameOf(there.house)], ['difference', t('auction.otherHouses.difference'), true], ['each', t('auction.otherHouses.each')], ...(scans ? [] : [['pieces', t('auction.otherHouses.pieces')], ['gain', t('auction.otherHouses.gain')]])] as [by, label, text] (by)}{@render head(by as string, label as string, housesSort, (s) => (housesSorted = turn(s, by as string, !!text)))}{/each}</tr></thead>
              <tbody>
                {#each cheaper.slice(0, most) as c (c.key)}
                  <tr class="item" tabindex="0" data-key={c.key} onclick={() => pick(c.id, c.key, 'houses')} onkeydown={(e) => e.key === 'Enter' && pick(c.id, c.key, 'houses')}>
                    <td><span class="nm">{@render icon(c.id)}<span class="n" style:color={QUALITY_COLORS[c.quality]}>{c.name}</span></span></td>
                    <td>{@render money(c.here)}</td>
                    <td>{@render money(c.there)}</td>
                    <td><span class="up">{pct(c.there / c.here - 1)}</span></td>
                    <td><Why>{@render money(c.each)}{#snippet tip()}<span class="row"><span>{t('auction.beside.soldHere')}</span><span>{@render money(afterCut(c.here))}</span></span><span class="row"><span>{t('auction.beside.boughtThere', { name: nameOf(there.house) })}</span><span>-{@render money(c.there)}</span></span>{/snippet}</Why></td>
                    {#if !scans}
                    <td>{num(c.pieces)}</td>
                    <td><Why>{@render money(c.gain)}{#snippet tip()}{@const [before, after] = around('auction.otherHouses.gainNote', 'price', { name: nameOf(there.house) })}{before}{@render money(afterCut(c.here))}{after}{/snippet}</Why></td>
                    {/if}
                  </tr>
                {/each}
              </tbody>
            </table>
            {#if !cheaper.length}<p class="none">{t('auction.otherHouses.none')}</p>{/if}
            {#if cheaper.length > most}<p class="none"><button class="btn" onclick={() => (most += SHOWN)}>{t('auction.browse.more', { count: num(Math.min(SHOWN, cheaper.length - most)), total: num(cheaper.length) })}</button></p>{/if}
          {/if}
        </div>
      {:else if shown === 'deals'}
        <div class="main">
          <div class="tot houses">
            <span class="seg" role="group" aria-label={t('auction.nav.deals')}>{#each DEAL_KINDS as kind (kind)}<button aria-pressed={dealKind === kind} onclick={() => (dealKind = kind)}>{t(`auction.deals.tab.${kind}`)}</button>{/each}</span>
            <p class="note">{t(`auction.deals.note.${dealKind}`)}{#if !scans}{' '}{t('auction.deals.gainNote', { time: asOf })}{/if}</p>
            {#if dealKind === 'usual' && lows?.snapshot === listing.snapshot && (!lows.of || lows.of.missing.length)}<p class="note bad">{t('auction.deals.noDays')}</p>{/if}
          </div>
          {#if !deals}
            <p class="none">{t('auction.deals.getting')}</p>
          {:else}
            <table class="list" use:columns={'ah-deals'}>
              <thead><tr>{#each [['name', t('auction.browse.name'), true], ['lowest', t('auction.browse.lowest')], ['worth', t(`auction.deals.worth.${dealKind}`)], ['under', t('auction.deals.under')], ...(scans ? [] : [['pieces', t('auction.otherHouses.pieces')], ['gain', t('auction.otherHouses.gain')]])] as [by, label, text] (by)}{@render head(by as string, label as string, dealsSort, (s) => (dealsSorted = turn(s, by as string, !!text)))}{/each}<th>{t('auction.browse.hours')}</th></tr></thead>
              <tbody>
                {#each deals.slice(0, most) as d (d.key)}
                  {@const row = { ...d, kind: dealKind }}
                  <tr class="item" tabindex="0" data-key={d.key} onclick={() => pick(d.id, d.key, 'deals')} onkeydown={(e) => e.key === 'Enter' && pick(d.id, d.key, 'deals')}>
                    <td><span class="nm">{@render icon(d.id)}<span class="n" style:color={QUALITY_COLORS[d.it.quality]}>{d.name}</span></span></td>
                    <td>{@render money(d.lowest)}</td>
                    <td><Why>{@render money(d.worth)}{#snippet tip()}{@render worthTip(row)}{/snippet}</Why></td>
                    <td><Why><span class="up">{pct(-d.under)}</span>{#snippet tip()}<span class="row"><span>{t('auction.deals.lowestNow')}</span><span>{@render money(d.lowest)}</span></span><span class="row"><span>{t(`auction.deals.worth.${dealKind}`)}</span><span>{@render money(d.worth)}</span></span>{/snippet}</Why></td>
                    {#if !scans}
                    <td><Why>{num(d.pieces)}{#snippet tip()}{@render lotsTip(row)}{/snippet}</Why></td>
                    <td><Why>{@render money(d.gain)}{#snippet tip()}{@render lotsTip(row)}{/snippet}</Why></td>
                    {/if}
                    <td class="sp">{#if sparks.snapshot === listing.snapshot && sparks.of[d.key]}{@render spark(sparks.of[d.key])}{/if}</td>
                  </tr>
                {/each}
              </tbody>
            </table>
            {#if !deals.length}<p class="none">{t('auction.deals.none')}</p>{/if}
            {#if deals.length > most}<p class="none"><button class="btn" onclick={() => (most += SHOWN)}>{t('auction.browse.more', { count: num(Math.min(SHOWN, deals.length - most)), total: num(deals.length) })}</button></p>{/if}
          {/if}
        </div>
      {:else if shown === 'crafting'}
        <div class="main">
          <div class="tot houses">
            <span class="seg" role="group" aria-label={t('auction.nav.crafting')}>{#each ['recipes', 'list'] as const as tab (tab)}<button aria-pressed={craftTab === tab} onclick={() => (craftTab = tab)}>{tab === 'recipes' ? t('auction.crafting.recipes') : t('items.shopping.title')}</button>{/each}</span>
            {#if craftTab === 'recipes'}
              {#if crafters.length > 1}<span class="seg" role="group" aria-label={t('auction.crafting.who')}><button aria-pressed={!craftWho || !crafters.includes(craftWho)} onclick={() => (craftWho = null)}>{t('auction.crafting.everyone')}</button>{#each crafters as key (key)}<button aria-pressed={craftWho === key} onclick={() => (craftWho = key)}>{firstName(key)} · {tradesOf(key)}</button>{/each}</span>{/if}
              <p class="note">{t('auction.crafting.note', { count: num(spellsShown.length) })} {t('auction.crafting.prices', { time: asOf })}</p>
            {:else}
              {#if shoppers.length > 1}<span class="seg" role="group" aria-label={t('auction.crafting.who')}>{#each shoppers as key (key)}<button aria-pressed={shopKey === key} onclick={() => (craftWho = key)}>{firstName(key)}</button>{/each}</span>{/if}
              {#if shopKey}
                <div><small>{t('auction.crafting.missingAh')}</small><span><Why>{@render money(shopTotal)}{#snippet tip()}<b>{t('auction.crafting.missingFor', { name: firstName(shopKey) })}</b>{#each shopRows.filter((r) => r.miss) as r (r.item)}<span class="row"><span>{t('auction.crafting.times', { count: r.miss, item: r.name })}{#if r.from === 'vendor'} <span class="dim">{t('auction.crafting.vendor')}</span>{/if}</span><span>{#if r.cost !== null}{@render money(r.cost)}{:else}<span class="off">{t('auction.beside.notOnSale')}</span>{/if}</span></span>{/each}{/snippet}</Why></span></div>
                <p class="note">{t('auction.crafting.listNote', { name: firstName(shopKey) })} {t('auction.crafting.prices', { time: asOf })}</p>
              {/if}
            {/if}
            {#if lows?.snapshot === listing.snapshot && (!lows.of || lows.of.missing.length)}<p class="note bad">{t('auction.deals.noDays')}</p>{/if}
          </div>
          {#if !craftReady}
            <p class="none">{t('auction.crafting.getting')}</p>
          {:else if craftTab === 'recipes'}
            <table class="list" use:columns={'ah-crafting'}>
              <thead><tr>{#each [['name', t('auction.crafting.recipe'), true], ['line', t('auction.crafting.trade'), true], ['cost', t('auction.crafting.materialsCol')], ['sells', t('auction.crafting.sellsFor')], ['profit', t('auction.crafting.profit')], ['margin', t('auction.crafting.margin')], ['onSale', t('auction.crafting.onSale')]] as [by, label, text] (by)}{@render head(by as string, label as string, craftSort, (s) => (craftSort = turn(s, by as string, !!text)))}{/each}</tr></thead>
              <tbody>
                {#each recipeRows as c (c.spell)}
                  <tr class="item" tabindex="0" data-key={c.item} onclick={() => pick(c.item, `${c.item}`, 'crafting')} onkeydown={(e) => e.key === 'Enter' && e.target === e.currentTarget && pick(c.item, `${c.item}`, 'crafting')}>
                    <td><span class="nm">{@render icon(c.item)}<span class="n" style:color={QUALITY_COLORS[c.quality]}>{c.name}</span>{#if c.makes > 1}<span class="more">× {c.makes}</span>{/if}{#if c.cooldown}<Why><span class="tag cd">{t('auction.crafting.cooldown')}</span>{#snippet tip()}{t('auction.crafting.cooldownTip')}{/snippet}</Why>{/if}<button class="mats" aria-expanded={craftOpen.has(c.spell)} onclick={(e) => (e.stopPropagation(), (craftOpen = new Set(craftOpen.has(c.spell) ? [...craftOpen].filter((x) => x !== c.spell) : [...craftOpen, c.spell])))}>{craftOpen.has(c.spell) ? '▾' : '▸'} {t('auction.crafting.materials', { count: c.materials.length })}</button></span></td>
                    <td class="dim">{lines[c.line] ?? ''}</td>
                    <td>{#if c.cost === null}<span class="off">{t('auction.crafting.notAllOnSale')}</span>{:else}<Why>{@render money(c.cost)}{#snippet tip()}{@render costTip(c)}{/snippet}</Why>{/if}</td>
                    <td>{#if c.sells !== null}<Why>{@render money(c.sells)}{#if c.onSale < FEW_ON_SALE}{' '}<span class="few">!</span>{/if}{#snippet tip()}{@render sellsTip(c)}{/snippet}</Why>{:else}<span class="off">{t('auction.beside.notOnSale')}</span>{/if}</td>
                    <td>{#if c.profit !== null}<span class={c.profit >= 0 ? 'up' : 'down'}>{#if c.profit < 0}-{/if}{@render money(Math.abs(c.profit))}</span>{/if}</td>
                    <td>{#if c.margin !== null}<span class={c.margin >= 0 ? 'up' : 'down'}>{pct(c.margin)}</span>{/if}</td>
                    <td>{num(c.onSale)}</td>
                  </tr>
                  {#if craftOpen.has(c.spell)}
                    {#each c.materials as m (m.item)}
                      <tr class="item kind" tabindex="0" data-key={m.item} onclick={() => pick(m.item, `${m.item}`, 'crafting')} onkeydown={(e) => e.key === 'Enter' && pick(m.item, `${m.item}`, 'crafting')}>
                        <td><span class="nm">{@render icon(m.item)}<span class="n" style:color={QUALITY_COLORS[facts[m.item]?.[1] ?? 1]}>{t('auction.crafting.times', { count: m.n, item: nameOfItem(m.item) })}</span></span></td>
                        <td></td>
                        <td>{#if m.each !== null}{@render money(m.n * m.each)}{:else}<span class="off">{t('auction.beside.notOnSale')}</span>{/if}</td>
                        <td class="dim">{#if m.from === 'vendor'}<span class="tag vendor">{t('auction.mine.better.vendor')}</span>{:else if m.each !== null}{@const [b, a] = around('auction.crafting.each', 'price')}{b}{@render money(m.each)}{a}{/if}</td>
                        <td></td><td></td><td></td>
                      </tr>
                    {/each}
                  {/if}
                {/each}
              </tbody>
            </table>
            {#if !recipeRows.length}<p class="none">{t('auction.crafting.noRecipes')}</p>{/if}
          {:else if plan}
            <table class="list" use:columns={'ah-shopping'}>
              <thead><tr>{#each [['name', t('auction.crafting.material'), true], ['need', t('auction.crafting.needed')], ['has', t('auction.crafting.has')], ['miss', t('auction.crafting.missing')], ['each', t('auction.crafting.eachCol')], ['cost', t('auction.crafting.cost')]] as [by, label, text] (by)}{@render head(by as string, label as string, shopSort, (s) => (shopSort = turn(s, by as string, !!text)))}{/each}</tr></thead>
              <tbody>
                {#each shopRows as r (r.item)}
                  <tr class="item" tabindex="0" data-key={r.item} onclick={() => pick(r.item, `${r.item}`, 'crafting')} onkeydown={(e) => e.key === 'Enter' && e.target === e.currentTarget && pick(r.item, `${r.item}`, 'crafting')}>
                    <td><span class="nm">{@render icon(r.item)}<span class="n" style:color={QUALITY_COLORS[r.quality]}>{r.name}</span></span></td>
                    <td>{num(r.need)}</td>
                    <td>{num(r.has)}</td>
                    <td>{#if r.miss}<span class="down">{num(r.miss)}</span>{:else}<span class="up">{t('auction.crafting.ready')}</span>{/if}</td>
                    <td>{#if r.each !== null}{@render money(r.each)}{#if r.from === 'vendor'}{' '}<span class="tag vendor">{t('auction.mine.better.vendor')}</span>{/if}{:else if r.miss}<span class="off">{t('auction.beside.notOnSale')}</span>{/if}</td>
                    <td>{#if r.miss && r.cost !== null}<Why>{@render money(r.cost)}{#if r.lots && r.lots.got < r.miss}{' '}<span class="few">!</span>{/if}{#snippet tip()}{@render shopCostTip(r)}{/snippet}</Why>{/if}</td>
                  </tr>
                {/each}
              </tbody>
            </table>
          {:else}
            <p class="none">{t('items.shopping.empty')}</p>
          {/if}
        </div>
      {/if}
      {#if shown === 'fav'}
        <div class="main">
          <table class="list" use:columns={'ah-fav'}>
            <thead><tr>{#each [['name', t('auction.browse.name'), true], ['lowest', t('auction.browse.lowest')], ['typical', t('auction.browse.typical')], ['day', t('auction.browse.hours')], ['week', t('auction.kept.days7')]] as [by, label, text] (by)}{@render head(by as string, label as string, favSort, (s) => (favSort = turn(s, by as string, !!text)))}{/each}<th>{t('auction.kept.lowest24')}</th><th></th></tr></thead>
            <tbody>
              {#each favRows as r (r.key)}
                <tr class="item" data-key={r.key} onclick={() => pick(r.id, r.key, 'fav')}>
                  <td><span class="nm">{@render icon(r.id)}<span class="n" style:color={QUALITY_COLORS[r.quality]}>{r.name}</span></span></td>
                  <td>{#if r.k}{@render money(r.k.lowest)}{:else}<span class="off">{t('auction.beside.notOnSale')}</span>{/if}</td>
                  <td>{#if r.k}{@render money(r.k.typical)}{/if}</td>
                  <td>{@render trend(r.day, t('auction.mine.hoursTip'), r.day ? clock(Date.parse(r.day.at)) : '')}</td>
                  <td>{@render trend(r.week, t('auction.mine.daysTip'), r.week ? dayName(r.week.at, false) : '')}</td>
                  <td class="sp">{#if r.h}{@render spark(r.h)}{/if}</td>
                  <td class="st">{@render starOf(r.key)}</td>
                </tr>
              {/each}
            </tbody>
          </table>
          {#if !favRows.length}<p class="none">{t('auction.kept.none')}</p>{/if}
          <p class="note pad">{t('auction.kept.note')}</p>
        </div>
      {/if}
    {/if}
    <div class="home" class:on={ready && shown === 'item'}><div class="ahpart" use:section={'item'}><Stops id="item">{@render itemPart()}</Stops>{#if page}{@render source('item')}{/if}</div></div>
    <div class="home" class:on={ready && shown === 'mine'}><div class="ahpart" use:section={'mine'}><Stops id="mine">{@render minePart()}</Stops>{@render source('mine')}</div></div>
    <div class="home" class:on={ready && shown === 'alerts'}><div class="ahpart" use:section={'alerts'}><Stops id="alerts">{@render alertsPart()}</Stops>{@render source('alerts')}</div></div>
  </div>
  {#if !sourceShut}
    <div class="foot">
      <span>{foot[0]}<b>{t(scans ? 'auction.scans.source' : 'auction.foot.source')}</b>{foot[1]}</span>
      <span class="right">{t('auction.foot.approximate')}</span>
      {@render shut()}
    </div>
  {/if}
</main>

<style>
  /* Its narrow form follows the width of its place, not of the window: a panel beside the map is narrow too. */
  main {
    position: absolute;
    inset: 46px 0 0;
    display: grid;
    grid-template-rows: auto auto minmax(0, 1fr) 28px;
    font-variant-numeric: tabular-nums;
    container: auction / inline-size;
  }
  /* Not .bar: that is the thin progress bar of ui.css, 6 px tall, which a wrapped row would spill out of. */
  .tools {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 60px;
    padding: 12px 18px 10px;
  }
  .srch {
    position: relative;
    display: inline-flex;
  }
  .srch .field {
    width: 360px;
    padding-left: 28px;
  }
  .field::-webkit-search-cancel-button {
    display: none;
  }
  .glass {
    position: absolute;
    left: 7px;
    top: 5px;
    display: flex;
    color: var(--text-dim);
    pointer-events: none;
  }
  .seg {
    display: inline-flex;
    border: 1px solid var(--bronze-700);
    border-radius: 14px;
    overflow: hidden;
  }
  .seg button {
    padding: 3px 12px;
    border: 0;
    background: none;
    font: var(--t-label);
    color: var(--text-dim);
    cursor: pointer;
  }
  .seg button[aria-pressed='true'] {
    color: var(--gold);
    background: var(--stone-600);
  }
  .house {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .when {
    color: var(--text-dim);
    font: var(--t-small);
    text-align: right;
  }
  .when b {
    display: block;
    color: var(--text);
    font: 500 15px/19px var(--font);
  }
  .when .bad {
    color: var(--objective);
  }
  .pickhouse {
    height: 30px;
    padding: 4px 12px;
    border: 1px solid var(--bronze-600);
    border-radius: 4px;
    background: linear-gradient(var(--stone-600), var(--stone-800));
    color: var(--gold);
    font: var(--t-label);
    cursor: pointer;
  }
  .itshouse {
    color: var(--gold);
    font: var(--t-label);
  }
  .pickhouse::after {
    content: ' ▾';
    color: var(--bronze-400);
  }
  .above {
    grid-row: 2;
  }
  .share {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
    gap: 8px 24px;
    margin: 0 18px 12px;
    padding: 12px 16px;
    border: 1px solid var(--bronze-600);
    border-radius: 4px;
    background: var(--stone-800);
  }
  .share h2 {
    margin: 0 0 6px;
    font: var(--t-title, inherit);
    color: var(--gold);
  }
  .share p {
    margin: 0 0 6px;
    max-width: 82ch;
  }
  .share .line {
    display: flex;
    gap: 8px;
  }
  .share .link {
    text-decoration: underline;
  }
  .scanned {
    margin: 0 0 6px;
  }
  @container auction (max-width: 760px) {
    .share {
      grid-template-columns: minmax(0, 1fr);
      max-height: 45vh;
      overflow: auto;
    }
  }
  .filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 22px;
    padding: 0 18px 10px;
    color: var(--text-dim);
  }
  .filters label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .field.num {
    width: 56px;
  }
  .field.price {
    width: 96px;
  }
  .field.sel {
    width: auto;
    padding: 0 4px;
  }
  .wowhead {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 6px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--link);
    font: var(--t-body);
    text-decoration: underline;
    text-underline-offset: 2px;
    cursor: pointer;
  }
  .wowhead:hover {
    color: var(--link-over);
  }
  .link {
    padding: 0;
    border: 0;
    background: none;
    color: var(--gold);
    font: var(--t-body);
    cursor: pointer;
  }
  .body {
    display: grid;
    grid-template-columns: 230px minmax(0, 1fr);
    min-height: 0;
    border-top: 1px solid var(--bronze-700);
  }
  .center {
    grid-column: 1 / -1;
    display: grid;
    place-items: center;
    padding: 24px;
  }
  .ask {
    max-width: 560px;
  }
  .ask h2 {
    margin: 0 0 8px;
    font: var(--t-name);
    color: var(--gold);
  }
  .ask b {
    color: var(--gold);
    font-weight: 400;
  }
  .choices {
    display: grid;
    gap: 6px;
    margin: 14px 0;
  }
  .choices label,
  .line {
    display: flex;
    gap: 10px;
    align-items: center;
  }
  .line {
    gap: 18px;
  }
  .cats {
    overflow: auto;
    padding: 0 0 8px;
    background: var(--stone-950-66);
    border-right: 1px solid var(--bronze-900);
  }
  /* The heads of the columns on one line with the head of the list beside them: same height, same ground. */
  .cats h4,
  .back {
    text-transform: uppercase;
    position: sticky;
    top: 0;
    z-index: 1;
    box-sizing: border-box;
    height: 31px;
    margin: 0;
    padding: 8px 16px 6px;
    font: 600 12px/16px var(--font);
    letter-spacing: 0.06em;
    color: var(--bronze-400);
    background: var(--stone-800);
    border-bottom: 1px solid var(--bronze-700);
  }
  .cat {
    display: flex;
    justify-content: space-between;
    width: 100%;
    padding: 3px 16px;
    border: 0;
    background: none;
    color: var(--text);
    font: var(--t-body);
    text-align: left;
    cursor: pointer;
  }
  .cat:hover {
    background: var(--glint-08);
  }
  .cat small {
    color: var(--text-off);
  }
  .cat.on {
    color: var(--plate-ink);
    background: linear-gradient(var(--plate-top), var(--plate-mid));
  }
  .cat.on small {
    color: var(--plate-ink);
  }
  .main {
    overflow: auto;
    min-height: 0;
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  th {
    position: sticky;
    top: 0;
    z-index: 1;
    text-align: right;
    font: 600 12px/16px var(--font);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--bronze-400);
    padding: 8px 10px 6px;
    background: var(--stone-800);
    border-bottom: 1px solid var(--bronze-700);
  }
  /* The heading is a button that sorts: it reads as the heading, the arrow says which way. */
  .sort {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    letter-spacing: inherit;
    text-transform: inherit;
    color: inherit;
    cursor: pointer;
  }
  .sort:hover,
  .sort.on {
    color: var(--gold);
  }
  .sort svg {
    width: 9px;
    height: 9px;
    fill: currentColor;
  }
  th:first-child,
  td:first-child {
    text-align: left;
  }
  td {
    text-align: right;
    padding: 3px 10px;
    border-bottom: 1px solid var(--glint-0a);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  tr.item {
    cursor: pointer;
  }
  tr.item:hover td {
    background: var(--glint-08);
  }
  tr.kind td {
    background: var(--shade-44);
    font-size: 14.5px;
  }
  tr.kind td:first-child {
    padding-left: 54px;
  }
  .nm {
    display: flex;
    align-items: center;
    gap: 9px;
  }
  .n {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ico {
    flex: none;
    width: 26px;
    height: 26px;
    border: 1px solid var(--ink);
    box-shadow: 0 0 0 1px var(--bronze-700);
    background: var(--ink);
  }
  .ico img {
    width: 100%;
    height: 100%;
    display: block;
  }
  .ico.big {
    width: 52px;
    height: 52px;
  }
  .spark {
    width: 90px;
    height: 20px;
    vertical-align: middle;
  }
  td.sp {
    padding-top: 0;
    padding-bottom: 0;
  }
  /* Saved searches, recent ones, favorites (M26-F8). */
  .vbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
    padding: 8px 18px;
    border-bottom: 1px solid var(--bronze-900);
  }
  .save {
    display: inline-flex;
    gap: 8px;
    align-items: center;
  }
  .save .field {
    width: 180px;
  }
  .star {
    padding: 0 2px;
    border: 0;
    background: none;
    font-size: 17px;
    line-height: 1;
    color: var(--text-off);
    cursor: pointer;
  }
  .star:hover {
    color: var(--text);
  }
  .star.on {
    color: var(--quest);
  }
  td.st {
    width: 30px;
    padding-top: 0;
    padding-bottom: 0;
  }
  .head .title {
    min-width: 0;
  }
  .head .star {
    margin-left: auto;
    font-size: 24px;
  }
  .kept {
    display: flex;
  }
  .kept .cat {
    min-width: 0;
  }
  .kept .x {
    visibility: hidden;
    display: inline-flex;
    align-items: center;
    padding: 0 10px;
    border: 0;
    background: none;
    color: var(--text-off);
    cursor: pointer;
  }
  .kept:hover .x,
  .kept .x:focus-visible {
    visibility: visible;
  }
  .kept .x:hover {
    color: var(--text);
  }
  .cat .n {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  p.cat {
    margin: 0;
    cursor: default;
  }
  p.cat:hover {
    background: none;
  }
  .cat.off {
    color: var(--text-off);
  }
  .cat.dim {
    color: var(--text-dim);
  }
  .cats h4.split {
    display: flex;
    justify-content: space-between;
  }
  .cats h4 button {
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-off);
    font: var(--t-small);
    text-transform: none;
    letter-spacing: 0;
    cursor: pointer;
  }
  .cats h4 button:hover {
    color: var(--text);
  }
  .more {
    color: var(--text-dim);
    font-size: 13.5px;
  }
  .dim {
    color: var(--text-dim);
  }
  .off {
    color: var(--text-off);
  }
  .none {
    padding: 10px 18px;
    color: var(--text-dim);
  }
  .note {
    color: var(--text-dim);
    font: var(--t-small);
  }
  .itempage {
    display: grid;
    grid-template-columns: 250px minmax(0, 1fr) 280px;
    min-height: 0;
  }
  .itempage > div {
    overflow: auto;
    min-height: 0;
    padding: 12px 16px;
  }
  .itempage .kinds {
    padding: 0 0 8px;
    border-right: 1px solid var(--bronze-900);
  }
  button.kind {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    padding: 3px 14px;
    border: 0;
    background: none;
    color: var(--text-dim);
    font: var(--t-body);
    text-align: left;
    cursor: pointer;
  }
  .back {
    display: block;
    text-transform: uppercase;
    width: 100%;
    border-width: 0 0 1px;
    text-align: left;
    cursor: pointer;
  }
  .back:hover {
    color: var(--text);
  }
  button.kind.on {
    background: linear-gradient(var(--plate-top), var(--plate-mid));
  }
  button.kind.on span {
    color: var(--plate-ink) !important;
  }
  .side {
    border-left: 1px solid var(--bronze-900);
  }
  .head {
    display: flex;
    gap: 14px;
    align-items: center;
    margin-bottom: 10px;
  }
  .head h2 {
    margin: 0;
    font: var(--t-name);
  }
  .facts {
    display: grid;
    grid-template-columns: repeat(4, auto);
    gap: 4px 28px;
    justify-content: start;
    margin: 8px 0 14px;
  }
  .facts small {
    display: block;
    text-transform: uppercase;
    font: 600 11.5px/14px var(--font);
    letter-spacing: 0.07em;
    color: var(--bronze-400);
  }
  .facts span {
    font: 500 20px/24px var(--font);
  }
  h5 {
    margin: 16px 0 6px;
    font: 600 12px/16px var(--font);
    letter-spacing: 0.08em;
    color: var(--bronze-400);
    text-transform: uppercase;
  }
  .body {
    grid-row: 3;
  }
  .tot {
    display: flex;
    align-items: flex-end;
    gap: 28px;
    padding: 10px 18px;
    border-bottom: 1px solid var(--bronze-900);
  }
  .tot small {
    display: block;
    text-transform: uppercase;
    font: 600 11.5px/14px var(--font);
    letter-spacing: 0.07em;
    color: var(--bronze-400);
  }
  .tot span {
    font: 500 20px/24px var(--font);
  }
  /* The box of a sum in the totals (M26-F5) keeps its own size. */
  .tot .row,
  .tot .row span,
  .tot .few {
    font: inherit;
  }
  .tot .seg {
    margin-left: auto;
  }
  .tot .seg button {
    font: var(--t-label);
  }
  .tot.houses {
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 20px;
  }
  .tot.houses .seg {
    margin-left: 0;
  }
  .note.bad {
    color: var(--objective);
  }
  /* The houses beside (M26-F3): green where it costs less than here, red where more. */
  .up {
    color: var(--rise);
  }
  .down {
    color: var(--fall);
  }
  .hs {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 10px;
    margin: 0 0 14px;
  }
  .hcard {
    display: grid;
    gap: 2px;
    align-content: start;
    padding: 8px 12px;
    border: 1px solid var(--bronze-900);
    border-radius: 4px;
    background: var(--stone-950-66);
    font: var(--t-small);
  }
  .hcard small {
    text-transform: uppercase;
    font: 600 11.5px/14px var(--font);
    letter-spacing: 0.07em;
    color: var(--bronze-400);
  }
  .hcard .v {
    font: 500 18px/22px var(--font);
  }
  tr.who td {
    background: var(--stone-700);
    font: var(--t-label);
    text-align: left;
  }
  .tag {
    text-transform: uppercase;
    font: 600 11px/15px var(--font);
    letter-spacing: 0.06em;
    padding: 0 6px;
    border-radius: 3px;
  }
  .tag.ah {
    background: var(--tag-ah-bg);
    color: var(--rise);
  }
  .tag.bad {
    background: var(--tag-bad-bg);
    color: var(--fall);
  }
  .buy {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    margin: 6px 0;
  }
  .buy .field {
    width: 74px;
  }
  .buy .res {
    font: 500 16px/21px var(--font);
  }
  tr.taken td {
    background: var(--service-1f);
  }
  tr.taken td:first-child {
    box-shadow: inset 3px 0 var(--service);
  }
  /* My auctions (M26-F9): an undercut row tinted gold, the red mark on the list. */
  tr.under td {
    background: var(--quest-0d);
  }
  .badge {
    margin-left: auto;
    padding: 0 6px;
    border-radius: 8px;
    background: var(--badge-bg);
    color: var(--badge-text);
    font: 600 11.5px/16px var(--font);
  }
  .tag.vendor {
    background: var(--tag-vendor-bg);
    color: var(--tag-vendor);
  }
  .tag.disenchant {
    background: var(--tag-disenchant-bg);
    color: var(--tag-disenchant);
  }
  /* Selling (M26-F6): far above what it usually costs. */
  .high {
    display: block;
    color: var(--warn);
  }
  /* Crafting (M26-F5): a recipe with a cooldown, few on sale, the button that opens the materials. */
  .tag.cd {
    background: var(--tag-cd-bg);
    color: var(--tag-cd);
  }
  .few {
    color: var(--warn);
  }
  .mats {
    border: 0;
    padding: 0;
    background: none;
    font: inherit;
    font-size: 13.5px;
    color: var(--text-dim);
    white-space: nowrap;
    cursor: pointer;
  }
  .mats:hover {
    color: var(--gold);
  }
  .facts.two {
    grid-template-columns: auto auto;
  }
  .facts span.small {
    font-size: 16px;
  }
  .side h5.first {
    margin-top: 4px;
  }
  .note.pad {
    padding: 0 18px;
  }
  .alert {
    display: grid;
    gap: 8px;
    padding: 4px 0 2px;
  }
  .alert .field.price {
    width: 110px;
  }
  /* In a longer language the words and the fields of a line go on to the next one, whole, rather than squeezed. */
  .alert .line {
    flex-wrap: wrap;
    row-gap: 6px;
  }
  .opt {
    display: flex;
    gap: 8px;
    align-items: center;
    cursor: pointer;
  }
  .met {
    color: var(--done);
  }
  .btn.small {
    height: 22px;
    padding: 0 8px;
  }
  .foot {
    grid-row: 4;
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 0 18px;
    color: var(--text-dim);
    font: var(--t-small);
    border-top: 1px solid var(--bronze-900);
    overflow: hidden;
    white-space: nowrap;
  }
  .foot b {
    font-weight: 400;
  }
  .foot .right {
    margin-left: auto;
  }
  /* The page of an item, My items and Alerts at home in the search: in place of the list, in its cell. */
  .home {
    display: none;
    grid-template-rows: minmax(0, 1fr);
    min-height: 0;
  }
  .home.on {
    display: grid;
  }
  .ahpart {
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    min-height: 0;
  }
  /* In a panel of their own (M20-F9): all of it, a narrow form of their own, the line of Blizzard's terms at the foot. */
  :global(.dv-host > .ahpart) {
    position: absolute;
    inset: 0;
    grid-template-rows: minmax(0, 1fr) auto;
    container: ahpart / inline-size;
    font-variant-numeric: tabular-nums;
    background:
      var(--grain),
      linear-gradient(var(--stone-800), var(--stone-900));
  }
  .ahpart .block-empty {
    display: block;
  }
  .lone {
    overflow: auto;
    padding: 12px 16px;
  }
  .src {
    margin: 0;
    padding: 6px 18px;
    color: var(--text-dim);
    font: var(--t-small);
    border-top: 1px solid var(--bronze-900);
  }
  .src b {
    font-weight: 400;
  }
  /* The live demo: the line of Blizzard's terms whole at any width; with Castor what to do and nothing else. */
  main.demo {
    grid-template-rows: auto auto minmax(0, 1fr) auto;
  }
  .demo .foot {
    min-height: 28px;
    padding-block: 4px;
  }
  .nobody > .tools,
  .nobody .filters,
  .nobody > .foot {
    display: none;
  }
  .tell {
    grid-column: 1 / -1;
    max-width: 460px;
    margin: 48px auto 0;
    padding: 0 20px;
    color: var(--text-dim);
    font: var(--t-body);
    text-align: center;
  }
  .nobody .tell {
    margin-top: 110px;
  }
  .tell h2 {
    margin: 0 0 8px;
    font: 400 20px/24px var(--display);
    color: var(--gold);
  }
  .tell p {
    margin: 0;
  }
  .tell .btn {
    height: 34px;
    margin-top: 16px;
    padding: 4px 16px;
    font-size: 16px;
  }
  main.shut {
    grid-template-rows: auto auto minmax(0, 1fr) 0;
  }
  .hide {
    flex: none;
    display: inline-flex;
    vertical-align: middle;
    margin-left: 8px;
    padding: 2px;
    border: 0;
    background: none;
    color: var(--text-off);
    cursor: pointer;
  }
  .hide:hover {
    color: var(--text);
  }
  @container ahpart (max-width: 900px) {
    .itempage {
      grid-template-columns: minmax(0, 1fr);
      overflow: auto;
    }
    .itempage > div {
      overflow: visible;
      min-height: auto;
    }
  }
  /* A narrow place: the tools wrap, the categories go over the list, the page of an item is one column. */
  @container auction (max-width: 900px) {
    .tools {
      flex-wrap: wrap;
    }
    .srch,
    .srch .field {
      width: 100%;
    }
    .house {
      margin-left: 0;
    }
    .body {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr);
    }
    .cats {
      max-height: 30vh;
      border-right: 0;
      border-bottom: 1px solid var(--bronze-900);
    }
    .itempage {
      grid-template-columns: minmax(0, 1fr);
      overflow: auto;
    }
    /* Each part as tall as what it holds, one under the other: the chart no longer runs under the alert. */
    .itempage > div {
      overflow: visible;
      min-height: auto;
    }
    .foot {
      white-space: normal;
      font-size: 11px;
      line-height: 13px;
    }
  }
</style>
