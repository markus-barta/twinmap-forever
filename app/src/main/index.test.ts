// The main process as it starts, with Electron, the game's window and the three worker threads made up: what it does
// with its workers when the language, the game folder or a portrait that cannot be written comes in its way.
import { EventEmitter } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

// Whatever the code asks of an object made up here and not written below: a function that does nothing.
const loose = <T extends object>(known: T): T => new Proxy(known, { get: (o, k) => (k in o ? o[k as keyof T] : k === 'then' ? undefined : () => undefined) })

interface Worker extends EventEmitter {
  workerData: { gameFolder: string | null; lang?: string }
  posted: unknown[]
  terminated: boolean
}
const h = vi.hoisted(() => ({
  dir: '',
  game: '',
  gameThere: true,
  workers: { tiles: [], quests: [], walks: [] } as Record<'tiles' | 'quests' | 'walks', Worker[]>,
  handlers: {} as Record<string, (event: unknown, ...args: unknown[]) => unknown>,
  served: null as ((request: { url: string }) => Promise<Response>) | null,
  picked: '',
  model: null as unknown,
  char: null as unknown,
  cut: vi.fn(),
  sent: [] as Record<string, unknown>[],
  whole: [] as Record<string, unknown>[], // of those, the ones that tell the addon every part
  told: [] as [string, unknown][], // what the page is told
  inbox: null as unknown, // what the addon says it has of the sends
  heard: [] as unknown[],
  held: false, // a font of the bank open in another program: nothing can be sent
}))
const worker = (kind: 'tiles' | 'quests' | 'walks') => (options: { workerData: Worker['workerData'] }): Worker => {
  const made = Object.assign(new EventEmitter(), { workerData: options.workerData, posted: [] as unknown[], terminated: false }) as Worker & { postMessage: (m: unknown) => void; terminate: () => Promise<number> }
  made.postMessage = (m) => void made.posted.push(m)
  made.terminate = () => ((made.terminated = true), Promise.resolve(0))
  h.workers[kind].push(made)
  return made
}

