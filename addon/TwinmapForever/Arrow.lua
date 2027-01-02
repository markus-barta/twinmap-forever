-- The arrow: one point is followed at a time, and an arrow of ours on the screen turns towards it,
-- with its name and how far it is. The point is the next stop of the route when there is one;
-- otherwise the point sent from the app (Send to game) or the flag clicked on the game's map. The
-- flags of ours that are near show on the minimap too. All of it is frames of ours: the game's own
-- map pin and its arrow are never touched. Where the game tells no place (inside a dungeon, or the
-- point is on another continent) the arrow says so and points nowhere.
-- The arrow is dragged where the player wants it; a right click on it stops following. The strip
-- tells the app which point is followed by itself, and the app can ask to let it go.
-- Without Shortest Path or PathLab, on the journey the app planned (Trip.lua), the arrow points to its next turn instead: the
-- name stays the point's, and how far is to the turn and then along the rest of that walk.
-- How far and which way from the character's place in the world, and how many yards the minimap
-- shows, adapted from MapUtils, Copyright (c) 2026 D4KiR, GPL-3.0: see THIRD-PARTY-LICENSES.
local _, ns = ...

local ARRIVE = 15     -- yards from the point at which the character is there
local NEAR = 30       -- yards from the point at which the arrow turns gold
local TURN = 0.05     -- seconds between two turns of the arrow
local MINI = 0.1      -- seconds between two looks at the minimap
local MINI_SIZE = 0.7 -- a flag on the minimap, next to one on the map
local IVORY = { 0.953, 0.918, 0.851 }
local GOLD = { 1, 0.82, 0 }
local GREY = { 0.62, 0.62, 0.62 }
local WHITE = { 1, 1, 1 }
-- The arrow, white on a black edge and pointing up, tinted ivory or gold; and the dashed ring where
-- the game tells no direction. Both drawn by addon/art.js.
local ART = "Interface\\AddOns\\TwinmapForever\\Arrow"
local NO_WAY = "Interface\\AddOns\\TwinmapForever\\NoWay"

local targets = {} -- "route", "pin" -> { m, x, y (0 to 1), name }
local arrow, minis = nil, {}
local atan2 = math.atan2 or math.atan

local Num = ns.Num

-- Yards across the minimap at each zoom, outdoors, where the game does not tell its radius.
local ACROSS = { 466.67, 400, 333.33, 266.67, 200, 133.33 }
-- The minimap as it shows now: yards from its middle to its edge, whether it turns with the character, and half its
-- width in points. The flags here and the line of the trip (Trip.lua) are drawn on it.
function ns.MinimapView()
  local radius = C_Minimap and C_Minimap.GetViewRadius and Num(C_Minimap.GetViewRadius())
  if not radius or radius <= 0 then radius = (ACROSS[(Num(Minimap:GetZoom()) or 0) + 1] or ACROSS[1]) / 2 end
  return radius, GetCVar and GetCVar("rotateMinimap") == "1", Minimap:GetWidth() / 2
end

-- The point followed: the stop of the route comes first.
function ns.Target() return targets.route or targets.pin end
-- The point chosen by itself, whether or not a route comes before it.
function ns.PinFollowed() return targets.pin end

-- kind: "route" for the stop the route is at, "pin" for a point chosen by itself. nil: none.
function ns.SetTarget(kind, point)
  targets[kind] = point
  -- The point chosen by itself is kept through a /reload; the route keeps its own place.
  if kind == "pin" and ns.db then ns.db.following = point and { m = point.m, x = point.x, y = point.y, name = point.name } or nil end
  if ns.MarksChanged then ns.MarksChanged() end
  -- The app plans the way to the new point: its journey is read sooner (Inbox.lua).
  if ns.ReadSoon then ns.ReadSoon() end
end

-- The point chosen by itself is followed no longer, with no word said.
function ns.Forget() ns.SetTarget("pin", nil) end

-- A click on a flag of the map: it is followed, or no longer if it was.
function ns.FollowClick(mark, followed)
  if followed then
    if targets.route then return ns.Say("arrow.nextStop") end
    ns.Say("arrow.unfollowed", { name = mark.name })
    return ns.Forget()
  end
  ns.SetTarget("pin", { m = mark.m, x = mark.x, y = mark.y, name = mark.name })
  ns.Say(targets.route and "arrow.afterRoute" or "arrow.followed", { name = mark.name })
end

