-- Twinmap Forever, the in-game half. It reads and draws; it never acts for the player.
local _, ns = ...

ns.VERSION = "1.17.0" -- same as the .toc; a test keeps the two in step
ns.PROTOCOL = 2 -- the app refuses a strip whose protocol it does not know; 2 since the app tells everything through the fonts, so that an app from before says to update itself

-- For every file: a call to the game that may fail or be missing, and values the game may hide (issecretvalue).
local function Ok(ok, ...) if ok then return ... end return nil end -- one nil, not none: type(Try(f)) holds when f fails
local function IsSecret(v) return issecretvalue and issecretvalue(v) end
ns.Ok, ns.IsSecret = Ok, IsSecret
function ns.Try(f, ...) if f then return Ok(pcall(f, ...)) end return nil end
function ns.Num(v) if type(v) == "number" and not IsSecret(v) then return v end end
function ns.Str(v) if type(v) == "string" and not IsSecret(v) then return v end end
-- A percent of a map.
function ns.InRange(v) return type(v) == "number" and v >= 0 and v <= 100 end

-- The player's choices, saved by the game in TwinmapForeverDB.
local DEFAULTS = {
  paused = false,    -- true: nothing is drawn
  position = "TOP",  -- edge of the window the strip sits on: "TOP", "BOTTOM", "LEFT" or "RIGHT"
  -- shield: true, the still line beside the strip (Strip.lua). No default: nil until the app turns it on or the player chooses.
  altClick = true,   -- Alt and a left click on the game's map sets a pin (Marks.lua); false leaves it to other addons
}
-- The choices of the camouflage trials, saved up to 1.3.0: how the strip is drawn is fixed now (Strip.lua).
local GONE = { "mode", "on", "neg", "gap", "cycles", "base", "amp", "idle", "defaults" }

-- The instance the character is in, as the game tells it: its name, its kind ("none" in the open world, "party",
-- "raid", "pvp"...) and the game's number of its map. Every file asks here, each with its own test of the kind.
function ns.Instance()
  local ok, name, kind, _, _, _, _, _, id = pcall(GetInstanceInfo)
  if ok then return name, kind, id end
end

local frame = CreateFrame("Frame")
frame:RegisterEvent("PLAYER_LOGIN")
frame:SetScript("OnEvent", function()
  TwinmapForeverDB = TwinmapForeverDB or {}
  ns.db = TwinmapForeverDB
  for _, key in ipairs(GONE) do ns.db[key] = nil end
  for key, value in pairs(DEFAULTS) do
    if ns.db[key] == nil then ns.db[key] = value end
  end
  ns.ready = true
end)

SLASH_TWINMAP1 = "/twinmap"
SlashCmdList["TWINMAP"] = function(msg)
  local word = (msg or ""):lower():match("^%s*(.-)%s*$")
  if word == "skip" then
    if not ns.SkipStop() then ns.Say("command.noRoute") end
  elseif word == "pause" then
    ns.db.paused = not ns.db.paused
    ns.Say(ns.db.paused and "command.paused" or "command.on")
    if ns.linkPaused then ns.Say("command.appPausedToo") end
  elseif word == "api" then
    ns.ApiReport()
  else
    print(ns.T("status.version", { version = ns.VERSION, protocol = ns.PROTOCOL }))
    if ns.linkPaused then print(ns.L["status.appPaused"]) end
    if ns.signal ~= "waiting" and ns.signal ~= "reading" then
      print(ns.T("status.noInbox", { why = ns.signal }))
    end
  end
end
