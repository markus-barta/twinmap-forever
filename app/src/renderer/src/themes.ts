// The themes there are (M29, shared/themes.ts): the default, then one for each file of themes/, which is loaded with the
// page and counts only while <html> carries its name. A theme the page has not got (a phone on an older page, a name
// from a newer app) is shown as the default.
import { accentOf, DEFAULT_THEME, densityOf, FACTION_ACCENTS, readable, themeOf, type Look } from '../../shared/themes'

const files = import.meta.glob('./themes/*.css', { eager: true })
// The picture of each theme for its card in Settings (themes/<name>.webp, made by design/themes/minis.js): an address
// only, the picture itself loaded when the card is drawn.
const pictures = import.meta.glob<string>('./themes/*.webp', { eager: true, query: '?url', import: 'default' })
const nameOf = (file: string): string => file.slice('./themes/'.length, file.lastIndexOf('.'))

/** Every theme, the default first. */
export const THEMES = [DEFAULT_THEME, ...Object.keys(files).map(nameOf).sort()]

/** The picture of a theme's card, by its name. */
export const THEME_PICTURES: Record<string, string> = Object.fromEntries(Object.entries(pictures).map(([file, url]) => [nameOf(file), url]))

/** A theme's name as the player reads it: a name, the same in every language. */
export const themeName = (theme: string): string => theme.charAt(0).toUpperCase() + theme.slice(1)

// Each is written on <html> only when it is another: the same written again would still have the page's style looked
// at anew.
const set = (name: string, value: string): void => {
  const root = document.documentElement
  if (root.getAttribute(name) !== value) root.setAttribute(name, value)
}

/** The whole page in a theme, at once. */
export function showTheme(asked: unknown): void {
  const theme = themeOf(asked)
  set('data-theme', THEMES.includes(theme) ? theme : DEFAULT_THEME)
  paintAccent() // the accent is made readable on this theme's ground
}

// The accent asked for, and what the character shown has for it: its side and the colour of its class (App.svelte).
let accentAsked = 'theme',
  who: { side?: 'A' | 'H'; color?: string } = {}

// The accent over the theme's (M29-F6): --accent on <html> itself, which every theme draws its accent with (Twinmap's
// gold is made of it), readable on the theme's ground; none for the theme's own, or a side or class not known yet.
function paintAccent(): void {
  const root = document.documentElement
  const want = accentAsked === 'faction' ? who.side && FACTION_ACCENTS[who.side] : accentAsked === 'class' ? who.color : accentAsked === 'theme' ? undefined : accentAsked
  const ground = want ? getComputedStyle(root).getPropertyValue('--stone-900').trim() : ''
  const colour = want && /^#[0-9a-f]{6}$/i.test(want) ? readable(want.toLowerCase(), ground) : ''
  if (root.style.getPropertyValue('--accent') === colour) return
  if (colour) root.style.setProperty('--accent', colour)
  else root.style.removeProperty('--accent')
}

/** The whole look at once: theme, accent and density, as the app keeps them. */
export function showLook(look: Partial<Look> | null | undefined): void {
  set('data-density', densityOf(look?.density))
  accentAsked = accentOf(look?.accent)
  showTheme(look?.theme)
}

/** The character shown changed: an accent of its side or class follows it. */
export function showWho(side: 'A' | 'H' | undefined, color: string | undefined): void {
  if (who.side === side && who.color === color) return
  who = { side, color }
  paintAccent()
}
