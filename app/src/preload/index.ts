// The door between the window and the main process. The window listens; it can ask for ten things
// only: to forget a character, to pick the game folder, to open the addon's page on CurseForge, to build the map again after a
// failure, to stay over other windows, to show the map on the home network, to search the player's QuestieDB, to mark a point in the
// game, to send it a route, to step ahead on that route, to move the guide open in the game, to fetch the prices of an auction house, and to set alerts on them. It says one: that its opening screen is drawn.
import type { WebKept } from '../shared/web-pages'
import type { Workspaces } from '../shared/workspaces'
import type { Look } from '../shared/themes'
import { contextBridge, ipcRenderer } from 'electron'
import type { Alert, DayLows, History, PricesTold } from '../shared/ah'
import type { KeptLooks, LookFailure } from '../shared/player-look'
import type { FeedbackSent, FeedbackWay } from '../shared/feedback'
import type { Kept, KeptKey } from '../shared/kept'
import type { PortraitsTold } from '../shared/portrait'
import type { Rests } from '../shared/rested'
import type { Sheets } from '../shared/sheet'
import type { ItemSources, Tips } from '../shared/tips'
import type { BossDrops } from '../shared/loot'
import type { LinkSnapshot } from '../shared/link'
import type { Updating } from '../main/update'
import type { QuestsStatus } from '../shared/quests'
import type { RouteNews } from '../shared/route'
import type { Found } from '../shared/search'
import type { Pin } from '../shared/send'
import type { GuideAsk } from '../shared/guide'
import type { Optional, SetupStatus } from '../shared/setup'
import type { TilesStatus } from '../shared/tiles-status'
import type { Far, FarAsk, Floors, TrackAsk, WalkAsk, WalkPath } from '../shared/walk'
import type { PlanAsk, PlanLeg } from '../shared/plan'
import type { ExtTold } from '../shared/ext'

