<script lang="ts" module>
  // Where the points of a history go: a slot an hour (24 hours) or a day (7 or 30 days), the last slot the
  // snapshot shown. Only points really collected, joined by one line across the slots with nothing between them.
  import type { History } from '../../shared/ah'

  export const HOUR = 3_600_000
  export const DAY = 86_400_000
  /** The ranges of the chart and their slots: 30 days since the bucket keeps them (M26-F11). */
  const SLOTS = { '24h': 24, '7d': 7, '30d': 30 } as const
  export type Range = keyof typeof SLOTS

  export interface Placed {
    i: number
    at: string
    low: number
    typ: number
    n: number
  }

  export function placed(h: History | null | undefined, range: Range, snapshot: string): Placed[] {
    if (!h) return []
    const slots = SLOTS[range]
    const last = range === '24h' ? Date.parse(snapshot) : Date.parse(snapshot.slice(0, 10))
    const out =
      range === '24h'
        ? h.hours.map(({ at, p }) => ({ i: slots - 1 - Math.round((last - Date.parse(at)) / HOUR), at, low: p[0], typ: p[1], n: p[2] }))
        : h.days.map(({ day, p }) => ({ i: slots - 1 - Math.round((last - Date.parse(day)) / DAY), at: day, low: p[0], typ: p[1], n: p[2] }))
    return out.filter((x) => x.i >= 0 && x.i < slots).sort((a, b) => a.i - b.i)
  }
</script>

