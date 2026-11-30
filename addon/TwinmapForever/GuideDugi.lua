-- The guide of Dugi Guides (all rights reserved: only read live, nothing of it copied), through the global
-- DugisGuideViewer: the guide open is CurrentTitle, its steps the parallel arrays actions, quests1L (the name), quests2
-- (the note), qid, its window's text from GetQuestStepText and TagFormat.ReplaceSpecialTags, the state of each step in
-- DugisGuideUser.QuestState ("C" done, "X" skipped, "U" not yet), the step on in DugisGuideUser.CurrentQuestIndex, the
-- arrow in DugisArrowGlobal.waypoints. Names read in Guides.lua, SmallFrame.lua and arrow.lua of Dugi Guides Forever
-- 1.098, and in the game with M14-F1's probe.
local _, ns = ...

local function D() return DugisGuideViewer end
local function U() return DugisGuideUser end
local Try, Num = ns.Try, ns.Num
local Text = ns.GuideText

-- What each action of Dugi is called in the app.
local KINDS = { A = "accept", T = "turnin", K = "kill", C = "kill", N = "note", R = "go", F = "go", b = "go", f = "talk",
  h = "hearth", H = "hearth", B = "vendor", U = "use" }

-- Every field the reader uses: one missing and the guide is not read.
local NEEDED = {
  { "actions", function() return D().actions end, "table" },
  { "quests1L", function() return D().quests1L end, "table" },
  { "quests2", function() return D().quests2 end, "table" },
  { "qid", function() return D().qid end, "table" },
  { "gtype", function() return D().gtype end, "table" },
  { "GetQuestStepText", function() return D().GetQuestStepText end, "function" },
  { "GetFormattedTitle", function() return D().GetFormattedTitle end, "function" },
  { "TagFormat.ReplaceSpecialTags", function() return D().TagFormat.ReplaceSpecialTags end, "function" },
  { "ReturnTag", function() return D().ReturnTag end, "function" },
  { "getCoords", function() return D().getCoords end, "function" },
  { "DugisGuideUser.CurrentQuestIndex", function() return U().CurrentQuestIndex end, "number" },
  { "DugisGuideUser.QuestState", function() return U().QuestState end, "table" },
}

local function Open() return type(CurrentTitle) == "string" and CurrentTitle ~= "" and CurrentTitle or nil end
local function Count() return Open() and #(D().actions) or 0 end

-- "1429(1-13 Human)#..." is Elwynn Forest from level 1: the map before the brackets, the levels inside.
local function Levels(title) return tonumber(title:match("%((%d+)%-%d+")) end
-- A kind of guide by Dugi's own name for it, that of the tab of its window ("L" is Leveling).
local function Group(kind)
  local tabs = D().Modules and D().Modules.Guides and D().Modules.Guides.tabs
  for _, tab in pairs(type(tabs) == "table" and tabs or {}) do
    if type(tab) == "table" and tab.guidetype == kind then return Text(tab.text) end
  end
end
local function Title(title) return Text(Try(D().GetFormattedTitle, D(), title)) or title end

local function State(i)
  local s = U().QuestState[CurrentTitle .. ":" .. i]
  if i == U().CurrentQuestIndex then return "c" end
  if s == "C" then return "d" end
  if s == "X" then return "s" end
  return "n"
end

-- Where a step goes: the map of its Z tag, else the guide's, and the first coordinates of its note, as Dugi's arrow.
local function At(i)
  local xy = Try(D().getCoords, D(), i)
  local first = type(xy) == "table" and xy[1]
  local m = tonumber(Try(D().ReturnTag, D(), "Z", i)) or tonumber(CurrentTitle:match("^(%d+)%("))
  if type(first) == "table" and Num(first[1]) and Num(first[2]) and m then return { m = m, x = first[1], y = first[2] } end
end

-- The command that follows a mark, as Dugi's small frame does after its check box: to the next step not done.
local function MoveOn()
  local g = D().Modules and D().Modules.Guides
  g.MoveToNextQuest(D():FindNextUnchecked())
  Try(D().UpdateGuideVisualRows)
end

