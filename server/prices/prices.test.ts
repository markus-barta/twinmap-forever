// node --test server/prices/prices.test.ts
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { again, keyOf, listingOf, nextDay, nextHours, pointOf, regions, signed, type Store } from './prices.ts'
import cron from './cron.ts'

test('a kind of an item is its number and its bonus lists', () => {
  assert.equal(keyOf({ id: 2589 }), '2589')
  assert.equal(keyOf({ id: 6567, bonus_lists: [12718] }), '6567:12718')
  assert.equal(keyOf({ id: 9806, bonus_lists: [12745, 7] }), '9806:12745.7')
})

test('the listing adds up what is on sale at one price, each price per unit, bids alone left out', () => {
  const listing = listingOf([
    { item: { id: 1 }, quantity: 20, buyout: 2000 }, // 100 each
    { item: { id: 1 }, quantity: 5, unit_price: 100 },
    { item: { id: 1 }, quantity: 1, buyout: 90 },
    { item: { id: 1 }, quantity: 3 }, // a bid, no buyout
    { item: { id: 1, bonus_lists: [12718] }, quantity: 1, buyout: 5000 },
  ])
  assert.deepEqual(listing, { '1': [[90, 1], [100, 25]], '1:12718': [[5000, 1]] })
})

test('typical is the price of the middle unit', () => {
  assert.deepEqual(pointOf([[10, 1], [20, 1], [30, 1]]), [10, 20, 3])
  assert.deepEqual(pointOf([[10, 1], [500, 9]]), [10, 500, 10])
  assert.deepEqual(pointOf([[10, 5], [500, 5]]), [10, 10, 10])
})

test('the hours keep the last 24 snapshots and a gap where a key was not on sale', () => {
  let h = nextHours(null, 'h0', { a: [[5, 1]] })
  h = nextHours(h, 'h1', { b: [[7, 2]] })
  assert.deepEqual(h, { hours: ['h0', 'h1'], keys: { a: [[5, 5, 1], null], b: [null, [7, 7, 2]] } })
  assert.equal(nextHours(h, 'h1', { b: [[7, 2]] }).hours.length, 2, 'the same snapshot twice is one hour')
  for (let i = 2; i < 30; i++) h = nextHours(h, `h${i}`, { b: [[i, 1]] })
  assert.equal(h.hours.length, 24)
  assert.equal(h.hours[0], 'h6')
  assert.equal(h.keys.a, undefined, 'a key seen in none of the 24 is gone')
  assert.deepEqual(h.keys.b.at(-1), [29, 29, 1])
})

test('the day keeps the lowest, the mean typical and count, and starts again on a new day', () => {
  let d = nextDay(null, '2026-11-21', 't1', { a: [[10, 4]] })
  d = nextDay(d, '2026-11-21', 't2', { a: [[6, 1], [20, 1]] })
  assert.deepEqual(d.keys.a, [6, 8, 3, 2])
  assert.equal(nextDay(d, '2026-11-21', 't2', { a: [[1, 1]] }), d, 'a snapshot already counted changes nothing')
  assert.deepEqual(nextDay(d, '2026-11-22', 't3', { a: [[9, 1]] }).keys, { a: [9, 9, 1, 1] })
})

test('the signature is the one of AWS Signature Version 4 (the GET example of the S3 documentation)', () => {
  const h = signed({
    method: 'GET', url: 'https://examplebucket.s3.amazonaws.com/test.txt', headers: { range: 'bytes=0-9' },
    id: 'AKIAIOSFODNN7EXAMPLE', secret: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', region: 'us-east-1', now: new Date('2013-05-24T00:00:00Z'),
  })
  assert.equal(h.authorization, 'AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41')
})

test('every hour the cron asks GitHub to run the Action of the prices, and without its token asks nothing', async () => {
  const real = globalThis.fetch
  const asked: Request[] = []
  globalThis.fetch = async (url, init) => (asked.push(new Request(url as string, init)), new Response(null, { status: 204 }))
  try {
    await cron.scheduled(null, { ACTIONS_TOKEN: 'actions' })
    assert.equal(asked.length, 1)
    assert.equal(asked[0]!.url, 'https://api.github.com/repos/catubba/twinmap-forever/actions/workflows/prices.yml/dispatches')
    assert.equal(asked[0]!.method, 'POST')
    assert.equal(asked[0]!.headers.get('authorization'), 'Bearer actions')
    assert.deepEqual(await asked[0]!.json(), { ref: 'main' })
    await cron.scheduled(null, {})
    assert.equal(asked.length, 1)
  } finally {
    globalThis.fetch = real
  }
})

