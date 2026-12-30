-- The lane of the other addons on the strip: what their panels hold goes to the app behind everything of ours, under a cap
-- they all share, and only for the panels open in the app. Here is how it goes; what they may say is checked before.
--
-- The app tells which panels are open, the part "ext" of the inbox: { open = { [id] = number }, maps = { map, ... } }. A
-- number new for an id asks for the panel whole: just opened, or the app missed a message and cannot go on from what it
-- has. maps: those it has in sight, for the marks of other addons; when they change, every set of marks is built again.
--
-- A message is a section of the strip of its own ("ext_a", "ext_b"...: a letter for each open panel, so that the blocks of
-- several can take turns), one of:
--   { id, r, w = { block, ... } }                              the panel whole, r its revision
--   { id, r, b, n, c = { { i, block } or { i, { f, s, g, o } }, ... } }   what changed since revision b: n blocks now, and
--     of those that differ the whole block, or of one with rows: f its other fields, s the rows new or changed, g the keys
--     of the rows gone, o the keys of all the rows in order, when they are not the old ones with the new ones after them.
-- A message begun is finished, then the newest goes, and the ones between never do: a panel that changes faster than the
-- strip carries would never arrive whole otherwise, since the app takes a section only whole. The last message is said
-- once more when the panel has been quiet for a while: nothing tells the addon that a block was missed.
local _, ns = ...

local RATE, SPARE = 2000, 4000 -- bytes a second for all the panels together, and how much may be saved up: a panel just opened shows at once
local EVERY = 1                -- seconds between two builds of a panel
local AGAIN = 10               -- seconds of quiet after which the last message is said once more
local ROWS_A_FRAME = 40        -- rows written in one frame

local MAPS = 12 -- maps in sight, at most

local lane = { maps = {} }
ns.Lane = lane

local panels = {} -- id -> panel, every one there is
local open = {}   -- the panels open in the app, in the order they take turns
local asked = {}  -- id -> the number the app asked with
local tokens, filledAt = SPARE, nil
local job         -- the message being made: { panel, coroutine }
local turn = 0    -- whose block went last, of open

-- "ext_" and letters: the app reads no other sign in the name of a section.
local function Slot(i)
  local name = ""
  repeat
    i = i - 1
    name = string.char(97 + i % 26) .. name
    i = math.floor(i / 26)
  until i == 0
  return "ext_" .. name
end

