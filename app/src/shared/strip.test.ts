import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { createGame } from './game'
import { decodeRow, PROTOCOL, readStrip, rowLooks, sharpened, startHidden, stretchAfter, watchCover, type Block, type Reading } from './strip'

// Strips the addon really drew, recorded in the simulated game by addon/tests/record.js.
// Each is a string of cells, one digit 0 to 7 (R*4 + G*2 + B) per pixel.
const strips = JSON.parse(readFileSync(join(__dirname, 'strips.fixture.json'), 'utf8')) as Record<
  'session' | 'narrow' | 'newer' | 'older' | 'instance' | 'side' | 'battle',
  string[]
>

// The pixels of a strip as the capture gives them: blue, green, red, unused.
function pixels(cells: string, on = 255, off = 0): Uint8Array {
  const row = new Uint8Array(cells.length * 4)
  for (let i = 0; i < cells.length; i++) {
    const v = Number(cells[i])
    row.set([v & 1 ? on : off, v & 2 ? on : off, v & 4 ? on : off, 0], i * 4)
  }
  return row
}
const flip = (cells: string, at: number): string => cells.slice(0, at) + ((Number(cells[at]) + 1) % 8) + cells.slice(at + 1)

test('a recorded session decodes to the positions the game reported', () => {
  const game = createGame()
  const readings = strips.session.map((s) => decodeRow(pixels(s)))
  expect(readings.map((r) => r.kind)).toEqual(Array(6).fill('block'))
  expect(readings.map((r) => (r as Block).negative)).toEqual([false, true, false, true, false, true])

  game.feed(readings[0]!, 1000)
  expect(game.state.sections.pos).toEqual({ zone: 'Elwynn Forest', sub: 'Goldshire', map: 1429, x: 42.34, y: 65.71, facing: 90 })
  readings.slice(1).forEach((r) => game.feed(r, 2000))
  expect(game.state.sections.pos).toEqual({ zone: 'Stormwind City', sub: 'Trade District', map: 1453, x: 61.2, y: 70.8, facing: 180 })
  expect(game.state).toMatchObject({ blocks: 3, lost: 0, corrupt: 0, protocol: null, updatedAt: { pos: 2000 } })
})

test('into a dungeon and out: the position says which instance, and where in it while the game tells', () => {
  const game = createGame()
  const seen = strips.instance.map((s) => {
    game.feed(decodeRow(pixels(s)))
    return game.state.sections.pos
  })
  // A block of another section (the bosses killed, told inside a dungeon) leaves the position as it was.
  expect(seen.filter((pos, i) => pos !== seen[i - 1])).toEqual([
    { zone: 'Elwynn Forest', sub: 'Goldshire', map: 1429, x: 42.34, y: 65.71, facing: 90 },
    { zone: 'The Deadmines', sub: '', facing: 90, inst: { id: 36, name: 'Deadmines', kind: 'party', x: -16, y: -383 } },
    { zone: 'The Deadmines', sub: '', facing: 90, inst: { id: 36, name: 'Deadmines', kind: 'party', x: -64, y: -821 } },
    { zone: 'The Deadmines', sub: '', facing: 90, inst: { id: 36, name: 'Deadmines', kind: 'party' } },
    { zone: 'Westfall', sub: 'Moonbrook', map: 1436, x: 42.3, y: 65.71, facing: 90 },
  ])
})

test('into a battleground and out: its bases come with their pictures, a change comes, and out of it nothing more', () => {
  const game = createGame()
  const seen = strips.battle.map((s) => {
    game.feed(decodeRow(pixels(s)))
    return game.state.sections.bg
  })
  expect(seen.filter((bg, i) => bg !== seen[i - 1])).toEqual([
    { id: 529, map: 1461, p: [[59, 28.2, 16, 'Gold Mine'], [58.8, 58.4, 31, 'Farm']], f: [] },
    { id: 529, map: 1461, p: [[59, 28.2, 16, 'Gold Mine'], [58.8, 58.4, 34, 'Farm']], f: [] },
  ])
  expect(game.state.sections.pos).toMatchObject({ zone: 'Arathi Highlands', map: 1417 })
})

