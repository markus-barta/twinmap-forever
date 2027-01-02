import { app, BrowserWindow, dialog, ipcMain, Menu, protocol, screen, session, shell } from 'electron'
import { pathToFileURL } from 'node:url'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { writeAtomic } from './atomic'
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import { hostname, userInfo } from 'node:os'
import { dirname, join } from 'node:path'
import { keep, keptBookFrom, keptBookOut, keptFor, keptMine } from '../shared/kept'
import { routeNews } from '../shared/route'
import type { GameMap } from '../shared/maps'
import { burnt } from '../shared/hdr'
import { startLooks } from './looks'
import { modelFrom, pictureDue, portraitsFrom, wornKey, type Portraits, type PortraitsTold } from '../shared/portrait'
import type { Character } from '../shared/game'
import { restOf, restsFrom, type Rests } from '../shared/rested'
import { heldOf, mergeSheet, sheetNewsFrom, sheetsFrom, type Sheets } from '../shared/sheet'
import { ITEM_LINES_FILE } from '../shared/item-stats'
import { AH_NAMES_FILE } from '../shared/ah'
import { ITEMS_FILE, type ItemFacts } from '../shared/items'
import { forWindow, linkKey, linkStatus, lostPercent, type LinkSnapshot } from '../shared/link'
import { areasFrom, dungeonsFrom, headsFrom, logFrom, progressFrom, shownFrom, type QuestsStatus } from '../shared/quests'
import type { Found } from '../shared/search'
import { askable, tipsFrom, type ItemSources, type Tips } from '../shared/tips'
import type { BossDrops } from '../shared/loot'
import { groupFrom } from '../shared/group'
import { arrived, inboxFrom, marksNews, pinFrom, routeNewsFrom, stepFrom, takenFrom } from '../shared/send'
import { guideAskFrom } from '../shared/guide'
import { feedbackLink, sendFeedback } from '../shared/feedback'
import { pageOf, setupComplete, setupPages, type SetupStatus } from '../shared/setup'
import { tilesLine, type TilesStatus } from '../shared/tiles-status'
import { placeWindow, WINDOW, ZOOMS, zoomStep } from '../shared/window'
import { captureAllowed, findGameWindow, loadCapture, onCaptureProblem, programOf, requestCapture, stopCapture } from './capture'
import { readHdr } from './hdr'
import { gameFolderFrom, gameInstallPaths, gameLocale, installedBuild } from './client-files'
import { gameWrittenAt, mapBehind } from './keys'
import { homeAddress, LAN_PORT, startLan, type Lan, type Served } from './lan'
import { startLink } from './link'
import { startBosses } from './bosses'
import { savedStrip, sendLog, startGameLog, type Ask } from './gamelog'
import { startScans } from './scans'
import { describe, fault, pageError, startHealth } from './health'
import { startLog } from './log'
import { startRun } from './run'
import { questieStamp } from './questie'
import type { Answer, Asked, Placed, Drops, Sources } from './questie-worker'
import startQuestieWorker from './questie-worker?nodeWorker'
import { sendSamples, startSamples } from './samples'
import { characterAsked } from '../shared/character'
import { langFor, langNow, offerAll, offered, planned, setLang, t } from '../shared/i18n'
import { accentOf, DEFAULT_THEME, densityOf, themeOf, type Look } from '../shared/themes'
import { WEB_PARTITION, webKeptOf, webUrl } from '../shared/web-pages'
import { workspacesOf } from '../shared/workspaces'
import { addonHearsFonts, addonsFolder, askLangOf, farPart, newsSinceOf, readSettings, setupStatus, writeSettings } from './setup'
import { planLegsFrom, tripChanged, tripOf } from './trip'
import { channelInstalled, hear, installChannel, removeSlots, send as sendSignal, sendOld, sentParts } from './signal'
import { dungeonAsked } from './dungeons'
import { groundAsked } from './ground'
import { faceAsked } from './faces'
import { npcAsked } from './npcs'
import { startShips } from './ships'
import { mapFolder, MAPS_FILE, servedFile, TRAVEL_FILE } from './tiles'
import { QUESTIE_ICONS } from '../shared/packs'
import startTilesWorker from './tiles-worker?nodeWorker'
import { LINGER, startExt } from './ext'
import { hasFeeds, hasPanel, panelsIn } from '../shared/ext'
import { updateFirst, updatesItself } from './update'
import startWalkWorker from './walk-worker?nodeWorker'
import { navFolder } from './nav'
import { encodePng } from './png'
import { planAskFrom, type PlanLeg, type PlanWork } from '../shared/plan'
import { farAskFrom, trackAskFrom, walkAskFrom, type Far, type FarAsk, type Floors, type TrackAsk, type WalkAsk, type WalkPath } from '../shared/walk'
import { startPrices } from './prices'
import { startAlerts } from './alerts'
import { startUndercut } from './undercut'
import type { Listing } from '../shared/ah'

const captureReady = loadCapture().catch((error) => `capture: ${describe(error)}`)

const SHOW_EVERY = 50 // ms between updates of the window: a position must be there well before the arrow needs it (BEHIND in glide.ts)
const LOG_EVERY = 5000 // ms between writes of the measures
const SHOW_AFTER = 3000 // ms after which the window shows itself even if its page has not said it is drawn
const GAME_SETTLED = 3000 // ms a file the game wrote is left alone before it is read: the game may still be writing it

const BLANK = Buffer.from('R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', 'base64') // a see-through picture of one pixel

// Hardware acceleration, as the settings had it when the app started: Electron takes it only before it is ready.
// Without it Chromium draws WebGL on the processor (WARP), so the compass and the 3D view still work, slower.
const GPU = readSettings(join(app.getPath('userData'), 'settings.json')).noGpu !== true
if (!GPU) app.disableHardwareAcceleration()

// The window gets the map's files through an address of its own, twinmap://tiles/..., and only those.
protocol.registerSchemesAsPrivileged([{ scheme: 'twinmap', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }])

// The game folder: the one the player picked, else the one of the game that is running, else the
// one the game's installer wrote down. TWINMAP_GAME, for trials, is looked at alone (a folder with no game in it: none found).
// Each is looked at only when the one before gives none, and the installer's word (reg.exe on Windows) once a minute at most.
const INSTALL_ASKED_EVERY = 60_000
let installAskedAt = -Infinity
function findGameFolder(picked: string | undefined): string | null {
  if (process.env.TWINMAP_GAME !== undefined) return gameFolderFrom([process.env.TWINMAP_GAME])
  const found = gameFolderFrom([picked ?? null])
  if (found) return found
  const running = findGameWindow()
  if (running !== null) return gameFolderFrom([programOf(running)])
  if (Date.now() - installAskedAt < INSTALL_ASKED_EVERY) return null
  installAskedAt = Date.now()
  return gameFolderFrom(gameInstallPaths())
}

// Makes the map tiles from the game's files, once per build of the game, and keeps the latest word on it.
// The folder: TWINMAP_DATA when set (for trials), else as the place of the app says (mapFolder). Only the installer
// leaves an uninstaller beside the app: one run from the sources or from a build folder keeps the map with the usual ones.
const INSTALLED = process.platform === 'win32' && existsSync(join(dirname(process.execPath), 'Uninstall Twinmap.exe'))
type Picture = 'items' | 'pictures' | 'ground' | 'dungeon' | 'npc' | 'face' | 'character'
function startTiles(gameFolder: string | null): { status: () => TilesStatus; item: (kind: Picture, id: number | string) => Promise<boolean>; settled: () => Promise<void>; damaged: () => number; stop: () => void } {
  let status: TilesStatus = { state: 'looking' }
  if (!gameFolder) return { status: () => ({ state: 'no-game' }), item: () => Promise.resolve(false), settled: () => Promise.resolve(), damaged: () => 0, stop: () => {} }
  // Whoever waits for the map to be ready, or to have failed.
  let waiting: (() => void)[] = []
  const settle = (): void => {
    if (status.state === 'looking' || status.state === 'converting') return
    for (const go of waiting) go()
    waiting = []
  }
  const base = process.env.TWINMAP_DATA ?? mapFolder(process.env.LOCALAPPDATA ?? app.getPath('userData'), INSTALLED ? process.execPath : null)
  const worker = startTilesWorker({ workerData: { gameFolder, base, nav: navFolder(), openmap: join(dirname(navFolder()), 'openmap') } })
  // The picture of an item, or of a spell by its file, the folder does not have yet is made by the worker, which has the game's archive (item-icons.ts).
  const items = new Map<string, ((made: boolean) => void)[]>()
  const damaged = new Set<number>() // the files of the game the buildings and objects are made without (damage.ts)
  worker.on('message', (told: TilesStatus | { asked: string; made: boolean } | { buildings: { problem?: string; damaged?: number[] } }) => {
    // the buildings of the 3D view, made after the rest (buildings.ts): the view asks for them by itself
    if ('buildings' in told) {
      for (const id of told.buildings.damaged ?? []) damaged.add(id)
      return void (told.buildings.problem && fault(`buildings: ${told.buildings.problem}`))
    }
    if (!('asked' in told)) {
      if (told.state === 'failed') fault(`map: ${told.message}`)
      status = told
      return settle()
    }
    for (const answer of items.get(told.asked) ?? []) answer(told.made)
    items.delete(told.asked)
  })
  // The pictures still awaited when the thread is gone: none made.
  const unmade = (): void => {
    for (const answers of items.values()) for (const answer of answers) answer(false)
    items.clear()
  }
  worker.on('error', (e) => {
    fault(`map: worker stopped: ${describe(e)}`)
    status = { state: 'failed', message: e instanceof Error ? e.message : String(e) }
    settle()
    unmade()
  })
  const item = (kind: Picture, id: number | string): Promise<boolean> =>
    new Promise((answer) => {
      const asked = `${kind}/${id}`, waiting = items.get(asked)
      if (waiting) return void waiting.push(answer)
      items.set(asked, [answer])
      worker.postMessage({ kind, id })
    })
  const settled = (): Promise<void> => (status.state === 'looking' || status.state === 'converting' ? new Promise((go) => waiting.push(go)) : Promise.resolve())
  const stop = (): void => {
    void worker.terminate()
    for (const go of waiting) go()
    waiting = []
    unmade()
  }
  return { status: () => status, item, settled, damaged: () => damaged.size, stop }
}

// Askings of a worker thread, each waiting under its number for the answer that carries it.
function numbered<E>(): { add: (waiting: E) => number; take: (id: number) => E | undefined; drain: () => E[] } {
  const waiting = new Map<number, E>()
  let last = 0
  return {
    add: (e) => (waiting.set(++last, e), last),
    take: (id) => {
      const e = waiting.get(id)
      waiting.delete(id)
      return e
    },
    drain: () => {
      const all = [...waiting.values()]
      waiting.clear()
      return all
    },
  }
}

