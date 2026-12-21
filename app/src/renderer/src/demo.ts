// The live demo of the site (M31): the app's page with no app and no game behind it. web.ts loads this file in the build
// of the demo only (npm run build:demo). It puts on the window what the preload script puts in the app: a recorded session
// plays in a loop from demo.json beside the page, what the visitor changes (language, look, My pins, the route) stays in
// this browser, nothing is sent anywhere, and what needs the app or the game says so in a note (texts approved in M31-F2).
import type { LinkSnapshot } from '../../shared/link'
import type { SetupStatus } from '../../shared/setup'
import type { TilesStatus } from '../../shared/tiles-status'
import type { QuestsStatus } from '../../shared/quests'
import type { Sheets } from '../../shared/sheet'
import type { PortraitsTold } from '../../shared/portrait'
import { keep, keptFrom, type Kept } from '../../shared/kept'
import { accentOf, densityOf, themeOf, type Look } from '../../shared/themes'
import { langFor, planned, t, type Key } from '../../shared/i18n'
import './demo.css'

/** One moment of the recording: the sections the addon sent then, at so many milliseconds from the start, and what the
 *  app told the page then on its other channels (the quests, once a quest is taken). */
interface Step {
  t: number
  sections: Record<string, unknown>
  inside?: LinkSnapshot['inside']
  told?: Record<string, unknown>
}
/** What the app answered the page while the recording was made: the same question gets the same answer here. */
interface Answer {
  call: string
  args: unknown[]
  answer: unknown
}
/** What lies beside the page (M31-F4 writes it): the map as the app made it, the character's sheets, and the recording. */
interface Recorded {
  tiles?: TilesStatus
  setup?: Partial<SetupStatus>
  sheets?: Sheets
  quests?: QuestsStatus
  /** How long one round of the recording lasts, in ms: it starts again after. */
  length?: number
  steps?: Step[]
  answers?: Answer[]
}

const TICK = 250 // ms between snapshots, as the app sends them while the game draws
const KEPT = 'demo-kept', LOOK = 'demo-look', LANG = 'demo-lang', FAR = 'demo-far'
const site = new URL('../', document.baseURI).href // the site's first page, where Get Twinmap leads

const read = <T>(key: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null
  } catch {
    return null
  }
}

// The browser's language, as the game names it, when Twinmap speaks it; the visitor's own choice first.
const BROWSER: Record<string, string> = { fr: 'frFR', de: 'deDE', es: 'esES', 'es-mx': 'esMX', 'es-419': 'esMX', ru: 'ruRU', ko: 'koKR', zh: 'zhCN' }
const browserLang = (): string | null => {
  for (const tag of navigator.languages ?? [navigator.language]) {
    const low = tag.toLowerCase()
    const code = BROWSER[low] ?? BROWSER[low.split('-')[0]!]
    if (code) return code
  }
  return null
}
const lang = langFor(localStorage.getItem(LANG), browserLang())

const stored = read<Partial<Look>>(LOOK) ?? {}
let look: Look = { theme: themeOf(stored.theme), accent: accentOf(stored.accent), density: densityOf(stored.density) }
let kept: Kept = keptFrom(read(KEPT))

const recorded: Recorded = await fetch(new URL('demo.json', document.baseURI))
  .then((r) => (r.ok ? (r.json() as Promise<Recorded>) : {}))
  .catch(() => ({}))

const setup = (): SetupStatus => ({
  gameFolder: null,
  addon: null,
  questie: false,
  shortestPath: false,
  done: true,
  version: '',
  onTop: false,
  participate: false,
  ...recorded.setup,
  lang,
  langs: planned(),
  theme: look.theme,
  accent: look.accent,
  density: look.density,
  far: localStorage.getItem(FAR) !== 'off',
})

// Who listens to what, and the latest of each told again to a listener that comes later, as main/lan.ts does for a phone.
const listeners = new Map<string, ((told: unknown) => void)[]>()
const last = new Map<string, unknown>()
const tell = (channel: string, told: unknown): void => {
  last.set(channel, told)
  for (const listener of listeners.get(channel) ?? []) listener(told)
}
const on =
  <T>(channel: string) =>
  (listener: (told: T) => void): void => {
    listeners.set(channel, [...(listeners.get(channel) ?? []), listener as (told: unknown) => void])
    if (last.has(channel)) listener(last.get(channel) as T)
  }

