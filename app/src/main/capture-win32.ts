// Reads one row of pixels off a window, as it is on screen, with the Windows graphics calls (GDI).
// This is how the app reads the strip the addon draws. It only reads the screen: nothing is sent
// to the window. Windows only.
import koffi from 'koffi'

const user32 = koffi.load('user32.dll')
const gdi32 = koffi.load('gdi32.dll')
const kernel32 = koffi.load('kernel32.dll')
const dwmapi = koffi.load('dwmapi.dll')

koffi.struct('POINT', { x: 'long', y: 'long' })
koffi.struct('RECT', { left: 'long', top: 'long', right: 'long', bottom: 'long' })

const SetProcessDPIAware = user32.func('int __stdcall SetProcessDPIAware()')
const FindWindowW = user32.func('void * __stdcall FindWindowW(str16 cls, str16 title)')
const FindWindowExW = user32.func('void * __stdcall FindWindowExW(void *parent, void *after, str16 cls, str16 title)')
const IsWindow = user32.func('int __stdcall IsWindow(void *hwnd)')
const IsWindowVisible = user32.func('int __stdcall IsWindowVisible(void *hwnd)')
const GetWindowThreadProcessId = user32.func('uint32_t __stdcall GetWindowThreadProcessId(void *hwnd, _Out_ uint32_t *pid)')
const OpenProcess = kernel32.func('void * __stdcall OpenProcess(uint32_t access, int inherit, uint32_t pid)')
const QueryFullProcessImageNameW = kernel32.func(
  'int __stdcall QueryFullProcessImageNameW(void *process, uint32_t flags, void *name, _Inout_ uint32_t *size)',
)
const CloseHandle = kernel32.func('int __stdcall CloseHandle(void *handle)')
const IsIconic = user32.func('int __stdcall IsIconic(void *hwnd)')
const GetClientRect = user32.func('int __stdcall GetClientRect(void *hwnd, _Out_ RECT *rect)')
const ClientToScreen = user32.func('int __stdcall ClientToScreen(void *hwnd, _Inout_ POINT *point)')
const WindowFromPoint = user32.func('void * __stdcall WindowFromPoint(POINT point)')
const MonitorFromPoint = user32.func('void * __stdcall MonitorFromPoint(POINT point, uint32_t flags)')
const GetWindow = user32.func('void * __stdcall GetWindow(void *hwnd, uint32_t cmd)')
const GetWindowRect = user32.func('int __stdcall GetWindowRect(void *hwnd, _Out_ RECT *rect)')
const GetWindowLongW = user32.func('long __stdcall GetWindowLongW(void *hwnd, int index)')
const DwmGetWindowAttribute = dwmapi.func('long __stdcall DwmGetWindowAttribute(void *hwnd, uint32_t attribute, _Out_ uint32_t *value, uint32_t size)')
const GetDisplayConfigBufferSizes = user32.func('long __stdcall GetDisplayConfigBufferSizes(uint32_t flags, _Out_ uint32_t *paths, _Out_ uint32_t *modes)')
const QueryDisplayConfig = user32.func('long __stdcall QueryDisplayConfig(uint32_t flags, _Inout_ uint32_t *paths, void *pathArray, _Inout_ uint32_t *modes, void *modeArray, void *topology)')
const DisplayConfigGetDeviceInfo = user32.func('long __stdcall DisplayConfigGetDeviceInfo(void *packet)')
const GetDC = user32.func('void * __stdcall GetDC(void *hwnd)')
const CreateCompatibleDC = gdi32.func('void * __stdcall CreateCompatibleDC(void *dc)')
const CreateCompatibleBitmap = gdi32.func('void * __stdcall CreateCompatibleBitmap(void *dc, int width, int height)')
const SelectObject = gdi32.func('void * __stdcall SelectObject(void *dc, void *object)')
const DeleteObject = gdi32.func('int __stdcall DeleteObject(void *object)')
const BitBlt = gdi32.func(
  'int __stdcall BitBlt(void *dst, int x, int y, int width, int height, void *src, int srcX, int srcY, uint32_t rop)',
)
const GetDIBits = gdi32.func(
  'int __stdcall GetDIBits(void *dc, void *bitmap, uint32_t start, uint32_t lines, void *bits, void *info, uint32_t usage)',
)

const SRCCOPY = 0x00cc0020

// Physical pixels, whatever the display scaling. Does nothing where the process already is, as in Electron.
SetProcessDPIAware()

/** A window, as Windows names it. */
export type WindowHandle = bigint

/** The first top-level window with exactly this title, or null. */
export function findWindow(title: string): WindowHandle | null {
  return (FindWindowW(null, title) as WindowHandle | null) || null
}

