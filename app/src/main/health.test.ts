import { expect, test } from 'vitest'
import { errorsFor } from '../../../server/src/index'
import { clean, describe, fault, look, pageError, report, startHealth } from './health'

const GAME = 'C:\\Users\\sebas\\Games\\World of Warcraft'
const PLACES: [string, string][] = [[GAME, '<game>'], ['C:\\Users\\sebas', '<home>']]
const NAMES = ['sebas', 'DESKTOP-K2', 'Catubbio', 'Sucameli']

test('an error is told with its code, three places of its stack and what emitted it', () => {
  const e = Object.assign(new Error('write EPIPE'), { code: 'EPIPE', syscall: 'write' })
  e.stack = [
    'Error: write EPIPE',
    '    at afterWriteDispatched (node:internal/stream_base_commons:138:10)',
    '    at writeGeneric (node:internal/stream_base_commons:129:3)',
    '    at Socket._writeGeneric (node:net:966:11)',
    '    at Socket._write (node:net:978:8)',
    "Emitted 'error' event on Socket instance at:",
    '    at emitErrorNT (node:internal/streams/destroy:170:8)',
  ].join('\n')
  expect(describe(e)).toBe("Error: write EPIPE at afterWriteDispatched (node:internal/stream_base_commons:138:10) at writeGeneric (node:internal/stream_base_commons:129:3) at Socket._writeGeneric (node:net:966:11) Emitted 'error' event on Socket instance at:")
  // A code the message does not say is added; a thing that is not an error is told as it is.
  expect(describe(Object.assign(new Error('the file is busy'), { code: 'EBUSY', stack: 'Error: the file is busy' }))).toBe('Error: the file is busy (EBUSY)')
  expect(describe('gone')).toBe('gone')
})

test('a line leaves with no folder and no name in it, or not at all', () => {
  expect(clean(`ENOENT: no such file or directory, open '${GAME}\\_forever_\\Interface\\AddOns\\QuestieDB\\QuestieDB_Forever.toc'`, PLACES, NAMES)).toBe("ENOENT: no such file or directory, open '<game>\\_forever_\\Interface\\AddOns\\QuestieDB\\QuestieDB_Forever.toc'")
  expect(clean('read C:/Users/sebas/Games/World of Warcraft/Data/data.000', PLACES, NAMES)).toBe('read <game>/Data/data.000')
  expect(clean('at readTable (D:\\Other\\twinmap\\out\\main\\index.js:12:5)', PLACES, NAMES)).toBe('at readTable (index.js:12:5)')
  expect(clean('at x (/home/someone/app/main.js:1:1)', PLACES, NAMES)).toBe('at x (main.js:1:1)')
  expect(clean('the sheet of Catubbio Sucameli on DESKTOP-K2 could not be read', PLACES, NAMES)).toBe('the sheet of <name> <name> on <name> could not be read')
  expect(clean('Catubbios and 1/2 stay', PLACES, NAMES)).toBe('Catubbios and 1/2 stay')
  expect(clean('two\nlines', PLACES, NAMES)).toBe('two lines')
  expect(clean('x'.repeat(400), PLACES, NAMES)).toHaveLength(300)
  expect(clean('\\\\server\\share', PLACES, NAMES)).toBe('share')
})

test('a report holds what was kept while the choice was on, and the server takes it as it is', () => {
  let on = false
  const stop = startHealth(() => on, () => null, () => [], () => [], () => {}).stop
  fault('kept while off')
  look(10, true)
  expect(report(PLACES, NAMES)).toBeNull()
  on = true
  fault(`map: cannot open ${GAME}\\Data`)
  fault(`map: cannot open ${GAME}\\Data`)
  for (const ms of [100, 200, 300, 400, 5000]) look(ms, ms < 400)
  const kept = report(PLACES, NAMES)!
  expect(kept).toEqual({ id: kept.id, errors: ['map: cannot open <game>\\Data'], looks: 5, failed: 2, ms: [300, 5000, 5000] })
  expect('error' in errorsFor(new URLSearchParams({ app: '0.14.0', build: '1.60.1.70938', locale: 'enUS', os: process.platform }), JSON.stringify(kept))).toBe(false)
  expect(report(PLACES, NAMES), 'taken away').toBeNull()
  stop()
})

test('an error of the page says the file and the line it came from, and nothing of the folders', () => {
  const thrown = "Uncaught TypeError: Cannot read properties of undefined (reading 'clearRect')"
  const line = pageError(thrown, 'file:///C:/Users/sebas/AppData/Local/Programs/twinmap/resources/app.asar/out/renderer/assets/index-ZTryeXik.js', 41027)
  expect(line).toBe("page: Uncaught TypeError: Cannot read properties of undefined (reading 'clearRect') (index-ZTryeXik.js:41027)")
  expect(clean(line, PLACES, NAMES)).toBe(line)
  expect(pageError('Uncaught Error: x', 'http://localhost:5173/src/Map.svelte?t=1', 12)).toBe('page: Uncaught Error: x (Map.svelte:12)')
  expect(pageError('Uncaught Error: x', '', 0)).toBe('page: Uncaught Error: x')
})

test('an error of the page that brings its stack says who called, with nothing of the folders', () => {
  const at = 'file:///C:/Users/sebas/Program%20Files%20(x86)/Twinmap/resources/app.asar/out/renderer/assets'
  const thrown = [
    'Uncaught (in promise) Error: Attempted to load an infinite number of tiles',
    `    at NewClass._update (${at}/index-C4W8PnxP.js:43843:13)`,
    '    at Array.forEach (<anonymous>)',
    `    at async Object.setView [as go] (${at}/index-C4W8PnxP.js:36200:5)`,
    `    at ${at}/terrain3d-A1.js:12:3`,
  ].join('\n')
  const line = pageError(thrown, `${at}/index-C4W8PnxP.js`, 7)
  expect(line).toBe('page: Uncaught (in promise) Error: Attempted to load an infinite number of tiles (index-C4W8PnxP.js:43843) in _update:43843 < setView:36200 < ?:terrain3d-A1.js:12')
  expect(clean(line, PLACES, NAMES)).toBe(line)
})