vi.mock('electron', () => {
  const webContents = loose({ send: (channel: string, value: unknown) => void h.told.push([channel, value]), on: () => {}, getZoomFactor: () => 1 })
  return {
    app: loose({ getPath: () => h.dir, getVersion: () => '1.0.0', getAppPath: () => h.dir, isPackaged: false, name: 'Twinmap', whenReady: () => Promise.resolve() }),
    BrowserWindow: class {
      constructor() {
        return loose({ webContents, isDestroyed: () => false, on: () => {} })
      }
    },
    ipcMain: loose({ handle: (name: string, answer: (event: unknown, ...args: unknown[]) => unknown) => void (h.handlers[name] = answer) }),
    protocol: loose({ handle: (_scheme: string, answer: typeof h.served) => void (h.served = answer) }),
    screen: loose({ getAllDisplays: () => [{ workArea: { x: 0, y: 0, width: 1920, height: 1080 } }], getPrimaryDisplay: () => ({ workArea: { x: 0, y: 0, width: 1920, height: 1080 } }) }),
    dialog: loose({ showOpenDialog: () => Promise.resolve({ canceled: false, filePaths: [h.picked] }) }),
    Menu: loose({}),
    shell: loose({}),
    session: loose({ fromPartition: () => loose({}) }),
  }
})
vi.mock('./tiles-worker?nodeWorker', () => ({ default: worker('tiles') }))
vi.mock('./questie-worker?nodeWorker', () => ({ default: worker('quests') }))
vi.mock('./walk-worker?nodeWorker', () => ({ default: worker('walks') }))
vi.mock('./capture', () => ({ loadCapture: () => Promise.resolve(), findGameWindow: () => null, programOf: () => null, captureAllowed: () => true, requestCapture: () => {}, onCaptureProblem: () => {}, stopCapture: () => {} }))
vi.mock('./hdr', () => ({ readHdr: () => Promise.resolve(null) }))
vi.mock('./update', () => ({ updateFirst: (open: () => void) => open(), updatesItself: () => false }))
vi.mock('./gamelog', () => ({ startGameLog: () => loose({}), sendLog: () => Promise.resolve([]) }))
vi.mock('./prices', () => ({ startPrices: () => loose({ told: () => ({}) }) }))
vi.mock('./alerts', () => ({ startAlerts: () => loose({ all: () => [] }) }))
vi.mock('./link', () => ({
  startLink: () =>
    loose({
      snapshot: () => ({ game: 'open', seconds: 1, reads: 1, cpu: 0, state: { sections: { ...(h.model ? { model: h.model } : {}), ...(h.char ? { char: h.char } : {}), ...(h.inbox ? { inbox: h.inbox } : {}) }, updatedAt: { model: 0 }, protocol: null, blocks: 0, lost: 0, corrupt: 0 } }),
      cut: h.cut,
      inside: () => null,
    }),
}))
// The way to the addon: what is sent is kept here, not written into twenty thousand fonts.
vi.mock('./signal', async (original) => ({
  ...(await original<typeof import('./signal')>()),
  installChannel: () => Promise.resolve(false),
  channelInstalled: () => true,
  send: (_addons: string, changed: Record<string, unknown>, whole = false) => {
    if (h.held) throw Object.assign(new Error('busy'), { code: 'EBUSY' })
    h.sent.push(changed)
    if (whole) h.whole.push(changed)
    return { seq: h.sent.length, pieces: 1, bytes: 0 }
  },
  sentParts: () => ({}),
  hear: (_addons: string, heard: unknown) => void h.heard.push(heard),
  removeSlots: () => 0,
}))
// The game folder: the one TWINMAP_GAME names, once there is a game in it; any other folder picked is one.
vi.mock('./client-files', async (original) => ({
  ...(await original<typeof import('./client-files')>()),
  gameFolderFrom: (paths: (string | null)[]) => (paths[0] === h.game ? (h.gameThere ? h.game : null) : (paths[0] ?? null)),
  gameInstallPaths: () => [],
  gameLocale: () => 'enUS',
  installedBuild: () => ({ version: '1.15.8.63829' }),
}))

// The files are read for real: only the app's own timers are made up.
const later = globalThis.setTimeout
const io = (ms = 20): Promise<void> => new Promise((go) => later(go, ms))
const until = async (done: () => boolean): Promise<void> => {
  for (let i = 0; i < 500 && !done(); i++) await io(10)
}
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] })
  vi.resetModules()
  h.dir = mkdtempSync(join(tmpdir(), 'twinmap-main-'))
  h.game = join(h.dir, 'game')
  mkdirSync(h.game)
  h.gameThere = true
  h.workers = { tiles: [], quests: [], walks: [] }
  h.handlers = {}
  h.served = null
  h.model = null
  h.char = null
  h.cut.mockReset()
  h.sent = []
  h.whole = []
  h.told = []
  h.held = false
  h.inbox = null
  h.heard = []
  process.env.TWINMAP_GAME = h.game
})
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  delete process.env.TWINMAP_GAME
  // The main process under trial may still be writing in it (a portrait): Linux refuses to remove a folder filled meanwhile.
  rmSync(h.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
})

const start = async (): Promise<void> => {
  await import('./index')
  await vi.advanceTimersByTimeAsync(0)
  expect(h.handlers['set-lang']).toBeDefined()
}
const ask = (name: string, ...args: unknown[]): unknown => h.handlers[name]!({}, ...args)
// What has not settled by then never will: no worker is left to answer it.
const settled = <T>(p: Promise<T>): Promise<T | 'never'> => Promise.race([p, io(2000).then(() => 'never' as const)])