test('a block read many times while it is up counts once', () => {
  const game = createGame()
  for (const s of strips.session) for (let i = 0; i < 5; i++) game.feed(decodeRow(pixels(s)))
  expect(game.state.blocks).toBe(3)
})

test('colors that are not pure still read: a cell is on above the middle of the two levels on the row', () => {
  const usual = decodeRow(pixels(strips.session[0]!))
  expect(usual.kind).toBe('block')
  expect(decodeRow(pixels(strips.session[0]!, 140, 110))).toEqual(usual)
  // A strip drawn dark and at low contrast, as in the camouflage trials.
  expect(decodeRow(pixels(strips.session[0]!, 30, 10))).toEqual(usual)
  expect(decodeRow(pixels(strips.session[1]!, 11, 10))).toEqual(decodeRow(pixels(strips.session[1]!)))
})

// A strip as the addon draws it (each channel at 0 or 50, the rest of the edge grey) through a filter of the graphics card,
// as NVIDIA's game filters change the picture after the game drew it. below: the brightness of the game's picture under the
// strip, which sharpening mixes in. luma: the sharpening works on the brightness, the same for the three channels of a pixel.
function filtered(cells: string, filter: (value: number, channel: number, x: number) => number, sharpen = 0, below = 0, luma = false): Uint8Array {
  const end = Math.ceil(((7 + 2 + ((decodeRow(pixels(cells)) as Block).text.length + 40)) * 8) / 3) // past the block, give or take: grey from there
  const drawn = Array.from(cells, (v, x) => [4, 2, 1].map((bit) => (x > end ? 25 : Number(v) & bit ? 50 : 0)))
  const row = new Uint8Array(cells.length * 4)
  drawn.forEach((rgb, x) => {
    // Unsharp mask over the 3 by 3 pixels around: the strip is the top row, the row above it is itself, the one below the game's.
    const detail = rgb.map((value, c) => {
      let around = 0
      for (const dx of [-1, 0, 1]) around += 2 * drawn[Math.min(drawn.length - 1, Math.max(0, x + dx))]![c]! + below
      return value - around / 9
    })
    const bright = 0.3 * detail[0]! + 0.59 * detail[1]! + 0.11 * detail[2]!
    rgb.forEach((value, c) => (row[x * 4 + 2 - c] = Math.max(0, Math.min(255, Math.round(filter(value + sharpen * (luma ? bright : detail[c]!), c, x))))))
  })
  return row
}

test('a strip through the game filters of the graphics card still reads: tinted, vignetted, sharpened over a bright picture', () => {
  for (const s of [...strips.session, ...strips.instance]) {
    const usual = decodeRow(pixels(s))
    const warm = (v: number, c: number): number => v * [1.15, 1, 0.6][c]! + [8, 2, 0][c]!
    const cold = (v: number, c: number): number => v * [0.55, 0.9, 1.2][c]! + [0, 6, 18][c]!
    const vignette = (v: number, _c: number, x: number): number => v * (0.35 + 0.65 * Math.sin((Math.PI * (x + 0.5)) / s.length))
    const same = (v: number): number => v
    for (const row of [filtered(s, warm), filtered(s, cold), filtered(s, vignette), filtered(s, same, 0.5, 110), filtered(s, same, 0.5, 220), filtered(s, warm, 0.5, 110)])
      expect(decodeRow(row)).toEqual(usual)
  }
  // A filter that takes the colours away leaves nothing to read: never a block that was not drawn.
  const grey = filtered(strips.session[0]!, (v) => v * 0.6 + 10)
  for (let x = 0; x < grey.length; x += 4) grey.fill(Math.round(0.11 * grey[x]! + 0.59 * grey[x + 1]! + 0.3 * grey[x + 2]!), x, x + 3)
  expect(['none', 'corrupt']).toContain(decodeRow(grey).kind)
})

