import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { scanFrom } from '../../../server/prices/scan'
import { scansIn, startScans } from './scans'

const NOW = Math.floor(Date.now() / 1000)
const ITEMS = Array.from({ length: 400 }, (_, i) => `${i + 1} 0:100,3`).join(';')
const scan = (at: number, more: object = {}): string => JSON.stringify({ scan: 1, v: '1.12.0', at, region: 'CN', rs: '普通', side: 'A', items: ITEMS, ...more })
// The file as the game writes it, with other texts around the scans.
const saved = (...texts: string[]): string => `\nTwinmapForeverDB = {\n\t["position"] = "TOP",\n\t["scans"] = {\n${texts.map((text, i) => `\t\t["A ${i}"] = {\n\t\t\t["at"] = 1,\n\t\t\t["text"] = ${JSON.stringify(text)},\n\t\t},\n`).join('')}\t},\n}\n`

test('the scans are taken out of the file the game writes, as the server takes them, the newest of each house of China', () => {
  const read = scansIn(saved(scan(NOW - 60), scan(NOW), scan(NOW - 5, { side: 'N' }), scan(NOW, { region: 'EU' }), scan(NOW, { rs: undefined })))
  expect(read.map((s) => [s.house, s.at])).toEqual([['A 普通', NOW], ['N 普通', NOW - 5]])
  expect(scanFrom(read[0]!.text, Date.now())).toEqual({ house: 111, at: NOW, items: ITEMS })
  expect(scansIn(saved(scan(NOW)).slice(0, 300))).toEqual([]) // a file cut short while the game writes it
})

/** The app beside a fake game and a server here that plays api.twinmap.app, which gives these answers in turn, 201 past the end, 0 for none. */
async function trial(answers: number[], run: (it: { write: (...texts: string[]) => void; posted: { url: string; at: number }[]; allow: (on: boolean) => void; restart: () => Promise<void>; rest: () => Promise<void>; until: (n: number) => Promise<void> }) => Promise<void>, later = 1000): Promise<void> {
  const posted: { url: string; at: number }[] = []
  const server = createServer((request, response) => {
    let body = ''
    request.setEncoding('utf8').on('data', (piece) => (body += piece)).on('end', () => {
      const status = answers[posted.length] ?? 201
      if (status) response.writeHead(status).end('{}')
      else response.destroy()
      posted.push({ url: `${request.method} ${request.url}`, at: (JSON.parse(body) as { at: number }).at })
    })
  })
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  const game = mkdtempSync(join(tmpdir(), 'twinmap-scans-')), folder = join(game, '_forever_', 'WTF', 'Account', '1', 'SavedVariables')
  mkdirSync(folder, { recursive: true })
  let on = true
  const start = (): { stop: () => void } => startScans(() => game, join(game, 'scans-sent.json'), '1.13.0', () => on, () => {}, `http://127.0.0.1:${(server.address() as AddressInfo).port}/auction`, 10, 60, later)
  let scans = start()
  const rest = (ms = 200): Promise<void> => new Promise((r) => setTimeout(r, ms))
  try {
    await run({
      posted,
      write: (...texts) => writeFileSync(join(folder, 'TwinmapForever.lua'), saved(...texts)),
      allow: (now) => (on = now),
      // Once the app has written what it sent: the server here counts a scan a moment before the app has its answer.
      restart: async () => {
        for (let i = 0; !existsSync(join(game, 'scans-sent.json')); i++) {
          if (i > 200) throw new Error('nothing kept of what was sent')
          await rest(20)
        }
        scans.stop()
        scans = start()
      },
      rest,
      until: async (n) => {
        for (let i = 0; posted.length < n; i++) {
          if (i > 200) throw new Error(`${posted.length} posted, not ${n}`)
          await rest(20)
        }
      },
    })
  } finally {
    scans.stop()
    server.close()
  }
}

test('a scan is sent once, with the version of the app alone, and a newer one after it', () =>
  trial([], async ({ write, posted, until, rest, restart }) => {
    write(scan(NOW - 60))
    await until(1)
    expect(posted).toEqual([{ url: 'POST /auction?app=1.13.0', at: NOW - 60 }])
    await restart()
    await rest()
    expect(posted.length).toBe(1)
    write(scan(NOW), '')
    await until(2)
    expect(posted[1]!.at).toBe(NOW)
  }))

test('nothing is sent without the yes, nor of a server out of China', () =>
  trial([], async ({ write, posted, allow, until, rest }) => {
    allow(false)
    write(scan(NOW))
    await rest()
    expect(posted).toEqual([])
    write(scan(NOW, { region: 'EU' }))
    allow(true)
    await rest()
    expect(posted).toEqual([])
    write(scan(NOW), '')
    await until(1)
  }))

test('after 429, 503 and 500 the newest scan goes, but not as soon as after no answer; after 400, 409 and 413 the same one never again', async () => {
  for (const status of [429, 503, 500])
    await trial([status], async ({ write, posted, until, rest }) => {
      write(scan(NOW - 60))
      await until(1)
      write(scan(NOW), '')
      await rest()
      expect(posted.length, `${status}`).toBe(1)
      await until(2)
      await rest()
      expect(posted.map((p) => p.at), `${status}`).toEqual([NOW - 60, NOW])
    })
  await trial([0], async ({ write, posted, until }) => {
    write(scan(NOW))
    await until(2)
    expect(posted.map((p) => p.at)).toEqual([NOW, NOW])
  }, 3_600_000)
  for (const status of [400, 409, 413])
    await trial([status], async ({ write, posted, until, rest, restart }) => {
      write(scan(NOW - 60))
      await until(1)
      await rest()
      await restart()
      await rest()
      expect(posted.length, `${status}`).toBe(1)
    })
})
