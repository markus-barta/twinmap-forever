// api.twinmap.app: where the app sends what a player writes in the Feedback form. Each message
// becomes an issue in a private repository, read by hand. Nothing is kept here: no address of
// the sender, no copy of the message.
//
// What arrives is a stranger's text. It goes into the issue inside a code fence, so nothing in
// it is read as markdown: no mention, no link, no picture.
//
// It also takes the samples of the participation programme: a picture of the minimap inside a
// dungeon with a few figures about it, kept in a bucket that deletes them after twelve months.
// A sample says nothing of who sent it. Each dungeon has its own count for the day, so that many
// players in one dungeon do not take the room of the others; the app asks what is still wanted
// (/want) before it sends anything.
//
// What is taken can be narrowed without publishing this again: a file named rules in the bucket
// (Rules) switches a kind of data off, leaves a dungeon out, or asks for a newer app. The count of
// the day says what was taken and what was refused, and /kept, for us alone, lists and gives what
// is in the bucket.
//
// And it takes the sessions of the addon's log (/log): what the addon wrote down by itself, a kind
// and numbers an entry, read by the app from the game's saved settings. Kept in the same bucket,
// under the same rules as a kind of data of its own, "log".
//
// And the app's own reports of its health (/errors): the lines of its errors and how long its looks at
// the minimap took, with no place and no name. A kind of data of its own too, "errors".
//
// And it takes the scans of the auction houses of the Chinese servers (/auction), from the players who chose to share them:
// checked, stripped to the prices and the time, and left in the bucket of the prices for the hourly Action, which decides
// which one is published (server/prices/cn.ts). Nothing kept says who sent it.
//
// And it answers the live demo of twinmap.app (/character): a character of WoW: Forever by its name, asked of Blizzard's
// API (character.ts). Kept fifteen minutes in Cloudflare's cache and nowhere else, and its name never written to the log.
import { characterOf, hash, whoFrom } from './character.ts'
import { LARGEST_SCAN, scanFrom, waitingKey } from '../prices/scan.ts'

export interface Env {
  INBOX: string // owner/name of the private repository
  GITHUB_TOKEN: string // a secret: may write issues in INBOX and nothing else
  LIMIT: Limit
  SAMPLE_LIMIT: Limit
  SAMPLES: Bucket
  DAILY: string // samples taken in a day, from everyone; 0 takes none
  MAP_DAILY: string // of them, from one dungeon: this many where the app found the place, and as many where it did not
  MAP_PLACED?: string // and from one dungeon, besides those, this many with the true place fresh (placed); none takes none apart
  MAP_ALONE?: string // and of those where the app found the place, no more than this many with no true place beside it (alone); none sets no limit
  LOG_DAILY: string // sessions of the addon's log taken in a day, from everyone; 0 takes none
  ERRORS_DAILY?: string // reports of the app's health taken in a day, from everyone; 0 or none takes none
  PRICES?: Bucket // the bucket behind prices.twinmap.app, where the scans of the Chinese auction houses wait; without it /auction is off
  AUCTION_DAILY?: string // scans of the Chinese auction houses taken in a day, from everyone; 0 or none takes none
  ADMIN_TOKEN?: string // a secret: who has it may list and read the bucket (/kept); without it nobody may
  BNET_CLIENT_ID?: string // the client of Blizzard's API, both secrets; without them /character is off
  BNET_CLIENT_SECRET?: string
  DEMO_ORIGIN?: string // the site whose pages may ask for a character; without it none may
  COUNTER?: { idFromName(name: string): unknown; get(id: any): { fetch(url: string, init: { method: string; body: string }): Promise<Response> } } // the one count of the characters asked of Blizzard
}
interface Limit {
  limit(options: { key: string }): Promise<{ success: boolean }>
}
/** What is used of an R2 bucket. */
interface Bucket {
  get(key: string): Promise<{ text(): Promise<string>; arrayBuffer(): Promise<ArrayBuffer>; customMetadata?: Record<string, string> } | null>
  head(key: string): Promise<unknown | null>
  list(options: { prefix?: string; cursor?: string; limit?: number }): Promise<{ objects: { key: string; size: number }[]; truncated: boolean; cursor?: string }>
  put(key: string, value: string | Uint8Array, options?: { httpMetadata?: { contentType: string }; customMetadata?: Record<string, string> }): Promise<unknown>
  delete(keys: string | string[]): Promise<unknown>
}

const LARGEST = 100_000 // bytes of a request
export const LONGEST = { message: 5000, email: 200, details: 1500, log: 50_000 } as const // characters; an issue holds 65,536

export const LARGEST_SAMPLE = 200_000 // bytes: a minimap cut wider than needed came to 144,000 as a PNG
export const LARGEST_LOG = 200_000 // bytes of a session: LARGEST of the addon's Log.lua, which keeps no more than that

const place = /^-?\d{1,6}(\.\d{1,2})?$/
/** What a sample may say, and nothing else: a name not here is refused. */
/**
 * The dungeons and raids a sample may be of: the maps of app/src/shared/dungeon-pins.ts and new-dungeon-pins.ts (a
 * test keeps them in step), the raids of the old world, and the two raids of Forever, Hyjal Summit (2981) and The
 * Barrow Deeps (3052). A dungeon the game adds is refused until it is here.
 */
