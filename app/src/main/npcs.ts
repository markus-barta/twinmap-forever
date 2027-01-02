// The NPCs of quests and services as they look in the game, for the 3D view (M36-F4; the prototype and its measures:
// design/ROADMAP.md, M36-F1): each made from the player's own game files the first time the view asks for it.
//
// What the game has: a look (a row of CreatureDisplayInfo) is a model and its pictures. For a creature that is all. A
// person is the model of its people with every hair, sleeve and boot in it as parts (geosets), of which its look says
// those to draw: what was chosen of the face and hair (Chr... tables) and what is worn (ItemDisplayInfo). Skin and
// clothes are painted on one picture, made for that look; hair, eyes, jewels and the cloak have their own. The helm, the
// shoulders and what is held are models of their own, hung on the bones; some brows and hair (the Skyborne's) are too, with
// bones of the same names. The face chosen also moves some bones of the head, which give each its brows, nose and jaw.
//
// What is kept: the NPC as one model in the same file as a tree (props.ts, PropHead), its feet at the origin, facing
// north, with its bones and where they are through its standing animation, FRAMES times a second (M36-F7): the graphics
// card puts the points where they go. Of the ways a model has to stand, the first: the game goes to another now and
// then (a yawn, a look round). Its flames and glows (particles) are left out.
//   buildings/npcs/<format>/<look>-<right>-<left>.bin    an NPC, deflated; .none where there is nothing to draw
//   buildings/tex/                                      its pictures, shared with the buildings (buildings.ts)
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { deflateSync } from 'node:zlib'
import { NPC_LOOKS } from '../shared/npc-looks'
import type { Row, Table } from '../shared/wdc5'
import { BUILDINGS_FOLDER, textureKeeper, type Texture } from './buildings'
import type { ClientFiles } from './client-files'
import { chunks, inBuilding, mul, packed, piecesOf, type M, type MadeMove, type MadePiece } from './props'
import { keep } from './tiles'

/** Another number when the models are made otherwise: those of the others are thrown away. */
const FORMAT = 4 // 1 was one still model, its points already where its bones put them; 2 had the brows, nose and jaw of nobody's face; 3 had characters that only stood
const folderOf = (base: string): string => join(base, BUILDINGS_FOLDER, 'npcs')
/** Where the models of today's format are: the NPCs, and the player's characters (characters.ts). */
export const peopleFolder = (base: string): string => join(folderOf(base), String(FORMAT))

/** Where the model of an NPC is kept, by its number; null for one whose look nobody knows. */
export function npcFile(base: string, npc: number): string | null {
  const known = NPC_LOOKS[npc]
  return known ? join(peopleFolder(base), `${known[0]}-${known[2]}-${known[3]}.bin`) : null
}

/** The number of the NPC whose model a path asks for, or null: "/buildings/npcs/240.bin". */
export const npcAsked = (path: string): number | null => {
  const m = /^\/buildings\/npcs\/(\d{1,7})\.bin$/.exec(path)
  return m ? Number(m[1]) : null
}

const SHIELD = 14 // where an item is worn, in Item

/** What the tables of the game say of looks. */
export type Looks = ReturnType<typeof lookTables>

/**
 * Reads the tables that tell looks: about half a second. The columns carry no names: found by reading the real ones
 * (build 1.60.1.71619, design/npc-models/). read: a table by its file.
 */
