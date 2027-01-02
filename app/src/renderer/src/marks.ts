// The pins of the map and the glyphs of the interface, drawn by us: no icon of the game is used.
// A pin tells its layer by its shape and its meaning by its colour, with a black outline of 1.5 px
// so it reads on grass, sand and snow alike. Their colours are in look.ts, with the arrow's.
import { ARROW, COLOURS as C } from './look'

const EDGE = `stroke="${C.edge}" stroke-width="1.5" stroke-linejoin="round"`
const DRAWN = `fill="none" stroke="${C.edge}" stroke-linecap="round" stroke-linejoin="round"` // the ! and the ? on a quest disc
// A sword, on a square of 22: for who deals damage in a group, and for a creature to slay.
const SWORD = `<path d="M17 5 16.200 8.600 10 14.800 8.200 13Z"/><path d="M6.400 11.200 10.800 15.600M8 14l-2.600 2.600" fill="none" stroke="${C.edge}" stroke-width="2" stroke-linecap="round"/>`
// The skull of a boss, on a square of 22.
const SKULL = `<path d="M11 4.3c-3.5 0-5.9 2.3-5.9 5.4 0 1.8.8 3.1 2 4v2.300c0 .6.5 1 1 1h5.800c.5 0 1-.4 1-1v-2.300c1.200-.9 2-2.200 2-4 0-3.100-2.400-5.400-5.900-5.400Z" fill="${C.text}" stroke="${C.edge}" stroke-width="1.1" stroke-linejoin="round"/><circle cx="8.700" cy="10.100" r="1.600"/><circle cx="13.300" cy="10.100" r="1.600"/><path d="M11 12.100l-.9 1.700h1.800Z"/><path d="M9.700 15.300v1.700M11 15.300v1.700M12.300 15.300v1.700" fill="none" stroke="${C.edge}" stroke-width=".9"/>`
const task = `<circle cx="9" cy="9" r="8.25" fill="${C.objective}" ${EDGE}/>` // the disc of an objective
const inTask = (drawn: string): string => `${task}<g transform="scale(1.125)">${drawn}</g>` // its sign is drawn on a square of 16
/** The skull of a boss by itself, for one without a portrait. */
export const skull = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="3 2 16 18" height="20" aria-hidden="true">${SKULL}</svg>`
// The character's arrow, in a colour of the player's choosing (Settings > Appearance).
const arrowIn = (colour: string): string => `<path d="M14 1.2 23.3 24.5 14 18.7 4.7 24.5Z" fill="${colour}" ${EDGE} stroke-width="1.9"/>`
// An open book, on a square of 24.
const BOOK = (pages: string): string => `<g fill="${pages}" stroke="${C.edge}" stroke-linejoin="round"><path d="M12 7.800C10 6.200 7 6 4.600 6.800v9.800C7 15.800 10 16 12 17.600Z"/><path d="M12 7.800c2-1.600 5-1.800 7.400-1v9.800c-2.400-.8-5.400-.6-7.400 1Z"/></g>`
const disc = (fill: string): string => `<circle cx="10" cy="10" r="9.25" fill="${fill}" ${EDGE}/>`
const TAKE = `<path d="M10 4.9v6.4" ${DRAWN} stroke-width="2.5"/><circle cx="10" cy="15" r="1.45"/>` // the !
const HAND_IN = `<path d="M7.2 8a2.8 2.8 0 1 1 4.3 2.4c-1 .6-1.5 1.1-1.5 2.1" ${DRAWN} stroke-width="2.2"/><circle cx="10" cy="15.5" r="1.35"/>` // the ?

/** Each pin: its size on the map in px, and what is inside its svg (a square of that size). */
const DRAWINGS = {
  // A quest to pick up.
  quest: [20, disc(C.quest) + TAKE],
  // A quest to hand in.
  turnin: [20, disc(C.quest) + HAND_IN],
  // The same of a dungeon or a raid.
  questDungeon: [20, disc(C.questDungeon) + TAKE],
  turninDungeon: [20, disc(C.questDungeon) + HAND_IN],
  // Where an objective still open is found, when what it asks for is not known.
  objective: [9, `<circle cx="4.5" cy="4.5" r="3.75" fill="${C.objective}" ${EDGE}/>`],
  // The same, by what it asks for: a sword to slay, a pouch to loot, a cog for an object to
  // use, a speech bubble to talk, a star for something to see happen.
  slay: [18, inTask(`<g transform="translate(-1.2 -1) scale(.84)">${SWORD}</g>`)],
  loot: [18, inTask(`<path d="M6 3.2h4l-1 2.3c2.9 1.4 3.6 7.3-1 7.3s-3.9-5.9-1-7.3Z"/>`)],
  object: [18, inTask(`<circle cx="8" cy="8" r="3.900" fill="none" stroke="${C.edge}" stroke-width="2" stroke-dasharray="1.530 1.530"/><circle cx="8" cy="8" r="2.200" fill="none" stroke="${C.edge}" stroke-width="1.500"/>`)],
  talk: [18, inTask(`<path d="M4.200 4.600h7.600v5h-3.500L6 12v-2.400H4.200Z"/>`)],
  event: [18, inTask(`<path d="M8 3.300 9.200 6.800 12.700 8 9.200 9.200 8 12.700 6.800 9.200 3.300 8 6.800 6.800Z"/>`)],
  // Flight, inn, vendor, trainer, bank: the word beside it says which.
  service: [14, `<rect x=".75" y=".75" width="12.5" height="12.5" fill="${C.service}" ${EDGE}/>`],
  // Ore and herbs.
  resource: [12, `<path d="M6 .9 11.1 6 6 11.1.9 6Z" fill="${C.resource}" ${EDGE}/>`],
  // A boss of a dungeon: a skull on a dark red disc.
  boss: [22, `<circle cx="11" cy="11" r="10.25" fill="${C.boss}" ${EDGE}/>${SKULL}`],
  // A boss already killed: the disc gone dark, the skull dim, a red cut across it.
  slain: [22, `<circle cx="11" cy="11" r="10.25" fill="${C.slain}" ${EDGE}/><g opacity=".45">${SKULL}</g><path d="M4.500 16.500 17.500 5.500" fill="none" stroke="${C.edge}" stroke-width="4.200" stroke-linecap="round"/><path d="M4.500 16.500 17.500 5.500" fill="none" stroke="${C.struck}" stroke-width="2.200" stroke-linecap="round"/>`],
  // A boss that is not there in every run: the same disc and skull in a silver ring, the ring the game puts round a rare's portrait.
  rareBoss: [26, `<circle cx="13" cy="13" r="12.25" fill="${C.rareRing}" ${EDGE}/><circle cx="13" cy="13" r="9.4" fill="${C.boss}" stroke="${C.edge}" stroke-width="1"/><g transform="translate(13 13) scale(.9) translate(-11 -11)">${SKULL}</g>`],
  // The same killed: the ring gone grey, the disc dark, the skull dim, the red cut.
  rareSlain: [26, `<circle cx="13" cy="13" r="12.25" fill="${C.rareRingSlain}" ${EDGE}/><circle cx="13" cy="13" r="9.4" fill="${C.slain}" stroke="${C.edge}" stroke-width="1"/><g opacity=".45" transform="translate(13 13) scale(.9) translate(-11 -11)">${SKULL}</g><path d="M6 19 20 7" fill="none" stroke="${C.edge}" stroke-width="4.200" stroke-linecap="round"/><path d="M6 19 20 7" fill="none" stroke="${C.struck}" stroke-width="2.200" stroke-linecap="round"/>`],
  // The door of a dungeon.
  dungeon: [16, `<path d="M2 15.25V7.5a6 6 0 0 1 12 0v7.75Z" fill="${C.text}" ${EDGE}/><path d="M5.6 15.25V8.2a2.4 2.4 0 0 1 4.8 0v7.05Z"/>`],
  // Where one goes from a zone into another: an arrow both ways in the bronze ring of the frame.
  exit: [24, `<circle cx="12" cy="12" r="10.500" fill="${C.slain}" stroke="${C.edge}" stroke-width="3"/><circle cx="12" cy="12" r="10.200" fill="none" stroke="${C.guideRing}" stroke-width="1.800"/><path d="M6.500 12h11M9.200 9l-3 3 3 3M14.800 9l3 3-3 3" fill="none" stroke="${C.guideRingNow}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`],
  // A library book, and the same when the character has it already: gone dark, ticked.
  book: [24, `<circle cx="12" cy="12" r="11.250" fill="${C.book}" ${EDGE}/>${BOOK(C.text)}`],
  bookHeld: [24, `<circle cx="12" cy="12" r="11.250" fill="${C.bookHeld}" ${EDGE}/><g opacity=".6">${BOOK(C.text)}</g><circle cx="18" cy="18" r="5.300" fill="${C.slain}" stroke="${C.edge}"/><path d="M15.500 18.200l1.700 1.800 3.300-3.700" fill="none" stroke="${C.bookTick}" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"/>`],
  // A rare creature or a treasure.
  rare: [16, `<path d="M8 .9 10.3 5.7 15.1 8 10.3 10.3 8 15.1 5.7 10.3.9 8 5.7 5.7Z" fill="${C.rare}" ${EDGE}/>`],
  // Someone of the group, in the colour of their class: set the colour of the text around it. What they do in the group is drawn on it (companionPin).
  companion: [22, `<circle cx="11" cy="11" r="10.25" fill="currentColor" ${EDGE}/>`],
  // A pin the player put down.
  flag: [16, `<path d="M3.5 1.6v13" stroke="${C.edge}" stroke-width="3.6" stroke-linecap="round"/><path d="M3.5 1.75h10l-2.7 3.3 2.7 3.3h-10Z" fill="${C.text}" ${EDGE}/><path d="M3.5 1.6v13" stroke="${C.text}" stroke-width="1.6" stroke-linecap="round"/>`],
  // Where the character died.
  corpse: [14, `<path d="M5.25.9h3.5v3.4h3.4v3.4h-3.4v5.4h-3.5V7.7h-3.4V4.3h3.4Z" fill="${C.corpse}" ${EDGE}/>`],
  // The character: it is turned to where it faces.
  player: [28, arrowIn(ARROW.colour)],
} as const satisfies Record<string, readonly [number, string]>

