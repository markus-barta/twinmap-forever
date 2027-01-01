import { expect, test } from 'vitest'
import { gatherChosen, gatherFrom, gatherSettled, gatherShown, layersFrom } from './layers'

test('ore and herbs follow the profession of each character until the player chooses', () => {
  let c = gatherFrom(null, layersFrom(null))
  expect(c).toEqual({})
  expect(gatherShown(c, 'Mage', 'ore', 0)).toBe(false) // not learned
  expect(gatherShown(c, 'Miner', 'ore', 120)).toBe(true)
  expect(gatherShown(c, 'Mage', 'ore', undefined)).toBe(true) // skills not read yet
  // The player turns ore on for the mage: it stays on, and only for the mage.
  c = gatherChosen(c, 'Mage', 'ore', 0, true)
  expect(gatherShown(c, 'Mage', 'ore', 0)).toBe(true)
  expect(gatherShown(c, 'Rogue', 'ore', 0)).toBe(false)
  // The mage learns Mining: the choice agrees with the profession and is forgotten.
  c = gatherSettled(c, 'Mage', { ore: 1, herbs: 0 })
  expect(c).toEqual({})
  expect(gatherShown(c, 'Mage', 'ore', 0)).toBe(false) // and were it unlearned, the profession rules again
  // A miner who hides ore keeps it hidden.
  c = gatherChosen(c, 'Miner', 'ore', 120, false)
  expect(gatherShown(c, 'Miner', 'ore', 120)).toBe(false)
  expect(gatherChosen(c, 'Miner', 'ore', 120, true)).toEqual({})
})

test('ore or herbs unticked before they were per character stay off for every character', () => {
  const before = { ...layersFrom(null), herbs: false }
  const c = gatherFrom(null, before)
  expect(c).toEqual({ '*': { herbs: false } })
  expect(gatherShown(c, 'Herbalist', 'herbs', 200)).toBe(false)
  expect(gatherShown(c, 'Herbalist', 'ore', 0)).toBe(false)
  const on = gatherChosen(c, 'Herbalist', 'herbs', 200, true)
  expect(gatherShown(on, 'Herbalist', 'herbs', 200)).toBe(true)
  expect(gatherShown(on, 'Other', 'herbs', 200)).toBe(false)
  expect(gatherFrom(JSON.stringify(on), before)).toEqual(on)
  expect(gatherFrom('nonsense', before)).toEqual({})
})

test('lockpicking is on for a rogue alone, until the player chooses', () => {
  const rogue = 1, other = 0
  expect([rogue, other, undefined].map((is) => gatherShown({}, 'Shade', 'lockpicking', is))).toEqual([true, false, false])
  // A rogue who hides it keeps it hidden, also while the class is not read yet.
  const off = gatherChosen({}, 'Shade', 'lockpicking', rogue, false)
  expect(gatherShown(off, 'Shade', 'lockpicking', rogue)).toBe(false)
  expect(gatherSettled(off, 'Shade', { lockpicking: undefined })).toBe(off)
  // Another class may turn it on, for itself alone.
  const on = gatherChosen({}, 'Mage', 'lockpicking', other, true)
  expect(gatherShown(on, 'Mage', 'lockpicking', other)).toBe(true)
  expect(gatherShown(on, 'Priest', 'lockpicking', other)).toBe(false)
})

test('choices that still differ are left as they are, the same object', () => {
  const c = gatherChosen({}, 'Mage', 'ore', 0, true)
  expect(gatherSettled(c, 'Mage', { ore: 0, herbs: 0 })).toBe(c)
  expect(gatherSettled(c, 'Mage', { ore: undefined, herbs: undefined })).toBe(c)
})

test('fishing follows the skill as ore and herbs do, for players whose choices were saved before it', () => {
  const saved = gatherFrom(JSON.stringify({ Miner: { herbs: false } }), layersFrom(null))
  expect(gatherShown(saved, 'Miner', 'fishing', 75)).toBe(true)
  expect(gatherShown(saved, 'Mage', 'fishing', 0)).toBe(false)
  const off = gatherChosen(saved, 'Miner', 'fishing', 75, false)
  expect(gatherShown(off, 'Miner', 'fishing', 75)).toBe(false)
  expect(gatherSettled(off, 'Miner', { fishing: 0 })).toEqual({ Miner: { herbs: false } })
})
