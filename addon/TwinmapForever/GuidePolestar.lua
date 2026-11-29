-- The guide of Polestar (GPL-3), read through its own calls: Polestar.Engine (the guide, its steps as its window shows
-- them, the commands of its buttons), Polestar.On (its messages), Polestar.Nav.API (the target, versioned) and
-- Polestar.Guides.List. Names read in Core/Engine.lua, Core/Init.lua, Core/Guides.lua and Nav/Journey.lua of 0.4.3.1,
-- and in the game with M14-F1's probe. No code of Polestar is copied here.
local _, ns = ...

local function P() return Polestar end
local function E() local p = P() return type(p) == "table" and p.Engine end
local function Ok(ok, ...) if ok then return ... end end
local function Try(f, ...) if f then return Ok(pcall(f, ...)) end end
local function Num(v) if type(v) == "number" then return v end end
local Text = ns.GuideText

-- What each kind of goal is called in the app.
local KINDS = { accept = "accept", turnin = "turnin", collect = "collect", kill = "kill", complete = "kill", train = "train",
  interact = "talk", talk = "talk", use = "use", buy = "vendor", sethome = "hearth", ["goto"] = "go", enter = "go", level = "note" }

-- Every call the reader makes: one missing and the guide is not read.
local NEEDED = {
  { "Engine.GetGuide", function() return E().GetGuide end },
  { "Engine.GetStepCount", function() return E().GetStepCount end },
  { "Engine.GetStepView", function() return E().GetStepView end },
  { "Engine.GetStepIndex", function() return E().GetStepIndex end },
  { "Engine.StepNumber", function() return E().StepNumber end },
  { "On", function() return P().On end },
}

-- A place of Polestar's in the live frame of its map, in percent: points marked "e" are in the frame of the era's
-- map, which Forever moved for some zones; Polestar's own Nav.LiveCoords puts them right.
local function Place(p)
  if type(p) ~= "table" or not (Num(p.map) and Num(p.x) and Num(p.y)) then return nil end
  if p.f ~= nil then
    local nav = P().Nav
    local map, x, y = Try(nav and nav.LiveCoords, { map = p.map, x = p.x, y = p.y, f = p.f })
    if not (Num(map) and Num(x) and Num(y)) then return nil end
    return { m = map, x = math.floor(x * 100 + 0.5) / 100, y = math.floor(y * 100 + 0.5) / 100 }
  end
  return { m = p.map, x = p.x, y = p.y }
end