-- Which panels are open, from what the app asked and what there is. One that stays keeps its letter and its message on the way.
local function Line()
  local taken, now = {}, {}
  for _, p in ipairs(open) do
    if panels[p.id] == p and asked[p.id] then now[#now + 1], taken[p.slot] = p, true
    else p.slot, p.parts, p.sent, p.last, p.number = nil, nil, nil, nil, nil end
  end
  local ids = {}
  for id in pairs(asked) do if panels[id] and not panels[id].slot then ids[#ids + 1] = id end end
  table.sort(ids)
  local i = 0
  for _, id in ipairs(ids) do
    repeat i = i + 1 until not taken[Slot(i)]
    panels[id].slot = Slot(i)
    now[#now + 1] = panels[id]
  end
  open = now
  for _, p in ipairs(open) do
    if p.number ~= asked[p.id] then p.number, p.sent, p.due = asked[p.id], nil, true end
  end
end

-- The addons the player turned off in the app, by folder: { off = { folder, ... } } in the same part. Their panels are not
-- asked for; their guides (Api.lua) are not followed.
lane.off = {}
local offSaid = ""
-- Whether the app sends the row selected with a click (row = true in the same part): one of before M39 would send none, and
-- buttons for a row do not go to it (Api.lua).
lane.row = false
ns.receivers.ext = function(value)
  asked = {}
  for id, number in pairs(type(value) == "table" and type(value.open) == "table" and value.open or {}) do
    if type(id) == "string" and ns.Num(number) then asked[id] = number end
  end
  local maps = {}
  for _, map in ipairs(type(value) == "table" and type(value.maps) == "table" and value.maps or {}) do
    map = ns.Num(map)
    if map and map > 0 and map == math.floor(map) and #maps < MAPS then maps[#maps + 1] = map end
  end
  if table.concat(maps, " ") ~= table.concat(lane.maps, " ") then
    lane.maps = maps
    for _, p in pairs(panels) do if p.maps then p.due = true end end
  end
  local row = type(value) == "table" and value.row == true
  if row ~= lane.row then
    lane.row = row
    for _, p in pairs(panels) do p.due = true end
  end
  Line()
  local off, said = {}, {}
  for _, id in ipairs(type(value) == "table" and type(value.off) == "table" and value.off or {}) do
    if type(id) == "string" then off[id], said[#said + 1] = true, id end
  end
  table.sort(said)
  said = table.concat(said, "\n")
  if said ~= offSaid then
    lane.off, offSaid = off, said
    if ns.GuideChoose then ns.GuideChoose() end
  end
end

-- A panel: id, and build, which gives back its list of blocks, or nothing to leave what is there. The rows of a block have
-- a key each, different from the others.
function lane.Add(id, build)
  -- The revisions start from the clock: after a /reload none is taken for one of before.
  local p = { id = id, build = build, due = true, rev = (ns.Num(ns.Try(time)) or 0) % 1000000, nextAt = 0 }
  panels[id] = p
  Line()
  return p
end
function lane.Remove(id) panels[id] = nil Line() end
function lane.Changed(p) p.due = true end
function lane.IsOpen(p) return p.slot ~= nil end

-- Everything whole again: someone new reads the strip, or it was cut for another length, or it was paused.
function lane.Reset()
  job = nil
  for _, p in ipairs(open) do p.parts, p.sent, p.last, p.due, p.nextAt = nil, nil, nil, true, 0 end
end

-- The open panels with something new that a fight holds back, by their letters: the app says from when theirs is.
function lane.Held()
  local held
  for _, p in ipairs(open) do
    if p.due or p.parts then held = held or {} held[#held + 1] = p.slot end
  end
  return held
end

-- A panel as it goes: each block's text, or of one with rows the text of the rest and of each row, with their order.
local function Written(blocks)
  local out, rows = {}, 0
  for i, block in ipairs(blocks) do
    if type(block.rows) ~= "table" then out[i] = { text = ns.Json(block) }
    else
      local rest = {}
      for k, v in pairs(block) do if k ~= "rows" then rest[k] = v end end
      local w = { rest = ns.Json(rest), kind = tostring(block.type) .. " " .. tostring(block.key), rows = {}, order = {} }
      for j, row in ipairs(block.rows) do
        local key = tostring(row.key)
        w.order[j], w.rows[key] = key, ns.Json(row)
        rows = rows + 1
        if rows % ROWS_A_FRAME == 0 then coroutine.yield() end
      end
      out[i] = w
    end
  end
  return out
end

local function Keys(keys)
  local out = {}
  for i, key in ipairs(keys) do out[i] = ns.Json(key) end
  return "[" .. table.concat(out, ",") .. "]"
end

local function Whole(w)
  if w.text then return w.text end
  local rows = {}
  for i, key in ipairs(w.order) do rows[i] = w.rows[key] end
  return w.rest:sub(1, -2) .. (w.rest == "{}" and "" or ",") .. '"rows":[' .. table.concat(rows, ",") .. "]}"
end

-- What differs between two writings of the same block with rows; nothing when they are the same.
local function RowsChanged(was, is)
  local parts, gone, set, order, n = {}, {}, {}, {}, 0
  if was.rest ~= is.rest then parts[#parts + 1] = '"f":' .. is.rest end
  for _, key in ipairs(was.order) do
    if is.rows[key] then order[#order + 1] = key else gone[#gone + 1] = key end
  end
  for _, key in ipairs(is.order) do
    if not was.rows[key] then order[#order + 1] = key end
    if was.rows[key] ~= is.rows[key] then set[#set + 1] = is.rows[key] end
  end
  if #gone > 0 then parts[#parts + 1] = '"g":' .. Keys(gone) end
  for i, key in ipairs(is.order) do if order[i] ~= key then n = n + 1 end end
  if n > 0 then parts[#parts + 1] = '"o":' .. Keys(is.order) end
  if #set > 0 then parts[#parts + 1] = '"s":[' .. table.concat(set, ",") .. "]" end
  return #parts > 0 and "{" .. table.concat(parts, ",") .. "}" or nil
end

-- The message that takes the app from what was sent last to what there is now; nothing when they are the same.
local function Message(p, now)
  local head = '{"id":' .. ns.Json(p.id) .. ',"r":' .. (p.rev + 1)
  local changed, whole = {}, {}
  for i, w in ipairs(now) do
    local was = p.sent and p.sent[i]
    whole[i] = Whole(w)
    if was and was.rows and w.rows and was.kind == w.kind then
      local text = RowsChanged(was, w)
      if text then changed[#changed + 1] = "[" .. i .. "," .. text .. "]" end
    elseif not was or Whole(was) ~= whole[i] then
      changed[#changed + 1] = "[" .. i .. "," .. whole[i] .. "]"
    end
  end
  local all = head .. ',"w":[' .. table.concat(whole, ",") .. "]}"
  if not p.sent then return all end
  if #changed == 0 and #now == #p.sent then return nil end
  local some = head .. ',"b":' .. p.rev .. ',"n":' .. #now .. ',"c":[' .. table.concat(changed, ",") .. "]}"
  return #some < #all and some or all
end

local function Make(p)
  p.due = false -- before the build: what changes during it is for the next
  local blocks = p.build()
  if type(blocks) ~= "table" then return end
  coroutine.yield()
  local now = Written(blocks)
  coroutine.yield()
  local text = Message(p, now)
  if not text then return end
  p.rev, p.sent, p.last, p.said = p.rev + 1, now, text, 1
  p.parts = ns.Cut(p.slot, text)
  p.bytes, p.messages = (p.bytes or 0) + #text, (p.messages or 0) + 1 -- for /twinmap api
  if #p.parts == 0 then p.parts, p.sent, p.last = nil, nil, nil end -- an edge too short for any data
end

-- One piece of work a frame, from Strip.lua: the next panel that has something new and is due, the one built longest ago
-- first; with none, the last message of one that has been quiet. Returns true when a piece ran.
function lane.Tick(now, combat)
  tokens = math.min(SPARE, tokens + RATE * (now - (filledAt or now)))
  filledAt = now
  if combat or #open == 0 or not ns.AppRuns() then return false end
  if job then
    local p = job.panel
    local ok = p.slot and coroutine.resume(job.co) -- an error ends it: the panel stays as it is until it changes again
    if not ok or coroutine.status(job.co) == "dead" then job = nil end
    return true
  end
  if tokens <= 0 then return false end
  local next
  for _, p in ipairs(open) do
    if not p.parts and p.due and now >= p.nextAt and (not next or p.nextAt < next.nextAt) then next = p end
  end
  if next then
    next.nextAt = now + EVERY
    job = { panel = next, co = coroutine.create(function() Make(next) end) }
    return true
  end
  for _, p in ipairs(open) do
    if not p.parts and p.last and p.said == 1 and now >= p.takenAt + AGAIN then
      p.said, p.parts = 2, ns.Cut(p.slot, p.last)
      return true
    end
  end
  return false
end

-- The next block of the lane, a panel after the other; nothing when the cap is reached. Asked only when nothing of ours waits.
function lane.Take(now)
  if tokens <= 0 then return end
  for step = 1, #open do
    local i = (turn + step - 1) % #open + 1
    local p = open[i]
    if p.parts and p.parts[1] then
      local item = table.remove(p.parts, 1)
      if #p.parts == 0 then p.parts, p.takenAt = nil, now end
      turn = i
      tokens = tokens - #item.text
      return item
    end
  end
end
