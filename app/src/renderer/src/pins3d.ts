// What the 2D map lays on the ground, on the 3D view too (M16-F7). The 2D map stays under the view
// with all of it, and this follows it at every frame: the pins drawn as elements are copied as
// they are, and a click on a copy is a click on the pin; the character's arrow is a body in the
// scene (arrow3d.ts), told here where it is; the pins painted on the map's
// canvas, its lines and its rings are painted again on a canvas over the view. Each point is put on
// the ground under it. Past the fog nothing shows; behind a hill, a little.
import L from 'leaflet'
import { YARDS_PER_UNIT } from '../../shared/geo'
import type { Arrow3d } from './arrow3d'
import { COLOURS } from './look'
import { noted, sameNoted } from './noted'
import type { Pinned } from './npcs3d'
import type { Terrain } from './terrain3d'

type Spot = { x: number; y: number; shows: number; away: number }
type Sorted = { markers: L.Marker[]; marks: L.CircleMarker[]; lines: L.Polyline[] }
type Painted = L.CircleMarkerOptions & { lozenge?: boolean; picture?: HTMLImageElement; alpha?: number; size?: number; count?: number; ring?: string; who?: number }
/** The NPC a pin is of (FixedPin.who, QuestPin.who), kept on the pin for the 3D view to draw it there. */
export interface Of {
  who?: number
}
/** A line that is a flight: on the 3D view an arc through the air from end to end, not a line along the ground. */
export const ARC = { arc: true } as L.PolylineOptions
/** A flight route of the net, not of the journey: an arc too, and gone in the distance as the pins are, a little farther. */
export const ROUTE = { arc: true, thins: true } as L.PolylineOptions

/** Whether a picture came whole: its size is known before, while it is still coming, and drawn then it is blank, and kept so. */
const whole = (picture: HTMLImageElement): boolean => picture.complete && picture.naturalWidth > 0

// A picture made smaller once, to the pixels it is drawn at: a thousand of them made smaller at
// every frame, as the 3D view draws, took most of its time.
const smaller = new WeakMap<HTMLImageElement, Map<number, HTMLCanvasElement>>()
function atSize(picture: HTMLImageElement, pixels: number): HTMLCanvasElement {
  let sizes = smaller.get(picture)
  if (!sizes) smaller.set(picture, (sizes = new Map()))
  let made = sizes.get(pixels)
  if (!made) {
    made = Object.assign(document.createElement('canvas'), { width: pixels, height: pixels })
    const g = made.getContext('2d')!
    g.imageSmoothingQuality = 'high'
    g.drawImage(picture, 0, 0, pixels, pixels)
    sizes.set(pixels, made)
  }
  return made
}

// A mark of another addon (M35-F10): its picture on a disc in a ring of its colour, made once for its size, as atSize does.
const ringedAt = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>()
function ringed(picture: HTMLImageElement, pixels: number, ring: string): HTMLCanvasElement {
  let sizes = ringedAt.get(picture)
  if (!sizes) ringedAt.set(picture, (sizes = new Map()))
  let made = sizes.get(`${pixels} ${ring}`)
  if (!made) {
    made = Object.assign(document.createElement('canvas'), { width: pixels, height: pixels })
    const g = made.getContext('2d')!, r = pixels / 2, unit = pixels / 22
    const disc = (radius: number, fill: string): void => {
      g.beginPath()
      g.arc(r, r, radius, 0, Math.PI * 2)
      g.fillStyle = fill
      g.fill()
    }
    disc(r, COLOURS.edge)
    disc(r - unit, ring)
    disc(r - 3.5 * unit, COLOURS.edge)
    g.beginPath()
    g.arc(r, r, r - 4 * unit, 0, Math.PI * 2)
    g.clip()
    g.imageSmoothingQuality = 'high'
    if (whole(picture)) g.drawImage(picture, 1.5 * unit, 1.5 * unit, pixels - 3 * unit, pixels - 3 * unit)
    // Made again once the picture comes: until then the dark disc alone.
    if (whole(picture)) sizes.set(`${pixels} ${ring}`, made)
  }
  return made
}