export function lookTables(read: (file: number) => Table | null) {
  const rows = (file: number): Row[] => read(file)?.rows ?? []
  const byId = (file: number): Map<number, Row> => new Map(rows(file).map((r) => [r.id, r]))
  // Of the long tables the numbers alone, by a key: their rows, half a million, would take 200 MB.
  const by = <T>(file: number, key: (r: Row) => number | undefined, take: (r: Row) => T): Map<number, T[]> => {
    const out = new Map<number, T[]>()
    for (const r of rows(file)) {
      const k = key(r) ?? 0, list = out.get(k)
      if (list) list.push(take(r))
      else out.set(k, [take(r)])
    }
    return out
  }
  const one = <T>(file: number, take: (r: Row) => T): Map<number, T> => new Map(rows(file).map((r) => [r.id, take(r)]))
  // which kind of picture of the model (as its file numbers them) each thing chosen is painted on, by the people's layout
  const layoutOf = new Map(rows(3384313).map((r) => [r.id, r.int(5)])) // ChrModel
  const layouts = new Map(rows(3490304).map((r) => [r.int(0) * 2 + r.int(2), layoutOf.get(r.int(1)) ?? 0])) // ChrRaceXChrModel, by people and sex
  const kinds = new Map(rows(3548976).map((r) => [(r.parent ?? 0) * 1000 + r.int(7), r.int(0)])) // ChrModelTextureLayer
  // what an item held looks like: its first look (ItemModifiedAppearance), and that one's row of ItemDisplayInfo (ItemAppearance)
  const appearance = one(982462, (r) => r.int(1)), held = new Map<number, number>(), order = new Map<number, number>(), shown = new Map<number, [item: number, look: number]>()
  for (const r of rows(982457)) {
    const item = r.int(1), at = r.int(2)
    shown.set(r.id, [item, appearance.get(r.int(3)) ?? 0])
    if (at >= (order.get(item) ?? Infinity)) continue
    order.set(item, at)
    held.set(item, appearance.get(r.int(3)) ?? 0)
  }
  return {
    look: byId(1108759), // CreatureDisplayInfo
    model: byId(1365368), // CreatureModelData
    person: byId(1264997), // CreatureDisplayInfoExtra
    worn: by(1340661, (r) => r.parent, (r): [place: number, item: number] => [r.int(1), r.int(0)]), // NPCModelItemSlotDisplayInfo, by person
    chosen: by(3692043, (r) => r.parent, (r) => r.int(1)), // CreatureDisplayInfoOption, by person: its choices
    elements: by(3512765, (r) => r.int(0), (r): [and: number, part: number, paint: number, hung: number, face: number] => [r.int(1), r.int(2), r.int(4), r.int(3), r.int(5)]), // ChrCustomizationElement, by choice
    hung: one(3460183, (r): [file: number, group: number, part: number] => [r.int(0), r.int(1), r.int(2)]), // ChrCustomizationSkinnedModel: parts of a person in a model of their own
    faces: one(3460181, (r): [bones: number, model: number] => [r.int(0), r.int(1)]), // ChrCustomizationBoneSet: how a face moves the bones of a model
    part: one(3456171, (r): [group: number, part: number] => [r.int(0), r.int(1)]), // ChrCustomizationGeoset
    painted: one(3459652, (r): [target: number, material: number] => [r.int(0), r.int(1)]), // ChrCustomizationMaterial
    pictures: by(982459, (r) => r.int(2), (r) => r.id), // TextureFileData, by material
    pictureFor: one(1278239, (r) => r.int(0)), // ComponentTextureFileData: for which sex
    itemLook: byId(1266429), // ItemDisplayInfo
    models: by(1337833, (r) => r.int(4), (r) => r.id), // ModelFileData, by resource
    modelFor: one(1349053, (r): [sex: number, people: number, side: number] => [r.int(0), r.int(2), r.int(3)]), // ComponentModelFileData
    like: one(1305311, (r): [men: number, women: number] => [r.int(41), r.int(43)]), // ChrRaces: whose things fit a people that has none of its own
    helm: by(2821752, (r) => r.parent, (r): [people: number, group: number] => [r.int(0), r.int(1)]), // HelmetGeosetData, by helm: the parts it hides
    held,
    shown, // an item as the wardrobe shows it (ItemModifiedAppearance): the item, and its row of ItemDisplayInfo
    shields: new Set(rows(841626).filter((r) => r.int(3) === SHIELD).map((r) => r.id)), // Item
    kindOf: (people: number, sex: number, target: number): number => kinds.get((layouts.get(people * 2 + sex) ?? 0) * 1000 + target) ?? 0,
  }
}

