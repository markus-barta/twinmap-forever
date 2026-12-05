import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import type { Alert, Listing } from '../shared/ah'
import type { Sheets } from '../shared/sheet'
import { startAlerts, type AlertNews } from './alerts'
import { startUndercut } from './undercut'

const READ = 1796345507 // 4 December 2026 00:51:47 UTC
const at = (snapshot: string, items: Listing['items']): Listing => ({ region: 'eu', house: 111, name: '', snapshot, items })
const sheetsWith = (a: unknown[][]): Sheets => ({ 'Catubbio Sucameli': { code: 'c', rev: 1, pieces: { auctions: { A: { at: READ, h: { region: 'EU', rs: 'Normal', side: 'A' }, a } } }, at: {} } })

test('an auction undercut at a new listing becomes an alert met, told to the game once; off, nothing is told', () => {
  const dir = mkdtempSync(join(tmpdir(), 'twinmap-undercut-'))
  const sent: Record<string, AlertNews | false>[] = []
  let told: Alert[] = [], t = 1000
  const alerts = startAlerts(join(dir, 'alerts.json'), (all) => (told = all), (parts) => sent.push(parts), () => t++)
  let sheets = sheetsWith([[418647041, 19933, 2, 2293, 36000], [418644763, 7910, 1, 6098, 36000]])
  const start = (): ReturnType<typeof startUndercut> => startUndercut(join(dir, 'undercut.json'), () => sheets, (item) => (item === 19933 ? 'Glowing Scorpid Blood' : '?'), (asked, listing) => alerts.set(asked, listing))
  let undercut = start()

  undercut.check(at('2026-12-04T01:17:00Z', { 19933: [[1147, 2]], 7910: [[6098, 1]] })) // both the lowest
  expect(told).toEqual([])
  undercut.check(at('2026-12-04T02:17:00Z', { 19933: [[1100, 3], [1147, 2]], 7910: [[6098, 1]] }))
  expect(told.map((a) => [a.name, a.key, a.price, a.met, a.at, a.auction])).toEqual([['Glowing Scorpid Blood', '19933', 1147, '2026-12-04T02:17:00Z', 1100, 418647041]])
  expect(sent).toEqual([{ alert1000: { who: 'Catubbio Sucameli', t: 1000, name: 'Glowing Scorpid Blood', at: 1100, when: 'below', price: 1147, h: expect.any(String), mine: true } }])

  // Still undercut an hour later, and after a start of the app: told once only.
  undercut.check(at('2026-12-04T03:17:00Z', { 19933: [[1000, 1]] }))
  undercut = start()
  undercut.check(at('2026-12-04T04:17:00Z', { 19933: [[900, 1]] }))
  expect(sent).toHaveLength(1)

  // Off: the star ruby undercut is not told; the choice is kept.
  expect(undercut.on(false)).toBe(false)
  undercut.check(at('2026-12-04T05:17:00Z', { 7910: [[5000, 1]] }))
  expect(start().on()).toBe(false)
  expect(sent).toHaveLength(1)

  // An auction no longer read is forgotten: put up again under the same number (never, in the game), it would be told again.
  sheets = sheetsWith([])
  undercut.on(true)
  undercut.check(at('2026-12-04T06:17:00Z', {}))
  sheets = sheetsWith([[418647041, 19933, 2, 2293, 36000]])
  undercut.check(at('2026-12-04T07:17:00Z', { 19933: [[1000, 1]] }))
  expect(sent).toHaveLength(2)
})