-- The app asks to let go of the point followed by itself: a number new each time, so that the same
-- asking told again at a login lets go of nothing.
ns.receivers.unfollow = function(asked)
  if asked == nil or asked == ns.db.unfollowSeen then return end
  ns.db.unfollowSeen = asked
  if targets.pin then
    ns.Say("arrow.unfollowed", { name = targets.pin.name })
    ns.Forget()
  end
end

-- What the app must know: the point followed by itself, in percent of its map, or that there is
-- none. Told from the first time a point is followed on, also when there is none: the app must hear it go.
ns.sections[#ns.sections + 1] = { name = "follow", period = 1, build = function()
  if not ns.db then return end
  local point = targets.pin
  if point then ns.db.followTold = true end
  if not ns.db.followTold then return end
  return point and { m = point.m, x = point.x * 100, y = point.y * 100, name = point.name } or {}
end }

-- The character's place in the world: the continent, yards north and west, and the way it faces.
local function Here()
  if not (UnitPosition and GetPlayerFacing) then return end
  local north, west, _, continent = UnitPosition("player")
  local facing = Num(GetPlayerFacing())
  if Num(north) and Num(west) and facing then return continent, north, west, facing end
end

-- How far a place is from the character's (Here), in yards, and which way: radians to the left of where it faces.
local function ReadingAt(here, myNorth, myWest, facing, continent, north, west)
  if not north or not myNorth or here ~= continent then return end
  local dn, dw = north - myNorth, west - myWest
  return math.sqrt(dn * dn + dw * dw), atan2(dw, dn) - facing
end

local function NewArrow()
  local f = CreateFrame("Frame", "TwinmapForeverArrow", UIParent)
  f:SetSize(64, 64)
  local at = ns.db.arrowAt
  if type(at) == "table" and type(at[1]) == "string" then
    f:SetPoint(at[1], UIParent, at[2] or at[1], at[3] or 0, at[4] or 0)
  else
    f:SetPoint("TOP", UIParent, "TOP", 0, -140)
  end
  f:SetMovable(true)
  f:EnableMouse(true)
  f:RegisterForDrag("LeftButton")
  f:SetClampedToScreen(true)
  f:SetScript("OnDragStart", function(self) self:StartMoving() end)
  f:SetScript("OnDragStop", function(self)
    self:StopMovingOrSizing()
    local point, _, relative, x, y = self:GetPoint(1)
    if type(point) == "string" then ns.db.arrowAt = { point, relative, x, y } end
  end)
  f:SetScript("OnMouseUp", function(_, button)
    if button ~= "RightButton" then return end
    if targets.route then return ns.Say("arrow.onRoute") end
    if targets.pin then
      ns.Say("arrow.unfollowed", { name = targets.pin.name })
      ns.Forget()
    end
  end)
  f.art = f:CreateTexture(nil, "ARTWORK")
  f.art:SetTexture(ART)
  f.art:SetAllPoints()
  f.noWay = f:CreateTexture(nil, "ARTWORK")
  f.noWay:SetTexture(NO_WAY)
  f.noWay:SetAllPoints()
  f.name = f:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  f.name:SetPoint("TOP", f, "BOTTOM", 0, -2)
  f.far = f:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  f.far:SetPoint("TOP", f.name, "BOTTOM", 0, -2)
  return f
end

-- The arrow is turned 20 times a second: each of its parts is told only what changed since. was: what it was told.
local was = {}
local function Shown(on)
  if was.up ~= on then
    was.up = on
    if on then arrow:Show() else arrow:Hide() end
  end
end

-- Turns the arrow to the left by so many radians, in gold when near; nil puts the ring in its place.
local function Turn(turn, near)
  if was.way ~= (turn ~= nil) then
    was.way = turn ~= nil
    arrow.art:SetShown(was.way)
    arrow.noWay:SetShown(not was.way)
  end
  if not turn then return end
  local tint = near and GOLD or IVORY
  if was.tint ~= tint then
    was.tint = tint
    arrow.art:SetVertexColor(tint[1], tint[2], tint[3])
  end
  if was.turn ~= turn then
    was.turn = turn
    arrow.art:SetRotation(turn)
  end
end