contextBridge.exposeInMainWorld('twinmap', {
  onLink: (listener: (snapshot: LinkSnapshot) => void) => {
    ipcRenderer.on('link', (_event, snapshot: LinkSnapshot) => {
      listener(snapshot)
      // Taken once the window has run what it changed (its effects come before a timer): main sends the next (index.ts, show).
      setTimeout(() => ipcRenderer.send('link-taken'))
    })
  },
  onTiles: (listener: (status: TilesStatus) => void) => {
    ipcRenderer.on('tiles', (_event, status: TilesStatus) => listener(status))
  },
  onSetup: (listener: (status: SetupStatus) => void) => {
    ipcRenderer.on('setup', (_event, status: SetupStatus) => listener(status))
  },
  // The route and My pins, kept by the app for every screen: told when a screen changes one.
  onKept: (listener: (kept: Kept) => void) => {
    ipcRenderer.on('kept', (_event, kept: Kept) => listener(kept))
  },
  keep: (key: KeptKey, value: unknown): Promise<void> => ipcRenderer.invoke('keep', key, value),
  // The sheets of the characters the app has seen, for the picker: told at load and at every change.
  onSheets: (listener: (sheets: Sheets) => void) => {
    ipcRenderer.on('sheets', (_event, sheets: Sheets) => listener(sheets))
  },
  // Takes a character off the list.
  // The rested experience of each, for the picker: told at load and at every change.
  onRests: (listener: (rests: Rests) => void) => {
    ipcRenderer.on('rests', (_event, rests: Rests) => listener(rests))
  },
  forgetSheet: (key: string): Promise<void> => ipcRenderer.invoke('forget-sheet', key),
  // The looks of the characters as Blizzard gave them: told as they change; one asked for, once the player said yes, which
  // gives back what went wrong, or null; one thrown away.
  onLooks: (listener: (looks: KeptLooks) => void) => {
    ipcRenderer.on('looks', (_event, looks: KeptLooks) => listener(looks))
  },
  askLook: (key: string, region: string): Promise<LookFailure | null> => ipcRenderer.invoke('ask-look', key, region),
  forgetLook: (key: string): Promise<void> => ipcRenderer.invoke('forget-look', key),
  // The pictures of the characters, and whose is awaited: told at load and at every change.
  onPortraits: (listener: (told: PortraitsTold) => void) => {
    ipcRenderer.on('portraits', (_event, told: PortraitsTold) => listener(told))
  },
  // A new picture of a character once its character window is open in game; null takes the asking back.
  retakePortrait: (key: string | null): Promise<void> => ipcRenderer.invoke('retake-portrait', key),
  // A copy of a character's picture, where the player says.
  savePortrait: (key: string): Promise<void> => ipcRenderer.invoke('save-portrait', key),
  // The game's tooltips of the items met: told at load and at every change.
  onTips: (listener: (tips: Tips) => void) => {
    ipcRenderer.on('tips', (_event, tips: Tips) => listener(tips))
  },
  // The prices of the auction house asked for, kept by the app: told at load and at every change.
  onPrices: (listener: (told: PricesTold) => void) => {
    ipcRenderer.on('prices', (_event, told: PricesTold) => listener(told))
  },
  // The prices of the houses shown beside it (M26-F3), by their place in the houses asked for: told at load and at every change.
  onPricesBeside: (listener: (i: number, told: PricesTold) => void) => {
    ipcRenderer.on('prices-beside', (_event, i: number, told: PricesTold) => listener(i, told))
  },
  // The house whose prices to fetch, now and every hour, and the houses beside it; and again at once, after a failure.
  ahHouse: (region: string, house: number, beside: number[]): Promise<void> => ipcRenderer.invoke('ah-house', region, house, beside),
  ahAgain: (): Promise<void> => ipcRenderer.invoke('ah-again'),
  // The lowest of each of the last 7 days of every key of the house on show, for Deals (M26-F4).
  ahDayLows: (): Promise<DayLows | null> => ipcRenderer.invoke('ah-day-lows'),
  // The chart's history of these keys of the house on show, or of a house beside it by its place: the last 24 hours, and with days the last 7 days.
  ahHistory: (keys: string[], days: number, beside?: number): Promise<Record<string, History>> => ipcRenderer.invoke('ah-history', keys, days, beside),
  // The alerts on prices of every character: told at load and at every change; one set, one removed by its name.
  onAlerts: (listener: (alerts: Alert[]) => void) => {
    ipcRenderer.on('alerts', (_event, alerts: Alert[]) => listener(alerts))
  },
  ahAlert: (alert: Omit<Alert, 't' | 'met' | 'at' | 'away'>): Promise<void> => ipcRenderer.invoke('ah-alert', alert),
  ahUnalert: (t: number): Promise<void> => ipcRenderer.invoke('ah-unalert', t),
  // My auctions (M26-F9): whether an auction undercut is told as an alert; set when given, the choice now in answer.
  ahUndercut: (on?: boolean): Promise<boolean> => ipcRenderer.invoke('ah-undercut', on),
  // Who sells an item, who drops it, where it is found.
  // The tooltip of an item no character has had, asked of the game: it comes with onTips, if the game is linked.
  askTip: (key: string): Promise<void> => ipcRenderer.invoke('ask-tip', key),
  itemSources: (item: number): Promise<ItemSources> => ipcRenderer.invoke('item-sources', item),
  bossDrops: (npc: number, items: number[]): Promise<BossDrops> => ipcRenderer.invoke('boss-drops', npc, items),
  // The panels of other addons, checked: told at load and at every change; those this window has in sight, for the game to
  // send them, answered with what there is now (the window may have mounted after it was told); an addon turned on or off, and a
  // feed chosen or not.
  onExt: (listener: (told: ExtTold) => void) => {
    ipcRenderer.on('ext', (_event, told: ExtTold) => listener(told))
  },
  extSight: (ids: string[], maps: number[] = []): Promise<ExtTold> => ipcRenderer.invoke('ext-sight', ids, maps),
  extTurn: (addon: string, on: boolean): Promise<void> => ipcRenderer.invoke('ext-turn', addon, on),
  extAct: (click: { id: string; k: string; on?: boolean; r?: string }): Promise<{ seq: number; t: number } | { error: string }> => ipcRenderer.invoke('ext-act', click),
  extChoose: (feed: string, on: boolean): Promise<void> => ipcRenderer.invoke('ext-choose', feed, on),
  // Whether this window draws the objectives as the game's own areas: the addon traces them only then.
  questAreas: (on: boolean): Promise<void> => ipcRenderer.invoke('quest-areas', on),
  onQuests: (listener: (status: QuestsStatus) => void) => {
    ipcRenderer.on('quests', (_event, status: QuestsStatus) => listener(status))
  },
  // In the small window of an update: which version is coming down, and how far along it is.
  onUpdate: (listener: (updating: Updating) => void) => {
    ipcRenderer.on('update', (_event, updating: Updating) => listener(updating))
  },
  // Opens the folder picker. Gives back what is wrong with the folder picked, or null.
  chooseGameFolder: (): Promise<string | null> => ipcRenderer.invoke('choose-game-folder'),
  // The page of Twinmap Forever on CurseForge, or the one of an optional addon when it is named.
  openCurseForge: (addon?: Optional): Promise<void> => ipcRenderer.invoke('open-curseforge', addon),
  // Opens the player's feedback where they chose to write it, with the details the app adds.
  openFeedback: (way: FeedbackWay, details: string): Promise<void> => ipcRenderer.invoke('open-feedback', way, details),
  // Sends what the player wrote in the Feedback window. Gives back what went wrong, or null.
  sendFeedback: (sent: FeedbackSent): Promise<string | null> => ipcRenderer.invoke('send-feedback', sent),
  // The latest lines of the app's record of what happened to it.
  readLog: (): Promise<string> => ipcRenderer.invoke('read-log'),
  // Builds the map again after a failure.
  retryTiles: (): Promise<void> => ipcRenderer.invoke('retry-tiles'),
  // The opening screen is drawn: the window can show itself.
  drawn: (): void => ipcRenderer.send('drawn'),
  setOnTop: (on: boolean): Promise<void> => ipcRenderer.invoke('set-on-top', on),
  setZoom: (zoom: number): Promise<void> => ipcRenderer.invoke('set-zoom', zoom),
  // The workspaces as they are laid out now, and the one open: kept for the next start.
  setWorkspaces: (kept: Workspaces): Promise<void> => ipcRenderer.invoke('set-workspaces', kept),
  // The Web panel (M28): its pages kept, a file of the PC chosen for it, its page opened in the browser.
  setWeb: (kept: WebKept): Promise<void> => ipcRenderer.invoke('set-web', kept),
  pickWebFile: (): Promise<string | null> => ipcRenderer.invoke('pick-web-file'),
  openWebOutside: (url: string): Promise<void> => ipcRenderer.invoke('open-web-outside', url),
  // Hardware acceleration, from the next start; restart starts the app again now.
  setGpu: (on: boolean): Promise<void> => ipcRenderer.invoke('set-gpu', on),
  restart: (): Promise<void> => ipcRenderer.invoke('restart'),
  // The language the app speaks, asked as the page loads; and the player's choice of another.
  lang: (): Promise<string> => ipcRenderer.invoke('lang'),
  setLang: (code: string): Promise<void> => ipcRenderer.invoke('set-lang', code),
  langAsked: (keep: string | null): Promise<void> => ipcRenderer.invoke('lang-asked', keep),
  // The look of the whole app (M29): theme, accent and density, asked as the page loads; and the player's choices.
  look: (): Promise<Look> => ipcRenderer.invoke('look'),
  setTheme: (theme: string): Promise<void> => ipcRenderer.invoke('set-theme', theme),
  setAccent: (accent: string): Promise<void> => ipcRenderer.invoke('set-accent', accent),
  setDensity: (density: string): Promise<void> => ipcRenderer.invoke('set-density', density),
  newsSeen: (): Promise<void> => ipcRenderer.invoke('news-seen'),
  // A step bigger (1) or smaller (-1): Ctrl and the wheel.
  zoomBy: (by: 1 | -1): Promise<void> => ipcRenderer.invoke('zoom-by', by),
  // Shows the map to the other devices of the home network, or stops showing it.
  setLan: (on: boolean): Promise<void> => ipcRenderer.invoke('set-lan', on),
  setParticipate: (on: boolean): Promise<void> => ipcRenderer.invoke('set-participate', on),
  setShareAuction: (on: boolean): Promise<void> => ipcRenderer.invoke('set-share-auction', on),
  setFar: (on: boolean): Promise<void> => ipcRenderer.invoke('set-far', on),
  setUpdates: (on: boolean): Promise<void> => ipcRenderer.invoke('set-updates', on),
  setRoads: (on: boolean): Promise<void> => ipcRenderer.invoke('set-roads', on),
  // The Pause button: stops reading the game and asks the addon to stop drawing its strip, until Resume.
  setPause: (on: boolean): Promise<void> => ipcRenderer.invoke('set-pause', on),
  // NPCs, quests and items whose name answers what was typed.
  search: (typed: string): Promise<Found[]> => ipcRenderer.invoke('search', typed),
  // The way on foot between two points of a continent; null where there is none.
  walk: (ask: WalkAsk): Promise<WalkPath> => ipcRenderer.invoke('walk', ask),
  // The journey to a point without Shortest Path: its legs, or null where none leads there.
  plan: (ask: PlanAsk): Promise<PlanLeg[] | null> => ipcRenderer.invoke('plan', ask),
  // How many yards on foot from one point to each of many; null for those no way was found to.
  walkFar: (ask: FarAsk): Promise<Far> => ipcRenderer.invoke('walk-far', ask),
  walkTrack: (ask: TrackAsk): Promise<Floors> => ipcRenderer.invoke('walk-track', ask),
  // Marks a point in the game. Gives back the number of the send, or what went wrong.
  sendPin: (pin: Pin): Promise<{ seq: number } | { error: string }> => ipcRenderer.invoke('send-pin', pin),
  // My pins, all of them: the game draws the same points on its own map. taken: the marks set in
  // the game that are now among them, by the name the addon knows them by.
  sendMarks: (pins: Pin[], taken: string[]): Promise<void> => ipcRenderer.invoke('send-marks', pins, taken),
  // Has the game's arrow let go of the point it follows by itself.
  sendUnfollow: (): Promise<{ seq: number } | { error: string }> => ipcRenderer.invoke('send-unfollow'),
  // Sends the route to the game, or takes it away from it with false.
  sendRoute: (route: RouteNews | false): Promise<{ seq: number } | { error: string }> => ipcRenderer.invoke('send-route', route),
  // Moves the game on to a stop of the route it has.
  sendStep: (step: { t: number; at: number }): Promise<{ seq: number } | { error: string }> => ipcRenderer.invoke('send-step', step),
  // A command for the guide open in the game: a step on, back, skipped, gone to, another guide.
  sendGuide: (ask: GuideAsk): Promise<{ seq: number } | { error: string }> => ipcRenderer.invoke('send-guide', ask),
  // The journey planned without Shortest Path goes to the game, when it changed; false takes it away.
  sendTrip: (legs: PlanLeg[] | false): Promise<void> => ipcRenderer.invoke('send-trip', legs),
})
