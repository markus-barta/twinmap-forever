// Where the character is inside a dungeon or a raid, where the game tells addons nothing: the
// picture of the minimap on the screen is looked for among the pictures of the rooms the app
// already has. Used inside instances only; in the open world the game gives the place itself.
//
// Tried on a recorded run of 42 minutes in The Hall of Thanes (design/minimap, 11 November 2026):
// at the widest zoom the minimap shows 300 yards, and its picture is found in the rooms with a
// likeness of 0.92 out of 1; outside the dungeon the likeness stays under 0.6.

/** A square cut from the screen: the minimap and nothing around it. Three bytes a pixel, rows from the top. */
export interface Box {
  size: number
  rgb: Uint8Array
}

/** The rooms of a map on one picture, one pixel a yard, grey; 0 where there is nothing. u0, v0: the yards of its top left corner. */
export interface Mosaic {
  u0: number
  v0: number
  width: number
  height: number
  grey: Float32Array | Uint8Array
  /** The level it shows the rooms up to, from 0, in a dungeon with rooms over rooms. */
  level?: number
  /** True for the picture of the open ground: what the minimap shows under no roof. */
  open?: boolean
  /** Which room each pixel is of: 1 + its place in `rooms`, 0 for none, SHARED where rooms lie one over the other. */
  owner?: Uint16Array
  /** The rooms on the picture, as "building.room" (room-views.ts). */
  rooms?: string[]
  /** On the picture with every room: the rooms from which the game draws only some of the others. */
  alone?: Alone[]
}

/** A room from which the game leaves others out of the minimap (room-left.ts), on a picture of its own with only what it draws from there. */
export interface Alone {
  levels: Levels
  /** A byte a pixel of that picture: not 0 where the room itself lies, under another or not. */
  own: Float32Array | Uint8Array
}

/** In `Mosaic.owner`: a pixel two rooms cover, which tells nothing of either. */
export const SHARED = 0xffff
const VIEW_FROM = 2 // yards around the place found where the room the character is in is looked for
const VIEW_LEAST = 20 // pixels of a room in the circle, at the least, before it is said missing
const VIEW_MISSING = 0.1 // of a room's pixels lit on the minimap: under this the game does not draw it

/**
 * Whether the minimap fits what the game draws from the room at the place found: the rooms the
 * samples saw it surely draw from there (views: room-views.ts) must show. False when one of them
 * is plainly not on the minimap: the place is wrong, the picture is of elsewhere. Null when it
 * cannot be told (no table for that room, a picture without rooms).
 */
export function viewHolds(mosaic: Mosaic, box: Box, across: number, place: { u: number; v: number }, views: Record<string, string> | undefined): boolean | null {
  const { owner, rooms, u0, v0, width, height } = mosaic
  if (!owner || !rooms || !views) return null
  const ownerAt = (u: number, v: number): number => {
    const x = Math.floor(u) - u0, y = Math.floor(v) - v0
    return x < 0 || y < 0 || x >= width || y >= height ? 0 : owner[y * width + x]!
  }
  let from = 0
  for (let r = 0; r <= VIEW_FROM && !from; r++) for (let dv = -r; dv <= r && !from; dv++) for (let du = -r; du <= r && !from; du++) {
    const o = ownerAt(place.u + du, place.v + dv)
    if (o && o !== SHARED) from = o
  }
  const drawn = from ? views[rooms[from - 1]!] : undefined
  if (!drawn) return null
  const want = new Set(drawn.split(' ')), all = new Map<number, number>(), lit = new Map<number, number>()
  const half = box.size / 2, per = across / box.size
  for (let y = 0; y < box.size; y++) {
    for (let x = 0; x < box.size; x++) {
      const far = Math.hypot(x + 0.5 - half, y + 0.5 - half) / half
      if (far >= KEEP || far <= ARROW) continue
      const o = ownerAt(place.u - across / 2 + (x + 0.5) * per, place.v - across / 2 + (y + 0.5) * per)
      if (!o || o === SHARED || o === from || !want.has(rooms[o - 1]!)) continue
      all.set(o, (all.get(o) ?? 0) + 1)
      if (grey(box.rgb, (y * box.size + x) * 3) > LIT) lit.set(o, (lit.get(o) ?? 0) + 1)
    }
  }
  for (const [o, n] of all) if (n >= VIEW_LEAST && (lit.get(o) ?? 0) < n * VIEW_MISSING) return false
  return true
}

