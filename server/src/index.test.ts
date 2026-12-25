// node --test server/src/index.test.ts
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import worker, { BY_ADDRESS, fenced, forget, issueFor, LARGEST_LOG, LARGEST_SAMPLE, LONGEST, MAPS, MOST_A_DAY, type Env } from './index.ts'
import { Counter, MOST, whoFrom } from './character.ts'
import { DUNGEON_PINS } from '../../app/src/shared/dungeon-pins.ts'
import { NEW_DUNGEON_PINS } from '../../app/src/shared/new-dungeon-pins.ts'
import { statsOf } from '../../app/src/shared/stats.ts'
import { china } from '../prices/cn.ts'

/** A bucket in memory, with what was put in it and how often each key was read; failing: the keys it fails to read or write, as R2 does now and then. */
function bucket(): Env['SAMPLES'] & { kept: Map<string, { value: string | Uint8Array; options?: unknown }>; reads: Map<string, number>; failing: Set<string> } {
  const kept = new Map<string, { value: string | Uint8Array; options?: unknown }>(), reads = new Map<string, number>(), failing = new Set<string>()
  const fail = (key: string): void => {
    if (failing.has(key)) throw new Error(`R2 failed on ${key}`)
  }
  return {
    kept,
    reads,
    failing,
    head: async (key) => (fail(key), kept.get(key) ?? null),
    get: async (key) => {
      fail(key)
      reads.set(key, (reads.get(key) ?? 0) + 1)
      const one = kept.get(key)
      if (!one) return null
      const bytes = typeof one.value === 'string' ? new TextEncoder().encode(one.value) : one.value
      return { text: async () => String(one.value), arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, customMetadata: (one.options as { customMetadata?: Record<string, string> } | undefined)?.customMetadata }
    },
    put: async (key, value, options) => (fail(key), kept.set(key, { value, options })),
    delete: async (keys) => void [keys].flat().forEach((key) => kept.delete(key)),
    list: async ({ prefix = '' }) => ({ objects: [...kept].filter(([key]) => key.startsWith(prefix)).map(([key, one]) => ({ key, size: one.value.length })), truncated: false }),
  }
}
const env = (allowed = true, samples = bucket(), each = '5'): Env => {
  const limit = { limit: async () => ({ success: allowed }) }
  return { INBOX: 'someone/inbox', GITHUB_TOKEN: 'secret', LIMIT: limit, SAMPLE_LIMIT: limit, SAMPLES: samples, DAILY: '2', MAP_DAILY: each, LOG_DAILY: '2' }
}
const post = (body: string, path = '/feedback'): Request => new Request(`https://api.twinmap.app${path}`, { method: 'POST', body })

/** Runs the worker with GitHub played by `github`, and says what GitHub was asked. */
async function send(request: Request, e = env(), github = new Response('{}', { status: 201 })): Promise<{ response: Response; asked: Request | null }> {
  const real = globalThis.fetch
  let asked: Request | null = null
  globalThis.fetch = async (url, init) => ((asked = new Request(url as string, init)), github)
  try {
    return { response: await worker.fetch(request, e), asked }
  } finally {
    globalThis.fetch = real
  }
}

test('a message becomes an issue in the inbox', async () => {
  const { response, asked } = await send(post(JSON.stringify({ message: 'The arrow is wrong\nin Deadmines', email: 'me@example.com', details: 'Twinmap 0.5.0' })))
  assert.equal(response.status, 201)
  assert.equal(asked!.url, 'https://api.github.com/repos/someone/inbox/issues')
  assert.equal(asked!.headers.get('authorization'), 'Bearer secret')
  const issue = await asked!.json()
  assert.equal(issue.title, 'The arrow is wrong')
  assert.match(issue.body, /in Deadmines/)
  assert.match(issue.body, /me@example\.com/)
  assert.match(issue.body, /Twinmap 0\.5\.0/)
})

test('what is not a message is refused, and GitHub is not asked', async () => {
  const long = 'x'.repeat(LONGEST.message + 1)
  for (const [body, status] of [
    ['', 400],
    ['not json', 400],
    ['"a string"', 400],
    [JSON.stringify({ message: '   ' }), 400],
    [JSON.stringify({ message: long }), 400],
    [JSON.stringify({ message: 'hi', email: 'nobody' }), 400],
    [JSON.stringify({ message: 'hi', log: 42 }), 400],
    ['x'.repeat(100_001), 413],
  ] as const) {
    const { response, asked } = await send(post(body))
    assert.equal(response.status, status, body.slice(0, 40))
    assert.equal(asked, null)
  }
})

test('a burst from one address is refused', async () => {
  const { response, asked } = await send(post(JSON.stringify({ message: 'hi' })), env(false))
  assert.equal(response.status, 429)
  assert.equal(asked, null)
})

test('other paths and methods are refused', async () => {
  assert.equal((await send(post('{}', '/'))).response.status, 404)
  assert.equal((await send(new Request('https://api.twinmap.app/feedback'))).response.status, 405)
})

test('a failure of GitHub is said, without its words', async () => {
  const { response } = await send(post(JSON.stringify({ message: 'hi' })), env(), new Response('Bad credentials', { status: 401 }))
  assert.equal(response.status, 502)
  assert.doesNotMatch(await response.text(), /credentials/)
})

test('a message cannot leave its code fence', () => {
  const text = 'look ```` @someone\n```\n# title'
  const block = fenced(text)
  assert.ok(block.startsWith('`````\n') && block.endsWith('\n`````'))
  const issue = issueFor({ message: text })
  assert.ok(!('error' in issue) && issue.body === block)
})

/** The head of a PNG of that size, and bytes after it up to `length`. */
function png(width: number, height = width, length = 1000): Uint8Array {
  const bytes = new Uint8Array(length)
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52])
  new DataView(bytes.buffer).setUint32(16, width)
  new DataView(bytes.buffer).setUint32(20, height)
  return bytes
}
const SAID = { run: '0123456789abcdef', n: '7', map: '36', zoom: '0', app: '0.13.0', build: '1.60.1.70938', locale: 'enUS' }
const sample = (said: Record<string, string> = SAID, body: Uint8Array | string = png(238)): Request => new Request(`https://api.twinmap.app/sample?${new URLSearchParams(said)}`, { method: 'POST', body })
const today = new Date().toISOString().slice(0, 10)
const FAR_SAID = { x: '104.4', y: '22.8', z: '-31.6', r: '0.1' }
const count = (samples: ReturnType<typeof bucket>): unknown => JSON.parse(String(samples.kept.get(`count/${today}`)!.value))

test('a sample is kept under its day and its run, with what it says', async () => {
  const samples = bucket()
  const said = { ...SAID, u: '-120.5', v: '48', score: '0.8312' }
  const { response, asked } = await send(sample(said), env(true, samples))
  assert.equal(response.status, 201)
  assert.equal(asked, null)
  const kept = samples.kept.get(`${today}/0123456789abcdef/07.png`)!
  assert.deepEqual(kept.value, png(238))
  assert.deepEqual(kept.options, { httpMetadata: { contentType: 'image/png' }, customMetadata: said })
  assert.deepEqual(count(samples), { all: 1, logs: 0, errors: 0, maps: { '36': [1, 0] }, alone: { '36': 1 }, bytes: png(238).length, apps: { '0.13.0': 1 }, refused: {} })
})

