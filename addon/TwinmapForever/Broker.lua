-- The feeds of LibDataBroker: one line of data each, which addons make for the bars that show them ("37/80", "12.34 g/h").
-- They go to the app as the feeds of TwinmapAPI.v1 do (Api.lua), from addons that know nothing of Twinmap. The library is
-- theirs: it is read when one of them brings it, and is not in here.
--
-- An object of the library says little of itself, and many are buttons that call themselves a data source, so:
--   every object is looked at, whatever its type, and is offered once its text is alive: it changed, or it is not just a name;
--   they are read by the clock, never at their events, which may come at every frame and halfway through a change;
--   one empty now stays offered, with no value: an addon never takes an object away, and one made late is found all the same.
local _, ns = ...

local Try, IsSecret = ns.Try, ns.IsSecret
local Plain, lane = ns.ApiPlain, ns.Lane

local LOOK = 0.5           -- seconds between two looks at the objects
local TIP = 5              -- seconds between two readings of the tooltip of one that is open
local MOST, LINES = 60, 30 -- feeds offered, and lines read of a tooltip
local TEXT, LINE = 120, 100 -- characters of a text, and of each side of a line
-- The text these start with is the one of the session before, kept: it says nothing until it changes.
local KEPT = { Questie = true }
local NOBODY = { id = "LibDataBroker", title = "LibDataBroker" } -- for the objects that do not say whose they are

---------------------------------------------------------------------------
-- Texts
---------------------------------------------------------------------------

-- A picture in a text often is what the number counts ("12 |T...|t"). One of the game goes by the number of its file, and the
-- app shows it from the player's own game; of one of an addon the app has nothing, and its name is said.
local COINS = { gold = 237618, silver = 237620, copper = 237617 }
local function Picture(art)
  local file = art:match("^%s*([^:]*)"):gsub("%.%a+$", "")
  local id = tonumber(file) or COINS[file:lower():match("(%a+)icon$") or ""] or ns.Num(Try(GetFileIDFromPath, file))
  if id and id > 0 and id < 2 ^ 31 and id == math.floor(id) then return ("\2%d\2"):format(id) end
end
local function PictureOrName(art)
  local name = art:match("^%s*([^:]*)"):gsub("%.%a+$", ""):match("[^\\/]*$")
  return Picture(art) or " " .. name:gsub("[-_]", " ") .. " "
end