/** The full path of the program that owns a window, or null when Windows will not say. */
export function programOf(hwnd: WindowHandle): string | null {
  const pid = [0]
  GetWindowThreadProcessId(hwnd, pid)
  const process = OpenProcess(0x1000, 0, pid[0]!) as bigint | null // PROCESS_QUERY_LIMITED_INFORMATION
  if (!process) return null
  const name = Buffer.alloc(2 * 1024), size = [1024]
  const ok = QueryFullProcessImageNameW(process, 0, name, size)
  CloseHandle(process)
  return ok ? name.toString('utf16le', 0, size[0]! * 2) : null
}

/** The first visible top-level window of a program whose full path matches, or null. */
export function findWindowOf(program: RegExp): WindowHandle | null {
  let hwnd: WindowHandle | null = null
  while ((hwnd = (FindWindowExW(null, hwnd, null, null) as WindowHandle | null) || null)) {
    if (IsWindowVisible(hwnd) && program.test(programOf(hwnd) ?? '')) return hwnd
  }
  return null
}

/**
 * The window of World of Warcraft: Forever, or null when the game is not open. Found by its program,
 * not its title: the title changes with the client's language (a Chinese player's game was not found
 * by "World of Warcraft"), and other clients of the game share it. Forever runs from _forever_.
 */
export const findGameWindow = (): WindowHandle | null => findWindowOf(/\\_forever_\\Wow\.exe$/i)

/** Whether a window is still there, and whether there is anything of it on screen. */
export function windowState(hwnd: WindowHandle): 'gone' | 'minimized' | 'open' {
  if (!IsWindow(hwnd)) return 'gone'
  return IsIconic(hwnd) ? 'minimized' : 'open'
}

// Kept between calls: the row is read many times a second (the bitmap and info are the row's).
let screenDC: bigint | undefined, memoryDC: bigint, bitmap: bigint | undefined, bitmapSize = ''
const info = Buffer.alloc(40) // BITMAPINFOHEADER: 32 bits per pixel, uncompressed
info.writeInt32LE(40, 0)
info.writeUInt16LE(1, 12) // planes
info.writeUInt16LE(32, 14) // bits per pixel

const processOf = (hwnd: WindowHandle | null): number => {
  const pid = [0]
  if (hwnd) GetWindowThreadProcessId(hwnd, pid)
  return pid[0]!
}

/**
 * A rectangle of the window's client area, as shown on screen: three bytes a pixel (red, green,
 * blue), rows from the top. x, y: its top left corner, in pixels of the window. Null when there is
 * nothing to read, or the rectangle reaches past the window. own: null too when anything of another
 * program lies over its corners or its middle, so that what is read is the window's and nothing else's.
 * at: where its top left corner is on the desktop.
 */
export function readRect(hwnd: WindowHandle, x: number, y: number, width: number, height: number, own = false): { width: number; height: number; rgb: Uint8Array; at: { x: number; y: number } } | null {
  if (IsIconic(hwnd) || width <= 0 || height <= 0) return null
  const rect = { left: 0, top: 0, right: 0, bottom: 0 }
  if (!GetClientRect(hwnd, rect) || x < 0 || y < 0 || x + width > rect.right || y + height > rect.bottom) return null
  const origin = { x, y }
  if (!ClientToScreen(hwnd, origin)) return null
  if (own) {
    const program = processOf(hwnd)
    for (const [dx, dy] of [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1], [width >> 1, height >> 1]]) {
      if (processOf(WindowFromPoint({ x: origin.x + dx!, y: origin.y + dy! }) as WindowHandle | null) !== program) return null
    }
  }
  if (screenDC === undefined) {
    screenDC = GetDC(null) as bigint
    memoryDC = CreateCompatibleDC(screenDC) as bigint
  }
  // Made and let go each time: it is asked for twice a second at most.
  const box = CreateCompatibleBitmap(screenDC, width, height) as bigint
  const head = Buffer.alloc(40)
  head.writeUInt32LE(40, 0)
  head.writeInt32LE(width, 4)
  head.writeInt32LE(-height, 8) // top row first
  head.writeUInt16LE(1, 12)
  head.writeUInt16LE(32, 14)
  const previous = SelectObject(memoryDC, box)
  const copied = BitBlt(memoryDC, 0, 0, width, height, screenDC, origin.x, origin.y, SRCCOPY)
  SelectObject(memoryDC, previous)
  const pixels = Buffer.alloc(width * height * 4)
  const read = copied && GetDIBits(screenDC, box, 0, height, pixels, head, 0) === height
  DeleteObject(box)
  if (!read) return null
  const rgb = new Uint8Array(width * height * 3)
  for (let i = 0; i < width * height; i++) {
    rgb[i * 3] = pixels[i * 4 + 2]!
    rgb[i * 3 + 1] = pixels[i * 4 + 1]!
    rgb[i * 3 + 2] = pixels[i * 4]!
  }
  return { width, height, rgb, at: origin }
}

