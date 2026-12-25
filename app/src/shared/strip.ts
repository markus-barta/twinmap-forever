// Reads a row of pixels back into the block the addon drew on it. The format is in the addon's
// Strip.lua: [0xC7 0x1B] [protocol] [id hi, lo] [len hi, lo] [payload] [fletcher s1, s2], packed
// MSB-first into 3-bit cells, one cell per pixel (red, green, blue each on or off). On and off
// are the two levels found on the row itself: the addon may draw them close together.
// Payload: section US version US part US total US chunk of JSON.

/** The strip protocol this app speaks. The same number as PROTOCOL in the addon. 2 says nothing new on the strip: it tells an app from before the fonts carried everything to update itself. */
export const PROTOCOL = 2
/** The oldest it still reads: an addon not updated yet keeps its map. */
const OLDEST = 1

export interface Block {
  kind: 'block'
  /** Running number of the block: a hole means a block nobody saw. */
  id: number
  /** Drawn in negative: the second showing of the same block. */
  negative: boolean
  section: string
  /** Changes every time the section is sent again. */
  version: number
  part: number
  total: number
  text: string
}

export type Reading =
  | Block
  /** No strip on this row. */
  | { kind: 'none' }
  /** A strip that did not survive: caught halfway through a redraw, or covered. */
  | { kind: 'corrupt' }
  /** A strip of a protocol this app does not read. Its contents are not read. */
  | { kind: 'protocol'; protocol: number }

const HEADER = 7 // bytes before the payload
const US = '\x1f'
const utf8 = new TextDecoder('utf-8', { fatal: true })

// Where a channel is taken to be on, between its darkest and its brightest value on the row, in the order tried. The middle
// first, which reads a strip as the addon draws it. A filter of the graphics card (NVIDIA's game filters) changes the
// two levels: a tint moves one channel and not the others, so each channel has its own; sharpening and a vignette push some
// cells that are on down towards the ones that are off, which stay at the bottom, so lower lines are tried after it. Only
// a block whose sum holds is taken from any of them: a line that reads wrong gives a corrupt strip, never another block.
const LINES = [0.5, 0.3, 0.15]
// Sharpening that works on the brightness moves the three channels of a cell by the same amount, cell by cell: a channel that
// is off in one cell ends up above one that is on in the next, and no line along the row parts them. What is on stays above
// what is off within the cell. So last of all each cell is read by itself: its channels part halfway between its darkest and
// its brightest when they are further apart than this share of the row's range, else the cell is all on or all off, by the line.
const APART = 0.15
const RANK = { none: 0, corrupt: 1, protocol: 2, block: 3 } as const

/**
 * Decodes one row of pixels, 4 bytes per pixel in the order blue, green, red, unused, as
 * readRow gives it. What lies past the end of the block is never read.
 */
export function decodeRow(row: Uint8Array): Reading {
  const cells = row.length >> 2
  const capacity = Math.floor((cells * 3) / 8)
  if (capacity < HEADER + 2) return { kind: 'none' }

  // A strip fills its row with two levels only in each channel. On a row with no strip the lines fall in noise, and the
  // magic bytes say so.
  const lo = [255, 255, 255], hi = [0, 0, 0]
  for (let p = 0; p < row.length; p += 4) {
    for (let c = 0; c < 3; c++) {
      const value = row[p + c]!
      if (value < lo[c]!) lo[c] = value
      if (value > hi[c]!) hi[c] = value
    }
  }
  let best: Reading = { kind: 'none' }
  const apart = (Math.max(...hi) - Math.min(...lo)) * APART
  for (const [line, within] of [...LINES.map((line) => [line, Infinity] as const), ...LINES.map((line) => [line, apart] as const)]) {
    const reading = decodeAt(row, capacity, [0, 1, 2].map((c) => lo[c]! + (hi[c]! - lo[c]!) * line), within)
    if (reading.kind === 'block') return reading
    if (RANK[reading.kind] > RANK[best.kind]) best = reading
  }
  return best
}

