import { expect, test } from 'vitest'
import { facingOf, levelsOf, locate, readsMinimap, SURE, type Box, type Mosaic } from './minimap'

// Rooms that are nowhere alike: a grey value for every yard, from a fixed recipe.
function rooms(width: number, height: number): Mosaic {
  const grey = new Float32Array(width * height)
  let seed = 7
  const next = (): number => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  // Blocks of 9 yards, each its own grey, a third of them empty: as rooms and the dark between them.
  const blocks = new Map<string, number>()
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const key = `${Math.floor(x / 9)}:${Math.floor(y / 9)}`
      if (!blocks.has(key)) blocks.set(key, next() < 0.33 ? 0 : 40 + next() * 200)
      grey[y * width + x] = blocks.get(key)!
    }
  }
  return { u0: 1000, v0: 2000, width, height, grey }
}

// The minimap as the screen would show it with the character at (u, v): 300 yards on `size` pixels.
function shown(m: Mosaic, u: number, v: number, size: number): Box {
  const rgb = new Uint8Array(size * size * 3)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const mu = Math.floor(u - m.u0 - 150 + ((x + 0.5) * 300) / size), mv = Math.floor(v - m.v0 - 150 + ((y + 0.5) * 300) / size)
      const g = mu >= 0 && mv >= 0 && mu < m.width && mv < m.height ? m.grey[mv * m.width + mu]! : 0
      rgb.fill(g, (y * size + x) * 3, (y * size + x) * 3 + 3)
    }
  }
  return { size, rgb }
}

test('the picture of the minimap is found among the rooms, to the yard', () => {
  const mosaic = rooms(700, 640), levels = levelsOf(mosaic)
  // Anywhere in the dungeon, with nothing known before.
  const first = locate(levels, shown(mosaic, 1320, 2290, 238), 0)!
  expect(first.score).toBeGreaterThan(0.9)
  expect(Math.abs(first.u - 1320)).toBeLessThanOrEqual(1.5)
  expect(Math.abs(first.v - 2290)).toBeLessThanOrEqual(1.5)
  // A few yards on, looked for around the last place only.
  const next = locate(levels, shown(mosaic, 1326, 2287, 238), 0, first)!
  expect(next.score).toBeGreaterThan(0.9)
  expect(Math.abs(next.u - 1326)).toBeLessThanOrEqual(1.5)
  expect(Math.abs(next.v - 2287)).toBeLessThanOrEqual(1.5)
})

test('a minimap full of the marks of the creatures around is found as well', () => {
  const mosaic = rooms(700, 640), box = shown(mosaic, 1320, 2290, 238), put = (x: number, y: number, r: number, g: number, b: number): void => box.rgb.set([r, g, b], (y * 238 + x) * 3)
  // Red and green discs in a ring of gold, 14 pixels apart over the left half, each with a light arrow above.
  for (let cy = 40; cy < 200; cy += 14) for (let cx = 40; cx < 120; cx += 14) {
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
      const far = Math.hypot(dx, dy)
      if (far <= 3) put(cx + dx, cy + dy, (cx + cy) % 28 ? 200 : 0, (cx + cy) % 28 ? 0 : 160, 0)
      else if (far <= 5) put(cx + dx, cy + dy, 230, 195, 70)
    }
    for (let dy = 0; dy < 4; dy++) for (let dx = -dy; dx <= dy; dx++) put(cx + dx, cy - 10 + dy, 225, 225, 225)
  }
  const found = locate(levelsOf(mosaic), box, 0)!
  expect(found.score).toBeGreaterThan(0.9)
  expect(Math.abs(found.u - 1320)).toBeLessThanOrEqual(1.5)
  expect(Math.abs(found.v - 2290)).toBeLessThanOrEqual(1.5)
})

test('a small room alone on the black is found under the dots of the party as well', () => {
  // One room of 36 by 36 yards, dim as those of the game, around (1320, 2290): the four dots cover a good part of it.
  const mosaic = rooms(700, 640)
  mosaic.grey = mosaic.grey.map((g, i) => (Math.abs((i % 700) - 320) < 18 && Math.abs(Math.floor(i / 700) - 290) < 18 ? 55 + g * 0.2 : 0))
  const box = shown(mosaic, 1320, 2290, 238)
  for (const [cx, cy, r, g, b] of [[106, 107, 255, 130, 180], [130, 106, 60, 190, 255], [105, 129, 255, 255, 255], [131, 131, 170, 215, 60]] as const) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const far = Math.hypot(dx, dy)
      if (far <= 4) box.rgb.set(far <= 3 ? [r, g, b] : [10, 10, 10], ((cy + dy) * 238 + cx + dx) * 3)
    }
  }
  const found = locate(levelsOf(mosaic), box, 0, { u: 1325, v: 2286 })!
  expect(found.score).toBeGreaterThan(0.9)
  expect(Math.abs(found.u - 1320)).toBeLessThanOrEqual(1.5)
  expect(Math.abs(found.v - 2290)).toBeLessThanOrEqual(1.5)
})

