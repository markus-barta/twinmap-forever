<script lang="ts">
  // The companions of the group (M38-F3), out of the map: two lines each in a party; in a raid one each, by its groups, in
  // columns where there is room. A click takes the map to them. Nothing of health or mana: the game hides them from addons.
  import { distance, t } from '../../shared/i18n'
  import { coloursFor, listed, type Companion } from '../../shared/group'
  import type { Point } from '../../shared/geo'
  import { yardsInside, type Yards } from '../../shared/inside'
  import type { Continent, GameMap } from '../../shared/maps'
  import type { Position } from '../../shared/game'
  import { wayOf, whereIs } from '../../shared/now'
  import { companionPin } from './marks'
  import Glyph from './Glyph.svelte'
  import { TILES } from './web'

  /** A place for the map to go to (Map.svelte, goTo). */
  type Go = { continent: Continent; at: Point; title: string; dungeon?: { id: number; at: Yards } }
  let { group, pos, live, ready, onpick }: { group: Companion[]; pos?: Position; live: boolean; ready: boolean; onpick: (to: Go) => void } = $props()

  let maps = $state.raw<GameMap[]>([])
  $effect(() => {
    if (!ready || maps.length) return
    void fetch(`${TILES}/maps.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => (maps = list))
      .catch(() => {})
  })
  let colours = new Map<string, string>()
  const coloured = $derived((colours = coloursFor(group, colours)))
  const groups = $derived(listed(group))
  const raid = $derived(group.some((c) => c.sub))

  const me = $derived(pos?.inst ? null : whereIs(maps, pos))
  const inside = $derived(pos?.inst && yardsInside(pos.inst))
  // Where a companion is, how far and which way from the character: on the same continent, or in the same dungeon.
  function placeOf(c: Companion): { zone: string; way?: { yards: number; turn: number }; go?: Go } {
    if (c.inst !== undefined) {
      const same = pos?.inst?.id === c.inst, at = yardsInside({ id: c.inst, x: c.wx, y: c.wy }), zone = (same && pos?.inst?.name) || ''
      const way = same && inside && at ? { yards: Math.hypot(at.u - inside.u, at.v - inside.v), turn: ((Math.atan2(at.u - inside.u, inside.v - at.v) * 180) / Math.PI + 360) % 360 } : undefined
      return { zone, ...(way && { way }), ...(at && { go: { continent: 0, at: { x: 0, y: 0 }, title: c.name, dungeon: { id: c.inst, at } } }) }
    }
    const there = whereIs(maps, c)
    if (!there) return { zone: maps.find((m) => m.id === c.map)?.name ?? '' }
    return { zone: there.zone.name, ...(me && me.continent === there.continent && { way: wayOf(me.at, there.at) }), go: { continent: there.continent, at: there.at, title: c.name } }
  }
  const STATE = { dead: 'app.group.dead', ghost: 'app.group.ghost', offline: 'app.group.offline' } as const
</script>

{#snippet far(way: { yards: number; turn: number } | undefined)}{#if way}{distance(way.yards)}<Glyph name="direction" size={12} turn={way.turn} />{/if}{/snippet}

<main class="surface">
  <h2 class="band">{t(raid ? 'app.group.raid' : 'app.group.title')}{#if group.length}<span class="count">{group.length + 1}</span>{/if}</h2>
  <div class:raid>
    {#each groups as { sub, mates } (sub)}
      <section>
        {#if sub}<h3>{t('app.group.sub', { n: sub })}</h3>{/if}
        {#each mates as c (c.name)}
          {@const place = placeOf(c)}
          <button class="mate {c.state ?? ''}" class:slim={raid} disabled={!place.go} title={place.go && t('app.group.show', { name: c.name })} onclick={() => place.go && onpick(place.go)}>
            <span class="disc" style:color={coloured.get(c.name)}>{@html companionPin(c.role, c.name)}</span>
            <span class="name" style:color={coloured.get(c.name)}>{c.name}</span>
            {#if raid}
              <span class="far">{#if c.state}<em>{t(STATE[c.state])}</em>{:else}{@render far(place.way)}{/if}</span>
            {:else}
              <span class="far">{@render far(place.way)}</span>
              <span class="small">{[c.level && t('app.panel.level', { level: c.level }), place.zone].filter(Boolean).join(' · ')}</span>
              <span class="small far">{#if c.state}<em>{t(STATE[c.state])}</em>{/if}</span>
            {/if}
          </button>
        {/each}
      </section>
    {:else}
      <p class="empty"><b>{t('app.group.none')}</b>{t(live ? 'app.group.noneLine' : 'app.group.noGame')}</p>
    {/each}
  </div>
</main>

<style>
  main {
    position: absolute;
    inset: 0;
    overflow-y: auto;
    padding-bottom: 8px;
    font-variant-numeric: tabular-nums;
  }
  .raid {
    columns: 210px;
    column-gap: 0;
  }
  section {
    break-inside: avoid;
  }
  h3 {
    margin: 0;
    padding: 10px 16px 2px;
    font: var(--t-small);
    color: var(--text-dim);
  }
  .mate {
    display: grid;
    grid-template-columns: 32px minmax(0, 1fr) auto;
    align-items: center;
    width: 100%;
    padding: calc(5px - var(--dense) * 3px) 16px;
    border: 0;
    background: none;
    font: var(--t-body);
    color: var(--text);
    text-align: left;
    cursor: pointer;
    transition: background-color var(--quick);
  }
  .mate:disabled {
    cursor: default;
  }
  .mate:not(:disabled):hover {
    background-color: var(--glint-0d);
  }
  .mate:focus-visible {
    outline-offset: -2px;
  }
  .disc {
    grid-row: span 2;
    line-height: 0;
  }
  .slim {
    grid-template-columns: 26px minmax(0, 1fr) auto;
    padding-block: 1px;
    font-size: 14px;
  }
  .slim .disc {
    grid-row: auto;
  }
  .slim .disc :global(svg) {
    width: 18px;
    height: 18px;
  }
  .name,
  .small {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .far {
    display: flex;
    align-items: center;
    justify-content: end;
    gap: 5px;
    margin-left: 10px;
    white-space: nowrap;
  }
  .small {
    font: var(--t-small);
    color: var(--text-dim);
  }
  em {
    font-style: normal;
    color: var(--gold);
  }
  .dead em {
    color: var(--objective);
  }
  .offline em {
    color: var(--text-off);
  }
  .offline .name {
    color: var(--text-off) !important; /* over the colour of the class, which is on the element */
  }
  .offline .disc {
    filter: grayscale(1);
    opacity: 0.5;
  }
  .empty {
    max-width: 520px;
    margin: 48px auto;
    padding: 0 20px;
    color: var(--text-dim);
    text-align: center;
    text-wrap: pretty;
  }
  .empty b {
    display: block;
    margin-bottom: 6px;
    font: var(--t-title);
    color: var(--gold);
  }
</style>