/**
 * How many yards the minimap shows across at each of its zooms, under a roof.
 */
// ponytail: only the first is measured (300, in The Hall of Thanes); the rest are the figures known
// for the game's minimap indoors. Measure each with a recorded run before trusting it.
export const INDOOR_YARDS = [300, 240, 180, 120, 80, 50]
/** The same in the open, where the minimap shows more: the figures known for the game, as the addon has them for its own flags. */
export const OUTDOOR_YARDS = [466.67, 400, 333.33, 266.67, 200, 133.33]

const KEEP = 0.8 // of the radius: the rim has buttons over it
const ARROW = 0.1 // of the radius, around the middle: the arrow of the character and the dots of the party
export const SURE = 0.75 // a place this like the minimap is sure; under it, it is taken only a step from the last one, or with nothing like it elsewhere (main/minimap.ts)
const STEPS = [6, 2, 1] // yards a pixel, from the look at the whole dungeon to the last yard
const NEAR = 12 // yards around the last place where the next is looked for: more than a second of running
// A picture with more corners than this to try at the first step (Hyjal Summit's ground has 830,000, five seconds of work) is looked through
// twice: every corner with one pixel of the template in nine, then the BEST_OF likeliest with all of them.
const MANY = 200_000
const ROUGHLY = 3
const BEST_OF = 24
export const LIT = 40 // of 255: a pixel of the minimap lighter than this shows something; its background under a roof is black
const BAND = 9 // yards around what the minimap shows that still count: the walls of a room are told by the black beside it
// Of the round middle: less lit than this and the minimap shows nothing to look for, only the dots of the
// party. The cove of the ship in Deadmines: at most 0.5%; a room, 8% and more.
const SHOWN = 0.02
// Around the last place less is enough: a tower, a stair or a hut alone on the black, 0.3% to 2% with the arrow left out.
const SHOWN_NEAR = 0.003
// and the place must be this like it: of 155 such minimaps put around their true place, 110 were right at 0.8 or more and none wrong, under it 20 right and 25 wrong.
const LIKE_LITTLE = 0.8
// A minimap that shows less than SHOWN over LIT may be a dark one (the cove of the ship in Deadmines): there what stands out this much
// from its middle grey shows something.
const OVER_DARK = 8
const DARK = 0.01 // of the round middle, at least, stands out so on a dark one
// A dark one stays dark with a few lit pixels, up to this part and fewer than those that stand out: the dots of the party, the top of a rock.
const FEW_LIT = 0.04
// On open water the shore is under the rim only: with nothing inside KEEP, a dark one is looked at up to here.
const KEEP_DARK = 0.9
const DARK_RIM = 0.005 // of the middle up to there, at least, stands out: less is the edges of the buttons
// Of the pixels compared, the part that is surely of the map. A few white dots weigh more than a whole dark street: in Stratholme's, at the
// true place, the minimaps are like the ground 0.77 as they are and 0.89 with the brightest 2% held down.
const NOT_DOTS = 0.98

// The marks of the creatures around, on the minimaps of some players: a disc of plain red or green in a ring of gold, some with a light arrow
// over or under them. A room full of them is like no picture (at the true place 0.26 to 0.64, without what they cover 0.56 to 0.92): that is
// left out. In pixels of a minimap of 238.
const MARK_WIDE = 6 // from any pixel of the disc to past its ring
const MARK_ARROW = 16 // from the disc to the far end of its arrow
const MARKS_LEAST = 0.01 // of the round middle: fewer weigh nothing, as the dots of a party (NOT_DOTS)

