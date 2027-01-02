import { expect, test } from 'vitest'
import { byDay, daysAgo, elapsed, runsFrom } from './runs'

const at = (day: number, hour: number, minute = 0): number => new Date(2026, 11, day, hour, minute).getTime()
const told = (day: number, hour: number, more = {}): object => ({ m: 34, n: 'The Stockade', at: at(day, hour) / 1000, left: at(day, hour, 27) / 1000, d: 1, c: 3217, b: [['Hamhock', at(day, hour, 9) / 1000]], ...more })

test('the pieces of the sheet as the addon writes them, the newest run first', () => {
  const log = runsFrom({ run: told(29, 21, { left: undefined, b: [] }), runs: [told(20, 18), told(28, 23)] })!
  expect(log.now).toEqual({ map: 34, name: 'The Stockade', at: at(29, 21), left: null, deaths: 1, looted: 3217, bosses: [] })
  expect(log.over.map((r) => r.at)).toEqual([at(28, 23), at(20, 18)])
  expect(log.over[0]).toMatchObject({ left: at(28, 23, 27), bosses: [{ name: 'Hamhock', at: at(28, 23, 9) }] })
})

test('no run is an empty table, an addon of before has no log, and what is not a run is left out', () => {
  expect(runsFrom({ run: [], runs: [] })).toEqual({ now: null, over: [] })
  expect(runsFrom({ money: 3 })).toBeNull()
  expect(runsFrom(undefined)).toBeNull()
  expect(runsFrom({ run: 'x', runs: [null, 3, { m: 34 }, { at: 5 }, told(20, 18, { n: 7, d: -1, c: 'x', b: [3, ['A'], [1, 2]] })] })).toEqual({
    now: null,
    over: [{ map: 34, name: '#34', at: at(20, 18), left: at(20, 18, 27), deaths: 0, looted: 0, bosses: [{ name: 'A', at: 0 }] }],
  })
})

test('the days are those of the PC, from midnight to midnight', () => {
  expect([daysAgo(at(29, 0, 1), at(29, 23)), daysAgo(at(28, 23, 59), at(29, 0, 1)), daysAgo(at(20, 12), at(29, 1))]).toEqual([0, 1, 9])
  const runs = runsFrom({ run: [], runs: [told(29, 1), told(28, 23), told(28, 1)] })!.over
  expect(byDay(runs, at(29, 12)).map((d) => [d.ago, d.runs.length])).toEqual([[0, 1], [1, 2]])
})

test('the time of the run under way', () => {
  expect([elapsed(-5), elapsed(247_900), elapsed(3_847_000)]).toEqual(['0:00', '4:07', '1:04:07'])
})
