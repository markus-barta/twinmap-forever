<script lang="ts">
  // The panel Feeds (M35-F7, the look chosen in M35-F3): one line of live data each, from other addons, those the player
  // chose. A row has the name of the feed, under it whose it is, its value at the right; pressed, the lines it has besides.
  // Choose lists them all, each with its box and its value now: while the list is open they are asked of the game, and
  // the chosen ones only while the panel is in sight. All of it was checked by the app (shared/ext.ts).
  import { addonOf, isBroker, type ExtTold, type Feed, type Value } from '../../shared/ext'
  import type { Point } from '../../shared/geo'
  import { t } from '../../shared/i18n'
  import { span } from '../../shared/journey'
  import type { Continent } from '../../shared/maps'
  import ExtValue, { askNames } from './ExtValue.svelte'
  import Glyph from './Glyph.svelte'

  // who: the name of the character in game. live: the game is telling. seen: in sight, the clock runs. folds: on a phone, its
  // title folds it, and folded is said back. choosing: the list of Choose is open.
  let { told, who, live, seen, ready, folds = false, folded = $bindable(false), choosing = $bindable(false), onplace }: {
    told: ExtTold
    who?: string
    live: boolean
    seen: boolean
    ready: boolean
    folds?: boolean
    folded?: boolean
    choosing?: boolean
    onplace: (to: { continent: Continent; at: Point; title: string }) => void
  } = $props()

  $effect(() => {
    if (ready) askNames()
  })

  // Every addon with feeds, and of each those that are there: offered now, or chosen before.
  const all = $derived(told.addons.filter((a) => a.feeds.length))
  // A row: the name, whose it is or what is wrong, the value, the lines.
  type Row = { id: string; title: string; under: string; warn?: boolean; feed?: Feed; at?: number; held?: boolean }
  const rows = $derived(
    told.feeds.map((id): Row => {
      const addon = told.addons.find((a) => a.id === addonOf(id)), offer = addon?.feeds.find((f) => f.id === id)
      const name = addon?.title ?? addonOf(id), shown = told.panels[id]
      const row = { id, title: offer?.title ?? id.slice(id.lastIndexOf(':') + 1), under: name }
      const quiet = (under: string): Row => ({ ...row, under, warn: true })
      if (told.off.includes(addonOf(id))) return quiet(t('app.ext.off', { addon: name }))
      // One of LibDataBroker that is not offered: its addon may run, with nothing in it now.
      if (told.known && (!addon?.here || offer?.away) && who) return isBroker(id) ? { ...row, under: t('app.ext.empty') } : quiet(t('app.ext.notRunning', { addon: name, name: who }))
      if (offer?.off && who) return quiet(typeof offer.off === 'string' ? offer.off : t('app.ext.notFor', { name: who }))
      if (!shown) return quiet(offer?.err ? t('app.ext.stopped', { addon: name }) : t('app.ext.waiting', { addon: name }))
      const under = shown.feed?.note ? (name === row.title ? shown.feed.note : `${name}: ${shown.feed.note}`) : name === row.title ? '' : name
      return { ...row, under, feed: shown.feed, at: shown.at, held: shown.held, ...(offer?.err && { warn: true, under: t('app.ext.stopped', { addon: name }) }) }
    }),
  )

  // The clock: a second at a time while a time is counted, or the data is old.
  let clock = $state(Date.now())
  const fresh = $derived(rows.filter((r) => r.at !== undefined))
  const old = $derived(fresh.length > 0 && (!live || rows.some((r) => r.held)))
  const counts = $derived(/"(ends|since)":/.test(JSON.stringify(fresh.map((r) => r.feed))))
  $effect(() => {
    if (!seen || (folds && folded)) return
    void rows
    clock = Date.now()
    if (!old && !counts && !choosing) return
    const timer = setInterval(() => (clock = Date.now()), 1000)
    return () => clearInterval(timer)
  })
  const at = $derived(clock - (told.ahead ?? 0)) // as the computer tells it
  const ago = (ms: number): string => span(Math.max(0, Math.round((at - ms) / 1000)))
  const say = $derived(!old ? '' : !live ? t('app.ext.fromLink', { time: ago(Math.max(...fresh.map((r) => r.at!))) }) : t('app.ext.fromFight', { time: ago(Math.min(...fresh.filter((r) => r.held).map((r) => r.at!))) }))

  // A row pressed shows its lines; one whose value is longer than its place shows it whole.
  let open = $state<Record<string, boolean>>({})
  const more = (r: Row): boolean => !!r.feed?.lines?.length || (typeof r.feed?.value === 'string' && r.feed.value.length > 18)
  const go = (spot: { continent: Continent; at: Point }, title: string): void => onplace({ ...spot, title })

  // Choose: in the top layer, under its button, or over it where there is more room above.
  let list = $state<HTMLElement>()
  function place(button: HTMLElement): void {
    const r = button.getBoundingClientRect(), below = innerHeight - r.bottom, up = below < 260 && r.top > below
    const width = Math.min(320, innerWidth - 16)
    list!.style.left = `${Math.max(8, Math.min(r.right - width, innerWidth - width - 8))}px`
    list!.style.width = `${width}px`
    list!.style.top = up ? '' : `${r.bottom + 4}px`
    list!.style.bottom = up ? `${innerHeight - r.top + 4}px` : ''
    list!.style.maxHeight = `${(up ? r.top : below) - 12}px`
  }
  const valueOf = (id: string): Value | undefined => told.panels[id]?.feed?.value
