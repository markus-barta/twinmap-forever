// The insides of buildings as the window draws them: the list the converter leaves in
// interiors.json (main/interiors.ts) and what is worked out from it. No file is read here.
//
// Places are in the map's own yards: u east and v south from the top left of the square of
// 64 x 64 blocks, the same for a continent and for a dungeon.
import { dxtColours } from './blp'
import { ENCOUNTER_NAMES } from './encounter-names'
import type { Instance } from './game'
import { BLOCK_YARDS, BLOCKS } from './world'

/** A room's picture has this many pixels a yard: its own detail is at zoom 8 of the map. */
export const ROOM_PIXELS_PER_YARD = 2
/** Yards from a corner of the square to its middle, where the game counts from. */
export const MIDDLE_YARDS = (BLOCKS / 2) * BLOCK_YARDS
const MIDDLE = MIDDLE_YARDS

/** A picture of a room, laid on the map. */
export interface Piece {
  /** The picture: rooms/<file>.dxt. */
  file: number
  /** Its middle, in yards from the top left of the map's square (u east, v south). */
  u: number
  v: number
  /** Its size in yards; the picture has twice as many pixels, but where `px` is told. */
  width: number
  height: number
  /** The pixels of the picture, across and down, stretched over the piece. Only in `InteriorMap.minimap`. */
  px?: [number, number]
  /** Its turn in radians, anticlockwise. */
  angle: number
  /** How high the room's floor and ceiling are, in yards: lower rooms are drawn first. */
  bottom: number
  top: number
  /** Which of the buildings standing in the map it is a room of, counted from 0. */
  building: number
  /** Which room of that building it is a picture of, as the game's table of room pictures numbers it. */
  room: number
  /** How many rooms lie under it, one over the other: 0 for a room with nothing below. Only in dungeons and raids. */
  level: number
}

export interface InteriorMap {
  id: number
  name: string
  kind: 'world' | 'dungeon' | 'raid'
  /** The folder of the tiles of its ground, or null for a map that is all rooms. */
  ground: string | null
  /** The names of its bosses, in the game's order. */
  bosses: string[]
  pieces: Piece[]
  /** The pieces as the game lays them on the minimap, where that is not as the rooms are: Stratholme (RENUMBERED in main/interiors.ts). */
  minimap?: Piece[]
}

export interface Interiors {
  format: number
  maps: InteriorMap[]
  /** Pieces the table lists that could not be laid: no such room, outside the room, no picture. */
  dropped: number
}

/** A boss's name as two sources may write it: the letters only, small. */
export const nameOfBoss = (name: string): string => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

// The game tells a kill with the name of the fight, and a skull carries the name of the creature, the one
// over its head. Where the two differ: the fight, then the creatures it is the kill of. From the game's table
// of encounters against the names of the pins (design/interiors/names-fdj.ts).
const FIGHTS: Record<string, string[]> = {
  Infurnus: ['Magmatus'], // The Hall of Thanes
  Kirtonos: ['Kirtonos the Herald'], // Scholomance
  'Ras Frostwhisperer': ['Ras Frostwhisper'],
  Sneed: ["Sneed's Shredder"], // The Deadmines: one fight, the shredder first and Sneed out of it
  'The Butcher': ['The Baron'], // Ruins of Lordaeron
  Geilhast: ['Gelihast'], // Blackfathom Deeps: the game spells the fight so
  'The Lost Dwarves': ['Baelog', 'Eric "The Swift"', 'Olaf'], // Uldaman
  'The Seven': ["Doom'rel"], // Blackrock Depths
  "Jammal'an and Ogom": ["Jammal'an the Prophet", 'Ogom the Wretched'], // The Temple of Atal'Hakkar
  'Morphaz and Hazzas': ['Morphaz', 'Hazzas'],
  Yeti: ['Chillhowl'], // The Barrow Deeps
  'Furbolg Shaman': ['Elder Tangleclaw'],
}
// The bosses on the pins that are not there in every run, as AnoUI's dungeon maps mark them (rare: true);
// all but Lordaeron Captain, a boss of Forever, are rare spawns in the classic game as well.
export const RARE_BOSSES = new Set(['Miner Johnson', 'Ragglesnout', 'Pyromancer Loregrain', 'Skul', 'Stonespine', 'Hearthsinger Forresten', 'Lordaeron Captain'].map(nameOfBoss))

