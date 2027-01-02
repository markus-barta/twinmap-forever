<script lang="ts">
  // The Now column: the next stop of the route, My pins, every quest of the log (the nearest first),
  // and who is near. A click on the title of a band folds it away, and again opens it.
  // Nothing to click to make it work: it composes itself from where the character is.
  // Each block is a section of the frame (M20-F7): in Edit layout its handle takes it out into a panel of its own, where
  // it says what to do in the game while it has nothing to show; its panel closed, it is back in the column.
  import { inApp, TILES } from './web'
  import type { Position } from '../../shared/game'
  import type { GameMap } from '../../shared/maps'
  import { availableRows, lowestFirst, nearbyRows, nearest, questGroups, questListed, questRows, steady, wayOf, whereIs, type NowRow, type PlacelessRow } from '../../shared/now'
  import { questXp, xpDrop, type LogQuest, type QuestPin } from '../../shared/quests'
  import { zoneDifficulty } from '../../shared/zone-levels'
  import { COLOURS } from './look'
  import { bandOf, routeNews, type Route, type Stop } from '../../shared/route'
  import { sendState, type Inbox } from '../../shared/send'
  import type { FixedPin } from '../../shared/services'
  import Band, { fold, folded } from './Band.svelte'
  import Glyph from './Glyph.svelte'
  import Stops from './Stops.svelte'
  import NextStop from './NextStop.svelte'
  import { span, startedBy, type Journey } from '../../shared/journey'
  import { nearestOnFoot } from '../../shared/walk'
  import { feet } from './feet.svelte'
  import type { Place } from '../../shared/death'
  import { savedFrom } from '../../shared/saved'
  import { kept as keptByApp } from './kept.svelte'
  import type { Alert } from '../../shared/ah'
  import type { ExtNotice } from '../../shared/ext'
  import { coins } from '../../shared/items'
  import { distance, num, t } from '../../shared/i18n'
  import { add, frame, PART_DRAG, section, titleOf } from './frame.svelte'
  import { visitor } from './own-character.svelte'
  import { objectives, questList, setQuestList } from './packs.svelte'
  import { under } from './under'

  // onpick: a row was chosen, the map should go there. onpoint: the pointer or the keyboard is on
  // a row (or on none: null), the map should show which pin it is.
  // live: the strip is being read. inbox: the way back to the game. route and its callbacks: the stops, and
  // what the band's buttons do. inGame: the game tells it has this route. onsent: the route went to the game, under this number.
  let {
    pos,
    quests,
    log,
    noQuestieDb = false, // the QuestieDB addon is not in the game: no quest can show, and the Quests block says so
    fixed,
    side,
    xpLevel, // the character's level, for XP: null at the level cap, undefined while it is not known
    level, // the character's level, for the colour of each quest level: undefined while it is not known
    ready,
    live,
    inbox,
    route,
    inGame,
    journey, // the journey Shortest Path or PathLab guides in the game, whoever started it
    back, // dead: where to walk to live again, the corpse or the door of the dungeon it lies in
    met, // alerts on auction prices that were met (M18-F10), until they are removed
    onalerts, // a met alert was clicked: the Alerts of the auction house
    notices = [], // the lines of other addons for Attention (M35-F12), with the name of their addon
    onpick,
    onpoint,
    onsent,
    onskip,
    onarrive,
    onclear,
    onend,
    onremove,
    onmove,
    onstop,
  }: {
    pos: Position | undefined
    quests: QuestPin[]
    log: LogQuest[]
    noQuestieDb?: boolean
    fixed: FixedPin[]
    side?: string
    xpLevel?: number | null
    level?: number
    ready: boolean
    live: boolean
    inbox: Inbox | null
    route: Route
    inGame: boolean
    journey: Journey | null
    back: (Place & { name: string; door: boolean }) | null
    met: Alert[]
    onalerts: () => void
    notices?: (ExtNotice & { addon: string })[]
    onsent: (t: number) => void
    onarrive: () => void
    onend: () => void
    onpick?: (row: NowRow) => void
    onpoint?: (row: NowRow | null) => void
    onskip: () => void
    onclear: () => void
    onremove: (index: number) => void
    onmove: (from: number, to: number) => void
    onstop: (stop: Stop) => void
  } = $props()

  const NEAR = 8 // rows of Nearby
  // ponytail: Nearby is chosen among this many of the nearest as the crow flies, each name on its
  // nearest place so; someone further than all of them as the crow flies and yet nearer on foot is missed.
  const AROUND = 24
  // The yards the one search for the rows walks at most, as it prices them (one and a half off the
  // road): measured at 40 to 60 ms on the thread from Northshire Valley, 80 at 1,500 and 250 at 2,500.
  const REACH = 1200
  const FAR = 20_000 // to the one stop of the band the search is steered, and may go as far as it can

  // The maps of the game, from the folder of the tiles: there once the map is made.
  let maps = $state.raw<GameMap[]>([])
  $effect(() => {
    if (!ready || maps.length) return
    void fetch(`${TILES}/maps.json`)
      .then((answer) => answer.json() as Promise<GameMap[]>)
      .then((list) => (maps = list))
      .catch(() => {})
  })

  // Inside a dungeon the character has no place on a continent: the column is empty there.
  const me = $derived(pos?.inst ? null : whereIs(maps, pos))
  const around = $derived(nearbyRows(maps, quests, fixed, side))
  // A quest's XP for the character, as the pins' tooltips tell it (none at the level cap), and whether it drops soon (xpDrop).
  const xpOf = (row: PlacelessRow): number => (questList.xp && row.reward?.xp && row.reward.level && xpLevel !== null ? (xpLevel === undefined ? row.reward.xp : questXp(row.reward.xp, row.reward.level, xpLevel)) : 0)
  const dropOf = (row: PlacelessRow): 'less' | number | null => (questList.xp && row.reward?.level && xpLevel ? xpDrop(row.reward.level, xpLevel) : null)
  const dropSaid = (row: PlacelessRow): string => {
    const drop = dropOf(row)
    return drop === null ? '' : drop === 'less' ? t('app.now.lessXp') : t('app.now.lessXpAt', { level: drop })
  }

  // A group of the log (a zone) folds away with its quests, and a quest's objectives on their own, as a band does (Band.svelte).
  const stepsOf = (row: PlacelessRow): string => `steps ${row.key}`
  /** How far a quest is, on hover over its row, where the player asked for it: not when its objectives are under it already. */
  const stepsSaid = (row: PlacelessRow): string[] => (!objectives.tips || (objectives.list && !folded[stepsOf(row)]) ? [] : (row.objectives ?? []).map((o) => `- ${o.text}`))

  // The rows are ordered by the way on foot, and tell its yards: asked for all of them at once,
  // the quests of this continent and the nearest around as the crow flies.
  const journal = $derived(me ? questRows(log, quests, maps, me.continent, me.at) : { placed: [], placeless: [] as PlacelessRow[] })
  const crowd = $derived(me ? nearest(around, me.continent, me.at, AROUND) : [])
  const takes = $derived(me ? availableRows(quests, maps, me.zone.area, me.at) : [])
  const walked = feet(() => (me ? { continent: me.continent, from: me.at, to: [...journal.placed.filter((row) => row.continent === me.continent), ...crowd, ...takes].map((row) => row.at), reach: REACH } : null))
  /** The rows of the quests, which come the nearest first, in the order the player chose. */
  const inOrder = <R extends PlacelessRow>(rows: R[]): R[] => (questList.byLevel ? lowestFirst(rows) : rows)
  // Whether there is any quest at all, listed or not.
  const anyQuest = $derived(journal.placed.length + journal.placeless.length + takes.length > 0)
  let questMenu = $state<HTMLElement>()
  // The order of the rows holds for a few seconds; how far and which way follow every reading.
  let here: { rows: NowRow[]; at: number } | null = null
  let near: { rows: NowRow[]; at: number } | null = null
  let taken: { rows: NowRow[]; at: number } | null = null
  let knew = false
  const lists = $derived.by(() => {
    if (!me) return ((here = near = taken = null), { here: [], placeless: [] as PlacelessRow[], near: [], takes: [] })
    // The first answer puts the rows in their order at once, not at the next turn of the few seconds.
    if (walked.known !== knew) (here = near = taken = null), (knew = walked.known)
    const now = Date.now(), from = me.at, continent = me.continent
    const onFoot = (rows: NowRow[]): NowRow[] => nearestOnFoot(rows, (row) => walked.yards(row.at), (row) => wayOf(from, row.at).yards)
    here = steady(here, [...onFoot(journal.placed.filter((row) => row.continent === continent)), ...journal.placed.filter((row) => row.continent !== continent)], now)
    near = steady(near, onFoot(crowd).slice(0, NEAR), now)
    taken = steady(taken, onFoot(takes), now)
    const listed = (row: PlacelessRow): boolean => questListed(questList, row)
    return { here: here.rows.filter(listed), placeless: journal.placeless.filter(listed), near: near.rows, takes: questList.available ? inOrder(taken.rows) : [] }
  })
  // The log in groups, as the game's log heads them, the zone the character is in first.
  const groups = $derived(questGroups<PlacelessRow>([...lists.here, ...lists.placeless], me?.zone.name).map((g) => ({ ...g, rows: inOrder(g.rows) })))
  // My pins, the saved ones (not the temporary), the nearest first and those of the other continent last.
  // Without the character (the game closed) they are all there still, as they were saved.
  // A click takes the map to one, where its label renames it.
  const keptPins = keptByApp('pins', savedFrom)
  const myPins = $derived.by((): NowRow[] => {
    const rows = keptPins.value.flatMap((p, i): NowRow[] => (p.temp ? [] : [{ key: `pin ${i} ${p.name}`, name: p.name, kind: '', tone: 'service', continent: p.continent, at: p.at }]))
    if (!me) return rows
    const far = (row: NowRow): number => (row.continent === me.continent ? wayOf(me.at, row.at).yards : Infinity)
    return rows.sort((a, b) => far(a) - far(b))
  })

  // The next stop of the route: the way to it alone, asked again every few dozen yards.
  const stop = $derived(route.stops[route.next])
  const toStop = feet(() => (me && stop && stop.continent === me.continent ? { continent: me.continent, from: me.at, to: [stop.at], reach: FAR } : null), 40)
  // The route as the game takes it: none while a stop lies in no zone, or nothing is left to walk.
  const news = $derived(routeNews(route, maps, 1))
  async function sendRoute(): Promise<string> {
    const sentAt = Date.now(), answer = await window.twinmap.sendRoute(routeNews(route, maps, sentAt) ?? false)
    if ('error' in answer) return answer.error
    onsent(sentAt)
    return ''
  }
  // A gathering loop starts over: sent once more by itself, by the app's own window alone, and once for each round.
  let sentAgain: Route | null = null
  const canSend = $derived(sendState(live, inbox, news !== null, 'stop').can)
  $effect(() => {
    if (!inApp || !route.again || !canSend || sentAgain === route) return
    sentAgain = route
    void sendRoute()
  })
  // The row chosen last keeps its mark, here and on the map, until another is chosen, it is chosen
  // again, it leaves the lists, or it is let go (clicked, below).
  let chosen = $state<string | null>(null)
  const kept = $derived([...lists.here, ...lists.takes, ...myPins, ...lists.near].find((row) => row.key === chosen) ?? null)
  let over = $state.raw<NowRow | null>(null) // the row under the pointer or the keyboard: it comes first
  $effect(() => onpoint?.(over ?? kept))
  function pick(row: NowRow): void {
    chosen = chosen === row.key ? null : row.key
    if (chosen) onpick?.(row)
  }
  // The mark goes with Escape (not while typing: there Escape is the field's), with a click on the
  // column beside the rows, and with a click on the map: the eye has gone elsewhere. A drag of the
  // map is not a click.
  let down = { x: 0, y: 0 }
  function clicked(e: MouseEvent): void {
    const on = e.target as Element
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return
    if (on.closest('.leaflet-container') || ((on.closest('.now') || on.closest('.block')) && !on.closest('button, .menu'))) chosen = null
  }
  // Attention: what wants doing first. Its one row for now: dead, the way back to life.
  const attention = $derived<NowRow[]>(back ? [{ key: 'death', name: back.name, kind: back.door ? t('app.now.entrance') : t('app.now.corpse'), tone: 'service', continent: back.continent, at: back.at }] : [])
  // The lines of other addons: one with a place shows it on the map at a click; the x hides one until its addon changes its words.
  let shut = $state<Record<string, string>>((() => {
    try {
      return JSON.parse(localStorage.getItem('notices-shut') ?? '{}') as Record<string, string>
    } catch {
      return {}
    }
  })())
  const notes = $derived(notices.filter((n) => shut[n.id] !== n.text).map((n) => ({ n, spot: n.place ? whereIs(maps, n.place) : null })))
  function hide(n: ExtNotice): void {
    shut = { ...Object.fromEntries(Object.entries(shut).filter(([id]) => notices.some((x) => x.id === id))), [n.id]: n.text }
    localStorage.setItem('notices-shut', JSON.stringify(shut))
  }
  const toBack = feet(() => (me && back && back.continent === me.continent ? { continent: me.continent, from: me.at, to: [back.at], reach: FAR } : null), 20)
