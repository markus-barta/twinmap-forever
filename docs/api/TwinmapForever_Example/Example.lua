-- Example for Twinmap: every part of TwinmapAPI.v1 in one small addon. Two panels and a feed of a farming session, with
-- a button and a box, a guide of a profession, marks on the map, and a line in Attention when the bags are full.
--
-- Put this folder in Interface\AddOns, log in with the Twinmap app open, then in the app:
-- Edit layout > Add panel > "Farming session" and "Pickpocketed"; the feed is in the Feeds panel, under Choose; the guide
-- is in the Guide panel; the marks are on the map of Elwynn Forest, in Filters under "From your addons".
-- The data and the places are made up: /twexample loot, /twexample kill, /twexample pick, /twexample step and
-- /twexample clear move it.
-- docs/api.md says what each part does.
local folder = ...

local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end -- no Twinmap: this addon would go on as always

local me, why = api.Register(folder) -- the title is the one of the .toc
if not me then return print("Example for Twinmap: " .. why) end

---------------------------------------------------------------------------
-- The addon's own data
---------------------------------------------------------------------------

local ITEMS = {
  { id = 2589, name = "Linen Cloth", worth = 13 },
  { id = 2770, name = "Copper Ore", worth = 25 },
  { id = 774, name = "Malachite", worth = 100 },
  { id = 750, name = "Tough Wolf Meat", worth = 0, quest = 33, need = 8 },
  { id = 1307, name = "Gold Pickup Schedule", worth = 0 },
}
local MOBS = {
  { npc = 6, name = "Kobold Vermin", respawn = 300, place = { map = 1429, x = 0.48, y = 0.34 } },
  { npc = 38, name = "Defias Thug", respawn = 420, place = { map = 1429, x = 0.50, y = 0.38 } },
  { npc = 299, name = "Young Wolf", respawn = 180, place = { map = 1429, x = 0.45, y = 0.40 } },
}

local started, money = GetTime(), GetMoney()
local loot, order = {}, {}   -- what dropped, by item number; the numbers, newest first
local kills, killed = {}, 0  -- the last kills, newest first
local pockets = {}           -- what a rogue's Pick Pocket took
local bags = { used = 9, all = 16 }

local function Earned()
  local n = GetMoney() - money
  for _, l in pairs(loot) do n = n + l.worth * l.count end
  return n
end
local function PerHour() return Earned() / math.max(GetTime() - started, 60) * 3600 end
local questsOnly = false -- a box of the session panel

local function Clear()
  loot, order, kills, pockets, killed, bags.used = {}, {}, {}, {}, 0, 9
  started, money = GetTime(), GetMoney()
  me:Notice("bags") -- the bags are not full any more
end

---------------------------------------------------------------------------
-- A panel with the six blocks, and buttons
---------------------------------------------------------------------------

local session = me:Panel("session", {
  title = "Farming session",
  about = "What this session brought in, and what dropped.",
  empty = "Nothing yet. Try /twexample loot.",
  build = function()
    if #order == 0 and #kills == 0 then return {} end -- the app says empty

    local rows = {}
    for _, id in ipairs(order) do
      local l = loot[id]
      local i = #rows + 1
      if l.quest or not questsOnly then rows[i] = {
        key = id, -- what the row is, never where it is
        what = { item = id, text = l.name },
        count = l.count,
        value = l.worth > 0 and { money = l.worth * l.count },
        group = l.quest and "For quests" or "Loot",
        progress = l.quest and { math.min(l.count, l.need), l.need },
        done = l.quest and l.count >= l.need,
        note = l.quest and "Wolves near Goldshire",
        tone = l.worth == 0 and not l.quest and "dim",
      } end
      if rows[i] and l.quest then rows[i].what = { quest = l.quest, text = "Wolves Across the Border" } end
    end

    local cells = {}
    for i, k in ipairs(kills) do
      cells[i] = {
        key = k.key,
        cells = { { npc = k.mob.npc, text = k.mob.name }, { place = k.mob.place }, { ends = k.at + k.mob.respawn } },
        tone = GetTime() - k.at < 60 and "accent",
      }
    end

    local hour = PerHour()
    -- A new table at every build: Twinmap reads it over a few frames.
    return {
      { type = "heading", text = "Elwynn Forest" },
      { type = "text", text = hour < 5000 and "Slow going: try the mine to the south." or "Good pace.", tone = hour < 5000 and "warn" or "good" },
      { type = "stats", items = {
        { label = "Earned", value = { money = Earned() } },
        { label = "Per hour", value = { rate = { money = math.floor(hour) }, per = "hour" }, tone = hour >= 5000 and "good" },
        { label = "Farming for", value = { since = started } },
        { label = "Kills", value = killed, note = "this session" },
        { label = "Class", value = { class = select(2, UnitClass("player")) } },
      } },
      { type = "progress", what = "Bags", progress = { bags.used, bags.all }, note = bags.all - bags.used .. " free",
        tone = bags.all - bags.used < 3 and "bad" },
      { type = "actions", items = {
        { key = "new", label = "New session" },
        { key = "quests", label = "Only what quests want", check = true, on = questsOnly },
      } },
      { type = "list", key = "loot", title = "Loot", rows = rows, empty = "Nothing dropped yet." },
      { type = "table", key = "kills", title = "Respawns",
        columns = { { title = "Mob" }, { title = "Where" }, { title = "Back in" } }, rows = cells },
    }
  end,
  -- A click on a button or a box in the app: once, at a frame of its own, never in a fight. Nothing back: done; false and
  -- why: not done, and the player reads why under the button. The panel is built again after it.
  act = function(key, on)
    if key == "new" then
      if #order == 0 and #kills == 0 then return false, "Nothing to clear yet" end
      Clear()
    elseif key == "quests" then
      questsOnly = on
    end
  end,
})