test('what is not a sample is refused, and nothing is kept', async () => {
  const { map: _, ...short } = SAID
  for (const [request, status] of [
    [sample(SAID, 'not a picture, only some words to fill the place of one'), 400],
    [sample(SAID, png(238, 100)), 400],
    [sample(SAID, png(4000)), 400],
    [sample(SAID, png(238, 238, LARGEST_SAMPLE + 1)), 413],
    [sample(short), 400],
    [sample({ ...SAID, name: 'Someone' }), 400],
    [sample({ ...SAID, n: '300' }), 400],
    [sample({ ...SAID, run: '../../count/x' }), 400],
    [sample({ ...SAID, u: '1', v: '2' }), 400],
    [sample({ ...SAID, u: '1', v: '2', score: '7' }), 400],
    [sample({ ...SAID, x: '104.4', y: '22.8', z: '-31.6' }), 400], // the place from the flight masters: all four or none
    [sample({ ...SAID, x: '104.4', y: '22.8', z: '-31.6', r: '-1' }), 400],
    [sample({ ...SAID, x: 'far', y: '22.8', z: '-31.6', r: '0.1' }), 400],
    [sample({ ...SAID, a: '0.3', src: '0' }), 400], // the age and the locator only with the place
    [sample({ ...SAID, ...FAR_SAID, a: '0.3' }), 400], // both or neither
    [sample({ ...SAID, ...FAR_SAID, a: '0.3', src: '3' }), 400],
    [sample({ ...SAID, why: '3' }), 400],
    [sample({ ...SAID, t: '-1' }), 400],
    [sample({ ...SAID, w: 'wide' }), 400],
    [new Request(`https://api.twinmap.app/sample?${new URLSearchParams(SAID)}&map=1`, { method: 'POST', body: png(238) }), 400],
  ] as const) {
    const samples = bucket()
    assert.equal((await send(request, env(true, samples))).response.status, status, request.url)
    assert.equal(samples.kept.size, 0)
  }
})

test('a sample of an app since M15-F32 says when, how the app was looking, and which locator found the true place how long ago', async () => {
  const samples = bucket()
  const said = { ...SAID, ...FAR_SAID, a: '0.4', src: '1', t: '312.5', lost: '4.5', why: '1', pic: '2', w: '160' }
  assert.equal((await send(sample(said), env(true, samples))).response.status, 201)
  assert.deepEqual((samples.kept.get(`${today}/0123456789abcdef/07.png`)!.options as { customMetadata: unknown }).customMetadata, said)
  // Each of how the app was looking may be missing.
  assert.equal((await send(sample({ ...SAID, n: '8', t: '0' }), env(true, samples))).response.status, 201)
})

test('the samples with the true place fresh have a count of their own, and the others theirs as before', async () => {
  const samples = bucket(), e = { ...env(true, samples, '1'), DAILY: '100', MAP_PLACED: '2' }
  const fresh = { ...SAID, ...FAR_SAID, a: '0.4', src: '0' }
  assert.deepEqual(await mini(want('36', e)), { minimap: { found: 1, failed: 1, placed: 2 } })
  for (const [said, status] of [
    [{ ...fresh, n: '0' }, 201], // placed
    [{ ...fresh, n: '1', a: '1.6' }, 201], // too old: failed
    [{ ...fresh, n: '2', r: '1.5' }, 503], // too far off for ours: failed, and none left
    [{ ...fresh, n: '3', r: '1.5', src: '1' }, 201], // MapUtils' may be 2 off: placed
    [{ ...fresh, n: '4' }, 503], // no placed left, and failed is full
    [{ ...fresh, n: '5', u: '1', v: '2', score: '0.9' }, 201], // falls into found
  ] as const) assert.equal((await send(sample(said), e)).response.status, status, said.n)
  assert.deepEqual((count(samples) as { maps: unknown }).maps, { '36': [1, 1, 2] })
  assert.deepEqual(await mini(want('36', e)), { minimap: { found: 0, failed: 0, placed: 0 } })
})

test('of the places found, those with no true place beside them have a limit, past which one is let go and the app goes on sending', async () => {
  const samples = bucket(), e = { ...env(true, samples, '3'), DAILY: '100', MAP_ALONE: '1' }
  const found = { ...SAID, u: '1', v: '2', score: '0.9' }
  assert.deepEqual(await mini(want('36', e)), { minimap: { found: 3, failed: 3, alone: 1 } })
  for (const [said, kept] of [
    [{ ...found, n: '0' }, true],
    [{ ...found, n: '1' }, false], // the second alone
    [{ ...found, ...FAR_SAID, n: '2' }, true], // the true place, of an app that does not say how old it is
    [{ ...SAID, n: '3' }, true], // not found
    [{ ...found, n: '4', map: '48' }, true], // another dungeon
  ] as const) {
    assert.equal((await send(sample(said), e)).response.status, 201, said.n)
    assert.equal(samples.kept.has(`${today}/0123456789abcdef/0${said.n}.png`), kept, said.n)
  }
  const { maps, alone, refused } = count(samples) as Record<string, unknown>
  assert.deepEqual({ maps, alone, refused }, { maps: { '36': [2, 1], '48': [1, 0] }, alone: { '36': 1, '48': 1 }, refused: { alone: 1 } })
  assert.deepEqual(await mini(want('36', e)), { minimap: { found: 1, failed: 2, alone: 0 } })
})

test('past the day\'s count, and in a burst from one address, a sample is refused', async () => {
  const samples = bucket()
  for (const [n, status] of [['0', 201], ['1', 201], ['2', 503]] as const) assert.equal((await send(sample({ ...SAID, n }), env(true, samples))).response.status, status)
  assert.equal(samples.kept.size, 3) // two samples and the count
  assert.equal((await send(sample(), env(false))).response.status, 429)
})

const want = (map: string, e: Env, app = '0.13.0'): Promise<Response> => worker.fetch(new Request(`https://api.twinmap.app/want?map=${map}&app=${app}`), e)
/** What is wanted of the minimap alone: the log has its own test. */
const mini = async (answer: Promise<Response>): Promise<unknown> => {
  const { log: _, errors: __, ...rest } = (await (await answer).json()) as Record<string, unknown>
  return rest
}

test('each dungeon has its own count for the day, of places found and of places not found, and says what it still wants', async () => {
  const samples = bucket(), e = { ...env(true, samples, '2'), DAILY: '100' }
  const found = { ...SAID, u: '10', v: '20', score: '0.9' }, followed = { ...SAID, u: '10', v: '20', score: '0.6' }
  assert.deepEqual(await mini(want('36', e)), { minimap: { found: 2, failed: 2 } })
  // Two with no sure place (one of them followed under SURE), then no more of those; the ones with a place still go.
  for (const [said, status] of [[{ ...SAID, n: '0' }, 201], [{ ...followed, n: '1' }, 201], [{ ...SAID, n: '2' }, 503], [{ ...found, n: '3' }, 201]] as const) assert.equal((await send(sample(said), e)).response.status, status)
  assert.deepEqual(await mini(want('36', e)), { minimap: { found: 1, failed: 0 } })
  // Another dungeon is not touched by it.
  assert.deepEqual(await mini(want('48', e)), { minimap: { found: 2, failed: 2 } })
  assert.equal((await send(sample({ ...SAID, map: '48' }), e)).response.status, 201)
  assert.deepEqual((count(samples) as { all: number; maps: unknown }).maps, { '36': [1, 2], '48': [0, 1] })
  assert.equal((count(samples) as { all: number }).all, 4)
  // The count of everyone caps what a dungeon may still want; a count kept as a bare number, as before, is read.
  assert.deepEqual(await mini(want('36', { ...e, DAILY: '4' })), { minimap: { found: 0, failed: 0 } })
  samples.kept.set(`count/${today}`, { value: '99' })
  forget(samples)
  assert.deepEqual(await mini(want('36', e)), { minimap: { found: 1, failed: 1 } })
  assert.equal((await want('x', e)).status, 400)
  assert.equal((await want('36', e, 'new')).status, 400)
  assert.equal((await want('36', env(false))).status, 429)
  assert.equal((await worker.fetch(new Request('https://api.twinmap.app/want?map=36', { method: 'POST' }), e)).status, 405)
})