/** decodeRow with a channel on above its line: blue, green, red. A cell whose channels are further apart than within is read by itself. */
function decodeAt(row: Uint8Array, capacity: number, line: number[], within: number): Reading {
  // The bytes of the row, from the first up to (not including) end, read as drawn or in negative.
  const read = (end: number, negative: boolean): number[] => {
    const bytes: number[] = []
    let acc = 0, nbits = 0
    for (let i = 0; bytes.length < end; i++) {
      const p = i * 4
      const b = row[p]!, g = row[p + 1]!, r = row[p + 2]!
      const least = Math.min(b, g, r), most = Math.max(b, g, r), own = most - least > within, half = (least + most) / 2
      let v = (r > (own ? half : line[2]!) ? 4 : 0) | (g > (own ? half : line[1]!) ? 2 : 0) | (b > (own ? half : line[0]!) ? 1 : 0)
      if (negative) v = 7 - v
      acc = (acc << 3) | v
      nbits += 3
      if (nbits >= 8) {
        nbits -= 8
        bytes.push((acc >> nbits) & 0xff)
        acc &= (1 << nbits) - 1
      }
    }
    return bytes
  }

  let negative = false
  let head = read(HEADER, false)
  if (head[0] === 0x38 && head[1] === 0xe4) {
    negative = true
    head = read(HEADER, true)
  } else if (head[0] !== 0xc7 || head[1] !== 0x1b) {
    return { kind: 'none' }
  }
  const end = HEADER + ((head[5]! << 8) | head[6]!)
  if (end + 2 > capacity) return { kind: 'corrupt' }
  const bytes = read(end + 2, negative)
  let s1 = 0, s2 = 0
  for (let i = 2; i < end; i++) {
    s1 = (s1 + bytes[i]!) % 255
    s2 = (s2 + s1) % 255
  }
  if (bytes[end] !== s1 || bytes[end + 1] !== s2) return { kind: 'corrupt' }
  // Believed only once the sum holds, which covers it: every protocol keeps this frame and changes only what the payload says. A
  // strip read halfway through a redraw told protocol 0, which no addon ever spoke, and the app said to update an addon already new.
  const protocol = head[2]!
  if (protocol < OLDEST || protocol > PROTOCOL) return { kind: 'protocol', protocol }

  let payload: string
  try {
    payload = utf8.decode(Uint8Array.from(bytes.slice(HEADER, end)))
  } catch {
    return { kind: 'corrupt' }
  }
  const [section, version, part, total, ...text] = payload.split(US)
  const numbers = [version, part, total].map(Number)
  if (!section || !/^[a-z_]+$/.test(section) || text.length === 0 || !numbers.every((n) => Number.isInteger(n) && n > 0)) {
    return { kind: 'corrupt' }
  }
  return {
    kind: 'block',
    id: (head[3]! << 8) | head[4]!,
    negative,
    section,
    version: numbers[0]!,
    part: numbers[1]!,
    total: numbers[2]!,
    text: text.join(US),
  }
}

// A game that runs full screen at a size smaller than its monitor is stretched to fill it: the
// strip it drew, one cell a pixel, comes out wider, each cell blended with its neighbours. The
// window keeps the size of the monitor, so nothing but the row itself tells how wide the game
// drew. These are the widths a game is set to, and the heights for a strip down a side, tried in
// turn when the row as it is holds no strip.
const WIDTHS = [3840, 3440, 3200, 2880, 2560, 2048, 1920, 1768, 1680, 1600, 1440, 1400, 1366, 1360, 1280, 1152, 1024, 800]
const HEIGHTS = [2160, 1600, 1440, 1200, 1080, 1050, 1024, 992, 960, 900, 864, 800, 768, 720, 600]
const LENGTHS = [...new Set([...WIDTHS, ...HEIGHTS])].sort((a, b) => b - a)

// The pixel of a row stretched to wide pixels that holds most of cell i of a row the game drew cells wide.
const pixelOf = (i: number, cells: number, wide: number): number => Math.min(wide - 1, Math.round(((i + 0.5) * wide) / cells - 0.5))

/** The row as the game drew it, cells pixels wide: for each cell, the pixel of the stretched row that holds most of it. */
function unstretched(row: Uint8Array, cells: number): Uint8Array {
  const wide = row.length >> 2, out = new Uint8Array(cells * 4)
  for (let i = 0; i < cells; i++) {
    const x = pixelOf(i, cells, wide) * 4
    out[i * 4] = row[x]!
    out[i * 4 + 1] = row[x + 1]!
    out[i * 4 + 2] = row[x + 2]!
  }
  return out
}

// The first cells of every strip, from its magic bytes 0xC7 0x1B: on (1) or off (0) for red, green and blue.
const MAGIC = [6, 1, 6, 1, 5].map((v) => [(v >> 2) & 1, (v >> 1) & 1, v & 1])

/**
 * Whether the first cells of the row, read at that width, may be the magic bytes, as drawn or in negative: in each
 * channel every cell that is on brighter than every cell that is off, whatever the middle the whole row gives. A row
 * with no strip fails here, without the whole row unstretched and read.
 */
