// Panels drawn whole (M38-F2): one too small for what it shows is drawn smaller, down to LEAST, before it scrolls. The scale
// comes from the size of the panel alone, never kept: the largest at which nothing scrolls, never over the full size.
// Character has a second form for that, its numbers beside the doll (data-form on its section, Items.svelte).
// It is CSS zoom on the section, which fills its panel all the same: the narrow forms (@container) follow the size it has
// before the scale, and what is drawn outside of it (the popups) stays at full size.

/** The panels drawn whole; the others are lists as long as the game makes them, and scroll. */
export const FITTED: readonly string[] = ['character', 'bags', 'bank', 'talents', 'next']

const LEAST = 0.7
const STEP = 0.02
/** How many steps down there are from the full size to LEAST. */
export const STEPS = Math.round((1 - LEAST) / STEP)
export const scaleAt = (step: number): number => Math.round(100 - step * STEP * 100) / 100

/** The first step down at which it is whole, STEPS + 1 for none: smaller is never less whole, so by halves. */
export function firstWhole(whole: (step: number) => boolean): number {
  if (whole(0)) return 0
  if (!whole(STEPS)) return STEPS + 1
  let no = 0, yes = STEPS
  while (yes - no > 1) {
    const mid = (no + yes) >> 1
    if (whole(mid)) yes = mid
    else no = mid
  }
  return yes
}

// Each section followed: the panel that holds it, how it is drawn, and what stops following it.
type Drawn = { step: number; form: string }
const followed = new Map<HTMLElement, { host: HTMLElement; now?: Drawn; stop: () => void }>()

function draw(node: HTMLElement, step: number, form = ''): void {
  node.style.zoom = step ? String(scaleAt(step)) : ''
  if (form) node.dataset.form = form
  else delete node.dataset.form
}

// was: how it is drawn, when only what it shows changed. Most changes (a number, a distance) leave that as it is, which
// takes two or three layouts to tell instead of a dozen.
function fit(node: HTMLElement, was?: Drawn): Drawn | undefined {
  if (!node.clientHeight) return was // behind another tab
  const box = node.querySelector<HTMLElement>(':scope > main') ?? node, top = box.scrollTop
  // Measured with no bar: one left from a larger scale takes width, and what would fit without it goes on needing it.
  box.style.overflowY = 'hidden'
  const wide = (): boolean => box.scrollWidth > box.clientWidth
  const whole = (form: string, step: number): boolean => (draw(node, step, form), box.scrollHeight <= box.clientHeight && !wide())
  const forms = node.dataset.section === 'character' ? ['', 'side'] : ['']
  // As it is, and nothing better: on a tie the first form has it.
  const still = ({ step, form }: Drawn): boolean =>
    step > STEPS
      ? !forms.some((f) => whole(f, STEPS))
      : whole(form, step) && !forms.some((f) => (f < form ? whole(f, step) : step > 0 && whole(f, step - 1)))
  let now = was
  if (!now || !still(now)) {
    now = { step: STEPS + 1, form: '' }
    for (const form of forms) {
      const step = firstWhole((k) => whole(form, k))
      if (step < now.step) now = { step, form }
      if (!step) break
    }
    // Whole in none: with its numbers beside the doll, unless the panel, its bar there, is too narrow for that.
    if (now.step > STEPS && forms.length > 1) {
      box.style.overflowY = 'scroll'
      draw(node, STEPS, 'side')
      if (!wide()) now.form = 'side'
    }
  }
  draw(node, Math.min(now.step, STEPS), now.form)
  box.style.overflowY = ''
  box.scrollTop = top
  return now
}

/** The section is in this panel: drawn whole there from now on, as the panel, what it shows or the look of the app change. */
export function follow(node: HTMLElement, host: HTMLElement): void {
  if (followed.get(node)?.host === host) return
  unfollow(node)
  const again = (): void => void (me.now = fit(node)), changed = (): void => void (me.now = fit(node, me.now))
  const size = new ResizeObserver(again), content = new MutationObserver(changed), look = new MutationObserver(again)
  size.observe(host)
  content.observe(node, { childList: true, characterData: true, subtree: true })
  look.observe(document.documentElement, { attributeFilter: ['data-theme', 'data-density', 'lang'] })
  // A list that slides open or shut (Svelte's own events, which do not bubble) is as high as it will be only at the end.
  for (const end of ['introend', 'outroend']) node.addEventListener(end, changed, true)
  void document.fonts.ready.then(() => followed.get(node)?.host === host && again())
  const me: { host: HTMLElement; now?: Drawn; stop: () => void } = {
    host,
    stop: () => {
      for (const seen of [size, content, look]) seen.disconnect()
      for (const end of ['introend', 'outroend']) node.removeEventListener(end, changed, true)
      draw(node, 0)
    },
  }
  followed.set(node, me)
}

/** The section is out of its panel: at its full size again. */
export function unfollow(node: HTMLElement): void {
  followed.get(node)?.stop()
  followed.delete(node)
}
