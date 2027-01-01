import { expect, test } from 'vitest'
import { readStrip } from '../shared/strip'
import fixtures from '../shared/strips.fixture.json'
import { contentTop, FOREVER_PROGRAM, inContent, topAgain, windowRecord } from './capture-darwin-frame'

test('reads the needed Quartz window fields even when a hidden window has no title or on-screen flag', () => {
  const record = { id: 12, pid: 200, bounds: { x: -640, y: 15, width: 640, height: 480 }, layer: 0 }
  expect(windowRecord(record)).toEqual({ ...record, onScreen: false, title: null })
  expect(windowRecord({ ...record, onScreen: true, title: '魔兽世界' })).toEqual({ ...record, onScreen: true, title: '魔兽世界' })
  expect(windowRecord({ ...record, id: null })).toBeNull()
  expect(windowRecord({ ...record, layer: null })).toBeNull()
  expect(windowRecord({ ...record, bounds: { ...record.bounds, width: 0 } })).toBeNull()
})

test('recognizes the Forever executable independently of its window title', () => {
  const executable = '/Applications/World of Warcraft/_forever_/World of Warcraft.app/Contents/MacOS/World of Warcraft'
  expect(FOREVER_PROGRAM.test(executable)).toBe(true)
  expect(FOREVER_PROGRAM.test(executable.replace('_forever_', '_retail_'))).toBe(false)
  expect(FOREVER_PROGRAM.test(executable + ' Launcher')).toBe(false)
})

test('uses Retina pixels for the standard title bar and a verified strip for custom chrome', () => {
  const cells = fixtures.narrow[0]!
  const strip = Buffer.from(Array.from(cells, Number).flatMap((v) => [v & 1 ? 255 : 0, v & 2 ? 255 : 0, v & 4 ? 255 : 0, 255]))
  const blank = Buffer.alloc(strip.length)
  const frame = { height: 400, scale: 2, titleBar: 28 }
  expect(contentTop(frame, () => blank)).toEqual({ top: 56, strip: 56, confirmed: false })
  expect(contentTop(frame, (y) => y === 64 ? strip : blank)).toEqual({ top: 64, strip: 64, confirmed: true })
  expect(contentTop({ ...frame, titleBar: 0 }, () => blank)).toEqual({ top: 0, strip: 0, confirmed: false })
  expect(contentTop(frame, (y) => y === 0 ? strip : blank)).toEqual({ top: 0, strip: 0, confirmed: true })
})

test('fullscreen under the notch of a MacBook that shows its screen scaled: the strip is found on the first row, stretched as it is', () => {
  // A MacBook Air of 2022 as it comes: a panel 2560 pixels wide, a desktop of 2940. The window starts under the notch, so it
  // is not as high as the screen, and the title bar told is one it does not have.
  const drawn = 2560, wide = 2940, cells = fixtures.narrow[0]!.padEnd(drawn, '0'), strip = Buffer.alloc(wide * 4)
  for (let x = 0; x < wide; x++) {
    const v = Number(cells[Math.min(drawn - 1, Math.floor(((x + 0.5) * drawn) / wide))])
    strip.set([v & 1 ? 50 : 0, v & 2 ? 50 : 0, v & 4 ? 50 : 0, 255], x * 4)
  }
  const picture = Buffer.from(Array.from({ length: wide * 4 }, (_, i) => (i * 37) % 256))
  expect(contentTop({ height: 1848, scale: 2, titleBar: 28 }, (y) => (y === 0 ? strip : picture))).toEqual({ top: 0, strip: 0, confirmed: true })
})

test('the whole screen of a MacBook with a notch: the strip is under the notch, two pixels a cell at a width of no list, and the picture starts at the top', () => {
  const drawn = 1422, wide = 2940, cells = fixtures.narrow[0]!, strip = Buffer.alloc(wide * 4)
  for (let x = 0; x < wide; x++) {
    const cell = cells[Math.floor(((x + 0.5) * drawn) / wide)], v = Number(cell ?? 0), on = cell === undefined ? 25 : 50
    strip.set(cell === undefined ? [on, on, on, 255] : [v & 1 ? on : 0, v & 2 ? on : 0, v & 4 ? on : 0, 255], x * 4)
  }
  const picture = Buffer.from(Array.from({ length: wide * 4 }, (_, i) => 20 + ((i * 37) % 23)))
  expect(contentTop({ height: 1912, scale: 2, titleBar: 0 }, (y) => (y === 64 || y === 65 ? strip : picture))).toEqual({ top: 0, strip: 64, confirmed: true })
})

test('scaled to the screen, a row only partly the strip reads over a clear sky and not over a street: looked for again, the whole row is found', () => {
  const wide = 2940, cells = fixtures.narrow[0]!, frame = { height: 1912, scale: 2, titleBar: 0 }
  // The strip on row 65, and half of it on row 64, over what the game shows behind it.
  const over = (behind: (x: number) => number, drawn = true) => (y: number): Buffer => {
    const part = !drawn ? 0 : y === 65 ? 1 : y === 64 ? 0.5 : 0
    return Buffer.from(Array.from({ length: wide }, (_, x) => [1, 2, 4].map((bit) => {
      const strip = x < cells.length ? (Number(cells[x]) & bit ? 50 : 0) : 25
      return Math.round(strip * part + behind(x) * (1 - part))
    }).concat(255)).flat())
  }
  const sky = over(() => 180), street = over((x) => 60 + ((x * 37) % 150))
  const first = contentTop(frame, sky)
  expect(first).toEqual({ top: 0, strip: 64, confirmed: true })
  expect(readStrip(street(64)).reading.kind).not.toBe('block')
  expect(topAgain({ ...frame, ...first }, street)).toEqual({ top: 0, strip: 65, confirmed: true })
  // No strip at this moment: the row known before is kept, for what is counted from it, and a guess stays a guess.
  expect(topAgain({ ...frame, ...first }, over((x) => 60 + ((x * 37) % 150), false))).toEqual(first)
  expect(topAgain({ ...frame, top: 0, strip: 0, confirmed: false }, over(() => 180, false))).toEqual({ top: 0, strip: 0, confirmed: false })
})

test('rectangles are measured from the content origin and stop at the physical edges', () => {
  const frame = { width: 800, height: 300, top: 56 }
  expect(inContent(frame, 0, 0, 800, 244)).toBe(true)
  expect(inContent(frame, 790, 234, 10, 10)).toBe(true)
  expect(inContent(frame, 790, 235, 10, 10)).toBe(false)
  expect(inContent(frame, -1, 0, 1, 1)).toBe(false)
  expect(inContent(frame, 0.25, 0, 1, 1)).toBe(false)
  expect(inContent(frame, 0, 0, 0, 1)).toBe(false)
})
