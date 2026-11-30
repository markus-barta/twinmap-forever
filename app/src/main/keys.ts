// The keys the game's server has sent to this PC. The game locks the files of what is not out yet;
// when it comes out the server sends every player its key, and the game keeps it in its cache
// (_forever_/Cache/ADB/<language>/DBCache.bin). Twinmap opens with those keys only: what the server
// has not unlocked for this player stays shut. Nothing is written to the game's folder.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, join } from 'node:path'
import { installedBuild } from './client-files'

const ROW = 'XFTH' // how each row of the cache starts
const KEY_TABLE = 0xdf2f53cf // the game's number for its table of keys
const VALID = 1 // a row's state; the others are "deleted", "invalid" and "not public", with no key in them

/** The keys in a cache file: the game's number of each -> its 16 bytes. A later row replaces an earlier one. */
export function keysIn(cache: Buffer): Map<number, Buffer> {
  const keys = new Map<number, Buffer>(), table = Buffer.alloc(4)
  table.writeUInt32LE(KEY_TABLE)
  // A row: "XFTH", three numbers, the table, the row's number, the size of its data, its state, the data.
  for (let at = -1; (at = cache.indexOf(table, at + 1)) >= 0; ) {
    if (at < 16 || at + 16 > cache.length || cache.toString('latin1', at - 16, at - 12) !== ROW) continue
    const id = cache.readUInt32LE(at + 4)
    if (cache.readUInt32LE(at + 8) === 16 && cache[at + 12] === VALID && at + 32 <= cache.length) keys.set(id, Buffer.from(cache.subarray(at + 16, at + 32)))
    else keys.delete(id)
  }
  return keys
}

/** The keys the server has sent to the game in this folder, whatever language it runs in. None when the cache is not there or not readable. */
export function sentKeys(gameFolder: string): Map<number, Buffer> {
  const keys = new Map<number, Buffer>(), caches = join(gameFolder, '_forever_', 'Cache', 'ADB')
  if (!existsSync(caches)) return keys
  for (const language of readdirSync(caches)) {
    try {
      for (const [id, key] of keysIn(readFileSync(join(caches, language, 'DBCache.bin')))) keys.set(id, key)
    } catch {
      // No cache for this language, or the game is writing it: the map does without, and looks again at the next start.
    }
  }
  // ponytail: only the cache is looked at. If a build moves a key into the game's own table of keys (file 1302850), read it there too.
  return keys
}

/** In the folder of a build: the numbers of the keys its map was made with. */
export const KEYS_FILE = 'keys.json'
/** The keys the map in a folder was made with; none when the folder has no list: a map made before the app opened anything, or none yet. */
export function keysUsed(tilesFolder: string): number[] {
  try {
    const listed: unknown = JSON.parse(readFileSync(join(tilesFolder, KEYS_FILE), 'utf8'))
    return Array.isArray(listed) ? listed.filter((k): k is number => typeof k === 'number') : []
  } catch {
    return []
  }
}

/** When the game last wrote what says its build and its keys, in ms: the newest of .build.info and the caches, 0 when none is there. */
export function gameWrittenAt(gameFolder: string): number {
  const caches = join(gameFolder, '_forever_', 'Cache', 'ADB')
  const files = [join(gameFolder, '.build.info'), ...(existsSync(caches) ? readdirSync(caches).map((language) => join(caches, language, 'DBCache.bin')) : [])]
  return Math.max(0, ...files.map((file) => {
    try {
      return statSync(file).mtimeMs
    } catch {
      return 0
    }
  }))
}

/**
 * Why the map in a folder is behind the game, or null when it is not: the game is of another build than the folder
 * (named by the build's key, tilesFolder), or the server has sent it a key the map was made without. Asked while the
 * app is open, when the game's files change (index.ts): the game writes a key to its cache when it closes, so one
 * sent during a session can be read only after that.
 */
export function mapBehind(gameFolder: string, tilesFolder: string): 'build' | 'key' | null {
  const build = installedBuild(gameFolder)
  if (build && build.buildKey !== basename(tilesFolder)) return 'build'
  const used = keysUsed(tilesFolder)
  return [...sentKeys(gameFolder).keys()].some((key) => !used.includes(key)) ? 'key' : null
}