/** Which pixels of a minimap the marks of the creatures cover; null when they are none or few. */
function marksOf(box: Box): Uint8Array | null {
  const { size, rgb } = box, scale = size / 238, wide = Math.round(MARK_WIDE * scale), arrow = Math.round(MARK_ARROW * scale)
  const gold = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= size || y >= size) return false
    const i = (y * size + x) * 3
    return rgb[i]! > 190 && rgb[i + 1]! > 150 && rgb[i + 2]! < 130
  }
  let out: Uint8Array | null = null
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 3, r = rgb[i]!, g = rgb[i + 1]!, b = rgb[i + 2]!
    if (b > 40 || !((r > 150 && g < 40) || (g > 120 && r < 40))) continue
    let ringed = false
    for (let d = 1; d <= wide && !ringed; d++) ringed = gold(x - d, y) || gold(x + d, y) || gold(x, y - d) || gold(x, y + d)
    if (!ringed) continue
    out ??= new Uint8Array(size * size)
    for (let dy = -arrow; dy <= arrow; dy++) for (let dx = -arrow; dx <= arrow; dx++) {
      const X = x + dx, Y = y + dy
      if (X < 0 || Y < 0 || X >= size || Y >= size || out[Y * size + X]) continue
      if (Math.hypot(dx, dy) <= wide) { out[Y * size + X] = 1; continue }
      if (Math.abs(dx) > wide + 1) continue
      // The arrow: light and without a colour, with its dark outline.
      const j = (Y * size + X) * 3, most = Math.max(rgb[j]!, rgb[j + 1]!, rgb[j + 2]!), least = Math.min(rgb[j]!, rgb[j + 1]!, rgb[j + 2]!)
      if (least > 170 && most - least < 20) for (let v = Math.max(0, Y - 2); v <= Math.min(size - 1, Y + 2); v++) for (let u = Math.max(0, X - 2); u <= Math.min(size - 1, X + 2); u++) out[v * size + u] = 1
    }
  }
  if (!out) return null
  let all = 0, under = 0
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) < (KEEP * size) / 2) all++, (under += out[y * size + x]!)
  return under < all * MARKS_LEAST ? null : out
}

// The dots of the party and the icons, in a small room alone on the black: they cover as much as half of what it shows, and at the true place the
// likeness falls to 0.56-0.78. There the small spots brighter, or of a plainer colour, than a room are left out. In pixels of a minimap of 238.
const SMALL = 0.1 // of the round middle: a minimap that shows less than this
const BRIGHT = 225 // of 255, the highest of the three colours
const PLAINLY = 110 // of 255, between the highest and the lowest
const SPOT = 22 // across: a few dots one over the other; a wider spot is a bright room
const SPECK = 25 // in all: a smaller one is a speck in the picture of a bright corridor (Dire Maul)
const DOT_RIM = 3 // the dark outline of a dot
const ROOM_LEAST = 0.35 // of what the minimap shows, still there without the spots: with less they were the room itself, on a bright minimap

/** Which pixels of a minimap the dots of the party and the icons cover, with those of marks, if any. */
function dotsOf(box: Box, marks: Uint8Array | null): Uint8Array {
  const { size, rgb } = box, scale = size / 238, rim = Math.max(1, Math.round(DOT_RIM * scale)), wide = Math.round(SPOT * scale), least = SPECK * scale ** 2
  const out = marks ? marks.slice() : new Uint8Array(size * size), stands = new Uint8Array(size * size)
  for (let i = 0; i < stands.length; i++) {
    const r = rgb[i * 3]!, g = rgb[i * 3 + 1]!, b = rgb[i * 3 + 2]!, most = Math.max(r, g, b)
    if (most >= BRIGHT || most - Math.min(r, g, b) >= PLAINLY) stands[i] = 1
  }
  for (let from = 0; from < stands.length; from++) {
    if (!stands[from]) continue
    // The whole spot this pixel is of.
    const spot = [from]
    let x0 = size, x1 = 0, y0 = size, y1 = 0
    stands[from] = 0
    for (let n = 0; n < spot.length; n++) {
      const x = spot[n]! % size, y = Math.floor(spot[n]! / size)
      ;(x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y))
      for (const [u, v] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]] as const) if (u >= 0 && v >= 0 && u < size && v < size && stands[v * size + u]) (stands[v * size + u] = 0), spot.push(v * size + u)
    }
    if (x1 - x0 >= wide || y1 - y0 >= wide || spot.length < least) continue
    for (const at of spot) {
      const x = at % size, y = Math.floor(at / size)
      for (let v = Math.max(0, y - rim); v <= Math.min(size - 1, y + rim); v++) for (let u = Math.max(0, x - rim); u <= Math.min(size - 1, x + rim); u++) if (Math.hypot(u - x, v - y) <= rim) out[v * size + u] = 1
    }
  }
  return out
}

