// Makes the pictures of a dungeon the minimap is compared with (minimap.ts, mosaicsOf) on a thread of its own: up to a
// second or so of work for a big raid, which would stop the reading of the strip. One dungeon a thread, answered once,
// its pixels moved rather than copied.
import { parentPort, workerData } from 'node:worker_threads'
import { levelsOf } from '../shared/minimap'
import { mosaicsOf } from './minimap'

const { folder, id } = workerData as { folder: string; id: number }
let floors: ReturnType<typeof levelsOf>[] = []
try {
  floors = mosaicsOf(folder, id).map(levelsOf)
} catch {
  // A dungeon whose pictures cannot be made is followed by none: the window says it has no rooms.
}
const moved = new Set<ArrayBuffer>()
for (const f of [...floors, ...floors.flatMap((one) => one.mosaic.alone?.map((a) => a.levels) ?? [])]) for (const pixels of [f.mosaic.grey, f.mosaic.owner, ...(f.mosaic.alone?.map((a) => a.own) ?? []), ...f.at.map((a) => a.grey)]) if (pixels) moved.add(pixels.buffer as ArrayBuffer)
parentPort?.postMessage(floors, [...moved])
