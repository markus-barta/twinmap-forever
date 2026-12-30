<script lang="ts" module>
  // The lists folded by their title, and on a phone the panels, from one run to the next.
  const folded = $state<Record<string, boolean>>((() => {
    try {
      return JSON.parse(localStorage.getItem('ext-folded') ?? '{}') as Record<string, boolean>
    } catch {
      return {}
    }
  })())
  function fold(what: string): void {
    if (folded[what]) delete folded[what]
    else folded[what] = true
    localStorage.setItem('ext-folded', JSON.stringify(folded))
  }
  // The row selected in each list to select from, by panel and list, while the app runs: of this window alone, as nothing of
  // it goes to the game until a button is pressed.
  const selected = $state<Record<string, string>>({})
  /** On a phone: whether a panel is folded to its title. */
  export const isFolded = (id: string): boolean => !!folded[id]
</script>

<script lang="ts">
  // A panel of another addon (TwinmapAPI.v1), the look chosen in M35-F3: the addon sends data, and this draws it, the same
  // for every addon, in the player's theme and language. All of it was checked before it came here (shared/ext.ts), and
  // each text is put in as a text. The band says whose it is; a line under it says when the data is old and why, one at the
  // foot what is left out; with nothing to draw, why. Times are counted here, on the computer's clock.
  import { addonOf, selectable, unfolded, type Block, type ExtAction, type ExtPlace, type ExtTold, type ListBlock, type ListRow, type Progress, type TableBlock, type TableRow, type Value } from '../../shared/ext'
  import type { Position } from '../../shared/game'
  import type { Point } from '../../shared/geo'
  import { distance, num, t } from '../../shared/i18n'
  import { span } from '../../shared/journey'
  import type { Continent } from '../../shared/maps'
  import { wayOf, whereIs } from '../../shared/now'
  import ExtValue, { askNames, iconOf, itemOf, mapsNow, named, run } from './ExtValue.svelte'
  import { feet } from './feet.svelte'
  import Glyph from './Glyph.svelte'
  import { itemTip } from './item-tip.svelte'

  // title: of the panel, known from before when its addon is not there. who: the name of the character in game. live: the
  // game is telling. seen: in sight, the clock runs. folds: on a phone, its title folds it. onplace: a place was pressed.
  let { id, told, title, who, live, seen, pos, ready, folds = false, onplace }: {
    id: string
    told: ExtTold
    title: string
    who?: string
    live: boolean
    seen: boolean
    pos?: Position
    ready: boolean
    folds?: boolean
    onplace: (to: { continent: Continent; at: Point; title: string }) => void
  } = $props()

  $effect(() => {
    if (ready) askNames()
  })

  const addon = $derived(told.addons.find((a) => a.id === addonOf(id)))
  const offer = $derived(addon?.panels.find((p) => p.id === id))
  const name = $derived(addon?.title ?? addonOf(id))
  const off = $derived(told.off.includes(addonOf(id)))
  const shown = $derived(told.panels[id])
  const shut = $derived(folds && !!folded[id])

  // With nothing to draw: a heading, a line, and what can be done about it.
  const nothing = $derived.by((): { head?: string; line?: string; on?: true } | null => {
    if (off) return { head: t('app.ext.off', { addon: name }), line: t('app.ext.offLine', { settings: t('app.top.settings'), game: t('settings.categories.game') }), on: true }
    if (told.known && !addon?.here && who) return { head: t('app.ext.notRunning', { addon: name, name: who }), line: t('app.ext.notRunningLine', { edit: t('app.layout.editKey') }) }
    if (offer?.off && who) return { head: t('app.ext.notFor', { name: who }), ...(typeof offer.off === 'string' && { line: offer.off }) }
    if (!shown && offer?.err) return { head: t('app.ext.stopped', { addon: name }), line: t('app.ext.stoppedLine') }
    if (!shown) return { head: t('app.ext.waiting', { addon: name }), line: live ? t('app.ext.waitingLine') : t('app.ext.waitingGame') }
    return shown.blocks.length || shown.missing ? null : { line: offer?.empty ?? t('app.ext.empty') }
  })

  // The clock: a second at a time, and four times a second while a bar that fills with time is there; still with nothing to
  // count, and out of sight.
  let clock = $state(Date.now())
  const old = $derived(!!shown && !nothing?.head && (!live || !!offer?.err || !!shown.held))
  const beat = $derived.by(() => {
    if (!shown || nothing?.head) return 0
    const text = JSON.stringify(shown.blocks)
    return text.includes('"from":') ? 250 : old || /"(ends|since)":/.test(text) ? 1000 : 0
  })
  $effect(() => {
    if (!seen || shut) return
    void shown
    clock = Date.now()
    if (!beat) return
    const timer = setInterval(() => (clock = Date.now()), beat)
    return () => clearInterval(timer)
  })
  const at = $derived(clock - (told.ahead ?? 0)) // as the computer tells it
  const ago = $derived(shown ? span(Math.max(0, Math.round((at - shown.at) / 1000))) : '')
  const say = $derived(!old ? '' : !live ? t('app.ext.fromLink', { time: ago }) : offer?.err ? t('app.ext.fromError', { time: ago, addon: name }) : t('app.ext.fromFight', { time: ago }))
  const foot = $derived([
    shown?.cut && t(shown.cut.what === 'rows' ? 'app.ext.cutRows' : 'app.ext.cutParts', { shown: num(shown.cut.shown), of: num(shown.cut.of), addon: name }),
    shown?.missing && t('app.ext.missing', { count: shown.missing }),
  ].filter(Boolean).join(' '))

  const left = (ends: number): string => run(Math.ceil(ends - at / 1000))
  const part = (p: Progress): number => Math.min(1, Math.max(0, Array.isArray(p) ? p[0] / p[1] : (at / 1000 - p.from) / (p.ends - p.from)))

  // The places: where they lie on the world, how far and which way, as the rows of Now tell it.
  const spotOf = (p: ExtPlace | undefined): { continent: Continent; at: Point } | null => (p ? whereIs(mapsNow(), p) : null)
  const me = $derived(pos && !pos.inst ? whereIs(mapsNow(), pos) : null)
  const spots = $derived((shown?.blocks ?? []).flatMap((b) => (b.type === 'list' ? b.rows.flatMap((r) => spotOf(r.place) ?? []) : [])))
  const NEAR = 24, REACH = 1200 // the nearest asked the way on foot to, and how many yards it is looked for, as in Now
  const walked = feet(() => {
    if (!seen || shut || !me || !spots.length) return null
    const near = spots.filter((s) => s.continent === me.continent).map((s) => ({ at: s.at, yards: wayOf(me.at, s.at).yards })).sort((a, b) => a.yards - b.yards).slice(0, NEAR)
    return { continent: me.continent, from: me.at, to: near.map((s) => s.at), reach: REACH }
  })
  const go = (spot: { continent: Continent; at: Point }, what: Value): void => onplace({ continent: spot.continent, at: spot.at, title: named(what) })

  // Lists and tables that follow each other are held together, for a wide panel to set them side by side.
  const parts = $derived.by(() => {
    const out: Block[][] = []
    const listed = (b: Block | undefined): boolean => b?.type === 'list' || b?.type === 'table'
    for (const b of unfolded(shown?.blocks ?? [], (key) => !!folded[`${id}/${key}`])) {
      if (listed(b) && listed(out.at(-1)?.[0])) out.at(-1)!.push(b)
      else out.push([b])
    }
    return out
  })
  // The rows of one group together, under its name, in the order the groups first come.
  function grouped(rows: ListRow[]): [string | undefined, ListRow[]][] {
    const groups = new Map<string | undefined, ListRow[]>()
    for (const r of rows) {
      const held = groups.get(r.group)
      if (held) held.push(r)
      else groups.set(r.group, [r])
    }
    return [...groups]
  }
  const toned = (tone: string | undefined): string => (!tone ? '' : tone === 'dim' ? 'dim' : `tone ${tone}`)

  // Rows to select (M39-F2): the one selected while it is there, and the row the buttons of a block are for. A row that goes
  // is selected no more, and is again if it comes back.
  const isSelected = (b: ListBlock | TableBlock, r: { key: string }): boolean => selected[`${id}/${b.key}`] === r.key
  const select = (b: ListBlock | TableBlock, r: { key: string }): void => void (selected[`${id}/${b.key}`] = r.key)
  const rowFor = (of: string): ListRow | TableRow | undefined => {
    const from = selectable(shown?.blocks ?? [], of)
    return from && (from.rows as (ListRow | TableRow)[]).find((r) => isSelected(from, r))
  }
  const nameOf = (r: ListRow | TableRow): string => named('what' in r ? r.what : (r.cells[0] ?? '')) || r.key

  // Buttons and boxes (M35-F12): a click goes to the game, which reads every 5 seconds and does nothing in a fight, and the
  // addon says what became of it (told.acts, by the click's t). A button pressed is not pressed again until then; a box shows
  // its new state, faded, until then. Done is said for a moment, not done until the next press.
  const NO_ANSWER = 20_000, NO_ANSWER_FIGHT = 75_000, DONE_FOR = 3000
  type Press = { at: number; on?: boolean; who?: string; t?: number; error?: string } // who: the name of the row it was for
  let pressed = $state<Record<string, Press>>({})
  let tick = $state(Date.now())
  const phaseOf = (p: Press | undefined): { s: 'w' | 'f' | 'd' | 'x'; why?: string } | null => {
    if (!p) return null
    if (p.error) return { s: 'x', why: p.error }
    const got = p.t === undefined ? undefined : told.acts[p.t]
    if (got?.s === 'd' || got?.s === 'x') {
      if (got.s === 'd') return { s: 'd' }
      const why = got.why === 'no' ? (got.say ? t('app.ext.actSays', { addon: name, say: got.say }) : '') : got.why === 'error' ? t('app.ext.actError', { addon: name }) : got.why ? t(`app.ext.act${got.why[0]!.toUpperCase()}${got.why.slice(1)}` as 'app.ext.actFight') : ''
      return { s: 'x', why }
    }
    if (tick - p.at > (got?.s === 'f' ? NO_ANSWER_FIGHT : NO_ANSWER)) return { s: 'x', why: t('app.ext.actNoAnswer') }
    return { s: got?.s ?? 'w' }
  }
  const phases = $derived(Object.fromEntries(Object.entries(pressed).map(([k, p]) => [k, phaseOf(p)])))
  const waiting = (key: string): boolean => phases[key]?.s === 'w' || phases[key]?.s === 'f'
  // A box shows what was asked of it while it waits and once done, until the panel comes again with it; as before when not done.
  const ticked = (i: ExtAction): boolean => {
    const p = pressed[i.key], s = phases[i.key]?.s
    return p?.on !== undefined && s !== 'x' ? p.on : i.on === true
  }
  // Of buttons that are one choice, the one pressed last is lit at once, as a box is ticked; else the one the addon says.
  const lit = (b: Extract<Block, { type: 'actions' }>, i: ExtAction): boolean => {
    const asked = b.pick ? b.items.filter((o) => !o.check && pressed[o.key] && phases[o.key]?.s !== 'x').sort((x, y) => pressed[y.key]!.at - pressed[x.key]!.at)[0] : undefined
    return asked ? asked.key === i.key : i.on === true
  }
  // The clock of the answers, only while one is awaited; done goes after a moment.
  $effect(() => {
    if (!Object.keys(phases).some(waiting)) return
    const timer = setInterval(() => (tick = Date.now()), 1000)
    return () => clearInterval(timer)
  })
  $effect(() => {
    const done = Object.keys(phases).filter((k) => phases[k]?.s === 'd')
    if (!done.length) return
    const timer = setTimeout(() => done.forEach((k) => delete pressed[k]), DONE_FOR)
    return () => clearTimeout(timer)
  })
  function press(item: ExtAction, row?: ListRow | TableRow): void {
    if (waiting(item.key)) return
    const on = item.check ? !item.on : undefined
    const p: Press = { at: (tick = Date.now()), ...(on !== undefined && { on }), ...(row && { who: nameOf(row) }) }
    pressed[item.key] = p
    void window.twinmap.extAct({ id, k: item.key, ...(on !== undefined && { on }), ...(row && { r: row.key }) }).then((r) => {
      if (pressed[item.key]?.at === p.at) pressed[item.key] = { ...p, ...('error' in r ? { error: r.error } : { t: r.t }) }
    })
  }

  const wordsOf = (i: ExtAction): string => (pressed[i.key]?.who === undefined ? i.label : t('app.ext.rowAct', { name: pressed[i.key]!.who!, label: i.label }))

  // A table wider than the panel scrolls sideways under its first column, which stays.
  function wide(node: HTMLElement): { destroy: () => void } {
    const table = node.firstElementChild as HTMLElement
    const seen = new ResizeObserver(() => node.classList.toggle('many', table.offsetWidth > node.clientWidth))
    seen.observe(node)
    seen.observe(table)
    return { destroy: () => seen.disconnect() }
  }