test('another language in Settings: QuestieDB is opened again in it, and the old thread is stopped (M9)', async () => {
  await start()
  expect(h.workers.quests.map((w) => w.workerData.lang)).toEqual(['enUS'])
  await ask('set-lang', 'frFR')
  expect(h.workers.quests.map((w) => w.workerData.lang)).toEqual(['enUS', 'frFR'])
  expect(h.workers.quests[0]!.terminated).toBe(true)
  // The same language chosen again opens nothing.
  await ask('set-lang', 'frFR')
  expect(h.workers.quests).toHaveLength(2)
  // So does the window that asks the language once, after an update.
  await ask('lang-asked', 'enUS')
  expect(h.workers.quests.map((w) => w.workerData.lang)).toEqual(['enUS', 'frFR', 'enUS'])
  expect(h.workers.quests[1]!.terminated).toBe(true)
})

test('QuestieDB installed under an open app: opened once its file is whole, and again when it goes', async () => {
  const folder = join(h.game, '_forever_', 'Interface', 'AddOns', 'QuestieDB'), file = join(folder, 'QuestieDB_Forever.toc')
  await start()
  await vi.advanceTimersByTimeAsync(6000)
  expect(h.workers.quests).toHaveLength(1)
  mkdirSync(folder, { recursive: true })
  writeFileSync(file, 'half')
  await vi.advanceTimersByTimeAsync(2000)
  writeFileSync(file, 'the whole of it') // still being written at the first look: not read yet
  await vi.advanceTimersByTimeAsync(2000)
  expect(h.workers.quests).toHaveLength(1)
  await vi.advanceTimersByTimeAsync(2000)
  expect(h.workers.quests).toHaveLength(2)
  expect(h.workers.quests[0]!.terminated).toBe(true)
  await vi.advanceTimersByTimeAsync(10_000)
  expect(h.workers.quests).toHaveLength(2)
  rmSync(folder, { recursive: true })
  await vi.advanceTimersByTimeAsync(4000)
  expect(h.workers.quests).toHaveLength(3)
})

test('the game found after the app started: the ways on foot are found again with its Shortest Path (M10)', async () => {
  h.gameThere = false
  await start()
  expect(h.workers.walks.map((w) => w.workerData.gameFolder)).toEqual([null])
  h.gameThere = true
  await vi.advanceTimersByTimeAsync(2000)
  expect(h.workers.walks.map((w) => w.workerData.gameFolder)).toEqual([null, h.game])
  expect(h.workers.walks[0]!.terminated).toBe(true)
  expect(h.workers.quests.map((w) => w.workerData.gameFolder)).toEqual([h.game])
  expect(h.workers.tiles.map((w) => w.workerData.gameFolder)).toEqual([h.game])
})

test('roads preferred in Settings: the ways on foot are found again with it, once, and what was asked is answered', async () => {
  await start()
  const floors = ask('walk-track', { continent: 0, at: { x: 0.5, y: 0.5 } }) as Promise<unknown>
  await ask('set-roads', true)
  await ask('set-roads', true)
  expect(h.workers.walks.map((w) => [(w.workerData as { roads?: boolean }).roads, w.terminated])).toEqual([[false, true], [true, false]])
  expect(await settled(floors)).toBeNull()
})

test('workers stopped for another game folder: what was asked of them is answered all the same (M20)', async () => {
  await start()
  const tilesFolder = join(h.dir, 'tiles')
  h.workers.tiles[0]!.emit('message', { state: 'ready', folder: tilesFolder })
  const searched = ask('search', 'Hogger') as Promise<unknown>
  const floors = ask('walk-track', { continent: 0, at: { x: 0.5, y: 0.5 } }) as Promise<unknown>
  const picture = h.served!({ url: 'twinmap://tiles/items/2589.png' })
  await until(() => h.workers.tiles[0]!.posted.length > 0)
  expect(h.workers.tiles[0]!.posted).toEqual([{ kind: 'items', id: 2589 }])
  h.picked = join(h.dir, 'other game')
  await ask('choose-game-folder')
  expect([h.workers.tiles[0]!.terminated, h.workers.quests[0]!.terminated, h.workers.walks[0]!.terminated]).toEqual([true, true, true])
  expect(await settled(searched)).toEqual([])
  expect(await settled(floors)).toBeNull()
  expect(await settled(picture.then((r) => r.status))).toBe(404)
})

