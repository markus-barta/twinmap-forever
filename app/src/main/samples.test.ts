import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { inflateSync } from 'node:zlib'
import { expect, test } from 'vitest'
import { sampleFor } from '../../../server/src/index'
import type { InsideReport } from './minimap'
import { roundPng, sendSamples, startSamples } from './samples'

let shade = 0 // each picture another one, as a minimap is when the character moves
const box = (size = 64) => ({ size, rgb: new Uint8Array(size * size * 3).fill(100 + (shade++ % 100)) })
const found = (u: number, score = 0.9): InsideReport => ({ dungeon: 36, pictures: 1, zoom: 0, picture: 0, place: { u, v: 10, score } })
const lost: InsideReport = { dungeon: 36, pictures: 1, zoom: 0, why: 'not sure' }
const own = (): boolean => true

test('the picture is black outside the circle of the minimap and whole inside it', () => {
  const png = roundPng({ size: 64, rgb: new Uint8Array(64 * 64 * 3).fill(200) }), raw = inflateSync(png.subarray(41, png.length - 16))
  expect(png.readUInt32BE(16)).toBe(64)
  expect([raw[1], raw[2], raw[3]]).toEqual([0, 0, 0]) // the corner
  expect(raw[1 + 32 * 3]).toBe(200) // the middle of the first row, inside the circle
})

test('a picture too heavy for the server is halved', () => {
  let seed = 1
  const noise = { size: 400, rgb: new Uint8Array(400 * 400 * 3).map(() => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) >>> 16) & 255) }
  const png = roundPng(noise)
  expect(png.readUInt32BE(16)).toBe(200)
  expect(png.length).toBeLessThanOrEqual(200_000)
})

test('with the choice off nothing is kept, and turning it off lets go of what was', () => {
  let on = false
  const samples = startSamples(() => on)
  samples.take(lost, box(), own, 0)
  expect(samples.take(null, null, own, 1000)).toBeNull()
  on = true
  samples.take(lost, box(), own, 2000)
  on = false
  expect(samples.take(null, null, own, 3000)).toBeNull()
})

test('with the mouse over the minimap no picture is kept, and those of the moments before are dropped', () => {
  const samples = startSamples(() => true)
  samples.take(found(10), box(), own, 0) // long before: kept
  samples.take(found(90), box(), own, 8000) // just before the addon said it: dropped, and its room is free again
  samples.take(lost, box(), own, 9000) // dropped too
  samples.take({ ...lost, hid: true }, box(), own, 10_000) // while it is said: not taken
  samples.take({ ...found(90), hid: true }, box(), own, 20_000)
  samples.take(found(90), box(), own, 25_000) // the room dropped has its sample again
  const run = samples.take(null, null, own, 30_000)!
  expect(run.samples.map((s) => s.fields.u)).toEqual(['10', '90'])
})

test('a sample for each place not found, one a room where it is, and the run when the dungeon is left', () => {
  const samples = startSamples(() => true)
  expect(samples.take(found(10), box(), own, 0)).toBeNull()
  samples.take(found(11), box(), own, 500) // the same room, too soon
  samples.take(found(90), box(), own, 1000) // another room
  samples.take(found(12), box(), own, 31_000) // the first room, half a minute on: it has its sample
  samples.take(found(12), box(), own, 301_000) // and five minutes on it still has
  samples.take(lost, box(), own, 302_000)
  samples.take(lost, box(), own, 303_000) // lost a moment ago
  samples.take(found(13, 0.65), box(), own, 313_000) // followed under SURE: a place not found for sure, with where it was put
  samples.take(lost, box(), () => false, 330_000) // something lies over the game: not taken
  samples.take({ dungeon: 36, pictures: 1, zoom: 0, why: 'minimap turns' }, box(), own, 350_000) // no look at the screen
  const run = samples.take(null, null, own, 360_000)!
  expect(run.id).toMatch(/^[0-9a-f]{16}$/)
  expect(run.samples.map((s) => s.fields)).toEqual([
    { n: '0', map: '36', zoom: '0', u: '10', v: '10', score: '0.9', t: '0', lost: '0', why: '0' },
    { n: '1', map: '36', zoom: '0', u: '90', v: '10', score: '0.9', t: '1', lost: '0', why: '0' },
    { n: '2', map: '36', zoom: '0', t: '302', lost: '0', why: '1' },
    { n: '3', map: '36', zoom: '0', u: '13', v: '10', score: '0.65', t: '313', lost: '0', why: '0' },
  ])
  // What is sent is what the server takes.
  for (const sample of run.samples) expect(sampleFor(new URLSearchParams({ run: run.id, app: '0.12.1', build: '1.60.1.70959', locale: 'enUS', ...sample.fields }), sample.png)).toHaveProperty('key')
  // The next dungeon is another run, and one with nothing kept is no run.
  samples.take(lost, box(), own, 400_000)
  expect(samples.take({ ...lost, dungeon: 48 }, box(), own, 401_000)!.id).not.toBe(run.id)
  expect(startSamples(() => true).take(null, null, own, 0)).toBeNull()
})

