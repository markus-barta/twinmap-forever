// My auctions (M26-F9): the auctions of every character, as the addon read them when the auction house was last open
// (the sheet's piece "auctions", Sheet.lua), against the prices of the house: the lowest, or undercut by cheaper lots.
import { houseNumber, houseOf, keyOfLink, type Listing } from './ah'
import type { Sheets } from './sheet'

export interface MyAuction {
  who: string
  /** The game's number of the auction. */
  id: number
  item: number
  /** Its key in the listing: of its kind when the game gave its link, else of the item alone. */
  key: string
  n: number
  /** Price of one, rounded as the bucket rounds a lot (server/prices). */
  each: number
  /** When it ends and when the addon read it (ms). */
  ends: number
  read: number
  region: string
  house: number
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0

/** When the addon read a character's auctions at a house, even none. */
export type AuctionsRead = Pick<MyAuction, 'who' | 'read' | 'region' | 'house'>

/** Every character's auctions, at every house it was read at, and when each house was read. */
export function myAuctions(sheets: Sheets): { auctions: MyAuction[]; reads: AuctionsRead[] } {
  const out: MyAuction[] = [], reads: AuctionsRead[] = []
  for (const [who, sheet] of Object.entries(sheets)) {
    const piece = sheet.pieces.auctions
    if (!isObject(piece)) continue
    for (const read of Object.values(piece)) {
      if (!isObject(read) || !whole(read.at) || !Array.isArray(read.a)) continue
      const house = houseOf(isObject(read.h) ? read.h : null)
      if (!house) continue
      reads.push({ who, read: read.at * 1000, region: house.region, house: houseNumber(house) })
      for (const a of read.a) {
        if (!Array.isArray(a)) continue
        const [id, item, n, buyout, secs, link] = a as unknown[]
        if (!whole(id) || !whole(item) || !item || !whole(n) || !n || !whole(buyout) || !buyout || !whole(secs)) continue
        out.push({ who, id, item, key: keyOfLink(item, link), n, each: Math.round(buyout / n), ends: (read.at + secs) * 1000, read: read.at * 1000, region: house.region, house: houseNumber(house) })
      }
    }
  }
  return { auctions: out, reads }
}

export interface Standing {
  /** The lowest price of one now; undefined when none is on sale (put up after the prices were taken). */
  lowest: number | undefined
  /** The lots cheaper than this auction, cheapest first, and how many pieces in them. */
  below: [number, number][]
  pieces: number
  /** One copper under the lowest, to be the lowest again; null when it is the lowest. */
  again: number | null
}

/** Where an auction stands in a listing: its kind's lots, or every kind of its item when the game gave no link. */
export function standing(a: Pick<MyAuction, 'item' | 'key' | 'each'>, listing: Listing): Standing {
  const keys = a.key.includes(':') || listing.items[a.key] ? [a.key] : Object.keys(listing.items).filter((k) => k.startsWith(`${a.item}:`))
  const lots = keys.flatMap((k) => listing.items[k] ?? []).sort((x, y) => x[0] - y[0])
  const below = lots.filter(([p]) => p < a.each)
  return { lowest: lots[0]?.[0], below, pieces: below.reduce((n, [, q]) => n + q, 0), again: below.length ? lots[0]![0] - 1 : null }
}

/** The auctions of the house of a listing, still on sale when its prices were taken. */
export const auctionsAt = <T extends AuctionsRead & { ends?: number }>(all: T[], listing: Listing): T[] =>
  all.filter((a) => a.region === listing.region.toUpperCase() && a.house === listing.house && (a.ends === undefined || a.ends > Date.parse(listing.snapshot)))