</script>

{#snippet val(v: Value)}<ExtValue {v} {at} onplace={(spot, title) => onplace({ ...spot, title })} />{/snippet}

{#snippet icon(v: Value | undefined)}
  {@const src = iconOf(v)}
  {#key src}{#if src}<img class="ico" {src} alt="" loading="lazy" onerror={(e) => e.currentTarget.setAttribute('style', 'visibility: hidden')} />{/if}{/key}
{/snippet}

<!-- The title of a list or a table folds it, as the bands of Now. -->
{#snippet heading(b: ListBlock | TableBlock)}
  {@const what = `${id}/${b.key}`}
  {#if b.title}
    <h3 class="lt"><button aria-expanded={!folded[what]} onclick={() => fold(what)}><span>{b.title}</span><span class="n">{num(b.rows.length)}</span><Glyph name={folded[what] ? 'plus' : 'minus'} size={12} /></button></h3>
  {/if}
{/snippet}

<!-- A row to select is the label of a radio button not seen: the arrow keys and a screen reader know it as one of a few. -->
{#snippet radio(b: ListBlock | TableBlock, r: { key: string }, name: string)}
  <input type="radio" name="{id}/{b.key}" checked={isSelected(b, r)} aria-label={name} onchange={() => select(b, r)} />
{/snippet}

{#snippet row(b: ListBlock, r: ListRow, pictures: boolean)}
  {@const spot = spotOf(r.place)}
  {@const way = spot && me && spot.continent === me.continent ? wayOf(me.at, spot.at) : null}
  <svelte:element
    this={b.select ? 'label' : spot ? 'button' : 'div'}
    role={spot && !b.select ? 'button' : undefined}
    class="xr {toned(r.tone)} t-{r.note ? 'note' : r.value !== undefined ? 'end' : 'nm'}"
    class:done={r.done}
    class:ic={pictures}
    class:go={spot || b.select}
    class:sel={b.select && isSelected(b, r)}
    onclick={spot && !b.select ? () => go(spot, r.what) : undefined}
    use:itemTip={{ item: itemOf(r.what), n: r.count }}
  >
    {#if b.select}{@render radio(b, r, nameOf(r))}{/if}
    {#if pictures}{#if iconOf(r.what)}{@render icon(r.what)}{:else}<span class="ico"></span>{/if}{/if}
    <span class="main">
      <span class="nm"><span class="w">{@render val(r.what)}</span>{#if r.count !== undefined}<span class="times">x{num(r.count)}</span>{/if}</span>
      {#if r.note}<span class="note">{r.note}</span>{/if}
    </span>
    <span class="end" class:two={(way || (b.select && spot)) && r.value !== undefined}>
      {#if r.progress}<span class="of val">{#if Array.isArray(r.progress)}<b>{num(r.progress[0])}</b> / {num(r.progress[1])}{:else}{left(r.progress.ends)}{/if}</span>{/if}
      {#if r.value !== undefined}<span class="val">{@render val(r.value)}</span>{/if}
      {#if r.done}<span class="tick"><Glyph name="check" /></span>{/if}
      {#if b.select && spot}
        <!-- The row selects, so the way there is a button of its own. -->
        <button class="way own" title={t('app.ext.toPlace', { name: nameOf(r) })} aria-label={t('app.ext.toPlace', { name: nameOf(r) })} onclick={() => go(spot, r.what)}>{#if way}{distance(walked.yards(spot.at) ?? way.yards)} <Glyph name="direction" size={12} turn={way.turn} />{:else}<Glyph name="pin" size={13} />{/if}</button>
      {:else if way && spot}<span class="way">{distance(walked.yards(spot.at) ?? way.yards)} <Glyph name="direction" size={12} turn={way.turn} /></span>{/if}
    </span>
    {#if r.progress && !r.done}<i class="fill" style:--v="{100 * part(r.progress)}%"></i>{/if}
  </svelte:element>
{/snippet}

{#snippet block(b: Block)}
  {#if b.type === 'heading' && b.fold && b.key !== undefined}
    {@const what = `${id}/${b.key}`}
    <h3 class="heading folds"><button aria-expanded={!folded[what]} onclick={() => fold(what)}><span>{b.text}</span><Glyph name={folded[what] ? 'plus' : 'minus'} size={14} /></button></h3>
  {:else if b.type === 'heading'}
    <h3 class="heading">{b.text}</h3>
  {:else if b.type === 'text'}
    <p class="text {toned(b.tone)}">{b.text}</p>
  {:else if b.type === 'stats'}
    <div class="stats">
      {#each b.items as s, i (i)}
        <div class={toned(s.tone)}><span title={s.label}>{s.label}</span><b>{@render val(s.value)}</b>{#if s.note}<small>{s.note}</small>{/if}</div>
      {/each}
    </div>
  {:else if b.type === 'progress'}
    <div class="prog {toned(b.tone)}">
      <p use:itemTip={{ item: itemOf(b.what) }}>{@render icon(b.what)}<span>{@render val(b.what)}</span><span class="num">{#if Array.isArray(b.progress)}{num(b.progress[0])} <span class="of">/ {num(b.progress[1])}</span>{:else}{left(b.progress.ends)}{/if}</span></p>
      <progress class="bar" max="1" value={part(b.progress)}></progress>
      {#if b.note}<small>{b.note}</small>{/if}
    </div>
  {:else if b.type === 'actions'}
    {@const buttons = b.items.filter((i) => !i.check)}
    {@const row = b.row === undefined ? undefined : rowFor(b.row)}
    <div class="acts">
      {#if b.row !== undefined}
        {@const [before, after] = t('app.ext.rowFor', { name: '\n' }).split('\n')}
        <p class="whom">{#if row}{before}<b>{nameOf(row)}</b>{after}{:else}{t('app.ext.rowFirst')}{/if}</p>
      {/if}
      {#if b.pick && buttons.length}
        <div class="pick" role="group">
          {#each buttons as i (i.key)}
            <button aria-pressed={lit(b, i)} aria-busy={waiting(i.key)} title={i.label} onclick={() => lit(b, i) || press(i)}>{i.label}</button>
          {/each}
        </div>
      {:else}
        {#each buttons as i (i.key)}
          <button class="btn" disabled={b.row !== undefined && !row} aria-pressed={i.on} aria-busy={waiting(i.key)} onclick={() => press(i, row)}>{i.label}</button>
        {/each}
      {/if}
      {#each b.items.filter((i) => i.check) as i (i.key)}
        <label class="choice"><input type="checkbox" class="check" class:wait={waiting(i.key)} checked={ticked(i)} onclick={(e) => waiting(i.key) && e.preventDefault()} onchange={() => press(i)} />{i.label}</label>
      {/each}
      {#each b.items as i (i.key)}
        {@const ph = phases[i.key]}
        {#if ph}
          <p class="said {ph.s === 'd' ? 'good' : ph.s === 'x' ? 'bad' : ''}" role="status">
            {#if ph.s === 'd'}<Glyph name="check" size={13} />{:else if ph.s === 'x'}<Glyph name="info" size={13} />{/if}
            <span>{ph.s === 'w' ? t('app.ext.actSent') : ph.s === 'f' ? t('app.ext.actFightWait') : ph.s === 'd' ? t('app.ext.actDone', { label: wordsOf(i) }) : t('app.ext.actNotDone', { label: wordsOf(i), why: ph.why ?? '' }).trim()}</span>
          </p>
        {/if}
      {/each}
    </div>
  {:else}
    {@render heading(b)}
    {#if !(b.title && folded[`${id}/${b.key}`])}
      {#if !b.rows.length}
        <p class="nothing">{b.empty ?? t('app.ext.empty')}</p>
      {:else if b.type === 'list'}
        {@const pictures = b.rows.some((r) => iconOf(r.what))}
        {#each grouped(b.rows) as [group, rows] (group ?? '')}
          {#if group}<h4 class="group">{group}</h4>{/if}
          {#each rows as r (r.key)}{@render row(b, r, pictures)}{/each}
        {/each}
      {:else}
        {@const texts = b.columns.map((_, i) => i === 0 || typeof b.rows[0]!.cells[i] === 'string')}
        <div class="tw" use:wide>
          <table>
            <thead><tr>{#each b.columns as c, i (i)}<th class:l={texts[i]}>{c.title}</th>{/each}</tr></thead>
            <tbody>
              {#each b.rows as r (r.key)}
                <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions: the keys go to the radio button in its first cell -->
                <tr class={toned(r.tone)} class:go={b.select} class:sel={b.select && isSelected(b, r)} onclick={b.select ? (e) => (e.target as Element).closest('button') || select(b, r) : undefined}>{#each b.columns as _, i (i)}{@const v = r.cells[i]}<td class:l={texts[i]} use:itemTip={{ item: itemOf(v) }}>{#if b.select && i === 0}{@render radio(b, r, nameOf(r))}{/if}{@render icon(v)}{#if v !== undefined}{@render val(v)}{/if}</td>{/each}</tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    {/if}
  {/if}
{/snippet}

{#snippet band()}
  <span class="t" {title}>{title}</span>
  <span class="from" title={name}><Glyph name="plug" size={13} /><span>{name}</span></span>
{/snippet}

<section class="ext surface" class:folds aria-label="{title}, {name}">
  <h2 class="band">
    {#if folds}<button class="whole" aria-expanded={!shut} onclick={() => fold(id)}>{@render band()}<Glyph name={shut ? 'plus' : 'minus'} size={14} /></button>{:else}{@render band()}{/if}
  </h2>
  {#if !shut}
    {#if say}<p class="say" role="status"><Glyph name="info" size={13} /><span>{say}</span></p>{/if}
    <div class="body">
      {#if nothing}
        <div class="nothing">
          {#if nothing.head}<b>{nothing.head}</b>{/if}
          {nothing.line ?? ''}
          {#if nothing.on}<div><button class="btn" onclick={() => void window.twinmap.extTurn(addonOf(id), true)}>{t('app.ext.turnOn')}</button></div>{/if}
        </div>
      {:else}
        {#each parts as part, i (i)}
          {#if part.length > 1}
            <div class="pair">{#each part as b, j (j)}<section>{@render block(b)}</section>{/each}</div>
          {:else}{@render block(part[0]!)}{/if}
        {/each}
      {/if}
    </div>
    {#if foot && !nothing?.head}<p class="say foot"><Glyph name="info" size={13} /><span>{foot}</span></p>{/if}
  {/if}
</section>

<style>
  /* Only variables of the themes, so that a theme to come draws the panels too; the widths are read from the panel itself. */
  .ext {
    container: ext / inline-size;
    position: relative;
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    text-align: left;
  }
  .ext.folds {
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

  /* The title and whose it is: always there, the list scrolls under it. The addon's name is never cut to nothing. */
  .band,
  .whole {
    flex: none;
    gap: 10px;
  }
  .ext > h2.band::before {
    margin-right: 0;
  }
  .whole {
    display: flex;
    align-items: center;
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
  .t {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .from {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 5px;
    flex: 0 1 auto;
    min-width: 72px;
    max-width: 46%;
    margin-left: auto;
    font: var(--t-small);
    letter-spacing: 0;
    text-transform: none;
    color: var(--text-dim);
    text-shadow: none;
  }
  .from > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* A line about the panel itself: old data under the title, what is left out at the foot. */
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
  .say.foot {
    color: var(--text-dim);
    box-shadow: inset 0 1px 0 var(--glint-14);
  }
  .nothing {
    margin: 0;
    padding: 12px 16px;
    color: var(--text-dim);
    text-wrap: pretty;
    overflow-wrap: anywhere;
  }
  .nothing b {
    display: block;
    margin-bottom: 4px;
    font: var(--t-title);
    color: var(--gold-pale);
  }
  .nothing .btn {
    margin-top: 10px;
  }

  /* A heading, and the title of a list or a table. */
  .heading {
    margin: 0;
    padding: 10px 16px 2px;
    font: var(--t-title);
    color: var(--gold);
    overflow-wrap: anywhere;
  }
  .heading.folds {
    padding: 0;
    border-bottom: 1px solid var(--glint-14);
  }
  .heading.folds button {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 10px 16px 4px;
    border: 0;
    background: none;
    font: inherit;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  .heading.folds span {
    flex: 1;
    min-width: 0;
  }
  .heading.folds :global(svg) {
    flex: none;
    color: var(--text-dim);
  }
  .lt {
    margin: 0;
    border-bottom: 1px solid var(--glint-14);
  }
  .lt button {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 10px 16px 3px;
    border: 0;
    background: none;
    font: 600 13px/17px var(--font);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    text-align: left;
    color: var(--gold);
    cursor: pointer;
  }
  .lt button > :first-child {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .lt button > :global(svg) {
    color: var(--text-dim);
  }
  .lt button:focus-visible,
  .heading.folds button:focus-visible,
  .whole:focus-visible,
  .xr:focus-visible {
    outline-offset: -2px;
  }
  .lt .n {
    margin-left: auto;
    font: var(--t-small);
    letter-spacing: 0;
    color: var(--text-dim);
  }
  .group {
    margin: 0;
    padding: 6px 16px 0;
    font: var(--t-small);
    color: var(--gold);
    opacity: 0.85;
  }
  /* Buttons on a line, going on to the next when they do not fit; the boxes one under the other; what a click is doing under them. */
  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: calc(8px - var(--dense) * 3px) 16px;
  }
  .acts .btn {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  /* One choice of a few: joined, as the 2D and 3D of the map. In a narrow panel the names are cut. */
  .pick {
    display: inline-flex;
    min-width: 0;
    max-width: 100%;
    height: 28px;
    border: 1px solid var(--btn-edge);
    border-radius: 4px;
    background: linear-gradient(var(--ink), var(--stone-800));
    box-shadow:
      inset 0 0 0 1px var(--bronze-700),
      inset 0 2px 4px var(--ink),
      0 2px 4px var(--shade-dd);
  }
  .pick button {
    min-width: 0;
    padding: 0 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    border: 0;
    border-radius: 3px;
    background: none;
    font: var(--t-label);
    color: var(--text-dim);
    text-shadow: var(--engrave);
    cursor: pointer;
  }
  .pick button:hover {
    color: var(--gold);
  }
  .pick button[aria-pressed='true'] {
    color: var(--gold-pale);
    background: linear-gradient(var(--red-top), var(--red-mid) 55%, var(--red-low));
    box-shadow:
      inset 0 1px 0 var(--btn-shine),
      inset 0 0 0 1px var(--bronze-400),
      inset 0 -6px 8px var(--shade-55),
      0 1px 3px var(--ink);
  }
  .whom {
    flex-basis: 100%;
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font: var(--t-small);
    color: var(--text-dim);
  }
  .whom b {
    font-weight: 600;
    color: var(--text);
  }
  .acts .choice {
    flex-basis: 100%;
    min-width: 0;
    height: calc(26px - var(--dense) * 4px);
  }
  .acts .check.wait {
    opacity: 0.55;
  }
  .said {
    flex-basis: 100%;
    display: flex;
    align-items: baseline;
    gap: 6px;
    margin: 0;
    font: var(--t-small);
    color: var(--text-dim);
    overflow-wrap: anywhere;
  }
  .said :global(svg) {
    flex: none;
    align-self: center;
  }
  .said.good {
    color: var(--done);
  }
  .said.bad {
    color: var(--warn);
  }
  .text {
    margin: 0;
    padding: 6px 16px;
    text-wrap: pretty;
    white-space: pre-line;
    overflow-wrap: anywhere;
  }

  .stats {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    padding: calc(8px - var(--dense) * 3px) 16px;
  }
  .stats div {
    min-width: 72px;
    max-width: 100%;
  }
  .stats div > span {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    font: var(--t-small);
    color: var(--text-dim);
    white-space: nowrap;
  }
  .stats b {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    font: 600 calc(19px - var(--dense) * 3px) / calc(24px - var(--dense) * 4px) var(--font);
    white-space: nowrap;
  }
  .stats small {
    display: block;
    font: var(--t-small);
    color: var(--text-off);
  }

  .prog {
    padding: calc(8px - var(--dense) * 3px) 16px;
  }
  .prog p {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 5px;
  }
  .prog p > span:not(.num) {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .prog .num {
    margin-left: auto;
    white-space: nowrap;
  }
  .prog small {
    display: block;
    margin-top: 4px;
    font: var(--t-small);
    color: var(--text-dim);
  }

  .ico {
    flex: none;
    width: calc(24px - var(--dense) * 4px);
    height: calc(24px - var(--dense) * 4px);
    border-radius: 3px;
  }
  img.ico {
    box-shadow:
      0 0 0 1px var(--ink),
      0 0 0 2px var(--bronze-700);
  }
  td .ico,
  .prog .ico {
    width: 18px;
    height: 18px;
    vertical-align: -4px;
  }
  td .ico {
    margin-right: 8px;
  }

  /* A row of a list: what, its note under it (beside it where the panel is wide), what it is worth at the right. */
  .xr {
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
  .xr.go {
    cursor: pointer;
  }
  .xr:hover {
    background: var(--glint-0f);
  }
  /* A row to select, and the one selected: the sign of the chosen row of Now (ui.css). */
  .xr > input,
  td > input {
    position: absolute;
    margin: 0;
    opacity: 0;
    pointer-events: none;
  }
  tr.go {
    cursor: pointer;
  }
  .xr.sel,
  tbody tr.sel {
    background: #ffffff1a;
  }
  .xr.sel::after,
  tr.sel td:first-child::after {
    content: '';
    position: absolute;
    left: 6px;
    top: calc(50% - 2.5px);
    width: 5px;
    height: 5px;
    rotate: 45deg;
    background: var(--current);
  }
  .xr:has(> input:focus-visible),
  tr:has(> td > input:focus-visible) {
    outline: 2px solid var(--gold-pale);
    outline-offset: -2px;
  }
  .main {
    flex: 1;
    min-width: 0;
  }
  .nm {
    display: flex;
  }
  .w,
  .note {
    display: block;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .note {
    font: var(--t-small);
    color: var(--text-dim);
  }
  .times {
    flex: none;
    margin-left: 5px;
    color: var(--text-dim);
  }
  .end {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    max-width: 60%;
    white-space: nowrap;
  }
  .end > .val {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .of {
    color: var(--text-dim);
  }
  .of b {
    font-weight: 500;
    color: var(--text);
  }
  .way {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    min-width: 72px;
    color: var(--text);
  }
  .way.own {
    padding: 2px 6px;
    margin-right: -6px;
    border: 0;
    border-radius: 4px;
    background: none;
    box-shadow: inset 0 0 0 1px var(--glint-14);
    font: inherit;
    cursor: pointer;
  }
  .way.own:hover {
    background: var(--glint-14);
    color: var(--gold-pale);
  }
  .fill {
    position: absolute;
    left: 16px;
    right: 16px;
    bottom: 0;
    height: 2px;
    background: var(--glint-14);
  }
  .ic .fill {
    left: calc(50px - var(--dense) * 4px);
  }
  .fill::before {
    content: '';
    display: block;
    width: var(--v);
    height: 100%;
    background: var(--bronze-400);
  }
  /* The themes that draw a bar in the accent (their .bar) draw this one so too. */
  :global(:root:not([data-theme='twinmap'])[data-theme]) .fill::before {
    background: var(--accent);
  }
  .xr.done .nm,
  .xr.done .nm :global(*) {
    color: var(--text-dim) !important;
  }
  .xr.done .ico {
    filter: grayscale(0.6) brightness(0.8);
  }
  .tick {
    display: inline-flex;
    color: var(--done);
  }
  @container ext (max-width: 300px) {
    .end.two {
      flex-wrap: wrap;
      gap: 0 8px;
      max-width: 110px;
    }
    .end.two .way {
      flex-basis: 100%;
    }
  }
  @container ext (min-width: 420px) {
    .main {
      display: flex;
      align-items: baseline;
      gap: 12px;
    }
    .nm {
      flex: 0 1 auto;
      min-width: 0;
    }
    .note {
      flex: 1 1 0;
      min-width: 30%;
    }
  }

  .tw {
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font: var(--t-body);
  }
  th {
    padding: 6px 8px 3px;
    font: var(--t-small);
    color: var(--text-dim);
    text-align: right;
    white-space: nowrap;
  }
  td {
    height: calc(28px - var(--dense) * 5px);
    padding: 0 8px;
    text-align: right;
    white-space: nowrap;
  }
  tr > :first-child {
    padding-left: 16px;
    text-align: left;
  }
  tr > :last-child {
    padding-right: 16px;
  }
  td:first-child {
    position: relative;
    max-width: 0;
    width: 99%;
    min-width: 120px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .l {
    text-align: left;
  }
  tbody tr:hover {
    background: var(--glint-0f);
  }
  .tw:global(.many) td:first-child,
  .tw:global(.many) th:first-child {
    position: sticky;
    left: 0;
    z-index: 1;
    width: 132px;
    min-width: 132px;
    max-width: 132px;
    background: color-mix(in srgb, var(--stone-800), var(--stone-900));
    box-shadow: 6px 0 8px -6px var(--shade-cc);
  }
  .tw:global(.many) tr.sel td:first-child {
    background: color-mix(in srgb, #fff 10%, color-mix(in srgb, var(--stone-800), var(--stone-900)));
  }
  .tw:global(.many) table {
    width: max-content;
    min-width: 100%;
  }

  /* A wide panel: lists and tables that follow each other stand side by side. */
  .pair {
    display: contents;
  }
  @container ext (min-width: 640px) {
    .pair {
      display: block;
      columns: 2;
      column-gap: 0;
      column-rule: 1px solid var(--glint-14);
    }
    .pair > section {
      break-inside: avoid;
    }
  }

  /* The tones: a meaning, on the note where there is one, else on what is said at the right, else on the name; and a bar at
     the left edge. The name of an item keeps the colour of its quality. */
  .good {
    --tone: var(--done);
  }
  .warn {
    --tone: var(--warn);
  }
  .bad {
    --tone: var(--objective);
  }
  .accent {
    --tone: var(--accent);
  }
  .text.tone,
  .stats .tone b,
  .prog.tone .num,
  .tone.t-note .note,
  .tone.t-end .val,
  .tone.t-nm .nm {
    color: var(--tone);
  }
  .prog.tone .bar::-webkit-progress-value {
    background: var(--tone);
  }
  .prog.tone .bar::-moz-progress-bar {
    background: var(--tone);
  }
  .xr.tone::before,
  tr.tone td:first-child::before {
    content: '';
    position: absolute;
    left: 0;
    top: 2px;
    bottom: 2px;
    width: 3px;
    background: var(--tone);
  }
  .text.dim,
  .dim b {
    color: var(--text-dim);
  }
  .xr.dim .nm,
  .xr.dim .nm :global(*),
  .xr.dim .end,
  tr.dim td,
  tr.dim td :global(*) {
    color: var(--text-dim) !important;
  }
  .xr.dim .note {
    color: var(--text-off);
  }
  tr.dim td :global(.of) {
    color: var(--text-off) !important;
  }
  .xr.dim .ico {
    filter: grayscale(0.6) brightness(0.8);
  }

  /* Under a finger. */
  @media (pointer: coarse) {
    .xr,
    .lt button,
    .heading.folds button {
      min-height: 44px;
    }
    .acts .btn,
    .acts .pick,
    .acts .choice,
    tr.go td {
      height: 44px;
    }
    .way.own {
      height: 40px;
      padding-inline: 10px;
    }
    .acts .btn,
    .acts .pick button {
      padding-inline: 16px;
    }
    .folds .band {
      height: 44px;
    }
  }
</style>
