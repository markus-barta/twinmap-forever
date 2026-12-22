// Which recorded session the live demo plays for the visitor's own character (M32-F6): one of its side and near its level.
// Castor's (demo.json) is the Alliance's up to level 20, and the one for whoever has none here: a side not told, or a file
// that does not come. The files lie beside the page (scripts/demo-site.js), and their names say nothing of the character.
export const RUNS = ['horde-20', 'alliance-40', 'horde-40', 'alliance-60', 'horde-60'] as const
export type Run = (typeof RUNS)[number]

/** The session for a character, null for Castor's. A level at the edge is of the lower one: 20 and 40. */
export function runFor(char: { side?: string; level?: number }): Run | null {
  const side = { A: 'alliance', H: 'horde' }[char.side ?? ''], level = char.level ?? 0
  const run = `${side}-${level <= 20 ? 20 : level <= 40 ? 40 : 60}`
  return RUNS.find((r) => r === run) ?? null
}
