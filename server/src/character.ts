// A character of WoW: Forever as Blizzard's API tells it, in the shape the live demo reads: the section char of the game
// (app/src/shared/game.ts), the pieces of a sheet (addon/TwinmapForever/Sheet.lua, app/src/shared/sheet.ts), the quests.
// Only what the demo shows leaves here: not the last login, the character's number, its guild, achievements or PvP.
//
// Nothing here writes a name, or anything of a character, to the log: only which part failed and with which status.

export interface Keys {
  BNET_CLIENT_ID?: string
  BNET_CLIENT_SECRET?: string
}
/** Who is asked for: the region, and name and surname as the API's address has them. */
export interface Who {
  region: 'eu' | 'us'
  slug: string
}
type Line = [string, string] | [string, string, string, string]
/** What the demo gets. A part Blizzard did not give is left out, and named in missing. */
export interface Character {
  char: { name: string; level: number; xp?: number; side?: 'A' | 'H'; region: string; rs?: string }
  pieces: {
    who: { name: string; race: string; class?: string; level: number }
    gear?: [number, number, number?, number?, string?][]
    tips?: Record<string, Line[]>
    skills?: [number, number, number][]
    stats?: [string, [string, string, string?][]][]
  }
  /** Blizzard's own addresses of its pictures: the whole character with no ground, and the face. */
  portrait?: { full?: string; face?: string }
  /** The talents taken, by the API's words, not the numbers of the game's trees: name, rank, spell. */
  talents?: [string, number, number][]
  /** The recipes known: the profession's skill line and the recipe's name, not its spell. */
  recipes?: [number, string][]
  /** The quests in the log, and those done. */
  quests?: number[]
  done?: number[]
  missing: string[]
}

const NAME = /^\p{L}{2,24}$/u
/** The character asked for, or null when it is not one: a region other than eu and us, not a name and a surname, anything but letters. */
export function whoFrom(asked: unknown): Who | null {
  if (typeof asked !== 'object' || asked === null) return null
  const { region, name } = asked as Record<string, unknown>
  if ((region !== 'eu' && region !== 'us') || typeof name !== 'string' || name.length > 60) return null
  const words = name.normalize('NFC').trim().split(/[\s-]+/)
  return words.length === 2 && words.every((word) => NAME.test(word)) ? { region, slug: words.join('-').toLowerCase() } : null
}

