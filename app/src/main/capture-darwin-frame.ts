import { readStrip } from '../shared/strip'
import type { Rect } from '../shared/window'

export type WindowRecord = {
  id: number
  pid: number
  bounds: Rect
  layer: number
  onScreen: boolean
  title: string | null
}

/** CoreGraphics omits the title without permission and the on-screen key when the window is hidden. */
export function windowRecord(values: {
  id: number | null
  pid: number | null
  bounds: Rect | null
  layer: number | null
  onScreen?: boolean
  title?: string | null
}): WindowRecord | null {
  const { id, pid, bounds, layer, onScreen = false, title = null } = values
  if (!id || !pid || !bounds || layer === null || bounds.width <= 0 || bounds.height <= 0) return null
  return { id, pid, bounds, layer, onScreen, title }
}

export const FOREVER_PROGRAM = /\/_forever_\/World of Warcraft\.app\/Contents\/MacOS\/World of Warcraft$/

/** AppKit gives the standard title bar in points. A checked strip tells us exactly where the game
 * starts even if it uses a different title bar or a borderless window. top: the first row of the game's picture, which
 * the places the addon tells are counted from. strip: the row of the strip. They differ on the whole screen of a MacBook
 * with a notch: the picture goes up beside the notch, and the game keeps its interface, the strip with it, under it. */
export function contentTop(
  frame: { height: number; scale: number; titleBar: number },
  row: (y: number) => Buffer,
): { top: number; strip: number; confirmed: boolean } {
  const expected = Math.min(frame.height - 1, Math.round(frame.titleBar * frame.scale))
  const last = Math.min(frame.height - 1, Math.max(expected, Math.ceil(64 * frame.scale)))
  for (const y of [expected, ...Array.from({ length: last + 1 }, (_, y) => y)]) {
    if (readStrip(row(y)).reading.kind === 'block') return { top: frame.titleBar === 0 ? 0 : y, strip: y, confirmed: true }
  }
  return { top: expected, strip: expected, confirmed: false }
}

/** The same once blocks no longer come: a row that is only partly the strip reads over a clear sky or in the dark, and no
 * more over a street, on a game macOS scales to the screen. A look that finds no strip leaves the row known before. */
export function topAgain(
  frame: { height: number; scale: number; titleBar: number; top: number; strip: number; confirmed: boolean },
  row: (y: number) => Buffer,
): { top: number; strip: number; confirmed: boolean } {
  const found = contentTop(frame, row)
  return found.confirmed || !frame.confirmed ? found : { top: frame.top, strip: frame.strip, confirmed: true }
}

export function inContent(frame: { width: number; height: number; top: number }, x: number, y: number, width: number, height: number): boolean {
  return [x, y, width, height].every(Number.isSafeInteger) && x >= 0 && y >= 0 && width > 0 && height > 0
    && x + width <= frame.width && y + height <= frame.height - frame.top
}