<script lang="ts">
  // The chart of the page of an item (M18-F9), read under the pointer (M26-F2, as approved on design/ah2/preview.html):
  // typical and lowest price, how many on sale as bars, over 24 hours, 7 or 30 days. A vertical line and a box on the
  // point nearest the pointer, the finger or the arrow keys; the legend turns a line off and on; dragging across
  // zooms in, a double click or ⟲ shows all of it. A spike on a few pieces stays out of the scale, drawn at the top.
  // The lowest of the houses beside (M26-F3) on the same chart, dashed: on at first, off from the legend.
  // Buying N (M26-F7): a gold dashed line at the price of the dearest lot taken.
  import { priceScale } from '../../shared/ah'
  import { coins } from '../../shared/items'
  import { clock, day, num, t } from '../../shared/i18n'

  // others: the houses beside, Blackwater (k bw) and the other side (k other), with their history. bought: buying N, how many and up to what price.
  // scans: prices from the players' scans (M30), with no typical price where they were too few.
  // range: bound by the page, which fetches the days the range shows.
  let { history, others = [], bought = null, snapshot, now, scans = false, range = $bindable('24h') }: { history: History | null; others?: { k: string; name: string; history: History | null }[]; bought?: { count: number; price: number } | null; snapshot: string; now: number; scans?: boolean; range?: Range } = $props()
  let zoom = $state<[number, number] | null>(null) // the first and last slot shown
  let hide = $state<Record<string, boolean>>({})
  let focus = $state<number | null>(null) // the slot of the point read
  let sel = $state<[number, number] | null>(null) // a drag, in pixels
  let width = $state(640)
  let boxWidth = $state(0)
  let wrap: HTMLDivElement

  const H = 240, L = 52, R = 10, T = 12, AX = 20, BARS = 34, BOTTOM = H - AX - BARS - 8
  // The lines: what they are called, their colour, width and dashes, their points and which price of them.
  interface Line {
    k: string
    name: string
    color: string
    w: number
    dash?: string
    pts: Placed[]
    field: 'typ' | 'low'
  }
  const W = $derived(Math.max(280, width))
  const slots = $derived(SLOTS[range])
  const from = $derived(zoom?.[0] ?? 0)
  const to = $derived(zoom?.[1] ?? slots - 1)
  const X = (i: number): number => L + ((i - from) / Math.max(1, to - from)) * (W - L - R)
  const pts = $derived(placed(history, range, snapshot))
  const inView = (list: Placed[]): Placed[] => list.filter((x) => x.i >= from && x.i <= to)
  const seen = $derived(inView(pts))
  const LINES = $derived<Line[]>([
    { k: 'typ', name: t('auction.page.typical'), color: 'var(--service)', w: 2.5, pts: scans ? seen.filter((x) => x.typ) : seen, field: 'typ' },
    { k: 'low', name: t('auction.page.lowest'), color: 'var(--gold)', w: 1.5, pts: seen, field: 'low' },
    ...others.map((o): Line => ({ k: o.k, name: o.name, color: o.k === 'bw' ? 'var(--chart-blackwater)' : 'var(--chart-other)', w: 1.5, dash: o.k === 'bw' ? '5 3' : '2 3', pts: inView(placed(o.history, range, snapshot)), field: 'low' })),
  ])
  const lines = $derived(LINES.filter((l) => !hide[l.k]))
  const scale = $derived(priceScale(lines.flatMap((l) => l.pts.map((x) => x[l.field]))))
  const Y = (v: number): number => BOTTOM - (scale.hi ? Math.min(v, scale.hi) / scale.hi : 0) * (BOTTOM - T)
  const above = (v: number): boolean => v > scale.hi
  const most = $derived(Math.max(1, ...seen.map((x) => x.n)))
  const at = $derived(seen.find((x) => x.i === focus))
  // The prices above the scale: a ▲ at the top, its value written one every 30 px, on the typical line while it is on.
  const peaks = $derived.by(() => {
    let last = -99
    return lines.flatMap(({ k, color, pts, field }) =>
      pts.filter((x) => above(x[field])).map((x) => ({ k, i: x.i, v: x[field], color, written: (k === 'typ' || hide.typ) && X(x.i) - last > 30 && ((last = X(x.i)), true) })),
    )
  })
  const outside = $derived(new Set(peaks.map((p) => p.i)).size)

  const ONE = { minimumFractionDigits: 1, maximumFractionDigits: 1 } // one decimal, written as the language writes it
  const COIN = { g: 'auction.chart.coin.gold', s: 'auction.chart.coin.silver', c: 'auction.chart.coin.copper' } as const
  const short = (c: number): string => (c >= 10000 ? t(COIN.g, { amount: num(c / 10000, ONE) }) : c >= 100 ? t(COIN.s, { amount: num(c / 100, ONE) }) : t(COIN.c, { amount: Math.round(c) }))
  const money = (c: number): string => coins(Math.round(c)).map(([n, coin]) => t(COIN[coin], { amount: n })).join(' ')
  const dayName = (ms: number): string => (new Date(ms).toISOString().slice(0, 10) === new Date(now).toISOString().slice(0, 10) ? t('auction.chart.today') : day(ms, { day: 'numeric', month: 'short', timeZone: 'UTC' }))
  const slotName = (i: number): string => (range === '24h' ? clock(Date.parse(snapshot) - (slots - 1 - i) * HOUR) : dayName(Date.parse(snapshot.slice(0, 10)) - (slots - 1 - i) * DAY))
  const ticks = $derived(zoom ? [...new Set([0, 1, 2, 3, 4].map((g) => Math.round(from + ((to - from) * g) / 4)))] : range === '24h' ? [0, 6, 12, 18, 23] : range === '7d' ? [0, 2, 4, 6] : [0, 7, 14, 21, 29])
  const said = (x: Placed): string =>
    range === '24h'
      ? t('auction.chart.pointHour', { time: clock(Date.parse(x.at)), typical: x.typ ? money(x.typ) : '-', lowest: money(x.low), count: num(x.n) })
      : t('auction.chart.pointDay', { time: dayName(Date.parse(x.at)), typical: x.typ ? money(x.typ) : '-', lowest: money(x.low), count: num(x.n) })
  // The slots before the first point: nothing collected yet.
  const emptyTo = $derived(!pts.length ? W - R : pts[0]!.i <= from ? L : X(pts[0]!.i) - 14)

  // The pointer, the finger and the keys.
  let down: { x: number; mouse: boolean } | null = null
  const xOf = (e: PointerEvent): number => e.clientX - wrap.getBoundingClientRect().left
  const nearest = (x: number): number | null => seen.reduce<Placed | null>((best, p) => (!best || Math.abs(X(p.i) - x) < Math.abs(X(best.i) - x) ? p : best), null)?.i ?? null
  const slotAt = (x: number): number => Math.max(from, Math.min(to, Math.round(from + ((x - L) / (W - L - R)) * (to - from))))
  function pressed(e: PointerEvent): void {
    if (e.button) return
    down = { x: xOf(e), mouse: e.pointerType === 'mouse' }
    if (down.mouse) wrap.setPointerCapture(e.pointerId)
    focus = nearest(down.x)
  }
  function moved(e: PointerEvent): void {
    const x = xOf(e)
    if (down?.mouse && Math.abs(x - down.x) > 6) sel = [down.x, x]
    focus = nearest(x)
  }
  function released(): void {
    if (sel) {
      const i = slotAt(Math.min(...sel)), j = slotAt(Math.max(...sel))
      if (j - i >= 2) zoom = [i, j]
      sel = null
    }
    down = null
  }
  function zoomBy(how: 'in' | 'out'): void {
    const n = slots - 1
    if (how === 'in') {
      const h = Math.max(1, Math.floor((to - from) / 4)), c = focus ?? Math.round((from + to) / 2), a = Math.max(0, Math.min(n - 2 * h, c - h))
      zoom = [a, a + 2 * h]
    } else {
      const h = Math.ceil((to - from) / 2), a = Math.max(0, from - h), b = Math.min(n, to + h)
      zoom = a === 0 && b === n ? null : [a, b]
    }
  }
  function key(e: KeyboardEvent): void {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (step) focus = (step > 0 ? seen.find((x) => x.i > (focus ?? from - 1)) : [...seen].reverse().find((x) => x.i < (focus ?? to + 1)))?.i ?? focus
    else if (e.key === 'Home' || e.key === 'End') focus = (e.key === 'Home' ? seen[0] : seen.at(-1))?.i ?? null
    else if (e.key === '+' || e.key === '=') zoomBy('in')
    else if (e.key === '-') zoomBy('out')
    else if (e.key === 'Escape' && focus != null) focus = null
    else if (e.key === 'Escape' && zoom) zoom = null
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  const pick = (r: Range): void => {
    range = r
    zoom = focus = null
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
  class="cw"
  bind:this={wrap}
  bind:clientWidth={width}
  tabindex="0"
  role="img"
  aria-label="{t(range === '24h' ? 'auction.chart.label24h' : range === '7d' ? 'auction.chart.label7d' : 'auction.chart.label30d')}. {t('auction.chart.keys')}"
  onpointerdown={pressed}
  onpointermove={moved}
  onpointerup={released}
  onpointercancel={() => ((down = null), (sel = null))}
  onpointerleave={(e) => e.pointerType === 'mouse' && !down && (focus = null)}
  ondblclick={() => ((zoom = null), (sel = null))}
  onkeydown={key}
  onblur={() => (focus = null)}
>
  <svg viewBox="0 0 {W} {H}" height={H}>
    {#if scale.hi}
      {#each Array.from({ length: scale.hi / scale.step + 1 }, (_, g) => g * scale.step) as v (v)}
        <line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} style:stroke="var(--chart-grid)" />
        <text x={L - 6} y={Y(v) + 4} style:fill="var(--text-dim)" font-size="11" text-anchor="end">{short(v)}</text>
      {/each}
    {/if}
    {#if emptyTo > L + 20}
      <rect x={L} y={T} width={emptyTo - L} height={BOTTOM - T} style:fill="var(--chart-empty)" />
      {#if emptyTo - L > 250}<text x={(L + emptyTo) / 2} y={(T + BOTTOM) / 2} style:fill="var(--text-off)" font-size="12" text-anchor="middle">{range === '24h' ? t('auction.chart.emptyHours') : t('auction.chart.emptyDays')}</text>{/if}
    {/if}
    {#each seen as x (x.i)}
      {@const bar = (x.n / most) * BARS}
      {@const bw = Math.max(2, Math.min(12, (W - L - R) / (to - from + 1) - 3))}
      <rect x={X(x.i) - bw / 2} y={H - AX - bar} width={bw} height={bar} style:fill={focus === x.i ? 'var(--chart-bar-on)' : 'var(--stone-500)'} />
      {#if focus === x.i}<text x={X(x.i)} y={H - AX - bar - 3} style:fill="var(--chart-bar-label)" font-size="11" text-anchor="middle">{num(x.n)}</text>{/if}
    {/each}
    {#each lines as { k, field, color, w, dash, pts } (k)}
      {#if pts.length > 1}<polyline fill="none" style:stroke={color} stroke-width={w} stroke-dasharray={dash} stroke-linejoin="round" points={pts.map((x) => `${X(x.i)},${Y(x[field])}`).join(' ')} />{/if}
      {#each pts as x (x.i)}
        {#if !above(x[field])}<circle class={k} cx={X(x.i)} cy={Y(x[field])} r={focus === x.i ? w + 2.5 : dash ? w : w + 1} style:fill={color} data-at={x.at} data-low={x.low} data-typ={x.typ} data-n={x.n} />{/if}
      {/each}
    {/each}
    {#each peaks as p (`${p.k}${p.i}`)}
      <path class="peak" d="M{X(p.i) - 5} {T + 7} L{X(p.i)} {T} L{X(p.i) + 5} {T + 7}Z" style:fill={p.color} data-v={p.v} />
      {#if p.written}<text x={X(p.i)} y={T + 19} style:fill={p.color} font-size="10.5" text-anchor="middle" paint-order="stroke" style:stroke="var(--stone-950)" stroke-width="3">{short(p.v)}</text>{/if}
    {/each}
    {#each ticks as i (i)}
      <text x={X(i)} y={H - 5} style:fill="var(--text-dim)" font-size="11" text-anchor={i === to ? 'end' : i === from && zoom ? 'start' : 'middle'}>{slotName(i)}</text>
    {/each}
    {#if bought && scale.hi}
      {@const y = Y(bought.price)}
      <line class="bought" x1={L} x2={W - R} y1={y} y2={y} style:stroke="var(--quest)" stroke-dasharray="6 4" stroke-width="1.2" data-price={bought.price} />
      <text x={L + 6} y={y < T + 16 ? y + 15 : y - 5} style:fill="var(--quest)" font-size="11.5" paint-order="stroke" style:stroke="var(--stone-950)" stroke-width="4">{t('auction.chart.bought', { count: num(bought.count), price: short(bought.price) })}{above(bought.price) ? ' ▲' : ''}</text>
    {/if}
    {#if at}<line x1={X(at.i)} x2={X(at.i)} y1={T} y2={H - AX} style:stroke="var(--gold-pale)" stroke-opacity=".55" />{/if}
    {#if sel}<rect x={Math.min(...sel)} y={T} width={Math.abs(sel[1] - sel[0])} height={H - AX - T} style:fill="var(--service-22)" style:stroke="var(--service-88)" />{/if}
  </svg>
  {#if at}
    {@const x = X(at.i)}
    <div class="box" bind:offsetWidth={boxWidth} style:left="{x + 12 + boxWidth > W ? x - 12 - boxWidth : x + 12}px">
      <b>{range === '24h' ? clock(Date.parse(at.at)) : dayName(Date.parse(at.at))}</b>
      {#each lines as { k, name, color, field, pts } (k)}
        {@const v = pts.find((x) => x.i === at.i)?.[field]}
        {#if v !== undefined}<div><span><i style:background={color}></i>{name}</span><span>{money(v)}{above(v) ? ' ▲' : ''}{#if k !== 'typ' && k !== 'low'}{' '}<span class="dim">{num(v / at.low - 1, { style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 0 })}</span>{/if}</span></div>{/if}
      {/each}
      <div><span>{t('auction.page.available')}</span><span>{range === '24h' ? num(at.n) : t('auction.chart.meanCount', { count: num(at.n) })}</span></div>
      {#if lines.some((l) => l.pts.some((x) => x.i === at.i && above(x[l.field])))}<div class="dim">{t('auction.chart.aboveScale')}</div>{/if}
    </div>
  {/if}
  <div class="sr" aria-live="polite">{at ? said(at) : ''}</div>
</div>
<div class="legend">
  {#each LINES as { k, name, color, dash } (k)}
    <button aria-pressed={!hide[k]} onclick={() => (hide[k] = !hide[k])}><i style:background={dash ? `repeating-linear-gradient(90deg, ${color} 0 4px, transparent 4px 7px)` : color}></i>{k === 'typ' ? t('auction.chart.typical') : k === 'low' ? t('auction.chart.lowest') : t('auction.chart.otherLowest', { name })}</button>
  {/each}
  <span class="bars"><i></i>{t('auction.chart.available')}</span>
  <span class="zoom">
    <button title={t('auction.chart.zoomIn')} aria-label={t('auction.chart.zoomIn')} disabled={to - from <= 2} onclick={() => zoomBy('in')}>+</button>
    <button title={t('auction.chart.zoomOut')} aria-label={t('auction.chart.zoomOut')} disabled={!zoom} onclick={() => zoomBy('out')}>−</button>
    <button title={t('auction.chart.showAll')} aria-label={t('auction.chart.showAll')} disabled={!zoom} onclick={() => (zoom = null)}>⟲</button>
  </span>
  <span class="seg" role="group" aria-label={t('auction.chart.range')}><button aria-pressed={range === '24h'} onclick={() => pick('24h')}>{t('auction.chart.hours')}</button><button aria-pressed={range === '7d'} onclick={() => pick('7d')}>{t('auction.chart.days')}</button><button aria-pressed={range === '30d'} onclick={() => pick('30d')}>{t('auction.chart.days30')}</button></span>
</div>
<p class="note">
  {zoom ? t('auction.chart.zoomed', { from: slotName(from), to: slotName(to) }) : t('auction.chart.drag')}
  {range === '24h' ? t(scans ? 'auction.scans.notePoints' : 'auction.chart.noteHours') : t('auction.chart.noteDays')}
  {#if outside}<span class="peaks">{t('auction.chart.peaks', { count: outside })}</span>{/if}
</p>

<style>
  .cw {
    position: relative;
    outline: none;
  }
  .cw:focus-visible {
    box-shadow: 0 0 0 1px var(--bronze-400);
  }
  .cw svg {
    display: block;
    width: 100%;
    touch-action: pan-y;
    user-select: none;
  }
  .box {
    position: absolute;
    top: 14px;
    z-index: 3;
    min-width: 168px;
    padding: 6px 9px;
    background: var(--float);
    border: 1px solid var(--float-edge);
    border-radius: 3px;
    font: var(--t-small);
    color: var(--text);
    pointer-events: none;
    white-space: nowrap;
  }
  .box b {
    display: block;
    font: 600 13px/17px var(--font);
    color: var(--gold);
    margin-bottom: 2px;
  }
  .box div {
    display: flex;
    justify-content: space-between;
    gap: 14px;
  }
  .box i {
    display: inline-block;
    width: 10px;
    height: 3px;
    vertical-align: middle;
    margin-right: 5px;
  }
  .dim {
    color: var(--text-dim);
  }
  .sr {
    position: absolute;
    left: -9999px;
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 6px;
    margin-top: 4px;
    color: var(--text-dim);
    font: var(--t-small);
  }
  .legend > button,
  .bars {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 1px 8px;
    border: 1px solid transparent;
    border-radius: 12px;
    background: none;
    color: var(--text);
    font: var(--t-small);
  }
  .legend > button {
    cursor: pointer;
  }
  .legend > button:hover {
    border-color: var(--bronze-700);
  }
  .legend > button[aria-pressed='false'] {
    color: var(--text-off);
    text-decoration: line-through;
  }
  .legend > button[aria-pressed='false'] i {
    opacity: 0.3;
  }
  .legend i {
    display: inline-block;
    width: 14px;
    height: 3px;
  }
  .bars i {
    height: 8px;
    background: var(--stone-500);
  }
  .zoom {
    display: inline-flex;
    gap: 2px;
  }
  .zoom button {
    width: 24px;
    height: 22px;
    padding: 0;
    border: 1px solid var(--bronze-700);
    border-radius: 3px;
    background: var(--stone-800);
    color: var(--text-dim);
    font: 600 14px/1 var(--font);
    cursor: pointer;
  }
  .zoom button:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .seg {
    margin-left: auto;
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
  .note {
    color: var(--text-dim);
    font: var(--t-small);
  }
  .peaks {
    color: var(--gold);
  }
</style>