export const MAPS = new Set([33, 34, 36, 43, 47, 48, 70, 90, 109, 129, 189, 209, 229, 230, 249, 289, 309, 329, 349, 389, 409, 429, 469, 509, 531, 533, 2959, 2970, 2974, 2981, 2994, 2998, 2999, 3001, 3039, 3052, 3065])
/** How many of each kind one address may have taken in a day: a few runs of a hundred samples, a session an hour, a report every half hour, a scan of an auction house every quarter of an hour (the addon makes no more). The rules may give another number for the samples (address). */
export const BY_ADDRESS = { minimap: 300, log: 50, errors: 100, auction: 100 } as const
/** The most the rules may ask for in a day, whatever they say: a slip of the hand must not fill the bucket. */
export const MOST_A_DAY = 20_000
const FIELDS: Record<string, RegExp> = {
  run: /^[0-9a-f]{16}$/, // drawn anew at each dungeon entered
  n: /^[12]?\d{1,2}$/, // its number in the run, 0 to 299: a run holds a hundred, and the rest is room for a longer one
  map: /^\d{1,5}$/,
  zoom: /^[0-5]$/,
  app: /^\d{1,3}\.\d{1,3}\.\d{1,3}$/,
  build: /^\d{1,3}(\.\d{1,6}){3}$/,
  locale: /^[a-z]{2}[A-Z]{2}$/,
}
/** Where the app put the character and how sure it was: all three, or none when it found no place. */
const FOUND: Record<string, RegExp> = { u: place, v: place, score: /^(0(\.\d{1,4})?|1)$/ }
/** Where the addon found the character from the distances to the flight masters, height included, and how far those miss it: all four, or none from an older app or where the game tells no distance. */
const FAR: Record<string, RegExp> = { x: place, y: place, z: place, r: /^\d{1,3}(\.\d)?$/ }
const tenths = /^\d{1,5}(\.\d)?$/
/** With the place from the flight masters, from an app since M15-F32: its age in seconds, and which locator found it (ours 0, MapUtils 1, Dungeon Maps Navigation 2). Both or neither. */
const FAR_MORE: Record<string, RegExp> = { a: tenths, src: /^[0-2]$/ }
/**
 * How the app was looking, from an app since M15-F32, each said or not: seconds since the first sample of the run, seconds since it
 * last had a place, why it tells none (0 a place, 1 none like enough, 2 one let go), the picture and the width in yards it looked at.
 */
const STATE: Record<string, RegExp> = { t: tenths, lost: tenths, why: /^[0-2]$/, pic: /^\d{1,3}$/, w: /^\d{1,4}$/ }
export const SURE = 0.75 // SURE of app/src/shared/minimap.ts: a likeness under this is a place not found
/** Whether a sample is one where the app found no sure place. */
const lost = (fields: Record<string, string>): boolean => !(Number(fields.score) >= SURE)
/**
 * Whether a sample has the true place, fresh: no older than FAR_AGE and missing by no more than the arrow of the app takes from that
 * locator (farFresh of app/src/main/minimap.ts). Counted apart (MAP_PLACED) while there is room, then as the others.
 */
const MISSES = [1, 2, 4]
const placed = (fields: Record<string, string>): boolean => fields.a !== undefined && Number(fields.a) <= 1.5 && Number(fields.r) <= MISSES[Number(fields.src)]!

/**
 * Whether a sample has a place the app found and no true place at all, fresh or not: nobody can tell whether it is right, so few are
 * enough (MAP_ALONE).
 */
const alone = (fields: Record<string, string>): boolean => !lost(fields) && fields.x === undefined

/** What was taken today: all the samples, for each dungeon those with a place found and those without, the sessions of the log, the scans of auction houses, the bytes of everything, how many from each version of the app, and how many were refused and why. */
interface Counts {
  all: number
  logs: number
  errors: number
  auctions?: number // from the first of the day
  maps: Record<string, number[]> // found, failed and, since M15-F32, placed
  alone: Record<string, number> // for each dungeon, how many of those found have no true place
  bytes: number
  apps: Record<string, number>
  refused: Record<string, number>
}

/**
 * What is switched off without publishing the worker again, in the file rules of the bucket:
 *   { "off": ["minimap"], "maps": [36], "app": "0.14.0", "daily": 9000, "each": { "249": 1500 }, "address": 900 }
 * off: the kinds of data not taken, "minimap", "log", "errors" or "auction" ("*" for all of them); maps: the dungeons not taken, their samples and the bosses and rares of the log alike; app: the
 * oldest version of the app still taken. And the samples of the minimap taken in a day, in place of the worker's own
 * numbers: daily from everyone (DAILY), each from one dungeon, as many with a place found and as many without
 * (MAP_DAILY; a dungeon not named keeps the worker's), address from one address (BY_ADDRESS). No file, or a part
 * left out, switches nothing off and changes no number. A file or a part that cannot be read switches that part off
 * for everyone, and a number that is not a whole number from 0 up takes none: a slip of the hand while closing must
 * not leave it open. Read again once a minute at the most (FRESH): a change holds within a minute.
 *
 * "character" among off switches off the characters of the live demo (/character), and hidden is the list of those never
 * given, each the SHA-256 in hex of "region/name-surname" in small letters ("eu/castor-twinmap"):
 *   { "off": ["character"], "hidden": ["5f0c..."] }
 */
interface Rules {
  off?: unknown
  maps?: unknown
  app?: unknown
  daily?: unknown
  each?: unknown
  address?: unknown
  hidden?: unknown
}
/** A number of the day the rules give in place of the worker's own: none given, the worker's; not a whole number from 0 up, none taken. */
const ruled = (given: unknown, own: number): number => (given === undefined ? own : Number.isInteger(given) && (given as number) >= 0 ? Math.min(given as number, MOST_A_DAY) : 0)
type Kind = 'minimap' | 'log' | 'errors' | 'auction' | 'character'

/** How long the rules, and the count of the day /want answers from, are taken as they were last read. */
const FRESH = 60_000
/**
 * What this copy of the worker keeps of a bucket between requests, in memory and never written: the rules and the count
 * as last read, the refusals not yet written, and how many each address had taken today.
 */
