-- The quests of the game's own log, for a player without Questie: each quest, whether it is ready
-- to hand in, and for each of its objectives what kind it is and whether it is done. Only numbers
-- go out: the app has the names and the places, from the player's QuestieDB. With Questie running
-- nothing is sent from here: what it shows is sent as it is (Questie.lua).
local _, ns = ...

local Try, Num = ns.Try, ns.Num

-- What an objective asks for, as QuestieDB groups them: a creature, an object, an item. 0: anything else.
local KINDS = { monster = 1, object = 2, item = 3 }

local function Str(v) if type(v) == "string" and v ~= "" and not (issecretvalue and issecretvalue(v)) then return v end end

-- A row of the log, by either of the game's two ways of telling it: the quest's number, or for a header nil, true and its title.
local function RowAt(i)
  local info = Try(C_QuestLog and C_QuestLog.GetInfo, i)
  if type(info) == "table" then
    if info.isHeader then return nil, true, Str(info.title) end
    return Num(info.questID)
  end
  if not GetQuestLogTitle then return nil end
  local ok, title, _, _, header, _, _, _, id = pcall(GetQuestLogTitle, i)
  if not ok then return nil end
  if header then return nil, true, Str(title) end
  return Num(id)
end

-- The headers of the game's log as it shows them (a zone, a class, a profession, in the game's language), each followed by
-- the numbers of its quests: { "Elwynn Forest", 7, 12, "Warrior", 102 }. nil with no header. A quest the game tells under
-- no header, or under one with no title, is in none: the app groups it by QuestieDB.
function ns.LogHeads()
  local count = C_QuestLog and C_QuestLog.GetNumQuestLogEntries or GetNumQuestLogEntries
  if not count then return nil end
  local out, head, open = {}, nil, false
  for i = 1, Num(Try(count)) or 0 do
    local id, header, title = RowAt(i)
    if header then
      head, open = title, false
    elseif id and head then
      if not open then out[#out + 1], open = head, true end
      out[#out + 1] = id
    end
  end
  return #out > 0 and out or nil
end

-- A quest of the log as the app reads it. Two numbers an objective: its kind, and 1 when it is done (or, where hidden
-- is given, when hidden(i) says the player wants no pin of it).
function ns.QuestRow(id, hidden)
  local objectives = {}
  for i, objective in ipairs(Try(C_QuestLog and C_QuestLog.GetQuestObjectives, id) or {}) do
    if type(objective) == "table" then
      objectives[#objectives + 1] = KINDS[objective.type] or 0
      objectives[#objectives + 1] = (objective.finished or hidden and hidden(i)) and 1 or 0
    end
  end
  return { id = id, done = Try(C_QuestLog and C_QuestLog.IsComplete, id) and true or false, o = objectives }
end

-- The game's tags of a quest of a dungeon, and of a raid (any, of 10, of 25).
local DUNGEON = { [81] = true, [62] = true, [88] = true, [89] = true }

local function BuildQuests()
  local modules = QuestieLoader and QuestieLoader._modules
  if modules and modules.QuestieMap and modules.ActiveQuests then return end
  -- A game that has neither way of telling its log tells nothing: no log is not an empty log.
  local count = C_QuestLog and C_QuestLog.GetNumQuestLogEntries or GetNumQuestLogEntries
  if not count then return end
  local rows = Num(Try(count)) or 0
  local log, dungeons = {}, {}
  for i = 1, rows do
    local id = RowAt(i)
    if id then
      log[#log + 1] = ns.QuestRow(id)
      local tag = Try(C_QuestLog and C_QuestLog.GetQuestTagInfo, id)
      if type(tag) == "table" and DUNGEON[Num(tag.tagID) or 0] then dungeons[#dungeons + 1] = id end
    end
  end
  table.sort(dungeons)
  table.sort(log, function(a, b) return a.id < b.id end)
  return { log = log, heads = ns.LogHeads(), d = #dungeons > 0 and dungeons or nil }
end

-- Every five seconds, as what Questie shows.
ns.sections[#ns.sections + 1] = { name = "quests", period = 5, build = BuildQuests }

-- How far each quest of the log is, with Questie or without: its objectives as the game words them, in the game's
-- language and with its count ("Gnoll Paw: 3/8"), each followed by 1 when it is done: { 102, "Gnoll Paw: 3/8", 0 }.
-- A section of its own, so that a creature slain sends these few words and not Questie's icons again.
local function BuildObjectives()
  local count = C_QuestLog and C_QuestLog.GetQuestObjectives and (C_QuestLog.GetNumQuestLogEntries or GetNumQuestLogEntries)
  if not count then return end
  local quests = {}
  for i = 1, Num(Try(count)) or 0 do
    local id = RowAt(i)
    local row = { id }
    for _, objective in ipairs(id and Try(C_QuestLog.GetQuestObjectives, id) or {}) do
      local text = type(objective) == "table" and ns.Str(objective.text)
      if text and text ~= "" then
        row[#row + 1] = text
        row[#row + 1] = objective.finished and 1 or 0
      end
    end
    if #row > 1 then quests[#quests + 1] = row end
  end
  table.sort(quests, function(a, b) return a[1] < b[1] end)
  return { q = quests }
end

ns.sections[#ns.sections + 1] = { name = "objectives", period = 5, build = BuildObjectives }