// Where the hooks of a model are, by the number the game gives them.
const HOOK = { forearm: 0, saddle: 0, right: 1, left: 2, rightShoulder: 5, leftShoulder: 6, head: 11 }
export const STANDING = 0
const RIDING = 91
const FIST = 15 // two animations: at rest, and the fingers closed on what is held
/** How many times a second it is kept where the bones are: between them the view goes straight from one to the next. */
const FRAMES = 15
const shift = (x: number, y: number, z: number): M => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z]

function chunksOf(b: Buffer, from = 0): Record<string, Buffer | undefined> {
  const out: Record<string, Buffer | undefined> = {}
  for (const c of chunks(b, from)) out[c.tag] = c.data
  return out
}

/** The bones a face moves, each about its own place (.bone, after its version: which bones, then a 4 x 4 matrix each, by rows), added to those another moves. */
export function faceBones(f: Buffer, to = new Map<number, M>()): Map<number, M> {
  const { BIDA: which, BOMT: how } = chunksOf(f, 4)
  for (let i = 0; which && how && i * 2 < which.length && i * 64 + 64 <= how.length; i++) {
    const bone = which.readUInt16LE(i * 2), m = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14].map((k) => how.readFloatLE(i * 64 + k * 4)), had = to.get(bone)
    to.set(bone, had ? mul(m, had) : m)
  }
  return to
}

// The bones of a model tell what they are by a number made from their name, the same in every model they are in.
const NAMED = 12
const namesOf = (bones: Buffer, at: number): number[] => Array.from({ length: bones.readUInt32LE(at) }, (_, b) => bones.readUInt32LE(bones.readUInt32LE(at + 4) + b * 88 + NAMED))

/**
 * The bones of a model through its moves, frame by frame, and its hooks, each on a bone: in the model's own file, or in a
 * file of bones (.skel) it names, or in that one's parent. face: the bones the face moves. ids: the moves, by the game's
 * number; one the model has not is left out, but the first, how it stands, is always there.
 */
