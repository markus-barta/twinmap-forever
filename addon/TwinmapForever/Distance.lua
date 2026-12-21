-- Inside a dungeon or a raid the game tells addons no place: the app finds it from the picture of
-- the minimap. The place is also found here, from the distance the game tells to a flight master that
-- is super-tracked: one flight master at a time, several in turn, each with its place in the world
-- (FlightMasters.lua), and the point where all those distances meet, height included. It goes with
-- the position (inst.far, Strip.lua): the app puts the arrow there, and writes it beside each picture
-- of the minimap it keeps for the participation programme.
--
-- The app's setting says whether it runs (the part "far" of the inbox, on unless the player turned it
-- off); an app from before the setting says nothing of it, and then it runs with the programme on, as
-- it did. It runs only while the addon hears the app: with no app to read the place, the player's
-- arrow is not hidden for nothing.
--
-- Super-tracking a flight master takes the game's arrow from what the player tracked: the arrow is
-- hidden while it runs and what was tracked is given back after. It stops for the rest of the
-- dungeon when the player tracks something else, and for the rest of the session when the game hides
-- the distance, a call fails, too few flight masters answer, or the distances never meet: the app then
-- has the minimap alone, as before, and the player is told nothing. Since Forever's build 71309 (5
-- December 2026) the game hides the distance inside instances: it is asked once before anything is
-- pinned, and when it is hidden the place is found instead from where the game draws its mark for the
-- pin on the screen (Locator.lua, adapted from MapUtils), under the same conditions, with the same arrow
-- hidden and the same things given back. That one stops for the session too when the game hides or
-- refuses what it reads, and then nothing of ours is told.
--
-- Other addons find the place too, and tell it: MapUtils and the other addons of D4KiR in the global
-- D4_InstancePos (read in MapUtils 1.10.8), Dungeon Maps Navigation through DungeonNavLocator (2.0.0).
-- Both now find it from where the game draws its arrow for the pin on the screen, not from the
-- distance. Only read here. Two addons super-tracking in turn spoil each other's
-- readings, so while theirs runs ours does not, and ours starts again when theirs ends. Meanwhile the
-- place theirs found is told in place of ours.
local _, ns = ...

local PIN = Enum and Enum.SuperTrackingMapPinType and Enum.SuperTrackingMapPinType.TaxiNode or 2
local SETTLE = 0.3 -- seconds after a switch before the distance is taken: the game is a few frames late
local GIVE_UP = 1.2 -- seconds with no new value: that flight master gives nothing
local RUN = 12 -- yards a second: a value that moved less than this since the switch may still be the old one
local CENSUS, ACTIVE = 12, 6 -- flight masters tried on the way in, and those then taken in turn
local KEEP = 2 -- seconds a distance stays in the place
local SOLVE_EVERY = 0.25
local FRESH = 1 -- seconds a place is told after it was found
local GOOD = 5 -- yards: a place whose distances miss it by more is not told
local LOST = 4 -- places in a row missing by more than GOOD: start again
local FAST = 40 -- yards a second: a faster move between two places is a jump, not a run
local TRIES = 5 -- places lost in a row (a census with none, or one lost soon after) before it gives up for the session
local HOLD = 30 -- seconds a place must hold for its loss to be a jump or a fall, not distances that never meet

local Try = ns.Try
local Locator = ns.Locator
local function Num(v) if type(v) == "number" and not (issecretvalue and issecretvalue(v)) and v == v then return v end end

local running, broken, yielded
local camera -- ours runs from the mark on the screen (Locator.lua), not from the distance
local census, active, pool, at
local node, switchedAt, stale
local last = {}
local fix, foundAt, misses, vx, vy = nil, 0, 0, 0, 0
local tries, since = 0, 0
local saved
local owed -- what the player tracked before, still to give back: the other locator took over while ours ran
local solveAt = 0

-- MapUtils' locator is at work.
local function MapUtilsRuns()
  local reg = D4_InstancePos
  local pos = type(reg) == "table" and reg.pos
  return type(pos) == "table" and pos.active == true
end