</script>

{#snippet value(v: Value | undefined, buttons: boolean)}
  {#if v === undefined}<span class="none" aria-hidden="true">-</span>{:else}<ExtValue {v} {at} onplace={buttons ? go : undefined} />{/if}
{/snippet}

<section class="feeds surface" class:folds aria-label={t('app.feeds.title')}>
  <h2 class="band">
    {#if folds}
      <button class="whole" aria-expanded={!folded} onclick={() => (folded = !folded)}><span class="t">{t('app.feeds.title')}</span><Glyph name={folded ? 'plus' : 'minus'} size={14} /></button>
    {:else}<span class="t">{t('app.feeds.title')}</span>{/if}
    <button class="btn choose" popovertarget="feeds-choose" aria-expanded={choosing} onclick={(e) => place(e.currentTarget)}>{t('app.feeds.choose')}</button>
  </h2>
  <ul
    class="menu choosing"
    id="feeds-choose"
    popover="auto"
    aria-label={t('app.feeds.choose')}
    bind:this={list}
    ontoggle={(e) => (choosing = (e as ToggleEvent).newState === 'open')}
  >
    {#each all as a (a.id)}
      <li class="group">{a.title}</li>
      {#each a.feeds as f (f.id)}
        <li>
          <label class="item">
            <input type="checkbox" class="check" checked={told.feeds.includes(f.id)} disabled={told.off.includes(a.id)} onchange={(e) => void window.twinmap.extChoose(f.id, e.currentTarget.checked)} />
            <span class="name">{f.title}</span><span class="num">{#if choosing}{@render value(valueOf(f.id), false)}{/if}</span>
          </label>
        </li>
      {/each}
    {:else}
      <li class="nobody">{t('app.feeds.nobody')}</li>
    {/each}
  </ul>
  {#if !(folds && folded)}
    {#if say}<p class="say" role="status"><Glyph name="info" size={13} /><span>{say}</span></p>{/if}
    <div class="body">
      {#if !rows.length}
        <div class="nothing"><b>{t('app.feeds.none')}</b>{t('app.feeds.noneLine', { choose: t('app.feeds.choose') })}</div>
      {:else}
        {#each rows as r (r.id)}
          {@const opens = more(r)}
          <svelte:element
            this={opens ? 'button' : 'div'}
            role={opens ? 'button' : undefined}
            class="fr {r.feed?.tone ? `tone ${r.feed.tone}` : ''}"
            class:opens
            class:open={open[r.id]}
            aria-expanded={opens ? !!open[r.id] : undefined}
            onclick={opens ? () => (open[r.id] = !open[r.id]) : undefined}
          >
            {#if opens}<span class="mark"><Glyph name={open[r.id] ? 'minus' : 'plus'} size={10} /></span>{/if}
            <span class="main">
              <span class="nm">{r.title}</span>
              {#if r.under}<span class="note" class:warn={r.warn}>{r.under}</span>{/if}
            </span>
            <span class="val">{@render value(r.feed?.value, !opens)}</span>
          </svelte:element>
          {#if open[r.id] && r.feed?.lines?.length}
            <ul class="lines">
              {#each r.feed.lines as line, i (i)}
                {#if Array.isArray(line)}
                  <li class="two"><span>{@render value(line[0], true)}</span><span>{@render value(line[1], true)}</span></li>
                {:else}<li>{@render value(line, true)}</li>{/if}
              {/each}
            </ul>
          {/if}
        {/each}
      {/if}
    </div>
  {/if}
</section>

<style>
  /* As the panels of other addons are drawn (Ext.svelte), with the theme's variables alone. */
  .feeds {
    position: relative;
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    text-align: left;
  }
  .feeds.folds {
    height: auto;
  }
  .body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 4px 0 12px;
  }
  .folds .body {
    overflow: visible;
  }
  .band {
    flex: none;
    gap: 10px;
  }
  .t {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .whole {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    letter-spacing: inherit;
    text-transform: inherit;
    text-shadow: inherit;
    color: inherit;
    cursor: pointer;
  }
  .choose {
    flex: none;
    margin-left: auto;
    height: 22px;
    padding: 0 10px;
    line-height: 1;
    letter-spacing: 0;
    text-transform: none;
  }

  .say {
    flex: none;
    display: flex;
    gap: 8px;
    align-items: center;
    margin: 0;
    padding: 5px 16px;
    font: var(--t-small);
    color: var(--warn);
    background: var(--shade-33);
    box-shadow: inset 0 -1px 0 var(--glint-14);
  }
  .nothing {
    margin: 0;
    padding: 12px 16px;
    color: var(--text-dim);
    text-wrap: pretty;
  }
  .nothing b {
    display: block;
    margin-bottom: 4px;
    font: var(--t-title);
    color: var(--gold-pale);
  }

  /* A feed: its name, whose it is under it, its value at the right. */
  .fr {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: calc(30px - var(--dense) * 6px);
    padding: calc(3px - var(--dense) * 2px) 16px;
    border: 0;
    background: none;
    font: inherit;
    color: inherit;
    text-align: left;
  }
  .fr.opens {
    cursor: pointer;
  }
  .fr:hover {
    background: var(--glint-0f);
  }
  .fr:focus-visible {
    outline-offset: -2px;
  }
  .mark {
    position: absolute;
    left: 4px;
    top: 50%;
    display: flex;
    translate: 0 -50%;
    color: var(--text-dim);
    opacity: 0;
  }
  .fr:hover .mark,
  .fr:focus-visible .mark,
  .fr.open .mark {
    opacity: 1;
  }
  .main {
    flex: 1;
    min-width: 0;
  }
  .nm,
  .note {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .note {
    font: var(--t-small);
    color: var(--text-dim);
  }
  .note.warn {
    color: var(--warn);
  }
  .val {
    min-width: 0;
    max-width: 60%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: right;
  }
  .open .val {
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .none {
    color: var(--text-off);
  }
  .tone {
    --tone: var(--accent);
  }
  .tone.good {
    --tone: var(--done);
  }
  .tone.warn {
    --tone: var(--warn);
  }
  .tone.bad {
    --tone: var(--objective);
  }
  .tone .val {
    color: var(--tone);
  }
  .tone.dim .val,
  .tone.dim .nm {
    color: var(--text-dim);
  }
  .tone:not(.dim)::before {
    content: '';
    position: absolute;
    left: 0;
    top: 2px;
    bottom: 2px;
    width: 3px;
    background: var(--tone);
  }

  /* What a feed says besides, under it. */
  .lines {
    margin: 0 0 6px;
    padding: 2px 16px 4px 28px;
    list-style: none;
    font: var(--t-small);
    color: var(--text-dim);
    box-shadow: inset 0 -1px 0 var(--glint-14);
  }
  .lines li {
    padding: 1px 0;
    overflow-wrap: anywhere;
  }
  .lines .two {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  .lines .two > :last-child {
    color: var(--text);
    text-align: right;
  }

  /* Choose: in the top layer, where the panel cannot cut it. */
  .choosing {
    position: fixed;
    inset: auto;
    margin: 0;
    overflow-y: auto;
    color: var(--text);
  }
  .choosing .item {
    cursor: pointer;
  }
  .choosing .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .choosing .num {
    flex: none;
    max-width: 50%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .nobody {
    padding: 8px 12px;
    color: var(--text-dim);
  }

  @media (pointer: coarse) {
    .fr {
      min-height: 44px;
    }
    .folds .band {
      height: 44px;
    }
    .choose {
      height: 34px;
    }
    .mark {
      opacity: 1;
    }
  }
</style>
