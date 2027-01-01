// The services, ore, herbs, fishing and footlockers of the whole world for the live demo of the site (demo-fixed.json), made by the
// code the demo is built from: scripts/demo-site.js runs this at every gathering, so the two are never of two versions.
import { fixedPins, openQuestie } from '../src/main/questie'
import { POOL_GROUPS } from '../src/shared/fishing'
import { LOCK_PLACES } from '../src/shared/lock-places'
import { HERBS, ORES, type FixedPin } from '../src/shared/services'
import { TRAINER_KINDS } from '../src/shared/trainers'

const KINDS: Partial<Record<string, object>> = { ore: ORES, herbs: HERBS, fishing: POOL_GROUPS, lockpicking: Object.fromEntries(LOCK_PLACES.map(([, name]) => [name, 1])) }

/** The kinds of the pins that the page does not know, as "layer:kind": it stops at the first one it meets. */
export function unknownKinds(pins: Pick<FixedPin, 'layers' | 'kind' | 'trains'>[]): string[] {
  const unknown = new Set<string>()
  for (const { layers, kind, trains } of pins) {
    if (kind !== undefined && !Object.hasOwn(KINDS[layers[0]!] ?? {}, kind)) unknown.add(`${layers[0]}:${kind}`)
    if (trains !== undefined && !Object.hasOwn(TRAINER_KINDS, trains)) unknown.add(`trainers:${trains}`)
  }
  return [...unknown]
}

/** The pins from the QuestieDB of a game folder, in English as the recorded sessions are. */
export function demoFixed(gameFolder: string): FixedPin[] {
  const db = openQuestie(gameFolder, 'enUS')
  if (!db) throw new Error(`no QuestieDB this code can read in ${gameFolder}`)
  const pins = fixedPins(db), unknown = unknownKinds(pins)
  if (unknown.length) throw new Error(`kinds the page does not know: ${unknown.join(', ')}`)
  for (const layer of Object.keys(KINDS)) if (!pins.some((p) => p.layers[0] === layer && p.kind)) throw new Error(`no ${layer} in the pins`)
  return pins
}
