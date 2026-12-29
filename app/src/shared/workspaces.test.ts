import { describe, expect, it } from 'vitest'
import { layoutOf, sharesOf, workspacesOf } from './workspaces'

const layout = { grid: {}, panels: {} }

describe('workspacesOf', () => {
  it('takes what this version kept', () => {
    const kept = { version: 1, open: 2, spaces: [{ id: 'map', layout }, { id: 'character', layout }, { id: 'ah', layout }] }
    expect(workspacesOf(kept)).toEqual(kept)
  })
  it('opens the first when the one open is not there', () => {
    expect(workspacesOf({ version: 1, open: 5, spaces: [{ id: 'map', layout }] })?.open).toBe(0)
    expect(workspacesOf({ version: 1, open: 'ah', spaces: [{ id: 'map', layout }] })?.open).toBe(0)
  })
  it('leaves out what is not a layout of this version', () => {
    for (const kept of [
      null,
      'map',
      { version: 2, open: 0, spaces: [{ id: 'map', layout }] },
      { version: 1, open: 0, spaces: [] },
      { version: 1, open: 0, spaces: [{ id: 'map' }] },
      { version: 1, open: 0, spaces: [{ id: 'a b', layout }] },
      { version: 1, open: 0, spaces: [{ id: 'map', layout }, { id: 'map', layout }] },
      { version: 1, open: 0, spaces: Array.from({ length: 7 }, (_, i) => ({ id: `s${i}`, layout })) },
    ])
      expect(workspacesOf(kept)).toBeUndefined()
  })
  it('keeps the name the player gave, trimmed; an empty or wrong one is no name', () => {
    const kept = { version: 1, open: 0, spaces: [{ id: 'map', name: ' Dungeon ', layout }, { id: 's1', name: '', layout }, { id: 's2', name: 7, layout }, { id: 's3', name: 'x'.repeat(50), layout }] }
    expect(workspacesOf(kept)?.spaces.map((s) => s.name)).toEqual(['Dungeon', undefined, undefined, 'x'.repeat(32)])
  })
  it('keeps nothing more than the id and the layout', () => {
    expect(workspacesOf({ version: 1, open: 0, spaces: [{ id: 'map', layout, more: 1 }], also: 2 })).toEqual({ version: 1, open: 0, spaces: [{ id: 'map', layout }] })
  })
})

describe('a workspace an addon suggested (M37)', () => {
  const columns = [{ width: 65, cells: [{ panels: ['map'] }] }, { cells: [{ height: 25, panels: ['next'] }, { panels: ['ext:A:planner', 'guide'] }] }]
  it('keeps where it came from, with the columns it had; one that is not right goes, the workspace stays', () => {
    const kept = { version: 1, open: 0, spaces: [{ id: 's1', name: 'Questing', from: { id: 'A:workspace:w', columns }, layout }] }
    expect(workspacesOf(kept)).toEqual(kept)
    for (const from of [3, {}, { id: 'A:w', columns }, { id: 'A:workspace:w' }, { id: 'A:workspace:w', columns: [{ cells: [{ panels: ['nothing'] }] }] }]) expect(workspacesOf({ ...kept, spaces: [{ id: 's1', from, layout }] })?.spaces).toEqual([{ id: 's1', layout }])
  })
  it('shares the room: what is said, then the rest among the others, never nothing', () => {
    expect(sharesOf([65, undefined])).toEqual([0.65, 0.35])
    expect(sharesOf([undefined, undefined])).toEqual([0.5, 0.5])
    expect(sharesOf([30, 30])).toEqual([0.5, 0.5])
    const over = sharesOf([100, undefined])
    expect(over[1]).toBeGreaterThan(0.05)
    expect(over[0]! + over[1]!).toBeCloseTo(1)
  })
  it('lays the columns out for dockview', () => {
    const { grid, panels } = layoutOf(columns, 1000, 800, (id) => id.toUpperCase()) as { grid: { root: unknown }; panels: Record<string, unknown> }
    expect(grid.root).toEqual({ type: 'branch', size: 800, data: [
      { type: 'leaf', size: 650, data: { views: ['map'], activeView: 'map', id: '1' } },
      { type: 'branch', size: 350, data: [{ type: 'leaf', size: 200, data: { views: ['next'], activeView: 'next', id: '2' } }, { type: 'leaf', size: 600, data: { views: ['ext:A:planner', 'guide'], activeView: 'ext:A:planner', id: '3' } }] },
    ] })
    expect(Object.keys(panels)).toEqual(['map', 'next', 'ext:A:planner', 'guide'])
  })
})