test('a picture that is not of these rooms is not a place', () => {
  const levels = levelsOf(rooms(700, 640))
  const other = shown(rooms(900, 900), 1700, 2700, 238) // the same recipe further on: other rooms
  const found = locate(levels, other, 0)
  expect(found === null || found.score < SURE).toBe(true)
  expect(locate(levels, other, 9)).toBeNull() // a zoom the minimap has not
})

test('a minimap that shows nothing but the dots of the party is not a place', () => {
  // The cove of the ship in Deadmines: the game draws nothing there, only the dark ground and the party.
  const size = 238, rgb = new Uint8Array(size * size * 3)
  for (let i = 0; i < size * size; i++) rgb.set([10, 30, 30], i * 3)
  for (const [x, y] of [[119, 140], [119, 150], [100, 120]]) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) rgb.set([90, 160, 240], ((y! + dy) * size + x! + dx) * 3)
  expect(locate(levelsOf(rooms(700, 640)), { size, rgb }, 0)).toBeNull()
})

test('on dark open water the shore is enough around the last place, under the rim or with a few lit dots', () => {
  // The cove of the ship in Deadmines: water, and rocks a little lighter than it west of u 1300.
  const land = rooms(700, 640), grey = land.grey.map((g, i) => (i % 700 < 300 ? 22 + (g >> 4) : 14)), cove: Mosaic = { ...land, grey }, levels = levelsOf(cove)
  const near = (u: number, v: number, box: Box): void => {
    const found = locate(levels, box, 0, { u: u + 5, v: v - 4 })!
    expect(found.score).toBeGreaterThan(0.9)
    expect(Math.hypot(found.u - u, found.v - v)).toBeLessThanOrEqual(3)
  }
  near(1424, 2300, shown(cove, 1424, 2300, 238)) // the shore 124 yards away: past 0.8 of the radius, within 0.9
  const party = shown(cove, 1390, 2300, 238)
  for (const [x, y] of [[119, 145], [105, 150], [130, 160], [140, 100]]) for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) party.rgb.set([90, 160, 240], ((y! + dy) * 238 + x! + dx) * 3)
  near(1390, 2300, party)
  expect(locate(levels, shown(cove, 1500, 2300, 238), 0, { u: 1500, v: 2300 })).toBeNull() // water alone
})

test('the arrow in the middle of the minimap says which way the character faces', () => {
  // A light arrow on a brown floor: its eye (dark blue) at the back, its point at the front.
  const arrow = (degrees: number): Box => {
    const size = 238, rgb = new Uint8Array(size * size * 3)
    for (let i = 0; i < size * size; i++) rgb.set([120, 90, 60], i * 3)
    const turn = (degrees * Math.PI) / 180, fx = Math.sin(turn), fy = -Math.cos(turn)
    for (let y = -14; y <= 14; y++) {
      for (let x = -14; x <= 14; x++) {
        const along = x * fx + y * fy, across = -x * fy + y * fx, i = ((119 + y) * size + 119 + x) * 3
        // From 6 pixels behind the middle to 10 ahead, narrowing to the point.
        if (along >= -6 && along <= 10 && Math.abs(across) <= (10 - along) / 4 + 0.5) rgb.set([225, 222, 215], i)
        if (Math.hypot(along + 4, across) <= 1.6) rgb.set([35, 40, 130], i)
      }
    }
    return { size, rgb }
  }
  for (const degrees of [0, 45, 90, 200, 315]) {
    const read = facingOf(arrow(degrees))!
    expect(Math.abs(((read - degrees + 540) % 360) - 180), `facing ${degrees}`).toBeLessThan(8)
  }
  // No arrow in the middle: nothing is said.
  expect(facingOf({ size: 238, rgb: new Uint8Array(238 * 238 * 3).fill(90) })).toBeNull()
})

