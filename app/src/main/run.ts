// Whether the run of the app before this one closed as it should: a crash of the whole app leaves no word of itself, neither
// in the record (log.ts) nor in the reports (health.ts, kept in memory). A small file says that a run is open; it goes as the
// app closes, so one still there at the next start tells of a run that did not.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { uptime } from 'node:os'

const alive = (pid: number): boolean => {
  try {
    process.kill(pid, 0) // no signal: it only asks whether there is one
    return true
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM'
  }
}

/**
 * Says that this run is open. fell: the version of the run before when it ended without closing, else null; not when the
 * computer was started again since, which may be what ended it. close: to be called as the app closes.
 * ponytail: with two Twinmaps open only the first is watched; a file for each if that is ever common.
 */
export function startRun(file: string, version: string, bootedAt: number = Date.now() - uptime() * 1000): { fell: string | null; close: () => void } {
  let fell: string | null = null
  try {
    const before = JSON.parse(readFileSync(file, 'utf8')) as { pid?: unknown; at?: unknown; version?: unknown }
    if (typeof before.pid === 'number' && typeof before.at === 'number' && before.at > bootedAt) {
      if (before.pid !== process.pid && alive(before.pid)) return { fell, close: () => {} } // another Twinmap is open: the file is its own
      fell = String(before.version)
    }
  } catch {
    // no file: it closed, or never ran
  }
  try {
    writeFileSync(file, JSON.stringify({ pid: process.pid, at: Date.now(), version }))
  } catch {
    // not being able to write it is no reason not to start
  }
  return { fell, close: () => rmSync(file, { force: true }) }
}