-- The locator of Dungeon Maps Navigation is at work: it tells so, and its place, through the functions
-- it gives other addons (DungeonNavLocator). Only called, nothing of it is copied.
local function DungeonNavRuns()
  local loc = DungeonNavLocator
  return type(loc) == "table" and type(loc.IsRunning) == "function" and type(loc.Get) == "function" and Try(loc.IsRunning) == true
end

-- Another addon's locator is at work: ours stays still, two super-tracking in turn spoil each other's distances.
local function Theirs()
  return MapUtilsRuns() or DungeonNavRuns()
end

-- The place MapUtils found, once it holds it for sure: north, west, height, how far off, its age in
-- seconds. Read from the fields it shares, as they are.
local function MapUtilsPlace()
  local f = D4_InstancePos.pos.fix
  if not (type(f) == "table" and f.valid == true and f.confirmed == true) then return end
  local x, y, z, r, t = Num(f.x), Num(f.y), Num(f.z), Num(f.residual), Num(f.time)
  if x and y and z and r and t then return x, y, z, r, math.max(0, GetTime() - t) end
end

-- The place Dungeon Maps Navigation found, once sure (it tells none before): north, west, height, how
-- unsure it is in yards, its age in seconds. Its x, y, z are the world's, as the flight masters' places.
local function DungeonNavPlace()
  local x, y, z, _, age, _, unsure = Try(DungeonNavLocator.Get)
  x, y, z, age, unsure = Num(x), Num(y), Num(z), Num(age), Num(unsure)
  if x and y and z and age and unsure then return x, y, z, unsure, math.max(0, age) end
end

-- 3x3 by Cramer's rule: m row by row, b the right side.
local function Solve3(m, b)
  local det = m[1] * (m[5] * m[9] - m[6] * m[8]) - m[2] * (m[4] * m[9] - m[6] * m[7]) + m[3] * (m[4] * m[8] - m[5] * m[7])
  if det == 0 or det ~= det then return end
  local function D(c1, c2, c3)
    return c1[1] * (c2[2] * c3[3] - c2[3] * c3[2]) - c2[1] * (c1[2] * c3[3] - c1[3] * c3[2]) + c3[1] * (c1[2] * c2[3] - c1[3] * c2[2])
  end
  local a, b2, c = { m[1], m[4], m[7] }, { m[2], m[5], m[8] }, { m[3], m[6], m[9] }
  return D(b, b2, c) / det, D(a, b, c) / det, D(a, b2, b) / det
end

-- Least squares on the differences of the squared distances: needs no place to start from.
local function Linear(list)
  local f = list[1]
  local k = f.x * f.x + f.y * f.y + f.z * f.z - f.d * f.d
  local m, b = { 0, 0, 0, 0, 0, 0, 0, 0, 0 }, { 0, 0, 0 }
  for i = 2, #list do
    local p = list[i]
    local r = { 2 * (p.x - f.x), 2 * (p.y - f.y), 2 * (p.z - f.z) }
    local c = p.x * p.x + p.y * p.y + p.z * p.z - p.d * p.d - k
    for a = 1, 3 do
      b[a] = b[a] + r[a] * c
      for q = 1, 3 do m[(a - 1) * 3 + q] = m[(a - 1) * 3 + q] + r[a] * r[q] end
    end
  end
  return Solve3(m, b)
end

