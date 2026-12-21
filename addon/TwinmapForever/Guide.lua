-- The guide the player follows in another addon (M14): read live from what that addon has loaded, never from its files,
-- and sent to the app, which shows it whole beside the map. A guide comes from an addon that gives its own through
-- TwinmapAPI.v1 (me:Guide in Api.lua, docs/api.md "A guide"), or from one of Twinmap's readers of the guide addons that
-- know nothing of it (GuidePolestar.lua and those after it, registered with ns.GuideSource). Both give the same: what the
-- API asks of a guide, read and checked by ns.GuideRead (Api.lua) before it goes. Here is what they share: the sections,
-- the commands from the app, which guide is followed (Source).
--
-- A reader is what me:Guide takes (guide, step, live, guides, commands; a command given the n of the step, not an index of
-- its own), and these, which are Twinmap's alone and not in the API:
--   name: the addon it reads, shown with the guide; version();
--   present(): whether that addon is there; watch(changed) once it is, calling changed("guide") when another guide opens
--     and changed("live") when the step or the target moves (an addon of the API calls guide:Changed() instead);
--   missing() -> { field, ... } it did not find (nothing: all there): the app says so instead of showing a guide that is
--     wrong; can(c) -> whether this version of the addon has command c;
--   private() -> the command that shows the guide when the addon keeps it to itself (Guidelime without its debug): only
--     its target is sent.
--
-- Section "guide", whole, when it changes (and every minute: nothing acks it, and it is long):
--   { src, v, id, title, group, cmds = { "next", ... }, steps = { { n, title, note, why, ch, lv, lines = { { k, t, q, d, c } }, at = { m, x, y } } } }
--   n the number the addon's window shows; k the kind of a line (accept, turnin, kill, collect, use, talk, train, vendor,
--   go, hearth, note); q its quest; d 1 when done at the time; c { have, need }; at where the step goes, map and percent;
--   ch the name of the chapter that starts at the step, lv the level the step is for (Forever Pathfinder).
--   Nothing without a guide addon, { src, v, none = true } with no guide open, { none = true } when the one followed is
--   gone (an addon of the API turned off or removed), { src, v, private = command } when the addon keeps its guide to
--   itself (then "guidelive" has only the target), { src, v, unread = { ... } } when the addon no longer has a field the
--   reader uses.
-- Section "guidelive", small, as it moves: { id, cur, st, ln, target }: cur the step on, st one letter a step in the
--   order of steps (d done, s skipped, c current, n next, x not now), ln the lines of the current step and the next three
--   as they stand ({ n, { d, have, need }, ... }), target where the addon's arrow points: { m, x, y, label, k, q }.
-- Section "guides": the guides the addon offers, for the app's choice: { src, list = { { id, title, group, lo, hi } } }.
local _, ns = ...

local WHOLE_EVERY = 60  -- seconds: the guide is sent again as it was last read, changed or not
local READ_EVERY = 300  -- seconds: the guide is read again with no word from the addon
local STEPS_A_FRAME = 20 -- steps of the guide read in one frame
local LIVE_EVERY = 15   -- seconds: the step read again with no word from the addon
local GUIDES_EVERY = 120

local Try = ns.Try
local Read = ns.GuideRead

