// The place of the character inside a dungeon or a raid, from the minimap on the screen
// (shared/minimap.ts says how). This file builds the pictures of a dungeon the minimap is compared
// with from what the converter kept (its rooms level by level, and its open ground), and follows
// the character on them while the addon says it is inside.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import type { Far, Position } from '../shared/game'
import { inPiece, MIDDLE_YARDS, ROOM_PIXELS_PER_YARD as PIXELS_PER_YARD, roomPixels, type Interiors, type Piece } from '../shared/inside'
import { facingOf, levelsOf, LIT, locate, noMinimap, READ_INSIDE, readsMinimap, SHARED, SURE, viewHolds, widthsOf, type Alone, type Box, type Found, type Levels, type Mosaic } from '../shared/minimap'
import { ROOM_LEFT } from '../shared/room-left'
import { ROOM_VIEWS } from '../shared/room-views'
import { pictureOfBlock } from '../shared/pixels'
import { BLOCK_YARDS } from '../shared/world'
import { INTERIORS_FILE } from './interiors'

const AROUND = 160 // yards of nothing kept around the rooms: the minimap sees that far past the last wall
const MOST_GROUND = 36e6 // square yards of open ground kept as a picture: more is a whole land, not a dungeon
// Rooms spread farther than this (Hyjal Summit's, over 21,600 by 21,900 yards) make no picture together (2 GB, a minute a look): one of each lot (lotsOf).
const MOST_ROOMS = 150e6 // square yards; the largest dungeon after it, Nightmare Grove, takes 92 million
// By dungeon, the room ("building.room") that is a shell around all the others, with the roots and the ground outside painted on it: under
// a roof the game leaves it out of the minimap, so a picture with it under every room is unlike what the player sees. Measured on the
// minimaps of the samples: lit in 3% of what only it covers in Razorfen Kraul, 10% in Razorfen Downs. No rule of shape tells one: in The
// Hall of Thanes the room under all the others is the cave itself, lit in 96%.
const SHELLS: Record<number, string> = { 47: '0.19', 129: '0.10' }
// By dungeon, the yards its open ground goes on past the edge of its blocks: the minimap sees 233 yards there, and a place nearer than that to
// the edge is on no picture. Of the three dungeons with places so near only Stratholme, in its northern streets, is found better so; each yard makes a look longer.
const PAST_EDGE: Record<number, number> = { 329: 140 }

/**
 * The rooms of a dungeon laid on one grey picture, a pixel a yard, each turned as its building stands.
 * owners: also which room each lit pixel is of (viewHolds), for the picture with every room.
 */
export function mosaicOfPieces(pieces: Piece[], pictureOf: (file: number) => Uint8Array | null, owners = false): Mosaic | null {
  if (!pieces.length) return null
  const reach = (p: Piece): number => Math.hypot(p.width, p.height) / 2
  const u0 = Math.floor(Math.min(...pieces.map((p) => p.u - reach(p)))) - AROUND, v0 = Math.floor(Math.min(...pieces.map((p) => p.v - reach(p)))) - AROUND
  const width = Math.ceil(Math.max(...pieces.map((p) => p.u + reach(p)))) + AROUND - u0, height = Math.ceil(Math.max(...pieces.map((p) => p.v + reach(p)))) + AROUND - v0
  if (width * height > MOST_ROOMS) return null
  const grey = new Uint8Array(width * height) // a byte a yard: a big dungeon has several of these pictures
  // ponytail: two bytes a yard more, for the one picture with every room. A dungeon with over 65,534 rooms would need more.
  const owner = owners ? new Uint16Array(width * height) : undefined, rooms: string[] = [], roomOf = new Map<string, number>()
  for (const p of pieces) {
    const dxt = pictureOf(p.file)
    if (!dxt) continue
    let w = Math.round(p.width * PIXELS_PER_YARD), h = Math.round(p.height * PIXELS_PER_YARD), across = PIXELS_PER_YARD, down = PIXELS_PER_YARD
    // A picture smaller than its piece (two rooms in some five thousand) covers it all the same: read at its own size, as the 2D map does.
    if (p.px) {
      ;[w, h] = p.px
      ;(across = w / p.width), (down = h / p.height)
    } else if (dxt.length < Math.ceil(w / 4) * Math.ceil(h / 4) * 8) {
      w = Math.max(1, Math.round(Math.sqrt((dxt.length * 2 * p.width) / p.height)))
      h = Math.max(1, Math.round((dxt.length * 2) / w))
      ;(across = w / p.width), (down = h / p.height)
    }
    const rgba = roomPixels(dxt, w, h)
    const r = Math.ceil(reach(p)) + 1, name = `${p.building}.${p.room}`
    if (owner && !roomOf.has(name)) roomOf.set(name, rooms.push(name))
    const mine = roomOf.get(name) ?? 0
    for (let v = Math.floor(p.v) - r; v < Math.floor(p.v) + r; v++) {
      for (let u = Math.floor(p.u) - r; u < Math.floor(p.u) + r; u++) {
        const in_ = inPiece(p, u + 0.5, v + 0.5)
        if (!in_) continue
        const i = (Math.min(h - 1, Math.floor(in_[1] * down)) * w + Math.min(w - 1, Math.floor(in_[0] * across))) * 4
        if (!rgba[i + 3]) continue
        const g = Math.round(rgba[i]! * 0.299 + rgba[i + 1]! * 0.587 + rgba[i + 2]! * 0.114), at = (v - v0) * width + (u - u0)
        grey[at] = g
        if (owner && g > LIT) owner[at] = owner[at] && owner[at] !== mine ? SHARED : mine
      }
    }
  }
  return owner ? { u0, v0, width, height, grey, owner, rooms } : { u0, v0, width, height, grey }
}

