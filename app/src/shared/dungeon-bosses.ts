// The bosses of the dungeon or raid the character is in, for the block that lists them (M10-F22, renderer/src/Runs.svelte).
import { BOSS_FACES } from './boss-faces'
import { BOSS_LOOT } from './boss-loot'
import { DUNGEON_PINS } from './dungeon-pins'
import { DUNGEON_ROUTES } from './dungeon-routes'
import { creaturesOf, nameOfBoss, RARE_BOSSES } from './inside'
import { MORE_BOSS_PINS } from './more-boss-pins'
import { NEW_DUNGEON_PINS } from './new-dungeon-pins'

/** The bosses of a dungeon, or of one of its wings, by their English names; rare: one that is not there in every run. */
export interface Wing { place: string; bosses: { name: string; rare: boolean }[] }

/**
 * The bosses of a map, as its skulls have them, wing by wing; where the map has none (the old raids) those of its usual way
 * through, else those the loot is known of. One that is only a creature of another's fight is left out: Sneed's Shredder is
 * Sneed. Empty for a map of no bosses known.
 */
export function bossesOn(map: number): Wing[] {
  const wings = [...DUNGEON_PINS, ...NEW_DUNGEON_PINS].filter((d) => d.map === map).map((d) => ({ place: d.name, bounds: d.bounds, names: d.bosses.map(([name]) => name) }))
  const more = MORE_BOSS_PINS.filter(([on]) => on === map)
  if (!wings.length) {
    const way = DUNGEON_ROUTES.filter((r) => r.map === map).flatMap((r) => r.stops.map(([, name]) => name))
    wings.push({ place: '', bounds: [0, 0, 0, 0], names: way.length ? way : more.length ? [] : (BOSS_LOOT[map] ?? []).map(([name]) => name) })
  }
  for (const [, name, u, v] of more) (wings.find(({ bounds: [u1, v1, u2, v2] }) => u >= u1 && u <= u2 && v >= v1 && v <= v2) ?? wings.at(-1)!).names.push(name)
  const all = wings.flatMap((w) => w.names), of = new Set(all.flatMap(creaturesOf)), seen = new Set<string>()
  return wings.map(({ place, names }) => ({
    place,
    bosses: names.filter((name) => { const n = nameOfBoss(name); return !of.has(n) && !seen.has(n) && !!seen.add(n) }).map((name) => ({ name, rare: RARE_BOSSES.has(nameOfBoss(name)) })),
  })).filter((w) => w.bosses.length)
}

/** How many of them are killed, and of how many: the rare ones, which may not be there, do not count. killed: as killedIn has it. */
export function bossesDone(wings: Wing[], killed: Set<string>): { killed: number; all: number } {
  const sure = wings.flatMap((w) => w.bosses).filter((b) => !b.rare)
  return { killed: sure.filter((b) => killed.has(nameOfBoss(b.name))).length, all: sure.length }
}

const FACES = new Map(Object.entries(BOSS_FACES).map(([name, face]) => [nameOfBoss(name), face]))
/** Where the portrait of a boss is, under the folder of the pictures: Blizzard's own, or the one drawn from its look; null for one of neither. */
export function facePath(name: string): string | null {
  const face = FACES.get(nameOfBoss(name))
  return face ? (face > 0 ? `pictures/${face}.png` : `faces/${-face}.png`) : null
}