// The quests on the map: the player's QuestieDB is opened once, and asked for the pins of what
// Questie shows each time the addon tells something new. tell: called with every answer.
function startQuests(
  gameFolder: string | null,
  tell: (status: QuestsStatus) => void,
): { show: (section: unknown, log?: unknown, objectives?: unknown, areas?: unknown) => void; search: (typed: string) => Promise<Found[]>; sources: (item: number) => Promise<ItemSources>; drops: (npc: number, items: number[]) => Promise<BossDrops>; placed: (asks: Ask[], maps: string | null) => Promise<boolean[]>; stop: () => void } {
  const NONE: ItemSources = { sold: [], drops: [], found: [] }, NO_DROPS: BossDrops = { drops: [], many: [] }
  const ALL = (asks: Ask[]): Promise<boolean[]> => Promise.resolve(asks.map(() => true))
  if (!gameFolder) return { show: () => {}, search: () => Promise.resolve([]), sources: () => Promise.resolve(NONE), drops: () => Promise.resolve(NO_DROPS), placed: ALL, stop: () => {} }
  const worker = startQuestieWorker({ workerData: { gameFolder, lang: langNow() } })
  // A search waits for the answer that carries its number.
  const asked = numbered<(found: Found[]) => void>(), askedSources = numbered<(sources: ItemSources) => void>(), askedDrops = numbered<(drops: BossDrops) => void>(), askedPlaced = numbered<{ answer: (placed: boolean[]) => void; fail: (why: Error) => void }>()
  let dead = false
  const post = (message: Asked): void => worker.postMessage(message)
  worker.on('message', (told: QuestsStatus | Answer | Sources | Drops | Placed) => {
    if ('placed' in told) return void askedPlaced.take(told.id)?.answer(told.placed)
    if ('sources' in told) return void askedSources.take(told.id)?.(told.sources)
    if ('drops' in told) return void askedDrops.take(told.id)?.(told.drops)
    if (!('found' in told)) return tell(told)
    asked.take(told.id)?.(told.found)
  })
  // The thread gone, stopped or fallen over: what was asked of it is answered with nothing found.
  const gone = (): void => {
    for (const answer of asked.drain()) answer([])
    for (const answer of askedSources.drain()) answer(NONE)
    for (const answer of askedDrops.drain()) answer(NO_DROPS)
    // What QuestieDB has cannot be told: the sessions wait in the game's file for the app to open again.
    dead = true
    for (const { fail } of askedPlaced.drain()) fail(new Error('QuestieDB could not be read'))
  }
  worker.on('error', (e) => {
    fault(`quests: worker stopped: ${describe(e)}`)
    tell({ questie: null, pins: [], fixed: [] }) // no quests on the map; the rest of the app goes on
    gone()
  })
  let last = ''
  return {
    // log: the game's own log, which the addon sends where Questie is not running. objectives: how far each quest is. areas: where the game's own map puts them.
    show: (section, log, objectives, areas) => {
      const told = JSON.stringify([section ?? null, log ?? null, objectives ?? null, areas ?? null])
      if (told === last) return
      last = told
      const own = section ? null : logFrom(log), progress = progressFrom(objectives), heads = own && headsFrom((log as { heads?: unknown }).heads), dungeons = own && dungeonsFrom(log)
      post({ ...(own ? { log: own, ...(heads && { heads }), ...(dungeons && { dungeons }) } : { shown: shownFrom(section) }), progress, areas: areasFrom(areas) })
    },
    search: (typed) => new Promise((answer) => post({ search: typed, id: asked.add(answer) })),
    sources: (item) => new Promise((answer) => post({ sources: item, id: askedSources.add(answer) })),
    drops: (npc, items) => new Promise((answer) => post({ boss: npc, items, id: askedDrops.add(answer) })),
    placed: (asks, maps) =>
      new Promise((answer, fail) => {
        if (dead) return fail(new Error('QuestieDB could not be read'))
        post({ placed: asks, id: askedPlaced.add({ answer, fail }), maps })
      }),
    stop: () => {
      void worker.terminate()
      gone()
    },
  }
}

// The ways on foot: found on a thread of its own, each asking answered under its number.
function startWalks(gameFolder: string | null, roads: boolean): { find: (ask: WalkAsk) => Promise<WalkPath>; far: (ask: FarAsk) => Promise<Far>; track: (ask: TrackAsk) => Promise<Floors>; plan: (work: PlanWork) => Promise<PlanLeg[] | null>; stop: () => void } {
  const worker = startWalkWorker({ workerData: { gameFolder, shipped: navFolder(), roads } })
  const asked = numbered<(path: WalkPath | Far | Floors | PlanLeg[]) => void>()
  worker.on('message', (told: { id: number; path: WalkPath | Far | Floors | PlanLeg[] }) => asked.take(told.id)?.(told.path))
  // The thread gone: no line on the map, distances as the crow flies; the rest of the app goes on.
  const gone = (): void => {
    for (const answer of asked.drain()) answer(null)
  }
  worker.on('error', (e) => {
    fault(`walk: worker stopped: ${describe(e)}`)
    gone()
  })
  const ask = <T extends WalkPath | Far | Floors | PlanLeg[]>(what: WalkAsk | FarAsk | TrackAsk | PlanWork): Promise<T | null> =>
    new Promise((answer) => worker.postMessage({ id: asked.add(answer as (path: WalkPath | Far | Floors | PlanLeg[]) => void), ask: what }))
  return {
    find: (what) => ask<WalkPath>(what),
    far: async (what) => (await ask<Far>(what)) ?? what.to.map(() => null),
    track: (what) => ask<Floors>(what),
    // The journey to a point without Shortest Path (shared/plan.ts), with the travel.json of the map shown.
    plan: (work) => ask<PlanLeg[]>(work),
    stop: () => {
      void worker.terminate()
      gone()
    },
  }
}

// The app's record of what happened to it, for the player to copy into a report.
const record = startLog(join(app.getPath('userData'), 'twinmap.log'))
// What falls over in the main process goes in the record, and in the reports of the app's health (health.ts).
process.on('uncaughtExceptionMonitor', (e, origin) => fault(`${origin}: ${describe(e)}`))
const run = startRun(join(app.getPath('userData'), 'run.json'), app.getVersion())
const lastRun = run.fell && `last run: Twinmap ${run.fell} ended without closing`
// What fell over in this run or as the one before ended, the latest, for Feedback to say (feedbackDetails); null while nothing did.
let fell = lastRun
app.on('quit', run.close)
// Chromium's own processes, the one that draws (GPU) first of all: when it falls over too often the whole app ends with it.
// The page has its own word (render-process-gone, in createWindow).
app.on('child-process-gone', (_event, gone) => {
  const line = `process gone: ${gone.name || gone.type} (${gone.reason}, code ${gone.exitCode})`
  if (gone.reason === 'clean-exit') return record.say(line)
  fault((fell = line))
})
// A console with nowhere to go (a launcher that started the app and has gone, its pipe closed) is nothing the app did:
// what anything writes there is lost, and its failure is not an error the app stops on.
for (const stream of [process.stdout, process.stderr]) stream.on('error', () => {})
process.on('unhandledRejection', (why) => fault(`unhandled rejection: ${describe(why)}`))
// Every send to the game goes in the record: its number, the parts it changes by kind (the name of
// a mark holds its place, which the record does not keep), and how it goes: in how many fonts, or,
// to an addon from before the fonts carried everything, in the font or in a slot.
const send = (addons: string, changed: Record<string, unknown>, fonts: boolean, whole = false): { seq: number } => {
  const kinds = [...new Set(Object.keys(changed).map((part) => /^[a-z]*/i.exec(part)![0]))].join(' ')
  if (fonts) {
    const sent = sendSignal(addons, changed, whole)
    // Not the character's place inside a dungeon, which goes every second and a half, nor the minute's word that the app runs.
    if (kinds !== 'here' && kinds !== 'alive') record.say(`sent ${sent.seq}: ${kinds}, ${sent.bytes} bytes, in ${sent.pieces === 1 ? 'the font' : `${sent.pieces} fonts`}`)
    return sent
  }
  const sent = sendOld(addons, changed)
  record.say(`sent ${sent.seq}: ${kinds}, ${sent.bytes} bytes, ${sent.inFont ? 'in the font' : 'in a slot'}, to an older addon`)
  return sent
}

// The addon reads news every 5 s: a pause asked again sooner would only ask the same twice.
const PAUSE_AGAIN = 10_000
// How often the addon is told the app runs (the part "alive"), and what it is told: the app's clock in whole seconds.
const ALIVE_EVERY = 60_000
const aliveNow = (): number => Math.floor(Date.now() / 1000)

// macOS window buttons: they would cover the character name in our top row,
// so they stay hidden and fade in only while the pointer is near the top-left corner of that row,
// centred in it. Polled in the main process: no page or preload change, and nothing on Windows.
const MAC_BUTTON_HEIGHT = 16, MAC_CORNER_WIDTH = 96, MAC_HIDE_AFTER = 600 // px, px, ms
const macButtonsAt = (zoom: number): { x: number; y: number } =>
  ({ x: 14, y: Math.max(0, Math.round((WINDOW.top * zoom - MAC_BUTTON_HEIGHT) / 2)) })
function macButtons(win: BrowserWindow): void {
  let shown = true, hideAt = 0
  const check = (): void => {
    if (win.isDestroyed()) return
    const zoom = win.webContents.getZoomFactor(), point = screen.getCursorScreenPoint(), bounds = win.getBounds()
    // Fullscreen: macOS shows the buttons with the menu bar; hiding them there would also hide the
    // green exit button, so they stay visible until fullscreen ends and corner hiding resumes.
    const full = win.isFullScreen()
    const near = win.isVisible() && !full
      && point.x >= bounds.x && point.x < bounds.x + MAC_CORNER_WIDTH * zoom
      && point.y >= bounds.y && point.y < bounds.y + WINDOW.top * zoom
    if (near) hideAt = Date.now() + MAC_HIDE_AFTER
    const want = full || near || Date.now() < hideAt
    if (want !== shown) {
      win.setWindowButtonVisibility(want)
      shown = want
    }
  }
  // Polled only while the window can be seen: hidden or in the Dock, nothing to show.
  let timer: ReturnType<typeof setInterval> | undefined
  const rest = (): void => {
    clearInterval(timer)
    timer = undefined
  }
  const watch = (): void => {
    rest()
    timer = setInterval(check, 100)
    check()
  }
  win.on('hide', rest)
  win.on('minimize', rest)
  win.on('show', watch)
  win.on('restore', watch)
  win.on('closed', rest)
  watch()
}

// The Web panel (M28) shows a page of the player's in a webview: one kind only, in its own session, with nothing of the
// app in it (no preload, no Node), and never anything but the web or a file of the PC. A link that opens a window opens in
// the panel instead; the page is granted no permission (notifications, place, camera, microphone).
function guardWeb(win: BrowserWindow): void {
  const allowed = (url: string): boolean => url === 'about:blank' || webUrl(url) !== null
  win.webContents.on('will-attach-webview', (event, prefs, params) => {
    delete prefs.preload
    Object.assign(prefs, { nodeIntegration: false, nodeIntegrationInSubFrames: false, contextIsolation: true, sandbox: true, webSecurity: true, allowRunningInsecureContent: false })
    if (params.partition !== WEB_PARTITION || !allowed(params.src ?? 'about:blank')) event.preventDefault()
  })
  win.webContents.on('did-attach-webview', (_event, guest) => {
    guest.setWindowOpenHandler(({ url }) => {
      if (webUrl(url)) void guest.loadURL(url)
      return { action: 'deny' }
    })
    const stay = (event: Electron.Event, url: string): void => {
      if (!allowed(url)) event.preventDefault()
    }
    guest.on('will-navigate', stay)
    guest.on('will-redirect', stay)
  })
  const web = session.fromPartition(WEB_PARTITION)
  web.setPermissionRequestHandler((_contents, _permission, done) => done(false))
  web.setPermissionCheckHandler(() => false)
}