-- A text of theirs as it goes: a number, a text, or { said = { text or the number of a picture, ... } }. Nothing when there is none.
local function Said(v, most, picture)
  if IsSecret(v) then return end
  if type(v) == "number" then return ns.ApiFinite(v) end
  local s = Plain(v, most, false, picture)
  if not s then return end
  s = s:gsub("%s+", " ")
  if not s:find("\2", 1, true) then return s end
  local out = {}
  local function Add(text)
    text = text:match("^%s*(.-)%s*$")
    if text ~= "" then out[#out + 1] = text end
  end
  local rest = s:gsub("([^\2]*)\2(%d+)\2", function(text, id)
    Add(text)
    out[#out + 1] = tonumber(id)
    return ""
  end)
  Add(rest:match("^[^\2]*")) -- cut in the middle of a picture: without it
  if #out < 2 and type(out[1]) ~= "number" then return out[1] end
  return { said = out }
end

-- What stands where there is nothing to say: "", "-", "???", "n/a".
local function Empty(value)
  return value == nil or type(value) == "string" and (not value:find("[^%p%s]") or value:lower() == "n/a" or value == "nil")
end

local function Letters(v)
  return type(v) == "string" and not IsSecret(v) and (Plain(v, 200) or ""):lower():gsub("[%s%p]", "") or ""
end

---------------------------------------------------------------------------
-- Whose an object is: the library does not tell
---------------------------------------------------------------------------

local addons -- { id, title, names }, the addons there are
local function AddOns()
  addons = {}
  local count, info = C_AddOns and C_AddOns.GetNumAddOns or GetNumAddOns, C_AddOns and C_AddOns.GetAddOnInfo or GetAddOnInfo
  for i = 1, ns.Num(Try(count)) or 0 do
    local ok, id, title = pcall(info, i)
    if ok and type(id) == "string" then
      addons[#addons + 1] = { id = id, title = Plain(title, 60) or id, names = { Letters(id), Letters(title) } }
    end
  end
end

-- The addon that runs and whose folder or title the name of the object begins with, the longest: "TomTom_Coords" is TomTom's.
-- Some name their folder in the object, as tocname.
local function Owner(name, tocname)
  if not addons then AddOns() end
  local loaded, letters = C_AddOns and C_AddOns.IsAddOnLoaded or IsAddOnLoaded, Letters(name)
  local best, long = NOBODY, 2
  for _, a in ipairs(addons) do
    if not IsSecret(tocname) and a.id == tocname then return a end
    for _, n in ipairs(a.names) do
      if #n > long and letters:sub(1, #n) == n and Try(loaded, a.id) then best, long = a, #n end
    end
  end
  return best
end

-- What a feed is called: the label of its object, else the name of it without its addon's.
local function Title(f)
  local label = Plain(f.obj.label, 60)
  if label then return label end
  local name, folder = Plain(f.name, 60) or "?", f.owner.id
  if name:sub(1, #folder):lower() == folder:lower() then name = name:sub(#folder + 1):match("^[%s%p]*(.+)$") or name end
  return (name:gsub("_", " "))
end

-- The same at every login, whatever order the objects come in: the player's choice knows the feed by it.
local function Key(name)
  local sum = 0
  for i = 1, #name do sum = (sum * 31 + name:byte(i)) % 16777216 end
  return ("ldb-%s-%06x"):format(name:lower():gsub("[^a-z0-9]+", "-"):sub(1, 20), sum)
end

---------------------------------------------------------------------------
-- The tooltip: a stand-in takes what OnTooltipShow writes. Those who open a window of their own (OnEnter) are not asked.
---------------------------------------------------------------------------

local function Nothing() end
local METHODS = { __index = function(_, key) if type(key) == "string" and key:find("^%u") then return Nothing end end }

local function Tooltip()
  local lines, tip = {}, {}
  local function Add(left, right)
    if #lines >= LINES then return end
    left, right = Said(left, LINE, Picture), Said(right, LINE, Picture)
    if left and right then lines[#lines + 1] = { left, right } else lines[#lines + 1] = left or right end
  end
  function tip:AddLine(text)
    if IsSecret(text) or type(text) ~= "string" then return Add(text) end
    for part in text:sub(1, 4000):gsub("|n", "\n"):gmatch("[^\n]+") do Add(part) end
  end
  function tip:AddDoubleLine(left, right) Add(left, right) end
  function tip:ClearLines() for i = #lines, 1, -1 do lines[i] = nil end end
  function tip:SetText(text) self:ClearLines() self:AddLine(text) end
  function tip:NumLines() return #lines end
  return setmetatable(tip, METHODS), lines
end

---------------------------------------------------------------------------
-- The feeds
---------------------------------------------------------------------------

local feeds, offered = {}, 0 -- every object seen, by its name

-- The blocks of one that is open. The first time without the tooltip, so that many opened at once all show their value soon;
-- an error in it leaves the lines it wrote.
local function Make(f)
  if not f.s.lane.sent then f.lines, f.tipAt = nil, 0
  elseif GetTime() >= f.tipAt then
    local tip, show = nil, f.obj.OnTooltipShow
    f.lines, f.tipAt = nil, GetTime() + TIP
    if type(show) == "function" then
      tip, f.lines = Tooltip()
      ns.ApiCall(show, tip)
    end
  end
  return { { type = "feed", value = not f.kept and f.value or nil }, f.lines and #f.lines > 0 and { type = "lines", lines = f.lines } or nil }
end

-- The text of an object; of one without, its value and the suffix of it.
local function TextOf(obj)
  local text = obj.text
  if IsSecret(text) or text ~= nil then return text end
  local value, suffix = obj.value, obj.suffix
  if IsSecret(value) or IsSecret(suffix) or type(suffix) ~= "string" or value == nil then return value end
  return tostring(value) .. " " .. suffix
end

-- A text that is only a name, until it changes: of the object, of its addon, or one that begins as they do with no number in it.
local function IsName(f)
  local text = type(f.value) == "table" and "" or Letters(tostring(f.value))
  if text == "" then return false end
  for _, name in ipairs({ f.name, f.owner.id, f.owner.title, f.obj.label }) do
    name = Letters(name)
    if name ~= "" and (name:sub(1, #text) == text or text:sub(1, #name) == name and not text:find("%d")) then return true end
  end
  return false
end

local function Look(f)
  local raw = TextOf(f.obj)
  if IsSecret(raw) then return end -- the game hides it now: what was read stays
  if raw ~= f.raw or not f.seen then
    local value = Said(raw, TEXT, PictureOrName)
    if Empty(value) then value = nil end
    -- Some write "" and then the new text: no text is believed when it is there twice.
    if value == nil and f.value ~= nil and not f.gone then f.gone = true return end
    f.kept = not f.seen and KEPT[f.name] or nil
    f.changed = f.changed or f.value ~= nil and value ~= nil
    f.seen, f.raw, f.value = true, raw, value
    if f.s then lane.Changed(f.s.lane) end
  end
  f.gone = nil
  f.live = f.live or f.value ~= nil and (f.changed or not IsName(f))

  local has = ns.ApiHasFeed(f.owner.id) -- an addon is not there twice
  if f.s and has then
    ns.ApiLost(f.s)
    f.s, offered = nil, offered - 1
  elseif f.live and not f.s and not has and offered < MOST then
    f.s = ns.ApiFound(f.owner, Key(f.name), Title(f), function() return Make(f) end)
    if f.s then offered = offered + 1 end
  end
  if f.s and f.s.lane.sent and lane.IsOpen(f.s.lane) and GetTime() >= f.tipAt and type(f.obj.OnTooltipShow) == "function" and not Try(InCombatLockdown) then
    lane.Changed(f.s.lane)
  end
end

local function Find(name, obj)
  local f = feeds[name]
  if not f then
    f = { name = name, obj = obj, owner = Owner(name, obj.tocname), tipAt = 0 }
    feeds[name] = f
  end
  Look(f)
end

local function LookAtAll()
  local library = LibStub and LibStub("LibDataBroker-1.1", true)
  if not library then return end
  for name, obj in library:DataObjectIterator() do
    if type(name) == "string" and type(obj) == "table" then pcall(Find, name, obj) end
  end
end

local wait = 0
CreateFrame("Frame"):SetScript("OnUpdate", function(_, elapsed)
  wait = wait - elapsed
  if wait > 0 or not ns.ready then return end
  wait = LOOK
  Try(LookAtAll)
end)