/**
 * The open ground of a dungeon on one grey picture, a pixel a yard: what the minimap shows where
 * the character is under no roof (the streets of a city, a jungle, a courtyard). blocks: the blocks
 * of the map that have a picture, by column and row. pictureOf: red, green, blue of a block, square.
 * past: how many yards the ground of the edge goes on around it.
 */
export function mosaicOfGround(blocks: [number, number][], pictureOf: (column: number, row: number) => Uint8Array | null, past = 0): Mosaic | null {
  if (!blocks.length) return null
  const c0 = Math.min(...blocks.map((b) => b[0])), r0 = Math.min(...blocks.map((b) => b[1]))
  const u0 = Math.floor(c0 * BLOCK_YARDS) - past, v0 = Math.floor(r0 * BLOCK_YARDS) - past
  const width = Math.ceil((Math.max(...blocks.map((b) => b[0])) + 1) * BLOCK_YARDS) + past - u0, height = Math.ceil((Math.max(...blocks.map((b) => b[1])) + 1) * BLOCK_YARDS) + past - v0
  if ((width - 2 * past) * (height - 2 * past) > MOST_GROUND) return null
  const grey = new Uint8Array(width * height)
  for (const [column, row] of blocks) {
    const rgb = pictureOf(column, row)
    if (!rgb) continue
    const size = Math.sqrt(rgb.length / 3), per = size / BLOCK_YARDS
    const left = Math.ceil(column * BLOCK_YARDS), top = Math.ceil(row * BLOCK_YARDS)
    for (let v = top; v < (row + 1) * BLOCK_YARDS; v++) {
      for (let u = left; u < (column + 1) * BLOCK_YARDS; u++) {
        const i = (Math.min(size - 1, Math.floor((v + 0.5 - row * BLOCK_YARDS) * per)) * size + Math.min(size - 1, Math.floor((u + 0.5 - column * BLOCK_YARDS) * per))) * 3
        grey[(v - v0) * width + (u - u0)] = Math.round(rgb[i]! * 0.299 + rgb[i + 1]! * 0.587 + rgb[i + 2]! * 0.114)
      }
    }
  }
  // Not black there: a small room alone on the black would be like the corners of the land.
  for (let v = 0; past && v < height; v++) {
    for (let u = 0; u < width; u++) {
      const x = Math.min(width - past - 1, Math.max(past, u)), y = Math.min(height - past - 1, Math.max(past, v))
      if (x !== u || y !== v) grey[v * width + u] = grey[y * width + x]!
    }
  }
  return { u0, v0, width, height, grey }
}

/**
 * The blocks of a map in groups that touch, corners too: each lot of open ground is a picture of its
 * own, so a block far off does not make the whole too large to keep (Hyjal Summit's five lots).
 */
export function groundsOf(blocks: [number, number][]): [number, number][][] {
  const left = new Set(blocks.map((b) => `${b}`)), groups: [number, number][][] = []
  for (const b of blocks) {
    if (!left.delete(`${b}`)) continue
    const group = [b]
    for (let i = 0; i < group.length; i++) {
      const [c, r] = group[i]!
      for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) if (left.delete(`${c + dc},${r + dr}`)) group.push([c + dc, r + dr])
    }
    groups.push(group)
  }
  return groups
}

/** The rooms of a dungeon in one lot, or, when they are spread too far for one picture (MOST_ROOMS), in lots that lie apart. */
export function lotsOf(pieces: Piece[]): Piece[][] {
  const across = (at: (p: Piece) => number): number => Math.max(...pieces.map(at)) - Math.min(...pieces.map(at))
  if (!pieces.length || across((p) => p.u) * across((p) => p.v) <= MOST_ROOMS) return [pieces]
  const blockOf = (p: Piece): [number, number] => [Math.floor(p.u / BLOCK_YARDS), Math.floor(p.v / BLOCK_YARDS)]
  const lots = groundsOf(pieces.map(blockOf)).map((group) => {
    const own = new Set(group.map(String))
    return pieces.filter((p) => own.has(String(blockOf(p))))
  })
  return lots.sort((a, b) => a.length - b.length) // the one with the most rooms last: the pictures of rooms are looked through from the last
}

/**
 * The pictures of a dungeon by its number, from the folder of the build. One for each of its
 * levels, the rooms up to that level laid on it (a room is a level up when it lies over another):
 * under a roof the minimap shows the rooms of the level the character is on, on black, so the
 * picture it is most like tells the level. And one of each lot of its open ground, when it has any:
 * in the open the minimap shows that, and no rooms. None when the converter kept nothing of the dungeon.
 */