test('the place the addon found from the flight masters goes with the sample, found or not', () => {
  const samples = startSamples(() => true), far = { x: 104.37, y: -22.81, z: -31.62, r: 0.04, a: 0.33 }
  samples.take({ ...found(10), far }, box(), own, 0)
  samples.take({ ...lost, far: { ...far, x: 140.02, a: 12.06, m: true } }, box(), own, 1000)
  samples.take(lost, box(), own, 20_000) // an older addon, or a game that tells no distance
  const run = samples.take(null, null, own, 30_000)!
  expect(run.samples.map((s) => s.fields)).toEqual([
    { n: '0', map: '36', zoom: '0', u: '10', v: '10', score: '0.9', x: '104.4', y: '-22.8', z: '-31.6', r: '0', a: '0.3', src: '0', t: '0', lost: '0', why: '0' },
    { n: '1', map: '36', zoom: '0', x: '140', y: '-22.8', z: '-31.6', r: '0', a: '12.1', src: '1', t: '1', lost: '0', why: '1' },
    { n: '2', map: '36', zoom: '0', t: '20', lost: '0', why: '1' },
  ])
  for (const sample of run.samples) expect(sampleFor(new URLSearchParams({ run: run.id, app: '0.20.0', build: '1.60.1.70959', locale: 'enUS', ...sample.fields }), sample.png)).toHaveProperty('key')
})

test('how the app was looking goes with the sample: how long lost, why, the picture and the width', () => {
  const samples = startSamples(() => true)
  samples.take({ ...lost, lostFor: 12_340, picture: 3, across: 159.6 }, box(), own, 0)
  samples.take({ ...lost, lostFor: 22_340, picture: 1, across: 320, unlike: true, place: undefined }, box(), own, 10_000)
  samples.take({ ...found(10), across: 160, lostFor: 0 }, box(), own, 12_500)
  const run = samples.take(null, null, own, 30_000)!
  expect(run.samples.map((s) => [s.fields.t, s.fields.lost, s.fields.why, s.fields.pic, s.fields.w])).toEqual([
    ['0', '12.3', '1', '3', '160'],
    ['10', '22.3', '2', '1', '320'],
    ['12.5', '0', '0', '0', '160'],
  ])
  for (const sample of run.samples) expect(sampleFor(new URLSearchParams({ run: run.id, app: '1.10.0', build: '1.60.1.71309', locale: 'enUS', ...sample.fields }), sample.png)).toHaveProperty('key')
})

test('after a loading screen its samples are dropped, out of the dungeon too, and those of the moments before', () => {
  const samples = startSamples(() => true)
  samples.take(found(10), box(), own, 0) // long before: kept
  samples.take(lost, box(), own, 20_000) // the loading screen, cut with the position of before
  samples.take(lost, box(), own, 30_000)
  samples.take({ ...lost, hid: true }, box(), own, 36_000, 14) // the addon tells it lasted 14 seconds
  samples.take(lost, box(), own, 50_000)
  expect(samples.take(null, null, own, 60_000)!.samples.map((s) => s.fields.t)).toEqual(['0', '50'])
  // Out through a loading screen: the run ends with the first look after it, which drops them.
  samples.take(found(10), box(), own, 100_000)
  samples.take(lost, box(), own, 120_000)
  samples.take(lost, box(), own, 130_000)
  expect(samples.take(null, null, own, 136_000, 14)!.samples).toHaveLength(1)
})

test('a run holds a hundred samples at most, three hundred in a raid', () => {
  const samples = startSamples(() => true)
  for (let i = 0; i < 150; i++) samples.take(lost, box(), own, i * 10_000)
  expect(samples.take(null, null, own, 2e6)!.samples).toHaveLength(100)
  // Three hundred in a raid, half of them at the most where the place was found; the server takes the last number.
  for (let i = 0; i < 200; i++) samples.take({ ...found(i * 40), raid: true }, box(), own, i * 10_000)
  for (let i = 0; i < 200; i++) samples.take({ ...lost, raid: true }, box(), own, 2e6 + i * 10_000)
  const raid = samples.take(null, null, own, 5e6)!.samples
  expect([raid.length, raid.filter((sample) => sample.fields.score).length, raid.at(-1)!.fields.n]).toEqual([300, 150, '299'])
  expect(sampleFor(new URLSearchParams({ run: '0123456789abcdef', app: '1.3.2', build: '1.60.1.71139', locale: 'enUS', ...raid.at(-1)!.fields }), raid.at(-1)!.png)).toHaveProperty('key')
  // Standing lost, the same picture again and again is kept once.
  const still = box()
  for (let i = 0; i < 5; i++) samples.take(lost, still, own, i * 10_000)
  expect(samples.take(null, null, own, 2e6)!.samples).toHaveLength(1)
})

