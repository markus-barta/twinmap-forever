-- The guide of Forever Pathfinder (the leveling checklist of foreverpathfinder.github.io): only read while the game runs,
-- nothing of it copied here. All its code is local to its Core.lua; global are its data (ForeverPathfinderData, Links,
-- ZoneMaps, Dungeons) and its saved variables (ForeverPathfinderChar, ForeverPathfinderDB). The guide is the one of the
-- character's race and class (Core.lua charKey) in the variant of its options (Core.lua guide(), which decodes it once
-- into v._tasks = { level, chapter, text, text number, code } and the chapter names v._ch); an entry is done when
-- ForeverPathfinderChar.done[key .. ":" .. code]. Its window's entry to do now is the first not done of the chapter of
-- the character's level. No events and no commands but /fp: its ticks are looked at twice a second. Its pin is the
-- game's map pin, which does not say who put it there: taken only near a place of the entry to do now.
-- Names read in Core.lua of 1.10.19 and 1.10.26, and in the game with M14-F1's probe.
local _, ns = ...

local Try, Num = ns.Try, ns.Num
local Text = ns.GuideText

local LOOK_EVERY = 0.5
local NEAR = 3 -- percent of the zone map: the game's pin this close to a place of the entry to do now is Pathfinder's

local RACES = { Human = "human", Dwarf = "dwarf", Gnome = "gnome", NightElf = "nightelf", Orc = "orc", Troll = "troll", Tauren = "tauren", Scourge = "undead", Undead = "undead" }
local CLIENT_LANG = { esES = "es", esMX = "es", frFR = "fr" }

local function Char() return type(ForeverPathfinderChar) == "table" and ForeverPathfinderChar or nil end
local function Lang()
  local db = type(ForeverPathfinderDB) == "table" and ForeverPathfinderDB or {}
  return db.lang or CLIENT_LANG[GetLocale and GetLocale() or ""] or "en"
end
-- One of its data tables in the addon's language.
local function Of(t) if type(t) == "table" then return t[Lang()] or t.en end end

local function Key()
  local c = Char()
  if c and type(c.key) == "string" then return c.key end
  local _, r = UnitRace("player")
  local _, k = UnitClass("player")
  r = RACES[r] or (r and r:lower():find("skyborne") and (UnitFactionGroup("player") == "Horde" and "skyborne_h" or "skyborne_a"))
  return r and k and (r .. "-" .. k:lower())
end

-- The character's guide in the variant of its options, chosen as Pathfinder chooses it: g, key, variant, its name.
local function Variant()
  local data, key, c = Of(ForeverPathfinderData), Key(), Char()
  local g = data and key and data[key]
  if type(g) ~= "table" or type(g.v) ~= "table" or not c then return nil end
  local o = type(c.opt) == "table" and c.opt or {}
  local b = o.b or (type(g.builds) == "table" and type(g.builds[1]) == "table" and g.builds[1][1]) or "a"
  local name = b .. (o.dg or 1) .. (g.x and o.x or 0)
  if not g.v[name] then name = g.v[b .. "10"] and b .. "10" or next(g.v) end
  return g, key, g.v[name], name
end
-- The variant decoded, as its window reads it; nil while Pathfinder has not decoded it.
local function Open()
  local g, key, v, name = Variant()
  if type(v) == "table" and type(v._tasks) == "table" and type(v._ch) == "table" then return g, key, v, name end
end