const grey = (rgb: Uint8Array, i: number): number => rgb[i]! * 0.299 + rgb[i + 1]! * 0.587 + rgb[i + 2]! * 0.114

/** What a minimap shows: how much of its round middle shows something, 0 to 1, over which grey (LIT, or less on a dark one), and up to which part of its radius it is looked at. */
interface Shown {
  shown: number
  over: number
  keep: number
}

/** The greys of the middle of a minimap up to a part of its radius, the arrow left out: how many pixels, how many over LIT, and of each grey. */
function greysOf(box: Box, keep: number, marks: Uint8Array | null): { all: number; lit: number; counts: Int32Array } {
  let all = 0, lit = 0
  const half = box.size / 2, counts = new Int32Array(256)
  for (let y = 0; y < box.size; y++) {
    for (let x = 0; x < box.size; x++) {
      const far = Math.hypot(x + 0.5 - half, y + 0.5 - half) / half
      if (far >= keep || far <= ARROW || marks?.[y * box.size + x]) continue
      all++
      const g = grey(box.rgb, (y * box.size + x) * 3)
      counts[Math.round(g)]!++
      if (g > LIT) lit++
    }
  }
  return { all, lit, counts }
}

function shownPart(box: Box, marks: Uint8Array | null): Shown {
  const { all, lit, counts } = greysOf(box, KEEP, marks), plain = { shown: all ? lit / all : 0, over: LIT, keep: KEEP }
  if (plain.shown >= FEW_LIT) return plain
  let middle = 0
  for (let n = counts[0]!; n < all / 2; ) n += counts[++middle]!
  // Dark ground is not black, and something stands out from it: else it is a small room on the black, or on the plain grey an addon lays there.
  const over = middle + OVER_DARK
  if (middle <= BLACK || over >= LIT) return plain
  const outOf = (of: Int32Array): number => of.subarray(over + 1, LIT + 1).reduce((n, count) => n + count, 0)
  const dark = outOf(counts)
  if (dark >= all * DARK && (plain.shown < SHOWN || dark > lit)) return { shown: dark / all, over, keep: KEEP }
  if (plain.shown >= SHOWN) return plain
  const wide = greysOf(box, KEEP_DARK, marks), rim = outOf(wide.counts) / wide.all
  return rim >= DARK_RIM ? { shown: rim, over, keep: KEEP_DARK } : plain
}

/** A picture at fewer pixels: each the mean of a square of `step`. */
function shrunk(from: { width: number; height: number; grey: Float32Array | Uint8Array }, step: number): { width: number; height: number; grey: Float32Array | Uint8Array } {
  if (step === 1) return from
  const width = Math.floor(from.width / step), height = Math.floor(from.height / step), out = new Float32Array(width * height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0
      for (let dy = 0; dy < step; dy++) for (let dx = 0; dx < step; dx++) sum += from.grey[(y * step + dy) * from.width + x * step + dx]!
      out[y * width + x] = sum / (step * step)
    }
  }
  return { width, height, grey: out }
}

