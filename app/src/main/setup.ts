// What the first run needs to know: where the game is, whether the addon is in it, whether Questie
// is. Here the app only looks: the addon comes from CurseForge. What it writes next to the addon is in signal.ts.
import { existsSync, readFileSync, statSync } from 'node:fs'
import { writeAtomic } from './atomic'
import { join } from 'node:path'
import { after, type SetupStatus } from '../shared/setup'
import { ZOOMS } from '../shared/window'
import { webKeptOf, type WebKept } from '../shared/web-pages'
import { workspacesOf, type Workspaces } from '../shared/workspaces'
import { extKeptOf, type ExtKept } from '../shared/ext'
import { questieFile } from './questie'
import { shortestPathFolder } from './walk'
import { GUIDE_FOLDERS } from '../shared/guide'
import { accentOf, DEFAULT_THEME, densityOf, themeOf } from '../shared/themes'

const ADDONS = ['_forever_', 'Interface', 'AddOns']

/** The folder of a game where addons live. */
export const addonsFolder = (gameFolder: string): string => join(gameFolder, ...ADDONS)

/** The player's choices the app keeps between runs. */
export interface Settings {
  /** The game folder the player picked by hand, when the app did not find it alone. */
  gameFolder?: string
  /** The first run was gone through once: the app opens on the map. */
  setupDone?: boolean
  /** The window stays over the others. */
  onTop?: boolean
  /** The map is shown to the other devices of the home network. */
  lan?: boolean
  /** The code those devices must hold. Made once, so an address saved on a phone keeps working. */
  lanCode?: string
  /** The participation programme (Help improve Twinmap): its data is sent only when true. Missing until the player answers, then kept as said. */
  participate?: boolean
  /** The scans of the Chinese auction houses (M30): made and sent only when true. Missing until the player answers. */
  shareAuction?: boolean
  /** The place in dungeons and raids from the flight masters turned off: kept only when off, as it is on to begin with. */
  noFar?: boolean
  /** The look for a newer version on GitHub turned off (update.ts): kept only when off, as it is on to begin with. */
  noUpdates?: boolean
  /** The ways on foot keep to the roads more (walk.ts, PREFER_ROADS): kept only when on. */
  roads?: boolean
  /** The size of the whole window, one of ZOOMS; missing is 1. */
  zoom?: number
  /** Hardware acceleration turned off. Read as the app starts: a change counts from the next run. */
  noGpu?: boolean
  /** The language the player chose, by the game's code for it (shared/i18n); missing is the game's own. */
  lang?: string
  /** The language was chosen or asked for once (first run, the window after the update, Settings): never asked again. */
  langAsked?: boolean
  /** The version of the app whose news the player last saw (WhatsNew.svelte); missing for one who had Twinmap before that window. */
  seenVersion?: string
  /** The workspaces of the window and the one open (M20), as the renderer laid them out; missing until it first did. */
  workspaces?: Workspaces
  /** The Web panel (M28): the pages the player saved, and the address open last. */
  web?: WebKept
  /** The theme of the whole app (M29, shared/themes.ts); missing is the default. */
  theme?: string
  /** The accent over the theme's (M29-F6): 'faction', 'class' or '#rrggbb'; missing is the theme's own. */
  accent?: string
  /** Compact rows (M29-F6); missing is normal. */
  density?: 'compact'
  /** The other addons that have something for Twinmap (main/ext.ts): those turned off, and the names of what they offered. */
  addons?: ExtKept
}

/** The settings as they were saved; nothing where the file is missing or is not ours. */
export function readSettings(file: string): Settings {
  try {
    const read: unknown = JSON.parse(readFileSync(file, 'utf8'))
    if (typeof read !== 'object' || !read) return {}
    const { gameFolder, setupDone, onTop, lan, lanCode, participate, shareAuction, noFar, noUpdates, roads, zoom, noGpu, lang, langAsked, seenVersion, workspaces, web, theme, accent, density, addons } = read as Record<string, unknown>
    const spaces = workspacesOf(workspaces), pages = webKeptOf(web), others = extKeptOf(addons)
    return {
      ...(typeof gameFolder === 'string' ? { gameFolder } : {}),
      ...(setupDone === true ? { setupDone } : {}),
      ...(onTop === true ? { onTop } : {}),
      ...(lan === true ? { lan } : {}),
      ...(noGpu === true ? { noGpu } : {}),
      ...(noFar === true ? { noFar } : {}),
      ...(noUpdates === true ? { noUpdates } : {}),
      ...(roads === true ? { roads } : {}),
      ...(langAsked === true ? { langAsked } : {}),
      ...(typeof participate === 'boolean' ? { participate } : {}),
      ...(typeof shareAuction === 'boolean' ? { shareAuction } : {}),
      ...(ZOOMS.some((z) => z === zoom) ? { zoom: zoom as number } : {}),
      ...(typeof lanCode === 'string' && /^[\w-]{8,64}$/.test(lanCode) ? { lanCode } : {}),
      ...(typeof lang === 'string' && /^([a-z]{2}[A-Z]{2}|pseudo(-[a-z]{2})?)$/.test(lang) ? { lang } : {}),
      ...(typeof seenVersion === 'string' && /^\d+\.\d+\.\d+$/.test(seenVersion) ? { seenVersion } : {}),
      ...(spaces ? { workspaces: spaces } : {}),
      ...(pages ? { web: pages } : {}),
      ...(themeOf(theme) !== DEFAULT_THEME ? { theme: themeOf(theme) } : {}),
      ...(accentOf(accent) !== 'theme' ? { accent: accentOf(accent) } : {}),
      ...(densityOf(density) === 'compact' ? { density: 'compact' as const } : {}),
      ...(others.off.length || others.feeds.length || others.known.length ? { addons: others } : {}),
    }
  } catch {
    return {}
  }
}