const KILL_OF = new Map(Object.entries(FIGHTS).map(([fight, creatures]) => [nameOfBoss(fight), creatures.map(nameOfBoss)]))

/**
 * The bosses killed in the instance of this map, from the "kills" section as it came off the strip:
 * their names in small letters, as nameOfBoss gives them, and with a fight the creatures it is the
 * kill of. The names come in the game's language, the numbers of the fights in every language the
 * same: a number gives the English name of the pins. None from anything else, or of another map.
 */
export function killedIn(section: unknown, map: number | undefined): Set<string> {
  const told = (typeof section === 'object' && section ? section : {}) as { map?: unknown; list?: unknown; ids?: unknown }
  if (map === undefined || told.map !== map || !Array.isArray(told.list)) return new Set()
  const byNumber = (Array.isArray(told.ids) ? told.ids : []).map((id) => (typeof id === 'number' ? ENCOUNTER_NAMES[id] : undefined))
  const names = [...told.list, ...byNumber].filter((name): name is string => typeof name === 'string').map(nameOfBoss)
  return new Set(names.flatMap((name) => [name, ...(KILL_OF.get(name) ?? [])]))
}

export interface Yards { u: number; v: number }
/** u1, v1, u2, v2. */
export type Box = [number, number, number, number]

/** Where the character is inside an instance, or undefined when the game does not tell. The game counts x to the north and y to the west from the middle of the square. */
export function yardsInside(inst: Instance): Yards | undefined {
  return inst.x === undefined || inst.y === undefined ? undefined : { u: MIDDLE - inst.y, v: MIDDLE - inst.x }
}

/** The other way: a place in the yards of the pieces as the game would tell it, x to the north and y to the west. */
export const worldOfYards = (at: Yards): { x: number; y: number } => ({ x: MIDDLE - at.v, y: MIDDLE - at.u })

// How far a piece reaches from its middle, however it is turned.
const reach = (p: Piece): number => Math.hypot(p.width, p.height) / 2

/** The pieces that may show inside a box of the map, lowest first as the list has them. upTo: leave out the rooms more than this many levels up. */
export function piecesIn(pieces: Piece[], [u1, v1, u2, v2]: Box, upTo = Infinity): Piece[] {
  return pieces.filter((p) => p.level <= upTo && p.u + reach(p) > u1 && p.u - reach(p) < u2 && p.v + reach(p) > v1 && p.v - reach(p) < v2)
}

/** From a place of the map to a place of a piece's picture, in yards from its top left; null outside the picture. */
export function inPiece(p: Piece, u: number, v: number): [number, number] | null {
  const cos = Math.cos(p.angle), sin = Math.sin(p.angle), du = u - p.u, dv = v - p.v
  const x = du * cos - dv * sin + p.width / 2, y = du * sin + dv * cos + p.height / 2
  return x < 0 || y < 0 || x >= p.width || y >= p.height ? null : [x, y]
}

/** The buildings with a room's picture over a place: where the character is when under a roof. */
export function buildingsAt(pieces: Piece[], u: number, v: number): Set<number> {
  const found = new Set<number>()
  for (const p of pieces) if (!found.has(p.building) && inPiece(p, u, v)) found.add(p.building)
  return found
}

/**
 * The buildings that lie under the ground: caves, mines, tunnels. One counts when the rooms whose
 * ceiling is under the terrain over their middle make at least half of its floor. A house stands on
 * the ground and has none; a mine dug into a hill has nearly all, less the rooms at its mouth, where
 * the terrain falls away. groundAt: the height of the terrain over a place, null where there is none.
 */
