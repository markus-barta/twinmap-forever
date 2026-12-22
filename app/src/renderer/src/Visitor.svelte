<script module lang="ts">
  import type { Character } from './demo-character'
  /** Where our server answers for a character (server/src/character.ts); another one for a trial on this computer. */
  const SERVER = (import.meta.env.VITE_CHARACTERS as string | undefined) ?? 'https://api.twinmap.app/character'
  const NAME = 'demo-name', CASTOR = 'demo-castor' // the name kept, in this browser; Castor chosen, in this tab
</script>

<script lang="ts">
  // The box under the name at the start of the top row, in the live demo alone (M32-F4, boards and texts of M32-F2): there
  // the visitor writes the name of a character, our server is asked for it, and the page shows it in place of Castor. It
  // opens by itself on the first visit. The name goes to the server in the body of the request and nowhere else, and is
  // kept in this browser only once its character has come and with the box ticked; the character is never kept.
  import { onMount, tick, untrack } from 'svelte'
  import { t } from '../../shared/i18n'
  import { nameFrom, refusal } from './demo-character'
  import { visitor } from './own-character.svelte'

  // onshow: the character that came; onback: Castor again. Both by demo.ts, which plays the recording.
  let { onshow, onback }: { onshow: (told: Character, signal: AbortSignal) => Promise<void>; onback: () => void } = $props()

  const REGIONS = ['EU', 'US'] as const
  type Asked = { name: string; region: (typeof REGIONS)[number] }
  const kept = (): Asked | null => {
    try {
      const { name, region } = JSON.parse(localStorage.getItem(NAME) ?? 'null') as Asked
      return typeof name === 'string' && nameFrom(name, '') && REGIONS.includes(region) ? { name, region } : null
    } catch {
      return null
    }
  }
  const same = (a: Asked, b: Asked | null): boolean => a.region === b?.region && a.name.toLowerCase() === b.name.toLowerCase()

  let saved = $state(kept())
  let name = $state(''), surname = $state(''), region = $state<Asked['region']>('EU')
  let keep = $state(false)
  let busy = $state('') // the name asked for now
  let wrong = $state<{ why: ReturnType<typeof refusal>; region: string } | null>(null)
  let writing = $state(false) // another name, while a character of the visitor is on show
  let box = $state<HTMLElement>()
  const own = $derived(writing || busy || wrong ? null : visitor.own)

  function remember(asked: Asked | null): void {
    saved = asked
    if (asked) localStorage.setItem(NAME, JSON.stringify(asked))
    else localStorage.removeItem(NAME)
  }

  let asking: AbortController | null = null
  async function ask(asked: Asked): Promise<void> {
    asking?.abort()
    const mine = (asking = new AbortController()), late = setTimeout(() => mine.abort(), 30_000)
    ;((busy = asked.name), (wrong = null))
    let status = 0, told = null as (Character & { error?: string }) | null
    try {
      const r = await fetch(SERVER, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ region: asked.region.toLowerCase(), name: asked.name }), credentials: 'omit', signal: mine.signal })
      told = (await r.json()) as typeof told
      status = r.status
      if (status === 200 && asking === mine) await onshow(told!, mine.signal)
    } catch {
      status = 0 // no answer, or not one that can be read
    }
    clearTimeout(late)
    if (asking !== mine) return // another name since, or Castor
    asking = null
    busy = ''
    if (status === 200) {
      ;((writing = false), (visitor.open = false))
      sessionStorage.removeItem(CASTOR) // a change of language loads the page anew: the question comes back
      remember(keep ? { ...asked, name: visitor.own!.key } : null)
      return
    }
    const why = refusal(status, told?.error)
    if (why === 'none' && same(asked, saved)) remember(null)
    wrong = { why, region: asked.region }
    visitor.open = true
  }

  function submit(e: SubmitEvent): void {
    e.preventDefault()
    const whole = nameFrom(name, surname)
    if (whole) void ask({ name: whole, region })
    else wrong = { why: 'invalid', region }
  }
  function castor(): void {
    asking?.abort()
    asking = null
    ;((busy = ''), (wrong = null), (writing = false))
    if (visitor.own) {
      remember(null)
      keep = false
      onback()
    }
    close()
  }
  const close = (): void => {
    visitor.open = false
  }
  // Shut without a character, here or by a click on the name: the question does not come back by itself in this tab.
  let was = false
  $effect(() => {
    if (was && !visitor.open) untrack(() => {
      if (!visitor.own) sessionStorage.setItem(CASTOR, 'yes')
      if (!busy) ((writing = false), (wrong = null))
    })
    was = visitor.open
  })
  function another(): void {
    ;((writing = true), (name = ''), (surname = ''))
    void tick().then(() => box?.querySelector('input')?.focus())
  }
  // The tick holds at once for the character on show; for a name still to ask, once its character comes.
  function ticked(): void {
    if (!keep) remember(null)
    else if (own) remember({ name: own.key, region: own.region as Asked['region'] })
  }
  // A click anywhere else, or Escape, shuts it; the name in the top row opens and shuts it by itself (Picker.svelte).
  function away(e: PointerEvent): void {
    const at = e.target as Element
    if (visitor.open && !at.closest('.visitor') && !at.closest('.picker')) close()
  }
  function key(e: KeyboardEvent): void {
    if (e.key !== 'Escape' || !visitor.open) return
    close()
    document.querySelector<HTMLElement>('.picker .who')?.focus()
  }

  onMount(() => {
    if (saved) {
      const [first = '', last = ''] = saved.name.split(' ')
      ;((name = first), (surname = last), (region = saved.region), (keep = true))
      void ask(saved)
    } else visitor.open = !sessionStorage.getItem(CASTOR)
  })