test('the rules in the bucket switch a kind off, leave a dungeon out and ask for a newer app, with nothing published again', async () => {
  const samples = bucket(), e = env(true, samples, '5')
  const rules = (value: string): void => (samples.kept.set('rules', { value }), forget(samples))
  const taken = async (said: Record<string, string> = SAID): Promise<number> => (await send(sample(said), e)).response.status
  // No rules: everything is taken.
  assert.deepEqual(await mini(want('36', e)), { minimap: { found: 2, failed: 2 } })
  // The kind off: the app is told it is not wanted, and one that sends all the same is refused and counted.
  for (const off of ['{"off":["minimap"]}', '{"off":["*"]}', '{"off":"minimap"}', 'not json', '[]']) {
    rules(off)
    assert.deepEqual(await mini(want('36', e)), {}, off)
    assert.equal(await taken(), 503, off)
  }
  // A refusal writes nothing: it goes in the count with the next thing taken.
  assert.equal(samples.kept.has(`count/${today}`), false)
  // Another kind off leaves this one alone.
  rules('{"off":["trainers"]}')
  assert.deepEqual(await mini(want('36', e)), { minimap: { found: 2, failed: 2 } })
  // A dungeon left out, the others taken.
  rules('{"maps":[36]}')
  assert.deepEqual(await mini(want('36', e)), {})
  assert.equal(await taken(), 503)
  assert.deepEqual(await mini(want('48', e)), { minimap: { found: 2, failed: 2 } })
  assert.equal(await taken({ ...SAID, map: '48' }), 201)
  // An app older than asked for, and one that is not.
  rules('{"app":"0.13.1"}')
  assert.deepEqual(await mini(want('36', e)), {})
  assert.equal(await taken(), 503)
  assert.deepEqual(await mini(want('36', e, '0.13.1')), { minimap: { found: 1, failed: 1 } })
  assert.equal(await taken({ ...SAID, n: '8', app: '1.2.0' }), 201)
  assert.deepEqual(count(samples), { all: 2, logs: 0, errors: 0, maps: { '48': [0, 1], '36': [0, 1] }, alone: {}, bytes: 2 * png(238).length, apps: { '0.13.0': 1, '1.2.0': 1 }, refused: { off: 5, map: 1, app: 1 } })
  // Past the count of the day a refusal is counted too, with the next thing taken.
  assert.equal(await taken({ ...SAID, n: '9', app: '1.2.0' }), 503)
  assert.equal((await send(logOf(), e)).response.status, 201)
  assert.equal((count(samples) as { refused: Record<string, number> }).refused.enough, 1)
})

test("the rules give the numbers of the day in place of the worker's own: from everyone, from a dungeon, from an address", async () => {
  const samples = bucket(), e = { ...env(true, samples, '2'), DAILY: '100' }
  const rules = (value: string, of = samples): void => (of.kept.set('rules', { value }), forget(of))
  // A dungeon named takes its own number; one not named keeps the worker's.
  rules('{"each":{"36":7}}')
  assert.deepEqual(await mini(want('36', e)), { minimap: { found: 7, failed: 7 } })
  assert.deepEqual(await mini(want('48', e)), { minimap: { found: 2, failed: 2 } })
  rules('{"each":{}}')
  assert.deepEqual(await mini(want('36', e)), { minimap: { found: 2, failed: 2 } })
  // The number of everyone caps it, and may go past the worker's own; neither past the most a day may hold.
  rules('{"each":{"36":500},"daily":300}')
  assert.deepEqual(await mini(want('36', e)), { minimap: { found: 300, failed: 300 } })
  rules(`{"each":{"36":${MOST_A_DAY * 2}},"daily":${MOST_A_DAY * 2}}`)
  assert.deepEqual(await mini(want('36', e)), { minimap: { found: MOST_A_DAY, failed: MOST_A_DAY } })
  // What is not a whole number from 0 up takes none, asked or sent.
  for (const wrong of ['{"daily":"300"}', '{"daily":-1}', '{"daily":1.5}', '{"each":[36]}', '{"each":7}', '{"each":{"36":"7"}}', '{"each":{"36":null}}', '{"daily":0}', '{"each":{"36":0}}']) {
    rules(wrong)
    assert.deepEqual(await mini(want('36', e)), { minimap: { found: 0, failed: 0 } }, wrong)
    assert.equal((await send(sample(), e)).response.status, 503, wrong)
  }
  // The two raids of Forever are taken, and a run may number its samples up to 299.
  rules('{"each":{"2981":3,"3052":3}}')
  for (const map of ['2981', '3052']) {
    assert.deepEqual(await mini(want(map, e)), { minimap: { found: 3, failed: 3 } })
    assert.equal((await send(sample({ ...SAID, map, n: '299' }), e)).response.status, 201)
    assert.equal((await send(sample({ ...SAID, map, n: '300' }), e)).response.status, 400)
  }
  assert.ok(samples.kept.has(`${today}/0123456789abcdef/299.png`))
  // From one address: the number of the rules, more or less than the worker's own; one that cannot be read takes none.
  const others = bucket(), all = { ...env(true, others, '10000'), DAILY: '10000' }
  const from = (address: string, n: number): Request => {
    const request = sample({ ...SAID, run: n.toString(16).padStart(16, '0') })
    request.headers.set('cf-connecting-ip', address)
    return request
  }
  rules('{"address":2}', others)
  assert.deepEqual([(await send(from('192.0.2.1', 0), all)).response.status, (await send(from('192.0.2.1', 1), all)).response.status, (await send(from('192.0.2.1', 2), all)).response.status], [201, 201, 429])
  assert.equal((await send(from('192.0.2.2', 3), all)).response.status, 201)
  rules(`{"address":${BY_ADDRESS.minimap + 1}}`, others)
  assert.equal((await send(from('192.0.2.1', 4), all)).response.status, 201)
  rules('{"address":"many"}', others)
  assert.equal((await send(from('192.0.2.3', 5), all)).response.status, 429)
})

test('what is kept is listed and given to who has the secret, and to nobody else', async () => {
  const samples = bucket(), e = { ...env(true, samples), ADMIN_TOKEN: 'the-secret' }
  const said = { ...SAID, u: '1', v: '2', score: '0.9' }
  await send(sample(said), e)
  const kept = (query: string, token?: string, method = 'GET'): Promise<Response> => worker.fetch(new Request(`https://api.twinmap.app/kept?${query}`, { method, headers: token ? { authorization: `Bearer ${token}` } : {} }), e)
  for (const refused of [await kept('prefix='), await kept('prefix=', 'another'), await kept('prefix=', 'the-secret', 'POST'), await worker.fetch(new Request('https://api.twinmap.app/kept?prefix=', { headers: { authorization: 'Bearer undefined' } }), env(true, samples))]) assert.equal(refused.status, 404)
  assert.deepEqual(await (await kept(`prefix=${today}/`, 'the-secret')).json(), { keys: [{ key: `${today}/0123456789abcdef/07.png`, size: png(238).length }], cursor: null })
  const one = await kept(`key=${today}/0123456789abcdef/07.png`, 'the-secret')
  assert.deepEqual(new Uint8Array(await one.arrayBuffer()), png(238))
  assert.deepEqual(JSON.parse(one.headers.get('x-fields')!), said)
  assert.equal((await kept('key=nothing', 'the-secret')).status, 404)
  // Throwing away a day: only a day, only with the secret, and the count and the rules stay.
  samples.kept.set('rules', { value: '{}' })
  samples.kept.set('2026-01-01/0123456789abcdef/01.png', { value: 'another day' })
  for (const query of ['prefix=', 'prefix=count/', 'prefix=rules', `prefix=${today}`]) assert.equal((await kept(query, 'the-secret', 'DELETE')).status, 400)
  assert.equal((await kept(`prefix=${today}/`, undefined, 'DELETE')).status, 404)
  assert.deepEqual(await (await kept(`prefix=${today}/`, 'the-secret', 'DELETE')).json(), { deleted: 1 })
  assert.deepEqual([...samples.kept.keys()].sort(), ['2026-01-01/0123456789abcdef/01.png', `count/${today}`, 'rules'])
})

const GAME = { app: '0.14.0', build: '1.60.1.70938', locale: 'enUS' }
const SESSION = { log: 1, id: 'fedcba9876543210', v: '0.14.0', e: [['door', 12, 3065, 1455, 0.3012, 0.6243]] }
const logOf = (session: unknown = SESSION, said: Record<string, string> = GAME): Request => new Request(`https://api.twinmap.app/log?${new URLSearchParams(said)}`, { method: 'POST', body: typeof session === 'string' ? session : JSON.stringify(session) })
const wantLog = async (e: Env, query = 'app=0.14.0'): Promise<unknown> => (await worker.fetch(new Request(`https://api.twinmap.app/want?${query}`), e)).json()

