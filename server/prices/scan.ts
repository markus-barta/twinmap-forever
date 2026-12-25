// A scan of an auction house of the Chinese servers, as the addon writes it (addon/TwinmapForever/Auction.lua) and the app
// sends it to api.twinmap.app/auction. Read and checked here for the Worker that takes it (server/src/index.ts) and for
// the Action that makes the prices of it (cn.ts). Nothing of Node is used: the Worker has none.
//   {"scan":1,"v":"1.12.0","at":seconds,"region":"CN","rs":"普通","side":"A","items":"6567 0:100,3 12718:250,2;2589 0:12,400"}
import type { Listing } from './prices.ts'

export const LARGEST_SCAN = 1_000_000 // characters: LARGEST of Auction.lua, which keeps no more for all the houses together
/** The fewest kinds of item a scan may have: the smallest house of any region has 520 (Blackwater in Korea, 23 December 2026). */
export const FEWEST = 300
const AHEAD = 5 * 60 // seconds a scan may be ahead of our clock
const OLDEST = 7 * 86_400 // seconds: the player may open Twinmap days after the scan; past a week its prices help nobody

/** The house of each ruleset (its names in the game, in small letters) and side: RULESETS and HOUSES of app/src/shared/ah.ts, which a test keeps in step. */
const RULESETS: [names: string[], houses: Record<string, number>][] = [
  [['normal', 'обычный', '일반', '普通'], { A: 111, H: 114, N: 117 }],
  [['pvp', 'jcj', 'jxj'], { A: 110, H: 113, N: 116 }],
  [['roleplay', 'juego de rol', 'interpretação', 'rollenspiel', 'jeu de rôle', 'ролевая игра', '롤플레이', '角色扮演'], { A: 119, H: 120, N: 121 }],
  [['roleplay pvp', 'juego de rol jcj', 'interpretação e jxj', 'rollenspiel (pvp)', 'jeu de rôle jcj', 'ролевая игра с pvp', '롤플레이 pvp', '角色扮演pvp'], { A: 123, H: 124, N: 125 }],
]
const SIDE: Record<string, string> = { A: 'Alliance', H: 'Horde', N: 'Blackwater' }
/** The houses by number, with the names Blizzard's API gives them in the other regions. */
export const HOUSES = new Map(RULESETS.flatMap(([, houses]) => Object.entries(houses).map(([side, id]) => [id, `${SIDE[side]} Auction House`] as const)))
export function houseOf(rs: unknown, side: unknown): number | null {
  if (typeof rs !== 'string' || typeof side !== 'string' || !Object.hasOwn(SIDE, side)) return null
  const name = rs.trim().toLowerCase()
  return RULESETS.find(([names]) => names.includes(name))?.[1][side] ?? null
}

// An item and its kinds. A price has 11 figures at most, 10 million gold; none is zero.
const ITEM = /^[1-9]\d{0,6}(?: (?:0|[1-9]\d{0,6}):[1-9]\d{0,10},[1-9]\d{0,8})+$/

/** A scan with every part of it checked, or null. The items stay as text: the Worker has 10 ms for a request, and making a listing of 32,000 kinds takes more. */
export function scanFrom(text: string, now: number): { house: number; at: number; items: string } | null {
  let read: unknown
  try {
    read = JSON.parse(text)
  } catch {
    return null
  }
  if (typeof read !== 'object' || read === null || Array.isArray(read)) return null
  const { scan, v, at, region, rs, side, items, ...more } = read as Record<string, unknown>
  if (scan !== 1 || Object.keys(more).length > 0 || typeof v !== 'string' || !/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v) || region !== 'CN') return null
  if (!Number.isInteger(at) || (at as number) > now / 1000 + AHEAD || (at as number) < now / 1000 - OLDEST) return null
  const house = houseOf(rs, side)
  if (!house || typeof items !== 'string' || !items.split(';').every((item) => ITEM.test(item)) || items.split(',').length <= FEWEST) return null
  return { house, at: at as number, items }
}

/** Where a scan waits for the Action. Made of two numbers: nothing the sender wrote is in it. */
export const waitingKey = (house: number, at: number): string => `prices/cn/${house}/scans/${at}.json`

/** The items of a scan as a listing: of each kind the lowest price, and all that is on sale at it. null when a kind is there twice. */
export function listingOfScan(items: string): Listing | null {
  const out: Listing = {}
  for (const text of items.split(';')) {
    const [item, ...kinds] = text.split(' ')
    for (const kind of kinds) {
      const [bonus, price, count] = kind.split(/[:,]/)
      const key = bonus === '0' ? item! : `${item}:${bonus}`
      if (out[key]) return null
      out[key] = [[Number(price), Number(count)]]
    }
  }
  return out
}
