// After how many seconds a map moved away by hand goes back to the character and follows it again; 0: never. Chosen in
// Settings > Appearance > Map (renderer/src/follow.svelte.ts).
export const RETURNS = [10, 30, 60, 0] as const
export type Return = (typeof RETURNS)[number]

/** The choice kept, or the first one where nothing was ever chosen. */
export function returnFrom(kept: string | null): Return {
  return RETURNS.find((s) => String(s) === kept) ?? RETURNS[0]
}
