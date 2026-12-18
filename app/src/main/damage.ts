// What the 3D view is made of when some files of the game are damaged on this PC (buildings.ts, props.ts): everything but
// what those files are for, told in a list beside what was made, so that the next start tries again. A game not fully
// downloaded, or with a bad piece of disk, has a handful of such files; the game mends them when it meets them.
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import type { Texture } from './buildings'
import { writeAtomic } from './atomic'

const DAMAGED_FILE = 'damaged.json'

/** Whether what a folder holds was made without some damaged files. */
export const madeDamaged = (dir: string): boolean => existsSync(join(dir, DAMAGED_FILE))

/**
 * Takes out of a folder what the last run made from damaged files, and watches this one. damaged: the files read and
 * found damaged, as they are found. read and texture: the same, to make one thing with; spoilt(name), before it is kept:
 * whether one of its files was damaged, which puts it in the list. done(): at the end, the list goes when all was read.
 */
export function watchDamage(dir: string, damaged: Set<number>, read: (id: number) => Buffer | null, texture: (id: number) => Texture | null): { read: typeof read; texture: typeof texture; spoilt: (name: string) => void; done: () => void } {
  const file = join(dir, DAMAGED_FILE), names = new Set<string>()
  if (existsSync(file)) {
    try {
      for (const name of JSON.parse(readFileSync(file, 'utf8')) as string[]) for (const end of ['.bin', '.bin.json', '.none']) rmSync(join(dir, name + end), { force: true })
    } catch {
      // not to be read: what it named stays as it was made
    }
  }
  let hurt = false
  const told = <T>(id: number, got: T | null): T | null => {
    if (!got && damaged.has(id)) hurt = true
    return got
  }
  return {
    read: (id) => told(id, read(id)),
    texture: (id) => told(id, texture(id)),
    spoilt: (name) => {
      if (hurt) writeAtomic(file, JSON.stringify([...names.add(name)]))
      hurt = false
    },
    done: () => (damaged.size ? writeAtomic(file, JSON.stringify([...names])) : rmSync(file, { force: true })),
  }
}