function skeleton(f: Buffer, read: (id: number) => Buffer | null, holds: [right: boolean, left: boolean], face: Map<number, M>, ids: number[]): { moves: MadeMove[]; hook: (id: number) => { bone: number; at: M } | null; names: number[] } | null {
  const model = chunksOf(f), md = model.MD21
  if (!md) return null
  let bones = md, moves = md, hooks = md, atBones = 44, atMoves = 28, atLoops = 20, atHooks = 240
  if (model.SKID) {
    const own = read(model.SKID.readUInt32LE(0)), first = own && chunksOf(own), up = first?.SKPD?.readUInt32LE(8), parent = up ? read(up) : null
    const s = parent ? chunksOf(parent) : first
    if (!s?.SKB1 || !s.SKS1) return null
    ;((bones = s.SKB1), (moves = s.SKS1), (hooks = s.SKA1 ?? Buffer.alloc(8)))
    ;((atBones = 0), (atMoves = 8), (atLoops = 0), (atHooks = 0))
  }
  const sequences = moves.readUInt32LE(atMoves), os = moves.readUInt32LE(atMoves + 4)
  const sequence = (id: number): number => {
    for (let i = 0; i < sequences; i++) if (moves.readUInt16LE(os + i * 64) === id && moves.readUInt16LE(os + i * 64 + 2) === 0) return i
    return -1
  }
  const fist = sequence(FIST), loops = moves.readUInt32LE(atLoops + 4), lasts = (move: number): number => (move < 0 ? 0 : moves.readUInt32LE(os + move * 64 + 4))
  let ms = 0 // how long the move being made lasts
  // How far a track is in its keys at a moment of a move: the key before, the one after, how far on; null
  // for no keys, and for those in a file of their own (.anim: no look has its rest there, nor a player's people how they walk, run and swim), which leave the bone still.
  const keys = (track: number, move: number, now: number, size: number): [before: number, after: number, on: number] | null => {
    const loop = bones.readUInt16LE(track + 2), k = loop === 0xffff ? move : 0
    if (k < 0 || k >= bones.readUInt32LE(track + 12) || (loop === 0xffff && !(moves.readUInt32LE(os + k * 64 + 12) & 0x20))) return null
    const times = bones.readUInt32LE(track + 8) + k * 8, list = bones.readUInt32LE(track + 16) + k * 8, count = bones.readUInt32LE(list), at = bones.readUInt32LE(list + 4)
    if (!count || at + count * size > bones.length) return null
    if (loop !== 0xffff) {
      // One that goes round by itself (a flame, a tail) goes round a whole number of times, or the end would not meet
      // the start. The very long ones (the faces of people, 20 minutes) and the shortest (two keys, the same) stay still.
      const long = moves.readUInt32LE(loops + loop * 4), times = Math.round(ms / long)
      now = long < 100 || !times ? 0 : ((now * times) / ms % 1) * long
    }
    const when = (i: number): number => bones.readUInt32LE(bones.readUInt32LE(times + 4) + i * 4)
    let i = 0
    if (count > 1 && count === bones.readUInt32LE(times)) while (i + 1 < count && when(i + 1) <= now) i++
    const next = Math.min(i + 1, count - 1), from = next > i ? when(i) : 0
    const on = next > i && now > from && bones.readUInt16LE(track) ? (now - from) / (when(next) - from) : 0
    return [at + i * size, at + next * size, on]
  }
  const between = (a: number, b: number, on: number): number => a + (b - a) * on
  const three = (track: number, move: number, now: number): [number, number, number] | null => {
    const k = keys(track, move, now, 12), f = (i: number): number => between(bones.readFloatLE(k![0] + i), bones.readFloatLE(k![1] + i), k![2])
    return k && [f(0), f(4), f(8)]
  }
  const turned = (track: number, move: number, now: number): M | null => {
    const k = keys(track, move, now, 8)
    if (!k) return null
    const q = (at: number): number[] => [0, 2, 4, 6].map((i) => {
      const v = bones.readInt16LE(at + i)
      return (v < 0 ? v + 32768 : v - 32767) / 32767
    })
    const a = q(k[0])
    if (!k[2]) return inBuilding(0, 0, 0, a[0]!, a[1]!, a[2]!, a[3]!, 1)
    // the short way round: a turn and its opposite are the same
    const b = q(k[1]), side = a.reduce((sum, n, i) => sum + n * b[i]!, 0) < 0 ? -1 : 1, r = a.map((n, i) => between(n, b[i]! * side, k[2])), long = Math.hypot(...r) || 1
    return inBuilding(0, 0, 0, r[0]! / long, r[1]! / long, r[2]! / long, r[3]! / long, 1)
  }
  const count = bones.readUInt32LE(atBones), ob = bones.readUInt32LE(atBones + 4), hand: number[] = [] // of each bone, the hand whose fingers it is of: 1 right, 2 left, 0 none
  const at = (going: number, now: number): M[] => {
    const made: M[] = []
    for (let b = 0; b < count; b++) {
      const o = ob + b * 88, key = bones.readInt32LE(o), up = bones.readInt16LE(o + 8), x = bones.readFloatLE(o + 76), y = bones.readFloatLE(o + 80), z = bones.readFloatLE(o + 84)
      hand[b] = key >= 8 && key <= 12 ? 1 : key >= 13 && key <= 17 ? 2 : up >= 0 ? hand[up]! : 0
      const closed = hand[b] && holds[hand[b]! - 1] && fist >= 0, move = closed ? fist : going, when = closed ? 0 : now
      const t = three(o + 16, move, when), r = turned(o + 36, move, when), s = three(o + 56, move, when)
      let m = t ? shift(x + t[0], y + t[1], z + t[2]) : shift(x, y, z)
      if (r) m = mul(m, r)
      if (s) m = mul(m, [s[0], 0, 0, 0, s[1], 0, 0, 0, s[2], 0, 0, 0])
      const own = face.get(b)
      if (own) m = mul(m, own)
      m = mul(m, shift(-x, -y, -z))
      made.push(up >= 0 ? mul(made[up]!, m) : m)
    }
    return made
  }
  const hook = (id: number): { bone: number; at: M } | null => {
    for (let i = 0, count = hooks.readUInt32LE(atHooks), o = hooks.readUInt32LE(atHooks + 4); i < count; i++, o += 40)
      if (hooks.readUInt32LE(o) === id) return { bone: hooks.readUInt16LE(o + 4), at: shift(hooks.readFloatLE(o + 8), hooks.readFloatLE(o + 12), hooks.readFloatLE(o + 16)) }
    return null
  }
  const made: MadeMove[] = []
  for (const id of ids) {
    const move = sequence(id)
    if (move < 0 && made.length) continue
    ms = lasts(move)
    const frames = Math.max(1, Math.round((ms * FRAMES) / 1000)), speed = move < 0 ? 0 : Math.abs(moves.readFloatLE(os + move * 64 + 8))
    made.push({ id, ms: ms || 1000, ...(speed && { speed }), frames: Array.from({ length: frames }, (_, i) => at(move, (i * ms) / frames)) })
  }
  return { moves: made, hook, names: namesOf(bones, atBones) }
}

