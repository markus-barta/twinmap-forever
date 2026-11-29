// The walking grid, where the app keeps it: shipped beside the app, one file a continent. The workers read it.
import { app } from 'electron'
import { join } from 'node:path'

/** The folder of the grid: beside the packaged app, or in the repo while developing. */
export const navFolder = (): string => (app.isPackaged ? join(process.resourcesPath, 'nav') : join(app.getAppPath(), 'resources', 'nav'))
