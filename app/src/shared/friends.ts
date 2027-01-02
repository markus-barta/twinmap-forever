// The friends online in Forever (M38-F4), as the addon tells them (addon/TwinmapForever/Friends.lua).

export interface Friend {
  name: string
  /** The game's word for the class: "MAGE". */
  cls?: string
  level?: number
  /** As the game names it, in its language. */
  zone?: string
  state?: 'away' | 'busy'
}

const text = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)

/** The friends of a "friends" section, each name once; null when nothing was told. */
export function friendsFrom(section: unknown): Friend[] | null {
  const list = (section as { list?: unknown } | null | undefined)?.list
  if (!Array.isArray(list)) return null
  const all = new Map<string, Friend>()
  for (const entry of list as unknown[]) {
    const { n, c, v, z, s } = (typeof entry === 'object' && entry ? entry : {}) as Record<string, unknown>
    const name = text(n), cls = text(c), zone = text(z), state = s === 'A' ? 'away' : s === 'B' ? 'busy' : undefined
    if (name) all.set(name, { name, ...(cls && { cls }), ...(Number.isInteger(v) && (v as number) > 0 && { level: v as number }), ...(zone && { zone }), ...(state && { state }) })
  }
  return [...all.values()]
}
