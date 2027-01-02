-- PathLab, when the player has it and not Shortest Path Forever (with both, Shortest Path guides): the point Twinmap
-- follows, which on a route is the stop it is at, is given to PathLab as its goal, and the way PathLab finds there, or to
-- a goal of its own, is told to the app, which draws that way in place of its own. Only its public API is used, the
-- table PathlabAPI, from version 3 on (PathLab 3.6.0): SetGoal, ClearGoal, GetGoal, GetRoute and Subscribe.
-- PathLab draws its line and has an arrow of its own: ours hides while it leads to our goal. A goal is given once: one the
-- player clears in PathLab, or puts another in place of, is not given again, and our arrow comes back. Where PathLab
-- takes no goal (it is turned off, it has no data for the place) or finds no way, Twinmap's own journey comes back, as if
-- PathLab were not there (Trip.lua): the app, told { free = true }, plans it.
--
-- Section "journey", the one of Shortest Path (ShortestPath.lua), with its legs told by what they are and not by words, which
-- the app writes: { way = the goal's number, owner, name, m, x, y, left, legs = { { mode, s, wait, to, text } } }.
-- Section "journeyway", the line, told apart because it is long and seldom changes: { way = the same number, legs =
-- { { m = mode, c = continent, d = the continent a ride ends on when it is another, p = { x, y, then the steps from each
-- point to the next } } } }, in whole yards of the world, x north and y west.
local _, ns = ...

local OWNER = "Twinmap"
local VERSION = 3    -- of PathlabAPI: the first with an owner, a state and notices
local SYNC = 1       -- seconds between two looks
local LEGS, WAYS = 20, 60 -- legs told at most, and pieces of the line: a flight is one for each place it passes
local POINTS = 600   -- points of the line at most: thinned more until they are no more than these
local WALK_OFF, RIDE_OFF = 2, 20 -- yards the line may be off once thinned (WALK_OFF and RIDE_OFF of trip.ts)
-- PathLab tells a ship and a zeppelin with one word. Where the zeppelins stop, in its names; no ship does.
local ZEPPELINS = { "^Orgrimmar", "^Undercity", "^Grom'gol", "^Dalaran", "^Valanaar", "^Thunder Bluff" }

local Num, Str = ns.Num, ns.Str

local function Api()
  if ns.HasShortestPath() then return end
  local api = PathlabAPI
  if type(api) == "table" and (Num(api.version) or 0) >= VERSION then return api end
end

---------------------------------------------------------------------------
-- The goal
---------------------------------------------------------------------------

local given   -- what PathLab was last given: { target = the point followed, id = its goal, over = that goal is no more }
local refused -- PathLab took no goal for the point followed
local goal    -- the goal PathLab is on, whoever gave it, as last looked at
local changed = true -- the line is another one: read it again

local function Ours() return given and not given.over and goal and goal.id == given.id end
local function Stuck() return refused or Ours() and goal.state == "noway" end

-- PathLab guides to the point followed: our arrow hides (Arrow.lua).
function ns.PathLabGuides() return Api() and Ours() and goal.state ~= "noway" or false end
-- The way is PathLab's to draw: the journey of the app is not drawn (Trip.lua).
function ns.PathLabLeads() return Api() and not Stuck() or false end

local function Heard(event, id)
  changed = true
  if event == "route" or not (given and given.id == id) then return end
  given.over = true
  if event ~= "arrived" or ns.Target() ~= given.target then return end
  -- There, by the distance the player chose in PathLab: what Twinmap follows is done too.
  if given.target == ns.PinFollowed() then return ns.Forget() end
  local _, index = ns.RouteAt()
  ns.RouteReached(index + 1)
end

local function Let(api)
  if given and not given.over then api.ClearGoal(given.id) end
  given = nil
end

local heard -- the API whose notices are heard
local function Sync()
  local api = Api()
  if not (ns.db and api) then
    given, refused, goal = nil, nil, nil
    return
  end
  if heard ~= api then
    heard = api
    api.Subscribe(function(event, id) pcall(Heard, event, id) end)
  end
  local target = ns.Target()
  if not target then
    Let(api)
    refused = nil
  elseif not given or given.target ~= target then
    local ok, id = api.SetGoal(target.m, target.x, target.y, target.name, { owner = OWNER })
    if ok == true and Num(id) then
      given, refused = { target = target, id = id }, nil
    else
      Let(api) -- the point before is not where the player goes now
      refused = true
    end
  end
  goal = api.GetGoal()
  if type(goal) ~= "table" or not Num(goal.id) then goal = nil end
end

---------------------------------------------------------------------------
-- The journey, for the app
---------------------------------------------------------------------------

-- In steps of 5 seconds: a walk must not send the strip a block every second.
local function Five(v) return math.floor((Num(v) or 0) / 5 + 0.5) * 5 end

local function Mode(step)
  if step.kind ~= "transport" then return Str(step.kind) end
  for _, name in ipairs(ZEPPELINS) do
    if (Str(step.from) or ""):find(name) or (Str(step.to) or ""):find(name) then return "zeppelin" end
  end
  return "boat"
end

local function Legs(steps)
  local legs = {}
  for i, step in ipairs(steps) do
    if i > LEGS then break end
    local nextStep = steps[i + 1]
    legs[i] = { mode = Mode(step), s = Five(step.seconds), wait = Num(step.waitSeconds) and Five(step.waitSeconds), text = ns.Words(step.name),
      -- A walk leads to where the next ride is taken; the last one to the goal, which the app knows.
      to = ns.Words(step.kind == "walk" and nextStep and nextStep.from or step.to) }
  end
  return legs
end

-- Fewer points, none more than so many yards off the line (Douglas and Peucker), from the i-th to the last, without the i-th.
local function Thin(points, i, last, off, out)
  local a, b = points[i], points[last]
  local dx, dy = b.x - a.x, b.y - a.y
  local length = math.sqrt(dx * dx + dy * dy)
  local far, at = 0, nil
  for k = i + 1, last - 1 do
    local p = points[k]
    local d = length > 0 and math.abs(dx * (a.y - p.y) - (a.x - p.x) * dy) / length or math.sqrt((p.x - a.x) ^ 2 + (p.y - a.y) ^ 2)
    if d > far then far, at = d, k end
  end
  if far > off then
    Thin(points, i, at, off, out)
    Thin(points, at, last, off, out)
  else
    out[#out + 1] = b
  end
end

local function Round(v) return math.floor(v + 0.5) end

-- The line of PathLab's route, each ride with the mode of its step. The route tells a ride only as a ride, in as many pieces as it is
-- drawn in: the rides with no walk between them are one run, and the runs come in the order of the steps.
local function Way(route, steps)
  local runs, after = {}, "walk"
  for _, step in ipairs(steps) do
    if step.kind ~= "walk" and step.kind ~= "teleport" and (after == "walk" or after == "teleport") then runs[#runs + 1] = Mode(step) end
    after = step.kind
  end
  for thicker = 0, 6 do
    local legs, count, run, riding = {}, 0, 0, false
    for _, leg in ipairs(route) do
      local points = leg.points
      -- later: on from the goal, to the steps after it of the guide PathLab follows.
      if #legs < WAYS and not leg.later and Num(leg.map) and type(points) == "table" and #points > 1 then
        local ride = leg.kind == "ride"
        if ride and not riding then run = run + 1 end
        riding = ride
        local kept = { points[1] }
        Thin(points, 1, #points, (ride and RIDE_OFF or WALK_OFF) * 2 ^ thicker, kept)
        count = count + #kept
        local p, x, y = {}, 0, 0
        for _, point in ipairs(kept) do
          local nx, ny = Round(point.x), Round(point.y)
          p[#p + 1], p[#p + 2] = nx - x, ny - y
          x, y = nx, ny
        end
        -- ponytail: by the order alone; a walk of a step under a second, which PathLab leaves out of the steps, would shift the colours.
        legs[#legs + 1] = { m = ride and (runs[run] or runs[#runs] or "flight") or "walk", c = leg.map, d = Num(leg.endMap), p = p }
      end
    end
    if count <= POINTS or thicker == 6 then return legs end
  end
end

-- Where the goal is, as the game names the place: a map and percent of it; in a dungeon, where the line ends.
local function Place(way)
  if Ours() then return given.target.m, given.target.x * 100, given.target.y * 100 end
  local c, x, y = Num(goal.map), Num(goal.x), Num(goal.y)
  local m, pos
  if c and x and y then m, pos = ns.Try(C_Map.GetMapPosFromWorldPos, c, CreateVector2D(x, y)) end
  local last = way and way[#way]
  if not pos and last then
    x, y = 0, 0
    for i = 1, #last.p, 2 do x, y = x + last.p[i], y + last.p[i + 1] end
    m, pos = ns.Try(C_Map.GetMapPosFromWorldPos, last.d or last.c, CreateVector2D(x, y))
  end
  if not (Num(m) and pos) then return end
  local px, py = pos:GetXY()
  return m, px * 100, py * 100
end

-- On a ride PathLab tells no steps until the landing: what was told stays, without the walk to where the ride was taken.
local function Aboard(legs, mode)
  while legs[1] and legs[1][mode] == "walk" do table.remove(legs, 1) end
end

local told        -- what the app was told of the goal PathLab is on: { id, journey, way }
local spoke = false -- a journey was told since the login: the app must hear it end

local function Tell()
  if not Api() or Stuck() then
    told = nil
    return Api() and { free = true }
  end
  if not goal or goal.state == "noway" or goal.state == "arrived" then
    told = nil
    return spoke and {} or nil
  end
  spoke = true
  if told and told.id ~= goal.id then told = nil end
  if goal.state ~= "route" then return told and told.journey or { loading = true } end -- worked out again: the one told stays meanwhile
  local steps = type(goal.steps) == "table" and goal.steps
  if steps or not told then
    if not told or changed then
      changed = false
      local route = PathlabAPI.GetRoute()
      told = { id = goal.id, way = type(route) == "table" and Way(route, steps or {}) or {} }
    end
    -- A source in words ("the pin of the map") names no addon.
    local from = Str(goal.owner) or Str(goal.source)
    local m, x, y = Place(told.way)
    told.journey = { way = goal.id, owner = from and not from:find(" ") and ns.Words(from) or nil, name = ns.Words(goal.title), m = m, x = x, y = y,
      legs = Legs(steps or {}), left = Five(goal.seconds) }
  else
    Aboard(told.journey.legs, "mode")
    Aboard(told.way, "m")
    told.journey.left = Five(goal.seconds)
  end
  return told.journey
end

ns.sections[#ns.sections + 1] = { name = "journey", period = 2, build = Tell }
ns.sections[#ns.sections + 1] = { name = "journeyway", period = 2, build = function()
  if told and told.way then return { way = told.id, legs = told.way } end
end }

local since = 0
local frame = CreateFrame("Frame")
frame:SetScript("OnUpdate", function(_, elapsed)
  since = since + elapsed
  if since < SYNC then return end
  since = 0
  local ok, err = pcall(Sync)
  if not ok then goal, ns.pathLabError = nil, err end
end)
