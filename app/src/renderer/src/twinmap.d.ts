import type { LinkSnapshot } from '../../shared/link'
import type { QuestsStatus } from '../../shared/quests'
import type { RouteNews } from '../../shared/route'
import type { Found } from '../../shared/search'
import type { Pin } from '../../shared/send'
import type { SetupStatus } from '../../shared/setup'
import type { TilesStatus } from '../../shared/tiles-status'

// What the preload script puts on the window.
declare global {
  interface Window {
    twinmap: {
      onLink: (listener: (snapshot: LinkSnapshot) => void) => void
      onTiles: (listener: (status: TilesStatus) => void) => void
      onSetup: (listener: (status: SetupStatus) => void) => void
      onQuests: (listener: (status: QuestsStatus) => void) => void
      questAreas: (on: boolean) => Promise<void>
      onExt: (listener: (told: import('../../shared/ext').ExtTold) => void) => void
      extSight: (ids: string[], maps?: number[]) => Promise<import('../../shared/ext').ExtTold | null>
      extTurn: (addon: string, on: boolean) => Promise<void>
      extAct: (click: { id: string; k: string; on?: boolean; r?: string }) => Promise<{ seq: number; t: number } | { error: string }>
      extChoose: (feed: string, on: boolean) => Promise<void>
      onKept: (listener: (kept: import('../../shared/kept').Kept) => void) => void
      keep: (key: import('../../shared/kept').KeptKey, value: unknown) => Promise<void>
      onSheets: (listener: (sheets: import('../../shared/sheet').Sheets) => void) => void
      onRests: (listener: (rests: import('../../shared/rested').Rests) => void) => void
      forgetSheet: (key: string) => Promise<void>
      onLooks: (listener: (looks: import('../../shared/player-look').KeptLooks) => void) => void
      askLook: (key: string, region: string) => Promise<import('../../shared/player-look').LookFailure | null>
      forgetLook: (key: string) => Promise<void>
      onPortraits: (listener: (told: import('../../shared/portrait').PortraitsTold) => void) => void
      retakePortrait: (key: string | null) => Promise<void>
      savePortrait: (key: string) => Promise<void>
      onTips: (listener: (tips: import('../../shared/tips').Tips) => void) => void
      askTip: (key: string) => Promise<void>
      itemSources: (item: number) => Promise<import('../../shared/tips').ItemSources>
      bossDrops: (npc: number, items: number[]) => Promise<import('../../shared/loot').BossDrops>
      onPrices: (listener: (told: import('../../shared/ah').PricesTold) => void) => void
      onPricesBeside: (listener: (i: number, told: import('../../shared/ah').PricesTold) => void) => void
      ahHouse: (region: string, house: number, beside: number[]) => Promise<void>
      ahAgain: () => Promise<void>
      ahHistory: (keys: string[], days: number, beside?: number) => Promise<Record<string, import('../../shared/ah').History>>
      ahDayLows: () => Promise<import('../../shared/ah').DayLows | null>
      onAlerts: (listener: (alerts: import('../../shared/ah').Alert[]) => void) => void
      ahAlert: (alert: Omit<import('../../shared/ah').Alert, 't' | 'met' | 'at' | 'away'>) => Promise<void>
      ahUnalert: (t: number) => Promise<void>
      ahUndercut: (on?: boolean) => Promise<boolean>
      onUpdate: (listener: (updating: import('../../main/update').Updating) => void) => void
      chooseGameFolder: () => Promise<string | null>
      openCurseForge: (addon?: import('../../shared/setup').Optional) => Promise<void>
      openFeedback: (way: import('../../shared/feedback').FeedbackWay, details: string) => Promise<void>
      sendFeedback: (sent: import('../../shared/feedback').FeedbackSent) => Promise<string | null>
      readLog: () => Promise<string>
      retryTiles: () => Promise<void>
      drawn: () => void
      setOnTop: (on: boolean) => Promise<void>
      setZoom: (zoom: number) => Promise<void>
      setWorkspaces: (kept: import('../../shared/workspaces').Workspaces) => Promise<void>
      setWeb: (kept: import('../../shared/web-pages').WebKept) => Promise<void>
      pickWebFile: () => Promise<string | null>
      openWebOutside: (url: string) => Promise<void>
      setGpu: (on: boolean) => Promise<void>
      restart: () => Promise<void>
      lang: () => Promise<string>
      setLang: (code: string) => Promise<void>
      langAsked: (keep: string | null) => Promise<void>
      look: () => Promise<import('../../shared/themes').Look | null>
      setTheme: (theme: string) => Promise<void>
      setAccent: (accent: string) => Promise<void>
      setDensity: (density: string) => Promise<void>
      newsSeen: () => Promise<void>
      zoomBy: (by: 1 | -1) => Promise<void>
      setLan: (on: boolean) => Promise<void>
      setParticipate: (on: boolean) => Promise<void>
      setShareAuction: (on: boolean) => Promise<void>
      setFar: (on: boolean) => Promise<void>
      setUpdates: (on: boolean) => Promise<void>
      setRoads: (on: boolean) => Promise<void>
      setPause: (on: boolean) => Promise<void>
      search: (typed: string) => Promise<Found[]>
      walk: (ask: import('../../shared/walk').WalkAsk) => Promise<import('../../shared/walk').WalkPath>
      plan: (ask: import('../../shared/plan').PlanAsk) => Promise<import('../../shared/plan').PlanLeg[] | null>
      walkFar: (ask: import('../../shared/walk').FarAsk) => Promise<import('../../shared/walk').Far>
      walkTrack: (ask: import('../../shared/walk').TrackAsk) => Promise<import('../../shared/walk').Floors>
      sendPin: (pin: Pin) => Promise<{ seq: number } | { error: string }>
      sendMarks: (pins: Pin[], taken: string[]) => Promise<void>
      sendUnfollow: () => Promise<{ seq: number } | { error: string }>
      sendRoute: (route: RouteNews | false) => Promise<{ seq: number } | { error: string }>
      sendTrip: (legs: import('../../shared/plan').PlanLeg[] | false) => Promise<void>
      sendStep: (step: { t: number; at: number }) => Promise<{ seq: number } | { error: string }>
      sendGuide: (ask: import('../../shared/guide').GuideAsk) => Promise<{ seq: number } | { error: string }>
    }
  }
}