test('a session of the log is kept under its day, written anew, and counted apart from the samples', async () => {
  const samples = bucket(), e = env(true, samples)
  assert.deepEqual(await wantLog(e), { log: { sessions: 2 }, errors: { reports: 0 } })
  assert.equal((await send(logOf(), e)).response.status, 201)
  const kept = samples.kept.get(`${today}/log/fedcba9876543210.json`)!
  assert.deepEqual(JSON.parse(String(kept.value)), SESSION)
  assert.deepEqual(kept.options, { httpMetadata: { contentType: 'application/json' }, customMetadata: GAME })
  assert.deepEqual(count(samples), { all: 0, logs: 1, errors: 0, maps: {}, alone: {}, bytes: JSON.stringify(SESSION).length, apps: { '0.14.0': 1 }, refused: {} })
  // With a dungeon in the asking, both kinds are answered for; the samples have their room whole.
  assert.deepEqual(await wantLog(e, 'map=36&app=0.14.0'), { minimap: { found: 2, failed: 2 }, log: { sessions: 1 }, errors: { reports: 0 } })
  // The same session again (its answer lost on the way) is kept and counted once; past the count of the day, refused.
  assert.equal((await send(logOf(), e)).response.status, 201)
  assert.equal((count(samples) as { logs: number }).logs, 1)
  assert.equal((await send(logOf({ ...SESSION, id: '0000000000000001' }), e)).response.status, 201)
  assert.equal((await send(logOf({ ...SESSION, id: '0000000000000002' }), e)).response.status, 503)
  assert.equal([...samples.kept.keys()].filter((key) => key.includes('/log/')).length, 2)
  assert.equal((await send(logOf(), env(false))).response.status, 429)
})

test('what is not a session of the log is refused: a text among the numbers, a name, anything more', async () => {
  for (const [i, [request, status]] of ([
    [logOf('not json'), 400],
    [logOf([SESSION]), 400],
    [logOf({ ...SESSION, e: [] }), 400],
    [logOf({ ...SESSION, e: [['door', 1, 'Someone']] }), 400],
    // A name only in a name entry, after two numbers, without quotes, backslashes or control characters, 64 at most.
    [logOf({ ...SESSION, e: [['npc', 1, 7464, 'Magma Totem II']] }), 400],
    [logOf({ ...SESSION, e: [['name', 1, 'Magma Totem II', 7464]] }), 400],
    [logOf({ ...SESSION, e: [['name', 1, 7464, 'Say "hi"']] }), 400],
    [logOf({ ...SESSION, e: [['name', 1, 7464, 'a\\b']] }), 400],
    [logOf({ ...SESSION, e: [['name', 1, 7464, 'line\nbreak']] }), 400],
    [logOf({ ...SESSION, e: [['name', 1, 7464, 'x'.repeat(65)]] }), 400],
    [logOf({ ...SESSION, e: [['name', 1, 7464, '']] }), 400],
    [logOf({ ...SESSION, e: [['name', 1, 7464, 'Magma Totem II', 2]] }), 400],
    [logOf({ ...SESSION, e: [['Door of Someone', 1, 2]] }), 400],
    [logOf({ ...SESSION, e: [['door', 1, [2]]] }), 400],
    [logOf({ ...SESSION, e: [['door']] }), 400],
    [logOf({ ...SESSION, e: [['door', ...Array<number>(20).fill(1)]] }), 400],
    [logOf({ ...SESSION, id: '../../count/x' }), 400],
    [logOf({ ...SESSION, v: 'new' }), 400],
    [logOf({ ...SESSION, log: 2 }), 400],
    [logOf({ ...SESSION, name: 'Someone' }), 400],
    [logOf(SESSION, { ...GAME, name: 'Someone' }), 400],
    [logOf(SESSION, { app: '0.14.0', build: '1.60.1.70938' }), 400],
    [logOf({ ...SESSION, e: Array(20000).fill(['door', 1, 123456.789]) }), 413],
  ] as const).entries()) {
    const samples = bucket()
    assert.equal((await send(request, env(true, samples))).response.status, status, `case ${i}`)
    assert.equal(samples.kept.size, 0)
  }
  assert.ok(JSON.stringify({ ...SESSION, e: Array(20000).fill(['door', 1, 123456.789]) }).length > LARGEST_LOG)
})

test('the log switched off in the rules leaves the samples of the minimap alone, and the other way round', async () => {
  const samples = bucket(), e = env(true, samples)
  const rules = (value: string): void => (samples.kept.set('rules', { value }), forget(samples))
  rules('{"off":["log"]}')
  assert.deepEqual(await wantLog(e, 'map=36&app=0.14.0'), { minimap: { found: 2, failed: 2 }, errors: { reports: 0 } })
  assert.equal((await send(logOf(), e)).response.status, 503)
  assert.equal((await send(sample(), e)).response.status, 201)
  rules('{"off":["minimap"]}')
  assert.deepEqual(await wantLog(e, 'map=36&app=0.14.0'), { log: { sessions: 2 }, errors: { reports: 0 } })
  assert.equal((await send(logOf(), e)).response.status, 201)
  // A dungeon left out says nothing of the log, which is of no dungeon; an app too old is too old for both.
  rules('{"maps":[36],"app":"0.14.0"}')
  assert.deepEqual(await wantLog(e, 'map=36&app=0.14.0'), { log: { sessions: 1 }, errors: { reports: 0 } })
  assert.deepEqual(await wantLog(e, 'map=48&app=0.13.9'), {})
  assert.equal((await send(logOf(SESSION, { ...GAME, app: '0.13.9' }), e)).response.status, 503)
  assert.equal((await send(logOf({ ...SESSION, id: '0000000000000001' }), e)).response.status, 201)
  assert.deepEqual((count(samples) as { refused: unknown }).refused, { off: 1, app: 1 })
})

test('a dungeon left out in the rules takes its bosses and rares out of a session of the log, and a session with nothing else is refused', async () => {
  const samples = bucket(), e = env(true, samples)
  samples.kept.set('rules', { value: '{"maps":[36]}' })
  const run = (map: number): unknown[][] => [['boss', 20, 2742, map, 1, 17066, 16748, 0.92], ['rare', 30, 3586, map, 0]]
  assert.equal((await send(logOf({ ...SESSION, e: [...SESSION.e, ...run(36), ...run(3065)] }), e)).response.status, 201)
  assert.deepEqual(JSON.parse(String(samples.kept.get(`${today}/log/fedcba9876543210.json`)!.value)).e, [...SESSION.e, ...run(3065)])
  // Refused as 400, not 503: the app would keep it at the head of its queue, and the sessions behind it would wait for as long as the rule stands (V5).
  assert.equal((await send(logOf({ ...SESSION, id: '0123456789abcdef', e: run(36) }), e)).response.status, 400)
  assert.equal(samples.kept.has(`${today}/log/0123456789abcdef.json`), false)
  assert.equal((await send(logOf({ ...SESSION, id: '0000000000000001' }), e)).response.status, 201)
  assert.deepEqual((count(samples) as { refused: unknown; logs: number }).refused, { map: 1 })
})

const REPORT = { id: '00112233445566aa', errors: ['tiles: worker stopped: Cannot read properties of undefined (reading \'rows\')'], looks: 120, failed: 30, ms: [180, 420, 900] }
const reportOf = (report: unknown = REPORT, said: Record<string, string> = GAME): Request => new Request(`https://api.twinmap.app/errors?${new URLSearchParams(said)}`, { method: 'POST', body: typeof report === 'string' ? report : JSON.stringify(report) })