export type PinName = keyof typeof DRAWINGS
export const PIN_NAMES = Object.keys(DRAWINGS) as PinName[]
export const pinSize = (name: PinName): number => DRAWINGS[name][0]
/** The character's arrow as the player chose it: its colour, and its size of the one drawn (look.ts). */
export function playerPin(colour: string, size: number): string {
  const [drawn] = DRAWINGS.player,
    px = Math.round(drawn * size)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${drawn} ${drawn}" width="${px}" height="${px}" aria-hidden="true">${arrowIn(colour)}</svg>`
}
/** The pin as markup, for Leaflet and for the page alike; px: as large as this, where not as it was drawn. */
export function pin(name: PinName, px: number = DRAWINGS[name][0]): string {
  const [size, inside] = DRAWINGS[name]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${px}" height="${px}" aria-hidden="true">${inside}</svg>`
}

// What a companion does in the group, drawn on their disc: a shield, a cross, a sword.
const ROLES: Record<string, string> = {
  T: '<path d="M11 4.6 16.4 6.6v4c0 3.3-2.2 5.4-5.400 6.800-3.200-1.400-5.400-3.500-5.400-6.800v-4Z"/>',
  H: '<path d="M9.2 5h3.6v4.200H17v3.600h-4.200V17H9.200v-4.200H5V9.200h4.200Z"/>',
  D: SWORD,
}
/** A companion's disc with their role on it, or the first letter of their name where the group gave no role. */
export function companionPin(role: string | undefined, name: string): string {
  const [size, disc] = DRAWINGS.companion
  const letter = /^[\p{L}\p{N}]/u.exec(name)?.[0].toUpperCase() ?? ''
  const inside = (role && ROLES[role]) ?? `<text x="11" y="15.300" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700">${letter}</text>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">${disc}${inside}</svg>`
}

