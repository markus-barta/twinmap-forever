-- Where an arrow points with no guide behind it (M14-F6): TomTom's arrow and the game's own map pin (the user waypoint
-- of C_Map, followed on screen with C_SuperTrack). Only the place, no steps. It covers the arrow of WoW-Pro, of Questie
-- and of every addon that sends its target to TomTom, and the pin of Forever Pathfinder or of the player.
--
-- Section "waypoint": { m, x, y, label, from, pin } in percent of the map, or {} once it is gone (written []) (told from the first
-- time there is one on, as "follow" in Arrow.lua: the app must hear it go). pin: the game's map pin, not TomTom's
-- arrow. The one sent: the map pin when the game's arrow follows it, otherwise TomTom's arrow, otherwise the map pin.
-- The app draws it on the map as a guide's target with no steps; a guide read by a reader (Guide.lua) that has a target
-- of its own wins, also when that guide sends the same target to TomTom.
--
-- For the readers of the guide addons that have no arrow of their own, to give as the target of live():
--   ns.TomTomTarget(from) -> { m, x, y, label, from } where TomTom's arrow points, nil with none or without TomTom
--     itself; from: only a target put there by that addon (TomTom's uid.from, "WoWPro").
--   ns.MapPin() -> { m, x, y, tracked } the game's map pin; tracked when the game's arrow follows it. The pin does not
--     tell who put it.
--   ns.OnWaypoint(fn): fn() when either of the two comes, moves or goes (looked at twice a second, and at once on
--     TomTom's callbacks): the reader calls its changed("live").
-- Without TomTom the global TomTom may be another addon's stand-in (Shortest Path, Polestar, Dugi): it is not read.
-- Shortest Path's puts the game's map pin where it is asked (seen in M14-F1), Polestar and Dugi have readers of their own.
local _, ns = ...

local Try, Num = ns.Try, ns.Num

-- TomTom itself, not a stand-in: its public callbacks are there (core/callbacks.lua of TomTom 4.4.1).
local function Real()
  return type(TomTom) == "table" and TomTom.callbacks ~= nil and C_AddOns and Try(C_AddOns.IsAddOnLoaded, "TomTom") == true
end

local function Percent(m, x, y)
  m, x, y = Num(m), Num(x), Num(y)
  if m and x and y then return m, x * 100, y * 100 end
end

local arrow -- what TomTom's arrow points at, as its callback ArrowTargetChanged told it: when TomTom has no getter
local heard = false
local Look

function ns.TomTomTarget(from)
  if not Real() then return nil end
  local get = TomTom.private and TomTom.private.GetCrazyArrowTarget
  local uid
  if get then uid = Try(get) else uid = arrow end
  if type(uid) ~= "table" then return nil end
  local m, x, y = Percent(uid[1], uid[2], uid[3])
  if not m then return nil end
  local by = type(uid.from) == "string" and uid.from ~= "?" and uid.from or nil
  if from and by ~= from then return nil end
  return { m = m, x = x, y = y, label = ns.GuideText(uid.title), from = by }
end

function ns.MapPin()
  local point = C_Map and Try(C_Map.GetUserWaypoint)
  if type(point) ~= "table" or type(point.position) ~= "table" then return nil end
  local pos, x, y = point.position, nil, nil
  if type(pos.GetXY) == "function" then x, y = Try(pos.GetXY, pos) else x, y = pos.x, pos.y end
  local m
  m, x, y = Percent(point.uiMapID, x, y)
  if not m then return nil end
  return { m = m, x = x, y = y, tracked = C_SuperTrack and Try(C_SuperTrack.IsSuperTrackingUserWaypoint) == true or nil }
end

local listeners = {}
function ns.OnWaypoint(fn) listeners[#listeners + 1] = fn end

local seen -- the two places as last looked at, in one string
local shown
Look = function()
  if not heard and Real() and TomTom.RegisterCallback then
    heard = true
    local function Moved(_, uid)
      arrow = uid
      Look()
    end
    Try(TomTom.RegisterCallback, ns, "ArrowTargetChanged", Moved)
    Try(TomTom.RegisterCallback, ns, "WaypointRemoved", function() Look() end)
  end
  local pin, tt = ns.MapPin(), ns.TomTomTarget()
  local function Key(p) return p and table.concat({ p.m, p.x, p.y, p.label or "", p.from or "", tostring(p.tracked) }, ":") or "-" end
  local now = Key(pin) .. "|" .. Key(tt)
  if pin and pin.tracked then shown = { m = pin.m, x = pin.x, y = pin.y, pin = true }
  elseif tt then shown = { m = tt.m, x = tt.x, y = tt.y, label = tt.label, from = tt.from }
  elseif pin then shown = { m = pin.m, x = pin.x, y = pin.y, pin = true }
  else shown = nil end
  if now == seen then return end
  seen = now
  for _, fn in ipairs(listeners) do Try(fn) end
end

ns.sections[#ns.sections + 1] = { name = "waypoint", period = 0.5, build = function()
  if not ns.db then return end
  Look()
  if shown then ns.db.waypointTold = true end
  if not ns.db.waypointTold then return end
  return shown or {}
end }
