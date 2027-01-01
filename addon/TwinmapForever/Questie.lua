-- What Questie is showing right now, read from its own tables: the icons it holds for the world
-- map, each with its quest and its place, an objective with what it asks for. Its filters (level range, hidden quests, what the
-- character can take), its limits and its switches stay its own: an icon it does not show is not
-- sent. But for the objectives: a player who chose the game's own in Questie ("Blizzard Objectives") has none of its
-- icons, and the log goes out beside, for the app to place them. Only numbers go out: the app has the names, from the
-- QuestieDB of the same player.
-- Without Questie nothing is sent from here: the game's own log is (Quests.lua).
local _, ns = ...

local Try, Num = ns.Try, ns.Num

-- How Questie calls an icon, and the list it goes in here: a quest to take, one to hand in,
-- anything else is something still to find or to do.
local LISTS = { available = "a", complete = "t" }
-- What an objective asks for, as one letter: to slay, to loot, an event, an object, to talk, to
-- interact. By the number of the icon Questie draws (Questie.ICON_TYPE_...), which its corrections
-- may have changed, or else by the kind of the objective.
local KINDS = { [1] = "s", [2] = "l", [3] = "e", [4] = "o", [5] = "t", [17] = "i" }
local BY_TYPE = { monster = "s", item = "l", event = "e", object = "o" }

-- The icons on the world map (each has a twin on the minimap, left out), as four numbers each:
-- quest, area, x and y in hundredths of a percent of the zone's map. Sorted, so that the same
-- icons always make the same text.
local function Icons(map)
  local all = {}
  for quest, names in pairs(map.questIdFrames or {}) do
    if Num(quest) and type(names) == "table" then
      for _, name in pairs(names) do
        local f = _G[name]
        local data = type(f) == "table" and f.data
        if type(data) == "table" and not f.miniMapIcon and not f.hidden then
          local area, x, y = Num(f.AreaID), Num(f.x), Num(f.y)
          if area and x and y then
            all[#all + 1] = { LISTS[data.Type] or "o", quest, area, math.floor(x * 100 + 0.5), math.floor(y * 100 + 0.5), KINDS[Num(data.Icon) or 0] or BY_TYPE[data.Type] or "?" }
          end
        end
      end
    end
  end
  table.sort(all, function(a, b)
    for i = 1, 5 do
      if a[i] ~= b[i] then return a[i] < b[i] end
    end
    return false
  end)
  local out, before, kinds = { a = {}, t = {}, o = {} }, nil, {}
  for _, icon in ipairs(all) do
    -- Two icons of one quest on one spot (two creatures standing together) are one here.
    if not (before and before[1] == icon[1] and before[2] == icon[2] and before[3] == icon[3] and before[4] == icon[4] and before[5] == icon[5]) then
      local list = out[icon[1]]
      for i = 2, 5 do list[#list + 1] = icon[i] end
      if icon[1] == "o" then kinds[#kinds + 1] = icon[6] end
    end
    before = icon
  end
  -- A letter for each icon of the objectives, in their order. Beside the list, not in it: an app
  -- that does not know the letters still reads the icons.
  if #kinds > 0 then out.k = table.concat(kinds) end
  return out
end

-- The quests still to do, for a Questie whose objectives are off, as the game's log has them (Quests.lua). What the player
-- hid one by one in Questie stays hidden: a quest, an objective, the quests not tracked. nil with the objectives on.
local function Log(modules)
  local db = Questie and Questie.db
  if not (db and db.profile and db.profile.enableObjectives == false and ns.QuestRow) then return nil end
  local char, notes, log = db.char or {}, modules.QuestieQuest, {}
  for id, acceptance in pairs(Try(modules.ActiveQuests.GetAll) or {}) do
    local quest = type(acceptance) == "table" and acceptance.quest
    if Num(id) and quest and not quest.HideIcons and not (char.hidden and char.hidden[id])
      and not (notes and Try(notes.ShouldShowQuestNotes, notes, id) == false) then
      local row = ns.QuestRow(id, function(i)
        local objective = quest.Objectives and quest.Objectives[i]
        return objective and objective.HideIcons
      end)
      if not row.done then log[#log + 1] = row end
    end
  end
  table.sort(log, function(a, b) return a.id < b.id end)
  return log
end

-- The quests of a dungeon or a raid among those with an icon to take or to hand in, by Questie's own word, which corrects
-- what the game has wrong and knows a quest not taken yet too. nil with none.
local function Dungeons(icons, db)
  if not db then return nil end
  local out, seen = {}, {}
  for _, list in ipairs({ icons.a, icons.t }) do
    for i = 1, #list, 4 do
      local id = list[i]
      if not seen[id] then
        seen[id] = true
        if Try(db.IsDungeonQuest, id) or Try(db.IsRaidQuest, id) then out[#out + 1] = id end
      end
    end
  end
  table.sort(out)
  return #out > 0 and out or nil
end

local function BuildQuestie()
  local modules = QuestieLoader and QuestieLoader._modules
  if not (modules and modules.QuestieMap and modules.ActiveQuests) then return end
  local out = { icons = Icons(modules.QuestieMap), active = {} }
  coroutine.yield() -- the icons took their frame: the log has the next one (spread, see Strip.lua)
  -- The quests in the log. done: ready to hand in. targets: who or what still has to be found,
  -- as Questie names them ("m_117" a creature, "o_42" an object): the app names the icons by them.
  for id, acceptance in pairs(Try(modules.ActiveQuests.GetAll) or {}) do
    local quest = type(acceptance) == "table" and acceptance.quest
    if Num(id) and quest then
      local targets = {}
      for _, objectives in ipairs({ quest.Objectives or {}, quest.SpecialObjectives or {} }) do
        for _, objective in pairs(objectives) do
          if not objective.Completed then
            for _, spawn in pairs(objective.spawnList or {}) do
              if spawn.TooltipKey then targets[spawn.TooltipKey] = true end
            end
          end
        end
      end
      local keys = {}
      for key in pairs(targets) do keys[#keys + 1] = key end
      table.sort(keys)
      local done = Try(C_QuestLog and C_QuestLog.IsComplete, id) and true or false
      out.active[#out.active + 1] = { id = id, done = done, targets = keys }
    end
  end
  table.sort(out.active, function(a, b) return a.id < b.id end)
  -- The headers of the game's own log: the app groups the quests as the game does (Quests.lua).
  out.heads = ns.LogHeads and ns.LogHeads()
  out.log = Log(modules)
  out.d = Dungeons(out.icons, modules.QuestieDB)
  return out
end

-- Every five seconds: a quest finished changes its pin in the app well within fifteen.
ns.sections[#ns.sections + 1] = { name = "questie", period = 5, build = BuildQuestie, spread = true, idle = function() return not QuestieLoader end }