test('files of the game damaged on this PC: the page is told how many, each counted once, and none for another game folder', async () => {
  await start()
  const said = (): unknown => (h.told.filter(([channel]) => channel === 'setup').at(-1)?.[1] as { damaged?: number }).damaged
  await vi.advanceTimersByTimeAsync(3000)
  expect(said()).toBeUndefined()
  h.workers.tiles[0]!.emit('message', { buildings: { problem: '2 damaged', damaged: [324706, 787191] } })
  h.workers.tiles[0]!.emit('message', { buildings: { problem: '2 damaged', damaged: [787191, 5925301] } })
  await vi.advanceTimersByTimeAsync(3000)
  expect(said()).toBe(3)
  h.picked = join(h.dir, 'other game')
  await ask('choose-game-folder')
  await vi.advanceTimersByTimeAsync(3000)
  expect(said()).toBeUndefined()
})

test('a portrait that cannot be written is not taken again four times a second (M21)', async () => {
  // A file where the folder of the portraits goes: it cannot be made.
  writeFileSync(join(h.dir, 'portraits'), '')
  writeFileSync(join(h.dir, 'sheets.json'), JSON.stringify({ 'Hero-Realm': { code: 'a', rev: 1, pieces: { gear: [[1, 100]] }, at: {} } }))
  h.model = { key: 'Hero-Realm', x: 0, y: 0, w: 2, h: 2 }
  h.cut.mockReturnValue({ width: 2, height: 2, rgb: new Uint8Array(12).fill(100), at: { x: 0, y: 0 } })
  await start()
  await vi.advanceTimersByTimeAsync(5000)
  expect(h.cut).toHaveBeenCalledTimes(1)
})

test('the addon is told the app runs: the part alive, its clock in seconds, at the start and every minute after (M2-F23)', async () => {
  const addon = join(h.game, '_forever_', 'Interface', 'AddOns', 'TwinmapForever')
  mkdirSync(addon, { recursive: true })
  writeFileSync(join(addon, 'TwinmapForever.toc'), '## Version: 1.5.0\n## X-Channel: 2\n')
  await start()
  await until(() => h.sent.some((s) => 'sync' in s))
  expect(h.sent.find((s) => 'sync' in s)).toMatchObject({ far: true, alive: Math.floor(Date.now() / 1000) })
  for (let minute = 1; minute <= 2; minute++) {
    const before = h.sent.length
    await vi.advanceTimersByTimeAsync(60_000)
    expect(h.sent.slice(before).filter((s) => 'alive' in s)).toEqual([{ alive: Math.floor(Date.now() / 1000) }])
  }
})

test('the panels of other addons in sight are asked of the game, once it has heard the app start, and none an earlier run had open (M35)', async () => {
  const addon = join(h.game, '_forever_', 'Interface', 'AddOns', 'TwinmapForever')
  mkdirSync(addon, { recursive: true })
  writeFileSync(join(addon, 'TwinmapForever.toc'), '## Version: 1.5.0\n## X-Channel: 2\n')
  await start()
  await ask('set-workspaces', { version: 1, open: 0, spaces: [{ id: 'map', layout: { grid: {}, panels: { map: {}, 'ext:MyFarm:session': {} } } }] })
  await ask('ext-sight', ['MyFarm:session', 'Nobody:here'])
  await until(() => h.sent.some((s) => 'sync' in s))
  expect(h.sent.find((s) => 'sync' in s)).toMatchObject({ ext: false })
  await vi.advanceTimersByTimeAsync(1000)
  expect(h.sent.filter((s) => s.ext)).toEqual([{ ext: { open: { 'MyFarm:session': 1 }, row: true } }])
})