// A note over the page, at the foot: what the demo cannot do and why, with the way to the app where it helps. One at a
// time; it goes by itself.
let noteTimer = 0
function note(key: Key, getIt = true): void {
  document.querySelector('.demo-note')?.remove()
  const box = document.createElement('p')
  box.className = 'demo-note'
  box.popover = 'manual' // over a modal that is open, as Settings is
  box.setAttribute('role', 'status')
  box.append(t(key))
  if (getIt) {
    const link = document.createElement('a')
    link.href = site
    link.target = '_top'
    link.textContent = t('app.demo.getTwinmap')
    box.append(link)
  }
  document.body.append(box)
  box.showPopover()
  clearTimeout(noteTimer)
  noteTimer = window.setTimeout(() => box.remove(), 8000)
}

// The recording, in a loop: each step's sections over those before it, the position told as fresh at every snapshot (as
// the addon sends it again and again while the game draws).
const steps = recorded.steps ?? []
const length = Math.max(recorded.length ?? 0, (steps.at(-1)?.t ?? 0) + TICK)
const startedAt = Date.now()
let round = -1, next = 0, reads = 0, seq = 0
let sections: Record<string, unknown> = {}, updatedAt: Record<string, number> = {}, inside: LinkSnapshot['inside'] = null
function play(): void {
  const now = Date.now(), elapsed = now - startedAt, thisRound = Math.floor(elapsed / length), into = elapsed % length
  if (thisRound !== round) ((round = thisRound), (next = 0), (sections = {}), (updatedAt = {}))
  while (next < steps.length && steps[next]!.t <= into) {
    const step = steps[next++]!
    for (const [name, value] of Object.entries(step.sections)) ((sections[name] = value), (updatedAt[name] = now))
    if (step.inside !== undefined) inside = step.inside
    for (const [channel, told] of Object.entries(step.told ?? {})) tell(channel, told)
  }
  if (!('pos' in sections)) return
  updatedAt.pos = now
  // The game listens, and has every send of the visitor: what was recorded of the stand-in game's (it read no fonts) is not told.
  if (sections.inbox === undefined || (sections.inbox as { seq?: number }).seq !== seq) updatedAt.inbox = now
  sections.inbox = { id: 'demo', seq, left: 30 }
  reads++
  const snapshot: LinkSnapshot = { game: 'open', state: { sections: { ...sections }, updatedAt: { ...updatedAt }, protocol: null, blocks: reads, lost: 0, corrupt: 0 }, seconds: Math.round(elapsed / 1000), reads, cpu: 0, inside }
  tell('link', snapshot)
}

const tellLook = (changed: Partial<Look>): Promise<void> => {
  look = { ...look, ...changed }
  localStorage.setItem(LOOK, JSON.stringify(look))
  tell('setup', setup())
  return Promise.resolve()
}