export function buriedBuildings(pieces: Piece[], groundAt: (u: number, v: number) => number | null): number[] {
  const floors = new Map<number, { all: number; under: number }>()
  for (const p of pieces) {
    const ground = groundAt(p.u, p.v)
    if (ground === null) continue
    const floor = floors.get(p.building) ?? { all: 0, under: 0 }
    floor.all += p.width * p.height
    if (p.top < ground - 1) floor.under += p.width * p.height
    floors.set(p.building, floor)
  }
  return [...floors].filter(([, f]) => f.under >= f.all / 2).map(([building]) => building).sort((a, b) => a - b)
}

/**
 * A room inside the ground, for the 3D view: its place in the list of the continent's pieces, the height of its floor,
 * the yards of ground over it, and for a dungeon 1 in a building dug in rock (inRock), whose ground is cut round it, 0 else.
 */
export type UnderRoom = [index: number, floor: number, roof: number, rock?: 0 | 1]

// The places of a piece asked about: a grid over it, a point every few yards.
function* over(p: Piece, step: number): Generator<[number, number]> {
  const cos = Math.cos(p.angle), sin = Math.sin(p.angle)
  for (let i = -p.width / 2 + step / 2; i < p.width / 2; i += step) for (let j = -p.height / 2 + step / 2; j < p.height / 2; j += step) yield [p.u + i * cos + j * sin, p.v - i * sin + j * cos]
}

/**
 * The floors of the rooms of one building. A piece comes with the bottom of its box, which is the
 * bottom of the pit where it has one (the chasm of Ironforge: up to 136 yards under where one
 * walks). The walking grid knows where one stands: the floor is the height most stood at. The
 * pieces with one same box are the pictures of one hall, cut in squares: one floor for them all,
 * or a wall would run through the hall where two of them come out apart. A hall the grid tells
 * nothing of is as far over the bottom of its box as the halls of its building are, the middle one
 * of them; at its bottom in a building the grid knows nothing of (a dungeon behind its door).
 * heightsAt: every height one stands at on a place.
 */
export function floorsOf(rooms: Piece[], heightsAt: (u: number, v: number) => number[]): number[] {
  const halls = new Map<string, number[]>() // by box: the heights stood at in its pieces
  const hallOf = (p: Piece): string => `${p.bottom} ${p.top}`
  for (const p of rooms) {
    const stood = halls.get(hallOf(p)) ?? halls.set(hallOf(p), []).get(hallOf(p))!
    for (const [u, v] of over(p, 4)) for (const z of heightsAt(u, v)) if (z > p.bottom - 3 && z < p.top + 3) stood.push(z)
  }
  const middle = (list: number[]): number => list.sort((a, b) => a - b)[list.length >> 1]!
  const told = rooms.map((p) => (halls.get(hallOf(p))!.length ? middle(halls.get(hallOf(p))!) : null)),
    lifts = told.flatMap((f, i) => (f === null ? [] : [f - rooms[i]!.bottom])),
    lift = lifts.length ? middle(lifts) : 0
  return told.map((f, i) => f ?? rooms[i]!.bottom + lift)
}

/**
 * The yards of ground over a room's floor, at most; null for a room that is not inside the ground:
 * the ground is over its floor on less than a quarter of it (the mouth of a cave, a city in a
 * canyon: those are on the ground's own picture already).
 */
export function roofOf(p: Piece, floor: number, groundAt: (u: number, v: number) => number | null): number | null {
  let all = 0, under = 0, roof = 0
  for (const [u, v] of over(p, Math.max(2, Math.min(p.width, p.height) / 10))) {
    const ground = groundAt(u, v)
    all++
    if (ground === null) continue
    roof = Math.max(roof, ground - floor)
    if (ground > floor + 3) under++
  }
  return under >= all / 4 ? roof : null
}

/**
 * Whether a level sheet of a dungeon is a lid over its rooms and not a place (M23-F28): a room of the 2D map lies
 * wholly under it. The game leaves such sheets over a dungeon that is all rooms, to hide the sky from inside: seen
 * from above they hide the dungeon. box: the square of the map the sheet takes; level: its height, in yards.
 */
export function lidOver(pieces: Piece[], [u1, v1, u2, v2]: Box, level: number): boolean {
  for (const p of piecesIn(pieces, [u1, v1, u2, v2])) {
    if (p.top > level) continue
    for (const [u, v] of over(p, 4)) if (u >= u1 && u < u2 && v >= v1 && v < v2) return true
  }
  return false
}