/**
 * The parts drawn of a creature: the game names none for any look here. Of each group (an ogre's gloves, a boy's boots)
 * the first, which is 1 where the model has it.
 */
function ofCreature(f: Buffer, read: (id: number) => Buffer | null): (part: number) => boolean {
  const skins = chunksOf(f).SFID, skin = skins && read(skins.readUInt32LE(0)), first = new Map<number, number>()
  for (let i = 0; skin && i < skin.readUInt32LE(28); i++) {
    const part = skin.readUInt16LE(skin.readUInt32LE(32) + i * 48), group = Math.floor(part / 100)
    if (part) first.set(group, Math.min(first.get(group) ?? part, part))
  }
  return (part) => part === 0 || first.get(Math.floor(part / 100)) === part
}

// The parts of a person with nothing worn and nothing chosen, by group: bare arms, legs and feet, ears and face whole, no beard, no cloak.
const BARE: [group: number, part: number][] = [[0, 1], [4, 1], [5, 1], [7, 2], [8, 1], [9, 1], [10, 1], [11, 1], [12, 1], [13, 1], [15, 1], [18, 1], [20, 1], [22, 1], [23, 1], [32, 2], [33, 1], [51, 1]]
// The places something is worn in, as NPCModelItemSlotDisplayInfo numbers them.
const HEAD = 0, SHOULDERS = 1, SHIRT = 2, CHEST = 3, WAIST = 4, LEGS = 5, FEET = 6, HANDS = 8, TABARD = 9, BACK = 10
// Which group of parts each of them changes: the place, which of the item's numbers says the part, the group. A later one covers an earlier one.
const WEARS: [place: number, number: number, group: number][] = [[SHIRT, 0, 8], [SHIRT, 1, 10], [CHEST, 0, 8], [CHEST, 1, 10], [CHEST, 2, 13], [CHEST, 3, 22], [WAIST, 0, 18], [LEGS, 0, 11], [LEGS, 1, 9], [LEGS, 2, 13], [FEET, 0, 5], [HANDS, 0, 4], [HANDS, 1, 23], [TABARD, 0, 12], [BACK, 0, 15]]

/** What is held in the right and the left hand, as itemOf has it; 0 for nothing. */
type Held = [right: number, left: number]
/** An item worn or held, and its row of ItemDisplayInfo: by the item's number, or, under zero, by that of one of its looks as the wardrobe shows it (ItemModifiedAppearance). */
export const itemOf = (t: Looks, worn: number): [item: number, look: number] => (worn < 0 ? t.shown.get(-worn) ?? [0, 0] : [worn, t.held.get(worn) ?? 0])

/** Somebody to be made: an NPC, or a player's character (characters.ts). */
export interface Somebody {
  /** The model's file. */
  file: number
  people: number
  sex: number
  /** How large, and how much of it shows: a ghost is see-through. */
  size: number
  opacity: number
  /** The pictures it brings, by the kind the model asks for: 1 the skin of a person, with the clothes on it. */
  pictures: Record<number, number>
  /** What a person chose of its face and hair, and what it wears, by place (rows of ItemDisplayInfo); a creature has none. */
  person?: { chosen: number[]; worn: [place: number, look: number][] }
}