---------------------------------------------------------------------------
-- A panel for some characters only
---------------------------------------------------------------------------

local picked = me:Panel("pockets", {
  title = "Pickpocketed",
  about = "What Pick Pocket took this session.",
  empty = "Nothing taken yet. Try /twexample pick.",
  build = function()
    local rows = {}
    for i, p in ipairs(pockets) do
      rows[i] = { key = p.key, what = p.what, value = { money = p.copper }, note = p.from, tone = p.copper >= 100 and "good" }
    end
    return {
      { type = "stats", items = {
        { label = "With", value = { spell = 921, text = "Pick Pocket" } },
        { label = "Pockets", value = #pockets },
        { label = "Hands free in", value = { seconds = 10 } },
      } },
      { type = "list", key = "taken", rows = rows },
    }
  end,
})

local function ForThisCharacter()
  local rogue = select(2, UnitClass("player")) == "ROGUE"
  -- A panel the player already has stays in the layout and says why.
  picked:SetAvailable(rogue, not rogue and "Only rogues pick pockets." or nil)
end

---------------------------------------------------------------------------
-- A feed: one line
---------------------------------------------------------------------------

local feed = api.Has("feed") and me:Feed("gold-hour", {
  title = "Gold an hour",
  about = "The farming session's gold an hour.",
  read = function()
    local hour = PerHour()
    local top = order[1] and loot[order[1]]
    return {
      value = { rate = { money = math.floor(hour) }, per = "hour" },
      note = top and "Last: " .. top.name,
      tone = hour < 5000 and "warn",
      lines = { { money = Earned() }, { percent = math.floor(bags.used / bags.all * 1000) / 10, text = "of the bags used" } },
    }
  end,
})

---------------------------------------------------------------------------
-- A guide: the steps of a profession, in the Guide panel
---------------------------------------------------------------------------

local TRAINER = { map = 1429, x = 0.43, y = 0.66 }
local AID = {
  { title = "Learn First Aid", note = "From the first aid trainer.", place = TRAINER,
    lines = { { kind = "train", text = "Apprentice First Aid" } } },
  { title = "Linen Bandage to 40", chapter = "Apprentice", cloth = 40,
    lines = { { kind = "collect", text = "Linen Cloth" }, { kind = "use", text = "Make Linen Bandages" } } },
  { title = "Heavy Linen Bandage to 75", cloth = 60,
    lines = { { kind = "collect", text = "Linen Cloth" }, { kind = "use", text = "Make Heavy Linen Bandages" } } },
  { title = "Train Journeyman First Aid", chapter = "Journeyman", level = 10, place = TRAINER,
    lines = { { kind = "train", text = "Journeyman First Aid" } } },
  { title = "Wool Bandage to 115", lines = { { kind = "collect", text = "Wool Cloth" }, { kind = "use", text = "Make Wool Bandages" } } },
}
local onStep = 1
local function Cloth() return loot[2589] and loot[2589].count or 0 end

local aid
local function Go(n)
  onStep = math.max(1, math.min(#AID, n))
  aid:Changed() -- the step moved
end

aid = api.Has("guide") and me:Guide("first-aid", {
  title = "First Aid",
  about = "First Aid from 1 to 115, step by step.",
  -- The whole guide: read when it opens and when you say it changed, Changed("guide"). nil: the player follows none.
  guide = function()
    local steps = {}
    for i, s in ipairs(AID) do
      steps[i] = { title = s.title, note = s.note, chapter = s.chapter, level = s.level, place = s.place, lines = s.lines }
    end
    return { id = "first-aid-1-115", title = "First Aid 1-115", group = "Professions", steps = steps }
  end,
  -- Where the player stands: read when you say so, Changed().
  live = function()
    local states, lines, s = {}, {}, AID[onStep]
    for i = 1, #AID do states[i] = i < onStep and "done" or i == onStep and "current" or "next" end
    if s.cloth then -- the cloth counted from what dropped, as the lines of the step on stand
      lines[onStep] = { { progress = { math.min(Cloth(), s.cloth), s.cloth }, done = Cloth() >= s.cloth }, {} }
    end
    return { current = onStep, states = states, lines = lines,
      target = s.place and { map = s.place.map, x = s.place.x, y = s.place.y, label = "First aid trainer", kind = "train" } }
  end,
  -- The Guide panel's buttons and a click on a step: always the player's, a few seconds later.
  commands = {
    prev = function() Go(onStep - 1) end,
    next = function() Go(onStep + 1) end,
    ["goto"] = function(n) Go(n) end,
  },
})

---------------------------------------------------------------------------
-- Marks on the map: built for each map Twinmap has in sight, while their layer is on
---------------------------------------------------------------------------

local spots = api.Has("marks") and me:Marks("spots", {
  title = "Farming spots",
  icon = "Interface\\Icons\\INV_Misc_Bone_HumanSkull_01", -- a picture of the game: its path, or the number of its file
  about = "Where the mobs of the session are.",
  build = function(map)
    local out = {}
    for _, mob in ipairs(MOBS) do
      if mob.place.map == map then
        local n = 0
        for _, k in ipairs(kills) do if k.mob == mob then n = n + 1 end end
        out[#out + 1] = { key = mob.npc, x = mob.place.x, y = mob.place.y, title = mob.name, note = n > 0 and n .. " of the last kills" or nil }
      end
    end
    return out -- {} on the maps with none
  end,
})

-- Whenever the data moves: Changed() costs nothing, Twinmap builds when the panel is open and there is room.
local function Moved()
  session:Changed()
  picked:Changed()
  if feed then feed:Changed() end
  if aid then aid:Changed() end
  if spots then spots:Changed() end
  -- A line in the app's Attention while the bags are full; me:Notice(key) takes it away. The same again costs nothing.
  if bags.used >= bags.all then me:Notice("bags", { text = "Bags full: sell or bank something", tone = "bad" }) else me:Notice("bags") end
end

---------------------------------------------------------------------------
-- What makes it move
---------------------------------------------------------------------------

local events = CreateFrame("Frame")
events:RegisterEvent("PLAYER_LOGIN")
events:RegisterEvent("PLAYER_MONEY")
events:SetScript("OnEvent", function(_, event)
  if event == "PLAYER_LOGIN" then ForThisCharacter() end
  Moved()
end)

api.On("link", function(connected)
  print("Example for Twinmap: the app is " .. (connected and "listening." or "gone."))
end)

local function Loot()
  local it = ITEMS[math.random(#ITEMS)]
  local l = loot[it.id]
  if not l then
    l = { name = it.name, worth = it.worth, quest = it.quest, need = it.need, count = 0 }
    loot[it.id] = l
  end
  l.count = l.count + 1
  for i, id in ipairs(order) do if id == it.id then table.remove(order, i) break end end
  table.insert(order, 1, it.id)
  bags.used = math.min(bags.all, bags.used + 1)
end

local function Kill()
  killed = killed + 1
  table.insert(kills, 1, { key = killed, mob = MOBS[math.random(#MOBS)], at = GetTime() })
  kills[6] = nil
end

local function Pick()
  local it = ITEMS[math.random(#ITEMS)]
  table.insert(pockets, 1, { key = #pockets + 1, what = { item = it.id, text = it.name }, copper = math.random(20, 140), from = MOBS[math.random(#MOBS)].name })
end

SLASH_TWEXAMPLE1 = "/twexample"
SlashCmdList.TWEXAMPLE = function(what)
  if what == "loot" then Loot()
  elseif what == "kill" then Kill()
  elseif what == "pick" then Pick()
  elseif what == "step" then onStep = onStep % #AID + 1
  elseif what == "clear" then
    Clear()
    onStep = 1
  else
    return print("/twexample loot, kill, pick, step or clear")
  end
  Moved()
end
