// The portraits of the bosses Blizzard's journal has none of (M10-F22): each drawn once from the boss's own model in the
// player's game, as npcs.ts puts it together, and kept as a PNG of the size of the journal's own. No graphics card: the
// triangles are painted here, so that a phone on the home network has them too. The view is that of the camera the model has
// for its portrait, where it has one.
//   <folder>/faces/<format>-<look>.png     a portrait; .none where there is nothing to draw
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { decodeBlpCutout, type Cutout } from '../shared/blp'
import { BOSS_FACES } from '../shared/boss-faces'
import { makeTexture } from './buildings'
import type { ClientFiles } from './client-files'
import { assembled, reader, somebodyOf, type Looks } from './npcs'
import { encodePng } from './png'
import { chunks, type M, type MadePiece } from './props'
import { keep } from './tiles'

/** Another number when they are drawn otherwise. */
const FORMAT = 1
const WIDER = 1.5, LOWER = 0.3 // than the camera of the model
const MIDDLE = 0.6, TOP = 0.8 // of half the height of the view: how far to the sides of its middle the head is looked for, and where its top comes
const FADE = 10 // pixels
const WIDTH = 128, HEIGHT = 64, FINER = 4 // of the journal's portraits; each pixel is the mean of FINER x FINER

type V = [number, number, number]
const less = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: V): V => { const long = Math.hypot(...a) || 1; return [a[0] / long, a[1] / long, a[2] / long] }

/** Where a portrait is looked at from, and what at, in the axes of the model's file (x forward, y left, z up); half: how much of it shows over and under the middle, a yard from the eye. */
interface View { eye: V; at: V; half: number }

/** The camera a model has for its portrait (the kind 0), or null. */
export function cameraOf(f: Buffer): View | null {
  const md = [...chunks(f)].find((c) => c.tag === 'MD21')?.data
  if (!md || md.length < 280) return null
  for (let i = 0, count = md.readUInt32LE(272), o = md.readUInt32LE(276); i < count && o + 116 <= md.length; i++, o += 116) {
    if (md.readUInt32LE(o) !== 0) continue
    const three = (at: number): V => [md.readFloatLE(at), md.readFloatLE(at + 4), md.readFloatLE(at + 8)], eye = three(o + 32), at = three(o + 64)
    // how wide it sees: the first value of its track, corner to corner
    const list = md.readUInt32LE(o + 112), wide = md.readUInt32LE(o + 108) && list + 8 <= md.length ? md.readFloatLE(md.readUInt32LE(list + 4)) : 0.8
    return Math.hypot(...less(eye, at)) > 0.01 ? { eye, at, half: Math.tan(wide * 0.3) } : null
  }
  return null
}

/** The points of somebody at a frame of its rest, in the axes of its file: a place and the way it faces for each, piece by piece. */
function placed(pieces: MadePiece[], bones: M[] | undefined): { at: Float32Array; facing: Float32Array }[] {
  return pieces.map(({ data, skin }) => {
    const n = data.length / 8, at = new Float32Array(n * 3), facing = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      // piecesOf turned them into the axes of the 3D view
      const d = i * 8, p: V = [-data[d + 2]!, -data[d]!, data[d + 1]!], q: V = [-data[d + 5]!, -data[d + 3]!, data[d + 4]!]
      if (!bones || !skin) {
        at.set(p, i * 3), facing.set(q, i * 3)
        continue
      }
      for (let w = 0; w < 4; w++) {
        const weight = skin[d + 4 + w]! / 255, m = bones[skin[d + w]!]
        if (weight && m) for (let k = 0; k < 3; k++) {
          at[i * 3 + k]! += weight * (m[k]! * p[0] + m[3 + k]! * p[1] + m[6 + k]! * p[2] + m[9 + k]!)
          facing[i * 3 + k]! += weight * (m[k]! * q[0] + m[3 + k]! * q[1] + m[6 + k]! * q[2])
        }
      }
    }
    return { at, facing }
  })
}

