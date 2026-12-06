import { randomBytes } from 'node:crypto'
import { renameSync, rmSync, writeFileSync } from 'node:fs'

/**
 * Writes a file under another name first, then renames it: the file is either whole or as it was. The other name is
 * this write's own: two workers writing the same file at once (the buildings and the props share textures) each
 * rename their own, and the last one stays.
 */
export function writeAtomic(file: string, data: string | Uint8Array): void {
  const part = `${file}.${randomBytes(4).toString('hex')}.part`
  try {
    writeFileSync(part, data)
    renameSync(part, file)
  } catch (e) {
    rmSync(part, { force: true })
    throw e
  }
}
