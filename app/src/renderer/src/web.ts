// The same page in three places. In the app's own window the preload script has put window.twinmap
// there. In the browser of a phone on the home network nothing has: this file puts one there
// that hears the app on /events and asks it things on /call/<name> (main/lan.ts answers both).
// In the live demo of the site (M31) demo.ts puts one there that plays a recorded session.
import type { LinkSnapshot } from '../../shared/link'
import type { Look } from '../../shared/themes'
import type { ExtTold } from '../../shared/ext'
import { feedbackLink } from '../../shared/feedback'
import { pageOf } from '../../shared/setup'
import { t } from '../../shared/i18n'

/** The page runs in the app's own window, not in a browser on the home network. */
export const inApp = 'twinmap' in window

/** The page is the live demo of the site (built with npm run build:demo): no app and no game behind it. */
export const demo = import.meta.env.MODE === 'demo'

/** The language, the look and the map's choices are set on this page: in the app's own window and in the demo, not on a phone. */
export const chooses = inApp || demo

/** Where the map's files are asked for. The demo's lie beside its page, wherever the site puts it. */
export const TILES = inApp ? 'twinmap://tiles' : demo ? new URL('tiles', document.baseURI).href : '/tiles'

// No buttons of a window over the top row in a browser: the page may use its whole width.
if (!inApp) document.documentElement.classList.add('web')

/** Starts hearing the app, in a browser on the home network: called once the page is mounted. What the app tells a page as it
 *  connects (the setup, the map, the panels of other addons) is told once: to a page with no one listening yet it is lost. */
export let hear = (): void => {}