test("a report of the app's health is kept under its day, written anew, counted apart, and switched off on its own", async () => {
  const samples = bucket(), e = { ...env(true, samples), ERRORS_DAILY: '2' }
  assert.deepEqual(await wantLog(e), { log: { sessions: 2 }, errors: { reports: 2 } })
  assert.equal((await send(reportOf(), e)).response.status, 201)
  const kept = samples.kept.get(`${today}/errors/00112233445566aa.json`)!
  assert.deepEqual(JSON.parse(String(kept.value)), REPORT)
  assert.deepEqual((kept.options as { customMetadata: unknown }).customMetadata, GAME)
  assert.equal((count(samples) as { errors: number }).errors, 1)
  samples.kept.set('rules', { value: '{"off":["errors"]}' })
  forget(samples)
  assert.deepEqual(await wantLog(e), { log: { sessions: 2 } })
  assert.equal((await send(reportOf({ ...REPORT, id: '00112233445566bb' }), e)).response.status, 503)
  assert.equal((await send(logOf(), e)).response.status, 201)
})

test('a report of the health may say the system the app runs on, a session of the log may not', async () => {
  const samples = bucket(), e = { ...env(true, samples), ERRORS_DAILY: '9' }
  for (const [n, os] of ['win32', 'darwin', 'linux'].entries()) {
    const id = `00112233445566a${n}`
    assert.equal((await send(reportOf({ ...REPORT, id }, { ...GAME, os }), e)).response.status, 201)
    assert.deepEqual((samples.kept.get(`${today}/errors/${id}.json`)!.options as { customMetadata: unknown }).customMetadata, { ...GAME, os })
  }
  assert.equal((await send(logOf(SESSION, { ...GAME, os: 'win32' }), e)).response.status, 400)
})

test('what is not a report of the health is refused: a folder in a line, anything more, numbers that do not add up', async () => {
  const e = { ...env(), ERRORS_DAILY: '9' }
  for (const bad of [
    { ...REPORT, errors: ["ENOENT: no such file, open 'C:\\Games\\World of Warcraft\\_forever_\\x'"] },
    { ...REPORT, errors: ['at Object.<anonymous> (/Users/someone/app/main.js:1:1)'] },
    { ...REPORT, errors: ['open \\\\server\\share\\file'] },
    { ...REPORT, errors: ['a\nb'] },
    { ...REPORT, errors: ['x'.repeat(301)] },
    { ...REPORT, errors: Array(21).fill('x') },
    { ...REPORT, failed: 121 },
    { ...REPORT, ms: [] },
    { ...REPORT, looks: 0, failed: 0, ms: [], errors: [] },
    { ...REPORT, name: 'Catubbio' },
    { ...REPORT, id: 'someone' },
    'not json',
  ]) assert.equal((await send(reportOf(bad), e)).response.status, 400, JSON.stringify(bad))
  assert.equal((await send(reportOf(REPORT, { ...GAME, realm: 'x' }), e)).response.status, 400)
  assert.equal((await send(reportOf(REPORT, { ...GAME, os: 'Windows 11 of someone' }), e)).response.status, 400)
  assert.equal((await send(reportOf({ ...REPORT, looks: 0, failed: 0, ms: [] }), e)).response.status, 201)
})

test("a creature's name is the one text a session takes, in its own entry (M15-F24)", async () => {
  const samples = bucket(), e = env(true, samples)
  const named = { ...SESSION, e: [['name', 3, 268048, "Zul'jin's Herald (Forever)"], ['name', 4, 7464, 'Tótem de magma'], ['about', 3, 268048, 32, 1, 4, 7, 2]] }
  assert.equal((await send(logOf(named), e)).response.status, 201)
  assert.deepEqual(JSON.parse(String(samples.kept.get(`${today}/log/fedcba9876543210.json`)!.value)), named)
})

/** What the worker wrote to its log while `run` ran. */
async function logged(run: () => Promise<unknown>): Promise<string[]> {
  const real = console.error, lines: string[] = []
  console.error = (...said: unknown[]) => void lines.push(said.join(' '))
  try {
    await run()
  } finally {
    console.error = real
  }
  return lines
}

test('V1: a failure of GitHub is written to the log with its status alone, and GitHub not reached is answered in JSON', async () => {
  const message = post(JSON.stringify({ message: 'a secret of the player' }))
  let response: Response | undefined
  const lines = await logged(async () => void ({ response } = await send(message, env(), new Response('Bad credentials', { status: 401 }))))
  assert.equal(response!.status, 502)
  assert.deepEqual(lines, ['feedback: GitHub answered 401'])
  const real = globalThis.fetch
  globalThis.fetch = async () => {
    throw new TypeError('fetch failed')
  }
  try {
    const thrown = await logged(async () => void (response = await worker.fetch(post(JSON.stringify({ message: 'hi' })), env())))
    assert.equal(response!.status, 502)
    assert.deepEqual(await response!.json(), { error: 'the message could not be delivered' })
    assert.equal(thrown.length, 1)
  } finally {
    globalThis.fetch = real
  }
})

test('V3: a count R2 fails to read is not taken for an empty day, and nothing is written over it', async () => {
  const samples = bucket(), e = { ...env(true, samples), DAILY: '100' }
  assert.equal((await send(sample({ ...SAID, n: '0' }), e)).response.status, 201)
  samples.failing.add(`count/${today}`)
  forget(samples)
  const lines = await logged(async () => assert.equal((await send(sample({ ...SAID, n: '1' }), e)).response.status, 500))
  assert.equal(lines.length, 1)
  samples.failing.clear()
  assert.equal((count(samples) as { all: number }).all, 1)
  assert.equal(samples.kept.has(`${today}/0123456789abcdef/01.png`), false)
})

test('V6: the count is written after what it counts, a send repeated is counted once, and a refusal writes nothing', async () => {
  const samples = bucket(), e = { ...env(true, samples), DAILY: '100' }
  // The picture fails to be kept: it is not counted.
  samples.failing.add(`${today}/0123456789abcdef/07.png`)
  await logged(async () => assert.equal((await send(sample(), e)).response.status, 500))
  assert.equal(samples.kept.has(`count/${today}`), false)
  samples.failing.clear()
  // Kept, then sent again after a lost answer: one picture, counted once.
  for (let i = 0; i < 3; i++) assert.equal((await send(sample(), e)).response.status, 201)
  assert.deepEqual((count(samples) as { all: number; maps: unknown; apps: unknown }), { all: 1, logs: 0, errors: 0, maps: { '36': [0, 1] }, alone: {}, bytes: png(238).length, apps: { '0.13.0': 1 }, refused: {} })
  // Refusals write nothing: they are counted with the next thing taken.
  samples.kept.set('rules', { value: '{"app":"9.0.0"}' })
  forget(samples)
  const before = String(samples.kept.get(`count/${today}`)!.value)
  for (let n = 0; n < 5; n++) assert.equal((await send(sample({ ...SAID, n: String(n) }), e)).response.status, 503)
  assert.equal(String(samples.kept.get(`count/${today}`)!.value), before)
  samples.kept.set('rules', { value: '{}' })
  forget(samples)
  assert.equal((await send(sample({ ...SAID, n: '8' }), e)).response.status, 201)
  assert.deepEqual((count(samples) as { all: number; refused: unknown }).refused, { app: 5 })
  assert.equal((count(samples) as { all: number }).all, 2)
})

test('V7: a long title is cut between whole characters, and a line ended as on Windows leaves no return in it', () => {
  const title = (message: string): string => (issueFor({ message }) as { title: string }).title
  const cut = title(`${'a'.repeat(76)}\u{1F600}\u{1F600}${'b'.repeat(10)}`)
  assert.equal(cut, `${'a'.repeat(76)}\u{1F600}...`)
  assert.ok(!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(cut), 'no half of a character')
  assert.equal(title('\u{1F600}'.repeat(80)), '\u{1F600}'.repeat(80))
  assert.equal(title('The arrow\r\nis wrong'), 'The arrow')
})

