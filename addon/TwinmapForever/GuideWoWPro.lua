-- The guide of WoW-Pro (CC BY-NC-ND: only read live, nothing of it copied), through the global WoWPro: the guide open is
-- WoWProDB.char.currentguide once WoWPro.GuideLoaded, its steps the parallel arrays 1..WoWPro.stepcount action, step
-- (the name), note, QID, map (the place as text, "48.15,42.95;49,41" or "PLAYER"), zone (a uiMap or a name, through
-- WoWPro:ValidZone), sticky; done and skipped in WoWProCharDB.Guide[GID].completion and .skipped, the step on
-- WoWPro.ActiveStep. Its only arrow on Forever is TomTom's, put there with from = "WoWPro". Names read in
-- WoWPro_Parser.lua, WoWPro_Broker.lua and WoWPro_Mapping.lua of WoW-Pro 2026.11.21.A, and in the game with M14-F1's
-- probe. From outside only its skip works (M14-F1).
local _, ns = ...

local function W() return WoWPro end
local Try = ns.Try
local Text = ns.GuideText

-- What each action of WoW-Pro is called in the app.
local KINDS = { A = "accept", T = "turnin", C = "kill", K = "kill", l = "collect", U = "use", ["="] = "train",
  r = "vendor", B = "vendor", R = "go", F = "go", b = "go", f = "talk", H = "hearth", h = "hearth", N = "note",
  L = "note", D = "note" }

local function GID() return WoWProDB and WoWProDB.char and WoWProDB.char.currentguide end
local function Open() return GID() and W().GuideLoaded and W().Guides[GID()] and GID() or nil end
local function Count() return Open() and W().stepcount or 0 end
local function Char() return WoWProCharDB.Guide[GID()] or {} end

-- Every field the reader uses: one missing and the guide is not read. The steps only with a guide open: WoW-Pro
-- fills them when it loads one.
local NEEDED = {
  { "Guides", function() return W().Guides end, "table" },
  { "ValidZone", function() return W().ValidZone end, "function" },
  { "WoWProDB.char", function() return WoWProDB.char end, "table" },
  { "WoWProCharDB.Guide", function() return WoWProCharDB.Guide end, "table" },
}
local NEEDED_OPEN = {
  { "stepcount", function() return W().stepcount end, "number" },
  { "ActiveStep", function() return W().ActiveStep end, "number" },
  { "action", function() return W().action end, "table" },
  { "step", function() return W().step end, "table" },
  { "note", function() return W().note end, "table" },
  { "QID", function() return W().QID end, "table" },
  { "map", function() return W().map end, "table" },
  { "zone", function() return W().zone end, "table" },
  { "sticky", function() return W().sticky end, "table" },
}

-- A text of the guide as its window shows it: its own markup ([color=FF0000]..[/color], [item=..]) through WoW-Pro,
-- then without the game's codes.
local function Plain(s)
  if type(s) ~= "string" then return nil end
  s = Try(W().ExpandMarkup, s) or s
  return Text((s:gsub("\\n", " "):gsub("%[/?color[^%]]*%]", "")))
end

-- Where a step goes: the first place of its map column (percent), on its zone, else the guide's. "PLAYER" goes nowhere.
local function At(i)
  local x, y = tostring(W().map[i] or ""):match("^%s*([%d.]+)%s*,%s*([%d.]+)")
  x, y = tonumber(x), tonumber(y)
  if not (x and y) then return nil end
  local zone = W().zone[i] or W().Guides[GID()].zone
  local m = tonumber(zone)
  if not m and zone then
    local ok, _, id = pcall(W().ValidZone, W(), zone, true)
    m = ok and tonumber(id) or nil
  end
  if m then return { map = m, x = x / 100, y = y / 100 } end
end

-- The step WoW-Pro says is on is current, even marked done a moment before WoW-Pro moves on.
local function State(i, char, active)
  if i == active then return "current" end
  if char.completion and char.completion[i] then return "done" end
  if char.skipped and char.skipped[i] then return "skipped" end
  -- Passed over by WoW-Pro before the step on (not for now: level, prerequisite, optional); a sticky one stays shown.
  if active and i < active and not W().sticky[i] then return "later" end
  return "next"
end

ns.GuideSource({
  name = "WoW-Pro",
  present = function() return type(W()) == "table" end,
  version = function() return Text(W().Version) or Text(Try(C_AddOns and C_AddOns.GetAddOnMetadata or GetAddOnMetadata, "WoWPro", "Version")) end,
  missing = function()
    local out = {}
    local function Check(list)
      for _, need in ipairs(list) do
        if type(Try(need[2])) ~= need[3] then out[#out + 1] = need[1] end
      end
    end
    Check(NEEDED)
    if #out == 0 and Open() then Check(NEEDED_OPEN) end
    return out
  end,
  watch = function(changed)
    -- A step done and the arrow placed have hooks, TomTom's target its callbacks; the guide and the step on are looked
    -- at twice a second as well (a guide is parsed some frames after LoadGuide).
    local w = W()
    if type(w.CompleteStep) == "function" then hooksecurefunc(w, "CompleteStep", function() changed("live") end) end
    if type(w.MapPoint) == "function" then hooksecurefunc(w, "MapPoint", function() changed("live") end) end
    if ns.OnWaypoint then ns.OnWaypoint(function() changed("live") end) end
    local gid, count, cur, at = nil, nil, nil, 0
    CreateFrame("Frame"):SetScript("OnUpdate", function()
      local now = GetTime()
      if now < at then return end
      at = now + 0.5
      local g, n, c = Try(Open), Try(Count), W().ActiveStep
      if g ~= gid or n ~= count then changed("guide") end
      if c ~= cur then changed("live") end
      gid, count, cur = g, n, c
    end)
  end,
  guide = function()
    local gid = Open()
    if not gid or Count() == 0 then return nil end
    local g = W().Guides[gid]
    local steps = {}
    for i = 1, Count() do steps[i] = i end
    return { id = gid, title = Text(g.name) or Text(g.nickname) or gid, group = Text(g.guidetype), steps = steps }
  end,
  -- One step as its row in WoW-Pro's window: its name, and one line of its kind with the note under it.
  step = function(i)
    local w = W()
    local name, note = Plain(w.step[i]), Plain(w.note[i])
    local q = tonumber(tostring(w.QID[i] or ""):match("^%d+"))
    return { n = i, title = name or note or ("#" .. i), lines = { { kind = KINDS[w.action[i]] or "note", text = note or name, quest = q } }, place = At(i) }
  end,
  live = function()
    local char, active = Char(), W().ActiveStep
    local st, ln, cur, ahead = {}, {}, nil, 0
    for i = 1, Count() do
      local s = State(i, char, active)
      st[i] = s
      if s == "current" then cur = i end
      if s == "current" or (cur and s == "next" and ahead < 3) then
        if s == "next" then ahead = ahead + 1 end
        ln[i] = { {} }
      end
    end
    local t = ns.TomTomTarget and ns.TomTomTarget("WoWPro")
    return { id = Open(), current = cur, states = st, lines = ln, target = t and { map = t.m, x = t.x / 100, y = t.y / 100, label = t.label } }
  end,
  can = function(c) return c == "skip" and type(W().SkipStep) == "function" end,
  commands = {
    skip = function() return W().SkipStep(W().ActiveStep) end,
  },
})
