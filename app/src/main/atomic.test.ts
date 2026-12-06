import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { writeAtomic } from './atomic'

test("a write of a file leaves alone the part another writer of it has not renamed yet, and leaves no part of its own", () => {
  const folder = mkdtempSync(join(tmpdir(), 'twinmap-atomic-')), file = join(folder, 'tex.bin')
  // Another worker half way through the same file: its part is written, not yet renamed. With one shared name for
  // the part, this write took it over and renamed it, and the other worker's rename found nothing (ENOENT).
  writeFileSync(`${file}.part`, 'the other one')
  writeFileSync(`${file}.0a1b2c3d.part`, 'the other one')
  writeAtomic(file, 'this one')
  expect(readFileSync(file, 'utf8')).toBe('this one')
  expect(readdirSync(folder).sort()).toEqual(['tex.bin', 'tex.bin.0a1b2c3d.part', 'tex.bin.part'])
})