test('V8: a map that is no dungeon is refused and not asked for, and one address takes no more than its share of the day', async () => {
  for (const pins of [...DUNGEON_PINS, ...NEW_DUNGEON_PINS]) assert.ok(MAPS.has(pins.map), `${pins.name} (${pins.map}) is taken`)
  const samples = bucket(), e = { ...env(true, samples, '10000'), DAILY: '10000' }
  assert.equal((await send(sample({ ...SAID, map: '1' }), e)).response.status, 400)
  assert.equal((await send(sample({ ...SAID, map: '12345' }), e)).response.status, 400)
  assert.deepEqual(await mini(want('1', e)), {})
  assert.equal(samples.kept.size, 0)
  const from = (address: string, n: number): Request => {
    const request = sample({ ...SAID, run: n.toString(16).padStart(16, '0') })
    request.headers.set('cf-connecting-ip', address)
    return request
  }
  for (let n = 0; n < BY_ADDRESS.minimap; n++) assert.equal((await send(from('192.0.2.1', n), e)).response.status, 201)
  assert.equal((await send(from('192.0.2.1', 9999), e)).response.status, 429)
  assert.equal((await send(from('192.0.2.2', 9999), e)).response.status, 201)
})

test('V9: a message said to be too long is refused before it is read', async () => {
  let read = false
  const body = new ReadableStream({ pull: (c) => ((read = true), c.enqueue(new TextEncoder().encode('{"message":"hi"}')), c.close()) }, { highWaterMark: 0 })
  const request = new Request('https://api.twinmap.app/feedback', { method: 'POST', body, headers: { 'content-length': String(1_000_000) }, duplex: 'half' } as RequestInit)
  const { response, asked } = await send(request)
  assert.equal(response.status, 413)
  assert.equal(asked, null)
  assert.equal(read, false)
})

test('V11: the rules, and the count /want answers from, are not read again at every request', async () => {
  const samples = bucket(), e = env(true, samples)
  for (let i = 0; i < 5; i++) assert.equal((await want('36', e)).status, 200)
  assert.equal(samples.reads.get('rules'), 1)
  assert.equal(samples.reads.get(`count/${today}`), 1)
  // What is taken reads the count anew, to write it, and /want then answers from what was written.
  assert.equal((await send(sample(), e)).response.status, 201)
  assert.equal(samples.reads.get('rules'), 1)
  assert.equal(samples.reads.get(`count/${today}`), 2)
  assert.deepEqual(await mini(want('36', e)), { minimap: { found: 1, failed: 1 } }) // DAILY 2, one taken
  assert.equal(samples.reads.get(`count/${today}`), 2)
})

// The characters of the live demo (/character), with Blizzard played by the answers recorded in character.fixture.json: a
// true character's, cut short, with another name and number.
const PAGES: Record<string, unknown> = JSON.parse(readFileSync(new URL('./character.fixture.json', import.meta.url), 'utf8'))
const DEMO = 'https://twinmap.app'
/** Cloudflare's cache, which forgets when an answer's max-age is over. */
function cache(): { kept: Map<string, { body: string; until: number }> } {
  const kept = new Map<string, { body: string; until: number }>()
  Object.assign(globalThis, {
    caches: {
      open: async () => ({
        match: async (key: string) => (Date.now() < (kept.get(key)?.until ?? 0) ? new Response(kept.get(key)!.body) : undefined),
        put: async (key: string, r: Response) => void kept.set(key, { body: await r.text(), until: Date.now() + Number(/max-age=(\d+)/.exec(r.headers.get('cache-control')!)![1]) * 1000 }),
      }),
    },
  })
  return { kept }
}
/** An environment with the keys and the count, whose storage can be looked at. */
function demo(samples = bucket()): Env & { stored: Map<string, unknown>; counter: Counter } {
  const stored = new Map<string, unknown>()
  const counter = new Counter({ storage: { get: async (key) => stored.get(key), put: async (key, value) => void stored.set(key, value), setAlarm: async (at) => void stored.set('alarm', at), deleteAll: async () => stored.clear() } })
  return { ...env(true, samples), BNET_CLIENT_ID: 'client', BNET_CLIENT_SECRET: 'hush', DEMO_ORIGIN: DEMO, COUNTER: { idFromName: (name) => name, get: () => ({ fetch: (url, init) => counter.fetch(new Request(url, init)) }) }, stored, counter }
}
/** Asks for a character. says: the status Blizzard answers a page with, 200 when not said. Gives back the answer, the pages asked of Blizzard, and all that was written to the log. */
async function askFor(body: unknown, e: Env, says: Record<string, number> = {}, more: { address?: string; origin?: string; method?: string } = {}): Promise<{ status: number; json: any; headers: Headers; asked: string[]; log: string }> {
  const real = globalThis.fetch, asked: string[] = [], log: string[] = [], methods = ['log', 'info', 'warn', 'error', 'debug'] as const, said = methods.map((m) => console[m])
  methods.forEach((m) => (console[m] = (...words: unknown[]) => void log.push(words.map(String).join(' '))))
  globalThis.fetch = async (url, init) => {
    const { hostname, pathname, search } = new URL(String(url))
    if (hostname === 'oauth.battle.net') return Response.json({ access_token: 'bearer', expires_in: 86_399 })
    assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer bearer')
    asked.push(`${hostname}${decodeURIComponent(pathname)}${search}`)
    const page = /^\/profile\/wow\/character\/[^/]+(.*)$/.exec(pathname)![1]!, status = says[page] ?? 200
    if (status === 0) throw new TypeError(`could not reach ${String(url)}`)
    return Response.json(status === 200 ? PAGES[page] : { code: status }, { status })
  }
  try {
    const method = more.method ?? 'POST'
    const r = await worker.fetch(new Request('https://api.twinmap.app/character', { method, headers: { origin: more.origin ?? DEMO, 'content-type': 'application/json', 'cf-connecting-ip': more.address ?? '192.0.2.1' }, ...(method === 'POST' && { body: typeof body === 'string' ? body : JSON.stringify(body) }) }), e)
    const text = await r.text()
    return { status: r.status, json: text ? JSON.parse(text) : null, headers: r.headers, asked, log: log.join('\n') }
  } finally {
    globalThis.fetch = real
    methods.forEach((m, i) => (console[m] = said[i]!))
  }
}
const CASTOR = { region: 'eu', name: 'Castor Twinmap' }
/** Another name for each number, letters only. */
const other = (n: number): { region: string; name: string } => ({ region: 'us', name: `Pollux ${[...String(n)].map((d) => 'abcdefghij'[Number(d)]).join('')}xx` })

