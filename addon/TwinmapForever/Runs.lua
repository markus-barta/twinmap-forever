-- The log of the runs in dungeons and raids, for the app's panel: when each began, how long it took, the deaths, the
-- bosses killed and the money looted. Two pieces of the character's sheet (Sheet.lua), kept with it for each character:
--   run    the run under way, or an empty table: { m = the instance's map, n = its name, at = when it began, d = deaths,
--          c = copper looted, b = { { name, when } of each boss killed }, left = when the character went out, while out }
--   runs   the runs that are over, the oldest first: the same, with left always there
-- Times are the PC's clock, in seconds, as the app's own.
--
-- A run is over once the character has been out for AWAY, when the instance is reset, and on entering another one. Back
-- before that it goes on: after a death, a /reload, the game closed. The game does not say whether the instance is the same
-- one, but the creatures in it do: a GUID has the number of the copy it lives in. So what happens after coming back is
-- held apart (run.was) until a creature is seen; another copy, and it was a new run from the moment of coming in.
local _, ns = ...

local AWAY = 30 * 60 -- seconds
local LEAST = 2 * 60 -- a run shorter than this with no boss and no death is not written
-- ponytail: the runs live in the saved sheet, sent whole when one ends: about 150 bytes each. More of them would want a
-- file of the app's own and only the new ones sent.
local MOST = 60
local Now = time or GetTime

local Try, Num, Str = ns.Try, ns.Num, ns.Str
local told -- the runs that are over, as last given to the sheet: made again only when one is added

local function Log()
  local s = ns.SavedSheet()
  if type(s.log) ~= "table" or type(s.log.done) ~= "table" then s.log = { done = {} } end
  return s.log
end

local function Close(log, run)
  if run.to - run.at >= LEAST or #run.b > 0 or run.d > 0 then
    log.done[#log.done + 1] = { m = run.m, n = run.n, at = run.at, left = run.to, d = run.d, c = run.c, b = run.b }
    while #log.done > MOST do table.remove(log.done, 1) end
    told = nil
  end
  if log.run == run then log.run = nil end
end

-- What came after the character was back is a run of its own: the one before ends where it had been left.
local function Split(log, run)
  local was = run.was
  local new = { m = run.m, n = run.n, at = was.back, to = run.to, inside = run.inside, d = run.d - was.d, c = run.c - was.c, b = {} }
  for i = was.b + 1, #run.b do new.b[#new.b + 1], run.b[i] = run.b[i], nil end
  run.to, run.d, run.c = was.to, was.d, was.c
  Close(log, run)
  log.run = new
  return new
end

-- Where the character is now, and the run that goes with it; nothing out of a dungeon.
local function Look()
  if not ns.ready then return end
  local log, now = Log(), Now()
  local run = type(log.run) == "table" and log.run or nil
  local name, kind, id = ns.Instance()
  local map = (kind == "party" or kind == "raid") and Num(id) or nil
  if run and not (run.inside and run.m == map) then
    if run.reset or (map and map ~= run.m) or now - run.to > AWAY then
      Close(log, run)
      run = nil
    elseif map then
      run.was = run.was or { to = run.to, back = now, d = run.d, c = run.c, b = #run.b }
    end
  end
  if map and not run then
    run = { m = map, n = Str(name), at = now, d = 0, c = 0, b = {} }
    log.run = run
  end
  if not run then return end
  run.inside = map ~= nil
  if not map then return end
  run.to = now
  return run, log
end

-- The copy of the instance a creature lives in: "Creature-0-<server>-<map>-<copy>-<kind>-<one>".
local function Met(unit)
  local run, log = Look()
  if not run then return end
  local guid = Str(Try(UnitGUID, unit))
  local server, map, copy = (guid or ""):match("^Creature%-%d+%-(%d+)%-(%d+)%-(%d+)%-")
  if tonumber(map) ~= run.m then return end
  copy = server .. "-" .. copy
  if run.was and run.copy and run.copy ~= copy then run = Split(log, run) end
  run.copy, run.was = copy, nil
end

local function Killed(name)
  local run, log = Look()
  if not (run and Str(name)) or name == "" then return end
  for i, had in ipairs(run.b) do
    if had[1] == name then
      -- The game tells a kill with two events. A boss killed before going out, killed again: another copy.
      if not (run.was and i <= run.was.b) then return end
      run = Split(log, run)
      break
    end
  end
  run.b[#run.b + 1] = { name, Now() }
end

-- Money that comes in is loot or a quest's reward, unless a vendor's window or a trade is open, or was a moment ago.
local money, dealing = nil, 0
local function Paid()
  local now, run = Num(Try(GetMoney)), Look()
  if run and now and money and now > money and GetTime() > dealing then run.c = run.c + now - money end
  money = now or money
end

local WINDOWS = { MERCHANT_SHOW = math.huge, TRADE_SHOW = math.huge, MERCHANT_CLOSED = 1, TRADE_CLOSED = 2 } -- seconds still
local UNITS = { PLAYER_TARGET_CHANGED = "target", UPDATE_MOUSEOVER_UNIT = "mouseover" }
local frame = CreateFrame("Frame")
frame:RegisterEvent("PLAYER_LOGIN")
frame:SetScript("OnEvent", function(_, event, a, name, _, _, success)
  if event == "PLAYER_LOGIN" then
    -- Not every game has every event: one it does not know is left out.
    for _, e in ipairs({ "PLAYER_ENTERING_WORLD", "PLAYER_DEAD", "ENCOUNTER_END", "BOSS_KILL", "PLAYER_MONEY", "CHAT_MSG_SYSTEM", "NAME_PLATE_UNIT_ADDED" }) do pcall(frame.RegisterEvent, frame, e) end
    for e in pairs(WINDOWS) do pcall(frame.RegisterEvent, frame, e) end
    for e in pairs(UNITS) do pcall(frame.RegisterEvent, frame, e) end
    local run = Log().run
    if type(run) == "table" then run.inside = false end -- the game was closed meanwhile, or the interface loaded again
    money = Num(Try(GetMoney))
  elseif WINDOWS[event] then dealing = GetTime() + WINDOWS[event]
  elseif UNITS[event] then Met(UNITS[event])
  elseif event == "NAME_PLATE_UNIT_ADDED" then Met(a)
  elseif event == "PLAYER_MONEY" then Paid()
  elseif event == "BOSS_KILL" then Killed(name)
  elseif event == "ENCOUNTER_END" then
    if Num(success) == 1 then Killed(name) end
  elseif event == "PLAYER_DEAD" then
    local run = Look()
    if run then run.d = run.d + 1 end
  elseif event == "CHAT_MSG_SYSTEM" then
    -- "<dungeon> has been reset.", told outside: every instance left is new from now on.
    if Str(a) and Str(INSTANCE_RESET_SUCCESS) and a:find((INSTANCE_RESET_SUCCESS:gsub("%%s", ".+"))) and ns.ready then
      local run = Log().run
      if type(run) == "table" and not run.inside then run.reset = true end
    end
  end
  if event == "PLAYER_ENTERING_WORLD" then Look() end
end)

-- The two pieces of the sheet, looked at each time it is built.
function ns.Runs()
  Look()
  local log, run, b = Log(), nil, {}
  run = log.run
  if type(run) == "table" then
    for i, kill in ipairs(run.b) do b[i] = { kill[1], kill[2] } end
    run = { m = run.m, n = run.n, at = run.at, d = run.d, c = run.c, b = b, left = not run.inside and run.to or nil }
  end
  if not told then
    told = {}
    for i, one in ipairs(log.done) do told[i] = one end
  end
  return run or {}, told
end