// ponytail: each copy of the worker has its own memory, so an address served by several copies may take a few times
// BY_ADDRESS, and a copy that takes nothing more in the day loses its refusals. A Durable Object counts exactly.
interface Memory { day: string; rules?: { at: number; rules: Rules }; counts?: { at: number; counts: Counts }; refused: Record<string, number>; byAddress: Map<string, number> }
const memories = new WeakMap<Bucket, Memory>()
function memoryOf(env: Env, day: string): Memory {
  let memory = memories.get(env.SAMPLES)
  if (!memory || memory.day !== day) memories.set(env.SAMPLES, (memory = { day, rules: memory?.rules, refused: {}, byAddress: new Map() }))
  return memory
}
/** Forgets the rules and the count read from a bucket: for the tests, which change them by hand. */
export const forget = (bucket: Bucket): void => void Object.assign(memories.get(bucket) ?? {}, { rules: undefined, counts: undefined })

async function rulesOf(env: Env): Promise<Rules> {
  const memory = memoryOf(env, today())
  if (memory.rules && Date.now() - memory.rules.at < FRESH) return memory.rules.rules
  const text = (await (await env.SAMPLES.get('rules'))?.text()) ?? '{}'
  let rules: Rules = { off: '*' }
  try {
    const kept: unknown = JSON.parse(text)
    if (typeof kept === 'object' && kept !== null && !Array.isArray(kept)) rules = kept
  } catch {
    // not ours: everything off
  }
  memory.rules = { at: Date.now(), rules }
  return rules
}
const older = (a: string, b: string): boolean => {
  const x = a.split('.').map(Number), y = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i]! < y[i]!
  return false
}
const REFUSED = { off: 'not taken for now', map: 'not taken from this dungeon', app: 'this version of Twinmap is too old', enough: 'enough samples for today', alone: 'enough places nobody can check for today', address: 'enough from this address for today' } as const
/** Why the rules leave out this kind of data from this version of the app, or null when they do not. map: the dungeon a sample is of; the log is of no dungeon. */
function ruledOut(rules: Rules, kind: Kind, map: string | null, app: string): keyof typeof REFUSED | null {
  const off = rules.off === undefined ? [] : Array.isArray(rules.off) ? rules.off.map(String) : ['*']
  if (off.includes('*') || off.includes(kind)) return 'off'
  if (map !== null && rules.maps !== undefined && (!Array.isArray(rules.maps) || rules.maps.map(String).includes(map))) return 'map'
  if (rules.app !== undefined && (typeof rules.app !== 'string' || !FIELDS.app!.test(rules.app) || older(app, rules.app))) return 'app'
  return null
}
/** The kinds of entry of the log that are of a dungeon, its map their fourth value: the bosses and the rares the app saw in a run. */
const OF_A_DUNGEON = new Set(['boss', 'rare'])
/** A session less the entries of the dungeons the rules leave out; null when nothing is left. A dungeon switched off takes its bosses with it. */
function withoutRuledMaps(session: Session, rules: Rules): string | null {
  const e = session.e.filter((entry) => !OF_A_DUNGEON.has(entry[0] as string) || ruledOut({ maps: rules.maps }, 'log', String(entry[3]), '0.0.0') !== 'map')
  return e.length > 0 ? JSON.stringify({ ...session, e }) : null
}
const today = (): string => new Date().toISOString().slice(0, 10)
/**
 * The count of the day. Read anew before it is written; /want, which writes nothing, may have it as read or written
 * in the last minute. A count that cannot be read for a failure of R2 fails the request: counted from nothing, the
 * next write would put the day's figures back to zero.
 */
async function countsOf(env: Env, day: string, fresh = true): Promise<Counts> {
  const memory = memoryOf(env, day)
  if (!fresh && memory.counts && Date.now() - memory.counts.at < FRESH) return memory.counts.counts
  const text = (await (await env.SAMPLES.get(`count/${day}`))?.text()) ?? 'null'
  let kept: unknown = null
  try {
    kept = JSON.parse(text)
  } catch {
    // not ours: counted from nothing
  }
  if (typeof kept === 'number') kept = { all: kept } // as it was kept before the dungeons had their own counts
  const { all, logs, errors, auctions, maps, alone, bytes, apps, refused } = (typeof kept === 'object' && kept !== null ? kept : {}) as Partial<Counts>
  const table = <T>(value: T | undefined): T => (typeof value === 'object' && value !== null ? value : {}) as T
  const counts = { all: typeof all === 'number' ? all : 0, logs: typeof logs === 'number' ? logs : 0, errors: typeof errors === 'number' ? errors : 0, ...(typeof auctions === 'number' ? { auctions } : {}), maps: table(maps), alone: table(alone), bytes: typeof bytes === 'number' ? bytes : 0, apps: table(apps), refused: table(refused) }
  memory.counts = { at: Date.now(), counts }
  return counts
}
/**
 * One refusal more, and the answer that says why. Nothing is written for it: it goes in the count with the next thing
 * taken, so that a flood of refusals is no flood of writes, each over a count read a moment before.
 */
function refuse(env: Env, why: keyof typeof REFUSED, status = 503): Response {
  const memory = memoryOf(env, today())
  memory.refused[why] = (memory.refused[why] ?? 0) + 1
  return answer(status, REFUSED[why])
}
/** How many of this kind were taken from this address today. */
const fromAddress = (env: Env, address: string, kind: Kind): number => memoryOf(env, today()).byAddress.get(`${kind} ${address}`) ?? 0
/**
 * Keeps what was taken, then counts it, with the refusals not yet written. What is already kept (the app sent it
 * again after its answer was lost) is not kept or counted twice.
 */