export function mosaicsOf(folder: string, id: number): Mosaic[] {
  const file = join(folder, INTERIORS_FILE)
  if (!existsSync(file)) return []
  const map = (JSON.parse(readFileSync(file, 'utf8')) as Interiors).maps.find((m) => m.id === id && m.kind !== 'world')
  if (!map) return []
  const pictures = new Map<number, Uint8Array | null>()
  const pictureOf = (picture: number): Uint8Array | null => {
    if (!pictures.has(picture)) {
      try {
        pictures.set(picture, inflateSync(readFileSync(join(folder, 'rooms', `${picture}.dxt`))))
      } catch {
        pictures.set(picture, null) // a picture that is not there leaves its room empty
      }
    }
    return pictures.get(picture)!
  }
  const out: Mosaic[] = [], open: Mosaic[] = [], pieces = (map.minimap ?? map.pieces).filter((p) => `${p.building}.${p.room}` !== SHELLS[id])
  const lots = pieces.length ? lotsOf(pieces) : []
  for (const lot of lots) {
    const top = Math.max(0, ...lot.map((p) => p.level))
    let every: Mosaic | null = null
    for (let level = 0; level <= top; level++) {
      const mosaic = mosaicOfPieces(lot.filter((p) => p.level <= level), pictureOf, level === top)
      if (mosaic) out.push((every = { ...mosaic, level: top > 0 ? level : undefined }))
    }
    const left = ROOM_LEFT[id]
    if (left && every?.owner) {
      const own = new Map<string, Piece[]>(), rooms = new Map<string, Mosaic>()
      for (const p of lot) own.set(`${p.building}.${p.room}`, [...(own.get(`${p.building}.${p.room}`) ?? []), p])
      for (const [name, list] of own) rooms.set(name, mosaicOfPieces(list, pictureOf)!)
      every.alone = roomsAlone(rooms, left)
    }
  }
  if (map.ground) {
    try {
      const at = join(folder, map.ground, 'blocks'), blocks: [number, number][] = []
      for (const column of readdirSync(at)) for (const row of readdirSync(join(at, column))) if (row.endsWith('.dxt')) blocks.push([Number(column), Number(row.slice(0, -4))])
      for (const group of groundsOf(blocks)) {
        const ground = mosaicOfGround(group, (column, row) => {
          try {
            return pictureOfBlock(inflateSync(readFileSync(join(at, String(column), `${row}.dxt`))))
          } catch {
            return null
          }
        }, PAST_EDGE[id])
        if (ground) open.push({ ...ground, open: true })
      }
    } catch {
      // no folder of blocks: the dungeon is followed under its roofs only
    }
  }
  // Rooms in lots are here and there on a land, where the character is mostly in the open and comes in so: the ground is looked through first.
  return lots.length > 1 ? [...open, ...out] : [...out, ...open]
}

const EVERY = 500 // ms between two looks at the minimap
const LOST_FOR = 2000 // ms at most between two looks through the whole dungeon while the place is not known
const BUSY = 8 // times the last look through took, waited before the next: a ninth of the time at most goes in looking
const KEPT = 3000 // ms a place found is still shown without a newer one
const RUNNING = 2 // yards between two looks that tell the character is running
const FOLLOW = 0.6 // a place a step from the one of a moment ago is taken at this likeness: the dots of a party, a ping, a tooltip over the minimap lower it, and a wrong place cannot be more than a few yards off
const CLEARLY = 0.01 // how much more like another picture the minimap must be before the character is said to be on it
// A place with none known. Measured on the samples of the participation programme that carry the place the addon has
// from the flight masters, three days of them: of the minimaps the app had no place for, taking the first picture at SURE
// gives 62 right places and 28 wrong ones, and what follows 206 and 13:
const AT_ONCE = 0.8 // a place this like the minimap is taken from the first picture that gives it
const ALONE = 0.65 // one less like it is taken only with every picture looked through,
const AHEAD = 0.25 // and none of them putting the minimap elsewhere within this much of its likeness
const ELSEWHERE = 30 // yards between two places before they are two
const RUN = 7 // yards a second the character may have gone since an earlier look
// A place lost is looked for first around where it was, as far as the character may have gone (RUN) and a little more, and there
// ALONE is enough: 400 yards and more from the true place nothing in the raids was that like the minimap but 5 times in 1,800.
const LOST_NEAR = 60 // yards, at the least: the locator of an addon may have put the character 45 yards off. With 150, the like corridors of Dire Maul were taken for each other
const LOST_FAR = 300 // and at the most
// The place an addon's locator tells is now and then 20 to 45 yards off with no word of it (one in ten in The Barrow Deeps): a
// place the minimap is sure of, farther than this from it, is the right one.
const APART = 15 // yards; running, the two are up to 7 apart
const IN_ROOM = 3 // yards from a room within which a place is still in it
// The place from the flight masters (inst.far), taken over the minimap's while it is fresh. Measured on the 12,600 samples
// of 29 November-5 December 2026 that have both, against the minimap's sure places: with the distances missing the place
// by 0.2 yards at most (99% of them) it is 1.5 yards off in the median and 3.0 for nine in ten; by 0.2 to 1 yard, 3 to 6
// yards off; by more, 15 to 18. Those places were at most a second old (the addon told none older); the arrow takes one
// a moment longer, for the strip to bring it.
const FAR_MISS = 1 // yards the distances may miss the place by
// Since Forever's build 71309 the place comes from the locator of MapUtils (m) or of Dungeon Maps Navigation (n), each
// telling how sure it is in its own way: MapUtils at least 0.2, plus 1.5 times what its camera misses the pins by on the
// screen in pixels, plus a yard a second since its last solution (it holds a place for sure below 0.8 pixels: 1.2);
// Dungeon Maps Navigation in yards, a place sure below 4. ponytail: their own measures until the samples (M2-F26) give ours.
const MAPUTILS_MISS = 2
const DUNGEON_NAV_MISS = 4
const FAR_AGE = 1.5 // seconds since it was found, counted on from when it came

