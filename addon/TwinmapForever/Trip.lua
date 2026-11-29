-- The journey Twinmap plans when Shortest Path Forever is not in the game (M24-F7): the app sends it as the part
-- "trip" (app/src/main/trip.ts), and here it is a dashed line on the world map and on the minimap, cut where the
-- character is, and the turn the arrow points to (Arrow.lua). Where the character is on it is found here, never going
-- back: a flight, a ship or the hearthstone move the line on without waiting for the app, which sends a trip only when
-- the journey changes. With Shortest Path in the game nothing of it is drawn: Shortest Path guides.
-- The world map is only read (its map, its canvas, its scale, the canvas's size), and the line is a frame of ours made
-- with no parent and then set under the canvas, with no script, no mouse and no field the map's code reads: Forever's
-- gamepad interface reads the map from protected code, and a value of ours in it gets that code blocked. As Polestar
-- draws on the map (Nav/MapCanvas.lua of Polestar 0.4.3.1, Copyright (c) 2026 The Polestar authors, GPL-3.0). A point
-- past the edge of the map is placed from the map's corners as Shortest Path places it, adapted from UI/Route.lua of
-- Shortest Path Forever 1.48.1, Copyright (c) cjber, GPL-3.0-or-later. See THIRD-PARTY-LICENSES.
local _, ns = ...

local LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_" -- same as trip.ts
local MAX_POINTS = 3000 -- points of a trip at most: a font carries some 280
local ON_LINE = 40   -- yards from the line within which the character is on it (OFF_THE_WAY of the app)
local TURN = 25      -- yards: the arrow points to the first point of the walk farther than this
local SAME_GOAL = 15 -- yards between the trip's goal and the point followed, for the trip to be the way there
local CUT = 0.5      -- seconds between two looks at where the character is on the trip
local LOOK = 0.1     -- seconds between two looks at the map and the minimap
local DASH, PERIOD = 6, 12 -- points of the interface: a dash, and a dash with its gap
local CORE, EDGE = 3, 5    -- how thick the line is, and its dark edge under it
local MAP_DASHES, MINI_DASHES = 2048, 300 -- two lines each: 4,096 on the map, 600 on the minimap
local MINI_GAP = 8 -- points left empty around the character's arrow on the minimap
local ACROSS = { 466.67, 400, 333.33, 266.67, 200, 133.33 } -- same as Arrow.lua
-- The colours of the app's legs (look.ts): a walk in gold, a flight, a ship, a zeppelin. Other legs are not drawn: the
-- tram runs under the ground, a lift goes up, a portal and the hearthstone jump.
local COLOURS = { walk = { 1, 0.82, 0 }, flight = { 0.2, 1, 0.349 }, boat = { 0, 0.749, 1 }, zeppelin = { 1, 0.349, 0.102 } }
local RIDE, LATER = 0.85, 0.75 -- how opaque a flight or a ship is, and a walk after the one under way

local trip    -- { goal = { continent, north, west }, legs = { { m, c, pts = { { north, west } }, along = { yards } } } }
local at      -- where the character is on it: { leg, i, k }, k of the way from point i to the next
local ahead   -- off the line: the nearest place of the line ahead, { leg, i, k }
local version = 0 -- a new trip or a new place on it: the drawings are made again
local frozen = false
local mapFrame, miniFrame, mapDashes, miniDashes, mapKey, miniKey = nil, nil, {}, {}, nil, nil
local mapDrawn = false -- some dash of the trip is on the world map

local function Num(v) if type(v) == "number" and not (issecretvalue and issecretvalue(v)) then return v end end

local VALUE = {}
for i = 1, #LETTERS do VALUE[LETTERS:byte(i)] = i - 1 end

-- The points of a leg: numbers in letters of 5 bits, the sixth saying another follows, zigzagged, as steps.
local function Points(s, room)
  local out, x, y, z, k, first = {}, 0, 0, 0, 1, nil
  for i = 1, #s do
    local v = VALUE[s:byte(i)]
    if not v or k > 2 ^ 30 then return end
    z = z + v % 32 * k
    if v >= 32 then
      k = k * 32
    else
      local n = z % 2 == 1 and -(z + 1) / 2 or z / 2
      z, k = 0, 1
      if first then
        x, y, first = x + first, y + n, nil
        out[#out + 1] = { x, y }
        if #out > room then return end
      else
        first = n
      end
    end
  end
  if first or #out == 0 then return end
  return out
end

local function Yards(a, b) return math.sqrt((a[1] - b[1]) ^ 2 + (a[2] - b[2]) ^ 2) end

local function Decode(v)
  if type(v) ~= "table" or type(v.goal) ~= "table" or type(v.legs) ~= "table" then return end
  local g = v.goal
  if not (Num(g[1]) and Num(g[2]) and Num(g[3])) then return end
  local legs, room = {}, MAX_POINTS
  for _, leg in ipairs(v.legs) do
    if type(leg) ~= "table" or type(leg.m) ~= "string" or not Num(leg.c) or type(leg.p) ~= "string" then return end
    local pts = Points(leg.p, room)
    if not pts then return end
    room = room - #pts
    local along = { 0 }
    for i = 2, #pts do along[i] = along[i - 1] + Yards(pts[i - 1], pts[i]) end
    legs[#legs + 1] = { m = leg.m, c = leg.c, pts = pts, along = along }
  end
  if #legs == 0 then return end
  return { goal = { g[1], g[2], g[3] }, legs = legs }
end

ns.receivers.trip = function(value)
  trip, at, ahead = Decode(value), { leg = 1, i = 1, k = 0 }, nil
  version = version + 1
end

local function Here()
  if not UnitPosition then return end
  local north, west, _, continent = UnitPosition("player")
  if Num(north) and Num(west) then return continent, north, west end
end

local function ShortestPath() return type(ShortestPathForever) == "table" and type(ShortestPathForever.API) == "table" end

-- The trip is the way to the point the arrow follows, and Shortest Path does not guide.
local function Active()
  if not trip or ShortestPath() then return false end
  local target = ns.Target and ns.Target()
  if not target then return false end
  local c, north, west = ns.WorldOf(target)
  return c == trip.goal[1] and north ~= nil and math.abs(north - trip.goal[2]) <= SAME_GOAL and math.abs(west - trip.goal[3]) <= SAME_GOAL
end

-- How far a place is from the way between two points, and how far along that way the nearest place is, 0 to 1.
local function Off(a, b, x, y)
  local dx, dy = b[1] - a[1], b[2] - a[2]
  local len = dx * dx + dy * dy
  local k = len > 0 and math.max(0, math.min(1, ((x - a[1]) * dx + (y - a[2]) * dy) / len)) or 0
  return math.sqrt((a[1] + k * dx - x) ^ 2 + (a[2] + k * dy - y) ^ 2), k
end

-- Where the character is on the trip, from where it was on: the nearest place of the first stretch of the line it is
-- near; nil, and the nearest place ahead, when it is near none.
local function Locate(c, x, y)
  local best, bestOff, near, nearOff = nil, math.huge, nil, math.huge
  for l = at.leg, #trip.legs do
    local leg = trip.legs[l]
    if leg.c == c then
      local pts = leg.pts
      for i = l == at.leg and at.i or 1, math.max(1, #pts - 1) do
        local a = pts[i]
        local off, k = Off(a, pts[i + 1] or a, x, y)
        if l == at.leg and i == at.i and k < at.k then
          k = at.k
          off = math.sqrt((a[1] + k * ((pts[i + 1] or a)[1] - a[1]) - x) ^ 2 + (a[2] + k * ((pts[i + 1] or a)[2] - a[2]) - y) ^ 2)
        end
        if off <= ON_LINE then
          if off < bestOff then best, bestOff = { leg = l, i = i, k = k }, off end
        elseif best then
          return best
        end
        if off < nearOff then near, nearOff = { leg = l, i = i, k = k }, off end
      end
    end
  end
  return best, near
end

-- A place at the end of a way between two points is the start of the next; the end of a leg, the start of the next leg.
local function Settle(p)
  local pts = trip.legs[p.leg].pts
  if p.k >= 1 then p.i, p.k = p.i + 1, 0 end
  if p.i >= #pts then
    if p.leg < #trip.legs then return { leg = p.leg + 1, i = 1, k = 0 } end
    p.i, p.k = #pts, 0
  end
  return p
end

local function Cut()
  if not Active() then return end
  local c, x, y = Here()
  if not c then return end
  local was = at.leg .. " " .. at.i .. " " .. at.k .. " " .. tostring(ahead and ahead.i)
  local found, near = Locate(c, x, y)
  if found then at, ahead = Settle(found), nil else ahead = near end
  if was ~= at.leg .. " " .. at.i .. " " .. at.k .. " " .. tostring(ahead and ahead.i) then version = version + 1 end
end

local function PointAt(p)
  local pts = trip.legs[p.leg].pts
  local a, b = pts[p.i], pts[p.i + 1] or pts[p.i]
  return a[1] + p.k * (b[1] - a[1]), a[2] + p.k * (b[2] - a[2])
end

-- For the arrow, while it follows the goal of the trip: where it points ({ continent, north, west }) and the yards of
-- the walk left after that point; "taxi" on a flight, when it hides; nil when it points to the goal itself.
function ns.TripTurn()
  if not Active() then return end
  local c, x, y = Here()
  if not c then return end
  if ahead then
    local leg = trip.legs[ahead.leg]
    local n, w = PointAt(ahead)
    return { leg.c, n, w }, 0
  end
  local leg = trip.legs[at.leg]
  if leg.m == "walk" then
    if leg.c == c then
      for i = at.i + 1, #leg.pts do
        local p = leg.pts[i]
        if (p[1] - x) ^ 2 + (p[2] - y) ^ 2 > TURN * TURN then return { c, p[1], p[2] }, leg.along[#leg.pts] - leg.along[i] end
      end
    end
    if at.leg == #trip.legs then return end
    local e = leg.pts[#leg.pts]
    return { leg.c, e[1], e[2] }, 0
  end
  if leg.m == "flight" and UnitOnTaxi and UnitOnTaxi("player") then return "taxi" end
  if leg.m == "boat" or leg.m == "zeppelin" then
    -- The pier it lands at: the last point of the ride on this continent.
    local last = leg
    for l = at.leg + 1, #trip.legs do
      local nextLeg = trip.legs[l]
      if nextLeg.m ~= leg.m or nextLeg.c ~= c then break end
      last = nextLeg
    end
    if last.c ~= c then return end
    local e = last.pts[#last.pts]
    return { c, e[1], e[2] }, 0
  end
  -- The flight master, the tram, a lift, a portal: where it is taken.
  local s = leg.pts[1]
  return { leg.c, s[1], s[2] }, 0
end

---------------------------------------------------------------------------
-- Drawing: dashes, each a dark edge under a coloured core, from a pool of lines that are hidden and used again.
---------------------------------------------------------------------------

-- The part of the way from a to b inside a circle around 0, 0, as fractions of it; nil where none.
local function InCircle(ax, ay, bx, by, r)
  local dx, dy = bx - ax, by - ay
  local A, B, C = dx * dx + dy * dy, ax * dx + ay * dy, ax * ax + ay * ay - r * r
  if A == 0 then
    if C <= 0 then return 0, 1 end
    return
  end
  local disc = B * B - A * C
  if disc <= 0 then return end
  local s = math.sqrt(disc)
  local t0, t1 = math.max(0, (-B - s) / A), math.min(1, (-B + s) / A)
  if t0 < t1 then return t0, t1 end
end

-- The same inside a rectangle (Liang and Barsky).
local function InRect(ax, ay, bx, by, x0, y0, x1, y1)
  local t0, t1 = 0, 1
  local function Edge(p, q)
    if p == 0 then return q >= 0 end
    local t = q / p
    if p < 0 then
      if t > t1 then return false end
      if t > t0 then t0 = t end
    else
      if t < t0 then return false end
      if t < t1 then t1 = t end
    end
    return true
  end
  local dx, dy = bx - ax, by - ay
  if Edge(-dx, ax - x0) and Edge(dx, x1 - ax) and Edge(-dy, ay - y0) and Edge(dy, y1 - ay) and t0 < t1 then return t0, t1 end
end

-- A view to draw in: Place(continent, north, west, point) -> x, y on the frame or nil, point the leg's own when it is one
-- (its place on a map is found once); Keep(ax, ay, bx, by) -> up to two parts of that way
-- to draw, as fractions; Paint(n, ax, ay, bx, by, colour, alpha) draws the n-th dash; most: dashes at most; size: points
-- of the interface in units of the frame.
local function Stroke(view, n)
  for l = at.leg, #trip.legs do
    local leg = trip.legs[l]
    local colour = COLOURS[leg.m]
    if colour and #leg.pts > 1 then
      local alpha = leg.m ~= "walk" and RIDE or l == at.leg and 1 or LATER
      local from = l == at.leg and at or { i = 1, k = 0, leg = l }
      local n0, w0 = PointAt(from)
      local yards = leg.along[from.i] + from.k * ((leg.along[from.i + 1] or leg.along[from.i]) - leg.along[from.i])
      -- The dashes keep their place on the way as the character walks: they start from the leg's first point.
      local px, py = view.Place(leg.c, n0, w0)
      local s -- how far along the dashes, in points of the interface
      for i = from.i + 1, #leg.pts do
        local p = leg.pts[i]
        local qx, qy = view.Place(leg.c, p[1], p[2], p)
        if px and qx then
          local len = math.sqrt((qx - px) ^ 2 + (qy - py) ^ 2)
          local step = leg.along[i] - (i == from.i + 1 and yards or leg.along[i - 1])
          if not s and step > 0 then s = yards * len / step / view.size end
          s = s or 0
          local t0, t1, u0, u1 = view.Keep(px, py, qx, qy)
          local total = len / view.size
          if t0 then
            local d = 0
            while d < total do
              local into = s % PERIOD
              local run = math.min((into < DASH and DASH or PERIOD) - into, total - d)
              if into < DASH then
                for part = 1, 2 do
                  local a, b = part == 1 and t0 or u0, part == 1 and t1 or u1
                  if a then
                    local c0, c1 = math.max(a, d / total), math.min(b, (d + run) / total)
                    if c0 < c1 then
                      if n >= view.most then return n end
                      n = n + 1
                      view.Paint(n, px + (qx - px) * c0, py + (qy - py) * c0, px + (qx - px) * c1, py + (qy - py) * c1, colour, alpha)
                    end
                  end
                end
              end
              d, s = d + run, s + run
            end
          else
            s = s + total
          end
        end
        px, py = qx, qy
      end
    end
  end
  return n
end

local function Dash(pool, frame, n)
  local d = pool[n]
  if not d then
    d = { edge = frame:CreateLine(nil, "BORDER"), core = frame:CreateLine(nil, "ARTWORK") }
    pool[n] = d
  end
  return d
end

-- A dash keeps how thick, which colour and whether shown it was last painted: only its ends move as the character walks.
local function Painter(pool, frame, anchor, size, flip)
  return function(n, ax, ay, bx, by, colour, alpha)
    local d = Dash(pool, frame, n)
    if d.size ~= size or d.colour ~= colour or d.alpha ~= alpha then
      d.size, d.colour, d.alpha = size, colour, alpha
      d.edge:SetThickness(EDGE * size)
      d.edge:SetColorTexture(0, 0, 0, alpha)
      d.core:SetThickness(CORE * size)
      d.core:SetColorTexture(colour[1], colour[2], colour[3], alpha)
    end
    d.edge:SetStartPoint(anchor, frame, ax, flip * ay)
    d.edge:SetEndPoint(anchor, frame, bx, flip * by)
    d.core:SetStartPoint(anchor, frame, ax, flip * ay)
    d.core:SetEndPoint(anchor, frame, bx, flip * by)
    if not d.on then
      d.on = true
      d.edge:SetShown(true)
      d.core:SetShown(true)
    end
  end
end

local function HideFrom(pool, n)
  for i = n + 1, #pool do
    local d = pool[i]
    if d.on then
      d.on = false
      d.edge:SetShown(false)
      d.core:SetShown(false)
    end
  end
end

-- Each map's world corners: { continent, north and west at the top left, the same at the bottom right }.
local corners = {}
local function Corners(map)
  if corners[map] == nil then
    corners[map] = false
    local c, topLeft = C_Map.GetWorldPosFromMapPos(map, CreateVector2D(0, 0))
    local other, bottomRight = C_Map.GetWorldPosFromMapPos(map, CreateVector2D(1, 1))
    if c and c == other and topLeft and bottomRight then
      local x0, y0 = topLeft:GetXY()
      local x1, y1 = bottomRight:GetXY()
      if x0 ~= x1 and y0 ~= y1 then corners[map] = { c, x0, y0, x1, y1 } end
    end
  end
  return corners[map]
end

-- A place of the world on a map, 0 to 1 and past it: the game places only the points on the map, the rest follow from
-- the map's corners. North runs down the map and west to its left.
local function MapPos(c, north, west, map)
  local m, pos = C_Map.GetMapPosFromWorldPos(c, CreateVector2D(north, west), map)
  if m == map and pos then return pos:GetXY() end
  local k = Corners(map)
  if k and k[1] == c then return (west - k[3]) / (k[5] - k[3]), (north - k[2]) / (k[4] - k[2]) end
end

local function DrawMap()
  local world = WorldMapFrame
  if not (world and world.IsShown and world:IsShown() and world.GetCanvas and world.GetMapID and C_Map and C_Map.GetMapPosFromWorldPos) then return end
  local map, canvas = world:GetMapID(), world:GetCanvas()
  if type(map) ~= "number" or not canvas then return end
  local on = Active()
  if not on and not mapDrawn then return end -- nothing drawn, nothing to draw
  local w, h = canvas:GetWidth(), canvas:GetHeight()
  local size = 1 / math.max(world.GetCanvasScale and world:GetCanvasScale() or 1, 0.01)
  local key = ("%d %s %s %s %d %s"):format(map, w, h, size, version, tostring(on))
  if key == mapKey then return end
  mapKey = key
  if not mapFrame then mapFrame = CreateFrame("Frame") end -- no parent: see the head of this file
  if mapFrame:GetParent() ~= canvas then
    mapFrame:SetParent(canvas)
    mapFrame:ClearAllPoints()
    mapFrame:SetAllPoints(canvas)
  end
  mapFrame:SetFrameLevel(canvas:GetFrameLevel() + 2300) -- under our flags (Marks.lua)
  local n = 0
  if on then
    n = Stroke({
      Place = function(c, north, west, p)
        local x, y
        if p and p.onMap == map then
          x, y = p.mapX, p.mapY
        else
          x, y = MapPos(c, north, west, map)
          if p then p.onMap, p.mapX, p.mapY = map, x, y end
        end
        if x then return x * w, y * h end
      end,
      Keep = function(ax, ay, bx, by) return InRect(ax, ay, bx, by, 0, 0, w, h) end,
      Paint = Painter(mapDashes, mapFrame, "TOPLEFT", size, -1),
      most = MAP_DASHES, size = size,
    }, 0)
  end
  HideFrom(mapDashes, n)
  mapFrame:SetShown(n > 0)
  mapDrawn = n > 0
end

local function DrawMini()
  if not (Minimap and Minimap.GetWidth) then return end
  local on = Active()
  if not on and miniKey == "off" then return end -- nothing drawn, nothing to draw
  local c, north, west = Here()
  local facing = GetPlayerFacing and Num(GetPlayerFacing())
  local radius = C_Minimap and C_Minimap.GetViewRadius and Num(C_Minimap.GetViewRadius())
  if not radius or radius <= 0 then radius = (ACROSS[(Num(Minimap:GetZoom()) or 0) + 1] or ACROSS[1]) / 2 end
  local turns = GetCVar and GetCVar("rotateMinimap") == "1"
  local square = GetMinimapShape and GetMinimapShape() == "SQUARE"
  local half = Minimap:GetWidth() / 2
  on = on and north and facing and true or false
  local key = on and ("%.1f %.1f %.2f %s %s %s %s %d"):format(north, west, turns and facing or 0, radius, half, tostring(square), tostring(c), version) or "off"
  if key == miniKey then return end
  miniKey = key
  if not miniFrame then
    miniFrame = CreateFrame("Frame")
    miniFrame:SetParent(Minimap)
    miniFrame:SetAllPoints(Minimap)
  end
  miniFrame:SetFrameLevel(Minimap:GetFrameLevel() + 4) -- under the flags on the minimap (Arrow.lua)
  local n = 0
  if on then
    local cos, sin = turns and math.cos(facing) or 1, turns and math.sin(facing) or 0
    local f = half / radius
    n = Stroke({
      Place = function(c2, n2, w2)
        if c2 ~= c then return end
        local dn, dw = n2 - north, w2 - west
        return (-dw * cos + dn * sin) * f, (dw * sin + dn * cos) * f
      end,
      Keep = function(ax, ay, bx, by)
        local t0, t1
        if square then t0, t1 = InRect(ax, ay, bx, by, -half, -half, half, half) else t0, t1 = InCircle(ax, ay, bx, by, half) end
        if not t0 then return end
        -- Nothing over the character's own arrow.
        local g0, g1 = InCircle(ax, ay, bx, by, MINI_GAP)
        if not g0 or g1 <= t0 or g0 >= t1 then return t0, t1 end
        local a0, a1, b0, b1 = t0, g0, g1, t1
        if a0 >= a1 then a0, a1 = nil, nil end
        if b0 >= b1 then b0, b1 = nil, nil end
        if not a0 then return b0, b1 end
        return a0, a1, b0, b1
      end,
      Paint = Painter(miniDashes, miniFrame, "CENTER", 1, 1),
      most = MINI_DASHES, size = 1,
    }, 0)
  end
  HideFrom(miniDashes, n)
  miniFrame:SetShown(n > 0)
end

-- In a fight the map's line stays as it is: nothing is made or moved on the map until the fight ends.
local sinceCut, sinceLook = 0, 0
local frame = CreateFrame("Frame")
frame:RegisterEvent("PLAYER_REGEN_DISABLED")
frame:RegisterEvent("PLAYER_REGEN_ENABLED")
frame:SetScript("OnEvent", function(_, event)
  frozen = event == "PLAYER_REGEN_DISABLED"
  if not frozen then mapKey = nil end
end)
frame:SetScript("OnUpdate", function(_, elapsed)
  sinceCut, sinceLook = sinceCut + elapsed, sinceLook + elapsed
  if sinceCut >= CUT then
    sinceCut = 0
    local ok, err = pcall(Cut)
    if not ok then ns.tripError = err end
  end
  if sinceLook >= LOOK then
    sinceLook = 0
    if not frozen then
      local ok, err = pcall(DrawMap)
      if not ok then ns.tripError = err end
    end
    local ok, err = pcall(DrawMini)
    if not ok then ns.tripError = err end
  end
end)
