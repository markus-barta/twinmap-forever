import { expect, test, vi } from 'vitest'
vi.mock('leaflet', () => ({ default: {} }))
import { paintFixed } from './pins3d'

/** A canvas that notes what is called on it. */
const canvas = (): { ctx: CanvasRenderingContext2D; called: [string, ...unknown[]][] } => {
  const called: [string, ...unknown[]][] = []
  return { called, ctx: new Proxy({}, { get: (_, name) => (...args: unknown[]) => void called.push([String(name), ...args]), set: () => true }) as CanvasRenderingContext2D }
}

test('a picture still coming is not drawn, nor kept blank: our shape is, as large as the icon', () => {
  const picture = { naturalWidth: 32, complete: false } as HTMLImageElement
  for (const [size, half] of [[undefined, 6.25], [12, 3.125], [36, 9.375]] as const) {
    const { ctx, called } = canvas()
    paintFixed(ctx, 100, 50, { lozenge: false, picture, size }, 1)
    expect(called.map(([name]) => name)).not.toContain('drawImage')
    expect(called).toContainEqual(['rect', 100 - half, 50 - half, 2 * half, 2 * half])
  }
})