// What goes to the game seems to go, and to arrive: the page goes on as it would, and the note says where it would have gone.
const toGame = (): Promise<{ seq: number }> => {
  note('app.demo.toGame')
  return Promise.resolve({ seq: ++seq })
}
const needsApp = <T>(answer: T) => (): Promise<T> => {
  note('app.demo.needsApp')
  return Promise.resolve(answer)
}
const noPrices = <T>(answer: T) => (): Promise<T> => {
  note('app.demo.noPrices')
  return Promise.resolve(answer)
}
const nothing = (): Promise<void> => Promise.resolve()
// A question the page asked while the recording was made gets the app's answer of then. Any other goes to the app's own
// search and ways on foot, run in a worker of this browser (demo-worker.ts, M31-F5), which fetches what it needs the
// first time; what it cannot answer gets the empty answer, and a search or a journey the note that the app is needed.
const answered = new Map((recorded.answers ?? []).map((a) => [`${a.call}${JSON.stringify(a.args)}`, a.answer]))
let worker: Worker | null = null, asked = 0
const waiting = new Map<number, (out: { answer?: unknown; none?: true }) => void>()
const work = (call: string, args: unknown[]): Promise<{ answer?: unknown; none?: true }> => {
  if (!worker) {
    worker = new Worker(new URL('./demo-worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<{ id: number; answer?: unknown; none?: true }>) => {
      waiting.get(e.data.id)?.(e.data)
      waiting.delete(e.data.id)
    }
  }
  const id = ++asked
  return new Promise((done) => {
    waiting.set(id, done)
    worker!.postMessage({ id, call, args })
  })
}
const SAYS = new Set(['search', 'item-sources', 'plan']) // asked by the visitor, not by the map as it moves
const recalled =
  <T>(call: string, none: T) =>
  async (...args: unknown[]): Promise<T> => {
    const kept = answered.get(`${call}${JSON.stringify(args)}`)
    if (kept !== undefined) return kept as T
    const out = await work(call, args)
    if (out.none && SAYS.has(call)) note('app.demo.needsApp')
    return out.none ? none : (out.answer as T)
  }

window.twinmap = {
  onLink: on('link'),
  onTiles: on('tiles'),
  onSetup: on('setup'),
  onQuests: on('quests'),
  onKept: on('kept'),
  keep: (key, value) => {
    kept = keep(kept, key, value)
    localStorage.setItem(KEPT, JSON.stringify(kept))
    tell('kept', kept)
    return Promise.resolve()
  },
  onExt: () => {}, // no other addon in the recording
  extSight: () => Promise.resolve(null),
  extTurn: nothing,
  extAct: () => toGame().then((r) => ({ ...r, t: 0 })),
  extChoose: nothing,
  onSheets: on('sheets'),
  forgetSheet: nothing,
  onPortraits: on('portraits'),
  retakePortrait: nothing,
  savePortrait: nothing, // a browser downloads the picture by itself (Items.svelte)
  onTips: on('tips'),
  itemSources: recalled('item-sources', { sold: [], drops: [], found: [] }),
  onPrices: on('prices'),
  onPricesBeside: () => {},
  ahHouse: noPrices(undefined),
  ahAgain: noPrices(undefined),
  ahHistory: () => Promise.resolve({}),
  ahDayLows: () => Promise.resolve(null),
  onAlerts: on('alerts'),
  ahAlert: noPrices(undefined),
  ahUnalert: nothing,
  ahUndercut: () => Promise.resolve(false),
  onUpdate: () => {},
  chooseGameFolder: needsApp(null),
  openCurseForge: needsApp(undefined),
  openFeedback: () => (note('app.demo.feedback', false), Promise.resolve()),
  sendFeedback: () => Promise.resolve(t('app.demo.feedback')),
  readLog: () => Promise.resolve(''),
  retryTiles: nothing,
  drawn: () => {},
  setOnTop: nothing,
  setZoom: nothing,
  setWorkspaces: nothing,
  setWeb: nothing,
  pickWebFile: () => Promise.resolve(null),
  openWebOutside: (url: string) => Promise.resolve(void window.open(url, '_blank', 'noopener')),
  setGpu: nothing,
  restart: nothing,
  lang: () => Promise.resolve(lang),
  setLang: (code: string) => {
    localStorage.setItem(LANG, code)
    location.reload()
    return Promise.resolve()
  },
  langAsked: nothing,
  look: () => Promise.resolve(look),
  setTheme: (theme: string) => tellLook({ theme: themeOf(theme) }),
  setAccent: (accent: string) => tellLook({ accent: accentOf(accent) }),
  setDensity: (density: string) => tellLook({ density: densityOf(density) }),
  newsSeen: nothing,
  zoomBy: nothing,
  setLan: needsApp(undefined),
  setParticipate: nothing,
  setUpdates: nothing,
  setPause: nothing,
  // The place inside dungeons from the flight masters (Settings, Game and addons): a choice kept here, with no game to read.
  setFar: (on: boolean) => {
    localStorage.setItem(FAR, on ? 'on' : 'off')
    tell('setup', setup())
    return Promise.resolve()
  },
  search: recalled('search', []), // M31-F5 answers what the recording did not ask, in the browser
  walk: recalled('walk', null),
  plan: recalled('plan', null),
  walkFar: recalled('walk-far', []),
  walkTrack: recalled('walk-track', null),
  sendPin: toGame,
  sendMarks: nothing,
  sendUnfollow: toGame,
  sendRoute: toGame,
  sendStep: toGame,
  sendGuide: toGame,
  sendTrip: nothing,
}

tell('setup', setup())
tell('tiles', recorded.tiles ?? ({ state: 'looking' } satisfies TilesStatus))
tell('kept', kept)
tell('sheets', recorded.sheets ?? {})
tell('portraits', { taken: {}, retake: null } satisfies PortraitsTold)
tell('quests', recorded.quests ?? ({ questie: null, pins: [] } satisfies QuestsStatus))
tell('tips', {})
tell('prices', { region: null, house: null, listing: null, checked: null, error: null })
tell('alerts', [])
play()
setInterval(play, TICK)