ns.GuideSource({
  name = "Dugi",
  present = function() return type(D()) == "table" end,
  version = function() return Text(Try(C_AddOns and C_AddOns.GetAddOnMetadata or GetAddOnMetadata, "DugisGuideViewerZ", "Version")) end,
  missing = function()
    local out = {}
    for _, need in ipairs(NEEDED) do
      if type(Try(need[2])) ~= need[3] then out[#out + 1] = need[1] end
    end
    return out
  end,
  watch = function(changed)
    -- The arrow and a step's mark have hooks; the step on and the guide open are looked at twice a second.
    if DugisArrowGlobal and DugisArrowGlobal.WaypointsChanged then hooksecurefunc(DugisArrowGlobal, "WaypointsChanged", function() changed("live") end) end
    if D().SetQuestState then hooksecurefunc(D(), "SetQuestState", function() changed("live") end) end
    local title, count, cur, at = nil, nil, nil, 0
    CreateFrame("Frame"):SetScript("OnUpdate", function()
      local now = GetTime()
      if now < at then return end
      at = now + 0.5
      local t, n, c = Open(), Try(Count), U() and U().CurrentQuestIndex
      if t ~= title or n ~= count then changed("guide") end
      if c ~= cur then changed("live") end
      title, count, cur = t, n, c
    end)
  end,
  guide = function()
    local title = Open()
    if not title or Count() == 0 then return nil end
    local shown = {}
    for i = 1, Count() do shown[i] = i end
    return { id = title, title = Title(title), group = Group(D().gtype[title]), shown = shown }
  end,
  -- One step as its row in Dugi's window: its name, and one line of its kind with the row's text.
  step = function(i)
    local d = D()
    local name = Text(Try(d.TagFormat.ReplaceSpecialTags, d.quests1L[i], true, i, true)) or Text(d.quests1L[i])
    local note = Text(Try(d.GetQuestStepText, d, i))
    local q = Num(d.qid[i])
    return { n = i, title = name or note or ("#" .. i), lines = { { k = KINDS[d.actions[i]] or "note", t = note or name, q = q and q > 0 and q or nil } }, at = At(i) }
  end,
  live = function()
    local st, ln, cur, ahead = {}, {}, nil, 0
    for i = 1, Count() do
      local s = State(i)
      st[i] = s
      if s == "c" then cur = i end
      if s == "c" or (cur and s == "n" and ahead < 3) then
        if s == "n" then ahead = ahead + 1 end
        ln[#ln + 1] = { i, { 0 } }
      end
    end
    local out = { cur = cur, st = table.concat(st), ln = ln }
    local w = DugisArrowGlobal and type(DugisArrowGlobal.waypoints) == "table" and DugisArrowGlobal.waypoints[1]
    if type(w) == "table" and Num(w.map) and Num(w.x) and Num(w.y) then
      local i = Num(w.guideIndex)
      out.target = { m = w.map, x = w.x, y = w.y, label = Text(w.desc), k = i and KINDS[D().actions[i]] or nil, q = Num(w.questId) }
    end
    return out
  end,
  guides = function()
    local out = {}
    for title, kind in pairs(D().gtype) do
      if type(title) == "string" then
        -- The levels are in the title already, as Dugi shows it: they only put the list in order.
        out[#out + 1] = { id = title, title = Title(title), group = Group(kind), lo = Levels(title) or 999 }
      end
    end
    table.sort(out, function(a, b) return a.lo < b.lo or (a.lo == b.lo and a.title < b.title) end)
    for _, g in ipairs(out) do g.lo = nil end
    return out
  end,
  -- The window numbers the steps as they are kept.
  index = function(n) if n >= 1 and n <= Count() then return n end end,
  -- No back: Dugi's own goes forward to the first step not done (M14-F1).
  can = function(c)
    local d = D()
    if c == "complete" then return type(d.SetChkToComplete) == "function" and type(d.FindNextUnchecked) == "function" and type(d.Modules and d.Modules.Guides and d.Modules.Guides.MoveToNextQuest) == "function" end
    if c == "skip" then return type(d.SkipQuest) == "function" and type(d.FindNextUnchecked) == "function" and type(d.Modules and d.Modules.Guides and d.Modules.Guides.MoveToNextQuest) == "function" end
    if c == "guide" then return type(d.DisplayViewTabInThread) == "function" end
    return false
  end,
  commands = {
    complete = function() D():SetChkToComplete(U().CurrentQuestIndex, true) MoveOn() end,
    skip = function() D():SkipQuest(U().CurrentQuestIndex) MoveOn() end,
    guide = function(title) return D():DisplayViewTabInThread(title) end,
  },
})