async function keep(env: Env, day: string, counts: Counts, address: string, kind: Kind, key: string, value: string | Uint8Array, options: Parameters<Bucket['put']>[2], counted: (counts: Counts) => Counts, bucket = env.SAMPLES): Promise<Response> {
  if (await bucket.head(key)) return answer(201)
  await bucket.put(key, value, options)
  const memory = memoryOf(env, day), refused = { ...counts.refused }
  for (const [why, n] of Object.entries(memory.refused)) refused[why] = (refused[why] ?? 0) + n
  const next = counted({ ...counts, refused })
  await env.SAMPLES.put(`count/${day}`, JSON.stringify(next))
  memory.refused = {}
  memory.counts = { at: Date.now(), counts: next }
  memory.byAddress.set(`${kind} ${address}`, fromAddress(env, address, kind) + 1)
  return answer(201)
}
/** How many more reports of the app's health are taken today. */
const wantedErrors = (counts: Counts, env: Env): number => Math.max(0, Number(env.ERRORS_DAILY ?? 0) - counts.errors) || 0

/** How many more sessions of the log are taken today. */
const wantedLogs = (counts: Counts, env: Env): number => Math.max(0, Number(env.LOG_DAILY) - counts.logs) || 0
/** How many more samples of a dungeon are taken today, of each kind. */
function wanted(counts: Counts, env: Env, rules: Rules, map: string): { found: number; failed: number; placed?: number; alone?: number } {
  const named = rules.each === undefined ? undefined : typeof rules.each === 'object' && rules.each !== null && !Array.isArray(rules.each) ? (rules.each as Record<string, unknown>)[map] : null
  const room = ruled(rules.daily, Number(env.DAILY)) - counts.all, each = ruled(named, Number(env.MAP_DAILY)), [found = 0, failed = 0, apart = 0] = counts.maps[map] ?? []
  const left = (taken: number, most = each): number => Math.max(0, Math.min(room, most - taken)) || 0
  return { found: left(found), failed: left(failed), ...(env.MAP_PLACED !== undefined ? { placed: left(apart, Number(env.MAP_PLACED) || 0) } : {}), ...(env.MAP_ALONE !== undefined ? { alone: Math.min(left(found), left(counts.alone[map] ?? 0, Number(env.MAP_ALONE) || 0)) } : {}) }
}

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]

/** What is kept of a sample, or the reason it is refused. */
// ponytail: only the head of the PNG is read, so the rest may be anything under LARGEST_SAMPLE.
// Nothing here opens a sample; whoever reads them (design/) decodes with care.
export function sampleFor(said: URLSearchParams, bytes: Uint8Array): { key: string; fields: Record<string, string> } | { error: string } {
  const fields = Object.fromEntries(said)
  const of = (names: Record<string, RegExp>): number => Object.keys(names).filter((name) => name in fields).length
  const found = of(FOUND), far = of(FAR), more = of(FAR_MORE), state = of(STATE)
  if ([...said.keys()].length !== Object.keys(fields).length || (found !== 0 && found !== 3) || (far !== 0 && far !== 4) || (more !== 0 && (more !== 2 || !far))) return { error: 'not a sample' }
  if (Object.keys(fields).length !== Object.keys(FIELDS).length + found + far + more + state) return { error: 'not a sample' }
  for (const [name, value] of Object.entries(fields)) if (!(FIELDS[name] ?? FOUND[name] ?? FAR[name] ?? FAR_MORE[name] ?? STATE[name])?.test(value)) return { error: 'not a sample' }
  if (bytes.length < 24 || PNG.some((byte, i) => bytes[i] !== byte)) return { error: 'not a picture' }
  const sizes = new DataView(bytes.buffer, bytes.byteOffset), width = sizes.getUint32(16), height = sizes.getUint32(20)
  if (width !== height || width < 32 || width > 1024) return { error: 'not a minimap' }
  if (!MAPS.has(Number(fields.map))) return { error: 'not a dungeon' }
  return { key: `${fields.run}/${fields.n!.padStart(2, '0')}.png`, fields } // three figures past 99
}