/** Paints somebody as seen; null when nothing of it is in view. */
export function painted(pieces: MadePiece[], bones: M[] | undefined, view: View, picture: (id: number) => Cutout | null): Cutout | null {
  const W = WIDTH * FINER, H = HEIGHT * FINER, out = new Float32Array(W * H * 4), far = new Float32Array(W * H).fill(Infinity)
  const ahead = unit(less(view.at, view.eye)), right = unit(cross(ahead, [0, 0, 1])), up = cross(right, ahead), scale = H / 2 / view.half
  const light = unit([-ahead[0] * 0.8 - right[0] * 0.5 + up[0] * 0.7, -ahead[1] * 0.8 - right[1] * 0.5 + up[1] * 0.7, -ahead[2] * 0.8 - right[2] * 0.5 + up[2] * 0.7])
  const where = placed(pieces, bones)
  let drawn = 0
  // What is solid first, then what is see-through over it.
  for (const see of [false, true]) pieces.forEach(({ piece, data, idx }, n) => {
    if (piece.blend >= 2 !== see) return
    const tex = picture(piece.texture)
    if (!tex) return
    const { at, facing } = where[n]!, glows = (piece.flags & 1) !== 0, adds = piece.blend === 3 || piece.blend === 4 || piece.blend === 7
    const eye = (i: number): V => { const v = less([at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!], view.eye); return [dot(v, right), dot(v, up), dot(v, ahead)] }
    for (let t = 0; t + 2 < idx.length; t += 3) {
      const corner = [idx[t]!, idx[t + 1]!, idx[t + 2]!], p = corner.map(eye)
      if (p.some((v) => v[2] < 0.05)) continue
      const x = p.map((v) => W / 2 + (v[0] / v[2]) * scale), y = p.map((v) => H / 2 - (v[1] / v[2]) * scale)
      const area = (x[1]! - x[0]!) * (y[2]! - y[0]!) - (x[2]! - x[0]!) * (y[1]! - y[0]!)
      if (Math.abs(area) < 1e-6) continue
      const lit = corner.map((i) => (glows ? 1 : 0.5 + 0.75 * Math.max(0, dot(unit([facing[i * 3]!, facing[i * 3 + 1]!, facing[i * 3 + 2]!]), light))))
      for (let py = Math.max(0, Math.ceil(Math.min(...y) - 0.5)); py <= Math.min(H - 1, Math.max(...y) - 0.5); py++)
        for (let px = Math.max(0, Math.ceil(Math.min(...x) - 0.5)); px <= Math.min(W - 1, Math.max(...x) - 0.5); px++) {
          const cx = px + 0.5, cy = py + 0.5
          const b = ((cx - x[0]!) * (y[2]! - y[0]!) - (x[2]! - x[0]!) * (cy - y[0]!)) / area, c = ((x[1]! - x[0]!) * (cy - y[0]!) - (cx - x[0]!) * (y[1]! - y[0]!)) / area, a = 1 - b - c
          if (a < 0 || b < 0 || c < 0) continue
          const k = [a / p[0]![2], b / p[1]![2], c / p[2]![2]], depth = 1 / (k[0]! + k[1]! + k[2]!), i = py * W + px
          if (depth >= far[i]!) continue
          const mix = (v: (corner: number) => number): number => (v(0) * k[0]! + v(1) * k[1]! + v(2) * k[2]!) * depth
          const u = mix((j) => data[corner[j]! * 8 + 6]!), v = mix((j) => data[corner[j]! * 8 + 7]!), s = mix((j) => lit[j]!)
          const q = (Math.floor((v - Math.floor(v)) * tex.height) * tex.width + Math.floor((u - Math.floor(u)) * tex.width)) * 4
          const alpha = (piece.blend === 0 ? 1 : tex.rgba[q + 3]! / 255) * piece.opacity
          if (piece.blend === 1 && alpha < 0.5) continue
          const o = i * 4, had = out[o + 3]!
          for (let j = 0; j < 3; j++) {
            const colour = Math.min(255, tex.rgba[q + j]! * s)
            out[o + j] = see ? (adds ? Math.min(255, out[o + j]! + colour * alpha) : colour * alpha + out[o + j]! * (1 - alpha)) : colour
          }
          out[o + 3] = see ? (adds ? Math.max(had, (alpha * Math.max(tex.rgba[q]!, tex.rgba[q + 1]!, tex.rgba[q + 2]!)) / 255) : alpha + had * (1 - alpha)) : 1
          if (!see) far[i] = depth
          drawn++
        }
    }
  })
  if (!drawn) return null
  // Each pixel the mean of its finer ones, what is see-through counting for as much as it shows.
  const rgba = new Uint8Array(WIDTH * HEIGHT * 4)
  for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
    const sum = [0, 0, 0, 0]
    for (let j = 0; j < FINER; j++) for (let i = 0; i < FINER; i++) {
      const o = ((y * FINER + j) * W + x * FINER + i) * 4, whole = Math.min(1, out[o + 3]!)
      for (let c = 0; c < 3; c++) sum[c]! += out[o + c]! * whole
      sum[3]! += whole
    }
    const seen = sum[3]! || 1, fade = Math.min(1, (x + 1) / FADE, (WIDTH - x) / FADE, (HEIGHT - y) / (FADE / 2)) // what goes on past the sides and the foot is not cut sharp
    rgba.set([...[0, 1, 2].map((c) => Math.min(255, Math.round(sum[c]! / seen))), Math.round((sum[3]! / (FINER * FINER)) * 255 * fade)], (y * WIDTH + x) * 4)
  }
  return { width: WIDTH, height: HEIGHT, rgba }
}

