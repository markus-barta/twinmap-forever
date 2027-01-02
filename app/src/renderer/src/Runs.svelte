<script lang="ts">
  // The dungeon the character is in and the log of the runs (M10-F22 and M38-F6): a block of Now, in the column only inside a
  // dungeon or a raid. At the top the run under way and the bosses there are, each with its portrait, dark once killed, and what
  // it drops under it when clicked. In a panel of its own the runs that are over come after, by day, two lines each; a click on
  // one shows its bosses with their hours. The runs are from the character's sheet (shared/runs.ts): they stay on this PC.
  import type { Position } from '../../shared/game'
  import { bossesDone, bossesOn, facePath } from '../../shared/dungeon-bosses'
  import { gameName } from '../../shared/game-names'
  import { killedIn, nameOfBoss } from '../../shared/inside'
  import { coins } from '../../shared/items'
  import type { Boss } from '../../shared/loot'
  import { clock, day, langTag, t } from '../../shared/i18n'
  import { span } from '../../shared/journey'
  import { byDay, elapsed, runsFrom, type Run } from '../../shared/runs'
  import type { Known } from '../../shared/characters'
  import type { Sheets } from '../../shared/sheet'
  import Glyph from './Glyph.svelte'
  import { lootRowsOf, type Loot } from './loot-rows'
  import LootLines from './LootLines.svelte'
  import { skull } from './marks'
  import { TILES } from './web'

  // pos and kills: where the character is, and the section of what was killed there. listed and onlist: of the shopping list, as BossPanel has them.
  let { sheets, shown, now, pos, kills, listed, onlist }: { sheets: Sheets; shown: Known | null; now: number; pos?: Position; kills?: unknown; listed?: Set<number>; onlist?: (item: number, from: Boss) => void } = $props()

  const map = $derived(pos?.inst?.id)
  const wings = $derived(map === undefined ? [] : bossesOn(map))
  const killed = $derived(killedIn(kills, map))
  const done = $derived(bossesDone(wings, killed))
  // What each boss here drops, by its name: read as the character comes in.
  let loot = $state.raw<Record<string, Loot>>({})
  let opened = $state<Record<string, boolean>>({})
  $effect(() => {
    const on = map, all = wings.flatMap((w) => w.bosses)
    loot = {}
    opened = {}
    if (on === undefined || !all.length) return
    let gone = false
    void Promise.all(all.map(async ({ name }) => [name, await lootRowsOf(on, name).catch(() => null)] as const)).then((rows) => {
      if (!gone) loot = Object.fromEntries(rows.flatMap(([name, r]) => (r ? [[name, r]] : [])))
    })
    return () => (gone = true)
  })

  const log = $derived(runsFrom(shown ? sheets[shown.key]?.pieces : undefined))
  const days = $derived(byDay(log?.over ?? [], now))
  let open = $state<number | null>(null) // when the run whose bosses show began

  // The clock of the run under way, by the second; of a character not in game now, up to when it was last heard of.
  let tick = $state(Date.now())
  const going = $derived(!!log?.now && log.now.left === null && !!shown?.live)
  $effect(() => {
    if (!going) return
    tick = Date.now()
    const timer = setInterval(() => (tick = Date.now()), 1000)
    return () => clearInterval(timer)
  })
  const lasted = (run: Run): number => (run.left ?? (going ? tick : Math.max(run.at, shown?.seen ?? run.at))) - run.at

  const near = $derived(new Intl.RelativeTimeFormat(langTag(), { numeric: 'auto' }))
  // "Today", "Yesterday", then the date, with its year when it is not this one.
  function dayName(ago: number, at: number): string {
    if (ago >= 0 && ago < 2) {
      const said = near.format(-ago, 'day')
      return said.charAt(0).toLocaleUpperCase(langTag()) + said.slice(1)
    }
    return day(at, { day: 'numeric', month: 'long', ...(new Date(at).getFullYear() !== new Date(now).getFullYear() && { year: 'numeric' }) })
  }
</script>