const SAID = ['app', 'build', 'locale'] as const // what the app says of the game a session comes from
/** What the address says of the app and the game, the names of SAID and nothing else; null for anything else. */
function saidFrom(said: URLSearchParams): Record<string, string> | null {
  const fields = Object.fromEntries(said)
  return [...said.keys()].length !== SAID.length || SAID.some((name) => !FIELDS[name]!.test(fields[name] ?? '')) ? null : fields
}
const ENTRY_KIND = /^[a-z]{1,12}$/
/** The one text an entry may hold: a creature's name, in a "name" entry (M15-F24). No control character, no quote, no backslash. */
const CREATURE_NAME = /^[^\p{C}"\\]{1,64}$/u
/**
 * What is kept of a session of the addon's log, or the reason it is refused. A session is
 * { "log": 1, "id": 16 hex digits, "v": version of the addon, "e": entries }, an entry a kind and
 * numbers: nothing else gets in, so no text a player wrote. The one text taken is a creature's name,
 * the game server's own, in an entry ["name", second, creature, name] (M15-F24). What is kept is
 * written anew from what was read.
 */
type Session = { log: 1; id: string; v: string; e: unknown[][] }
export function logFor(said: URLSearchParams, text: string): { key: string; fields: Record<string, string>; session: Session } | { error: string } {
  const fields = saidFrom(said)
  if (!fields) return { error: 'not a log' }
  let read: unknown
  try {
    read = JSON.parse(text)
  } catch {
    return { error: 'not a log' }
  }
  if (typeof read !== 'object' || read === null || Array.isArray(read)) return { error: 'not a log' }
  const { log, id, v, e, ...more } = read as Record<string, unknown>
  if (log !== 1 || Object.keys(more).length > 0 || typeof id !== 'string' || !FIELDS.run!.test(id) || typeof v !== 'string' || !FIELDS.app!.test(v) || !Array.isArray(e) || e.length < 1) return { error: 'not a log' }
  for (const entry of e as unknown[]) {
    if (!Array.isArray(entry) || entry.length < 2 || entry.length > 20 || typeof entry[0] !== 'string' || !ENTRY_KIND.test(entry[0])) return { error: 'not a log' }
    const named = entry[0] === 'name' && entry.length === 4 && typeof entry[3] === 'string' && CREATURE_NAME.test(entry[3])
    if ((named ? entry.slice(1, 3) : entry.slice(1)).some((n) => typeof n !== 'number' || !Number.isFinite(n))) return { error: 'not a log' }
  }
  return { key: `log/${id}.json`, fields, session: { log, id, v, e: e as unknown[][] } }
}

const answer = (status: number, error?: string): Response => Response.json(error ? { error } : { ok: true }, { status })

/** A text as a code block whose fence is longer than any run of backticks inside it. */
export function fenced(text: string): string {
  const fence = '`'.repeat(Math.max(3, ...[...text.matchAll(/`+/g)].map((run) => run[0].length + 1)))
  return `${fence}\n${text}\n${fence}`
}

/** The issue for a message, or the reason it is refused. */
export function issueFor(sent: unknown): { title: string; body: string } | { error: string } {
  if (typeof sent !== 'object' || sent === null) return { error: 'not a message' }
  const part = (name: keyof typeof LONGEST): string | null => {
    const value = (sent as Record<string, unknown>)[name] ?? ''
    return typeof value === 'string' && value.length <= LONGEST[name] ? value.trim() : null
  }
  const message = part('message'), email = part('email'), details = part('details'), log = part('log')
  if (message === null || email === null || details === null || log === null) return { error: 'too long' }
  if (!message) return { error: 'empty message' }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'not an email address' }
  const first = message.split(/\r?\n/)[0]!, chars = [...first] // whole characters, so that an emoji is not cut in two
  return {
    title: chars.length > 80 ? `${chars.slice(0, 77).join('')}...` : first,
    body: [
      fenced(message),
      ...(email ? ['Reply to:', fenced(email)] : []),
      ...(details ? ['Details:', fenced(details)] : []),
      ...(log ? ['Log:', fenced(log)] : []),
    ].join('\n\n'),
  }
}

async function feedback(request: Request, env: Env, address: string): Promise<Response> {
  const { success } = await env.LIMIT.limit({ key: address })
  if (!success) return answer(429, 'too many messages, try again in a minute')
  if (Number(request.headers.get('content-length')) > LARGEST) return answer(413, 'too long')
  const text = await request.text()
  if (text.length > LARGEST) return answer(413, 'too long')
  let sent: unknown
  try {
    sent = JSON.parse(text)
  } catch {
    return answer(400, 'not a message')
  }
  const issue = issueFor(sent)
  if ('error' in issue) return answer(400, issue.error)
  // What went wrong with GitHub is written to the worker's log (its status, never the message), for us to see an
  // expired token before somebody tells us by another route.
  try {
    const made = await fetch(`https://api.github.com/repos/${env.INBOX}/issues`, {
      method: 'POST',
      headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'twinmap-api' },
      body: JSON.stringify(issue),
      signal: AbortSignal.timeout(10_000),
    })
    if (made.ok) return answer(201)
    console.error(`feedback: GitHub answered ${made.status}`)
  } catch (error) {
    console.error(`feedback: GitHub not reached: ${(error as Error).name}`)
  }
  return answer(502, 'the message could not be delivered')
}

/** The picture is the body, what is said of it is in the address: /sample?run=...&n=0&map=36&... */
async function sample(request: Request, env: Env, address: string): Promise<Response> {
  const { success } = await env.SAMPLE_LIMIT.limit({ key: address })
  if (!success) return answer(429, 'too many samples, try again in a minute')
  if (Number(request.headers.get('content-length')) > LARGEST_SAMPLE) return answer(413, 'too large')
  const bytes = new Uint8Array(await request.arrayBuffer())
  if (bytes.length > LARGEST_SAMPLE) return answer(413, 'too large')
  const kept = sampleFor(new URL(request.url).searchParams, bytes)
  if ('error' in kept) return answer(400, kept.error)
  const rules = await rulesOf(env)
  if (fromAddress(env, address, 'minimap') >= ruled(rules.address, BY_ADDRESS.minimap)) return refuse(env, 'address', 429)
  // ponytail: read, then write: two samples at the same instant count as one, so a day may take a
  // few over DAILY. A Durable Object counts exactly, if that ever matters.
  const day = today(), counts = await countsOf(env, day), map = kept.fields.map!, app = kept.fields.app!, want = wanted(counts, env, rules, map)
  const kind = placed(kept.fields) && (want.placed ?? 0) > 0 ? 2 : lost(kept.fields) ? 1 : 0
  const why = ruledOut(rules, 'minimap', map, app) ?? ((want[(['found', 'failed', 'placed'] as const)[kind]] ?? 0) > 0 ? null : 'enough')
  // The app asks before it sends, so a refusal here is rare: an app that did not ask, or a rule changed meanwhile.
  if (why) return refuse(env, why)
  // Let go with a yes: an app from before /want told alone sends them all the same, and at a no it stops, with the rest of its run unsent.
  if (alone(kept.fields) && want.alone === 0) return refuse(env, 'alone', 201)
  return keep(env, day, counts, address, 'minimap', `${day}/${kept.key}`, bytes, { httpMetadata: { contentType: 'image/png' }, customMetadata: kept.fields }, (counts) => {
    const of = [...(counts.maps[map] ?? [0, 0])]
    of[kind] = (of[kind] ?? 0) + 1
    return { ...counts, all: counts.all + 1, maps: { ...counts.maps, [map]: of }, alone: alone(kept.fields) ? { ...counts.alone, [map]: (counts.alone[map] ?? 0) + 1 } : counts.alone, bytes: counts.bytes + bytes.length, apps: { ...counts.apps, [app]: (counts.apps[app] ?? 0) + 1 } }
  })
}

/** The body of a session or a report as text, or the answer that refuses it: too many from this address, or too large. */
async function sentText(request: Request, env: Env, address: string, largest: number, limit = env.SAMPLE_LIMIT): Promise<string | Response> {
  const { success } = await limit.limit({ key: address })
  if (!success) return answer(429, 'too many samples, try again in a minute')
  if (Number(request.headers.get('content-length')) > largest) return answer(413, 'too large')
  const text = await request.text()
  return text.length > largest ? answer(413, 'too large') : text
}

/** The session is the body, what is said of the game it comes from is in the address: /log?app=...&build=...&locale=... A session sent twice is kept once. */
async function log(request: Request, env: Env, address: string): Promise<Response> {
  const text = await sentText(request, env, address, LARGEST_LOG)
  if (typeof text !== 'string') return text
  const kept = logFor(new URL(request.url).searchParams, text)
  if ('error' in kept) return answer(400, kept.error)
  if (fromAddress(env, address, 'log') >= BY_ADDRESS.log) return refuse(env, 'address', 429)
  const day = today(), counts = await countsOf(env, day), app = kept.fields.app!, rules = await rulesOf(env)
  const why = ruledOut(rules, 'log', null, app) ?? (wantedLogs(counts, env) > 0 ? null : 'enough')
  if (why) return refuse(env, why)
  const body = withoutRuledMaps(kept.session, rules)
  // Nothing but the bosses and rares of a dungeon left out: no later send would get it through, so not 503, which
  // the app reads as "try later" and keeps the session at the head of its queue.
  if (body === null) return refuse(env, 'map', 400)
  return keep(env, day, counts, address, 'log', `${day}/${kept.key}`, body, { httpMetadata: { contentType: 'application/json' }, customMetadata: kept.fields }, (counts) => ({ ...counts, logs: counts.logs + 1, bytes: counts.bytes + body.length, apps: { ...counts.apps, [app]: (counts.apps[app] ?? 0) + 1 } }))
}

const MOST_LINES = 20, LONGEST_LINE = 300
const OS = /^(win32|darwin|linux)$/ // as Node names Windows, macOS and Linux
// A folder, as it would be written on Windows or elsewhere: a drive, a share, a home. The app takes them out; one that is still here refuses the report.
const FOLDER = /[A-Za-z]:[\\/]|\\\\|(^|[\s('"=])\/(Users|home|mnt|Volumes|var|tmp|private)\/|[\\/]Users[\\/]/i
/**
 * What is kept of a report of the app's health, or the reason it is refused. The address says
 * app, build and locale, the system the app runs on (os; the apps up to 1.12.0 do not say it) and
 * nothing else; the body is { "id": 16 hex digits drawn anew,
 * "errors": [lines], "looks": n, "failed": n, "ms": [middle, 95 in 100, longest] } and nothing else:
 * at most twenty lines of printable text with no folder in them, whole numbers, and the times only
 * when there were looks.
 */
export function errorsFor(said: URLSearchParams, text: string): { key: string; fields: Record<string, string>; body: string } | { error: string } {
  const os = said.get('os'), game = new URLSearchParams(said)
  game.delete('os')
  const fields = saidFrom(game)
  if (!fields || (os !== null && !OS.test(os))) return { error: 'not a report' }
  if (os !== null) fields.os = os
  let read: unknown
  try {
    read = JSON.parse(text)
  } catch {
    return { error: 'not a report' }
  }
  if (typeof read !== 'object' || read === null || Array.isArray(read)) return { error: 'not a report' }
  const { id, errors, looks, failed, ms, ...more } = read as Record<string, unknown>
  const whole = (n: unknown, most: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= most
  if (Object.keys(more).length > 0 || typeof id !== 'string' || !FIELDS.run!.test(id) || !Array.isArray(errors) || errors.length > MOST_LINES) return { error: 'not a report' }
  if (!whole(looks, 10_000_000) || !whole(failed, looks) || !Array.isArray(ms) || ms.length !== (looks > 0 ? 3 : 0) || !ms.every((n) => whole(n, 600_000))) return { error: 'not a report' }
  for (const line of errors) if (typeof line !== 'string' || line.length < 1 || line.length > LONGEST_LINE || /[\u0000-\u001f\u007f]/.test(line) || FOLDER.test(line)) return { error: 'not a report' }
  if (errors.length === 0 && looks === 0) return { error: 'not a report' }
  return { key: `errors/${id}.json`, fields, body: JSON.stringify({ id, errors, looks, failed, ms }) }
}

/** The report is the body, what is said of the app and the game is in the address: /errors?app=...&build=...&locale=...&os=... A report sent twice is kept once. */
async function errorsReport(request: Request, env: Env, address: string): Promise<Response> {
  const text = await sentText(request, env, address, LARGEST)
  if (typeof text !== 'string') return text
  const kept = errorsFor(new URL(request.url).searchParams, text)
  if ('error' in kept) return answer(400, kept.error)
  if (fromAddress(env, address, 'errors') >= BY_ADDRESS.errors) return refuse(env, 'address', 429)
  const day = today(), counts = await countsOf(env, day), app = kept.fields.app!
  const why = ruledOut(await rulesOf(env), 'errors', null, app) ?? (wantedErrors(counts, env) > 0 ? null : 'enough')
  if (why) return refuse(env, why)
  return keep(env, day, counts, address, 'errors', `${day}/${kept.key}`, kept.body, { httpMetadata: { contentType: 'application/json' }, customMetadata: kept.fields }, (counts) => ({ ...counts, errors: counts.errors + 1, bytes: counts.bytes + kept.body.length, apps: { ...counts.apps, [app]: (counts.apps[app] ?? 0) + 1 } }))
}

/**
 * A scan of a Chinese auction house is the body (scan.ts), the version of the app is in the address: /auction?app=... The
 * time and the prices are kept, under the number of the house; not the version of the addon, nor anything of the sender.
 * Whether its prices are likely is seen by the Action (cn.ts), which has the time to read those before them.
 */
async function auction(request: Request, env: Env, address: string): Promise<Response> {
  if (!env.PRICES) return answer(503, REFUSED.off)
  const app = new URL(request.url).searchParams.get('app') ?? ''
  if (!FIELDS.app!.test(app)) return answer(400, 'not an app')
  // Five a minute, as the messages: a player has a scan for each house, and there are three where one can sell.
  const text = await sentText(request, env, `auction ${address}`, LARGEST_SCAN, env.LIMIT)
  if (typeof text !== 'string') return text
  if (fromAddress(env, address, 'auction') >= BY_ADDRESS.auction) return refuse(env, 'address', 429)
  const scan = scanFrom(text, Date.now())
  if (!scan) return answer(400, 'not a scan')
  const day = today(), counts = await countsOf(env, day)
  const why = ruledOut(await rulesOf(env), 'auction', null, app) ?? (Number(env.AUCTION_DAILY ?? 0) > (counts.auctions ?? 0) ? null : 'enough')
  if (why) return refuse(env, why)
  const index = JSON.parse((await (await env.PRICES.get('prices/cn/index.json'))?.text()) ?? '{"houses":[]}') as { houses: { id: number; snapshot: string }[] }
  const kept = index.houses.find((house) => house.id === scan.house)
  if (kept && Date.parse(kept.snapshot) >= scan.at * 1000) return answer(409, 'not newer than the prices of this house')
  const body = JSON.stringify({ items: scan.items })
  return keep(env, day, counts, address, 'auction', waitingKey(scan.house, scan.at), body, { httpMetadata: { contentType: 'application/json' } }, (counts) => ({ ...counts, auctions: (counts.auctions ?? 0) + 1, bytes: counts.bytes + body.length, apps: { ...counts.apps, [app]: (counts.apps[app] ?? 0) + 1 } }), env.PRICES)
}

/**
 * What is still wanted today from this version of the app, by kind of data:
 * /want?map=36&app=0.14.0 answers { "minimap": { "found": 3, "failed": 100, "placed": 40, "alone": 2 }, "log": { "sessions": 990 } }.
 * A kind that is not in the answer is not wanted at all. Without a map the samples of the minimap,
 * which are of a dungeon, are not answered for. Asked by the app before it sends; nothing is kept of the asking.
 */
async function want(request: Request, env: Env, address: string): Promise<Response> {
  const { success } = await env.SAMPLE_LIMIT.limit({ key: address })
  if (!success) return answer(429, 'too many samples, try again in a minute')
  const asked = new URL(request.url).searchParams, map = asked.get('map'), app = asked.get('app') ?? ''
  if (map !== null && !FIELDS.map!.test(map)) return answer(400, 'not a map')
  if (!FIELDS.app!.test(app)) return answer(400, 'not an app')
  const rules = await rulesOf(env), counts = await countsOf(env, today(), false)
  return Response.json({
    ...(map !== null && MAPS.has(Number(map)) && !ruledOut(rules, 'minimap', map, app) ? { minimap: wanted(counts, env, rules, map) } : {}),
    ...(!ruledOut(rules, 'log', null, app) ? { log: { sessions: wantedLogs(counts, env) } } : {}),
    ...(!ruledOut(rules, 'errors', null, app) ? { errors: { reports: wantedErrors(counts, env) } } : {}),
  })
}

/** How long Cloudflare's cache keeps a character, a name not found, and a character with a part that failed: seconds. */
const KEPT = { found: 900, none: 300, partly: 60 } as const
/** Whoever asks, as the limits count: an address, and of an IPv6 one the network, since one visitor has all of it. */
const visitorOf = (address: string): string => (address.includes(':') ? Array.from({ length: 4 }, (_, i) => address.split('::')[0]!.split(':')[i] || '0').join(':') : address)

/**
 * A character for the live demo, { "region": "eu", "name": "Castor Twinmap" } in the body: never in the address, which
 * logs keep. Not found is said the same whether there is none, its player does not share it, or it is hidden here.
 */
async function character(request: Request, env: Env, address: string): Promise<Response> {
  // This limit is loose and only keeps a flood away from the count below, which is exact and of what goes to Blizzard.
  const { success } = await env.SAMPLE_LIMIT.limit({ key: `character ${address}` })
  if (!success) return answer(429, 'too many characters, try again in a minute')
  if (Number(request.headers.get('content-length')) > 1000) return answer(413, 'too long')
  const text = await request.text()
  if (text.length > 1000) return answer(413, 'too long')
  let asked: unknown = null
  try {
    asked = JSON.parse(text)
  } catch {
    // not a character
  }
  const who = whoFrom(asked)
  if (!who) return answer(400, 'not a character')
  const rules = await rulesOf(env), hidden = rules.hidden ?? []
  if (!env.BNET_CLIENT_ID || !env.BNET_CLIENT_SECRET || !env.COUNTER || !Array.isArray(hidden) || ruledOut({ off: rules.off }, 'character', null, '')) return answer(503, 'off')
  const print = await hash(`${who.region}/${who.slug}`)
  if (hidden.includes(print)) return answer(404, 'not found')

  // The key says nothing of the name: a fingerprint nobody can make without the secret.
  const cache = await caches.open('character'), key = `https://api.twinmap.app/character/${await hash(`${env.BNET_CLIENT_SECRET} ${print}`)}`
  const told = (body: string): Response => (body === 'null' ? answer(404, 'not found') : new Response(body, { headers: { 'content-type': 'application/json' } }))
  const kept = await cache.match(key)
  if (kept) return told(await kept.text())

  const visitor = (await hash(`${env.BNET_CLIENT_SECRET} ${visitorOf(address)}`)).slice(0, 16)
  const over: unknown = await (await env.COUNTER.get(env.COUNTER.idFromName('all')).fetch('https://counter/', { method: 'POST', body: visitor })).json()
  if (over === 'visitor') return answer(429, 'too many characters, try again later')
  if (over !== null) return answer(503, 'try again later')

  const found = await characterOf(env, who)
  if (found === 'later') return answer(503, 'try again later')
  if (found === 'failed') return answer(502, 'Blizzard did not answer')
  const body = JSON.stringify(found.character), seconds = !found.character ? KEPT.none : found.whole ? KEPT.found : KEPT.partly
  await cache.put(key, new Response(body, { headers: { 'cache-control': `max-age=${seconds}` } }))
  return told(body)
}
/** /character as a browser asks for it: only the pages of DEMO_ORIGIN may, and the browser keeps nothing of the answer. */
async function characterAsked(request: Request, env: Env, address: string): Promise<Response> {
  const origin = request.headers.get('origin')
  if (!env.DEMO_ORIGIN || origin !== env.DEMO_ORIGIN) return answer(403, 'not from here')
  const headers = { 'access-control-allow-origin': origin, 'cache-control': 'no-store', vary: 'origin' }
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...headers, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } })
  let response: Response
  try {
    response = request.method === 'POST' ? await character(request, env, address) : answer(405, 'POST only')
  } catch (error) {
    console.error(`character: ${(error as Error).name}`) // its message may hold the address asked, and so the name
    response = answer(502, 'try again later')
  }
  for (const [name, value] of Object.entries(headers)) response.headers.set(name, value)
  return response
}

const same = (a: string, b: string): boolean => {
  let differ = a.length ^ b.length
  for (let i = 0; i < a.length; i++) differ |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1))
  return differ === 0
}
/**
 * For us alone, with the secret: what the bucket holds under a prefix, a thousand at a time
 * (/kept?prefix=2026-11-20/), or one thing of it (/kept?key=...), with what was said of it in the
 * header x-fields. DELETE /kept?prefix=2026-11-20/ throws away what was kept on that day; only a day,
 * so the rules and the counts cannot go with it. To anyone else this path is not there.
 */
