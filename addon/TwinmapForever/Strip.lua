-- The strip: the game-to-app channel. One row of pixels along the top of the window, each cell one
-- of 8 colors (R, G, B fully on or off). The app reads it off the screen.
-- Codec and strip drawing adapted from wow-ai, Copyright (c) 2026 chelinho139, MIT License:
-- full text in THIRD-PARTY-LICENSES.
--
-- Block: [0xC7 0x1B] [protocol] [id hi, lo] [len hi, lo] [payload] [fletcher s1, s2],
-- packed MSB-first into 3-bit cells. The first three bytes never change meaning, so every app
-- version can tell which protocol a strip speaks. The checksum covers protocol to payload.
-- Payload: section US version US part US total US chunk of JSON.
--
-- A block is drawn twice: as it is, then in negative (every cell 7 - v), so the eye sees a still
-- grey line; between blocks the line stays that grey. The reader tells a negative by its inverted
-- magic bytes, and takes the two levels of a channel from the row itself.
local _, ns = ...

-- Tuning knobs.
local CELL = 1        -- physical pixels per cell
-- How many pixels the strip goes in from the edge. On a Mac, with the game in a window, macOS draws a black line over the first
-- row of the game, under the title bar; and full screen at a size under the screen's own it blends each row of the game with the
-- next. Of two rows one always shows whole. The app looks for them row by
-- row along the top only: at the other edges it reads the outermost line, which macOS covers too.
local THICK = ns.Try(IsMacClient) and 2 or 1
local RESERVED = 40   -- bytes of a block that are not section data: header, checksum, record
local REFRESH = 30    -- resend an unchanged section this often: nothing acks and a block can be missed. An app opened after the game asks for everything itself (Inbox.lua)
local START_DELAY = 5 -- seconds after entering the world
-- How the strip is drawn, the values of the camouflage trials that hid it best on a real screen:
-- each look of a block stays up this long, and a color channel is at one of these two levels.
local SHOWN = 0.03    -- seconds
local OFF, ON = 0, 50 / 255

local MAGIC1, MAGIC2 = 0xC7, 0x1B
local US = "\31"

---------------------------------------------------------------------------
-- Helpers
---------------------------------------------------------------------------

-- Some values are hidden from addons in combat: they must never be compared or sent.
local Try, IsSecret, Num, Str = ns.Try, ns.IsSecret, ns.Num, ns.Str

local function Round(v, step) return math.floor(v / step + 0.5) * step end

