import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { startRun } from './run'

const fresh = (): string => join(mkdtempSync(join(tmpdir(), 'twinmap-run-')), 'run.json')
const HOUR = 3_600_000
/** The number of a process that has ended. */
const ended = (): number => spawnSync(process.execPath, ['-e', '']).pid

test('a run that closed is not told of, one that did not is, once', () => {
  const file = fresh(), booted = Date.now() - HOUR
  const first = startRun(file, '1.0.0', booted)
  expect(first.fell, 'never ran').toBeNull()
  first.close()
  expect(existsSync(file)).toBe(false)
  expect(startRun(file, '1.0.0', booted).fell, 'the one before closed').toBeNull()
  writeFileSync(file, JSON.stringify({ pid: ended(), at: Date.now() - 1000, version: '1.0.0' }))
  const after = startRun(file, '1.1.0', booted)
  expect(after.fell).toBe('1.0.0')
  after.close()
  expect(startRun(file, '1.1.0', booted).fell, 'told once').toBeNull()
})

test('a computer started again since is not a fall of the app', () => {
  const file = fresh()
  writeFileSync(file, JSON.stringify({ pid: ended(), at: Date.now() - 2 * HOUR, version: '1.0.0' }))
  expect(startRun(file, '1.0.0', Date.now() - HOUR).fell).toBeNull()
  expect(JSON.parse(readFileSync(file, 'utf8')).pid, 'this run is watched').toBe(process.pid)
})

test('another Twinmap still open keeps its file', () => {
  const file = fresh(), other = JSON.stringify({ pid: process.ppid, at: Date.now() - 1000, version: '1.0.0' })
  writeFileSync(file, other)
  const second = startRun(file, '1.0.0', Date.now() - HOUR)
  expect(second.fell).toBeNull()
  second.close()
  expect(readFileSync(file, 'utf8')).toBe(other)
})

test('a file cut short stops nothing', () => {
  const file = fresh()
  writeFileSync(file, '{"pid":')
  expect(startRun(file, '1.0.0').fell).toBeNull()
})