/** The rooms at each of the steps, made once for a dungeon. */
export interface Levels {
  mosaic: Mosaic
  at: { step: number; width: number; height: number; grey: Float32Array | Uint8Array }[]
}
export const levelsOf = (mosaic: Mosaic): Levels => ({ mosaic, at: STEPS.map((step) => ({ step, ...shrunk(mosaic, step) })) })

/** The round middle of the minimap at `step` yards a pixel: where each pixel that counts is (those on and near what the minimap shows), and how far its grey is from their mean. */
interface Template {
  size: number
  dx: Int32Array
  dy: Int32Array
  value: Float32Array
  /** The sum of the squares of `value`. */
  power: number
}

// What was made of a minimap, while it is the one being looked for: a dungeon has up to some eighty pictures it is looked for in.
const made = new WeakMap<Box, Shown & { marks: Uint8Array | null; templates: Map<string, Template> }>()
const madeOf = (box: Box): Shown & { marks: Uint8Array | null; templates: Map<string, Template> } => {
  if (!made.has(box)) {
    let marks = marksOf(box)
    const shown = shownPart(box, marks)
    if (shown.over === LIT && shown.shown >= SHOWN_NEAR && shown.shown < SMALL) {
      const dots = dotsOf(box, marks), left = greysOf(box, KEEP, dots)
      if (left.lit >= left.all * shown.shown * ROOM_LEAST) marks = dots
    }
    made.set(box, { ...shown, marks, templates: new Map() })
  }
  return made.get(box)!
}

function templateOf(box: Box, across: number, step: number, thin: number): Template {
  const { templates, over, keep, marks } = madeOf(box), key = `${across} ${step} ${thin}`
  if (!templates.has(key)) templates.set(key, newTemplate(box, across, step, thin, over, keep, marks))
  return templates.get(key)!
}

function newTemplate(box: Box, across: number, step: number, thin: number, over: number, keep: number, marks: Uint8Array | null): Template {
  const size = Math.round(across / step), per = box.size / size
  // Every pixel of the round middle first: its grey, and whether the minimap shows anything there.
  const greys = new Float32Array(size * size), counts = new Uint8Array(size * size), lit = new Uint8Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const far = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2)
      if (far >= keep || far <= ARROW) continue
      // The mean of the pixels of the screen under this one.
      const x0 = Math.floor(x * per), x1 = Math.max(x0 + 1, Math.floor((x + 1) * per)), y0 = Math.floor(y * per), y1 = Math.max(y0 + 1, Math.floor((y + 1) * per))
      let g = 0, n = 0
      for (let sy = y0; sy < y1; sy++) for (let sx = x0; sx < x1; sx++) if (!marks?.[sy * box.size + sx]) (g += grey(box.rgb, (sy * box.size + sx) * 3)), n++
      if (n === 0) continue // under a mark
      g /= n
      if (over < LIT && g > LIT) continue // on a dark map only the dots of a party and the icons are as bright
      greys[y * size + x] = g
      counts[y * size + x] = 1
      if (g > over) lit[y * size + x] = 1
    }
  }
  // How many lit pixels there are up to each one, to ask of any square whether it holds one.
  const sums = new Int32Array((size + 1) * (size + 1))
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) sums[(y + 1) * (size + 1) + x + 1] = lit[y * size + x]! + sums[y * (size + 1) + x + 1]! + sums[(y + 1) * (size + 1) + x]! - sums[y * (size + 1) + x]!
  const band = Math.ceil(BAND / step)
  const dx: number[] = [], dy: number[] = [], value: number[] = []
  let sum = 0
  for (let y = 0; y < size; y += thin) {
    for (let x = 0; x < size; x += thin) {
      if (!counts[y * size + x]) continue
      // Only what the minimap shows and a band around it: the game leaves out rooms the map has, and far from the ones on show they would count against the right place.
      const x0 = Math.max(0, x - band), x1 = Math.min(size, x + band + 1), y0 = Math.max(0, y - band), y1 = Math.min(size, y + band + 1)
      if (sums[y1 * (size + 1) + x1]! - sums[y0 * (size + 1) + x1]! - sums[y1 * (size + 1) + x0]! + sums[y0 * (size + 1) + x0]! === 0) continue
      dx.push(x)
      dy.push(y)
      value.push(greys[y * size + x]!)
      sum += greys[y * size + x]!
    }
  }
  // What is brighter than nearly all the rest is held down to it: the dots of a party, a clock, an icon, which no picture has.
  const top = Float32Array.from(value).sort()[Math.floor(value.length * NOT_DOTS)]!
  for (let i = 0; i < value.length; i++) if (value[i]! > top) (sum -= value[i]! - top), (value[i] = top)
  const mean = sum / value.length
  let power = 0
  for (let i = 0; i < value.length; i++) {
    value[i]! -= mean
    power += value[i]! * value[i]!
  }
  return { size, dx: Int32Array.from(dx), dy: Int32Array.from(dy), value: Float32Array.from(value), power }
}