/**
 * Whether the place from the flight masters is fresh and close enough to stand the arrow on, as the arrow takes it (without the
 * player's setting): the samples of the participation programme send these first (samples.ts), and the server counts them apart.
 */
export const farFresh = (f: Far & { a: number }): boolean => f.a <= FAR_AGE && f.r <= (f.m ? MAPUTILS_MISS : f.n ? DUNGEON_NAV_MISS : FAR_MISS)

/**
 * The rooms from which the game leaves others out of the minimap, each on a picture of its own: half a minimap wide around the
 * room, with only the rooms drawn from there. The rooms are laid again one by one, not cut out of the picture with every room: where
 * the one on top is left out, the one under it shows (the pool of The Temple of Atal'Hakkar under its round hall).
 * rooms: each room on a picture of its own (mosaicOfPieces), in the order they are laid. left: the table of the dungeon (room-left.ts).
 */
export function roomsAlone(rooms: Map<string, Mosaic>, left: Record<string, string> | undefined): Alone[] {
  return Object.entries(left ?? {}).flatMap(([from, out]) => {
    const own = rooms.get(from)
    if (!own) return []
    const { u0, v0, width, height } = own, gone = new Set(out.split(' ')), grey = new Uint8Array(width * height)
    for (const [name, room] of rooms) {
      if (gone.has(name)) continue
      const x1 = Math.min(width, room.u0 + room.width - u0), y1 = Math.min(height, room.v0 + room.height - v0)
      for (let y = Math.max(0, room.v0 - v0); y < y1; y++) {
        for (let x = Math.max(0, room.u0 - u0); x < x1; x++) {
          const g = room.grey[(y + v0 - room.v0) * room.width + x + u0 - room.u0]!
          if (g) grey[y * width + x] = g
        }
      }
    }
    return [{ own: own.grey, levels: levelsOf({ u0, v0, width, height, grey }) }]
  })
}

/**
 * Where the minimap is on the pictures of the rooms drawn alone. A place counts only inside the room the picture is of: the middle of
 * the minimap is the character. near: only the rooms around that place, reach yards around it. With it, as `elsewhere`, the likest place of another room more than
 * ELSEWHERE yards off: in Scarlet Monastery the rooms of one wing are like the other's, 1,511 yards away.
 */
export function locateAlone(alone: Alone[], box: Box, zoom: number, across: number, near?: { u: number; v: number }, reach?: number): (Found & { elsewhere?: Found }) | null {
  const inRooms: Found[] = []
  if (across > 2 * AROUND) return null // as wide as in the open: those pictures are of what is seen under a roof
  for (const { own, levels } of alone) {
    const { u0, v0, width, height } = levels.mosaic, edge = AROUND - IN_ROOM - (reach ?? 0)
    if (near && (near.u < u0 + edge || near.u > u0 + width - edge || near.v < v0 + edge || near.v > v0 + height - edge)) continue
    const at = locate(levels, box, zoom, near, across, reach)
    if (!at) continue
    let inside = false
    for (let dv = -IN_ROOM; dv <= IN_ROOM && !inside; dv++) {
      for (let du = -IN_ROOM; du <= IN_ROOM && !inside; du++) {
        const x = Math.floor(at.u + du) - u0, y = Math.floor(at.v + dv) - v0
        inside = x >= 0 && y >= 0 && x < width && y < height && own[y * width + x] !== 0
      }
    }
    if (inside) inRooms.push(at)
  }
  const best = inRooms.sort((a, b) => b.score - a.score)[0], elsewhere = best && inRooms.find((f) => Math.hypot(f.u - best.u, f.v - best.v) > ELSEWHERE)
  return best ? { ...best, ...(elsewhere ? { elsewhere } : {}) } : null
}

/** Where the character is inside, in yards of the dungeon's pieces, and which way it faces (degrees clockwise from north, when the arrow is seen). */
export interface Inside {
  u: number
  v: number
  facing?: number
  /** The level the character is on, from 0, in a dungeon with rooms over rooms; missing in one with a single level, and in the open. */
  level?: number
  /** True when the place was found on the picture of the open ground: the character is under no roof (the 3D view then puts it on nothing that lies under the ground, shared/floors.ts). */
  open?: boolean
  /** The height it stands at, in yards of the instance: only where the place is the one from the flight masters. */
  z?: number
}

