// What the app keeps for every screen that shows it, its own window and a phone on the home
// network alike: the route, My pins and the shopping lists (M10-F4), the searches and favorites of the Auction House (M26-F8),
// and which routes of other addons were taken already (addon-route.ts). One copy, held by the main process and written to a file;
// a screen that changes one tells the app, and the app tells every screen.
// The route and My pins are of the character in the game: each keeps its own, by the same name the sheet uses. The shopping
// lists and the Auction House stay for the whole account. Until a character is known, the copy is the one kept before.
import { askedFrom, type Asked } from './addon-route'
import { ahKeptFrom, type AhKept } from './ah-kept'
import { noRoute, routeFrom, type Route } from './route'
import { savedFrom, type SavedPin } from './saved'
import { shoppingFrom, type ShoppingLists } from './shopping'

export interface Kept {
  /** null: never kept yet. The app's own window then hands over what it kept by itself before this was shared. */
  route: Route | null
  pins: SavedPin[] | null
  shopping: ShoppingLists | null
  auction: AhKept | null
  asked: Asked | null
}

export type KeptKey = keyof Kept

/** The route and My pins of one character. */
export interface KeptMine {
  route: Route | null
  pins: SavedPin[] | null
}

/** What kept.json holds: the copy in sight, whose it is once a character was seen, and each character's own. */
export interface KeptBook {
  kept: Kept
  /** The character whose route and pins are in sight; null until one is heard. */
  who: string | null
  by: Record<string, KeptMine>
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** What was kept, as a file or a screen gives it, checked. Whatever is not readable was never kept. */
export function keptFrom(read: unknown): Kept {
  const { route, pins, shopping, auction, asked } = (typeof read === 'object' && read ? read : {}) as Record<string, unknown>
  return {
    route: typeof route === 'object' && route ? routeFrom(JSON.stringify(route)) : null,
    pins: Array.isArray(pins) ? savedFrom(JSON.stringify(pins)) : null,
    shopping: typeof shopping === 'object' && shopping ? shoppingFrom(JSON.stringify(shopping)) : null,
    auction: typeof auction === 'object' && auction ? ahKeptFrom(JSON.stringify(auction)) : null,
    asked: typeof asked === 'object' && asked ? askedFrom(JSON.stringify(asked)) : null,
  }
}

/** The same with one of them changed by a screen. Something that is neither changes nothing. */
export function keep(kept: Kept, key: unknown, value: unknown): Kept {
  if (key === 'route') return { ...kept, route: routeFrom(JSON.stringify(value ?? null)) }
  if (key === 'pins') return { ...kept, pins: savedFrom(JSON.stringify(value ?? null)) }
  if (key === 'shopping') return { ...kept, shopping: shoppingFrom(JSON.stringify(value ?? null)) }
  if (key === 'asked') return { ...kept, asked: askedFrom(JSON.stringify(value ?? null)) }
  if (key === 'auction') return { ...kept, auction: ahKeptFrom(JSON.stringify(value ?? null)) }
  return kept
}

const mineFrom = (read: unknown): KeptMine => {
  const one = keptFrom(read)
  return { route: one.route, pins: one.pins }
}

/** The file as it was kept, checked: an older file has one route and one set of pins for the account. */
export function keptBookFrom(read: unknown): KeptBook {
  const kept = keptFrom(read)
  const who = isObject(read) && typeof read.who === 'string' && read.who ? read.who : null
  const by: Record<string, KeptMine> = {}
  if (isObject(read) && isObject(read.by)) {
    for (const [key, mine] of Object.entries(read.by)) {
      if (key) by[key] = mineFrom(mine)
    }
  }
  return { kept, who, by }
}

/** The file as it is written. Until a character is known it is the copy alone, as before. */
export function keptBookOut(book: KeptBook): Record<string, unknown> {
  return { ...book.kept, ...(book.who ? { who: book.who, by: book.by } : {}) }
}

/** The book with this character's route and pins in the copy a screen changes. */
export function keptMine(book: KeptBook): KeptBook {
  if (!book.who) return book
  return { ...book, by: { ...book.by, [book.who]: { route: book.kept.route, pins: book.kept.pins } } }
}

/**
 * The book with this character in sight. The same character again changes nothing. The first character seen takes
 * what was kept for the account. Another character takes its own copy, or an empty route and pin list.
 */
export function keptFor(book: KeptBook, who: string): KeptBook {
  if (!who || book.who === who) return book
  if (!book.who) {
    const mine = book.by[who] ?? { route: book.kept.route, pins: book.kept.pins }
    return { kept: { ...book.kept, route: mine.route, pins: mine.pins }, who, by: { ...book.by, [who]: mine } }
  }
  const by = { ...book.by, [book.who]: { route: book.kept.route, pins: book.kept.pins } }
  const mine = by[who] ?? { route: noRoute(), pins: [] }
  return { kept: { ...book.kept, route: mine.route, pins: mine.pins }, who, by: { ...by, [who]: mine } }
}
