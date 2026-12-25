// Where one walks into the dungeons the game's table of maps gives no door for: the ones World of
// Warcraft: Forever added. And the other doors of the dungeons that have more than one (MORE_DOORS).
//
// From MapUtils 1.7.5 by D4KiR (pins.lua, the AddDungeon entries marked foreverOnly), GNU General
// Public License version 3. The notice is in THIRD-PARTY-LICENSES.
//
// The place is on the map of a zone, as the game counts it: x and y from 0 to 1 from its top left.

interface DungeonDoor {
  /** The game's number of the dungeon's map. */
  map: number
  /** The dungeon's name, for when the game's table does not give it. */
  name: string
  /** The game's number of the zone's map the place is counted on. */
  zone: number
  x: number
  y: number
}

export const DUNGEON_DOORS: DungeonDoor[] = [
  // Where the players walk in (291 times in 158 sessions, 21 November to 9 December 2026, within 5 yards): MapUtils 1.7.5 has
  // 8.5 59.3, 29 yards off. The same for Alcaz Prison (312 times in 122 sessions, 75 14.7, 26 yards off) and The Shaper's Terrace
  // (91 times in 66 sessions, 48.1 6.1, 19 yards off).
  { map: 2959, name: 'City of Dalaran', zone: 1416, x: 0.093, y: 0.6023 },
  { map: 2970, name: 'The Drowned City', zone: 1434, x: 0.21317, y: 0.27817 },
  // Where the players walk in (31 times in 26 sessions, 23-29 November 2026, all within a yard): MapUtils 1.9.7 has 38.6 33.2.
  { map: 2974, name: 'Blackmaw Hold', zone: 1447, x: 0.35, y: 0.234 },
  // A raid opened on 10 December 2026: where the players walked in that day (the middle of 29 times in 6 sessions). The game's
  // table has a row for it, with no door. The same for The Barrow Deeps.
  { map: 2981, name: 'Hyjal Summit', zone: 2482, x: 0.8547, y: 0.3303 },
  { map: 2994, name: 'Alcaz Prison', zone: 1445, x: 0.7529, y: 0.141 },
  { map: 2998, name: 'Excavation Site: Wetlands', zone: 1437, x: 0.47705, y: 0.56244 },
  { map: 2999, name: 'Ruins of Lordaeron', zone: 1420, x: 0.6336, y: 0.6738 },
  { map: 3001, name: "The Shaper's Terrace", zone: 1449, x: 0.4821, y: 0.0535 },
  // Where the game has it (seen there, and so in MapUtils 1.9.3): 1.7.5 put it at 48.5 26.1.
  { map: 3039, name: "Krol'dok Stronghold", zone: 2548, x: 0.375, y: 0.375 },
  // Where the players walked in on 10 December 2026, the day it opened (the middle of 34 times in 4 sessions).
  { map: 3052, name: 'The Barrow Deeps', zone: 1452, x: 0.5036, y: 0.5412 },
  { map: 3065, name: 'The Hall of Thanes', zone: 1455, x: 0.27864, y: 0.47695 },
]

/** Which door of a dungeon with several it is, as its label names it (map.pins.doors in the files of the languages). */
export type Entrance = 'front' | 'back' | 'purple' | 'orange' | 'north' | 'west' | 'westSide' | 'east' | 'eastSide' | 'eastBack' | 'graveyard' | 'library' | 'armory' | 'cathedral' | 'winterspring' | 'mountHyjal'

/** The name of the first door (the game's table's, or the one of DUNGEON_DOORS), where the dungeon has others and it is not the plain entrance. */
export const FIRST_ENTRANCE: Partial<Record<number, Entrance>> = { 70: 'front', 90: 'front', 329: 'front', 3052: 'winterspring' }

/**
 * Where the players walk in, for a door of the game's table some way off it: by the dungeon's map, in yards of its
 * continent as the game counts them. Maraudon: the table has the mouth of the caves; players of the shared data
 * walked in 52 yards further in, 37 times in 26 sessions, all within 5 yards (22 November to 5 December 2026), and 2 at the
 * table's place.
 */
export const TABLE_DOOR_AT: Partial<Record<number, [number, number]>> = { 349: [-1381.6, 2918] }

