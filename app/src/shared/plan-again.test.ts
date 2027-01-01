import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { dropShownOnFailure, landedFromTaxi } from './single-route'

test('no plan, or a rejected plan, for a new goal takes away the journey to the previous goal', () => {
  expect(dropShownOnFailure('goal A', 'goal B', false)).toBe(true)
  expect(dropShownOnFailure('goal B', 'goal B', true), 'the character has left it').toBe(true)
  expect(dropShownOnFailure('goal B', 'goal B', false), 'still on it').toBe(false)
  expect(dropShownOnFailure('goal A', 'goal B', true)).toBe(true)
  expect(dropShownOnFailure(null, 'goal B', false), 'nothing shown: the game is told there is no journey').toBe(true)
})

test('landing from a flight asks for a new plan, and nothing else does', () => {
  expect(landedFromTaxi(true, false)).toBe(true)
  expect(landedFromTaxi(true, true)).toBe(false)
  expect(landedFromTaxi(false, true)).toBe(false)
  expect(landedFromTaxi(false, false)).toBe(false)
})

// The planning effect itself is in Map.svelte, which the tests do not run: these read that it uses the rules above.
const map = readFileSync(new URL('../renderer/src/Map.svelte', import.meta.url), 'utf8')
const planEffect = map.slice(map.indexOf('const PLAN_EVERY'), map.indexOf('const guide = $derived(journey ?? planned)'))

test('with no goal, the wait before asking again is cleared with the journey shown', () => {
  expect(planEffect).toMatch(/if \(!goal\) \(shownPlan = null\), \(planned = null\), \(plannedKey = ''\)/)
})

test('a rejected plan goes through the rule for taking the journey shown away', () => {
  const rejected = planEffect.slice(planEffect.indexOf('}, () => {'))
  expect(rejected).toContain('dropShownOnFailure(')
  expect(rejected).toContain('key !== goalKey(untrack(() => planGoal))')
})

test('no plan found goes through the same rule', () => {
  expect(planEffect).toContain('if (!legs) return void (dropShownOnFailure(')
})

test('landing from a flight lets the planning effect look again', () => {
  expect(planEffect).toMatch(/if \(landedFromTaxi\(wasTaxi, taxi\)\) \(plannedAt = 0\), planTick\+\+/)
})