test("the game's own areas are asked of the addon only while a screen draws them, and again after a start", async () => {
  const addon = join(h.game, '_forever_', 'Interface', 'AddOns', 'TwinmapForever')
  mkdirSync(addon, { recursive: true })
  writeFileSync(join(addon, 'TwinmapForever.toc'), '## Version: 1.5.0\n## X-Channel: 2\n')
  const asked = (): unknown[] => h.sent.filter((s) => 'questareas' in s && !('sync' in s)).map((s) => s.questareas)
  await start()
  await ask('quest-areas', false)
  await until(() => h.sent.some((s) => 'sync' in s))
  expect(h.sent.find((s) => 'sync' in s)).toMatchObject({ questareas: false })
  await vi.advanceTimersByTimeAsync(2000)
  expect(asked()).toEqual([])
  await ask('quest-areas', true)
  await ask('quest-areas', true)
  await vi.advanceTimersByTimeAsync(2000)
  expect(asked()).toEqual([true])
  h.held = true // the font is held: told once it is free
  await ask('quest-areas', false)
  h.held = false
  await vi.advanceTimersByTimeAsync(1000)
  expect(asked()).toEqual([true, false])
})

test('a font held by another program as the app starts: the start send goes at a later look, and the panels are asked for', async () => {
  const addon = join(h.game, '_forever_', 'Interface', 'AddOns', 'TwinmapForever')
  mkdirSync(addon, { recursive: true })
  writeFileSync(join(addon, 'TwinmapForever.toc'), '## Version: 1.5.0\n## X-Channel: 2\n')
  h.held = true
  await start()
  await ask('set-workspaces', { version: 1, open: 0, spaces: [{ id: 'map', layout: { grid: {}, panels: { map: {}, 'ext:MyFarm:session': {} } } }] })
  await ask('ext-sight', ['MyFarm:session'])
  await vi.advanceTimersByTimeAsync(5000)
  expect(h.sent).toEqual([])
  h.held = false
  await vi.advanceTimersByTimeAsync(5000)
  expect(h.sent.filter((s) => 'sync' in s)).toHaveLength(1)
  expect(h.sent.filter((s) => s.ext)).toEqual([{ ext: { open: { 'MyFarm:session': 1 }, row: true } }])
})

test('an addon that has taken no send is heard too, with no id; one from before the fonts carried everything is not', async () => {
  const addon = join(h.game, '_forever_', 'Interface', 'AddOns', 'TwinmapForever'), toc = join(addon, 'TwinmapForever.toc')
  mkdirSync(addon, { recursive: true })
  writeFileSync(toc, '## Version: 0.5.0\n')
  await start()
  h.inbox = { seq: 0, left: 30 }
  await vi.advanceTimersByTimeAsync(1000)
  expect(h.heard).toEqual([])
  writeFileSync(toc, '## Version: 1.5.0\n## X-Channel: 2\n')
  h.inbox = { seq: 0, left: 30, got: [4, 1] }
  await vi.advanceTimersByTimeAsync(1000)
  expect(h.heard).toEqual([{ id: '', seq: 0, got: [4, 1] }])
})

test('the route and My pins stay with the character: another one has none, and a /reload of the same one keeps them', async () => {
  const stop = { name: 'Goldshire', continent: 0, at: { x: 10, y: 20 }, pin: { m: 1429, x: 42, y: 65 } }
  const shopping = { 'Catubbio Sucameli': [{ item: 2589, n: 2 }] }
  writeFileSync(join(h.dir, 'kept.json'), JSON.stringify({ route: { stops: [stop], next: 0, sent: false }, pins: [stop], shopping }))
  await start()
  const file = (): { who?: string; pins: unknown; shopping: unknown; by?: Record<string, { pins: unknown }> } => JSON.parse(readFileSync(join(h.dir, 'kept.json'), 'utf8')) as { who?: string; pins: unknown; shopping: unknown; by?: Record<string, { pins: unknown }> }
  const told = (): { route: unknown; pins: unknown; shopping: unknown } => h.told.filter(([channel]) => channel === 'kept').at(-1)?.[1] as { route: unknown; pins: unknown; shopping: unknown }
  expect(file().pins).toEqual([stop]) // before a character is heard, as today
  h.char = { name: 'Catubbio Sucameli', level: 24 } // no sheet: none comes for a character whose sheet the app holds
  await vi.advanceTimersByTimeAsync(100)
  expect(file().who).toBe('Catubbio Sucameli')
  expect(file().pins).toEqual([stop])
  h.char = { name: 'Brunilde Ferrozampa', level: 1 }
  await vi.advanceTimersByTimeAsync(100)
  expect(told().route).toEqual({ stops: [], next: 0, sent: false })
  expect(told().pins).toEqual([])
  expect(told().shopping).toEqual(shopping)
  expect(file().who).toBe('Brunilde Ferrozampa')
  expect(file().by?.['Catubbio Sucameli']?.pins).toEqual([stop])
  expect(file().shopping).toEqual(shopping)
  h.char = { name: 'Catubbio Sucameli', level: 24 }
  await vi.advanceTimersByTimeAsync(100)
  expect(told().pins).toEqual([stop])
  h.char = { name: 'Catubbio Sucameli', level: 25 } // the same character again, as after a /reload
  await vi.advanceTimersByTimeAsync(100)
  expect(told().pins).toEqual([stop])
})

