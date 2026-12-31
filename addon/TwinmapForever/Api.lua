-- TwinmapAPI.v1: how another addon puts its data on the second screen. It registers panels and feeds and says when its
-- data moved; its function is called when the app has the panel open and there is room on the lane (Lane.lua), and what it
-- gives back is checked and copied here. Data only: nothing of theirs is drawn by the game or run by the app.
--
-- v1 only grows: nothing in it changes its meaning or goes away.
--
-- What goes to the app, besides the blocks as the addons write them:
--   times are the PC's clock (seconds since 1970) instead of GetTime(), places percents of the map instead of 0 to 1;
--   a list cut short has of, how many it had ("200 of 312"), the columns of a table ofColumns;
--   a last block { type = "cut", shown, of, skipped } when blocks were left out: shown of so many, and how many of them
--   were of a type not known here;
--   a feed is a block { type = "feed", value, note, tone }, and one more { type = "lines", lines } when it has them: the
--   value moves more often than they do, and only the block that changed goes;
--   marks are a block { type = "marks", key = map, rows = { { key, x, y, t, n, i }, ... }, of } for each map the app has in
--   sight: x and y percents of that map, t the title, n the note, i the number of the picture's file, short for the strip.
--   a workspace suggested goes with what there is to choose from, never on the lane: cols = { { w, cells = { { h, p }, ... } },
--   ... }, w and h percents when they were said, p the panels as the addon wrote them.
-- A panel's id on the lane is "Folder:key", a feed's "Folder:feed:key", marks "Folder:marks:key". What there is to choose from is the section "ext".
-- Broker.lua adds the feeds of LibDataBroker to it, from addons that know nothing of Twinmap.
local _, ns = ...

local Try, IsSecret, Num = ns.Try, ns.IsSecret, ns.Num
local lane = ns.Lane

local LABEL, NOTE, TEXT, KEY = 60, 200, 600, 40        -- characters
local BLOCKS, ROWS, COLUMNS, ITEMS, LINES = 30, 200, 8, 12, 12
local BYTES = 24000                                    -- a panel
local PANELS, FEEDS, GUIDES, MARK_SETS = 8, 8, 4, 8      -- an addon
local WORKSPACES, SIDE, STACK, PLACED = 3, 4, 4, 12    -- an addon; and of one: columns, cells of a column, panels in all
local STEPS, STEP_LINES, AHEAD, CHOICES, ID = 1000, 30, 10, 1000, 300 -- a guide: steps, lines a step, steps with lines in live(), guides to choose from, characters of an id
local MARKS, MARK_BYTES = 500, 48000                   -- marks a map, and bytes of all the maps of a set together
local ACTIONS = 12                                     -- buttons and boxes of a panel
local NOTICES, NOTICE_RATE, NOTICE_TEXT = 3, 6, 100    -- notices of an addon at once, new or changed in a minute, characters
local FAST, SLOWEST = 5, 60 -- milliseconds a second a build may take: one that takes more waits longer for the next, up to so many seconds
local STEP = 20             -- rows read in one frame
local TOLD = 20             -- different problems kept of one build

local FEATURES = { panel = true, feed = true, guide = true, marks = true, actions = true, notices = true, pick = true, workspace = true, select = true, fold = true, route = true }
local v1 = { version = 3 } -- no v1.experimental: there is nothing on trial

---------------------------------------------------------------------------
-- Texts
---------------------------------------------------------------------------

local GONE = { "|c%x%x%x%x%x%x%x%x", "|cn[^:|]*:", "|T.-|t", "|A.-|a", "|K.-|k" }

-- Whole characters only, so many at most: bytes that make none are left out.
local function Characters(s, most)
  if not s:find("[\128-\255]") then return s:sub(1, most) end
  local out = {}
  for ch in s:gmatch("[\1-\127\194-\244][\128-\191]*") do
    if #out >= most then break end
    local lead = ch:byte()
    local len = lead < 128 and 1 or lead < 224 and 2 or lead < 240 and 3 or 4
    if #ch >= len then out[#out + 1] = ch:sub(1, len) end
  end
  return table.concat(out)
end

-- A text as the app shows it: the game's colours, pictures and links taken out (of a link its words stay), no signs of
-- control but the line breaks where lines is true. Nothing when no text is left. picture: given what is between |T and |t,
-- what to put there instead of nothing.
local function Plain(s, most, lines, picture)
  if IsSecret(s) or type(s) ~= "string" then return end
  s = s:sub(1, 4000):gsub("%c", function(c) return c == "\n" and lines and c or " " end)
  if s:find("|", 1, true) then
    s = s:gsub("||", "\1")
    if picture then s = s:gsub("|T(.-)|t", picture) end
    for _, code in ipairs(GONE) do s = s:gsub(code, "") end
    s = s:gsub("|H.-|h(.-)|h", "%1"):gsub("|n", lines and "\n" or " "):gsub("|[cCrRtTaAhHkK]?", ""):gsub("\1", "|")
  end
  s = Characters(s:gsub("^%s+", ""), most):match("^.*%S")
  return s
end

-- A title that begins with our name is ours: other addons name themselves.
-- ponytail: letters that only look the same (a Cyrillic T) pass; the addon's own name stands beside every title anyway.
local function Ours(title) return title:lower():gsub("%W", ""):find("^twinmap") ~= nil end

---------------------------------------------------------------------------
-- Clocks
---------------------------------------------------------------------------

-- From GetTime() to the PC's clock, measured once: measured again it would differ a little, and every time sent would look
-- new. time() has whole seconds, so it is taken in the frame the second changes, a moment after the interface loads.
-- ponytail: a PC's clock set right during the session, or a PC that slept, stays off until a /reload.
local offset, second
local function Tune(elapsed)
  local now = Num(Try(time))
  if second and now and now ~= second and elapsed < 0.1 then offset = math.floor((now - GetTime()) * 100 + 0.5) / 100 end
  second = now
end
local function Clock(t)
  offset = offset or (Num(Try(time)) or 0) + 0.5 - GetTime()
  return t + offset
end

---------------------------------------------------------------------------
-- What may be in a block. A reader takes what the addon wrote and gives back a copy of what holds, or nothing; a list that
-- was cut gives back how many it had too. c: the reading under way, { order, told, bytes, ... }.
---------------------------------------------------------------------------

local function NewReading() return { told = {}, order = {}, path = "", bytes = 0, work = 0, skipped = 0 } end