</script>

<svelte:window onpointerdowncapture={away} onkeydown={key} />

{#snippet remembered()}
  <label class="choice"><input type="checkbox" class="check" bind:checked={keep} onchange={ticked} disabled={!!busy} />{t('app.visitor.keep')}</label>
{/snippet}

{#if visitor.open}
  <div class="visitor" bind:this={box} role="dialog" aria-label={own ? own.key : t('app.visitor.title')}>
    {#if own}
      <p class="who"><span style:color={own.color}>{own.key}</span><small>{own.line} · {own.region}</small></p>
      {@render remembered()}
      <div class="go">
        <button class="text" onclick={castor}>{t('app.visitor.back')}</button>
        <button class="btn" onclick={another}>{t('app.visitor.another')}</button>
      </div>
      {#if saved}<p class="small">{t('app.visitor.forgets')}</p>{/if}
    {:else}
      <h2>{t('app.visitor.title')}</h2>
      <p>{t('app.visitor.intro')}</p>
      <form onsubmit={submit} autocomplete="off">
        <div class="fields" class:bad={!!wrong}>
          <label>{t('app.visitor.name')}<input type="text" bind:value={name} disabled={!!busy} maxlength="30" autocomplete="off" autocapitalize="words" spellcheck="false" aria-invalid={!!wrong} aria-describedby={wrong ? 'visitor-wrong' : undefined} /></label>
          <label>{t('app.visitor.surname')}<input type="text" bind:value={surname} disabled={!!busy} maxlength="30" autocomplete="off" autocapitalize="words" spellcheck="false" aria-invalid={!!wrong} aria-describedby={wrong ? 'visitor-wrong' : undefined} /></label>
          <div role="group" aria-label={t('app.visitor.region')}>
            <span>{t('app.visitor.region')}</span>
            <span class="seg">{#each REGIONS as r (r)}<button type="button" aria-pressed={region === r} disabled={!!busy} onclick={() => (region = r)}>{r}</button>{/each}</span>
          </div>
        </div>
        <div aria-live="polite">
          {#if busy}<p class="wait"><i></i>{t('app.visitor.asking', { name: busy })}</p>
          {:else if wrong}<p class="wrong" id="visitor-wrong">{t(`app.visitor.${wrong.why}`, { region: wrong.region })}</p>{/if}
        </div>
        {@render remembered()}
        <div class="go">
          <button type="button" class="text" onclick={castor}>{t('app.visitor.castor')}</button>
          <button class="btn" disabled={!!busy}>{t('app.visitor.show')}</button>
        </div>
      </form>
      <p class="small">{t('app.visitor.goes')} <a href="../privacy.html#demo" target="_blank" rel="noopener">{t('app.visitor.privacy')}</a></p>
    {/if}
    <p class="small">{t('app.visitor.source')}</p>
  </div>
{/if}

<style>
  /* Over every panel, under the opening screen. */
  .visitor {
    position: fixed;
    z-index: 2600;
    top: 42px;
    left: 8px;
    width: min(404px, calc(100vw - 16px));
    max-height: calc(100dvh - 50px);
    overflow-y: auto;
    padding: 14px 16px 12px;
    border: 1px solid var(--float-edge);
    background: linear-gradient(var(--float) 0 0), var(--ink); /* nothing of the map through it, under small letters */
    box-shadow:
      0 0 0 1px var(--ink),
      0 6px 16px var(--shade-b3);
    font: var(--t-body);
    color: var(--text);
  }
  h2 {
    margin: 0 0 6px;
    font: 400 18px/22px var(--display);
    color: var(--gold);
  }
  p {
    margin: 0 0 12px;
  }
  .fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
    gap: 10px;
    margin: 0 0 10px;
    font: var(--t-small);
    color: var(--text-dim);
  }
  .fields > * {
    display: grid;
    align-content: end;
    gap: 4px;
  }
  /* 16 px: a phone does not zoom the page on it. */
  .fields input {
    width: 100%;
    height: 32px;
    padding: 0 9px;
    border: 1px solid var(--bronze-700);
    border-radius: 3px;
    background: var(--stone-950);
    box-shadow: inset 0 2px 4px var(--ink);
    font: var(--t-body);
    font-size: 16px;
    color: var(--text);
  }
  .fields input:focus {
    outline: none;
    border-color: var(--bronze-400);
  }
  .bad input {
    border-color: var(--objective);
  }
  .fields :disabled {
    opacity: 0.45;
  }
  .seg {
    display: flex;
    height: 32px;
    border-radius: 3px;
    overflow: hidden;
    box-shadow: inset 0 0 0 1px var(--bronze-600);
  }
  .seg button {
    width: 40px;
    padding: 0;
    border: 0;
    background: none;
    font: var(--t-label);
    color: var(--text-dim);
    cursor: pointer;
  }
  .seg [aria-pressed='true'] {
    background: linear-gradient(var(--stone-500), var(--stone-700));
    box-shadow: inset 0 0 0 1px var(--bronze-400);
    color: var(--gold);
  }
  .wait {
    display: flex;
    align-items: center;
    gap: 10px;
    overflow-wrap: anywhere;
  }
  .wait i {
    flex: none;
    width: 60px;
    height: 6px;
    border: 1px solid var(--bronze-600);
    background: linear-gradient(var(--bronze-400) 0 0) 0 0 / 45% 100% no-repeat var(--stone-950);
    animation: asks 1.2s ease-in-out infinite alternate;
  }
  @keyframes asks {
    to {
      background-position: 100% 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .wait i {
      animation: none;
    }
  }
  .wrong {
    padding-left: 11px;
    border-left: 3px solid var(--objective);
  }
  .choice {
    height: auto;
    margin: 0 0 12px;
  }
  .go {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 0 0 12px;
  }
  .go .btn {
    height: 34px;
    padding: 4px 16px;
    font-size: 16px;
  }
  .text {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: var(--text);
    text-align: left;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }
  .text:hover {
    color: var(--gold);
  }
  .small {
    margin: 0;
    font: var(--t-small);
    color: var(--text-dim);
  }
  .small + .small {
    margin-top: 6px;
    padding-top: 6px;
    border-top: 1px solid var(--glint-14);
  }
  .small a {
    color: var(--gold);
  }
  .who {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0 14px;
    font: 400 18px/22px var(--display);
  }
  .who small {
    font: var(--t-small);
    color: var(--text-dim);
  }
  @media (max-width: 560px) {
    .visitor {
      left: 0;
      width: 100vw;
      max-height: calc(100dvh - 42px);
      border-width: 1px 0;
    }
  }
</style>
