// Open on Wowhead (M28-F3): the page of a thing of the map, of a quest or of an item opens in the Web panel of the
// workspace open, its tab brought in front; without one, a Web panel is added first, where Add panel puts it (M28-F6, asked
// by Catubba). On a phone, in a new tab of the browser.
import { wowheadUrl, type Wowhead } from '../../shared/wowhead'
import { add, front, frame } from './frame.svelte'
import { inApp } from './web'

/** An address asked of the Web panel: n goes up with each ask, so the same address asked again opens again. */
export const webAsked = $state({ url: '', n: 0 })

export function openWowhead(page: Wowhead): void {
  const url = wowheadUrl(page)
  if (inApp && frame.spaces.length) {
    if (frame.missing.includes('web')) add('web')
    front('web')
    webAsked.url = url
    webAsked.n++
  } else void window.twinmap.openWebOutside(url)
}