async function kept(request: Request, env: Env): Promise<Response> {
  if (!env.ADMIN_TOKEN || !same(request.headers.get('authorization') ?? '', `Bearer ${env.ADMIN_TOKEN}`)) return answer(404, 'not found')
  const asked = new URL(request.url).searchParams, key = asked.get('key')
  if (request.method === 'DELETE') {
    const prefix = asked.get('prefix') ?? ''
    if (!/^\d{4}-\d\d-\d\d\/$/.test(prefix)) return answer(400, 'a day only, as 2026-11-20/')
    let deleted = 0
    for (;;) {
      const keys = (await env.SAMPLES.list({ prefix, limit: 1000 })).objects.map((one) => one.key)
      if (!keys.length) return Response.json({ deleted })
      await env.SAMPLES.delete(keys)
      deleted += keys.length
    }
  }
  if (key !== null) {
    const one = await env.SAMPLES.get(key)
    return one ? new Response(await one.arrayBuffer(), { headers: { 'content-type': 'application/octet-stream', 'x-fields': JSON.stringify(one.customMetadata ?? {}) } }) : answer(404, 'not found')
  }
  const listed = await env.SAMPLES.list({ prefix: asked.get('prefix') ?? '', cursor: asked.get('cursor') ?? undefined, limit: 1000 })
  return Response.json({ keys: listed.objects.map(({ key, size }) => ({ key, size })), cursor: listed.truncated ? listed.cursor : null })
}