/** How alike the template and the rooms are with the template's corner on (x, y): 1 the same picture, 0 nothing in common. */
function likeness(level: { width: number; height: number; grey: Float32Array | Uint8Array }, t: Template, x: number, y: number): number {
  let cross = 0, sum = 0, squares = 0
  const n = t.value.length, g = level.grey, w = level.width
  for (let i = 0; i < n; i++) {
    const v = g[(y + t.dy[i]!) * w + x + t.dx[i]!]!
    cross += v * t.value[i]!
    sum += v
    squares += v * v
  }
  const spread = squares - (sum * sum) / n
  return spread <= 1e-6 || t.power <= 1e-6 ? 0 : cross / Math.sqrt(spread * t.power)
}

/** The best corner for the template in a rectangle of corners, both ends counted. */
function best(level: { width: number; height: number; grey: Float32Array | Uint8Array }, t: Template, x0: number, y0: number, x1: number, y1: number): { x: number; y: number; score: number } {
  let found = { x: -1, y: -1, score: -1 }
  for (let y = Math.max(0, y0); y <= Math.min(level.height - t.size, y1); y++) {
    for (let x = Math.max(0, x0); x <= Math.min(level.width - t.size, x1); x++) {
      const score = likeness(level, t, x, y)
      if (score > found.score) found = { x, y, score }
    }
  }
  return found
}

/** The same over a whole large level: every corner by the rough template, then the likeliest, each apart from the others, by the fine one. */
function bestOfMany(level: { width: number; height: number; grey: Float32Array | Uint8Array }, rough: Template, fine: Template): { x: number; y: number; score: number } {
  const across = level.width - fine.size + 1, down = level.height - fine.size + 1, scores = new Float32Array(across * down)
  for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) scores[y * across + x] = likeness(level, rough, x, y)
  let found = { x: -1, y: -1, score: -1 }
  for (let n = 0; n < BEST_OF; n++) {
    let top = 0
    for (let i = 1; i < scores.length; i++) if (scores[i]! > scores[top]!) top = i
    const x = top % across, y = Math.floor(top / across)
    if (scores[top]! <= 0) break
    const here = best(level, fine, x - 1, y - 1, x + 1, y + 1)
    if (here.score > found.score) found = here
    for (let v = Math.max(0, y - 2); v <= Math.min(down - 1, y + 2); v++) scores.fill(-1, v * across + Math.max(0, x - 2), v * across + Math.min(across, x + 3))
  }
  return found
}

/** A place in a dungeon, in the yards of its pieces (inside.ts), and how sure it is: the likeness, 0 to 1. */
export interface Found {
  u: number
  v: number
  score: number
}

/**
 * Where the middle of the minimap is among the rooms. zoom: the minimap's own (0 the widest).
 * near: the place found a moment ago, to look only around it; without it the whole dungeon is
 * looked through, which costs a hundred times more. reach: how far around near, in yards. Null when the zoom is not known, or when the
 * minimap shows next to nothing: a guess there lands anywhere.
 */