test('a strip sharpened by its brightness still reads: an off channel of one cell is above an on channel of the next', () => {
  const same = (v: number): number => v
  for (const s of [...strips.session, ...strips.instance]) {
    const usual = decodeRow(pixels(s))
    for (const row of [filtered(s, same, 0.75, 0, true), filtered(s, same, 1, 0, true), filtered(s, same, 1, 60, true), filtered(s, same, 1.5, 0, true)])
      expect(decodeRow(row)).toEqual(usual)
  }
})

test('an even row, or one with no strip, is no strip', () => {
  expect(decodeRow(new Uint8Array(1920 * 4).fill(20))).toEqual({ kind: 'none' })
  expect(decodeRow(Uint8Array.from({ length: 1920 * 4 }, (_, i) => (i * 37) % 256))).toEqual({ kind: 'none' })
})

test('a section split into several blocks joins back, in whatever order the parts come', () => {
  const zone = 'Città di Roccavento è qui '.repeat(4)
  const readings = strips.narrow.map((s) => decodeRow(pixels(s)))
  expect(readings.length).toBeGreaterThan(1)

  const game = createGame()
  readings.slice(0, -1).forEach((r) => game.feed(r))
  expect(game.state.sections.pos).toBeUndefined()
  game.feed(readings.at(-1)!)
  expect(game.state.sections.pos?.zone).toBe(zone)

  const shuffled = createGame()
  ;[...readings].reverse().forEach((r) => shuffled.feed(r))
  expect(shuffled.state.sections.pos?.zone).toBe(zone)
})

test('a corrupted strip is refused and changes nothing', () => {
  const game = createGame()
  game.feed(decodeRow(pixels(strips.session[0]!)))
  const before = structuredClone(game.state.sections)

  // One wrong cell: in the id, in the data, in the checksum.
  for (const at of [10, 40, 200]) {
    const reading = decodeRow(pixels(flip(strips.session[2]!, at)))
    expect(reading.kind).toBe('corrupt')
    game.feed(reading)
  }
  expect(game.state.sections).toEqual(before)
  expect(game.state).toMatchObject({ blocks: 1, corrupt: 3 })
})

test('an hour of the game far off the one counted is taken only when it is told again', () => {
  const odd: [number, number][] = [], game = createGame(true, (told, counted) => odd.push([told, counted]))
  let id = 0
  const tell = (m: number, seconds: number): number => {
    game.feed({ kind: 'block', id: ++id, negative: false, section: 'time', version: id, part: 1, total: 1, text: JSON.stringify({ m }) }, seconds * 1000)
    return (game.state.sections.time as { m: number }).m
  }
  expect(tell(120, 0)).toBe(120) // the first is taken as it is
  expect(tell(720, 15)).toBe(120) // noon at two in the night, once
  expect(tell(121, 30)).toBe(121)
  expect(odd).toEqual([[720, 120]])
  expect(tell(720, 45)).toBe(121)
  expect(tell(720, 47)).toBe(121) // the same telling seen again, not another
  expect(tell(300, 60)).toBe(121) // another odd one says nothing for the first
  expect(tell(300, 90)).toBe(300) // told twice: so it is
  expect(odd).toEqual([[720, 120], [720, 121], [300, 121]])
  // Counted on while nothing comes, and over midnight.
  expect(tell(1438, 100)).toBe(300)
  expect(tell(1438, 130)).toBe(1438)
  expect(tell(58, 130 + 3600)).toBe(58)
  expect(odd).toHaveLength(4)
})

test("the second of the server says how far ahead its clock is: the most of the readings, until this PC's clock is set anew", () => {
  const { state, feed } = createGame()
  let id = 0
  const tell = (data: object, now: number): void => feed({ kind: 'block', id: ++id, section: 'time', version: id, part: 1, total: 1, text: JSON.stringify(data) } as Reading, now)
  tell({ m: 600 }, 0)
  expect(state.ahead).toBeUndefined() // an addon before 1.16
  tell({ m: 600, s: 100 }, 1_000)
  expect(state.ahead).toBe(99_500)
  tell({ m: 600, s: 115 }, 15_200)
  expect(state.ahead).toBe(100_300)
  tell({ m: 600, s: 130 }, 31_400) // told late
  expect(state.ahead).toBe(100_300)
  tell({ m: 601, s: 145 }, 105_000) // this PC's clock went on by a minute
  expect(state.ahead).toBe(40_500)
})

