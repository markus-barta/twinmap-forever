// The rows of what a boss drops (shared/loot.ts), with what the player's own QuestieDB adds: for the panel of a boss clicked on
// the map (BossPanel.svelte) and for the bosses of the dungeon one is in (Runs.svelte).
import type { ItemFacts } from '../../shared/items'
import { lootOf, lootRows, type LootRow } from '../../shared/loot'
import { TILES } from './web'

let facts: Promise<ItemFacts | null> | undefined
const factsOf = (): Promise<ItemFacts | null> =>
  (facts ??= fetch(`${TILES}/items.json`)
    .then((r) => (r.ok ? (r.json() as Promise<ItemFacts>) : null))
    .catch(() => null)
    .then((v) => (v || (facts = undefined), v))) // asked again the next time where it did not come

export interface Loot { own: LootRow[]; shared: LootRow[] }

/** Of a boss of a map, by its English name; nothing in them where nothing is known, null where the game's items did not come. */
export async function lootRowsOf(map: number, name: string): Promise<Loot | null> {
  const known = lootOf(map, name)
  if (!known) return { own: [], shared: [] }
  const [items, told] = await Promise.all([factsOf(), window.twinmap.bossDrops(known.npc, [...known.items.keys()])])
  return items && lootRows(known.items, told, items)
}