/**
 * Glyphs of the interface, on a grid of 16 px: a line of 1.75 px with round ends, in the colour
 * of the text. `direction` alone is filled: the player's arrow, small, turned towards a place.
 */
export const GLYPHS = {
  search: 'M11.25 7a4.25 4.25 0 1 1-8.500 0 4.25 4.25 0 0 1 8.500 0ZM10.200 10.200 14 14',
  close: 'M4 4l8 8M12 4l-8 8',
  menu: 'M4 6.500 8 10.500 12 6.500',
  check: 'M3.500 8.500 6.500 11.500 12.500 4.500',
  grip: 'M6 4.250h.01M10 4.250h.01M6 8h.01M10 8h.01M6 11.750h.01M10 11.750h.01',
  plus: 'M8 3.500v9M3.500 8h9',
  minus: 'M3.500 8h9',
  // The categories of Settings.
  sliders: 'M2 4h12M2 8h12M2 12h12M5 2.5v3M10 6.5v3M6.5 10.5v3',
  palette: 'M8 2a6 6 0 1 0 0 12c1.2 0 1.6-.8 1.2-1.6-.4-.9.2-1.7 1.2-1.7H12a2 2 0 0 0 2-2A6 6 0 0 0 8 2zM5 7.5h.01M8 5h.01M11 7h.01',
  // Graphics: a cube.
  cube: 'M8 1.5 14 5v6l-6 3.5L2 11V5zM2 5l6 3.5L14 5M8 8.5v6',
  folder: 'M2 4.5h4l1.5 1.5H14v6.5H2z',
  phone: 'M5 1.5h6v13H5zM7.5 12.5h1',
  shield: 'M8 1.5l5 2v4c0 3.5-2.2 5.8-5 7-2.8-1.2-5-3.5-5-7v-4z',
  keyboard: 'M1.5 4.5h13v7h-13zM4 7h1M7.5 7h1M11 7h1M5 9.5h6',
  info: 'M8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM8 7v4.5M8 4.5v.5',
  swap: 'M2.500 5.500h10M10 3l2.500 2.500L10 8M13.500 10.500h-10M6 8l-2.500 2.500L6 13',
  direction: 'M8 1 14 15 8 11 2 15Z',
  // Edit layout: a window split into three panels.
  layout: 'M2 3h12v10H2zM7 3v10M7 8h7',
  gear: 'M6.552 3.319 6.917 1.692 9.083 1.692 9.448 3.319 10.286 3.666 11.695 2.774 13.226 4.305 12.334 5.714 12.681 6.552 14.308 6.917 14.308 9.083 12.681 9.448 12.334 10.286 13.226 11.695 11.695 13.226 10.286 12.334 9.448 12.681 9.083 14.308 6.917 14.308 6.552 12.681 5.714 12.334 4.305 13.226 2.774 11.695 3.666 10.286 3.319 9.448 1.692 9.083 1.692 6.917 3.319 6.552 3.666 5.714 2.774 4.305 4.305 2.774 5.714 3.666ZM10 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  pin: 'M8 14.500S3.500 10 3.500 6.500a4.500 4.500 0 0 1 9 0C12.500 10 8 14.500 8 14.500ZM9.600 6.500a1.600 1.600 0 1 1-3.200 0 1.600 1.600 0 0 1 3.200 0Z',
  bag: 'M5.500 6.500C3.500 8.500 3 10.500 3 11.500a2.500 2.500 0 0 0 2.500 2.500h5a2.500 2.500 0 0 0 2.500-2.500c0-1-.500-3-2.500-5ZM6 6.500 5 3.500 6.500 4.250 8 3.250 9.500 4.250 11 3.500 10 6.500',
  bug: 'M5 8.500a3 3 0 0 1 6 0v2a3 3 0 0 1-6 0ZM6.500 5.600 5.250 3M9.500 5.600 10.750 3M5 8 2.500 6.750M5 10H2.250M5.250 11.750 2.750 13.250M11 8 13.500 6.750M11 10h2.750M10.750 11.750 13.250 13.250',
  pause: 'M6 4v8M10 4v8',
  play: 'M5.500 3.750 12 8 5.500 12.250Z',
  // A stack of coins and one standing in front, like the game's mark of the auction house.
  coins: 'M1.5 4.5a3.5 1.5 0 1 0 7 0a3.5 1.5 0 1 0-7 0ZM1.5 4.5v7a3.5 1.5 0 0 0 7 0v-7M1.5 7a3.5 1.5 0 0 0 7 0M1.5 9.25a3.5 1.5 0 0 0 7 0M14.5 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM11.5 9.25v2.5',
  // The bar of the Web panel (M28): back, forward, reload, open outside, save, a file of the PC, the saved pages.
  back: 'M10 3 5 8l5 5',
  forward: 'M6 3l5 5-5 5',
  reload: 'M13 8a5 5 0 1 1-1.6-3.7M13 2v3h-3',
  outside: 'M9 3h4v4M13 3 7 9M11 9.5V13H3V5h3.5',
  star: 'M8 2.2l1.7 3.6 3.9.5-2.9 2.7.8 3.9L8 11l-3.5 1.9.8-3.9-2.9-2.7 3.9-.5Z',
  file: 'M4 2h5l3 3v9H4ZM9 2v3h3',
  lines: 'M3 4h10M3 8h10M3 12h7',
  // A plug: what comes from another addon.
  plug: 'M6 1.75v3M10 1.75v3M4 4.750h8v2.500a4 4 0 0 1-8 0ZM8 11.250v3',
} as const
export type GlyphName = keyof typeof GLYPHS