/**
 * A pin of a service, of ore, herbs or fishing: the game's own picture, or our shape where the game gave none (marks.ts).
 * For the 2D map and the 3D view alike. size: of the picture, where not the usual; count: a number at its foot (the fish
 * caught at a place), from 2.
 */
export function paintFixed(ctx: CanvasRenderingContext2D, x: number, y: number, o: { lozenge: boolean; fillColor?: string; picture: HTMLImageElement; alpha?: number; size?: number; count?: number; ring?: string }, scale = ctx.getTransform().a): void {
  if (o.ring) {
    const size = o.size ?? 22
    ctx.drawImage(ringed(o.picture, Math.round(size * scale), o.ring), x - size / 2, y - size / 2, size, size)
    if ((o.count ?? 0) > 1) countAt(ctx, x + size / 2 + 6, y + size / 2 + 2, o.count!)
    return
  }
  const usual = o.lozenge ? 20 : 24, size = o.size ?? usual
  if (whole(o.picture)) {
    const before = ctx.globalAlpha
    ctx.globalAlpha = before * (o.alpha ?? 1) // a flight master the character has not learned is faded
    ctx.drawImage(atSize(o.picture, Math.round(size * scale)), x - size / 2, y - size / 2, size, size)
    ctx.globalAlpha = before
    if ((o.count ?? 0) > 1) countAt(ctx, x + size / 2, y + size / 2, o.count!)
    return
  }
  const r = ((o.lozenge ? 5.1 : 6.25) * size) / usual
  ctx.beginPath()
  if (o.lozenge) {
    ctx.moveTo(x, y - r)
    ctx.lineTo(x + r, y)
    ctx.lineTo(x, y + r)
    ctx.lineTo(x - r, y)
    ctx.closePath()
  } else ctx.rect(x - r, y - r, 2 * r, 2 * r)
  ctx.fillStyle = o.fillColor ?? '#fff'
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.lineJoin = 'round'
  ctx.strokeStyle = COLOURS.edge
  ctx.stroke()
}

/** A small number on a dark tag, its lower right corner at x, y. */
function countAt(ctx: CanvasRenderingContext2D, x: number, y: number, count: number): void {
  ctx.save()
  ctx.font = '600 10px system-ui, sans-serif'
  const text = String(count), w = ctx.measureText(text).width + 6
  ctx.fillStyle = 'rgba(0, 0, 0, 0.8)'
  ctx.beginPath()
  ctx.roundRect(x - w + 2, y - 11, w, 13, 4)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x - w / 2 + 2, y - 4.5)
  ctx.restore()
}

/** Points of a line on the ground a screen apart, at most: it rises and falls with the land between its corners. */
const POINTS_A_VIEW = 300
/** Away from the camera, yards between two points of a line: its distance over this. */
const FARTHER = 100
/**
 * An arc: a parabola as high over the straight line between its ends as this much of its length,
 * and at most so many yards; points along it at least. Chosen by the user on 18 November 2026
 * among seven (design/terrain3d/arcs-trial.js).
 */
const ARC_RISE = 0.25,
  ARC_MOST = 1000,
  ARC_POINTS = 24
/**
 * The pins of a place fade out from this many times as far from the camera as the point looked at,
 * and are gone at twice that: from far away the 2D map does not show them either. Not the arrow,
 * the route, rings and lines. The flight routes of the net do, from farther: CROWD_ROUTES.
 */
const CROWD = 1.5,
  CROWD_ROUTES = 2
/**
 * In a dungeon with the character in it, how much a pin of another floor shows: one whose floor is cut away over the
 * character, or lies as far under it (terrain3d.ts, offFloor). As the prototype had it (design/dungeons3d).
 */
