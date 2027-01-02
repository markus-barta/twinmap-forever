<script lang="ts">
  // The map: the game's own pictures of the two continents, the names of the zones, and the
  // character as an arrow. It follows the character until the player drags the map away, and again a little after.
  // Inside a dungeon or a raid it shows that instead: its rooms, its bosses, its entrance.
  import { demo, TILES } from './web'
  import { battlePoints } from '../../shared/battleground'
  import { layout as sides, setMapRight } from './frame.svelte'
  import { arrow as arrowLook } from './arrow.svelte'
  import { again } from './follow.svelte'
  import { graphics, setGraphics } from './graphics.svelte'
  import { lower, QUALITIES, qualityOf, type Quality } from '../../shared/quality'
  import DungeonsAsk from './DungeonsAsk.svelte'
  import DayRing from './DayRing.svelte'
  import type { Terrain } from './terrain3d'
  import type { Goes } from './player3d'
  import type { Compass } from './compass'
  import { Arrow3d } from './arrow3d'
  import type { Inside3d } from './inside3d'
  import { Names3d } from './names3d'
  import { ARC, paintFixed, Pins3d, ROUTE, type Of } from './pins3d'
  import L from 'leaflet'
  import 'leaflet/dist/leaflet.css'
  import 'leaflet-rotate' // after Leaflet: it adds turning the map to the L that Leaflet puts on the page
  import { onMount, untrack } from 'svelte'
  import { dungeonFolder } from '../../shared/buildings'
  import { DUNGEON_PINS } from '../../shared/dungeon-pins'
  import { gameName, setGameNames } from '../../shared/game-names'
  import { NEW_DUNGEON_PINS } from '../../shared/new-dungeon-pins'
  import { wayOf, whereIs, zonesByArea } from '../../shared/now'
  import type { ExtTold } from '../../shared/ext'
  import { MORE_BOSS_PINS } from '../../shared/more-boss-pins'
  import { lootOf, type Boss } from '../../shared/loot'
  import { PIN_HEIGHTS } from '../../shared/pin-heights'
  import { DUNGEON_ROUTES } from '../../shared/dungeon-routes'
  import { FIRST_ENTRANCE, MORE_DOORS } from '../../shared/dungeon-doors'
  import type { Position } from '../../shared/game'
  import { coloursFor, type Companion } from '../../shared/group'
  import { clearOf, gathered, unitsOfPlace, unitsOfRect, worldOfUnits, YARDS_PER_UNIT, type Point } from '../../shared/geo'
  import { addFix, BEHIND, paceAt, PERIOD, TURN, turnAt, whereAt, type Fix, type Turn } from '../../shared/glide'
  import { boxOf, buildingsAt, killedIn, MIDDLE_YARDS, nameOfBoss, partAt, partsOf, piecesIn, RARE_BOSSES, roomPixels, ofDungeon, levelShown, openAir, roomsShown, wayShown, yardsInside, type Box, type InteriorMap, type Interiors, type Piece, type UnderRoom, type Yards } from '../../shared/inside'
  import type { Continent, GameMap } from '../../shared/maps'
  import { objectiveAreas, objectiveGroups, questXp, xpDrop, type GameArea, type LogQuest, type ObjectiveArea, type QuestPin, type QuestReward } from '../../shared/quests'
  import type { Wowhead } from '../../shared/wowhead'
  import { openWowhead } from './wowhead.svelte'
  import { visitor } from './own-character.svelte'
  import { coins } from '../../shared/items'
  import { gatherColour, GATHER_SKILL, HERBS, iconOf, likeliestFirst, ORES, panelFor, serves, type FixedLayer, type FixedPin, type Travel } from '../../shared/services'
  import { pictureOfBlock, tileOfPicture } from '../../shared/pixels'
  import { WORLDS } from '../../shared/world'
  import { GATHER_LAYERS, gatherChosen, gatherFrom, gatherSettled, gatherShown, groupName, LAYER_GROUPS, layerName, layersFrom, type GatherLayer, type LayerId } from '../../shared/layers'
  import { POOL_GROUPS, type PoolGroup } from '../../shared/fishing'
  import { hearthInn, notLearned } from '../../shared/hearth'
  import { fitNames, tierRank, tierShows, type Avoid, type NameBox, type NameTier, type Place } from '../../shared/places'
  import { knowLand, placeText, RUN, wayTo, zoneAt, type Size } from '../../shared/point-label'
  import { num, t } from '../../shared/i18n'
  import { fade, fly } from 'svelte/transition'
  import Glyph from './Glyph.svelte'
  import { drop, gone, still } from './motion'
  import PointLabel from './PointLabel.svelte'
  import { ARRIVE, legsBetween, noRoute, routeLegs, stopAt, type Route, type Stop } from '../../shared/route'
  import { gatherLoop, LOOP_MINUTES, loopSpeed } from '../../shared/gather-loop'
  import type { GuideMark, GuidePlace, GuideTarget } from '../../shared/guide'
  import { legsOn, type Journey, type WayLeg } from '../../shared/journey'
  import { nextCall, timeText, type Rides } from '../../shared/timetable'
  import { journeyOf, type PlanAsk, type PlanLeg } from '../../shared/plan'
  import { dropShownOnFailure, holdOnTaxi, keepShown, landedFromTaxi, linesOfPlan, planStale, type LegLine } from '../../shared/single-route'
  import { ahead as restOf } from '../../shared/walk'
  import { TRAINER_KINDS, trainsFor } from '../../shared/trainers'
  import { className } from '../../shared/characters'
  import { deathPlaces, type Death, type Place as DeathPlace } from '../../shared/death'
  import { feet } from './feet.svelte'
  import { kept as keptByApp } from './kept.svelte'
  import { pinOfMark, removePin, renamePin, savedAt, savedFrom, savePin, type SavedPin } from '../../shared/saved'
  import { markPart, sendState, type GameMark, type Inbox, type Pin } from '../../shared/send'
  import { companionPin, GLYPHS, pin, pinSize, playerPin } from './marks'
  import { icons, mapLook, objectives, packPin, sized } from './packs.svelte'
  import { COLOURS } from './look'
  import type { Library } from '../../shared/library'
  import { exitsOf } from '../../shared/zone-exits'
  import { ZONE_LEVELS, zoneDifficulty } from '../../shared/zone-levels'

  // at: when the position was read off the game, in milliseconds.
  // insideReady: the rooms of the buildings are converted, and their list can be asked for.
  // parchment: the continents (by their folder) whose game map is made (main/parchment.ts), with the colour of its sea.
  // explored: the pieces of each zone's map the character shown has explored (shared/sheet.ts), none to show all explored.
  // character: the model of the one in game (characterOf, shared/character.ts), null when how it looks is not known.
  // library: which library books the character shown has, and which it has handed in (shared/library.ts).
  // serverAhead: how many milliseconds the server's clock is ahead of this one, missing while the addon has not told it; rides: what the character's own rides said of the ships.
  let { character = null, serverAhead, rides, explored, library, flights, bind, stone, fast = false, shortestPath = false, planned = $bindable(null), pos, group = [], at: readAt, insideReady, quests = [], log = [], gameAreas = [], fixed = [], side, live = false, inbox = null, removed = [], set = [], gameFollows = null, journey = null, route = noRoute(), guidePlaces = [], guideTarget = null, marked = [], onroute, onloop, onunroute, onnpc, onboss, onsettings, kills, battleground, death = null, parchment, gameTime = null, gameTimeAt, skills, who = '', cls, xpLevel, level, back = $bindable(null), looking = $bindable(null), noted = false, ext = null, onmarks }: { serverAhead?: number; rides?: Rides; character?: string | null; explored?: Record<string, string[]>; library?: Library; flights?: number[]; bind?: string; stone?: number; fast?: boolean; shortestPath?: boolean; planned?: Journey | null; noted?: boolean; parchment?: Record<string, number[]>; gameTime?: number | null; gameTimeAt?: number; kills?: unknown; battleground?: unknown; skills?: unknown; who?: string; cls?: string; xpLevel?: number | null; level?: number; death?: Death | null; back?: (DeathPlace & { name: string; door: boolean }) | null; looking?: { zone: string; where: string } | null; journey?: Journey | null; guidePlaces?: GuideMark[]; guideTarget?: (GuideTarget & { source: string }) | null; pos: Position | undefined; at: number | undefined; insideReady: boolean; quests?: QuestPin[]; log?: LogQuest[]; gameAreas?: GameArea[]; fixed?: FixedPin[]; side?: string; live?: boolean; inbox?: Inbox | null; removed?: string[]; set?: GameMark[]; gameFollows?: Pin | null; route?: Route; marked?: number[]; onroute?: (stop: Stop) => void; onloop?: (stops: Stop[]) => void; onunroute?: (index: number) => void; onnpc?: (pin: FixedPin | null) => void; onboss?: (boss: Boss | null) => void; onsettings?: (category: string) => void; group?: Companion[]; ext?: ExtTold | null; onmarks?: (ids: string[], maps: number[]) => void } = $props()

  const TOP_ZOOM = 7 // the detail of the game itself: the picture of a block is four tiles
  const PARCHMENT_ZOOM = 5 // the detail of the game's map (main/parchment.ts): about 4 yards a pixel
  const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='
  const NAMES: Record<Continent, string> = { 0: t('map.continents.easternKingdoms'), 1: t('map.continents.kalimdor'), 2991: t('map.continents.zephras') }
  // Two cities lie wholly under a roof, though the game calls them outdoors (one can ride there).
  // Ironforge is always on the map from the inside: what is above it is bare mountain, and the
  // player looks for the city there. Undercity shows only from within, as a cave does: above it
  // are the ruins of Lordaeron, which are a place of their own. Both by the id of their map.
  const ALWAYS_INSIDE = [1455]
  const ROOFED = new Set([1458])
  const CITY_UNDER = 3e6 // square yards: a zone map smaller than this is a city
  const AREA_REACH = 0.49 // map units (65 yards): an objective's area is the ground this near one of its places, which come
  // at least 4% of a zone apart (SPREAD in main/questie.ts); chosen by the player on the preview, over 93 and 47 yards
  const AREA_CELL = 0.1 // traced on cells of 13 yards
  const PIN_ZOOM = 3.5 // under this zoom the pins of a zone lie on each other: they are not shown
  const GATHER = 26 // pixels: from far, the quests to take (or to hand in) nearer than this to each other are one pin
  const QUEST_ZOOM = 2 // the quests and their objectives are shown from farther, as the doors of the dungeons are: from far, near ones are one pin
  const FAR = 3 // under this zoom the names of the regions are written small
  const EDGE = 14 // px from the edge of the map's box that a name keeps clear: the frame and a little air
  const GROUND_INSIDE = 0.45 // how bright the ground of a dungeon is: its rooms are what matters

  let holder: HTMLDivElement
  let map: L.Map | undefined
  let maps = $state<GameMap[]>([])
  let continent = $state<Continent>(0)
  let following = $state(true)
  // Follow is on, but the map was moved away by hand: it goes back to the character once it is left alone for as long as
  // chosen in Settings (follow.svelte.ts). Not after Follow turned off, nor after a place opened on purpose.
  let paused = $state(false)
  let zoom = $state(2)
  let offMap = $state(false)
  let interiors: Interiors | undefined
  // The dungeon or raid on show, and how many of its levels: a room is a level up when it lies over another.
  let inside = $state<InteriorMap | null>(null)
  let levels = $state(0)
  let upTo = $state(0)
  let pinned = $state(false)
  // A dungeon or a raid opened from outside it (the button on its door, the search): the map shows it
  // until Back, or until the character goes into an instance or out of one. inst: the one the
  // character was in then. The rest is the view to go back to, and its name.
  let browsing = $state<{ inst: number | null; continent: Continent; center: L.LatLng; zoom: number; following: boolean; paused: boolean; dungeon: boolean; from: string } | null>(null)

  // The layers the player wants on the map: remembered from one run of the app to the next.
  // The flight routes started ticked until 1.3.1, and every choice is saved from the first run: they are unticked once
  // for who has the app already, and are the player's choice from then on.
  let layers = $state(layersFrom(localStorage.getItem('layers'), localStorage.getItem('routesOff') ? [] : ['routes']))
  localStorage.setItem('routesOff', '1')
  let layersOpen = $state(false)
  // The battlegrounds the PvP button opens by hand, in its list's order (M34-F6): their maps as when one goes in, no arrow.
  const BATTLEGROUNDS = [30, 489, 2996, 529, 2997]
  // A map whose rooms reach far past where one plays, framed on the field: Darkspear Islands on its three islands,
  // x -775..290, y 1560..2240 yards of the world, measured against its five points (design/battlegrounds.md), not its islets far off.
  const FRAMES: Record<number, Box> = { 2997: [MIDDLE_YARDS - 2240, MIDDLE_YARDS - 290, MIDDLE_YARDS - 1560, MIDDLE_YARDS + 775] }
  let pvpOpen = $state(false)
  // The battlegrounds the app has the map of, with the game's names, read when the list opens.
  let pvpList = $state<{ id: number; name: string }[]>([])
  function togglePvp(): void {
    pvpList = BATTLEGROUNDS.flatMap((id) => interiors?.maps.filter((d) => d.id === id && d.kind !== 'world').slice(0, 1) ?? [])
    pvpOpen = !pvpOpen
  }
  // The list opens from the button's left edge; where that would take it past the map's right margin (a narrow window,
  // a battleground open with its name and Back on the line), from the button's right edge instead.
  function inMap(menu: HTMLElement): void {
    if (menu.getBoundingClientRect().right > menu.closest('.corner')!.getBoundingClientRect().right) Object.assign(menu.style, { left: 'auto', right: '0' })
  }
  // The kinds turned off ("ore:copper", "herbs:Peacebloom", "trainers:MAGE") and, of ore, herbs and lockpicking, the layers whose grey kinds are
  // hidden, those that give the character no more points. Remembered like the layers. kindsOpen: the list shown beside Layers.
  const savedList = (key: string): string[] => {
    try {
      const read: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
      return Array.isArray(read) ? read.filter((x): x is string => typeof x === 'string') : []
    } catch {
      return []
    }
  }
  // Firefin Snapper schools were named Battered Chest up to 1.12.0: turned off then, they stay off.
  let kindsOff = $state(savedList('kindsOff').map((k) => (k === 'fishing:chest' ? 'fishing:firefin' : k)))
  let hideGrey = $state(savedList('hideGrey'))
  // Ore, herbs, fishing and lockpicking, character by character (layers.ts): who is the character shown, whose profession and choice count.
  let gather = $state(gatherFrom(localStorage.getItem('gather'), layers))
  let kindsOpen = $state<GatherLayer | 'trainers' | null>(null)
  // Of the trainers, only those for the character shown: its class, the professions it has learned, and those for everyone.
  let onlyMine = $state(localStorage.getItem('onlyMine') === '1')
  const isGather = (id: LayerId): id is GatherLayer => (GATHER_LAYERS as readonly LayerId[]).includes(id)
  /** The key of a fish in the list of kinds, and in kindsOff. */
  const fishKey = (item: number): string => `fishing:${item}`
  const toggled = (list: string[], one: string, on: boolean): string[] => (on ? [...new Set([...list, one])] : list.filter((x) => x !== one))
  // The point the player clicked, with its label: in map units, and where that is in the map's box now.
  // pin: the same point as the game names it, a zone map and a place on it; none where no zone is.
  let labelled = $state<{ units: Point; continent: Continent; title: string; where: string; spot: Point; box: Size; pin: { m: number; x: number; y: number } | null; plain?: boolean; notes?: string[]; dungeons?: { id: number; name: string; raid: boolean }[]; wing?: string; item?: number; npc?: FixedPin; wowhead?: Wowhead; from?: string; file?: number; dock?: string } | null>(null)
  // A vendor or a trainer labelled: its panel opens at the top of the side panel (NpcPanel.svelte).
  // A trainer inside a dungeon clicked or found (dungeon-trainers.ts): its panel opens as for a pin of the world map, with no label.
  let insideNpc = $state<FixedPin | null>(null)
  const labelledNpc = $derived(labelled?.npc ?? insideNpc)
  $effect(() => onnpc?.(labelledNpc))
  // A boss clicked inside a dungeon: the panel of what it drops (BossPanel.svelte), one panel at a time with a trainer's.
  let insideBoss = $state.raw<Boss | null>(null)
  $effect(() => onboss?.(insideBoss))
  const openBoss = (map: number, name: string, place: string): void => {
    insideNpc = null
    insideBoss = { map, name, shown: gameName(name), place }
  }
  // Where the character is on the world map, for the distance on the label.
  let me = $state<{ units: Point; continent: Continent } | null>(null)
  // The yards and the time are those of the way on foot, where one is found: asked for the one point, again every few dozen yards.
  const toLabel = feet(() => (labelled && me && me.continent === labelled.continent ? { continent: me.continent, from: me.units, to: [labelled.units], reach: 20_000 } : null), 40)
  const way = $derived(labelled && me && me.continent === labelled.continent ? wayTo(me.units, labelled.units, toLabel.yards(labelled.units), pos) : null)
  // My pins: the points the player saved, kept by the app from one run to the next and for every screen that shows it.
  const keptPins = keptByApp('pins', savedFrom)
  const myPins = $derived(keptPins.value)
  const setPins = (to: SavedPin[]): void => {
    keptPins.value = to
  }
  // The game draws the same pins on its own map: it is told them all at every change. removed: the
  // ones the player removed there, which are forgotten here too. Only when that list changes: a
  // point saved again while the game still names it is kept. set: the ones the player set there
  // with Alt and a click, which become temporary pins here; the game is told they were taken, with the pins.
  // Nothing of this before the app has said which pins it keeps: no pins yet is not the player's word.
  let taken = $state.raw<string[]>([])
  $effect(() => {
    if (keptPins.heard) void window.twinmap.sendMarks(myPins.flatMap((p) => (p.pin ? [{ ...p.pin, name: p.name }] : [])), taken)
  })
  const setNow = $derived(JSON.stringify(set))
  $effect(() => {
    const marks = JSON.parse(setNow) as GameMark[]
    if (maps.length === 0 || !keptPins.heard) return // the maps say where a mark of the game is on ours
    untrack(() => {
      let pins = myPins
      for (const mark of marks) {
        const pin = pinOfMark(maps, mark)
        if (pin) pins = savePin(pins, { ...pin, temp: true })
      }
      setPins(pins)
      taken = marks.map((mark) => mark.id)
    })
  })
  const goneNow = $derived(removed.join(' '))
  $effect(() => {
    const parts = new Set(goneNow.split(' '))
    if (!keptPins.heard) return
    untrack(() => {
      const left = myPins.filter((p) => !(p.pin && parts.has(markPart(p.pin))))
      if (left.length < myPins.length) setPins(left)
    })
  })
  // A temporary pin goes once the character gets there, in the game too; and the label of a point
  // sent to the game with it, unless the point is saved. Only once the character was further away:
  // a pin set where the character stands stays until it has left.
  const away = new Set<string>()
  const keyOf = (continent: Continent, at: Point): string => `${continent} ${at.x} ${at.y}`
  let sentTo: string | null = null // the point of the last Send to game from a label
  $effect(() => {
    const here = me, pins = myPins // a pin set while the character stands far from it is counted at once
    if (!here || !keptPins.heard) return
    untrack(() => {
      const reached = (continent: Continent, at: Point): boolean => {
        if (continent !== here.continent) return false
        const key = keyOf(continent, at)
        if (wayOf(at, here.units).yards <= ARRIVE) return away.has(key)
        away.add(key)
        return false
      }
      const left = pins.filter((p) => !(p.temp && reached(p.continent, p.at)))
      if (left.length < pins.length) setPins(left)
      if (labelled && !savedForGood && sentTo === keyOf(labelled.continent, labelled.units) && reached(labelled.continent, labelled.units)) {
        labelled = null
        sentTo = null
      }
    })
  })
  // The labelled point as one of them, or -1; and the point under the name it goes by: a saved one has its own.
  // A temporary pin has its name too, but is not saved: its label offers Save.
  const savedIndex = $derived(labelled ? savedAt(myPins, labelled.continent, labelled.units) : -1)
  const savedForGood = $derived(savedIndex >= 0 && !myPins[savedIndex]!.temp)
  const pointName = $derived(!labelled ? '' : savedIndex >= 0 ? myPins[savedIndex]!.name : labelled.plain ? `${labelled.title} ${labelled.where}` : labelled.title)
  const stopIndex = $derived(labelled ? stopAt(route, labelled.continent, labelled.units) : -1)
  const asStop = (): Stop | null => labelled && { name: pointName, continent: labelled.continent, at: { ...labelled.units }, pin: labelled.pin && { ...labelled.pin } }

  // Leaflet's plain coordinates: a map unit is a pixel of zoom 0, north is up.
  // A point of a way on foot keeps how high the way is there: the 3D view puts the line on that floor (pins3d.ts).
  const at = (p: Point & { z?: number }): L.LatLng => L.latLng(-p.y, p.x, p.z)
  const atYards = (y: Yards): L.LatLng => at({ x: y.u / YARDS_PER_UNIT, y: y.v / YARDS_PER_UNIT })
  const boundsOf = (m: GameMap): L.LatLngBounds => {
    const [a, b] = unitsOfRect(m.rect!)
    return L.latLngBounds(at(a), at(b))
  }
  const boundsOfBox = ([u1, v1, u2, v2]: Box): L.LatLngBounds => L.latLngBounds(atYards({ u: u1, v: v1 }), atYards({ u: u2, v: v2 }))
  const WORLD_BOUNDS = L.latLngBounds([-256, 0], [0, 256])
  // The map's size as Leaflet keeps it: the box itself, read at every move, made the page lay itself out again each time.
  const frameSize = (): Size => {
    const size = map!.getSize()
    return { width: size.x, height: size.y }
  }

  // A file of the map as the converter keeps it, deflated; null where there is none.
  const inflated = (url: string): Promise<Uint8Array<ArrayBuffer> | null> =>
    fetch(url)
      .then(async (answer) => (answer.ok && answer.body ? new Uint8Array(await new Response(answer.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()) : null))
      .catch(() => null)
  // Keeps the last few of what is slow to make: the same one is asked for again and again.
  function kept<K, V>(most: number, make: (key: K) => V): (key: K) => V {
    const made = new Map<K, V>()
    return (key) => {
      if (!made.has(key)) {
        made.set(key, make(key))
        if (made.size > most) made.delete(made.keys().next().value!)
      }
      return made.get(key)!
    }
  }

  // The pictures of the blocks, decoded, for the tiles of the two top levels (0.8 MB each): the four
  // tiles of a block ask for the same one, and so does coming back to it.
  const block = kept(40, (url: string) => inflated(url).then((dxt) => dxt && pictureOfBlock(dxt)))
  // Its pixels, as they are, on a canvas of their size.
  const paint = (canvas: HTMLCanvasElement, rgb: Uint8Array, size: number): void => {
    const image = new ImageData(size, size)
    for (let i = 0, o = 0; i < rgb.length; i += 3, o += 4) {
      image.data[o] = rgb[i]!
      image.data[o + 1] = rgb[i + 1]!
      image.data[o + 2] = rgb[i + 2]!
      image.data[o + 3] = 255
    }
    canvas.getContext('2d')!.putImageData(image, 0, 0)
  }
  // The whole picture of a block on a canvas, for the tiles past zoom 7: each is a part of it.
  const blockCanvas = kept(12, (url: string) =>
    block(url).then((picture) => {
      if (!picture) return null
      const size = Math.sqrt(picture.length / 3), canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      paint(canvas, picture, size)
      return canvas
    }),
  )

  // Zoom 6 and 7 are drawn from the game's own blocks, and so is each zoom past 7, from the part of its block it shows
  // with a pixel of the next part round it. Stretched by Leaflet instead, each tile was smoothed alone, and where two of
  // them met a faint line showed on a Mac (issue 479).
  const BlockLayer = L.GridLayer.extend({
    createTile(this: L.GridLayer & { options: { world: string } }, coords: L.Coords, done: L.DoneCallback) {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 256
      if (coords.z > TOP_ZOOM) {
        const across = 2 << (coords.z - TOP_ZOOM) // tiles of this zoom across a block
        const column = Math.floor(coords.x / across), row = Math.floor(coords.y / across)
        void blockCanvas(`${TILES}/${this.options.world}/blocks/${column}/${row}.dxt`).then((picture) => {
          if (picture) {
            const side = picture.width / across, scale = 256 / side
            const x = (coords.x - column * across) * side, y = (coords.y - row * across) * side
            canvas.getContext('2d')!.drawImage(picture, x - 1, y - 1, side + 2, side + 2, -scale, -scale, 256 + 2 * scale, 256 + 2 * scale)
          }
          done(undefined, canvas)
        })
        return canvas
      }
      const top = coords.z === TOP_ZOOM
      const column = top ? coords.x >> 1 : coords.x, row = top ? coords.y >> 1 : coords.y
      void block(`${TILES}/${this.options.world}/blocks/${column}/${row}.dxt`).then((picture) => {
        if (picture) paint(canvas, tileOfPicture(picture, top ? (coords.x & 1) + (coords.y & 1) * 2 : undefined), 256)
        done(undefined, canvas)
      })
      return canvas
    },
  }) as unknown as new (options: L.GridLayerOptions & { world: string }) => L.GridLayer

  // The picture of a room, decoded with its shape cut out, by its file and its proportions (width
  // over height). Its pixels: the file holds half a byte each.
  const room = kept(600, (wanted: string) => {
    const [file, proportions] = wanted.split(':')
    return inflated(`${TILES}/rooms/${file}.dxt`).then((dxt) => {
      if (!dxt) return null
      const width = Math.round(Math.sqrt(dxt.length * 2 * Number(proportions))), height = (dxt.length * 2) / width
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      canvas.getContext('2d')!.putImageData(new ImageData(roomPixels(dxt, width, height), width, height), 0, 0)
      return canvas
    })
  })
  const roomOf = (p: Piece): Promise<HTMLCanvasElement | null> => room(`${p.file}:${p.width / p.height}`)

  // The rooms of a map: each tile is drawn from the pictures that reach into it, each turned as its
  // building stands, the lower ones first.
  const RoomsLayer = L.GridLayer.extend({
    createTile(this: L.GridLayer & { options: { pieces: Piece[] } }, coords: L.Coords, done: L.DoneCallback) {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 256
      const yardsPerPixel = YARDS_PER_UNIT / 2 ** coords.z, side = 256 * yardsPerPixel
      const u0 = coords.x * side, v0 = coords.y * side
      const here = piecesIn(this.options.pieces, [u0, v0, u0 + side, v0 + side])
      void Promise.all(here.map(roomOf)).then((pictures) => {
        const g = canvas.getContext('2d')!
        here.forEach((p, i) => {
          const picture = pictures[i]
          if (!picture) return
          g.setTransform(1, 0, 0, 1, 0, 0)
          g.translate((p.u - u0) / yardsPerPixel, (p.v - v0) / yardsPerPixel)
          g.rotate(-p.angle) // the canvas turns clockwise
          g.drawImage(picture, -p.width / 2 / yardsPerPixel, -p.height / 2 / yardsPerPixel, p.width / yardsPerPixel, p.height / yardsPerPixel)
        })
        done(undefined, canvas)
      })
      return canvas
    },
  }) as unknown as new (options: L.GridLayerOptions & { pieces: Piece[] }) => L.GridLayer

  let shown: L.Layer[] = []
  let rooms: L.Layer | undefined
  // The names written over the map, the most important first; layout() decides which of them show.
  const labels = L.layerGroup()
  let named: { tier: NameTier; text: string; at: L.LatLng; marker: L.Marker; sizes: Record<string, [number, number]> }[] = []
  // The same names on the 3D view (names3d.ts), and what they keep clear of there: the buttons and the readout.
  let names3d: Names3d | undefined
  let avoid3d: Avoid[] = []
  const names3dSet = (): void => names3d?.set(named.map((n) => ({ tier: n.tier, text: n.text, x: n.at.lng * YARDS_PER_UNIT, z: -n.at.lat * YARDS_PER_UNIT })))
  let places = $state.raw<Place[]>([])
  const pins = L.layerGroup()
  // In the colour and at the size chosen in Settings > Appearance.
  const arrowIcon = (): L.DivIcon => {
    const px = Math.round(pinSize('player') * arrowLook.size)
    return L.divIcon({ className: 'me', iconSize: [px, px], html: playerPin(arrowLook.colour, arrowLook.size) })
  }
  const arrow = L.marker([0, 0], {
    zIndexOffset: 5000, // over every pin and the ring of a label: the character is never under anything
    interactive: false,
    keyboard: false, // nothing to do on it: not a stop for Tab
    icon: arrowIcon(),
  })
  // Chosen again: the new arrow, turned at once to where it faces (spin).
  $effect(() => {
    arrow.setIcon(arrowIcon())
    untrack(spinSoon)
  })
  // Under something it can walk on (a bridge, the floor above, the rock over a mine) the arrow
  // fades, a little: the map shows what is on top. The walk worker follows the floor it stands on
  // from point to point; an answer that comes after a newer point is dropped.
  const BELOW = 0.6
  let tracked = 0
  let floorAt: number | null = null // the height the character stands at: on a bridge the 3D arrow is put there
  $effect(() => {
    const here = me
    const asked = ++tracked
    if (!here) return void (arrow.setOpacity(1), (floorAt = null))
    void window.twinmap.walkTrack({ continent: here.continent, at: { x: here.units.x, y: here.units.y }, indoors: untrack(() => pos?.indoors === true) }).then((floors) => {
      if (asked !== tracked) return
      arrow.setOpacity(floors && floors.over > 0 ? BELOW : 1)
      floorAt = floors?.z ?? null
    })
  })

  // Where the arrow is to point, in degrees clockwise from north, and its turn there: in a quarter of a second at an
  // even pace (turnAt, glide.ts), drawn frame by frame with the bearing of the map under it (spin).
  let turned = 0
  let turn2d: Turn = { from: 0, to: 0, at: 0 }
  function turnTo(degrees: number): void {
    const to = turned + ((((degrees - turned) % 360) + 540) % 360) - 180 // the short way round
    if (to === turned) return // the same facing told again: the turn under way goes on as it is
    const now = performance.now()
    turn2d = { from: turnAt(turn2d, now), to: (turned = to), at: now }
    spinSoon()
  }

  // The 2D map turned (leaflet-rotate): its bearing is the way at the top, in degrees anticlockwise from north as the
  // game counts its facing. With the character, heading up: the bearing keeps to the arrow, so the arrow points up.
  // North up asked: it goes back to 0. Each a fifth of the way at every frame from far off, as the 3D view does.
  let northing = false
  let spinning = 0
  const spinSoon = (): void => {
    spinning ||= requestAnimationFrame(spin)
  }
  function spin(): void {
    spinning = 0
    if (!map) return
    const now = performance.now(),
      pointing = turnAt(turn2d, now),
      bearing = map.getBearing(),
      aim = threeD ? null : turning ? -pointing : northing ? 0 : null
    let next = bearing
    if (aim !== null) {
      // Near enough is there: a hundredth of a degree is not seen, and every turn of the map fits its names again.
      const off = ((((aim - bearing) % 360) + 540) % 360) - 180
      if (Math.abs(off) >= 0.01) map.setBearing((next = bearing + (Math.abs(off) < 9 ? off : off * 0.2)))
      else if (northing) northing = false
    }
    const svg = arrow.getElement()?.firstElementChild as SVGElement | null
    if (svg) svg.style.transform = `rotate(${pointing + next}deg)`
    if (!threeD) compassAt(next)
    if (now - turn2d.at < TURN || (aim !== null && Math.abs(((((aim - next) % 360) + 540) % 360) - 180) >= 0.01)) spinSoon()
  }

  // The ground of a continent or of a dungeon, from its folder. The halved tiles stay under
  // everything at every zoom, stretched past their own detail: while the sharp tiles of a place are
  // still being read, the map shows it blurred, never black. The game's own blocks go on top, from
  // halfway between the two kinds of tile up.
  // A continent chosen as the game's map (Settings > Appearance), once it is made, is its parchment instead: zoom 5 under
  // everything, stretched above, and 6 and 7 over the cities, which have them only there; its sea all round. Its ground
  // put again only when it changes. folder: none for a dungeon without ground.

  let grounded = ''
  function ground(folder: string, opacity = 1): void {
    if (!map) return
    const sea = opacity === 1 && mapLook.look === 'parchment' ? parchment?.[folder] : undefined, key = `${folder} ${opacity} ${sea}`
    if (key === grounded) return
    grounded = key
    for (const layer of shown) layer.remove()
    holder.style.background = sea ? `rgb(${sea.join(',')})` : ''
    const url = `${TILES}/${folder}/parchment/{z}/{x}/{y}.png`
    shown = !folder
      ? []
      : sea
        ? [
            L.tileLayer(url, { minZoom: 0, maxZoom: 9, maxNativeZoom: PARCHMENT_ZOOM, bounds: WORLD_BOUNDS, errorTileUrl: BLANK, keepBuffer: 4, zIndex: 1 }),
            L.tileLayer(url, { minZoom: PARCHMENT_ZOOM + 0.5, maxZoom: 9, minNativeZoom: PARCHMENT_ZOOM + 1, maxNativeZoom: TOP_ZOOM, bounds: WORLD_BOUNDS, errorTileUrl: BLANK, keepBuffer: 3, zIndex: 2 }),
          ]
        : [
            L.tileLayer(`${TILES}/${folder}/{z}/{x}/{y}.png`, { minZoom: 0, maxZoom: 9, maxNativeZoom: TOP_ZOOM - 2, bounds: WORLD_BOUNDS, errorTileUrl: BLANK, keepBuffer: 4, zIndex: 1, opacity }),
            new BlockLayer({ world: folder, minZoom: TOP_ZOOM - 1.5, minNativeZoom: TOP_ZOOM - 1, maxNativeZoom: 9, bounds: WORLD_BOUNDS, keepBuffer: 3, zIndex: 2, opacity }),
          ]
    // Under the 3D view no ground is drawn: its tiles would be read and decoded for nothing.
    if (!threeD) for (const layer of shown) layer.addTo(map)
  }

  // The continent on show is its parchment: the game's map, which paints its own hills and names, so neither the relief
  // nor our names go over it. Chosen or made while it is on show: its ground is put again.
  const onParchment = $derived(mapLook.look === 'parchment' && !inside && !!parchment?.[WORLDS.find((w) => w.continent === continent)!.name])
  $effect(() => {
    void onParchment
    untrack(() => {
      if (inside || !maps.length) return
      ground(WORLDS.find((w) => w.continent === continent)!.name)
      layout()
    })
  })

  // The shaded relief of the continent on show (main/heights.ts), over its ground and under the
  // rooms, in soft light: its grey of level ground leaves the map as it is. Once the list of the
  // maps is in, the continent is on show: the map itself is not watched, so it is looked at last.
  let relief: L.Layer | undefined
  $effect(() => {
    relief?.remove()
    const world = WORLDS.find((w) => w.continent === continent)
    relief = maps.length > 0 && layers.relief && !inside && !onParchment && !threeD && world && map ? L.tileLayer(`${TILES}/${world.name}/shade/{z}/{x}/{y}.png`, { minZoom: 0, maxZoom: 9, maxNativeZoom: 6, bounds: WORLD_BOUNDS, errorTileUrl: BLANK, keepBuffer: 4, zIndex: 3, className: 'relief' }).addTo(map) : undefined
  })

  // The zones tinted by their levels for the character (shared/zone-levels.ts), each on its own land (main/zone-grid.ts):
  // a picture of the continent at a pixel a chunk (33 yards), coloured again when the level changes, cut into the map's
  // tiles and smoothed, so a border fades over a chunk. Under the names, over the ground and its relief
  // (a zIndex over the relief's, so turning the relief off and on leaves it under). 2D only.
  // Laid as a colour (.tint below): the ground keeps its light and takes the zone's colour, so a grey zone is grey and a
  // yellow one yellow on red earth as on green grass. Chosen by the player on previews, over 30% laid as it is: 60% on
  // the minimap's ground, 45% on the game's map, whose light paper takes a colour more brightly.
  const TINT_OPACITY = 0.6, TINT_ON_PARCHMENT = 0.45
  const ZONES = 'zones.bin' // main/zone-grid.ts
  const zoneGrid = kept(2, (world: string) => inflated(`${TILES}/${world}/${ZONES}`).then((b) => b && new Uint16Array(b.buffer)))
  const TintLayer = L.GridLayer.extend({
    createTile(this: L.GridLayer & { options: { picture: HTMLCanvasElement } }, coords: L.Coords) {
      const canvas = document.createElement('canvas'), picture = this.options.picture
      canvas.width = canvas.height = 256
      // A chunk past each side too: the smoothing at a tile's edge then matches the tile beside it.
      const side = picture.width / 2 ** coords.z, scale = 256 / side
      canvas.getContext('2d')!.drawImage(picture, coords.x * side - 1, coords.y * side - 1, side + 2, side + 2, -scale, -scale, 256 + 2 * scale, 256 + 2 * scale)
      return canvas
    },
  }) as unknown as new (options: L.GridLayerOptions & { picture: HTMLCanvasElement }) => L.GridLayer
  function tinted(grid: Uint16Array, level: number, parchment: boolean): HTMLCanvasElement {
    const side = Math.sqrt(grid.length), canvas = document.createElement('canvas'), image = new ImageData(side, side)
    canvas.width = canvas.height = side
    const colours = new Map<number, number[] | null>()
    const colourOf = (zone: number): number[] | null => {
      const difficulty = ZONE_LEVELS[zone] && zoneDifficulty(ZONE_LEVELS[zone], level)
      const hex = difficulty && (parchment && difficulty === 'red' ? COLOURS.levelsRedOnParchment : COLOURS.levels[difficulty])
      return hex ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) : null
    }
    grid.forEach((zone, i) => {
      if (!zone) return
      if (!colours.has(zone)) colours.set(zone, colourOf(zone))
      const c = colours.get(zone)
      if (c) image.data.set([c[0]!, c[1]!, c[2]!, 255], i * 4)
    })
    canvas.getContext('2d')!.putImageData(image, 0, 0)
    return canvas
  }
  let tint: L.Layer | undefined, tintFor = 0
  $effect(() => {
    tint?.remove()
    tint = undefined
    const world = WORLDS.find((w) => w.continent === continent), asked = ++tintFor, at = level, view = map, opacity = onParchment ? TINT_ON_PARCHMENT : TINT_OPACITY
    if (!(maps.length > 0 && layers.levels && !inside && !threeD && world && view && at)) return
    void zoneGrid(world.name).then((grid) => {
      if (grid && asked === tintFor && view === map) tint = new TintLayer({ picture: tinted(grid, at, onParchment), bounds: WORLD_BOUNDS, minZoom: 0, maxZoom: 9, keepBuffer: 4, zIndex: 4, opacity, className: 'tint' }).addTo(view)
    })
  })
  // The pieces of the zones the character shown has not explored, shaded as MapUtils shades them on the game's own map:
  // the map stays whole, and what is left to explore stands out. A layer of its own (Unexplored areas), on both looks,
  // laid in multiply (.unexplored below): each piece's picture (main/parchment.ts, made with the parchment whatever the
  // look) is black, its alpha how much of each pixel of zoom 5 it paints, and is filled here with the colour. Over the
  // levels' tint, which would take the blue away. 2D only.
  type PieceList = Record<string, Record<string, [number, number, number, number]>>
  const pieceLists = new Map<string, Promise<PieceList>>(), pieceMasks = new Map<string, Promise<HTMLImageElement | null>>()
  const piecesOf = (folder: string): Promise<PieceList> => {
    if (!pieceLists.has(folder)) pieceLists.set(folder, fetch(`${TILES}/${folder}/parchment/pieces.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})))
    return pieceLists.get(folder)!
  }
  const maskOf = (folder: string, name: string): Promise<HTMLImageElement | null> => {
    const url = `${TILES}/${folder}/parchment/pieces/${name}.png`
    if (!pieceMasks.has(url)) pieceMasks.set(url, new Promise((done) => {
      const image = new Image()
      image.onload = () => done(image)
      image.onerror = () => done(null)
      image.src = url
    }))
    return pieceMasks.get(url)!
  }
  const UnexploredLayer = L.GridLayer.extend({
    createTile(this: L.GridLayer & { options: { folder: string; explored: Record<string, string[]> } }, coords: L.Coords, done: L.DoneCallback) {
      const { folder, explored } = this.options, canvas = document.createElement('canvas')
      canvas.width = canvas.height = 256
      void (async () => {
        const f = 2 ** (coords.z - PARCHMENT_ZOOM), left = coords.x * 256, top = coords.y * 256, wanted: Promise<[HTMLImageElement | null, number, number, number, number]>[] = []
        for (const [zone, pieces] of Object.entries(await piecesOf(folder))) {
          const seen = new Set(explored[zone] ?? [])
          for (const [piece, [x, y, w, h]] of Object.entries(pieces)) {
            const l = x * f - left, t = y * f - top
            if (!seen.has(piece) && l < 256 && t < 256 && l + w * f > 0 && t + h * f > 0) wanted.push(maskOf(folder, `${zone}-${piece.replace(':', '-')}`).then((m) => [m, l, t, w * f, h * f]))
          }
        }
        const g = canvas.getContext('2d')!, drawn = (await Promise.all(wanted)).filter(([image]) => image)
        g.globalCompositeOperation = 'lighter' // two pieces that overlap shade as much as one whole
        for (const [image, l, t, w, h] of drawn) g.drawImage(image!, l, t, w, h)
        g.globalCompositeOperation = 'source-in'
        g.fillStyle = COLOURS.unexplored
        g.fillRect(0, 0, 256, 256)
        // White under it, which multiply leaves as it is: the shade is whole, so laid over the next tile (on a Mac, below)
        // it does not darken where the two meet. Only in the pieces' boxes, on the ground: past the ground nothing is
        // under the tile and the white would show. Out to whole pixels, so none of the shade is left half clear.
        g.globalCompositeOperation = 'destination-over'
        g.fillStyle = '#fff'
        for (const [, l, t, w, h] of drawn) g.fillRect(Math.floor(l), Math.floor(t), Math.ceil(l + w) - Math.floor(l), Math.ceil(t + h) - Math.floor(t))
        done(undefined, canvas)
      })()
      return canvas
    },
  }) as unknown as new (options: L.GridLayerOptions & { folder: string; explored: Record<string, string[]> }) => L.GridLayer
  // As a string: the sheets come again with every change of any piece, the same pieces explored put nothing again.
  const exploredKey = $derived(explored ? JSON.stringify(explored) : '')
  let unexplored: L.Layer | undefined
  $effect(() => {
    unexplored?.remove()
    const world = WORLDS.find((w) => w.continent === continent)
    unexplored = maps.length > 0 && layers.unexplored && exploredKey && !inside && !threeD && world && parchment?.[world.name] && map
      ? new UnexploredLayer({ folder: world.name, explored: JSON.parse(exploredKey), bounds: WORLD_BOUNDS, minZoom: 0, maxZoom: 9, maxNativeZoom: PARCHMENT_ZOOM, keepBuffer: 4, zIndex: 5, className: 'unexplored' }).addTo(map)
      : undefined
  })
  // The same zones name the points of the map, the labels, the search and the pins (zoneAt): both continents, as a search finds on either.
  $effect(() => {
    if (maps.length) for (const world of WORLDS) void zoneGrid(world.name).then((grid) => grid && knowLand(world.continent, grid))
  })

  // Puts these rooms on the map, in place of the ones before.
  function showRooms(pieces: Piece[]): void {
    rooms?.remove()
    const box = boxOf(pieces)
    rooms = map && box ? new RoomsLayer({ pieces, bounds: boundsOfBox(box), keepBuffer: 2, zIndex: 4 }).addTo(map) : undefined
  }

  // The cities that are always shown from the inside, on the continent on show: the rooms of
  // whatever building stands at the middle of their map. Needs the list of the rooms.
  let cities: L.Layer | undefined
  function showCities(): void {
    cities?.remove()
    cities = undefined
    const world = inside ? undefined : interiors?.maps.find((m) => m.kind === 'world' && m.id === continent)
    if (!map || !world) return
    const buildings = new Set<number>()
    for (const id of ALWAYS_INSIDE) {
      const zone = maps.find((m) => m.id === id)
      if (!zone?.rect || zone.continent !== continent) continue
      const middle = unitsOfPlace(zone.rect, 50, 50)
      for (const b of buildingsAt(world.pieces, middle.x * YARDS_PER_UNIT, middle.y * YARDS_PER_UNIT)) buildings.add(b)
    }
    const pieces = world.pieces.filter((p) => buildings.has(p.building)), box = boxOf(pieces)
    // Not from far away: there a city is a few pixels, and its hundred pictures would be read for nothing.
    // 2.5 and not 3: at the half level under a whole minZoom Leaflet draws these tiles while the map moves and takes them away when it stops.
    if (box) cities = new RoomsLayer({ pieces, bounds: boundsOfBox(box), minZoom: 2.5, keepBuffer: 2, zIndex: 4 }).addTo(map)
  }

  // The caves and the mines of the continent on show, seen from outside: the rooms of the buildings
  // that lie under the ground (caves.json, main/caves.ts), over the terrain and see-through. Only
  // from close up: from far away a mine is a few pixels. A layer of its own, Caves. Where the
  // character is, under a roof, the rooms of that building are drawn whole over these.
  const CAVES_ZOOM = 7 // about a pixel a yard: a mine is a hundred pixels across
  const CAVES_OPACITY = 0.65 // the hill over the cave shows through
  let buried: Record<string, number[]> | undefined
  let caves: L.Layer | undefined
  function showCaves(): void {
    caves?.remove()
    caves = undefined
    const world = inside || !layers.caves ? undefined : interiors?.maps.find((m) => m.kind === 'world' && m.id === continent)
    const under = new Set(world && buried?.[continent])
    if (!map || !world || !under.size) return
    const pieces = world.pieces.filter((p) => under.has(p.building)), box = boxOf(pieces)
    if (box) caves = new RoomsLayer({ pieces, bounds: boundsOfBox(box), keepBuffer: 2, zIndex: 4, opacity: CAVES_OPACITY, className: 'caves' })
    fitCaves()
  }
  // On the map from CAVES_ZOOM up, and off it below, by hand. A layer's own minZoom is not used: half
  // a level under it Leaflet draws the tiles of the level above while the map moves and takes them
  // away when it stops, so the caves flickered while the map was dragged.
  function fitCaves(): void {
    if (!map || !caves) return
    if (map.getZoom() < CAVES_ZOOM) caves.remove()
    else if (!map.hasLayer(caves)) caves.addTo(map)
  }
  $effect(() => {
    void layers.caves
    void inside
    showCaves()
  })

  // What the middle of the map shows, for the readout, while the map does not follow the character:
  // someone moving the map to explore reads what is being looked at, not where the character stands.
  // The zone in the middle of the map, for a gathering loop: only while the list with its command is open.
  let loopZone = $state.raw<GameMap | null>(null)
  function look(): void {
    const c = layersOpen && (kindsOpen === 'ore' || kindsOpen === 'herbs') && !inside ? map?.getCenter() : undefined
    loopZone = (c && zoneAt(maps, continent, { x: c.lng, y: -c.lat })?.zone) ?? null
    if (browsing && inside) return void (looking = { zone: inside.name, where: '' }) // a dungeon opened from outside: its name, not the character's place
    if (!map || following || inside) return void (looking = null)
    // From far, where the pins of a zone are not shown, it is the continent that is looked at, not the zone in its middle.
    const middle = map.getCenter(), found = map.getZoom() < PIN_ZOOM ? null : zoneAt(maps, continent, { x: middle.lng, y: -middle.lat })
    looking = { zone: found?.zone.name ?? NAMES[continent], where: found ? placeText(found.place) : '' }
  }
  $effect(look) // following, the continent on show, a dungeon entered or left, or opened from outside

  // Writes the names of the continent on show: its regions, its towns, its points
  // of interest and the areas of its zones. A city has a map of its own but is not a region:
  // its name comes with the towns.
  function writeNames(): void {
    labels.clearLayers()
    named = []
    const name = (tier: NameTier, text: string, at: L.LatLng): void => {
      const html = `<span>${text.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)}</span>`
      named.push({ tier, text, at, sizes: {}, marker: L.marker(at, { interactive: false, keyboard: false, icon: L.divIcon({ className: `place ${tier}`, html, iconSize: [0, 0] }) }).addTo(labels) })
    }
    // A map of no area owns no ground and names nothing (Zephras Isle's 2665, an older picture of the island).
    const zones = maps.filter((m) => m.level === 'zone' && m.continent === continent && m.rect && m.area)
    // ponytail: a city is told from a region by the size of its map (Stormwind, the largest, is 2.0 million
    // square yards; Moonglade, the smallest region, 3.5). Read the kind of area from the game if a city ever outgrows this.
    for (const m of zones) if ((m.rect!.maxX - m.rect!.minX) * (m.rect!.maxY - m.rect!.minY) > CITY_UNDER) name('region', m.name, boundsOf(m).getCenter())
    for (const p of places) if (p.continent === continent) name(p.kind, p.name, at(p))
    named.sort((a, b) => tierRank(a.tier) - tierRank(b.tier))
    names3dSet()
    layout()
  }

  // Which names show: the kinds that belong to this zoom, none touching another or the arrow.
  // A name fades in and out as it gains and loses its place.
  function layout(): void {
    if (!map) return
    if (!layers.zones || inside || onParchment) return void labels.remove()
    labels.addTo(map)
    const view = map, zoom = view.getZoom(), size = view.getSize(), boxes: NameBox[] = []
    // From far away the regions are written smaller, so that most of them fit on a whole continent.
    const scale = zoom < FAR ? 'far' : 'near'
    holder.classList.toggle('far', scale === 'far')
    named.forEach((n, id) => {
      const span = n.marker.getElement()?.firstElementChild as HTMLElement | null
      if (!span || !tierShows(n.tier, zoom)) return
      const p = view.latLngToContainerPoint(n.at)
      // A little past the edges too, so a name is there already when the map is dragged to it.
      if (p.x < -300 || p.y < -200 || p.x > size.x + 300 || p.y > size.y + 200) return
      const [width, height] = (n.sizes[scale] ??= [span.offsetWidth, span.offsetHeight])
      if (!width) return void delete n.sizes[scale] // not drawn yet: measured the next time
      // Whole inside the frame, or not at all: half a name under the moulding reads as a mistake.
      const whole = p.x - width / 2 >= EDGE && p.x + width / 2 <= size.x - EDGE && p.y - height / 2 >= EDGE && p.y + height / 2 <= size.y - EDGE
      if (whole) boxes.push({ id, x: p.x, y: p.y, width, height })
    })
    // Kept clear: the arrow, and what is written or pressed over the map (the zone and its coordinates, the buttons).
    const frame = holder.getBoundingClientRect()
    const clear = [...holder.parentElement!.querySelectorAll('.corner, .readout')].map((el) => {
      const r = el.getBoundingClientRect()
      return { left: r.left - frame.left, top: r.top - frame.top, right: r.right - frame.left, bottom: r.bottom - frame.top }
    })
    avoid3d = [...clear]
    const me = view.hasLayer(arrow) ? view.latLngToContainerPoint(arrow.getLatLng()) : null
    if (me) clear.push({ left: me.x - 18, top: me.y - 18, right: me.x + 18, bottom: me.y + 18 })
    const shown = fitNames(boxes, clear)
    named.forEach((n, id) => n.marker.getElement()?.classList.toggle('on', shown.has(id)))
  }
  // The arrow and the map that follows it move at every frame: the names are laid out a moment
  // later, once for all the moves of that moment.
  let laying = 0
  const layoutSoon = (): void => {
    laying ||= window.setTimeout(() => {
      laying = 0
      layout()
    }, 150)
  }

  // Puts a continent on the map: its tiles and the names written over it.
  function show(which: Continent, fit: boolean): void {
    if (!map) return
    ground(WORLDS.find((w) => w.continent === which)!.name)
    inside = null
    insideNpc = insideBoss = null
    browsing = null
    if (labelled && labelled.continent !== which) labelled = null
    showRooms([])
    under = ''
    pins.clearLayers()
    continent = which
    writeNames()
    showCities()
    showCaves()
    // Zephras Isle has no map of a continent, only its zone's, which is the whole island.
    const whole = maps.find((m) => m.level === 'continent' && m.continent === which && m.parent !== 0) ?? maps.find((m) => m.level === 'zone' && m.continent === which && m.parent !== 0)
    // At once: a zoom still running would end by putting this view back over whatever came after it.
    if (fit && whole?.rect) map.fitBounds(boundsOf(whole), { animate: false })
  }

  // The bosses on the map of the dungeon on show, and which of them the addon tells are killed: a
  // boss killed is drawn dark with a red cut across, and its name is struck out.
  // The door of a dungeon or a raid: the swirl the game's own maps mark it with, from the player's game (blue for
  // a dungeon, green for a raid), larger than the other pins so that it stands out. The picture has a glow around
  // the swirl, which is about half of it. Where the game's picture is not there, the drawn door.
  const DOOR = 44
  // How faded a flight master is whose flight path the character has not discovered, and how big the hearthstone beside
  // its inn: chosen by the user on 29 November 2026 among three (design/route-planner/hearth-trial.js).
  const UNLEARNED = 0.45, HEARTH = 18
  // A dock: a dark disc ringed in the colour of what calls there, a galleon or a zeppelin with its gondola
  // on it, and from near enough (DOCK_NAMES) beside it the name of the dock and where it goes, in the game's names:
  // as text, never as markup. A sign where a way leaves the continent shown: an arrow and where it goes on.
  const VESSEL_COLOURS = { ship: '#00bfff', zeppelin: '#ff591a' } as const
  const DOCK_NAMES = 5.5
  const DOCK_GLYPHS = {
    ship: '<path d="M1.4 11.6h12.2l1.4-2h3.6l-1.6 5.6c-.2.9-1 1.5-1.9 1.5H5.2c-.8 0-1.5-.5-1.8-1.2z"/><path d="M8.4 1.6h1v10h-1z"/><path d="M5.6 2.8h6.2c-.4 1-.4 2.1 0 3.1H5.6c.4-1 .4-2.1 0-3.1zM4.4 6.6h8.6c-.5 1.4-.5 2.9 0 4.2H4.4c.5-1.3.5-2.8 0-4.2z"/><path d="M9.4 1.6l2.4.8-2.4.8z"/>',
    zeppelin: '<ellipse cx="9" cy="7.4" rx="7.6" ry="4.4"/><path d="M15.2 5l3.6-2.6v10L15.2 9.8z"/><path d="M6 13.6h5.8l-.9 2.6H6.9z"/><path d="M7 11.4l-.6 2.4h1l.4-2.2zM10.8 11.4l.6 2.4h-1l-.4-2.2z"/>',
  }
  /** leaves: when it does, after where it goes. */
  function dockIcon(kind: 'ship' | 'zeppelin', name: string, words: string, leaves: HTMLElement): L.DivIcon {
    const mark = document.createElement('div')
    mark.className = `dock ${kind}`
    mark.innerHTML = `<svg viewBox="0 0 20 20" width="16" height="16" fill="#fff">${DOCK_GLYPHS[kind]}</svg>`
    const label = document.createElement('b')
    const small = document.createElement('small')
    small.append(`${words} `, leaves)
    label.append(Object.assign(document.createElement('span'), { textContent: name }), small)
    mark.append(label)
    return L.divIcon({ className: 'door', iconSize: [sized(24), sized(24)], html: mark })
  }
  function signIcon(kind: 'ship' | 'zeppelin', words: string, angle: number): L.DivIcon {
    const mark = document.createElement('div')
    mark.className = `sign ${kind}`
    mark.innerHTML = `<svg viewBox="0 0 12 12" width="14" height="14" style="rotate:${angle}deg"><path d="M2 2l8 4-8 4 2-4z" fill="${VESSEL_COLOURS[kind]}" stroke="#000" stroke-width="1"/></svg>`
    mark.append(Object.assign(document.createElement('b'), { textContent: words }))
    return L.divIcon({ className: 'door', iconSize: [16, 16], html: mark })
  }
  function doorIcon(raid: boolean): L.DivIcon {
    const size = sized(DOOR), mark = document.createElement('div'), picture = new Image(size, size)
    mark.className = 'swirl'
    picture.alt = ''
    picture.onerror = () => (mark.innerHTML = pin('dungeon', sized(pinSize('dungeon'))))
    picture.src = `${TILES}/icons/${raid ? 'raid' : 'dungeon'}.png`
    mark.append(picture)
    return L.divIcon({ className: 'door', iconSize: [size, size], html: mark })
  }
  const bossIcon = (gone: boolean, rare: boolean): L.DivIcon => {
    const size = rare ? 26 : 22
    return L.divIcon({ className: gone ? 'door' : 'door boss', iconSize: [size, size], html: pin(rare ? (gone ? 'rareSlain' : 'rareBoss') : gone ? 'slain' : 'boss') })
  }
  let bosses = $state.raw<{ name: string; rare: boolean; marker: L.Marker; u: number; v: number; gone?: boolean }[]>([])
  // The same Set while the same bosses are dead: the addon tells them every second inside, and the route is made again on a new one.
  let deadBefore = new Set<string>()
  const dead = $derived.by(() => {
    const now = killedIn(kills, inside?.id)
    return now.size === deadBefore.size && [...now].every((name) => deadBefore.has(name)) ? deadBefore : (deadBefore = now)
  })
  $effect(() => {
    for (const boss of bosses) {
      const gone = dead.has(nameOfBoss(boss.name))
      if (gone === boss.gone) continue // the section comes again and again, unchanged
      boss.gone = gone
      boss.marker.setIcon(bossIcon(gone, boss.rare))
      // The name is there already: its look changes where it is, and for when it is drawn again.
      const name = boss.marker.getTooltip()
      if (name) name.options.className = gone ? 'boss-name dead' : 'boss-name'
      name?.getElement()?.classList.toggle('dead', gone)
    }
  })

  // The trainers inside the dungeon on show (dungeon-trainers.ts), with the Trainers layer: the picture of the world map's
  // trainers, and the name written under it, as a boss's. A click opens its panel.
  const insideTrainers = L.layerGroup()
  function trainerIcon(p: FixedPin): L.DivIcon {
    const mark = document.createElement('div'), picture = new Image(24, 24)
    picture.alt = ''
    picture.onerror = () => (mark.innerHTML = pin('service'))
    picture.src = `${TILES}/icons/${iconOf(p)}.png`
    mark.append(picture)
    return L.divIcon({ className: 'door trainer', iconSize: [24, 24], html: mark })
  }
  $effect(() => {
    insideTrainers.clearLayers()
    const m = inside
    if (!map || !m || !layers.trainers) return void insideTrainers.remove()
    for (const p of fixed) {
      if (p.inside?.map !== m.id || !serves(p, side) || !trainerShown(p)) continue
      const name = document.createElement('span')
      name.append(p.name, document.createElement('br'), Object.assign(document.createElement('small'), { textContent: p.sub ?? t('app.now.trainer') }))
      L.marker(atYards(p.inside), { keyboard: false, icon: trainerIcon(p) })
        .bindTooltip(name, { permanent: true, direction: 'bottom', offset: [0, 11], className: 'boss-name trainer-name' })
        .on('click', () => ((insideBoss = null), (insideNpc = { ...p })))
        .addTo(insideTrainers)
    }
    insideTrainers.addTo(map)
  })

  // Puts a dungeon or a raid on the map: its ground dimmed, its rooms, its bosses and its entrance.
  // wing: of a map with several, the one to put in view.
  function showInside(m: InteriorMap, wing?: string): void {
    if (!map) return
    labels.clearLayers()
    named = []
    pins.clearLayers()
    inside = m
    labelled = null
    insideNpc = insideBoss = null
    showCities()
    showCaves()
    levels = Math.max(0, ...m.pieces.filter((p) => ofDungeon(m.id, p)).map((p) => p.level))
    showUpTo(levels)
    // The dungeons of this map: one, or its wings.
    const dungeons = [...DUNGEON_PINS, ...NEW_DUNGEON_PINS].filter((d) => d.map === m.id)
    const bossMarks: typeof bosses = []
    pinned = dungeons.length > 0
    // A boss: its skull, and its name written under it, there without the pointer on it. On a second
    // screen nobody hovers while playing. Those of the pins, then the ones the pins lacked.
    const all = [...dungeons.flatMap((d) => d.bosses.map(([name, u, v]) => [name, u, v, d.name] as const)), ...MORE_BOSS_PINS.filter(([map]) => map === m.id).map(([, name, u, v]) => [name, u, v, m.name] as const)]
    // How high each stands, where that is known: the 3D view puts it on its own floor (pins3d.ts). The 2D map has no use for it.
    const high = PIN_HEIGHTS[m.id] ?? {}
    const pinAt = (u: number, v: number, name: string): L.LatLng => L.latLng(atYards({ u, v }).lat, atYards({ u, v }).lng, high[name])
    for (const [name, u, v, place] of all) {
      // A rare boss is not there in every run: a silver ring, and said in its name.
      const rare = RARE_BOSSES.has(nameOfBoss(name)), shown = gameName(name)
      bossMarks.push({ name, rare, u, v, gone: false, marker: L.marker(pinAt(u, v, name), { keyboard: false, icon: bossIcon(false, rare) }).bindTooltip(rare ? t('map.pins.rareBoss', { name: shown }) : shown, { permanent: true, direction: 'bottom', offset: [0, rare ? 11 : 9], className: 'boss-name' }).on('click', () => openBoss(m.id, name, gameName(place))).addTo(pins) })
    }
    // The entrances: each wing's, and the other doors of the map where the app knows where they put the player in
    // (Uldaman's back door). Where there are several, each is named as its door on the world map is.
    const first = FIRST_ENTRANCE[m.id], more = MORE_DOORS.filter((d) => d.map === m.id && d.inside)
    for (const d of dungeons) {
      if (d.entrance)
        L.marker(pinAt(d.entrance[0], d.entrance[1], d.name), { keyboard: false, icon: doorIcon(m.kind === 'raid') })
          .bindTooltip(dungeons.length > 1 ? t('map.pins.entranceOf', { name: gameName(d.name) }) : first && more.length ? t(`map.pins.doors.${first}`) : t('map.pins.entrance'), { direction: 'top', offset: [0, -13], className: 'tip' })
          .addTo(pins)
    }
    for (const d of more)
      L.marker(atYards({ u: d.inside![0], v: d.inside![1] }), { keyboard: false, icon: doorIcon(m.kind === 'raid') })
        .bindTooltip(t(`map.pins.doors.${d.entrance}`), { direction: 'top', offset: [0, -13], className: 'tip' })
        .addTo(pins)
    bosses = bossMarks
    // A map in parts far apart (partsOf): one at a time, the wing asked for, the character's or the one with the most
    // rooms; the buttons beside its name go to the others. Its wings where the pins tell them, its groups of rooms else.
    const apart = partsOf(m.pieces)
    parts = apart.length < 2 ? [] : dungeons.length > 1 ? dungeons.map((d) => ({ box: d.bounds, name: d.name })) : apart.map((box) => ({ box }))
    const here = pos?.inst?.id === m.id ? yardsInside(pos.inst) : undefined, asked = parts.findIndex((p) => p.name === wing)
    partShown = asked >= 0 ? asked : here ? partAt(parts.map((p) => p.box), here) : 0
    const framed = dungeons.filter((d) => d.name === wing)
    const box =
      FRAMES[m.id] ??
      (parts.length
        ? parts[partShown]!.box
        : dungeons.length
        ? (framed.length ? framed : dungeons).reduce<Box>((all, d) => [Math.min(all[0], d.bounds[0]), Math.min(all[1], d.bounds[1]), Math.max(all[2], d.bounds[2]), Math.max(all[3], d.bounds[3])], [Infinity, Infinity, -Infinity, -Infinity])
        : boxOf(m.pieces))
    if (box) map.fitBounds(boundsOfBox(box), { animate: false }) // at once: the arrow is placed against this view
  }

  // The parts of the dungeon on show that lie far apart, framed one at a time, and the one in view; none for most.
  let parts = $state.raw<{ box: Box; name?: string }[]>([])
  let partShown = $state(0)
  function showPart(i: number): void {
    if (!map || !parts[i]) return
    stay()
    partShown = i
    map.fitBounds(boundsOfBox(parts[i].box), { animate: false })
  }

  // The level the character is on shows by itself each time it changes; a level picked by hand stays until then.
  let onLevel: number | undefined
  $effect(() => {
    const level = levelShown(pos?.inst, levels)
    if (level === onLevel) return
    onLevel = level
    if (inside && !browsing && level !== undefined && level <= levels && level !== upTo) showUpTo(level)
  })

  // Shows the rooms up to a level: the ones above are taken off, to see what they cover. The ground is dimmed under them, but not in the open air.
  function showUpTo(level: number): void {
    if (!inside) return
    upTo = level
    ground(inside.ground ?? '', openAir(inside.id, level, levels) ? 1 : GROUND_INSIDE)
    showRooms(roomsShown(inside.id, inside.pieces, level, levels))
  }

  /**
   * Shows the map of a dungeon or a raid from outside it, with its bosses and its entrance; false where
   * the app has no rooms of it. The character in it: the map follows the character there, as always.
   */
  /** Opens the Layers menu: the link of an entry of What's new that tells of a layer. */
  export function openLayers(): void {
    layersOpen = true
  }

  export function openDungeon(id: number, wing?: string): boolean {
    const m = interiors?.maps.find((d) => d.id === id && d.kind !== 'world')
    if (!map || !m) return false
    if (pos?.inst?.id === id) {
      browsing = null
      following = true
      showInside(m, wing)
      place(true)
      return true
    }
    // Opened from another dungeon opened so: Back still goes to where the player was before the first.
    if (!browsing) {
      const center = map.getCenter(), found = inside ? undefined : zoneAt(maps, continent, { x: center.lng, y: -center.lat })
      browsing = { inst: pos?.inst?.id ?? null, continent, center, zoom: map.getZoom(), following, paused, dungeon: inside !== null, from: inside?.name ?? found?.zone.name ?? NAMES[continent] }
    }
    stay()
    showInside(m, wing)
    arrow.remove() // the character is not in there
    return true
  }

  /** Opens the map of a dungeon on one of its bosses, with the panel of what it drops (the shopping list, M10-F20). */
  export function showBoss(id: number, name: string, place: string): void {
    if (!map || !openDungeon(id, place)) return
    stay()
    const boss = bosses.find((b) => nameOfBoss(b.name) === nameOfBoss(name))
    if (boss) map.setView(boss.marker.getLatLng(), map.getZoom() + 1, { animate: false })
    openBoss(id, name, gameName(place))
  }

  // Back from a dungeon opened from outside: to the view the player had, or to the dungeon the character is in.
  function goBack(): void {
    const from = browsing
    if (!map || !from) return
    browsing = null
    following = from.following
    paused = from.paused
    if (!from.dungeon) {
      show(from.continent, false)
      map.setView(from.center, from.zoom, { animate: false })
    }
    place(true)
  }

  // A continent picked while the character is in a dungeon stays on show, as a dungeon opened from outside does:
  // until Back, Follow, or the character going out of the instance or into another.
  function choose(which: Continent): void {
    const keep = browsing?.inst != null ? browsing : inside && pos?.inst ? { inst: pos.inst.id, following: true, paused: false, dungeon: true, from: inside.name } : null
    stay()
    show(which, true)
    if (keep && map) browsing = { ...keep, continent: which, center: map.getCenter(), zoom: map.getZoom() }
  }

  /**
   * Takes the map to a place and opens the label on it: for a row chosen in the panel, for a
   * result of the search. zoom: how near to look, when the map is farther than that.
   */
  export function goTo(to: { continent: Continent; at: Point; title: string; where?: string; zoom?: number; whole?: GameMap; dungeon?: { id: number; wing?: string; at?: Yards }; item?: number; wowhead?: Wowhead }): void {
    if (!map || !maps.length) return
    // Someone inside a dungeon: its map, on that place, and the panel of the trainer standing there. Where the app has
    // no rooms of the dungeon, its door on the world map.
    if (to.dungeon?.at && openDungeon(to.dungeon.id, to.dungeon.wing)) {
      stay()
      const id = to.dungeon.id, there = fixed.find((p) => p.inside?.map === id && p.name === to.title)
      // With the entrance it is walked to from: the one of its door, else the dungeon's.
      const door = MORE_DOORS.find((d) => d.map === id && d.entrance === there?.inside?.door)?.inside ?? [...DUNGEON_PINS, ...NEW_DUNGEON_PINS].find((d) => d.map === id && d.entrance)?.entrance
      if (door) map.fitBounds(L.latLngBounds([atYards(to.dungeon.at), atYards({ u: door[0], v: door[1] })]).pad(0.25), { animate: false })
      else map.setView(atYards(to.dungeon.at), map.getZoom() + 1, { animate: false })
      if (there) insideNpc = { ...there }
      return
    }
    stay()
    if (inside || continent !== to.continent) show(to.continent, false)
    const view = map
    // whole: a zone was asked for, and all of it is put in view.
    if (to.whole?.rect) view.fitBounds(boundsOf(to.whole), { animate: false })
    else view.setView(at(to.at), Math.max(view.getZoom(), to.zoom ?? 5), { animate: false })
    const found = zoneAt(maps, to.continent, to.at)
    // A dungeon: its door, labelled as a click on it labels it; Dungeon Map opens the wing that was found.
    const door = to.dungeon && travel.doors.find((d) => d.continent === to.continent && d.x === to.at.x && d.y === to.at.y)
    if (door) {
      labelPin(to.at, door.names.join(', '), [doorName(door)], found, behindDoor(door), to.dungeon!.wing)
      return
    }
    labelled = {
      units: to.at,
      continent: to.continent,
      title: to.title,
      // The caller may know the zone better: where two maps overlap, the point alone does not tell.
      where: to.where ?? (found ? placeText(found.place, found.zone.name) : ''),
      spot: spotOf(at(to.at)),
      box: frameSize(),
      pin: found ? { m: found.zone.id, ...found.place } : null,
      ...(to.item && { item: to.item }), // an item found: its picture beside the name
      ...(to.wowhead && { wowhead: to.wowhead }),
    }
    // A vendor or a trainer found, by its name or as the one who sells the item found: its panel opens as for a click on its pin.
    // The nearest to the place: in a town several vendors of one thing stand within a step of the map.
    const target = at(to.at), far = (l: (typeof laid)[number]): number => view.distance(target, l.at)
    const npc = laid.filter((l) => panelFor(l.pin, to) && far(l) < 1).sort((a, b) => far(a) - far(b))[0]?.pin
    if (npc) labelled.npc = { ...npc }
  }

  // A click on a pin opens the label on it, as on any point of the map: its name, and under it what
  // the pin is. on: the zone the pin was placed by, since where two maps overlap the point alone does not tell.
  function labelPin(units: Point, title: string, notes: string[], on = zoneAt(maps, continent, units), dungeons?: { id: number; name: string; raid: boolean }[], wing?: string): void {
    if (!map) return
    if (holder.clientWidth < 640) layersOpen = false // on a narrow map the menu would lie over the label
    labelled = {
      units,
      continent,
      title,
      notes,
      where: on ? placeText(on.place, on.zone.name) : '',
      spot: spotOf(at(units)),
      box: frameSize(),
      pin: on ? { m: on.zone.id, ...on.place } : null,
      dungeons,
      wing,
    }
  }

  // A ring around one pin: the one whose row in the Now panel is under the pointer. The map does
  // not move for it: a pin out of view stays out of view.
  const ring = L.marker([0, 0], { interactive: false, keyboard: false, zIndexOffset: 2000, icon: L.divIcon({ className: 'ring', iconSize: [34, 34] }) })
  export function pointAt(to: { continent: Continent; at: Point; key?: string } | null): void {
    // A quest of the log (its row's key is q:name) comes in front of the rest of the pins.
    front = to?.key?.startsWith('q:') ? to.key.slice(2) : null
    if (!map || !to || inside || to.continent !== continent) return void ring.remove()
    ring.setLatLng(at(to.at)).addTo(map)
  }

  // The map goes to a place opened on purpose, and stays there until Follow.
  function stay(): void {
    following = paused = false
  }
  // The map is moved by hand: Follow only waits, unless it was off.
  function letGo(): void {
    paused ||= following
    following = false
  }
  // The wait before the map goes back: the line on the Follow button, whose end is the end of the wait. It starts again at
  // every touch of the map, and stands still only while a button is held down: a label or Filters left open does not keep it.
  const waits = $derived(paused && !following && again.after > 0)
  let askDungeons = $state(false) // the question of switch3d
  let held = $state(false)
  let wait: Animation | undefined
  function drain(line: HTMLElement): { destroy: () => void } {
    const run = line.animate({ transform: ['scaleX(1)', 'scaleX(0)'] }, { duration: again.after * 1000, fill: 'forwards', easing: still() ? 'steps(10)' : 'linear' })
    run.onfinish = follow
    if (held) run.pause()
    wait = run
    return { destroy: () => (run.cancel(), (wait = undefined)) }
  }
  function stir(): void {
    if (wait) wait.currentTime = 0
  }
  $effect(() => {
    const stop = held
    if (!waits || !again.after || !wait) return
    stir()
    if (stop) wait.pause()
    else wait.play()
  })

  function follow(): void {
    following = !following
    paused = false
    if (!following) return
    browsing = null // back to the character, out of whatever was opened to look at
    place(true)
  }
  // Another session of the live demo (M32-F6), in another zone: the map goes there with the arrow. Never in the app.
  let run = visitor.run
  $effect(() => {
    if (visitor.run === run) return
    run = visitor.run
    if (!untrack(() => following)) untrack(follow)
  })

  // The arrow goes to a new place, it does not jump there: at every frame it is put where the
  // character was a moment ago (glide.ts), and the map that follows is put under it.
  const TOO_FAR = 100 // yards: beyond this it is a portal or a hearthstone, and the arrow jumps
  let trail: Fix[] = [], gliding = 0
  let tied = false // the map moves with the arrow, frame by frame
  let seen = true // the map is on the page and in sight (onMount)
  let zooming = false // a zoom is running: the map is left alone until its end
  function frame(): void {
    const now = whereAt(trail, Date.now() - BEHIND), here = L.latLng(now.y, now.x)
    arrow.setLatLng(here)
    if (map && following && tied && !zooming) {
      map.panTo(here, { animate: false, noMoveStart: true })
      // The 2D map goes by whole pixels of its own, a quarter of a yard at its nearest: up close the 3D view would shake round the character.
      if (threeD && terrain) terrain.look({ ...terrain.looking(), x: here.lng * YARDS_PER_UNIT, z: -here.lat * YARDS_PER_UNIT })
    }
    layoutSoon()
    gliding = now.arrived ? 0 : requestAnimationFrame(frame)
  }
  // How the character goes where the arrow is now, for its moves on the 3D view (player3d.ts).
  const PACE_OVER = 400 // milliseconds a walk is told from a run over (measured on a real one: design/npc-models/pace-sim.ts)
  function going(): Goes {
    const time = Date.now() - BEHIND, over = gliding ? paceAt(trail, time, PACE_OVER) : { x: 0, y: 0 }, now = gliding ? paceAt(trail, time, 0) : over
    return {
      pace: { speed: Math.hypot(over.x, over.y) * YARDS_PER_UNIT, to: (Math.atan2(over.x, over.y) * 180) / Math.PI },
      speed: Math.hypot(now.x, now.y) * YARDS_PER_UNIT,
      swims: pos?.swim === true,
      ghost: death?.ghost === true,
    }
  }
  function glide(here: L.LatLng, jump: boolean): void {
    const fix = { at: readAt ?? Date.now(), x: here.lng, y: here.lat }, last = trail.at(-1)
    const yards = last ? Math.hypot(fix.x - last.x, fix.y - last.y) * YARDS_PER_UNIT : Infinity
    if (jump || still() || !seen || !map?.hasLayer(arrow) || yards > TOO_FAR) {
      cancelAnimationFrame(gliding)
      gliding = 0
      trail = [fix]
      layoutSoon()
      return void arrow.setLatLng(here)
    }
    const longer = addFix(trail, fix)
    if (longer === trail) return // the same place told again
    trail = longer
    gliding ||= requestAnimationFrame(frame)
  }

  // Puts the arrow on a place, turned as the character is. jump: at once, without the way there.
  function mark(here: L.LatLng, jump = false): void {
    if (!map) return
    glide(here, jump)
    if (layers.arrow) arrow.addTo(map)
    else arrow.remove()
    if (pos?.facing === undefined) return
    const turn = 360 - pos.facing // the game counts anticlockwise from north
    // It turns as it sets off on the stretch that ends where the game told this facing.
    if (gliding) setTimeout(() => turnTo(turn), BEHIND - PERIOD)
    else turnTo(turn)
  }

  // The arrow on a place, and the map with it when it follows. loose: the map moves only once the
  // arrow is at its edge, so a dungeon that fits the window stays still.
  function point(here: L.LatLng, jump: boolean, loose = false): void {
    if (!map) return
    mark(here, jump)
    tied = !loose
    if (!following) return
    if (jump) map.panTo(here, { animate: false })
    // In a dungeon the map goes after an arrow that reached its edge.
    else if (loose && !map.getBounds().pad(-0.05).contains(here)) map.panTo(here, { animate: !still(), duration: 0.9, easeLinearity: 1 })
    // A map left off a still arrow (a zoom on another point) goes back to it.
    else if (!loose && !gliding && !map.getCenter().equals(here)) map.panTo(here, { animate: !still(), duration: 0.35 })
  }

  // Where the character is on the map, or nothing: a place with no map, or one outside the worlds the map draws.
  let placed = false
  let arriving: number | null = null // yards the 3D view showed when the character went into a dungeon, until its first place in it
  let under = '' // the buildings whose rooms are on show on a continent: the character is under their roof
  function place(jump = false): void {
    if (!map || !maps.length) return
    // A dungeon opened from outside stays on show while the character stays where it was; going into
    // an instance or out of one, the map follows the game again.
    if (browsing) {
      if ((pos?.inst?.id ?? null) === browsing.inst) return void arrow.remove()
      browsing = null
      following = true
    }
    // Inside a dungeon or a raid the app has the rooms of: that is the map, whatever was on show.
    const inst = pos?.inst, dungeon = inst && interiors?.maps.find((m) => m.id === inst.id && m.kind !== 'world')
    if (inst && dungeon) {
      const entering = inside?.id !== dungeon.id
      // Entered from the 3D view, the view stays as far from the arrow as it was outside (M23-F24).
      if (entering) arriving = threeD && terrain ? terrain.looking().seen : null
      if (entering) showInside(dungeon)
      offMap = false
      placed = false // back in the world, the map goes to where the character comes out
      me = null
      const where = yardsInside(inst)
      if (!where) return void arrow.remove() // the game does not tell the place in here
      if (following && parts.length) partShown = partAt(parts.map((p) => p.box), where)
      // On the way in the whole dungeon is in view, and stays so while the arrow is well inside it. In 3D the view
      // goes with the arrow as it does outside: the cut is over the arrow's floor, and what is far from it is cut too.
      if (threeD && terrain) {
        if (arriving !== null) terrain.look({ ...terrain.looking(), seen: arriving })
        point(atYards(where), entering || jump || arriving !== null)
      } else if (entering) mark(atYards(where), true)
      else point(atYards(where), jump, true)
      arriving = null
      return
    }
    const leaving = inside !== null
    const zone = pos?.map === undefined ? undefined : maps.find((m) => m.id === pos!.map)
    if (!zone?.rect || zone.continent === null || pos?.x === undefined || pos.y === undefined) {
      if (leaving) show(continent, true)
      offMap = pos !== undefined
      me = null
      arrow.remove()
      return
    }
    offMap = false
    const units = unitsOfPlace(zone.rect, pos.x, pos.y), here = at(units)
    if (me?.units.x !== units.x || me.units.y !== units.y || me.continent !== zone.continent) me = { units, continent: zone.continent }
    if (zone.continent !== continent || leaving) {
      if (!following && placed && !leaving) return void arrow.remove() // the player is looking at the other continent
      show(zone.continent, false)
    }
    if (!placed) {
      mark(here)
      // As near as the player had the map when it last followed the character; the whole zone until they have zoomed it.
      const kept = Number(localStorage.getItem('mapZoom'))
      if (kept) map.setView(here, kept, { animate: false })
      else map.fitBounds(boundsOf(zone), { animate: false })
      placed = true // after the view: the zoom that frames a zone is not one the player chose
    } else point(here, jump)

    // Under a roof (a cave, a mine, a house): the rooms of that building go over the ground.
    const world = pos.indoors || ROOFED.has(zone.id) ? interiors?.maps.find((m) => m.kind === 'world' && m.id === zone.continent) : undefined
    const buildings = world ? buildingsAt(world.pieces, units.x * YARDS_PER_UNIT, units.y * YARDS_PER_UNIT) : new Set<number>()
    const now = [...buildings].join()
    if (now !== under) {
      under = now
      showRooms(world ? world.pieces.filter((p) => buildings.has(p.building)) : [])
    }
  }

  // The 3D view of the continent (terrain3d.ts; ui.md, section 4), over the 2D map, made the first
  // time it is asked for. The 2D map stays under it and keeps the place: the view goes from one to
  // the other at the same point and zoom, and what moves the map by itself (search, Follow, the
  // continents, + and -) moves the 3D view with it.
  let threeD = $state(false)
  let terrainHost: HTMLDivElement
  let pinsHost: HTMLDivElement
  let compassHost: HTMLButtonElement
  let terrain: Terrain | undefined
  let daylight = $state<Terrain['daylight'] | null>(null) // the terrain's, for the ring of the hour
  // What the 2D map lays on the ground, on the 3D view too (pins3d.ts).
  let pins3d: Pins3d | undefined
  // Where a point of the map is on screen, on the view on show: a label stays on its point in 3D too.
  const spotOf = (ll: L.LatLng): L.Point => (threeD && pins3d ? pins3d.spot(ll) : map!.latLngToContainerPoint(ll))
  const TILT = 0.9 // how far the 3D view is tilted when it first opens
  let tilted = TILT // how far the 3D view was tilted when it was left (TILT if it was left straight down); it comes back turned as the 2D map is
  // The compass, under the 2D map and the 3D view alike: lying flat and turned as the 2D map is, or as the 3D view
  // looks (terrain3d.ts turns it there). three.js comes with it, after the map is up.
  let compass = $state<Compass | undefined>()
  // None when the map has gone meanwhile, and its button with it.
  const compassReady = async (): Promise<Compass | undefined> => {
    const { Compass } = await import('./compass')
    return map && (compass ??= new Compass(compassHost))
  }
  function compassAt(bearing: number): void {
    compass?.turn(0, (bearing * Math.PI) / 180)
    compass?.render()
  }
  // Heading up: while the map follows the character it turns with it, the way it faces at the top, in 2D (spin) and
  // in 3D (terrain3d.ts). The compass or N turns it on and off; a drag lets the character go, and the map stays as it
  // was turned until Follow.
  // headingUp is the choice, kept; turning is what the view does now, and what the compass shows: a click on a
  // compass gone dark after a drag turns with the character again, it does not turn the choice off.
  let headingUp = $state(localStorage.getItem('headingUp') === '1')
  const turning = $derived(headingUp && following)
  function setHeadingUp(on: boolean): void {
    headingUp = on
    localStorage.setItem('headingUp', on ? '1' : '0')
    if (on && !following) follow()
    else if (!on && threeD) void terrain?.north()
    else if (!on) northing = true
    spinSoon()
  }
  $effect(() => {
    void turning
    untrack(spinSoon)
  })
  let zoomed2d = false // the 2D map was zoomed by itself, not to follow the 3D view
  // Followed, the character stays in the middle: the wheel, a double click and two fingers zoom on it,
  // not on the pointer, and Follow stays on.
  $effect(() => {
    const centre = following ? 'center' : true
    if (map) Object.assign(map.options, { scrollWheelZoom: centre, doubleClickZoom: centre, touchZoom: centre })
    terrain?.zoomAtCursor(!following)
  })
  let syncing = false // the 2D map is moved from the 3D view: not the other way round
  // A dungeon or a raid has a 3D view (M23-F23; with its ground, where it has one, since M23-F26), and shows it while
  // "3D Dungeon (Experimental)" is on in Settings > Graphics.
  const worldShown = (): string | undefined => (inside ? (graphics.dungeons ? dungeonFolder(inside.id) : undefined) : WORLDS.find((w) => w.continent === continent)?.name)
  // The 2D/3D switch and its key. Inside a dungeon with the option off it asks instead, and Settings is one click away.
  function switch3d(): void {
    if (inside && !graphics.dungeons && !threeD) askDungeons = true
    else void view3d(!threeD)
  }
  // Yards of ground from top to foot of the 2D map at a zoom, and back.
  const seenAt = (z: number): number => (map!.getSize().y / 2 ** z) * YARDS_PER_UNIT
  const zoomFor = (seen: number): number => Math.log2((map!.getSize().y * YARDS_PER_UNIT) / seen)
  function lookAsTheMap(polar: number, azimuth: number, seen = seenAt(map!.getZoom())): void {
    const c = map!.getCenter()
    terrain!.look({ x: c.lng * YARDS_PER_UNIT, z: -c.lat * YARDS_PER_UNIT, seen, polar, azimuth })
  }
  // The 2D map goes where the 3D view looks, a few times a second: the pins of the place in view
  // are there to be copied, and the readout tells it. Not the other way round meanwhile.
  let tying = 0,
    tiedTo = ''
  function mapAsTheView(): void {
    if (!terrain || !map) return
    const now = terrain.looking(),
      key = `${Math.round(now.x)} ${Math.round(now.z)} ${Math.round(now.seen)}`
    if (key === tiedTo) return
    tiedTo = key
    syncing = true
    map.setView(at({ x: now.x / YARDS_PER_UNIT, y: now.z / YARDS_PER_UNIT }), zoomFor(now.seen), { animate: false })
    syncing = false
  }
  // For the trials on a phone: the address ending in #fps shows how many times a second the 3D view is drawn while it moves.
  let counting = $state(location.hash === '#fps')
  let fps = $state(0)
  let counted = 0, since = 0, last = 0
  function count(): void {
    const now = performance.now()
    if (now - last > 250) ((counted = 0), (since = now)) // the view was still: a new count
    last = now
    counted++
    if (now - since >= 1000) ((fps = Math.round((counted * 1000) / (now - since))), (counted = 0), (since = now))
  }
  // The view slow while it moves (M23-F34, design/ui.md section 6): under 30 frames a second for 10 seconds of moving
  // in a row, a line proposes the step under the quality; the app never lowers it alone. Keep: never again for that
  // quality, in this window. Frames apart by more than a quarter of a second are the view still, not slow.
  let slow = $state<{ fps: number; from: Quality | 'custom'; to: Quality } | null>(null)
  let movedMs = 0, movedFrames = 0, slowSeconds = 0, drewAt = 0
  const keptSlow = (): string[] => JSON.parse(localStorage.getItem('slowKept') ?? '[]') as string[]
  function watchSpeed(): void {
    const now = performance.now(), gap = now - drewAt
    drewAt = now
    if (gap > 250) return
    movedMs += gap
    movedFrames++
    if (movedMs < 1000) return
    const fps = (movedFrames * 1000) / movedMs
    movedMs = movedFrames = 0
    slowSeconds = fps < 30 ? slowSeconds + 1 : 0
    if (slowSeconds < 10 || slow) return
    slowSeconds = 0
    const from = qualityOf(graphics), to = lower(graphics)
    if (to && !keptSlow().includes(from)) slow = { fps: Math.round(fps), from, to }
  }
  // The line goes once the quality is not the one it spoke of.
  $effect(() => {
    if (slow && qualityOf(graphics) !== slow.from) slow = null
  })
  // The graphics card took the view away (out of memory): Low at once, said by a line, and the 2D map. These lines sit
  // over the one of App.svelte when it has one (noted), not on it.
  let lost = $state(false)
  function onLost(): void {
    setGraphics(QUALITIES.low)
    slow = null
    lost = true
    if (threeD) back2d()
  }
  // The line goes once the player is back in 3D.
  $effect(() => {
    if (threeD) lost = false
  })
  function onFrame(drew: boolean): void {
    if (drew) watchSpeed()
    if (counting) count()
    // The pins, the names and the label only when the view or a pin changed (or now and then): a still view does not work.
    if (pins3d!.frame(drew)) {
      // The names: off with their layer; clear of the buttons and of the arrow, where it is on this view.
      const me = map!.hasLayer(arrow) ? pins3d!.spot(arrow.getLatLng()) : null
      names3d!.draw(layers.zones && !inside ? [...avoid3d, ...(me ? [{ left: me.x - 18, top: me.y - 18, right: me.x + 18, bottom: me.y + 18 }] : [])] : null)
      if (labelled) {
        const spot = spotOf(at(labelled.units))
        if (spot.x !== labelled.spot.x || spot.y !== labelled.spot.y) labelled.spot = spot
      }
    }
    tying ||= window.setTimeout(() => {
      tying = 0
      if (threeD) mapAsTheView()
    }, 200)
  }
  // The rooms inside the ground of the continent on show, for the 3D view (inside3d.ts; under.json, main/caves.ts).
  let inside3d: Inside3d | undefined
  let underRooms: Record<string, UnderRoom[]> | undefined
  let underOf = '' // the continent, or the dungeon by its folder, whose rooms the 3D view has
  function inside3dSet(): void {
    // A dungeon has its own, where it has a ground they lie under (main/dungeons.ts): the continent's would be drawn at
    // their own place in its square. Asked for with its buildings, which the app makes the first time, so only once the
    // dungeon is on the 3D view; open from any distance.
    if (inside) {
      const folder = dungeonFolder(inside.id), pieces = inside.pieces
      if (!inside3d || !threeD || !graphics.dungeons || underOf === folder) return
      if (underOf) inside3d.set([], [])
      underOf = folder
      void fetch(`${TILES}/${folder}/under.json`)
        .then((answer) => (answer.status === 200 ? (answer.json() as Promise<{ rooms: UnderRoom[] }>).then((made) => made.rooms ?? []) : []))
        .catch(() => [])
        .then((under) => {
          if (underOf === folder && under.length) inside3d!.set(pieces, under, true)
        })
      return
    }
    const world = interiors?.maps.find((m) => m.kind === 'world' && m.id === continent)
    if (!inside3d || !world || !underRooms || underOf === String(continent)) return
    underOf = String(continent)
    inside3d.set(world.pieces, underRooms[continent] ?? [])
  }
  $effect(() => {
    void continent
    void inside
    void graphics.dungeons
    untrack(inside3dSet)
  })
  // Back in 2D the 3D view waits a minute, for who goes from one to the other, then is let go with the memory it took:
  // some 800 MB of RAM and 400 of the graphics card. The next time in 3D makes it anew, its tiles read from the disk again.
  const LET_GO_MS = 60_000
  let lettingGo = 0
  function letGo3d(): void {
    clearTimeout(lettingGo)
    pins3d?.dispose()
    names3d?.set([])
    terrain?.dispose()
    terrain = undefined
    pins3d = undefined
    names3d = undefined
    inside3d = undefined
    daylight = null
    underOf = ''
  }
  async function view3d(on: boolean): Promise<void> {
    const folder = worldShown()
    if (on === threeD || !map || (on && !folder)) return
    if (on) {
      clearTimeout(lettingGo)
      if (!terrain) {
        const { Terrain } = await import('./terrain3d'), ready = await compassReady()
        if (!ready) return
        terrain ??= new Terrain(terrainHost, ready)
        // For the trials (design/terrain3d): the view within reach of a script, when the page is told so.
        if (localStorage.getItem('trial')) (window as unknown as { terrain3d: unknown }).terrain3d = terrain
        terrain.onGrab = letGo
        terrain.zoomAtCursor(!following)
        const body = new Arrow3d(terrain)
        terrain.onBefore = () => {
          pins3d?.place()
          terrain!.player.going = going()
          const moved = body.step(performance.now())
          // Heading up: the view turns as the arrow does, so the arrow stays pointing up. Clockwise from north there,
          // anticlockwise for OrbitControls.
          terrain!.heading = turning && body.pointing !== null ? (-body.pointing * Math.PI) / 180 : null
          // a city inside the ground is cut over the floor of the character followed in it
          terrain!.arrow = body.at()
          terrain!.character = following ? terrain!.arrow : null
          // in a dungeon the floor the arrow stands on is the one nearest to the height from the flight masters, else looked
          // for among the rooms of the level the minimap tells, and not under the ground while it shows the open; a pin with
          // no height told lies on the floor of its room
          terrain!.rooms = inside ? { pieces: inside.pieces, ...(pos?.inst?.id === inside.id ? { level: pos.inst.level, open: pos.inst.open, high: pos.inst.z } : {}) } : null
          return moved
        }
        pins3d ??= new Pins3d(map, terrain, pinsHost, terrainHost, arrow, () => turned, body, () => floorAt)
        names3d ??= new Names3d(terrain, pinsHost)
        inside3d ??= new (await import('./inside3d')).Inside3d(terrain)
        terrain.showBuildings(graphics.buildings)
        terrain.showProps(graphics.trees, graphics.density, graphics.objects)
        terrain.showNpcs(graphics.npcs && !demo, graphics.npcsMove)
        terrain.player.wear(worn, who)
        terrain.showGround(graphics.ground)
        terrain.showDaylight(graphics.daynight)
        daylight = terrain.daylight
        inside3dSet()
        names3dSet()
        terrain.onFrame = onFrame
        terrain.onLost = onLost
      }
      // The view looks the way the 2D map is turned; the 2D map under it lies north up meanwhile, as its pins are copied from it.
      const azimuth = (map.getBearing() * Math.PI) / 180
      threeD = hidden2d = true
      map.setBearing(0)
      for (const layer of shown) layer.remove()
      terrain.show(folder!, !!inside)
      inside3dSet()
      lookAsTheMap(0, azimuth)
      if (seen) terrain.start()
      await terrain.turn(tilted, azimuth)
    } else if (terrain) {
      const left = terrain.looking()
      tilted = left.polar > 0.01 ? left.polar : TILT
      await terrain.turn(0, left.azimuth)
      back2d()
    }
  }
  // Straight to 2D, where the 3D view is looking; stay: where the 2D map is, framed already on the dungeon gone into.
  function back2d(stay = false): void {
    if (!terrain || !map) return
    tiedTo = ''
    if (!stay) mapAsTheView()
    // The 2D map turned as the view was looking.
    map.setBearing((((terrain.looking().azimuth * 180) / Math.PI) % 360 + 360) % 360)
    threeD = hidden2d = false
    for (const layer of shown) layer.addTo(map)
    terrain.stop()
    terrain.heading = null
    pins3d?.clear()
    names3d?.clear()
    clearTimeout(lettingGo)
    lettingGo = window.setTimeout(letGo3d, LET_GO_MS)
    spinSoon()
  }
  // The buildings of the 3D view, as Settings > Graphics has them: at once.
  $effect(() => {
    const on = graphics.buildings
    untrack(() => terrain?.showBuildings(on))
  })
  $effect(() => {
    const { trees, density, objects } = graphics
    untrack(() => terrain?.showProps(trees, density, objects))
  })
  $effect(() => {
    const on = graphics.npcs && !demo, move = graphics.npcsMove
    untrack(() => terrain?.showNpcs(on, move))
  })
  // The player's character, as it looks and is dressed now; none when the player wants the arrow alone.
  const worn = $derived(arrowLook.shows === 'arrow' ? null : character)
  $effect(() => {
    const path = worn, name = who
    untrack(() => terrain?.player.wear(path, name))
  })
  $effect(() => {
    const on = graphics.ground
    untrack(() => terrain?.showGround(on))
  })
  $effect(() => {
    const on = graphics.daynight
    untrack(() => terrain?.showDaylight(on))
  })
  // The hour of the game's day, for the light of the 3D view: told each time the addon sends it. The last one stays good with the link
  // lost: the view counts on from it, and one made anew then (LET_GO_MS) is told it too, or it would show noon.
  $effect(() => {
    const m = gameTime, at = gameTimeAt
    if (m !== null && threeD) untrack(() => terrain?.daylight.tell(m, at ?? Date.now()))
  })
  // A dungeon the 3D view cannot show (one with a ground, or the option off): back to 2D. Else the view goes to it.
  $effect(() => {
    void inside
    void graphics.dungeons
    untrack(() => {
      if (!threeD || !terrain) return
      const folder = worldShown()
      if (!folder) return back2d(true)
      terrain.show(folder, !!inside)
      inside3dSet()
    })
  })

  onMount(() => {
    const made = L.map(holder, { scrollWheelZoom: 'center', doubleClickZoom: 'center', touchZoom: 'center', zoomControl: false, crs: L.CRS.Simple, minZoom: 1, maxZoom: 9, zoomSnap: 0.5, zoomDelta: 0.5, wheelPxPerZoomLevel: 90, attributionControl: false, zoomAnimation: !still(), fadeAnimation: !still(), rotate: true, rotateControl: false, shiftKeyRotate: false, pitchDrag: false, touchRotate: false })
    map = made
    // For the trials (design/map-2d-rotate): the 2D map within reach of a script, when the page is told so.
    if (localStorage.getItem('trial')) Object.assign(window, { map2d: made, openDungeon })
    void compassReady().then(() => compassAt(made.getBearing()))
    made.on('rotate', layoutSoon) // the names, upright, are fitted again as the map turns under them
    made.setView([-128, 128], 2)
    made.setMaxBounds(WORLD_BOUNDS.pad(0.2)) // after a view: leaflet-rotate asks for the centre as the bounds are set
    pins.addTo(made)
    made.on('dragstart', letGo)
    // What counts as touching the map: anything over it, its buttons and the 3D view included. A pointer the browser says
    // moved, though it stands where it was, does not: the map moved under it.
    const over = holder.parentElement!, off = new AbortController(), heard = { capture: true, passive: true, signal: off.signal }
    let was = ''
    over.addEventListener('pointermove', (e) => {
      const now = `${e.clientX} ${e.clientY}`
      if (now !== was) stir()
      was = now
    }, heard)
    over.addEventListener('pointerdown', () => (held = true), heard)
    for (const end of ['pointerup', 'pointercancel'] as const) window.addEventListener(end, () => (held = false), heard)
    window.addEventListener('blur', () => (held = false), { signal: off.signal }) // the window's own: not a field left inside it
    for (const touch of ['wheel', 'keydown'] as const) over.addEventListener(touch, stir, heard)
    // The right button turns the 2D map round its middle as a knob is turned: the map goes round with the pointer, by
    // the angle it sweeps round the middle, above the middle as below it. Taken by hand, as a drag: the character is no
    // longer followed.
    let twist: { angle: number; bearing: number; moved: boolean; x: number; y: number } | null = null
    const angleAt = (e: PointerEvent): number => {
      const r = holder.getBoundingClientRect()
      return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI
    }
    holder.addEventListener('pointerdown', (e) => {
      if (e.button !== 2 || threeD) return
      twist = { angle: angleAt(e), bearing: made.getBearing(), moved: false, x: e.clientX, y: e.clientY }
      holder.setPointerCapture(e.pointerId)
    })
    holder.addEventListener('pointermove', (e) => {
      if (!twist || (!twist.moved && Math.hypot(e.clientX - twist.x, e.clientY - twist.y) <= 3)) return
      if (!twist.moved) ((twist.moved = true), letGo(), (northing = false))
      const now = angleAt(e)
      twist.bearing += ((((now - twist.angle) % 360) + 540) % 360) - 180 // clockwise on screen, clockwise the map
      twist.angle = now
      made.setBearing(twist.bearing)
      spinSoon()
    })
    const untwist = (): void => void (twist = null)
    holder.addEventListener('pointerup', untwist)
    holder.addEventListener('pointercancel', untwist)
    holder.addEventListener('contextmenu', (e) => e.preventDefault()) // the right button is for turning, here and in 3D
    // The right button on a flag or a stop, 2D or 3D, is a click on it, unless it dragged: then it turned the map. Not the
    // contextmenu event, which a Mac sends as the button goes down, before it is known to drag.
    let pressed: { x: number; y: number } | null = null
    over.addEventListener('pointerdown', (e) => (pressed = e.button === 2 ? { x: e.clientX, y: e.clientY } : null), heard)
    over.addEventListener('pointerup', (e) => {
      if (e.button !== 2 || !pressed || Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 3) return
      document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.mine,.stop')?.click()
    }, heard)
    made.on('move', look)
    made.on('zoomend', layout)
    made.on('moveend', layoutSoon)
    made.on('moveend', () => {
      if (!threeD || syncing || !terrain) return
      const folder = worldShown()
      if (!folder) return back2d(true)
      terrain.show(folder, !!inside)
      // The 3D view keeps its own distance, unless the 2D map was zoomed (+ and -): it moved only to follow.
      const l = terrain.looking()
      lookAsTheMap(l.polar, l.azimuth, zoomed2d ? undefined : l.seen)
      zoomed2d = false
    })
    made.on('zoomend', () => (zoomed2d = !syncing))
    made.on('zoomstart', () => (zooming = true))
    made.on('zoomend', () => (zooming = false))
    made.on('zoomend', () => (zoom = made.getZoom()))
    // The zoom of the world map that follows the character, for when it comes out of a dungeon and for the next start. In
    // 3D too: the 2D map goes with the view.
    made.on('zoomend', () => {
      if (following && placed && !inside) localStorage.setItem('mapZoom', String(made.getZoom()))
    })
    made.on('zoomend', fitCaves)
    // A window made wider or narrower: the map that follows puts the character back in its middle.
    made.on('resize', () => {
      if (following) place(true)
    })
    // Names are measured as they are drawn: once the typefaces are in, they are measured again.
    void document.fonts.ready.then(() => {
      for (const n of named) n.sizes = {}
      layout()
    })
    // A click on the world map puts the label on that point; with a label open, it only closes it. Inside a dungeon
    // there is nothing to say of a point yet.
    made.on('click', (e) => {
      if (labelled) return void (labelled = null)
      if (inside) return void (insideNpc = insideBoss = null)
      if (holder.clientWidth < 640) layersOpen = false // on a narrow map the menu would lie over the label
      const units = { x: e.latlng.lng, y: -e.latlng.lat }, found = zoneAt(maps, continent, units)
      labelled = {
        units,
        continent,
        title: found?.zone.name ?? NAMES[continent],
        where: found ? placeText(found.place) : '',
        spot: e.containerPoint,
        plain: true, // a bare point of the map: as a stop it is told from the others by its coordinates
        box: frameSize(),
        pin: found ? { m: found.zone.id, ...found.place } : null,
      }
    })
    // The label stays on its point while the map moves under it.
    made.on('move zoom resize', () => {
      if (labelled) Object.assign(labelled, { spot: spotOf(at(labelled.units)), box: frameSize() })
    })
    void fetch(`${TILES}/maps.json`)
      .then((answer) => (answer.ok ? (answer.json() as Promise<GameMap[]>) : null)) // none while the map is being made again: this one is about to go
      .then((list) => {
        if (!list) return
        maps = list
        show(continent, true)
        place()
      })
    // What the pins and the trainers keep in English, in the game's language (shared/game-names.ts); none for a game in English.
    void fetch(`${TILES}/game-names.json`)
      .then((answer) => (answer.ok ? (answer.json() as Promise<Record<string, string>>) : {}))
      .then(setGameNames)
      .catch(() => {})
    void fetch(`${TILES}/travel.json`)
      .then((answer) => (answer.ok ? (answer.json() as Promise<Travel>) : travel))
      .then((told) => (travel = told))
      .catch(() => {})
    made.on('moveend', movedFixed)
    void fetch(`${TILES}/places.json`)
      .then((answer) => (answer.ok ? (answer.json() as Promise<Place[]>) : []))
      .then((list) => {
        places = list
        if (maps.length && !inside) writeNames()
      })
      .catch(() => {})
    // Gone with the screen: whatever was still waiting (a layout, a list being read) finds no map and does nothing.
    // The map is told when its box changes: the panel beside it opens and closes, a phone is turned.
    const sized = new ResizeObserver(() => made.invalidateSize())
    sized.observe(holder)
    // Out of sight (a workspace without the map, a tab behind in a group of panels): the 3D view stops drawing and the
    // arrow stops gliding, it jumps to each new place; on the way back both go on from where the character is.
    const sight = new IntersectionObserver((seenNow) => {
      seen = seenNow.at(-1)!.isIntersecting
      cancelAnimationFrame(gliding)
      gliding = seen && trail.length ? requestAnimationFrame(frame) : 0
      if (threeD && seen) terrain?.start()
      else if (threeD) terrain?.stop()
    })
    sight.observe(holder)
    return () => {
      sight.disconnect()
      sized.disconnect()
      clearTimeout(laying)
      clearTimeout(tying)
      cancelAnimationFrame(gliding)
      // The 3D view goes with the map: its loop stopped and its WebGL let go. A map that comes back makes its own.
      letGo3d()
      compass?.dispose()
      map = undefined
      // Nothing of ours hears it any more: a move still running ends as the map goes, and what it called would find no map.
      made.off()
      off.abort()
      made.remove()
    }
  })


  // The quests Questie shows, on the zones of the continent in view: where to take one, where to hand
  // one in, where what is still to find is. Each kind is a layer of its own.
  const questLayers = { available: L.layerGroup(), turnin: L.layerGroup(), objectives: L.layerGroup() }
  /**
   * Under a quest's line in a pin's tooltip, what it gives: its XP for the character (xpLevel: none at the level cap, as
   * QuestieDB has it while the level is not known) and its money, where the game's cache tells it.
   */
  function rewardLine(r: QuestReward | undefined): HTMLElement | null {
    const xp = r?.xp && r.level && xpLevel !== null ? (xpLevel === undefined ? r.xp : questXp(r.xp, r.level, xpLevel)) : 0
    if (!r || (!xp && !r.copper)) return null
    const line = Object.assign(document.createElement('span'), { className: 'reward' })
    if (xp) line.append(t('map.pins.rewardXp', { xp: num(xp) }))
    // In the purple of the XP bar, after the XP: from which level it drops, or that it has.
    const drop = xp && xpLevel ? xpDrop(r.level!, xpLevel) : null
    if (drop !== null) line.append(Object.assign(document.createElement('span'), { className: 'drop', textContent: ` · ${drop === 'less' ? t('map.pins.lessXp') : t('map.pins.lessXpFrom', { level: drop })}` }))
    if (r.copper) {
      if (xp) line.append(' \u00b7 ')
      for (const [n, coin] of coins(r.copper)) line.append(num(n), Object.assign(document.createElement('i'), { className: `coin ${coin}` }))
    }
    return line
  }
  /** How far a quest of the log is, under it in a tooltip, where the player asked for it: a line for each objective, as the game words it with its count. */
  function progressLines(tip: HTMLElement, quest: string): void {
    if (!objectives.tips) return
    for (const o of log.find((q) => q.name === quest)?.objectives ?? []) tip.append(document.createElement('br'), Object.assign(document.createElement('span'), { className: o.done ? 'step done' : 'step', textContent: `- ${o.text}` }))
  }
  /** A pin's quests in its tooltip, each with what it gives; the one that is the pin's own name has only that. */
  function questLines(tip: HTMLElement, p: QuestPin): void {
    for (const quest of p.quests) {
      if (quest !== p.name) tip.append(document.createElement('br'), quest)
      const reward = rewardLine(p.rewards?.[quest])
      if (reward) tip.append(document.createElement('br'), reward)
      progressLines(tip, quest)
    }
  }
  const QUEST_PINS = { available: ['quest', 'available', 500], turnin: ['turnin', 'turnin', 1000], objective: ['objective', 'objectives', 0] } as const
  /** Whether a pin is there for a quest of a dungeon or a raid, of those it still shows: its ! or ? is purple then. */
  const forDungeon = (p: QuestPin): boolean => p.quests.some((q) => p.dungeons?.includes(q))
  const DIM = 0.25 // the opacity of a pin that is not of the quest in front
  // The objectives' areas, when they are drawn as areas: traced again only when the quests or the continent change.
  // As the game's own: what the addon tells of the game's map, a quest of a place alone as a round area there; the quests it does not tell (another continent, an older addon) round Questie's places, as Areas has them.
  const told = $derived(objectives.look === 'game' ? gameAreas.flatMap((a) => {
    const zone = maps.find((m) => m.id === a.map)
    return zone?.rect ? [{ ...a, zone, rect: zone.rect }] : []
  }) : [])
  /** The pin of a quest the game marks with a place alone, with what it gives where another pin of it has that, and how far it is. */
  const spotPin = (a: GameArea & { zone: GameMap }): QuestPin => {
    const like = quests.find((p) => p.type === 'objective' && p.quests.includes(a.quest)), far = like?.objectives?.[a.quest]
    return { type: 'objective', area: a.zone.area, x: a.x, y: a.y, name: a.quest, quests: [a.quest], ...(like?.rewards && { rewards: like.rewards }), ...(far && { objectives: { [a.quest]: far } }) }
  }
  const areas = $derived.by((): ObjectiveArea[] => {
    if (objectives.look === 'icons') return []
    const zones = zonesByArea(maps, continent), own = new Set(told.map((a) => a.quest))
    const game = told.filter((a) => a.rings.length && a.zone.continent === continent).map((a) => ({ quest: a.quest, rings: a.rings.map((ring) => ring.map((p) => unitsOfPlace(a.rect, p.x, p.y))) }))
    const left = quests.flatMap((p) => (p.type === 'objective' && p.quests.some((q) => !own.has(q)) ? [{ ...p, quests: p.quests.filter((q) => !own.has(q)) }] : []))
    const spots = told.filter((a) => !a.rings.length && a.zone.continent === continent).map((a) => ({ p: spotPin(a), ...unitsOfPlace(a.rect, a.x, a.y) }))
    return [...game, ...objectiveAreas(spots, AREA_REACH, AREA_CELL), ...objectiveAreas(left.flatMap((p) => (zones.get(p.area)?.rect ? [{ p, ...unitsOfPlace(zones.get(p.area)!.rect!, p.x, p.y) }] : [])), AREA_REACH, AREA_CELL)]
  })
  let front = $state<string | null>(null) // the quest picked, or pointed at, in the Now column: its pins in front of the rest
  $effect(() => {
    for (const group of Object.values(questLayers)) group.clearLayers()
    const zones = zonesByArea(maps, continent)
    const lit = (quests: string[]): number => (front === null || quests.includes(front) ? 1 : DIM)
    // From far the pins to take, and those to hand in, that would lie on each other are one, in their middle: it names them all, and a click goes near enough to tell them apart.
    const far = zoom < PIN_ZOOM ? zoom : null
    // Low-level off: of the quests to take, those that already give less XP are left out, and a pin left with none.
    const low = (p: QuestPin, quest: string): boolean => {
      const r = p.rewards?.[quest]
      return !!(r?.level && r.xp && xpLevel && xpDrop(r.level, xpLevel) === 'less')
    }
    const shown = layers.lowlevel ? quests : quests.flatMap((p) => (p.type !== 'available' ? [p] : p.quests.some((q) => !low(p, q)) ? [{ ...p, quests: p.quests.filter((q) => !low(p, q)) }] : []))
    const placed = shown.flatMap((p) => {
      const zone = zones.get(p.area)
      return zone?.rect ? [{ p, zone, ...unitsOfPlace(zone.rect, p.x, p.y) }] : []
    })
    const alone = new Set(placed)
    if (far !== null) {
      const groups = (['available', 'turnin'] as const).flatMap((type) => gathered(placed.filter((q) => q.p.type === type), GATHER / 2 ** far).filter((g) => g.of.length > 1).map((g) => ({ ...g, type })))
      for (const group of groups) for (const q of group.of) alone.delete(q)
      // Such a pin says "around here": it stands a little aside rather than on another pin or on the character's arrow.
      const taken: Point[] = [...[...alone].filter((q) => q.p.type !== 'objective'), ...(me && me.continent === continent ? [me.units] : [])]
      for (const group of groups) {
        const [drawing, layer, above] = QUEST_PINS[group.type], [size, html] = packPin(group.of.some((q) => forDungeon(q.p)) ? `${drawing}Dungeon` : drawing), units = clearOf(group, taken, (size + 4) / 2 ** far)
        taken.push(units)
        const tip = document.createElement('span')
        group.of.forEach((q, i) => {
          if (i) tip.append(document.createElement('br'))
          tip.append(Object.assign(document.createElement('b'), { textContent: q.p.name }))
          questLines(tip, q.p)
        })
        L.marker(at(units), { keyboard: false, zIndexOffset: above, opacity: lit(group.of.flatMap((q) => q.p.quests)), icon: L.divIcon({ className: 'door', iconSize: [size, size], html }) })
          .bindTooltip(tip, { direction: 'top', offset: [0, -size / 2], className: 'tip' })
          .on('click', () => map?.setView(at(units), PIN_ZOOM + 1.5))
          .addTo(questLayers[layer])
      }
    }
    const label = (p: QuestPin, zone: GameMap): void => {
      const units = unitsOfPlace(zone.rect!, p.x, p.y)
      // Under each quest, how far it is as the game words it, a line each as in the game's own tracker.
      const quests = p.quests.flatMap((quest) => [...(quest !== p.name ? [quest] : []), ...(p.objectives?.[quest] ?? []).map((o) => `- ${o.text}`)])
      labelPin(units, p.name, [p.kind ? t(`map.pins.objective.${p.kind}`) : t(`map.pins.quest.${p.type}`), ...quests], { zone, place: { x: p.x, y: p.y } })
      if (labelled && p.wowhead) labelled.wowhead = { ...p.wowhead }
    }
    for (const { p, zone } of alone) {
      if (!zone.rect || p.type === 'objective') continue
      const [drawing, layer, above] = QUEST_PINS[p.type]
      // Names come from the player's QuestieDB: written as text, never as markup.
      const tip = document.createElement('span')
      tip.append(Object.assign(document.createElement('b'), { textContent: p.name }))
      questLines(tip, p)
      const [size, html] = packPin(forDungeon(p) ? `${drawing}Dungeon` : drawing)
      L.marker(at(unitsOfPlace(zone.rect, p.x, p.y)), { keyboard: false, zIndexOffset: above, opacity: lit(p.quests), icon: L.divIcon({ className: 'door', iconSize: [size, size], html }), ...(p.who && { who: p.who }) } as L.MarkerOptions & Of)
        .bindTooltip(tip, { direction: 'top', offset: [0, -size / 2], className: 'tip' })
        .on('click', () => label(p, zone))
        .addTo(questLayers[layer])
    }
    // The objectives are many: those near each other that ask for the same thing are one pin, drawn by what they ask for,
    // with the number of quests it is for when more than one. A click on it goes nearer, where they part; on one alone, its label.
    if (objectives.look !== 'icons') {
      // Areas in the style of the game's map: the quest in front over the rest, which are dim. Its name on the area.
      for (const a of [...areas].sort((a, b) => Number(lit([a.quest])) - Number(lit([b.quest])))) {
        const on = lit([a.quest]) === 1, reward = rewardLine(placed.find((q) => q.p.rewards?.[a.quest])?.p.rewards?.[a.quest])
        const tip = document.createElement('span')
        tip.append(Object.assign(document.createElement('b'), { textContent: a.quest }))
        if (reward) tip.append(document.createElement('br'), reward)
        progressLines(tip, a.quest)
        // Each quest its own colour, in the order of the quests (no two alike up to eight). With a quest in front its area is drawn strong and the rest faint; with none, all alike, the rim thin where they overlap.
        const strong = on && front !== null
        const colour = COLOURS.areas[areas.indexOf(a) % COLOURS.areas.length]!
        const spot = told.find((g) => g.quest === a.quest && !g.rings.length && g.zone.continent === continent)
        const drawn = L.polygon(a.rings.map((ring) => ring.map((p) => at(p))), { color: colour, weight: strong ? 2.5 : 1, opacity: strong ? 0.95 : on ? 0.8 : 0.15, fillColor: colour, fillOpacity: strong ? 0.4 : on ? 0.2 : 0.06, bubblingMouseEvents: !spot })
          .bindTooltip(tip, { sticky: true, direction: 'top', className: 'tip' })
          .addTo(questLayers.objectives)
        if (spot) drawn.on('click', () => label(spotPin(spot), spot.zone)) // a place alone has the label of its pin
      }
      return
    }
    for (const g of objectiveGroups([...alone].filter((q) => q.p.type === 'objective'), GATHER / 2 ** zoom, front)) {
      const [size, html] = packPin(g.kind ?? 'objective'), one = g.of.length === 1 ? g.of[0]! : null
      const tip = document.createElement('span')
      if (one) {
        tip.append(Object.assign(document.createElement('b'), { textContent: one.p.name }))
        questLines(tip, one.p)
      } else
        g.quests.forEach((quest, i) => {
          if (i) tip.append(document.createElement('br'))
          tip.append(Object.assign(document.createElement('b'), { textContent: quest }))
          const reward = rewardLine(g.of.find((q) => q.p.rewards?.[quest])?.p.rewards?.[quest])
          if (reward) tip.append(document.createElement('br'), reward)
          progressLines(tip, quest)
        })
      const count = g.quests.length > 1 ? `<b class="count">${g.quests.length}</b>` : ''
      L.marker(at(g), { keyboard: false, zIndexOffset: g.lit ? 0 : -100, opacity: g.lit ? 1 : DIM, icon: L.divIcon({ className: 'door', iconSize: [size, size], html: html + count }) })
        .bindTooltip(tip, { direction: 'top', offset: [0, -size / 2], className: 'tip' })
        .on('click', () => {
          if (one) label(one.p, one.zone)
          else if (map && map.getZoom() < map.getMaxZoom()) map.setView(at(g), Math.min(map.getMaxZoom(), map.getZoom() + 1.5))
          else label(g.of[0]!.p, g.of[0]!.zone)
        })
        .addTo(questLayers.objectives)
    }
  })
  // Not inside a dungeon, whose map is another; not from farther than a continent's zones, where they would cover the land.
  $effect(() => {
    for (const [id, group] of Object.entries(questLayers) as [keyof typeof questLayers, L.LayerGroup][]) {
      if (map && layers[id] && !inside && zoom >= QUEST_ZOOM) group.addTo(map)
      else group.remove()
    }
  })

  // Who offers a service, and where ore and herbs grow. There are thousands on a continent: only
  // those in view are on the map, and each layer only from the zoom at which its pins stop lying
  // on each other.
  const FIXED_ZOOM: Record<FixedLayer, number> = { flight: 3, inn: 3.5, bank: 4, auction: 4, stable: 4, repair: 4.5, trainers: 4.5, vendors: 4.5, ore: 5.5, herbs: 5.5, fishing: 5.5, lockpicking: 5.5 }
  /** The character's skill in the profession that gathers a layer: undefined while the sheet has no skills, 0 when it has not learned it. */
  function skillOf(layer: GatherLayer): number | undefined {
    if (!Array.isArray(skills)) return undefined
    const had = (skills as unknown[]).find((s) => Array.isArray(s) && s[0] === GATHER_SKILL[layer]) as unknown[] | undefined
    return Number(had?.[1]) || 0
  }
  /** What turns a layer on by itself (layers.ts): the skill, but for lockpicking the class, whatever the skill. */
  const calling = (layer: GatherLayer): number | undefined => layer !== 'lockpicking' ? skillOf(layer) : cls ? Number(cls === 'ROGUE') : undefined
  /**
   * The kinds of ore and herbs the map has, from the lowest skill to the highest, each named as most of its pins are; of
   * lockpicking, the kinds of footlockers, one of which may ask more skill in one place than in another (needs); of
   * fishing, the groups of pools, then the fish by name (need 0: no skill is asked); of the trainers, the classes, the
   * professions and the others, each by name under its heading (part), with the game's own picture (icon) and not an item's.
   */
  type Kind = { key: string; name: string; need: number; needs?: number[]; item: number; icon?: number; part?: 'classes' | 'professions' | 'rest' }
  const kinds = $derived.by(() => {
    const names = new Map<string, Map<string, number>>(), locks = new Map<string, Set<number>>(), fish = new Map<string, Kind>(), taught = new Set<string>()
    for (const p of fixed) {
      if (p.trains) taught.add(p.trains)
      for (const [item, name] of p.caught ?? []) fish.set(fishKey(item), { key: fishKey(item), name, need: 0, item })
      if (!p.kind) continue
      const key = `${p.layers[0]}:${p.kind}`, count = names.get(key) ?? new Map<string, number>()
      names.set(key, count.set(p.name, (count.get(p.name) ?? 0) + 1))
      if (p.layers[0] === 'lockpicking' && p.need) locks.set(key, (locks.get(key) ?? new Set()).add(p.need))
    }
    const out: Record<GatherLayer | 'trainers', Kind[]> = { ore: [], herbs: [], fishing: [], lockpicking: [], trainers: [] }
    for (const [key, count] of names) {
      const layer = key.slice(0, key.indexOf(':')) as GatherLayer, kind = key.slice(layer.length + 1)
      const needs = layer === 'lockpicking' ? [...(locks.get(key) ?? [0])].sort((a, b) => a - b) : undefined
      const [need, item] = needs ? [needs[0]!, 0] : layer === 'ore' ? ORES[kind as keyof typeof ORES] : layer === 'herbs' ? HERBS[kind]! : [0, POOL_GROUPS[kind as PoolGroup].item]
      out[layer].push({ key, name: [...count].sort((a, b) => b[1] - a[1])[0]![0], need, item, ...(needs && { needs }) })
    }
    for (const list of Object.values(out)) list.sort((a, b) => a.need - b.need || a.name.localeCompare(b.name))
    out.fishing.push(...[...fish.values()].sort((a, b) => a.name.localeCompare(b.name)))
    for (const part of ['classes', 'professions', 'rest'] as const) {
      const of = [...taught].filter((kind) => TRAINER_KINDS[kind]?.part === part)
      const named = of.map((kind) => ({ key: `trainers:${kind}`, name: part === 'classes' ? className(kind) : kind === 'weapons' ? t('map.layers.weaponMasters') : gameName(kind), need: 0, item: 0, icon: TRAINER_KINDS[kind]!.icon, part }))
      out.trainers.push(...named.sort((a, b) => a.name.localeCompare(b.name)))
    }
    return out
  })
  const kindsOf = (id: LayerId): Kind[] => (isGather(id) || id === 'trainers' ? kinds[id] : [])
  /** Whether a kind of the list is a trainer that Only mine leaves out. */
  const notMine = (key: string): boolean => onlyMine && key.startsWith('trainers:') && !trainsFor(key.slice('trainers:'.length), cls, skills)
  /** Whether a trainer is of a kind shown. One whose kind nothing tells always is. */
  const trainerShown = (p: FixedPin): boolean => !p.trains || (!kindsOff.includes(`trainers:${p.trains}`) && !notMine(`trainers:${p.trains}`))
  /** Whether a pin of ore, herbs or lockpicking is of a kind shown: not turned off, and not grey when grey is hidden. Made once for a drawing of the pins. */
  function kindShownNow(): (p: FixedPin) => boolean {
    const off = new Set(kindsOff)
    const unless = (layer: GatherLayer): number | undefined => (hideGrey.includes(layer) ? skillOf(layer) : undefined), skill = { ore: unless('ore'), herbs: unless('herbs'), lockpicking: unless('lockpicking') }
    return (p) => {
      // A place of catches: while any of its fish is shown.
      if (p.caught) return p.caught.some(([item]) => !off.has(fishKey(item)))
      if (!p.kind) return true
      const layer = p.layers[0] as GatherLayer
      if (off.has(`${layer}:${p.kind}`)) return false
      const had = layer === 'fishing' ? undefined : skill[layer]
      return !had || p.need === undefined || gatherColour(p.need, had) !== 'grey'
    }
  }
  // A gathering loop (M5-F21, gather-loop.ts): through the places of the kinds shown in the zone in the middle of the map, as the
  // stops of a route that starts over. Ores that share a place are one place, with the name its pin has.
  let loopMinutes = $state<number>(LOOP_MINUTES.find((m) => String(m) === localStorage.getItem('loopMinutes')) ?? 10)
  let loopMaking = $state(false)
  let loopTold = $state.raw<{ of: unknown; text: string } | null>(null) // what came of the last one, while what it was made of is still what is shown
  const loopPlaces = $derived.by(() => {
    const places = new Map<string, FixedPin[]>(), zone = loopZone, shown = kindShownNow()
    if (zone) for (const p of fixed) if (p.layers[0] === kindsOpen && p.area === zone.area && shown(p)) places.set(`${p.x} ${p.y}`, [...(places.get(`${p.x} ${p.y}`) ?? []), p])
    return { zone, pins: [...places.values()].map((of) => likeliestFirst(of, ZONE_LEVELS[zone!.id]?.[0])[0]!) }
  })
  async function makeLoop(): Promise<void> {
    const of = loopPlaces, { zone, pins } = of, layer = kindsOpen, minutes = loopMinutes, on = continent
    if (loopMaking || !zone?.rect || !isGather(layer as LayerId)) return
    loopMaking = true
    loopTold = null
    try {
      const speed = loopSpeed(level, pos), places = pins.map((p) => unitsOfPlace(zone.rect!, p.x, p.y))
      const loop = await gatherLoop({
        places,
        most: minutes * 60 * speed,
        ...(me?.continent === on && { me: { ...me.units } }),
        far: (from, to, reach) => window.twinmap.walkFar({ continent: on, from, to, reach }).catch(() => []),
        walk: (from, to) => window.twinmap.walk({ continent: on, from, to, side: side as 'A' | 'H' }).catch(() => null),
      })
      if (loop) {
        setLayer(layer as LayerId, true)
        layers.route = true
        onloop?.(loop.stops.map((i) => ({ name: pins[i]!.name, continent: on, at: places[i]!, pin: { m: zone.id, x: pins[i]!.x, y: pins[i]!.y } })))
      }
      const told = loop && { passed: num(loop.passed), places: num(places.length), minutes: Math.max(1, Math.round(loop.yards / speed / 60)) }
      loopTold = { of, text: told ? t(speed > RUN ? 'map.layers.loop.passedMounted' : 'map.layers.loop.passedOnFoot', told) : t('map.layers.loop.noWay') }
    } finally {
      loopMaking = false
    }
  }
  /** Whether a layer is on: ore, herbs, fishing and lockpicking for the character shown, the others as the player left them. */
  const layerOn = (id: LayerId): boolean => (isGather(id) ? gatherShown(gather, who, id, calling(id)) : layers[id])
  function setLayer(id: LayerId, on: boolean): void {
    if (isGather(id)) gather = gatherChosen(gather, who, id, calling(id), on)
    else layers[id] = on
  }
  /** Turns a whole group of layers on or off. */
  function showAll(ids: readonly LayerId[], on: boolean): void {
    for (const id of ids) setLayer(id, on)
  }
  // A choice the character's skills have come to agree with (a profession learned since) is forgotten.
  $effect(() => {
    const settled = gatherSettled(gather, who, { ore: calling('ore'), herbs: calling('herbs'), fishing: calling('fishing'), lockpicking: calling('lockpicking') })
    if (settled !== gather) gather = settled
  })
  // They are painted on one canvas, not made one element each: three thousand elements over the map
  // brought dragging down to eight frames a second. Each is the picture the game itself has for it
  // (main/icons.ts takes them from the player's game); where the game gave none, the shapes and
  // colours of marks.ts: a square for a service, a lozenge for ore and herbs.
  // The canvas is drawn half a view wider on each side: while the map only moves within that (it does at every frame
  // while it follows the character), what is painted is still right and is not painted again. Not after the pixel
  // origin changed (a jump, another continent): the pins are then placed afresh, as leaflet-rotate does for a turn.
  const FixedCanvas = L.Canvas.extend({
    getEvents(this: L.Canvas) {
      return { ...L.Canvas.prototype.getEvents!.call(this), moveend: (this as unknown as { _moved: () => void })._moved }
    },
    _moved(this: L.Canvas & { _map: L.Map & { _getPaddedPixelBounds: (padding: number) => L.Bounds }; _bounds?: L.Bounds; _zoom?: number; _origin?: L.Point; _update: () => void }) {
      const m = this._map
      if (this._bounds && this._zoom === m.getZoom() && this._origin?.equals(m.getPixelOrigin()) && this._bounds.contains(m._getPaddedPixelBounds(0))) return
      this._update()
    },
    _update(this: L.Canvas & { _map: L.Map; _origin?: L.Point }) {
      this._origin = this._map.getPixelOrigin()
      ;(L.Canvas.prototype as unknown as { _update: () => void })._update.call(this)
    },
    // Leaflet forgets a painting it has asked for when it paints at once for a move, and does not call it off when the canvas goes.
    _redraw(this: L.Canvas & { _ctx?: CanvasRenderingContext2D }) {
      if (this._ctx) (L.Canvas.prototype as unknown as { _redraw: () => void })._redraw.call(this)
    },
  }) as unknown as new (options: L.RendererOptions) => L.Canvas
  const fixedCanvas = new FixedCanvas({ padding: 0.5 })
  const pictures = new Map<string, HTMLImageElement>()
  let pictureCame = false
  function pictureOf(name: string, folder = 'icons'): HTMLImageElement {
    let picture = pictures.get(`${folder}/${name}`)
    if (!picture) {
      picture = new Image()
      // The pins already painted plain are painted again, once for all the pictures of a frame.
      picture.onload = () => {
        if (pictureCame) return
        pictureCame = true
        requestAnimationFrame(() => {
          pictureCame = false
          drawFixed()
        })
      }
      picture.src = `${TILES}/${folder}/${name}.png`
      pictures.set(`${folder}/${name}`, picture)
    }
    return picture
  }
  // Under the 3D view the 2D map is not seen and its canvas is left blank (pins3d.ts paints the pins again from their
  // layers); back in 2D, drawFixed runs again (its effect reads threeD) and they are painted. A plain flag, not threeD:
  // read while Leaflet paints, inside whatever effect moved the map, a state would tie that effect to the 3D view.
  let hidden2d = false
  const FixedPinMark = L.CircleMarker.extend({
    _updatePath(this: L.CircleMarker & { _renderer: { _ctx: CanvasRenderingContext2D }; _point: L.Point; _empty: () => boolean; options: { lozenge: boolean; fillColor: string; picture: HTMLImageElement; size?: number; count?: number; ring?: string } }) {
      if (hidden2d || this._empty()) return
      paintFixed(this._renderer._ctx, this._point.x, this._point.y, this.options)
    },
  }) as unknown as new (at: L.LatLng, options: L.CircleMarkerOptions & { lozenge: boolean; picture: HTMLImageElement; alpha?: number; size?: number; count?: number; ring?: string } & Of) => L.CircleMarker
  const fixedGroup = L.layerGroup()
  // The pins of the continent, where they lie on the map. Derived, so that what reads it right after the continent
  // changed (goTo, the ring of the label) sees the pins of the new one.
  const laid = $derived.by((): { pin: FixedPin; at: L.LatLng; zone: GameMap }[] => {
    const zones = zonesByArea(maps, continent)
    return fixed.flatMap((p) => {
      const zone = zones.get(p.area)
      return zone?.rect && serves(p, side) ? [{ pin: p, at: at(unitsOfPlace(zone.rect, p.x, p.y)), zone }] : []
    })
  })
  // The label is open on a pin of the map: a ring around the pin instead of the dot, which would hide it.
  const onPin = $derived(!!labelled && labelled.continent === continent && !inside && (!!labelled.from || laid.some((l) => at(labelled!.units).equals(l.at, 1e-6))))
  // What is drawn now: more than the view, so that the map can move a little (it does all the time
  // while it follows the character) without the pins being made again.
  let drawnFor: { view: L.LatLngBounds; far: number } | null = null
  function movedFixed(): void {
    if (!map || !drawnFor || drawnFor.far !== map.getZoom() || !drawnFor.view.contains(map.getBounds())) drawFixed()
  }
  function drawFixed(): void {
    fixedGroup.clearLayers()
    drawnFor = null
    if (!map || inside) return void (fixedGroup.remove(), sightOfMarks(null))
    fixedGroup.addTo(map)
    const view = map.getBounds().pad(threeD ? 2 : 0.5), far = map.getZoom() // the 3D view sees farther, to the fog
    drawnFor = { view, far }
    // What the label is open on is drawn even with its layers off: the search or a panel led there, and the line points at it.
    const here = labelled && labelled.continent === continent ? at(labelled.units) : null
    const labelledAt = (where: L.LatLng): boolean => !!here && here.equals(where, 1e-6)
    const showing = new Set((Object.keys(FIXED_ZOOM) as FixedLayer[]).filter((layer) => layerOn(layer) && far >= FIXED_ZOOM[layer]))
    const shown = (layer: FixedLayer): boolean => showing.has(layer)
    const kindShown = kindShownNow(), lists = new Set(marked), fishOff = new Set(kindsOff)
    // A trainer of a kind turned off who also sells is still there as a vendor.
    const shownOf = (p: FixedPin) => (layer: FixedLayer): boolean => shown(layer) && (layer !== 'trainers' || trainerShown(p))
    const drawn = (p: FixedPin, where: L.LatLng): boolean => (p.layers.some(shownOf(p)) && kindShown(p)) || labelledAt(where)
    // The ores a place may have, or its fishing pools, of those drawn: one pin for all of them, or only the last painted would
    // be seen. Of the pools the last of the table first: a school before wreckage and debris (questie.ts).
    const oneOfMany = (p: FixedPin): boolean => p.layers[0] === 'ore' || (p.layers[0] === 'fishing' && !p.caught)
    const placeOf = (p: FixedPin): string => `${p.layers[0]}:${p.area}:${p.x}:${p.y}`, sharing = new Map<string, FixedPin[]>()
    for (const { pin: p, at: where, zone } of laid) {
      if (!oneOfMany(p) || !view.contains(where) || !drawn(p, where)) continue
      const before = sharing.get(placeOf(p)) ?? []
      sharing.set(placeOf(p), p.layers[0] === 'ore' ? likeliestFirst([...before, p], ZONE_LEVELS[zone.id]?.[0]) : [p, ...before])
    }
    // Ore and herbs first, so that who offers a service is painted over them.
    for (const service of [false, true]) {
      for (const { pin: p, at: where, zone } of laid) {
        if (p.book || (p.side !== undefined) !== service || !view.contains(where)) continue // the books are signs of their own
        // The vendors of the shopping list (M10-F19, marked) too, at any zoom, in the ring of a row pointed at in Now.
        const listed = p.npc !== undefined && lists.has(p.npc)
        if (!(drawn(p, where) || listed)) continue
        const there = oneOfMany(p) ? (sharing.get(placeOf(p)) ?? []) : [p]
        if (there[0] !== p) continue
        const others = [...new Set(there.map((o) => o.name))].filter((name) => name !== p.name)
        if (listed) L.marker(where, { interactive: false, keyboard: false, icon: L.divIcon({ className: 'ring', iconSize: [34, 34] }) }).addTo(fixedGroup)
        // A flight master whose flight point the character has not learned is faded (the sheet's flights, Sheet.lua).
        const unlearned = p.layers.includes('flight') && notLearned({ continent: zone.continent!, x: where.lng, y: -where.lat }, travel.nodes, flights)
        // A place of catches: the picture of its first fish shown, smaller than a pool's, with how many fish are shown there.
        const fish = p.caught?.filter(([item]) => !fishOff.has(fishKey(item)))
        const title = fish ? t('map.pins.catches') : p.name
        const lines = fish ? fish.map(([, name, count]) => `${name} (${count})`) : [...(p.sub ? [p.sub] : []), p.layers.includes('fishing') ? t('map.pins.poolMay') : p.layers.map(layerName).join(', ') + (p.layers[0] === 'lockpicking' && p.need ? ` ${p.need}` : ''), ...(others.length ? [t('map.pins.veinMay'), ...others] : [])]
        // The radius is what the pointer feels, smaller than the picture: two people a few yards apart both answer.
        // Never under 7: small icons are as easy to point at.
        new FixedPinMark(where, { renderer: fixedCanvas, radius: Math.max(7, sized(7)), size: sized(fish ? 16 : service ? 24 : 20), lozenge: !service, fillColor: service ? COLOURS.service : COLOURS.resource, picture: pictureOf(fish?.length ? `fish-${fish[0]![0]}` : iconOf(p, shownOf(p))), bubblingMouseEvents: false, ...(p.who && { who: p.who }), ...(unlearned ? { alpha: UNLEARNED } : {}), ...(fish && { count: fish.length }) })
          // Made when the pointer comes over the pin, not for every pin. Names come from the
          // player's QuestieDB: written as text, never as markup.
          .bindTooltip(
            () => {
              const tip = document.createElement('span')
              tip.append(Object.assign(document.createElement('b'), { textContent: title }))
              for (const line of lines) tip.append(document.createElement('br'), line)
              if (unlearned) tip.append(document.createElement('br'), t('map.pins.notLearned'))
              return tip
            },
            { direction: 'top', offset: [0, -9], className: 'tip' },
          )
          .on('click', () => {
            labelPin({ x: where.lng, y: -where.lat }, title, lines, { zone, place: { x: p.x, y: p.y } })
            if (labelled && p.npc) labelled.npc = { ...p }
            if (labelled && p.npc) labelled.wowhead = { kind: 'npc', id: p.npc }
          })
          .addTo(fixedGroup)
      }
    }
    drawMarks(view, far)
  }
  $effect(() => {
    void [laid, inside, threeD, ...Object.values(layers), gather, who, kindsOff, hideGrey, onlyMine, cls, skills, marked, flights, travel, ext, marksOff, icons.size]
    drawFixed()
  })

  // The marks of other addons (TwinmapAPI.v1, M35-F10): a set of them is a layer of Filters, on until the player turns it
  // off; the game is asked for the sets on and the zones in sight (sightOfMarks), and builds them for those. Painted on the
  // canvas of the services, the game's picture in a lavender ring; those that would lie on each other within GATHER_MARKS
  // pixels are one, with how many. Their titles and notes are the addon's words: written as text, never as markup.
  const GATHER_MARKS = 28, MAPS_ASKED = 12
  const markSets = $derived((ext?.addons ?? []).filter((a) => a.here && !ext!.off.includes(a.id)).flatMap((a) => (a.marks ?? []).filter((m) => !m.off).map((m) => ({ ...m, addon: a.title }))))
  const marksOffKept = localStorage.getItem('marks-off')
  let marksOff = $state<string[]>(((): string[] => {
    try {
      const read: unknown = JSON.parse(marksOffKept ?? '[]')
      return Array.isArray(read) ? read.filter((id): id is string => typeof id === 'string') : []
    } catch {
      return []
    }
  })())
  function setMarks(ids: string[], on: boolean): void {
    marksOff = on ? marksOff.filter((id) => !ids.includes(id)) : [...new Set([...marksOff, ...ids])]
    localStorage.setItem('marks-off', JSON.stringify(marksOff))
  }
  let sightSaid = ''
  /** Tells which sets of marks are on, and the zones the map has in sight, nearest the middle first; nothing while none is on. */
  function sightOfMarks(view: L.LatLngBounds | null): void {
    const ids = markSets.filter((m) => !marksOff.includes(m.id)).map((m) => m.id), middle = view?.getCenter()
    // ponytail: the zones of the continent only; a dungeon's own map is not asked, until an addon has marks to put in one.
    const zones = !ids.length || !view || !middle || inside ? [] : [...zonesByArea(maps, continent).values()].flatMap((z) => {
      if (!z.rect) return []
      const [a, b] = unitsOfRect(z.rect), box = L.latLngBounds(at(a), at(b)), c = box.getCenter()
      return box.intersects(view) ? [{ id: z.id, far: Math.hypot(c.lat - middle.lat, c.lng - middle.lng) }] : []
    }).sort((a, b) => a.far - b.far).slice(0, MAPS_ASKED).map((z) => z.id)
    const said = `${ids.join()}|${zones.join()}`
    if (said === sightSaid) return
    sightSaid = said
    untrack(() => onmarks?.(ids, zones))
  }
  const PLUG = `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${GLYPHS.plug}"/></svg>`
  /** A line with the plug and the addon's name, as beside the title of its panels. */
  const fromLine = (addon: string): HTMLElement => {
    const line = Object.assign(document.createElement('span'), { className: 'from' })
    line.innerHTML = PLUG // ours: the addon's name goes in as text below
    line.append(` ${addon}`)
    return line
  }
  function drawMarks(view: L.LatLngBounds, far: number): void {
    sightOfMarks(view)
    const points = markSets.filter((set) => !marksOff.includes(set.id)).flatMap((set) =>
      (ext?.panels[set.id]?.marks ?? []).flatMap((m) => {
        const where = whereIs(maps, m)
        if (!where || where.continent !== continent) return []
        const ll = at(where.at)
        if (!view.contains(ll)) return []
        const p = map!.project(ll, far)
        return [{ x: p.x, y: p.y, ll, m, set, zone: where.zone }]
      }),
    )
    for (const group of gathered(points, GATHER_MARKS)) {
      const { m, set, zone, ll: alone } = group.of[0]!, many = group.of.length > 1
      const where = many ? map!.unproject([group.x, group.y], far) : alone
      const title = m.title ?? set.title
      new FixedPinMark(where, { renderer: fixedCanvas, radius: Math.max(7, sized(9)), lozenge: false, ring: COLOURS.addon, size: sized(22), picture: pictureOf(String(m.icon ?? set.icon), 'pictures'), bubblingMouseEvents: false, ...(many && { count: group.of.length }) })
        .bindTooltip(
          () => {
            const tip = document.createElement('span')
            tip.append(Object.assign(document.createElement('b'), { textContent: many ? set.title : title }), document.createElement('br'), fromLine(set.addon))
            if (many) tip.append(document.createElement('br'), t('map.marks.many', { count: group.of.length }))
            else if (m.note) tip.append(document.createElement('br'), m.note)
            return tip
          },
          { direction: 'top', offset: [0, -11], className: 'tip' },
        )
        .on('click', () => {
          // Many: the map comes closer, where they part.
          if (many) return void map!.setView(where, Math.min(map!.getMaxZoom(), far + 2))
          labelPin({ x: where.lng, y: -where.lat }, title, m.note ? [m.note] : [], { zone, place: { x: m.x, y: m.y } })
          if (labelled) (labelled.from = set.addon), (labelled.file = m.icon ?? set.icon)
        })
        .addTo(fixedGroup)
    }
  }

  // The doors of the dungeons and the flight routes of the character's side, from the game's own tables.
  let travel = $state.raw<Travel>({ doors: [], nodes: [], routes: [] })
  const travelLayers = { dungeons: L.layerGroup(), exits: L.layerGroup(), books: L.layerGroup(), routes: L.layerGroup(), vessels: L.layerGroup() }
  const SIGNS_FROM = 3 // the zone exits and the library books are shown from this near: with a whole continent in view they lie on one another
  // The maps behind a door the app has the rooms of: a button each on its label.
  const behindDoor = (door: Travel['doors'][number]): { id: number; name: string; raid: boolean }[] =>
    (door.maps ?? []).flatMap((id, i) => (interiors?.maps.some((m) => m.id === id) ? [{ id, name: door.names[i] ?? door.names[0]!, raid: door.raid === true }] : []))
  // Which door it is, for a dungeon with several (Back entrance); else Entrance.
  const doorName = (door: Travel['doors'][number]): string => (door.entrance ? t(`map.pins.doors.${door.entrance}`) : t('map.pins.entrance'))
  // When the ship or zeppelin of a dock is there (shared/timetable.ts), by the way of the vessel and which of its stops:
  // "Arrives in ~1:12, leaves in ~2:12". ~ while no ride of the character's has said so. Short: when it leaves, beside its name.
  function callText(dock: string, short = false): string {
    const [path, stop] = dock.split(':').map(Number) as [number, number], call = serverAhead === undefined ? null : nextCall(path, stop, (Date.now() + serverAhead) / 1000, rides)
    if (!call) return ''
    const leaves = timeText(call.leaves, call.sure)
    return short ? leaves : call.docked ? t('map.pins.callDocked', { leaves }) : t('map.pins.callArrives', { arrives: timeText(call.arrives, call.sure), leaves })
  }
  // The texts that count, put right each second where they are: in the pins and in their tooltips, which are on the page only
  // while open (dockCalls), and in the copies the 3D view makes of both.
  let dockCalls: HTMLElement[] = []
  function countdown(tag: 'span' | 'div', dock: string, short = false): HTMLElement {
    const el = Object.assign(document.createElement(tag), { className: 'call', textContent: callText(dock, short) })
    el.dataset[short ? 'leaves' : 'call'] = dock
    dockCalls.push(el)
    return el
  }
  let second = $state(0) // for the label of a dock
  $effect(() => {
    if (serverAhead === undefined || !layers.vessels || inside) return
    const tick = (): void => {
      second++
      for (const el of new Set([...dockCalls, ...document.querySelectorAll<HTMLElement>('.call')])) {
        const text = el.dataset.leaves ? callText(el.dataset.leaves, true) : callText(el.dataset.call ?? '')
        if (el.textContent !== text) el.textContent = text
      }
    }
    untrack(tick)
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  })
  $effect(() => {
    for (const group of Object.values(travelLayers)) group.clearLayers()
    dockCalls = []
    for (const door of travel.doors) {
      if (door.continent !== continent) continue
      L.marker(at(door), { keyboard: false, zIndexOffset: 200, icon: doorIcon(door.raid === true) })
        .bindTooltip(door.names.join(', '), { direction: 'top', offset: [0, -13], className: 'tip' })
        .on('click', () => {
          labelPin({ x: door.x, y: door.y }, door.names.join(', '), [doorName(door)], undefined, behindDoor(door), door.wing)
        })
        .addTo(travelLayers.dungeons)
    }
    // Where one goes from a zone into another (zone-exits.ts), under the doors: the names of its zones over it.
    const [exitSize, exitHtml] = packPin('exit')
    for (const exit of exitsOf(maps, continent))
      L.marker(at(exit), { keyboard: false, zIndexOffset: 100, icon: L.divIcon({ className: 'door', iconSize: [exitSize, exitSize], html: exitHtml }) })
        .bindTooltip(exit.name, { direction: 'top', offset: [0, -13], className: 'tip' })
        .on('click', () => labelPin(exit, exit.name, []))
        .addTo(travelLayers.exits)
    for (const [a, b] of travel.routes) {
      const from = travel.nodes[a], to = travel.nodes[b]
      if (!from || !to || from.continent !== continent || !serves(from, side) || !serves(to, side)) continue
      L.polyline([at(from), at(to)], { color: COLOURS.flights, weight: 1.5, opacity: 0.6, interactive: false, ...ROUTE }).addTo(travelLayers.routes)
    }
    // Ships and zeppelins of the character's side: a dock at each of their stops on the continent shown. A click on a
    // dock opens its label and draws the way of its ship or zeppelin, dashed in the colour Shortest Path gives it, as
    // long as the label stays open. A way that leaves the continent ends in a sign that says where it goes on; a click
    // on it opens that continent at the dock there, the way still drawn.
    ;(travel.vessels ?? []).forEach((vessel, v) => {
      if (!serves(vessel, side)) return
      vessel.stops.forEach((stop, i) => {
        if (stop.continent !== continent) return
        const words = wordsOf(vessel, i), dock = `${vessel.path}:${i}`, tip = document.createElement('span')
        untrack(() => tip.append(`${stop.name}: ${words}`, countdown('div', dock)))
        L.marker(at(stop), { keyboard: false, zIndexOffset: 150, icon: untrack(() => dockIcon(vessel.kind, stop.name, words, countdown('span', dock, true))) })
          .bindTooltip(tip, { direction: 'top', offset: [0, -13], className: 'tip' })
          .on('click', () => openDock(v, i))
          .addTo(travelLayers.vessels)
      })
      if (shownVessel !== v || !map) return
      const away = vessel.stops.filter((s) => s.continent !== continent), next = away.find((s) => s.continent !== null)
      for (const run of vessel.way) {
        if (run.continent !== continent) continue
        const line = run.points.map(([x, y]) => at({ x, y }))
        for (const [color, weight] of [['#000', 5.5], [VESSEL_COLOURS[vessel.kind], 3]] as const) L.polyline(line, { color, weight, dashArray: '8 9', lineCap: 'round', interactive: false }).addTo(travelLayers.vessels)
        if (!away.length) continue
        // Where it leaves: the last point, the arrow pointing on from the one before.
        const [a, b] = [map.latLngToLayerPoint(line.at(-2)!), map.latLngToLayerPoint(line.at(-1)!)]
        const words = t(vessel.kind === 'ship' ? 'map.pins.shipTo' : 'map.pins.zeppelinTo', { place: away.map((s) => s.name).join(', ') })
        const sign = L.marker(line.at(-1)!, { keyboard: false, zIndexOffset: 140, icon: signIcon(vessel.kind, words, (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI) })
        if (next) sign.on('click', () => openDock(v, vessel.stops.indexOf(next)))
        sign.addTo(travelLayers.vessels)
      }
    })
  })
  // The library books (shared/library.ts) the character shown has not handed in; those in its bags or bank are ticked.
  $effect(() => {
    travelLayers.books.clearLayers()
    for (const { pin: p, at: where, zone } of laid) {
      if (!p.book || library?.handed.has(p.book.quest)) continue
      const held = library?.held.has(p.book.item) === true, [size, html] = packPin(held ? 'bookHeld' : 'book'), { item } = p.book
      const lines = [t('map.pins.book'), ...(held ? [t('map.pins.bookHeld')] : [])]
      L.marker(where, { keyboard: false, zIndexOffset: 120, icon: L.divIcon({ className: 'door', iconSize: [size, size], html }) })
        .bindTooltip(
          () => {
            const tip = document.createElement('span')
            tip.append(Object.assign(document.createElement('b'), { textContent: p.name }))
            for (const line of lines) tip.append(document.createElement('br'), line)
            return tip
          },
          { direction: 'top', offset: [0, -13], className: 'tip' },
        )
        .on('click', () => {
          labelPin({ x: where.lng, y: -where.lat }, p.name, lines, { zone, place: { x: p.x, y: p.y } })
          if (labelled) (labelled.item = item), (labelled.wowhead = { kind: 'item', id: item })
        })
        .addTo(travelLayers.books)
    }
  })
  // The ship or zeppelin whose way is drawn: the one of the dock last opened, while its label is open.
  let shownVessel = $state<number | null>(null)
  $effect(() => {
    if (!labelled) shownVessel = null
  })
  const labelledCall = $derived(labelled?.dock ? (void second, callText(labelled.dock)) : '')
  /** "Ship to Southshore, Auberdine": from stop i, to every other stop of the vessel. */
  function wordsOf(vessel: NonNullable<Travel['vessels']>[number], i: number): string {
    return t(vessel.kind === 'ship' ? 'map.pins.shipTo' : 'map.pins.zeppelinTo', { place: vessel.stops.filter((_, j) => j !== i).map((s) => s.name).join(', ') })
  }
  /** Opens the label of dock i of vessel v, on its continent, and draws the vessel's way. */
  function openDock(v: number, i: number): void {
    const vessel = travel.vessels?.[v], stop = vessel?.stops[i]
    if (!map || !vessel || !stop || stop.continent === null) return
    stay()
    if (stop.continent !== continent || inside) show(stop.continent, false)
    if (!map.getBounds().contains(at(stop))) map.setView(at(stop), Math.max(map.getZoom(), 4), { animate: false })
    labelPin({ x: stop.x, y: stop.y }, stop.name, [wordsOf(vessel, i)])
    if (labelled) labelled.dock = `${vessel.path}:${i}`
    shownVessel = v
  }
  $effect(() => {
    for (const [id, group] of Object.entries(travelLayers) as [keyof typeof travelLayers, L.LayerGroup][]) {
      if (map && layers[id] && !inside && zoom >= (id === 'exits' || id === 'books' ? SIGNS_FROM : 2)) group.addTo(map)
      else group.remove()
    }
    holder?.classList.toggle("docks-named", zoom >= DOCK_NAMES)
  })

  // My pins: a small flag on each saved point of this continent. A click opens its label. The
  // point the game's arrow follows has a gold flag, as in the game, whether it is saved or not.
  const followedPart = $derived(gameFollows ? markPart(gameFollows) : '')
  // The label on a point the player chose, one of My pins or a stop of the route, under the name it was kept by.
  function labelKept(kept: Stop): void {
    if (!map) return
    if (holder.clientWidth < 640) layersOpen = false // on a narrow map the menu would lie over the label
    const found = zoneAt(maps, kept.continent, kept.at)
    labelled = {
      units: { ...kept.at },
      continent: kept.continent,
      title: kept.name,
      where: found ? placeText(found.place, found.zone.name) : '',
      spot: spotOf(at(kept.at)),
      box: frameSize(),
      pin: kept.pin && { ...kept.pin },
    }
  }
  /** The tooltip of a flag or a stop: its name, as text, and under it what a click is for. */
  const nameAndHow = (name: string, how: string): HTMLElement => {
    const tip = document.createElement('span')
    tip.append(name, document.createElement('br'), Object.assign(document.createElement('span'), { className: 'how', textContent: how }))
    return tip
  }
  const myPinsLayer = L.layerGroup()
  $effect(() => {
    myPinsLayer.clearLayers()
    const flag = (saved: SavedPin, gold: boolean, how: string): void => {
      if (saved.continent !== continent) return
      L.marker(at(saved.at), { keyboard: false, zIndexOffset: gold ? 450 : 400, icon: L.divIcon({ className: 'door mine', iconSize: [16, 16], html: gold ? pin('flag').replaceAll(COLOURS.text, COLOURS.mine) : pin('flag') }) })
        .bindTooltip(nameAndHow(gold ? t('map.pins.followed', { name: saved.name }) : saved.name, how), { direction: 'top', offset: [0, -8], className: 'tip' })
        .on('click', () => labelKept(saved))
        .addTo(myPinsLayer)
    }
    let met = false
    for (const saved of myPins) {
      const gold = !!saved.pin && markPart(saved.pin) === followedPart
      met ||= gold
      flag(saved, gold, t(saved.temp ? 'map.pins.howRemove' : 'map.pins.howSaved'))
    }
    // Followed but not saved: a point sent with Send to game. Named as the game names it.
    const loose = gameFollows && !met && maps.length > 0 ? pinOfMark(maps, gameFollows) : null
    if (loose && gameFollows) flag({ ...loose, name: gameFollows.name }, true, t('map.pins.howFollowed'))
  })
  $effect(() => {
    if (map && layers.mypins && !inside) myPinsLayer.addTo(map)
    else myPinsLayer.remove()
  })

  // The companions of the group: a disc each, in the colour of their class and with what they do in the
  // group drawn on it, where the game or their own Twinmap tells they are. Inside a dungeon only
  // their Twinmap can tell, and the disc is on the dungeon's map while that is on show.
  // ponytail: a disc jumps to each new place; it can glide as the arrow does (glide.ts) if that reads badly.
  const companionLayer = L.layerGroup()
  const companionMarks = new Map<string, L.Marker>()
  let companionColours = new Map<string, string>()
  $effect(() => {
    const here = new Set<string>()
    companionColours = coloursFor(group, companionColours)
    for (const c of group) {
      const zone = inside || c.map === undefined ? undefined : maps.find((m) => m.id === c.map)
      const within = inside && c.inst === inside.id ? yardsInside({ id: c.inst, x: c.wx, y: c.wy }) : undefined
      if (!within && (!zone?.rect || zone.continent !== continent || c.x === undefined || c.y === undefined)) continue
      const where = within ? atYards(within) : at(unitsOfPlace(zone!.rect!, c.x!, c.y!)), colour = companionColours.get(c.name)!, key = `${c.name} ${colour} ${c.role ?? ''}`
      here.add(key)
      const marker = companionMarks.get(key)
      if (marker) marker.setLatLng(where)
      else
        companionMarks.set(
          key,
          L.marker(where, { keyboard: false, zIndexOffset: 900, icon: L.divIcon({ className: 'door', iconSize: [22, 22], html: `<span style="display:block;line-height:0;color:${colour}">${companionPin(c.role, c.name)}</span>` }) })
            .bindTooltip(Object.assign(document.createElement('span'), { textContent: c.name }), { direction: 'top', offset: [0, -11], className: 'tip' })
            .addTo(companionLayer),
        )
    }
    for (const [key, marker] of companionMarks) {
      if (here.has(key)) continue
      companionLayer.removeLayer(marker)
      companionMarks.delete(key)
    }
  })
  $effect(() => {
    if (map && layers.companions) companionLayer.addTo(map)
    else companionLayer.remove()
  })

  // Without Shortest Path in the game (M24-F5) Twinmap plans the journey itself (shared/plan.ts, on the thread of the
  // walks), to the next stop of the route, or to the point the game follows when the game has no route; it is drawn
  // below and told in Now as Shortest Path's is. Planned again every few seconds as the character goes, at once for
  // another goal; another way is taken only when it saves what Shortest Path asks (Journey.lua): 30 s or a tenth.
  const PLAN_EVERY = 5000 // ms
  const SAVES = 30 // seconds
  const SAVES_PART = 0.1 // of the time left
  const planGoal = $derived.by((): { pin: Pin; continent: Continent; at: Point } | null => {
    if (shortestPath || !live || (side !== 'A' && side !== 'H')) return null
    const stop = route.stops[route.next]
    if (stop?.pin && (route.sent || !gameFollows)) return { pin: { ...stop.pin, name: stop.name }, continent: stop.continent, at: stop.at }
    const loose = gameFollows && pinOfMark(maps, gameFollows)
    return loose && gameFollows ? { pin: gameFollows, continent: loose.continent, at: loose.at } : null
  })
  // The legs of the journey Twinmap planned, as lines, to see whether the character is still on it.
  // The planner's own ends: a ship's drawn way is its whole round.
  const plannedLines = (): LegLine[] => (planned && shownPlan ? linesOfPlan(shownPlan.legs) : [])
  const goalKey = (goal: { continent: Continent; at: Point } | null): string => (goal ? `${goal.continent} ${goal.at.x} ${goal.at.y}` : '')
  let shownPlan: { key: string; at: number; seconds: number; modes: string; legs: PlanLeg[]; origin: { continent: Continent; units: Point } } | null = null // the journey shown: when planned, and how long it was then
  let planning = false, plannedAt = 0
  let plannedKey = '' // the goal of the last plan asked, to wait PLAN_EVERY before asking again, also after a failure
  let planTick = $state(0) // a plan answered: the effect looks again (the goal may have changed meanwhile)
  // The journey shown goes to the game too (M24-F7), which draws it and has its arrow follow it; the app's main side
  // sends it only when it changed. No journey, or Shortest Path in the game, takes it away; once from the start too,
  // for a journey left in the game by the app's last run.
  let tripSent = true
  const sendTrip = (legs: PlanLeg[] | null): void => {
    if (!legs && (!tripSent || !live)) return
    tripSent = legs !== null
    void window.twinmap.sendTrip(legs ?? false)
  }
  $effect(() => {
    void planTick
    const goal = planGoal, here = me, key = goalKey(goal)
    if (!goal || !here) {
      if (!goal) (shownPlan = null), (planned = null), (plannedKey = ''), sendTrip(null)
      return
    }
    if (planning || (plannedKey === key && Date.now() - plannedAt < PLAN_EVERY)) return
    planning = true
    plannedAt = Date.now()
    plannedKey = key
    const inn = hearth
    const ask: PlanAsk = {
      from: [here.continent, ...worldOfUnits(here.units), ...(floorAt !== null ? [floorAt] : [])] as PlanAsk['from'],
      to: [goal.continent, ...worldOfUnits(goal.at)],
      name: goal.pin.name,
      side: side as 'A' | 'H',
      speed: pos?.speed || RUN,
      ...(flights && { flights: [...flights] }),
      fast,
      ...(serverAhead !== undefined && { clock: { at: (Date.now() + serverAhead) / 1000, rides: rides ?? {} } }),
      // The stone: ready at a second of the server's clock, which is the world's.
      ...(inn && stone !== undefined && { hearth: { at: [inn.continent, ...worldOfUnits(inn)], name: inn.name, ready: stone ? Math.max(0, stone - Date.now() / 1000) : 0 } }),
    }
    const origin = { continent: here.continent, units: { x: here.units.x, y: here.units.y } }
    const askedOnTaxi = untrack(() => pos?.taxi) === true
    const shownStale = (): boolean => planned !== null && planStale(plannedLines(), untrack(() => me), OFF_THE_WAY, untrack(() => pos?.taxi) === true, shownPlan?.origin ?? null)
    void window.twinmap.plan(ask).then((legs: PlanLeg[] | null) => {
      planning = false
      planTick++
      if (key !== goalKey(untrack(() => planGoal))) return // planned for a goal that is gone
      const taxi = untrack(() => pos?.taxi) === true
      // On landing, a plan asked in mid-air is dropped too, and the next look plans from the ground.
      if (holdOnTaxi(planned !== null, shownPlan?.key === key, taxi, askedOnTaxi)) {
        if (!taxi) plannedAt = 0
        return
      }
      const stale = shownStale()
      if (!legs) return void (dropShownOnFailure(shownPlan?.key ?? null, key, stale) && ((shownPlan = null), (planned = null), sendTrip(null)))
      const seconds = legs.reduce((sum, leg) => sum + leg.seconds, 0), modes = legs.map((leg) => `${leg.mode} ${leg.name}`).join()
      const left = shownPlan?.key === key ? shownPlan.seconds - (Date.now() - shownPlan.at) / 1000 : Infinity
      if (keepShown(shownPlan?.key === key, stale, shownPlan?.modes !== modes, left, seconds, SAVES, SAVES_PART)) return
      shownPlan = { key, at: Date.now(), seconds, modes, legs, origin }
      planned = journeyOf(legs, goal.pin)
      sendTrip(legs)
    }, () => {
      // The plan could not be worked out: try again later, and do not keep a journey the character has left.
      planning = false
      planTick++
      if (key !== goalKey(untrack(() => planGoal))) return // asked for a goal that is gone
      if (holdOnTaxi(planned !== null, shownPlan?.key === key, untrack(() => pos?.taxi) === true, askedOnTaxi)) return
      if (dropShownOnFailure(shownPlan?.key ?? null, key, shownStale())) (shownPlan = null), (planned = null), sendTrip(null)
    })
  })
  // Landed from a flight master's flight: a plan answered in the air was kept, and standing still nothing asks again.
  // So the journey is planned again from the ground now, even when the character does not move.
  let wasTaxi = false
  $effect(() => {
    const taxi = pos?.taxi === true
    if (landedFromTaxi(wasTaxi, taxi)) (plannedAt = 0), planTick++
    wasTaxi = taxi
  })
  const guide = $derived(journey ?? planned)

  // The journey Shortest Path guides in the game: a ring on its goal, and the way there. A walk is a
  // dashed gold line, found here on the same grid (main/walk.ts): from the character to where the
  // walk ends, again when that changes or the character leaves it, and shortened as the character
  // walks. Where Shortest Path tells where every leg starts and ends (ahead), every leg is drawn, a
  // flight or a boat in its own colour from end to end; otherwise only a journey that is all on foot
  // has a line, to its goal. PathLab tells its whole line, which is drawn as it is.
  const OFF_THE_WAY = 40 // yards
  const ahead = $derived(legsOn(guide, maps))
  const asTold = $derived(!!guide && !guide.loading && guide.line !== undefined)
  const ASK_EVERY = 2000 // ms between two askings at least
  const journeyGoal = $derived.by(() => {
    if (!guide || guide.loading || !guide.goal) return null
    const goal = guide.goal, on = maps.find((m) => m.id === goal.m)
    if (!on?.rect || on.continent === null) return null
    // As high as the last leg ends, when Shortest Path tells it: the goal is where that leg leads.
    const z = guide.legs.at(-1)?.heights?.[1] ?? undefined
    return { continent: on.continent, at: { ...unitsOfPlace(on.rect, goal.x, goal.y), z }, name: guide.name, walked: !asTold && guide.legs.every((leg) => leg.mode === 'walk') }
  })
  let walked = $state<{ key: string; continent: Continent; points: Point[] } | null>(null)
  let asking = false, askedAt = 0
  $effect(() => {
    const goal = journeyGoal
    // Where the walk under way ends: where the first leg does when the legs are known and it is a walk, else at the goal of a journey all on foot.
    const first = ahead?.[0], end = first ? (first.mode === 'walk' ? first.points.at(-1)! : null) : goal?.walked ? goal : null
    if (asTold || !goal || !end || !me || me.continent !== end.continent) return void (walked = null)
    const key = `${end.continent} ${end.at.x} ${end.at.y}`, from = me.units, to = end.at
    if (walked?.key === key && restOf(walked.points, from).off <= OFF_THE_WAY) return
    if (asking || Date.now() - askedAt < ASK_EVERY) return
    asking = true
    askedAt = Date.now()
    // The floor at either end: the one the character is followed on now (the leg's own start is where it was planned from), and the one Shortest Path walks to.
    const fromZ = floorAt ?? first?.points[0]!.z, toZ = 'z' in end ? end.z : (end.at as { z?: number }).z
    void window.twinmap.walk({ continent: end.continent, from: { ...from }, to: { ...to }, fromZ, toZ, side: side as 'A' | 'H' }).then((path) => {
      asking = false
      // No way found (too far, or nothing to walk on there): a straight line.
      walked = { key, continent: end.continent, points: path?.points ?? [from, to] }
    })
  })
  // The walk under way, as it is drawn: PathLab's own, or the one found here.
  const underWay = $derived(!asTold ? walked : ahead?.[0]?.mode === 'walk' ? { continent: ahead[0].points[0]!.continent, points: ahead[0].points.map((p) => p.at) } : null)
  // The walks further on, between the ends of their legs: asked once each, and kept while the legs are the same.
  let laterWalks = $state<Record<string, Point[]>>({})
  const laterAsked = new Set<string>()
  const walkKey = (leg: WayLeg): string => `${leg.points[0]!.continent} ${leg.points[0]!.at.x} ${leg.points[0]!.at.y} ${leg.points.at(-1)!.at.x} ${leg.points.at(-1)!.at.y}`
  $effect(() => {
    for (const leg of asTold ? [] : (ahead?.slice(1) ?? [])) {
      const a = leg.points[0]!, b = leg.points.at(-1)!, key = walkKey(leg)
      if (leg.mode !== 'walk' || a.continent !== b.continent || leg.points.length > 2 || laterAsked.has(key)) continue
      laterAsked.add(key)
      void window.twinmap.walk({ continent: a.continent, from: { ...a.at }, to: { ...b.at }, fromZ: a.z, toZ: b.z, side: side as 'A' | 'H' }).then((path) => {
        if (path) laterWalks = { ...laterWalks, [key]: path.points }
      })
    }
  })
  // The colours Shortest Path gives the legs in the game.
  const LEG_COLOURS = COLOURS.legs
  const journeyLayer = L.layerGroup()
  $effect(() => {
    journeyLayer.clearLayers()
    const goal = journeyGoal
    const dashes = (line: L.LatLng[], colour: string, opacity = 1, air = false): void => {
      for (const [color, weight] of [[COLOURS.edge, 7.5], [colour, 4.5]] as const) L.polyline(line, { color, weight, opacity, dashArray: '9 13', lineCap: 'round', lineJoin: 'round', interactive: false, ...(air && ARC) }).addTo(journeyLayer)
    }
    // The legs after the one under way, and the one under way when it is no walk: fainter than the walk the character is on.
    ahead?.forEach((leg, i) => {
      if (i === 0 && leg.mode === 'walk') return
      if (leg.mode === 'walk') {
        const found = laterWalks[walkKey(leg)]
        if (leg.points[0]!.continent === continent && leg.points.at(-1)!.continent === continent) dashes((found ?? leg.points.map((p) => p.at)).map(at), COLOURS.journey, 0.75)
        return
      }
      const colour = LEG_COLOURS[leg.mode]
      if (!colour) return // a hearthstone, a portal: a jump, with nothing between its ends
      // Only what lies on the continent shown: a boat that crosses the sea is cut where it leaves it.
      let run: L.LatLng[] = []
      for (const p of [...leg.points, null]) {
        if (p && p.continent === continent) run.push(at(p.at))
        else {
          if (run.length > 1) dashes(run, colour, 0.85, leg.mode === 'flight' || leg.mode === 'zeppelin') // through the air: an arc on the 3D view
          run = []
        }
      }
    })
    if (underWay && me && underWay.continent === continent && me.continent === continent) {
      const rest = restOf(underWay.points, me.units).rest.map(at)
      for (const [color, weight, dashArray] of [[COLOURS.edge, 7.5, '9 13'], [COLOURS.journey, 4.5, '9 13']] as const) L.polyline(rest, { color, weight, dashArray, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(journeyLayer)
    }
    if (goal?.continent !== continent) return
    L.circleMarker(at(goal.at), { radius: 7, color: COLOURS.edge, weight: 4, fill: false, interactive: false }).addTo(journeyLayer)
    L.circleMarker(at(goal.at), { radius: 7, color: COLOURS.journey, weight: 2, fillColor: COLOURS.journey, fillOpacity: 0.35 })
      .bindTooltip(Object.assign(document.createElement('span'), { textContent: t('map.pins.journey', { name: goal.name }) }), { direction: 'top', offset: [0, -8], className: 'tip' })
      .addTo(journeyLayer)
  })
  $effect(() => {
    // A ghost walks back: the way Shortest Path shows then is the same walk, drawn below.
    if (map && !inside && !(death?.ghost && back)) journeyLayer.addTo(map)
    else journeyLayer.remove()
  })

  // A death: the tombstone on the corpse, a ghost on the graveyard it came back at, and the way on
  // foot from the ghost to the corpse. Died in a dungeon, the way goes to its door, where the ghost
  // lives again. Found on the same grid as the journey's walks, again when the ghost strays off it.
  // The tombstone and the ghost are the game's own pictures; the way is in the red of the tombstone.
  const WAY_BACK = COLOURS.wayBack
  const deathAt = $derived(death ? deathPlaces(death, maps, travel.doors) : { back: null, yard: null })
  $effect(() => {
    back = deathAt.back
  })
  let ghostWalk = $state<{ key: string; points: Point[] } | null>(null)
  let ghostAsking = false
  $effect(() => {
    const to = death?.ghost ? deathAt.back : null
    if (!to || !me || me.continent !== to.continent) return void (ghostWalk = null)
    const key = `${to.continent} ${to.at.x} ${to.at.y}`, from = me.units
    if (ghostWalk?.key === key && restOf(ghostWalk.points, from).off <= OFF_THE_WAY) return
    if (ghostAsking) return
    ghostAsking = true
    void window.twinmap.walk({ continent: to.continent, from: { ...from }, to: { ...to.at } }).then((path) => {
      ghostAsking = false
      ghostWalk = { key, points: path?.points ?? [from, to.at] }
    })
  })
  // One of the game's pictures (main/icons.ts) as a mark; a drawn pin where the game has none. anchor: where it stands, from its top left.
  function pictureIcon(name: string, size: number, { className, anchor }: { className: string; anchor?: L.PointTuple }): L.DivIcon {
    const picture = new Image()
    picture.alt = ''
    picture.height = size
    picture.onerror = () => (picture.outerHTML = pin(name === 'hearth' ? 'service' : 'corpse'))
    picture.src = `${TILES}/icons/${name}.png`
    return L.divIcon({ className, iconSize: [size, size], iconAnchor: anchor, html: picture })
  }
  const deathIcon = (name: string, size: number): L.DivIcon => pictureIcon(name, size, { className: 'door death' })
  const deathLayer = L.layerGroup()

  // The hearthstone, on the inn it is bound at (hearth.ts): beside the inn's own pin, at the top right, shown with the
  // inn layer off too. Its picture is the game's own of the stone.
  const hearthLayer = L.layerGroup()
  const hearth = $derived(hearthInn(bind, side, fixed, places, maps))
  $effect(() => {
    hearthLayer.clearLayers()
    if (!map || inside || !hearth || hearth.continent !== continent) return void hearthLayer.remove()
    L.marker(at(hearth), { keyboard: false, zIndexOffset: 600, icon: pictureIcon('hearth', HEARTH, { className: 'door hearth', anchor: [HEARTH / 2 - 10, HEARTH / 2 + 10] }) })
      .bindTooltip(t('map.pins.hearth', { inn: hearth.name }), { direction: 'top', offset: [0, -HEARTH / 2], className: 'tip' })
      .addTo(hearthLayer)
    hearthLayer.addTo(map)
  })
  // A battleground's bases, towers, graveyards, mines and flags as they stand (M34-F4, shared/battleground.ts): the game's
  // own icons, the cell its map gives each, 26 pixels with the whole field in view and 34 from closer (chosen in M34-F2).
  // Elements, so the 3D view shows them too (pins3d.ts). Only for the battleground the character is in.
  const battleLayer = L.layerGroup()
  const POI_SHEET = 'poiicons' // the game's sheet, 14 cells of 18 pixels a row (main/icons.ts)
  const battleIn = $derived(pos?.inst?.id)
  const battle = $derived(inside && battleIn === inside.id ? battlePoints(battleground, { id: battleIn }, maps) : [])
  $effect(() => {
    battleLayer.clearLayers()
    const box = inside && battle.length ? boxOf(inside.pieces) : null
    if (!map || !box) return void battleLayer.remove()
    const size = zoom >= map.getBoundsZoom(boundsOfBox(box)) + 1 ? 34 : 26
    for (const p of battle) {
      const cell = document.createElement('div')
      cell.className = 'sheet'
      cell.style.backgroundImage = `url(${TILES}/icons/${POI_SHEET}.png)`
      for (const [name, value] of [['--size', size], ['--column', p.cell % 14], ['--row', Math.floor(p.cell / 14)]] as const) cell.style.setProperty(name, String(value))
      const marker = L.marker(atYards(p.at), { keyboard: false, zIndexOffset: 650, icon: L.divIcon({ className: 'door battle', iconSize: [size, size], html: cell }) })
      const name = p.flag ? t(`map.pins.${p.flag === 'none' ? 'flag' : p.flag === 'alliance' ? 'flagAlliance' : 'flagHorde'}`) : p.name
      if (name) marker.bindTooltip(name, { direction: 'top', offset: [0, -size / 2], className: 'tip' })
      marker.addTo(battleLayer)
    }
    battleLayer.addTo(map)
  })
  $effect(() => {
    deathLayer.clearLayers()
    const { back: to, yard } = deathAt
    if (ghostWalk && me && me.continent === continent && to?.continent === continent) {
      const rest = restOf(ghostWalk.points, me.units).rest.map(at)
      for (const [color, weight] of [[COLOURS.edge, 7.5], [WAY_BACK, 4.5]] as const) L.polyline(rest, { color, weight, dashArray: '9 13', lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(deathLayer)
    }
    if (death?.ghost && yard?.continent === continent)
      L.marker(at(yard.at), { keyboard: false, zIndexOffset: 700, icon: deathIcon('ghost', 26) }).bindTooltip(t('map.pins.graveyard'), { direction: 'top', offset: [0, -13], className: 'tip' }).addTo(deathLayer)
    if (to?.continent !== continent) return
    if (to.door) {
      // The door has its swirl already: a ring in the colour of the way says it is the one to walk to.
      for (const [color, weight] of [[COLOURS.edge, 5], [WAY_BACK, 3]] as const) L.circleMarker(at(to.at), { radius: 24, color, weight, fill: false, interactive: false }).addTo(deathLayer)
      return
    }
    L.marker(at(to.at), { keyboard: false, zIndexOffset: 800, icon: deathIcon('corpse', 28) }).bindTooltip(t('map.pins.corpse'), { direction: 'top', offset: [0, -14], className: 'tip' }).addTo(deathLayer)
  })
  $effect(() => {
    if (map && layers.death && !inside) deathLayer.addTo(map)
    else deathLayer.remove()
  })

  // The route: a white line through its stops on this continent, along the way on foot from each to the next, and a disc
  // on each. A stop done is a dull disc with no number; the last has a ring more. While the journey's gold line leads to
  // the next stop, the white one starts there (routeLegs). A click on a disc opens its label.
  type End = Pick<Stop, 'continent' | 'at'>
  // Whether that gold line leads to a place; a journey neither told leg by leg nor all on foot has no line.
  const goldTo = (end: End | null | undefined): boolean =>
    !!end && !!journeyGoal && (!!ahead || journeyGoal.walked) && journeyGoal.continent === end.continent && Math.hypot(journeyGoal.at.x - end.at.x, journeyGoal.at.y - end.at.y) * YARDS_PER_UNIT < ARRIVE
  const legs = $derived(routeLegs(route, goldTo(route.stops[route.next])))
  // The steps of the guide on the map (below), and the legs from each to the next: their ways are found with the route's.
  const guideEnd = (p: GuidePlace): End | null => {
    const zone = maps.find((m) => m.id === p.m)
    return zone?.rect && zone.continent !== null ? { continent: zone.continent, at: unitsOfPlace(zone.rect, p.x, p.y) } : null
  }
  const guideSteps = $derived(guidePlaces.flatMap((s) => ((end) => (end ? [{ ...s, ...end }] : []))(guideEnd(s.at))))
  const guideLegs = $derived(legsBetween(guideSteps))
  // The way of each leg, by its ends: asked one at a time, so that the journey's own is not kept waiting; null where there
  // is none. Asked again when the maps are read again: another game folder has another grid.
  let legWalks = $state.raw<Record<string, Point[] | null>>({})
  let legAsking = false
  $effect(() => {
    void maps
    legWalks = {}
  })
  const legKey = ([a, b]: [End, End]): string => `${side} ${a.continent} ${a.at.x} ${a.at.y} ${b.at.x} ${b.at.y}`
  $effect(() => {
    const kept = legWalks, leg = [...(layers.route ? legs : []), ...(layers.guideline ? guideLegs : [])].find((l) => kept[legKey(l)] === undefined)
    if (!leg || legAsking) return
    legAsking = true
    const key = legKey(leg), [a, b] = leg
    void window.twinmap.walk({ continent: a.continent, from: { ...a.at }, to: { ...b.at }, side: side as 'A' | 'H' }).then((path) => {
      legAsking = false
      legWalks = { ...legWalks, [key]: path?.points ?? null }
    })
  })
  // The lines of legs on the continent shown. A leg still asked is not drawn yet; one with no way on foot is a straight line.
  const legLines = (some: [End, End][]): L.LatLng[][] => some.flatMap((leg) => {
    const way = leg[0].continent === continent ? legWalks[legKey(leg)] : undefined
    return way === undefined ? [] : [(way ?? leg.map((end) => end.at)).map(at)]
  })
  const routeLayer = L.layerGroup()
  $effect(() => {
    routeLayer.clearLayers()
    const line = legLines(legs)
    route.stops.forEach((stop, i) => {
      if (stop.continent !== continent) return
      // Of a loop, which goes round and round over the pins of what is gathered: small discs, and the number of the next one only.
      const small = route.loop && i !== route.next, done = !route.loop && i < route.next, last = !route.loop && i === route.stops.length - 1
      const html = `<i></i>${done || small ? '' : `<b>${i + 1}</b>`}`
      L.marker(at(stop.at), { keyboard: false, zIndexOffset: 600, icon: L.divIcon({ className: `stop${small ? ' small' : ''}${done ? ' done' : ''}${last ? ' last' : ''}`, iconSize: [16, 16], html }) })
        .bindTooltip(nameAndHow(stop.name, t('map.pins.howRemove')), { direction: 'top', offset: [0, -8], className: 'tip' })
        .on('click', () => labelKept(stop))
        .addTo(routeLayer)
    })
    for (const [color, weight] of [[COLOURS.edge, 5.5], [COLOURS.route, 3]] as const) L.polyline(line, { color, weight, interactive: false, lineJoin: 'round' }).addTo(routeLayer)
    journeyLayer.invoke('bringToFront') // where the two share a road, the gold line is the one to follow now
  })
  $effect(() => {
    if (map && layers.route && !inside) routeLayer.addTo(map)
    else routeLayer.remove()
  })

  // The guide of another addon (M14, as the preview of M14-F2): its current step and the three after it that have a
  // place, each on a blue disc with its number, the current one bigger and ringed in ivory; a blue line from the character
  // to the current step, dotted and lighter on through the next ones, both along the way on foot. With no step placed,
  // where the addon's arrow points: a disc with no number, and the line to it. While the journey's gold line leads to that
  // same place there is no blue one. The areas of the objectives are the Quests layer's.
  const guideAim = $derived(guideSteps.length || !guideTarget ? null : guideEnd(guideTarget))
  const guideTo = $derived(guideSteps.find((s) => s.current) ?? guideAim)
  // The way from the character to it, found as the journey's: again when the character leaves it.
  let guideWalk = $state.raw<{ key: string; points: Point[] } | null>(null)
  let guideAsking = false, guideAskedAt = 0
  $effect(() => {
    const to = layers.guideline && !goldTo(guideTo) ? guideTo : null
    if (!to || !me || me.continent !== to.continent) return void (guideWalk = null)
    const key = `${to.continent} ${to.at.x} ${to.at.y}`, from = me.units
    if (guideWalk?.key === key && restOf(guideWalk.points, from).off <= OFF_THE_WAY) return
    if (guideAsking || Date.now() - guideAskedAt < ASK_EVERY) return
    guideAsking = true
    guideAskedAt = Date.now()
    void window.twinmap.walk({ continent: to.continent, from: { ...from }, to: { ...to.at }, fromZ: floorAt ?? undefined, side: side as 'A' | 'H' }).then((path) => {
      guideAsking = false
      guideWalk = { key, points: path?.points ?? [from, to.at] }
    })
  })
  const guideLayer = L.layerGroup()
  $effect(() => {
    guideLayer.clearLayers()
    const steps = guideSteps.filter((s) => s.continent === continent)
    const line = (points: L.LatLng[], colour: string, dotted: boolean): void => {
      for (const [color, weight] of [[COLOURS.edge, 7], [colour, 4]] as const) L.polyline(points, { color, weight, interactive: false, lineCap: 'round', ...(dotted && { dashArray: '0.1 10' }) }).addTo(guideLayer)
    }
    // Its lines have a filter of their own: without them the discs still say where the steps are.
    if (layers.guideline && guideWalk && me?.continent === continent) line(restOf(guideWalk.points, me.units).rest.map(at), COLOURS.guide, false)
    if (layers.guideline) for (const leg of legLines(guideLegs)) line(leg, COLOURS.guideAhead, true)
    for (const s of [...steps].reverse()) {
      const size = s.current ? 26 : 21
      L.marker(at(s.at), { keyboard: false, zIndexOffset: s.current ? 660 : 650, icon: L.divIcon({ className: `guide-step${s.current ? ' now' : ''}`, iconSize: [size, size], html: `<b>${s.n}</b>` }) })
        .bindTooltip(Object.assign(document.createElement('span'), { textContent: t('app.guide.mapStep', { n: s.n, title: s.title }) }), { direction: 'top', offset: [0, -size / 2], className: 'tip' })
        .addTo(guideLayer)
    }
    if (guideAim?.continent === continent && guideTarget) {
      L.marker(at(guideAim.at), { keyboard: false, zIndexOffset: 660, icon: L.divIcon({ className: 'guide-step now aim', iconSize: [26, 26], html: '<i></i>' }) })
        .bindTooltip(Object.assign(document.createElement('span'), { textContent: guideTarget.label ?? t('app.guide.target', { source: guideTarget.source }) }), { direction: 'top', offset: [0, -13], className: 'tip' })
        .addTo(guideLayer)
    }
  })
  $effect(() => {
    if (map && !inside) guideLayer.addTo(map)
    else guideLayer.remove()
  })

  // The usual way through the dungeon or raid on show (shared/dungeon-routes.ts), as the Route is drawn: a white line,
  // dashed on the side ways, and the bosses numbered in the order of the route, the number on the skull's shoulder.
  // A stop with no skull of ours near (a rare, not there every run) has a disc of the Route instead, a boss killed a
  // dull number. With its rooms: of a level not shown, nothing; over caves (wayShown) not their line either, but their
  // numbers, as their skulls. The button beside the dungeon's name turns it on and
  // off, and the choice stays.
  const NEAR_SKULL = 150 // yards: a skull of the same name farther than this is another boss of that name
  let dungeonRoute = $state(localStorage.getItem('dungeonRoute') === '1')
  const routesHere = $derived(inside ? DUNGEON_ROUTES.filter((r) => r.map === inside!.id) : [])
  // The bosses in the corner, where the map has no pins of its own: in the game's order, and with the route on in the route's, so that both number them alike.
  const bossList = $derived(dungeonRoute && routesHere.length === 1 ? routesHere[0]!.stops.filter(([kind]) => kind !== 'rare').map(([, name]) => name) : (inside?.bosses ?? []))
  const dungeonRouteLayer = L.layerGroup()
  $effect(() => {
    dungeonRouteLayer.clearLayers()
    if (!map || !dungeonRoute) return void dungeonRouteLayer.remove()
    for (const r of routesHere) {
      for (const side of [true, false]) {
        const lines = r.lines.filter((l) => !!l.side === side && wayShown(r.map, l.level, upTo, levels)).map((l) => Array.from({ length: l.at.length / 2 }, (_, i) => atYards({ u: l.at[2 * i]!, v: l.at[2 * i + 1]! })))
        for (const [color, weight] of [[COLOURS.edge, side ? 4.5 : 5.5], [COLOURS.route, side ? 2 : 3]] as const) L.polyline(lines, { color, weight, interactive: false, lineJoin: 'round', ...(side && { dashArray: '6 7' }) }).addTo(dungeonRouteLayer)
      }
      let n = 0
      for (const [kind, name, u, v, level] of r.stops) {
        const number = kind === 'rare' ? null : ++n
        if (level > upTo) continue
        const done = dead.has(nameOfBoss(name)), at = atYards({ u, v })
        // Our skull of the same name, if near enough to be the same boss: the number goes on it.
        const skull = bosses.find((b) => nameOfBoss(b.name) === nameOfBoss(name) && Math.hypot(b.u - u, b.v - v) <= NEAR_SKULL)
        if (skull && number) L.marker(skull.marker.getLatLng(), { keyboard: false, interactive: false, zIndexOffset: 700, icon: L.divIcon({ className: `route-number${done ? ' done' : ''}`, iconSize: [17, 17], iconAnchor: [-2, 22], html: String(number) }) }).addTo(dungeonRouteLayer)
        else if (!skull) {
          const shown = gameName(name)
          L.marker(at, { keyboard: false, zIndexOffset: 600, icon: L.divIcon({ className: `stop${done || !number ? ' done' : ''}`, iconSize: [16, 16], html: `<i></i>${done || !number ? '' : `<b>${number}</b>`}` }) })
            .bindTooltip(Object.assign(document.createElement('span'), { textContent: number ? `${number}. ${shown}` : t('map.pins.rareBoss', { name: shown }) }), { direction: 'top', offset: [0, -8], className: 'tip' })
            .addTo(dungeonRouteLayer)
        }
      }
    }
    dungeonRouteLayer.addTo(map)
  })
  function setDungeonRoute(on: boolean): void {
    dungeonRoute = on
    localStorage.setItem('dungeonRoute', on ? '1' : '0')
  }

  // The choices are saved as they are made, and the map follows them.
  $effect(() => {
    localStorage.setItem('layers', JSON.stringify(layers))
    localStorage.setItem('kindsOff', JSON.stringify(kindsOff))
    localStorage.setItem('hideGrey', JSON.stringify(hideGrey))
    localStorage.setItem('onlyMine', onlyMine ? '1' : '0')
    localStorage.setItem('gather', JSON.stringify(gather))
    if (!map) return
    layout()
    if (layers.bosses) pins.addTo(map)
    else pins.remove()
    if (!layers.arrow) arrow.remove()
    else if (arrow.getLatLng().lat || arrow.getLatLng().lng) untrack(place) // the position is the effect below: not a choice
  })

  // L opens and closes Layers, F turns Follow on and off, N turns the map with the character, M sends the map to the other side of the panel, Esc closes the label and then Layers; with the
  // keyboard on the map, the space bar puts the label on its middle. Not while Settings lie over the map.
  function key(e: KeyboardEvent): void {
    if (holder.closest('[inert]')) return
    if (e.ctrlKey || e.altKey || e.metaKey || (e.target instanceof HTMLElement && e.target.matches('input:not([type=checkbox]), textarea'))) return
    if (e.key === 'Escape') {
      if (labelled) labelled = null
      else if (kindsOpen) kindsOpen = null
      else if (pvpOpen) pvpOpen = false
      else layersOpen = false
    } else if (e.key === 'l' || e.key === 'L') layersOpen = !layersOpen
    else if (e.key === 'f' || e.key === 'F') follow()
    else if (e.key === 'm' || e.key === 'M') setMapRight(!sides.mapRight)
    else if (e.key === '3') switch3d()
    else if (e.key === 'n' || e.key === 'N') setHeadingUp(!turning)
    else if (e.target === holder && e.key.startsWith('Arrow')) letGo() // moved by hand, like a drag
    else if (e.key === ' ' && e.target === holder && map) {
      e.preventDefault()
      map.fire('click', { latlng: map.getCenter(), containerPoint: map.getSize().divideBy(2) })
    }
  }

  $effect(() => {
    void pos // each new position moves the arrow
    place()
  })

  // The list of the rooms, once: it is ready a little after the continents the first time.
  $effect(() => {
    if (!insideReady || interiors) return
    void fetch(`${TILES}/interiors.json`)
      .then((answer) => (answer.ok ? (answer.json() as Promise<Interiors>) : undefined))
      .then((list) => {
        interiors = list
        showCities()
    showCaves()
        place()
        // Which of its buildings are caves: made right after the list.
        return fetch(`${TILES}/caves.json`)
      })
      .then((answer) => (answer.ok ? (answer.json() as Promise<{ worlds: Record<string, number[]> }>) : undefined))
      .then((list) => {
        buried = list?.worlds
        showCaves()
        return fetch(`${TILES}/under.json`)
      })
      .then((answer) => (answer.ok ? (answer.json() as Promise<{ worlds: Record<string, UnderRoom[]> }>) : undefined))
      .then((list) => {
        underRooms = list?.worlds
        inside3dSet()
      })
      .catch(() => {})
  })
</script>

<svelte:window onkeydown={key} onpointerdown={(e) => { if (pvpOpen && !(e.target as Element).closest?.('.pvp')) pvpOpen = false }} onhashchange={() => (counting = location.hash === '#fps')} />

<div class="map" class:under={threeD} class:mac={navigator.platform.startsWith('Mac')} bind:this={holder}></div>
<div class="terrain" class:on={threeD} bind:this={terrainHost}><div class="map pins3d" bind:this={pinsHost}></div></div>
{#if threeD && daylight && graphics.daynight && !inside}<DayRing {daylight} />{/if}
{#if counting && threeD}<p class="fps">{t('map.fps', { fps })}</p>{/if}
{#if askDungeons}<DungeonsAsk onclose={() => (askDungeons = false)} onsettings={() => onsettings?.('graphics')} />{/if}
<button class="compass" class:on={!!compass} class:turning bind:this={compassHost} tabindex={compass ? 0 : -1} aria-hidden={!compass} title={turning ? t('map.corner.northUpTip') : t('map.corner.turnTip')} aria-label={t('map.corner.turn')} aria-pressed={turning} onclick={() => setHeadingUp(!turning)}></button>
{#if labelled}
  {#key labelled.units}
    <PointLabel
      title={savedIndex >= 0 ? pointName : labelled.title}
      item={labelled.item}
      file={labelled.file}
      from={labelled.from}
      notes={labelledCall ? [...(labelled.notes ?? []), labelledCall] : labelled.notes}
      where={labelled.where}
      {way}
      spot={labelled.spot}
      ring={onPin}
      box={labelled.box}
      sending={sendState(live, inbox, !!labelled.pin)}
      acked={inbox}
      onsend={() => {
        if (!labelled?.pin) return Promise.resolve({ error: t('map.nothingToSend') })
        sentTo = keyOf(labelled.continent, labelled.units)
        return window.twinmap.sendPin({ ...labelled.pin, name: pointName })
      }}
      following={!!labelled.pin && markPart(labelled.pin) === followedPart}
      onunfollow={() => window.twinmap.sendUnfollow()}
      routed={stopIndex >= 0}
      onroute={() => {
        if (stopIndex >= 0) return onunroute?.(stopIndex)
        const stop = asStop()
        if (stop) onroute?.(stop)
      }}
      saved={savedForGood}
      temp={savedIndex >= 0 && !savedForGood}
      onsave={() => {
        const pin = asStop()
        if (pin) setPins(savePin(myPins, pin))
      }}
      onrename={(name) => setPins(renamePin(myPins, savedIndex, name))}
      onremove={() => setPins(removePin(myPins, savedIndex))}
      onclose={() => (labelled = null)}
      dungeons={labelled.dungeons}
      wowhead={labelled.wowhead}
      onwowhead={openWowhead}
      ondungeon={(id) => openDungeon(id, labelled?.wing)}
    />
  {/key}
{/if}
<div class="corner top">
  <div class="line">
    {#if browsing}
      <button class="btn" onclick={goBack}>{t('map.corner.back', { place: browsing.from })}</button>
    {/if}
    {#if inside}
      <span class="tag">{inside.name}</span>
      {#if routesHere.length}
        <button class="btn" aria-pressed={dungeonRoute} title={t(routesHere.some((r) => r.rough) ? 'map.corner.routeRoughTip' : 'map.corner.routeTip')} onclick={() => setDungeonRoute(!dungeonRoute)}>{t('map.corner.route')}</button>
      {/if}
    {/if}
    <!-- PvP before the continents: its list opens to the right of it, where the row leaves room inside the map. -->
    <span class="pvp">
      <button class="btn" aria-pressed={!!inside && BATTLEGROUNDS.includes(inside.id)} aria-expanded={pvpOpen} aria-controls="pvp" title={t('map.corner.pvpTip')} onclick={togglePvp}>{t('map.corner.pvp')}</button>
      {#if pvpOpen}
        <!-- Under the button, the game's names of the battlegrounds; the one on show lit. -->
        <div class="menu" id="pvp" use:inMap role="menu" aria-label={t('map.corner.battlegrounds')} in:fly={drop()} out:fade={gone}>
          <div class="group">{t('map.corner.battlegrounds')}</div>
          {#each pvpList as m (m.id)}
            <button class="item" role="menuitemradio" aria-checked={inside?.id === m.id} onclick={() => ((pvpOpen = false), openDungeon(m.id))}>{m.name}</button>
          {/each}
        </div>
      {/if}
    </span>
    {#each [1, 0, 2991] as const as which (which)}
      <button class="btn" aria-pressed={!inside && continent === which} onclick={() => choose(which)}>{NAMES[which]}</button>
    {/each}
    <button class="btn" aria-expanded={layersOpen} aria-controls="layers" title={t('map.layers.buttonTip')} onclick={() => (layersOpen = !layersOpen)}>{t('map.layers.button')}</button>
    <button class="view" role="switch" aria-checked={threeD} aria-label={t('map.corner.view3d')} title={t('map.corner.view3dTip')} onclick={switch3d}><i class="knob"></i><span class="two">2D</span><span class="three">3D</span></button>
  </div>
  {#if layersOpen}
    <div class="menus" in:fly={drop()} out:fade={gone}>
    <!-- The kinds of ore, of herbs, of fishing, of lockpicking or of trainers, beside the menu: ore, herbs and footlockers with the skill they ask, in the game's colour for the character's skill. -->
    {#if kindsOpen && kinds[kindsOpen].length}
      {@const open = kindsOpen}
      {@const skill = open === 'trainers' ? undefined : skillOf(open)}
      <div class="menu kindlist" id="kinds" role="group" aria-label={layerName(open)}>
        <div class="group">{layerName(open)}</div>
        <div class="scroll">
          {#if open === 'trainers'}
            <label class="item kind" title={t('map.layers.onlyMineTip')}>
              <input type="checkbox" class="check" disabled={!cls} checked={onlyMine} onchange={(e) => (onlyMine = e.currentTarget.checked)} />{t('map.layers.onlyMine')}
              <span class="num">{cls && Array.isArray(skills) ? t('map.layers.mine', { class: className(cls), count: kinds.trainers.filter((k) => k.part === 'professions' && trainsFor(k.key.slice('trainers:'.length), cls, skills)).length }) : t('map.layers.skillUnread')}</span>
            </label>
          {:else if open === 'fishing'}
            <!-- Fishing asks no skill of a pool or a fish: one box for all of them instead, to keep a single fish. -->
            {@const keys = kinds.fishing.map((k) => k.key)}
            <label class="item kind">
              <input type="checkbox" class="check" checked={keys.every((k) => !kindsOff.includes(k))} onchange={(e) => (kindsOff = e.currentTarget.checked ? kindsOff.filter((k) => !keys.includes(k)) : [...new Set([...kindsOff, ...keys])])} />{t('map.layers.allKinds')}
            </label>
          {:else}
            <label class="item kind" title={t('map.layers.hideGreyTip')}>
              <input type="checkbox" class="check" disabled={!skill} checked={hideGrey.includes(open)} onchange={(e) => (hideGrey = toggled(hideGrey, open, e.currentTarget.checked))} />{t('map.layers.hideGrey')}
              <span class="num">{skill === undefined ? t('map.layers.skillUnread') : skill ? t('map.layers.skill', { skill }) : t('map.layers.notLearned')}</span>
            </label>
          {/if}
          {#each kinds[open] as k, i (k.key)}
            <!-- A footlocker that asks more in some places: coloured by the hardest the character can open. -->
            {@const colour = skill ? gatherColour(k.needs?.filter((n) => n <= skill).at(-1) ?? k.need, skill) : ''}
            {#if k.part && k.part !== kinds[open][i - 1]?.part}<div class="group">{t(`map.layers.parts.${k.part}`)}</div>{/if}
            <label class="item kind" class:faded={(colour === 'grey' && hideGrey.includes(open)) || notMine(k.key)}>
              <input type="checkbox" class="check" checked={!kindsOff.includes(k.key)} onchange={(e) => (kindsOff = toggled(kindsOff, k.key, !e.currentTarget.checked))} />
              {#if k.icon || k.item}<img src="{TILES}/{k.icon ? `pictures/${k.icon}` : `items/${k.item}`}.png" alt="" onerror={(e) => e.currentTarget.remove()} />{/if}{k.name}{#if k.need}<span class="num {colour}">{k.need}{k.needs && k.needs.length > 1 ? `-${k.needs.at(-1)}` : ''}</span>{/if}
            </label>
          {/each}
        </div>
        {#if loopZone && onloop}
          <!-- At the foot of Ore and of Herbs: a loop through what the list has ticked, in the zone in the middle of the map. -->
          <div class="loop" role="group" aria-label={t('map.layers.loop.title', { zone: loopZone.name })}>
            <b>{t('map.layers.loop.title', { zone: loopZone.name })}</b>
            <div class="times">
              {#each LOOP_MINUTES as minutes (minutes)}
                <button class="btn" aria-pressed={loopMinutes === minutes} disabled={loopMaking} onclick={() => (localStorage.setItem('loopMinutes', String((loopMinutes = minutes))), (loopTold = null))}>{t('map.layers.loop.minutes', { count: minutes })}</button>
              {/each}
            </div>
            <button class="btn" disabled={loopMaking || loopPlaces.pins.length < 3} onclick={makeLoop}>{t(loopMaking ? 'map.layers.loop.making' : route.stops.length && !route.loop ? 'map.layers.loop.replace' : 'map.layers.loop.make')}</button>
            <span class="num" role="status">{loopTold?.of === loopPlaces ? loopTold.text : loopPlaces.pins.length ? t('map.layers.loop.places', { count: loopPlaces.pins.length }) : t('map.layers.loop.none')}</span>
          </div>
        {/if}
      </div>
    {/if}
    <div class="menu layers" id="layers" role="group" aria-label={t('map.layers.menu')}>
      <!-- Only the layers that draw something: a ticked box for one that is not built yet would not be true. -->
      {#each LAYER_GROUPS as group (group.id)}
        {#if group.layers.some((layer) => layer.built)}
          <!-- The name of a group turns all of it off, or on when any of it is off. -->
          {@const all = group.layers.filter((layer) => layer.built).map((layer) => layer.id)}
          {@const on = all.every(layerOn)}
          <button class="group" aria-pressed={on} title={on ? t('map.layers.hideAll', { group: groupName(group.id) }) : t('map.layers.showAll', { group: groupName(group.id) })} onclick={() => showAll(all, !on)}>{groupName(group.id)}</button>
          {#each group.layers as layer (layer.id)}
            {#if layer.built}
              {@const sub = kindsOf(layer.id)}
              <label class="item" class:open={kindsOpen === layer.id}>
                <input type="checkbox" class="check" checked={layerOn(layer.id)} onchange={(e) => setLayer(layer.id, e.currentTarget.checked)} />{layerName(layer.id)}
                {#if sub.length}
                  {@const on = sub.filter((k) => !kindsOff.includes(k.key) && !notMine(k.key)).length}
                  <span class="num">{on < sub.length ? `${on}/${sub.length}` : ''}</span>
                  <button
                    class="more"
                    aria-expanded={kindsOpen === layer.id}
                    aria-controls="kinds"
                    title={t('map.layers.kinds', { layer: layerName(layer.id) })}
                    onclick={(e) => {
                      e.preventDefault()
                      kindsOpen = kindsOpen === layer.id ? null : (layer.id as GatherLayer | 'trainers')
                    }}
                  ></button>
                {/if}
              </label>
            {/if}
          {/each}
        {/if}
      {/each}
      <!-- The marks of other addons (M35-F10): one group, as in Add panel; each set with its picture and its addon. -->
      {#if markSets.length}
        {@const all = markSets.map((m) => m.id)}
        {@const on = all.every((id) => !marksOff.includes(id))}
        <button class="group" aria-pressed={on} title={on ? t('map.layers.hideAll', { group: t('app.ext.fromAddons') }) : t('map.layers.showAll', { group: t('app.ext.fromAddons') })} onclick={() => setMarks(all, !on)}>{t('app.ext.fromAddons')}</button>
        {#each markSets as set (set.id)}
          <label class="item" title={set.about}>
            <input type="checkbox" class="check" checked={!marksOff.includes(set.id)} onchange={(e) => setMarks([set.id], e.currentTarget.checked)} /><img class="ico" src="{TILES}/pictures/{set.icon}.png" alt="" onerror={(e) => e.currentTarget.remove()} />{set.title}<span class="num addon">{set.addon}</span>
          </label>
        {/each}
      {/if}
    </div>
    </div>
  {/if}
  {#if inside && levels > 0 && !threeD}
    <div class="line" role="group" aria-label={t('map.corner.levelsShown')}>
      <span class="tag">{t('map.corner.levels')}</span>
      {#each Array.from({ length: levels + 1 }, (_, i) => i) as level (level)}
        <button class="btn" aria-pressed={upTo === level} title={openAir(inside.id, level, levels) ? t('map.corner.overCaves') : level === levels ? t('map.corner.everyRoom') : t('map.corner.roomsUpTo', { level: level + 1 })} onclick={() => showUpTo(level)}>{level + 1}</button>
      {/each}
    </div>
  {/if}
  {#if inside && parts.length > 1}
    <div class="line" role="group" aria-label={t('map.corner.parts')}>
      <span class="tag">{t('map.corner.parts')}</span>
      {#each parts as part, i (i)}
        <button class="btn" aria-pressed={partShown === i} title={part.name ? gameName(part.name) : t('map.corner.partTip', { part: i + 1 })} onclick={() => showPart(i)}>{i + 1}</button>
      {/each}
    </div>
  {/if}
  {#if inside && inside.bosses.length && !pinned}
    <ol class="menu bosses" in:fly={drop()} out:fade={gone}>
      {#each bossList as boss (boss)}
        <li class:dead={dead.has(nameOfBoss(boss))}>
          {#if lootOf(inside.id, boss)}<button onclick={() => openBoss(inside!.id, boss, gameName(inside!.name))}>{gameName(boss)}</button>{:else}{gameName(boss)}{/if}
        </li>
      {/each}
    </ol>
  {/if}
</div>
<div class="corner bottom">
  <button class="btn" aria-label={t('map.corner.zoomIn')} title={t('map.corner.zoomInTip')} aria-disabled={zoom >= 9} onclick={() => map?.zoomIn()}><Glyph name="plus" /></button>
  <button class="btn" aria-label={t('map.corner.zoomOut')} title={t('map.corner.zoomOutTip')} aria-disabled={zoom <= 1} onclick={() => map?.zoomOut()}><Glyph name="minus" /></button>
  <button class="btn" class:waits aria-pressed={following} title={t('map.corner.followTip')} onclick={follow}>{t('map.corner.follow')}{#if waits}{#key again.after}<i use:drain></i>{/key}{/if}</button>
</div>
{#if offMap}
  <p class="map-note" in:fly={drop(8)} out:fade={gone}>{t('map.offMap')}</p>
{:else if lost}
  <p class="map-note with-button" style:margin-bottom={noted ? '48px' : null} in:fly={drop(8)} out:fade={gone}>{t('map.lostView')} <button class="btn" onclick={() => ((lost = false), onsettings?.('graphics'))}>{t('map.lostSettings')}</button></p>
{:else if slow && threeD}
  {@const step = (q: Quality | 'custom'): string => t(`settings.graphics.${q}`)}
  <p class="map-note with-button" style:margin-bottom={noted ? '48px' : null} in:fly={drop(8)} out:fade={gone}>
    {t('map.slowView', { fps: num(slow.fps) })}
    <button class="btn" onclick={() => setGraphics(QUALITIES[slow!.to])}>{t('map.lowerTo', { quality: step(slow.to) })}</button>
    <button class="btn" onclick={() => (localStorage.setItem('slowKept', JSON.stringify([...keptSlow(), slow!.from])), (slow = null))}>{t('map.keepQuality', { quality: step(slow.from) })}</button>
  </p>
{/if}

<style>
  .map {
    position: absolute;
    inset: 0;
    background: var(--map-sea); /* the sea of the game's own pictures ends in black */
  }

  /* The 3D view lies over the 2D map, under the controls; hidden, it keeps its size. */
  .terrain {
    position: absolute;
    inset: 0;
    z-index: 1100;
    visibility: hidden;
  }
  .terrain.on {
    visibility: visible;
  }
  .terrain :global(canvas) {
    display: block;
  }
  /* Under the 3D view the 2D map is not drawn: it keeps its pins for the view to copy, but its
     thousands of elements made the page sort its layers out again at every frame of the view.
     Not content-visibility: after a change of continent it left the browser with the styles of the
     names and pins beside it never worked out again, so they stayed where they were. */
  .map.under {
    visibility: hidden;
  }
  /* The pins over the 3D view: the 2D map's look (.map), without its ground. */
  .pins3d {
    z-index: 1;
    background: none;
    pointer-events: none;
    overflow: hidden;
  }
  .fps {
    position: absolute;
    left: 12px;
    top: 124px;
    z-index: 1200;
    margin: 0;
    padding: 2px 8px;
    background: var(--shade-99);
    color: var(--white);
    font: 14px monospace;
    pointer-events: none;
  }
  /* The compass: bottom left, in 2D and 3D; a click turns the map with the character, or the north up again. */
  .compass {
    position: absolute;
    left: 12px;
    bottom: calc(12px + var(--lift, 0px));
    z-index: 1200;
    width: 110px;
    height: 110px;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
    opacity: 0;
    pointer-events: none;
    transition: opacity 200ms;
  }
  .compass.on {
    opacity: 1;
    pointer-events: auto;
  }
  /* Turning with the character: a ring of gold round the bezel, glowing softly. */
  .compass.turning::after {
    content: '';
    position: absolute;
    inset: 7px;
    border-radius: 50%;
    box-shadow:
      0 0 0 2px var(--gold),
      0 0 14px 3px var(--gold-glow);
    pointer-events: none;
  }
  .compass :global(canvas) {
    display: block;
  }
  /* The view switch: a dark box with 2D and 3D in it; a red block like the buttons lies on the one in use and slides to the other. */
  .view {
    position: relative;
    display: flex;
    height: 32px;
    padding: 0;
    border: 1px solid var(--btn-edge);
    border-radius: 4px;
    cursor: pointer;
    font: var(--t-label);
    color: var(--bronze-500);
    text-shadow: var(--engrave);
    background: linear-gradient(var(--ink), var(--stone-800));
    box-shadow:
      inset 0 0 0 1px var(--bronze-700),
      inset 0 2px 4px var(--ink),
      0 2px 4px var(--shade-dd);
  }
  .view:hover {
    box-shadow:
      inset 0 0 0 1px var(--bronze-500),
      inset 0 2px 4px var(--ink),
      0 2px 4px var(--shade-dd);
  }
  .view:focus-visible {
    outline: none;
    box-shadow:
      inset 0 0 0 1px var(--bronze-500),
      0 0 0 5px var(--ink);
  }
  .view span {
    position: relative;
    z-index: 1;
    width: 38px;
    line-height: 30px;
    text-align: center;
    transition: color var(--quick);
  }
  .view .knob {
    position: absolute;
    top: 0;
    left: 0;
    width: 38px;
    height: 30px;
    border-radius: 3px;
    transition: transform 180ms ease;
    background: linear-gradient(var(--red-top), var(--red-mid) 55%, var(--red-low));
    box-shadow:
      inset 0 1px 0 var(--btn-shine),
      inset 0 0 0 1px var(--bronze-400),
      inset 0 -6px 8px var(--shade-55),
      0 1px 3px var(--ink);
  }
  .view[aria-checked='true'] .knob {
    transform: translateX(38px);
  }
  .view[aria-checked='false'] .two,
  .view[aria-checked='true'] .three {
    color: var(--gold-pale);
  }

  /* The controls sit inside the frame, over its vignette. */
  .corner {
    position: absolute;
    right: 22px;
    z-index: 1200;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    /* The box is as wide as its widest row: only what is in it takes the mouse, the map shows through the rest. */
    pointer-events: none;
  }
  .corner > :global(*) {
    pointer-events: auto;
  }
  .corner.top {
    top: 22px;
    gap: 8px;
  }
  .corner.bottom {
    bottom: calc(22px + var(--lift, 0px)); /* above what lies over the foot of the map on a small screen */
    gap: 4px;
  }
  .corner .btn {
    min-width: 32px;
    height: 32px;
  }
  /* Follow on, the map moved away by hand: the edge of a button that is on, and a line that shortens until the map goes back. */
  .btn.waits {
    position: relative;
    color: var(--gold-pale);
    box-shadow:
      inset 0 0 0 1px var(--on-edge),
      0 2px 4px #000d,
      var(--halo);
  }
  .btn.waits i {
    position: absolute;
    inset: auto 4px 3px;
    height: 2px;
    border-radius: 1px;
    background: var(--on-edge);
    transform-origin: left;
  }
  @media (pointer: coarse) {
    .corner .btn {
      min-width: 44px;
      height: 44px;
    }
  }
  .line {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: 4px;
    /* The map's width less the two margins and the name of the zone in the other corner (App.svelte, --readout), with a
       hair of a gap: in a longer language the buttons go on two lines rather than over the name. */
    max-width: calc(100cqw - 48px - var(--readout, 0px));
  }
  /* The list of the PvP button opens under it, from its left edge (or its right one: inMap), over the map, over Layers
     and over the 2D/3D switch, whose labels stand at z-index 1. */
  .pvp {
    position: relative;
  }
  .pvp .menu {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: 2;
    min-width: 0;
    width: max-content;
  }
  .pvp .item[aria-checked='true'] {
    background-color: var(--glint-1f);
  }
  .tag {
    margin-right: 4px;
    color: var(--white);
    text-shadow:
      0 1px 3px var(--ink),
      0 0 2px var(--ink);
  }

  /* Layers stays open until it is closed. It ends above the zoom buttons; on a low map it scrolls. */
  .layers {
    max-height: calc(100cqh - 250px);
    overflow-y: auto;
  }
  /* The kinds of a layer open beside it, as tall, scrolling on their own. */
  .menus {
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }
  .kindlist {
    display: flex;
    flex-direction: column;
    min-width: 236px;
    max-height: calc(100cqh - 250px);
  }
  .kindlist .scroll {
    overflow-y: auto;
  }
  .loop {
    flex: none;
    display: grid;
    gap: 8px;
    width: 0;
    min-width: 100%;
    box-sizing: border-box;
    padding: 8px 12px 10px;
    border-top: 1px solid var(--bronze-700);
    color: var(--text);
  }
  .loop b {
    font-weight: 600;
  }
  .loop .times {
    display: flex;
    gap: 6px;
  }
  .loop .times .btn {
    flex: 1;
    padding-inline: 4px;
  }
  .loop .num {
    font: var(--t-small);
    color: var(--text-dim);
  }
  .kindlist .kind {
    height: 24px;
    font: 400 14.5px/20px var(--font);
  }
  .kind img {
    flex: none;
    width: 18px;
    height: 18px;
    box-shadow: 0 0 0 1px var(--map-edge);
  }
  .kind.faded {
    opacity: 0.42;
  }
  .kind .num {
    font: var(--t-small);
    font-variant-numeric: tabular-nums;
  }
  /* The game's colours of a node for the character's skill. */
  .kind .red {
    color: var(--map-red);
  }
  .kind .orange {
    color: var(--map-orange);
  }
  .kind .yellow {
    color: var(--map-yellow);
  }
  .kind .green {
    color: var(--map-green);
  }
  .kind .grey {
    color: var(--map-grey);
  }
  .layers .item.open {
    background-color: var(--glint-1f);
  }
  .layers .num {
    font: var(--t-small);
  }
  /* A set of marks of another addon: its picture, and the addon's name at the right, cut short when long. */
  .layers .ico {
    flex: none;
    width: 18px;
    height: 18px;
    border-radius: 2px;
    box-shadow: 0 0 0 1px var(--map-edge);
  }
  .layers .addon {
    margin-left: auto;
    max-width: 96px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--text-dim);
  }
  /* The arrow that opens the kinds, pointing to where they open. */
  .more {
    flex: none;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    margin-right: -6px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--gold);
    cursor: pointer;
  }
  .more::before {
    content: '';
    width: 7px;
    height: 7px;
    border: solid currentColor;
    border-width: 0 0 1.75px 1.75px;
    transform: translateX(1px) rotate(45deg);
  }
  .more[aria-expanded='true']::before {
    transform: translateX(-1px) rotate(-135deg);
  }

  /* On a narrow map the buttons keep the top and the zone goes under them (App.svelte). */
  @container (max-width: 640px) {
    .fps {
      top: 190px;
    }
  }
  /* The map draws its keyboard ring on the frame (App.svelte). */
  .map:focus-visible {
    outline: none;
  }

  /* The bosses of a raid: the game names them but not where they stand. */
  .bosses {
    min-width: 0;
    padding: 8px 12px 8px 32px;
    list-style: decimal;
    font: var(--t-small);
  }

  /* The ring is drawn inside the marker: the marker itself is moved by the map. */
  .map :global(.ring) {
    background: none;
    border: 0;
    pointer-events: none;
  }
  .map :global(.ring::after) {
    content: '';
    position: absolute;
    inset: 0;
    box-sizing: border-box;
    border: 2px solid var(--gold);
    border-radius: 50%;
    box-shadow: 0 0 0 1.5px var(--map-edge), inset 0 0 0 1.5px var(--map-edge), 0 0 10px 2px var(--on-glow);
    animation: ring 1.1s ease-in-out infinite alternate;
  }
  @keyframes -global-ring {
    to {
      transform: scale(1.18);
    }
  }

  /* A step of the guide of another addon (M14): a blue disc with its number, a bronze ring, the current one bigger and
     ringed in ivory; where the addon's arrow points, with no step, an ivory dot in it. */
  .map :global(.guide-step) {
    display: grid;
    place-content: center;
    box-sizing: border-box;
    border-radius: 50%;
    background: radial-gradient(circle at 40% 35%, var(--disc-top), var(--disc-low));
    box-shadow:
      0 0 0 1.6px var(--guide-ring),
      0 0 0 3px var(--map-edge);
    --guide-ring: var(--bronze-400);
  }
  .map :global(.guide-step.now) {
    --guide-ring: var(--gold-pale);
  }
  .map :global(.guide-step b) {
    font: 600 12px/1 var(--font);
    font-variant-numeric: tabular-nums;
    color: var(--text);
    paint-order: stroke;
    -webkit-text-stroke: 2.4px var(--map-edge);
  }
  .map :global(.guide-step.now b) {
    font-size: 14px;
  }
  .map :global(.guide-step i) {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--gold-pale);
    box-shadow: 0 0 0 1px var(--map-edge);
  }

  /* A stop of the route: a dark disc with a gold ring, its number in white beside it. */
  .map :global(.stop) {
    background: none;
    border: 0;
  }
  .map :global(.stop i) {
    position: absolute;
    inset: 0;
    box-sizing: border-box;
    border: 2.5px solid var(--gold);
    border-radius: 50%;
    background: var(--plate-ink);
    box-shadow: 0 0 0 1.5px var(--map-edge);
  }
  .map :global(.stop.last i) {
    box-shadow:
      0 0 0 1.5px var(--map-edge),
      inset 0 0 0 1.5px var(--plate-ink),
      inset 0 0 0 3px var(--gold);
  }
  .map :global(.stop.small i) {
    inset: 4px;
    border-width: 2px;
  }
  .map :global(.stop.done i) {
    border-color: var(--text-dim);
    background: var(--text-dim);
  }
  /* The number of a boss in the order of the dungeon's route, on its skull's shoulder: gold, as the Route's rings. */
  .map :global(.route-number) {
    box-sizing: border-box;
    border-radius: 50%;
    background: var(--gold);
    box-shadow: 0 0 0 1.5px var(--map-edge);
    font: 700 12px/17px var(--font);
    color: var(--map-edge);
    text-align: center;
  }
  .map :global(.route-number.done) {
    background: var(--text-dim);
  }
  .map :global(.stop b) {
    position: absolute;
    left: 20px;
    top: -2px;
    font: 600 14px/20px var(--font);
    color: var(--map-label);
    text-shadow:
      0 0 2px var(--map-edge),
      0 0 2px var(--map-edge),
      0 1px 2px var(--map-edge);
  }
  /* A point of a battleground: a cell of the game's sheet of icons, with a shadow to stand off the ground. */
  .map :global(.battle) {
    filter: drop-shadow(0 1px 2px #000c);
  }
  .map :global(.battle .sheet) {
    width: calc(var(--size) * 1px);
    height: calc(var(--size) * 1px);
    background-position: calc(var(--column) * var(--size) * -1px) calc(var(--row) * var(--size) * -1px);
    background-size: calc(var(--size) * 256px / 18) calc(var(--size) * 512px / 18);
  }
  .map :global(.me),
  .map :global(.door),
  .map :global(.place) {
    background: none;
    border: 0;
  }
  /* A dock of a ship or a zeppelin: a dark disc ringed in its colour, where it goes beside it from near enough. */
  .map :global(.dock) {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    box-sizing: border-box;
    border: 2px solid var(--map-ship);
    border-radius: 50%;
    background: var(--map-dock);
    box-shadow: 0 0 0 1px var(--map-edge);
  }
  .map :global(.dock svg) {
    width: 80%;
    height: 80%;
  }
  .map :global(.dock.zeppelin) {
    border-color: var(--map-zeppelin);
  }
  .map :global(.dock b),
  .map :global(.sign b) {
    display: none;
    position: absolute;
    left: calc(100% + 3px);
    white-space: nowrap;
    font: 600 12.5px/15px var(--font);
    color: var(--map-label);
    -webkit-text-stroke: 3px var(--map-edge);
    paint-order: stroke fill;
  }
  .map :global(.dock small) {
    display: block;
    font: 500 11.5px/14px var(--font);
    color: var(--map-label-small);
  }
  .map :global(.call) {
    font-variant-numeric: tabular-nums;
  }
  .map:global(.docks-named) :global(.dock b) {
    display: block;
  }
  /* Where a way leaves the continent: an arrow in its colour, where it goes on written beside it. */
  .map :global(.sign) {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    cursor: pointer;
  }
  .map :global(.sign b) {
    display: block;
    left: 18px;
  }
  /* The swirl of a door, or the drawn door in its place, in the middle of its square. */
  .map :global(.swirl) {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
  }
  /* On a pin that gathers objectives of more than one quest: how many, on a small dark disc at its lower right. */
  .map :global(.door .count) {
    position: absolute;
    right: -6px;
    bottom: -5px;
    min-width: 13px;
    height: 13px;
    padding: 0 2px;
    box-sizing: border-box;
    border: 1px solid var(--ink);
    border-radius: 7px;
    background: var(--float);
    color: var(--text);
    font: 600 9px/11px var(--font);
    text-align: center;
    pointer-events: none;
  }


  /* The names lie over the map as if hung above it: light letters, a close dark edge to read on
     any ground, and a wide soft shadow under them. Each kind has its size; the larger the thing
     named, the wider its letters are set. A name fades in and out. */
  .map :global(.place span) {
    position: absolute;
    translate: -50% -50%;
    white-space: nowrap;
    opacity: 0;
    transition: opacity 0.3s;
    color: var(--map-label);
    /* The close edge is a real one, drawn under the letters: a blur alone gives way on snow. */
    -webkit-text-stroke: 3px var(--map-edge);
    paint-order: stroke fill;
    text-shadow:
      0 1px 2px var(--map-edge),
      0 4px 12px var(--shade-cc);
  }
  .map :global(.place.on span) {
    opacity: 1;
  }
  .map :global(.region span) {
    font: 400 17px/22px var(--display);
    letter-spacing: 0.2em;
    text-transform: uppercase;
  }
  .map:global(.far) :global(.region span) {
    font: 400 12.5px/16px var(--display);
    letter-spacing: 0.14em;
  }
  .map :global(.town span) {
    font: 400 17px/21px var(--display);
    letter-spacing: 0.03em;
    color: var(--gold-pale);
  }
  .map :global(.poi span),
  .map :global(.area span) {
    font: 500 13.5px/17px var(--font);
    letter-spacing: 0.02em;
    color: var(--map-label-small);
  }

  .map :global(.relief) {
    mix-blend-mode: soft-light;
  }
  .map :global(.tint) {
    mix-blend-mode: color;
  }
  .map :global(.unexplored) {
    mix-blend-mode: multiply;
  }
  .map :global(.leaflet-container) {
    font: inherit;
  }
  /* On a Mac, where tiles meet between two pixels of the screen a light line shows (issue 479): at a half zoom, and at
     every zoom when the window is zoomed (110% on a Retina screen is 2.2 pixels a point). Leaflet's own rule against
     it (plus-lighter) leaves the line there; each tile half a pixel of its own larger, laid over the next one as it
     is, closes it. A tile stretched past its zoom then also covers the edge of the next one, whose last pixel is
     smoothed alone. The tiles are whole for this: the unexplored areas put white under their shade. Where a zone's tint
     or a room fades out on the edge of a tile, the half pixel is laid twice and shows a little stronger: far less than
     the line. Not on Windows, which shows no line. */
  .map.mac :global(.leaflet-tile) {
    mix-blend-mode: normal;
    width: 256.5px !important;
    height: 256.5px !important;
  }
  /* A dark light under a boss, and its name under the skull: light letters with a dark edge, like
     the names of the places. */
  .map :global(.boss) {
    border-radius: 50%;
    box-shadow: 0 0 10px 4px var(--map-boss-glow);
  }
  /* A trainer's name, and what it is under it: both under the middle of its picture. */
  .map :global(.trainer-name) {
    text-align: center;
  }
  .map :global(.boss-name) {
    padding: 0;
    border: 0;
    background: none;
    box-shadow: none;
    font: var(--t-small);
    font-weight: 600;
    color: var(--map-label);
    white-space: nowrap;
    -webkit-text-stroke: 3px var(--map-edge);
    paint-order: stroke fill;
  }
  .map :global(.boss-name.dead) {
    color: var(--map-dead);
    text-decoration: line-through;
  }
  .bosses button {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: inherit;
    text-decoration: inherit;
    text-align: left;
    cursor: pointer;
  }
  .bosses button:hover {
    color: var(--gold);
  }
  .bosses .dead {
    color: var(--text-dim);
    text-decoration: line-through;
  }
  .map :global(.boss-name::before) {
    display: none;
  }
  /* The name of a pin under the pointer: ours, like a menu. */
  .map :global(.tip) {
    padding: 2px 8px;
    border: 1px solid var(--float-edge);
    border-radius: 0;
    background: var(--float);
    box-shadow:
      0 0 0 1px var(--map-edge),
      0 6px 16px var(--shade-b3);
    font: var(--t-small);
    color: var(--text);
  }
  .map :global(.tip::before) {
    display: none;
  }
  /* Whose a mark is: the plug and the addon's name, as beside the title of its panels. */
  .map :global(.tip .from) {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--text-dim);
  }
  .map :global(.tip .how),
  .map :global(.tip .reward) {
    color: var(--text-dim);
  }
  .map :global(.tip .step.done) {
    color: var(--text-dim);
    text-decoration: line-through;
  }
  .map :global(.tip .drop) {
    color: var(--xp-top);
  }
</style>