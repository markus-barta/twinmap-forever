// The readers bind different system libraries. Only load the one for this process.
import type { Rect } from '../shared/window'
export type WindowHandle = number | bigint
type Reading = { width: number; height: number; rgb: Uint8Array; at: { x: number; y: number } }
/** The edge of the window the addon draws its strip on: a row along the top or the bottom, a column down the left or the right side. */
export type Edge = 'top' | 'bottom' | 'left' | 'right'

interface Capture {
  findWindow(title: string): WindowHandle | null
  programOf(window: WindowHandle): string | null
  findWindowOf(program: RegExp): WindowHandle | null
  findGameWindow(): WindowHandle | null
  windowState(window: WindowHandle): 'gone' | 'minimized' | 'open'
  readRect(window: WindowHandle, x: number, y: number, width: number, height: number, own?: boolean): Reading | null
  readBox(window: WindowHandle, x: number, y: number, size: number): { size: number; rgb: Uint8Array } | null
  showsOnly(window: WindowHandle, x: number, y: number, size: number): boolean
  /** lost: no block was read for a while. The Mac reader then looks for the row of the strip again. */
  readRow(window: WindowHandle, edge?: Edge, lost?: boolean): Buffer | null
  readRowLater?(window: WindowHandle, edge?: Edge): Promise<Buffer | null>
  captureAllowed?(): boolean
  clientSize?(window: WindowHandle): { width: number; height: number } | null
  placeOf?(window: WindowHandle): { x: number; y: number; off: Edge[] } | null
  overEdges?(window: WindowHandle): { program: string; edges: Edge[] }[]
  areaOf?(window: WindowHandle): (Rect & { edges: Rect | null }) | null
  screensInHdr?(): { screens: number; hdr: number } | null
  requestCapture?(): boolean
  stopCapture?(): void
  /** Hands the reader's problems to the listener as well as to stderr, those said before included. */
  onProblem?(listener: (message: string) => void): void
}

let capture: Capture | undefined
let loading: Promise<void> | undefined
export function loadCapture(): Promise<void> {
  return loading ??= (async () => {
    if (process.platform === 'win32') capture = await import('./capture-win32')
    if (process.platform === 'darwin') capture = await import('./capture-darwin')
    if (process.platform === 'linux') capture = await import('./capture-linux')
  })()
}

export const findWindow: Capture['findWindow'] = (title) => capture?.findWindow(title) ?? null
export const programOf: Capture['programOf'] = (window) => capture?.programOf(window) ?? null
export const findWindowOf: Capture['findWindowOf'] = (program) => capture?.findWindowOf(program) ?? null
export const findGameWindow: Capture['findGameWindow'] = () => capture?.findGameWindow() ?? null
export const windowState: Capture['windowState'] = (window) => capture?.windowState(window) ?? 'gone'
export const readRect: Capture['readRect'] = (...args) => capture?.readRect(...args) ?? null
export const readBox: Capture['readBox'] = (...args) => capture?.readBox(...args) ?? null
export const showsOnly: Capture['showsOnly'] = (...args) => capture?.showsOnly(...args) ?? false
export const readRow: Capture['readRow'] = (...args) => capture?.readRow(...args) ?? null
/** readRow without holding this thread while the screen is copied, where the reader can: only Windows so far (capture-win32.ts says why). */
export const readRowLater = (window: WindowHandle, edge?: Edge, lost?: boolean): Promise<Buffer | null> =>
  capture?.readRowLater?.(window, edge) ?? Promise.resolve(readRow(window, edge, lost))
export const captureAllowed = (): boolean => capture?.captureAllowed?.() ?? true
export const requestCapture = (): boolean => capture?.requestCapture?.() ?? true
export const stopCapture = (): void => capture?.stopCapture?.()
/** Where the reader's problems go besides stderr: the Mac and Linux readers tell them. Call after loadCapture. */
export const onCaptureProblem = (listener: (message: string) => void): void => capture?.onProblem?.(listener)
// For the line the app's log gets when the link is lost (link.ts): only the Windows reader tells these so far, and areaOf only the Mac and Linux ones.
export const clientSize = (window: WindowHandle): { width: number; height: number } | null => capture?.clientSize?.(window) ?? null
export const placeOf = (window: WindowHandle): { x: number; y: number; off: Edge[] } | null => capture?.placeOf?.(window) ?? null
export const overEdges = (window: WindowHandle): { program: string; edges: Edge[] }[] | null => capture?.overEdges?.(window) ?? null
/** The window on the screens, and the part of it whose edges readRow reads: null when none of it is on a screen. */
export const areaOf = (window: WindowHandle): (Rect & { edges: Rect | null }) | null => capture?.areaOf?.(window) ?? null
export const screensInHdr = (): { screens: number; hdr: number } | null => capture?.screensInHdr?.() ?? null
