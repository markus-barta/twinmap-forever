<script lang="ts">
  // The popup of the item under the pointer (M10-F15, mockup design/vendors/mockup/popups.html): the
  // lines of the game's own tooltip where the addon sent them, what the game's files say otherwise,
  // and under a line what the app adds: who holds it, who sells it and where (the nearest first), who drops it.
  import { keyOfLink, lowestOf, type Listing } from '../../shared/ah'
  import { firstName, type Known } from '../../shared/characters'
  import { coins, ITEMS_FILE, QUALITY_COLORS, typeOf, type ItemFacts } from '../../shared/items'
  import type { Position } from '../../shared/game'
  import type { GameMap } from '../../shared/maps'
  import { whereIs } from '../../shared/now'
  import type { Sheets } from '../../shared/sheet'
  import { around, t } from '../../shared/i18n'
  import { holdersOf, piecesOf, sellersOf, shownLines, tipKey, type ItemSources } from '../../shared/tips'
  import { hover, kept } from './item-tip.svelte'
  import { TILES } from './web'

  // listing: the prices of the auction house on show (M18-F8): under the vendor's price, what one of its kind costs there.
  let { sheets, known, side, pos, listing = null }: { sheets: Sheets; known: Known[]; side?: string; pos?: Position; listing?: Listing | null } = $props()

  // What the game says of every item, and the names of the zones: read once, when an item is first shown.
  let facts = $state.raw<ItemFacts>({})
  let zones = $state.raw<Map<number, GameMap>>(new Map())
  let maps = $state.raw<GameMap[]>([])
  let read = false
  const MAPS_FILE = 'maps.json' // as main/tiles.ts serves it
  $effect(() => {
    if (!hover.now || read) return
    read = true
    void fetch(`${TILES}/${ITEMS_FILE}`).then((r) => (r.ok ? r.json() : {})).then((f: ItemFacts) => (facts = f)).catch(() => {})
    void fetch(`${TILES}/${MAPS_FILE}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((list: GameMap[]) => ((maps = list), (zones = new Map(list.filter((m) => m.level === 'zone' && m.area).map((m) => [m.area, m])))))
      .catch(() => {})
  })
  // Who sells and drops each item, asked once.
  const asked = new Map<number, ItemSources>()
  let sources = $state.raw<ItemSources | null>(null)
  $effect(() => {
    const item = hover.now?.item
    sources = item ? (asked.get(item) ?? null) : null
    if (!item || asked.has(item)) return
    void window.twinmap.itemSources(item).then((s) => {
      asked.set(item, s)
      if (hover.now?.item === item) sources = s
    })
  })

  const shown = $derived(hover.now)
  const fact = $derived(shown ? facts[shown.item] : undefined)
  const lines = $derived(shown ? kept.tips[tipKey(shown.item, shown.key)] : undefined)
  const holders = $derived(shown ? holdersOf(sheets, shown.item) : [])
  // The vendors of the character's side, the nearest first where it is on a map; the others after, as QuestieDB lists them.
  const here = $derived(whereIs(maps, pos))
  const sellers = $derived(sellersOf(sources?.sold ?? [], side, zones, here))
  const sold = $derived(sellers.slice(0, 2))
  const where = (area: number): string => zones.get(area)?.name ?? ''
  const colorOf = (key: string): string | undefined => known.find((k) => k.key === key)?.color
  const held = (h: { bags: number; bank: number; worn: number }): string =>
    [h.worn && t('items.popup.wears'), h.bags && t('items.popup.inBags', { count: h.bags }), h.bank && t('items.popup.inBank', { count: h.bank })].filter(Boolean).join(', ')

  // Beside what is pointed at, on the side with room, inside the window.
  let width = $state(0), height = $state(0)
  const place = $derived.by(() => {
    if (!shown) return { left: 0, top: 0 }
    const b = shown.box, gap = 10
    const left = b.right + gap + width <= innerWidth ? b.right + gap : Math.max(4, b.left - gap - width)
    const top = Math.max(4, Math.min(b.top, innerHeight - height - 4))
    return { left, top }
  })
</script>

<!-- A line of the game in its colours: some carry colours inside ("Made by"). -->
{#snippet text(line: string, color: string)}
  {#each piecesOf(line, color) as p, i (i)}<span style:color={p.color ? `#${p.color}` : undefined}>{p.text}</span>{/each}
{/snippet}

{#snippet money(copper: number)}
  {#each coins(copper) as [n, coin] (coin)}{n}<i class="coin {coin}"></i>{/each}
{/snippet}

{#if shown && (lines || fact)}
  <div class="tip" role="tooltip" style:left="{place.left}px" style:top="{place.top}px" bind:offsetWidth={width} bind:offsetHeight={height}>
    {#if lines}
      {#each shownLines(lines, shown.wear) as l, i (i)}
        <div class="tl" class:name={i === 0}>
          <span>{@render text(l[0], l[1])}</span>
          {#if l.length === 4}<span>{@render text(l[2], l[3])}</span>{/if}
        </div>
      {/each}
    {:else if fact}
      <div class="tl name"><span style:color={QUALITY_COLORS[fact[1]] ?? undefined}>{fact[0]}</span></div>
      <div class="tl"><span>{typeOf(fact[3], fact[4])}</span></div>
    {/if}
    {#if fact && fact[2] > 0}
      {@const sell = around('items.popup.sellPrice', 'price')}
      <div class="tl"><span>{sell[0]}{@render money(fact[2] * (shown.n ?? 1))}{sell[1]}</span></div>
    {/if}
    {#if listing}
      {@const ah = lowestOf(listing, keyOfLink(shown.item, shown.key))}
      {@const n = shown.n ?? 1}
      {@const house = around('items.popup.auction', 'price')}
      {@const each = around('items.popup.each', 'price')}
      <div class="tl ah"><span>{#if ah}{house[0]}{@render money(ah * n)}{#if n > 1}&nbsp;{each[0]}{@render money(ah)}{each[1]}{/if}{house[1]}{:else}{t('items.popup.notOnSale')}{/if}</span></div>
    {/if}
    {#if holders.length || sold.length || sources?.drops.length || sources?.found.length}
      <div class="ours">
        {#each holders as h (h.key)}
          <div><span class="who" style:color={colorOf(h.key)}>{firstName(h.key)}</span> {held(h)}</div>
        {/each}
        {#if !holders.length && fact}<div>{t('items.popup.noneHeld')}</div>{/if}
        {#each sold as s (s.npc)}
          {@const by = where(s.area) ? around('items.popup.soldByIn', 'npc', { zone: where(s.area) }) : around('items.popup.soldBy', 'npc')}
          <div>{by[0]}<span class="npc">{s.name}</span>{by[1]}{#if fact && fact[5] > 0}{' · '}{#if fact[6] > 1}{@const pack = around('items.popup.perPack', 'price', { count: fact[6] })}{pack[0]}{@render money(fact[5])}{pack[1]}{:else}{@render money(fact[5])}{/if}{/if}</div>
        {/each}
        {#if sellers.length > sold.length}<div class="more">{t('items.popup.moreVendors', { count: sellers.length - sold.length })}</div>{/if}
        {#each (sources?.drops ?? []).slice(0, 2) as d, i (i)}
          <div>{where(d.area) ? t('items.popup.dropsFromIn', { npc: d.name, zone: where(d.area) }) : t('items.popup.dropsFrom', { npc: d.name })}</div>
        {/each}
        {#if (sources?.drops.length ?? 0) > 2}<div class="more">{t('items.popup.moreDrops', { count: (sources?.drops.length ?? 0) - 2 })}</div>{/if}
        {#if !sold.length && !sources?.drops.length}
          {#each (sources?.found ?? []).slice(0, 2) as f, i (i)}<div>{where(f.area) ? t('items.popup.foundInIn', { object: f.name, zone: where(f.area) }) : t('items.popup.foundIn', { object: f.name })}</div>{/each}
        {/if}
      </div>
    {/if}
  </div>
{/if}

<style>
  .tip {
    position: fixed;
    z-index: 5000;
    width: max-content;
    max-width: 320px;
    padding: 9px 11px 10px;
    border: 1px solid var(--game-tooltip-edge);
    border-radius: 4px;
    background: var(--game-tooltip);
    box-shadow: 0 0 0 1px var(--ink), 0 6px 18px var(--shade-aa);
    font: 400 14px/18px var(--font);
    color: var(--white);
    pointer-events: none;
  }
  .tl {
    display: flex;
    justify-content: space-between;
    gap: 18px;
    margin: 0;
    padding: 0;
    white-space: normal;
  }
  .tl.name {
    font: 500 16px/20px var(--font);
  }
  .ours {
    margin-top: 8px;
    padding-top: 7px;
    border-top: 1px solid var(--game-tooltip-rule);
    font: 400 13.5px/18px var(--font);
    color: var(--game-tooltip-text);
  }
  .ours .npc {
    color: var(--service);
  }
  .ours .more {
    color: var(--text-dim);
  }
  .tip .coin {
    margin-right: 3px;
  }
  /* What the auction house asks, under what a vendor gives: the game's own line is the one above. */
  .tl.ah {
    color: var(--text-dim);
  }
</style>
