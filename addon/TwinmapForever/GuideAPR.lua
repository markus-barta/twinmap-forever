-- The guide of Azeroth Pilot Reloaded (APR), read from its insides: the route open is APR.ActiveRoute, its steps
-- APR:GetRouteSteps (raw data: PickUp, Done, Qpart, Waypoint, Coord in world yards), the step on APRData[APR.PlayerID]
-- [route] (written only by APR:SetRouteProgress), the steps its quest list shows those of APR:StepFilterQoL, numbered
-- in order, their text from APR:GetStepString and the quest names from APR:GetQuestTitle, as its window. Names read in
-- APR 7.8.1 (RouteManager.lua, StepUtils.lua, StepTransitions.lua, QuestOrderListRows.lua) and in the game with
-- M14-F1's probe. No code of APR is copied here.
local _, ns = ...

local Try, Num = ns.Try, ns.Num
local Text = ns.GuideText

-- Every field the reader uses: one missing and the guide is not read.
local NEEDED = {
  { "APRData", function() return APRData end, "table" },
  { "APR.RouteQuestStepList", function() return APR.RouteQuestStepList end, "table" },
  { "APR.GetRouteSteps", function() return APR.GetRouteSteps end, "function" },
  { "APR.GetStepString", function() return APR.GetStepString end, "function" },
  { "APR.GetStepCoord", function() return APR.GetStepCoord end, "function" },
  { "APR.StepFilterQoL", function() return APR.StepFilterQoL end, "function" },
  { "APR.SetRouteProgress", function() return APR.SetRouteProgress end, "function" },
}

local function Progress()
  local d = type(APRData) == "table" and APRData[APR.PlayerID]
  local route = APR.ActiveRoute
  return type(d) == "table" and type(route) == "string" and Num(d[route]) or nil
end

local function Steps()
  local route = APR.ActiveRoute
  if type(route) ~= "string" or route == "" or not Progress() then return nil end
  local steps = Try(APR.GetRouteSteps, APR, route)
  return type(steps) == "table" and #steps > 0 and steps or nil
end