{#snippet money(copper: number)}{#each coins(copper) as [n, coin] (coin)}{n}<i class="coin {coin}"></i>{:else}0<i class="coin c"></i>{/each}{/snippet}

{#if log?.now || wings.length}
  {@const run = log?.now ?? null}
  <section class="here" class:out={map === undefined} aria-label={run?.name ?? pos?.inst?.name}>
    <h2 class="band"><span class="name">{pos?.inst?.name ?? run?.name}</span>{#if done.all}<span class="count">{t('app.runs.progress', { killed: done.killed, all: done.all })}</span>{/if}</h2>
    {#if run}
      <div class="now">
        <p>{run.left === null ? t('app.runs.since', { time: clock(run.at) }) : t('app.runs.out', { time: clock(run.left) })}</p>
        <dl>
          <div><dt>{t('app.runs.time')}</dt><dd>{elapsed(lasted(run))}</dd></div>
          {#if !done.all}<div><dt>{t('app.runs.bosses')}</dt><dd>{run.bosses.length}</dd></div>{/if}
          <div><dt>{t('app.runs.deaths')}</dt><dd>{run.deaths}</dd></div>
          <div><dt>{t('app.runs.looted')}</dt><dd>{@render money(run.looted)}</dd></div>
        </dl>
      </div>
    {/if}
    {#each wings as wing (wing.place)}
      <!-- The wings of a dungeon each under its name, as its door has it. -->
      {#if wings.length > 1}<h3>{gameName(wing.place)}</h3>{/if}
      {#each wing.bosses as { name, rare } (name)}
        {@const dead = killed.has(nameOfBoss(name))}
        {@const drops = loot[name]}
        <!-- Its own; what many others drop too stays folded at the foot, unless there is nothing else. -->
        {@const own = drops?.own.length ? drops.own : (drops?.shared ?? [])}
        {@const rest = drops?.own.length ? drops.shared : []}
        {@const count = own.length}
        {@const face = facePath(name)}
        {@const called = gameName(name)}
        <button class="boss" class:dead aria-expanded={count ? !!opened[name] : undefined} disabled={!count} onclick={() => (opened[name] = !opened[name])}>
          <span class="face">{#if face}<img src="{TILES}/{face}" alt="" onerror={(e) => (e.currentTarget.parentElement!.innerHTML = skull)} />{:else}{@html skull}{/if}</span>
          <span class="name">{rare ? t('map.pins.rareBoss', { name: called }) : called}</span>
          <span class="said">{dead ? t('app.runs.killed') : count ? t('app.runs.items', { count }) : ''}</span>
          {#if count}<Glyph name={opened[name] ? 'minus' : 'plus'} size={12} />{/if}
        </button>
        {#if opened[name] && drops}
          {@const from = { map: map!, name, shown: called, place: gameName(wing.place) || (pos?.inst?.name ?? '') }}
          {@const put = onlist && ((item: number) => onlist(item, from))}
          <div class="drops">
            <LootLines rows={own} {listed} onlist={put} />
            {#if rest.length}
              <button class="rest" aria-expanded={!!opened[`${name} rest`]} onclick={() => (opened[`${name} rest`] = !opened[`${name} rest`])}><span>{t('items.loot.shared', { count: rest.length })}</span><b>{opened[`${name} rest`] ? t('items.npc.hide') : t('items.npc.show')}</b></button>
              {#if opened[`${name} rest`]}<LootLines rows={rest} {listed} onlist={put} />{/if}
            {/if}
          </div>
        {/if}
      {/each}
    {/each}
  </section>
{:else}
  <p class="block-empty" class:some={log?.over.length}><b>{log ? t('app.runs.none') : t('app.runs.title')}</b> {t('app.runs.noneLine')}</p>
{/if}
{#if log?.over.length}
<div class="past">
  <h2 class="band">{t('app.runs.title')}<span class="count">{log.over.length}</span></h2>
  {#each days as { ago, runs } (ago)}
    <h3>{dayName(ago, runs[0]!.at)}</h3>
    {#each runs as run (run.at)}
      <button class="run" aria-expanded={open === run.at} onclick={() => (open = open === run.at ? null : run.at)}>
        <span class="name">{run.name}</span><span class="dim">{span(Math.max(60, lasted(run) / 1000))}</span>
        <span class="small">{clock(run.at)} · {t('app.runs.bossCount', { count: run.bosses.length })} · {t('app.runs.deathCount', { count: run.deaths })}</span><span class="gold">{@render money(run.looted)}</span>
      </button>
      {#if open === run.at && run.bosses.length}
        <ul>{#each run.bosses as boss (boss.name)}<li><span>{clock(boss.at)}</span>{boss.name}</li>{/each}</ul>
      {/if}
    {/each}
  {/each}
</div>
{/if}

<style>
  .here,
  .past {
    padding-bottom: 8px;
    font-variant-numeric: tabular-nums;
  }
  /* In the column of Now: only inside a dungeon, and only what is there. In a panel of its own, the runs that are over too. */
  :global(.block-home) .past,
  :global(.block-home) .here.out {
    display: none;
  }
  :global(.dv-host) .block-empty.some {
    display: none;
  }
  .band .name {
    flex: 0 1 auto;
  }
  .band .count {
    padding-left: 12px;
    white-space: nowrap;
  }
  .now {
    padding: 8px 16px 10px;
    background: var(--stone-800);
    box-shadow: 0 1px 0 var(--stone-700);
  }
  .now p {
    margin: 0;
    font: var(--t-small);
    color: var(--text-dim);
  }
  /* A boss: its portrait, twice as wide as tall as the journal's are, its name, and what is known of it; dark once killed. */
  .boss {
    display: grid;
    grid-template-columns: 64px minmax(0, 1fr) auto 12px;
    align-items: center;
    gap: 10px;
    width: 100%;
    height: 36px;
    padding: 0 16px;
    border: 0;
    background: none;
    font: var(--t-body);
    color: var(--text);
    text-align: left;
    cursor: pointer;
  }
  .boss:disabled {
    cursor: default;
  }
  .boss:hover:enabled {
    background: var(--glint-0f);
  }
  .boss:focus-visible {
    outline-offset: -2px;
  }
  .face {
    display: grid;
    place-items: center;
    width: 64px;
    height: 32px;
    overflow: hidden;
    background: linear-gradient(var(--glint-0d), transparent);
    border-bottom: 1px solid var(--bronze-600);
  }
  .face img {
    display: block;
    width: 64px;
    height: 32px;
  }
  .face :global(svg) {
    opacity: 0.6;
  }
  .said {
    font: var(--t-small);
    color: var(--text-dim);
    white-space: nowrap;
  }
  .dead .face {
    opacity: 0.4;
    filter: grayscale(1);
  }
  .dead .name {
    color: var(--text-dim);
    text-decoration: line-through;
  }
  .dead .said {
    color: var(--done);
  }
  .drops {
    padding: 2px 0 6px 30px;
  }
  .rest {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    padding: 5px 16px;
    border: 0;
    background: none;
    font: var(--t-small);
    color: var(--text-dim);
    text-align: left;
    cursor: pointer;
  }
  .rest b {
    font-weight: 400;
    color: var(--gold);
  }
  dl {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 24px;
    margin: 8px 0 0;
  }
  dt {
    font: var(--t-small);
    color: var(--text-dim);
  }
  dd {
    margin: 0;
    font: 600 18px/22px var(--font);
    white-space: nowrap;
  }
  h3 {
    margin: 0;
    padding: 10px 16px 2px;
    font: var(--t-small);
    color: var(--text-dim);
  }
  .run {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0 12px;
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
  .run:hover {
    background-color: var(--glint-0d);
  }
  .run[aria-expanded='true'] {
    background-color: var(--glint-14);
  }
  .run:focus-visible {
    outline-offset: -2px;
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dim,
  .small {
    color: var(--text-dim);
  }
  .small,
  .gold {
    font: var(--t-small);
  }
  .gold,
  .dim {
    text-align: right;
    white-space: nowrap;
  }
  .gold .coin:last-child,
  dd .coin:last-child {
    margin-right: 0;
  }
  ul {
    margin: 0;
    padding: 2px 16px 8px 28px;
    list-style: none;
    font: var(--t-small);
    background: var(--glint-08);
  }
  li span {
    margin-right: 8px;
    color: var(--text-dim);
  }
</style>
