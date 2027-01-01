// Reads the QuestieDB addon the player has installed: quests, NPCs, objects, items and where they
// are. Nothing of it is copied or shipped: without Questie the app has no such data and says so.
// QuestieDB keeps every entity in its .toc, as base64 CBOR, one metadata line per field.
import { readFileSync, statSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import type { GameMap } from '../shared/maps'
import { join } from 'node:path'
import type { GameArea, GameQuest, LogQuest, ObjectiveKind, QuestIcon, QuestieShown, QuestObjective, QuestPin, QuestReward } from '../shared/quests'
import { wowheadOf } from '../shared/wowhead'
import { best, fold, wordsMatch, type Found } from '../shared/search'
import type { ItemSources } from '../shared/tips'
import { dropperFor, MANY, type BossDrops } from '../shared/loot'
import { GATHER_PLACES } from '../shared/gather-places'
import { LOCK_PLACES } from '../shared/lock-places'
import { LIBRARIANS } from '../shared/library'
import { goodsOf, resourceOf, servicesOf, type FixedPin, type ServiceLayer } from '../shared/services'
import { t, type Key } from '../shared/i18n'
import { DUNGEON_TRAINERS } from '../shared/dungeon-trainers'
import { CATCHES, FISH, POOL_GROUPS, POOLS, type PoolGroup } from '../shared/fishing'
import { NPC_ALSO, NPC_PLACES } from '../shared/npc-places'
import { NPC_SELLS } from '../shared/npc-sells'
import { QUEST_STEPS } from '../shared/quest-steps'
import { professionWords, SEEN_TRAINERS, trainerKind } from '../shared/trainers'
import { gameLocale } from './client-files'

/** The file of QuestieDB this app reads, in a game folder. Questie without it gives the app nothing. */
export const questieFile = (gameFolder: string): string => join(gameFolder, '_forever_', 'Interface', 'AddOns', 'QuestieDB', 'QuestieDB_Forever.toc')

/** That file as it stands, its size and when it was written; '' when it is not there. Another stamp: it was installed, updated or taken away. */
export function questieStamp(gameFolder: string): string {
  try {
    const { size, mtimeMs } = statSync(questieFile(gameFolder))
    return `${size} ${mtimeMs}`
  } catch {
    return ''
  }
}

// Field numbers, from QuestieDB's src/meta/*Meta.lua.
export const QUEST = { name: 1, startedBy: 2, finishedBy: 3, reqLevel: 4, level: 5, triggerEnd: 9, objectives: 10, zoneOrSort: 17 } as const
export const NPC = { name: 1, spawns: 7, waypoints: 8, zone: 9, friendly: 13, sub: 14, flags: 15 } as const
export const OBJECT = { name: 1, spawns: 4 } as const
export const ITEM = { name: 1, npcDrops: 2, objectDrops: 3, vendors: 14 } as const

const SAME_SPOT = 0.02 // percent of a zone's map: the addon rounds a place to a hundredth

export type Kind = 'Quest' | 'Npc' | 'Object' | 'Item'
/** Places by zone (the game's area number, as text): x and y in percent of the zone. */
export type Places = Record<string, [number, number][]>

export interface Questie {
  /** QuestieDB's own version, as its .toc says. */
  version: string
  ids: { Quest: number[]; Npc: number[]; Object: number[]; Item: number[] }
  /** One field of one entity, as QuestieDB holds it; undefined when it has none. english: the English name, not the game's language. */
  get: (kind: Kind, id: number, field: number, english?: boolean) => unknown
  /** Where an NPC or an object is. A patrol has no spawn: it is where its path starts. */
  places: (kind: 'Npc' | 'Object', id: number) => Places
  /** The NPCs and the objects of each zone. */
  zoneIndex: { Npc: Map<string, number[]>; Object: Map<string, number[]> }
  /** The XP of each quest and the level it is given for, from the files QuestieDB keeps beside its data (support/.../QuestXP). */
  xp: Map<number, [level: number, xp: number]>
}

function half(h: number): number {
  const exp = (h >> 10) & 31, frac = h & 1023, sign = h >> 15 ? -1 : 1
  if (exp === 0) return sign * frac * 2 ** -24
  if (exp === 31) return frac ? NaN : sign * Infinity
  return sign * (1 + frac / 1024) * 2 ** (exp - 15)
}

/** One CBOR value: the kinds QuestieDB writes (numbers, text, lists, maps, true, false, nothing). */
export function cbor(buf: Buffer): unknown {
  let i = 0
  const uint = (info: number): number => {
    if (info < 24) return info
    if (info > 27) throw new Error(`cbor: length ${info}`)
    const size = 1 << (info - 24)
    let v = 0
    for (let k = 0; k < size; k++) v = v * 256 + buf[i++]!
    return v
  }
  const read = (): unknown => {
    if (i >= buf.length) throw new Error('cbor: cut short')
    const head = buf[i++]!
    const major = head >> 5, info = head & 31
    if (major === 7) {
      if (info === 20) return false
      if (info === 21) return true
      if (info === 22 || info === 23) return null
      const size = info === 25 ? 2 : info === 26 ? 4 : info === 27 ? 8 : 0
      if (!size) throw new Error(`cbor: simple value ${info}`)
      const at = i
      i += size
      return size === 2 ? half(buf.readUInt16BE(at)) : size === 4 ? buf.readFloatBE(at) : buf.readDoubleBE(at)
    }
    const n = uint(info)
    if (major === 0) return n
    if (major === 1) return -1 - n
    if (major === 2 || major === 3) {
      // QuestieDB writes its texts as Lua strings, bytes: the game's text in UTF-8 all the same.
      const s = buf.toString('utf8', i, i + n)
      i += n
      return s
    }
    if (major === 4) return Array.from({ length: n }, read)
    if (major === 5) {
      const o: Record<string, unknown> = {}
      for (let k = 0; k < n; k++) o[String(read())] = read()
      return o
    }
    throw new Error(`cbor: major type ${major}`)
  }
  return read()
}

// A Lua table comes back as a list, or as a map when it has holes. at() counts from 1, as Lua does.
export const at = (t: unknown, i: number): unknown => (Array.isArray(t) ? t[i - 1] : t && typeof t === 'object' ? (t as Record<string, unknown>)[i] : undefined)
export const list = (t: unknown): unknown[] => (Array.isArray(t) ? t : t && typeof t === 'object' ? Object.values(t) : [])
/** A table with its keys, as Lua has them: a list is keyed from 1 (the zones of Dun Morogh, zone 1, are written as one). */
const keyed = (t: unknown): [string, unknown][] => (Array.isArray(t) ? t.map((v, i): [string, unknown] => [String(i + 1), v]) : t && typeof t === 'object' ? Object.entries(t) : [])

// The fields QuestieDB has in other languages, by kind: field number -> its column in the language's block (its src/l10n/overlay.lua).
const TRANSLATED: Record<Kind, Record<number, number>> = { Quest: { [QUEST.name]: 1 }, Npc: { [NPC.name]: 1, [NPC.sub]: 2 }, Object: { [OBJECT.name]: 1 }, Item: { [ITEM.name]: 1 } }

/**
 * Opens the QuestieDB in a game folder; null when the player has none, or it is not one this app can read. The names of
 * quests, NPCs, objects and items come in the game's language (locale, its textLocale) where QuestieDB has them in it.
 * An NPC in standing (npc-places.ts) stands there alone, in that zone: no other spawn, no path. One in also stands
 * there too, after QuestieDB's own places; none of these where the caller gives a standing of its own.
 */
export function openQuestie(gameFolder: string, locale = gameLocale(gameFolder) ?? 'enUS', standing: typeof NPC_PLACES = NPC_PLACES, also: typeof NPC_ALSO = standing === NPC_PLACES ? NPC_ALSO : {}): Questie | null {
  let text: string
  try {
    text = readFileSync(questieFile(gameFolder), 'utf8')
  } catch {
    return null
  }
  return questieOf(text, locale, standing, (file) => readFileSync(join(gameFolder, '_forever_', 'Interface', 'AddOns', 'QuestieDB', ...file), 'utf8'), also)
}

/**
 * The same, from the text of QuestieDB's file as it is read: the live demo of the site (M31-F5) reads it in a browser.
 * beside: a file QuestieDB keeps beside its data (the XP of the quests), by its path in its folder; none without.
 */
export function questieOf(text: string, locale = 'enUS', standing: typeof NPC_PLACES = NPC_PLACES, beside?: (file: string[]) => string, also: typeof NPC_ALSO = standing === NPC_PLACES ? NPC_ALSO : {}): Questie | null {
  const store = new Map<string, string>()
  const ids: Questie['ids'] = { Quest: [], Npc: [], Object: [], Item: [] }
  for (const m of text.matchAll(/^## X-(Quest|Npc|Object|Item)-(.+?): ?(.*)$/gm)) {
    store.set(`${m[1]}-${m[2]}`, m[3]!)
    // Every entity has a row of its scalars, -S: that row is the list of what there is.
    const scalars = /^(\d+)-S$/.exec(m[2]!)
    if (scalars) ids[m[1] as Kind].push(+scalars[1]!)
  }
  if (!ids.Quest.length) return null

  // A value is decoded when it is first asked for: most of the fifteen megabytes are never read.
  const memo = new Map<string, unknown>()
  function value(key: string): unknown {
    if (memo.has(key)) return memo.get(key)
    let raw = store.get(key)
    // A long value is cut in pieces: ~3~ says how many, each on a line of its own.
    const pieces = raw && /^~(\d+)~$/.exec(raw)
    if (pieces) {
      raw = ''
      for (let k = 1; k <= +pieces[1]!; k++) raw += store.get(`${key}-${k}`) ?? ''
    }
    let v: unknown
    try {
      v = raw === undefined ? undefined : cbor(Buffer.from(raw, 'base64'))
    } catch {
      v = undefined // a value this app cannot read is a value that is not there
    }
    memo.set(key, v)
    return v
  }
  // The names in the game's language: a block for each kind, zlib under base64, cut in pieces like a long value, holding a
  // column for each field in the order of the kind's numbers (X-<Kind>-IDS, also zlib). None for English.
  const words = new Map<string, string>()
  if (locale !== 'enUS' && locale !== 'enGB')
    for (const m of text.matchAll(new RegExp(`^## X-l10n-${locale}-(Quest|Npc|Object|Item)(-\\d+)?: ?(.*)$`, 'gm'))) words.set(`${m[1]}${m[2] ?? ''}`, m[3]!)
  const unpacked = (from: Map<string, string>, key: string): unknown => {
    let raw = from.get(key)
    const pieces = raw && /^~(\d+)~$/.exec(raw)
    if (pieces) {
      raw = ''
      for (let k = 1; k <= +pieces[1]!; k++) raw += from.get(`${key}-${k}`) ?? ''
    }
    try {
      return raw ? cbor(inflateSync(Buffer.from(raw, 'base64'))) : undefined
    } catch {
      return undefined // a block this app cannot read leaves the English names
    }
  }
  const blocks = new Map<Kind, { block: unknown; where: Map<number, number> }>()
  const translated = (kind: Kind, id: number, field: number): unknown => {
    const column = TRANSLATED[kind][field]
    if (!column || !words.size) return undefined
    if (!blocks.has(kind)) {
      const order = list(unpacked(store, `${kind}-IDS`)).filter((n): n is number => typeof n === 'number')
      blocks.set(kind, { block: unpacked(words, kind), where: new Map(order.map((n, i) => [n, i + 1])) })
    }
    const { block, where } = blocks.get(kind)!, position = where.get(id)
    const said = position === undefined ? undefined : at(at(block, column), position)
    return typeof said === 'string' && said ? said : undefined
  }
  // Scalars live in the -S row, tables on a line of their own; a name in the game's language before the English one.
  const get = (kind: Kind, id: number, field: number, english = false): unknown => {
    const fixed = kind === 'Npc' ? standing[id] : undefined
    if (fixed && (field === NPC.spawns || field === NPC.waypoints || field === NPC.zone)) return field === NPC.spawns ? { [fixed[0]]: [[fixed[1], fixed[2]]] } : field === NPC.zone ? fixed[0] : undefined
    const own = english ? undefined : translated(kind, id, field)
    if (own !== undefined) return own
    const scalar = (value(`${kind}-${id}-S`) as Record<string, unknown> | undefined)?.[field]
    return scalar !== undefined ? scalar : value(`${kind}-${id}-${field}`)
  }

  const spot = (p: unknown): [number, number] | null => {
    const x = at(p, 1), y = at(p, 2)
    return typeof x === 'number' && typeof y === 'number' && x > 0 ? [x, y] : null // QuestieDB marks "inside an instance" with -1
  }
  function places(kind: 'Npc' | 'Object', id: number): Places {
    const out: Places = {}
    for (const [zone, spots] of keyed(get(kind, id, kind === 'Npc' ? NPC.spawns : OBJECT.spawns))) out[zone] = list(spots).map(spot).filter((p) => p !== null)
    for (const [zone, paths] of kind === 'Npc' ? keyed(get(kind, id, NPC.waypoints)) : []) {
      if (out[zone]?.length) continue
      const first = spot(at(list(paths)[0], 1))
      if (first) out[zone] = [first]
    }
    for (const [zone, x, y] of (kind === 'Npc' && also[id]) || []) (out[zone] ??= []).push([x, y])
    return out
  }

  const zoneIndex: Questie['zoneIndex'] = { Npc: new Map(), Object: new Map() }
  for (const kind of ['Npc', 'Object'] as const) {
    for (const id of ids[kind]) {
      for (const [zone, spots] of Object.entries(places(kind, id))) {
        if (!spots.length) continue
        const there = zoneIndex[kind].get(zone)
        if (there) there.push(id)
        else zoneIndex[kind].set(zone, [id])
      }
    }
  }

  // The XP: the files the .toc lists, in its order, a later one over an earlier (Forever's own traces over the classic table).
  const xp: Questie['xp'] = new Map()
  for (const m of text.matchAll(/^(support[\\/][^\r\n]*QuestXP[\\/][^\r\n]+\.lua)\s*$/gm)) {
    try {
      const lua = beside?.(m[1]!.split(/[\\/]/)) ?? ''
      for (const row of lua.matchAll(/\[(\d+)\] = \{(-?\d+), (\d+)\}/g)) xp.set(+row[1]!, [+row[2]!, +row[3]!])
    } catch {
      // a file of XP this QuestieDB does not have: those quests show no XP
    }
  }
  return { version: /^## Version: *(.+)$/m.exec(text)?.[1]?.trim() ?? 'unknown', ids, get, places, zoneIndex, xp }
}

/**
 * What each vendor sells, by the NPC's number: QuestieDB lists the sellers of each item, turned round here, with what the
 * players saw some vendors sell that QuestieDB lists for none (npc-sells.ts). Prices and names are the game's (shopRows in shared/items.ts).
 */
export function shops(db: Questie, seen: typeof NPC_SELLS = NPC_SELLS): Map<number, number[]> {
  const out = new Map<number, number[]>()
  const add = (npc: number, item: number): void => {
    const sold = out.get(npc)
    if (!sold) out.set(npc, [item])
    else if (!sold.includes(item)) sold.push(item)
  }
  for (const item of db.ids.Item) for (const npc of list(db.get('Item', item, ITEM.vendors))) if (typeof npc === 'number') add(npc, item)
  for (const [npc, items] of Object.entries(seen)) for (const item of items) add(+npc, item)
  return out
}

/** Every name the search looks through: NPCs, quests and items, each once for all that share it. */
interface SearchIndex { kind: Found['kind']; name: string; lower: string; ids: number[] }

export function searchIndex(db: Questie): SearchIndex[] {
  const index: SearchIndex[] = []
  for (const [kind, from, field] of [['npc', 'Npc', NPC.name], ['quest', 'Quest', QUEST.name], ['item', 'Item', ITEM.name]] as const) {
    const byName = new Map<string, SearchIndex>()
    for (const id of db.ids[from]) {
      const name = db.get(from, id, field)
      if (typeof name !== 'string' || !name) continue
      const entry = byName.get(name)
      if (entry) entry.ids.push(id)
      else byName.set(name, { kind, name, lower: fold(name), ids: [id] })
    }
    index.push(...byName.values())
  }
  return index
}

/** What each service is called by who looks for it, beside what the game writes under the name. */
const SERVICE_WORDS: Record<ServiceLayer, string> = { flight: 'flight master taxi', inn: 'inn innkeeper', vendors: 'vendor', repair: 'repair', trainers: 'trainer', bank: 'bank banker', auction: 'auction house auctioneer', stable: 'stable master' }

// What is written under an NPC with no title of its own, for each service it offers. The words above are only searched.
const SERVICE_NOTES: Record<ServiceLayer, Key> = { flight: 'app.found.services.flight', inn: 'app.found.services.inn', vendors: 'app.found.services.vendor', repair: 'app.found.services.repair', trainers: 'app.found.services.trainer', bank: 'app.found.services.bank', auction: 'app.found.services.auction', stable: 'app.found.services.stable' }

/** Every NPC that does something for a player, with the words that tell what: for the search by what one does. */
interface Doer { id: number; name: string; note: string; lower: string; side: string }

export function doerIndex(db: Questie): Doer[] {
  const doers: Doer[] = []
  for (const id of db.ids.Npc) {
    const name = db.get('Npc', id, NPC.name), sub = db.get('Npc', id, NPC.sub), flags = db.get('Npc', id, NPC.flags), side = db.get('Npc', id, NPC.friendly)
    const layers = servicesOfNpc(id, flags)
    const told = typeof sub === 'string' ? sub : ''
    // Someone friendly to no side serves no player; someone with no title and no service does nothing to look for.
    if (typeof name !== 'string' || !name || typeof side !== 'string' || !side || (!told && !layers.length)) continue
    // A profession trainer is found by its profession and the ranks it teaches too: "artisan enchanting".
    const words = layers.includes('trainers') ? professionWords(id) : ''
    doers.push({ id, name, note: told || layers.map((layer) => t(SERVICE_NOTES[layer])).join(', '), lower: fold(`${told} ${layers.map((layer) => SERVICE_WORDS[layer]).join(' ')} ${words}`), side })
  }
  return doers
}

const DOERS_MOST = 400 // who does what was typed: all of them go to the window, which knows which are near
const DOERS_FROM = 3 // letters typed before the search looks at what people do

/**
 * What the search finds for what was typed: the best names that have a place on the map, and after
 * them everyone who does what was typed ("first aid", "repair", "gryphon master"), each marked so. An NPC is
 * where it stands, in its own zone first; a quest where it is taken; an item on who sells it, or
 * drops it, or on what holds it. An item with more than one seller is on each of them, marked as
 * those who do something are: the window shows the nearest that serve the character's side.
 */
export function search(db: Questie, index: SearchIndex[], typed: string, most = 12, doers: Doer[] = []): Found[] {
  const text = (v: unknown): string => (typeof v === 'string' ? v : '')
  const numbers = (t: unknown): number[] => list(t).filter((n): n is number => typeof n === 'number')
  const spot = (kind: 'Npc' | 'Object', id: number): { area: number; x: number; y: number; inside?: Found['inside'] } | null => {
    const places = db.places(kind, id), home = kind === 'Npc' ? db.get('Npc', id, NPC.zone) : undefined
    const area = typeof home === 'number' && places[home]?.length ? String(home) : Object.keys(places).find((a) => places[a]!.length)
    const first = area === undefined ? undefined : places[area]![0]
    if (first) return { area: +area!, x: first[0], y: first[1] }
    // A trainer inside a dungeon: there, and in no zone.
    const inside = kind === 'Npc' ? DUNGEON_TRAINERS[id] : undefined
    return inside ? { area: 0, x: 0, y: 0, inside } : null
  }
  // The first of these that has a place, and its name.
  const firstOf = (kind: 'Npc' | 'Object', ids: number[]): { where: { area: number; x: number; y: number; inside?: Found['inside'] }; name: string } | null => {
    for (const id of ids) {
      const where = spot(kind, id)
      if (where) return { where, name: text(db.get(kind, id, kind === 'Npc' ? NPC.name : OBJECT.name)) }
    }
    return null
  }
  const found: Found[] = [], shops: Found[] = []
  let items = 0 // found on their many sellers: each counts once among the names
  // Many more than asked are looked at: plenty of names (quest items, creatures of an event) have no place.
  for (const entry of best(index, typed, most * 6)) {
    if (found.length + items >= most) break
    for (const id of entry.ids) {
      let hit: Found | null = null
      if (entry.kind === 'npc') {
        const where = spot('Npc', id)
        if (where) hit = { kind: 'npc', name: entry.name, note: text(db.get('Npc', id, NPC.sub)) || t('app.found.npc'), ...where, wowhead: { kind: 'npc', id } }
      } else if (entry.kind === 'quest') {
        const from = db.get('Quest', id, QUEST.startedBy), giver = firstOf('Npc', numbers(at(from, 1))) ?? firstOf('Object', numbers(at(from, 2)))
        const level = db.get('Quest', id, QUEST.level)
        if (giver) hit = { kind: 'quest', name: entry.name, note: typeof level === 'number' && level > 0 ? t('app.found.questLevel', { level, giver: giver.name }) : t('app.found.quest', { giver: giver.name }), ...giver.where, wowhead: { kind: 'quest', id } }
      } else {
        const sellers = numbers(db.get('Item', id, ITEM.vendors)).flatMap((npc): Found[] => {
          const where = spot('Npc', npc), side = db.get('Npc', npc, NPC.friendly)
          return where ? [{ kind: 'item', name: entry.name, note: t('app.found.soldBy', { name: text(db.get('Npc', npc, NPC.name)) }), ...where, does: true, item: id, wowhead: { kind: 'item', id }, ...(typeof side === 'string' ? { side } : {}) }] : []
        })
        if (sellers.length > 1) {
          shops.push(...sellers.slice(0, DOERS_MOST - shops.length))
          items++
          break
        }
        const seller = firstOf('Npc', numbers(db.get('Item', id, ITEM.vendors))), boss = seller ? null : dropperFor(id), dropper = seller || boss ? null : firstOf('Npc', numbers(db.get('Item', id, ITEM.npcDrops)))
        const holder = seller || boss || dropper ? null : firstOf('Object', numbers(db.get('Item', id, ITEM.objectDrops)))
        const who = seller ?? dropper ?? holder
        if (boss) hit = { kind: 'item', name: entry.name, note: '', area: 0, x: 0, y: 0, boss, item: id, wowhead: { kind: 'item', id } }
        else if (who) hit = { kind: 'item', name: entry.name, note: t(seller ? 'app.found.soldBy' : dropper ? 'app.found.droppedBy' : 'app.found.foundIn', { name: who.name }), ...who.where, item: id, wowhead: { kind: 'item', id } }
      }
      if (hit) {
        found.push(hit)
        break
      }
    }
  }
  found.push(...shops)
  const wanted = fold(typed)
  if (wanted.length >= DOERS_FROM) {
    let more = DOERS_MOST
    for (const doer of doers) {
      if (!wordsMatch(doer.lower, wanted)) continue
      const where = spot('Npc', doer.id)
      if (!where) continue
      found.push({ kind: 'npc', name: doer.name, note: doer.note, ...where, does: true, side: doer.side, wowhead: { kind: 'npc', id: doer.id } })
      if (--more === 0) break
    }
  }
  return found
}

/** The services of an NPC by QuestieDB's flags; one the players saw selling (npc-sells.ts) is a vendor, as QuestieDB gives Captain Dirgehammer and Captain O'Neal 4224, an inn and an auction house; one whose trainer's window they saw (trainers-seen.ts) is a trainer too, as Cook Torka, to whom it gives quests only. */
function servicesOfNpc(id: number, flags: unknown, seen: typeof NPC_SELLS = NPC_SELLS): ServiceLayer[] {
  const listed = typeof flags === 'number' ? servicesOf(flags) : []
  if (seen[id] && !listed.includes('vendors')) return ['vendors']
  return SEEN_TRAINERS.has(id) && !listed.includes('trainers') ? [...listed, 'trainers'] : listed
}

/**
 * The pins that are there whatever the character does: every NPC with a service to offer, on each
 * place it stands, every vein of ore and every herb (with those of the new zones it lacks), the footlockers a rogue opens (lock-places.ts), and where fish are caught and pools may appear (fishing.ts),
 * named in the game's language by QuestieDB.
 */
export function fixedPins(db: Questie, seen: typeof NPC_SELLS = NPC_SELLS): FixedPin[] {
  const pins: FixedPin[] = []
  const add = (kind: 'Npc' | 'Object', id: number, pin: Omit<FixedPin, 'area' | 'x' | 'y'>): void => {
    for (const [area, spots] of Object.entries(db.places(kind, id))) for (const [x, y] of spots) pins.push({ area: +area, x, y, ...pin })
  }
  const named = (kind: 'Object' | 'Item', id: number, english: string): string => {
    const name = db.get(kind, id, kind === 'Object' ? OBJECT.name : ITEM.name)
    return typeof name === 'string' && name ? name : english
  }
  const sold = shops(db, seen)
  for (const id of db.ids.Npc) {
    const flags = db.get('Npc', id, NPC.flags), side = db.get('Npc', id, NPC.friendly), name = db.get('Npc', id, NPC.name), sub = db.get('Npc', id, NPC.sub)
    const layers = servicesOfNpc(id, flags, seen)
    // Someone friendly to no side serves no player.
    if (!layers.length || typeof side !== 'string' || !side || typeof name !== 'string') continue
    const panel = layers.includes('vendors') || layers.includes('trainers'), inside = DUNGEON_TRAINERS[id]
    // Told by the English title, whatever the game's language.
    const title = String(db.get('Npc', id, NPC.sub, true) ?? '')
    const trains = layers.includes('trainers') ? trainerKind(id, title) : undefined, goods = layers.includes('vendors') ? goodsOf(title) : undefined
    const pin = { name, ...(typeof sub === 'string' && sub ? { sub } : {}), layers, side, who: id, ...(panel && { npc: id }), ...(sold.has(id) && { sells: sold.get(id) }), ...(trains && { trains }), ...(goods && { goods }) }
    add('Npc', id, pin)
    // A trainer inside a dungeon, where QuestieDB has no place: on the map of the dungeon only.
    if (inside) pins.push({ area: 0, x: 0, y: 0, ...pin, inside })
  }
  for (const id of db.ids.Object) {
    // Told by the English name, shown in the game's language.
    const english = db.get('Object', id, OBJECT.name, true), found = typeof english === 'string' ? resourceOf(english) : null
    if (!found) continue
    add('Object', id, { name: named('Object', id, english as string), layers: [found.layer], ...(found.kind && { kind: found.kind, need: found.need }) })
  }
  pins.push(...morePlaces(pins, (id, english) => named('Object', id, english)))
  // Every place QuestieDB has for a footlocker is in the table, which has more: its own are not read, so none comes twice.
  for (const [object, english, need, area, ...at] of LOCK_PLACES) {
    const name = named('Object', object, english)
    for (let i = 0; i + 1 < at.length; i += 2) pins.push({ area, x: at[i]!, y: at[i + 1]!, name, layers: ['lockpicking'], kind: english, ...(need && { need }) })
  }
  const poolName = Object.fromEntries(Object.entries(POOL_GROUPS).map(([group, { objects }]) => [group, named('Object', objects[0], POOL_ENGLISH[group as PoolGroup])]))
  // Wreckage and debris come first in the table: a school at the same place is drawn over them.
  for (const [group, area, x, y] of POOLS) pins.push({ area, x, y, name: poolName[group]!, layers: ['fishing'], kind: group })
  const fishName = new Map(Object.entries(FISH).map(([item, english]) => [+item, named('Item', +item, english)]))
  for (const [area, x, y, ...counts] of CATCHES) {
    const caught: NonNullable<FixedPin['caught']> = []
    for (let i = 0; i + 1 < counts.length; i += 2) caught.push([counts[i]!, fishName.get(counts[i]!) ?? '', counts[i + 1]!])
    pins.push({ area: area!, x: x!, y: y!, name: caught.map(([, name]) => name).join(', '), layers: ['fishing'], caught })
  }
  pins.push(...libraryBooks(db))
  return pins
}

/**
 * The library books (shared/library.ts), each where it lies, some in two places. A book is what a quest asks for that a
 * librarian ends and that is begun by the very object the book is taken from: the librarians' other quests are not.
 */
export function libraryBooks(db: Questie): FixedPin[] {
  const pins: FixedPin[] = [], numbers = (v: unknown): number[] => list(v).filter((n): n is number => typeof n === 'number')
  for (const quest of db.ids.Quest) {
    if (!numbers(at(db.get('Quest', quest, QUEST.finishedBy), 1)).some((npc) => LIBRARIANS.includes(npc))) continue
    const from = numbers(at(db.get('Quest', quest, QUEST.startedBy), 2))
    for (const asked of list(at(db.get('Quest', quest, QUEST.objectives), 3))) {
      const item = numbers(asked)[0], name = item !== undefined && db.get('Item', item, ITEM.name)
      if (item === undefined || typeof name !== 'string') continue
      for (const object of numbers(db.get('Item', item, ITEM.objectDrops)).filter((o) => from.includes(o)))
        for (const [area, spots] of Object.entries(db.places('Object', object)))
          // Where QuestieDB has two spots a step apart it is one book.
          spots.forEach(([x, y], i) => spots.slice(0, i).some(([u, v]) => Math.hypot(u - x, v - y) <= SAME_NODE) || pins.push({ area: +area, x, y, name, layers: [], book: { item, quest } }))
    }
  }
  return pins
}

const SAME_NODE = 0.5 // percent of the zone: a place this near one QuestieDB has is that one

/**
 * The ore and herbs of the zones new in Forever that QuestieDB does not have (gather-places.ts), beside those it has
 * (pins): a place near one of the same kind is that one, and an ore near another takes its place, as ores share one.
 */
export function morePlaces(pins: FixedPin[], named: (object: number, english: string) => string, table: typeof GATHER_PLACES = GATHER_PLACES): FixedPin[] {
  const out: FixedPin[] = []
  for (const [object, english, area, ...at] of table) {
    const found = resourceOf(english)
    if (!found) continue
    const { layer, kind, need } = found, name = named(object, english)
    const there = pins.filter((p) => p.area === area && p.layers[0] === layer)
    for (let i = 0; i + 1 < at.length; i += 2) {
      const x = at[i]!, y = at[i + 1]!, near = there.filter((p) => Math.hypot(p.x - x, p.y - y) <= SAME_NODE)
      if (near.some((p) => p.kind === kind)) continue
      const place = (layer === 'ore' && near[0]) || { x, y }
      out.push({ area, x: place.x, y: place.y, name, layers: [layer], ...(kind && { kind, need }) })
    }
  }
  return out
}

/** The English names of the pools, where the player's QuestieDB has none. */
const POOL_ENGLISH: Record<PoolGroup, string> = { oily: 'Oily Blackmouth School', sagefish: 'Sagefish School', wreckage: 'Floating Wreckage', debris: 'Floating Debris', firefin: 'Firefin Snapper School' }

const SPREAD = 4 // percent of a zone's map: two places of one target closer than this are one icon
const ICONS_A_QUEST = 40

/**
 * What Questie would show of the quests of the log, made here for a player without it: where a
 * quest that is done is handed in, and where what an open one still asks for is found. The quests
 * to take are not here: which ones a character may take is Questie's own knowledge.
 */
// ponytail: an objective of the game is matched to QuestieDB's by its kind and its place among
// those of that kind, and the places of a target are thinned by distance, not gathered as Questie
// does. Spells have no icon. Take Questie's own matching if these show wrong.
const OBJECTIVE_KINDS: Record<number, ObjectiveKind> = { 1: 'slay', 2: 'object', 3: 'loot' } // by the game's kind of objective
export function shownFromLog(db: Questie, log: GameQuest[]): QuestieShown {
  type Who = ['Npc' | 'Object', number]
  const numbers = (t: unknown): number[] => list(t).filter((n): n is number => typeof n === 'number')
  const icons: QuestieShown['icons'] = { available: [], turnin: [], objective: [] }
  const active: QuestieShown['active'] = []
  for (const quest of log) {
    const spots: QuestIcon[] = []
    const put = (area: number, x: number, y: number, kind?: ObjectiveKind): void => {
      if (spots.length < ICONS_A_QUEST && !spots.some((s) => s.area === area && Math.hypot(s.x - x, s.y - y) < SPREAD)) spots.push({ quest: quest.id, area, x, y, ...(kind && { kind }) })
    }
    // What each target is there for, by the kind of the objective that asks for it.
    const asked = new Map<string, ObjectiveKind>()
    const stand = (who: Who[]): void => {
      for (const [kind, id] of who) for (const [area, places] of Object.entries(db.places(kind, id))) for (const [x, y] of places) put(+area, x, y, asked.get(`${kind}:${id}`))
    }
    const targets: Who[] = []
    if (quest.done) {
      const by = db.get('Quest', quest.id, QUEST.finishedBy)
      stand([...numbers(at(by, 1)).map((id): Who => ['Npc', id]), ...numbers(at(by, 2)).map((id): Who => ['Object', id])])
      icons.turnin.push(...spots)
    } else {
      const groups = db.get('Quest', quest.id, QUEST.objectives)
      // What each objective of a kind asks for, any of its numbers. A kill credit (the fifth group) is a creature to the game, after the others.
      const asks = (kind: number): number[][] => [...list(at(groups, kind)).map((row) => numbers([at(row, 1)])), ...(kind === 1 ? list(at(groups, 5)).map((row) => numbers(at(row, 1))) : [])]
      const of = (kind: number, id: number): Who[] =>
        kind === 1 ? [['Npc', id]] : kind === 2 ? [['Object', id]] : [...numbers(db.get('Item', id, ITEM.npcDrops)).map((npc): Who => ['Npc', npc]), ...numbers(db.get('Item', id, ITEM.objectDrops)).map((object): Who => ['Object', object])]
      const seen = [0, 0, 0, 0]
      for (const objective of quest.objectives) {
        if (objective.kind < 1 || objective.kind > 3) continue
        const ids = asks(objective.kind)[seen[objective.kind]!++]
        if (!ids || objective.done) continue
        const who = ids.flatMap((id) => of(objective.kind, id))
        for (const [kind, target] of who) asked.set(`${kind}:${target}`, OBJECTIVE_KINDS[objective.kind]!)
        targets.push(...who)
      }
      // The game told no objective QuestieDB knows: everything the quest asks for is shown.
      if (!quest.objectives.some((o) => o.kind >= 1 && o.kind <= 3)) for (const kind of [1, 2, 3]) for (const id of asks(kind).flat()) targets.push(...of(kind, id))
      stand(targets)
      // A place to go to, for a quest that asks for nothing else.
      for (const [area, places] of keyed(at(db.get('Quest', quest.id, QUEST.triggerEnd), 2))) {
        for (const place of list(places)) {
          const [x, y] = numbers(place)
          if (x !== undefined && y !== undefined) put(+area, x, y, 'event')
        }
      }
      icons.objective.push(...spots)
    }
    active.push({ id: quest.id, done: quest.done, targets: [...new Set(targets.map(([kind, id]) => `${kind === 'Npc' ? 'm' : 'o'}_${id}`))] })
  }
  return { icons, active }
}

/** What Questie shows; where its objectives are off, with those of the log the addon sends beside, placed as without Questie. */
export function withLog(db: Questie, shown: QuestieShown): QuestieShown {
  if (!shown.log) return shown
  const told = new Set(shown.log.map((q) => q.id))
  return { ...shown, icons: { ...shown.icons, objective: [...shown.icons.objective.filter((i) => !told.has(i.quest)), ...shownFromLog(db, shown.log).icons.objective] } }
}

/**
 * What Questie shows, with an objective icon on each place of QUEST_STEPS (M15-F30) of a quest of the log Questie shows
 * no objective icon for: where the players of the participation programme do what QuestieDB has with no place. One the
 * game tells done is left out; its kind is not known, so it is the plain dot.
 */
// ponytail: an objective is told done by its place in the game's words (progress), which leave out one with no words; read
// the log's own flags (GameQuest.objectives) if a step ever shows for an objective already done.
export function withSteps(shown: QuestieShown, progress: Record<number, QuestObjective[]> = {}, steps: Record<string, [number, number, number]> = QUEST_STEPS): QuestieShown {
  const shownFor = new Set(shown.icons.objective.map((i) => i.quest)), more: QuestIcon[] = []
  for (const q of shown.active) {
    if (q.done || shownFor.has(q.id)) continue
    for (const [key, [area, x, y]] of Object.entries(steps)) {
      const [quest, nth] = key.split('.').map(Number)
      if (quest === q.id && !progress[q.id]?.[nth! - 1]?.done) more.push({ quest, area, x, y })
    }
  }
  return more.length ? { ...shown, icons: { ...shown.icons, objective: [...shown.icons.objective, ...more] } } : shown
}

/**
 * Whether QuestieDB has this creature, object or quest with a place to show: what the addon's log
 * need not send (gamelog.ts, M15-F14). A quest has one when anything it asks for has one. Ore and herbs
 * grow in many zones: they need a place in the zone they were gathered in, `on` (the entry's map).
 */
export function placed(db: Questie, kind: string, id: number, on?: GameMap): boolean {
  // ponytail: a quest as a whole, not the one objective that moved; the objective's number is in the entry if that is ever needed.
  if (kind === 'quest') return shownFromLog(db, [{ id, done: false, objectives: [] }]).icons.objective.length > 0
  const places = db.places(kind === 'npc' ? 'Npc' : 'Object', id)
  if (kind === 'object' && on?.level === 'zone' && resourceOf(String(db.get('Object', id, OBJECT.name, true) ?? ''))) return (places[on.area]?.length ?? 0) > 0
  return Object.values(places).some((spots) => spots.length > 0)
}

/** How far, in yards, the player may meet an NPC from where QuestieDB has it before it counts as elsewhere (M15-F24). */
const NEAR_NPC = 25

/** Every spot QuestieDB has for an NPC, by zone, in hundredths of the zone: its spawns and every point of its paths. */
export function npcSpots(db: Questie, id: number): Places {
  const out: Places = {}
  for (const [zone, spots] of Object.entries(db.places('Npc', id))) out[zone] = [...spots]
  for (const [zone, paths] of keyed(db.get('Npc', id, NPC.waypoints)))
    for (const path of list(paths))
      for (const p of list(path)) {
        const x = at(p, 1), y = at(p, 2)
        if (typeof x === 'number' && typeof y === 'number' && x > 0) (out[zone] ??= []).push([x, y])
      }
  return out
}

/**
 * Whether QuestieDB has an NPC where the player talked to it, within `near` yards: what the
 * addon's log need not send (M15-F24). place: the entry's map, x and y on it from 0 to 1, and where
 * the game told them the continent and the yards of the world (north, west). An NPC QuestieDB lacks
 * is not where it says. Without the maps, or a place the maps cannot put in the world, it cannot be
 * told: yes, and nothing is sent.
 */
export function metWhereQuestieSays(db: Questie, id: number, place: number[], maps: GameMap[] | null, near = NEAR_NPC): boolean {
  const spots = Object.entries(npcSpots(db, id)).filter(([, list]) => list.length > 0)
  if (spots.length === 0) return false
  if (!maps) return true
  const [map, x, y, continent, north, west] = place
  const on = maps.find((m) => m.id === map)
  const met = north !== undefined && west !== undefined && continent !== undefined
    ? { continent, north, west }
    : on?.rect && x !== undefined && y !== undefined && on.continent !== null ? { continent: on.continent, north: on.rect.maxX - y * (on.rect.maxX - on.rect.minX), west: on.rect.maxY - x * (on.rect.maxY - on.rect.minY) } : null
  if (!met) return true
  let nearest = Infinity
  for (const [zone, list] of spots)
    for (const m of maps.filter((m) => m.area === Number(zone) && m.rect && m.continent === met.continent))
      for (const [sx, sy] of list) nearest = Math.min(nearest, Math.hypot(m.rect!.maxX - (sy / 100) * (m.rect!.maxX - m.rect!.minX) - met.north, m.rect!.maxY - (sx / 100) * (m.rect!.maxY - m.rect!.minY) - met.west))
  // ponytail: a zone of QuestieDB no map of this continent has (another continent, or a map the game lacks) cannot be measured: yes, as above.
  return nearest === Infinity || nearest <= near
}

/** A quest's name as QuestieDB has it. */
const questName = (db: Questie, id: number): string => {
  const name = db.get('Quest', id, QUEST.name)
  return typeof name === 'string' && name ? name : t('app.found.questNumber', { id })
}

/** The areas of the game's own map, each quest by the name its pins have. */
export const gameAreas = (db: Questie, told: GameArea<number>[]): GameArea[] => told.map((a) => ({ ...a, quest: questName(db, a.quest) }))

/** The quests of the log, each by the name its pins carry. */
export function questLog(db: Questie, shown: QuestieShown, progress: Record<number, QuestObjective[]> = {}): LogQuest[] {
  return shown.active.map((q) => {
    const zone = db.get('Quest', q.id, QUEST.zoneOrSort), head = shown.heads?.[q.id]
    const [level, xp] = db.xp.get(q.id) ?? []
    return {
      name: questName(db, q.id),
      done: q.done,
      ...(head && { head }),
      // Under 0 a class, a profession, a holiday: no zone to name it by.
      ...(typeof zone === 'number' && zone > 0 && { zone }),
      ...(level && xp && { level, xp }),
      ...(!q.done && progress[q.id] && { objectives: progress[q.id] }),
    }
  })
}

/**
 * The pins of what Questie shows: one for each icon it holds, on the very spot. Which quests, how
 * many icons and where are Questie's own; QuestieDB gives the names: of the quest, and of who or
 * what stands there.
 */
export function questPins(db: Questie, shown: QuestieShown, money: Map<number, number> = new Map(), progress: Record<number, QuestObjective[]> = {}): QuestPin[] {
  type Who = ['Npc' | 'Object', number]
  const text = (v: unknown, or: string): string => (typeof v === 'string' && v ? v : or)
  const named = ([kind, id]: Who): string => text(db.get(kind, id, kind === 'Npc' ? NPC.name : OBJECT.name), kind === 'Npc' ? 'Someone' : 'Something')
  const numbers = (t: unknown): number[] => list(t).filter((n): n is number => typeof n === 'number')
  // A list of QuestieDB's: creatures first, objects second.
  const both = (t: unknown): Who[] => [...numbers(at(t, 1)).map((id): Who => ['Npc', id]), ...numbers(at(t, 2)).map((id): Who => ['Object', id])]
  // Who a quest is taken from: its givers, and whoever drops or holds a thing that starts it.
  const starters = (quest: number): Who[] => {
    const t = db.get('Quest', quest, QUEST.startedBy)
    const dropped = numbers(at(t, 3)).flatMap((item) => [...numbers(db.get('Item', item, ITEM.npcDrops)).map((id): Who => ['Npc', id]), ...numbers(db.get('Item', item, ITEM.objectDrops)).map((id): Who => ['Object', id])])
    return [...both(t), ...dropped]
  }
  const targets = new Map(
    shown.active.map((q) => [
      q.id,
      q.targets.flatMap((t): Who[] => {
        const m = /^([mo])_(\d+)$/.exec(t)
        return m ? [[m[1] === 'm' ? 'Npc' : 'Object', +m[2]!]] : []
      }),
    ]),
  )
  // Of these, the one nearest to a spot of a zone, and how far (in percent of the zone's map).
  const nearest = (who: Who[], area: number, x: number, y: number): { who: Who; far: number } | null => {
    let best: { who: Who; far: number } | null = null
    for (const w of who) {
      for (const [sx, sy] of db.places(w[0], w[1])[area] ?? []) {
        const far = Math.hypot(sx - x, sy - y)
        if (!best || far < best.far) best = { who: w, far }
      }
    }
    return best
  }

  const pins = new Map<string, QuestPin>()
  // For Wowhead: the quests of each pin by number, and who or what stands there when it is named after them.
  const numbered = new Map<QuestPin, Set<number>>(), standing = new Map<QuestPin, Who>()
  for (const type of ['available', 'turnin', 'objective'] as const) {
    for (const icon of shown.icons[type]) {
      const title = text(db.get('Quest', icon.quest, QUEST.name), t('app.found.questNumber', { id: icon.quest }))
      const level = db.get('Quest', icon.quest, QUEST.level)
      const quest = type === 'available' && typeof level === 'number' && level > 0 ? `[${level}] ${title}` : title
      const who = type === 'available' ? starters(icon.quest) : type === 'turnin' ? both(db.get('Quest', icon.quest, QUEST.finishedBy)) : (targets.get(icon.quest) ?? [])
      // Givers stand on the icon itself. What is to find is gathered by Questie into one icon in
      // the middle of a few: the nearest is the one. An icon Questie moved (to the door of a
      // dungeon, to the zone around a place) is named only when there is no doubt about who.
      const found = nearest(who, icon.area, icon.x, icon.y)
      const name = found && (type === 'objective' || found.far < SAME_SPOT) ? named(found.who) : who.length === 1 ? named(who[0]!) : title
      const key = `${type}:${icon.area}:${icon.x}:${icon.y}`
      const pin = pins.get(key) ?? { type, area: icon.area, x: icon.x, y: icon.y, ...(icon.kind && { kind: icon.kind }), name, quests: [] }
      pins.set(key, pin)
      numbered.set(pin, (numbered.get(pin) ?? new Set()).add(icon.quest))
      const stands = found && (type === 'objective' || found.far < SAME_SPOT) ? found.who : who.length === 1 ? who[0]! : null
      if (stands && !standing.has(pin)) standing.set(pin, stands)
      // Not at an icon Questie moved: nobody stands there.
      if (type !== 'objective' && found && found.far < SAME_SPOT && found.who[0] === 'Npc') pin.who ??= found.who[1]
      if (pin.quests.includes(quest)) continue
      pin.quests.push(quest)
      if (type !== 'objective' && shown.dungeons?.includes(icon.quest)) pin.dungeons = [...(pin.dungeons ?? []), quest]
      const [xpLevel, xp] = db.xp.get(icon.quest) ?? [], copper = money.get(icon.quest)
      const reward: QuestReward = { ...(xp && xpLevel && xpLevel > 0 && { level: xpLevel, xp }), ...(copper && copper > 0 && { copper }) }
      if (reward.xp || reward.copper) pin.rewards = { ...pin.rewards, [quest]: reward }
      // How far it is, as the game words it: on what is still to be done.
      const far = type === 'objective' ? progress[icon.quest] : undefined
      if (far) pin.objectives = { ...pin.objectives, [quest]: far }
    }
  }
  for (const pin of pins.values()) {
    const quests = [...numbered.get(pin)!], stands = standing.get(pin)
    const page = pin.type !== 'objective' && quests.length === 1 ? wowheadOf('quest', quests[0]) : stands && wowheadOf(stands[0] === 'Npc' ? 'npc' : 'object', stands[1])
    if (page) pin.wowhead = page
  }
  return [...pins.values()]
}

// ponytail: the layout of the cache of build 1.60.1.71037 (a header of 24 bytes, then the quest, the size of its record and
// the record, whose 13th number is the money); read the other numbers too if XP is ever taken from the game itself.
const QUEST_CACHE_MAGIC = 'TSQW', QUEST_MONEY = 12
let moneyRead: { file: string; at: number; money: Map<number, number> } | null = null
/**
 * The money each quest gives, in copper, from the game's own cache of the quests it asked the server for
 * (Cache/WDB/<language>/questcache.wdb): only those, so most quests are not in it. Read again when the game writes it.
 */
export function questMoney(gameFolder: string, locale = gameLocale(gameFolder) ?? 'enUS'): Map<number, number> {
  const file = join(gameFolder, '_forever_', 'Cache', 'WDB', locale, 'questcache.wdb')
  let at = 0
  try {
    at = statSync(file).mtimeMs
  } catch {
    return new Map()
  }
  if (moneyRead?.file === file && moneyRead.at === at) return moneyRead.money
  const money = new Map<number, number>()
  try {
    const b = readFileSync(file)
    if (b.toString('latin1', 0, 4) === QUEST_CACHE_MAGIC)
      for (let off = 24; off + 8 <= b.length; ) {
        const id = b.readUInt32LE(off), size = b.readUInt32LE(off + 4)
        if (!size || off + 8 + size > b.length) break
        if (size >= (QUEST_MONEY + 1) * 4 && b.readUInt32LE(off + 8) === id) money.set(id, b.readInt32LE(off + 8 + QUEST_MONEY * 4))
        off += 8 + size
      }
  } catch {
    // a cache being written, or of another layout: no money this time
  }
  moneyRead = { file, at, money }
  return money
}

// What each creature drops, and how many drop each item: QuestieDB has it by item, so it is turned round once.
const turned = new WeakMap<Questie, { by: Map<number, number[]>; droppers: Map<number, number> }>()

/** What a creature drops, from QuestieDB, and which of that and of the items given many others drop too (the loot of a boss, M10-F18). */
export function bossDrops(db: Questie, npc: number, items: number[]): BossDrops {
  let made = turned.get(db)
  if (!made) {
    made = { by: new Map(), droppers: new Map() }
    for (const item of db.ids.Item) {
      const from = list(db.get('Item', item, ITEM.npcDrops)).filter((n): n is number => typeof n === 'number')
      if (from.length) made.droppers.set(item, from.length)
      for (const who of from) (made.by.get(who) ?? made.by.set(who, []).get(who)!).push(item)
    }
    turned.set(db, made)
  }
  const { by, droppers } = made, drops = by.get(npc) ?? []
  return { drops, many: [...new Set([...items, ...drops])].filter((item) => (droppers.get(item) ?? 0) >= MANY) }
}

/** Who sells an item, who drops it and where it is found, from QuestieDB: with a place each, a few of each (the popup of an item, M10-F15). */
export function itemSources(db: Questie, item: number, most = 8): ItemSources {
  const numbers = (t: unknown): number[] => list(t).filter((n): n is number => typeof n === 'number')
  const name = (kind: 'Npc' | 'Object', id: number): string => {
    const n = db.get(kind, id, kind === 'Npc' ? NPC.name : OBJECT.name)
    return typeof n === 'string' ? n : ''
  }
  // Its own zone first when QuestieDB names one, the first place it has otherwise.
  const spot = (kind: 'Npc' | 'Object', id: number): { area: number; x: number; y: number } | null => {
    const places = db.places(kind, id), home = kind === 'Npc' ? db.get('Npc', id, NPC.zone) : undefined
    const area = typeof home === 'number' && places[home]?.length ? String(home) : Object.keys(places).find((a) => places[a]!.length)
    const first = area === undefined ? undefined : places[area]![0]
    return first ? { area: +area!, x: first[0], y: first[1] } : null
  }
  const sold = numbers(db.get('Item', item, ITEM.vendors)).flatMap((npc) => {
    const where = spot('Npc', npc), side = db.get('Npc', npc, NPC.friendly)
    return where && name('Npc', npc) ? [{ npc, name: name('Npc', npc), ...where, ...(typeof side === 'string' && side && { side }) }] : []
  })
  const placed = (kind: 'Npc' | 'Object', ids: number[]): { name: string; area: number }[] =>
    ids.flatMap((id) => {
      const where = spot(kind, id)
      return where && name(kind, id) ? [{ name: name(kind, id), area: where.area }] : []
    }).slice(0, most)
  return { sold, drops: placed('Npc', numbers(db.get('Item', item, ITEM.npcDrops))), found: placed('Object', numbers(db.get('Item', item, ITEM.objectDrops))) }
}