-- The quests of a step, each with the kind of its line, as the window lists them under the step's text.
local function Quests(s)
  local out = {}
  for _, q in ipairs(type(s.PickUp) == "table" and s.PickUp or {}) do out[#out + 1] = { "accept", q } end
  for _, q in ipairs(type(s.Done) == "table" and s.Done or {}) do out[#out + 1] = { "turnin", q } end
  for q, parts in pairs(type(s.Qpart) == "table" and s.Qpart or type(s.QpartPart) == "table" and s.QpartPart or {}) do
    out[#out + 1] = { "kill", tonumber(q), type(parts) == "table" and #parts == 1 and Num(parts[1]) or nil }
  end
  if Num(s.DropQuest) then out[#out + 1] = { "accept", s.DropQuest } end
  return out
end

local function QuestName(q)
  return Text(Try(APR.GetQuestTitle, APR, q)) or Text(Try(C_QuestLog and C_QuestLog.GetTitleForQuestID, q)) or ("#" .. q)
end

-- What a step asks, for the arrow's sign when it has no quest.
local function Kind(s)
  local q = Quests(s)[1]
  if q then return q[1] end
  if s.Waypoint or s.GetFP or s.UseFlightPath then return "go" end
  if s.SetHS or s.UseHS then return "hearth" end
  if s.LearnSkill or s.LearnProfession then return "train" end
  if s.BuyMerchant or s.SellItems then return "vendor" end
  if s.UseItem or s.UseSpell then return "use" end
  if s.Grind then return "kill" end
end

-- APR keeps a place as the game's world yards, { x = west, y = north }: on its map, 0 to 1.
local continents = {}
local function At(s)
  local coord, m = Try(APR.GetStepCoord, APR, s)
  if type(coord) ~= "table" or not Num(coord.x) or not Num(coord.y) or not Num(m) or not C_Map.GetMapPosFromWorldPos then return nil end
  if continents[m] == nil then continents[m] = Try(C_Map.GetWorldPosFromMapPos, m, CreateVector2D(0.5, 0.5)) or false end
  local pos = continents[m] and select(2, Try(C_Map.GetMapPosFromWorldPos, continents[m], CreateVector2D(coord.y, coord.x), m))
  if not pos then return nil end
  local x, y = pos:GetXY()
  return { map = m, x = math.floor(x * 10000 + 0.5) / 10000, y = math.floor(y * 10000 + 0.5) / 10000 }
end

-- The steps shown when the guide was read, by APR's index: those its window shows, and the step on.
local shown = {}

local function Done(kind, q, part)
  local log = C_QuestLog or {}
  if Try(log.IsQuestFlaggedCompleted, q) then return 1 end
  if kind == "accept" and Try(log.IsOnQuest, q) then return 1 end
  if kind == "kill" and part then
    local o = Try(log.GetQuestObjectives, q)
    o = type(o) == "table" and o[part]
    if type(o) == "table" then return o.finished and 1 or 0, Num(o.numFulfilled), Num(o.numRequired) end
  end
  return 0
end

ns.GuideSource({
  name = "APR",
  present = function() return type(APR) == "table" end,
  version = function() return type(APR.version) == "string" and (APR.version:gsub("^v", "")) or nil end,
  missing = function()
    local out = {}
    for _, need in ipairs(NEEDED) do
      if type(Try(need[2])) ~= need[3] then out[#out + 1] = need[1] end
    end
    return out
  end,
  watch = function(changed)
    -- APR:SetRouteProgress is the one writer of the step on; another route is ActivateRoute. A quest name loaded late
    -- and a level gained (steps shown or not) read the guide again.
    Try(hooksecurefunc, APR, "SetRouteProgress", function() changed("live") end)
    if type(APR.ActivateRoute) == "function" then Try(hooksecurefunc, APR, "ActivateRoute", function() changed("guide") end) end
    if type(APR.OnQuestTitleLoaded) == "function" then Try(hooksecurefunc, APR, "OnQuestTitleLoaded", function() changed("guide") end) end
    local f = CreateFrame("Frame")
    f:RegisterEvent("PLAYER_LEVEL_UP")
    f:SetScript("OnEvent", function() changed("guide") end)
  end,
  guide = function()
    local steps = Steps()
    if not steps then return nil end
    local on = Progress()
    shown = {}
    local list = {}
    for i, s in ipairs(steps) do
      if i == on or Try(APR.StepFilterQoL, APR, s) then
        shown[#shown + 1] = i
        list[#list + 1] = { i = i, n = #shown }
      end
    end
    local route = APR.ActiveRoute
    local r = APR.RouteQuestStepList[route]
    return { id = route, title = Text(type(r) == "table" and r.label) or route, steps = list }
  end,
  step = function(e)
    local s = Steps()[e.i]
    local lines = {}
    for _, q in ipairs(Quests(s)) do lines[#lines + 1] = { kind = q[1], text = QuestName(q[2]), quest = q[2] } end
    local title = Text(Try(APR.GetStepString, APR, s))
    return { n = e.n, title = title and title:gsub(":$", "") or ("#" .. e.n), lines = lines, place = At(s) }
  end,
  live = function()
    local steps = Steps()
    if not steps then return nil end
    local on = Progress()
    local st, ln, cur, ahead = {}, {}, nil, 0
    for n, i in ipairs(shown) do
      local state = i < on and "done" or i == on and "current" or "next"
      st[n] = state
      if state == "current" then cur = n end
      -- The step on and the three after it: their quests as they stand.
      if steps[i] and (state == "current" or (cur and ahead < 3)) then
        if state == "next" then ahead = ahead + 1 end
        local now = {}
        for _, q in ipairs(Quests(steps[i])) do
          local d, have, need = Done(q[1], q[2], q[3])
          now[#now + 1] = { done = d == 1, progress = need and { have or 0, need } }
        end
        ln[n] = now
      end
    end
    local out = { current = cur, states = st, lines = ln }
    -- APR's arrow goes to the step on.
    local s = steps[on]
    local p = s and At(s)
    if p then
      local title = Text(Try(APR.GetStepString, APR, s))
      p.label = title and title:gsub(":$", "")
      p.kind = Kind(s)
      local q = Quests(s)[1]
      p.quest = q and q[2]
      out.target = p
    end
    return out
  end,
  can = function(c)
    local name = ({ prev = "PreviousQuestStep", skip = "SkipQuestStep" })[c]
    return name ~= nil and type(APR[name]) == "function"
  end,
  -- Only back and skip: APR has no call to go to a step, and another route is chosen by its own path (M14-F1).
  commands = {
    prev = function() return APR:PreviousQuestStep() end,
    skip = function() return APR:SkipQuestStep() end,
  },
})