const OFF_FLOOR = 0.45
/** Pixels between the head of an NPC and the middle of its pin. */
const OVER_HEAD = 14
const thinned = (s: Spot, crowd = CROWD): number => s.shows * Math.max(0, Math.min(1, 2 - s.away / crowd))
/** Milliseconds after which all is painted again with nothing seen changing: what changes unseen (a hill looked at again, a picture come, a name measured). */
const AGAIN_MS = 250

export class Pins3d {
  private canvas = document.createElement('canvas')
  private copies = new Map<L.Marker, { from: HTMLElement; copy: HTMLElement; at: L.LatLng }>()
  // The layers of the map by kind, as they were added: made again when one comes or goes, not walked at every draw.
  private sorted: Sorted | null = null
  private stale = true
  private drawnAt = 0
  private said: unknown[] | null = null // what is on the canvas, as noted; null where that is not known
  private painted: { layer: L.CircleMarker; x: number; y: number; r: number }[] = []
  private lines = new Map<string, Spot[]>() // the points of the lines of this frame
  private down: { x: number; y: number } | null = null
  private people: (Pinned & { layer: L.CircleMarker | L.Marker })[] = [] // the pins that are an NPC's
  // The name of a pin under the pointer, as the 2D map's own: one for the whole view, on the pins that have one there.
  private tip = Object.assign(document.createElement('div'), { className: 'leaflet-tooltip leaflet-tooltip-top tip' })
  private tipped: { marker: L.Marker; dx: number; dy: number } | null = null
  private gone = new AbortController()
  private relisted = (): void => {
    this.sorted = null
    this.stale = true
  }

  /** host: the layer over the view the copies go in; events: what the clicks on the view reach. heading: where the arrow points, in degrees clockwise from north. floor: the height the character stands at, where the walking grid tells it. */
  constructor(
    private map: L.Map,
    private terrain: Terrain,
    private host: HTMLElement,
    events: HTMLElement,
    private arrow: L.Marker,
    private heading: () => number,
    private body: Arrow3d,
    private floor: () => number | null,
  ) {
    this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
    this.tip.style.cssText = 'left:0;top:0;z-index:200000;visibility:hidden'
    host.append(this.canvas, this.tip)
    map.on('layeradd layerremove', this.relisted)
    this.canvas.addEventListener('contextrestored', () => (this.said = null)) // the card was lost: the canvas is blank
    // The arrow is a body in the scene, under this layer: a hole is kept in the layer where it is, and one where the
    // character standing on it is (player3d.ts), so that no pin and no line lies over them, as none does on the 2D map.
    // ponytail: the holes are round and cut whatever is there, a tooltip too. A second scene drawn over this layer if a cut pin ever looks wrong.
    body.onscreen = (at) => {
      const mask = at.map(({ x, y, rx, ry }) => `radial-gradient(${(rx * 1.15 + 1.5).toFixed(1)}px ${(ry * 1.15 + 1.5).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px, transparent calc(100% - 1.5px), #000 100%)`).join()
      host.style.maskImage = host.style.webkitMaskImage = mask
      host.style.maskComposite = 'intersect'
    }
    // A click, not the end of a drag, on a painted pin is a click on it; on the bare ground, a click
    // on the 2D map at that point, which puts the label there.
    events.addEventListener('pointerdown', (e) => (this.down = { x: e.clientX, y: e.clientY }), { signal: this.gone.signal })
    events.addEventListener('click', (e) => {
      if (!this.down || Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 4) return
      const box = host.getBoundingClientRect(),
        x = e.clientX - box.left,
        y = e.clientY - box.top,
        pin = this.hit(x, y)
      if (pin) return void pin.fire('click')
      const at = this.terrain.pick(x, y)
      if (at) this.map.fire('click', { latlng: L.latLng(-at.z / YARDS_PER_UNIT, at.x / YARDS_PER_UNIT), containerPoint: L.point(x, y) })
    }, { signal: this.gone.signal })
  }

  /** Where a point of the map is on the view, a pin over the head of its NPC included. */
  spot(p: L.LatLng): L.Point {
    const s = this.overHead(p.lng * YARDS_PER_UNIT, -p.lat * YARDS_PER_UNIT, this.onGround(p))
    return L.point(s.x, s.y)
  }

