// The auction house of the live demo (M32-F7), on the page's side: the prices run in the demo's worker (demo-worker.ts), the
// alerts here, both with the app's own code. The house on show is asked for only once a panel of the auction is in sight,
// and no more once another character is chosen. This browser keeps the alerts the visitor sets, never a price and never the
// name of the character: the one on show is put on them as they are told (what the site's privacy page says).
import { startAlerts } from '../../main/alerts'
import { houseNumber, type Alert, type DayLows, type History, type House, type Listing, type PricesTold } from '../../shared/ah'
import { langNow } from '../../shared/i18n'
import { demoAh } from './demo-ah'

const KEPT = 'demo-alerts'
const NOBODY = '-' // an alert is somebody's (alertFrom): kept as this

/** work: asks the worker. tell: a channel of window.twinmap. toGame: said when a met alert would go to the game; none set here does. */
export function startAuction(work: (call: string, args: unknown[]) => Promise<{ answer?: unknown; none?: true }>, tell: (channel: 'prices' | 'alerts', told: unknown) => void, toGame: () => void) {
  let house: House | null = null, who: string | null = null
  let asked = '' // the house the worker keeps up to date, none before the first
  let listing: Listing | null = null
  const ask = async <T>(call: string, args: unknown[], none: T): Promise<T> => {
    const out = await work(call, args)
    return out.none ? none : (out.answer as T)
  }

  const alerts = startAlerts(KEPT, () => tellAlerts(), (parts) => Object.values(parts).some(Boolean) && toGame(), Date.now, {
    read: (key) => localStorage.getItem(key) ?? '',
    write: (key, text) => localStorage.setItem(key, JSON.stringify((JSON.parse(text) as Alert[]).map((a) => ({ ...a, at: null })))), // at: a price of Blizzard's
  })
  // Those of the house on show, as the character's own: with Castor none.
  function tellAlerts(): void {
    tell('alerts', house && who ? alerts.all().filter((a) => a.region === house!.region && a.house === houseNumber(house!)).map((a) => ({ ...a, who })) : [])
  }

  demoAh.show = (next, inSight, name) => {
    const key = next ? `${next.region}-${houseNumber(next)}` : ''
    if (name !== who || key !== (house ? `${house.region}-${houseNumber(house)}` : '')) {
      house = next
      who = name
      tellAlerts()
    }
    if (key === asked) return
    if (next && inSight) {
      asked = key
      void work('ah-house', [next.region, houseNumber(next), langNow()])
    } else if (asked) {
      asked = ''
      void work('ah-house', [null])
    }
  }

  return {
    /** What the worker tells by itself ({ prices }). */
    prices(told: PricesTold): void {
      listing = told.listing
      tell('prices', told)
      alerts.check(listing)
    },
    /** The auction's part of window.twinmap. */
    calls: {
      ahHouse: () => Promise.resolve(), // the panels say it (demoAh.show): the app asks at once, wherever its window is
      ahAgain: () => ask<void>('ah-again', [], undefined),
      ahHistory: (keys: string[], days: number) => ask<Record<string, History>>('ah-history', [keys, days], {}),
      ahDayLows: () => ask<DayLows | null>('ah-day-lows', [], null),
      ahAlert: (alert: object) => Promise.resolve(alerts.set({ ...alert, who: NOBODY, game: false }, listing)),
      ahUnalert: (t: number) => Promise.resolve(alerts.remove(t)),
      ahUndercut: () => Promise.resolve(false),
    },
  }
}
