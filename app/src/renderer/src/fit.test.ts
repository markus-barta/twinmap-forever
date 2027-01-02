import { expect, test } from 'vitest'
import { firstWhole, scaleAt, STEPS } from './fit'

test('the scale goes from the full size to 70%, 2% at a time', () => {
  expect(scaleAt(0)).toBe(1)
  expect(scaleAt(1)).toBe(0.98)
  expect(scaleAt(STEPS)).toBe(0.7)
})

test('the largest scale at which it is whole, wherever that is, and none past the last', () => {
  for (let at = 0; at <= STEPS + 1; at++) {
    const tried: number[] = []
    expect(firstWhole((step) => (tried.push(step), step >= at))).toBe(at)
    expect(tried.length).toBeLessThanOrEqual(6)
    expect(Math.max(...tried)).toBeLessThanOrEqual(STEPS)
  }
})
