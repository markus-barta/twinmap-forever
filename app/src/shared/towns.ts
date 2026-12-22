// The ground of the towns of one side alone, which the walks of the other go round (main/walk.ts): their guards attack it.
// Made by design/hostile-towns/make.ts from the game's terrain (build 1.60.1.71619: which area each chunk of 100/3 yards belongs
// to) and QuestieDB (which side each NPC serves): an area with NPCs of one side and next to none of the other, as far as
// two chunks from one of them. A town with flight masters of both sides is no one's.

/** World, whose town, its first chunk north and west (x and y in chunks), chunks a row, and the chunks that are the town's: x by x, six a symbol. */
type Town = [map: number, side: 'A' | 'H', i0: number, j0: number, h: number, cells: string]

const TOWNS: Town[] = [
  [0, 'A', 5, -69, 13, 'B/H/n//j/1/4+EfA'], // Aerie Peak
  [0, 'A', -148, -83, 6, '//++++D'], // Algaz Station
  [0, 'H', 67, 57, 9, 'wHgfD8fz/f7/f58Pg'], // Bandarion Keep
  [0, 'H', -219, -159, 15, 'D+B/wP/j/8f/z//f/7///////////w/+D8AfgA'], // Bolder'ok
  [0, 'H', 66, 6, 10, '+D8P4///3/H8'], // Brill
  [0, 'A', 26, -46, 5, '//7w'], // Chillwind Camp
  [0, 'H', 60, 15, 7, 'ff///+O'], // Cold Hearth Manor
  [0, 'A', -194, 7, 16, 'AfgB+AH4Afj9+Hz/fh/+H/4f/x9/AH8AfwB/AA'], // Coldridge Valley
  [0, 'A', -5, -3, 20, 'BwAAfgAH/AD/8D//A//wP/8P//j//8f//Af/4H//B//wP/8D//Af/wD/4Af+AD/gAP4AD+AA/g'], // Dalaran
  [0, 'A', -326, -41, 10, 'BwPh/H8f3+/7/v+f5/n+f4Hg'], // Darkshire
  [0, 'H', 48, 37, 21, 'Af8AD/gAf8AD/gAf8AH/gB/8AP/8B//gP/8B//4H/BA/4Lz/B+fAfwAB+AADwAA'], // Deathknell
  [0, 'A', -289, -45, 11, '/5///////v/f8/g/A'], // Eastvale Logging Camp
  [0, 'A', -282, -156, 14, 'GAB4A/+f/3/9//f///7/8//H/h/wP8A'], // Farholde Keep
  [0, 'H', -228, -68, 5, 'c//w'], // Flame Crest
  [0, 'A', -156, -27, 6, 'P//////'], // Gates of Ironforge
  [0, 'A', -174, -51, 7, '////58'], // Gol'Bolar Quarry
  [0, 'A', -287, -3, 9, 'fj+f7/f/+4A'], // Goldshire
  [0, 'H', -375, 1, 9, 'PD8/3/f5+'], // Grom'gol Base Camp
  [0, 'H', -34, -110, 7, 'f//////fv379+/'], // Hammerfall
  [0, 'A', -19, -6, 13, 'H+P////////////////x/4f+D/B/A/AMAGADABA'], // Hillsbrad Fields
  [0, 'H', -203, -70, 7, 'Pn//////A'], // Kargath
  [0, 'A', -172, -18, 6, '8++//fOOOMM'], // Kharanos
  [0, 'A', -285, -74, 13, 'YAOAHAD/z////4H4AMAA'], // Lake Everstill
  [0, 'A', -279, -72, 13, 'fgf/z/w/wH4'], // Lakeshire
  [0, 'H', 37, 8, 8, '/v9/Dw'], // Lordamere Lake
  [0, 'A', -118, -29, 11, 'HAfB/n/v//////////x/B8BA'], // Menethil Harbor
  [0, 'A', -254, -86, 6, '/////f'], // Morgan's Vigil
  [0, 'A', -335, -108, 13, 'PgP+P////////////P/j/w'], // Nethergarde Keep
  [0, 'A', -274, -11, 13, 'BAAwB/g/7/9///+f/P/n/x/4'], // Northshire Valley
  [0, 'A', -14, 42, 8, 'fv///z8'], // Pyrewood Village
  [0, 'A', -342, -8, 4, '7/8'], // Rebel Camp
  [0, 'A', -43, -82, 11, 'AcP8f4/x/n////5/g'], // Refuge Pointe
  [0, 'H', -21, -143, 10, '/////f8/z/H8'], // Revantusk Village
  [0, 'H', -241, -146, 7, '////9+'], // Rog'mar
  [0, 'H', 39, -2, 18, 'A+AD/wH/4H/4P/8f/8//+f//P//P//f//f//////////////f//f/+Af4AfgAeA'], // Ruins of Lordaeron
  [0, 'A', -322, 28, 10, 'Px/v///////7+Pw'], // Sentinel Hill
  [0, 'A', -270, -116, 8, 'H39///78'], // Southern Watch
  [0, 'A', -31, -21, 10, 'HA+D8P//////////9/z/'], // Southshore
  [0, 'A', -167, -22, 6, '+//fHB'], // Steelgrill's Depot
  [0, 'H', -319, -102, 7, '//////////Hg'], // Stonard
  [0, 'A', -276, 6, 38, 'AAB8AAAAA/AAAAwP4AAAcD/gAAP7//AAP///wAH///8AB////AAf///4Af///+AH////4A////+AP////wD////8A/////AP/////D/////w/////8f/////n/////5/////+//////v/////7/////+//+D//P//gP/9//4D//H/8A//wD4AP/8AAAAP/AAAAD8AAAAAfAAAAAH+AAAAB/gAAAAf4AAAAH+'], // Stormwind City
  [0, 'A', -55, -59, 15, 'AD4AfAD4P/B//v8//n/4//H/w/8A'], // Stromgarde Keep
  [0, 'H', -7, -33, 11, 'P8f9//////////9/5/g'], // Tarren Mill
  [0, 'H', 46, -24, 4, '//////'], // The Bulwark
  [0, 'A', -173, -131, 6, '//////f'], // The Farstrider Lodge
  [0, 'A', -4, -13, 6, 'ff/eeO'], // The Headland
  [0, 'H', 12, 45, 6, 'c////88'], // The Sepulcher
  [0, 'A', -166, -94, 7, 'Hn3//+/fv3w'], // Thelsamar
  [0, 'A', -299, -63, 12, 'AGAeAfA/B/D/D/H+/+/+/+/+/+f8Hw'], // Three Corners
  [0, 'A', -289, -25, 7, 'ef///++'], // Tower of Azora
  [0, 'A', -183, -83, 11, 'B+D8H5/3/v+f8/7/j/H8HgEA'], // Valley of Kings
  [0, 'A', -292, 18, 5, 'd////+'], // Westbrook Garrison
  [0, 'A', -271, -140, 8, 'YGDn/39+PDg'], // Wheeler's Grange
  [0, 'A', 8, -65, 3, '9/'], // Wildhammer Keep
  [1, 'A', 311, 22, 5, '5///c'], // Aldrassil
  [1, 'A', 71, -17, 13, 'eAPAPwHwD4B+A/wP+H/H/z/9/+////z/4/8A8'], // Astranaar
  [1, 'A', 189, 10, 10, 'Dx/P+/////fh+D4Hg'], // Auberdine
  [1, 'A', -129, -75, 14, 'D4A/8P/P/////+//v/7/8P4A'], // Bael Modan
  [1, 'H', -75, -17, 10, 'CAYDwfj/P/f9/j8HgMA'], // Bloodhoof Village
  [1, 'H', 150, -13, 4, 'f///8'], // Bloodvenom Post
  [1, 'H', -97, -90, 9, 'PD8/3+//+fw+'], // Brackenwall Village
  [1, 'H', -22, 10, 5, 'P//xg'], // Camp Gev'rek
  [1, 'H', -137, 0, 12, 'AGAeA+A/H+P+/+f+H8'], // Camp Mojache
  [1, 'H', -89, -9, 4, '//8'], // Camp Narache
  [1, 'H', -75, -63, 9, '/3+///////x8'], // Camp Taurajo
  [1, 'A', 285, 60, 23, 'AAfAAf/4B//wH//g///B//+D//4H//w///h///P//+f//8///5///z///////////j///H//+P//4f//wP//gP//AA/4'], // Darnassus
  [1, 'A', 290, 25, 6, 'O+//fPPP'], // Dolanaar
  [1, 'A', -138, 91, 13, 'H+D/h/x/4/+f///////////+D+B4A'], // Feathermoon Stronghold
  [1, 'H', -170, -77, 9, 'OB8fj+///////74PA'], // Freewind Post
  [1, 'H', -42, 48, 12, 'MAcA8A+A/AfAf/P/H/A/'], // Ghost Walker Post
  [1, 'A', 147, 0, 5, 'f//3g'], // Grove of the Ancients
  [1, 'H', -177, -104, 3, 'f4'], // Ironstone Camp
  [1, 'A', 54, -56, 16, 'fAB8APgA+AD4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwAPAA8ADw'], // Moonwell
  [1, 'H', 29, -67, 6, 'fff//'], // Mor'shan Base Camp
  [1, 'A', -2, 32, 11, 'PgfA/D/H/f////////n/D+Hw'], // Nijel's Point
  [1, 'H', 42, -148, 32, 'AAf+AAAH/wAAB/8AAB//wAAf/+AAH//wAB//8AAf//wAP//8AP///gD///8A////D////j////w////gf///4H///+D////g////4P/4f4D/+B+A//gAAH/4AAB/8AAAB/AAAA'], // Orgrimmar
  [1, 'H', 7, -148, 10, 'f///////vA'], // Razor Hill
  [1, 'A', 257, 25, 7, '////////v354'], // Rut'theran Village
  [1, 'H', -29, -151, 7, 'DHn7////A'], // Sen'jin Village
  [1, 'H', -54, 89, 10, 'f9/3/////+/7/D4'], // Shadowprey Village
  [1, 'A', 61, -40, 8, 'Pn5//zww'], // Silverwind Refuge
  [1, 'H', 59, -79, 9, 'A4PD4fHg4eHw+Hw+Hw+Bw'], // Splintertree Post
  [1, 'A', 68, 39, 24, 'AAPgAAPgP4DgP4A+/4A//8A//8A//8A//8Aw/8DA/4BAP4AAP4AAP4AAP4AAH4AA'], // Stonetalon Peak
  [1, 'H', 23, 23, 11, 'P4f7//////////////vgA'], // Sun Rock Retreat
  [1, 'A', 182, -61, 6, '+//////'], // Talonbranch Glade
  [1, 'A', 79, -118, 4, 'L+4'], // Talrendis Point
  [1, 'A', -138, -24, 2, '/8'], // Thalanaar
  [1, 'H', -17, -83, 8, 'OHh8fv7//38'], // The Crossroads
  [1, 'A', 70, 50, 7, '+f///+/Pg'], // The Talon Den
  [1, 'A', -124, -145, 18, 'DgAHgAPgAfgAfgA/+A//4//4//8D/+D//D//D//A//A/+A/8Af4APg'], // Theramore Isle
  [1, 'H', -46, -12, 23, 'AOAAB+AAD+AAH8AAP/wAP/wAf/gB//AD/+AH/+Af/8P//4///x/////////////D/vgD/AAD8AAH4'], // Thunder Bluff
  [1, 'H', -25, -139, 19, 'AcAAP4AH/AP/w//4//8///f//v//z//4//gP4/Hwfj4Px8P4+H8f/4P/8H/+B/8A/+A'], // Valley of Trials
  [1, 'H', 105, -135, 6, '//////f'], // Valormok
  [1, 'H', 44, -79, 8, 'f39////+'], // Warsong Labor Camp
  [1, 'H', -150, -43, 4, '//c'], // Whitereach Post
  [1, 'H', 98, 28, 5, 'd//3A'], // Zoram'gar Outpost
]

const SYMBOLS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
/** Yards a side of a chunk. */
const CHUNK = 100 / 3
/** The number of the chunk a point of the world is on, in yards. */
export const chunkAt = (x: number, y: number): number => (Math.floor(x / CHUNK) + 1024) * 2048 + Math.floor(y / CHUNK) + 1024

/** The chunks of a world a character of this side is attacked on, each with the number of its town. */
export function hostileGround(map: number, side: 'A' | 'H'): Map<number, number> {
  const out = new Map<number, number>()
  TOWNS.forEach(([on, whose, i0, j0, h, cells], town) => {
    if (on !== map || whose === side) return
    Array.from(cells).forEach((symbol, s) => {
      const six = SYMBOLS.indexOf(symbol)
      for (let bit = 0; bit < 6; bit++) if (six & (32 >> bit)) out.set((i0 + Math.floor((s * 6 + bit) / h) + 1024) * 2048 + j0 + ((s * 6 + bit) % h) + 1024, town)
    })
  })
  return out
}