/** A square of the window's client area, read the same way. */
export function readBox(hwnd: WindowHandle, x: number, y: number, size: number): { size: number; rgb: Uint8Array } | null {
  const read = readRect(hwnd, x, y, size, size)
  return read && { size, rgb: read.rgb }
}

/**
 * Whether a square of the window's client area shows the window and nothing of another program:
 * asked before a piece of the screen leaves this computer (samples.ts). A point every few pixels.
 */
export function showsOnly(hwnd: WindowHandle, x: number, y: number, size: number): boolean {
  const origin = { x, y }
  if (IsIconic(hwnd) || !ClientToScreen(hwnd, origin)) return false
  const program = processOf(hwnd), step = Math.max(1, Math.floor(size / 16))
  for (let dy = 0; dy < size; dy += step) for (let dx = 0; dx < size; dx += step) if (processOf(WindowFromPoint({ x: origin.x + dx, y: origin.y + dy }) as WindowHandle | null) !== program) return false
  return true
}

/** The edge of the window the addon draws its strip on: a row along the top or the bottom, a column down the left or the right side. */
export type Edge = 'top' | 'bottom' | 'left' | 'right'

/**
 * The top or bottom row of the window's client area, or its left or right column from the top
 * down, as shown on screen: 4 bytes per pixel, in the order blue, green, red, unused. Null when
 * there is nothing to read: the window is gone, minimized or empty. A window covered by another
 * one gives the pixels of what covers it.
 */
export function readRow(hwnd: WindowHandle, edge: Edge = 'top'): Buffer | null {
  const at = rowAt(hwnd, edge)
  if (!at) return null
  const { width, height, origin } = at
  // GetDIBits wants the bitmap out of the device context again.
  const previous = SelectObject(rowDC, bitmap)
  const copied = BitBlt(rowDC, 0, 0, width, height, rowScreenDC, origin.x, origin.y, SRCCOPY)
  SelectObject(rowDC, previous)
  const pixels = Buffer.alloc(width * height * 4)
  if (!copied || GetDIBits(rowScreenDC, bitmap, 0, height, pixels, info, 0) !== height) return null
  return pixels
}

/**
 * readRow, with the copy off this thread. A copy of the screen waits for the graphics card: 5 ms on
 * a quiet one, 7 to 17 on one the game keeps at full load, measured. Read 66 times a second on the
 * app's main thread, that held it a third to a half of the time, and the window answered late.
 * One at a time: the next waits for this one to end.
 */
export function readRowLater(hwnd: WindowHandle, edge: Edge = 'top'): Promise<Buffer | null> {
  const at = rowAt(hwnd, edge)
  if (!at) return Promise.resolve(null)
  const { width, height, origin } = at, box = bitmap!, head = Buffer.from(info)
  const pixels = Buffer.alloc(width * height * 4)
  const previous = SelectObject(rowDC, box)
  return new Promise((done) => {
    BitBlt.async(rowDC, 0, 0, width, height, rowScreenDC, origin.x, origin.y, SRCCOPY, (error: unknown, copied: number) => {
      SelectObject(rowDC, previous)
      if (error || !copied) return done(null)
      GetDIBits.async(rowScreenDC, box, 0, height, pixels, head, 0, (error: unknown, lines: number) => done(!error && lines === height ? pixels : null))
    })
  })
}

// The row has device contexts of its own: a rectangle is read on this thread while a row may be read on another.
let rowScreenDC: bigint, rowDC: bigint

/** Where the row or column of that edge is on screen, with the bitmap made to its size. */
function rowAt(hwnd: WindowHandle, edge: Edge): { width: number; height: number; origin: { x: number; y: number } } | null {
  if (IsIconic(hwnd)) return null
  const rect = { left: 0, top: 0, right: 0, bottom: 0 }
  if (!GetClientRect(hwnd, rect) || rect.right <= 0 || rect.bottom <= 0) return null
  const side = edge === 'left' || edge === 'right'
  const origin = { x: edge === 'right' ? rect.right - 1 : 0, y: edge === 'bottom' ? rect.bottom - 1 : 0 }
  if (!ClientToScreen(hwnd, origin)) return null
  const width = side ? 1 : rect.right, height = side ? rect.bottom : 1

  if (rowScreenDC === undefined) {
    rowScreenDC = GetDC(null) as bigint
    rowDC = CreateCompatibleDC(rowScreenDC) as bigint
  }
  if (`${width}x${height}` !== bitmapSize) {
    if (bitmap !== undefined) DeleteObject(bitmap)
    bitmap = CreateCompatibleBitmap(rowScreenDC, width, height) as bigint
    bitmapSize = `${width}x${height}`
    info.writeInt32LE(width, 4)
    info.writeInt32LE(-height, 8) // top row first: a column comes from the top down
  }
  return { width, height, origin }
}