-- The entries as its window lists them: in each chapter an entry once (one at the level between two chapters is in both).
local function Shown(v)
  local out, seen = {}, {}
  for _, t in ipairs(v._tasks) do
    local id = tostring(t[2]) .. ":" .. tostring(t[4])
    if not seen[id] then
      seen[id] = true
      out[#out + 1] = t
    end
  end
  return out
end

-- The state of each entry: done, the one to do now (the first not done of the chapter of the level, else the first not
-- done after it), the others ahead. d, c and n, one letter an entry, and the number of the one to do now.
local function States(key, shown)
  local done = Char().done
  local lv, mine = Num(UnitLevel("player")) or 1, 1
  for _, t in ipairs(shown) do if t[1] <= lv then mine = t[2] end end
  local st, cur = {}, nil
  for n, t in ipairs(shown) do
    st[n] = done[key .. ":" .. tostring(t[5])] and "d" or "n"
  end
  for n, t in ipairs(shown) do
    if st[n] == "n" and t[2] == mine then cur = n break end
  end
  if not cur then
    for n, t in ipairs(shown) do
      if st[n] == "n" and t[2] > mine then cur = n break end
    end
  end
  if cur then st[cur] = "c" end
  return table.concat(st), cur
end

-- An entry's text in two, as its window splits it: what to do, and where, who, why. At the first ": ", ". ", " - ", " ("
-- after the 13th character and by the 72nd, never inside the name of a dungeon; a short text stays whole.
local SEPARATORS = { ": ", ". ", " - ", " \226\128\147 ", " (", " -" }
local function Split(s)
  if #s <= 64 then return s end
  local from = 13
  for _, list in pairs(Of(ForeverPathfinderDungeons) or {}) do
    for _, d in ipairs(type(list) == "table" and list or {}) do
      if type(d) == "table" and type(d[1]) == "string" and s:sub(1, #d[1]) == d[1] and #d[1] + 1 > from then from = #d[1] + 1 end
    end
  end
  local best, sep
  for _, p in ipairs(SEPARATORS) do
    local i = s:find(p, from, true)
    if i and i <= 72 and (not best or i < best) then best, sep = i, p end
  end
  if not best then return s end
  local tail = s:sub(best + #sep)
  if sep == " (" then tail = "(" .. tail elseif sep == " -" then tail = "-" .. tail end
  return s:sub(1, best - 1), Text(tail)
end
-- The icon its window draws before the text (^spell_holy_holysmite^) is no text.
local function Words(t) return Text((tostring(t[3]):gsub("^%^[^%^]*%^", ""))) end

local function Round(v) return math.floor(v * 100 + 0.5) / 100 end
-- A place of its links ({ continent, x, y on the continent from 0 to 1, name, z = zone map }) on its zone map, as its
-- pin goes there: the zone written with it, else the smallest of its zones holding the place. Map and percent.
local function Place(p)
  local zones = type(p) == "table" and type(ForeverPathfinderZoneMaps) == "table" and ForeverPathfinderZoneMaps[p[1]]
  local x, y = Num(p and p[2]), Num(p and p[3])
  if type(zones) ~= "table" or not x or not y then return nil end
  local best, area
  for _, z in ipairs(zones) do if z[1] == p.z then best = z end end
  if not best then
    for _, z in ipairs(zones) do
      if x >= z[2] and x <= z[4] and y >= z[3] and y <= z[5] and (not area or (z[4] - z[2]) * (z[5] - z[3]) < area) then
        best, area = z, (z[4] - z[2]) * (z[5] - z[3])
      end
    end
  end
  if not best or best[4] == best[2] or best[5] == best[3] then return nil end
  return { m = best[1], x = Round((x - best[2]) / (best[4] - best[2]) * 100), y = Round((y - best[3]) / (best[5] - best[3]) * 100) }
end
-- A place as the API has it: 0 to 1.
local function Unit(p) return p and { map = p.m, x = p.x / 100, y = p.y / 100 } end
local WORDS = { d = "done", c = "current", n = "next" }
local function Places(t)
  local links = Of(ForeverPathfinderLinks)
  local l = links and links[t[4]]
  return type(l) == "table" and type(l.p) == "table" and l.p or {}
end

local watching -- the guide and its states as last looked at
ns.GuideSource({
  name = "Forever Pathfinder",
  present = function() return type(ForeverPathfinderData) == "table" end,
  version = function() return Text(Try(C_AddOns and C_AddOns.GetAddOnMetadata or GetAddOnMetadata, "ForeverPathfinder", "Version")) end,
  missing = function()
    local out = {}
    if not Of(ForeverPathfinderData) then out[#out + 1] = "ForeverPathfinderData" end
    if not Of(ForeverPathfinderLinks) then out[#out + 1] = "ForeverPathfinderLinks" end
    if type(ForeverPathfinderZoneMaps) ~= "table" then out[#out + 1] = "ForeverPathfinderZoneMaps" end
    if not (Char() and type(Char().done) == "table") then out[#out + 1] = "ForeverPathfinderChar.done" end
    if #out > 0 then return out end
    -- The guide of this character as its window reads it: decoded at its login, entries of five.
    local _, _, v = Variant()
    if type(v) == "table" then
      local t = type(v._tasks) == "table" and v._tasks[1]
      if type(v._ch) ~= "table" or type(t) ~= "table" or not (Num(t[1]) and Num(t[2]) and type(t[3]) == "string" and t[4] ~= nil and t[5] ~= nil) then
        out[#out + 1] = "v._tasks, v._ch"
      end
    end
    return out
  end,
  watch = function(changed)
    ns.OnWaypoint(function() changed("live") end)
    local wait = 0
    CreateFrame("Frame"):SetScript("OnUpdate", function(_, elapsed)
      wait = wait - (elapsed or 0)
      if wait > 0 then return end
      wait = LOOK_EVERY
      local ok, guide, states = pcall(function()
        local _, key, v, name = Open()
        if not v then return "-", "" end
        return table.concat({ key, name, Lang(), #v._tasks }, "|"), (States(key, Shown(v)))
      end)
      if not ok then return end
      if watching and guide ~= watching[1] then changed("guide") end
      if watching and states ~= watching[2] then changed("live") end
      watching = { guide, states }
    end)
  end,
  guide = function()
    local g, key, v, name = Open()
    if not g then return nil end
    local shown, chapter = {}, nil
    for n, t in ipairs(Shown(v)) do
      -- The chapter's name where a chapter starts.
      local ch = Text(v._ch[t[2]])
      shown[n] = { n = n, t = t, ch = ch ~= chapter and ch or nil }
      chapter = ch
    end
    return { id = key .. "/" .. name, title = Text(g.name) or key, group = Text(v.build), steps = shown }
  end,
  step = function(e)
    local title, note = Split(Words(e.t) or ("#" .. e.n))
    local at
    for _, p in ipairs(Places(e.t)) do at = at or Place(p) end
    return { n = e.n, title = title, note = note, chapter = e.ch, level = Num(e.t[1]), place = Unit(at) }
  end,
  live = function()
    local _, key, v = Open()
    if not v then return nil end
    local shown = Shown(v)
    local st, cur = States(key, shown)
    local states = {}
    for i = 1, #st do states[i] = WORDS[st:sub(i, i)] end
    local out = { current = cur, states = states }
    -- The game's pin, when it is by a place of the entry to do now: that is where Pathfinder put it.
    local pin = cur and ns.MapPin and ns.MapPin()
    if pin then
      for _, p in ipairs(Places(shown[cur])) do
        local at = Place(p)
        if at and at.m == pin.m and math.abs(at.x - pin.x) <= NEAR and math.abs(at.y - pin.y) <= NEAR then
          local words = Words(shown[cur])
          out.target = { map = pin.m, x = pin.x / 100, y = pin.y / 100, label = words and (Split(words)) }
          break
        end
      end
    end
    return out
  end,
  commands = {},
})
