import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Rect } from '../shared/window'
import type { Edge } from './capture'

// A game's window 160 by 120 with the strip at rest on one edge, over a picture dark to bright; filter: as a sharpening filter
// leaves the strip, darker where the picture is bright.
const WIDE = 160, HIGH = 120
let edge: Edge = 'top', filter = true
const pixel = (x: number, y: number): number => {
  const along = edge === 'top' || edge === 'bottom' ? x / WIDE : y / HIGH
  const onEdge = { top: y === 0, bottom: y === HIGH - 1, left: x === 0, right: x === WIDE - 1 }[edge]
  return Math.round(onEdge ? (filter ? 25 * (1 - along) : 25) : 20 + along * 200)
}
// Each picture is drawn once: a minute of the link reads thousands of them.
const once = new Map<string, unknown>()
const kept = <T>(key: string, make: () => T): T => {
  const full = `${edge} ${filter} ${key}`
  if (!once.has(full)) once.set(full, make())
  return once.get(full) as T
}
const rect = (x: number, y: number, width: number, height: number): Uint8Array =>
  kept(`${x} ${y} ${width} ${height}`, () => Uint8Array.from({ length: width * height * 3 }, (_, i) => pixel(x + (Math.floor(i / 3) % width), y + Math.floor(i / 3 / width))))

let game: 'open' | 'gone' = 'open'
let area: (Rect & { edges: Rect | null }) | null = null // told on Linux only
let asked: (boolean | undefined)[] = [] // of each read of the strip, whether its row is to be looked for again
vi.mock('./capture', () => ({
  areaOf: () => area,
  captureAllowed: () => true, findWindow: () => null, overEdges: () => [], programOf: () => null, screensInHdr: () => null, showsOnly: () => true, readBox: () => null,
  findGameWindow: () => (game === 'open' ? 1 : null), windowState: () => game, placeOf: () => ({ x: 0, y: 0, off: [] }), clientSize: () => ({ width: WIDE, height: HIGH }),
  readRect: (_: number, x: number, y: number, width: number, height: number) => ({ width, height, rgb: rect(x, y, width, height), at: { x, y } }),
  readRowLater: async (_: number, at: Edge, lost?: boolean) => {
    asked.push(lost)
    const side = at === 'left' || at === 'right', rgb = rect(at === 'right' ? WIDE - 1 : 0, at === 'bottom' ? HIGH - 1 : 0, side ? 1 : WIDE, side ? HIGH : 1)
    return kept(`row ${at}`, () => Buffer.from(Array.from({ length: rgb.length / 3 }, (_, i) => [rgb[i * 3 + 2]!, rgb[i * 3 + 1]!, rgb[i * 3]!, 0]).flat()))
  },
}))
const { startLink } = await import('./link')

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

async function found(ms: number): Promise<{ edges: Edge[]; filtered: boolean }> {
  const edges: Edge[] = [], link = startLink(undefined, undefined, undefined, undefined, undefined, (at) => edges.push(at))
  await vi.advanceTimersByTimeAsync(ms)
  const filtered = link.snapshot().filtered === true
  link.stop()
  return { edges, filtered }
}

test('a filter that spoils the strip is found on whichever edge it is, once, and not where there is none', async () => {
  for (edge of ['top', 'bottom', 'left', 'right'] as const) {
    filter = true
    expect(await found(11_000), edge).toEqual({ edges: [], filtered: false }) // a character standing still may send nothing for 10 s
    expect(await found(25_000), edge).toEqual({ edges: [edge], filtered: true })
    filter = false
    expect(await found(25_000), edge).toEqual({ edges: [], filtered: false })
  }
})

test('what the edges of the window show is told for the log: the whole window, or on Linux the part of it that is read', async () => {
  ;[edge, filter] = ['bottom', false]
  const link = startLink()
  try {
    expect(link.strip()).toBeNull() // no window yet
    await vi.advanceTimersByTimeAsync(5000)
    expect(link.strip()).toMatch(/^window 160x120 at 0,0; top: \d+ colours.*; bottom: one colour 25,25,25; left: /)
    // Wine's fullscreen: a row more than the monitor, black, under the one that is read.
    area = { x: 0, y: 0, width: WIDE, height: HIGH + 1, edges: { x: 0, y: 0, width: WIDE, height: HIGH } }
    expect(link.strip()).toMatch(/^window 160x121 at 0,0; edges read in 160x120 from 0,0; top: .*; bottom: one colour 25,25,25; left: /)
    area = { x: 5000, y: 0, width: WIDE, height: HIGH, edges: null }
    expect(link.strip()).toMatch(/^window 160x120 at 5000,0; no part of it on a screen; top: not read; bottom: not read; left: not read; right: not read/)
  } finally {
    area = null
    link.stop()
  }
})

test('the row of the strip is looked for again only after longer without a block than a character standing still lets pass', async () => {
  const link = startLink()
  try {
    asked = []
    await vi.advanceTimersByTimeAsync(11_000)
    expect(asked.length).toBeGreaterThan(0)
    expect(asked).not.toContain(true)
    await vi.advanceTimersByTimeAsync(3000)
    expect(asked.at(-1)).toBe(true)
  } finally {
    link.stop()
  }
})

test('the game closing takes back the length asked of the blocks', async () => {
  const told: (number | false)[] = [], link = startLink(undefined, undefined, undefined, undefined, undefined, undefined, (cells) => told.push(cells))
  try {
    await vi.advanceTimersByTimeAsync(5000)
    expect(told).toEqual([])
    game = 'gone'
    await vi.advanceTimersByTimeAsync(1000)
    expect(told).toEqual([false])
  } finally {
    link.stop()
    game = 'open'
  }
})
