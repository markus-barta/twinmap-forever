-- The guide of Guidelime (and of the guide packs it loads, TUGs and Sage among them), read from its own tables. They
-- are private: Guidelime shows them as Guidelime.addon only after "/lime debug true" (Guidelime.lua:345). Without it
-- only its arrow is outside (GuidelimeArrow, Map.lua:249): the app is told the guide is private and gets the arrow's
-- target. Names read in CurrentGuide.lua, GuideParser.lua, Guides.lua and Data/QuestsTools.lua of 6.026, and in the
-- game with M14-F1's probe. No code of Guidelime is copied here.
--
-- A step's text is the guide's own, with codes ([QA60]); the names come from Guidelime's own QT.getQuestNameById, as its
-- window writes them: the same names, in the player's language, from the data Guidelime uses (Questie's or its own).
-- Guidelime has no messages: what moved is seen by looking twice a second.
local _, ns = ...

local Try, Num = ns.Try, ns.Num
local Text = ns.GuideText

local LOOK_EVERY = 0.5 -- seconds

local function A() return type(Guidelime) == "table" and type(Guidelime.addon) == "table" and Guidelime.addon or nil end
local function CG() return A().CG end
local function Current()
  local g = CG().currentGuide
  if type(g) == "table" and type(g.name) == "string" and type(g.steps) == "table" then return g end
end

-- What each kind of element is called in the app, those that make a line of a step.
local KINDS = { ACCEPT = "accept", TURNIN = "turnin", COMPLETE = "kill", SKIP = "note", COLLECT_ITEM = "collect" }
local QUEST = { ACCEPT = true, TURNIN = true, COMPLETE = true, SKIP = true }

-- Every field the reader uses: one missing and the guide is not read.
local NEEDED = {
  { "CG", function() return type(CG()) == "table" end },
  { "guides", function() return type(A().guides) == "table" end },
  { "QT.getQuestNameById", function() return type(A().QT.getQuestNameById) == "function" end },
}

local function QuestName(e)
  if e.title and e.title ~= "" then return e.title end
  return Try(A().QT.getQuestNameById, e.questId) or (Num(e.questId) and "#" .. e.questId)
end