// A server on this computer plays api.twinmap.app: nothing in this test leaves it.
test('the server is asked what it wants, then the samples go one by one, stop when the choice is turned off, and stop at the first refusal', async () => {
  const got: string[] = []
  let refuse = false, want: unknown = { minimap: { found: 9, failed: 9 } }
  const server = createServer((request, answer) => {
    if (request.method === 'GET') return void answer.writeHead(request.url === '/want?map=36&app=0.12.1' && want ? 200 : 500).end(JSON.stringify(want))
    got.push(request.url!)
    request.resume().on('end', () => answer.writeHead(refuse ? 503 : 201).end('{}'))
  })
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  const to = `http://127.0.0.1:${(server.address() as AddressInfo).port}/sample`
  const samples = startSamples(() => true)
  for (let i = 0; i < 3; i++) samples.take(lost, box(), own, i * 10_000)
  samples.take(found(10), box(), own, 40_000)
  const run = samples.take(null, null, own, 1e6)!, said = { app: '0.12.1', build: '1.60.1.70959', locale: 'enUS' }
  expect(await sendSamples(run, said, () => true, to, 0)).toBe(4)
  expect(got[0]).toBe(`/sample?run=${run.id}&app=0.12.1&build=1.60.1.70959&locale=enUS&n=0&map=36&zoom=0&t=0&lost=0&why=1`)
  let asked = 0
  expect(await sendSamples(run, said, () => asked++ < 2, to, 0)).toBe(1)
  expect(await sendSamples(run, said, () => false, to, 0)).toBe(0)
  refuse = true
  expect(await sendSamples(run, said, () => true, to, 0)).toBe(0)
  expect(got).toHaveLength(4 + 1 + 0 + 1)
  // No more than the server wants of each kind, and nothing when it does not answer what it wants.
  refuse = false
  want = { minimap: { found: 0, failed: 2 } }
  expect(await sendSamples(run, said, () => true, to, 0)).toBe(2)
  expect(got.slice(-2).map((url) => /&n=(\d+)/.exec(url)![1])).toEqual(['0', '1'])
  want = { minimap: { found: 1, failed: 0 } }
  expect(await sendSamples(run, said, () => true, to, 0)).toBe(1)
  expect(got.at(-1)).toContain('&n=3&')
  // The true place fresh first, into a count of its own while it lasts, then into the count of its kind.
  const placed = startSamples(() => true), far = { x: 1, y: 2, z: 3, r: 0.1, a: 0.2 }
  placed.take(lost, box(), own, 0)
  placed.take({ ...lost, far }, box(), own, 10_000)
  placed.take({ ...lost, far }, box(), own, 20_000)
  placed.take({ ...lost, far: { ...far, a: 3 } }, box(), own, 30_000) // too old
  const both = placed.take(null, null, own, 40_000)!
  want = { minimap: { found: 0, failed: 1, placed: 1 } }
  expect(await sendSamples(both, said, () => true, to, 0)).toBe(2)
  expect(got.slice(-2).map((url) => /&n=(\d+)/.exec(url)![1])).toEqual(['1', '2'])
  want = { minimap: { found: 0, failed: 2 } } // a server from before the count of its own
  expect(await sendSamples(both, said, () => true, to, 0)).toBe(2)
  expect(got.slice(-2).map((url) => /&n=(\d+)/.exec(url)![1])).toEqual(['1', '2'])
  // Of those found, the ones with no true place at all have a limit of their own, and the others still go.
  const beside = startSamples(() => true)
  beside.take(found(10), box(), own, 0)
  beside.take(found(100), box(), own, 10_000)
  beside.take({ ...found(200), far: { ...far, a: 3 } }, box(), own, 20_000)
  const three = beside.take(null, null, own, 30_000)!
  want = { minimap: { found: 9, failed: 9, placed: 9, alone: 1 } }
  expect(await sendSamples(three, said, () => true, to, 0)).toBe(2)
  expect(got.slice(-2).map((url) => /&n=(\d+)/.exec(url)![1])).toEqual(['0', '2'])
  // The kind switched off on the server is not in the answer: nothing goes.
  want = {}
  expect(await sendSamples(run, said, () => true, to, 0)).toBe(0)
  want = null
  expect(await sendSamples(run, said, () => true, to, 0)).toBe(0)
  expect(await sendSamples(run, said, () => true, 'http://127.0.0.1:9/sample', 0)).toBe(0)
  server.close()
})
