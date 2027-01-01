// The link with the game: finds its window, reads the strip off it many times a second, and
// keeps the character's state up to date.
import { createGame, type GameState } from '../shared/game'
import { LOST_AFTER, type LinkSnapshot } from '../shared/link'
import { decodeRow, readStrip, rowLooks, sharpened, startHidden, stretchAfter, watchCover, type Reading } from '../shared/strip'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { worldOfYards } from '../shared/inside'
import type { Box } from '../shared/minimap'
import { areaOf, captureAllowed, clientSize, findGameWindow, findWindow, overEdges, placeOf, programOf, readBox, readRect, readRowLater, screensInHdr, showsOnly, windowState, type Edge, type WindowHandle } from './capture'
import { look } from './health'
import { startInside, type Inside, type InsideReport } from './minimap'

// Tuning knobs.
const READ_EVERY = 15 // ms: a block stays up 50 ms, so it is seen about three times
const IDLE_EVERY = 500 // ms between looks at a minimized game's window, or at a recorded session while paused
const FIND_EVERY = 3000 // ms between looks for the game's window while it is not open
const EDGE_KEPT = 5000 // ms without a strip before the edges of the window are read in turn again, one a read
// The edges the addon may draw on, in the order they are tried: top and bottom first, where most players keep it.
const EDGES: Edge[] = ['top', 'bottom', 'left', 'right']
const REPLAY_EVERY = Number(process.env.TWINMAP_REPLAY_EVERY) || 5000 // ms between the strips of a recorded session (a trial may want them closer)
// Paused, the strip is looked for a second every five: a /reload of the game draws it again, and the
// app has to ask for the pause once more. A block is up 50 ms and a character standing still sends one
// every 10 s, so one row now and then would miss it; a whole second catches what a login sends.
const PAUSED_EVERY = 5000
const PAUSED_FOR = 1000
// No block for this long, longer than the 10 s a character standing still lets pass: the strip may have left the row it was
// read on (capture-darwin.ts), and a filter on the picture is looked for, once a second, one edge at a time, and believed at
// the third look in a row that shows it.
const QUIET_AFTER = 12_000
const FILTER_EVERY = 1000
const FILTER_LOOKS = 3
// Files beside Wow.exe that a program changing the game's picture puts there (ReShade and its kind load as one of these).
const BESIDE = ['dxgi.dll', 'd3d11.dll', 'd3d12.dll', 'opengl32.dll', 'ReShade.ini', 'reshade-shaders']

// For trials without the game: TWINMAP_REPLAY names a file of recorded strips (a list of strings of
// cells, one digit 0 to 7 a pixel, as addon/tests/record.js writes them). They go through the same
// decoder as the pixels of the game's window, one every few seconds. A trial may write more of them while the app runs (a
// stand-in game that answers what the app sends): the file is read again when it grew.
function replayed(file: string): (() => Uint8Array | null) {
  let strips: string[] = [], size = -1, lookedAt = 0
  const startedAt = Date.now()
  return () => {
    if (Date.now() - lookedAt >= 250) {
      lookedAt = Date.now()
      try {
        const now = statSync(file).size
        if (now !== size) (strips = JSON.parse(readFileSync(file, 'utf8')) as string[]), (size = now)
      } catch {
        // written at this moment: read at the next look
      }
    }
    const cells = strips[Math.min(strips.length - 1, Math.floor((Date.now() - startedAt) / REPLAY_EVERY))]
    if (!cells) return null
    const row = new Uint8Array(cells.length * 4)
    for (let i = 0; i < cells.length; i++) {
      const v = Number(cells[i])
      row.set([v & 1 ? 255 : 0, v & 2 ? 255 : 0, v & 4 ? 255 : 0, 0], i * 4) // blue, green, red, unused
    }
    return row
  }
}