function mayStart(row: Uint8Array, cells: number): boolean {
  const wide = row.length >> 2
  let drawn = true, negative = true
  for (let c = 0; c < 3; c++) {
    let onLo = 255, onHi = 0, offLo = 255, offHi = 0
    for (let i = 0; i < MAGIC.length; i++) {
      const value = row[pixelOf(i, cells, wide) * 4 + 2 - c]!
      if (MAGIC[i]![c]) (onLo = Math.min(onLo, value)), (onHi = Math.max(onHi, value))
      else (offLo = Math.min(offLo, value)), (offHi = Math.max(offHi, value))
    }
    drawn &&= onLo > offHi
    negative &&= offLo > onHi
  }
  return drawn || negative
}

/**
 * Decodes a row that may be a stretched strip. drew: how wide the game drew the last strip read,
 * tried first. Gives the reading, and how wide the game drew when a block was read. Only a whole
 * block, with its checksum, tells the width: at a width close to the true one the first bytes
 * still read. What is no block at any width is what the row reads as it is.
 */
export function readStrip(row: Uint8Array, drew?: number): { reading: Reading; drew?: number } {
  const wide = row.length >> 2
  let asIs: Reading | undefined // the row as it is, read once
  const first = drew ?? wide
  for (const [i, cells] of [first, wide, ...LENGTHS].entries()) {
    if (cells > wide || cells < 1 || (i > 0 && cells === first)) continue
    const reading = cells === wide ? (asIs ??= decodeRow(row)) : mayStart(row, cells) ? decodeRow(unstretched(row, cells)) : null
    if (reading?.kind === 'block') return { reading, drew: cells }
  }
  return { reading: asIs ?? decodeRow(row) }
}

/**
 * Pixels of the screen for each pixel the game drew, after a row was read: told only by a row that
 * held a block (drew, from readStrip), so the other edges, read in turn while no strip shows, keep
 * the last one. A side is as long as the window is high: its length over the width drew would cut
 * the minimap from the middle of the screen.
 */
export const stretchAfter = (stretch: number, row: Uint8Array, drew?: number): number => (drew ? (row.length >> 2) / drew : stretch)

// The even grey the addon leaves on its edge between two blocks, halfway between off and on (Strip.lua).
const REST = 25

/**
 * Whether the row is the strip at rest with its start hidden: black from the first pixel, then the strip's grey to the end.
 * The start is past the edge of the screens, which reads black, or under a black bar, and with it the blocks: they start there.
 */
export function startHidden(row: Uint8Array): boolean {
  const is = (p: number, value: number): boolean => [0, 1, 2].every((c) => Math.abs(row[p + c]! - value) <= 1)
  let p = 0
  while (p + 3 < row.length && is(p, 0)) p += 4
  if (p === 0 || p + 3 >= row.length) return false
  for (; p + 3 < row.length; p += 4) if (!is(p, REST)) return false
  return true
}

/**
 * What a row read off an edge of the game's window shows, in a few words for the app's log: when no strip reads,
 * why. One colour is a window or a black bar over the edge, or nothing drawn there; many colours and wide ranges
 * are the game's picture; a strip changed on the way (a filter) shows as a few colours in each channel's range. The
 * first pixels, as many as the magic bytes take, tell such a strip from the picture, and what changed it.
 */
export function rowLooks(row: Uint8Array): string {
  const kind = readStrip(row).reading.kind
  if (kind === 'block' || kind === 'protocol') return 'a strip that reads'
  if (kind === 'corrupt') return 'a strip that does not read'
  const lo = [255, 255, 255], hi = [0, 0, 0], colours = new Set<number>()
  for (let p = 0; p + 3 < row.length; p += 4) {
    for (let c = 0; c < 3; c++) {
      lo[c] = Math.min(lo[c]!, row[p + c]!)
      hi[c] = Math.max(hi[c]!, row[p + c]!)
    }
    colours.add(((row[p + 2]! >> 4) << 8) | ((row[p + 1]! >> 4) << 4) | (row[p]! >> 4)) // 16 levels a channel: noise is one colour
  }
  if (colours.size <= 1) return `one colour ${hi[2]},${hi[1]},${hi[0]}`
  const starts = MAGIC.map((_, i) => `${row[i * 4 + 2]},${row[i * 4 + 1]},${row[i * 4]}`).join(' ')
  return `${colours.size} colours, red ${lo[2]}-${hi[2]}, green ${lo[1]}-${hi[1]}, blue ${lo[0]}-${hi[0]}, starts ${starts}`
}