test('a row that is not a strip is nothing at all', () => {
  expect(decodeRow(new Uint8Array(1920 * 4))).toEqual({ kind: 'none' })
  expect(decodeRow(new Uint8Array(1920 * 4).fill(255))).toEqual({ kind: 'none' })
  expect(decodeRow(new Uint8Array(0))).toEqual({ kind: 'none' })
  expect(decodeRow(pixels(flip(strips.session[0]!, 0)))).toEqual({ kind: 'none' }) // a broken magic byte
})

test('a strip cut short by a narrow capture is corrupt, not a crash', () => {
  expect(decodeRow(pixels(strips.session[0]!.slice(0, 60)))).toEqual({ kind: 'corrupt' })
})

test('a missing block is counted as lost; the numbers restarting is not a loss', () => {
  const game = createGame()
  const [first, , , , third] = strips.session.map((s) => decodeRow(pixels(s)))
  game.feed(first!)
  game.feed(third!)
  expect(game.state).toMatchObject({ blocks: 2, lost: 1 })
  game.feed(first!) // the interface reloaded
  expect(game.state).toMatchObject({ blocks: 3, lost: 1 })
})

test('a strip down the left side decodes as a row does, its cells from the top down', () => {
  const game = createGame()
  const readings = strips.side.map((s) => decodeRow(pixels(s)))
  expect(strips.side[0]!.length).toBe(1080)
  expect(readings.map((r) => r.kind === 'block' && r.negative)).toEqual([false, true])
  readings.forEach((r) => game.feed(r, 1000))
  expect(game.state.sections.pos).toMatchObject({ zone: 'Elwynn Forest', sub: 'Goldshire', x: 42.34, y: 65.71 })
})

test('an addon with a newer protocol is not read, and the app says to update the app', () => {
  const game = createGame()
  game.feed(decodeRow(pixels(strips.session[0]!)))
  const readings = strips.newer.map((s) => decodeRow(pixels(s)))
  expect(readings).toEqual([{ kind: 'protocol', protocol: 3 }, { kind: 'protocol', protocol: 3 }])

  game.feed(readings[0]!)
  game.feed(readings[1]!)
  expect(game.state.protocol, 'two odd readings are not yet believed').toBeNull()
  game.feed(readings[0]!)
  expect(game.state.protocol).toEqual({
    addon: 3,
    app: PROTOCOL,
    update: 'app',
    message: 'The Twinmap Forever addon is newer than this app (protocol 3, this app speaks 2). Close Twinmap and open it again: it updates itself when it starts.',
  })
  expect(game.state.sections.pos?.zone, 'what was known stays').toBe('Elwynn Forest')

  game.feed(decodeRow(pixels(strips.session[2]!)))
  expect(game.state.protocol, 'a strip it can read clears the message').toBeNull()
})

test('an addon one protocol behind is still read: its map stays until it is updated', () => {
  const game = createGame()
  const readings = strips.older.map((s) => decodeRow(pixels(s)))
  expect(readings.map((r) => r.kind)).toEqual(['block', 'block'])
  readings.forEach((r) => game.feed(r, 1000))
  expect(game.state.protocol).toBeNull()
  expect(game.state.sections.pos?.zone).toBe('Elwynn Forest')
})

test('a strip whose protocol byte is misread is corrupt, not an addon to update', () => {
  // Cell 7 holds the bit of protocol 2: off, the strip says protocol 0 and its sum no longer holds.
  const cells = strips.session[0]!, zero = cells.slice(0, 7) + '0' + cells.slice(8)
  expect(cells[7]).toBe('2')
  expect(decodeRow(pixels(zero)).kind).toBe('corrupt')
})