/** tilesFolder: where the converter keeps the build's pictures, once it has them: the rooms of the dungeons are there. */
/** The state with the place found from the minimap put where the game's own would be: the map draws the arrow from it. */
function withInside(state: GameState, found: (Inside & { at: number }) | null): GameState {
  const pos = state.sections.pos
  if (!found || !pos?.inst) return state
  // The app counts a facing anticlockwise from north, as the game does.
  const facing = found.facing === undefined ? pos.facing : (360 - found.facing) % 360
  return { ...state, sections: { ...state.sections, pos: { ...pos, facing, inst: { ...pos.inst, ...worldOfYards(found), level: found.level, ...(found.open ? { open: true } : {}), ...(found.z !== undefined ? { z: found.z } : {}) } } }, updatedAt: { ...state.updatedAt, pos: Math.max(state.updatedAt.pos ?? 0, found.at) } }
}

/** The two lines of a rectangle two pixels wide or high, three bytes a pixel: the top and the bottom one, or the left and the right. */
function twoLines(rgb: Uint8Array, side: boolean): [Uint8Array, Uint8Array] {
  if (!side) return [rgb.subarray(0, rgb.length / 2), rgb.subarray(rgb.length / 2)]
  const lines: [Uint8Array, Uint8Array] = [new Uint8Array(rgb.length / 2), new Uint8Array(rgb.length / 2)]
  for (let i = 0; i < rgb.length; i++) lines[Math.floor(i / 3) % 2]![Math.floor(i / 6) * 3 + (i % 3)] = rgb[i]!
  return lines
}

/**
 * looked: told what each look at the minimap inside a dungeon came to, once each, with the square it looked at, and null once
 * out of there; own says whether that square shows the game and nothing over it (the samples of samples.ts are taken from this);
 * loaded, the seconds of a loading screen that just ended, as the addon tells them.
 */