test('character: the card first, then the rest, told in the shape of a sheet and with nothing the demo does not show', async () => {
  cache()
  const { status, json, headers, asked } = await askFor(CASTOR, demo())
  assert.equal(status, 200)
  assert.equal(headers.get('cache-control'), 'no-store')
  assert.equal(headers.get('access-control-allow-origin'), DEMO)
  assert.equal(asked[0], 'eu.api.blizzard.com/profile/wow/character/castor-twinmap?namespace=profile-forever-eu&locale=en_US')
  assert.deepEqual(asked.slice(1).map((page) => /twinmap(.*)\?/.exec(page)![1]).sort(), Object.keys(PAGES).filter(Boolean).sort())

  assert.deepEqual(json.char, { name: 'Castor Twinmap', level: 31, xp: 40868, side: 'A', region: 'EU', rs: 'Normal' })
  assert.deepEqual(json.pieces.who, { name: 'Castor Twinmap', race: 'Gnome', class: 'WARLOCK', level: 31 })
  assert.deepEqual(json.pieces.gear, [[1, 7050, 29, 45], [2, 12039, 0, 0, 'item:12039::::::::::::1:12718'], [4, 3342], [7, 273289, 30, 50, 'item:273289:8481'], [13, 273298], [16, 15109, 72, 90], [18, 7001, 50, 65]])
  assert.deepEqual(json.pieces.tips['item:273289:8481'], [['Ogre Loincloth', '0070dd'], ['Soulbound', ''], ['Legs', '', 'Cloth', ''], ['35 Armor', ''], ['+4 Strength', ''], ['+6 Stamina', ''], ['+6 Spell Damage', '00ff00'], ['+18 Spell Healing', '00ff00'], ['Enchanted: Stamina +2 and Armor +16', '00ff00'], ['Durability 30 / 50', ''], ['Requires Level 17', '']])
  assert.deepEqual(json.pieces.tips['item:15109'].slice(2, 5), [['Two-Hand', '', 'Staff', ''], ['36 - 55 Damage', '', 'Speed 2.90', ''], ['(15.7 damage per second)', '']])
  assert.deepEqual(json.pieces.skills, [[186, 120, 150], [185, 76, 150]])
  const stats = statsOf(json.pieces.stats) // as the app reads them
  assert.deepEqual(stats.map((group) => group.name), ['General', 'Primary Attributes', 'Weapons', 'Modifiers', 'Defense', 'Resistance'])
  assert.deepEqual(stats[0]!.lines[0], { label: 'Health', value: '1,018' })
  assert.deepEqual(stats[1]!.lines.slice(0, 2), [{ label: 'Strength', value: '29', color: '#19ff19' }, { label: 'Agility', value: '35' }])
  assert.deepEqual(stats[2]!.lines.map((line) => line.value), ['39 - 59', '30 - 57', '19'])
  assert.deepEqual(stats[3]!.lines.map((line) => line.value), ['5.0%', '4.9%', '45', '69']) // no haste: the window hides it
  assert.equal(stats[4]!.lines[0]!.value, '149 / 155')
  assert.deepEqual(json.portrait, { full: 'https://render.worldofwarcraft.com/forever-eu/character/67/1234567-main-raw.png', face: 'https://render.worldofwarcraft.com/forever-eu/character/67/1234567-avatar.jpg' })
  assert.deepEqual(json.talents, [['Suppression', 5, 18174], ['Improved Corruption', 5, 17810]]) // of the active set alone
  assert.deepEqual(json.recipes, [[186, 'Smelt Tin'], [186, 'Mining'], [185, 'Charred Wolf Meat'], [185, 'Spiced Wolf Meat']])
  assert.deepEqual(json.quests, [4738, 92489])
  assert.equal(json.done.length, 3)
  assert.ok(json.done.every(Number.isInteger))
  assert.deepEqual(json.missing, [])
  assert.doesNotMatch(JSON.stringify(json), /1790000000000|last_login|guild|achievement|pvp|"id"/i)
})

test('character: a part that is not there is named, and the rest comes', async () => {
  cache()
  const e = demo()
  const { status, json, asked, log } = await askFor(CASTOR, e, { '/statistics': 404, '/quests/completed': 500, '/equipment': 0 })
  assert.equal(status, 200)
  assert.deepEqual([...json.missing].sort(), ['done', 'equipment', 'statistics'])
  assert.equal(json.pieces.stats, undefined)
  assert.equal(json.done, undefined)
  assert.deepEqual(json.quests, [4738, 92489])
  assert.equal(asked.filter((page) => page.includes('/quests/completed')).length, 2) // a failure on its side is asked again, once
  assert.equal(asked.filter((page) => page.includes('/statistics')).length, 1)
  assert.match(log, /done answered 500/)
  assert.doesNotMatch(log, /castor|twinmap/i)
})

test('character: one that is not there is a 404 after one call, kept five minutes', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() })
  cache()
  const e = demo(), none = { '': 404 }
  const first = await askFor(CASTOR, e, none)
  assert.deepEqual([first.status, first.json, first.asked.length], [404, { error: 'not found' }, 1])
  assert.equal((await askFor(CASTOR, e, none)).asked.length, 0)
  t.mock.timers.tick(5 * 60_000 + 1)
  assert.equal((await askFor(CASTOR, e, none)).asked.length, 1)
})

test('character: what is not a region and a name is refused, and Blizzard is not asked', async () => {
  cache()
  for (const body of ['', 'no', 'null', '[]', { region: 'kr', name: 'Castor Twinmap' }, { region: 'eu' }, { region: 'eu', name: 7 }, ...['', 'Castor', 'Castor Twin Map', '../data wow', 'Castor Twin/map', 'Castor Twinmap?x=1', 'Castor Tw%2e', 'Cast0r Twinmap', 'Castor T', 'Castor..Twinmap', `Castor ${'x'.repeat(25)}`].map((name) => ({ region: 'eu', name }))]) {
    const { status, asked } = await askFor(body, demo())
    assert.deepEqual([status, asked.length], [400, 0], JSON.stringify(body))
  }
  assert.equal((await askFor('x'.repeat(1001), demo())).status, 413)
  assert.deepEqual(whoFrom({ region: 'us', name: ' Zoe\u0308  \u00c9lan ' }), { region: 'us', slug: 'zo\u00eb-\u00e9lan' }) // accents, however they were typed
  assert.deepEqual(whoFrom({ region: 'eu', name: 'Castor-TWINMAP' }), { region: 'eu', slug: 'castor-twinmap' })
})

test('character: the cache answers for fifteen minutes with no call and no count, by a key that says no name', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() })
  const { kept } = cache(), e = demo()
  const first = await askFor(CASTOR, e)
  for (let i = 0; i < 30; i++) {
    const again = await askFor({ region: 'eu', name: 'castor-twinmap' }, e)
    assert.deepEqual([again.status, again.asked.length, again.headers.get('cache-control')], [200, 0, 'no-store'])
    assert.deepEqual(again.json, first.json)
  }
  assert.equal((e.stored.get('taken') as unknown[]).length, 1)
  assert.match([...kept.keys()].join(), /^https:\/\/api\.twinmap\.app\/character\/[0-9a-f]{64}$/)
  t.mock.timers.tick(15 * 60_000 + 1)
  assert.equal((await askFor(CASTOR, e)).asked.length, 8)
  // With a part that failed it is asked again after a minute.
  await askFor(other(1), e, { '/quests': 503 })
  t.mock.timers.tick(60_001)
  assert.deepEqual((await askFor(other(1), e)).json.missing, [])
})

test('character: five a minute and twenty an hour from one visitor', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() })
  cache()
  const e = demo(), none = { '': 404 }
  let n = 0
  const more = async (address: string): Promise<number> => (await askFor(other(n++), e, none, { address })).status
  for (let minute = 0; minute < 4; minute++) {
    for (let i = 0; i < 5; i++) assert.equal(await more('2001:db8:1:2:3::4'), 404)
    const over = await askFor(other(n++), e, none, { address: '2001:db8:1:2::9' }) // another address of the same network
    assert.deepEqual([over.status, over.asked.length], [429, 0])
    assert.equal(await more(`192.0.2.${minute}`), 404) // another visitor
    t.mock.timers.tick(60_001)
  }
  assert.equal(await more('2001:db8:1:2:3::4'), 429) // twenty in the hour
  t.mock.timers.tick(3_600_000)
  assert.equal(await more('2001:db8:1:2:3::4'), 404)
  assert.doesNotMatch(JSON.stringify([...e.stored]), /2001|192\.0|pollux/i)
  await e.counter.alarm()
  assert.equal(e.stored.size, 0)
})

test('character: a thousand an hour from everyone', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() })
  cache()
  const e = demo()
  for (let i = 0; i < MOST.all; i++) assert.equal(await (await e.counter.fetch(new Request('https://counter/', { method: 'POST', body: `v${i}` }))).json(), null)
  const over = await askFor(CASTOR, e)
  assert.deepEqual([over.status, over.json, over.asked.length], [503, { error: 'try again later' }, 0])
  t.mock.timers.tick(3_600_001)
  assert.equal((await askFor(CASTOR, e)).status, 200)
})

test('character: Blizzard asking to wait is told as try again later, not asked again and not kept', async () => {
  const { kept } = cache(), e = demo()
  const card = await askFor(CASTOR, e, { '': 429 })
  assert.deepEqual([card.status, card.json, card.asked.length], [503, { error: 'try again later' }, 1])
  assert.equal((await askFor(CASTOR, e, { '/quests': 429 })).status, 503)
  const failed = await askFor(CASTOR, e, { '': 0 })
  assert.deepEqual([failed.status, failed.asked.length], [502, 2])
  assert.doesNotMatch(card.log + failed.log, /castor|twinmap/i)
  assert.equal(kept.size, 0)
  assert.equal((await askFor(CASTOR, e)).status, 200)
})