  // A pin at the place of an NPC drawn there goes from its feet to over its head as it comes in; how much of the pin shows is as on the ground.
  private overHead(x: number, z: number, s: Spot): Spot {
    const npc = this.terrain.npcs.at(x, z)
    if (!npc) return s
    const ground = this.terrain.heightAt(x, z), up = this.terrain.spot(x, z, 0, false, ground + (npc.head - ground) * npc.shown)
    return { ...s, x: up.x, y: up.y - OVER_HEAD * npc.shown }
  }

  /** The painted pin under a point of the view, the one on top, else the pin of the NPC drawn there; null where there is none. */
  hit(x: number, y: number): L.CircleMarker | L.Marker | null {
    for (let i = this.painted.length - 1; i >= 0; i--) {
      const p = this.painted[i]!
      if (Math.hypot(p.x - x, p.y - y) <= p.r) return p.layer
    }
    // a body: as wide as a third of its height, the nearest first
    let nearest: { layer: L.CircleMarker | L.Marker; away: number } | null = null
    for (const p of this.people) {
      const npc = this.terrain.npcs.at(p.x, p.z)
      if (!npc || npc.shown < 0.5) continue
      const feet = this.terrain.spot(p.x, p.z, 0, false, npc.feet), head = this.terrain.spot(p.x, p.z, 0, false, npc.head), tall = feet.y - head.y
      if (y < head.y || y > feet.y || Math.abs(x - (feet.x + head.x) / 2) > tall / 6 || feet.away >= (nearest?.away ?? Infinity)) continue
      nearest = { layer: p.layer, away: feet.away }
    }
    return nearest?.layer ?? null
  }

  /**
   * Before every frame of the view: the arrow is told where it is. Not after it, for the next one: the camera that follows
   * it goes with the map at once, and from one frame to the next the arrow and the character would shake under it.
   */
  place(): void {
    if (!this.map.hasLayer(this.arrow)) return this.body.hide()
    const ll = this.arrow.getLatLng()
    this.body.set(ll.lng * YARDS_PER_UNIT, -ll.lat * YARDS_PER_UNIT, this.heading(), this.arrow.options.opacity ?? 1, this.floor())
  }

  /**
   * After every frame of the view. All is painted again only when the view was drawn again (moved: not when only those who
   * move as they stand did), a pin came, went or moved, or now and then: a still view does not work. True when it was looked at.
   * Now and then the canvas is touched only where what would be on it changed: touched with the same, the card shows the
   * whole page again, four times a second (noted.ts).
   */
  frame(moved: boolean): boolean {
    if (!moved && !this.stale && performance.now() - this.drawnAt < AGAIN_MS && !this.sorted?.markers.some((m) => this.copies.get(m)?.at !== m.getLatLng() || this.copies.get(m)?.from !== m.getElement())) return false
    const ctx = this.canvas.getContext('2d')!
    if (!moved && !this.stale) {
      const said: unknown[] = []
      this.draw(noted(ctx, said))
      if (sameNoted(said, this.said)) return true
      this.said = said
    } else this.said = null
    this.draw(ctx)
    return true
  }

