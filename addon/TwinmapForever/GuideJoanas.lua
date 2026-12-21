-- The guide of Joana's Guides (TomCat's Gaming, all rights reserved): only read while the game runs, nothing of it
-- copied here. Its files run in a private table (lib/TomCats/GlobalFacade.lua of 4.00.14) whose only door is the global
-- JGADDON: the private table is the environment of its functions. From there GuideNavigationService (the guide open,
-- its step, the buttons of its window), EvaluationService (which steps are for this character), LocationsService (where
-- its arrow points) and CatalogService (the guides of its menu). A step is a tree of task groups and tasks: each task's
-- text is the one its own window writes, by the task's own render function into a stand-in of the window's frame.
-- Names read in services/GuideNavigation.lua, Evaluation.lua, Locations.lua, Catalog.lua, ui/TaskType.lua and ui/tasks/
-- of 4.00.14, and in the game with M14-F1's probe.
local _, ns = ...

local Try, Num = ns.Try, ns.Num
local Text = ns.GuideText

local private
local function P()
  if private then return private end
  if type(JGADDON) ~= "table" or type(getfenv) ~= "function" then return nil end
  for _, f in pairs(JGADDON) do
    local env = type(f) == "function" and Try(getfenv, f)
    if type(env) == "table" and type(rawget(env, "GuideNavigationService")) == "table" then
      private = env
      return env
    end
  end
end
local function Nav() return P().GuideNavigationService end

-- What each kind of task is called in the app. Buttons (a choice to make) are no lines.
local KINDS = { accept = "accept", acceptone = "accept", turnin = "turnin", complete = "kill", getitem = "collect", npc = "talk",
  gameobject = "use", merchant = "vendor", hearth = "hearth", sethearthstone = "hearth", learntaxi = "go", taketaxi = "go" }
local NOT_LINES = { button = true, hintbutton = true }

-- Every call the reader makes to read the guide: one missing and the guide is not read.
local NEEDED = {
  { "GuideNavigationService.GetGuide", function() return Nav().GetGuide end },
  { "GuideNavigationService.GetStep", function() return Nav().GetStep end },
  { "EvaluationService.EvaluateStepConditions", function() return P().EvaluationService.EvaluateStepConditions end },
  { "CheckCondition", function() return P().CheckCondition end },
  { "LocationsService.GetActiveLocation", function() return P().LocationsService.GetActiveLocation end },
}

