// My auctions undercut (M26-F9): at every new listing, the characters' auctions at its house that have a cheaper lot
// below become an alert already met (main/alerts.ts), each auction once: it shows in Alerts and in Now, and the game
// says it to its character. Asked or not by the player ("Tell me, and in game"), kept with the auctions told in a file.
import { readFileSync } from 'node:fs'
import { writeAtomic } from './atomic'
import { auctionsAt, myAuctions, standing } from '../shared/ah-auctions'
import type { Listing } from '../shared/ah'
import type { Sheets } from '../shared/sheet'

type Kept = { on: boolean; told: number[] }

export function startUndercut(file: string, sheets: () => Sheets, name: (item: number) => string, alert: (asked: object, listing: Listing) => void): { on: (set?: unknown) => boolean; check: (listing: Listing | null) => void } {
  let kept: Kept = { on: true, told: [] }
  try {
    const read = JSON.parse(readFileSync(file, 'utf8')) as Partial<Kept>
    kept = { on: read.on !== false, told: Array.isArray(read.told) ? read.told.filter((id) => Number.isInteger(id)) : [] }
  } catch {
    // never asked: on
  }
  const keep = (): void => {
    try {
      writeAtomic(file, JSON.stringify(kept))
    } catch {
      // kept for this run only
    }
  }
  return {
    on(set) {
      if (typeof set === 'boolean' && set !== kept.on) {
        kept = { ...kept, on: set }
        keep()
      }
      return kept.on
    },
    check(listing) {
      if (!listing || !kept.on) return
      const all = myAuctions(sheets()).auctions, told = new Set(kept.told)
      for (const a of auctionsAt(all, listing)) {
        if (told.has(a.id) || standing(a, listing).again === null) continue
        told.add(a.id)
        alert({ who: a.who, region: a.region, house: a.house, item: a.item, key: a.key.includes(':') || listing.items[a.key] ? a.key : null, name: name(a.item), when: 'below', price: a.each, game: true, auction: a.id }, listing)
      }
      // Only the auctions still read are remembered: the others have ended.
      const now = all.map((a) => a.id).filter((id) => told.has(id))
      if (now.join() !== kept.told.join()) {
        kept = { ...kept, told: now }
        keep()
      }
    },
  }
}