/** The size of the window's client area in pixels, or null when it has none. */
export function clientSize(hwnd: WindowHandle): { width: number; height: number } | null {
  const rect = { left: 0, top: 0, right: 0, bottom: 0 }
  return IsIconic(hwnd) || !GetClientRect(hwnd, rect) || rect.right <= 0 || rect.bottom <= 0 ? null : { width: rect.right, height: rect.bottom }
}

/**
 * Where the window's client area starts on the desktop, and the edges whose first pixel, where the strip starts, is on no
 * screen: a window spread over two monitors of different heights has corners past both. Null when there is no window to look at.
 */
export function placeOf(hwnd: WindowHandle): { x: number; y: number; off: Edge[] } | null {
  const size = clientSize(hwnd), origin = { x: 0, y: 0 }
  if (!size || !ClientToScreen(hwnd, origin)) return null
  const starts: [Edge, number, number][] = [['top', 0, 0], ['bottom', 0, size.height - 1], ['left', 0, 0], ['right', size.width - 1, 0]]
  return { ...origin, off: starts.filter(([, x, y]) => !MonitorFromPoint({ x: origin.x + x, y: origin.y + y }, 0)).map(([edge]) => edge) } // 0: null when on none
}

/**
 * The programs of the windows over the game's window that lie across an edge of its client area, with
 * those edges: whatever covers the strip there. Windows that let the mouse through count too (an overlay
 * drawn over the game is one, and is told as layered: see-through where it draws nothing), hidden ones (cloaked by Windows) do not. Only the name of the program.
 */
export function overEdges(hwnd: WindowHandle): { program: string; edges: Edge[] }[] {
  const rect = { left: 0, top: 0, right: 0, bottom: 0 }, origin = { x: 0, y: 0 }
  if (IsIconic(hwnd) || !GetClientRect(hwnd, rect) || !ClientToScreen(hwnd, origin)) return []
  const l = origin.x, t = origin.y, r = l + rect.right - 1, b = t + rect.bottom - 1
  // Each edge as the line of pixels it is on screen: left, top, right, bottom, all inclusive.
  const lines: [Edge, number, number, number, number][] = [['top', l, t, r, t], ['bottom', l, b, r, b], ['left', l, t, l, b], ['right', r, t, r, b]]
  const game = processOf(hwnd), found = new Map<string, Set<Edge>>()
  const cloaked = [0]
  for (let above = GetWindow(hwnd, 3) as WindowHandle | null; above; above = GetWindow(above, 3) as WindowHandle | null) { // 3: the one before in the order on screen
    if (!IsWindowVisible(above) || processOf(above) === game) continue
    if (DwmGetWindowAttribute(above, 14, cloaked, 4) === 0 && cloaked[0]) continue // 14: cloaked
    const box = { left: 0, top: 0, right: 0, bottom: 0 }
    if (!GetWindowRect(above, box) || box.right <= box.left || box.bottom <= box.top) continue
    const crossed = lines.filter(([, x0, y0, x1, y1]) => box.left <= x1 && x0 < box.right && box.top <= y1 && y0 < box.bottom).map(([edge]) => edge)
    if (!crossed.length) continue
    const program = (programOf(above) ?? 'unknown').replace(/^.*\\/, '') + (GetWindowLongW(above, -20) & 0x80000 ? ' layered' : '') // -20: the extended style; 0x80000: layered, may be see-through where it draws nothing
    const edges = found.get(program) ?? new Set<Edge>()
    crossed.forEach((edge) => edges.add(edge))
    found.set(program, edges)
  }
  return [...found].map(([program, edges]) => ({ program, edges: [...edges] }))
}

/** Of the screens in use, how many there are and how many show HDR; null when Windows will not say. */
export function screensInHdr(): { screens: number; hdr: number } | null {
  const paths = [0], modes = [0]
  if (GetDisplayConfigBufferSizes(2, paths, modes)) return null // 2: the paths in use only
  const pathArray = Buffer.alloc(72 * paths[0]!), modeArray = Buffer.alloc(64 * modes[0]!)
  if (QueryDisplayConfig(2, paths, pathArray, modes, modeArray, null)) return null
  let hdr = 0
  for (let i = 0; i < paths[0]!; i++) {
    const color = Buffer.alloc(32) // DISPLAYCONFIG_GET_ADVANCED_COLOR_INFO
    color.writeUInt32LE(9, 0)
    color.writeUInt32LE(32, 4)
    pathArray.copy(color, 8, i * 72 + 20, i * 72 + 32) // the adapter and the id of the target
    if (!DisplayConfigGetDeviceInfo(color) && color.readUInt32LE(20) & 2) hdr++ // the second bit: advanced colour on
  }
  return { screens: paths[0]!, hdr }
}
