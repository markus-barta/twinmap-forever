import { expect, test } from 'vitest'
import type { PlanLeg, Where } from '../shared/plan'
import { letters, planLegsFrom, pointsOf, tripChanged, tripOf, unletters } from './trip'

test('numbers written in letters come back, signs and long ones too, in letters JSON leaves as they are', () => {
  const numbers = [0, 1, -1, 15, -16, 16, 511, -512, 12743, -14444, 1e6]
  expect(unletters(letters(numbers))).toEqual(numbers)
  expect(letters(numbers)).toMatch(/^[A-Za-z0-9_-]+$/)
  expect(letters([0, 1, -1, 15, -16])).toBe('ACBef')
})

const walk = (from: Where, ...rest: Where[]): PlanLeg => ({ mode: 'walk', seconds: 10, from, to: rest.at(-1)!, name: '', way: [from, ...rest] })
// Goldshire to a flight master, the flight, a ship from Menethil to Theramore across the sea.
const journey: PlanLeg[] = [
  walk([0, -9459.2, 43.6], [0, -9400.4, 40.1], [0, -9399.9, 0.2], [0, -9300, 0.4]),
  { mode: 'flight', seconds: 300, from: [0, -9300, 0.4], to: [0, -3792, -783], name: 'Menethil', way: [[0, -9300, 0.4], [0, -8000, -100], [0, -6000, -500], [0, -3792, -783]] },
  { mode: 'boat', seconds: 200, from: [0, -3792, -783], to: [1, -3825, -4516], name: 'Theramore', way: [[0, -3792, -783], [0, -3500, -1500], [1, -3700, -4000], [1, -3825, -4516]] },
  { mode: 'lift', seconds: 30, from: [1, -3825, -4516], to: [1, -3830, -4520, 60], name: '', way: [] },
  walk([1, -3830, -4520, 60], [1, -3900, -4600]),
]
const tram: PlanLeg = { mode: 'tram', seconds: 60, from: [0, -8346, 514], to: [369, 10, 10], name: '', way: [] }

test('a journey goes as its legs, a ship as one leg for each continent, a lift as its two ends, the tram as its end on the continent', () => {
  const trip = tripOf(journey, 1764400000)
  expect(trip).not.toBeNull()
  expect(trip!.legs.map((l) => `${l.m} ${l.c}`)).toEqual(['walk 0', 'flight 0', 'boat 0', 'boat 1', 'lift 1', 'walk 1'])
  // Whole yards, the walk thinned to its turns.
  expect(pointsOf(trip!.legs[0]!)).toEqual([[-9459, 44], [-9400, 40], [-9400, 0], [-9300, 0]])
  expect(pointsOf(trip!.legs[3]!)).toEqual([[-3700, -4000], [-3825, -4516]])
  expect(pointsOf(trip!.legs[4]!)).toEqual([[-3825, -4516], [-3830, -4520]])
  expect(trip!.goal).toEqual([1, -3900, -4600])
  expect(tripOf([walk([0, -8300, 500], [0, -8346, 514]), tram, walk([0, -4840, -1330], [0, -4821, -1155])], 1)!.legs.map((l) => pointsOf(l).length)).toEqual([2, 1, 2])
  expect(tripOf([tram], 1)).toBeNull() // a goal off the continents: nothing to draw it on
})

test('a trip goes again only when the journey changes, not while the character walks on it', () => {
  const sent = tripOf(journey, 1)!
  expect(tripChanged(undefined, sent, [0, -9459, 43])).toBe(true)
  expect(tripChanged(false, sent, [0, -9459, 43])).toBe(true)
  // Some yards on, the plan from there: the same journey.
  const on = [walk([0, -9420, 41], [0, -9400.4, 40.1], [0, -9399.9, 0.2], [0, -9300, 0.4]), ...journey.slice(1)]
  expect(tripChanged(sent, tripOf(on, 6)!, [0, -9420, 41])).toBe(false)
  // Off the line by more than 40 yards.
  const off = [walk([0, -9420, 120], [0, -9300, 0.4]), ...journey.slice(1)]
  expect(tripChanged(sent, tripOf(off, 11)!, [0, -9420, 120])).toBe(true)
  // Another goal, another flight master, other legs.
  const goal = journey.map((l, i) => (i === 4 ? walk([1, -3830, -4520, 60], [1, -3000, -4000]) : l))
  expect(tripChanged(sent, tripOf(goal, 11)!, [0, -9459, 43])).toBe(true)
  const master = [walk([0, -9459.2, 43.6], [0, -9200, 100]), { ...journey[1]!, from: [0, -9200, 100] as Where, way: [[0, -9200, 100], ...journey[1]!.way.slice(1)] as Where[] }, ...journey.slice(2)]
  expect(tripChanged(sent, tripOf(master, 11)!, [0, -9459, 43])).toBe(true)
  expect(tripChanged(sent, tripOf(journey.slice(1), 11)!, [0, -9300, 0])).toBe(true)
})

test('the legs the window sends are checked', () => {
  expect(planLegsFrom(journey)).toBe(journey)
  expect(planLegsFrom([])).toBeNull()
  expect(planLegsFrom('legs')).toBeNull()
  expect(planLegsFrom([{ mode: 'walk', from: [0, 1, 2], to: [0, 1], way: [] }])).toBeNull()
  expect(planLegsFrom([{ mode: 'walk', from: [0, 1, 2], to: [0, 1, 2], way: [[0, 'x', 1]] }])).toBeNull()
})
