// The ships the character rides (shared/timetable.ts): each that leaves its dock with the character aboard says how far
// off the clock of the server its time was. Kept beside the settings, and told to the window with the link.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { unitsOfPlace } from '../shared/geo'
import type { Position } from '../shared/game'
import type { GameMap } from '../shared/maps'
import type { Travel } from '../shared/services'
import { ridesFrom, rideWatch, type Rides } from '../shared/timetable'
import { writeAtomic } from './atomic'
import { MAPS_FILE, TRAVEL_FILE } from './tiles'

/** note: a line of the log. */
export function startShips(file: string, note: (line: string) => void): { rides: () => Rides; look: (pos: Position | undefined, at: number, folder: string) => void } {
  let rides: Rides = {}
  try {
    rides = ridesFrom(JSON.parse(readFileSync(file, 'utf8')))
  } catch {
    // no ride yet
  }
  let read: { folder: string; maps: Map<number, GameMap>; vessels: NonNullable<Travel['vessels']>; watch: ReturnType<typeof rideWatch> } | null = null
  let seen: Position | undefined
  return {
    rides: () => rides,
    /** Where the character is, at a second of the server, on the map made in folder. */
    look(pos, at, folder) {
      if (!pos || pos === seen) return
      seen = pos
      if (pos.taxi || pos.inst || pos.map === undefined || pos.x === undefined || pos.y === undefined) return
      if (read?.folder !== folder) {
        try {
          const json = (name: string): unknown => JSON.parse(readFileSync(join(folder, name), 'utf8'))
          const vessels = (json(TRAVEL_FILE) as Travel).vessels ?? []
          read = { folder, maps: new Map((json(MAPS_FILE) as GameMap[]).map((m) => [m.id, m])), vessels, watch: rideWatch(vessels) }
        } catch {
          return // the map is being made: at the next place
        }
      }
      const map = read.maps.get(pos.map)
      if (!map?.rect || map.continent === null) return
      const ride = read.watch(map.continent, unitsOfPlace(map.rect, pos.x, pos.y), at)
      if (!ride) return
      rides = { ...rides, [ride.path]: { off: ride.off, at: ride.at } }
      note(`${read.vessels.find((v) => v.path === ride.path)?.stops[ride.stop]?.name ?? ''} (${ride.path}): left ${Math.abs(ride.off)} s ${ride.off < 0 ? 'before' : 'after'} the clock's time`)
      try {
        writeAtomic(file, JSON.stringify(rides))
      } catch {
        // kept for this run only
      }
    },
  }
}