export function locate(levels: Levels, box: Box, zoom: number, near?: { u: number; v: number }, width?: number, reach = NEAR): Found | null {
  const across = width ?? INDOOR_YARDS[zoom]
  if (!across || box.size < 32 || madeOf(box).shown < (near ? SHOWN_NEAR : SHOWN)) return null
  const { u0, v0 } = levels.mosaic
  let at: { x: number; y: number; score: number } | null = null, yards = 0
  for (const level of levels.at) {
    const first = at === null
    if (first && near && reach <= NEAR && level.step === STEPS[0]) continue // the last place is a better start than the coarse look
    // One pixel in four of the template is enough: eleven thousand of them still tell a room from the next.
    const t = templateOf(box, across, level.step, level.step === STEPS[0] ? 1 : 2)
    let x: number, y: number, about: number
    if (at) {
      // Around the place found at the step before, by as much as that step could be wrong.
      x = Math.round((at.x * yards) / level.step)
      y = Math.round((at.y * yards) / level.step)
      about = Math.ceil(yards / level.step) + 1
    } else if (near) {
      x = Math.round((near.u - u0 - across / 2) / level.step)
      y = Math.round((near.v - v0 - across / 2) / level.step)
      about = Math.ceil(reach / level.step)
    } else {
      x = y = 0
      about = Infinity
    }
    if (about < Infinity) at = best(level, t, x - about, y - about, x + about, y + about)
    else if ((level.width - t.size) * (level.height - t.size) > MANY) at = bestOfMany(level, templateOf(box, across, level.step, ROUGHLY), t)
    else at = best(level, t, 0, 0, level.width, level.height)
    yards = level.step
    if (at.x < 0) return null
  }
  const { shown, over } = madeOf(box)
  if (!at || ((shown < SHOWN || over < LIT) && at.score < LIKE_LITTLE)) return null
  return { u: u0 + at.x + across / 2, v: v0 + at.y + across / 2, score: at.score }
}

/**
 * Which way the character faces, in degrees clockwise from north, read from the arrow in the
 * middle of the minimap; null when no arrow is seen there. The arrow turns around the middle of
 * its picture: its eye (a dark blue dot in a light ring) is at the back, its point at the front.
 * The line of its light pixels gives the angle, the eye says which end is the back.
 */
export function facingOf(box: Box): number | null {
  // Measured on a minimap of 238 pixels: the arrow fits in 13 pixels around the middle, its eye in 9.
  const scale = box.size / 238, reach = Math.round(13 * scale), middle = box.size / 2
  let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, eyes = 0, ex = 0, ey = 0
  for (let py = Math.floor(middle) - reach; py <= Math.floor(middle) + reach; py++) {
    for (let px = Math.floor(middle) - reach; px <= Math.floor(middle) + reach; px++) {
      if (px < 0 || py < 0 || px >= box.size || py >= box.size) continue
      const x = px + 0.5 - middle, y = py + 0.5 - middle, far = Math.hypot(x, y)
      if (far > reach) continue
      const i = (py * box.size + px) * 3, r = box.rgb[i]!, g = box.rgb[i + 1]!, b = box.rgb[i + 2]!
      const most = Math.max(r, g, b), least = Math.min(r, g, b)
      if (most > 150 && most - least < 38) {
        n++
        sx += x
        sy += y
        sxx += x * x
        syy += y * y
        sxy += x * y
      }
      if (b > r + 40 && b > g + 30 && b < 190 && far <= 9 * scale) {
        eyes++
        ex += x
        ey += y
      }
    }
  }
  if (n < 12 * scale * scale || eyes < 3) return null
  // The long way of the light pixels: the direction in which they are spread the most.
  const cxx = sxx / n - (sx / n) ** 2, cyy = syy / n - (sy / n) ** 2, cxy = sxy / n - (sx / n) * (sy / n)
  const turn = Math.atan2(2 * cxy, cxx - cyy) / 2
  let ax = Math.cos(turn), ay = Math.sin(turn)
  if (ax * (ex / eyes) + ay * (ey / eyes) > 0) [ax, ay] = [-ax, -ay] // the point is away from the eye
  return ((Math.atan2(ax, -ay) * 180) / Math.PI + 360) % 360
}