test('character: one hidden by the rules is not found, even while the cache has it, and Blizzard is not asked', async () => {
  cache()
  const samples = bucket(), e = demo(samples)
  assert.equal((await askFor(CASTOR, e)).status, 200)
  await samples.put('rules', JSON.stringify({ hidden: [createHash('sha256').update('eu/castor-twinmap').digest('hex')] }))
  forget(samples)
  const { status, json, asked } = await askFor(CASTOR, e)
  assert.deepEqual([status, json, asked.length], [404, { error: 'not found' }, 0])
  assert.equal((await askFor(other(1), e)).status, 200)
})

test('character: switched off by the rules, by rules that cannot be read, or without the keys', async () => {
  cache()
  for (const rules of ['{"off":["character"]}', '{"off":"*"}', '{"hidden":"eu"}', 'not json']) {
    const samples = bucket()
    await samples.put('rules', rules)
    const { status, json, asked } = await askFor(CASTOR, demo(samples))
    assert.deepEqual([status, json, asked.length], [503, { error: 'off' }, 0], rules)
  }
  for (const without of ['BNET_CLIENT_ID', 'BNET_CLIENT_SECRET', 'COUNTER']) assert.deepEqual((await askFor(CASTOR, { ...demo(), [without]: undefined })).json, { error: 'off' })
  const samples = bucket()
  await samples.put('rules', '{"off":["minimap"],"app":"9.9.9"}') // of the samples, not of this
  assert.equal((await askFor(CASTOR, demo(samples))).status, 200)
  samples.failing.add('rules')
  forget(samples)
  assert.equal((await askFor(CASTOR, demo(samples))).status, 502)
})

test('character: only the pages of the demo may ask', async () => {
  cache()
  const before = await askFor(null, demo(), {}, { method: 'OPTIONS' })
  assert.equal(before.status, 204)
  assert.equal(before.headers.get('access-control-allow-origin'), DEMO)
  assert.equal(before.headers.get('access-control-allow-methods'), 'POST')
  assert.equal(before.headers.get('access-control-allow-headers'), 'content-type')
  for (const origin of ['https://example.com', 'https://twinmap.app.example.com', 'http://twinmap.app', 'null']) for (const method of ['OPTIONS', 'POST']) {
    const { status, headers, asked } = await askFor(CASTOR, demo(), {}, { origin, method })
    assert.deepEqual([status, headers.get('access-control-allow-origin'), asked.length], [403, null, 0], `${method} ${origin}`)
  }
  assert.equal((await askFor(null, demo(), {}, { method: 'GET' })).status, 405)
})

test('character: the log never says who was asked for, and the bucket keeps nothing', async () => {
  cache()
  const samples = bucket(), logs: string[] = []
  const pages = Object.keys(PAGES)
  for (const status of [0, 401, 403, 404, 429, 500]) for (const page of ['', pages[1]!]) {
    cache()
    logs.push((await askFor(CASTOR, demo(samples), { [page]: status })).log)
  }
  cache()
  logs.push((await askFor(CASTOR, { ...demo(samples), COUNTER: { idFromName: () => '', get: () => ({ fetch: async () => { throw new Error('for castor-twinmap') } }) } })).log)
  assert.ok(logs.filter(Boolean).length > 5)
  assert.doesNotMatch(logs.join('\n'), /castor|twinmap|1234567|bearer|hush/i)
  assert.equal(samples.kept.size, 0)
  assert.match(readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8'), /\[observability\.logs\]\s+enabled = true\s+invocation_logs = false\s+\[observability\.traces\]\s+enabled = false/)
})

const SCAN_AT = Math.floor(Date.now() / 1000) - 3600
const scanOf = (more: object = {}): string => JSON.stringify({ scan: 1, v: '1.12.0', at: SCAN_AT, region: 'CN', rs: '普通', side: 'A', items: Array.from({ length: 400 }, (_, i) => `${i + 1} 0:100,3`).join(';'), ...more })
const auctionEnv = (samples = bucket(), prices = bucket(), daily = '1000'): Env => ({ ...env(true, samples), PRICES: prices, AUCTION_DAILY: daily })

test('a scan of a Chinese auction house waits in the bucket of the prices with nothing of its sender, and becomes the prices of its house', async () => {
  const samples = bucket(), prices = bucket(), e = auctionEnv(samples, prices), key = `prices/cn/111/scans/${SCAN_AT}.json`
  assert.equal((await send(post(scanOf(), '/auction?app=1.13.0'), e)).response.status, 201)
  assert.deepEqual([...prices.kept.keys()], [key])
  assert.deepEqual(prices.kept.get(key), { value: JSON.stringify({ items: JSON.parse(scanOf()).items }), options: { httpMetadata: { contentType: 'application/json' } } })
  assert.deepEqual([...samples.kept.keys()], [`count/${today}`])
  assert.equal((count(samples) as { auctions: number }).auctions, 1)
  assert.equal((await send(post(scanOf(), '/auction?app=1.13.0'), e)).response.status, 201, 'sent again')
  assert.equal((count(samples) as { auctions: number }).auctions, 1, 'and counted once')

  const store = { get: async (k: string) => (await (await prices.get(k))?.text()) ?? null, put: async (k: string, body: string) => void (await prices.put(k, body)), list: async (prefix: string) => (await prices.list({ prefix })).objects.map((one) => one.key), delete: async (k: string) => void (await prices.delete(k)) }
  assert.equal(await china(store, Date.now(), () => {}), 0)
  assert.ok(prices.kept.has('prices/cn/111.json') && !prices.kept.has(key))
  assert.equal((await send(post(scanOf(), '/auction?app=1.13.0'), e)).response.status, 409, 'not newer than the prices')
  assert.equal((await send(post(scanOf({ at: SCAN_AT - 60 }), '/auction?app=1.13.0'), e)).response.status, 409, 'older')
  assert.equal((await send(post(scanOf({ at: SCAN_AT - 60, side: 'H' }), '/auction?app=1.13.0'), e)).response.status, 201, 'another house')
  assert.equal((await send(post(scanOf({ at: SCAN_AT + 60 }), '/auction?app=1.13.0'), e)).response.status, 201, 'newer')
})

test('what is not a scan is refused, and nothing is kept', async () => {
  const samples = bucket(), prices = bucket(), e = auctionEnv(samples, prices)
  for (const [body, path, status] of [
    [scanOf({ region: 'EU' }), '/auction?app=1.13.0', 400],
    [scanOf({ items: '1 0:100,3' }), '/auction?app=1.13.0', 400],
    [scanOf({ at: SCAN_AT + 7200 }), '/auction?app=1.13.0', 400],
    [scanOf(), '/auction', 400],
    ['x'.repeat(1_000_001), '/auction?app=1.13.0', 413],
  ] as const) assert.equal((await send(post(body, path), e)).response.status, status)
  assert.equal(samples.kept.size + prices.kept.size, 0)
  assert.equal((await send(new Request('https://api.twinmap.app/auction?app=1.13.0'), e)).response.status, 405)
})

test('too many scans are stopped: in a minute, in a day from one address, in a day from everyone; and they can be switched off', async () => {
  const ask = async (e: Env, n = 0): Promise<number> => (await send(post(scanOf({ at: SCAN_AT + n }), '/auction?app=1.13.0'), e)).response.status
  const keys: string[] = []
  assert.equal(await ask({ ...auctionEnv(), LIMIT: { limit: async ({ key }) => (keys.push(key), { success: false }) } }), 429)
  assert.deepEqual(keys, ['auction unknown'], 'counted apart from the messages')
  const e = auctionEnv()
  for (let n = 0; n < BY_ADDRESS.auction; n++) assert.equal(await ask(e, n), 201)
  assert.equal(await ask(e, BY_ADDRESS.auction), 429)
  const two = auctionEnv(bucket(), bucket(), '2')
  assert.deepEqual([await ask(two, 0), await ask(two, 1), await ask(two, 2)], [201, 201, 503])
  assert.equal(await ask(env()), 503, 'no bucket')
  const samples = bucket()
  await samples.put('rules', '{ "off": ["auction"] }')
  assert.equal(await ask(auctionEnv(samples)), 503)
})