-- A step's text as its window writes it: the text of each element, the name of each quest, item, target and spell.
local function Title(step)
  local out = {}
  for _, e in ipairs(type(step.elements) == "table" and step.elements or {}) do
    if type(e) == "table" then
      out[#out + 1] = type(e.text) == "string" and e.text or nil
      local name
      if QUEST[e.t] then name = QuestName(e)
      elseif e.t == "COLLECT_ITEM" then name = e.title or (GetItemInfo and Try(GetItemInfo, e.itemId))
      elseif (e.t == "USE_ITEM" or e.t == "SPELL") and e.title ~= "" then name = e.title
      elseif e.t == "TARGET" and e.title ~= "" then name = e.title or Try(A().QT.getNPCName, e.targetNpcId)
      end
      if type(name) == "string" then out[#out + 1] = name end
    end
  end
  return Text(table.concat(out))
end

local function Lines(step)
  local out = {}
  for _, e in ipairs(type(step.elements) == "table" and step.elements or {}) do
    local k = type(e) == "table" and KINDS[e.t]
    local t = k and Text(QUEST[e.t] and QuestName(e) or e.title or (GetItemInfo and Try(GetItemInfo, e.itemId)))
    if t then out[#out + 1] = { kind = k, text = t, quest = Num(e.questId), done = e.completed == true } end
  end
  return out
end

-- Where a step goes, its map and 0 to 1 (Guidelime has percent): its first place not reached yet, else its first.
local function Place(e) return { map = e.mapID, x = math.floor(e.x * 100 + 0.5) / 10000, y = math.floor(e.y * 100 + 0.5) / 10000 } end
local function At(step)
  local first
  for _, e in ipairs(type(step.elements) == "table" and step.elements or {}) do
    if type(e) == "table" and (e.t == "GOTO" or e.t == "LOC") and Num(e.mapID) and Num(e.x) and Num(e.y) then
      if e.t == "GOTO" and not e.completed then return Place(e) end
      first = first or Place(e)
    end
  end
  return first
end

-- The step Guidelime is on: the first active one, as it scrolls its window to it.
local function CurIndex(g)
  if Num(g.firstActiveIndex) then return g.firstActiveIndex end
  for i, s in ipairs(g.steps) do
    if type(s) == "table" and s.active then return i end
  end
end

local function State(step, i, cur)
  if step.completed then return "done" end
  if step.skip then return "skipped" end
  if i == cur then return "current" end
  if step.available == false then return "later" end
  return "next"
end

local function ArrowStep()
  local e = type(GuidelimeArrow) == "table" and GuidelimeArrow.element
  return type(e) == "table" and e or nil
end

local function Target()
  local e = ArrowStep()
  if not (e and Num(e.mapID) and Num(e.x) and Num(e.y)) then return nil end
  local t = Place(e)
  local step = type(e.step) == "table" and e.step
  if step and A() then
    t.label = Title(step)
    for _, x in ipairs(type(step.elements) == "table" and step.elements or {}) do
      if type(x) == "table" and QUEST[x.t] then t.kind, t.quest = KINDS[x.t], Num(x.questId) break end
    end
  end
  return t
end

local function Live()
  local g = A() and Current()
  if not g then return { target = Target() } end
  local cur = CurIndex(g)
  local st, ln, ahead = {}, {}, 0
  for i, s in ipairs(g.steps) do
    local state = type(s) == "table" and State(s, i, cur) or "next"
    st[i] = state
    if type(s) == "table" and (state == "current" or (i > (cur or math.huge) and state == "next" and ahead < 3)) then
      if state == "next" then ahead = ahead + 1 end
      local now = {}
      for j, l in ipairs(Lines(s)) do now[j] = { done = l.done } end
      ln[i] = now
    end
  end
  return { id = g.name, current = cur, states = st, lines = ln, target = Target() }
end

-- What the app is told changed, by a look: the guide open, and the states with the arrow.
local function Look()
  local g = A() and Current()
  local e = ArrowStep()
  local live = Live()
  local arrow = e and table.concat({ tostring(e.mapID), tostring(e.x), tostring(e.y) }, ",") or ""
  return g and g.name or "", tostring(live.current) .. table.concat(live.states or {}) .. arrow
end

ns.GuideSource({
  name = "Guidelime",
  present = function() return type(Guidelime) == "table" end,
  version = function()
    local meta = C_AddOns and C_AddOns.GetAddOnMetadata or GetAddOnMetadata
    local v = Try(meta, "Guidelime", "Version")
    if type(v) == "string" then return v end
    return type(GuidelimeData) == "table" and type(GuidelimeData.version) == "string" and GuidelimeData.version or nil
  end,
  -- Without its debug, a guide open (its saved variables say which): the command the player types once to show it.
  private = function()
    local open = type(GuidelimeDataChar) == "table" and GuidelimeDataChar.currentGuide
    return A() == nil and open and "/lime debug true" or nil
  end,
  missing = function()
    if not A() then return {} end
    local out = {}
    for _, need in ipairs(NEEDED) do
      if not Try(need[2]) then out[#out + 1] = need[1] end
    end
    -- A step as this reader knows it: its elements.
    local g = #out == 0 and Current()
    if g and g.steps[1] ~= nil and (type(g.steps[1]) ~= "table" or type(g.steps[1].elements) ~= "table") then out[#out + 1] = "currentGuide.steps[].elements" end
    return out
  end,
  watch = function(changed)
    local guide, live
    local wait = 0
    local frame = CreateFrame("Frame")
    frame:SetScript("OnUpdate", function(_, elapsed)
      wait = wait - (elapsed or 0)
      if wait > 0 then return end
      wait = LOOK_EVERY
      local ok, g, l = pcall(Look)
      if not ok then return end
      if guide ~= nil and g ~= guide then changed("guide") changed("guides") end
      if live ~= nil and l ~= live then changed("live") end
      guide, live = g, l
    end)
  end,
  guide = function()
    local g = Current()
    if not g then return nil end
    local info = type(A().guides[g.name]) == "table" and A().guides[g.name] or {}
    local steps = {}
    for i = 1, #g.steps do steps[i] = i end
    return { id = g.name, title = Text(info.title or g.title) or g.name, group = Text(g.group or info.group), steps = steps }
  end,
  step = function(i)
    local s = Current().steps[i]
    if type(s) ~= "table" then return nil end
    return { n = i, title = Title(s) or Text(s.text) or ("#" .. i), note = Text(A().MW and Try(A().MW.getStepNoteText, s)), lines = Lines(s), place = At(s) }
  end,
  live = Live,
  guides = function()
    if not A() then return nil end
    local out = {}
    local faction = UnitFactionGroup and UnitFactionGroup("player")
    for name, g in pairs(type(A().guides) == "table" and A().guides or {}) do
      if type(name) == "string" and type(g) == "table" and (g.faction == nil or faction == nil or g.faction == faction) then
        out[#out + 1] = { id = name, title = Text(g.title) or name, group = Text(g.group), lo = Num(g.minLevel), hi = Num(g.maxLevel) }
      end
    end
    table.sort(out, function(a, b)
      if (a.group or "") ~= (b.group or "") then return (a.group or "") < (b.group or "") end
      if (a.lo or 0) ~= (b.lo or 0) then return (a.lo or 0) < (b.lo or 0) end
      return a.id < b.id
    end)
    for _, g in ipairs(out) do g.levels, g.lo, g.hi = { g.lo, g.hi }, nil, nil end
    return out
  end,
  -- Skip and complete as its slash command gives them; the choice of a guide with its own loader (Guides.lua:148).
  can = function(c)
    if c == "guide" then return A() ~= nil and type(A().G) == "table" and type(A().G.loadGuide) == "function" end
    return (c == "skip" or c == "complete") and type(SlashCmdList.Guidelime) == "function"
  end,
  commands = {
    skip = function() return SlashCmdList.Guidelime("skip") end,
    complete = function() return SlashCmdList.Guidelime("complete") end,
    guide = function(name) return A().G.loadGuide(name) end,
  },
})