-- The addons of the API first, in the order they came: one that gives its own guide means it for Twinmap. Then the readers.
local sources, theirs = {}, 0
local choose = true
function ns.GuideSource(s) sources[#sources + 1] = s end
function ns.GuideAdd(s)
  theirs = theirs + 1
  table.insert(sources, theirs, s)
  choose = true
end
function ns.GuideRemove(s)
  for i, other in ipairs(sources) do
    if other == s then
      table.remove(sources, i)
      theirs = theirs - 1
      break
    end
  end
  choose = true
end
-- Which guide to follow is looked at again: one came, went, or opened.
function ns.GuideChoose() choose = true end

-- A text as the game would show it, without its codes: pictures |T..|t, colours |c........, |cn..: and |r, links |H..|h and
-- |h, the brackets of a link. Plain words reach the app.
function ns.GuideText(s)
  if type(s) ~= "string" then return nil end
  s = s:gsub("|T.-|t", ""):gsub("|c%x%x%x%x%x%x%x%x", ""):gsub("|cn[^:|]*:", ""):gsub("|r", ""):gsub("|H.-|h", ""):gsub("|h", ""):gsub("%[(.-)%]", "%1")
  s = s:gsub("%s+", " "):match("^%s*(.-)%s*$")
  return s ~= "" and s or nil
end

local source -- the guide addon followed
function ns.GuideFollowed(s) return s ~= nil and s == source end
local dirty = { guide = true, live = true, guides = true }
local function Changed(what) dirty[what] = true end
local whole, liveOut, listOut
local unread -- the fields the reader did not find, the last time it looked
local places, numbers -- of the guide sent: the place among those given of each step, in order; its numbers
local told = false -- whether a guide addon was ever followed: when none is any more, the app is told so

-- Which reader to follow is chosen again when a guide opens or closes in any of them (and with each read of the whole
-- guide): the one with a guide open, the first registered of those with one; with none open, the first whose addon
-- is there. Every reader whose addon is there is watched, so that a guide opened in another is heard.
local watched = {}
local function Source()
  if not choose then return source end
  local first, open
  for _, s in ipairs(sources) do
    if Try(s.present) then
      if not watched[s] then
        watched[s] = true
        Try(s.watch, function(what)
          if what == "guide" then choose = true end
          if s == source then Changed(what) end
        end)
      end
      first = first or s
      if not open and (type(Try(s.guide)) == "table" or Try(s.private)) then open = s end
    end
  end
  choose = first == nil -- with no guide addon yet, look again next time
  local s = open or first
  if s ~= source then
    source, whole, liveOut, listOut, unread, places, numbers = s, nil, nil, nil, nil, nil, nil
    dirty.guide, dirty.live, dirty.guides = true, true, true
  end
  return source
end
-- The sections, by name. A long one is built and written only when it is due: its JSON alone is many kilobytes.
local guideSection = { name = "guide", period = 1, refresh = WHOLE_EVERY - 5, spread = true }
local liveSection = { name = "guidelive", period = 0.5, refresh = 10 }
local listSection = { name = "guides", period = 5, refresh = GUIDES_EVERY - 5, spread = true }
-- Whether a section is to be read again now: something changed, its time came, or the app asked for everything
-- (ns.ResendAll forgets what was sent).
local function Due(section, what, every)
  local now = GetTime()
  if not (dirty[what] or section.json == nil or now >= (section.readAt or 0) + every) then return false end
  dirty[what], section.readAt = false, now
  return true
end

-- The problems of what an addon of the API gave, for /twinmap api: the same said once, so many at most.
local function Keep(list, problems)
  for _, what in ipairs(problems or {}) do
    if #list >= 20 then return end
    local there = false
    for _, had in ipairs(list) do there = there or had == what end
    if not there then list[#list + 1] = what end
  end
end

local function BuildGuide()
  if GetTime() >= (guideSection.readAt or 0) + READ_EVERY then choose = true end
  local s = Source()
  if not s then
    if not told then return end
    if not whole then
      whole = { none = true }
      return whole
    end
    if GetTime() >= (guideSection.sentAt or 0) + guideSection.refresh then return whole end
    return
  end
  told = true
  if not Due(guideSection, "guide", READ_EVERY) then
    -- Sent again as it was read when its refresh is due: nothing acks it. Read again only when it changed.
    if whole and GetTime() >= (guideSection.sentAt or 0) + guideSection.refresh then return whole end
    return
  end
  local head = { src = s.name, v = Try(s.version) }
  local private = Try(s.private)
  if private then
    unread, head.private = nil, private
    whole = head
    dirty.live = true
    return whole
  end
  local missing = Try(s.missing)
  if type(missing) == "table" and #missing > 0 then
    unread = missing
    head.unread = missing
    whole = head
    return whole
  end
  unread = nil
  local problems = {}
  local got = Try(s.guide)
  local g, said
  if got ~= nil then g, said = Read.head(got) Keep(problems, said) end
  if not g then
    if s.public then s.problems = problems end
    head.none = true
    whole = head
    return whole
  end
  local cmds = {}
  for _, c in ipairs({ "prev", "next", "skip", "unskip", "complete", "goto", "guide" }) do
    if s.commands and s.commands[c] and Try(s.can, c) ~= false then cmds[#cmds + 1] = c end
  end
  -- The steps, STEPS_A_FRAME a frame: the build runs in a coroutine of its own (spread, Strip.lua), which waits here. A
  -- step that does not hold, or has the number of one before, is left out.
  local steps, at, seen = {}, {}, {}
  local co, main = coroutine.running()
  for k = 1, math.min(#g.steps, 1000) do
    local entry = g.steps[k]
    if s.step then entry = Try(s.step, entry) end
    local step
    if entry ~= nil then step, said = Read.step(entry, k) Keep(problems, said) end
    if step and seen[step.n] then
      Keep(problems, { "step " .. k .. ": n " .. step.n .. " is there twice, left out" })
    elseif step then
      steps[#steps + 1], at[#at + 1], seen[step.n] = step, k, true
    end
    if k % STEPS_A_FRAME == 0 and co and not main then coroutine.yield() end
  end
  if #g.steps > 1000 then Keep(problems, { #g.steps .. " steps, the first 1000 shown" }) end
  if s.public then s.problems = problems end
  places, numbers = at, seen
  whole = { src = s.name, v = head.v, id = g.id, title = g.title or g.id, group = g.group, cmds = cmds, steps = steps }
  dirty.live = true
  return whole
end

local function BuildLive()
  local s = Source()
  if not s or unread or not (whole and (whole.id or whole.private)) then return end
  if not Due(liveSection, "live", LIVE_EVERY) then return liveOut end
  local got = Try(s.live)
  if got == nil then return liveOut end
  local live, said = Read.live(got, places)
  if s.public then s.liveProblems = said end
  if not live then return liveOut end
  -- Read from a guide other than the one sent (it opened since): wait for the guide, which sends the step again.
  if live.id ~= nil and live.id ~= whole.id then return liveOut end
  live.id = whole.id
  liveOut = live
  return liveOut
end

local function BuildGuides()
  local s = Source()
  if not s or unread or not (s.commands and s.commands.guide and s.guides) then return end
  if not Due(listSection, "guides", GUIDES_EVERY) then return end
  local got = Try(s.guides)
  local list = got ~= nil and Read.list(got)
  if list then listOut = { src = s.name, list = list } end
  return listOut
end

-- spread: the whole guide is long to read and to write, so the two go in frames of their own (Strip.lua).
guideSection.build, liveSection.build, listSection.build = BuildGuide, BuildLive, BuildGuides
local function NoSource() return Source() == nil end -- nothing to begin a long build for
guideSection.idle = function() return NoSource() and not told end -- with one gone, the app is told
listSection.idle = NoSource
ns.sections[#ns.sections + 1] = guideSection
ns.sections[#ns.sections + 1] = liveSection
ns.sections[#ns.sections + 1] = listSection

-- A command from the app (its part "guidecmd"): { t = a number new each time, c = the command, g = the guide it was
-- given on, n = the step as the window numbers it, to = the guide to open }. Given to the guide addon at the next
-- frame, never from inside one of its own handlers nor from the read of the fonts. Again at a login, or one already
-- done, it does nothing; one given on another guide than the one open, or on a step it does not have, neither.
local later = {} -- { at, fn }: run at a frame after the one it was asked in
local done = {}
ns.receivers.guidecmd = function(value, _, again)
  if again or type(value) ~= "table" or type(value.t) ~= "number" or done[value.t] then return end
  done[value.t] = true
  local s = Source()
  local run = s and s.commands and s.commands[value.c]
  if not run or unread or Try(s.can, value.c) == false then return end
  local arg
  if value.c == "guide" then
    if type(value.to) ~= "string" then return end
    arg = value.to
  else
    if not (whole and whole.id and value.g == whole.id) then return end
    if value.c == "goto" or value.c == "unskip" then
      if not (type(value.n) == "number" and numbers and numbers[value.n]) then return end
      arg = value.n
    end
  end
  later[#later + 1] = { at = GetTime(), fn = function()
    pcall(run, arg)
    Changed("live")
    if value.c == "guide" then Changed("guide") end
  end }
end

local frame = CreateFrame("Frame")
frame:SetScript("OnUpdate", function()
  if #later == 0 then return end
  local now, keep = GetTime(), {}
  for _, job in ipairs(later) do
    if now > job.at then job.fn() else keep[#keep + 1] = job end
  end
  later = keep
end)