/** What the last look at the minimap came to, for whoever has to find out why the arrow is not there: written with the measures of the link. */
export interface InsideReport {
  dungeon: number
  /** True in a raid: a run of one holds more samples (samples.ts). */
  raid?: boolean
  /** Pictures of the dungeon the app has: one a level and one of the open ground; none when the converter kept nothing of it. */
  pictures: number
  /** Why no place is told, when none is: the addon tells no minimap, it turns with the character, its zoom is not one known, no pictures, or none is like it enough. */
  why?: 'no minimap told' | 'minimap turns' | 'zoom not known' | 'no rooms' | 'screen not read' | 'not sure'
  zoom?: number
  size?: number
  /** The yards across the minimap that were tried. */
  widths?: number[]
  /** How like the minimap each picture is, 0 to 1, at the width that fits it best. */
  scores?: (number | null)[]
  /** The picture taken, the width it was read at, and the level it tells. With no place taken, the picture and the width last looked at (the rooms drawn alone are the picture after the last). */
  picture?: number
  across?: number
  level?: number
  /** The place told and how like the picture the minimap is there: under `SURE` when it is followed from the one of a moment ago, or was taken with every picture looked through. */
  place?: Found
  /** Milliseconds since a place was last found, or since the dungeon was entered when none was yet. */
  lostFor?: number
  /** The mouse was over the minimap a moment ago, as the addon tells. */
  hid?: boolean
  /** The place found was let go: a room the game always draws from there is not on the minimap (viewHolds). */
  unlike?: boolean
  /** The place the addon found from the flight masters at the same moment, when it sends one, and its age in seconds as the app counts it: for the samples of the participation programme. */
  far?: Far & { a: number }
}

/**
 * The pictures of a dungeon with their levels made ready for the search (levelsOf), made on a thread of
 * their own (minimap-worker.ts): none when the folder has no insides, or the thread fails.
 */
async function levelsMadeApart(folder: string, id: number): Promise<Levels[]> {
  if (!existsSync(join(folder, INTERIORS_FILE))) return []
  // Imported when first needed: the thread's own file imports this one.
  const { default: startMinimapWorker } = await import('./minimap-worker?nodeWorker')
  return new Promise((resolve) => {
    const worker = startMinimapWorker({ workerData: { folder, id } })
    worker.once('message', (floors: Levels[]) => (resolve(floors), void worker.terminate()))
    worker.once('error', () => resolve([]))
    worker.once('exit', () => resolve([]))
  })
}

/**
 * Follows the character inside dungeons. look() is called with the latest position the addon sent
 * and a way to cut a square from the game's window; it reads the screen only while the addon says
 * the character is inside (readsMinimap), and gives the place found, or null.
 *
 * What the minimap shows changes as the character goes: another level, out from under a roof into
 * the open, and with that how many yards it shows across. So every picture is tried at every width
 * it may have, around the place of a moment ago; the one of a moment ago stays unless another is
 * clearly more like. With no place known the whole dungeon is looked through, one picture at one
 * width each time (up to half a second of work each: all at once would stop the reading of the strip).
 * A place very like the minimap is taken from the first picture that gives it; one less like it only
 * when every picture has been looked through and none puts the minimap elsewhere nearly as well.
 * From some rooms the game draws that room and little else, and the picture of the level, with every room, is unlike
 * the minimap there: those rooms (room-left.ts) are looked through on pictures of their own, after the levels.
 * mosaics: the pictures made right there, for the tests; without it they are made on a thread of their own.
 *
 * Where the addon finds the place from the distances to the flight masters (inst.far) and it is fresh, the arrow stands
 * there, at its height, and the player's setting says it may (far). The minimap is read all the same, as if that place
 * were not there: it gives the facing, the level, the samples of the participation programme, and the place once that
 * one stops coming; its search then starts again from where the arrow was.
 */
