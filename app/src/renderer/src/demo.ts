// The live demo of the site (M31): the app's page with no app and no game behind it. web.ts loads this file in the build
// of the demo only (npm run build:demo). It puts on the window what the preload script puts in the app: a recorded session
// plays in a loop from demo.json beside the page, what the visitor changes (language, look, My pins, the route) stays in
// this browser, nothing is sent anywhere, and what needs the app or the game says so in a note (texts approved in M31-F2).
// The visitor may write the name of a character of their own (M32, Visitor.svelte): it takes the place of the recording's.
import type { LinkSnapshot } from '../../shared/link'
import type { SetupStatus } from '../../shared/setup'
import type { TilesStatus } from '../../shared/tiles-status'
import type { QuestsStatus } from '../../shared/quests'
import type { Told } from '../../main/own-quests'
import type { Sheets } from '../../shared/sheet'
import type { PortraitsTold } from '../../shared/portrait'
import type { PricesTold } from '../../shared/ah'
import type { Character as Char } from '../../shared/game'
import type { SpellFacts } from '../../shared/spells'
import type { TalentFacts } from '../../shared/talents'
import { mount } from 'svelte'
import { firstName, knownOf } from '../../shared/characters'
import { shoppingFrom } from '../../shared/shopping'
import { keep, keptFrom, type Kept } from '../../shared/kept'
import { accentOf, densityOf, themeOf, type Look } from '../../shared/themes'
import { langFor, planned, t, type Key } from '../../shared/i18n'
import { sheetFrom, type Character } from './demo-character'
import { runFor, type Run } from './demo-run'
import { startAuction } from './demo-auction'
import { demoAh } from './demo-ah'
import Visitor from './Visitor.svelte'
import { visitor } from './own-character.svelte'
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
/** What lies beside the page (M31-F4 writes it): the map as the app made it, the character's sheets, and the recording.
 *  Of the sessions for the visitor's own character (demo-run.ts) only the quests, the steps and the answers are used. */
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
const RUN_LATE = 10_000 // ms a session is waited for, while the box says it is asking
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
const BROWSER: Record<string, string> = { fr: 'frFR', de: 'deDE', es: 'esES', 'es-mx': 'esMX', 'es-419': 'esMX', pt: 'ptBR', ru: 'ruRU', ko: 'koKR', zh: 'zhCN', 'zh-tw': 'zhTW', 'zh-hk': 'zhTW', 'zh-mo': 'zhTW', 'zh-hant': 'zhTW' }
const browserLang = (): string | null => {
  for (const tag of navigator.languages ?? [navigator.language]) {
    const low = tag.toLowerCase()
    // A tag may say its script too (zh-Hant-TW): its first two parts, then the language alone.
    const code = BROWSER[low] ?? BROWSER[low.split('-').slice(0, 2).join('-')] ?? BROWSER[low.split('-')[0]!]
    if (code) return code
  }
  return null
}
const lang = langFor(localStorage.getItem(LANG), browserLang())

const stored = read<Partial<Look>>(LOOK) ?? {}
let look: Look = { theme: themeOf(stored.theme), accent: accentOf(stored.accent), density: densityOf(stored.density) }
let kept: Kept = keptFrom(read(KEPT))

// Asked of the site at every opening (no-cache: the copy the browser has is used only if it is still the site's): data kept
// from before a new demo went up would meet a page of another version, and the map stops at a kind it does not know.
const beside = <T>(name: string, signal?: AbortSignal): Promise<T | null> =>
  fetch(new URL(name, document.baseURI), { signal, cache: 'no-cache' })
    .then((r) => (r.ok ? (r.json() as Promise<T>) : null))
    .catch(() => null)