/**
 * Whether to ask once for the language, as the app starts: only for a player who had Twinmap before it spoke other
 * languages (the first run went through, no language chosen, never asked), and whose game is in one it speaks now,
 * other than English. A new player chooses it in the first run.
 */
export const askLangOf = (settings: Settings, gameLang: string | null, offered: (code: string) => boolean): boolean =>
  settings.setupDone === true && !settings.langAsked && settings.lang === undefined && !!gameLang && gameLang !== 'enUS' && gameLang !== 'enGB' && offered(gameLang)

/**
 * What's new, as the app starts (WhatsNew.svelte): the version the player last saw its news at, when this one is newer; '' for a
 * player who had Twinmap before that window (only this version's news, then); null when there is nothing to show, as after a first
 * run, which marks its version seen.
 */
export const newsSinceOf = (settings: Settings, version: string): string | null => {
  if (settings.setupDone !== true) return null
  if (settings.seenVersion === undefined) return ''
  return after(version, settings.seenVersion) ? settings.seenVersion : null
}

export function writeSettings(file: string, settings: Settings): void {
  try {
    writeAtomic(file, JSON.stringify(settings, null, 1))
  } catch {
    // the choice lasts this run only
  }
}

// The addon's .toc, asked every second or two: read again only when its time or size on disk changed.
let toc: { file: string; stamp: string; text: string | null } | null = null
function tocOf(gameFolder: string): string | null {
  const file = join(gameFolder, ...ADDONS, 'TwinmapForever', 'TwinmapForever.toc')
  try {
    const { mtimeMs, size } = statSync(file), stamp = `${mtimeMs} ${size}`
    if (toc?.file !== file || toc.stamp !== stamp) toc = { file, stamp, text: readFileSync(file, 'utf8') }
    return toc.text
  } catch {
    return null
  }
}

/** Whether the addon in a game folder takes its news from the fonts alone ("X-Channel: 2" in its .toc); one from before it wants the slots too. */
export function addonHearsFonts(gameFolder: string): boolean {
  return /^##\s*X-Channel:\s*2\s*$/m.test(tocOf(gameFolder) ?? '')
}

/** The version of the Twinmap Forever addon in a game folder, as its .toc says; null when it is not there. */
export function addonVersion(gameFolder: string): string | null {
  const text = tocOf(gameFolder)
  return text === null ? null : (/^##\s*Version:\s*(.+)$/m.exec(text)?.[1]?.trim() ?? 'unknown')
}

/**
 * The part "far" of the addon's inbox: whether it looks for the place in dungeons from the flight masters, on unless the
 * player turned it off. 0 for off, not false: a part sent false is taken away (signal.ts), and an addon with no "far"
 * does as with an app from before the setting.
 */
export const farPart = (settings: Settings): true | 0 => (settings.noFar === true ? 0 : true)

export function setupStatus(gameFolder: string | null, settings: Settings, version: string): SetupStatus {
  const guides = gameFolder ? GUIDE_FOLDERS.filter((name) => existsSync(join(gameFolder, ...ADDONS, name))) : []
  return {
    ...(guides.length && { guides }),
    gameFolder,
    addon: gameFolder ? addonVersion(gameFolder) : null,
    questie: gameFolder ? existsSync(questieFile(gameFolder)) : false, // its data, which is what the app reads
    shortestPath: gameFolder ? existsSync(shortestPathFolder(gameFolder)) : false,
    done: settings.setupDone === true,
    version,
    onTop: settings.onTop === true,
    participate: settings.participate ?? null,
    ...(settings.shareAuction !== undefined ? { shareAuction: settings.shareAuction } : {}),
    ...(settings.noFar === true ? { far: false } : {}),
    ...(settings.noUpdates === true ? { updates: false } : {}),
    ...(settings.roads === true ? { roads: true } : {}),
    theme: settings.theme ?? DEFAULT_THEME,
    accent: settings.accent ?? 'theme',
    density: settings.density ?? 'normal',
  }
}