  private draw(ctx: CanvasRenderingContext2D): void {
    this.stale = false
    this.drawnAt = performance.now()
    const { width: w, height: h } = this.terrain.size,
      ratio = devicePixelRatio
    if (this.canvas.width !== Math.round(w * ratio) || this.canvas.height !== Math.round(h * ratio)) {
      this.canvas.width = Math.round(w * ratio)
      this.canvas.height = Math.round(h * ratio)
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.clearRect(0, 0, w, h)
    this.painted = []
    if (!this.sorted) {
      // The arrow is not among them: it is the body in the scene (frame). The names of places are not pins.
      const sorted: Sorted = (this.sorted = { markers: [], marks: [], lines: [] })
      this.map.eachLayer((layer) => {
        if (layer === this.arrow) return
        if (layer instanceof L.Marker) {
          const el = layer.getElement()
          if (el && !el.classList.contains('place')) sorted.markers.push(layer)
        } else if (layer instanceof L.CircleMarker) sorted.marks.push(layer)
        else if (layer instanceof L.Polyline) sorted.lines.push(layer)
      })
      // Those of an NPC: the view draws who has a pin here, whatever put it or took it away (Filters, the zoom, a quest done).
      this.people = [...sorted.marks, ...sorted.markers].flatMap((layer) => {
        const who = (layer.options as Of).who, ll = layer.getLatLng()
        return who ? [{ layer, who, x: ll.lng * YARDS_PER_UNIT, z: -ll.lat * YARDS_PER_UNIT }] : []
      })
      this.terrain.npcs.set(this.people)
    }
    const seen = new Set<L.Marker>()
    for (const marker of this.sorted.markers) this.copy(marker, seen)
    const step = this.terrain.looking().seen / POINTS_A_VIEW
    this.lines.clear()
    for (const line of this.sorted.lines) this.paintLine(ctx, line, step)
    // A pin past the fog, or far enough to be faded out, is not looked for on the ground: spot() would say it does not show.
    const c = this.terrain.camera.position,
      reach = this.terrain.reach,
      crowded = Math.min(reach, 2 * CROWD * this.terrain.looked)
    for (const mark of this.sorted.marks) {
      const ll = mark.getLatLng()
      if (Math.hypot(ll.lng * YARDS_PER_UNIT - c.x, -ll.lat * YARDS_PER_UNIT - c.z) < ((mark.options as Painted).picture ? crowded : reach)) this.paintMark(ctx, mark, w, h, ratio)
    }
    ctx.globalAlpha = 1
    for (const [marker, c] of this.copies) {
      if (seen.has(marker)) continue
      c.copy.remove()
      this.copies.delete(marker)
    }
    if (this.tipped && !seen.has(this.tipped.marker)) this.untip()
  }

  // The name over a copy while the pointer is on it: what the 2D map would show over the pin.
  private tipOf(marker: L.Marker): void {
    const from = marker.getTooltip(),
      says = from?.getContent()
    if (!from || !says || typeof says === 'function') return
    if (typeof says === 'string') this.tip.innerHTML = says
    else this.tip.replaceChildren(says.cloneNode(true))
    const off = L.point(from.options.offset ?? [0, 0])
    this.tipped = { marker, dx: off.x, dy: off.y }
    this.stale = true
  }
  private untip(): void {
    this.tipped = null
    this.stale = true
    this.tip.style.visibility = 'hidden'
  }

  /** Nothing over the view: it is off. */
  clear(): void {
    this.stale = true
    this.said = null
    for (const c of this.copies.values()) c.copy.remove()
    this.copies.clear()
    this.untip()
    this.body.hide()
    this.painted = []
    this.canvas.getContext('2d')!.clearRect(0, 0, this.canvas.width, this.canvas.height)
  }

  /** Let go with its view: nothing of it left on the page, on the map or listening. */
  dispose(): void {
    this.clear()
    this.gone.abort()
    this.map.off('layeradd layerremove', this.relisted)
    this.canvas.remove()
    this.tip.remove()
  }

  // A pin drawn as an element: a copy of it, on the ground under it. The names of places are not pins. A boss or the
  // entrance of a dungeon on show lies on its own floor of the building, faint when that is not the character's.
  private copy(marker: L.Marker, seen: Set<L.Marker>): void {
    const from = marker.getElement()
    if (!from || from.classList.contains('place')) return
    let c = this.copies.get(marker)
    if (c?.from !== from) {
      c?.copy.remove()
      const copy = from.cloneNode(true) as HTMLElement
      copy.addEventListener('click', (e) => {
        e.stopPropagation()
        marker.fire('click')
      })
      copy.addEventListener('mouseenter', () => this.tipOf(marker))
      copy.addEventListener('mouseleave', () => this.tipped?.marker === marker && this.untip())
      this.host.append(copy)
      this.copies.set(marker, (c = { from, copy, at: marker.getLatLng() }))
    }
    seen.add(marker)
    const ll = (c.at = marker.getLatLng()),
      x = ll.lng * YARDS_PER_UNIT,
      z = -ll.lat * YARDS_PER_UNIT,
      door = from.classList.contains('door'),
      high = door ? this.terrain.pinAt(x, z, ll.alt) : undefined,
      s = this.overHead(x, z, this.terrain.spot(x, z, 0, false, high)),
      shows = (door ? thinned(s) : s.shows) * (high !== undefined && this.terrain.offFloor(high) ? OFF_FLOOR : 1),
      style = c.copy.style
    style.visibility = shows > 0 ? '' : 'hidden'
    if (this.tipped?.marker === marker) {
      this.tip.style.visibility = shows > 0 ? '' : 'hidden'
      this.tip.style.transform = `translate3d(${s.x + this.tipped.dx}px,${s.y + this.tipped.dy}px,0) translate(-50%,-100%)`
    }
    if (!shows) return
    style.transform = `translate3d(${s.x}px,${s.y}px,0)`
    style.zIndex = String(Math.round(s.y) + (marker.options.zIndexOffset ?? 0))
    style.opacity = String(Number(from.style.opacity || 1) * shows)
  }

  // A line on the ground, as the map draws it: a point every step yards, faded where it is.
  private paintLine(ctx: CanvasRenderingContext2D, line: L.Polyline, step: number): void {
    const o = line.options,
      all = line.getLatLngs() as L.LatLng[] | L.LatLng[][]
    ctx.lineWidth = o.weight ?? 3
    ctx.strokeStyle = o.color ?? '#3388ff'
    ctx.lineCap = (o.lineCap ?? 'round') as CanvasLineCap
    ctx.lineJoin = (o.lineJoin ?? 'round') as CanvasLineJoin
    ctx.setLineDash(typeof o.dashArray === 'string' ? o.dashArray.split(/[ ,]+/).map(Number) : (o.dashArray ?? []))
    for (const run of (L.LineUtil.isFlat(all as L.LatLng[]) ? [all] : all) as L.LatLng[][]) {
      if (run.length < 2) continue
      // A line is drawn twice, a black edge under its colour: its points are found once.
      const key = `${run.length} ${run[0]!.lat} ${run[0]!.lng} ${run.at(-1)!.lat} ${run.at(-1)!.lng}`,
        points = this.lines.get(key) ?? this.along(run, step, (o as { arc?: boolean }).arc === true)
      this.lines.set(key, points)
      // Stretches as faded as each other in one stroke, the dashes going on from one to the next.
      const thins = (o as { thins?: boolean }).thins === true,
        shown = (s: Spot): number => (thins ? thinned(s, CROWD_ROUTES) : s.shows)
      const faded = (i: number): number => Math.round(Math.min(shown(points[i - 1]!), shown(points[i]!)) * 20) / 20 || 0
      let along = 0
      for (let i = 1; i < points.length; ) {
        const shows = faded(i)
        ctx.beginPath()
        ctx.moveTo(points[i - 1]!.x, points[i - 1]!.y)
        ctx.lineDashOffset = -along
        for (; i < points.length && faded(i) === shows; i++) {
          ctx.lineTo(points[i]!.x, points[i]!.y)
          along += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y)
        }
        if (!shows) continue
        ctx.globalAlpha = (o.opacity ?? 1) * shows
        ctx.stroke()
      }
    }
  }