if (demo) await import('./demo')
else if (!inApp) {
  // The code that let this browser in is kept by it now: off the address bar, and out of what gets shared or saved.
  if (location.search) history.replaceState(null, '', location.pathname + location.hash)
  let events: EventSource | null = null
  const listeners: [channel: string, listener: (e: MessageEvent<string>) => void][] = []
  const listen = (channel: string, listener: (e: MessageEvent<string>) => void): void => {
    listeners.push([channel, listener])
    events?.addEventListener(channel, listener)
  }
  hear = () => {
    events = new EventSource('/events')
    for (const [channel, listener] of listeners) events.addEventListener(channel, listener)
  }
  const on =
    <T>(channel: string) =>
    (listener: (told: T) => void): void =>
      listen(channel, (e) => listener(JSON.parse(e.data) as T))
  // An app that does not answer (closed, or the phone left the house) gives what an empty answer would.
  const call =
    <T>(name: string, none: T) =>
    async (...args: unknown[]): Promise<T> => {
      try {
        const answer = await fetch(`/call/${name}`, { method: 'POST', body: JSON.stringify(args) })
        return answer.ok ? ((await answer.json()) as T) : none
      } catch {
        return none
      }
    }
  // Read when said, not now: the language is set after this file runs (main.ts).
  const unsent = {
    get error(): string {
      return t('app.web.noAnswer')
    },
  }
  // The times in what the game told are the computer's, and the page compares them with its own
  // clock (is the link lost, where is the arrow now): they are moved onto this browser's clock.
  // ponytail: how far ahead this clock is, by the news that took least to come; a clock set anew while the page is open is not followed
  let ahead = Infinity
  const onLink = (listener: (snapshot: LinkSnapshot) => void): void =>
    listen('link', ({ data, lastEventId }) => {
      const snapshot = JSON.parse(data) as LinkSnapshot
      ahead = Math.min(ahead, Date.now() - Number(lastEventId))
      const times = snapshot.state.updatedAt
      for (const section of Object.keys(times)) times[section]! += ahead
      if (snapshot.state.ahead !== undefined) snapshot.state.ahead -= ahead
      listener(snapshot)
    })
  window.twinmap = {
    onExt: (listener) =>
      listen('ext', ({ data, lastEventId }) => {
        ahead = Math.min(ahead, Date.now() - Number(lastEventId))
        listener({ ...(JSON.parse(data) as ExtTold), ahead })
      }),
    extSight: call('ext-sight', null),
    extTurn: call('ext-turn', undefined),
    extAct: call('ext-act', unsent),
    extChoose: call('ext-choose', undefined),
    onLink,
    onTiles: on('tiles'),
    onSetup: on('setup'),
    onQuests: on('quests'),
    questAreas: call('quest-areas', undefined),
    onKept: on('kept'),
    keep: call('keep', undefined),
    onSheets: on('sheets'),
    onRests: on('rests'),
    forgetSheet: call('forget-sheet', undefined),
    onLooks: () => {}, // Blizzard is asked on the computer
    askLook: () => Promise.resolve('noAnswer'),
    forgetLook: () => Promise.resolve(),
    onPortraits: on('portraits'),
    retakePortrait: call('retake-portrait', undefined),
    savePortrait: () => Promise.resolve(), // a browser downloads the picture by itself (Items.svelte)
    onTips: on('tips'),
    askTip: call('ask-tip', undefined),
    itemSources: call('item-sources', { sold: [], drops: [], found: [] }),
    bossDrops: call('boss-drops', { drops: [], many: [] }),
    onPrices: on('prices'),
    onPricesBeside: () => {}, // the houses beside stay on the computer (M26-F3)
    ahHouse: call('ah-house', undefined),
    ahAgain: call('ah-again', undefined),
    ahHistory: call('ah-history', {}),
    ahDayLows: call('ah-day-lows', null),
    onAlerts: on('alerts'),
    ahAlert: call('ah-alert', undefined),
    ahUnalert: call('ah-unalert', undefined),
    ahUndercut: call('ah-undercut', true),
    // What belongs to the computer stays on the computer.
    chooseGameFolder: () => Promise.resolve(t('app.web.chooseOnComputer')),
    openCurseForge: (addon?: string) => Promise.resolve(void window.open(pageOf(addon), '_blank', 'noopener')),
    openFeedback: (way, details) => {
      const link = feedbackLink(way, details)
      if (link) window.open(link, '_blank', 'noopener')
      return Promise.resolve()
    },
    setOnTop: () => Promise.resolve(),
    setZoom: () => Promise.resolve(),
    setWorkspaces: () => Promise.resolve(), // a phone shows the workspaces of the computer and keeps no change of its own
    // The Web panel's pages are kept on the computer; here a page opens in a tab of this browser.
    setWeb: () => Promise.resolve(),
    pickWebFile: () => Promise.resolve(null),
    openWebOutside: (url: string) => Promise.resolve(void window.open(url, '_blank', 'noopener')),
    setGpu: () => Promise.resolve(),
    restart: () => Promise.resolve(),
    lang: call('lang', 'enUS'),
    setLang: () => Promise.resolve(), // the language is chosen on the computer
    langAsked: () => Promise.resolve(),
    look: call<Look | null>('look', null),
    setTheme: () => Promise.resolve(), // the look is chosen on the computer
    setAccent: () => Promise.resolve(),
    setDensity: () => Promise.resolve(),
    newsSeen: () => Promise.resolve(),
    zoomBy: () => Promise.resolve(),
    setLan: () => Promise.resolve(),
    setParticipate: () => Promise.resolve(),
    setShareAuction: () => Promise.resolve(),
    setFar: () => Promise.resolve(),
    setUpdates: () => Promise.resolve(),
    setRoads: () => Promise.resolve(), // chosen on the computer, which finds the ways
    setPause: call('set-pause', undefined),
    drawn: () => {},
    onUpdate: () => {}, // the app updates itself on its computer, never from here
    retryTiles: call('retry-tiles', undefined),
    sendFeedback: (...args: unknown[]) => call<string | null>('send-feedback', t('app.web.noAnswer'))(...args),
    readLog: call('read-log', ''),
    search: call('search', []),
    walk: call('walk', null),
    plan: call('plan', null),
    walkFar: call('walk-far', []),
    walkTrack: call('walk-track', null),
    sendPin: call('send-pin', unsent),
    sendMarks: call('send-marks', undefined),
    sendUnfollow: call('send-unfollow', unsent),
    sendRoute: call('send-route', unsent),
    sendStep: call('send-step', unsent),
    sendGuide: call('send-guide', unsent),
    sendTrip: () => Promise.resolve(), // the window on the computer sends the journey, not a phone's map as well
  }
}
