-- The guide of RestedXP, read from its insides: it has no calls for other addons, only the global RXP it keeps "for
-- debug purposes" (RXPGuides.lua:2770), so every field used is checked first. Names read in the installed 4.11.40 and in
-- the game with M14-F1's probe: RXP.currentGuide and its steps with their elements (GuideWindow.lua:1897), RXPCData
-- (currentStep, stepSkip), RXP.RXPFrame.activeSteps (GuideWindow.lua:671), RXP.arrowFrame.element (map.lua:1053),
-- RXP.guides keyed "group||name" (GuideLoader.lua:159), RXP.SetStep, NextStep, SetElementComplete, LoadGuideTable.
-- No code of RestedXP is copied here.
local _, ns = ...

local Try, Num = ns.Try, ns.Num
local Text = ns.GuideText

-- What each tag of an element is called in the app; a text with no tag is a note, or talk when it says so.
local KINDS = { accept = "accept", turnin = "turnin", complete = "kill", collect = "collect", use = "use", cast = "use",
  vendor = "vendor", trainer = "train", train = "train", hs = "hearth", home = "hearth", ["goto"] = "go", fly = "go" }
-- Elements that only steer: the arrow, the target, the checks behind a step. The window shows none of them.
local QUIET = { waypoint = true, target = true, mob = true }

local function Guide()
  local g = RXP.currentGuide
  if type(g) ~= "table" or g.empty or type(g.steps) ~= "table" or #g.steps == 0 then return nil end
  return g
end

local function Id(g) return tostring(g.group) .. "||" .. tostring(g.name) end

