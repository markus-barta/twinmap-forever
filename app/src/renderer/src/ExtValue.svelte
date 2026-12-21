<script lang="ts" module>
  // A value another addon sent (TwinmapAPI.v1, LibDataBroker), as a panel of it and the panel Feeds write it. What the game
  // says of its items and the maps of its zones, made beside the map, is read once for all of them, and asked again every few
  // seconds while one is missing (the map still being made).
  import { coins, ITEMS_FILE, QUALITY_TEXT, type ItemFacts } from '../../shared/items'
  import type { GameMap } from '../../shared/maps'
  import { askSpellFacts, spellFacts } from './spell-facts.svelte'
  import { TILES } from './web'
  let items = $state.raw<ItemFacts>({}), maps = $state.raw<GameMap[]>([])
  let asking = false
  /** Called once the map is ready: what the values name is read. */
  export function askNames(): void {
    askSpellFacts()
    if (asking) return
    asking = true
    const get = <T,>(file: string): Promise<T | null> => fetch(`${TILES}/${file}`).then((r) => (r.status === 200 ? (r.json() as Promise<T>) : null)).catch(() => null)
    void Promise.all([get<ItemFacts>(ITEMS_FILE), get<GameMap[]>('maps.json')]).then(([facts, zones]) => {
      if (facts) items = facts
      if (zones) maps = zones
      if (!facts || !zones) setTimeout(() => ((asking = false), askNames()), 5000)
    })
  }
  export const mapsNow = (): GameMap[] => maps

  // Under an hour the seconds run; over it they would only flicker in the corner of the eye.
  export function run(s: number): string {
    const all = Math.max(0, Math.floor(s)), hours = Math.floor(all / 3600), minutes = Math.floor(all / 60) % 60
    if (!hours) return `${minutes}:${String(all % 60).padStart(2, '0')}`
    return minutes ? t('app.journey.hours', { hours, minutes }) : t('app.ext.hours', { hours })
  }

  // A recipe has the picture of what it makes, as in the Professions panel.
  export const itemOf = (v: Value | undefined): number => (typeof v !== 'object' ? 0 : 'item' in v ? v.item : 'spell' in v ? (spellFacts.facts?.makes[v.spell] ?? 0) : 0)
  export function iconOf(v: Value | undefined): string {
    const item = itemOf(v), file = typeof v === 'object' && 'spell' in v ? spellFacts.facts?.spells[v.spell]?.[2] : 0
    return item ? `${TILES}/items/${item}.png` : file ? `${TILES}/pictures/${file}.png` : ''
  }
  /** The name of a thing of the game, or of a place; of a text with pictures, its words. */
  export function named(v: Value): string {
    if (typeof v !== 'object') return String(v)
    if ('item' in v) return items[v.item]?.[0] ?? v.text ?? t('items.unknownItem', { id: v.item })
    if (v.text) return v.text
    if ('said' in v) return v.said.filter((x) => typeof x === 'string').join(' ')
    if ('spell' in v) return spellFacts.facts?.spells[v.spell]?.[0] ?? t('items.unknownSpell', { id: v.spell })
    if ('class' in v) return className(v.class)
    if ('place' in v) return maps.find((m) => m.id === v.place.map)?.name ?? t('app.map.unknownZone')
    if ('quest' in v) return t('app.ext.quest', { id: v.quest })
    if ('npc' in v) return t('app.ext.npc', { id: v.npc })
    return 'object' in v ? t('app.ext.object', { id: v.object }) : ''
  }
  // The coins of the game, by the file of their picture, are drawn as the app draws money.
  const COINS: Record<number, string> = { 237618: 'g', 237620: 's', 237617: 'c' }
</script>

<script lang="ts">
  import { className, CLASS_COLORS } from '../../shared/characters'
  import type { ExtPlace, Value } from '../../shared/ext'
  import type { Point } from '../../shared/geo'
  import { num, t } from '../../shared/i18n'
  import type { Continent } from '../../shared/maps'
  import { whereIs } from '../../shared/now'
  import ExtValue from './ExtValue.svelte'
  import Glyph from './Glyph.svelte'

  // at: the time it is, in milliseconds of the computer's clock. onplace: a place pressed; without, a place is not a button.
  let { v, at, onplace }: { v: Value; at: number; onplace?: (spot: { continent: Continent; at: Point }, title: string) => void } = $props()
  const spotOf = (p: ExtPlace): { continent: Continent; at: Point } | null => whereIs(maps, p)
</script>

{#snippet money(copper: number)}
  {@const all = coins(Math.abs(Math.round(copper)))}
  {#if copper < 0 && all.length}-{/if}{#each all as [n, coin] (coin)}{num(n)}<i class="coin {coin}"></i>{:else}0<i class="coin c"></i>{/each}
{/snippet}

{#if typeof v === 'string'}{v}
{:else if typeof v === 'number'}{num(v)}
{:else if 'money' in v}{@render money(v.money)}
{:else if 'percent' in v}{num(v.percent / 100, { style: 'percent', maximumFractionDigits: 1 })}
{:else if 'seconds' in v}{run(Math.round(v.seconds))}
{:else if 'ends' in v}{run(Math.ceil(v.ends - at / 1000))}
{:else if 'since' in v}{run(at / 1000 - v.since)}
{:else if 'rate' in v}<ExtValue v={v.rate} {at} {onplace} /> <span class="of">{t(`app.ext.per.${v.per}`)}</span>
{:else if 'item' in v}<span style:color={QUALITY_TEXT[items[v.item]?.[1] ?? 1]}>{named(v)}</span>
{:else if 'class' in v}<span style:color={CLASS_COLORS[v.class]}>{named(v)}</span>
{:else if 'said' in v}
  {#each v.said as part, i (i)}{#if typeof part === 'string'}{i ? ' ' : ''}{part}{:else if COINS[part]}<i class="coin {COINS[part]}"></i>{:else}{i ? ' ' : ''}<img class="pic" src="{TILES}/pictures/{part}.png" alt="" onerror={(e) => e.currentTarget.remove()} />{/if}{/each}
{:else if 'place' in v}
  {@const spot = spotOf(v.place)}
  <svelte:element this={spot && onplace ? 'button' : 'span'} role={spot && onplace ? 'button' : undefined} class="spot" onclick={spot && onplace ? () => onplace(spot, named(v)) : undefined}><Glyph name="pin" size={13} /> {named(v)} <span class="of">{Math.round(v.place.x)}, {Math.round(v.place.y)}</span></svelte:element>
{:else}{named(v)}{/if}

<style>
  .of {
    color: var(--text-dim);
  }
  .coin:last-child {
    margin-right: 0;
  }
  .pic {
    width: 1.1em;
    height: 1.1em;
    vertical-align: -0.2em;
    border-radius: 2px;
  }
  .spot {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: inherit;
  }
  .spot > :global(svg) {
    vertical-align: -2px;
  }
  button.spot {
    cursor: pointer;
  }
  button.spot:hover {
    text-decoration: underline;
  }
</style>