/** The picture of a material for a sex: the one for it, or for both; 0 for none. */
export function pictureOf(t: Looks, material: number, sex: number): number {
  const all = t.pictures.get(material) ?? []
  return all.find((id) => [sex, 2, 3].includes(t.pictureFor.get(id) ?? sex)) ?? all[0] ?? 0
}

/** Who a look is (a row of CreatureDisplayInfo): an NPC, a mount, a form. null for one the game does not have. */
export function somebodyOf(look: number, t: Looks): Somebody | null {
  const row = t.look.get(look), model = row && t.model.get(row.int(1))
  if (!row || !model) return null
  const person = t.person.get(row.int(7)), sex = person?.int(2) ?? row.int(21), pictures: Record<number, number> = {}
  if (person) pictures[1] = pictureOf(t, person.int(6), sex) || pictureOf(t, person.int(5), sex) // the large one first
  else for (let k = 0; k < 4; k++) if (row.int(27, k)) pictures[11 + k] = row.int(27, k)
  return {
    file: model.int(2), people: person?.int(1) ?? 0, sex, size: row.float(4) || 1, opacity: row.int(5) / 255 || 1, pictures,
    ...(person && { person: { chosen: t.chosen.get(person.id) ?? [], worn: t.worn.get(person.id) ?? [] } }),
  }
}

/**
 * An NPC as one model that stands as in the game: a look, with the items held in its right and left hand. null for a look the game does not
 * have, or with nothing to draw. left: told of what is left out of it, for the trials.
 */
export function makeNpc(look: number, held: Held, t: Looks, read: (id: number) => Buffer | null, texture: (id: number) => Texture | null, left?: (why: string) => void): { body: Buffer } | null {
  const who = somebodyOf(look, t)
  return who && makeSomebody(who, held, t, read, texture, left)
}

/** Somebody as one model; null with nothing to draw. held: what is in the right and the left hand. moves: which it has, by the game's number; how it stands first. */
export function makeSomebody(who: Somebody, held: Held, t: Looks, read: (id: number) => Buffer | null, texture: (id: number) => Texture | null, left?: (why: string) => void, moves = [STANDING]): { body: Buffer } | null {
  const made = assembled(who, held, t, read, texture, left, moves)
  return made && { body: packed(joined(made.pieces), false, made.moves).body }
}

/**
 * Somebody on a mount, the two as one model, which has the moves of the mount: the bones of the mount, then those of the
 * rider, who sits (RIDING) where the hook of the saddle is at each frame. null for a mount without one, or with nothing to draw.
 */
export function makeRider(mount: Somebody, rider: Somebody, t: Looks, read: (id: number) => Buffer | null, texture: (id: number) => Texture | null, left?: (why: string) => void, moves = [STANDING]): { body: Buffer } | null {
  const under = assembled(mount, [0, 0], t, read, texture, left, moves), up = assembled(rider, [0, 0], t, read, texture, left, [RIDING]), saddle = under?.saddle, sits = up?.moves[0]
  if (!under || !saddle || sits?.id !== RIDING) return null
  const bones = under.moves[0]!.frames[0]!.length
  for (const { skin } of up!.pieces) for (let i = 0; i < skin!.length; i += 8) for (let k = 0; k < 4; k++) skin![i + k]! += bones
  const both = under.moves.map((move) => {
    // the rider goes round a whole number of times in a move of the mount, or its end would not meet the start; in a short one it sits still
    const times = Math.round(move.ms / sits.ms)
    return { ...move, frames: move.frames.map((own, i) => {
      // the saddle moves and turns the rider, and does not make it larger
      const at = mul(own[saddle.bone]!, saddle.at), seat = at.map((n, k) => (k < 9 ? n / (Math.hypot(...at.slice(k - (k % 3), k - (k % 3) + 3)) || 1) : n))
      return [...own, ...sits.frames[Math.floor((i / move.frames.length) * times * sits.frames.length) % sits.frames.length]!.map((m) => mul(seat, m))]
    }) }
  })
  return { body: packed(joined([...under.pieces, ...up!.pieces]), false, both).body }
}