  // The points of a line on the ground: step yards apart near the camera, farther apart away from
  // it (about as far apart on screen), and as few as can be past the fog.
  private along(run: L.LatLng[], step: number, arc = false): Spot[] {
    const c = this.terrain.camera.position,
      reach = this.terrain.reach,
      points = [this.onGround(run[0]!)]
    for (let i = 1; i < run.length; i++) {
      const ax = run[i - 1]!.lng * YARDS_PER_UNIT,
        az = -run[i - 1]!.lat * YARDS_PER_UNIT,
        dx = run[i]!.lng * YARDS_PER_UNIT - ax,
        dz = -run[i]!.lat * YARDS_PER_UNIT - az,
        length = Math.hypot(dx, dz)
      // An arc: from one end to the other as they stand, over the straight line between them by its
      // rise. Only its ends and its length make it: what it crosses (a mountain, a city) does not.
      const high = run[i - 1]!.alt,
        higher = run[i]!.alt ?? high,
        from = arc ? this.terrain.heightAt(ax, az, high !== undefined && this.terrain.overRoom(ax, az, high)) : 0,
        to = arc ? this.terrain.heightAt(ax + dx, az + dz, higher !== undefined && this.terrain.overRoom(ax + dx, az + dz, higher)) : 0,
        top = Math.min(ARC_MOST, ARC_RISE * length)
      for (let d = 0; ; ) {
        const far = Math.hypot(ax + (dx * d) / length - c.x, az + (dz * d) / length - c.z)
        d += Math.min(arc ? length / ARC_POINTS : Infinity, Math.max(step, far / FARTHER, far - reach))
        if (!(d < length)) break // a number gone wrong too: never a loop without end
        const x = ax + (dx * d) / length,
          z = az + (dz * d) / length,
          t = d / length,
          bow = 4 * t * (1 - t)
        points.push(arc ? this.terrain.spot(x, z, 0, false, from + (to - from) * t + top * bow) : this.terrain.spot(x, z, 0, high !== undefined && this.terrain.overRoom(x, z, high + (higher! - high) * t)))
      }
      points.push(this.onGround(run[i]!))
    }
    return points
  }