/** A door more of a dungeon the game's table or DUNGEON_DOORS gives one door for: in yards of its continent, as the game counts them. */
interface MoreDoor {
  map: number
  continent: 0 | 1
  x: number
  y: number
  entrance: Entrance
  /** The wing it opens on, by the name of its pins (dungeon-pins.ts). */
  wing?: string
  /** Where it puts one who walks in, u and v in the yards of the dungeon's rooms: the entrance on the map of the dungeon. */
  inside?: [number, number]
}

// Where the game puts one who walks out through each of these doors, a few yards from it: the target of the exits in
// the areatrigger_teleport table of the CMaNGOS classic-db database (GNU General Public License, version 3; the
// notice is in THIRD-PARTY-LICENSES). The doors of the wings of Dire Maul are where MapUtils has them too. The back doors
// of Gnomeregan and Stratholme and the side doors of Dire Maul are where the players who share data walk in (22 November
// to 5 December 2026): 11, 128, 15 and 12 times, within 0.2 points of these exits on the map of the zone.
export const MORE_DOORS: MoreDoor[] = [
  // Uldaman Instance End, in Dustwind Gulch. In: the target of trigger 902 ("Uldaman Exit", the way in by the back), -212.95, 382.427.
  { map: 70, continent: 0, x: -6619.97, y: -3765.74, entrance: 'back', inside: [16684.2, 17279.6] },
  // Gnomeregan Train Depot Instance, in the north-west of Dun Morogh (trigger 523, "Gnomeregan Train Depot Entrance").
  { map: 90, continent: 0, x: -4858.97, y: 770.207, entrance: 'back' },
  // Stratholme - Exiting Back Door (trigger 2214, "Stratholme - Entering Back Door").
  { map: 329, continent: 0, x: 3233.06, y: -4048.3, entrance: 'back' },
  { map: 349, continent: 1, x: -1182.8, y: 2877.43, entrance: 'purple' },
  { map: 349, continent: 1, x: -1468.2, y: 2614.21, entrance: 'orange' },
  { map: 429, continent: 1, x: -3520.24, y: 1078.4, entrance: 'north', wing: 'Dire Maul: North' },
  { map: 429, continent: 1, x: -3749.41, y: 1249.25, entrance: 'west', wing: 'Dire Maul: West' },
  // Exit 3190, beside the one of the west door: the side door of West (trigger 3187, "Dire Maul West - Entering Side Door").
  { map: 429, continent: 1, x: -3829.68, y: 1250.52, entrance: 'westSide', wing: 'Dire Maul: West' },
  { map: 429, continent: 1, x: -3738.62, y: 934.522, entrance: 'east', wing: 'Dire Maul: East' },
  { map: 429, continent: 1, x: -4031.25, y: 129.345, entrance: 'eastBack', wing: 'Dire Maul: East' }, // by Lariss Pavilion
  // Exit 3195, east of the gate of Dire Maul. Its way in is trigger 3184, named only "Dire Maul": it puts one nearer to
  // the way in of East than of any other wing, so East is told from that, not from a name.
  { map: 429, continent: 1, x: -3981.04, y: 777.815, entrance: 'eastSide', wing: 'Dire Maul: East' },
  // The four wings of Scarlet Monastery, round its courtyard: exits 602, 608, 606 and 604. The table's door is in the middle
  // of the courtyard, 20 to 35 yards from each. The players who share data walk in within 10 yards of these, 1,082 times in
  // four groups of 136 to 171 sessions (21 November to 9 December 2026).
  { map: 189, continent: 0, x: 2915.34, y: -801.58, entrance: 'graveyard', wing: 'Scarlet Monastery: Graveyard' },
  { map: 189, continent: 0, x: 2869.32, y: -820.818, entrance: 'library', wing: 'Scarlet Monastery: Library' },
  { map: 189, continent: 0, x: 2885.96, y: -835.802, entrance: 'armory', wing: 'Scarlet Monastery: Armory' },
  { map: 189, continent: 0, x: 2915.13, y: -823.637, entrance: 'cathedral', wing: 'Scarlet Monastery: Cathedral' },
  // The Barrow Deeps from Mount Hyjal (70.7 62): where players who share data walked in, 6 times in 4 sessions, all within 4 yards
  // (11 to 23 December 2026). Its first door, in Winterspring, is 1,216 yards away.
  { map: 3052, continent: 1, x: 4868.7, y: -3380, entrance: 'mountHyjal' },
]