export default {
  /** A failure of R2 or of the network inside is answered 500 in JSON, as every other answer, and written to the log. */
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await route(request, env)
    } catch (error) {
      console.error(`${new URL(request.url).pathname}: ${(error as Error).message}`)
      return answer(500, 'try again later')
    }
  },
}
async function route(request: Request, env: Env): Promise<Response> {
  const path = new URL(request.url).pathname
  if (path !== '/feedback' && path !== '/sample' && path !== '/log' && path !== '/errors' && path !== '/auction' && path !== '/want' && path !== '/kept' && path !== '/character') return answer(404, 'not found')
  if (path === '/kept') return request.method === 'GET' || request.method === 'DELETE' ? kept(request, env) : answer(404, 'not found')
  // The address is the key of the limits, kept in memory for the day (BY_ADDRESS) and not written anywhere; the count of
  // the characters keeps a fingerprint of it for an hour (Counter).
  const address = request.headers.get('cf-connecting-ip') ?? 'unknown'
  if (path === '/character') return characterAsked(request, env, address)
  if (path === '/want') return request.method === 'GET' ? want(request, env, address) : answer(405, 'GET only')
  if (request.method !== 'POST') return answer(405, 'POST only')
  return path === '/sample' ? sample(request, env, address) : path === '/log' ? log(request, env, address) : path === '/errors' ? errorsReport(request, env, address) : path === '/auction' ? auction(request, env, address) : feedback(request, env, address)
}