  // A ring, a disc, or a pin of the services, ore and herbs.
  private paintMark(ctx: CanvasRenderingContext2D, mark: L.CircleMarker, w: number, h: number, ratio: number): void {
    const o = mark.options as Painted,
      ll = mark.getLatLng(),
      s = o.picture ? this.overHead(ll.lng * YARDS_PER_UNIT, -ll.lat * YARDS_PER_UNIT, this.onGround(ll)) : this.onGround(ll),
      shows = o.picture ? thinned(s) : s.shows
    if (!shows || s.x < -30 || s.y < -30 || s.x > w + 30 || s.y > h + 30) return
    ctx.globalAlpha = shows
    if (o.picture) {
      paintFixed(ctx, s.x, s.y, { lozenge: o.lozenge === true, fillColor: o.fillColor, picture: o.picture, alpha: o.alpha, size: o.size, count: o.count, ring: o.ring }, ratio)
      this.painted.push({ layer: mark, x: s.x, y: s.y, r: mark.getRadius() + 3 })
      return
    }
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.arc(s.x, s.y, mark.getRadius(), 0, Math.PI * 2)
    if (o.fill !== false) {
      ctx.globalAlpha = s.shows * (o.fillOpacity ?? 0.2)
      ctx.fillStyle = o.fillColor ?? o.color ?? '#3388ff'
      ctx.fill()
    }
    if (o.stroke !== false) {
      ctx.globalAlpha = s.shows * (o.opacity ?? 1)
      ctx.lineWidth = o.weight ?? 3
      ctx.strokeStyle = o.color ?? '#3388ff'
      ctx.stroke()
    }
    if (o.interactive !== false) this.painted.push({ layer: mark, x: s.x, y: s.y, r: mark.getRadius() + 3 })
  }

  // A point of the 2D map that tells how high it is (a way on foot, Map.svelte) stays on the ground over an open
  // room when that is where it is: without a height, what is over a room goes down to its floor.
  private onGround(p: L.LatLng): Spot {
    const x = p.lng * YARDS_PER_UNIT,
      z = -p.lat * YARDS_PER_UNIT
    return this.terrain.spot(x, z, 0, p.alt !== undefined && this.terrain.overRoom(x, z, p.alt))
  }
}
