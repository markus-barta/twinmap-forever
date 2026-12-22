// What the planner rides besides the flights (shared/plan.ts), with places in yards of the world as [map, x, y, z]:
// the timetables of the ships and zeppelins of VESSELS (services.ts), the Deeprun Tram and the lifts, the portals and
// passages between two places, and the islands no walk leaves. The game's tables give the ways of the ships but not
// their timetables, nor where the tram and the lifts stand or where a portal leads: those are the server's.
// Adapted from Data/Routes.lua, Data/Transports.lua, Data/Portals.lua and Data/Taxi.lua of Shortest Path Forever
// 1.59.5, Copyright (c) cjber, GPL-3.0-or-later, which its author made from the game's tables and the classic-db
// database of CMaNGOS (GPL-3.0): see THIRD-PARTY-LICENSES. Written by design/route-planner/f4/gen-transit.js.

export type Spot = [map: number, x: number, y: number, z: number]

/**
 * A way that comes round again every period (milliseconds): a ship, a zeppelin, the tram, a lift. A stop: where one gets
 * on and off (for a ship the dry place by its dock), and when in the period it arrives and leaves; a stop whose departure
 * is before its arrival spans the start of the period. path: the game's way (TaxiPath) of a ship or a zeppelin, the
 * transport's object of the others. side: whom it carries, both sides when missing. name: of a stop of the tram or a lift.
 */
export interface Line { kind: 'ship' | 'zeppelin' | 'tram' | 'lift'; path: number; side?: 'A' | 'H'; period: number; stops: { at: Spot; arrive: number; depart: number; name?: string }[] }