function createWindow(): void {
  // The window opens where it was closed: monitor, place, size, and maximized if it was.
  const placeFile = join(app.getPath('userData'), 'window.json')
  let saved: unknown = null
  try {
    saved = JSON.parse(readFileSync(placeFile, 'utf8'))
  } catch {
    // first run, or a file that cannot be read: the window opens centred
  }
  const place = placeWindow(saved, screen.getAllDisplays().map((d) => d.workArea), screen.getPrimaryDisplay().workArea)

  // No title bar of the system: the top row of the page is the title bar, and Windows draws its three buttons over it.
  const win = new BrowserWindow({
    title: 'Twinmap',
    ...place,
    minWidth: WINDOW.minWidth,
    minHeight: WINDOW.minHeight,
    backgroundColor: WINDOW.background,
    opacity: 0, // see-through until the opening screen is drawn on it: never an empty window
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#00000000', symbolColor: WINDOW.symbols, height: WINDOW.top },
    // macOS: the three buttons sit centred in our top row (see macButtons below).
    ...(process.platform === 'darwin' ? { trafficLightPosition: macButtonsAt(1) } : {}),
    // webviewTag: the Web panel (M28), whose webview guardWeb keeps to itself.
    webPreferences: { preload: join(__dirname, '../preload/index.js'), webviewTag: true },
  })
  guardWeb(win)
  if (process.platform === 'darwin') macButtons(win)
  if ((saved as { maximized?: unknown } | null)?.maximized === true) win.maximize()
  // The page says when its opening screen is drawn; a page that never says so is shown all the same.
  // (A window kept hidden instead draws nothing new until it is shown, and is seen empty for a moment.)
  const open = (): void => {
    if (!win.isDestroyed()) win.setOpacity(1)
  }
  ipcMain.once('drawn', open)
  setTimeout(open, SHOW_AFTER)
  win.on('close', () => {
    try {
      writeFileSync(placeFile, JSON.stringify({ ...win.getNormalBounds(), maximized: win.isMaximized() }))
    } catch {
      // not being able to remember the place is no reason to refuse to close
    }
  })
  // F11: full screen and back. The top row stays.
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || input.key !== 'F11') return
    win.setFullScreen(!win.isFullScreen())
    event.preventDefault()
  })

  // A page that falls over (out of memory, a crash) is said in the record and loaded again, at once or, when it was already
  // loaded again less than a minute ago, once the minute is up: never a window left empty, never one that loads again and again.
  let reloadedAt = 0
  win.webContents.on('render-process-gone', (_event, gone) => {
    const line = `window: page gone (${gone.reason}, code ${gone.exitCode})`
    if (gone.reason === 'clean-exit') return record.say(line)
    const wait = Math.max(0, reloadedAt + 60_000 - Date.now())
    fell = line
    fault(`${line}, loaded again${wait ? ' after a minute' : ''}`)
    reloadedAt = Date.now() + wait
    setTimeout(() => win.isDestroyed() || win.webContents.reload(), wait)
  })
  win.on('session-end', run.close) // Windows closes: the app is ended with no word more
  win.webContents.on('unresponsive', () => fault('window: page not answering'))
  // An error the page did not catch, as its console tells it; not the pictures it could not find, which are many and expected.
  win.webContents.on('console-message', (e) => {
    if (e.level === 'error' && e.message.startsWith('Uncaught')) fault(pageError(e.message, e.sourceId, e.lineNumber))
  })
  win.webContents.on('responsive', () => record.say('window: page answering again'))

  // In development the renderer comes from the dev server, in a build from disk.
  // TWINMAP_KIT opens the trial page of the basic controls instead of the app.
  const devUrl = process.env.ELECTRON_RENDERER_URL, hash = process.env.TWINMAP_KIT ? 'kit' : ''
  if (devUrl) void win.loadURL(`${devUrl}#${hash}`)
  else void win.loadFile(join(__dirname, '../renderer/index.html'), { hash })

  const settingsFile = join(app.getPath('userData'), 'settings.json')
  const settings = readSettings(settingsFile)
  let gameFolder = findGameFolder(settings.gameFolder)
  // The language: the one chosen in the settings, else the game's, else English. The pages ask for it as they load.
  // TWINMAP_LANGS=all, for trials, offers the languages written but not out yet.
  if (process.env.TWINMAP_LANGS === 'all') offerAll()
  const gameLang = (): string | null => (gameFolder ? gameLocale(gameFolder) : null)
  setLang(langFor(settings.lang, gameLang()))
  // Asked once, as the app starts, for a player who had Twinmap before it spoke the game's language (LangAsk.svelte).
  let askLang = askLangOf(settings, gameLang(), offered)
  // The participation programme: with the choice on, the samples of a run in a dungeon are sent when the
  // character leaves it. With it off nothing is kept and nothing is sent. TWINMAP_SAMPLES, for trials, names another address.
  const participates = (): boolean => settings.participate === true
  // A Twinmap run from its sources (a trial, a .cmd launcher: version 0.0.0) sends nothing to the real server: it reads the
  // real game with a log-sent.json of its own and would send again what the installed app sent. A trial's TWINMAP_SAMPLES still gets it.
  const sends = (): boolean => participates() && (app.isPackaged || process.env.TWINMAP_SAMPLES !== undefined)
  const flightMasters = (): true | 0 => farPart(settings) // the place in dungeons from the flight masters, as the addon is told it
  const samples = startSamples(participates)
  const bosses = startBosses(participates, app.getVersion()) // where the bosses die, sent at the same moment (bosses.ts)
  const link = startLink(
    () => {
      const made = tiles.status()
      return made.state === 'ready' ? made.folder : null
    },
    (report, seen, own, now, loaded, heard) => {
      const run = samples.take(report, seen, own, now, loaded, heard), killed = bosses.take(report, now)
      if (!(run || killed) || !gameFolder || !sends()) return
      const build = installedBuild(gameFolder)?.version, locale = gameLocale(gameFolder)
      if (!build || !locale) return record.say('samples: not sent, the build or the language of the game is not known')
      const said = { app: app.getVersion(), build, locale }
      if (run) void sendSamples(run, said, sends, process.env.TWINMAP_SAMPLES).then((sent) => record.say(`samples: ${sent} of ${run.samples.length} sent`))
      if (killed) void sendLog([killed], said, sends, process.env.TWINMAP_SAMPLES?.replace(/sample$/, 'log')).then((sent) => record.say(`bosses: ${sent.length ? 'sent' : 'not sent'}`))
    },
    // The addon draws again while paused (a /reload, a login): asked once more, but not before it had time to read the last ask.
    () => {
      if (paused && Date.now() - pauseToldAt > PAUSE_AGAIN) tellPause()
    },
    updatesItself() && settings.noUpdates !== true,
    () => flightMasters() === true,
    // The addon adds a still line beside its strip, unless the player has chosen without, and tells the player (Strip.lua).
    (edge) => {
      record.say(`filter: the strip at the ${edge} edge comes sharpened, the addon is asked for the line beside it`)
      if (!gameFolder || !addonHearsFonts(gameFolder)) return
      try {
        send(addonsFolder(gameFolder), { filter: true }, true)
      } catch {
        record.say('filter: not told, the way to the addon is not ready')
      }
    },
    // The addon cuts what it says in shorter blocks, which end before what covers the strip (Strip.lua).
    (cells) => {
      if (cells === blockCells) return
      record.say(cells ? `cover: part of the strip is covered, the addon is asked for blocks of ${cells} cells at most` : 'cover: the game closed, the addon is asked for blocks of any length')
      blockCells = cells
      if (!gameFolder || !addonHearsFonts(gameFolder)) return
      try {
        send(addonsFolder(gameFolder), { cells }, true)
      } catch {
        // the way to the addon is not ready: the start send tells it
      }
    },
    (told, counted) => {
      const clock = (m: number): string => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
      record.say(`hour: the game says ${clock(told)}, ${clock(counted)} was counted: not taken until it says so again`)
    },
  )
  // How many cells of the strip a block may take, false for the whole edge: found again at each run of the app and of the
  // game, since what covered the strip may be gone.
  let blockCells: number | false = false
  // The Pause button: the app stops reading the strip and asks the addon to stop drawing it, for this run
  // of the app and that session of the game's interface alone. The part "pause" is a number new at every
  // ask, so that an ask after a /reload is news; false takes it back. Never kept: the app starts unpaused.
  let paused = false, pauseToldAt = 0
  const tellPause = (): void => {
    if (!gameFolder || !addonHearsFonts(gameFolder)) return // an addon from before the fonts has no pause: the app alone stops
    pauseToldAt = Date.now()
    try {
      send(addonsFolder(gameFolder), { pause: paused ? pauseToldAt : false }, true)
    } catch {
      record.say('pause: not told, the way to the addon is not ready')
    }
  }
  let tiles = startTiles(gameFolder)
  // The pins go to the window when they change, and once more when its page has loaded.
  let questsNow: QuestsStatus = { questie: null, pins: [] }
  const tellQuests = (status: QuestsStatus): void => {
    questsNow = { ...status, fixed: status.fixed ?? questsNow.fixed } // the fixed pins come once: kept for a page that loads later
    if (!win.isDestroyed()) win.webContents.send('quests', status)
    lan?.tell('quests', questsNow)
  }
  let quests = startQuests(gameFolder, tellQuests)
  // The addon's log of the participation programme, read from the settings the game saves (gamelog.ts).
  const gameLog = startGameLog(
    () => gameFolder,
    join(app.getPath('userData'), 'log-sent.json'),
    () => {
      const build = gameFolder && installedBuild(gameFolder)?.version, locale = gameFolder && gameLocale(gameFolder)
      return build && locale ? { app: app.getVersion(), build, locale } : null
    },
    sends,
    record.say,
    process.env.TWINMAP_SAMPLES?.replace(/sample$/, 'log'),
    // What QuestieDB has with a place is not sent; an NPC talked to, unless QuestieDB has it elsewhere.
    (asks) => {
      const made = tiles.status()
      return quests.placed(asks, made.state === 'ready' ? join(made.folder, MAPS_FILE) : null)
    },
  )
  // The scans of the Chinese auction houses (M30): a yes of their own. TWINMAP_AUCTION, for trials, names another address: a
  // Twinmap run from its sources sends none without it.
  const sharesAuction = (): boolean => settings.shareAuction === true
  const scans = startScans(() => gameFolder, join(app.getPath('userData'), 'scans-sent.json'), app.getVersion(), () => sharesAuction() && (app.isPackaged || process.env.TWINMAP_AUCTION !== undefined), record.say, process.env.TWINMAP_AUCTION)
  // The app's health, for the same programme: its errors and the times of its looks at the minimap (health.ts).
  const health = startHealth(
    sends,
    () => {
      const build = gameFolder && installedBuild(gameFolder)?.version, locale = gameFolder && gameLocale(gameFolder)
      return build && locale ? { app: app.getVersion(), build, locale } : null
    },
    (): [string, string][] => [...(gameFolder ? [[gameFolder, '<game>'] as [string, string]] : []), [app.getPath('userData'), '<data>'], [app.getAppPath(), '<app>'], [dirname(process.execPath), '<app>'], [app.getPath('temp'), '<temp>'], [app.getPath('home'), '<home>']],
    () => [userInfo().username, hostname(), ...Object.keys(sheets).flatMap((key) => key.split(' '))],
    record.say,
    process.env.TWINMAP_SAMPLES?.replace(/sample$/, 'errors'),
  )
  if (lastRun) fault(lastRun) // here, where the reports have begun
  let walks = startWalks(gameFolder, settings.roads === true)
  // Another game folder, picked or found after the start: what reads the game's files starts again on it.
  // When the game last wrote its build or its keys, as what reads its files last started on them (keys.ts).
  let gameReadAt = gameFolder ? gameWrittenAt(gameFolder) : 0
  // QuestieDB as its thread last opened it, and as the last look found it (look, below).
  let questieRead = gameFolder ? questieStamp(gameFolder) : '', questieSeen = questieRead
  const readQuestie = (): void => {
    questieRead = questieSeen = gameFolder ? questieStamp(gameFolder) : ''
    quests.stop()
    quests = startQuests(gameFolder, tellQuests)
  }
  const readGame = (): void => {
    gameReadAt = gameFolder ? gameWrittenAt(gameFolder) : 0
    tiles.stop()
    tiles = startTiles(gameFolder)
    readQuestie()
    walks.stop()
    walks = startWalks(gameFolder, settings.roads === true)
  }
  // A file of the map, for the window and for a phone on the home network alike.
  // The pictures of the characters (shared/portrait.ts): a PNG each beside the settings, named by the letters of the character's name.
  const portraitsFolder = join(app.getPath('userData'), 'portraits')
  const portraitFile = (key: string): string => join(portraitsFolder, `${Buffer.from(key).toString('hex')}.png`)
  const served = async (path: string): Promise<Served> => {
    const portrait = /^\/portraits\/([^/]+)\.png$/.exec(path)
    if (portrait) {
      let key = ''
      try {
        key = decodeURIComponent(portrait[1]!)
      } catch {
        // not a name
      }
      const bytes = key ? await readFile(portraitFile(key)).catch(() => null) : null
      return bytes ? { status: 200, type: 'image/png', bytes } : { status: 404 }
    }
    // A picture of Questie's pack (shared/packs.ts), read from its folder in the player's AddOns, never copied: none
    // where Questie is not installed, and Settings then does not offer that pack.
    const questie = /^\/questie\/([a-z_]+)\.png$/.exec(path)
    if (questie) {
      const bytes = gameFolder && QUESTIE_ICONS.has(questie[1]!) ? await readFile(join(addonsFolder(gameFolder), 'Questie', 'Icons', `${questie[1]}.png`)).catch(() => null) : null
      return bytes ? { status: 200, type: 'image/png', bytes } : { status: 404 }
    }
    // The picture of an item is made the first time it is asked for; one the game has none of is no picture at all. One asked
    // before the map is ready (the Character panels, at the start) waits for it: answered missing, the page would drop it.
    // So do the items' facts, made again at most starts and asked for once by the panels that show names (inbox issue 43),
    // and the names of the auction house's categories, asked for once with them.
    const item = /^\/(items|pictures)\/(\d+)\.png$/.exec(path), face = faceAsked(path)
    if (item || face !== null || path === `/${ITEMS_FILE}` || path === `/${ITEM_LINES_FILE}` || path === `/${AH_NAMES_FILE}`) await tiles.settled()
    const status = tiles.status()
    const file = status.state === 'ready' ? servedFile(status.folder, path) : null
    let bytes = file ? await readFile(file).catch(() => null) : null
    if (item && file && !bytes) bytes = (await tiles.item(item[1] as Picture, Number(item[2]))) ? await readFile(file).catch(() => null) : null
    // The ground's own textures of the 3D view are made the same way, the first time the view asks (ground.ts).
    const ground = groundAsked(path)
    if (ground !== null && file && !bytes) bytes = (await tiles.item('ground', ground)) ? await readFile(file).catch(() => null) : null
    // So are the NPCs (npcs.ts).
    const npc = npcAsked(path)
    if (npc !== null && file && !bytes) bytes = (await tiles.item('npc', npc)) ? await readFile(file).catch(() => null) : null
    // And the portraits of the bosses (faces.ts).
    if (face !== null && file && !bytes) bytes = (await tiles.item('face', face)) ? await readFile(file).catch(() => null) : null
    // And the player's character, by how it looks and what it wears (characters.ts): one not to be read is no model at all.
    if (file && !bytes && characterAsked(path)) bytes = (await tiles.item('character', path)) ? await readFile(file).catch(() => null) : null
    // So are the buildings and objects of a dungeon, the first time it is opened in 3D (dungeons.ts); and its lists are
    // always asked of the one making, which knows those made before in a way since changed and makes them again
    const dungeon = dungeonAsked(path)
    if (dungeon !== null && file && (!bytes || path.endsWith('.json'))) bytes = (await tiles.item('dungeon', dungeon)) ? await readFile(file).catch(() => null) : bytes // a game not to be read keeps what it had
    if ((item || face !== null) && !bytes) return { status: 404 }
    // Where the game has no picture there is no file. That is the sea, not a fault: an empty picture for
    // a tile and an empty answer for a block, so the page logs no error for it.
    if (!bytes) return file?.endsWith('.png') ? { status: 200, type: 'image/gif', bytes: BLANK } : { status: file ? 204 : 404 }
    return { status: 200, type: file!.endsWith('.png') ? 'image/png' : file!.endsWith('.json') ? 'application/json' : 'application/octet-stream', bytes }
  }
  win.webContents.on('did-finish-load', () => win.webContents.send('quests', questsNow))

  // What a page may ask for from either place, the app's own window or a phone on the home network.
  // Each checks what it is given.
  const calls: Record<string, (...args: unknown[]) => unknown> = {}
  const asks = (name: string, answer: (...args: unknown[]) => unknown): void => {
    calls[name] = answer
    ipcMain.handle(name, (_event, ...args: unknown[]) => answer(...args))
  }
  // The route and My pins: one copy for every screen, in a file beside the settings. A screen that
  // changes one tells it here, and every screen is told. Written whole to a file of its own and
  // then put in place of the old one: a write cut short never leaves half of the pins.
  // Each character keeps its own route and pins, by the name the sheet uses. Until a character is heard
  // the copy is the one kept before, as it was for the whole account.
  const keptFile = join(app.getPath('userData'), 'kept.json')
  let book = keptBookFrom(null)
  try {
    book = keptBookFrom(JSON.parse(readFileSync(keptFile, 'utf8')))
  } catch {
    // never kept: the window hands over what it kept by itself before this was shared
  }
  let kept = book.kept
  const writeKept = (): void => {
    try {
      writeAtomic(keptFile, JSON.stringify(keptBookOut(book)))
    } catch {
      // kept for this run only
    }
  }
  const tellKept = (): void => {
    if (!win.isDestroyed()) win.webContents.send('kept', kept)
    lan?.tell('kept', kept)
  }
  win.webContents.on('did-finish-load', tellKept)
  asks('keep', (key: unknown, value: unknown): void => {
    const now = keep(kept, key, value)
    if (JSON.stringify(now) === JSON.stringify(kept)) return
    kept = now
    book = keptMine({ ...book, kept })
    writeKept()
    tellKept()
  })
  // The character in the game, from the section "char": the sheet does not come for one whose sheet the app already holds.
  // The same one again, as after a /reload, keeps the copy in sight. The game is told at once, or at a later look (gameBehind).
  let tellGameKept = (): boolean => false, gameBehind = false
  const seeCharacter = (who: string): void => {
    if (!who || book.who === who) return
    const first = !book.who
    book = keptFor(book, who)
    kept = book.kept
    writeKept()
    if (first) return
    tellKept()
    gameBehind = !tellGameKept()
  }
  // The prices of the auction house the window shows (M18-F7): asked for by the window, which knows
  // the house, and kept beside the settings. TWINMAP_PRICES, for trials, names another address.
  // Alerts on those prices (M18-F10), checked at every new listing; a met one goes to the game too when asked (sendParts, below).
  const alerts = startAlerts(join(app.getPath('userData'), 'alerts.json'), (all) => {
    if (!win.isDestroyed()) win.webContents.send('alerts', all)
    lan?.tell('alerts', all)
  }, (parts) => void sendParts(parts))
  let checked: Listing | null = null
  let undercut: ReturnType<typeof startUndercut> | null = null // My auctions (M26-F9): made once the sheets are read, below
  const prices = startPrices(join(app.getPath('userData'), 'prices'), (told) => {
    if (!win.isDestroyed()) win.webContents.send('prices', told)
    lan?.tell('prices', told)
    if (told.listing !== checked) {
      alerts.check((checked = told.listing))
      undercut?.check(checked)
    }
  }, process.env.TWINMAP_PRICES)
  // The houses shown beside it (M26-F3): Blackwater, and the other side's when the player asks for it. Not to the phone.
  const beside = [0, 1].map((i) => startPrices(join(app.getPath('userData'), 'prices'), (told) => {
    if (!win.isDestroyed()) win.webContents.send('prices-beside', i, told)
  }, process.env.TWINMAP_PRICES))
  win.webContents.on('did-finish-load', () => {
    win.webContents.send('prices', prices.told())
    beside.forEach((b, i) => win.webContents.send('prices-beside', i, b.told()))
    win.webContents.send('alerts', alerts.all())
  })
  asks('ah-alert', (asked: unknown): void => alerts.set(asked, prices.told().listing))
  asks('ah-unalert', (t: unknown): void => alerts.remove(t))
  asks('ah-undercut', (on: unknown): boolean => undercut?.on(on) ?? true)
  asks('ah-house', (region: unknown, house: unknown, others: unknown): void => {
    prices.want(region, house)
    beside.forEach((b, i) => (Array.isArray(others) && others[i] !== undefined ? b.want(region, others[i]) : b.want(null, null)))
  })
  asks('ah-again', (): void => prices.again())
  asks('ah-day-lows', () => prices.dayLows())
  asks('ah-history', (keys: unknown, days: unknown, i: unknown) => (typeof i === 'number' && beside[i] ? beside[i].history(keys, days) : prices.history(keys, days)))
  // What the window may ask for, and only this: to let the player pick the game folder, to open the
  // addon's page on CurseForge in the browser, and (further down) to keep the window over the others.
  ipcMain.handle('choose-game-folder', async (): Promise<string | null> => {
    const picked = await dialog.showOpenDialog(win, { title: t('app.main.pickFolder'), properties: ['openDirectory'] })
    const chosen = picked.filePaths[0]
    if (picked.canceled || !chosen) return null
    const found = gameFolderFrom([chosen])
    if (!found) return t('app.main.notGame')
    settings.gameFolder = found
    writeSettings(settingsFile, settings)
    if (found !== gameFolder) {
      gameFolder = found
      channel = null
      readGame()
    }
    return null
  })
  // The search of the top row: what was typed, cut to a sane length.
  asks('search', (typed: unknown): Promise<Found[]> => (typeof typed === 'string' ? quests.search(typed.slice(0, 80)) : Promise.resolve([])))
  // Who sells an item, who drops it, where it is found: for its popup.
  asks('item-sources', (item: unknown): Promise<ItemSources> => (Number.isInteger(item) && (item as number) > 0 ? quests.sources(item as number) : Promise.resolve({ sold: [], drops: [], found: [] })))
  asks('boss-drops', (npc: unknown, items: unknown): Promise<BossDrops> => (Number.isInteger(npc) && Array.isArray(items) && items.length <= 200 && items.every(Number.isInteger) ? quests.drops(npc as number, items as number[]) : Promise.resolve({ drops: [], many: [] })))
  // The way on foot between two points of a continent, for the line of the journey.
  asks('walk', (asked: unknown): Promise<WalkPath> => {
    const ask = walkAskFrom(asked)
    return ask ? walks.find(ask) : Promise.resolve(null)
  })
  // The journey to a point without Shortest Path (M24-F5), on the flights and ships of the map shown.
  asks('plan', (asked: unknown): Promise<PlanLeg[] | null> => {
    const ask = planAskFrom(asked), made = tiles.status()
    return ask && made.state === 'ready' ? walks.plan({ ask, travel: join(made.folder, TRAVEL_FILE) }) : Promise.resolve(null)
  })
  // How far on foot from one point to many: for Nearby, the search, the label of a point.
  asks('walk-far', (asked: unknown): Promise<Far> => {
    const ask = farAskFrom(asked)
    return ask ? walks.far(ask) : Promise.resolve([])
  })
  // The floor the character stands on, each time it moves: is something it can walk on over it.
  asks('walk-track', (asked: unknown): Promise<Floors> => {
    const ask = trackAskFrom(asked)
    return ask ? walks.track(ask) : Promise.resolve(null)
  })
  ipcMain.handle('open-curseforge', (_event, addon: unknown) => shell.openExternal(pageOf(addon)))
  // Feedback: an issue on GitHub or a letter in the player's mail program, and no other address.
  ipcMain.handle('open-feedback', (_event, way: unknown, details: unknown) => {
    const link = feedbackLink(way, details)
    if (link) void shell.openExternal(link)
  })
  // The latest lines of the app's record, for the player to copy.
  asks('read-log', (): string => record.read())
  asks('lang', (): string => langNow())
  asks('look', (): Look => ({ theme: settings.theme ?? DEFAULT_THEME, accent: settings.accent ?? 'theme', density: settings.density ?? 'normal' }))
  // What the player wrote in the Feedback window, sent when they press Send. TWINMAP_API, for trials, names another address.
  asks('send-feedback', (sent: unknown): Promise<string | null> => sendFeedback(sent, record.read, process.env.TWINMAP_API))
  // A conversion that failed is started again, from where it stopped: the cause may be gone (a full disk, a folder in use).
  asks('retry-tiles', () => {
    if (tiles.status().state !== 'failed') return
    tiles.stop()
    tiles = startTiles(gameFolder)
  })
  // Where the first run stands, looked at every couple of seconds: an addon installed meanwhile shows by itself.
  // The map on the home network, for a phone or a tablet as the second screen: off until the player
  // turns it on in the settings. The same page, the same map files, and what a page may ask for above.
  let lan: Lan | null = null
  let lanWord: SetupStatus['lan'] = null
  const lookSetup = (): SetupStatus => ({ ...setupStatus(gameFolder, settings, app.getVersion()), ...(process.platform === 'darwin' ? { mac: true, ...(!captureAllowed() ? { screenRecording: false } : {}) } : {}), ...(tiles.damaged() ? { damaged: tiles.damaged() } : {}), ...(fell ? { fell } : {}), lan: lanWord, zoom: settings.zoom ?? 1, gpu: { chosen: settings.noGpu !== true, running: GPU }, lang: langNow(), langs: planned(), gameLang: gameLang(), askLang, newsSince: newsSinceOf(settings, app.getVersion()), ...(settings.workspaces ? { workspaces: settings.workspaces } : {}), ...(settings.web ? { web: settings.web } : {}) })
  const lanUrl = async (): Promise<void> => {
    if (!lan) return
    const address = await homeAddress()
    if (lan) lanWord = address ? { url: `http://${address}:${LAN_PORT}/?k=${settings.lanCode}` } : { error: t('app.main.noNetwork') }
  }
  const turnLan = (on: boolean): void => {
    lan?.stop()
    lan = null
    lanWord = null
    if (!on) return
    if (!settings.lanCode) {
      settings.lanCode = randomBytes(9).toString('base64url')
      writeSettings(settingsFile, settings)
    }
    const started = startLan(LAN_PORT, { code: settings.lanCode, page: join(__dirname, '../renderer'), tile: served, calls }, (message) => {
      if (lan !== started) return
      lan = null
      lanWord = { error: message }
    })
    lan = started
    lan.tell('quests', questsNow)
    lan.tell('kept', kept)
    lan.tell('sheets', sheets)
    lan.tell('rests', rests)
    lan.tell('portraits', portraitsTold())
    lan.tell('prices', prices.told())
    lan.tell('alerts', alerts.all())
    lan.tell('ext', ext.told())
    void lanUrl()
  }
  ipcMain.handle('set-lan', (_event, on: unknown) => {
    settings.lan = on === true
    writeSettings(settingsFile, settings)
    turnLan(settings.lan)
    setup = lookSetup()
  })
  ipcMain.handle('set-far', (_event, on: unknown) => {
    settings.noFar = on !== true
    writeSettings(settingsFile, settings)
    setup = lookSetup()
    // The addon finds the place from the flight masters only while the player lets it: told at once, and at every start (readyChannel).
    if (!gameFolder || !channel) return
    try {
      send(addonsFolder(gameFolder), { far: flightMasters() }, addonHearsFonts(gameFolder))
    } catch {
      // the way to the game is not there: it is told at the next start
    }
  })
  // How much the ways on foot keep to the roads: the thread that finds them starts again, and every page then loads again (App.svelte).
  ipcMain.handle('set-roads', (_event, on: unknown) => {
    if ((settings.roads === true) === (on === true)) return
    settings.roads = on === true
    writeSettings(settingsFile, settings)
    walks.stop()
    walks = startWalks(gameFolder, settings.roads)
    setup = lookSetup()
  })
  // The look for a newer version (update.ts reads the file at each look): off from the next look, on from the next start.
  ipcMain.handle('set-updates', (_event, on: unknown) => {
    settings.noUpdates = on !== true
    writeSettings(settingsFile, settings)
    setup = lookSetup()
  })
  ipcMain.handle('set-participate', (_event, on: unknown) => {
    settings.participate = on === true
    writeSettings(settingsFile, settings)
    setup = lookSetup()
    // The addon keeps its log only after a yes, and lets go of it at a no: told at once, and again at every start (readyChannel).
    if (!gameFolder || !channel) return
    try {
      send(addonsFolder(gameFolder), { log: participates() }, addonHearsFonts(gameFolder))
    } catch {
      // the way to the game is not there: it is told at the next start
    }
  })
  // Share auction prices (M30): the addon scans only after a yes, and at a no throws away what it kept (the part "scan").
  ipcMain.handle('set-share-auction', (_event, on: unknown) => {
    settings.shareAuction = on === true
    writeSettings(settingsFile, settings)
    setup = lookSetup()
    if (!gameFolder || !channel) return
    try {
      send(addonsFolder(gameFolder), { scan: sharesAuction() }, addonHearsFonts(gameFolder))
    } catch {
      // the way to the game is not there: it is told at the next start
    }
  })
  let setup = lookSetup()
  // The addon reads the friends and sends them only while a workspace has their panel (M38-F4, the part "friends"): told when
  // that changes, and at every start (readyChannel).
  const wantsFriends = (): boolean => hasPanel(settings.workspaces, 'friends')
  let friendsTold = wantsFriends()
  const tellFriends = (): void => {
    if (wantsFriends() === friendsTold) return
    friendsTold = wantsFriends()
    if (!gameFolder || !channel) return
    try {
      send(addonsFolder(gameFolder), { friends: friendsTold }, addonHearsFonts(gameFolder))
    } catch {
      // the way to the game is not there: it is told at the next start
    }
  }
  let extOpen = panelsIn(settings.workspaces), feedsOpen = hasFeeds(settings.workspaces) // the panels of other addons in the workspaces, and that of their feeds
  // The way back to the game: once the addon is there, the bank of font names and the slots go next
  // to it, by themselves and once. Where that fails (a folder that cannot be written) the map works all the same.
  let channel: Promise<unknown> | null = null
  // The character sheets (Sheet.lua): one for each character seen, in a file beside the settings,
  // written whole and then put in place, as the pins are. The addon sends what changed after the
  // revision the app holds; the app tells that revision back, the part "sheet", and the addon stops.
  // It is told too when the channel is ready, with the sync: what changed while the app was closed then comes.
  const sheetsFile = join(app.getPath('userData'), 'sheets.json')
  let sheets: Sheets = {}
  try {
    sheets = sheetsFrom(JSON.parse(readFileSync(sheetsFile, 'utf8')))
  } catch {
    // no character seen yet
  }
  // Every screen is told the sheets, for the picker of the character: at load, and at every change.
  const tellSheets = (): void => {
    if (!win.isDestroyed()) win.webContents.send('sheets', sheets)
    lan?.tell('sheets', sheets)
  }
  win.webContents.on('did-finish-load', tellSheets)
  // The rested experience of each character (shared/rested.ts), as it was when last in game: a small file of its own, written
  // at every char section, not the sheets with it.
  const restsFile = join(app.getPath('userData'), 'rested.json')
  let rests: Rests = {}
  try {
    rests = restsFrom(JSON.parse(readFileSync(restsFile, 'utf8')))
  } catch {
    // none told yet
  }
  const tellRests = (): void => {
    if (!win.isDestroyed()) win.webContents.send('rests', rests)
    lan?.tell('rests', rests)
  }
  win.webContents.on('did-finish-load', tellRests)
  const keepRests = (to: Rests): void => {
    rests = to
    try {
      writeAtomic(restsFile, JSON.stringify(rests))
    } catch {
      // kept for this run only
    }
    tellRests()
  }
  let restSeen: unknown
  const takeRest = (char: Partial<Character> & { name: string }): void => {
    if (char === restSeen) return
    restSeen = char
    const { [char.name]: had, ...others } = rests, rest = restOf(char, Date.now())
    if (rest || had) keepRests(rest ? { ...others, [char.name]: rest } : others)
  }
  // The names of items for an auction undercut, in the game's language, from the facts made beside the map.
  const itemName = (item: number): string => {
    const made = tiles.status()
    try {
      if (made.state === 'ready') return (JSON.parse(readFileSync(join(made.folder, ITEMS_FILE), 'utf8')) as ItemFacts)[item]?.[0] ?? t('auction.unknownItem', { id: item })
    } catch {
      // not made yet
    }
    return t('auction.unknownItem', { id: item })
  }
  undercut = startUndercut(join(app.getPath('userData'), 'undercut.json'), () => sheets, itemName, (asked, listing) => alerts.set(asked, listing))
  const writeSheets = (): void => {
    try {
      writeAtomic(sheetsFile, JSON.stringify(sheets))
    } catch {
      // kept for this run only: the addon is told all the same, and sends again what is lost when the app opens next
    }
    tellSheets()
  }
  // The tooltips of the items (M10-F15), every character's together, and of the spells and talents (M20-F16), each its own:
  // sent with the sheet, kept here for good.
  const tipsFile = join(app.getPath('userData'), 'tips.json')
  let tips: Tips = {}
  try {
    tips = tipsFrom(JSON.parse(readFileSync(tipsFile, 'utf8')))
  } catch {
    // none yet
  }
  const tellTips = (): void => {
    if (!win.isDestroyed()) win.webContents.send('tips', tips)
    lan?.tell('tips', tips)
  }
  win.webContents.on('did-finish-load', tellTips)
  const takeTips = (sent: unknown, who: string): void => {
    const news = tipsFrom(sent, who)
    if (!Object.keys(news).some((key) => JSON.stringify(tips[key]) !== JSON.stringify(news[key]))) return
    tips = { ...tips, ...news }
    try {
      writeAtomic(tipsFile, JSON.stringify(tips))
    } catch {
      // kept for this run only
    }
    tellTips()
  }
  // The tooltip of an item no character has had (M10-F21), asked of the game while it is linked: the part "tips", the last
  // items a popup showed without one, a send every ASK_EVERY at most (each send takes a name of the bank of fonts). The
  // answer comes with the sheet, as the others do. One asked is not asked again while it is among the last.
  const ASK_EVERY = 2000, ASK_MOST = 20
  let wanted: string[] = [], asking: ReturnType<typeof setTimeout> | null = null
  asks('ask-tip', (key: unknown): void => {
    if (!askable(key) || tips[key] || wanted.includes(key) || !gameFolder || !channel || !addonHearsFonts(gameFolder)) return
    if (linkStatus(link.snapshot(), Date.now()).kind !== 'connected') return
    wanted = [...wanted.filter((k) => !tips[k]), key].slice(-ASK_MOST)
    asking ??= setTimeout(() => {
      asking = null
      try {
        send(addonsFolder(gameFolder!), { tips: wanted }, true)
      } catch {
        wanted = [] // the way to the game is not there: asked again at the next look
      }
    }, ASK_EVERY)
  })
  // What the app holds of each sheet, told to the addon. A character whose book is here without the tooltips of its spells
  // (an app from before M20-F16 took them and left them out: the addon will not send them again) is told it is held at
  // revision 0, so that the addon sends it all again; until a sheet with its book comes, once a run.
  let again: Set<string> | null = null
  const held = (): ReturnType<typeof heldOf> => {
    again ??= new Set(Object.keys(sheets).filter((key) => Array.isArray(sheets[key]!.pieces.book) && !Object.keys(tips).some((k) => k.startsWith('spell:') && k.endsWith(`@${key}`))))
    const out = heldOf(sheets)
    for (const key of again) if (out[key]) out[key] = { ...out[key], rev: 0 }
    return out
  }
  const tellHeld = (): void => {
    if (!gameFolder) return
    try {
      const addons = addonsFolder(gameFolder), now = held()
      if (JSON.stringify(sentParts(addons).sheet) !== JSON.stringify(now)) send(addons, { sheet: now }, addonHearsFonts(gameFolder))
    } catch {
      // the way to the game is not there yet: the addon sends again until it is
    }
  }
  let sheetHeard = ''
  const takeSheet = (section: unknown): void => {
    const text = JSON.stringify(section ?? null)
    if (text === sheetHeard) return
    sheetHeard = text
    const sent = sheetNewsFrom(section)
    if (!sent) return
    // The tooltips go to their own file: the sheet keeps none of them.
    const { tips: sentTips, ...pieces } = sent.p
    if (sentTips !== undefined) takeTips(sentTips, sent.key)
    if (sent.p.book !== undefined) again?.delete(sent.key)
    const news = { ...sent, p: pieces }
    const now = mergeSheet(sheets, news, Date.now())
    if (now !== sheets) {
      sheets = now
      record.note('sheet', `revision ${news.rev}: ${Object.keys(sent.p).sort().join(', ')}`) // which pieces came, never what is in them
      writeSheets()
    }
    tellHeld()
  }
  // The pictures of the characters, read off the game's window while its character window shows the
  // model: when there is none yet, when what is worn is no longer what the picture shows, and when
  // the player asks for a new one (Retake), which waits for the window to be open.
  const portraitsFile = join(app.getPath('userData'), 'portraits.json')
  let portraits: Portraits = {}
  try {
    portraits = portraitsFrom(JSON.parse(readFileSync(portraitsFile, 'utf8')))
  } catch {
    // none taken yet
  }
  let retake: string | null = null
  const portraitsTold = (): PortraitsTold => ({ taken: portraits, retake })
  const tellPortraits = (): void => {
    if (!win.isDestroyed()) win.webContents.send('portraits', portraitsTold())
    lan?.tell('portraits', portraitsTold())
  }
  win.webContents.on('did-finish-load', tellPortraits)
  const keepPortraits = (now: Portraits): void => {
    portraits = now
    try {
      writeAtomic(portraitsFile, JSON.stringify(portraits))
    } catch {
      // kept for this run only
    }
    tellPortraits()
  }
  const PORTRAIT_EVERY = 250 // ms between two looks at whether a picture is to be taken
  const PORTRAIT_AGAIN = 60_000 // ms before a picture that could not be written is taken again
  let portraitLooked = 0, portraitAwaited = false
  const lookPortrait = (state: LinkSnapshot['state'], now: number): void => {
    if (portraitAwaited || now - portraitLooked < PORTRAIT_EVERY) return
    portraitLooked = now
    // ponytail: a model told by a strip that then stopped (the addon paused with the window open) is still believed; only Retake can then take what is there
    const box = modelFrom(state.sections.model), sheet = box ? sheets[box.key] : undefined
    const gear = sheet && wornKey(sheet.pieces.gear)
    if (!box || !pictureDue(box, now - (state.updatedAt.model ?? now), gear, portraits[box.key], retake)) return
    const cut = link.cut(box.x, box.y, box.w, box.h)
    if (!cut) return // the game is not on show there now: at the next look
    const keep = (rgb: Uint8Array, how: string): void => {
      try {
        mkdirSync(portraitsFolder, { recursive: true })
        writeFileSync(portraitFile(box.key), encodePng(rgb, cut.width, cut.height))
      } catch {
        portraitLooked = now + PORTRAIT_AGAIN // a folder that cannot be written: not read off the screen again four times a second
        return record.say('portrait: not written')
      }
      if (retake === box.key) retake = null
      record.say(`portrait taken${how}`) // never whose
      keepPortraits({ ...portraits, [box.key]: { at: now, gear: gear! } })
    }
    if (!burnt(cut.rgb)) return keep(cut.rgb, '')
    // Its lights are cut, as with Auto HDR on (shared/hdr.ts): the same rectangle is read again in floating point,
    // and that picture kept if there is one. Nothing else is looked at meanwhile.
    // ponytail: what came over the model in that moment is in the picture; Retake takes another.
    portraitAwaited = true
    void readHdr({ ...cut.at, width: cut.width, height: cut.height, seen: cut.rgb }).then((read) => {
      portraitAwaited = false
      keep(read?.rgb ?? cut.rgb, read ? ', read in HDR' : ', its lights cut')
    })
  }
  // Retake: a new picture of this character as soon as its model is on show; null takes the asking back.
  asks('retake-portrait', (key: unknown): void => {
    retake = typeof key === 'string' && Object.hasOwn(sheets, key) ? key : null
    tellPortraits()
  })
  // Save: a copy of the picture where the player says. The window's own: a browser on the home network downloads it.
  ipcMain.handle('save-portrait', async (_event, key: unknown): Promise<void> => {
    if (typeof key !== 'string' || !Object.hasOwn(portraits, key)) return
    const picked = await dialog.showSaveDialog(win, { title: t('app.main.savePicture', { name: key }), defaultPath: `${key}.png`, filters: [{ name: 'PNG', extensions: ['png'] }] })
    if (!picked.canceled && picked.filePath) await copyFile(portraitFile(key), picked.filePath).catch(() => {})
  })
  // A character the player no longer wants listed. The one in game comes back whole at its next send.
  asks('forget-sheet', (key: unknown): void => {
    if (typeof key !== 'string' || !Object.hasOwn(sheets, key)) return
    sheets = Object.fromEntries(Object.entries(sheets).filter(([k]) => k !== key))
    writeSheets()
    keepRests(Object.fromEntries(Object.entries(rests).filter(([k]) => k !== key)))
    looks.forget(key)
    tellHeld()
    if (retake === key) retake = null
    rmSync(portraitFile(key), { force: true })
    keepPortraits(Object.fromEntries(Object.entries(portraits).filter(([k]) => k !== key)))
    if (key === book.who || !Object.hasOwn(book.by, key)) return
    book = { ...book, by: Object.fromEntries(Object.entries(book.by).filter(([k]) => k !== key)) }
    writeKept()
  })
  // How the characters look, as Blizzard gave it. The window's own: no other device of the home network may have Blizzard
  // asked. TWINMAP_LOOK, for trials, names another address.
  const looks = startLooks(join(app.getPath('userData'), 'looks.json'), (key) => Object.hasOwn(sheets, key), (all) => void (win.isDestroyed() || win.webContents.send('looks', all)), process.env.TWINMAP_LOOK)
  win.webContents.on('did-finish-load', () => win.webContents.send('looks', looks.all()))
  ipcMain.handle('ask-look', (_event, key: unknown, region: unknown) => looks.ask(key, region))
  ipcMain.handle('forget-look', (_event, key: unknown) => looks.forget(key))
  // My pins: the game draws them on its own map, so it is to have the points saved here and no
  // other. The window tells them at every change and when it loads; only what changed is sent.
  // A send the addon has not read yet when the next one leaves costs one of its slots, and it reads
  // every 5 seconds: so the changes of a few seconds go out together, and never right behind the send before.
  const MARKS_WAIT = 8000
  let marksAsked: unknown = null
  let takenAsked: string[] = [] // the marks set in the game that are now among the pins here: told with them, in the same send
  let marksTimer: ReturnType<typeof setTimeout> | null = null
  const sendMarks = (): void => {
    marksTimer = null
    if (!gameFolder) return
    try {
      const addons = addonsFolder(gameFolder)
      const have = sentParts(addons)
      const changed: Record<string, unknown> | null = marksNews(marksAsked, have)
      if (!changed) return
      if (JSON.stringify(have.taken ?? []) !== JSON.stringify(takenAsked)) changed.taken = takenAsked.length > 0 ? takenAsked : false
      if (Object.keys(changed).length > 0) send(addons, changed, addonHearsFonts(gameFolder))
    } catch {
      // the way to the game is not there yet: they go once it is
    }
  }
  // Another character: the game is to have that character's route and pins, and no pin of the one before. The addon is told
  // everything (whole), or a pin or a route taken away here with the game closed would come back with the character; so the
  // last command for a guide is taken away first, not to be given again. False: not told, to be tried again.
  tellGameKept = (): boolean => {
    if (!gameFolder) return false
    const made = tiles.status(), route = kept.route?.sent ? kept.route : null
    if (route && made.state !== 'ready') return false // the route needs the maps: it waits for them, rather than being taken away
    try {
      const addons = addonsFolder(gameFolder)
      const pins = (kept.pins ?? []).flatMap((p) => (p.pin ? [{ ...p.pin, name: p.name }] : []))
      marksAsked = pins
      takenAsked = []
      if (marksTimer) {
        clearTimeout(marksTimer)
        marksTimer = null
      }
      const have = sentParts(addons)
      const marks = marksNews(pins, have) ?? {}
      const maps = route && made.state === 'ready' ? (JSON.parse(readFileSync(join(made.folder, MAPS_FILE), 'utf8')) as GameMap[]) : []
      const news = route && routeNews(route, maps, route.t ?? Date.now())
      send(addons, { pin: false, guidecmd: false, route: news ?? false, ...marks }, addonHearsFonts(gameFolder), true)
      return true
    } catch {
      return false // the way to the game is not there yet
    }
  }
  // The panels of other addons (ext.ts): told to every screen when they change, and those in sight asked of the game.
  let extWay = false
  const ext = startExt({
    kept: () => settings.addons ?? { off: [], feeds: [], known: [] },
    keep: (now) => {
      settings.addons = now
      writeSettings(settingsFile, settings)
    },
    open: () => extOpen,
    feedsOpen: () => feedsOpen,
    tell: (told) => {
      if (!win.isDestroyed()) win.webContents.send('ext', told)
      lan?.tell('ext', told)
    },
    ask: (part) => {
      if (!extWay || !gameFolder || !addonHearsFonts(gameFolder)) return false
      try {
        send(addonsFolder(gameFolder), { ext: part }, true)
        return true
      } catch {
        return false // asked again
      }
    },
  })
  win.webContents.on('did-finish-load', () => win.webContents.send('ext', ext.told()))
  asks('ext-turn', (id: unknown, on: unknown): void => ext.turn(id, on))
  asks('ext-choose', (id: unknown, on: unknown): void => ext.choose(id, on))
  calls['ext-sight'] = (ids: unknown, maps: unknown): void => ext.sight(ids, Date.now(), true, maps) // a phone
  ipcMain.handle('ext-sight', (_event, ids: unknown, maps: unknown) => (ext.sight(ids, Date.now(), false, maps), ext.told()))
  // The areas of the game's own map cost the game work: the addon traces them only while a screen draws the objectives as
  // those (the part "questareas"), the window until it says otherwise, a phone for a while, as the panels above.
  let areasInWindow = false, areasOnPhones = 0, areasAsked = false
  const tellAreas = (): void => {
    const wanted = areasInWindow || Date.now() < areasOnPhones
    if (wanted === areasAsked || !extWay || !gameFolder) return
    try {
      send(addonsFolder(gameFolder), { questareas: wanted }, addonHearsFonts(gameFolder))
      areasAsked = wanted
    } catch {
      // the way to the game is not there: told at the next look
    }
  }
  calls['quest-areas'] = (): void => ((areasOnPhones = Date.now() + LINGER), tellAreas()) // a phone
  ipcMain.handle('quest-areas', (_event, on: unknown) => ((areasInWindow = on === true), tellAreas()))
  const readyChannel = (): void => {
    if (!gameFolder || setup.addon === null || channel) return
    const addons = addonsFolder(gameFolder)
    // Once the way is there, the addon is told that this app was just opened and has heard nothing yet:
    // a game already running then sends everything again at once. With it goes the version of this
    // app, which is the newest the addon can be: an older addon says so in the game's chat.
    // Small enough to ride the font. And whether the addon is to keep its log (Log.lua): the
    // player's choice, told again at every start, since it may have changed with the game closed.
    // The slots are for an addon from before the fonts carried everything. Beside one of today they
    // are thirty folders nothing loads: taken away, with the game closed, since a game that started
    // with an older addon may still load one.
    const fonts = addonHearsFonts(gameFolder)
    extWay = false
    if (fonts && findGameWindow() === null) {
      const gone = removeSlots(addons)
      if (gone) record.say(`took away ${gone} slot folders the addon no longer needs`)
    }
    channel = installChannel(addons, !fonts)
      // The pause is taken back too: one asked by a run of the app that closed while paused is not to stay. So are the panels of
      // other addons it had open.
      .then((made) => made && record.say('font names: made, or linked again'))
      .then(() => void send(addons, { sync: Date.now(), latest: app.getVersion(), sheet: held(), log: participates(), scan: sharesAuction(), friends: wantsFriends(), far: flightMasters(), alive: aliveNow(), questareas: false, ...(fonts ? { pause: paused ? Date.now() : false, ext: false, cells: blockCells } : {}) }, addonHearsFonts(gameFolder!)))
      .then(() => (ext.again(), (extWay = true), (areasAsked = false), tellAreas()))
      .then(() => (marksTimer ??= setTimeout(sendMarks, MARKS_WAIT)))
      // A font that something else had open just then (the game, an antivirus): all of it again at the next look, or the panels
      // of other addons would never be asked for in this run of the app.
      .catch((e: NodeJS.ErrnoException) => {
        record.note('start send', `failed, ${e.code ?? e.name}`)
        if (channelInstalled(addons)) channel = null
      })
  }
  readyChannel()
  // The addon cannot tell the app was closed: the fonts it reads stay in the game folder. So while the app runs it is told
  // so, the part "alive", the app's clock in seconds, at the start and every minute: the addon finds the place in dungeons
  // from the flight masters (hiding the game's arrow for the quest tracked) only while that is recent. A send that small
  // is one font and the outbox written again, and one read of the addon, which reads anyway: the place in a dungeon in a
  // group goes every second and a half.
  const tellAlive = setInterval(() => {
    if (!gameFolder || !channel || !addonHearsFonts(gameFolder)) return
    try {
      send(addonsFolder(gameFolder), { alive: aliveNow() }, true)
    } catch {
      // the way to the game is not there yet: the start send tells it
    }
  }, ALIVE_EVERY)
  // Send to game: a point of the map becomes a pin in the game. The answer is the number of the
  // send, which the addon tells back on the strip once it has it, or what went wrong.
  type Sent = { seq: number } | { error: string }
  const sendParts = (parts: Record<string, unknown> | null): Sent => {
    if (!parts || !gameFolder) return { error: t('app.main.nothingToSend') }
    try {
      return { seq: send(addonsFolder(gameFolder), parts, addonHearsFonts(gameFolder)).seq }
    } catch {
      return { error: t('app.main.cannotWrite') }
    }
  }
  // The Pause button (tellPause, above).
  asks('set-pause', (on: unknown): void => {
    if ((on === true) === paused) return
    paused = on === true
    link.pause(paused)
    record.say(paused ? 'paused' : 'resumed')
    tellPause()
  })
  asks('send-pin', (asked: unknown): Sent => {
    const pin = pinFrom(asked)
    return sendParts(pin && { pin: { ...pin, t: Date.now() } })
  })
  asks('send-marks', (asked: unknown, taken: unknown): void => {
    marksAsked = asked
    takenAsked = takenFrom(taken)
    marksTimer ??= setTimeout(sendMarks, MARKS_WAIT)
  })
  // The point the game's arrow follows by itself is let go: a number new each time, so the addon acts once.
  asks('send-unfollow', (): Sent => sendParts({ unfollow: Date.now() }))
  // The route, whole, or false to take it away from the game; and a step ahead on the route the game has.
  asks('send-route', (asked: unknown): Sent => {
    const route = routeNewsFrom(asked)
    return sendParts(route === null ? null : { route })
  })
  asks('send-step', (asked: unknown): Sent => {
    const step = stepFrom(asked)
    return sendParts(step && { step })
  })
  // A command for the guide open in the game (M14): a number new each time, so the addon acts once. The guide's name
  // goes in the font, never through the game's chat, which doubles every "|".
  asks('send-guide', (asked: unknown): Sent => {
    const ask = guideAskFrom(asked)
    return sendParts(ask && { guidecmd: { ...ask, t: Date.now() } })
  })
  // A button or a box of a panel of another addon (M35-F12): the clicks of the last minute, so that two within one read of
  // the game both come; the addon runs each once, by its t, and says on the strip what became of it.
  asks('ext-act', (asked: unknown): { seq: number; t: number } | { error: string } => {
    const click = ext.click(asked, Date.now())
    if (!click) return { error: t('app.ext.actGone') }
    const sent = sendParts({ act: click.act })
    return 'error' in sent ? sent : { ...sent, t: click.t }
  })
  // The journey planned without Shortest Path (M24-F7): to the game only when it changed (trip.ts), taken away with false.
  asks('send-trip', (asked: unknown): void => {
    if (!gameFolder) return
    const addons = addonsFolder(gameFolder), sent = sentParts(addons).trip
    if (asked === false) return void (sent && sendParts({ trip: false }))
    const legs = planLegsFrom(asked), trip = legs && tripOf(legs, Math.floor(Date.now() / 1000))
    if (trip && tripChanged(sent, trip, legs[0]!.from)) sendParts({ trip })
  })
  win.setAlwaysOnTop(settings.onTop === true)
  // From the settings: the window over the others or not. The choice is kept.
  ipcMain.handle('set-on-top', (_event, on: unknown) => {
    settings.onTop = on === true
    writeSettings(settingsFile, settings)
    win.setAlwaysOnTop(settings.onTop)
    setup = lookSetup()
  })
  // Hardware acceleration on or off: kept, and taken at the next start. Restart starts the app again at once.
  ipcMain.handle('set-gpu', (_event, on: unknown) => {
    settings.noGpu = on !== true
    writeSettings(settingsFile, settings)
    setup = lookSetup()
  })
  // Another language spoken here: QuestieDB's thread, which writes the notes of the search, opens again in it.
  const speak = (code: unknown): string => {
    const was = langNow(), now = setLang(code)
    if (now !== was) readQuestie()
    return now
  }
  // A theme chosen in the settings (M29): kept, and every page shows it at once, a phone's too.
  ipcMain.handle('set-theme', (_event, asked: unknown) => {
    const theme = themeOf(asked)
    if (theme === DEFAULT_THEME) delete settings.theme
    else settings.theme = theme
    writeSettings(settingsFile, settings)
    setup = lookSetup()
  })
  // The accent and the density over the theme (M29-F6), the same way; the theme's own and normal are not written.
  ipcMain.handle('set-accent', (_event, asked: unknown) => {
    const accent = accentOf(asked)
    if (accent === 'theme') delete settings.accent
    else settings.accent = accent
    writeSettings(settingsFile, settings)
    setup = lookSetup()
  })
  ipcMain.handle('set-density', (_event, asked: unknown) => {
    if (densityOf(asked) === 'compact') settings.density = 'compact'
    else delete settings.density
    writeSettings(settingsFile, settings)
    setup = lookSetup()
  })
  // A language chosen in the settings: kept, spoken here at once, and the pages load again in it (App.svelte).
  ipcMain.handle('set-lang', (_event, code: unknown) => {
    settings.lang = speak(code)
    settings.langAsked = true
    writeSettings(settingsFile, settings)
    setup = lookSetup()
  })
  // The window after the update closed, never asked again: with Done the language shown is kept, with the cross the
  // app stays in English, as it was before the update.
  // What's new closed (WhatsNew.svelte): this version's news are seen, and show again only from Settings.
  // The workspaces as the window laid them out (M20): kept as they are, for the next start. Not told back to the page,
  // which has them already.
  // The Web panel (M28): the pages saved and the one open last, kept for the next start and told to the phones.
  ipcMain.handle('set-web', (_event, kept: unknown) => {
    const web = webKeptOf(kept)
    if (web) settings.web = web
    else delete settings.web
    writeSettings(settingsFile, settings)
    setup = lookSetup()
  })
  // A page or a PDF of the PC for the Web panel, as a file address; null when none was chosen.
  ipcMain.handle('pick-web-file', async (): Promise<string | null> => {
    const picked = await dialog.showOpenDialog(win, { title: t('app.webPanel.openFile'), properties: ['openFile'], filters: [{ name: t('app.webPanel.files'), extensions: ['html', 'htm', 'pdf'] }] })
    const chosen = picked.filePaths[0]
    return picked.canceled || !chosen ? null : webUrl(pathToFileURL(chosen).href)
  })
  // The page of the Web panel in the browser of the computer (a file in the program that opens it).
  ipcMain.handle('open-web-outside', (_event, url: unknown) => {
    const at = webUrl(url)
    if (at) void shell.openExternal(at)
  })
  ipcMain.handle('set-workspaces', (_event, kept: unknown) => {
    const spaces = workspacesOf(kept)
    if (!spaces) return
    settings.workspaces = spaces
    extOpen = panelsIn(spaces)
    feedsOpen = hasFeeds(spaces)
    writeSettings(settingsFile, settings)
    tellFriends()
  })
  ipcMain.handle('news-seen', () => {
    settings.seenVersion = app.getVersion()
    writeSettings(settingsFile, settings)
    setup = lookSetup()
  })
  ipcMain.handle('lang-asked', (_event, code: unknown) => {
    askLang = false
    settings.langAsked = true
    settings.lang = speak(offered(code) ? code : 'enUS')
    writeSettings(settingsFile, settings)
    setup = lookSetup()
  })
  ipcMain.handle('restart', () => {
    record.say('restart: asked from the settings')
    app.relaunch()
    app.quit()
  })
  // The size of the whole window: from the settings, Ctrl with + - 0, Ctrl with the wheel. The choice is kept.
  // Windows' three buttons grow with the top row they sit in. The page loaded again keeps the size too.
  const showZoom = (): void => {
    const zoom = settings.zoom ?? 1
    win.webContents.setZoomFactor(zoom)
    // The title bar overlay exists only on Windows; on macOS the call throws and stopped the zoom.
    if (process.platform === 'win32') win.setTitleBarOverlay({ height: Math.round(WINDOW.top * zoom) })
    if (process.platform === 'darwin') win.setWindowButtonPosition(macButtonsAt(zoom))
  }
  const zoomTo = (zoom: unknown): void => {
    if (!ZOOMS.some((z) => z === zoom)) return
    settings.zoom = zoom as number
    writeSettings(settingsFile, settings)
    showZoom()
    setup = lookSetup()
  }
  showZoom()
  win.webContents.on('did-finish-load', showZoom)
  ipcMain.handle('set-zoom', (_event, zoom: unknown) => zoomTo(zoom))
  // Ctrl and the wheel, from the page: it alone knows whether the map took the wheel first. (Electron's zoom-changed
  // comes all the same, at times twice for one turn.)
  ipcMain.handle('zoom-by', (_event, by: unknown) => zoomTo(zoomStep(settings.zoom ?? 1, by === -1 ? -1 : 1)))
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || !input.control || input.alt || input.meta) return
    const by = input.key === '+' || input.key === '=' ? 1 : input.key === '-' ? -1 : input.key === '0' ? 0 : null
    if (by === null) return
    zoomTo(by === 0 ? 1 : zoomStep(settings.zoom ?? 1, by))
    event.preventDefault()
  })
  // The link lost with the game's window open: what is at the edges of the window goes in the record (link.ts), so that a report
  // tells why no strip reads. Once a minute at most: a link that comes and goes would fill the record.
  let heardBefore = '', stripLookedAt = -Infinity
  const STRIP_LOOK_EVERY = 60_000
  const look = setInterval(() => {
    if (!gameFolder && (gameFolder = findGameFolder(settings.gameFolder))) readGame() // the game may be started after the app
    if (gameFolder && tiles.status().state === 'no-game') tiles = startTiles(gameFolder)
    setup = lookSetup()
    // The record: each of these is written when it changes, not every two seconds.
    const made = tiles.status(), heard = linkStatus(link.snapshot(), Date.now())
    record.note('game folder', gameFolder ? 'found' : 'not found')
    record.note('addon', setup.addon ?? 'not installed')
    record.note('optional addons', `Questie ${setup.questie ? 'yes' : 'no'}, Shortest Path ${setup.shortestPath ? 'yes' : 'no'}`)
    record.note('map', made.state === 'converting' ? 'being built' : tilesLine(made))
    record.note('link', heard.kind === 'update-app' || heard.kind === 'update-addon' || heard.kind === 'unreadable' || heard.kind === 'hidden' ? `${heard.word}: ${heard.line}` : heard.word)
    if ((heard.kind === 'lost' || heard.kind === 'unreadable' || heard.kind === 'hidden') && heard.kind !== heardBefore && Date.now() - stripLookedAt > STRIP_LOOK_EVERY) {
      const strip = link.strip()
      if (strip) (stripLookedAt = Date.now()), record.say(`strip: ${strip}${gameFolder ? `; ${savedStrip(gameFolder)}` : ''}`)
    }
    heardBefore = heard.kind
    // The game changed under an open app: the server sent it a key (it reaches the game's cache when the game closes), or
    // it was brought to another build. What reads the game's files starts again, the map is made again where it has to be,
    // and the window loads it anew when it is ready. Another build only once the game is heard again: until then its
    // files may still be coming.
    if (gameFolder && made.state === 'ready') {
      const written = gameWrittenAt(gameFolder)
      if (written !== gameReadAt && Date.now() - written > GAME_SETTLED) {
        const behind = mapBehind(gameFolder, made.folder)
        if (!behind) gameReadAt = written
        else if (behind === 'key' || heard.kind === 'connected') {
          record.say(`map: made again, the game has a new ${behind}`)
          readGame()
        }
      }
    }
    // QuestieDB installed, updated or taken away under an open app: opened again once two looks find the same file, since
    // it may still be being written.
    const stamp = gameFolder ? questieStamp(gameFolder) : ''
    if (stamp !== questieRead && stamp === questieSeen) {
      record.say(`quests: QuestieDB ${stamp ? 'read again, its file changed' : 'is gone'}`)
      readQuestie()
    }
    questieSeen = stamp
    // What the game says it has of the sends: a slot gone with no send beside it is a read that went wrong.
    const inbox = inboxFrom(link.snapshot().state.sections.inbox)
    if (inbox) record.note('game has', `send ${inbox.seq}, ${inbox.left} slots left${inbox.off ? `, ${inbox.off}` : ''}`)
    readyChannel()
    if (gameBehind) gameBehind = !tellGameKept()
    void lanUrl() // the address of this computer may change while the app is open
    if (!settings.setupDone && setupComplete(setupPages(setup, tiles.status(), linkStatus(link.snapshot(), Date.now())))) {
      settings.setupDone = true
      settings.langAsked = true // the first run asked for it
      settings.seenVersion = app.getVersion() // a new player has nothing to catch up on
      writeSettings(settingsFile, settings)
    }
  }, 2000)
  protocol.handle('twinmap', async (request) => {
    const url = new URL(request.url)
    const { status, type, bytes } = url.host === 'tiles' ? await served(url.pathname) : ({ status: 404 } as Served)
    return new Response(bytes ? new Uint8Array(bytes) : null, { status, headers: { ...(type ? { 'content-type': type } : {}), 'access-control-allow-origin': '*', ...(bytes && bytes !== BLANK ? { 'cache-control': 'max-age=3600' } : {}) } })
  })
  turnLan(settings.lan === true)
  // The window says when it has taken a snapshot (preload). Sent faster than it can draw, they waited in a line: the
  // map ran further and further behind the game, and a snapshot taken half a minute earlier read as a link lost.
  // A snapshot goes when something in it changed (linkKey) and the window took the last, and at least once a second
  // all the same: the heartbeat that moves the link's clock on, and that reaches a window that has not answered (a reload).
  // The phones get the same, ten times a second at most. Both only the sections they read (forWindow).
  const HEARTBEAT = 1000
  let taken = true, sentAt = 0, sentKey = '', lanAt = 0, lanKey = '', lanSeen: Lan | null = null
  ipcMain.on('link-taken', () => (taken = true))
  // Tiles and setup go to the window and the phones when they changed: the reference first (tiles.status() keeps its
  // object, setup is made again every 2 s), the text only when that is another.
  const toldOnChange = (channel: 'tiles' | 'setup'): { tell: (value: unknown) => void; again: () => void } => {
    let seen: unknown, text = ''
    return {
      tell: (value) => {
        if (value === seen) return
        seen = value
        const now = JSON.stringify(value)
        if (now === text) return
        text = now
        win.webContents.send(channel, value)
        lan?.tell(channel, value)
      },
      again: () => ((seen = undefined), (text = '')),
    }
  }
  const tilesTold = toldOnChange('tiles'), setupTold = toldOnChange('setup')
  // A page loaded again (a reload, another language) has none of it: all at once again.
  win.webContents.on('did-finish-load', () => {
    tilesTold.again()
    setupTold.again()
    taken = true
    sentKey = ''
  })
  // What main reads of the sections, each when it is another object (game.ts keeps a section sent again the same).
  const ships = startShips(join(app.getPath('userData'), 'ships.json'), (line) => record.note('ship', line))
  let inboxSeen: unknown, heardLast = '', killsSeen: unknown, sheetSeen: unknown, questsSeen: unknown[] = []
  const show = setInterval(() => {
    const snapshot = link.snapshot(), sections = snapshot.state.sections, now = Date.now()
    // What the addon says it has of the sends: the font is written again when it needs something else.
    if (gameFolder && sections.inbox !== inboxSeen) {
      inboxSeen = sections.inbox
      const inbox = inboxFrom(sections.inbox), heardNow = JSON.stringify(inbox)
      // One that has taken no send yet, or lost what it had saved, has no id to tell: heard all the same, or the app would go on
      // from what an addon before it had, or stop at the first piece of a first send too big for one font. An addon from
      // before the fonts carried everything never has one, and is told the old way.
      if (inbox && heardNow !== heardLast && (inbox.id !== undefined || addonHearsFonts(gameFolder))) {
        heardLast = heardNow
        try {
          hear(addonsFolder(gameFolder), { id: inbox.id ?? '', seq: inbox.seq, ...(inbox.got ? { got: inbox.got } : {}) })
        } catch {
          // the folder cannot be written now: at the next change
        }
      }
    }
    if ([quests, sections.questie, sections.quests, sections.objectives, sections.questareas].some((x, i) => x !== questsSeen[i])) {
      questsSeen = [quests, sections.questie, sections.quests, sections.objectives, sections.questareas]
      quests.show(sections.questie, sections.quests, sections.objectives, sections.questareas)
    }
    if (sections.kills !== killsSeen) bosses.kills((killsSeen = sections.kills), now)
    const char = sections.char as { name?: unknown } | undefined
    if (typeof char?.name === 'string') {
      seeCharacter(char.name)
      takeRest(char as { name: string })
    }
    if (sections.sheet !== sheetSeen) takeSheet((sheetSeen = sections.sheet))
    const made = tiles.status()
    if (snapshot.state.ahead !== undefined && made.state === 'ready') ships.look(sections.pos, (now + snapshot.state.ahead) / 1000, made.folder)
    lookPortrait(snapshot.state, now)
    ext.look(snapshot.state, now)
    tellAreas()
    if (lan !== lanSeen) {
      // the phones' map just turned on: what they need before any change
      lanSeen = lan
      tilesTold.again()
      setupTold.again()
      lanKey = ''
    }
    tilesTold.tell(tiles.status())
    setupTold.tell(setup)
    const key = linkKey(snapshot), shown = (taken && key !== sentKey) || now - sentAt > HEARTBEAT
    const toLan = !!lan && now - lanAt >= 100 && (key !== lanKey || now - lanAt > HEARTBEAT)
    if (!shown && !toLan) return
    const told = { ...forWindow(snapshot), rides: ships.rides() }
    if (shown) {
      taken = false
      sentAt = now
      sentKey = key
      win.webContents.send('link', told)
    }
    if (toLan) {
      lanAt = now
      lanKey = key
      lan?.tell('link', told)
    }
  }, SHOW_EVERY)

  // Inside a dungeon or a raid only this app knows where the character is, from the minimap. In a
  // group it tells the addon, which tells the companions' Twinmap: to the yard, when it changed, as
  // often as the addon reads inside. Out of there, or alone, the place is taken back; one left by an
  // app closed inside is taken back at the next start.
  const HERE_EVERY = 1500
  let hereSaid: string | null = null
  const tellHere = setInterval(() => {
    if (!gameFolder || !addonHearsFonts(gameFolder)) return
    const state = link.snapshot().state, inst = state.sections.pos?.inst
    const grouped = groupFrom(state.sections.group).length > 0
    const here = grouped && inst?.x !== undefined && inst.y !== undefined && { i: inst.id, x: Math.round(inst.x), y: Math.round(inst.y), l: inst.level ?? 0 }
    try {
      const addons = addonsFolder(gameFolder)
      hereSaid ??= JSON.stringify(sentParts(addons).here ?? false)
      if (JSON.stringify(here) === hereSaid) return
      send(addons, { here }, true)
      hereSaid = JSON.stringify(here)
    } catch {
      // the way to the game is not there yet
    }
  }, HERE_EVERY)

  // TWINMAP_TRIAL, for a trial of the way to the game with nobody clicking: 40 sends one behind the
  // other, each once the game has the one before, then one too big for a font, then five more, each
  // sent while the game says it is in a fight. All in the record. The part sent is one the addon
  // keeps and does nothing with, and the last send takes it away.
  if (process.env.TWINMAP_TRIAL) {
    const ROW = 40, FIGHTS = 5, began = Date.now()
    let n = 0, awaited = 0, at = 0
    const trial = setInterval(() => {
      const state = link.snapshot().state, inbox = inboxFrom(state.sections.inbox), fight = state.sections.pos?.combat === true
      if (!gameFolder || inbox?.id === undefined || Date.now() - began < 15000) return
      if (awaited) {
        if (!arrived(inbox, awaited)) return
        record.say(`trial ${n}: send ${awaited} arrived after ${Date.now() - at} ms${fight ? ', in a fight' : ''}`)
        awaited = 0
        if (n > ROW + 1 + FIGHTS) return clearInterval(trial)
      }
      const last = n === ROW + 1 + FIGHTS
      if (n > ROW && !last && !fight) return // the rest waits for a fight
      n++
      at = Date.now()
      try {
        awaited = send(addonsFolder(gameFolder), { trial: last ? false : n === ROW + 1 ? 'x'.repeat(3000) : n }, true).seq
        if (fight) record.say(`trial ${n}: sent in a fight`)
      } catch {
        n--
      }
    }, 250)
  }

  // The measures of a live session, for whoever tunes the link: read, lost, processor.
  // Written when it says something new, and while the game is read once a minute all the same; the square only when it is a new one.
  const logFile = join(app.getPath('userData'), 'link-measures.json')
  let logged = '', loggedAt = 0, seenLogged: unknown = null
  const log = setInterval(() => {
    const s = link.snapshot(), seen = link.inside()
    const measures = {
      at: new Date().toISOString(),
      game: s.game,
      seconds: Math.round(s.seconds),
      reads: s.reads,
      blocks: s.state.blocks,
      lost: s.state.lost,
      lostPercent: Number(lostPercent(s.state).toFixed(2)),
      corrupt: s.state.corrupt,
      cpuPercent: Number(s.cpu.toFixed(2)),
      protocol: s.state.protocol?.message ?? null,
      pos: s.state.sections.pos ?? null,
      tiles: tiles.status(),
      // Inside a dungeon: what the last look at the minimap came to, and beside this file the square of the screen it looked at.
      inside: seen?.report ?? null,
    }
    const now = Date.now(), saying = JSON.stringify({ ...measures, at: 0, seconds: 0, reads: 0, cpuPercent: 0 })
    if (saying !== logged || (s.game === 'open' && !s.paused && now - loggedAt >= 60_000)) {
      logged = saying
      loggedAt = now
      void writeFile(logFile, JSON.stringify(measures, null, 1)).catch(() => {})
    }
    if (seen?.seen && seen.seen !== seenLogged) {
      seenLogged = seen.seen
      void writeFile(join(app.getPath('userData'), 'minimap-seen.png'), encodePng(seen.seen.rgb, seen.seen.size, seen.seen.size)).catch(() => {})
    }
  }, LOG_EVERY)

  win.on('closed', () => {
    clearInterval(show)
    ext.flush()
    clearInterval(tellHere)
    clearInterval(log)
    clearInterval(look)
    ipcMain.removeHandler('choose-game-folder')
    ipcMain.removeHandler('open-curseforge')
    ipcMain.removeHandler('open-feedback')
    ipcMain.removeHandler('set-on-top')
    ipcMain.removeHandler('set-zoom')
    ipcMain.removeHandler('set-gpu')
    ipcMain.removeHandler('set-lang')
    ipcMain.removeHandler('lang-asked')
    ipcMain.removeHandler('restart')
    ipcMain.removeHandler('zoom-by')
    ipcMain.removeHandler('set-lan')
    ipcMain.removeHandler('set-participate')
    ipcMain.removeHandler('set-share-auction')
    ipcMain.removeHandler('set-far')
    ipcMain.removeHandler('set-updates')
    ipcMain.removeHandler('set-roads')
    ipcMain.removeHandler('save-portrait')
    ipcMain.removeHandler('ask-look')
    ipcMain.removeHandler('forget-look')
    looks.stop()
    for (const name of Object.keys(calls)) ipcMain.removeHandler(name)
    lan?.stop()
    if (marksTimer) clearTimeout(marksTimer)
    clearInterval(tellAlive)
    link.stop()
    stopCapture()
    gameLog.stop()
    scans.stop()
    health.stop()
    tiles.stop()
    quests.stop()
    walks.stop()
    prices.stop()
    for (const b of beside) b.stop()
    protocol.unhandle('twinmap')
  })
}

