// What the app's own search, ways on foot, prices and alerts (main/questie.ts, main/walk.ts, main/prices.ts, main/alerts.ts)
// take from Node, for the live demo (demo-worker.ts, demo-auction.ts): the build of the demo points node:fs, node:path, node:zlib and the rest here
// (demo.vite.config.ts). The worker gives those files their text itself, so nothing here reads a disk: a call that would
// is a call the demo never makes, or one whose failure means nothing is kept there (main/prices.ts), and it says so.
// Writing does nothing: what the app keeps on its disk the demo keeps in memory only.
import { unzlibSync } from 'fflate'

const never = (name: string) => (): never => {
  throw new Error(`${name}: not in the demo`)
}

/** Bytes as Node's Buffer reads them back, as far as the app's readers do: numbers big-endian, or text. */
class Bytes extends Uint8Array {
  private view(): DataView {
    return new DataView(this.buffer, this.byteOffset, this.byteLength)
  }
  readUInt16BE(at: number): number {
    return this.view().getUint16(at)
  }
  readFloatBE(at: number): number {
    return this.view().getFloat32(at)
  }
  readDoubleBE(at: number): number {
    return this.view().getFloat64(at)
  }
  override toString(encoding = 'utf8', start = 0, end = this.length): string {
    const part = this.subarray(start, end)
    if (encoding !== 'latin1') return new TextDecoder().decode(part)
    let text = ''
    for (let i = 0; i < part.length; i += 8192) text += String.fromCharCode(...part.subarray(i, i + 8192))
    return text
  }
}

/** Node's Buffer, as far as the app's readers use it: bytes from base64 or text, put together. */
export const Buffer = {
  from(value: string | ArrayLike<number>, encoding?: string): Bytes {
    if (typeof value !== 'string') return new Bytes(value)
    if (encoding === 'base64') {
      const raw = atob(value)
      const out = new Bytes(raw.length)
      for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
      return out
    }
    if (encoding === 'latin1') return new Bytes(Array.from(value, (c) => c.charCodeAt(0) & 255))
    return new Bytes(new TextEncoder().encode(value))
  },
  alloc: (size: number): Bytes => new Bytes(size),
  concat(parts: Uint8Array[]): Bytes {
    const out = new Bytes(parts.reduce((n, p) => n + p.length, 0))
    let at = 0
    for (const p of parts) (out.set(p, at), (at += p.length))
    return out
  },
}

/** node:zlib, the one call: a zlib stream inflated, as the grids of Shortest Path Forever keep their clusters. */
export const inflateSync = (bytes: Uint8Array): Bytes => new Bytes(unzlibSync(bytes))

/** node:path, the one call it needs. */
export const join = (...parts: string[]): string => parts.join('/')
export const dirname = (p: string): string => p.slice(0, Math.max(0, p.lastIndexOf('/')))

// node:fs, node:os, node:child_process, node:worker_threads: nothing on a disk or in a process here.
export const readFileSync = never('readFileSync')
export const readSync = never('readSync')
export const openSync = never('openSync')
export const closeSync = (): void => {}
export const readdirSync = (): string[] => []
export const existsSync = (): boolean => false
export const statSync = never('statSync')
export const appendFileSync = (): void => {}
export const writeFileSync = (): void => {}
export const mkdirSync = (): void => {}
export const rmSync = (): void => {}
export const renameSync = (): void => {}
export const randomBytes = (size: number): Bytes => new Bytes(size)
export const homedir = (): string => ''
export const execFileSync = never('execFileSync')
export const parentPort = null
export const workerData = {}