test('another character: the game is told its route and pins whole, and a route waits for the maps rather than being taken away', async () => {
  const stop = { name: 'Goldshire', continent: 0, at: { x: 10, y: 20 }, pin: { m: 1429, x: 42, y: 65 } }
  const addon = join(h.game, '_forever_', 'Interface', 'AddOns', 'TwinmapForever')
  mkdirSync(addon, { recursive: true })
  writeFileSync(join(addon, 'TwinmapForever.toc'), '## Version: 1.5.0\n## X-Channel: 2\n')
  const by = { 'Brunilde Ferrozampa': { route: { stops: [stop], next: 0, sent: true, t: 51 }, pins: [stop] } }
  writeFileSync(join(h.dir, 'kept.json'), JSON.stringify({ pins: [], who: 'Catubbio Sucameli', by }))
  h.char = { name: 'Catubbio Sucameli', level: 24 }
  await start()
  await until(() => h.sent.some((s) => 'sync' in s))
  h.char = { name: 'Brunilde Ferrozampa', level: 1 }
  await vi.advanceTimersByTimeAsync(5000)
  expect(h.sent.filter((s) => 'route' in s)).toEqual([])
  const folder = join(h.dir, 'tiles')
  mkdirSync(folder, { recursive: true })
  writeFileSync(join(folder, 'maps.json'), JSON.stringify([{ id: 1429, rect: { continent: 0, north: 100, south: 0, west: 100, east: 0 } }]))
  h.workers.tiles[0]!.emit('message', { state: 'ready', folder, version: '1.60.1', tiles: 1, missing: 0, seconds: 1, converted: true })
  await vi.advanceTimersByTimeAsync(2500)
  expect(h.whole).toMatchObject([{ pin: false, guidecmd: false, route: { t: 51, at: 1, stops: [{ m: 1429, x: 42, y: 65 }] }, mark1429x4200y6500: { m: 1429, x: 42, y: 65, name: 'Goldshire' } }])
  await vi.advanceTimersByTimeAsync(5000)
  expect(h.whole).toHaveLength(1)
})

test('a character taken off the list leaves no route or pins behind; the one in the game keeps its own', async () => {
  const mine = { route: null, pins: [{ name: 'Goldshire', continent: 0, at: { x: 10, y: 20 }, pin: { m: 1429, x: 42, y: 65 } }] }
  const sheet = { code: 'a1b2c3d4', rev: 1, pieces: {}, at: {} }
  writeFileSync(join(h.dir, 'sheets.json'), JSON.stringify({ 'Catubbio Sucameli': sheet, 'Brunilde Ferrozampa': sheet }))
  writeFileSync(join(h.dir, 'kept.json'), JSON.stringify({ pins: mine.pins, who: 'Catubbio Sucameli', by: { 'Catubbio Sucameli': mine, 'Brunilde Ferrozampa': mine } }))
  await start()
  await ask('forget-sheet', 'Brunilde Ferrozampa')
  await ask('forget-sheet', 'Catubbio Sucameli')
  expect((JSON.parse(readFileSync(join(h.dir, 'kept.json'), 'utf8')) as { by: object }).by).toEqual({ 'Catubbio Sucameli': mine })
})