test('an addon with an older protocol: the app says to update the addon', () => {
  const game = createGame()
  for (let i = 0; i < 3; i++) game.feed({ kind: 'protocol', protocol: 0 })
  expect(game.state.protocol).toMatchObject({ addon: 0, update: 'addon' })
  expect(game.state.protocol?.message).toMatch(/Update the addon from CurseForge, then restart the game\.$/)
})

// A game at 1920 pixels stretched over a monitor of 2560, as the screen does it: each pixel the
// blend of the two cells it lies between.
function stretched(row: Uint8Array, wide: number): Uint8Array {
  const cells = row.length >> 2, out = new Uint8Array(wide * 4)
  for (let x = 0; x < wide; x++) {
    const u = Math.max(0, Math.min(cells - 1, ((x + 0.5) * cells) / wide - 0.5)), a = Math.floor(u), b = Math.min(cells - 1, a + 1), t = u - a
    for (let c = 0; c < 3; c++) out[x * 4 + c] = Math.round(row[a * 4 + c]! * (1 - t) + row[b * 4 + c]! * t)
  }
  return out
}

test('a strip stretched to fill a wider monitor reads as the one the game drew, also at low contrast', () => {
  for (const s of strips.session) {
    const usual = decodeRow(pixels(s))
    expect(readStrip(stretched(pixels(s, 101, 0), 2560))).toEqual({ reading: usual, drew: 1920 })
    expect(readStrip(stretched(pixels(s), 3840), 1920)).toEqual({ reading: usual, drew: 1920 })
  }
  expect(readStrip(pixels(strips.session[0]!), 1280), 'not stretched any more').toEqual({ reading: decodeRow(pixels(strips.session[0]!)), drew: 1920 })
  expect(readStrip(new Uint8Array(2560 * 4).fill(50))).toEqual({ reading: { kind: 'none' } })
  expect(readStrip(Uint8Array.from({ length: 2560 * 4 }, (_, i) => (i * 37) % 256))).toEqual({ reading: { kind: 'none' } })
})

test('a strip drawn at the size of a MacBook panel reads on the bigger picture macOS keeps for it', () => {
  const s = strips.session[0]!, usual = decodeRow(pixels(s))
  // The 16 inch MacBook Pro of 2019: 3072 pixels wide, and 3584 in the size macOS shows it at from the start.
  for (const [cells, wide] of [[3072, 3584], [3072, 4096], [2880, 3360]] as const) {
    const row = new Uint8Array(cells * 4).fill(50)
    row.set(pixels(s, 101, 0))
    expect(readStrip(stretched(row, wide)), `${cells} on ${wide}`).toEqual({ reading: usual, drew: cells })
  }
})

test('a strip drawn at a width of no list reads, and tells that width near enough for the minimap', () => {
  const s = strips.session[0]!, usual = decodeRow(pixels(s))
  for (const [cells, wide] of [[1933, 2940], [2511, 2936], [2101, 5120], [2900, 2940]] as const) {
    const row = new Uint8Array(cells * 4).fill(25)
    row.set(pixels(s, 50, 0))
    const read = readStrip(stretched(row, wide))
    expect(read.reading, `${cells} on ${wide}`).toEqual(usual)
    expect(Math.abs(read.drew! - cells) / cells, `${cells} on ${wide}`).toBeLessThan(0.002)
    expect(readStrip(stretched(row, wide), read.drew).reading, 'the width kept').toEqual(usual)
    expect(readStrip(stretched(row, wide), 1234).reading, 'another width known, from before').toEqual(usual)
  }
})

test('a strip that ends before the row does reads, however bright the picture is past its end, stretched or not', () => {
  for (const s of strips.session.slice(0, 2)) for (const [cells, wide] of [[2560, 2560], [2560, 4096], [2563, 4096]] as const) for (const bright of [40, 110, 255]) {
    const row = Uint8Array.from({ length: cells * 4 }, (_, i) => (i % 4 === 3 ? 0 : i < 2400 * 4 ? 25 : 8 + ((i * 37) % (bright - 7))))
    row.set(pixels(s, 50, 0))
    expect(readStrip(cells === wide ? row : stretched(row, wide)).reading, `${cells} on ${wide}, up to ${bright}`).toEqual(decodeRow(pixels(s)))
  }
})