test('a request R2 fails on its side is sent again, one it refuses is not, and the last answer is kept', async () => {
  const answers = (...statuses: (number | Error)[]) => {
    let sent = 0
    const send = async () => { const s = statuses[sent++]!; if (s instanceof Error) throw s; return new Response(null, { status: s }) }
    return { send, sent: () => sent }
  }
  let a = answers(500, new Error('reset'), 200)
  assert.equal((await again(a.send, 3, 0)).status, 200)
  assert.equal(a.sent(), 3)
  a = answers(403, 200)
  assert.equal((await again(a.send, 3, 0)).status, 403, 'a 4xx is an answer, not a failure of R2')
  assert.equal(a.sent(), 1)
  a = answers(429, 200)
  assert.equal((await again(a.send, 3, 0)).status, 200, 'but a 429 asks to wait and try again')
  a = answers(500, 503, 502, 200)
  assert.equal((await again(a.send, 3, 0)).status, 502, 'three tries at most')
  assert.equal(a.sent(), 3)
  await assert.rejects(again(answers(new Error('down'), new Error('down')).send, 2, 0), /down/)
})

test('a house that fails keeps its place in the index and does not stop the others, nor a region that fails the ones after it', async () => {
  const kept = new Map<string, string>([['prices/eu/index.json', JSON.stringify({ region: 'eu', made: 'before', houses: [{ id: 2, name: 'Two', snapshot: 'old', items: 9 }] })]])
  const store: Store = { get: async (key) => kept.get(key) ?? null, put: async (key, body) => void kept.set(key, body) }
  const sent: string[] = []
  const answers: Record<string, () => Response> = {
    'eu/auctions/': () => Response.json({ auctions: [{ id: 1, name: 'One' }, { id: 2, name: 'Two' }, { id: 3, name: 'Three' }] }),
    'eu/auctions/1': () => Response.json({ auctions: [{ item: { id: 7 }, quantity: 1, buyout: 50 }] }, { headers: { 'last-modified': 'Sun, 29 Nov 2026 10:00:00 GMT' } }),
    'eu/auctions/2': () => new Response('down', { status: 503 }), // fails, three times
    'eu/auctions/3': () => (sent.filter((url) => url === 'eu/auctions/3').length === 1 ? new Response(null, { status: 429 }) : Response.json({ auctions: [{ item: { id: 8 }, quantity: 2, buyout: 10 }] }, { headers: { 'last-modified': 'Sun, 29 Nov 2026 10:00:00 GMT' } })),
    'us/auctions/': () => new Response(null, { status: 404 }), // the whole region fails
    'kr/auctions/': () => Response.json({ auctions: [{ id: 4, name: 'Four' }] }),
    'kr/auctions/4': () => Response.json({ auctions: [{ item: { id: 9 }, quantity: 1, buyout: 5 }] }, { headers: { 'last-modified': 'Sun, 29 Nov 2026 10:00:00 GMT' } }),
  }
  const real = globalThis.fetch
  globalThis.fetch = async (url) => {
    const u = new URL(String(url)), key = `${u.hostname.split('.')[0]}/${u.pathname.replace('/data/wow/ruleset/1/', '').replace(/\/commodities$/, '')}`
    if (!u.pathname.endsWith('/commodities')) sent.push(key)
    return u.pathname.endsWith('/commodities') ? Response.json({ auctions: [] }) : answers[key]!()
  }
  const lines: string[] = []
  try {
    assert.equal(await regions(['eu', 'us', 'kr'], 'bearer', store, (line) => void lines.push(line), 0), 2)
  } finally {
    globalThis.fetch = real
  }
  assert.equal(sent.filter((url) => url === 'eu/auctions/2').length, 3, 'tried three times')
  const eu = JSON.parse(kept.get('prices/eu/index.json')!)
  assert.deepEqual(eu.houses.map((h: { id: number; snapshot: string }) => [h.id, h.snapshot]), [[1, '2026-11-29T10:00:00.000Z'], [2, 'old'], [3, '2026-11-29T10:00:00.000Z']])
  assert.ok(kept.has('prices/kr/4.json'), 'the region after the one that failed')
  assert.ok(lines.some((line) => line.startsWith('eu 2 failed')) && lines.some((line) => line.startsWith('us failed')))
})