/** Yards the ground over a building's rooms is, in the middle, over their ceilings, from which the building is dug in rock. */
const ROCK_DEEP = 50
/** The share of the area of a dungeon's rooms that lies inside the ground (roofOf), at least, for it to be dug in rock. */
export const ROCK_UNDER = 0.8
/**
 * Dungeons inRock takes that are not dug in rock, by the game's number of the map (M23-F32). Demon Fall Canyon (2784):
 * its caves lie under the canyon floor and the wood with its road, which the cut would take away, and from above they
 * already show through the ground opened over them. Nothing measured tells it from Karazhan Crypts, which is cut: its
 * rooms are as far under the ground (94 and 93% of their area), its bosses have no pins, the ground over the rooms has
 * as many objects and as little rise, holes into the caves, few rooms in the open. Only the ground over its caves is
 * not the continent's (Kalimdor's lies 147 yards lower there, Deadwind Pass over the crypts is the same), which tells
 * a ground laid for the dungeon but not whether one walks it. Measures in design/dungeons3d (rock.ts, same.ts).
 */
export const NOT_IN_ROCK: ReadonlySet<number> = new Set([2784])

/**
 * Dungeons walked on the ground over a city the game buried under them in the same building: the pieces whose floor lies
 * under this height are that city, not the dungeon, and are neither drawn nor opened. Ruins of Lordaeron: its bosses
 * stand on the ruins at about 61 yards (pin-heights.ts), the rooms of the ruins have their floors from 52 up, those of
 * Undercity from -85 to 23 (the game's minimap shows them there, and finds the character by them: minimap.ts keeps them).
 */
const CELLARS: ReadonlyMap<number, number> = new Map([[2999, 40]])

/** The height under which a dungeon's map has a buried city and no floor of its own (CELLARS); -Infinity for most. */
export const cellarOf = (map: number): number => CELLARS.get(map) ?? -Infinity

/** Whether a piece of a dungeon's map is of the dungeon, and not of a city buried under where it is walked (CELLARS). */
export const ofDungeon = (map: number, p: Piece): boolean => p.bottom >= cellarOf(map)

/**
 * Raids walked in the open air over caves of the same map, by the game's number of the map: the rooms (building.room)
 * that lie under the ground one walks. The last of their levels is the open air: the ground at full light, without those
 * rooms, which would cover it; the levels before it show them. Hyjal Summit: the great cave and its way in (26.3, 26.4),
 * the shell round it, white from above (26.2), and the inside of the tree (73). The round hall of The Haunted (26.0,
 * 26.1) is on both: that boss is fought in it, and most of it has no ground over it.
 */
const CAVES_UNDER: ReadonlyMap<number, ReadonlySet<string>> = new Map([[2981, new Set(['26.2', '26.3', '26.4', '73.0', '73.2'])]])

/** Whether a dungeon's map with its levels shown up to upTo, of so many, shows the open air over its caves (CAVES_UNDER). */
export const openAir = (map: number, upTo: number, levels: number): boolean => CAVES_UNDER.has(map) && upTo === levels

/** Whether the 2D map draws the way through a level, with its levels shown up to upTo, of so many: with the rooms of that level, so over the caves of the open air (CAVES_UNDER) not theirs. */
export const wayShown = (map: number, level: number, upTo: number, levels: number): boolean => level <= upTo && (level === upTo || !openAir(map, upTo, levels))

/** The rooms the 2D map draws of a dungeon with its levels shown up to upTo, of so many: none of a buried city, none of the caves under the open air. */
export function roomsShown(map: number, pieces: Piece[], upTo: number, levels: number): Piece[] {
  const under = openAir(map, upTo, levels) ? CAVES_UNDER.get(map) : undefined
  return pieces.filter((p) => p.level <= upTo && ofDungeon(map, p) && !under?.has(`${p.building}.${p.room}`))
}