export const LINES: Line[] = [
  { kind: 'ship', path: 292, side: 'A', period: 329313, stops: [{ at: [0, -3896.5, -593, 6], arrive: 54297, depart: 114325 }, { at: [1, -4008, -4732.3, 6], arrive: 217967, depart: 277995 }] },
  { kind: 'ship', path: 11167, side: 'A', period: 486183, stops: [{ at: [0, -3721.4, -577.1, 5], arrive: 43533, depart: 103560 }, { at: [0, -1086.6, -553.2, 6], arrive: 245612, depart: 305639 }, { at: [1, 6419.9, 823.9, 6], arrive: 390219, depart: 450246 }] },
  { kind: 'ship', path: 11616, side: 'A', period: 247096, stops: [{ at: [1, 6539.3, 935.3, 6], arrive: 34804, depart: 94831 }, { at: [0, -8656.7, 1333.3, 6], arrive: 162089, depart: 222116 }] },
  { kind: 'ship', path: 241, period: 350818, stops: [{ at: [1, -999, -3832.8, 7], arrive: 66861, depart: 126887 }, { at: [0, -14276.6, 569.2, 7], arrive: 233741, depart: 293768 }] },
  { kind: 'ship', path: 11391, period: 271107, stops: [{ at: [1, -6929.4, -4939.3, 6], arrive: 37915, depart: 97942 }, { at: [0, -8226.9, -5791, 7], arrive: 174425, depart: 234452 }] },
  { kind: 'ship', path: 293, side: 'A', period: 316251, stops: [{ at: [1, 8545.3, 1022.9, 6], arrive: 42039, depart: 102080 }, { at: [1, 6587.1, 768.2, 6], arrive: 206368, depart: 266410 }] },
  { kind: 'ship', path: 303, side: 'A', period: 317038, stops: [{ at: [1, -4207, 3283.6, 6], arrive: 287026, depart: 30012 }, { at: [1, -4350.2, 2431.8, 6], arrive: 90127, depart: 150150 }] },
  { kind: 'zeppelin', path: 302, side: 'H', period: 356284, stops: [{ at: [1, 1318.1, -4658, 71.9], arrive: 49775, depart: 109793 }, { at: [0, 2062.4, 293, 115], arrive: 240706, depart: 300725 }] },
  { kind: 'zeppelin', path: 285, side: 'H', period: 303463, stops: [{ at: [0, -12464, 231.6, 49.5], arrive: 38573, depart: 98603 }, { at: [1, 1405, -4605, 68], arrive: 203559, depart: 263589 }] },
  { kind: 'zeppelin', path: 301, side: 'H', period: 333044, stops: [{ at: [0, -12406.9, 211.8, 49.7], arrive: 53810, depart: 113840 }, { at: [0, 2062.6, 235.3, 117.7], arrive: 230877, depart: 290907 }] },
  { kind: 'zeppelin', path: 11398, side: 'A', period: 358693, stops: [{ at: [0, 537.3, 425.9, 110], arrive: 85107, depart: 145134 }, { at: [2991, 1858.7, 569.2, 644], arrive: 252651, depart: 312678 }] },
  { kind: 'zeppelin', path: 11457, side: 'H', period: 352332, stops: [{ at: [1, -792, 370.1, 190], arrive: 78417, depart: 138444 }, { at: [2991, 1962.2, 1014.9, 664], arrive: 222131, depart: 282157 }] },
  { kind: 'lift', path: 41701, period: 30033, stops: [{ at: [1, -1286.2, 189.7, 130.1], arrive: 0, depart: 5000, name: 'Thunder Bluff, west lift, Top' }, { at: [1, -1286.2, 189.7, 68.8], arrive: 15000, depart: 20000, name: 'Thunder Bluff, west lift, Bottom' }] },
  { kind: 'lift', path: 41711, period: 30000, stops: [{ at: [1, -1308.4, 185.3, 68.6], arrive: 0, depart: 5000, name: 'Thunder Bluff, west lift, Bottom' }, { at: [1, -1308.4, 185.3, 130.1], arrive: 15000, depart: 20000, name: 'Thunder Bluff, west lift, Top' }] },
  { kind: 'lift', path: 118981, period: 30000, stops: [{ at: [1, -4665.4, -1827.7, 85.4], arrive: 0, depart: 5000, name: 'Great Lift, Top' }, { at: [1, -4665.4, -1827.7, -43.9], arrive: 15000, depart: 20000, name: 'Great Lift, Bottom' }] },
  { kind: 'lift', path: 118982, period: 30000, stops: [{ at: [1, -5399.2, -2504.6, 89], arrive: 0, depart: 5000, name: 'Freewind Post, Top' }, { at: [1, -5399.2, -2504.6, -40.3], arrive: 15000, depart: 20000, name: 'Freewind Post, Bottom' }] },
  { kind: 'lift', path: 118991, period: 30000, stops: [{ at: [1, -4670.8, -1849.6, -44.1], arrive: 0, depart: 5000, name: 'Great Lift, Bottom' }, { at: [1, -4670.8, -1849.6, 85.4], arrive: 15000, depart: 20000, name: 'Great Lift, Top' }] },
  { kind: 'lift', path: 118992, period: 30000, stops: [{ at: [1, -5382.5, -2489.4, -40.5], arrive: 0, depart: 5000, name: 'Freewind Post, Bottom' }, { at: [1, -5382.5, -2489.4, 89], arrive: 15000, depart: 20000, name: 'Freewind Post, Top' }] },
  { kind: 'tram', path: 176080, period: 143333, stops: [{ at: [369, -20.4, 2501.6, 7.1], arrive: 58633, depart: 71667, name: 'Deeprun Tram, Stormwind' }, { at: [369, -20.4, 19, 7.1], arrive: 130300, depart: 143333, name: 'Deeprun Tram, Ironforge' }] },
  { kind: 'tram', path: 176082, period: 143333, stops: [{ at: [369, -20.4, 19, 7.1], arrive: 59067, depart: 71167, name: 'Deeprun Tram, Ironforge' }, { at: [369, -20.4, 2501.6, 7.1], arrive: 129800, depart: 433, name: 'Deeprun Tram, Stormwind' }] },
  { kind: 'lift', path: 206491, period: 16667, stops: [{ at: [0, 1596.2, 291.8, -40.8], arrive: 1833, depart: 6833, name: 'Undercity, west lift, Bottom' }, { at: [0, 1596.2, 291.8, 55.7], arrive: 10333, depart: 15167, name: 'Undercity, west lift, Top' }] },
  { kind: 'lift', path: 206521, period: 16667, stops: [{ at: [0, 1595.3, 188.6, 55.7], arrive: 3667, depart: 8500, name: 'Undercity, east lift, Top' }, { at: [0, 1595.3, 188.6, -40.8], arrive: 11833, depart: 167, name: 'Undercity, east lift, Bottom' }] },
  { kind: 'lift', path: 206551, period: 16667, stops: [{ at: [0, 1544.2, 240.8, 55.7], arrive: 7000, depart: 11833, name: 'Undercity, south lift, Top' }, { at: [0, 1544.2, 240.8, -40.8], arrive: 15167, depart: 3500, name: 'Undercity, south lift, Bottom' }] },
  { kind: 'lift', path: 472961, period: 30000, stops: [{ at: [1, -1028, -28.4, 69], arrive: 0, depart: 5000, name: 'Thunder Bluff, north lift, Bottom' }, { at: [1, -1028, -28.4, 140.5], arrive: 15000, depart: 20000, name: 'Thunder Bluff, north lift, Top' }] },
  { kind: 'lift', path: 472971, period: 30033, stops: [{ at: [1, -1037.3, -49.2, 140.5], arrive: 0, depart: 5000, name: 'Thunder Bluff, north lift, Top' }, { at: [1, -1037.3, -49.2, 69.3], arrive: 15000, depart: 20000, name: 'Thunder Bluff, north lift, Bottom' }] },
  { kind: 'lift', path: 800231, period: 26667, stops: [{ at: [0, -5164.2, 650.4, 349.5], arrive: 0, depart: 6667, name: 'Gnomeregan lift, Top' }, { at: [0, -5164.2, 650.4, 249.4], arrive: 11700, depart: 21767, name: 'Gnomeregan lift, Bottom' }] },
  { kind: 'lift', path: 1490451, period: 49933, stops: [{ at: [0, -6904.8, -1206.8, 178.5], arrive: 0, depart: 3233, name: 'Searing Gorge, west scaffold lift, Bottom' }, { at: [0, -6904.8, -1206.8, 193.5], arrive: 6867, depart: 10100, name: 'Searing Gorge, west scaffold lift, Level 2' }, { at: [0, -6904.8, -1206.8, 213.2], arrive: 14433, depart: 17667, name: 'Searing Gorge, west scaffold lift, Level 3' }, { at: [0, -6904.8, -1206.8, 239.2], arrive: 23533, depart: 26800, name: 'Searing Gorge, west scaffold lift, Top' }, { at: [0, -6904.8, -1206.8, 239.2], arrive: 27667, depart: 28200, name: 'Searing Gorge, west scaffold lift, Top' }, { at: [0, -6904.8, -1206.8, 213.2], arrive: 33567, depart: 36800, name: 'Searing Gorge, west scaffold lift, Level 3' }, { at: [0, -6904.8, -1206.8, 193.5], arrive: 41767, depart: 44933, name: 'Searing Gorge, west scaffold lift, Level 2' }] },
  { kind: 'lift', path: 1490461, period: 49933, stops: [{ at: [0, -6900.4, -1339.3, 239.4], arrive: 0, depart: 4667, name: 'Searing Gorge, east scaffold lift, Top' }, { at: [0, -6900.4, -1339.3, 239.4], arrive: 5733, depart: 5933, name: 'Searing Gorge, east scaffold lift, Top' }, { at: [0, -6900.4, -1339.3, 212.4], arrive: 12433, depart: 17433, name: 'Searing Gorge, east scaffold lift, Bottom' }, { at: [0, -6900.4, -1339.3, 239.4], arrive: 25233, depart: 29500, name: 'Searing Gorge, east scaffold lift, Top' }, { at: [0, -6900.4, -1339.3, 212.4], arrive: 37267, depart: 42133, name: 'Searing Gorge, east scaffold lift, Bottom' }] },
]

