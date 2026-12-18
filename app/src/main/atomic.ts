import { randomBytes } from 'node:crypto'
import { renameSync, rmSync, writeFileSync } from 'node:fs'

// What Windows answers for a file another program has open for a moment (an antivirus, the window reading it), and how long
// it is waited for: up to a fifth of a second.
const HELD = ['EPERM', 'EBUSY', 'EACCES'], TRIES = 5, WAIT = 50

function renameHeld(part: string, file: string): void {
  for (let i = 1; ; i++) {
    try {
      return renameSync(part, file)
    } catch (e) {
      if (i >= TRIES || !HELD.includes((e as NodeJS.ErrnoException).code ?? '')) throw e
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, WAIT)
    }
  }
}

/**
 * Writes a file under another name first, then renames it: the file is either whole or as it was. The other name is
 * this write's own: two workers writing the same file at once (the buildings and the props share textures) each
 * rename their own, and the last one stays.
 */
export function writeAtomic(file: string, data: string | Uint8Array): void {
  const part = `${file}.${randomBytes(4).toString('hex')}.part`
  try {
    writeFileSync(part, data)
    renameHeld(part, file)
  } catch (e) {
    rmSync(part, { force: true })
    throw e
  }
}