/**
 * The level to show for a character inside, from what the minimap told: its own; undefined where none is told, and the map
 * keeps the one it shows. Over caves (CAVES_UNDER) the open ground is the last level, and rooms are never on it: the
 * picture of every room is as like the minimap in a cave as the one of the caves alone.
 */
export function levelShown(inst: { id: number; level?: number; open?: boolean } | undefined, levels: number): number | undefined {
  if (!inst || !CAVES_UNDER.has(inst.id)) return inst?.level
  return inst.open ? levels : inst.level === undefined ? undefined : Math.min(inst.level, Math.max(0, levels - 1))
}

/** Yards a boss stands under the ground over it, at least, to be in the rock and not on the ground. */
const UNDER_GROUND = 20
/** The ground round a room in rock is cut this many yards over its floor, as a dungeon's buildings are round the character (buildings3d.ts, DUNGEON_CUT). */
export const ROCK_CUT = 12
/** And it rises from there a yard a yard away from the room: the cut is a funnel round the rooms. */
export const ROCK_SLOPE = 1

/**
 * The buildings of a dungeon dug in rock (M23-F30; measured in design/dungeons3d/rock.ts): the ground over their rooms
 * lies, in the middle of a point every 4 yards of their pieces, ROCK_DEEP yards or more over their ceilings. None in a
 * dungeon with less than ROCK_UNDER of its rooms inside the ground: one with rooms in the open is a place one walks,
 * and its caves under that ground stay covered (Zul'Gurub's temples, the city of Scarlet Enclave, the ruins of
 * Ahn'Qiraj: 32 to 56%, against 93 to 100% in Deadmines, Blackwing Lair and Karazhan Crypts). None either in a
 * dungeon whose bosses stand on the ground more than under it: there the ground is the place one walks, and a
 * building as deep under it is a cellar (Zul'Farrak, Ruins of Lordaeron over Undercity). The depth alone does not tell
 * (Undercity lies 127 yards under the ruins), nor the objects on the ground (the dead trees over the crypts of
 * Karazhan, the bare sand of Zul'Farrak). bosses: u, v and the height where it is known (pin-heights.ts); one with none
 * is under the ground where a room with its ceiling under it is.
 */
export function inRock(pieces: Piece[], groundAt: (u: number, v: number) => number | null, bosses: [u: number, v: number, z?: number][]): Set<number> {
  let on = 0, under = 0
  for (const [u, v, z] of bosses) {
    const ground = groundAt(u, v)
    if (ground === null) continue
    const deep = z === undefined ? pieces.some((p) => p.top < ground - UNDER_GROUND && inPiece(p, u, v)) : ground - z > UNDER_GROUND
    if (deep) under++
    else on++
  }
  if (on > under) return new Set()
  const area = (list: Piece[]): number => list.reduce((n, p) => n + p.width * p.height, 0)
  if (area(pieces.filter((p) => roofOf(p, p.bottom, groundAt) !== null)) < ROCK_UNDER * area(pieces)) return new Set()
  const depths = new Map<number, number[]>()
  for (const p of pieces)
    for (const [u, v] of over(p, 4)) {
      const ground = groundAt(u, v)
      if (ground !== null) (depths.get(p.building) ?? depths.set(p.building, []).get(p.building)!).push(ground - p.top)
    }
  return new Set([...depths].filter(([, d]) => d.sort((a, b) => a - b)[d.length >> 1]! >= ROCK_DEEP).map(([building]) => building))
}

/**
 * Where the ground round the rooms in rock is cut: ROCK_CUT over the floor of each, rising ROCK_SLOPE a yard away from
 * its piece; Infinity where no room is near enough to cut anything. rooms: the pieces in rock with their floors.
 */
export function rockCut(rooms: { piece: Piece; floor: number }[], u: number, v: number): number {
  let cut = Infinity
  for (const { piece: p, floor } of rooms) {
    const cos = Math.cos(p.angle), sin = Math.sin(p.angle), du = u - p.u, dv = v - p.v
    const away = Math.hypot(Math.max(0, Math.abs(du * cos - dv * sin) - p.width / 2), Math.max(0, Math.abs(du * sin + dv * cos) - p.height / 2))
    cut = Math.min(cut, floor + ROCK_CUT + away * ROCK_SLOPE)
  }
  return cut
}