/** A portal or a passage: from where one steps in to where one comes out, five seconds later. */
export const PORTALS: { kind: 'portal' | 'passage'; name: string; from: Spot; to: Spot; side?: 'A' | 'H' }[] = [
  { kind: 'portal', name: 'Portal to Rut\'theran Village', from: [1, 9947.5, 2630, 1318.6], to: [1, 8785.8, 967, 30.2] },
  { kind: 'portal', name: 'Portal to Darnassus', from: [1, 8799.4, 969.8, 30.2], to: [1, 9946.3, 2613, 1316.5] },
  { kind: 'passage', name: 'Passage to Ironforge', from: [369, 76, 10.5, -4.3], to: [0, -4839.5, -1317.7, 501.9] },
  { kind: 'passage', name: 'Passage to Stormwind', from: [369, 80.2, 2490.9, -1.9], to: [0, -8354.2, 524.1, 91.8] },
  { kind: 'passage', name: 'Passage to Deeprun Tram (Stormwind)', from: [0, -8346.5, 514, 96.6], to: [369, 67.8, 2491, -4.3] },
  { kind: 'passage', name: 'Passage to Deeprun Tram (Ironforge)', from: [0, -4840.3, -1330.5, 508.2], to: [369, 69.2, 10.4, -4.3] },
]

/** Islands of a continent no walk leaves or reaches: [map, least x, most x, least y, most y]. */
export const LANDMASSES: [number, number, number, number, number][] = [
  [1, 8437.5, 11831.25, -1277.083, 3814.583], // Teldrassil
  [2991, 1247.917, 4956.25, -1331.25, 4231.25], // Zephras Isle
  [1, -4900, -3900, 2900, 3900], // Sardor Isle
  [1, -6300, -4900, 2900, 4300], // Isle of Dread
]