</script>

<svelte:window
  onkeydown={(e) => e.key === 'Escape' && !(e.target as Element).closest('input, textarea') && (chosen = null)}
  onpointerdown={(e) => (down = { x: e.clientX, y: e.clientY })}
  onclick={clicked}
/>

<!-- In Edit layout, the handle of a block: dragged onto a panel, or clicked to go under the column. -->
{#snippet handle(part: string)}
  {#if frame.editing}<button class="block-pull" draggable="true" title={t('app.layout.pull')} aria-label="{t('app.layout.pull')}: {titleOf(part)}" ondragstart={(e) => e.dataTransfer?.setData(PART_DRAG, part)} onclick={() => add(part)}><Glyph name="layout" size={14} /></button>{/if}
{/snippet}

<!-- A quest's name, before it its level in the game's colour of difficulty for the character, and after it its XP, neither
     cut by the dots of a long name: the XP in the purple of the XP bar when it drops soon or has, and when, on hover over
     the row (dropSaid). -->
{#snippet named(row: PlacelessRow)}
  {@const xp = xpOf(row)}
  {@const q = row.level}
  {#if xp || q}<span class="named">{#if q}<span class="qlevel" style:color={level ? COLOURS.levels[zoneDifficulty([q, q], level)] : undefined}>{q}</span>{/if}<span class="qname">{row.name}</span>{#if xp}<span class="qxp" class:drop={dropOf(row) !== null}>{t('map.pins.rewardXp', { xp: num(xp) })}</span>{/if}</span>{:else}<span>{row.name}</span>{/if}
{/snippet}

<!-- Hides or shows the quests of a group, or the objectives of a quest. -->
{#snippet sign(shut: boolean, does: string, whose: string, turn: () => void)}
  <button class="sign" aria-expanded={!shut} title={does} aria-label="{does}: {whose}" onclick={turn}><Glyph name={shut ? 'plus' : 'minus'} size={10} /></button>
{/snippet}

{#snippet place(row: NowRow)}
  <!-- A place on the other continent has no distance to walk: the row still takes the map there. -->
  <!-- The yards are those on foot where a way is known; the arrow points at the place itself. -->
  <!-- Without the character (only My pins then) there is neither distance nor arrow. -->
  {@const way = me && row.continent === me.continent ? { ...wayOf(me.at, row.at), ...(walked.yards(row.at) === undefined ? {} : { yards: walked.yards(row.at)! }) } : null}
  {@const said = [...stepsSaid(row), dropSaid(row), way || !me ? '' : t('app.now.otherContinent')].filter(Boolean).join('\n')}
  <button class="row" title={said || undefined} aria-current={row.key === chosen} onclick={() => pick(row)} onpointerenter={() => (over = row)} onpointerleave={() => (over = null)} onfocus={() => (over = row)} onblur={() => (over = null)}>
    {@render named(row)}
    <span class="t-{row.tone}">{row.kind}</span>
    <span class="num">{way ? distance(way.yards) : ''}</span>
    {#if way}<Glyph name="direction" size={12} turn={way.turn} />{/if}
  </button>
{/snippet}

{#snippet rows(list: NowRow[])}
  <div class="rows places">
    {#each list as row (row.key)}{@render place(row)}{/each}
  </div>
{/snippet}

<div class="now" data-took={walked.took.toFixed(1)}>
  <div class="block-home"><div class="block surface" use:section={'attention'}>
  {@render handle('attention')}
  <Stops id="attention">
  {#if (attention.length && me) || met.length || notes.length}
    <Band id="attention" text={t('app.now.attention')} />
    {#if !folded.attention}<div class="rows attention">
      {#each met as a (a.t)}
        <button class="row alert" onclick={onalerts}>
          <span><Glyph name="coins" size={14} />{a.name}</span>
          <span>{a.when === 'appears' ? t('app.now.onSale') : a.when === 'below' ? t('app.now.cheaper') : t('app.now.dearer')}</span>
          <span class="num">{a.at === null ? '' : coins(a.at).map(([n, c]) => `${n}${c}`).join(' ')}</span>
        </button>
      {/each}
      {#each notes as { n, spot } (n.id)}
        {@const way = spot && me && spot.continent === me.continent ? wayOf(me.at, spot.at) : null}
        {@const go = spot ? () => pick({ key: n.id, name: n.text, kind: n.addon, tone: 'service', continent: spot.continent, at: spot.at }) : undefined}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex: a button exactly when it has a place to go to -->
        <div class="row note tone-{n.tone ?? ''}" class:go role={go ? 'button' : undefined} tabindex={go ? 0 : undefined} aria-current={n.id === chosen} onclick={go} onkeydown={(e) => go && e.key === 'Enter' && go()}>
          <span title={n.text}>{n.text}</span>
          <span class="whose" title={n.addon}><Glyph name="plug" size={12} /><span>{n.addon}</span></span>
          <span class="num">{way ? distance(way.yards) : ''}</span>
          <span class="end">
            {#if way}<Glyph name="direction" size={12} turn={way.turn} />{/if}
            <button class="x" aria-label="{t('common.close')}: {n.text}" title={t('common.close')} onclick={(e) => (e.stopPropagation(), hide(n))}><Glyph name="close" size={12} /></button>
          </span>
        </div>
      {/each}
      {#each me ? attention : [] as row (row.key)}
        {@const way = row.continent === me!.continent ? { ...wayOf(me!.at, row.at), ...(toBack.yards(row.at) === undefined ? {} : { yards: toBack.yards(row.at)! }) } : null}
        <button class="row" aria-current={row.key === chosen} onclick={() => pick(row)}>
          <span><img src="{TILES}/icons/{back?.door ? 'dungeon' : 'corpse'}.png" alt="" class:swirl={back?.door} />{row.name}</span>
          <span>{row.kind}</span>
          <span class="num">{way ? distance(way.yards) : ''}</span>
          {#if way}<Glyph name="direction" size={12} turn={way.turn} />{/if}
        </button>
      {/each}
    </div>{/if}
  {:else}
    <p class="block-empty"><b>{t('app.now.attention')}</b> {t('app.now.emptyAttention')}</p>
  {/if}
  </Stops>
  </div></div>
  <div class="block-home"><div class="block surface" use:section={'next'}>
  {@render handle('next')}
  <Stops id="next">
  {#if !route.stops.length}<p class="block-empty"><b>{t('map.nextStop.title')}</b> {t('map.nextStop.none')}</p>{/if}
  <NextStop {route} band={bandOf(route, me, live, stop && toStop.yards(stop.at), pos)} sending={sendState(live, inbox, news !== null, 'stop')} {inGame} onsend={sendRoute} {onskip} {onarrive} {onclear} {onend} {onremove} {onmove} onpick={onstop} />
  {#if journey}
    <!-- What Shortest Path or PathLab guides in the game now: its goal and the legs still ahead. -->
    <Band id="game" text={t('app.now.inGame')} count={journey.loading ? undefined : span(journey.left)} />
    {#if !folded.game}<div class="rows placeless legs" role="status">
      {#if journey.loading}
        <div class="row"><span>{t('app.now.finding')}</span></div>
      {:else}
        <div class="row"><span><b>{journey.name}</b></span>{#if startedBy(journey.owner)}<span>{startedBy(journey.owner)}</span>{/if}</div>
        {#each journey.legs as leg, i (i)}
          <div class="row"><span>{leg.text}</span><span class="num">{span(leg.seconds)}</span></div>
        {/each}
        <!-- Where the legs start and end comes from Shortest Path 1.39 and later, through an addon that tells it: without them a flight or a boat has no line. -->
        {#if journey.line === undefined && journey.legs.some((leg) => leg.mode !== 'walk') && !journey.legs.some((leg) => leg.ends || leg.way)}
          <div class="row hint"><span>{t('app.now.updateHint')}</span></div>
        {/if}
      {/if}
    </div>{/if}
  {/if}
  </Stops>
  </div></div>
  <div class="block-home"><div class="block surface" use:section={'pins'}>
  {@render handle('pins')}
  <Stops id="pins">
  {#if myPins.length}
    <Band id="pins" text={t('app.now.pins')} count={myPins.length} />
    {#if !folded.pins}{@render rows(myPins)}{/if}
  {:else}
    <p class="block-empty"><b>{t('app.now.pins')}</b> {t('app.now.emptyPins')}</p>
  {/if}
  </Stops>
  </div></div>
  <div class="block-home"><div class="block surface" use:section={'quests'}>
  {@render handle('quests')}
  <Stops id="quests">
  {#if anyQuest}
    <Band id="quests" text={t('app.now.quests')} count={lists.here.length + lists.placeless.length}>
      <button class="listing" popovertarget="quest-list" title={t('app.now.listing')} aria-label={t('app.now.listing')} onclick={(e) => under(e.currentTarget, questMenu!, 260)}><Glyph name="sliders" size={14} /></button>
    </Band>
    <!-- What the list shows, and its order. -->
    <div class="menu" id="quest-list" popover="auto" role="group" aria-label={t('app.now.listing')} bind:this={questMenu}>
      <div class="group">{t('app.now.order')}</div>
      {#each [false, true] as byLevel (byLevel)}
        <label class="item"><input type="radio" class="check" name="quest-order" checked={questList.byLevel === byLevel} onchange={() => setQuestList({ byLevel })} />{t(byLevel ? 'app.now.lowestFirst' : 'app.now.nearestFirst')}</label>
      {/each}
      <div class="group">{t('app.now.show')}</div>
      {#each [['todo', 'app.now.toDo'], ['handIn', 'app.now.toHandIn'], ['available', 'app.now.availableHere'], ['xp', 'app.now.questXp'], ['onBar', 'app.now.xpOnBar']] as const as [part, name] (part)}
        <label class="item"><input type="checkbox" class="check" checked={questList[part]} onchange={(e) => setQuestList({ [part]: e.currentTarget.checked })} />{t(name)}</label>
      {/each}
    </div>
    {#if !folded.quests}
      {#if !groups.length && !lists.takes.length}<p class="unlisted">{t('app.now.noneListed')}</p>{/if}
      {#if groups.length}<div class="rows places">
        {#each groups as group (group.name ?? '')}
          <!-- The quests in no group come last: under Other when there are groups above them, else under no title. -->
          {@const name = group.name ?? (groups.length > 1 ? t('app.now.otherQuests') : null)}
          <!-- A group folds only where the player asked for the objectives, as its sign shows only then; those under no title have no sign. -->
          {@const shutAway = objectives.list && name !== null && !!folded[`group ${group.name ?? ''}`]}
          {#if name !== null}<h3 class="group"><span>{name}</span><span class="count">{group.rows.length}</span>{#if objectives.list}{@render sign(shutAway, t(shutAway ? 'app.now.showQuests' : 'app.now.hideQuests'), name, () => fold(`group ${group.name ?? ''}`))}{/if}</h3>{/if}
          {#each shutAway ? [] : group.rows as row (row.key)}
            <!-- In the log with no place on the map (in a dungeon, or one Questie cannot place): told, not for clicking. -->
            {#if 'at' in row}{@render place(row as NowRow)}{:else}<div class="row still" title={[...stepsSaid(row), dropSaid(row)].filter(Boolean).join('\n') || undefined}>{@render named(row)}<span class="t-{row.tone}">{row.kind}</span></div>{/if}
            <!-- Its objectives, where the player asked for them: the sign at the end of the row hides those of a quest of no interest. -->
            {#if objectives.list && row.objectives?.length}
              {@const shut = !!folded[stepsOf(row)]}
              <div class="steps">{@render sign(shut, t(shut ? 'app.now.showObjectives' : 'app.now.hideObjectives'), row.name, () => fold(stepsOf(row)))}</div>
              {#each shut ? [] : row.objectives as o, i (i)}<div class="row small" class:done={o.done}><span title={o.text}>{o.text}</span></div>{/each}
            {/if}
          {/each}
        {/each}
      </div>{/if}
      {#if lists.takes.length}
        <!-- Available here: the quests to take in this zone, folded on their own. -->
        <button class="sub" aria-expanded={!folded.takes} onclick={() => fold('takes')}>
          {t('app.now.availableHere')}
          <span class="count">{lists.takes.length}</span>
          <Glyph name={folded.takes ? 'plus' : 'minus'} size={14} />
        </button>
        {#if !folded.takes}{@render rows(lists.takes)}{/if}
      {/if}
    {/if}
  {:else if noQuestieDb}
    <p class="block-empty said"><b>{t('app.now.quests')}</b> {t('app.now.noQuestieDb')} <button class="btn" onclick={() => window.twinmap.openCurseForge('questie')}>{t('app.map.getAddon')}</button></p>
  {:else if visitor.own?.missing.includes('quests')}
    <p class="block-empty said"><b>{t('app.now.quests')}</b> {t('app.visitor.missing')}</p>
  {:else if visitor.own && !visitor.own.quests}
    <p class="block-empty"><b>{t('app.now.quests')}</b></p>
  {:else}
    <p class="block-empty"><b>{t('app.now.quests')}</b> {t('app.now.emptyQuests')}</p>
  {/if}
  </Stops>
  </div></div>
  <div class="block-home"><div class="block surface" use:section={'nearby'}>
  {@render handle('nearby')}
  <Stops id="nearby">
  {#if lists.near.length}
    <Band id="near" text={t('app.now.nearby')} />
    {#if !folded.near}{@render rows(lists.near)}{/if}
  {:else}
    <p class="block-empty"><b>{t('app.now.nearby')}</b> {t('app.now.emptyNearby')}</p>
  {/if}
  </Stops>
  </div></div>
  <p class="allout">{t('app.now.allOut')}</p>
</div>

<style>
  .now {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  /* Once every block of Now is in a panel of its own, the column says so. The blocks' own rules are in ui.css. */
  .allout {
    display: none;
    margin: 0;
    padding: 12px 16px;
    color: var(--text-dim);
    text-wrap: pretty;
  }
  .now:not(:has(:global(.block))) > .allout {
    display: block;
  }
  /* More room above a title than under it: the band belongs to its own rows. */
  .rows {
    padding: 6px 0 16px;
  }
  /* The kind and the distance are as wide as their longest text in the list, never less than in English: in a longer
     language they push the names, which end with dots, and stay in line from row to row. The narrow tracks at the two
     ends, with the gaps, are the rows' own margins. */
  .places {
    display: grid;
    grid-template-columns: 8px minmax(0, 1fr) minmax(56px, max-content) minmax(60px, max-content) 12px 8px;
    column-gap: 8px;
  }
  .places > .row {
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    padding: 0;
  }
  .places > .row > :first-child {
    grid-column: 2;
  }
  /* The sign that hides or shows what is under a row is at the end of its row, past the arrow. A quest's takes no place of its own among the rows. */
  .steps {
    position: relative;
    grid-column: 1 / -1;
    height: 0;
  }
  .sign {
    position: absolute;
    right: 0;
    bottom: 0;
    display: grid;
    place-items: center;
    width: 16px;
    height: calc(26px - var(--dense) * 5px);
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-dim);
    cursor: pointer;
  }
  .sign:hover {
    color: var(--text);
  }
  .sign:focus-visible {
    outline-offset: -2px;
  }
  /* An objective under its quest: the whole width, as it has no way of its own. */
  .places > .row.small > :first-child {
    grid-column: 2 / -2;
    padding-left: 22px; /* under the name, past the level */
  }
  .named {
    display: flex;
    align-items: baseline;
    gap: 6px;
  }
  /* The button of what the list shows, at the end of its title. */
  .listing {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    margin: 0 -5px 0 6px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-dim);
    cursor: pointer;
  }
  .listing:hover {
    color: var(--gold);
  }
  .unlisted {
    margin: 0;
    padding: 10px 16px 14px;
    color: var(--text-dim);
    text-wrap: pretty;
  }
  .qname {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .qlevel {
    flex: none;
    min-width: 2ch;
    font-variant-numeric: tabular-nums;
    color: var(--text-dim);
  }
  .qxp {
    flex: none;
    font: var(--t-small);
    color: var(--text-dim);
  }
  .qxp.drop {
    color: var(--xp-top);
  }
  /* The legs of the journey follow its title as one list. A quest with no place is not for clicking. */
  .rows:has(+ .placeless) {
    padding-bottom: 0;
  }
  .placeless {
    padding-top: 0;
  }
  .placeless .row,
  .row.still {
    cursor: default;
  }
  /* A group of the log: its header as the game words it, and how many quests are under it. */
  h3.group {
    position: relative;
    grid-column: 1 / -1;
    display: flex;
    align-items: baseline;
    height: 24px;
    margin: 0;
    padding: 6px 16px 0;
    font: var(--t-small);
    color: var(--gold);
    opacity: 0.85;
  }
  h3.group:first-child {
    height: 18px;
    padding-top: 0;
  }
  h3.group .sign {
    height: 18px;
  }
  h3.group .count {
    margin-left: auto;
    color: var(--text-dim);
  }
  /* Available here: a title of its own under the log, smaller than a band, folded by a click. */
  .sub {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    height: 26px;
    padding: 0 16px;
    border: 0;
    border-top: 1px solid var(--glint-14);
    background: none;
    font: var(--t-body);
    color: var(--gold);
    cursor: pointer;
  }
  .sub .count {
    margin-left: auto;
    color: var(--text);
  }
  /* A leg of the journey: its words, and its time at the right edge. */
  .legs .row {
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .legs .row > :last-child:not(:first-child) {
    color: var(--text-dim);
    white-space: nowrap;
  }
  /* The hint is read whole: it goes on to a second line rather than being cut. */
  .legs .hint {
    height: auto;
    padding-block: 3px;
  }
  .legs .hint span {
    color: var(--text-dim);
    white-space: normal;
  }
  .attention img {
    height: 16px;
    margin-right: 6px;
    vertical-align: -3px;
  }
  .attention .alert :global(svg) {
    margin-right: 6px;
    vertical-align: -2px;
    color: var(--gold);
  }
  .attention img.swirl {
    height: 22px;
    margin: -3px 3px -3px -3px;
  }
  .attention .row > :nth-child(2) {
    color: var(--text-dim);
  }
  /* A line of another addon: its words, whose it is with the plug, the way there when it has a place; the x on hover. */
  .attention .note {
    grid-template-columns: minmax(0, 1fr) minmax(0, max-content) 60px 12px;
    cursor: default;
  }
  .attention .note.go {
    cursor: pointer;
  }
  .attention .whose {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: 120px;
    overflow: hidden;
    font: var(--t-small);
    white-space: nowrap;
  }
  .attention .whose > span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .attention .note .end {
    display: grid;
    place-items: center;
  }
  .attention .note .end > :global(*) {
    grid-area: 1 / 1;
  }
  .attention .x {
    display: grid;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-dim);
    cursor: pointer;
    visibility: hidden;
  }
  .attention .note:hover .x,
  .attention .note:focus-within .x {
    visibility: visible;
  }
  .attention .note:hover .end > :global(svg) {
    visibility: hidden;
  }
  .attention .x:hover {
    color: var(--text);
  }
  .attention .tone-good > :first-child {
    color: var(--done);
  }
  .attention .tone-warn > :first-child {
    color: var(--warn);
  }
  .attention .tone-bad > :first-child {
    color: var(--objective);
  }
  .attention .tone-accent > :first-child {
    color: var(--accent);
  }
  .attention .tone-dim > :first-child {
    color: var(--text-dim);
  }
  @media (pointer: coarse) {
    .attention .x {
      visibility: visible;
    }
  }
  .placeless .row:hover {
    background: none;
  }
</style>
