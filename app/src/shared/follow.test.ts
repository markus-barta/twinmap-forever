import { expect, test } from 'vitest'
import { returnFrom } from './follow'

test('the map goes back after 10 seconds until the player chooses otherwise, and never only when told so', () => {
  expect(returnFrom(null)).toBe(10)
  expect(returnFrom('')).toBe(10)
  expect(returnFrom('7')).toBe(10)
  expect(returnFrom('60')).toBe(60)
  expect(returnFrom('0')).toBe(0)
})