const EDGE = 6 // of 255, between two pixels side by side: more is an edge of something drawn
const PLAIN = 0.07 // of the round middle on such an edge: under it, and with no arrow, the square shows no minimap
const BLACK = 5 // of 255: under it a pixel is the black around the rooms, which no loading screen or sky has over a third of it

/**
 * Whether the square shows no minimap: no arrow of the character in the middle, and hardly anything drawn. A loading screen (two
 * plain bands) and the sky with the interface hidden are like a coast or the edge of a room somewhere, up to 0.86. On the samples
 * of the participation programme it left out 48 wrong places, and 2 minimaps out of some 9,700 with a place. The arrow alone does
 * not tell: some players' icons cover it.
 */
export function noMinimap(box: Box): boolean {
  if (facingOf(box) !== null) return false
  const half = box.size / 2, at = (x: number, y: number): number => grey(box.rgb, (y * box.size + x) * 3)
  let all = 0, edges = 0, black = 0
  for (let y = 0; y < box.size - 1; y++) {
    for (let x = 0; x < box.size - 1; x++) {
      const far = Math.hypot(x + 0.5 - half, y + 0.5 - half) / half
      if (far >= KEEP || far <= ARROW) continue
      all++
      const here = at(x, y)
      if (here < BLACK) black++
      if (Math.abs(here - at(x + 1, y)) > EDGE || Math.abs(here - at(x, y + 1)) > EDGE) edges++
    }
  }
  return edges < all * PLAIN && black < all / 3
}

/** Where the minimap is on the game's window, as the addon tells it: the pixels of its middle from the top left, and its width. */
export interface MinimapPlace {
  x: number
  y: number
  size: number
  /** The minimap's own zoom, 0 the widest. */
  zoom: number
  /** True when the minimap turns with the character: its picture cannot be looked for as it is. */
  turns?: boolean
  /** How many yards it shows from its middle to its edge, as the game tells the addon; missing from an addon that does not ask. */
  r?: number
  /** The mouse was over the minimap a moment ago: no picture of it is kept (samples.ts). */
  hid?: boolean
}

/** The kinds of instance the game tells addons no place in, where the minimap is read: dungeons, raids and battlegrounds. */
export const READ_INSIDE: readonly string[] = ['party', 'raid', 'pvp']

/**
 * Whether the minimap is to be read at all: only inside a dungeon, a raid or a battleground, only when the addon
 * says where it is, and not while it turns with the character. Everywhere else the screen is left alone.
 */
export function readsMinimap(pos: { inst?: { kind?: string; mini?: MinimapPlace } } | undefined): MinimapPlace | null {
  const inst = pos?.inst, mini = inst?.mini
  if (!inst || !mini || !READ_INSIDE.includes(inst.kind ?? '')) return null
  if (mini.turns || !(mini.size >= 32 && mini.size <= 1024) || !Number.isFinite(mini.x) || !Number.isFinite(mini.y) || widthsOf(mini).length === 0) return null
  return mini
}

/**
 * The yards the minimap may show across, the likeliest first: what the game tells the addon, then
 * the figures of its zoom under a roof and in the open. The game keeps one zoom for each of the
 * two and swaps as the character goes in and out, so neither figure can be ruled out from here.
 */
export function widthsOf(mini: MinimapPlace): number[] {
  const told = typeof mini.r === 'number' && mini.r >= 15 && mini.r <= 400 ? [mini.r * 2] : []
  const out: number[] = []
  for (const width of [...told, INDOOR_YARDS[mini.zoom], OUTDOOR_YARDS[mini.zoom]]) if (width !== undefined && !out.some((w) => Math.abs(w - width) < width * 0.03)) out.push(width)
  return out
}
