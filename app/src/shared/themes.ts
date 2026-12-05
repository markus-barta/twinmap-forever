// The look of the whole app (M29): Twinmap, as ui.css makes it, and each other theme a file of renderer/src/themes/ named
// after it, which sets the variables of ui.css (and any rule of its own) under :root[data-theme='<its name>']. The map is
// not the theme's (M21): the variables --game-* and --map-* stay as they are. Over any theme, the player's accent and
// density (M29-F6).

/** The theme of a player who never chose one: the app as it has always looked. */
export const DEFAULT_THEME = 'twinmap'

/** A theme's name as it is kept and told: small letters, figures and dashes; anything else is the default. */
export const themeOf = (asked: unknown): string => (typeof asked === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(asked) ? asked : DEFAULT_THEME)

/** The accent over the theme's: its own ('theme'), the side of the character shown, its class, or a colour '#rrggbb'. */
export const accentOf = (asked: unknown): string =>
  asked === 'faction' || asked === 'class' ? asked : typeof asked === 'string' && /^#[0-9a-f]{6}$/i.test(asked) ? asked.toLowerCase() : 'theme'

export type Density = 'normal' | 'compact'
/** Normal, or compact: lower rows, titles and items of the menus, so a panel shows more of them. */
export const densityOf = (asked: unknown): Density => (asked === 'compact' ? 'compact' : 'normal')

/** The theme, the accent and the density, as the page asks them before it draws itself. */
export interface Look {
  theme: string
  accent: string
  density: Density
}

/** The accents of the two sides (as EllesmereUI has them), by the side's letter (shared/ah.ts sideOfRace). */
export const FACTION_ACCENTS = { A: '#3fa7ff', H: '#ff5a1f' } as const
/** The colours offered at once in Settings, after the theme's, the side's and the class's. */
export const ACCENT_SWATCHES = ['#dca77f', '#0cd29d', '#3fa7ff', '#ff5a1f', '#7841c8', '#f4efe8']

const channels = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const luminance = (hex: string): number => {
  const [r, g, b] = channels(hex).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
/** How far apart two colours read (WCAG 2), 1 to 21. */
export const contrast = (a: string, b: string): number => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x! + 0.05) / (y! + 0.05)
}

/**
 * The accent as it is drawn on the theme's ground: the colour itself when titles in it read (4.5 to 1, AA), else the
 * same colour mixed with white, a twentieth at a time, until they do. A colour that is not '#rrggbb' is left as it is.
 */
export function readable(colour: string, ground: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(colour) || !/^#[0-9a-f]{6}$/i.test(ground)) return colour
  const base = channels(colour)
  for (let step = 0; step <= 20; step++) {
    const mixed = '#' + base.map((v) => Math.round(v + ((255 - v) * step) / 20).toString(16).padStart(2, '0')).join('')
    if (contrast(mixed, ground) >= 4.5) return mixed
  }
  return '#ffffff'
}
