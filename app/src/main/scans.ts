// The scans of the Chinese auction houses (M30): Blizzard gives their prices to nobody, so the addon of a player who said yes
// scans the house (addon/TwinmapForever/Auction.lua) and keeps the last scan of each in the settings the game saves, at
// logout or /reload. They are read here when the app starts and each time that file changes, and sent as the addon wrote
// them (server/src/index.ts, /auction) with the version of the app and nothing else. Once an hour the server makes the
// prices of them. Nothing is ever changed in the game's file, and without the yes it is not even read.
import { readFileSync, statSync } from 'node:fs'
import { writeAtomic } from './atomic'
import { logFiles } from './gamelog'

const SCANS_TO = 'https://api.twinmap.app/auction'
const LARGEST = 1_000_000 // characters the server takes
const LOOK_EVERY = 5000 // ms between two looks at whether the game wrote its files
const AGAIN = 5 * 60_000 // ms after a send with no answer: then the newest scan there is goes, not the one that failed
const LATER = 60 * 60_000 // ms after a server that takes none now: switched off, enough for today, broken. Sooner, every app open would press on it

export interface Scan {
  /** The house in the addon's words: the side and the ruleset. */
  house: string
  /** When the scan ended, in seconds. */
  at: number
  text: string
}

/** The newest scan of each house of the Chinese servers in a file of saved settings, looked for as gamelog.ts looks for the sessions. Whether it is a good one is for the server to say. */
export function scansIn(saved: string): Scan[] {
  const out = new Map<string, Scan>()
  for (const [, quoted] of saved.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)) {
    if (!quoted!.startsWith('{\\"scan\\":1,')) continue
    const text = quoted!.replace(/\\(.)/g, '$1')
    if (text.length > LARGEST) continue
    try {
      const { at, region, side, rs } = JSON.parse(text) as Record<string, unknown>
      if (region !== 'CN' || !Number.isInteger(at) || typeof side !== 'string' || typeof rs !== 'string') continue
      const house = `${side} ${rs}`
      if ((out.get(house)?.at ?? 0) < (at as number)) out.set(house, { house, at: at as number, text })
    } catch {
      // cut short, or not a scan
    }
  }
  return [...out.values()]
}

/**
 * Looks at the game's files now and whenever the game has written them. doneFile: where the app keeps, by house, the time
 * of the last scan that need not be sent again: the server took it (201), or never will (400 not a scan, 409 not newer than
 * its prices, 413 too large). After any other answer the newest scan of the house is sent an hour later, after none sooner.
 */
export function startScans(gameFolder: () => string | null, doneFile: string, version: string, on: () => boolean, say: (line: string) => void, to: string = SCANS_TO, every = LOOK_EVERY, again = AGAIN, later = LATER): { stop: () => void } {
  let done: Record<string, number> = {}
  try {
    const read: unknown = JSON.parse(readFileSync(doneFile, 'utf8'))
    if (read && typeof read === 'object') done = Object.fromEntries(Object.entries(read).filter(([, at]) => typeof at === 'number'))
  } catch {
    // nothing was sent yet
  }
  let seen = '', busy = false, retryAt = Infinity
  const look = async (): Promise<void> => {
    const folder = gameFolder()
    if (busy || !folder || !on()) return
    // As the game left them: a file is read again only when it was written again, or when a send failed a while ago.
    const files = logFiles(folder), now = files.map((file) => `${file} ${statSync(file, { throwIfNoEntry: false })?.mtimeMs}`).join('\n')
    if (retryAt === Infinity ? now === seen : Date.now() < retryAt) return
    seen = now
    retryAt = Infinity
    busy = true
    try {
      const newest = new Map<string, Scan>()
      for (const file of files)
        try {
          for (const scan of scansIn(readFileSync(file, 'utf8'))) if (scan.at > Math.max(done[scan.house] ?? 0, newest.get(scan.house)?.at ?? 0)) newest.set(scan.house, scan)
        } catch {
          // being written: the next look has it
        }
      for (const scan of newest.values()) {
        if (!on()) return
        let status = 0
        try {
          status = (await fetch(`${to}?${new URLSearchParams({ app: version })}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: scan.text, signal: AbortSignal.timeout(60_000) })).status
        } catch {
          // no network
        }
        say(`auction: scan ${status === 201 ? 'sent' : `not sent (${status || 'no answer'})`}`)
        if (![201, 400, 409, 413].includes(status)) {
          retryAt = Date.now() + (status ? later : again)
          return
        }
        done = { ...done, [scan.house]: scan.at }
        writeAtomic(doneFile, JSON.stringify(done))
      }
    } finally {
      busy = false
    }
  }
  const run = (): void => void look().catch(() => {}) // a file that went meanwhile, a disk that is full: the next look
  run()
  const timer = setInterval(run, every)
  return { stop: () => clearInterval(timer) }
}