local function Point()
  local point = ns.Target()
  if not point then
    if arrow then Shown(false) end
    return
  end
  arrow = arrow or NewArrow()
  local here, myNorth, myWest, facing = Here()
  local yards, turn = ReadingAt(here, myNorth, myWest, facing, ns.WorldOf(point))
  if yards and yards <= ARRIVE and not targets.route then
    ns.Say("arrow.arrived", { name = point.name })
    Shown(false)
    return ns.Forget()
  end
  -- Shortest Path or PathLab guides to this very point, with its own arrow and line: ours stays out of the way.
  if ns.Guiding() or ns.PathLabGuides() then return Shown(false) end
  -- On the journey the app planned: to its next turn, hidden on a flight.
  local shown = yards
  local way, rest
  if ns.TripTurn then way, rest = ns.TripTurn() end
  if way == "taxi" then return Shown(false) end
  if way then
    local wayYards, wayTurn = ReadingAt(here, myNorth, myWest, facing, way[1], way[2], way[3])
    if wayYards then shown, turn = wayYards + rest, wayTurn end
  end
  if was.name ~= point.name then
    was.name = point.name
    arrow.name:SetText(point.name)
  end
  -- Under the name: how far, and on a route which stop of how many. Written again only when one of them changed.
  local rounded = shown and math.floor(shown + 0.5)
  local route, index
  if targets.route and ns.RouteAt then route, index = ns.RouteAt() end
  local count = route and #route.stops or 0
  if was.yards ~= rounded or was.index ~= index or was.count ~= count or not was.far then
    was.yards, was.index, was.count = rounded, index, count
    local far = rounded and ns.T("arrow.yards", { yards = rounded }) or ns.L["arrow.noWay"]
    if route then far = ns.T("arrow.stopOf", { far = far, index = index, count = count }) end
    if was.far ~= far then
      was.far = far
      arrow.far:SetText(far)
    end
  end
  local color = yards and WHITE or GREY
  if was.color ~= color then
    was.color = color
    arrow.far:SetTextColor(color[1], color[2], color[3])
  end
  Turn(turn, yards and yards <= NEAR)
  Shown(true)
end

-- The flags near enough, on the minimap: north is up, unless the minimap turns with the character. A flag is moved,
-- tinted and shown only when that changed.
local shownMinis = 0
local miniWas = {} -- for each flag on the minimap: { gold, x, y, up } as last told
local function Minis()
  if shownMinis == 0 and not (ns.Target() or ns.AnyMark()) then return end -- no flag shown, none to show
  local n = 0
  local here, myNorth, myWest, facing = Here()
  if Minimap and Minimap.GetWidth and myNorth then
    local radius, turns, half = ns.MinimapView()
    local cos, sin = turns and math.cos(facing) or 1, turns and math.sin(facing) or 0
    ns.EachMark(function(mark, followed)
      local continent, north, west = ns.WorldOf(mark)
      if not north or continent ~= here then return end
      local dn, dw = north - myNorth, west - myWest
      if dn * dn + dw * dw > radius * radius * 0.85 then return end -- inside the round edge, with the flag whole
      local x, y = -dw * cos + dn * sin, dw * sin + dn * cos
      n = n + 1
      local flag, was = minis[n], miniWas[n]
      if not flag then
        flag, was = ns.NewFlag(Minimap, false), {}
        minis[n], miniWas[n] = flag, was
        flag.mini = true
        flag:SetScale(MINI_SIZE)
        flag:SetFrameLevel(Minimap:GetFrameLevel() + 5)
      end
      flag.name = mark.name
      if was.gold ~= followed then
        was.gold = followed
        ns.TintFlag(flag, followed)
      end
      x, y = x / radius * half / MINI_SIZE, y / radius * half / MINI_SIZE
      if was.x ~= x or was.y ~= y then
        was.x, was.y = x, y
        flag:SetPoint("CENTER", Minimap, "CENTER", x, y)
      end
      if not was.up then
        was.up = true
        flag:Show()
      end
    end)
  end
  for i = n + 1, shownMinis do
    miniWas[i].up = false
    minis[i]:Hide()
  end
  shownMinis = n
end

local sinceTurn, sinceMini = 0, 0
local frame = CreateFrame("Frame")
frame:RegisterEvent("PLAYER_ENTERING_WORLD")
frame:SetScript("OnEvent", function()
  -- The point followed before the /reload is followed again.
  local kept = ns.db.following
  if not targets.pin and type(kept) == "table" and type(kept.m) == "number" and type(kept.x) == "number" and type(kept.y) == "number" then
    ns.SetTarget("pin", { m = kept.m, x = kept.x, y = kept.y, name = type(kept.name) == "string" and kept.name or ns.L["pin.default"] })
  end
end)
frame:SetScript("OnUpdate", function(_, elapsed)
  if not ns.db then return end
  sinceTurn, sinceMini = sinceTurn + elapsed, sinceMini + elapsed
  if sinceTurn >= TURN then
    sinceTurn = 0
    pcall(Point)
  end
  if sinceMini >= MINI then
    sinceMini = 0
    pcall(Minis)
  end
end)
