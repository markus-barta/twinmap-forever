// The pack of icons the player chose for the quest pins of the map, in Settings > Appearance (M21-F4, shared/packs.ts).
// Kept by this window, as the arrow is: a phone chooses its own. A picture of a pack is asked the first time a pin
// needs it; until it came, and where it never comes (no game, no Questie), the pin is ours.
import { PACK_ICONS, PACKS, type Pack } from '../../shared/packs'
import { questListFrom, type QuestList } from '../../shared/now'
import { ICON_SIZES } from './look'
import { pin, pinSize, type PinName } from './marks'
import { TILES } from './web'

const kept = localStorage.getItem('icon-pack') as Pack | null
export const packs = $state({ chosen: kept && PACKS.includes(kept) ? kept : ('twinmap' as Pack), came: {} as Record<string, true> })

export function setPack(to: Pack): void {
  packs.chosen = to
  localStorage.setItem('icon-pack', to)
}

// How large the icons of the map are, of each as it was drawn: the quests', the services', ore, herbs and fishing, the marks
// of other addons, the doors, the docks and the books. Not the bosses, whose names hang under them, nor the player's own
// pins. Kept by this window, as the pack is.
const keptSize = Number(localStorage.getItem('icon-size'))
export const icons = $state({ size: ICON_SIZES.includes(keptSize) ? keptSize : 1 })
export function setIconSize(to: number): void {
  icons.size = to
  localStorage.setItem('icon-size', String(to))
}
/** An icon of so many px as it was drawn, in the px the player chose. */
export const sized = (px: number): number => Math.round(px * icons.size)

// The objectives as icons, as areas in the style of the game's map (M21-F5), or as the areas of the game itself, where the addon tells them: kept by this window, as the pack is.
export const objectiveLooks = ['icons', 'areas', 'game'] as const
export const objectives = $state({ look: objectiveLooks.find((look) => look === localStorage.getItem('objective-look')) ?? 'icons', tips: localStorage.getItem('objective-tips') === '1', list: localStorage.getItem('objective-list') === '1' })
/** How far the quests are, off until asked for: tips, in what shows on hover over one; list, its objectives under each quest of the list. */
export function setObjectiveProgress(where: 'tips' | 'list', on: boolean): void {
  objectives[where] = on
  localStorage.setItem(`objective-${where}`, on ? '1' : '0')
}
export function setObjectiveLook(to: (typeof objectiveLooks)[number]): void {
  objectives.look = to
  localStorage.setItem('objective-look', to)
}

// What the list of quests shows and in which order (Now.svelte, M9-F10): kept by this window, as the pack is.
export const questList = $state(questListFrom(localStorage.getItem('quest-list')))
export function setQuestList(to: Partial<QuestList>): void {
  Object.assign(questList, to)
  localStorage.setItem('quest-list', JSON.stringify(questList))
}

// The 2D map drawn from the minimap's pictures (our tiles) or as the game's own map (M21-F6, main/parchment.ts): kept by
// this window, as the pack is.
export const mapLooks = ['tiles', 'parchment'] as const
export const mapLook = $state({ look: localStorage.getItem('map-look') === 'parchment' ? 'parchment' : ('tiles' as (typeof mapLooks)[number]) })
export function setMapLook(to: (typeof mapLooks)[number]): void {
  mapLook.look = to
  localStorage.setItem('map-look', to)
}

const asked = new Set<string>()
/** Whether the picture at this address came; the first time, it is asked for. */
function came(url: string): boolean {
  if (!asked.has(url)) {
    asked.add(url)
    const picture = new Image()
    // A picture the game did not have comes as an empty one of a pixel (main/index.ts): not come.
    picture.onload = () => {
      if (picture.naturalWidth > 1) packs.came[url] = true
    }
    picture.src = url
  }
  return packs.came[url] === true
}
const urlOf = (pack: Exclude<Pack, 'twinmap'>, name: string): string => `${TILES}/${pack === 'game' ? 'icons' : 'questie'}/${name}.png`

/** Whether Questie's pack can be offered: its pictures are in the player's AddOns. */
export const questieHere = (): boolean => came(urlOf('questie', PACK_ICONS.questie.quest!))

// A pack's pictures are drawn a little larger than our pins: the ! and the ? as large as the game's on its map, the dot
// of an objective whose kind is not known as large as the others (ours is a small dot of 9 px).
const SIZES: Partial<Record<PinName, number>> = { quest: 22, turnin: 22, objective: 14 }
// No pack has a ! and a ? of a dungeon or a raid: its gold ones, turned to the purple of ours.
const DUNGEON: Partial<Record<PinName, 'quest' | 'turnin'>> = { questDungeon: 'quest', turninDungeon: 'turnin' }
const TO_PURPLE = 'filter: brightness(0.58) hue-rotate(226deg) saturate(2.1)'
/** A pin as the chosen pack draws it, ours where it has none: its size in px and its markup. */
export function packPin(name: PinName): [number, string] {
  const gold = DUNGEON[name], pack = packs.chosen, file = pack === 'twinmap' ? undefined : PACK_ICONS[pack][gold ?? name]
  const url = pack !== 'twinmap' && file ? urlOf(pack, file) : null
  if (!url || !came(url)) return [sized(pinSize(name)), pin(name, sized(pinSize(name)))]
  const size = sized(SIZES[gold ?? name] ?? pinSize(name))
  return [size, `<img src="${url}" width="${size}" height="${size}" alt="" draggable="false"${gold ? ` style="${TO_PURPLE}"` : ''}>`]
}