// The shipped Windows app has no menu, and Alt must not bring one up.
if (process.platform !== 'darwin' && app.isPackaged) Menu.setApplicationMenu(null)

// A newer version of the app, if there is one, comes first: see update.ts.
void Promise.all([captureReady, app.whenReady()]).then(([captureError]) => {
  if (process.platform === 'darwin') {
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: app.name, submenu: [{ role: 'about' }, { role: 'hide' }, { role: 'quit' }] },
      { label: 'Edit', submenu: [
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
      ] },
    ]))
  }
  record.say(`started: Twinmap ${app.getVersion()}${GPU ? '' : ', hardware acceleration off'}`)
  if (captureError) record.say(captureError)
  // A started AppImage has no console: what keeps the reader from the game must reach the record.
  onCaptureProblem((message) => record.say(`capture: ${message}`))
  if (!captureAllowed()) {
    // Asking makes macOS register Twinmap for the permission and may show its prompt; preflight alone never does.
    requestCapture()
    record.say('Twinmap cannot read the game window yet. Under System Settings > Privacy & Security > Screen & System Audio Recording, turn on Twinmap (add it with + if it is not listed), then reopen Twinmap.')
  }
  updateFirst(createWindow, (line) => record.say(`update: ${line}`), () => readSettings(join(app.getPath('userData'), 'settings.json')).noUpdates !== true)
})

// Closing the last window closes Twinmap.
app.on('window-all-closed', () => app.quit())