export function startLink(
  tilesFolder: () => string | null = () => null,
  looked: (report: InsideReport | null, seen: Box | null, own: () => boolean, now: number, loaded?: number, heard?: number) => void = () => {},
  // Paused, a strip was seen on the game's window: the addon draws again (a /reload, a login) and is to be asked once more.
  drawnWhilePaused: () => void = () => {},
  // Whether a newer app comes by itself at the next start (update.ts): else the player is told how to get it.
  automaticUpdates = process.platform === 'win32',
  // Whether the player lets the arrow take the place the addon finds from the flight masters (minimap.ts).
  far: () => boolean = () => true,
  // A filter on the game's picture spoils the strip: told once in a run of the app, with the edge.
  filterFound: (edge: Edge) => void = () => {},
  // Something covers part of the strip: the cells a block may take to end before it. False when the game closes: what
  // covered it may be gone at the next start, and is looked for again.
  coverFound: (cells: number | false) => void = () => {},
  // The game gave an hour far off the one counted, not taken until it is told again (shared/game.ts).
  oddHour?: (told: number, counted: number) => void,
): { snapshot: () => LinkSnapshot; strip: () => string | null; inside: () => ReturnType<ReturnType<typeof startInside>['report']>; cut: (x: number, y: number, width: number, height: number) => ReturnType<typeof readRect>; pause: (on: boolean) => void; stop: () => void } {
  const game = createGame(automaticUpdates, oddHour)
  // Inside a dungeon the game tells addons no place: there, and only there, it is found from the minimap on the screen.
  const inside = startInside(tilesFolder, undefined, far)
  let found: (Inside & { at: number }) | null = null
  // A place told again as it was keeps the moment it was first told.
  const held = (place: Inside | null, now: number): (Inside & { at: number }) | null =>
    place && (found && found.u === place.u && found.v === place.v && found.facing === place.facing && found.level === place.level && found.open === place.open && found.z === place.z ? found : { ...place, at: now })
  let cover = watchCover()
  const take = (reading: Reading, now: number): void => {
    game.feed(reading, now)
    const cells = cover(reading)
    if (cells !== null) coverFound(cells)
  }
  const startedAt = Date.now(), cpuAtStart = process.cpuUsage()
  let hwnd: WindowHandle | null = null
  let status: LinkSnapshot['game'] = 'closed'
  let lookAgainAt = 0, reads = 0
  // The player chooses the edge in the game. Until a strip shows which, each is read in turn.
  let edge: Edge = 'top', edgeSeenAt = 0
  // When the top row was last seen as the strip with its start hidden, and whether the top left corner of the window, where the
  // strip starts, is out of reach while the right edge, which the player is told to take, starts on a screen. Looked at once a second.
  let hiddenAt = -Infinity, cornerAt = -Infinity, cornerHidden = false
  const lookAtCorner = (now: number): boolean => {
    if (status !== 'open' || hwnd === null || now - edgeSeenAt <= EDGE_KEPT) return false
    if (now - cornerAt >= 1000) {
      const off = placeOf(hwnd)?.off
      cornerHidden = !!off && !off.includes('right') && (off.includes('top') || now - hiddenAt < LOST_AFTER)
      cornerAt = now
    }
    return cornerHidden
  }
  // When the last block was read, or could first have been, and the looks for a filter: the edge looked at, how many in a row showed it.
  let blockAt = 0, filterLookedAt = 0, filterEdge = 0, filterLooks = 0, filterTold = false, filteredAt = -Infinity
  const lookForFilter = (window: WindowHandle, now: number): void => {
    if (now - blockAt < QUIET_AFTER || now - filterLookedAt < FILTER_EVERY) return
    filterLookedAt = now
    const size = clientSize(window) // only Windows tells it
    if (!size) return
    const at = EDGES[filterEdge]!, side = at === 'left' || at === 'right'
    const read = readRect(window, at === 'right' ? size.width - 2 : 0, at === 'bottom' ? size.height - 2 : 0, side ? 2 : size.width, side ? size.height : 2)
    const lines = read && twoLines(read.rgb, side)
    if (lines && at !== 'top' && at !== 'left') lines.reverse()
    if (!lines || !sharpened(lines[0], lines[1])) {
      filterLooks = 0
      filterEdge = (filterEdge + 1) % EDGES.length
      return
    }
    if (++filterLooks < FILTER_LOOKS) return
    filteredAt = now
    if (!filterTold) (filterTold = true), filterFound(at)
  }
  let drew: number | undefined // how wide the game drew the last strip read
  let stretch = 1 // pixels of the screen for each pixel the game drew: more than 1 on a game stretched to fill its monitor
  // The Pause button: nothing is read but a look for the strip now and then, nothing changes the state, the minimap is not read.
  // Never kept: the app starts unpaused.
  let paused = false, pausedAt = 0, resumedAt: number | undefined
  let waiting = false // a read of the strip still waits on the screen: the next starts after it
  // Snapshots go to the window many times a second; permission needs only one look a second.
  let permissionAt = -Infinity, allowed = true

  const replay = process.env.TWINMAP_REPLAY ? replayed(process.env.TWINMAP_REPLAY) : null
  // For trials inside a dungeon without the game's minimap on a screen: TWINMAP_INSIDE names a file of places as the
  // minimap would tell them (a list of { ms, u, v, facing, level, open }, ms from the start of the app), each held until the next.
  const walk = replay && process.env.TWINMAP_INSIDE ? (JSON.parse(readFileSync(process.env.TWINMAP_INSIDE, 'utf8')) as (Inside & { ms: number })[]) : null
  const walkFrom = Date.now()

  // The addon tells where the minimap is in pixels of the game: on a stretched game the square is as much further and bigger on screen.
  let said: InsideReport | null = null
  const lookInside = (window: WindowHandle, now: number): void => {
    let at: { x: number; y: number; size: number } | null = null
    const began = performance.now()
    const place = inside.look(game.state.sections.pos, (x, y, size) => ((at = { x: Math.round(x * stretch), y: Math.round(y * stretch), size: Math.round(size * stretch) }), readBox(window, at.x, at.y, at.size)), now)
    found = held(place, now)
    const told = inside.report(), report = told?.report ?? null
    if (report === said) return
    said = report
    if (report) look(performance.now() - began, report.why) // a new report: the look searched (health.ts)
    const cut = at as { x: number; y: number; size: number } | null
    looked(report, cut && told ? told.seen : null, () => !!cut && showsOnly(window, cut.x, cut.y, cut.size), now, game.state.sections.pos?.load, game.state.updatedAt.pos)
  }

  // Gives how long until the next tick: the strip is read every READ_EVERY only while there is one to read.
  const tick = (): number => {
    const now = Date.now()
    if (replay) {
      if (paused) return IDLE_EVERY
      const row = replay()
      status = 'open'
      if (!row) return READ_EVERY
      reads++
      take(decodeRow(row), now)
      // In a trial the minimap is cut from the window TWINMAP_WINDOW names by its title, as the portrait is.
      const stand = process.env.TWINMAP_WINDOW ? findWindow(process.env.TWINMAP_WINDOW) : null
      if (stand !== null) lookInside(stand, now)
      else if (walk) {
        const place = walk.filter((p) => p.ms <= now - walkFrom).at(-1) ?? null
        found = place && (found && found.u === place.u && found.v === place.v ? found : { u: place.u, v: place.v, facing: place.facing, level: place.level, ...(place.open ? { open: true } : {}), at: now })
      } else found = held(inside.look(game.state.sections.pos, () => null, now), now) // no minimap on a screen: only the place from the flight masters
      return READ_EVERY
    }
    if (hwnd === null) {
      if (now < lookAgainAt) return lookAgainAt - now
      lookAgainAt = now + FIND_EVERY
      hwnd = findGameWindow()
      if (hwnd === null) return FIND_EVERY
      blockAt = now
    }
    const state = windowState(hwnd)
    if (state === 'gone') {
      hwnd = null
      status = 'closed'
      cover = watchCover()
      coverFound(false)
      return READ_EVERY
    }
    status = state
    if (state === 'minimized') return IDLE_EVERY

    if (paused) {
      if (now >= pausedAt + PAUSED_FOR) {
        if (now < pausedAt + PAUSED_EVERY) return pausedAt + PAUSED_EVERY - now
        pausedAt = now
      }
    }
    if (waiting) return READ_EVERY
    if (!paused) lookForFilter(hwnd, now)
    if (now - edgeSeenAt > EDGE_KEPT) edge = EDGES[(EDGES.indexOf(edge) + 1) % EDGES.length]!
    waiting = true
    const window = hwnd
    void readRowLater(window, edge, now - blockAt >= QUIET_AFTER)
      .then((row) => row && hwnd === window && onRow(window, row, Date.now()))
      .finally(() => (waiting = false))
    return READ_EVERY
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  const again = (ms: number): void => {
    clearTimeout(timer)
    timer = setTimeout(() => again(tick()), ms)
  }
  again(READ_EVERY)

  // A row read off the game's window: what the strip on it says.
  const onRow = (hwnd: WindowHandle, row: Buffer, now: number): void => {
    reads++
    if (paused) {
      const seen = readStrip(row, drew).reading.kind !== 'none'
      if (seen) (edgeSeenAt = now), drawnWhilePaused()
      return
    }
    // A game stretched to fill its monitor: the width it drew at is found once and kept, as long as blocks read at it.
    if (now - blockAt > EDGE_KEPT) drew = undefined
    const read = readStrip(row, drew)
    const reading = read.reading
    if (read.drew) drew = read.drew
    if (reading.kind === 'block') blockAt = now
    if (reading.kind !== 'none') edgeSeenAt = now
    else if (edge === 'top' && startHidden(row)) hiddenAt = now
    take(reading, now)
    stretch = stretchAfter(stretch, row, read.drew)
    lookInside(hwnd, now)
  }

  return {
    snapshot() {
      const cpu = process.cpuUsage(cpuAtStart)
      const now = Date.now(), elapsed = now - startedAt
      if (process.platform === 'darwin' && now - permissionAt >= 1000) {
        allowed = captureAllowed()
        permissionAt = now
      }
      return {
        ...(process.platform === 'darwin' && !allowed ? { screenRecording: false as const } : {}),
        game: status,
        state: withInside(game.state, found),
        inside: ((said) => said && { why: said.why, lostFor: said.lostFor })(inside.report()?.report),
        seconds: elapsed / 1000,
        reads,
        cpu: elapsed ? ((cpu.user + cpu.system) / 1000 / elapsed) * 100 : 0,
        ...(lookAtCorner(now) ? { cornerHidden: true as const } : {}),
        ...(now - filteredAt < LOST_AFTER && blockAt < filteredAt ? { filtered: true as const } : {}),
        ...(paused ? { paused: true } : {}),
        ...(resumedAt !== undefined ? { resumedAt } : {}),
      }
    },
    pause(on) {
      if (on === paused) return
      paused = on
      if (on) pausedAt = 0
      else resumedAt = blockAt = Date.now()
      if (timer !== undefined) again(0) // read at once, not at the end of the paused wait
    },
    // What is at the edges of the game's window, for the app's log when the link is lost: what each edge shows, what lies
    // over them, the screens in HDR, files beside the game that change its picture. Null when there is no window to look at.
    strip() {
      const window = hwnd
      if (window === null || replay) return null
      const area = areaOf(window), size = area ?? clientSize(window)
      if (!size) return null
      const read = area ? area.edges : { x: 0, y: 0, ...size } // on Mac and Linux the edges the strip is read on may be inside the window's own
      const edges = EDGES.map((at) => {
        const side = at === 'left' || at === 'right'
        const line = read && readRect(window, at === 'right' ? read.x + read.width - 1 : read.x, at === 'bottom' ? read.y + read.height - 1 : read.y, side ? 1 : read.width, side ? read.height : 1)
        if (!line) return `${at}: not read`
        const row = new Uint8Array(line.rgb.length / 3 * 4)
        for (let i = 0; i < row.length / 4; i++) row.set([line.rgb[i * 3 + 2]!, line.rgb[i * 3 + 1]!, line.rgb[i * 3]!, 0], i * 4) // blue, green, red, unused
        return `${at}: ${rowLooks(row)}`
      })
      const place = placeOf(window), at = area ?? place, over = overEdges(window), screens = screensInHdr(), exe = programOf(window)
      const beside = exe ? BESIDE.filter((name) => existsSync(join(dirname(exe), name))) : []
      return [
        `window ${size.width}x${size.height}${at ? ` at ${at.x},${at.y}` : ''}`,
        ...(place?.off.length ? [`starts off the screens: ${place.off.join(', ')}`] : []),
        ...(area && !read ? ['no part of it on a screen'] : []),
        ...(read && (read.width !== size.width || read.height !== size.height) ? [`edges read in ${read.width}x${read.height} from ${read.x},${read.y}`] : []),
        ...edges,
        ...(over ? [`over the edges: ${over.map((w) => `${w.program} (${w.edges.join(', ')})`).join('; ') || 'nothing'}`] : []),
        ...(screens ? [`HDR on ${screens.hdr} of ${screens.screens} screens`] : []),
        ...(beside.length ? [`beside the game: ${beside.join(', ')}`] : []),
      ].join('; ')
    },
    inside: () => inside.report(),
    // A rectangle of the game's window, told in pixels of the game: only what the game itself shows there, never a window over it.
    // In a trial the strips come from a file and no window is read: TWINMAP_WINDOW names, by its title, the one to cut from.
    cut(x, y, width, height) {
      const window = hwnd ?? (replay && process.env.TWINMAP_WINDOW ? findWindow(process.env.TWINMAP_WINDOW) : null)
      return window === null ? null : readRect(window, Math.round(x * stretch), Math.round(y * stretch), Math.round(width * stretch), Math.round(height * stretch), true)
    },
    stop() {
      clearTimeout(timer)
      timer = undefined
    },
  }
}