/** What holds every piece, or null for none. */
export function boxOf(pieces: Piece[]): Box | null {
  if (!pieces.length) return null
  const box: Box = [Infinity, Infinity, -Infinity, -Infinity]
  for (const p of pieces) {
    box[0] = Math.min(box[0], p.u - reach(p))
    box[1] = Math.min(box[1], p.v - reach(p))
    box[2] = Math.max(box[2], p.u + reach(p))
    box[3] = Math.max(box[3], p.v + reach(p))
  }
  return box
}

/** Yards at least between two groups of rooms of a map for them to be framed one at a time: Caverns of Time, Nightmare Grove and Scarlet Monastery lie kilometres apart. */
const PART_GAP = 1000

/**
 * The parts of a map that lie apart: the box of each group of its rooms PART_GAP or more from all the others, the one
 * with the most rooms first. One box for a dungeon in one piece, none for a map with no rooms.
 */
export function partsOf(pieces: Piece[]): Box[] {
  // ponytail: every pair, n² for the 519 pieces of the largest map; a grid of cells if a map ever has thousands
  const boxes = pieces.map((p): Box => [p.u - reach(p), p.v - reach(p), p.u + reach(p), p.v + reach(p)])
  const group = pieces.map((_, i) => i)
  const top = (i: number): number => (group[i] === i ? i : (group[i] = top(group[i]!)))
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]!, b = boxes[j]!
      if (a[0] - PART_GAP < b[2] && b[0] - PART_GAP < a[2] && a[1] - PART_GAP < b[3] && b[1] - PART_GAP < a[3]) group[top(i)] = top(j)
    }
  const parts = new Map<number, Piece[]>()
  pieces.forEach((p, i) => parts.set(top(i), [...(parts.get(top(i)) ?? []), p]))
  return [...parts.values()].sort((a, b) => b.length - a.length).map((part) => boxOf(part)!)
}

/** Which of the boxes a place is in, or the nearest by its middle. */
export function partAt(boxes: Box[], { u, v }: Yards): number {
  const far = ([u1, v1, u2, v2]: Box): number => (u >= u1 && u <= u2 && v >= v1 && v <= v2 ? -1 : Math.hypot(u - (u1 + u2) / 2, v - (v1 + v2) / 2))
  return boxes.reduce((best, box, i) => (far(box) < far(boxes[best]!) ? i : best), 0)
}

/**
 * The pixels of a room's picture from its DXT1 blocks: red, green, blue and whether it is solid.
 * In a block whose first color is not the greater, the fourth choice is see-through: that is how
 * the game cuts the shape of a room out of its square picture. Blocks the picture is too short
 * for, and pixels past its edges, stay see-through.
 */
export function roomPixels(dxt: Uint8Array, width: number, height: number): Uint8ClampedArray<ArrayBuffer> {
  const rgba = new Uint8ClampedArray(width * height * 4)
  dxtColours(dxt, width, height, 0, rgba, 4, true, true)
  return rgba
}

/**
 * Whether a room's picture is solid at a place of the map, from its DXT1 blocks as roomPixels reads them: the room is
 * there, not the see-through rest of its square picture. False outside the picture.
 */
export function solidAt(p: Piece, dxt: Uint8Array, u: number, v: number): boolean {
  const at = inPiece(p, u, v)
  if (!at) return false
  // the picture's pixels from its bytes, half a byte each, as the 2D map reads it
  const width = Math.round(Math.sqrt((dxt.length * 2 * p.width) / p.height)), scale = width / p.width
  const x = Math.floor(at[0] * scale), y = Math.floor(at[1] * scale), block = ((y >> 2) * (width >> 2) + (x >> 2)) * 8
  if (block + 8 > dxt.length) return false
  const view = new DataView(dxt.buffer, dxt.byteOffset + block, 8)
  return view.getUint16(0, true) > view.getUint16(2, true) || ((view.getUint32(4, true) >>> (((y & 3) * 4 + (x & 3)) * 2)) & 3) !== 3
}