// Somebody's pieces, its moves with its size in them, and where another sits on it.
export function assembled(who: Somebody, held: Held, t: Looks, read: (id: number) => Buffer | null, texture: (id: number) => Texture | null, left: ((why: string) => void) | undefined, moves: number[]): { pieces: MadePiece[]; moves: MadeMove[]; saddle: { bone: number; at: M } | null } | null {
  const { people, sex, size, opacity, person } = who, f = read(who.file)
  if (!f) return null
  const whole: M = [size, 0, 0, 0, size, 0, 0, 0, size, 0, 0, 0], pictures = { ...who.pictures }, parts = new Map(BARE), worn = new Map<number, Row>(), face = new Map<number, M>()
  const others = new Map<number, [file: number, part: number]>() // by group, the parts that are in a model of their own
  if (person) {
    const chosen = new Set(person.chosen)
    for (const choice of chosen)
      for (const [and, partId, paintId, hungId, faceId] of t.elements.get(choice) ?? []) {
        if (and && !chosen.has(and)) continue // only together with another choice
        const part = t.part.get(partId), paint = t.painted.get(paintId), kind = paint ? t.kindOf(people, sex, paint[0]) : 0
        if (part) parts.set(...part)
        if (paint && kind > 1) pictures[kind] ??= pictureOf(t, paint[1], sex)
        const other = t.hung.get(hungId), moved = t.faces.get(faceId), bones = moved?.[1] === who.file ? read(moved[0]) : null
        if (other) others.set(other[1], [other[0], other[1] * 100 + other[2]])
        if (bones) faceBones(bones, face)
      }
    for (const [place, id] of person.worn) {
      const item = t.itemLook.get(id)
      if (item) worn.set(place, item)
    }
    for (const [place, number, group] of WEARS) {
      const part = worn.get(place)?.int(13, number)
      if (part) parts.set(group, 1 + part)
    }
    if (worn.has(FEET)) parts.set(20, 1 + (worn.get(FEET)!.int(13, 1) || 1)) // the bare feet go
    // a robe hides the boots and the trousers under it, and the front of a tabard
    if (parts.get(13) === 2) {
      for (const group of [5, 9, 11]) parts.set(group, 0)
      if (worn.has(TABARD)) parts.set(12, 1)
    }
    if (worn.has(BACK)) pictures[2] = pictureOf(t, worn.get(BACK)!.int(11, 0), sex)
    for (const [of, group] of t.helm.get(worn.get(HEAD)?.int(15, sex) ?? -1) ?? []) if (of === people) (parts.set(group, group === 0 ? 1 : 0), others.delete(group))
  }
  const rest = skeleton(f, read, [held[0] !== 0, held[1] !== 0], face, moves)

  const shown = person
    ? (id: number): boolean => id === 0 || (id < 100 ? id === parts.get(0) : id % 100 !== 0 && parts.get(Math.floor(id / 100)) === id % 100)
    : ofCreature(f, read)
  const made = piecesOf(f, read, texture, { shown, pictures, opacity, ...(rest ? { bones: 'own' } : { place: whole }) }, left)

  // what is in a model of its own with bones of its own: those of the same names
  for (const [file, part] of others.values()) {
    const other = part % 100 ? read(file) : null, md = other && chunksOf(other).MD21
    if (!md || !rest) continue
    made.push(...piecesOf(other, read, texture, { shown: (id) => id === part, pictures, bones: namesOf(md, 44).map((name) => Math.max(0, rest.names.indexOf(name))), opacity }, (why) => left?.(`own model: ${why}`)))
  }

  // what is a model of its own, hung on a hook
  const hang = (what: string, item: Row | undefined, number: number, at: number, side = -1): void => {
    const resource = item?.int(10, number)
    if (!item || !resource) return
    // the one for these people, this sex and this side; the one for a people like them, or what is for all, where there is none
    const like = t.like.get(people)?.[sex === 1 ? 1 : 0]
    const fits = (t.models.get(resource) ?? []).filter((id) => {
      const [ofSex, ofPeople, ofSide] = t.modelFor.get(id) ?? [2, 0, -1]
      return (ofSide < 0 || side < 0 || ofSide === side) && (ofSex >= 2 || ofSex === sex) && (!ofPeople || ofPeople === people || ofPeople === like)
    })
    const id = fits.find((id) => t.modelFor.get(id)?.[1] === people) ?? fits.find((id) => t.modelFor.get(id)?.[1] === like) ?? fits[0], thing = id ? read(id) : null, hook = rest?.hook(at)
    if (!thing || !hook) return left?.(`${what}: ${thing ? 'no hook' : 'no model'}`)
    made.push(...piecesOf(thing, read, texture, { pictures: { 2: pictureOf(t, item.int(11, number), sex) }, place: hook.at, bones: hook.bone, opacity }, (why) => left?.(`${what}: ${why}`)))
  }
  hang('helm', worn.get(HEAD), 0, HOOK.head)
  hang('left shoulder', worn.get(SHOULDERS), 0, HOOK.leftShoulder, 0)
  hang('right shoulder', worn.get(SHOULDERS), 1, HOOK.rightShoulder, 1)
  held.forEach((worn, k) => {
    const [item, look] = itemOf(t, worn)
    if (!item) return
    const as = t.itemLook.get(look)
    if (!as) left?.('held: no look')
    // a shield hangs on the forearm
    hang('held', as, 0, k === 0 ? HOOK.right : t.shields.has(item) ? HOOK.forearm : HOOK.left)
  })
  if (!made.length) return null
  return { pieces: made, moves: (rest?.moves ?? []).map((move) => ({ ...move, ...(move.speed && { speed: Number((move.speed * size).toFixed(2)) }), frames: move.frames.map((bones) => bones.map((m) => mul(whole, m))) })), saddle: rest?.hook(HOOK.saddle) ?? null }
}