-- The steps the window shows, by Polestar's own index: those hidden for this character (another class, along the way)
-- have no number and are left out.
local function Shown()
  local e, out = E(), {}
  for i = 1, Num(Try(e.GetStepCount)) or 0 do
    local n, hidden = Try(e.StepNumber, i)
    if Num(n) and not hidden then out[#out + 1] = { i = i, n = n } end
  end
  return out
end

-- The lines of a step's view, as its window lists them: no goal folded into another, none that is not for now.
local function Lines(view)
  local out = {}
  for _, g in ipairs(type(view.goals) == "table" and view.goals or {}) do
    if type(g) == "table" and g.status ~= "na" and not g.folded and not g.header then
      local text = Text(g.text) or Text(g.verb and g.subject and (g.verb .. " " .. g.subject))
      if text then
        local line = { k = KINDS[g.t] or "note", t = text, q = Num(g.quest), d = (g.status == "done" or g.status == "skipped") and 1 or nil }
        local p = g.progress
        if type(p) == "table" and Num(p.max) and p.max > 1 and Num(p.cur) then line.c = { p.cur, p.max } end
        out[#out + 1] = line
      end
    end
  end
  return out
end

-- Where a step goes: its first place not done yet, else its first.
local function At(view)
  local first
  for _, g in ipairs(type(view.groups) == "table" and view.groups or {}) do
    local p = Place(g)
    if p and not g.done then return p end
    first = first or p
  end
  return first
end

local function State(view)
  if view.skipped then return "s" end
  if view.status == "done" then return "d" end
  if view.status == "current" then return "c" end
  if view.status == "na" then return "x" end
  return "n"
end

ns.GuideSource({
  name = "Polestar",
  present = function() return type(E()) == "table" end,
  version = function() return type(P().version) == "string" and P().version or nil end,
  missing = function()
    local out = {}
    for _, need in ipairs(NEEDED) do
      if type(Try(need[2])) ~= "function" then out[#out + 1] = need[1] end
    end
    -- A step's view as this reader knows it: a title, a status, goals.
    if #out == 0 and E().GetGuide() then
      local v = Try(E().GetStepView, 1, true)
      if type(v) ~= "table" or type(v.status) ~= "string" or type(v.goals) ~= "table" then out[#out + 1] = "Engine.GetStepView().status, goals" end
    end
    return out
  end,
  watch = function(changed)
    -- Polestar's own messages, heard as they come: what they change is read later, by the sections, never here.
    for _, msg in ipairs({ "GUIDE_CHANGED", "GUIDES_REGISTERED" }) do
      Try(P().On, msg, function() changed("guide") changed("guides") end)
    end
    for _, msg in ipairs({ "STEP_CHANGED", "STEP_UPDATED", "WAYPOINT_CHANGED", "STEP_SKIPPED", "PLAYER_SKIPPED_STEP", "GUIDE_COMPLETED" }) do
      Try(P().On, msg, function() changed("live") end)
    end
  end,
  -- The guide's head and the steps to read, each then read with step(): a few a frame (Guide.lua).
  guide = function()
    local g = E().GetGuide()
    if type(g) ~= "table" or g.id == nil then return nil end
    -- The category, as the guide's choice lists it, when the guide does not carry it.
    local group = Text(g.category)
    for _, h in ipairs(not group and Try(P().Guides and P().Guides.List) or {}) do
      if type(h) == "table" and h.id == g.id then group = Text(h.category) break end
    end
    return { id = tostring(g.id), title = Text(g.title) or tostring(g.id), group = group, shown = Shown() }
  end,
  step = function(s)
    local view = Try(E().GetStepView, s.i, true)
    if type(view) == "table" then
      return { n = s.n, title = Text(view.title) or ("#" .. s.n), note = Text(view.note), why = view.status == "na" and Text(view.why) or nil, lines = Lines(view), at = At(view) }
    end
  end,
  live = function()
    local e = E()
    local cur = Num(Try(e.GetStepIndex))
    local st, ln, ahead = {}, {}, 0
    local curN
    for _, s in ipairs(Shown()) do
      local view = Try(e.GetStepView, s.i, true)
      local state = type(view) == "table" and State(view) or "n"
      if s.i == cur then state, curN = "c", s.n end
      st[#st + 1] = state
      -- The current step and the three after it that are still to do: their lines as they stand.
      if type(view) == "table" and (state == "c" or (curN and state == "n" and ahead < 3)) then
        if state == "n" then ahead = ahead + 1 end
        local row = { s.n }
        for _, l in ipairs(Lines(view)) do row[#row + 1] = l.c and { l.d or 0, l.c[1], l.c[2] } or { l.d or 0 } end
        ln[#ln + 1] = row
      end
    end
    local out = { cur = curN, st = table.concat(st), ln = ln }
    local nav = P().Nav and P().Nav.API
    local t = type(nav) == "table" and Try(nav.Target)
    if type(t) == "table" and Num(t.map) and Num(t.x) and Num(t.y) then
      out.target = { m = t.map, x = math.floor(t.x * 10000 + 0.5) / 100, y = math.floor(t.y * 10000 + 0.5) / 100, label = Text(t.title), k = KINDS[t.kind] or nil, q = Num(t.quest) }
    end
    return out
  end,
  guides = function()
    local out = {}
    for _, h in ipairs(Try(P().Guides and P().Guides.List) or {}) do
      if type(h) == "table" and h.id ~= nil then
        out[#out + 1] = { id = tostring(h.id), title = Text(h.title) or tostring(h.id), group = Text(h.category), lo = Num(h.minLevel), hi = Num(h.maxLevel) }
      end
    end
    return out
  end,
  -- The step by the number the window shows, as Polestar indexes it.
  index = function(n)
    for _, s in ipairs(Shown()) do
      if s.n == n then return s.i end
    end
  end,
  -- Only the commands this Polestar has.
  can = function(c)
    local name = ({ prev = "Prev", ["next"] = "Next", skip = "Skip", unskip = "Unskip", ["goto"] = "Goto", guide = "SetGuide" })[c]
    return name ~= nil and type(E()[name]) == "function"
  end,
  commands = {
    prev = function() return E().Prev() end,
    next = function() return E().Next() end,
    skip = function() return E().Skip() end,
    unskip = function(i) return E().Unskip(i) end,
    ["goto"] = function(i) return E().Goto(i) end,
    guide = function(id) return E().SetGuide(id) end,
  },
})
