<script lang="ts">
  // The Guide panel (M14): the guide the player follows in another addon, as that addon shows it (shared/guide.ts), with
  // the commands it has. As approved on the preview of M14-F2 (design/guides/out/f2): the band with the step it is on;
  // the name of the addon, the guide (a choice of them where the addon takes one), the steps done as a thin bar and the
  // buttons; then two steps done, the current one whole, and the steps ahead with three lines each at most.
  import { READ_FROM, type Guide, type GuideAsk, type GuideStep, type LineKind } from '../../shared/guide'
  import { around, t } from '../../shared/i18n'
  import Glyph from './Glyph.svelte'
  import { pin, type PinName } from './marks'

  let { guide }: { guide: Guide | undefined } = $props()

  // Each kind of line with the sign of the map's pins where there is one; the rest a small dot.
  const SIGNS: Partial<Record<LineKind, PinName>> = { accept: 'quest', turnin: 'turnin', kill: 'slay', collect: 'loot', use: 'object', talk: 'talk', train: 'service', vendor: 'service' }
  const BUTTONS = ['prev', 'skip', 'complete', 'next'] as const
  // Lines of a step ahead, at most.
  const AHEAD_LINES = 3
  // A command takes 1 to 5 seconds to reach the game (the fonts): the buttons wait for the step to move, this long at most.
  const WAIT = 6000

  const g = $derived(guide?.kind === 'guide' ? guide : null)
  const at = $derived(g ? g.steps.findIndex((s) => s.state === 'current') : -1)
  const current = $derived(g?.current)
  const buttons = $derived(g ? BUTTONS.filter((c) => g.commands.includes(c)) : [])
  // Two steps done before the current one, then all the rest.
  const from = $derived(Math.max(0, at - 2))
  const shown = $derived(g ? g.steps.slice(from) : [])
  const groups = $derived.by(() => {
    const out = new Map<string, NonNullable<typeof g>['guides']>()
    for (const c of g?.guides ?? []) out.set(c.group ?? '', [...(out.get(c.group ?? '') ?? []), c])
    return [...out]
  })

  let waiting = $state(false)
  let error = $state('')
  let timer = 0
  let list = $state<HTMLElement>()
  // The step moved in the game: the buttons are free again, and the list starts again from the step before it.
  $effect(() => {
    void current
    waiting = false
    if (list) list.scrollTop = 0
  })

  function send(ask: GuideAsk): void {
    error = ''
    waiting = true
    clearTimeout(timer)
    timer = window.setTimeout(() => (waiting = false), WAIT)
    void window.twinmap.sendGuide(ask).then((r) => {
      if ('error' in r) (error = r.error), (waiting = false)
    })
  }
  const command = (c: GuideAsk['c'], n?: number): void => {
    if (g) send({ c, g: g.id, ...(n !== undefined && { n }) })
  }

  // A click on a step: a skipped one taken back where the addon can, any other made the current one.
  const clickable = (s: GuideStep): 'unskip' | 'goto' | null => (!g || s.state === 'current' ? null : s.state === 'skipped' && g.commands.includes('unskip') ? 'unskip' : g.commands.includes('goto') ? 'goto' : null)
</script>