-- The steps its window goes through for this character, those whose conditions pass, numbered from 1 in that order.
local function Shown(g)
  local evaluate, out = P().EvaluationService.EvaluateStepConditions, {}
  for i, step in ipairs(g) do
    Try(evaluate, step)
    if step.conditionPassed then out[#out + 1] = { i = i, n = #out + 1 } end
  end
  return out
end
local function Signature(shown)
  local ids = {}
  for k, s in ipairs(shown) do ids[k] = s.i end
  return table.concat(ids, ",")
end

-- A stand-in of a task's frame in Joana's window: what its render function writes in the text and in the detail lines
-- under it is kept, every other call does nothing.
local function Frame(write)
  return setmetatable({}, { __index = function(_, k)
    if k == "SetText" then return function(_, s) write(s) end end
    return function() end
  end })
end
local function Render(task)
  local tt = task.taskType
  local out = { details = {} }
  local details = setmetatable({}, { __index = function(t, i)
    local d = setmetatable({ text = Frame(function(s) out.details[i] = s end) }, { __index = function() return function() end end })
    rawset(t, i, d)
    return d
  end })
  local container = setmetatable({ text = Frame(function(s) out.main = s end), taskDetailContainers = details },
    { __index = function() return Frame(function() end) end })
  if not pcall(tt.RenderFunc, tt, task, container) then return nil end
  return out
end

local function Done(task)
  local tt = task.taskType
  local c = Try(P().CheckCompleted, task)
  if c == nil then c = Try(tt.IsCompleted, tt, task) end
  return c and 1 or nil
end

-- The lines of a step, as its window lists them: the tasks whose conditions pass, each with the detail lines under it.
-- rows[k] is the task of line k (false for a detail line), kept to tell later whether it is done.
local rowsOf = setmetatable({}, { __mode = "k" })
local function Lines(step)
  local lines, rows = {}, {}
  for _, group in ipairs(step) do
    if type(group) == "table" and group.conditionPassed then
      for _, task in ipairs(group) do
        local tt = type(task) == "table" and task.conditionPassed and task.taskType
        local kind = type(tt) == "table" and (Try(tt.GetType, tt) or tt.type)
        local seen = kind and not NOT_LINES[kind] and Render(task)
        if seen then
          local t = Text(seen.main)
          if t then
            lines[#lines + 1] = { kind = KINDS[kind] or "note", text = t, quest = Num(task.accept or task.turnin or task.complete or task.questid), done = Done(task) == 1 }
            rows[#rows + 1] = task
          end
          for i = 1, #seen.details do
            local d = Text(seen.details[i])
            if d then lines[#lines + 1] = { kind = "note", text = d } rows[#rows + 1] = false end
          end
        end
      end
    end
  end
  -- Joana's steps have no title: their first line is one.
  local title = lines[1] and lines[1].text
  if title then
    table.remove(lines, 1)
    table.remove(rows, 1)
  end
  rowsOf[step] = rows
  return title, lines
end

-- Where a step goes: its first place for this character, its map and 0 to 1 (Joana's has percent).
local function At(step)
  for _, loc in ipairs(type(step.locations) == "table" and step.locations or {}) do
    if type(loc) == "table" and Num(loc.map) and Num(loc.x) and Num(loc.y) and Try(P().CheckCondition, loc) then
      return { map = loc.map, x = loc.x / 100, y = loc.y / 100 }
    end
  end
end

local changed = function() end
local shownNow -- the signature of the steps last sent whole

local function Levels(s)
  local lo, hi = tostring(s or ""):match("^(%d+)%s*%-%s*(%d+)")
  return tonumber(lo), tonumber(hi)
end

ns.GuideSource({
  name = "Joana's Guides",
  present = function() return type(JGADDON) == "table" end,
  version = function() local p = P() return p and type(rawget(p, "addonVersion")) == "string" and p.addonVersion or nil end,
  missing = function()
    if not P() then return { "JGADDON private table" } end
    local out = {}
    for _, need in ipairs(NEEDED) do
      if type(Try(need[2])) ~= "function" then out[#out + 1] = need[1] end
    end
    -- A guide as this reader knows it: steps with an id, task groups of tasks that render themselves.
    local g = #out == 0 and Try(Nav().GetGuide)
    if type(g) == "table" then
      local step, group = g[1], type(g[1]) == "table" and g[1][1]
      local task = type(group) == "table" and group[1]
      if type(step) ~= "table" or step.id == nil or type(task) ~= "table" or type(task.taskType) ~= "table" or type(task.taskType.RenderFunc) ~= "function" then
        out[#out + 1] = "guide[1][1][1].taskType.RenderFunc"
      end
    end
    return out
  end,
  watch = function(c)
    changed = c
    -- Called by its window and by itself: what they change is read later, by the sections, never here.
    local nav = Nav()
    if type(nav.SetGuide) == "function" then hooksecurefunc(nav, "SetGuide", function() changed("guide") changed("live") end) end
    if type(nav.SetStep) == "function" then hooksecurefunc(nav, "SetStep", function() changed("live") end) end
    -- Every event that may change a task (quests, bags, level): Joana's marks its window to draw again.
    if type(rawget(P(), "MarkAllDirty")) == "function" then hooksecurefunc(P(), "MarkAllDirty", function() changed("live") end) end
  end,
  guide = function()
    local g = Nav().GetGuide()
    if type(g) ~= "table" or g.id == nil then return nil end
    local shown = Shown(g)
    shownNow = Signature(shown)
    for _, s in ipairs(shown) do s.step = g[s.i] end
    local info = type(g.info) == "table" and g.info or {}
    return { id = tostring(g.id), title = Text(info.description) or tostring(g.id), group = Text(info.group), steps = shown }
  end,
  step = function(s)
    local title, lines = Lines(s.step)
    return { n = s.n, title = title or ("#" .. s.n), lines = lines, place = At(s.step) }
  end,
  live = function()
    local nav = Nav()
    local g, cur = nav.GetGuide(), nav.GetStep()
    if type(g) ~= "table" then return nil end
    local shown = Shown(g)
    -- A step that came to be for this character, or stopped being: the guide is read again.
    if Signature(shown) ~= shownNow then changed("guide") end
    local curI = type(cur) == "table" and Num(cur.idx)
    local st, ln, curN, ahead = {}, {}, nil, 0
    for _, s in ipairs(shown) do
      local state = (curI and s.i < curI) and "done" or (s.i == curI and "current" or "next")
      if state == "current" then curN = s.n end
      st[#st + 1] = state
      -- The current step and the three after it: their lines as they stand.
      local rows = rowsOf[g[s.i]]
      if rows and (state == "current" or (curN and state == "next" and ahead < 3)) then
        if state == "next" then ahead = ahead + 1 end
        local now = {}
        for j, task in ipairs(rows) do now[j] = { done = task and Done(task) == 1 } end
        ln[s.n] = now
      end
    end
    local out = { current = curN, states = st, lines = ln }
    local loc = Try(P().LocationsService.GetActiveLocation)
    if type(loc) == "table" and Num(loc.map) and Num(loc.x) and Num(loc.y) then
      out.target = { map = loc.map, x = loc.x / 100, y = loc.y / 100, label = Text(Try(loc.GetTooltipLabel, loc)), kind = loc.npc and "talk" or nil }
    end
    return out
  end,
  -- The guides of its menu: those for this character, installed.
  guides = function()
    local catalog, out = P().CatalogService, {}
    local installed = catalog.IsInstalled
    for _, info in ipairs(Try(catalog.GetGuideInfos) or {}) do
      if type(info) == "table" and info.guideID ~= nil and Try(P().CheckCondition, info) and (not installed or Try(installed, info.guideID)) then
        local lo, hi = Levels(info.levels)
        out[#out + 1] = { id = tostring(info.guideID), title = Text(info.description) or tostring(info.guideID), group = Text(info.group), levels = { lo, hi } }
      end
    end
    return out
  end,
  -- Only the commands this Joana's has.
  can = function(c)
    local nav = P() and Nav()
    if type(nav) ~= "table" then return false end
    if c == "next" then return type(nav.SetStepToNext) == "function" end
    if c == "prev" then return type(nav.SetStepToPrevious) == "function" end
    if c == "guide" then return type(nav.Goto) == "function" and type(P().CatalogService) == "table" end
    return false
  end,
  -- As a plain click on the buttons of its window and on a guide of its menu.
  commands = {
    next = function()
      local nav = Nav()
      if nav.SetManualOverrideEnabled then nav.SetManualOverrideEnabled(true) end
      return nav.SetStepToNext()
    end,
    prev = function()
      local nav = Nav()
      if nav.SetManualOverrideEnabled then nav.SetManualOverrideEnabled(true) end
      return nav.SetStepToPrevious()
    end,
    guide = function(id)
      local nav = Nav()
      if nav.SetSeeking then nav.SetSeeking(true) end
      return nav.Goto(id)
    end,
  },
})
