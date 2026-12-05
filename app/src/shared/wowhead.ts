// Open on Wowhead (M28-F3): the page of a quest, an NPC, an object or an item in the Forever section of Wowhead, which has
// Forever's own content too (Zephras Isle). The numbers are those of the game and of QuestieDB, the same Wowhead uses.

/** What a page of Wowhead is about, by the word its address uses, and its number. */
export type Wowhead = { kind: 'quest' | 'npc' | 'object' | 'item'; id: number }

/** The address of its page in the Forever section. */
export const wowheadUrl = ({ kind, id }: Wowhead): string => `https://www.wowhead.com/forever/${kind}=${id}`

/** A thing of the map for Wowhead, or nothing: only a whole positive number makes a page. */
export const wowheadOf = (kind: Wowhead['kind'], id: unknown): Wowhead | undefined => (Number.isInteger(id) && (id as number) > 0 ? { kind, id: id as number } : undefined)