<h2 class="band">{t('app.guide.title')}{#if g && current !== undefined}<span class="count">{t('app.guide.stepOf', { n: current, count: g.steps.length })}</span>{/if}</h2>
{#if !guide || guide.kind === 'none'}
  <div class="empty">
    <b>{t('app.guide.noneTitle')}</b>
    <p>{t('app.guide.noneText')}</p>
    <small>{t('app.guide.noneRead', { list: READ_FROM.join(', ') })}</small>
  </div>
{:else if guide.kind === 'unread'}
  <div class="empty" role="status">
    <b>{t('app.guide.unreadTitle', { source: guide.source })}</b>
    <p>{t('app.guide.unreadText', { source: guide.source })}</p>
    <small>{t('app.guide.unreadFields', { source: guide.source, version: guide.version ?? '', fields: guide.missing.join(', ') })}</small>
  </div>
{:else if guide.kind === 'private'}
  {@const [before, after] = around('app.guide.privateText', 'command')}
  <div class="empty" role="status">
    <b>{t('app.guide.privateTitle', { source: guide.source })}</b>
    <p>{before}<code>{guide.command}</code>{after}</p>
  </div>
{:else if g}
  <div class="top">
    <div class="from"><b>{g.source}</b>{g.group ?? ''}<span>{t('app.guide.done', { count: g.done })}</span></div>
    {#if g.commands.includes('guide') && g.guides.length}
      <select class="field sel pick" aria-label={t('app.guide.pick')} value={g.id} disabled={waiting} onchange={(e) => send({ c: 'guide', to: e.currentTarget.value })}>
        {#if !g.guides.some((c) => c.id === g.id)}<option value={g.id}>{g.title}</option>{/if}
        {#each groups as [group, choices] (group)}
          <optgroup label={group}>
            {#each choices as c (c.id)}<option value={c.id}>{c.title}{c.lo !== undefined && c.hi !== undefined ? ` (${c.lo}-${c.hi})` : ''}</option>{/each}
          </optgroup>
        {/each}
      </select>
    {:else}
      <div class="name">{g.title}</div>
    {/if}
    <div class="bar" role="progressbar" aria-label={t('app.guide.progress')} aria-valuenow={g.done} aria-valuemax={g.steps.length}><i style:width="{g.steps.length ? (100 * g.done) / g.steps.length : 0}%"></i></div>
    {#if buttons.length}
      <div class="cmds" title={waiting ? t('app.guide.sending') : undefined}>
        {#each buttons as c (c)}<button class="btn" disabled={waiting} onclick={() => command(c)}>{t(`app.guide.${c}`)}</button>{/each}
      </div>
    {/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
  </div>
  <ol class="steps" bind:this={list}>
    {#each shown as s, i (s.n)}
      {@const lines = s.state === 'current' ? s.lines : s.state === 'next' || s.state === 'later' ? s.lines.slice(0, AHEAD_LINES) : []}
      {@const click = clickable(s)}
      {#if s.chapter && s.chapter !== g.steps[from + i - 1]?.chapter}<li class="chapter">{s.chapter}</li>{/if}
      <li class="step {s.state}" class:click={!!click && !waiting} class:leveled={s.level !== undefined}>
        {#if click && !waiting}<button class="hit" title={t('app.guide.goTo')} aria-label="{t('app.guide.goTo')}: {s.title}" onclick={() => command(click, s.n)}></button>{/if}
        <span class="n">{#if s.state === 'done'}<Glyph name="check" size={14} />{:else}{s.n}{/if}</span>
        <div>
          <div class="title">{s.title}{#if s.state === 'skipped'}<small>{t('app.guide.skipped')}</small>{/if}</div>
          {#if s.note && (s.state === 'current' || s.level !== undefined)}<div class="note">{s.note}</div>{/if}
          {#if s.why}<div class="note">{s.why}</div>{/if}
        </div>
        {#if lines.length}
          <ul class="lines">
            {#each lines as l, i (i)}
              <li class:done={l.done}><span class="sign">{#if SIGNS[l.kind]}{@html pin(SIGNS[l.kind]!)}{:else}<i class="dot"></i>{/if}</span><span>{l.text}</span><em>{l.count ? `${l.count[0]}/${l.count[1]}` : ''}</em></li>
            {/each}
            {#if s.lines.length > lines.length && s.state !== 'current'}<li class="more"><span></span><span>{t('app.guide.more', { count: s.lines.length - lines.length })}</span></li>{/if}
          </ul>
        {/if}
        {#if s.level !== undefined}<span class="level">{s.level}</span>{/if}
      </li>
    {/each}
  </ol>
{/if}

<style>
  .empty {
    padding: 14px 16px;
    color: var(--text-dim);
    text-wrap: pretty;
  }
  .empty b {
    display: block;
    margin-bottom: 6px;
    font: var(--t-title);
    color: var(--gold-pale);
    text-shadow: var(--engrave);
  }
  .empty p {
    margin: 0 0 10px;
  }
  .empty code {
    padding: 1px 6px;
    border-radius: 3px;
    font: var(--t-body);
    color: var(--text);
    background: var(--stone-950);
    box-shadow: inset 0 1px 2px var(--ink);
  }
  .empty small {
    display: block;
    font: var(--t-small);
  }
  .top {
    flex: none;
    padding: 10px 16px 12px;
    box-shadow:
      0 1px 0 var(--shade-88),
      0 2px 0 var(--glint-0a);
  }
  .from {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 6px;
    font: var(--t-small);
    color: var(--text-dim);
  }
  .from b {
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--gold);
  }
  .from span {
    margin-left: auto;
    font-variant-numeric: tabular-nums;
  }
  .pick {
    width: 100%;
  }
  .name {
    font: var(--t-title);
    color: var(--gold);
    text-shadow: var(--engrave);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .bar {
    height: 6px;
    margin-top: 10px;
    border: 1px solid var(--bronze-600);
    background: var(--stone-950);
    box-shadow: 0 0 0 1px var(--ink);
  }
  .bar i {
    display: block;
    height: 100%;
    background: var(--bronze-400);
  }
  .cmds {
    display: flex;
    gap: 8px;
    margin-top: 12px;
  }
  .cmds .btn {
    flex: 1;
    min-width: 0;
    justify-content: center;
  }
  .error {
    margin: 8px 0 0;
    font: var(--t-small);
    color: var(--objective);
  }
  .steps {
    flex: 1;
    min-height: 0;
    overflow: auto;
    margin: 0;
    padding: 6px 0 16px;
    list-style: none;
    scrollbar-width: thin;
  }
  /* A chapter's name where it starts, and the level a step is for on its right (guides that have them). */
  .chapter {
    padding: 12px 16px 4px;
    font: 600 13px/17px var(--font);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--gold);
  }
  .level {
    position: absolute;
    right: 16px;
    top: 9px;
    font: var(--t-small);
    font-variant-numeric: tabular-nums;
    color: var(--text-dim);
  }
  .step.leveled {
    padding-right: 40px;
  }
  .step {
    position: relative;
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr);
    column-gap: 10px;
    padding: 7px 16px 7px 14px;
  }
  /* A step a click makes the current one: the whole row is its button. */
  .hit {
    position: absolute;
    inset: 0;
    z-index: 1;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
  }
  .step.click:hover {
    background: var(--glint-0f);
  }
  .hit:focus-visible {
    outline: 2px solid var(--gold-pale);
    outline-offset: -2px;
  }
  .n {
    width: 22px;
    height: 22px;
    margin-top: -1px;
    border-radius: 50%;
    display: grid;
    place-content: center;
    font: 600 12px/1 var(--font);
    font-variant-numeric: tabular-nums;
    color: var(--text);
    text-shadow: var(--engrave);
    background: radial-gradient(circle at 40% 35%, var(--disc-top), var(--disc-low));
    box-shadow:
      0 0 0 1.5px var(--bronze-400),
      0 0 0 2.5px var(--ink);
  }
  .title {
    color: var(--text);
    overflow-wrap: anywhere;
  }
  .title small {
    margin-left: 6px;
    font: var(--t-small);
    color: var(--text-dim);
  }
  .note {
    margin-top: 2px;
    font: var(--t-small);
    color: var(--text-dim);
    text-wrap: pretty;
  }
  .lines {
    grid-column: 2;
    margin: 3px 0 0;
    padding: 0;
    list-style: none;
  }
  .lines li {
    display: grid;
    grid-template-columns: 16px minmax(0, 1fr) auto;
    column-gap: 7px;
    align-items: start;
    padding: 1px 0;
    font: var(--t-small);
    color: var(--text-dim);
  }
  .sign {
    display: grid;
    place-content: center;
    width: 16px;
    height: 16px;
    margin-top: 1px;
  }
  .sign :global(svg) {
    width: 16px;
    height: 16px;
  }
  .dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--text-dim);
    box-shadow: 0 0 0 1px var(--ink);
  }
  .lines em {
    font-style: normal;
    font-variant-numeric: tabular-nums;
    color: var(--text);
  }
  .lines li.done span {
    text-decoration: line-through;
    color: var(--text-off);
  }
  .lines li.more {
    grid-template-columns: 16px 1fr;
  }
  .step.done .n,
  .step.skipped .n,
  .step.later .n {
    background: var(--stone-700);
    box-shadow:
      0 0 0 1.5px var(--bronze-700),
      0 0 0 2.5px var(--ink);
    color: var(--text-dim);
  }
  .step.done .n {
    color: var(--done);
  }
  .step.done .title,
  .step.skipped .title,
  .step.later .title {
    color: var(--text-dim);
  }
  .step.current {
    background: linear-gradient(90deg, var(--gold-1f), var(--gold-0a) 70%, transparent);
    box-shadow:
      inset 3px 0 0 var(--gold),
      inset 0 1px 0 var(--gold-33),
      inset 0 -1px 0 var(--gold-33);
    padding-top: 10px;
    padding-bottom: 11px;
  }
  .step.current .n {
    box-shadow:
      0 0 0 2px var(--gold-pale),
      0 0 0 3px var(--ink),
      0 0 10px var(--disc-top);
  }
  .step.current .title {
    font: var(--t-title);
    color: var(--gold);
    text-shadow: var(--engrave);
  }
  .step.current .lines li {
    font: var(--t-body);
    color: var(--text);
  }
  .step.current .lines li.done span {
    color: var(--text-dim);
  }
  .step.current .note {
    margin-top: 4px;
  }
</style>