test('a stretched strip in negative still reads; an even row and one of a scene are no strip at any width', () => {
  const row = pixels(strips.session[0]!, 101, 0), negative = row.map((v, i) => (i % 4 === 3 ? 0 : 101 - v))
  const read = readStrip(stretched(negative, 2560))
  expect(read.drew).toBe(1920)
  expect(read.reading).toMatchObject({ kind: 'block', negative: true, section: (decodeRow(row) as Block).section })
  expect(readStrip(new Uint8Array(1920 * 4).fill(40), 1920)).toEqual({ reading: { kind: 'none' } })
  const scene = Uint8Array.from({ length: 2560 * 4 }, (_, i) => Math.round(90 + 50 * Math.sin(i / 600) + ((i * 7919) % 31)))
  expect(readStrip(scene, 1920)).toEqual({ reading: { kind: 'none' } })
})

test('the stretch comes from the edge the strip is on, not from the others read in turn while it does not show', () => {
  const top = stretched(pixels(strips.session[0]!), 2560), side = new Uint8Array(1440 * 4).fill(50)
  let stretch = stretchAfter(1, top, readStrip(top).drew)
  expect(stretch).toBeCloseTo(2560 / 1920)
  stretch = stretchAfter(stretch, side, readStrip(side, 1920).drew)
  expect(stretch, 'a side holds no block: the stretch stays').toBeCloseTo(2560 / 1920)
  expect(stretchAfter(1, pixels(strips.side[0]!), readStrip(pixels(strips.side[0]!)).drew), 'a strip down a side').toBe(1)
})

test('a column down the side of a game stretched to fill a higher monitor reads at the height the game drew', () => {
  const usual = decodeRow(pixels(strips.side[0]!))
  expect(readStrip(stretched(pixels(strips.side[0]!), 1440))).toEqual({ reading: usual, drew: 1080 })
})

test('rows read off the real game at 1920 by 1080 on a monitor of 2560 hold a strip', () => {
  const real = JSON.parse(readFileSync(join(__dirname, 'strip-stretched.fixture.json'), 'utf8')) as { rows: { first: number[] }[] }
  // Only the start of each row was kept: enough for the bytes that say it is a strip of ours.
  for (const { first } of real.rows) {
    const row = new Uint8Array(2560 * 4)
    row.set(first)
    expect(decodeRow(row).kind, 'as it is, no strip').toBe('none')
    const head = readStrip(row, 1920).reading
    expect(head.kind).toBe('none') // a row cut short is no block; its start is checked below
    const cells = [...Array(19).keys()].map((i) => Math.round(((i + 0.5) * 2560) / 1920 - 0.5)).map((x) => (first[x * 4 + 2]! > 50 ? 4 : 0) | (first[x * 4 + 1]! > 50 ? 2 : 0) | (first[x * 4]! > 50 ? 1 : 0))
    const bits = cells.map((v) => v.toString(2).padStart(3, '0')).join('')
    expect(['c71b01', '38e4fe']).toContain(parseInt(bits.slice(0, 24), 2).toString(16))
  }
})

test('a section sent again the same stays the object it was, with the time it came again', () => {
  const game = createGame()
  let id = 0
  const send = (text: string, version: number, now: number): void => game.feed({ kind: 'block', id: ++id, negative: false, section: 'sheet', version, part: 1, total: 1, text }, now)
  send('{"rev":3}', 1, 1000)
  const first = game.state.sections.sheet
  send('{"rev":3}', 2, 2000)
  expect(game.state.sections.sheet).toBe(first)
  expect(game.state.updatedAt.sheet).toBe(2000)
  send('{"rev":4}', 3, 3000)
  expect(game.state.sections.sheet).toEqual({ rev: 4 })
  expect(game.state.sections.sheet).not.toBe(first)
})

