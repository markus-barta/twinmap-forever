// The worlds the map draws, as the game stores them: a square of 64 x 64 blocks, each 533.33 yards wide,
// each with its own minimap picture of 512 pixels. One file per world (a .wdt) lists the pictures of its
// blocks, so a fixed file number per world is all the app needs to find every tile. The two continents,
// and Zephras Isle, the island of Forever with a map of its own (M27).
//
// A world position (x north, y west, in yards) falls in column 32 - y / 533.33 and row
// 32 - x / 533.33 of that square.

export const BLOCKS = 64
export const BLOCK_YARDS = 1600 / 3
export const BLOCK_PIXELS = 512

/** continent: the world's map as in the game's tables (maps.ts). name: the folder its tiles go in. file: its .wdt. */
export const WORLDS = [
  { continent: 0, name: 'azeroth', file: 775971 },
  { continent: 1, name: 'kalimdor', file: 782779 },
  { continent: 2991, name: 'zephras', file: 7198644 },
] as const

/**
 * The height (yards) under which a world's ground is no land, though no liquid covers it: Zephras Isle floats over the
 * void the minimap leaves black, a plain at about 1.5 yards with ledges up to 50 under the island's cliffs. Out in it are
 * seams of terrain as high as the island, a few chunks wide: see terrainChunks (main/zone-grid.ts).
 */
export const FLOORS: Partial<Record<number, number>> = { 2991: 50 }

/** The minimap picture of each block that has one: block (row * 64 + column) -> file number. */
export const minimapTiles = (wdt: Buffer): Map<number, number> => blockFiles(wdt, 7)

/** The terrain file (the "root ADT": shape and height of the ground) of each block that has one, the same way. */
export const terrainFiles = (wdt: Buffer): Map<number, number> => blockFiles(wdt, 0)

/** The file of the ground's own textures and their mixes (the "tex0": shared/ground.ts) of each block that has one, the same way. */
export const groundFiles = (wdt: Buffer): Map<number, number> => blockFiles(wdt, 3)

function blockFiles(wdt: Buffer, slot: number): Map<number, number> {
  const files = new Map<number, number>()
  // A .wdt is a run of chunks: a four letter tag written backwards, a size, the data.
  for (let at = 0; at + 8 <= wdt.length; ) {
    const tag = wdt.toString('latin1', at, at + 4), size = wdt.readUInt32LE(at + 4)
    if (tag === 'DIAM') {
      // "MAID": eight file numbers for each block, the terrain first and the minimap picture last.
      for (let block = 0; block < BLOCKS * BLOCKS; block++) {
        const file = wdt.readUInt32LE(at + 8 + block * 32 + slot * 4)
        if (file) files.set(block, file)
      }
    }
    at += 8 + size
  }
  return files
}