-- Gauss-Newton on the distances themselves, from a place; with how far, on the average, they miss it.
local function Refine(x, y, z, list)
  for _ = 1, 5 do
    local m, b = { 0, 0, 0, 0, 0, 0, 0, 0, 0 }, { 0, 0, 0 }
    for _, p in ipairs(list) do
      local dx, dy, dz = x - p.x, y - p.y, z - p.z
      local r = math.sqrt(dx * dx + dy * dy + dz * dz)
      if r > 0 then
        local u = { dx / r, dy / r, dz / r }
        for a = 1, 3 do
          b[a] = b[a] - u[a] * (r - p.d)
          for q = 1, 3 do m[(a - 1) * 3 + q] = m[(a - 1) * 3 + q] + u[a] * u[q] end
        end
      end
    end
    local sx, sy, sz = Solve3(m, b)
    if not sx then break end
    x, y, z = x + sx, y + sy, z + sz
    if math.abs(sx) + math.abs(sy) + math.abs(sz) < 0.01 then break end
  end
  local sum = 0
  for _, p in ipairs(list) do sum = sum + (math.sqrt((x - p.x) ^ 2 + (y - p.y) ^ 2 + (z - p.z) ^ 2) - p.d) ^ 2 end
  return x, y, z, math.sqrt(sum / #list)
end

local function Place(list, from)
  if #list < 4 then return end
  if from then
    local x, y, z, miss = Refine(from.x, from.y, from.z, list)
    if miss <= GOOD then return x, y, z, miss end
  end
  -- No place to start from, or it led astray (a jump, a fall): from nothing.
  local x, y, z = Linear(list)
  if x then return Refine(x, y, z, list) end
end

-- The distances of the flight masters named, those not older than KEEP when now is given; on the way,
-- each moved by what the character ran since it was read, along the line from its flight master.
-- list.t: when the newest of them was read.
local function Distances(ids, now)
  local list = { t = 0 }
  for _, i in ipairs(ids) do
    local seen, n = last[i], ns.FLIGHT_MASTERS[i]
    if seen and (not now or now - seen.t <= KEEP) then
      local d = seen.d
      if now and fix then
        local dx, dy = fix.x - n[2], fix.y - n[3]
        local r = math.sqrt(dx * dx + dy * dy + (fix.z - n[4]) ^ 2)
        if r > 0 then d = d + (dx * vx + dy * vy) / r * (now - seen.t) end
      end
      list[#list + 1] = { x = n[2], y = n[3], z = n[4], d = d }
      list.t = math.max(list.t, seen.t)
    end
  end
  return list
end

-- Those that answered, the ACTIVE farthest apart as seen from the place: each next one the direction
-- farthest from those taken, starting from the one most above or below.
local function Spread(answered, from)
  local dirs = {}
  for _, i in ipairs(answered) do
    local n = ns.FLIGHT_MASTERS[i]
    local dx, dy, dz = n[2] - from.x, n[3] - from.y, n[4] - from.z
    local r = math.sqrt(dx * dx + dy * dy + dz * dz)
    if r > 0 then dirs[#dirs + 1] = { i = i, dx / r, dy / r, dz / r } end
  end
  table.sort(dirs, function(a, b) return math.abs(a[3]) > math.abs(b[3]) end)
  local chosen = { table.remove(dirs, 1) }
  while #chosen < ACTIVE and #dirs > 0 do
    local best, bestAt = -1, 1
    for k, d in ipairs(dirs) do
      local nearest = math.huge
      for _, c in ipairs(chosen) do nearest = math.min(nearest, (d[1] - c[1]) ^ 2 + (d[2] - c[2]) ^ 2 + (d[3] - c[3]) ^ 2) end
      if nearest > best then best, bestAt = nearest, k end
    end
    chosen[#chosen + 1] = table.remove(dirs, bestAt)
  end
  local ids = {}
  for _, c in ipairs(chosen) do ids[#ids + 1] = c.i end
  return ids
end

local function Hide(hidden)
  if SuperTrackedFrame then Try(SuperTrackedFrame.SetAlpha, SuperTrackedFrame, hidden and 0 or 1) end
end

-- What the player tracked before is tracked again.
local function GiveBack(what)
  if what.kind and what.id then Try(C_SuperTrack.SetSuperTrackedMapPin, what.kind, what.id) end
  if what.waypoint then Try(C_SuperTrack.SetSuperTrackedUserWaypoint, true) end
  if what.quest and what.quest ~= 0 then Try(C_SuperTrack.SetSuperTrackedQuestID, what.quest) end
end

-- chosen: the player chose what to track meanwhile, and that stays as it is.
local function Stop(chosen)
  if not running then return end
  running, fix, node = false, nil, nil
  if chosen == true then
    saved = nil
    return Hide(false)
  end
  Try(C_SuperTrack.ClearSuperTrackedMapPin)
  if saved then GiveBack(saved) end
  saved = nil
  Hide(false)
end

-- The other locator started while ours ran: the pin is its own now and is left as it is. It took our
-- flight master for what the player tracked, and gives that back when it ends: what the player
-- really tracked is owed until then (Settle).
local function HandOver()
  running, fix, node = false, nil, nil
  owed, saved = saved, nil
  Hide(false)
end

-- The other locator ended. A flight master of ours left tracked is the one it gave back in the
-- player's place, and nothing tracked is what it leaves when it saved nothing: what is owed is
-- tracked again. Anything else is the player's choice meanwhile, and stays.
local function Settle()
  local kind, id = Try(C_SuperTrack.GetSuperTrackedMapPin)
  local stray = Locator.Ours(kind, id)
  local quest = Num(Try(C_SuperTrack.GetSuperTrackedQuestID))
  local nothing = kind == nil and not (quest and quest ~= 0) and Try(C_SuperTrack.IsSuperTrackingUserWaypoint) ~= true
  if stray then Try(C_SuperTrack.ClearSuperTrackedMapPin) end
  if stray or nothing then GiveBack(owed) end
  owed = nil
end

local function Switch(now)
  node = census and census[at] or active[at]
  stale = Num(Try(C_Navigation.GetDistance)) or 0
  if not pcall(C_SuperTrack.SetSuperTrackedMapPin, PIN, ns.FLIGHT_MASTERS[node][1]) then
    broken = true
    return Stop()
  end
  switchedAt = now
end

-- On the way in, or after losing the place: the first CENSUS flight masters (then the others, in
-- their order) one after the other, from nothing.
local function Begin(now)
  census, active, pool, at, last, fix, misses = {}, nil, {}, 1, {}, nil, 0
  for i = 1, #ns.FLIGHT_MASTERS do
    if i <= CENSUS then census[#census + 1] = i else pool[#pool + 1] = i end
  end
  Switch(now)
end

-- No place, or the place lost: from nothing again, unless that keeps happening.
local function Lost(now)
  tries = tries + 1
  if tries >= TRIES then
    broken = true -- the game gives too little here: nothing more this session
    return Stop()
  end
  Begin(now)
end

local function Next(now)
  if census then
    if at < #census then
      at = at + 1
      return Switch(now)
    end
    local answered = {}
    for _, i in ipairs(census) do if last[i] then answered[#answered + 1] = i end end
    local list = Distances(answered)
    local x, y, z, miss = Place(list)
    -- The distances of a census are a few seconds apart: a character running meanwhile misses more.
    if not x or miss > 3 * GOOD then return Lost(now) end
    fix, foundAt, since, census, at = { x = x, y = y, z = z, r = miss, t = list.t }, now, now, nil, 0
    active = Spread(answered, fix)
    for _, i in ipairs(answered) do
      local taken = false
      for _, a in ipairs(active) do taken = taken or a == i end
      if not taken then table.insert(pool, 1, i) end
    end
  end
  at = at % #active + 1
  Switch(now)
end

-- Whether what the game tracks is still ours: the player may have chosen a quest or a pin meanwhile.
local function StillOurs()
  local kind, id = Try(C_SuperTrack.GetSuperTrackedMapPin)
  if camera then
    if kind ~= nil and not Locator.Ours(kind, id) then return false end
  elseif kind ~= nil and not (kind == PIN and id == ns.FLIGHT_MASTERS[node][1]) then
    return false
  end
  local quest = Num(Try(C_SuperTrack.GetSuperTrackedQuestID))
  return not (quest and quest ~= 0 and quest ~= (saved and saved.quest))
end

local function Read(now)
  if not StillOurs() then
    yielded = select(3, ns.Instance())
    return Stop(true)
  end
  local ok, d = pcall(C_Navigation.GetDistance)
  if not ok or (issecretvalue and issecretvalue(d)) then
    broken = true
    return Stop()
  end
  d = Num(d)
  local waited = now - switchedAt
  local fresh = d and d > 0 and math.abs(d - stale) > 0.5 + RUN * waited
  -- With a place, the distance expected from it: a value near it is the new one as soon as it comes,
  -- so a round of the flight masters takes a few frames each instead of SETTLE.
  local near = false
  if fresh and fix and not census then
    local n, ahead = ns.FLIGHT_MASTERS[node], now - foundAt
    local expected = math.sqrt((fix.x + vx * ahead - n[2]) ^ 2 + (fix.y + vy * ahead - n[3]) ^ 2 + (fix.z - n[4]) ^ 2)
    near = math.abs(d - expected) <= 3 + 2 * fix.r + 15 * ahead
  end
  if fresh and (near or waited >= SETTLE) then
    last[node] = { d = d, t = now }
    Next(now)
  elseif waited >= GIVE_UP then
    -- No answer: in turn, its place goes to the next one not yet tried.
    if active and #pool > 0 then
      table.insert(pool, active[at])
      active[at] = table.remove(pool, 1)
    end
    Next(now)
  end
end

local function Solve(now)
  if census or now - solveAt < SOLVE_EVERY then return end
  solveAt = now
  local list = Distances(active, now)
  local x, y, z, miss = Place(list, fix)
  if not x or miss > GOOD then
    misses = misses + 1
    if misses < LOST then return end
    if now - since >= HOLD then tries = 0 end -- a place that held a while, lost to a jump or a fall
    return Lost(now)
  end
  if fix and now > foundAt then
    local sx, sy = (x - fix.x) / (now - foundAt), (y - fix.y) / (now - foundAt)
    if math.sqrt(sx * sx + sy * sy) > FAST then sx, sy = 0, 0 end
    vx, vy = (vx + sx) / 2, (vy + sy) / 2
  end
  fix, foundAt, misses = { x = x, y = y, z = z, r = miss, t = list.t }, now, 0
end

-- Waypoint UI redraws its waypoint at every change of what is super-tracked: switched a few times a
-- second, the game's tooltip closed as soon as it opened (a player's report, Waypoint UI 1.7). With it
-- loaded the locator does not run.
local function WaypointUI()
  return C_AddOns and Try(C_AddOns.IsAddOnLoaded, "WaypointUI") == true
end

-- The app's setting: the part "far", true for on and anything else (false, 0) for off. Without it, an
-- app from before the setting: with the programme on, as then.
local function Parts()
  local inbox = ns.db and ns.db.inbox
  return type(inbox) == "table" and type(inbox.parts) == "table" and inbox.parts or {}
end
local function Allowed()
  local far = Parts().far
  if far == nil then return Parts().log == true end
  return far == true
end

-- The app reads the strip: the inbox is read (what /twinmap tells), the app said lately it is open, and
-- neither the player nor the app paused the strip. The fonts stay in the game's folder when the app
-- closes, so the inbox alone is read just the same: the app tells its clock (the part "alive", seconds
-- since 1970, the same PC's) at its start and every minute. An app from before it says nothing of it.
local ALIVE_AHEAD, ALIVE_FOR = 60, 180 -- seconds the app's word may be ahead of our clock, and behind it
local function HearsApp()
  if ns.signal ~= "reading" or ns.db.paused or ns.linkPaused then return false end
  local alive = Parts().alive
  if alive == nil then return true end
  local now = Num(Try(time))
  return Num(alive) ~= nil and now ~= nil and now - alive >= -ALIVE_AHEAD and now - alive <= ALIVE_FOR
end

ns.AppRuns = HearsApp -- Lane.lua: nothing of the other addons goes out to nobody

local function Wanted()
  if broken or not Allowed() or not HearsApp() or not ns.FLIGHT_MASTERS or WaypointUI() then return false end
  if not (C_SuperTrack and C_SuperTrack.SetSuperTrackedMapPin and C_Navigation and (C_Navigation.GetDistance or C_Navigation.GetFrame)) then return false end
  local _, kind, map = ns.Instance()
  if kind ~= "party" and kind ~= "raid" then
    yielded = nil
    return false
  end
  return map ~= yielded and not Theirs() and Num((Try(UnitPosition, "player"))) == nil
end

local function Start(now)
  -- The game hides the distance inside instances since Forever's build 71309: asked once before anything
  -- is pinned, and then the mark on the screen is asked the same way, so that what the player tracks is
  -- not touched for nothing. Only a distance the game tells keeps the flight masters' way: with nothing
  -- tracked there is none to hide, and the game answers a plain 0 or nothing.
  local ok, d = false, nil
  if C_Navigation.GetDistance then ok, d = pcall(C_Navigation.GetDistance) end
  camera = not (ok and Num(d) and d > 0)
  if camera and not Locator.Ready() then
    broken = true
    return
  end
  running, vx, vy, tries = true, 0, 0, 0
  saved = {}
  saved.quest = Num(Try(C_SuperTrack.GetSuperTrackedQuestID))
  saved.waypoint = Try(C_SuperTrack.IsSuperTrackingUserWaypoint) == true
  saved.kind, saved.id = Try(C_SuperTrack.GetSuperTrackedMapPin)
  if not camera then return Begin(now) end
  -- The mark goes to the quest or the waypoint tracked before a map pin: those are let go meanwhile, as
  -- MapUtils does, and given back after.
  if C_SuperTrack.ClearAllSuperTracked then
    Try(C_SuperTrack.ClearAllSuperTracked)
  else
    Try(C_SuperTrack.SetSuperTrackedUserWaypoint, false)
    Try(C_SuperTrack.SetSuperTrackedQuestID, 0)
  end
  if Locator.Begin(now) == "broken" then
    broken = true
    Stop()
  end
end

-- A frame of ours from the mark on the screen: over for the dungeon when the player tracked something
-- else or no place came for a minute, for the session when the game hid or refused what it reads.
local function Look(now)
  if not StillOurs() then
    yielded = select(3, ns.Instance())
    return Stop(true)
  end
  local what = Locator.Step(now)
  if what == "idle" then yielded = select(3, ns.Instance()) end
  if what == "broken" then broken = true end
  if what then Stop() end
end

local sinceLook = 1
local frame = CreateFrame("Frame")
frame:SetScript("OnUpdate", function(_, elapsed)
  sinceLook = sinceLook + elapsed
  if sinceLook < 1 and not running then return end -- the game is asked nothing between two looks
  local now = GetTime()
  -- Looked at every frame while ours runs: a pin of theirs must not be read as the player's choice.
  if running and Theirs() then HandOver() end
  if sinceLook >= 1 then
    sinceLook = 0
    if owed and not Theirs() then Settle() end
    local wanted = Wanted()
    if wanted and not running then Start(now) elseif running and not wanted then Stop() end
  end
  if not running then return end
  Hide(true)
  if camera then return Look(now) end
  Read(now)
  if running then Solve(now) end
end)
frame:RegisterEvent("PLAYER_LOGOUT")
frame:SetScript("OnEvent", function() Stop() end)

-- The place found from the distances, while fresh and sure: north, west and height in yards of the
-- instance, how far the distances miss it on the average, and its age in seconds (since the newest
-- distance in it was read: where the game tells the same distances a while, the place ages). Found from
-- the mark on the screen (Locator.lua): the same, with how far off it may be in yards (Locator.Place),
-- and its age since the last pose. Then "m" when
-- MapUtils found it, "n" when Dungeon Maps Navigation did, each with how sure it is as that addon says it.
-- nil otherwise. Theirs only for an app that has the setting, which knows it for theirs: an older one would
-- take it for ours.
function ns.Far()
  if Theirs() then
    if Parts().far ~= true then return end
    if MapUtilsRuns() then
      local x, y, z, r, age = MapUtilsPlace()
      if x then return x, y, z, r, age, "m" end
    end
    if DungeonNavRuns() then
      local x, y, z, r, age = DungeonNavPlace()
      if x then return x, y, z, r, age, "n" end
    end
    return
  end
  local now = GetTime()
  if running and camera then
    local x, y, z, r, age = Locator.Place(now)
    if x and age <= FRESH then return x, y, z, r, age end
    return
  end
  if not (running and fix and not census) then return end
  if now - foundAt <= FRESH then return fix.x, fix.y, fix.z, fix.r, now - fix.t end
end