local function Json(v)
  if IsSecret(v) then return "null" end
  local t = type(v)
  if t == "string" then
    return '"' .. (v:gsub('[%c"\\]', function(c) return string.format("\\u%04x", c:byte()) end)) .. '"'
  elseif t == "number" then
    if v ~= v or v == math.huge or v == -math.huge then return "null" end
    if v == math.floor(v) then return string.format("%.0f", v) end
    return (string.format("%.2f", v):gsub("%.?0+$", "")) -- two decimals at most, no zeros at the end
  elseif t == "boolean" then
    return tostring(v)
  elseif t == "table" then
    local parts = {}
    if next(v) == nil or v[1] ~= nil then
      for i, x in ipairs(v) do parts[i] = Json(x) end
      return "[" .. table.concat(parts, ",") .. "]"
    end
    -- Sorted keys: change detection compares the text.
    local keys = {}
    for k in pairs(v) do keys[#keys + 1] = k end
    table.sort(keys)
    for i, k in ipairs(keys) do parts[i] = Json(k) .. ":" .. Json(v[k]) end
    return "{" .. table.concat(parts, ",") .. "}"
  end
  return "null"
end
ns.Json = Json -- Sheet.lua tells a change by the text

---------------------------------------------------------------------------
-- Sections: what gets sent. Each builder runs in a pcall.
---------------------------------------------------------------------------

-- Inside a dungeon, a raid or a battleground the minimap is put at its widest once, on the way in: the app finds
-- the place from its picture, and the more rooms it shows the surer the place. On the way out it
-- goes back to what it was, unless the game or the player has changed it meanwhile. The zoom of
-- before is kept in the saved choices, so reloading the interface inside does not lose it.
local function Widen(inside)
  if not (Minimap and ns.db) then return end
  local zoom = Num(Try(Minimap.GetZoom, Minimap))
  if not zoom then return end
  if inside then
    if ns.db.zoomBefore == nil then
      ns.db.zoomBefore = zoom
      if zoom ~= 0 then Try(Minimap.SetZoom, Minimap, 0) end
    end
  elseif ns.db.zoomBefore ~= nil then
    if zoom == 0 and ns.db.zoomBefore ~= 0 then Try(Minimap.SetZoom, Minimap, ns.db.zoomBefore) end
    ns.db.zoomBefore = nil
  end
end

-- Inside a dungeon, a raid or a battleground, a line in red under the minimap: the app finds the place from its picture there, so
-- it must be in view, with nothing over it, not turning and at its widest. It shows on the way in; a right click
-- hides it until the next one; on the way out it goes.
local reminder, reminded
local function Remind(inside)
  if not Minimap or inside == reminded then return end
  reminded = inside
  if not reminder then
    if not inside then return end -- made on the first way in, not for who never goes in
    reminder = CreateFrame("Frame", "TwinmapForeverReminder", UIParent)
    reminder:SetSize(260, 30)
    reminder:SetPoint("TOP", Minimap, "BOTTOM", 0, -16) -- clear of the square the app reads, and of a line of coordinates under it
    reminder:EnableMouse(true)
    reminder.text = reminder:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    reminder.text:SetPoint("TOP", reminder, "TOP", 0, 0)
    reminder.text:SetWidth(260)
    reminder.text:SetTextColor(1, 0.16, 0.12)
    reminder.text:SetText(ns.L["strip.reminder"])
    reminder:SetScript("OnEnter", function(self)
      if not GameTooltip then return end
      GameTooltip:SetOwner(self, "ANCHOR_BOTTOMLEFT")
      GameTooltip:SetText("Twinmap Forever")
      GameTooltip:AddLine(ns.L["strip.tipInside"], 1, 1, 1, true)
      GameTooltip:AddLine(ns.L["strip.tipHideInside"], 0, 1, 0)
      GameTooltip:Show()
    end)
    reminder:SetScript("OnLeave", function() if GameTooltip then GameTooltip:Hide() end end)
    reminder:SetScript("OnMouseUp", function(self, button)
      if button ~= "RightButton" then return end
      self:Hide()
      if GameTooltip then GameTooltip:Hide() end
    end)
  end
  if inside then reminder:Show() else reminder:Hide() end
end

-- Whether the mouse is over the minimap: the game then shows the names of the players nearby on it.
-- Looked at every frame, and said with the position for a few seconds after, so that a moment
-- between two positions is not missed: the app takes no picture of the minimap for the
-- participation programme then, and drops those just taken. Only inside a dungeon, a raid or a battleground, the
-- only places the app reads the minimap: one call a frame there, none elsewhere.
-- Since M15-F32 also a window over the middle of the minimap (Over) and a loading screen (Loading): neither is a minimap.
local COVERED_FOR = 3
local coveredAt, watching
local function Covered() return Minimap and Try(Minimap.IsMouseOver, Minimap) == true end

-- Strata from the lowest: a frame in a higher one than the minimap's is drawn over it.
local STRATA = { BACKGROUND = 1, LOW = 2, MEDIUM = 3, HIGH = 4, DIALOG = 5, FULLSCREEN = 6, FULLSCREEN_DIALOG = 7, TOOLTIP = 8 }
local INNER = 0.35 -- of the minimap's width, each way from its middle: the square inside its circle. A window that only grazes the rim is let be
local SCAN_EVERY = 0.25 -- seconds between two looks through the frames of the interface
local scannedAt = 0

-- Whether a window lies over the middle of the minimap: the bags, a tooltip, the quest log, the world map, of the game or of
-- another addon (Baganator's bags). Any frame of the interface drawn above the minimap that shows something there; not one
-- that holds the minimap, nor the strip. One as large as the screen only holds others, and those are looked at instead: the
-- game's bags, each in its window, are in one (ContainerFrameContainer).
-- ponytail: the frames right under UIParent and those right under one of the whole screen; a window deeper down is not seen.
local function Over()
  if not Minimap then return false end
  if WorldMapFrame and Try(WorldMapFrame.IsVisible, WorldMapFrame) == true then return true end
  local cx, cy = Try(Minimap.GetCenter, Minimap)
  local w, s = Num(Try(Minimap.GetWidth, Minimap)), Num(Try(Minimap.GetEffectiveScale, Minimap))
  if not (UIParent and Num(cx) and Num(cy) and w and s) then return false end
  cx, cy, w = cx * s, cy * s, w * s * INNER
  local holds, f = {}, Minimap
  while f and not holds[f] do holds[f], f = true, Try(f.GetParent, f) end
  if TwinmapForeverStrip then holds[TwinmapForeverStrip] = true end
  local own = STRATA[Try(Minimap.GetFrameStrata, Minimap)] or STRATA.LOW
  local us = Num(Try(UIParent.GetEffectiveScale, UIParent)) or 1
  local sw, sh = (Num(Try(UIParent.GetWidth, UIParent)) or 0) * us, (Num(Try(UIParent.GetHeight, UIParent)) or 0) * us
  local function Within(parent, top)
    for _, c in ipairs({ Try(parent.GetChildren, parent) }) do
      if not holds[c] and Try(c.IsVisible, c) == true then
        local l, b, fw, fh = Try(c.GetRect, c)
        local fs = Num(Try(c.GetEffectiveScale, c))
        if Num(l) and Num(b) and Num(fw) and Num(fh) and fs then
          l, b, fw, fh = l * fs, b * fs, fw * fs, fh * fs
          if sw > 0 and fw >= sw * 0.9 and fh >= sh * 0.9 then
            if top and Within(c, false) then return true end
          elseif l < cx + w and l + fw > cx - w and b < cy + w and b + fh > cy - w
            and (STRATA[Try(c.GetFrameStrata, c)] or 0) > own
            and (Num(Try(c.GetEffectiveAlpha, c)) or 0) > 0.05 and (Num(Try(c.GetNumRegions, c)) or 0) > 0 then
            return true
          end
        end
      end
    end
    return false
  end
  return Within(UIParent, true)
end

-- A loading screen: the strip is not on it, and the app goes on cutting the minimap's square from it with the position of
-- before. When it ends, the position tells for a few seconds how long it lasted (load), out of a dungeon too, and the minimap
-- is said covered while the new place is drawn: the app drops the pictures of that time (samples.ts). From the start of the
-- leaving (PLAYER_LEAVING_WORLD, LOADING_SCREEN_ENABLED) to the last end said (PLAYER_ENTERING_WORLD, LOADING_SCREEN_DISABLED).
local loading, loadingSince, loadedAt, loadedFor = false, nil, nil, 0
local function Loading(event)
  local now = GetTime()
  if event == "PLAYER_LEAVING_WORLD" or event == "LOADING_SCREEN_ENABLED" then
    if not loading then loading, loadingSince = true, now end
  else
    loading, loadedAt, loadedFor = false, now, loadingSince and now - loadingSince or 0
  end
end
local function Loaded() return loadedAt and GetTime() - loadedAt < COVERED_FOR end

local function BuildPos()
  local out = { zone = Str(Try(GetZoneText)), sub = Str(Try(GetSubZoneText)) }
  local mapId = Num(Try(C_Map.GetBestMapForUnit, "player"))
  if mapId then
    out.map = mapId
    local p = Try(C_Map.GetPlayerMapPosition, mapId, "player")
    if type(p) == "table" and Num(p.x) and Num(p.y) then
      -- Percent of the zone map, to two decimals: a step or two of the character, so the arrow
      -- of the app moves with every reading instead of once in a few.
      out.x, out.y = Round(p.x * 100, 0.01), Round(p.y * 100, 0.01)
    end
  end
  -- Degrees, anticlockwise from north, in steps of 10: turning on the spot should not send every second.
  local facing = Num(Try(GetPlayerFacing))
  if facing then out.facing = Round(math.deg(facing), 10) % 360 end
  -- Under a roof (a cave, a mine, a house): the app then shows the rooms of the place.
  if Try(IsIndoors) == true then out.indoors = true end
  -- How fast the character runs, in yards a second, standing still too: on a mount the mount's
  -- speed. The app tells from it how long a way takes. It changes only on and off a mount, a form,
  -- a spell, so it sends nothing new while running.
  local _, run = Try(GetUnitSpeed, "player")
  run = Num(run)
  if run and run > 0 then out.speed = Round(run, 0.1) end
  if Try(IsMounted) == true then out.mount = true end
  ns.Going(out) -- in the water, on a flight, on which mount, in which form (Moves.lua)
  -- Inside a dungeon, a raid or a battleground: which one. It travels with the position, so the
  -- app never holds the place of one moment with the instance of another.
  local name, kind, id = ns.Instance()
  watching = kind == "party" or kind == "raid" or kind == "pvp"
  Widen(watching)
  Remind(watching)
  if Str(kind) and kind ~= "none" and Num(id) then
    local inst = { id = id, name = Str(name), kind = kind }
    -- Where in it, if the game tells addons: yards of the world, north then west, to the yard.
    local north, west = Try(UnitPosition, "player")
    if Num(north) and Num(west) then inst.x, inst.y = Round(north, 1), Round(west, 1) end
    -- In a dungeon, a raid or a battleground the game tells addons no place: the app finds it from the picture of
    -- the minimap on the screen. So here, and nowhere else, it is told where the minimap is: the
    -- pixels of its middle from the top left of the window, its width, its zoom, and whether it
    -- turns with the character.
    if watching and Minimap then
      local cx, cy = Try(Minimap.GetCenter, Minimap)
      local width, scale = Num(Try(Minimap.GetWidth, Minimap)), Num(Try(Minimap.GetEffectiveScale, Minimap))
      local _, physH = GetPhysicalScreenSize()
      if Num(cx) and Num(cy) and width and scale and Num(physH) then
        local pixel = scale * physH / 768
        inst.mini = { x = Round(cx * pixel, 1), y = Round(physH - cy * pixel, 1), size = Round(width * pixel, 1), zoom = Num(Try(Minimap.GetZoom, Minimap)) or 0 }
        if Try(GetCVar, "rotateMinimap") == "1" then inst.mini.turns = true end
        -- How many yards it shows from its middle to its edge: it changes with the zoom, and between under a roof and the open.
        local radius = C_Minimap and Num(Try(C_Minimap.GetViewRadius))
        if radius and radius > 0 then inst.mini.r = Round(radius, 0.1) end
        if coveredAt and GetTime() - coveredAt < COVERED_FOR or Loaded() then inst.mini.hid = true end
      end
    end
    -- The place found from the distances to the flight masters (Distance.lua): yards of the instance,
    -- north, west and height, how far off, its age in seconds, and m when MapUtils' locator found it,
    -- n when Dungeon Maps Navigation's did.
    local fx, fy, fz, fr, fa, fm = Try(ns.Far)
    if Num(fx) and Num(fy) and Num(fz) and Num(fr) and Num(fa) then
      inst.far = { x = Round(fx, 0.1), y = Round(fy, 0.1), z = Round(fz, 0.1), r = Round(fr, 0.1), a = Round(fa, 0.1), m = fm == "m" or nil, n = fm == "n" or nil }
    end
    out.inst = inst
  end
  -- In a fight only this section goes out: the app says so, instead of showing the rest as fresh.
  -- held: the panels of other addons with something new that waits for the end of it (Lane.lua).
  if Try(InCombatLockdown) then out.combat, out.held = true, ns.Lane.Held() end
  local load = loading and GetTime() - loadingSince or Loaded() and loadedFor
  if load and load > 0 then out.load = Round(load, 0.1) end
  return out
end

-- The towns of the neutral auction house, by the game's area numbers: Booty Bay, Gadgetzan, Everlook.
local NEUTRAL_TOWNS = { 35, 976, 2255 }
-- Whether the character is in one of them: the name of where it stands against the game's own name of each town, in its language.
local function AtNeutralHouse()
  local here = Str(Try(GetSubZoneText))
  if not here or here == "" or not C_Map then return end
  for _, area in ipairs(NEUTRAL_TOWNS) do
    if Str(Try(C_Map.GetAreaInfo, area)) == here then return true end
  end
end

-- The ruleset the character plays on, as the game names it in its language: the second piece of what
-- Battle.net tells friends ("Forever - Normal - Stormwind City"). The game has no other way to say it.
local function Ruleset()
  if not C_BattleNet then return end
  local me = Try(C_BattleNet.GetGameAccountInfoByGUID, Try(UnitGUID, "player"))
  local presence = type(me) == "table" and Str(me.richPresence)
  if not presence then return end
  return presence:match("^.- %- (.-) %- ") or presence:match("^.- %- (.+)$")
end

-- What tells the house the character stands at: also kept with its auctions (Sheet.lua).
function ns.HouseHints()
  local faction = Str(Try(UnitFactionGroup, "player"))
  return { region = Str(Try(GetCurrentRegionName)), rs = Ruleset(), side = (faction == "Alliance" and "A") or (faction == "Horde" and "H") or nil, nh = AtNeutralHouse() }
end

-- Level and experience, for the bar at the foot of the app's panel, and whether the character is in an inn or a city:
-- the app counts from it what it gains rested once logged out. Nothing at the level cap but the level.
-- The side too ("A" or "H"): the app shows only who serves it. And what tells the auction house the
-- character sells at (the app's Auction House section): the region, the ruleset, the neutral town.
local function BuildChar()
  local level = Num(Try(UnitLevel, "player"))
  if not level then return end
  local faction = Str(Try(UnitFactionGroup, "player"))
  local side = (faction == "Alliance" and "A") or (faction == "Horde" and "H") or nil
  -- Who: name and surname, as the sheet calls the character (Sheet.lua), so the app knows whose sheet is the one in game.
  local name, surname = Try(UnitFullName, "player")
  name, surname = Str(name), Str(surname)
  if name and surname and surname ~= "" then name = name .. " " .. surname end
  return { level = level, xp = Num(Try(UnitXP, "player")), max = Num(Try(UnitXPMax, "player")), rested = Num(Try(GetXPExhaustion)), resting = Try(IsResting) == true or nil, side = side, name = name,
    region = Str(Try(GetCurrentRegionName)), rs = Ruleset(), nh = AtNeutralHouse() }
end

-- name, seconds between checks, builder. combat: also sent during a fight; the rest waits for its end.
-- refresh: seconds after which it is sent again unchanged, when not REFRESH. The position is the
-- heartbeat: the app takes the strip for stopped when none comes for a while. It is also read four
-- times a second: the app's arrow glides from one reading to the next, and counts on this period
-- (PERIOD in the app's glide.ts). first: its block goes out before the ones waiting, so a long
-- section cut in many blocks never holds the arrow back.
local SECTIONS = {
  { name = "pos", period = 0.25, build = BuildPos, combat = true, refresh = 10, first = true },
  { name = "char", period = 2, build = BuildChar },
  -- The hour of the game's day, in minutes since midnight: the light of the app's 3D view follows it, and counts the
  -- minutes between two sendings itself. s: the second of the server's clock, which the ships and zeppelins go by.
  { name = "time", period = 15, build = function()
    local h, m = Try(GetGameTime)
    h, m = Num(h), Num(m)
    if h and m then return { m = h * 60 + m, s = Num(Try(GetServerTime)) } end
  end },
}
ns.sections = SECTIONS -- other files add their own

---------------------------------------------------------------------------
-- Strip
---------------------------------------------------------------------------

-- The bytes of a block go straight into its cells, the checksum summed on the way: one table a block, its cells.
local POW2 = { [0] = 1, 2, 4, 8, 16, 32, 64, 128, 256, 512 }
local head = {} -- the header of the block being encoded, filled again for each
local function Encode(id, payload)
  local len = #payload
  head[1], head[2], head[3], head[4], head[5], head[6], head[7] = MAGIC1, MAGIC2, ns.PROTOCOL, math.floor(id / 256) % 256, id % 256, math.floor(len / 256) % 256, len % 256
  local cells, n, acc, nbits, s1, s2 = {}, 0, 0, 0, 0, 0
  for k = 1, len + 9 do
    local b
    if k <= 7 then b = head[k] elseif k <= len + 7 then b = payload:byte(k - 7) elseif k == len + 8 then b = s1 else b = s2 end
    if k >= 3 and k <= len + 7 then -- the checksum covers protocol to payload
      s1 = (s1 + b) % 255
      s2 = (s2 + s1) % 255
    end
    acc = acc * 256 + b
    nbits = nbits + 8
    while nbits >= 3 do
      nbits = nbits - 3
      local p = POW2[nbits]
      n = n + 1
      cells[n] = math.floor(acc / p) % 8
      acc = acc % p
    end
  end
  if nbits > 0 then cells[n + 1] = (acc * POW2[3 - nbits]) % 8 end
  return cells
end

local strip, anchored, sized
local shield, shielded -- the still line beside the strip, and the edge it was last placed on
-- A block's two looks, "plain" and "negative", are painted once and then only shown and hidden:
-- showing one costs nothing, so they can swap every frame. "flat" is one even cell.
local layers = {}

-- On the left or the right side the strip is a column, read from the top down: the same cells, as long as the window is high.
-- A window over the game on another monitor (Offhand spreads the game over two) may cover the far end of a row, not a side.
local function Side()
  return ns.db.position == "LEFT" or ns.db.position == "RIGHT"
end

-- How many cells the edge holds: the width of the window, or its height on a side.
local function RowCells()
  local width, height = GetPhysicalScreenSize()
  return math.floor((Side() and height or width) / CELL)
end

-- Where the cell n cells from the start of the edge goes, from the strip's top left.
local function Along(n)
  if Side() then return 0, -n * CELL end
  return n * CELL, 0
end

local POINTS = { TOP = "TOPLEFT", BOTTOM = "BOTTOMLEFT", LEFT = "TOPLEFT", RIGHT = "TOPRIGHT" }

-- The still line beside the strip, towards the picture, as even a gray as the strip at rest. A filter that sharpens the
-- picture mixes each line with the ones next to it, and a bright picture turns the strip all black: this line keeps them
-- apart. Only for who has such a filter (ns.db.shield), as it makes the edge two pixels thick instead of one.
local SHIELD_POINTS = { TOP = { "TOPLEFT", "BOTTOMLEFT" }, BOTTOM = { "BOTTOMLEFT", "TOPLEFT" }, LEFT = { "TOPLEFT", "TOPRIGHT" }, RIGHT = { "TOPRIGHT", "TOPLEFT" } }
-- resized: the strip has another length or another edge.
local function PlaceShield(resized)
  local edge = ns.db.shield and (ns.db.position or "TOP") or nil
  if edge == shielded and not resized then return end
  shielded = edge
  if not edge then
    if shield then shield:Hide() end
    return
  end
  if not shield then
    shield = CreateFrame("Frame", "TwinmapForeverShield", strip)
    local t, mid = shield:CreateTexture(nil, "OVERLAY"), (OFF + ON) / 2
    t:SetAllPoints(shield)
    t:SetColorTexture(mid, mid, mid, 1)
  end
  local at = SHIELD_POINTS[edge] or SHIELD_POINTS.TOP
  shield:ClearAllPoints()
  shield:SetPoint(at[1], strip, at[2], 0, 0)
  if Side() then shield:SetSize(CELL, RowCells() * CELL) else shield:SetSize(RowCells() * CELL, CELL) end -- one pixel, however thick the strip
  shield:Show()
end

local function Place()
  if not strip then
    strip = CreateFrame("Frame", "TwinmapForeverStrip", UIParent)
    strip:SetFrameStrata("TOOLTIP")
    strip:SetFrameLevel(10000)
    strip:SetIgnoreParentScale(true)
  end
  local point = POINTS[ns.db.position] or "TOPLEFT"
  if ns.db.position ~= anchored then
    strip:ClearAllPoints()
    strip:SetPoint(point, UIParent, point, 0, 0)
    anchored, sized = ns.db.position, nil
  end
  local resized = not sized
  if resized then -- again whenever the window changes size, or the strip goes to another edge
    -- One UI unit = one physical pixel.
    local _, physH = GetPhysicalScreenSize()
    strip:SetScale(768 / physH)
    if Side() then strip:SetSize(THICK, RowCells() * CELL) else strip:SetSize(RowCells() * CELL, THICK) end
    sized = true
  end
  PlaceShield(resized)
end

local function Layer(key)
  local f = layers[key]
  if not f then
    Place()
    f = CreateFrame("Frame", nil, strip)
    f:SetAllPoints(strip)
    f.cells = {}
    layers[key] = f
  end
  return f
end

-- Every cell touched is time taken from the frame it is drawn in, and a row is thousands of them:
-- so only the cells of the block are painted, only the ones that changed since the last block, and
-- the row past the end of the block is one even cell (the reader never looks there).
local painted = {} -- for each layer: the value of each cell, how many are shown
local function Paint(key, cells)
  local f, row = Layer(key), RowCells()
  local was = painted[key] or { v = {}, used = 0 }
  painted[key] = was
  local n, side = math.min(#cells, row), Side()
  for i = 1, n do
    local v = cells[i]
    if key == "negative" then v = 7 - v end
    local t = f.cells[i]
    if not t then
      t = f:CreateTexture(nil, "OVERLAY")
      f.cells[i] = t
    end
    if t.side ~= side then -- placed again when the strip goes from a row to a column, or back
      t:ClearAllPoints()
      t:SetPoint("TOPLEFT", f, "TOPLEFT", Along(i - 1))
      if side then t:SetSize(THICK, CELL) else t:SetSize(CELL, THICK) end
      t.side = side
    end
    if was.v[i] ~= v then
      t:SetColorTexture(v >= 4 and ON or OFF, v % 4 >= 2 and ON or OFF, v % 2 == 1 and ON or OFF, 1)
      was.v[i] = v
    end
  end
  for i = was.used + 1, n do f.cells[i]:Show() end
  for i = n + 1, was.used do f.cells[i]:Hide() end
  was.used = n
  was.rest = was.rest or f:CreateTexture(nil, "OVERLAY")
  if n < row then
    local mid = (OFF + ON) / 2
    was.rest:ClearAllPoints()
    was.rest:SetPoint("TOPLEFT", f, "TOPLEFT", Along(n))
    was.rest:SetPoint("BOTTOMRIGHT", f, "BOTTOMRIGHT", 0, 0)
    was.rest:SetColorTexture(mid, mid, mid, 1)
    was.rest:Show()
  else
    was.rest:Hide()
  end
end

-- Halfway between off and on: what a block and its negative average to.
local function PaintFlat()
  local f = Layer("flat")
  local t = f.cells[1]
  if not t then
    t = f:CreateTexture(nil, "OVERLAY")
    t:SetAllPoints(f)
    f.cells[1] = t
  end
  local mid = (OFF + ON) / 2
  t:SetColorTexture(mid, mid, mid, 1)
  t:Show()
end

-- Puts one layer on screen, or none.
local function Show(key)
  Place()
  for k, f in pairs(layers) do
    if k ~= key then f:Hide() end
  end
  if key then
    strip:Show()
    layers[key]:Show()
  else
    strip:Hide()
  end
end

---------------------------------------------------------------------------
-- Scheduler: each section is rebuilt on its period and queued when its JSON
-- changed or REFRESH passed. In combat only the sections marked for it.
---------------------------------------------------------------------------

local queue = {}
local version, blockId = 0, 0
local startAt
local showing, timer = false, 0
local steps = {} -- what is left to show of the block on screen: { layer, seconds }
local paintedCells -- the block the layers hold now
local negativeDue -- the cells the negative has still to be painted with
local ahead -- the next block, painted before its turn while another look is on screen
local shown -- the look on screen
local paused = false

-- The pause asked by the app (its Pause button): the strip only, for this session of the interface.
-- It is held in memory and never saved: a /reload, a login or a new start of the game draws the strip
-- again until the app asks once more. The part "pause" is a number new at every ask, false when the
-- app takes it back. again: the part as it was saved, told at login, which never pauses.
-- The player's own pause (ns.db.paused, /twinmap pause) is saved, and stays as it was.
ns.linkPaused = false
ns.receivers = ns.receivers or {} -- the files after this one add theirs; Inbox.lua calls them
ns.receivers.pause = function(value, _, again)
  if again then return end
  ns.linkPaused = type(value) == "number"
end

-- The app sees a filter on the game's picture spoil the strip (NVIDIA's game filters, ReShade): the still line beside the
-- strip goes on, and a window says so, once and not in a fight. A player who has turned the line on or off is not overruled.
local function TellFilter()
  if not StaticPopup_Show then return end
  StaticPopupDialogs.TWINMAP_FOREVER_FILTER = { text = "Twinmap Forever\n\n" .. ns.L["strip.filter"], button1 = OKAY or "OK", timeout = 0, whileDead = true, hideOnEscape = true, preferredIndex = 3 }
  StaticPopup_Show("TWINMAP_FOREVER_FILTER")
end
local fightOver = CreateFrame("Frame")
fightOver:SetScript("OnEvent", function(self)
  self:UnregisterEvent("PLAYER_REGEN_ENABLED")
  TellFilter()
end)
ns.receivers.filter = function(value)
  if value ~= true or ns.db.shield ~= nil then return end
  ns.db.shield = true
  if InCombatLockdown() then fightOver:RegisterEvent("PLAYER_REGEN_ENABLED") else TellFilter() end
end

-- What is on screen while no block is: the even line.
local function Rest()
  PaintFlat()
  Show("flat")
end

-- Paints a block. Its negative is painted later, in a frame of its own: the two looks of a long
-- block in one frame are a frame the player sees.
local function Prepare(cells)
  Paint("plain", cells)
  negativeDue = cells
  paintedCells = cells
end

-- Lines up the showings of a block: as it is, then its negative.
local function Begin(cells)
  if cells ~= paintedCells then Prepare(cells) end
  steps[1], steps[2] = { "plain", SHOWN }, { "negative", SHOWN }
end

-- Something over the game's window (the bar of an overlay) may cover part of the edge: a block that reaches it never
-- reads, and a long section never arrives. The app sees it and tells how many cells a block may take; false: all the edge.
local most

-- The blocks a section's text is cut in, as long as the edge holds, each ready to be encoded.
local function Cut(name, json, combat)
  version = version % 9999 + 1
  local parts, items, pos = {}, {}, 1
  local chunk = math.floor(math.min(RowCells(), most or math.huge) * 3 / 8) - RESERVED
  if chunk < 1 then return items end -- an edge of 109 cells or fewer holds no data: nothing to cut (a window being made or minimised)
  while pos <= #json do
    local stop = math.min(pos + chunk - 1, #json)
    -- Never cut a UTF-8 character: each chunk is decoded on its own.
    while stop < #json and stop > pos do
      local b = json:byte(stop + 1)
      if b >= 0x80 and b < 0xC0 then stop = stop - 1 else break end
    end
    parts[#parts + 1] = json:sub(pos, stop)
    pos = stop + 1
  end
  for i, part in ipairs(parts) do
    items[i] = { name = name, combat = combat, text = table.concat({ name, version, i, #parts, part }, US) }
  end
  return items
end
ns.Cut = Cut

local function Enqueue(s, json)
  for i = #queue, 1, -1 do
    if queue[i].name == s.name then table.remove(queue, i) end
  end
  for i, item in ipairs(Cut(s.name, json, s.combat)) do
    if s.first then table.insert(queue, i, item) else queue[#queue + 1] = item end
  end
end

-- Queues what a section built, if it changed or its refresh is due.
local function Built(s, value, now)
  if type(value) ~= "table" then return end
  local json = Json(value)
  if json ~= s.json or now >= (s.sentAt or 0) + (s.refresh or REFRESH) then
    s.json, s.sentAt = json, now
    Enqueue(s, json)
  end
end

-- A section marked spread has a long build: it yields where it can stop, and goes on one piece a
-- frame, its JSON in a frame of its own. The same data, a few frames later, and no frame pays it all.
-- Returns true when a piece of a long build ran: the frame has had its share of work.
local function Tick(now, combat)
  local busy = false
  for _, s in ipairs(SECTIONS) do
    if s.combat or not combat then
      if not s.work and now >= (s.nextAt or 0) then
        s.nextAt = now + s.period
        if s.idle and s.idle() then -- nothing to read now (no guide addon, no Questie): no build begun
        elseif s.spread then
          s.work = coroutine.create(function()
            local value = s.build()
            coroutine.yield()
            Built(s, value, GetTime())
          end)
        else
          local ok, value = pcall(s.build)
          if ok then Built(s, value, now) end
        end
      end
      if s.work then
        busy = true
        coroutine.resume(s.work) -- an error ends it, as pcall does for the others
        if coroutine.status(s.work) == "dead" then s.work = nil end
      end
    end
  end
  -- The lane works only while nothing of ours waits to be drawn: its work would hold the drawing back.
  return busy or (#queue == 0 and ns.Lane.Tick(now, combat))
end

-- The next block to draw: in combat, the first one allowed there. With none of ours waiting, one of the other addons'.
local function Next(combat)
  for i, item in ipairs(queue) do
    if item.combat or not combat then return table.remove(queue, i) end
  end
  if not combat then return ns.Lane.Take(GetTime()) end
end

-- The cells of the next block, if there is one.
local function Take(combat)
  local item = Next(combat)
  if not item then return end
  blockId = (blockId + 1) % 65536
  return Encode(blockId, item.text)
end

-- Everything is sent again, changed or not: asked for when someone new is reading the strip.
function ns.ResendAll()
  for _, s in ipairs(SECTIONS) do s.nextAt, s.json = 0, nil end
  ns.Lane.Reset()
end

-- The window changed size, or the strip its edge: the edge has another length and another pixel
-- scale. Blocks cut for the old one are dropped and everything is sent again, cut for the new one.
local cutFor -- the edge the blocks in the queue were cut for
local function Recut()
  sized, paintedCells = nil, nil
  queue, steps, ahead, timer = {}, {}, nil, 0
  ns.ResendAll()
end

ns.receivers.cells = function(value)
  value = Num(value)
  if value and value < 200 then value = nil end -- too few to hold anything: no app asks for them
  if value == most then return end
  most = value
  Recut()
end

local driver = CreateFrame("Frame")
driver:RegisterEvent("PLAYER_ENTERING_WORLD")
driver:RegisterEvent("DISPLAY_SIZE_CHANGED")
driver:RegisterEvent("PLAYER_LEAVING_WORLD")
-- Not in every client: one the game does not know is an error.
Try(driver.RegisterEvent, driver, "LOADING_SCREEN_ENABLED")
Try(driver.RegisterEvent, driver, "LOADING_SCREEN_DISABLED")
driver:SetScript("OnEvent", function(_, event)
  if event ~= "DISPLAY_SIZE_CHANGED" then Loading(event) end
  if event == "PLAYER_ENTERING_WORLD" then
    startAt = startAt or GetTime() + START_DELAY
    return
  end
  if event == "DISPLAY_SIZE_CHANGED" then Recut() end
end)
driver:SetScript("OnUpdate", function(_, elapsed)
  if ns.db.position ~= cutFor then -- the player moved the strip to another edge, which has another length
    if cutFor then Recut() end
    cutFor = ns.db.position
  end
  if strip and (ns.db.shield and true or false) ~= (shielded ~= nil) then Place() end -- turned on or off
  if not startAt then return end
  if ns.db.paused or ns.linkPaused then
    if not paused then
      paused, queue, steps, ahead, timer = true, {}, {}, nil, 0
      Show(nil)
      showing, shown = false, nil
    end
    return
  end
  if watching then
    local now = GetTime()
    if Covered() then coveredAt = now
    elseif now - scannedAt >= SCAN_EVERY then
      scannedAt = now
      if Over() then coveredAt = now end
    end
  end
  if paused then -- back on: nothing went out meanwhile, so everything is sent again
    paused = false
    ns.ResendAll()
  end
  local now = GetTime()
  if now < startAt then return end
  local combat = InCombatLockdown()
  local busy = Tick(now, combat) -- every frame: each section keeps its own period
  timer = timer - elapsed
  -- No frame both paints a long block and shows it: a look is painted out of sight, in a frame
  -- that shows nothing new, and comes on screen in a later one.
  if timer > 0 then
    if busy then return end
    if negativeDue and shown == "plain" then
      Paint("negative", negativeDue)
      negativeDue = nil
    elseif not ahead and #steps == 0 and shown ~= "plain" then
      ahead = Take(combat)
      if ahead then Prepare(ahead) end
    end
    return
  end
  if #steps == 0 then
    local cells = ahead
    ahead = nil
    if not cells and busy and #queue > 0 then return end
    local waited = cells ~= nil
    cells = cells or Take(combat)
    if cells and not waited and cells ~= paintedCells and shown ~= "plain" then
      -- What is on screen stays one frame more: an empty frame between blocks is a visible blink.
      Prepare(cells)
      ahead = cells
      return
    end
    if cells then Begin(cells) end
  end
  local step = table.remove(steps, 1)
  if step then
    if step[1] == "negative" and negativeDue then
      Paint("negative", negativeDue)
      negativeDue = nil
    end
    Show(step[1])
    showing, shown, timer = true, step[1], step[2]
  elseif showing then
    Rest()
    showing, shown = false, nil
  end
end)
