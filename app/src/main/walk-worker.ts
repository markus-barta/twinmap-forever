// Finds the ways on foot on a thread of its own: reading a continent's grid takes a moment, and a
// long search more than the reading of the strip can wait. The grid is the one in the player's
// own Shortest Path Forever, so it is always that of the version installed; where the addon is
// not there, or its files are of a format this app does not read, the copy shipped with the app.
import { appendFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parentPort, workerData } from 'node:worker_threads'
import { unitsOfWorld, worldOfUnits } from '../shared/geo'
import { navFrom } from '../shared/nav-data'
import { plan, type PlanLeg, type PlanWork, type Where } from '../shared/plan'
import type { Travel } from '../shared/services'
import type { Far, FarAsk, Floors, TrackAsk, WalkAsk, WalkPath } from '../shared/walk'
import { OFFROAD, PREFER_ROADS, readAddonNav, shortestPathFolder, walker, type Tracker, type Walker } from './walk'

const { gameFolder, shipped, roads } = workerData as { gameFolder: string | null; shipped: string; roads: boolean }
const finders = new Map<number, Walker | null>()
// One character, followed on each continent: the floor it stands on is known from where it stood before.
const trackers = new Map<number, Tracker>()

function finder(continent: number): Walker | null {
  if (!finders.has(continent)) {
    let nav = gameFolder ? readAddonNav(shortestPathFolder(gameFolder), continent) : null
    try {
      nav ??= navFrom(readFileSync(join(shipped, `nav${continent}.json`), 'utf8'))
    } catch {
      // no file: no ways on foot, and the rest of the app goes on
    }
    finders.set(continent, nav && walker(nav, roads ? PREFER_ROADS : OFFROAD))
  }
  return finders.get(continent) ?? null
}

const yardsOf = worldOfUnits

// The flights and ships of the build the map is made of (travel.json, read once), and the walks on the grids.
const travels = new Map<string, Travel | null>()
function planned({ ask, travel: file }: PlanWork): PlanLeg[] | null {
  if (!travels.has(file)) {
    try {
      travels.set(file, JSON.parse(readFileSync(file, 'utf8')) as Travel)
    } catch {
      travels.set(file, null) // the map is not made yet: asked again, it is read again
      return null
    }
  }
  const travel = travels.get(file)
  return travel ? plan(ask, travel, (a, b, reach) => {
    const walk = finder(a[0])?.([a[1], a[2]], [b[1], b[2]], a[3], b[3], reach, ask.side)
    return walk ? { yards: walk.yards, points: walk.points.map(([x, y], i): Where => [a[0], x, y, walk.heights[i]!]) } : null
  }) : null
}

// An asking with a reach is for the yards to many ends; one with a single point, for the floor
// the character stands on; one with the file of the flights, for a journey; any other for the way to one.
parentPort?.on('message', ({ id, ask }: { id: number; ask: WalkAsk | FarAsk | TrackAsk | PlanWork }) => {
  if ('travel' in ask) {
    let legs: PlanLeg[] | null = null
    try {
      legs = planned(ask)
    } catch {
      // no journey, rather than a thread that dies
    }
    return void parentPort?.postMessage({ id, path: legs })
  }
  if ('at' in ask) {
    let floors: Floors = null
    try {
      const find = finder(ask.continent)
      if (find && !trackers.has(ask.continent)) trackers.set(ask.continent, find.track())
      const told = trackers.get(ask.continent)?.(yardsOf(ask.at), ask.indoors)
      floors = told ? { over: told.over, under: told.under, z: told.z } : null
      // For trials in the game: TWINMAP_TRACK_LOG names a file that gets a line for each point followed.
      if (process.env.TWINMAP_TRACK_LOG) appendFileSync(process.env.TWINMAP_TRACK_LOG, JSON.stringify({ t: Date.now(), ...ask, told: told ?? null }) + '\n')
    } catch {
      // as for the ways: nothing to say, rather than a thread that dies
    }
    return void parentPort?.postMessage({ id, path: floors })
  }
  const many = 'reach' in ask
  let path: WalkPath | Far = many ? ask.to.map(() => null) : null
  try {
    const find = finder(ask.continent)
    if (find && many) path = find.far(yardsOf(ask.from), ask.to.map(yardsOf), ask.reach)
    else if (find && !many) {
      const walk = find(yardsOf(ask.from), yardsOf(ask.to), ask.fromZ, ask.toZ, undefined, ask.side)
      if (walk) path = { points: walk.points.map(([x, y], i) => ({ ...unitsOfWorld(x, y), z: Math.round(walk.heights[i]!) })), yards: walk.yards }
    }
  } catch {
    // a grid that does not read as it should: no way, rather than a thread that dies
  }
  parentPort?.postMessage({ id, path })
})
