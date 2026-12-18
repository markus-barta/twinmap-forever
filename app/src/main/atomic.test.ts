import { spawn } from 'node:child_process'
import { once } from 'node:events'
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

test.runIf(process.platform === 'win32')('a file another program has open for a moment is waited for', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'twinmap-atomic-')), file = join(folder, 'buildings.json')
  writeFileSync(file, 'the old one')
  // another process reads it, as an antivirus does, for less than the writer waits
  const reader = spawn(process.execPath, ['-e', `const fs = require('fs'); const fd = fs.openSync(${JSON.stringify(file)}, 'r'); console.log('open'); setTimeout(() => fs.closeSync(fd), 80)`])
  await once(reader.stdout, 'data')
  writeAtomic(file, 'the new one')
  expect(readFileSync(file, 'utf8')).toBe('the new one')
  expect(readdirSync(folder)).toEqual(['buildings.json'])
})