/** The portrait of a look (a row of CreatureDisplayInfo); null for one the game does not have, or with nothing to draw. */
export function makeFace(look: number, t: Looks, read: (id: number) => Buffer | null): Cutout | null {
  const who = somebodyOf(look, t), file = who && read(who.file)
  if (!who || !file) return null
  const made = assembled(who, [0, 0], t, read, (id) => { const f = read(id); return f ? makeTexture(f)?.texture ?? null : null }, undefined, [0])
  if (!made) return null
  const bones = made.moves[0]?.frames[0], size = who.size, camera = cameraOf(file)
  // The game's own portrait is a round one of the head: seen wider, and a little lower, it has the shoulders the journal's have.
  const lower = camera ? camera.half * LOWER * Math.hypot(...less(camera.eye, camera.at)) : 0
  const view = camera && { eye: camera.eye.map((v, k) => (v - (k === 2 ? lower : 0)) * size) as V, at: camera.at.map((v, k) => (v - (k === 2 ? lower : 0)) * size) as V, half: camera.half * WIDER }
  const pictures = new Map<number, Cutout | null>()
  const picture = (id: number): Cutout | null => {
    if (!pictures.has(id)) { const f = read(id); pictures.set(id, f && decodeBlpCutout(f)) }
    return pictures.get(id)!
  }
  const where = placed(made.pieces, bones)
  const seen = painted(made.pieces, bones, view ?? framed(where), picture)
  return view && seen && hollow(seen) ? painted(made.pieces, bones, topped(view, where), picture) : seen
}

/** Whether somebody hangs from the top of a portrait with nothing under it: the camera looks below a spider on its long legs. */
export function hollow({ width, height, rgba }: Cutout): boolean {
  const shown = (from: number, to: number): number => { let sum = 0; for (let i = from * width; i < to * width; i++) sum += rgba[i * 4 + 3]! / 255; return sum / ((to - from) * width) }
  return shown(0, 4) > 0.7 && shown(Math.round(height * 0.7), height) < 0.02
}

/** A view moved until the top of what stands in its middle is just under its edge. */
function topped(view: View, where: { at: Float32Array }[]): View {
  const ahead = unit(less(view.at, view.eye)), right = unit(cross(ahead, [0, 0, 1])), up = cross(right, ahead), heights: number[] = []
  for (const { at } of where) for (let i = 0; i < at.length; i += 3) {
    const v = less([at[i]!, at[i + 1]!, at[i + 2]!], view.eye), deep = dot(v, ahead)
    if (deep > 0.05 && Math.abs(dot(v, right) / deep) < view.half * MIDDLE) heights.push(dot(v, up) / deep / view.half)
  }
  if (!heights.length) return view
  heights.sort((a, b) => b - a)
  // not the very highest: a horn, a plume or a staff may go out of it
  const by = Math.max(-1, Math.min(1, heights[Math.floor(heights.length * 0.03)]! - TOP)) * view.half * Math.hypot(...less(view.at, view.eye)), move = (v: V): V => [v[0] + up[0] * by, v[1] + up[1] * by, v[2] + up[2] * by]
  return { ...view, eye: move(view.eye), at: move(view.at) }
}

/** For a model with no camera of its own: its upper part, from a little to its left. */
function framed(where: { at: Float32Array }[]): View {
  const low: V = [Infinity, Infinity, Infinity], high: V = [-Infinity, -Infinity, -Infinity]
  for (const { at } of where) for (let i = 0; i < at.length; i++) { const k = i % 3; low[k] = Math.min(low[k]!, at[i]!); high[k] = Math.max(high[k]!, at[i]!) }
  const tall = high[2] - low[2], at: V = [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, low[2] + tall * 0.72], away = Math.max(tall, (high[1] - low[1]) / 2) * 2.2
  return { eye: [at[0] + away * 0.9, at[1] + away * 0.43, at[2] + tall * 0.05], at, half: (tall * 0.34) / away }
}

/** Where a portrait is kept, by its look; null for one that is no boss's. */
export const faceFile = (base: string, look: number): string | null => (ASKED.has(look) ? join(base, 'faces', `${FORMAT}-${look}.png`) : null)
/** The look whose portrait a path asks for, or null: "/faces/11142.png". */
export const faceAsked = (path: string): number | null => {
  const m = /^\/faces\/(\d{1,7})\.png$/.exec(path)
  return m ? Number(m[1]) : null
}
const ASKED = new Set(Object.values(BOSS_FACES).filter((n) => n < 0).map((n) => -n))

/** A maker of portraits for one build of the game: whether that of a look is there, made now if it was not. */
export function faceMaker(files: () => ClientFiles, folder: string, looks: () => Looks): (look: number) => boolean {
  const read = reader(files)
  return (look) => {
    const file = faceFile(folder, look), none = file?.replace(/png$/, 'none')
    if (!file || !none || existsSync(none)) return false
    if (existsSync(file)) return true
    try {
      const made = makeFace(look, looks(), read)
      if (made) keep(file, () => encodePng(made.rgba, made.width, made.height, 4))
      else keep(none, () => Buffer.alloc(0))
      return !!made
    } catch {
      return false // a file not as expected: the skull stands in, and it is tried again when next asked for
    }
  }
}