// The services, ore and herbs of the whole world are the same in every session: in a file of their own.
const [castor, fixed] = await Promise.all([beside<Recorded>('demo.json'), beside<NonNullable<QuestsStatus['fixed']>>('demo-fixed.json')])
const recorded: Recorded = castor ?? {}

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
// time; it goes by itself. Never the way to the app beside a real character's data: Blizzard's terms (M32-F1).
let noteTimer = 0
function note(key: Key, getIt = true, values: Record<string, string> = {}): void {
  document.querySelector('.demo-note')?.remove()
  const box = document.createElement('p')
  box.className = 'demo-note'
  box.popover = 'manual' // over a modal that is open, as Settings is
  box.setAttribute('role', 'status')
  box.append(t(key, values))
  if (getIt && !visitor.own) {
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
let steps: Step[] = [], length = TICK, startedAt = Date.now()
let round = -1, next = 0, reads = 0, seq = 0
let sections: Record<string, unknown> = {}, updatedAt: Record<string, number> = {}, inside: LinkSnapshot['inside'] = null
let ownChar: Char | null = null // the visitor's own character, in place of the recording's
function play(): void {
  const now = Date.now(), elapsed = now - startedAt, thisRound = Math.floor(elapsed / length), into = elapsed % length
  if (thisRound !== round) ((round = thisRound), (next = 0), (sections = {}), (updatedAt = {}))
  while (next < steps.length && steps[next]!.t <= into) {
    const step = steps[next++]!
    for (const [name, value] of Object.entries(step.sections)) ((sections[name] = value), (updatedAt[name] = now))
    // Castor is not a real character: no region and no ruleset, so no auction house and no price of Blizzard's (M32-F1).
    if (step.sections.char) sections.char = { ...(step.sections.char as Char), region: undefined, rs: undefined }
    // The game of the recording had no minimap, and the page would ask the visitor to update the addon.
    if (step.inside !== undefined) inside = step.inside?.why === 'no minimap told' ? null : step.inside
    for (const [channel, told] of Object.entries(step.told ?? {}))
      if (channel === 'quests') tellQuests(told as QuestsStatus)
      else tell(channel, told)
  }
  if (!('pos' in sections)) return
  updatedAt.pos = now
  // The game listens, and has every send of the visitor: what was recorded of the stand-in game's (it read no fonts) is not told.
  if (sections.inbox === undefined || (sections.inbox as { seq?: number }).seq !== seq) updatedAt.inbox = now
  sections.inbox = { id: 'demo', seq, left: 30 }
  reads++
  const snapshot: LinkSnapshot = { game: 'open', state: { sections: { ...sections, ...(ownChar && { char: ownChar }) }, updatedAt: { ...updatedAt }, protocol: null, blocks: reads, lost: 0, corrupt: 0 }, seconds: Math.round(elapsed / 1000), reads, cpu: 0, inside }
  tell('link', snapshot)
}

// The quests of the session on show, its log and its "!": every word of them passes here, so this is the one place where
// the visitor's own take theirs (M32-F5): none until the worker has found them, never the session's in their place.
// tellQuests() with nothing tells the last ones again.
let runQuests: QuestsStatus = { questie: null, pins: [] }
let ownQuests: QuestsStatus | null = null
function tellQuests(ofRun = runQuests): void {
  runQuests = ofRun
  const own = visitor.own && { pins: ownQuests?.pins ?? [], log: ownQuests?.log ?? [] }
  tell('quests', { ...ofRun, ...own, ...(fixed && { fixed }) } satisfies QuestsStatus)
}
// Asked of the worker, which fetches QuestieDB the first time: seconds on a phone. An answer for a character left meanwhile
// is dropped.
async function findQuests({ char, pieces, quests, done }: Character): Promise<void> {
  const own = visitor.own
  const { answer } = await work('quests', [{ level: char.level, side: char.side, race: pieces.who.race, class: pieces.who.class, skills: pieces.skills, quests, done } satisfies Told])
  if (!answer || visitor.own !== own) return
  ownQuests = answer as QuestsStatus
  visitor.own!.quests = true
  tellQuests()
}

// The session on show, from its start: Castor's, or the one of the visitor's own character. The map follows the arrow to
// where it begins, wherever the visitor had dragged it (visitor.run, Map.svelte).
let answered = new Map<string, unknown>()
function playRun(run: Run | null, session: Recorded): void {
  steps = session.steps ?? []
  length = Math.max(session.length ?? 0, (steps.at(-1)?.t ?? 0) + TICK)
  answered = new Map((session.answers ?? []).map((a) => [`${a.call}${JSON.stringify(a.args)}`, a.answer]))
  ;((startedAt = Date.now()), (round = -1), (inside = null))
  visitor.run = run
  tellQuests(session.quests ?? { questie: null, pins: [] })
}

// The visitor's own character (Visitor.svelte): its section char and its sheet take the place of the recording's, and it
// stays in this page's memory. The talents and the recipes are found by name in the files the panels read (demo-character.ts).
function charNow(char: Char | null): void {
  ownChar = char
  updatedAt.char = Date.now() // the page takes a section anew only when it was updated since
  play()
}
async function show(told: Character, signal: AbortSignal): Promise<void> {
  const run = runFor(told.char)
  const [talents, spells, session] = await Promise.all([
    beside<TalentFacts>('tiles/talents.json'),
    beside<SpellFacts>('tiles/spells.json'),
    run && run !== visitor.run ? beside<Recorded>(`demo-${run}.json`, AbortSignal.timeout(RUN_LATE)) : null,
  ])
  signal.throwIfAborted() // Castor meanwhile, or another name
  const { char, sheet, tips, missing } = sheetFrom(told, talents, spells, Date.now())
  const key = told.char.name, sheets: Sheets = { [key]: sheet }, { line, color } = knownOf(sheets, key)[0]!
  visitor.own = { key, first: firstName(key), region: told.char.region, line, color, portrait: told.portrait?.full, missing, quests: false }
  ownQuests = null
  void findQuests(told)
  tell('sheets', sheets)
  tell('tips', tips)
  // A session that did not come: Castor's, never one of the other side.
  if (session) playRun(run, session)
  else if (visitor.run && run !== visitor.run) playRun(null, recorded)
  else tellQuests() // the same session goes on, with another log
  charNow(char)
  note('app.visitor.arrived', false, { name: key, first: firstName(key) })
}
function backToCastor(): void {
  visitor.own = null
  tell('sheets', recorded.sheets ?? {})
  tell('tips', {})
  document.querySelector('.demo-note')?.remove()
  if (visitor.run) playRun(null, recorded)
  else tellQuests()
  charNow(null)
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
const nothing = (): Promise<void> => Promise.resolve()
// A question the page asked while the recording was made gets the app's answer of then. Any other goes to the app's own
// search and ways on foot, run in a worker of this browser (demo-worker.ts, M31-F5), which fetches what it needs the
// first time; what it cannot answer gets the empty answer, and a search or a journey the note that the app is needed.
let worker: Worker | null = null, asked = 0
const waiting = new Map<number, (out: { answer?: unknown; none?: true }) => void>()
const work = (call: string, args: unknown[]): Promise<{ answer?: unknown; none?: true }> => {
  if (!worker) {
    worker = new Worker(new URL('./demo-worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<{ id: number; answer?: unknown; none?: true; prices?: PricesTold }>) => {
      if (e.data.prices) return auction.prices(e.data.prices)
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
// The auction house of the visitor's own character (M32-F7).
const auction = startAuction(work, tell, () => note('app.demo.toGame'))
demoAh.write = () => (visitor.open = true)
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
  questAreas: nothing,
  onKept: on('kept'),
  keep: (key, value) => {
    kept = keep(kept, key, value)
    // A shopping list is kept under its character's name: only the recording's are kept, never the visitor's own.
    const lists = Object.entries(shoppingFrom(JSON.stringify(kept.shopping ?? null))).filter(([who]) => who in (recorded.sheets ?? {}))
    localStorage.setItem(KEPT, JSON.stringify({ ...kept, ...(kept.shopping !== undefined && { shopping: Object.fromEntries(lists) }) }))
    tell('kept', kept)
    return Promise.resolve()
  },
  onExt: () => {}, // no other addon in the recording
  extSight: () => Promise.resolve(null),
  extTurn: nothing,
  extAct: () => toGame().then((r) => ({ ...r, t: 0 })),
  extChoose: nothing,
  onSheets: on('sheets'),
  onRests: nothing,
  forgetSheet: nothing,
  onLooks: () => {}, // the face comes from the app alone
  askLook: () => Promise.resolve(null),
  forgetLook: nothing,
  onPortraits: on('portraits'),
  retakePortrait: nothing,
  savePortrait: nothing, // a browser downloads the picture by itself (Items.svelte)
  onTips: on('tips'),
  askTip: nothing, // no game to ask
  itemSources: recalled('item-sources', { sold: [], drops: [], found: [] }),
  bossDrops: recalled('boss-drops', { drops: [], many: [] }),
  onPrices: on('prices'),
  onPricesBeside: () => {},
  ...auction.calls,
  onAlerts: on('alerts'),
  onUpdate: () => {},
  chooseGameFolder: needsApp(null),
  openCurseForge: needsApp(undefined),
  openFeedback: () => (note('app.demo.feedback', false), Promise.resolve()),
  sendFeedback: () => Promise.resolve(t('app.demo.feedback')),
  readLog: () => Promise.resolve(''),
  retryTiles: nothing,
  // The page is there and speaks its language: the box of the visitor's own character over it.
  drawn: () => {
    if (visitor.here) return
    visitor.here = true
    mount(Visitor, { target: document.body, props: { onshow: show, onback: backToCastor } })
  },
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
  setShareAuction: nothing,
  setUpdates: nothing,
  setRoads: nothing,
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
tell('tips', {})
tell('prices', { region: null, house: null, listing: null, checked: null, error: null })
tell('alerts', [])
playRun(null, recorded)
play()
setInterval(play, TICK)
