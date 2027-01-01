// The layers of the map, in the groups the Layers button shows. A layer that is not built yet is
// listed, greyed out: its turn comes with the data that fills it. A layer marked off starts unticked.
import { t } from './i18n'

export const LAYER_GROUPS = [
  { id: 'you', layers: [{ id: 'arrow', built: true }, { id: 'route', built: true }, { id: 'guideline', built: true }, { id: 'mypins', built: true }, { id: 'death', built: true }] },
  {
    id: 'quests',
    layers: [
      { id: 'available', built: true },
      { id: 'turnin', built: true },
      { id: 'objectives', built: true },
      { id: 'lowlevel', built: true }, // not a layer of its own: off, the quests to take that already give less XP are left out
    ],
  },
  {
    id: 'services',
    layers: [
      { id: 'flight', built: true },
      { id: 'inn', built: true },
      { id: 'vendors', built: true },
      { id: 'repair', built: true },
      { id: 'trainers', built: true },
      { id: 'bank', built: true },
      { id: 'auction', built: true },
      { id: 'stable', built: true },
    ],
  },
  {
    id: 'resources',
    layers: [
      { id: 'ore', built: true },
      { id: 'herbs', built: true },
      { id: 'fishing', built: true },
      { id: 'lockpicking', built: true },
    ],
  },
  {
    id: 'world',
    layers: [
      { id: 'zones', built: true },
      { id: 'relief', built: true },
      { id: 'levels', built: true, off: true }, // off until the player ticks it
      { id: 'unexplored', built: true },
      { id: 'caves', built: true },
      { id: 'dungeons', built: true },
      { id: 'exits', built: true },
      { id: 'routes', built: true, off: true }, // off until the player ticks it: a net of lines over the whole continent
      { id: 'vessels', built: true },
      { id: 'books', built: true },
      { id: 'bosses', built: true },
    ],
  },
  { id: 'group', layers: [{ id: 'companions', built: true }] },
] as const

export type LayerId = (typeof LAYER_GROUPS)[number]['layers'][number]['id']
type LayerChoices = Record<LayerId, boolean>
type GroupId = (typeof LAYER_GROUPS)[number]['id']

// The ids are kept in the player's choices: the names shown come from the English file and its languages.
export const layerName = (id: LayerId): string => t(`map.layers.names.${id}`)
export const groupName = (id: GroupId): string => t(`map.layers.groups.${id}`)

/**
 * The player's choices as they were saved, every layer on (or off, if marked so) where nothing readable says otherwise.
 * anew: the layers whose saved choice is left aside, once, when what they start as has changed.
 */
export function layersFrom(saved: string | null, anew: readonly LayerId[] = []): LayerChoices {
  let kept: Record<string, unknown> = {}
  try {
    const read: unknown = JSON.parse(saved ?? '')
    if (typeof read === 'object' && read) kept = read as Record<string, unknown>
  } catch {
    // nothing saved yet, or not ours
  }
  const choices = {} as LayerChoices
  for (const group of LAYER_GROUPS) for (const layer of group.layers) choices[layer.id] = typeof kept[layer.id] === 'boolean' && !anew.includes(layer.id) ?(kept[layer.id] as boolean) : !('off' in layer)
  return choices
}

// Ore, herbs and fishing, character by character: on for a character that has learned the profession (or whose skills are
// not read yet), off for one that has not, unless the player chose otherwise for that character. A choice that
// comes to agree with what the character would have anyway is forgotten, so learning the profession later turns
// the layer on by itself. Lockpicking goes by the class: on for a rogue of any level, off for everyone else and while
// the class is not known. '*' holds a choice for every character: the layers unticked before they were per character.
export type GatherLayer = 'ore' | 'herbs' | 'fishing' | 'lockpicking'
export const GATHER_LAYERS = ['ore', 'herbs', 'fishing', 'lockpicking'] as const satisfies readonly GatherLayer[]
export type GatherChoices = Record<string, Partial<Record<GatherLayer, boolean>>>

/** The choices as saved; the first time, the ore or herbs the player had unticked for all characters stay off for all of them. */
export function gatherFrom(saved: string | null, before: LayerChoices): GatherChoices {
  if (saved === null) {
    const off: Partial<Record<GatherLayer, boolean>> = {}
    for (const layer of GATHER_LAYERS) if (!before[layer]) off[layer] = false
    return Object.keys(off).length ? { '*': off } : {}
  }
  try {
    const read: unknown = JSON.parse(saved)
    if (typeof read === 'object' && read && !Array.isArray(read)) return read as GatherChoices
  } catch {
    // not ours: as if nothing were chosen
  }
  return {}
}

/** What a character has when it has chosen nothing: the choice for all, else the profession. skill: undefined while unread, 0 when not learned (of lockpicking: not a rogue). */
const gatherBase = (choices: GatherChoices, layer: GatherLayer, skill: number | undefined): boolean => choices['*']?.[layer] ?? (layer === 'lockpicking' ? !!skill : skill !== 0)

export const gatherShown = (choices: GatherChoices, who: string, layer: GatherLayer, skill: number | undefined): boolean =>
  choices[who]?.[layer] ?? gatherBase(choices, layer, skill)

/** The choices once the player ticks or unticks a layer for a character: kept only where it differs from what the character would have anyway. */
export function gatherChosen(choices: GatherChoices, who: string, layer: GatherLayer, skill: number | undefined, on: boolean): GatherChoices {
  const mine = { ...choices[who] }
  if (on === gatherBase(choices, layer, skill)) delete mine[layer]
  else mine[layer] = on
  const next = { ...choices }
  if (Object.keys(mine).length) next[who] = mine
  else delete next[who]
  return next
}

/** A character's choices with those that now agree with what it would have anyway left out: a profession learned since. */
export function gatherSettled(choices: GatherChoices, who: string, skill: Partial<Record<GatherLayer, number>>): GatherChoices {
  let next = choices
  for (const layer of GATHER_LAYERS) {
    const chosen = choices[who]?.[layer]
    // Only when it agrees: a new object each time would wake the map's effect again and again.
    if (chosen !== undefined && skill[layer] !== undefined && chosen === gatherBase(next, layer, skill[layer])) next = gatherChosen(next, who, layer, skill[layer], chosen)
  }
  return next
}