-- The same thing wrong on many rows is said once, with the first rows it is on.
local function Say(c, what)
  what = (c.at and c.at .. ": " or "") .. c.path .. what
  local t = c.told[what]
  if not t then
    if #c.order >= TOLD then return end
    t = { n = 0 }
    c.told[what], c.order[#c.order + 1] = t, what
  end
  if c.row then
    t.n = t.n + 1
    if t.n <= 3 then t[t.n] = c.row end
  end
end

local function Problems(c)
  local out = {}
  for i, what in ipairs(c.order) do
    local t = c.told[what]
    if t.n > 0 then what = what .. " (" .. table.concat(t, ", ") .. (t.n > 3 and " and " .. t.n - 3 .. " more" or "") .. ")" end
    out[i] = what
  end
  return out
end

local function Table(v) return not IsSecret(v) and type(v) == "table" and not (issecrettable and issecrettable(v)) end
local function List(v) return Table(v) and (IsSecret(v[1]) or v[1] ~= nil or next(v) == nil) end
local function Finite(v)
  v = Num(v)
  if v and v == v and v > -math.huge and v < math.huge then return v end
end
local function Whole(v)
  v = Finite(v)
  if v and v > 0 and v < 2 ^ 31 and v == math.floor(v) then return v end
end
local function Said(most, lines) return function(v) return Plain(v, most, lines) end end
local function One(...)
  local all = {}
  for _, word in ipairs({ ... }) do all[word] = true end
  return function(v) if not IsSecret(v) and type(v) == "string" and all[v] then return v end end
end
local Label, Note, Tone, Per = Said(LABEL), Said(NOTE), One("good", "warn", "bad", "dim", "accent"), One("second", "minute", "hour", "day")
local function Yes(v) if not IsSecret(v) and v == true then return true end end
local function Func(v) if not IsSecret(v) and type(v) == "function" then return v end end
local function Key(v)
  if Finite(v) then v = tostring(v) end
  if IsSecret(v) or type(v) ~= "string" then return end
  v = Characters(v:sub(1, 4000):gsub("%c", " "), KEY)
  return v ~= "" and v or nil
end
local function Title(v, c)
  v = Label(v)
  if v and Ours(v) then return Say(c, "a title that begins with Twinmap passes for Twinmap's own") end
  return v
end
local function Time(v)
  v = Finite(v)
  return v and Clock(v)
end
-- A hundred times as much: ns.Json keeps two decimals, and a map is wide.
local function Place(v)
  if not Table(v) then return end
  local map, x, y = Whole(v.map), Finite(v.x), Finite(v.y)
  if map and x and y and x >= 0 and x <= 1 and y >= 0 and y <= 1 then return { map = map, x = x * 100, y = y * 100 } end
end

-- A value: a text, a number, or a table with one of these, which says what it is. The text beside it is the name to show,
-- and all there is to show of a kind not known here.
local Value
local KINDS = {
  { "money", Finite }, { "percent", Finite }, { "seconds", Finite }, { "ends", Time }, { "since", Time },
  { "item", Whole }, { "spell", Whole }, { "quest", Whole }, { "npc", Whole }, { "object", Whole },
  { "class", Said(20) }, { "place", Place },
  { "rate", function(v, depth) if depth < 3 then return Value(v, depth + 1) end end }, -- it may hold itself
}
function Value(v, depth)
  if IsSecret(v) then return end
  if type(v) == "string" then return Note(v) end
  if type(v) == "number" then return Finite(v) end
  if not Table(v) then return end
  for _, kind in ipairs(KINDS) do
    local name, held = kind[1], v[kind[1]]
    if IsSecret(held) then return end
    if held ~= nil and held ~= false then
      held = kind[2](held, depth)
      local out = { [name] = held, text = Label(v.text) }
      if name == "rate" then out.per = Per(v.per) end
      if held ~= nil and (name ~= "rate" or out.per) then return out end
      return
    end
  end
  return Label(v.text)
end
local function AnyValue(v) return Value(v, 1) end

-- { done, total }, or { from = , ends = }: a stretch of time the app counts by itself.
local function Progress(v)
  if not Table(v) then return end
  local done, total = Finite(v[1]), Finite(v[2])
  if done and total then return total > 0 and not IsSecret(v[3]) and v[3] == nil and { done, total } or nil end
  local from, ends = Finite(v.from), Finite(v.ends)
  if from and ends and ends > from then return { from = Clock(from), ends = Clock(ends) } end
end

-- The fields a table may have: a name and its reader, one after the other; "!" after a name: it must be there.
local function Shape(...)
  local shape = { known = { type = true, fallback = true } }
  for i = 1, select("#", ...), 2 do
    local name, read = select(i, ...)
    local must = name:sub(-1) == "!"
    if must then name = name:sub(1, -2) end
    shape[#shape + 1] = { name = name, read = read, must = must }
    shape.known[name] = true
  end
  return shape
end

local function Fields(v, shape, c)
  if not Table(v) then return Say(c, "not a table") end
  local out = {}
  for _, f in ipairs(shape) do
    local there, held, total = v[f.name], nil, nil
    local secret = IsSecret(there)
    local none = not secret and (there == nil or there == false) -- false is nothing: tone = low and "bad" is how Lua is written
    if not none and not secret then held, total = f.read(there, c) end
    if held ~= nil then
      out[f.name] = held
      if total then out[f.name == "columns" and "ofColumns" or "of"] = total end
    elseif f.must then
      return Say(c, f.name .. (none and " is missing" or secret and " is hidden from addons by the game now" or " is not right"))
    elseif not none then
      Say(c, f.name .. (secret and " is hidden from addons by the game now, left out" or " is not right, left out"))
    end
  end
  local n = 0
  for k in next, v do
    n = n + 1
    if n > 40 then break end -- a table full of something else
    if not IsSecret(k) and not shape.known[k] then Say(c, (Key(k) or "a key that is no text") .. " is not known, left out") end
  end
  return out
end

-- Counts a thing of the addon's for the size of the panel; false when it does not fit any more.
local function Fits(c, held)
  local size = #ns.Json(held) + 1
  if c.bytes + size > (c.most or BYTES) then c.full = true return false end
  c.bytes = c.bytes + size
  return true
end

-- So much read, in rows: enough for one frame, and the rest is for the next.
local function Work(c, rows)
  c.work = c.work + rows
  if c.work >= STEP then
    c.work = 0
    coroutine.yield()
  end
end

-- A list of tables of one shape, most at most. keyed: rows, each with a key of its own, which count for the size.
local function Tables(name, most, shape, keyed)
  return function(v, c)
    if not List(v) then return end
    local out, seen, total = {}, {}, #v
    c.path = name .. ": "
    for i = 1, math.min(total, most) do
      c.row = i
      local held = Fields(v[i], shape, c)
      if held and keyed then
        if seen[held.key] then
          Say(c, 'the key "' .. held.key .. '" is there twice')
          held = nil
        elseif not Fits(c, held) then break end
      end
      if held then
        if keyed then seen[held.key] = true end
        out[#out + 1] = held
      end
      if keyed then Work(c, 1) end
    end
    c.path, c.row = "", nil
    if total > most then Say(c, ("%d %s, the first %d shown"):format(total, name, most)) end
    return out, (c.full or total > most) and total or nil
  end
end
local function Cells(v)
  if not List(v) then return end
  local out = {}
  for i = 1, math.min(#v, COLUMNS) do
    local held = Value(v[i], 1)
    out[i] = held == nil and "" or held
  end
  return out
end
local function Lines(v, c)
  if not List(v) then return end
  local out = {}
  for i = 1, math.min(#v, LINES) do
    local held = Value(v[i], 1)
    if held == nil then Say(c, "line " .. i .. " is not right, left out") else out[#out + 1] = held end
  end
  return out
end

local ROW = Shape("key!", Key, "what!", AnyValue, "count", Finite, "value", AnyValue, "note", Note, "progress", Progress,
  "tone", Tone, "done", Yes, "place", Place, "group", Label)
local TYPES = {
  -- fold: a click on it folds the blocks down to the next heading, in the app alone, which knows it by its key.
  heading = Shape("text!", Label, "key", Key, "fold", Yes),
  text = Shape("text!", Said(TEXT, true), "tone", Tone),
  stats = Shape("items!", Tables("items", ITEMS, Shape("label!", Label, "value!", AnyValue, "note", Label, "tone", Tone))),
  progress = Shape("what!", AnyValue, "progress!", Progress, "note", Note, "tone", Tone),
  -- select: the player selects one of its rows, in the app alone: neither the game nor the addon hears of it.
  list = Shape("key!", Key, "title", Label, "select", Yes, "rows!", Tables("rows", ROWS, ROW, true), "empty", Note),
  table = Shape("key!", Key, "title", Label, "select", Yes, "columns!", Tables("columns", COLUMNS, Shape("title!", Label)),
    "rows!", Tables("rows", ROWS, Shape("key!", Key, "cells!", Cells, "tone", Tone), true), "empty", Note),
  -- Buttons and boxes: a click goes back to the panel's act(key, on), the new state of a box as on. on: a box ticked, a
  -- button lit. pick: the buttons are one choice, drawn joined. row: the key of a list or a table with select; the buttons
  -- are for the row selected there, and act gets its key too.
  actions = Shape("pick", Yes, "row", Key, "items!", Tables("items", ACTIONS, Shape("key!", Key, "label!", Label, "check", Yes, "on", Yes))),
}
ns.ApiTypes = TYPES -- a test gives one a later version
-- A picture of the game: the number of its file, or its path, which the game turns into that number.
local function Icon(v)
  if not IsSecret(v) and type(v) == "string" then v = Num(Try(GetFileIDFromPath, v)) end
  return Whole(v)
end
local function Unit(v)
  v = Finite(v)
  if v and v >= 0 and v <= 1 then return v end
end
local MARK = Shape("key!", Key, "x!", Unit, "y!", Unit, "title", Label, "note", Note, "icon", Icon)
local FEED = Shape("value!", AnyValue, "note", Note, "tone", Tone, "lines", Lines)
local PANEL_DEF = Shape("title!", Title, "build!", Func, "about", Note, "empty", Note, "act", Func)
local FEED_DEF = Shape("title!", Title, "read!", Func, "about", Note)
local MARKS_DEF = Shape("title!", Title, "icon!", Icon, "build!", Func, "about", Note)
local INFO = Shape("title", Title)

-- A workspace suggested: its columns from left to right, each a list of cells from top to bottom, each a panel or a list of
-- them, one behind the other. Twinmap's panels by these names, which stay as they are for good; the addon's own as
-- "my:" and the key. Whether the addon has that panel is looked at when the suggestion goes (Placed): it may come later.
local OURS = {}
for _, name in ipairs({ "map", "now", "next", "attention", "pins", "quests", "nearby", "experience", "shopping", "guide", "character",
  "bags", "bank", "inventory", "professions", "spellbook", "talents", "auction", "feeds" }) do OURS[name] = true end
local function Share(v, name, c)
  if not IsSecret(v) and (v == nil or v == false) then return end
  local held = Finite(v)
  if held and held > 0 and held <= 100 then return held end
  Say(c, name .. " is a number up to 100, left out")
end
local function Columns(v, c)
  if not List(v) then return end
  local out, seen, placed = {}, {}, 0
  local function Panel(name)
    if IsSecret(name) or type(name) ~= "string" or not (OURS[name] or name:find("^my:[a-z0-9_-]+$")) then
      return Say(c, (Key(name) or "something that is no text") .. " is no panel, left out")
    end
    if seen[name] then return Say(c, name .. " is there twice") end
    if placed >= PLACED then return Say(c, ("%d panels at most, the rest left out"):format(PLACED)) end
    seen[name], placed = true, placed + 1
    return name
  end
  if #v > SIDE then Say(c, ("%d columns, the first %d kept"):format(#v, SIDE)) end
  for i = 1, math.min(#v, SIDE) do
    local col, cells = v[i], {}
    c.path = "column " .. i .. ": "
    if not Table(col) then Say(c, "not a table")
    else
      if #col > STACK then Say(c, ("%d cells, the first %d kept"):format(#col, STACK)) end
      for j = 1, math.min(#col, STACK) do
        local cell, p = col[j], {}
        if not Table(cell) then cell = { cell } end
        for k = 1, math.min(#cell, PLACED + 1) do p[#p + 1] = Panel(cell[k]) end
        if p[1] then cells[#cells + 1] = { p = p, h = Share(cell.height, "height", c) } end
      end
      if cells[1] then out[#out + 1] = { cells = cells, w = Share(col.width, "width", c) } end
    end
  end
  c.path = ""
  return out[1] and out or nil
end
local WORKSPACE_DEF = Shape("title!", Title, "columns!", Columns, "about", Note)

-- A guide (Guide.lua sends it, on sections of its own). An id is given back as it is with the commands: not made plain,
-- only no signs of control.
local function GuideId(v)
  if Finite(v) then v = tostring(v) end
  if IsSecret(v) or type(v) ~= "string" or v == "" or #v > ID or v:find("%c") then return end
  return v
end
local function Pair(v)
  if not Table(v) then return end
  local a, b = Finite(v[1]), Finite(v[2])
  if a and b then return { a, b } end
end
local function Unit(v)
  v = Finite(v)
  if v and v >= 0 and v <= 1 then return v end
end
local function Raw(v) if List(v) then return v end end
local LINE_KIND = One("accept", "turnin", "kill", "collect", "use", "talk", "train", "vendor", "go", "hearth", "note")
local STATES = { done = "d", skipped = "s", current = "c", next = "n", later = "x" }
local GUIDE_LINE = Shape("text!", Note, "kind", LINE_KIND, "quest", Whole, "done", Yes, "progress", Pair)
local GUIDE_STEP = Shape("title!", Note, "n", Whole, "note", Said(TEXT), "why", Note, "chapter", Said(100), "level", Finite,
  "lines", Tables("lines", STEP_LINES, GUIDE_LINE), "place", Place)
local GUIDE_HEAD = Shape("id!", GuideId, "title", Note, "group", Said(100), "steps!", Raw)
local TARGET = Shape("map!", Whole, "x!", Unit, "y!", Unit, "label", Note, "kind", LINE_KIND, "quest", Whole)
local NOW = Shape("done", Yes, "progress", Pair)
local function States(v, c)
  if not List(v) then return end
  local out = {}
  for i = 1, math.min(#v, STEPS) do
    local word = v[i]
    out[i] = not IsSecret(word) and STATES[word] or "n"
    if out[i] == "n" and word ~= "next" then Say(c, "states: " .. i .. " is not a state, taken as next") end
  end
  return out
end
-- The lines of a few steps as they stand now, by the n of their step: { [n] = { { done, progress }, ... } }.
local function Standing(v, c)
  if not Table(v) then return end
  local out, n = {}, 0
  for step, lines in next, v do
    n = n + 1
    if n > AHEAD then Say(c, ("lines: of %d steps at most"):format(AHEAD)) break end
    local row = { Whole(step) }
    if not row[1] or not List(lines) then Say(c, "lines: " .. (Key(step) or "?") .. " is not right, left out")
    else
      for i = 1, math.min(#lines, STEP_LINES) do
        local held = Fields(lines[i], NOW, c) or {}
        local p = held.progress
        row[i + 1] = p and { held.done and 1 or 0, p[1], p[2] } or { held.done and 1 or 0 }
      end
      out[#out + 1] = row
    end
  end
  return out
end
local GUIDE_LIVE = Shape("id", GuideId, "current", Whole, "states", States, "lines", Standing,
  "target", function(v, c) return Fields(v, TARGET, c) end)
local CHOICE = Shape("id!", GuideId, "title", Note, "group", Said(100), "levels", Pair)
local COMMANDS = Shape("prev", Func, "next", Func, "skip", Func, "unskip", Func, "complete", Func, "goto", Func, "guide", Func)
local GUIDE_DEF = Shape("title!", Title, "guide!", Func, "step", Func, "live", Func, "guides", Func,
  "commands", function(v, c)
    c.path = "commands: "
    local out = Fields(v, COMMANDS, c)
    c.path = ""
    return out
  end, "about", Note)

-- What a guide addon gives, read and made into what goes to the app (the sections of Guide.lua, as M14 made them): the
-- same for an addon of the API and for Twinmap's own readers of the guide addons. Each gives nil and its problems when
-- nothing holds. They never yield.
local function Read(shape, v, at)
  local c = NewReading()
  c.at = at
  local ok, held = pcall(Fields, v, shape, c)
  if not ok then held = nil Say(c, "it cannot be read") end
  return held, Problems(c)
end
local function Wire(line)
  return { k = line.kind or "note", t = line.text, q = line.quest, d = line.done and 1 or nil, c = line.progress }
end
ns.GuideRead = {
  -- The guide open: { id, title, group, steps = the list as given }.
  head = function(v) return Read(GUIDE_HEAD, v) end,
  -- A step, n by default its place among the steps.
  step = function(v, place)
    local held, problems = Read(GUIDE_STEP, v, "step " .. place)
    if not held then return nil, problems end
    local lines = held.lines and {}
    for i, line in ipairs(held.lines or {}) do lines[i] = Wire(line) end
    local at = held.place
    return { n = held.n or place, title = held.title, note = held.note, why = held.why, ch = held.chapter, lv = held.level,
      lines = lines, at = at and { m = at.map, x = at.x, y = at.y } }, problems
  end,
  -- Where the guide stands now. places: the place among those given of each step sent, in order, for the states.
  live = function(v, places)
    local held, problems = Read(GUIDE_LIVE, v, "live")
    if not held then return nil, problems end
    local out, st, t = { id = held.id, cur = held.current, ln = held.lines }, held.states, held.target
    if st and places then
      local letters = {}
      for i, place in ipairs(places) do letters[i] = st[place] or "n" end
      out.st = table.concat(letters)
    end
    if t then out.target = { m = t.map, x = t.x * 100, y = t.y * 100, label = t.label, k = t.kind, q = t.quest } end
    return out, problems
  end,
  -- The guides to choose from.
  list = function(v)
    if not List(v) then return nil, { "guides gave no list" } end
    local c, out = NewReading(), {}
    for i = 1, math.min(#v, CHOICES) do
      c.at = "guide " .. i
      local ok, held = pcall(Fields, v[i], CHOICE, c)
      if ok and held then
        local levels = held.levels or {}
        out[#out + 1] = { id = held.id, title = held.title or held.id, group = held.group, lo = levels[1], hi = levels[2] }
      end
    end
    return out, Problems(c)
  end,
}

-- A type added after the first version has since, the version of the app that draws it: an older app gets the fallback.
local function Draws(shape)
  if not shape or not shape.since then return shape ~= nil end
  local inbox = ns.db and ns.db.inbox
  local app = type(inbox) == "table" and type(inbox.parts) == "table" and inbox.parts.latest
  return type(app) == "string" and not ns.Newer(shape.since, app)
end

-- Buttons for a row are for an app that says which: to one of before they do not go, and act never comes with no row.
local function ForRow(b) return IsSecret(b.row) or (b.row ~= nil and b.row ~= false) end
local function Drawn(b, kind) return Draws(TYPES[kind or ""]) and not (kind == "actions" and ForRow(b) and not lane.row) end

-- The blocks an addon gave, as they go, and what was wrong with them. Yields now and then: a long panel takes a few frames.
-- canAct: the panel has an act function; without one its buttons would do nothing, and they are left out.
local function ReadBlocks(blocks, canAct)
  local c = NewReading()
  local acts, nActs = {}, 0 -- the keys of the buttons and boxes so far: one key, one thing to click, in the whole panel
  if not List(blocks) then Say(c, "build gave no list of blocks") return nil, Problems(c) end
  local out, keys, total = {}, {}, #blocks
  if total > BLOCKS then Say(c, ("%d blocks, the first %d shown"):format(total, BLOCKS)) end
  local left = math.max(0, total - BLOCKS) -- the blocks with no room
  for i = 1, math.min(total, BLOCKS) do
    local b, kind = blocks[i], nil
    for _ = 1, 5 do -- a fallback may have one too, or be itself
      kind = Table(b) and not IsSecret(b.type) and type(b.type) == "string" and b.type or nil
      if Drawn(b, kind) or not (Table(b) and Table(b.fallback)) then break end
      b = b.fallback
    end
    c.at = ("block %d (%s)"):format(i, kind and Key(kind) or "?")
    if not Drawn(b, kind) then
      Say(c, Draws(TYPES[kind or ""]) and "buttons for a row need a newer Twinmap app, left out" or "this type is not known here, left out")
      c.skipped = c.skipped + 1
    else
      local held = Fields(b, TYPES[kind], c)
      if held and kind == "actions" then
        if not canAct then
          Say(c, "the panel has no act function, left out")
          held = nil
        elseif ForRow(b) and not held.row then held = nil -- said already: never buttons with no row in place of those
        else
          local items = {}
          if held.row and held.pick then
            Say(c, "pick is not for the buttons of a row, left out")
            held.pick = nil
          end
          for _, item in ipairs(held.items) do
            if held.row and item.check then Say(c, 'the box "' .. item.key .. '" is left out: only buttons are for a row')
            elseif acts[item.key] then Say(c, 'the key "' .. item.key .. '" is there twice')
            elseif nActs >= ACTIONS then Say(c, ("%d buttons and boxes in a panel at most"):format(ACTIONS))
            else acts[item.key], nActs, items[#items + 1] = true, nActs + 1, item end
          end
          held.items = items
        end
      end
      if held and held.fold and not held.key then
        Say(c, "a heading that folds needs a key, fold left out")
        held.fold = nil
      end
      if held and held.key and keys[held.key] then
        Say(c, 'the key "' .. held.key .. '" is there twice')
        held = nil
      end
      if held then
        held.type = kind
        local rows = held.rows -- counted already
        held.rows = nil
        local full = c.full
        if not Fits(c, held) and not (full and rows) then held, left = nil, left + 1 end
        if held then
          held.rows = rows
          if held.key then keys[held.key] = true end
          out[#out + 1] = held
        end
      end
      if c.full then
        Say(c, ("over %d KB, cut here"):format(BYTES / 1000))
        left = left + math.min(total, BLOCKS) - i
        break
      end
    end
    Work(c, 4)
  end
  -- The list of a row may come after its buttons: looked for once all are read.
  c.at = nil
  local from = {}
  for _, b in ipairs(out) do if b.select then from[b.key] = true end end
  for i = #out, 1, -1 do
    local row = out[i].type == "actions" and out[i].row
    if row and not from[row] then
      Say(c, 'buttons for a row of "' .. row .. '", left out: no list or table has that key and select')
      table.remove(out, i)
    end
  end
  if left > 0 or c.skipped > 0 then
    out[#out + 1] = { type = "cut", shown = #out, of = total, skipped = c.skipped > 0 and c.skipped or nil }
  end
  return out, Problems(c)
end

local function ReadFeed(got)
  local c = NewReading()
  local held = Fields(got, FEED, c)
  if not held then return nil, Problems(c) end
  local lines = held.lines
  held.type, held.lines = "feed", nil
  return { held, lines and #lines > 0 and { type = "lines", lines = lines } or nil }, Problems(c)
end

-- The marks of each map asked, { { map, marks }, ... }, as they go.
local MarkRows = Tables("marks", MARKS, MARK, true)
local function ReadMarks(all)
  local c = NewReading()
  c.most = MARK_BYTES
  local out = {}
  for _, got in ipairs(all) do
    c.at = "map " .. got.map
    local rows, total = {}, nil
    if got.marks ~= nil then
      rows, total = MarkRows(got.marks, c)
      if not rows then rows = {} Say(c, "build gave no list of marks") end
    end
    for i, m in ipairs(rows) do rows[i] = { key = m.key, x = m.x * 100, y = m.y * 100, t = m.title, n = m.note, i = m.icon } end
    out[#out + 1] = { type = "marks", key = got.map, rows = rows, of = total }
    if c.full then
      c.at = nil
      Say(c, ("over %d KB, cut here"):format(MARK_BYTES / 1000))
      break
    end
  end
  return out, Problems(c)
end

---------------------------------------------------------------------------
-- Running what is theirs
---------------------------------------------------------------------------

-- Calls a function of another addon: whether it went well, and what it gave or why not. In a coroutine of its own, so that
-- one that yields cannot stop ours. One that never ends is ended by the game ("script ran too long"), as an error.
local function Call(fn, ...)
  local co = coroutine.create(function(...) return fn(...) end)
  local ok, got = coroutine.resume(co, ...)
  if not ok then return false, Plain(Try(tostring, got), NOTE) or "an error with no words" end
  if coroutine.status(co) ~= "dead" then return false, "it yields, and is not gone on with" end
  return true, got
end

-- Runs a reading of ours, yielding where it yields, with its errors kept in: a table of theirs may be anything. (The game's
-- Lua cannot yield through pcall.)
local function Steps(fn, ...)
  local co = coroutine.create(fn)
  local ok, a, b = coroutine.resume(co, ...)
  while ok and coroutine.status(co) ~= "dead" do
    coroutine.yield()
    ok, a, b = coroutine.resume(co)
  end
  return ok, a, b
end

local function Stopwatch() return Num(Try(debugprofilestop)) or 0 end -- milliseconds

-- A panel or a feed built, from the lane: the blocks to send, or nothing to leave what is there.
local function Build(s)
  if not s.available then return end
  local from = Stopwatch()
  local ok, got = Call(s.make)
  local took = math.max(0, Stopwatch() - from)
  -- One slow time alone is no reason to wait: the addon may have been loading.
  local slow = math.min(took, s.took or 0)
  s.took, s.builds = took, s.builds + 1
  local blocks, problems
  if not ok then problems = { s.calls .. " failed: " .. got }
  elseif got ~= nil then
    ok, blocks, problems = Steps(s.read, got, s.act ~= nil)
    if not ok then blocks, problems = nil, { s.calls .. " gave something that cannot be read: " .. (Plain(Try(tostring, blocks), NOTE) or "?") } end
    ok = blocks ~= nil
  end
  if blocks and s.kind == "panel" then
    -- What may be clicked now, whether it is a box, and the rows it may be for: a click on anything else is not the addon's
    -- to have.
    s.keys, s.rowsOf = {}, {}
    local rows = {}
    for _, b in ipairs(blocks) do
      if b.select then
        rows[b.key] = {}
        for _, r in ipairs(b.rows) do rows[b.key][r.key] = true end
      end
    end
    for _, b in ipairs(blocks) do
      if b.type == "actions" then for _, item in ipairs(b.items) do s.keys[item.key], s.rowsOf[item.key] = item.check == true, b.row and rows[b.row] end end
    end
  end
  if ok then s.fails, s.err = 0, nil
  else
    s.fails = s.fails + 1
    s.err = s.err or problems[1] -- the first, until it is right again: the list is not to change at every try
  end
  s.problems = problems or {}
  s.every = math.min(SLOWEST, math.max(1, slow / FAST, s.fails > 0 and 2 ^ math.min(s.fails, 6) or 0))
  s.lane.nextAt = math.max(s.lane.nextAt, GetTime() + s.every)
  return blocks
end

---------------------------------------------------------------------------
-- The API
---------------------------------------------------------------------------

local providers = {} -- in the order they came: { id, title, all = { surfaces in order }, problem }
local refused = {}   -- the last things refused with no addon to put them under, for /twinmap api

-- A panel or a feed, on the lane. def: what it is called and the function that makes it, under the name calls. read: what
-- checks what that gives.
local function New(id, kind, key, def, calls, read, notes)
  local s = { id = id .. (kind == "panel" and ":" or ":" .. kind .. ":") .. key, key = key, kind = kind, title = def.title, about = def.about, empty = def.empty,
    icon = def.icon, act = def.act, make = def[calls], calls = calls, read = read, available = true, builds = 0, fails = 0, every = 1, notes = notes or {}, problems = {} }
  if kind == "marks" then
    -- Called once for each map the app has in sight: MapUtils' getPins(mapID) is written so, and so are the addons it calls.
    local build = s.make
    s.make = function()
      local all = {}
      for i, map in ipairs(lane.maps) do all[i] = { map = map, marks = build(map) } end
      return all
    end
  end
  s.lane = lane.Add(s.id, function() return Build(s) end)
  s.lane.maps = kind == "marks"
  return s
end

-- The answer to what cannot be: nil, and why. Kept for /twinmap api, with the addon when it is known.
local function No(why, p)
  if p then p.problem = why
  else
    refused[#refused + 1] = why
    if #refused > 10 then table.remove(refused, 1) end
  end
  return nil, why
end

-- A table of theirs read against a shape at once: what holds, or nil and the first thing wrong.
local function ReadNow(v, shape)
  local c = NewReading()
  local ok, held = pcall(Fields, v, shape, c)
  local problems = Problems(c)
  if not ok or not held then return nil, problems[1] or "it cannot be read" end
  return held, nil, problems
end

-- Whether id is the folder of an addon there is, and its title in its .toc; nil and why when it is not.
-- To be seen in the game: what GetAddOnInfo answers for one that is not there. Where it cannot be asked any id is taken.
local function AddOn(id)
  local no = "the id is the name of your addon's folder"
  if IsSecret(id) or type(id) ~= "string" or id == "" then return nil, no end
  if id:lower() == "twinmapforever" then return nil, "that is Twinmap itself: " .. no end
  local ask = C_AddOns and C_AddOns.GetAddOnInfo or GetAddOnInfo
  if not ask then return true end
  local ok, name, title, _, _, reason = pcall(ask, id)
  if not ok or name == nil or reason == "MISSING" then return nil, no .. ", and there is no " .. (Key(id) or "such addon") end
  if name ~= id then return nil, no .. ": " .. tostring(name) end
  return true, Label(title)
end

-- A new panel, feed or guide of an addon: the def read, or nil and why.
local function Fresh(p, kind, most, shape, key, def)
  if IsSecret(key) or type(key) ~= "string" or #key > 32 or not key:find("^[a-z0-9_-]+$") then
    return No("the key is small letters, digits, - and _, 32 at most", p)
  end
  local n = 0
  for _, s in ipairs(p.all) do
    if s.kind == kind then
      n = n + 1
      if s.key == key then return No("this addon has a " .. kind .. " called " .. key .. " already", p) end
    end
  end
  if n >= most then return No(("an addon has %d %ss at most"):format(most, kind), p) end
  local held, why, notes = ReadNow(def, shape)
  if not held then return No(kind .. " " .. key .. ": " .. why, p) end
  return held, notes
end

-- What every surface gives back. changed(what), shown() and gone() are the surface's own.
local function Handle(p, s, changed, shown, gone)
  local out = {}
  function out.Changed(_, what) changed(what) end
  function out.SetTitle(_, title)
    local c = NewReading()
    title = Title(title, c)
    if not title then return No(s.kind .. " " .. s.key .. ": " .. (c.order[1] or "a title is a text"), p) end
    s.title = title
    return true
  end
  function out.SetAvailable(_, on, reason)
    s.available = not IsSecret(on) and on and true or false
    s.off = not s.available and (Note(reason) or true) or nil
    changed("available")
  end
  function out.IsShown() return not s.gone and shown() and ns.AppRuns() == true end
  function out.Remove()
    if s.gone then return end
    s.gone = true
    gone()
    for i, other in ipairs(p.all) do if other == s then table.remove(p.all, i) break end end
  end
  return out
end

local function Surface(p, kind, most, shape, calls, read)
  return function(_, key, def)
    local held, notes = Fresh(p, kind, most, shape, key, def)
    if not held then return nil, notes end
    local s = New(p.id, kind, key, held, calls, read, notes)
    p.all[#p.all + 1] = s
    return Handle(p, s, function() lane.Changed(s.lane) end, function() return lane.IsOpen(s.lane) end, function() lane.Remove(s.id) end)
  end
end

-- A guide goes to the Guide panel the way the guides of the addons Twinmap reads by itself go (Guide.lua): not on the
-- lane, on sections of its own. The addon's functions are fenced in; the first error stays until guide() works again.
local function GuideSurface(p)
  return function(_, key, def)
    local held, notes = Fresh(p, "guide", GUIDES, GUIDE_DEF, key, def)
    if not held then return nil, notes end
    local s = { id = p.id .. ":guide:" .. key, key = key, kind = "guide", title = held.title, about = held.about, available = true,
      notes = notes, problems = {}, name = p.title, public = true }
    local function Fenced(fn, name)
      return fn and function(...)
        local ok, got = Call(fn, ...)
        if not ok then
          s.err = s.err or name .. " failed: " .. got
          return nil
        end
        if name == "guide" then s.err = nil end
        return got
      end
    end
    s.guide, s.step, s.live, s.guides = Fenced(held.guide, "guide"), Fenced(held.step, "step"), Fenced(held.live, "live"), Fenced(held.guides, "guides")
    if held.commands then
      s.commands = {}
      for c, fn in pairs(held.commands) do s.commands[c] = Fenced(fn, c) end
    end
    function s.present() return s.available and not s.gone and not lane.off[p.id] end
    function s.watch(changed) s.changed = changed end
    p.all[#p.all + 1] = s
    ns.GuideAdd(s)
    return Handle(p, s, function(what)
      if what == nil or what == "live" or what == "guides" then
        if s.changed then s.changed(what or "live") end
      else -- another guide, or it is there or not now: which guide is followed is looked at again
        if s.changed then s.changed("guide") end
        ns.GuideChoose()
      end
    end, function() return ns.GuideFollowed(s) end, function() ns.GuideRemove(s) end)
  end
end

-- The columns of a workspace without the panels its addon does not have, or nil when none is left; and which they are.
local function Placed(p, s)
  local mine, out, gone = {}, {}, {}
  for _, other in ipairs(p.all) do if other.kind == "panel" then mine["my:" .. other.key] = true end end
  for _, col in ipairs(s.cols) do
    local cells = {}
    for _, cell in ipairs(col.cells) do
      local there = {}
      for _, name in ipairs(cell.p) do
        if OURS[name] or mine[name] then there[#there + 1] = name else gone[#gone + 1] = name end
      end
      if there[1] then cells[#cells + 1] = { p = there, h = cell.h } end
    end
    if cells[1] then out[#out + 1] = { cells = cells, w = col.w } end
  end
  return out[1] and out or nil, gone
end

-- A workspace suggested: said once with what there is to choose from, and nothing of it is ever asked again.
local function WorkspaceSurface(p)
  return function(_, key, def)
    local held, notes = Fresh(p, "workspace", WORKSPACES, WORKSPACE_DEF, key, def)
    if not held then return nil, notes end
    local s = { id = p.id .. ":workspace:" .. key, key = key, kind = "workspace", title = held.title, about = held.about, cols = held.columns,
      available = true, notes = notes, problems = {} }
    p.all[#p.all + 1] = s
    local out = Handle(p, s, function() end, function() return false end, function() end)
    out.Changed, out.IsShown = nil, nil -- it has no data, and is the player's once added
    return out
  end
end

function v1.Register(id, info)
  local there, title = AddOn(id)
  if not there then return No(title) end
  for _, p in ipairs(providers) do
    if p.id == id then return No(id .. " is registered already", p) end
  end
  if info ~= nil then
    local held, why, notes = ReadNow(info, INFO)
    if not held then return No(id .. ": " .. why) end
    -- A title that does not hold is refused, not left out: the addon would go by another name than it thinks.
    why = notes[1] or ""
    if why:find("^title ") or why:find("^a title ") then return No(id .. ": " .. why) end
    title = held.title or title
  end
  title = title or Label(id) or id
  if Ours(title) then return No(id .. ": a title that begins with Twinmap passes for Twinmap's own") end
  local p = { id = id, title = title, all = {}, notices = {}, noticed = {} }
  providers[#providers + 1] = p
  return {
    Panel = Surface(p, "panel", PANELS, PANEL_DEF, "build", ReadBlocks),
    Feed = Surface(p, "feed", FEEDS, FEED_DEF, "read", ReadFeed),
    Guide = GuideSurface(p),
    Marks = Surface(p, "marks", MARK_SETS, MARKS_DEF, "build", ReadMarks),
    Workspace = WorkspaceSurface(p),
    Notice = function(...) return ns.ApiNotice(p)(...) end, -- further down: it wants the sections
    Route = function(...) return ns.ApiRoute(p)(...) end,
    RouteNext = function(...) return ns.ApiRouteNext(p)(...) end,
    AdvanceRoute = function(...) return ns.ApiAdvanceRoute(p)(...) end,
    ClearRoute = function() return ns.ApiRoute(p)() end,
  }
end

function v1.Has(name) return not IsSecret(name) and name ~= nil and FEATURES[name] == true end
function v1.IsConnected() return ns.AppRuns() == true end

local listeners, linked = {}, false
function v1.On(event, fn)
  if IsSecret(event) or event ~= "link" then return No("no event is called " .. (Key(event) or "that")) end
  if not Func(fn) then return No("On wants a function") end
  if #listeners == 0 then linked = v1.IsConnected() end
  local mine = { fn = fn }
  listeners[#listeners + 1] = mine
  return function()
    for i, l in ipairs(listeners) do if l == mine then table.remove(listeners, i) break end end
  end
end

TwinmapAPI = { v1 = v1 }

local wait = 0
CreateFrame("Frame"):SetScript("OnUpdate", function(_, elapsed)
  if not offset then Tune(elapsed) end
  wait = wait - elapsed
  if wait > 0 or #listeners == 0 then return end
  wait = 0.5
  local now = v1.IsConnected()
  if now == linked then return end
  linked = now
  for _, l in ipairs({ unpack(listeners) }) do -- one may stop itself
    local ok, why = Call(l.fn, now)
    if not ok then No('On("link"): ' .. why) end
  end
end)

---------------------------------------------------------------------------
-- The feeds Broker.lua finds: they go as the others do, under the addon they are of
---------------------------------------------------------------------------

local found = {} -- { owner, s }, by the id of the feed
ns.ApiPlain, ns.ApiFinite, ns.ApiCall = Plain, Finite, Call

-- A feed found. owner: { id, title }, the addon; make: gives its blocks, made by Broker.lua and not checked again. Nothing
-- when its title passes for ours.
function ns.ApiFound(owner, key, title, make)
  if Ours(title) or Ours(owner.title) then return end
  local s = New(owner.id, "feed", key, { title = title, text = make }, "text", function(blocks) return blocks, {} end)
  found[#found + 1] = { owner = owner, s = s }
  table.sort(found, function(a, b) return a.s.id < b.s.id end)
  return s
end
function ns.ApiLost(s)
  lane.Remove(s.id)
  for i, f in ipairs(found) do if f.s == s then table.remove(found, i) break end end
end
-- Whether an addon has feeds of its own here: then those are the ones it means for Twinmap.
function ns.ApiHasFeed(id)
  for _, p in ipairs(providers) do
    if p.id == id then
      for _, s in ipairs(p.all) do if s.kind == "feed" then return true end end
    end
  end
  return false
end

-- The addons with something for the app: those registered, in the order they came, then those with a feed found alone.
local function Everyone()
  local out, at = {}, {}
  local function Of(id, title, problem)
    if not at[id] then
      at[id] = { id = id, title = title, problem = problem, all = {}, notices = {} }
      out[#out + 1] = at[id]
    end
    return at[id].all
  end
  for _, p in ipairs(providers) do
    local all = Of(p.id, p.title, p.problem)
    for i, s in ipairs(p.all) do all[i] = s end
    at[p.id].notices = p.notices
  end
  for _, f in ipairs(found) do
    local all = Of(f.owner.id, f.owner.title)
    all[#all + 1] = f.s
  end
  return out
end

---------------------------------------------------------------------------
-- What the addons offer, for the app; and /twinmap api, for who writes them
---------------------------------------------------------------------------

-- off: why it is not for this character, or true; err: what its addon did wrong, while it does.
ns.sections[#ns.sections + 1] = { name = "ext", period = 5, refresh = 60, build = function()
  if #providers == 0 and #found == 0 then return end
  local addons = {}
  for i, p in ipairs(Everyone()) do
    local all = {}
    for _, s in ipairs(p.all) do
      local cols = s.cols and Placed(p, s)
      if cols or not s.cols then
        all[#all + 1] = { id = s.id, kind = s.kind, title = s.title, about = s.about, empty = s.empty, icon = s.icon, off = s.off, err = s.err, cols = cols }
      end
    end
    addons[i] = { id = p.id, title = p.title, all = all }
  end
  return { v = v1.version, addons = addons }
end }

---------------------------------------------------------------------------
-- Actions: a button or a box of a panel, clicked in the app
---------------------------------------------------------------------------

-- The app sends the part "act": its last clicks, { { t = a number new for each, id = the panel, k = the key, on = the new
-- state of a box, r = the key of the row a button is for }, ... }, kept there for a while so that two clicks within one read both come. A click is taken once: its
-- number is kept in the saved variables, so neither a /reload nor a send told again runs it twice, and one told again at a
-- login is never run (it was taken before). It runs at a frame after the one it came in, never in a fight: it waits for the
-- end of it, HOLD seconds at most. act gets the key, the state and the row, nothing of ours: what it does is its own. A function of
-- the game kept for the player's own clicks (cast, use, target, buy, craft) is blocked by the game, since nothing here comes
-- from a click in the game; the game says so (ADDON_ACTION_BLOCKED or FORBIDDEN) and the click is told as not done.
-- To be seen in the game: that the event comes during the call or at once after it, and which addon the game names.
local HOLD, TAKEN, SAID = 60, 50, 60 -- seconds a fight may hold a click, clicks remembered, seconds a result is told
local jobs, results, lastRun = {}, {}, nil

-- s: "w" sent and waiting, "f" held by a fight, "d" done, "x" not done, with why ("fight", "gone", "protected", "error",
-- or "no": then say, the addon's words). Not done is the end: nothing comes after it.
local function Result(t, s, why, say)
  for _, r in ipairs(results) do
    if r.t == t then
      if r.s ~= "x" then r.s, r.why, r.say, r.at = s, why, say, GetTime() end
      return
    end
  end
  results[#results + 1] = { t = t, s = s, why = why, say = say, at = GetTime() }
  if #results > 20 then table.remove(results, 1) end
end

local function Taken(t)
  local list = type(ns.db.acted) == "table" and ns.db.acted or {}
  ns.db.acted = list
  for _, x in ipairs(list) do if x == t then return true end end
  list[#list + 1] = t
  if #list > TAKEN then table.remove(list, 1) end
  return false
end

local function PanelOf(id)
  for _, p in ipairs(providers) do
    for _, s in ipairs(p.all) do if s.kind == "panel" and s.id == id then return s, p end end
  end
end

ns.receivers.act = function(value, _, again)
  if type(value) ~= "table" then return end
  for _, click in ipairs(value) do
    local t = type(click) == "table" and Num(click.t)
    if t and not Taken(t) and not again then
      local s = PanelOf(click.id)
      local key, on = type(click.k) == "string" and click.k, nil
      if type(click.on) == "boolean" then on = click.on end
      if not (s and key and s.act) then Result(t, "x", "gone")
      else
        jobs[#jobs + 1] = { t = t, s = s, key = key, on = on, row = not IsSecret(click.r) and type(click.r) == "string" and click.r or nil, at = GetTime() }
        Result(t, "w")
      end
    end
  end
end

local runner = CreateFrame("Frame")
runner:RegisterEvent("ADDON_ACTION_BLOCKED")
runner:RegisterEvent("ADDON_ACTION_FORBIDDEN")
runner:SetScript("OnEvent", function()
  if lastRun and GetTime() <= lastRun.till then Result(lastRun.t, "x", "protected") end
end)
runner:SetScript("OnUpdate", function()
  local job = jobs[1]
  if not job or GetTime() <= job.at then return end -- never in the frame of the read of the fonts
  local s, late = job.s, GetTime() - job.at > HOLD
  -- Only what the panel has now: a key it offers, a box as a box, a row still there, the panel open and its addon on. Just after a /reload
  -- the panel is not built yet, and what it offers is not known: the click waits for it.
  local there = not s.gone and not lane.off[s.id:match("^[^:]+")] and lane.IsOpen(s.lane)
  if there and not s.keys and not late then return lane.Changed(s.lane) end
  local check = s.keys and s.keys[job.key]
  local rows = check ~= nil and s.rowsOf[job.key] or nil
  local right = rows and job.row and rows[job.row] or not rows and not job.row
  if not there or check == nil or check ~= (job.on ~= nil) or not right then
    table.remove(jobs, 1)
    return Result(job.t, "x", "gone")
  end
  if Try(InCombatLockdown) then
    if late then
      table.remove(jobs, 1)
      Result(job.t, "x", "fight")
    else Result(job.t, "f") end
    return
  end
  -- The addon said its data moved, and the panel is not built again yet: the row may be gone, so the click waits for that.
  if rows then
    if job.seen == nil then job.seen = s.lane.due and s.rowsOf or false end
    if job.seen == s.rowsOf and not late then return end
  end
  table.remove(jobs, 1)
  lastRun = { t = job.t, till = GetTime() + 0.5 }
  local co = coroutine.create(s.act)
  local ok, a, b
  if job.row then ok, a, b = coroutine.resume(co, job.key, nil, job.row) else ok, a, b = coroutine.resume(co, job.key, job.on) end
  if not ok then
    s.actErr = "act failed: " .. (Plain(Try(tostring, a), NOTE) or "an error with no words")
    Result(job.t, "x", "error")
  elseif coroutine.status(co) ~= "dead" then
    s.actErr = "act yields, and is not gone on with"
    Result(job.t, "x", "error")
  elseif not IsSecret(a) and a == false then
    Result(job.t, "x", "no", Note(b))
  else
    Result(job.t, "d")
  end
  lane.Changed(s.lane) -- a box shows its new state without the addon asking
end)

-- What became of the clicks of the last minute, in a fight too: the button says it waits for the end.
ns.sections[#ns.sections + 1] = { name = "acts", period = 0.5, combat = true, build = function()
  if #results == 0 then return end
  local now, out = GetTime(), {}
  for _, r in ipairs(results) do
    if now - r.at < SAID then out[#out + 1] = { t = r.t, s = r.s, why = r.why, say = r.say } end
  end
  if #out > 0 then return { all = out } end
end }

---------------------------------------------------------------------------
-- Notices: a line of an addon in the app's Attention
---------------------------------------------------------------------------

local NOTICE = Shape("text!", Said(NOTICE_TEXT), "tone", Tone, "place", Place)

-- me:Notice(key, def) puts a notice up or changes it, me:Notice(key) takes it away. NOTICES at once, NOTICE_RATE new or
-- changed a minute: past that it is refused, and the notices up stay as they are.
local function Notice(p)
  return function(_, key, def)
    if IsSecret(key) or type(key) ~= "string" or #key > 32 or not key:find("^[a-z0-9_-]+$") then
      return No("the key is small letters, digits, - and _, 32 at most", p)
    end
    local list, at = p.notices, nil
    for i, n in ipairs(list) do if n.key == key then at = i end end
    if def == nil or (not IsSecret(def) and def == false) then
      if at then table.remove(list, at) end
      return true
    end
    local held, why = ReadNow(def, NOTICE)
    if not held then return No("notice " .. key .. ": " .. why, p) end
    held.key = key
    if at and ns.Json(list[at]) == ns.Json(held) then return true end
    if not at and #list >= NOTICES then return No(("an addon has %d notices at most"):format(NOTICES), p) end
    local now, recent = GetTime(), {}
    for _, t in ipairs(p.noticed) do if now - t < 60 then recent[#recent + 1] = t end end
    p.noticed = recent
    if #recent >= NOTICE_RATE then return No(("%d new or changed notices a minute at most"):format(NOTICE_RATE), p) end
    recent[#recent + 1] = now
    if at then list[at] = held else list[#list + 1] = held end
    return true
  end
end
ns.ApiNotice = Notice

-- The notices up, of the addons not turned off in the app. Not in a fight, as nothing of other addons.
ns.sections[#ns.sections + 1] = { name = "notices", period = 1, refresh = 60, build = function()
  if #providers == 0 then return end
  local out = {}
  for _, p in ipairs(providers) do
    if not lane.off[p.id] then
      for _, n in ipairs(p.notices) do out[#out + 1] = { id = p.id .. ":" .. n.key, text = n.text, tone = n.tone, place = n.place } end
    end
  end
  return { all = out }
end }

---------------------------------------------------------------------------
-- A route: the stops Twinmap walks, as Next stop and the map show them
---------------------------------------------------------------------------

local ROUTE_STOPS = 30 -- as Twinmap's own route
local ROUTE_STOP = Shape("map", Whole, "x", Finite, "y", Finite, "title", Label, "name", Label, "place", Place)

local function RouteStop(v)
  if not Table(v) then return end
  local held = Fields(v, ROUTE_STOP, NewReading())
  if not held then return end
  local place = held.place or Place(v)
  local title = held.title or held.name
  if not place or not title then return end
  return { map = place.map, x = place.x, y = place.y, title = title }
end

-- What each addon wants of the route, whole, by its folder: { id, n, none } or { id, n, set, stops, next or least }. Whole, and
-- not the last call alone: calls close together go as one, and an app that comes later misses nothing. n is another one at
-- every change, across logins too: by it the app does each thing once, not again when the link comes back.
-- set: the n these stops came with. A step on them does not put back a route the player cleared meanwhile.
-- next: the stop to walk to. least: that one, unless the player is further on already.
local asked = {}
local asks = 0 -- the last n

local function RouteOf(p)
  for i, row in ipairs(asked) do
    if row.id == p.id then return row, i end
  end
end

local function Put(p, row)
  local _, i = RouteOf(p)
  asks = math.max(asks + 1, Num(Try(time)) or 0)
  row.id, row.n, row.set = p.id, asks, row.stops and (row.set or asks)
  asked[i or #asked + 1] = row
  return true
end

local function NoRoute(p)
  local was = RouteOf(p)
  return was and was.none and true or Put(p, { none = true })
end

-- me:Route(def) sets the route, me:Route() takes this addon's away. Twinmap keeps a route the player made, and one of
-- another addon: this only publishes what was asked; the app decides. The same route again is no news: an addon that
-- says it at every change of the quest log would bring back the one the player has just cleared.
local function Route(p)
  return function(_, def)
    if def == nil or (not IsSecret(def) and def == false) then return NoRoute(p) end
    if not Table(def) then return No("a route is a table of stops", p) end
    if not List(def.stops) then return No("stops is a list", p) end
    local stops = {}
    for i = 1, math.min(#def.stops, ROUTE_STOPS) do
      local stop = RouteStop(def.stops[i])
      if not stop then return No(("stop %d is not a place with a title"):format(i), p) end
      stops[i] = stop
    end
    if #stops == 0 then return No("a route has at least one stop", p) end
    if #def.stops > ROUTE_STOPS then p.problem = ("a route has %d stops at most"):format(ROUTE_STOPS) end
    local next
    if def.next ~= nil then
      next = Whole(def.next)
      if not next then return No("next is the stop to walk to, counted from 1", p) end
      next = math.min(next, #stops + 1)
    end
    local was = RouteOf(p)
    local same = was and was.stops and ns.Json(was.stops) == ns.Json(stops)
    if same and (not next or next == (was.next or was.least)) then return true end
    return Put(p, { stops = stops, set = same and was.set or nil, next = next, least = not next and 1 or nil })
  end
end
ns.ApiRoute = Route

local function RouteNext(p)
  return function(_, n)
    n = Whole(n)
    if not n then return No("next is the stop to walk to, counted from 1", p) end
    local was = RouteOf(p)
    if not was or was.none then return No("no route of yours yet: set it first", p) end
    n = math.min(n, #was.stops + 1)
    return n == (was.next or was.least) or Put(p, { stops = was.stops, set = was.set, next = n })
  end
end
ns.ApiRouteNext = RouteNext

local function AdvanceRoute(p)
  return function()
    local was = RouteOf(p)
    if not was or was.none then return No("no route of yours yet: set it first", p) end
    local at = was.next or was.least
    return at > #was.stops or Put(p, { stops = was.stops, set = was.set, least = at + 1 })
  end
end
ns.ApiAdvanceRoute = AdvanceRoute

-- The routes the addons asked for, of those not turned off in the app. Not in a fight, as nothing of other addons. Every
-- 3 seconds at most: a route is up to 3 KB, and an addon that changes it all the time is not to fill the strip.
ns.sections[#ns.sections + 1] = { name = "addonroute", period = 3, refresh = 60, build = function()
  if #asked == 0 then return end
  local out = {}
  for _, row in ipairs(asked) do
    if not lane.off[row.id] then out[#out + 1] = row end
  end
  if #out > 0 then return { all = out } end
end }

-- In English: it is for the developer.
function ns.ApiReport()
  local function Line(text) print((text:gsub("|", "||"))) end -- nothing of theirs becomes a code of the chat
  Line(("TwinmapAPI.v1, version %d: %d addons, the app is %s."):format(v1.version, #providers, v1.IsConnected() and "listening" or "not listening"))
  for _, p in ipairs(Everyone()) do
    Line(p.title .. " (" .. p.id .. ")")
    if p.problem then Line("  refused: " .. p.problem) end
    for _, s in ipairs(p.all) do
      local l = s.lane
      if s.kind == "workspace" then
        local cols, gone = Placed(p, s)
        Line(('  workspace %s, "%s": %s'):format(s.key, s.title, s.off and "not available" or cols and "suggested" or "not suggested, no panel of it is there"))
        for _, name in ipairs(gone) do Line("    columns: this addon has no panel " .. name:sub(4) .. ", left out") end
      elseif s.kind == "guide" then
        Line(("  guide %s, \"%s\": %s%s"):format(s.key, s.title, s.off and "not available" or lane.off[p.id] and "turned off in the app"
          or ns.GuideFollowed(s) and "followed" or "not followed", s.err and ", " .. s.err or ""))
      else
        Line(("  %s %s, \"%s\": %s, %d bytes in %d messages, built %d times, %.1f ms the last%s"):format(s.kind, s.key, s.title,
          s.off and "not available" or lane.IsOpen(l) and "open" or "not open", l.bytes or 0, l.messages or 0, s.builds, s.took or 0,
          s.every > 1 and (", now every %d s at most"):format(math.ceil(s.every)) or ""))
      end
      if s.actErr then Line("    " .. s.actErr) end
      for _, notes in ipairs({ s.notes, s.problems, s.liveProblems }) do
        for _, what in ipairs(notes) do Line("    " .. what) end
      end
    end
    for _, n in ipairs(p.notices) do Line(('  notice %s: "%s"'):format(n.key, n.text)) end
    local r = RouteOf(p)
    if r then Line(r.none and "  route: none" or ("  route: %d stops, next %d"):format(#r.stops, r.next or r.least)) end
  end
  for _, why in ipairs(refused) do Line(why) end
end