test("another character: what the one before had and the new one does not send is dropped, what it sends stays", () => {
  const game = createGame()
  let id = 0, version = 0
  const send = (section: string, data: unknown, now: number): void => game.feed({ kind: 'block', id: ++id, negative: false, section, version: ++version, part: 1, total: 1, text: JSON.stringify(data) }, now)
  send('char', { level: 20, name: 'Castor Twinmap' }, 1000)
  send('guide', { src: 'Polestar', id: 'elwynn' }, 1000)
  send('questie', { icons: [] }, 1000)
  // The interface starts over (the block numbers with it) for Pollux, who has no guide addon on: Questie comes before his sheet.
  id = 0
  send('questie', { icons: [1] }, 5000)
  send('char', { level: 12, name: 'Pollux Twinmap' }, 5000)
  expect(game.state.sections.guide).toBeUndefined()
  expect(game.state.updatedAt.guide).toBeUndefined()
  expect(game.state.sections.questie).toEqual({ icons: [1] })
  expect(game.state.sections.char).toMatchObject({ name: 'Pollux Twinmap' })
  // A reload of the same character drops nothing.
  send('guide', { src: 'Polestar', id: 'dunmorogh' }, 6000)
  id = 0
  send('char', { level: 13, name: 'Pollux Twinmap' }, 9000)
  expect(game.state.sections.guide).toEqual({ src: 'Polestar', id: 'dunmorogh' })
})

test('a strip at rest whose start is past the screens is told from the picture and from a strip that is whole', () => {
  const row = (...runs: [number, number][]): Uint8Array => Uint8Array.from(runs.flatMap(([n, v]) => Array.from({ length: n }, () => [v, v, v, 0]).flat()))
  expect(startHidden(row([960, 0], [2560, 25]))).toBe(true)
  expect(startHidden(row([3520, 25]))).toBe(false) // whole: nothing hides it
  expect(startHidden(row([3520, 0]))).toBe(false) // a black screen
  expect(startHidden(row([960, 0], [2500, 25], [60, 90]))).toBe(false) // the game's picture
  expect(startHidden(pixels(strips.session[0]!))).toBe(false)
  expect(startHidden(new Uint8Array())).toBe(false)
})

// The edge of the game's window, line by line, as a filter that sharpens leaves its first line: each pixel away from the mean of
// its neighbours. A strip (its cells, then the even grey), a still line beside it or not, then a picture dark to bright.
function edgeOf(cells: string, shield: boolean, strength: number, picture = (x: number): number => 20 + (x / 1920) * 200): [Uint8Array, Uint8Array] {
  const wide = 1920, grey = [25, 25, 25], lines: number[][][] = []
  if (cells) lines.push(Array.from({ length: wide }, (_, x) => (x < cells.length ? [4, 2, 1].map((bit) => (Number(cells[x]) & bit ? 50 : 0)) : grey)))
  if (shield) lines.push(Array.from({ length: wide }, () => grey))
  while (lines.length < 3) lines.push(Array.from({ length: wide }, (_, x) => [1, 0.9, 0.6].map((c) => picture(x) * c)))
  const at = (y: number, x: number): number[] => lines[Math.max(0, y)]![Math.min(wide - 1, Math.max(0, x))]!
  const line = (y: number): Uint8Array =>
    Uint8Array.from(Array.from({ length: wide }, (_, x) => [0, 1, 2].map((c) => {
      let sum = 0
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += at(y + dy, x + dx)[c]!
      return Math.max(0, Math.min(255, Math.round(at(y, x)[c]! + strength * (at(y, x)[c]! - sum / 9))))
    })).flat())
  return [line(0), line(1)]
}