export function startInside(tilesFolder: () => string | null, mosaics?: (folder: string, id: number) => Mosaic[], far: () => boolean = () => true): { report: () => { report: InsideReport; seen: Box | null } | null; look: (pos: Position | undefined, cut: (x: number, y: number, size: number) => Box | null, now: number) => Inside | null } {
  let dungeon = 0, floors: Levels[] = [], views: Record<string, string> | undefined
  let last: (Inside & { at: number; picture: number; across: number }) | null = null
  let lookedAt = 0, searchedAt = 0, lostTries = 0, took = 0
  // With no place known: where each picture at each width put the minimap when it was last looked through.
  let round: { picture: number; across: number; u: number; v: number; score: number; at: number }[] = []
  let report: InsideReport | null = null, seen: Box | null = null, foundAt = 0, enteredAt = 0
  // The pictures of the last dungeon entered, made apart and kept when the character leaves it: going back in costs nothing.
  let made: { folder: string; id: number; floors?: Levels[] } | null = null
  // The place from the flight masters: its value and when that came, the arrow it gave at the last look, and where it last
  // turned the arrow from.
  let farCame: { key: string; at: number } | null = null, byFar: Inside | null = null, turnedAt: { u: number; v: number; facing?: number } | null = null
  // The place from the flight masters with its age in seconds, whether the arrow may stand on it or not.
  const farOf = (pos: Position | undefined, now: number): (Far & { a: number }) | null => {
    const f = pos?.inst?.far
    if (!f || ![f.x, f.y, f.z, f.r].every(Number.isFinite)) return (farCame = null), null
    const key = `${f.x} ${f.y} ${f.z} ${f.r} ${f.a}`
    if (farCame?.key !== key) farCame = { key, at: now }
    // An older addon tells no age: its place is fresh only while it changes.
    return { ...f, a: (Number.isFinite(f.a) ? f.a! : 0) + (now - farCame.at) / 1000 }
  }
  const fromFar = (pos: Position | undefined, now: number): { u: number; v: number; z: number } | null => {
    const f = farOf(pos, now)
    return f && far() && farFresh(f) ? { u: MIDDLE_YARDS - f.y, v: MIDDLE_YARDS - f.x, z: f.z } : null
  }
  // The minimap's search goes on from a place, as if it had found it there a moment ago.
  const followFrom = (at: Inside, pos: Position | undefined, now: number): boolean => {
    const mini = readsMinimap(pos)
    if (!mini || !floors.length || pos?.inst?.id !== dungeon) return false
    const widths = widthsOf(mini), picture = last && last.picture < floors.length ? last.picture : Math.max(0, floors.findIndex((f) => !!f.mosaic.owner))
    const across = last && widths.includes(last.across) ? last.across : widths[0]!
    last = { u: at.u, v: at.v, facing: at.facing, level: floors[picture]!.mosaic.level, at: now, picture, across, ...(floors[picture]!.mosaic.open ? { open: true } : {}) }
    lostTries = 0
    round = []
    return true
  }
  const minimap = (pos: Position | undefined, cut: (x: number, y: number, size: number) => Box | null, now: number): Inside | null => {
    const mini = readsMinimap(pos)
    // Inside a dungeon, a raid or a battleground with no minimap to read: said, so that a missing arrow has its reason.
    const told = pos?.inst?.mini
    if (!mini && pos?.inst && READ_INSIDE.includes(pos.inst.kind ?? '')) {
      const none: InsideReport = { dungeon: pos.inst.id, pictures: floors.length, why: !told ? 'no minimap told' : told.turns ? 'minimap turns' : 'zoom not known', zoom: told?.zoom, size: told?.size }
      // The same report while it says the same: a new one is a new look (link.ts), and this one is made at every read of the strip.
      if (!report || (['dungeon', 'pictures', 'why', 'zoom', 'size'] as const).some((k) => report![k] !== none[k])) report = none
    } else if (!mini) report = null
    if (!mini || !pos?.inst) {
      // Outside: nothing is read, and the place known in the last dungeon is let go (its pictures stay, for going back in).
      dungeon = 0
      floors = []
      last = null
      round = []
      return null
    }
    const fresh = (): Inside | null => (last && now - last.at <= KEPT ? { u: last.u, v: last.v, facing: last.facing, level: last.level, ...(last.open ? { open: true } : {}) } : null)
    if (now - lookedAt < EVERY) return fresh()
    lookedAt = now
    // A look through a large map takes a while: what it finds is of when it ends, or it would be too old for the next look.
    const began = performance.now(), ended = (): number => now + performance.now() - began
    if (pos.inst.id !== dungeon) {
      const id = pos.inst.id, folder = tilesFolder()
      dungeon = id
      last = null
      round = []
      foundAt = 0
      enteredAt = now
      floors = []
      views = ROOM_VIEWS[id]
      if (folder && mosaics) {
        try {
          floors = mosaics(folder, id).map(levelsOf)
        } catch {
          // no pictures: the window says so
        }
      } else if (folder && made?.folder === folder && made.id === id) floors = made.floors ?? []
      else if (folder) {
        const making: NonNullable<typeof made> = { folder, id }
        made = making
        void levelsMadeApart(folder, id).catch((): Levels[] => []).then((ready) => {
          making.floors = ready
          if (dungeon === id && made === making) floors = ready
        })
      }
    }
    // The pictures still being made: nothing to look for, nor to say yet.
    if (!floors.length && made?.id === dungeon && !made.floors) return (report = null), null
    const widths = widthsOf(mini)
    const far = farOf(pos, now)
    const said = { dungeon, ...(pos?.inst?.kind === 'raid' ? { raid: true } : {}), pictures: floors.length, zoom: mini.zoom, size: mini.size, widths, lostFor: now - (foundAt || enteredAt), ...(mini.hid === true ? { hid: true } : {}), ...(far ? { far: { x: far.x, y: far.y, z: far.z, r: far.r, a: far.a, ...(far.m ? { m: true } : far.n ? { n: true } : {}) } } : {}) }
    // The picture and the width last looked at, for a report that tells no place.
    let tried: { picture: number; across: number } | undefined
    const notSure = (more: Partial<InsideReport> = {}): Inside | null => ((report = { ...said, why: 'not sure', ...tried, ...more }), fresh())
    // A place the app has no rooms of: the same report while the character stays in it, for the same reason as above.
    if (!floors.length) return (report?.why === 'no rooms' && report.dungeon === dungeon ? report : (report = { ...said, why: 'no rooms' })), null
    // The rooms drawn alone come with the picture with every room.
    const every = floors.findIndex((f) => f.mosaic.alone?.length), alone = floors[every]?.mosaic.alone ?? []
    // The pictures looked through with no place known: one a level, the open ground, and the rooms drawn alone as one more.
    const pictures = floors.length + (alone.length ? 1 : 0)
    const known = last && now - last.at <= KEPT ? last : null
    // A small dungeon is looked through in some tens of milliseconds, and then twice a second; a large one every two seconds as before.
    if (!known && now - searchedAt < Math.max(EVERY, Math.min(LOST_FOR, took * BUSY))) return null
    // Down, not to the nearest: a minimap of an odd width against the corner of the screen reaches half a pixel past it, and a square a pixel out is not read.
    const half = Math.floor(mini.size / 2), box = cut(Math.round(mini.x) - half, Math.round(mini.y) - half, half * 2)
    if (!box) return (report = { ...said, why: 'screen not read' }), fresh()
    // A loading screen, or the interface hidden: nothing to look for, and no sample of it.
    if (noMinimap(box)) return (report = { ...said, why: 'screen not read' }), fresh()
    seen = box
    // With no place known: the whole dungeon on one picture at one width, the next of them at the next try.
    // The picture with every room first, then down the levels, then the open ground; all of them at the width the
    // addon tells before any at the ones from the tables.
    let around: { u: number; v: number } | null = known, close = false
    if (!around && last) {
      const reach = Math.min(LOST_FAR, LOST_NEAR + (RUN * (now - last.at)) / 1000), across = widths.includes(last.across) ? last.across : widths[0]!
      tried = { picture: last.picture, across }
      let there = locate(floors[last.picture]!, box, mini.zoom, last, across, reach)
      // Out of a building or into one, the place is on another picture, at the other width: all of them around the same place, before the
      // whole dungeon (in the streets of Dalaran a look through the open ground takes most of a second, and comes last). Only near it, as a
      // door is: farther, other pictures have more places like it (Dalaran, 210 yards off), and each takes longer.
      if (!(there && there.score >= ALONE)) {
        const was = last
        floors.forEach((f, i) => {
          for (const width of widths) {
            if (i === was.picture && width === across) continue
            const other = locate(f, box, mini.zoom, was, width, LOST_NEAR)
            if (other && other.score > (there?.score ?? -1)) there = other
          }
        })
      }
      if (there && there.score >= ALONE) (around = there), (close = true)
      else {
        // In a room the game draws alone the picture of the level is unlike the minimap: its own, around the same place (the stairs of a
        // tower in Shadowfang Keep). Not through the whole dungeon, where a room of another wing may be just as like it.
        const room = locateAlone(alone, box, mini.zoom, across, last, reach)
        if (room && room.score >= ALONE && room.score > (there?.score ?? 0)) (around = room), (close = true)
      }
    }
    if (!around) {
      const turn = lostTries++ % (pictures * widths.length)
      const rooms = [...floors.keys()].filter((i) => !floors[i]!.mosaic.open).reverse(), open = [...floors.keys()].filter((i) => floors[i]!.mosaic.open)
      const order = floors[0]!.mosaic.open ? [...open, ...rooms] : [...rooms, ...open]
      // The picture and the width the character was last found on before any other: it is most likely still there.
      const was = last, first = was ? [was.picture, ...order.filter((i) => i !== was.picture)] : order
      if (alone.length) first.push(floors.length)
      const wide = was && widths.includes(was.across) ? [was.across, ...widths.filter((w) => w !== was.across)] : widths
      const picture = first[turn % pictures]!, across = wide[Math.floor(turn / pictures)]!, started = performance.now()
      tried = { picture, across }
      const whole = picture < floors.length ? locate(floors[picture]!, box, mini.zoom, undefined, across) : locateAlone(alone, box, mini.zoom, across)
      took = performance.now() - started
      round = round.filter((r) => !(r.picture === picture && r.across === across))
      // Looked through with nothing found counts as looked through: it puts the minimap nowhere.
      round.push({ picture, across, u: whole?.u ?? 0, v: whole?.v ?? 0, score: whole?.score ?? 0, at: now })
      // A like room elsewhere is a rival too, as another picture would be.
      const other = (whole as { elsewhere?: Found } | null)?.elsewhere
      if (other) round.push({ picture, across, u: other.u, v: other.v, score: other.score, at: now })
      around = whole
    }
    if (!known) searchedAt = ended()
    if (!around) return notSure()
    // Every picture at every width, around that place.
    let found: Found | null = null, picture = -1, across = 0
    const scores: (number | null)[] = floors.map(() => null)
    let before: Found | null = null
    // While the picture and the width of a moment ago still fit, only what may change by a step is tried: the
    // other levels at that width. Each try is a few milliseconds the reading of the strip waits for.
    const still = known ? locate(floors[known.picture]!, box, mini.zoom, around, known.across) : null
    const steady = known && still && still.score >= SURE ? known : null
    floors.forEach((levels, i) => {
      if (steady && i !== steady.picture && (levels.mosaic.open || floors[steady.picture]!.mosaic.open)) return
      for (const width of steady ? [steady.across] : widths) {
        const here = i === steady?.picture ? still : locate(levels, box, mini.zoom, around!, width)
        if (!here) continue
        if (scores[i] === null || here.score > scores[i]!) scores[i] = Math.round(here.score * 1000) / 1000
        if (i === known?.picture && width === known.across) before = here
        // Alike on several: the last of them, which among the levels is the one with every room on show.
        if (!found || here.score >= found.score) (found = here), (picture = i), (across = width), (tried = { picture: i, across: width })
      }
    })
    // A room drawn alone around that place: its own picture, where the minimap is clearly more like it than like the
    // levels. The level told is the one of the level most like the minimap there.
    let byRoom = false
    if (!steady) {
      for (const width of alone.length ? widths : []) {
        const here = locateAlone(alone, box, mini.zoom, width, around)
        if (here && (!found || here.score > (found as Found).score + CLEARLY)) (found = here), (across = width), (byRoom = true)
      }
    }
    if (byRoom) {
      picture = every
      scores.forEach((s, i) => {
        if (!floors[i]!.mosaic.open && s !== null && s >= (scores[picture] ?? 0)) picture = i
      })
    }
    // The picture and the width of a moment ago stay unless another is clearly more like the minimap.
    if (known && before && found && (before as Found).score >= (found as Found).score - CLEARLY) (found = before), (picture = known.picture), (across = known.across)
    if (!found || (found as Found).score < (known ? FOLLOW : ALONE)) return notSure({ scores })
    const place = found as Found
    if (!known && !close && place.score < AT_ONCE) {
      // Not like enough to be taken from one picture: every picture at every width must have been looked through, and
      // none may put the minimap elsewhere nearly as well. An earlier look is of where the character was then.
      // ponytail: a round of looks takes seconds, and the further back a look the less it can say against a place
      // (RUN); looking through every picture on one minimap, on a thread of its own, would do without.
      const looked = round.filter((r) => r.picture < pictures && widths.includes(r.across))
      const rival = looked.some((r) => r.score > place.score - AHEAD && Math.hypot(r.u - place.u, r.v - place.v) > ELSEWHERE + (RUN * (now - r.at)) / 1000)
      if (looked.length < pictures * widths.length || rival) return notSure({ scores, picture, across })
    }
    // Found anew: the rooms the game surely draws from there must be on the minimap, or the place is of elsewhere.
    // Not for a room drawn alone: its own picture already has only what the game draws from it.
    if (!known && !byRoom && viewHolds(floors[picture]!.mosaic, box, across, place, views) === false) return notSure({ scores, picture, across, unlike: true })
    // Running, the way the place moved is the surest facing; standing, the arrow of the minimap
    // says it (the dots of a party over the arrow can hide its point: then the last facing stays).
    const du = known ? place.u - known.u : 0, dv = known ? place.v - known.v : 0
    const facing = Math.hypot(du, dv) >= RUNNING ? ((Math.atan2(du, -dv) * 180) / Math.PI + 360) % 360 : (facingOf(box) ?? last?.facing)
    // In the open no level is told: the map keeps the one it shows.
    const level = floors[picture]!.mosaic.level
    last = { u: place.u, v: place.v, facing, at: ended(), level, picture, across, ...(floors[picture]!.mosaic.open ? { open: true } : {}) }
    lostTries = 0
    round = []
    foundAt = now
    report = { ...said, scores, picture, across, level, place: { u: place.u, v: place.v, score: place.score }, lostFor: 0 }
    return fresh()
  }
  return {
    report: () => report && { report, seen },
    look(pos, cut, now) {
      const there = fromFar(pos, now), read = minimap(pos, cut, now)
      const sure = read && last && report?.place && report.place.score >= AT_ONCE && now - last.at <= EVERY * 2
      if (there && !(sure && Math.hypot(there.u - read.u, there.v - read.v) > APART)) {
        // The facing is the minimap's; with no place on it, the way the place moved, once it has moved a few yards.
        if (!turnedAt || Math.hypot(there.u - turnedAt.u, there.v - turnedAt.v) >= RUNNING) {
          const du = turnedAt ? there.u - turnedAt.u : 0, dv = turnedAt ? there.v - turnedAt.v : 0
          turnedAt = { u: there.u, v: there.v, facing: turnedAt ? ((Math.atan2(du, -dv) * 180) / Math.PI + 360) % 360 : byFar?.facing }
        }
        const level = read?.level ?? byFar?.level
        byFar = { u: there.u, v: there.v, z: there.z, facing: read?.facing ?? turnedAt.facing, ...(level !== undefined ? { level } : {}), ...(read?.open ? { open: true } : {}) }
        return byFar
      }
      turnedAt = null
      if (!byFar) return read
      // It stopped coming, or is no longer fresh: the minimap's place from now on, looked for from where the arrow was.
      const was = byFar
      byFar = null
      if (read && sure) return read // it has a place of its own, the surer of the two
      return followFrom(was, pos, now) ? { u: was.u, v: was.v, facing: was.facing, level: was.level, ...(was.open ? { open: true } : {}) } : read
    },
  }
}
