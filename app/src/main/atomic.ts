import { renameSync, writeFileSync } from 'node:fs'

/** Writes a file under another name first, then renames it: the file is either whole or as it was. */
export function writeAtomic(file: string, data: string | Uint8Array): void {
  writeFileSync(file + '.part', data)
  renameSync(file + '.part', file)
}