/** The SHA-256 of a text, in hex. */
export async function hash(text: string): Promise<string> {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

const HOUR = 3_600_000, MINUTE = 60_000
/** Characters asked of Blizzard, not those the cache answered: by one visitor in a minute and in an hour, and by everyone in an hour (nine calls each, of the 36,000 an hour the API allows). */
export const MOST = { minute: 5, hour: 20, all: 1000 } as const
/** What is used of a Durable Object's storage. */
export interface Storage {
  get(key: string): Promise<unknown>
  put(key: string, value: unknown): Promise<void>
  setAlarm(at: number): Promise<void>
  deleteAll(): Promise<void>
}
/**
 * The one count of the characters asked of Blizzard, a Durable Object: one copy for the whole world, where the
 * ratelimits of Cloudflare count loosely and in each place apart. It keeps the times of the last hour, each with the
 * fingerprint of the visitor's address, and nothing of who was asked for; an hour after the last one it is empty.
 */
export class Counter {
  storage: Storage
  constructor(state: { storage: Storage }) {
    this.storage = state.storage
  }
  /** Takes one more for the visitor in the body, or says which limit it is over: null, "visitor" or "all". */
  async fetch(request: Request): Promise<Response> {
    const visitor = await request.text(), now = Date.now()
    const taken = (((await this.storage.get('taken')) ?? []) as [number, string][]).filter(([at]) => at > now - HOUR)
    const own = taken.filter(([, who]) => who === visitor)
    if (own.length >= MOST.hour || own.filter(([at]) => at > now - MINUTE).length >= MOST.minute) return Response.json('visitor')
    if (taken.length >= MOST.all) return Response.json('all')
    await this.storage.put('taken', [...taken, [now, visitor]])
    await this.storage.setAlarm(now + HOUR)
    return Response.json(null)
  }
  async alarm(): Promise<void> {
    await this.storage.deleteAll()
  }
}

/** The token of the client, kept by this copy of the worker until a minute before it ends. */
let token: { value: string; until: number } | null = null
async function bearer(keys: Keys): Promise<string> {
  if (token && Date.now() < token.until) return token.value
  const r = await fetch('https://oauth.battle.net/token', {
    method: 'POST',
    headers: { authorization: `Basic ${btoa(`${keys.BNET_CLIENT_ID}:${keys.BNET_CLIENT_SECRET}`)}` },
    body: new URLSearchParams({ grant_type: 'client_credentials' }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!r.ok) {
    console.error(`character: the token answered ${r.status}`)
    throw new Error('no token')
  }
  const { access_token, expires_in } = (await r.json()) as { access_token: string; expires_in: number }
  token = { value: access_token, until: Date.now() + expires_in * 1000 - MINUTE }
  return access_token
}

/** One page of the character. Asked a second time when Blizzard fails it on its side or the token is no longer good; never at a 429, which asks to stop. */
async function ask(keys: Keys, who: Who, page: string): Promise<{ status: number; json: any }> {
  const url = `https://${who.region}.api.blizzard.com/profile/wow/character/${encodeURIComponent(who.slug)}${page}?namespace=profile-forever-${who.region}&locale=en_US`
  for (let again = true; ; again = false) {
    const authorization = `Bearer ${await bearer(keys)}`
    let status = 0 // the network failed, or what came was no JSON
    try {
      const r = await fetch(url, { headers: { authorization }, signal: AbortSignal.timeout(10_000) })
      if (r.status === 200) return { status: 200, json: await r.json() }
      status = r.status
    } catch {
      // status 0
    }
    if (status === 401) token = null
    if (!again || (status !== 0 && status !== 401 && status < 500)) return { status, json: null }
  }
}

const PAGES = { equipment: '/equipment', portrait: '/character-media', statistics: '/statistics', talents: '/specializations', professions: '/professions', quests: '/quests', done: '/quests/completed' } as const
/**
 * The character, null when there is none (or its player does not share it: Blizzard says the same), "later" when
 * Blizzard asks to wait, "failed" when it does not answer. whole: false when a part failed that may come at the next asking.
 */
export async function characterOf(keys: Keys, who: Who): Promise<{ character: Character | null; whole: boolean } | 'later' | 'failed'> {
  const card = await ask(keys, who, '')
  if (card.status === 404) return { character: null, whole: true }
  if (card.status !== 200) {
    console.error(`character: the card answered ${card.status}`)
    return card.status === 429 ? 'later' : 'failed'
  }
  const parts = await Promise.all(Object.entries(PAGES).map(async ([part, page]) => [part, await ask(keys, who, page)] as const))
  const failed = parts.filter(([, { status }]) => status !== 200 && status !== 404)
  for (const [part, { status }] of failed) console.error(`character: ${part} answered ${status}`)
  if (failed.some(([, { status }]) => status === 429)) return 'later'
  return { character: characterFrom(who.region, card.json, Object.fromEntries(parts.map(([part, { json }]) => [part, json]))), whole: failed.length === 0 }
}

// The game's tokens by the API's numbers. A race not here (Forever's Skyborne) goes by its name, which the app shows as it is.
const RACES: Record<number, string> = { 1: 'Human', 2: 'Orc', 3: 'Dwarf', 4: 'NightElf', 5: 'Scourge', 6: 'Tauren', 7: 'Gnome', 8: 'Troll' }
const CLASSES: Record<number, string> = { 1: 'WARRIOR', 2: 'PALADIN', 3: 'HUNTER', 4: 'ROGUE', 5: 'PRIEST', 7: 'SHAMAN', 8: 'MAGE', 9: 'WARLOCK', 11: 'DRUID' }
/** The game's equipment slots. Ammunition has none in the sheet. */
const SLOTS: Record<string, number> = {
  HEAD: 1, NECK: 2, SHOULDER: 3, SHIRT: 4, CHEST: 5, WAIST: 6, LEGS: 7, FEET: 8, WRIST: 9, HANDS: 10, FINGER_1: 11, FINGER_2: 12,
  TRINKET_1: 13, TRINKET_2: 14, BACK: 15, MAIN_HAND: 16, OFF_HAND: 17, RANGED: 18, TABARD: 19,
}
const QUALITIES: Record<string, string> = { POOR: '9d9d9d', UNCOMMON: '1eff00', RARE: '0070dd', EPIC: 'a335ee', LEGENDARY: 'ff8000', ARTIFACT: 'e6cc80', HEIRLOOM: '00ccff' }
const GREEN = '00ff00', RAISED = '19ff19', GOLD = 'ffd200'

/** What Blizzard said of a character, as the demo reads it. A part that is null, or not as expected, is missing. */
export function characterFrom(region: Who['region'], card: any, parts: Partial<Record<keyof typeof PAGES, any>>): Character {
  const missing: string[] = []
  const read = <T>(part: keyof typeof PAGES, make: (said: any) => T): T | undefined => {
    try {
      if (parts[part]) return make(parts[part])
    } catch {
      // not as expected: missing
    }
    missing.push(part)
    return undefined
  }
  const name = [card.name, card.surname].filter(Boolean).join(' '), level: number = card.level
  const items = read('equipment', (said) => (said.equipped_items as any[]).filter((item) => SLOTS[item.slot.type]).map((item) => ({ item, slot: SLOTS[item.slot.type]!, key: keyOf(item) })))
  const professions = read('professions', (said) => [...(said.primaries ?? []), ...(said.secondaries ?? [])].map((p: any) => ({ line: p.profession.id as number, tier: p.tiers?.at(-1) ?? {} })))
  const worn = new Set(items?.map(({ slot }) => slot))
  return {
    char: {
      name,
      level,
      ...(typeof card.experience === 'number' && { xp: card.experience }),
      ...(card.faction?.type === 'ALLIANCE' ? { side: 'A' as const } : card.faction?.type === 'HORDE' ? { side: 'H' as const } : {}),
      region: region.toUpperCase(),
      ...(card.ruleset?.name && { rs: card.ruleset.name }),
    },
    pieces: {
      who: { name, race: RACES[card.race?.id] ?? String(card.race?.name ?? '').replace(/\s/g, ''), class: CLASSES[card.character_class?.id], level },
      ...(items && {
        gear: items
          .map(({ item, slot, key }): NonNullable<Character['pieces']['gear']>[number] => {
            const [now, most] = durability(item)
            return key !== `item:${item.item.id}` ? [slot, item.item.id, now ?? 0, most ?? 0, key] : most ? [slot, item.item.id, now, most] : [slot, item.item.id]
          })
          .sort((a, b) => a[0] - b[0]),
        tips: Object.fromEntries(items.map(({ item, key }) => [key, tipOf(item)])),
      }),
      skills: professions?.map(({ line, tier }) => [line, tier.skill_points ?? 0, tier.max_skill_points ?? 0]),
      stats: read('statistics', (said) => statsFrom(said, level, worn)),
    },
    portrait: read('portrait', (said) => {
      const at = (key: string): string | undefined => said.assets.find((a: any) => a.key === key && String(a.value).startsWith('https://render.worldofwarcraft.com/'))?.value
      return { full: at('main-raw'), face: at('avatar') }
    }),
    talents: read('talents', (said) =>
      ((said.specialization_groups ?? []) as any[])
        .filter((group) => group.is_active)
        .flatMap((group) => (group.specializations ?? []).flatMap((tab: any) => (tab.talents ?? []).map((t: any): [string, number, number] => [t.talent.name, t.talent_rank, t.spell_tooltip?.spell?.id ?? 0]))),
    ),
    recipes: professions?.flatMap(({ line, tier }) => (tier.known_recipes ?? []).map((r: any): [number, string] => [line, r.name])),
    quests: read('quests', (said) => (said.in_progress ?? []).map((q: any) => q.id)),
    done: read('done', (said) => (said.quests ?? []).map((q: any) => q.id)),
    missing,
  }
}

/** An item's key as the sheet writes it, from its link: its number, the enchant, and at their places how many bonuses and which. */
function keyOf(item: any): string {
  const enchant = item.enchantments?.find((e: any) => e.enchantment_slot?.type === 'PERMANENT')?.enchantment_id ?? '', bonus: number[] = item.bonus_list ?? []
  return ['item', item.item.id, enchant, ...Array(10).fill(''), ...(bonus.length ? [bonus.length, ...bonus] : [])].join(':').replace(/:+$/, '')
}
/** Now and at most, from "Durability 30 / 50": the API gives the second only in the words. */
const durability = (item: any): number[] => (/(\d+) \/ (\d+)$/.exec(item.durability?.display_string ?? '')?.slice(1) ?? []).map(Number)

/** The lines of an item's tooltip, in the game's order. A bonus the game words in full ("Equip: Increases...") comes as the API has it ("+6 Spell Damage"). */
function tipOf(item: any): Line[] {
  const lines: Line[] = [], add = (left?: string, color = '', right?: string): unknown => left && lines.push(right ? [left, color, right, ''] : [left, color])
  add(item.name, QUALITIES[item.quality?.type])
  if (item.binding) add('Soulbound') // what is worn is bound already
  add(item.unique_equipped)
  add(item.inventory_type?.name, '', item.is_subclass_hidden ? undefined : item.item_subclass?.name)
  add(item.weapon?.damage?.display_string, '', item.weapon?.attack_speed?.display_string)
  add(item.weapon?.dps?.display_string)
  add(item.armor?.display?.display_string)
  for (const stat of [...(item.stats ?? [])].sort((a: any, b: any) => Number(a.is_equip_bonus ?? false) - Number(b.is_equip_bonus ?? false))) add(stat.display?.display_string, stat.is_equip_bonus ? GREEN : '')
  for (const spell of item.spells ?? []) add(spell.description, GREEN)
  for (const enchant of item.enchantments ?? []) add(enchant.display_string, GREEN)
  add(item.durability?.display_string)
  add(item.requirements?.level?.display_string)
  add(item.requirements?.playable_classes?.display_string)
  add(item.description && `"${item.description}"`, GOLD)
  return lines
}

/** The statistics as the game's character window lists them: its headings, its words, a value raised above its base in green, a line it hides at nothing left out. */
function statsFrom(said: any, level: number, worn: Set<number>): NonNullable<Character['pieces']['stats']> {
  type Row = [string, string, string?]
  const whole = (n: number): string => Math.round(n).toLocaleString('en-US'), percent = (n: number): string => `${n.toFixed(1)}%`
  const raised = (label: string, of: { base: number; effective: number }): Row => (of.effective > of.base ? [label, whole(of.effective), RAISED] : [label, whole(of.effective)])
  const damage = (label: string, hand: string): Row => [label, `${Math.max(1, Math.floor(said[`${hand}_damage_min`]))} - ${Math.max(1, Math.ceil(said[`${hand}_damage_max`]))}`]
  const some = (label: string, n: number, words = percent): Row[] => (n > 0 ? [[label, words(n)]] : [])
  const most = (what: string): number => Math.max(...['melee', 'ranged', 'spell'].map((how) => said[`${how}_${what}`]?.value ?? 0))
  return [
    ['General', [['Health', whole(said.health)], [said.power_type.name, whole(said.power)], ['Movement Speed', `${Math.round(said.movement_speed)}%`]]],
    ['Primary Attributes', ['Strength', 'Agility', 'Stamina', 'Intellect', 'Spirit'].map((label) => raised(label, said[label.toLowerCase()]))],
    ['Weapons', [damage('Main Hand', 'main_hand'), ...(worn.has(17) && said.off_hand_damage_max > 0 ? [damage('Off Hand', 'off_hand')] : []), ...(worn.has(18) && said.ranged_damage_max > 0 ? [damage('Ranged', 'ranged')] : []), ['Attack Power', whole(said.attack_power)]]],
    ['Modifiers', [...some('Hit Chance', most('hit')), ...some('Critical Strike', most('crit')), ...some('Haste', most('haste')), ...some('Spell Damage', said.spell_power, whole), ...some('Spell Healing', said.spell_healing, whole)]],
    ['Defense', [['Defense', `${said.defense.effective} / ${level * 5}`], ...some('Dodge', said.dodge.value), ...some('Parry', said.parry.value), ...some('Block', said.block.value), raised('Armor', said.armor)]],
    ['Resistance', ['Arcane', 'Fire', 'Frost', 'Nature', 'Shadow'].map((school): Row => [school, whole(said[`${school.toLowerCase()}_resistance`].effective)])],
  ]
}