/** The pieces of one picture drawn one way as one piece: each is a draw of its own for the graphics card. */
function joined(pieces: MadePiece[]): MadePiece[] {
  const out = new Map<string, MadePiece>()
  for (const p of pieces) {
    const { texture, blend, flags, opacity } = p.piece, key = [texture, blend, flags, opacity].join(), to = out.get(key)
    // the points are numbered with 16 bits in the file
    if (!to || to.piece.points + p.piece.points > 65535) {
      out.set(to ? `${key} ${out.size}` : key, p)
      continue
    }
    for (const v of p.data) to.data.push(v)
    for (const v of p.skin ?? []) to.skin!.push(v)
    for (const i of p.idx) to.idx.push(i + to.piece.points)
    to.piece.points += p.piece.points
    to.piece.indices += p.piece.indices
  }
  return [...out.values()]
}

/** Reads the game's files, none for one damaged or locked by a key the server has not sent. */
export const reader = (files: () => ClientFiles) => (id: number): Buffer | null => {
  try {
    return id ? files().read(id) : null
  } catch {
    return null
  }
}

/** The models made in another format go. */
export function clearOthers(folder: string): void {
  mkdirSync(folderOf(folder), { recursive: true })
  for (const d of readdirSync(folderOf(folder))) if (d !== String(FORMAT)) rmSync(join(folderOf(folder), d), { recursive: true, force: true })
}

/**
 * A maker of the models of NPCs for one build: whether the model of an NPC is there, made now if it was not. files: the
 * game's archive, opened when first needed. looks: its tables, read when first needed.
 */
export function npcMaker(files: () => ClientFiles, folder: string, looks: () => Looks): (npc: number) => boolean {
  const read = reader(files), texture = textureKeeper(join(folder, BUILDINGS_FOLDER), read)
  let cleared = false
  return (npc) => {
    const file = npcFile(folder, npc)
    if (!file) return false
    if (existsSync(file)) return true
    const none = file.replace(/bin$/, 'none')
    if (existsSync(none)) return false
    try {
      if (!cleared) {
        cleared = true
        clearOthers(folder)
      }
      const [look, , right, left] = NPC_LOOKS[npc]!, made = makeNpc(look, [right, left], looks(), read, texture)
      if (made) keep(file, () => deflateSync(made.body))
      else keep(none, () => Buffer.alloc(0))
      return !!made
    } catch {
      return false // a file not as expected: the NPC stays its pin, and is tried again when next asked for
    }
  }
}