test('a filter that sharpens the picture is told from the line it leaves of the strip, and the still line beside the strip keeps it out', () => {
  const block = strips.narrow[0]!, asRow = (rgb: Uint8Array): Uint8Array => Uint8Array.from(Array.from({ length: rgb.length / 3 }, (_, i) => [rgb[i * 3 + 2]!, rgb[i * 3 + 1]!, rgb[i * 3]!, 0]).flat())
  for (const strength of [0.5, 1, 2]) {
    expect(sharpened(...edgeOf('7', false, strength))).toBe(true) // at rest
    expect(sharpened(...edgeOf(block, false, strength))).toBe(true)
    expect(sharpened(...edgeOf('7', true, strength))).toBe(false)
  }
  const bright = (): number => 220
  expect(readStrip(asRow(edgeOf(block, false, 1, bright)[0])).reading.kind).not.toBe('block')
  expect(readStrip(asRow(edgeOf(block, true, 1, bright)[0])).reading.kind).toBe('block')
  // No filter: the strip, the game's picture with or without one, a black border.
  expect(sharpened(...edgeOf('7', false, 0))).toBe(false)
  expect(sharpened(...edgeOf(block, false, 0))).toBe(false)
  expect(sharpened(...edgeOf('', false, 0))).toBe(false)
  expect(sharpened(...edgeOf('', false, 1, (x) => (x / 1920) * 60))).toBe(false)
  expect(sharpened(new Uint8Array(5760), edgeOf('', false, 0)[0])).toBe(false)
})

test('the log says what an edge shows when no strip reads there', () => {
  const strip = strips.session[0]!
  expect(rowLooks(pixels(strip))).toBe('a strip that reads')
  expect(rowLooks(pixels(flip(strip, 40)))).toBe('a strip that does not read')
  expect(rowLooks(pixels('0'.repeat(strip.length), 255, 12))).toBe('one colour 12,12,12')
  expect(rowLooks(pixels('0'.repeat(strip.length), 255, 12).map((v, i) => (i % 4 === 3 ? 0 : v + (i % 3))))).toBe('one colour 14,14,14') // noise stays one colour
  const picture = Uint8Array.from({ length: 400 }, (_, i) => (i % 4 === 3 ? 0 : (i * 37) % 256))
  expect(rowLooks(picture)).toMatch(/^\d+ colours, red \d+-\d+, green \d+-\d+, blue \d+-\d+, starts( \d+,\d+,\d+){5}$/)
  // The strip at rest, ending before the row does.
  const short = Uint8Array.from({ length: 4000 }, (_, i) => (i % 4 === 3 ? 0 : i < 3200 ? 25 : (i * 37) % 200))
  expect(rowLooks(short)).toMatch(/, starts( 25,25,25){5}, grey 0-800 of 1000$/)
})

test('a window over part of the strip is found by the long blocks that never read, and the blocks asked for get shorter until they do', () => {
  // Blocks as the addon draws them on an edge of 5120 cells: the position, then a long one, under an overlay from cell `from` on.
  const run = (from: number, most = 5120, torn = false): (number | null)[] => {
    const seen = watchCover(), told: (number | null)[] = []
    let id = 0
    const read = (cells: number, whole: boolean): void => {
      const reading = (whole ? { kind: 'block', id, cells } : { kind: 'corrupt', id, cells }) as Reading
      const say = seen(reading)
      if (say !== null) told.push((most = say))
    }
    for (let i = 0; i < 40; i++) {
      id++
      read(300, true)
      id++
      if (torn) read(most, false) // caught halfway, then whole, then halfway again
      read(most, most <= from)
      if (torn) read(most, false)
    }
    return told
  }
  expect(run(2500)).toEqual([2560, 1280])
  expect(run(4000)).toEqual([2560])
  expect(run(5120)).toEqual([]) // nothing over it
  expect(run(5120, 5120, true)).toEqual([])
  expect(run(500)).toEqual([2560, 1280, 640]) // no shorter than that
  // Nothing reads at all (a filter on the picture): shorter blocks would not help.
  const seen = watchCover()
  for (let id = 0; id < 40; id++) expect(seen({ kind: 'corrupt', id, cells: 5000 })).toBeNull()
})

test('a strip that does not read tells how long it is', () => {
  const strip = strips.session[2]!, whole = decodeRow(pixels(strip)) as Block
  expect(whole.cells).toBeLessThanOrEqual(strip.length)
  expect(decodeRow(pixels(flip(strip, 40)))).toEqual({ kind: 'corrupt', id: whole.id, cells: whole.cells })
})
