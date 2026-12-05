// The Web panel (M28): a page the player keeps at hand while playing, an address on the web or a page or PDF on the PC,
// shown in a webview that knows nothing of Twinmap. The pages the player saved, and the one open last, are kept in
// settings.json by the app on the computer; a phone on the home network sees the saved ones on the web only.

/** A page saved by the player: its name as shown in the menu, and where it is. */
export type WebPage = { name: string; url: string }

/** What is kept of the Web panel: the pages saved, in the order they were saved; the pages of its tabs and the one in
 * front (M28-F6); the address open last (the only one kept before the tabs, read when there are none). */
export type WebKept = { pages: WebPage[]; tabs?: string[]; active?: number; last?: string }

/** The session of the Web panel's webview: its cookies and storage, apart from the app's. */
export const WEB_PARTITION = 'persist:web'

/** At most this many pages saved; a name at most this long. */
export const PAGES_MOST = 50
/** At most this many tabs in the Web panel: a webview each, all alive. */
export const TABS_MOST = 8
export const PAGE_NAME_MOST = 80

/** The only ways in: the web, and files on the PC. */
const SCHEMES = new Set(['https:', 'http:', 'file:'])

/** An address the Web panel may open: an http, https or file URL, as the URL parser writes it; null for anything else. */
export function webUrl(text: unknown): string | null {
  if (typeof text !== 'string' || text.length > 4096) return null
  try {
    const url = new URL(text)
    return SCHEMES.has(url.protocol) && (url.protocol === 'file:' || url.hostname) ? url.href : null
  } catch {
    return null
  }
}

/** What the player typed in the address field, as an address: "wowhead.com/forever" is https; a path of Windows is a file. */
export function typedUrl(typed: string): string | null {
  const text = typed.trim()
  if (!text) return null
  if (/^[a-z]:[\\/]/i.test(text)) return webUrl('file:///' + text.replace(/\\/g, '/'))
  if (/^[a-z][a-z\d+.-]*:/i.test(text) && !/^[^:/]+:\d+(\/|$)/.test(text)) return webUrl(text)
  return /^[^\s/]+\.[^\s/]+/.test(text) || /^localhost(:\d+)?(\/|$)/.test(text) ? webUrl('https://' + text) : null
}

/** What a saved page is, for the menu: a PDF or a page on the PC, or a site on the web (its host). */
export type PageKind = { kind: 'pdf' | 'page' } | { kind: 'web'; host: string }
export function kindOf(url: string): PageKind {
  const parsed = new URL(url)
  if (parsed.protocol !== 'file:') return { kind: 'web', host: parsed.hostname.replace(/^www\./, '') }
  return { kind: /\.pdf$/i.test(parsed.pathname) ? 'pdf' : 'page' }
}

/** The name a page is saved with: its title, else the file's name or the site, cut short. */
export function nameFor(url: string, title?: string): string {
  const named = title?.trim()
  if (named) return named.slice(0, PAGE_NAME_MOST)
  const parsed = new URL(url)
  const name = parsed.protocol === 'file:' ? decodeURIComponent(parsed.pathname.split('/').pop() ?? '') : parsed.hostname.replace(/^www\./, '')
  return (name || url).slice(0, PAGE_NAME_MOST)
}

/** What was kept, read back: pages with a name and an address the panel may open, the last address if it is one; undefined for nothing. */
export function webKeptOf(read: unknown): WebKept | undefined {
  if (typeof read !== 'object' || !read) return undefined
  const { pages, last, tabs, active } = read as Record<string, unknown>
  const kept: WebPage[] = []
  for (const page of Array.isArray(pages) ? pages : []) {
    const { name, url } = (page ?? {}) as Record<string, unknown>
    const at = webUrl(url)
    if (at && typeof name === 'string' && name.trim() && !kept.some((p) => p.url === at)) kept.push({ name: name.trim().slice(0, PAGE_NAME_MOST), url: at })
  }
  const lastAt = webUrl(last)
  const open = (Array.isArray(tabs) ? tabs : []).map(webUrl).filter((url): url is string => !!url).slice(0, TABS_MOST)
  if (!kept.length && !lastAt && !open.length) return undefined
  const front = Number.isInteger(active) && (active as number) >= 0 && (active as number) < open.length ? (active as number) : 0
  return { pages: kept.slice(0, PAGES_MOST), ...(open.length ? { tabs: open, active: front } : {}), ...(lastAt ? { last: lastAt } : {}) }
}

/** The pages a phone may open: those on the web, not those on the PC. */
export const onTheWeb = (pages: WebPage[]): WebPage[] => pages.filter((p) => !p.url.startsWith('file:'))