-- A step's lines as its window lists them: the first is its title. A count ("Water: 5/10", "0/10 Kobold Vermin slain")
-- leaves the text and goes to c.
local function Lines(step)
  local out = {}
  for _, e in ipairs(type(step.elements) == "table" and step.elements or {}) do
    local text = type(e) == "table" and not e.hidden and not QUIET[e.tag] and (Text(e.text) or Text(e.rawtext))
    if text then
      local name, have, need = text:match("^(.-):?%s*(%d+)/(%d+)$")
      if not have then have, need, name = text:match("^(%d+)/(%d+)%s+(.+)$") end
      local line = { k = KINDS[e.tag] or (not e.tag and text:match("^Talk to ") and "talk") or "note", t = Text(name) or text, q = Num(e.questId), d = (e.completed or e.skip) and 1 or nil }
      have, need = tonumber(have), tonumber(need)
      if need and need > 1 then line.c = { have, need } end
      out[#out + 1] = line
    end
  end
  return out
end

-- A step's title, its first line, and its other lines; a first line with a count stays a line too, to follow it.
local function Read(step)
  local lines = Lines(step)
  local first = lines[1]
  if first and not first.c then table.remove(lines, 1) end
  return first and first.t or ("#" .. tostring(step.index)), lines
end

local function Round(v) return math.floor(v * 100 + 0.5) / 100 end
local function Place(e)
  if type(e) == "table" and Num(e.zone) and Num(e.x) and Num(e.y) then return { m = e.zone, x = Round(e.x), y = Round(e.y) } end
end

-- Where a step goes: its first goto not reached yet, else its first.
local function At(step)
  local first
  for _, e in ipairs(type(step.elements) == "table" and step.elements or {}) do
    local p = type(e) == "table" and e.tag == "goto" and Place(e) or nil
    if p and not e.completed then return p end
    first = first or p
  end
  return first
end

-- The steps the window shows, by index: those it keeps out of the window altogether are left out.
local function Shown(g)
  local out = {}
  for i, s in ipairs(g.steps) do
    if type(s) == "table" and not s.hidewindow then out[#out + 1] = i end
  end
  return out
end

-- The steps on: RestedXP may keep several active (a sticky one from before, the step it is on); the first is current.
local function Active()
  local on, first = {}, nil
  for _, s in ipairs(RXP.RXPFrame.activeSteps) do
    local i = type(s) == "table" and Num(s.index)
    if i then
      on[i] = true
      if not first or i < first then first = i end
    end
  end
  return on, first
end

-- Each step as the window shades it: done behind the step it is on, done or skipped by RestedXP, a level still to reach.
local function State(s, i, on, first, at, level)
  if on[i] then return i == first and "c" or "n" end
  if s.completed or (RXPCData.stepSkip and RXPCData.stepSkip[i]) or (not s.sticky and at > i) then return "d" end
  if Num(s.level) and s.level > level then return "x" end
  return "n"
end

local function First() -- the first active step, the one skip acts on
  local _, first = Active()
  local g = Guide()
  return first and g and g.steps[first]
end

ns.GuideSource({
  name = "RestedXP",
  present = function() return type(RXP) == "table" end,
  version = function() return type(RXP.release) == "string" and (RXP.release:gsub("^v", "")) or nil end,
  missing = function()
    local out = {}
    if type(RXP.currentGuide) ~= "table" then out[#out + 1] = "RXP.currentGuide" end
    if type(RXPCData) ~= "table" or not Num(RXPCData.currentStep) then out[#out + 1] = "RXPCData.currentStep" end
    if type(RXP.RXPFrame) ~= "table" or type(RXP.RXPFrame.activeSteps) ~= "table" then out[#out + 1] = "RXP.RXPFrame.activeSteps" end
    if type(RXP.arrowFrame) ~= "table" then out[#out + 1] = "RXP.arrowFrame" end
    if type(RXP.guides) ~= "table" then out[#out + 1] = "RXP.guides" end
    -- A step as this reader knows it: its index and its elements.
    local g = #out == 0 and Guide()
    local s = g and g.steps[1]
    if g and (type(s) ~= "table" or not Num(s.index) or type(s.elements) ~= "table") then out[#out + 1] = "RXP.currentGuide.steps[].index, elements" end
    return out
  end,
  watch = function(changed)
    -- RestedXP sends no message for every move: its calls are heard instead. What they change is read later.
    local function live() changed("live") end
    for _, f in ipairs({ "SetStep", "UpdateStepCompletion", "SetElementComplete" }) do
      if type(RXP[f]) == "function" then Try(hooksecurefunc, RXP, f, live) end
    end
    if type(RXP.LoadGuide) == "function" then Try(hooksecurefunc, RXP, "LoadGuide", function() changed("guide") end) end
  end,
  guide = function()
    local g = Guide()
    if not g then return nil end
    local shown = {}
    for _, i in ipairs(Shown(g)) do shown[#shown + 1] = { i = i } end
    return { id = Id(g), title = Text(g.displayName) or Text(g.name) or Id(g), group = Text(g.group), shown = shown }
  end,
  step = function(e)
    local s = Guide().steps[e.i]
    local title, lines = Read(s)
    return { n = e.i, title = title, lines = lines, at = At(s) }
  end,
  live = function()
    local g = Guide()
    if not g then return nil end
    local on, first = Active()
    local at, level = Num(RXPCData.currentStep) or 1, UnitLevel("player") or 1
    first = first or at
    local st, ln, ahead = {}, {}, 0
    for _, i in ipairs(Shown(g)) do
      local s = g.steps[i]
      local state = State(s, i, on, first, at, level)
      st[#st + 1] = state
      -- The current step and the three after it still to do: their lines as they stand.
      if state == "c" or (i > first and state == "n" and ahead < 3) then
        if state == "n" then ahead = ahead + 1 end
        local _, lines = Read(s)
        local row = { i }
        for _, l in ipairs(lines) do row[#row + 1] = l.c and { l.d or 0, l.c[1], l.c[2] } or { l.d or 0 } end
        ln[#ln + 1] = row
      end
    end
    local out = { cur = on[first] and first or nil, st = table.concat(st), ln = ln }
    local e = RXP.arrowFrame.element
    local p = not RXP.hideArrow and Place(e)
    if p then
      local step = type(e.step) == "table" and e.step
      p.label = Text(e.text) or (step and type(step.elements) == "table" and (Read(step)))
      p.k = "go"
      out.target = p
    end
    return out
  end,
  guides = function()
    local out = {}
    for key, g in pairs(RXP.guides) do
      if type(g) == "table" and type(key) == "string" and not g.internal and not g.disabled then
        out[#out + 1] = { id = key, title = Text(g.displayName) or Text(g.name) or key, group = Text(g.group) }
      end
    end
    table.sort(out, function(a, b) return a.id < b.id end)
    return out
  end,
  -- The window's number is RestedXP's index.
  index = function(n)
    local g = Guide()
    local s = g and g.steps[n]
    return type(s) == "table" and not s.hidewindow and n or nil
  end,
  can = function(c)
    local name = ({ ["next"] = "NextStep", skip = "SetElementComplete", ["goto"] = "SetStep", guide = "LoadGuideTable" })[c]
    return name ~= nil and type(RXP[name]) == "function"
  end,
  -- No prev: RestedXP moves on by itself over a step already completed, so back does not go back (M14-F1).
  commands = {
    next = function() return RXP.NextStep() end,
    -- What its checkbox does: the first thing not done yet of the step on, done and skipped.
    skip = function()
      local s = First()
      for _, e in ipairs(s and s.elements or {}) do
        if type(e) == "table" and not e.completed and not e.textOnly then return RXP.SetElementComplete(e) end
      end
    end,
    ["goto"] = function(i) return RXP.SetStep(i) end,
    -- Only a guide RestedXP has: another key would open its empty "pick a guide" window.
    guide = function(id)
      local group, name = id:match("^(.-)||(.+)$")
      if group and type(RXP.guides[id]) == "table" then return RXP:LoadGuideTable(group, name) end
    end,
  },
})
