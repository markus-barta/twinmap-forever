import { EventEmitter } from 'node:events'
import { afterEach, expect, test, vi } from 'vitest'

// The app as the installer starts it after an update, packaged, on Windows: no look at the start, only the looks while open.
const updater = Object.assign(new EventEmitter(), {
  autoDownload: true,
  autoInstallOnAppQuit: true,
  disableDifferentialDownload: false,
  checkForUpdates: vi.fn(),
  downloadUpdate: vi.fn(),
  setFeedURL: vi.fn(),
})
vi.mock('electron', () => ({ app: { isPackaged: true, isInApplicationsFolder: () => true }, BrowserWindow: class {}, dialog: {} }))
vi.mock('electron-updater', () => ({ autoUpdater: updater }))

afterEach(() => vi.useRealTimers())

test('left open, the app looks every two hours, and brings down one newer version to put in place the next time it opens, not when it closes', async () => {
  vi.useFakeTimers()
  const platform = Object.getOwnPropertyDescriptor(process, 'platform')!
  Object.defineProperty(process, 'platform', { value: 'win32' })
  process.argv.push('--updated')
  try {
    const { updateFirst } = await import('./update')
    updater.checkForUpdates.mockResolvedValue({ isUpdateAvailable: false })
    const said: string[] = [], open = vi.fn()
    updateFirst(open, (line) => said.push(line), () => true)
    expect(open).toHaveBeenCalledOnce()
    expect(updater.autoInstallOnAppQuit).toBe(false)
    expect(updater.checkForUpdates).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(2 * 60 * 60 * 1000)
    expect(updater.checkForUpdates).toHaveBeenCalledTimes(1)
    expect(updater.downloadUpdate).not.toHaveBeenCalled()

    updater.checkForUpdates.mockResolvedValue({ isUpdateAvailable: true, updateInfo: { version: '9.0.0' } })
    updater.downloadUpdate.mockResolvedValue([])
    await vi.advanceTimersByTimeAsync(2 * 60 * 60 * 1000)
    expect(updater.downloadUpdate).toHaveBeenCalledTimes(1)
    expect(said).toEqual(['found 9.0.0 while open', '9.0.0 downloaded, put in place at the next start'])

    // Brought down: no more looks, the next open is the new version.
    await vi.advanceTimersByTimeAsync(6 * 60 * 60 * 1000)
    expect(updater.checkForUpdates).toHaveBeenCalledTimes(2)
    expect(updater.listenerCount('error')).toBe(1)
  } finally {
    process.argv.pop()
    Object.defineProperty(process, 'platform', platform)
  }
})

test('with the look turned off in Settings, the app opens at once and never asks GitHub, at the start or while open', async () => {
  vi.useFakeTimers()
  const platform = Object.getOwnPropertyDescriptor(process, 'platform')!
  Object.defineProperty(process, 'platform', { value: 'win32' })
  updater.checkForUpdates.mockClear()
  try {
    const { updateFirst } = await import('./update')
    const open = vi.fn()
    updateFirst(open, () => {}, () => false)
    expect(open).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(12 * 60 * 60 * 1000)
    expect(updater.checkForUpdates).not.toHaveBeenCalled()
  } finally {
    Object.defineProperty(process, 'platform', platform)
  }
})