test('the minimap is read inside dungeons, raids and battlegrounds only', () => {
  const mini = { x: 2408, y: 187, size: 238, zoom: 0 }
  expect(readsMinimap({ inst: { kind: 'party', mini } })).toEqual(mini)
  expect(readsMinimap({ inst: { kind: 'raid', mini } })).toEqual(mini)
  // A battleground: there too the game tells addons no place (M34-F1).
  expect(readsMinimap({ inst: { kind: 'pvp', mini } })).toEqual(mini)
  // In the open world, in a city, under a roof: the addon names no instance, and nothing is read.
  expect(readsMinimap(undefined)).toBeNull()
  expect(readsMinimap({})).toBeNull()
  // An arena, and an instance with no word of the minimap.
  expect(readsMinimap({ inst: { kind: 'arena', mini } })).toBeNull()
  expect(readsMinimap({ inst: { kind: 'party' } })).toBeNull()
  // A minimap that turns, a zoom not known, numbers that are not a place on a window.
  expect(readsMinimap({ inst: { kind: 'party', mini: { ...mini, turns: true } } })).toBeNull()
  expect(readsMinimap({ inst: { kind: 'party', mini: { ...mini, zoom: 7 } } })).toBeNull()
  expect(readsMinimap({ inst: { kind: 'party', mini: { ...mini, x: NaN } } })).toBeNull()
  expect(readsMinimap({ inst: { kind: 'party', mini: { ...mini, size: 5000 } } })).toBeNull()
})

// A game stretched to fill a wider monitor: the square of the minimap is bigger on screen, each pixel a blend of its neighbours.
function stretchedBox(box: Box, size: number): Box {
  const rgb = new Uint8Array(size * size * 3), at = (x: number, y: number): number => box.rgb[(y * box.size + x) * 3]!
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = Math.max(0, Math.min(box.size - 1, ((x + 0.5) * box.size) / size - 0.5)), v = Math.max(0, Math.min(box.size - 1, ((y + 0.5) * box.size) / size - 0.5))
      const a = Math.floor(u), b = Math.floor(v), a1 = Math.min(box.size - 1, a + 1), b1 = Math.min(box.size - 1, b + 1), s = u - a, t = v - b
      const g = at(a, b) * (1 - s) * (1 - t) + at(a1, b) * s * (1 - t) + at(a, b1) * (1 - s) * t + at(a1, b1) * s * t
      rgb.fill(Math.round(g), (y * size + x) * 3, (y * size + x) * 3 + 3)
    }
  }
  return { size, rgb }
}

test('the minimap of a game at 1920 stretched over 2560 pixels is found as well', () => {
  const mosaic = rooms(700, 640), levels = levelsOf(mosaic)
  const found = locate(levels, stretchedBox(shown(mosaic, 1320, 2290, 238), Math.round((238 * 2560) / 1920)), 0)!
  expect(found.score).toBeGreaterThan(SURE)
  expect(Math.abs(found.u - 1320)).toBeLessThanOrEqual(1.5)
  expect(Math.abs(found.v - 2290)).toBeLessThanOrEqual(1.5)
})

test('rooms the map has and the minimap does not show do not move the place to a wing that looks alike', () => {
  // Two wings with the same hall. The second has a corridor beside it, where the character is, and
  // further on a large room that the game leaves off its minimap.
  const width = 900, height = 400
  const paint = (grey: Float32Array, u: number, v: number, w: number, h: number, light: number): void => {
    for (let y = v; y < v + h; y++) for (let x = u; x < u + w; x++) grey[y * width + x] = light + ((x >> 2) + (y >> 2)) % 2 * 30
  }
  const wings = (all: boolean): Mosaic => {
    const grey = new Float32Array(width * height)
    paint(grey, 180, 170, 50, 70, 150) // the hall of the first wing
    paint(grey, 620, 170, 50, 70, 150) // the same hall, of the second
    paint(grey, 685, 160, 14, 90, 190) // its corridor
    if (all) paint(grey, 715, 150, 90, 110, 110) // the room past the corridor
    return { u0: 1000, v0: 2000, width, height, grey }
  }
  const found = locate(levelsOf(wings(true)), shown(wings(false), 1692, 2205, 238), 0)!
  expect(found.score).toBeGreaterThanOrEqual(SURE)
  expect(Math.abs(found.u - 1692)).toBeLessThanOrEqual(1.5)
  expect(Math.abs(found.v - 2205)).toBeLessThanOrEqual(1.5)
})
