// A stand-in game client: runs the addon in a Lua VM with just enough of the game's API to load it.
// The game runs Lua 5.1 and this VM is 5.3: close enough for what the addon uses, and a reason to keep
// a real-game checklist as well.
const { lua, lauxlib, lualib, to_luastring, to_jsstring } = require('fengari');
const fs = require('node:fs');
const path = require('node:path');
const { decodeStrip } = require('./decode');

const STUB = `
  local printed, frames, strips, now = {}, {}, {}, 100
  function print(...)
    local parts = {}
    for i = 1, select("#", ...) do parts[i] = tostring((select(i, ...))) end
    printed[#printed + 1] = table.concat(parts, " ")
  end
  SlashCmdList = {}
  unpack = unpack or table.unpack -- the game's Lua has it as a global
  TwinmapForeverDB = {} -- a new install; a test may fill it before the login

  -- The world the addon reads. A test changes it with lua().
  GAME = { width = 1920, height = 1080, zone = "Elwynn Forest", sub = "Goldshire", map = 1429, x = 0.4234, y = 0.6571, facing = 1.5708 }
  function GetTime() return now end
  function GetGameTime() if GAME.hour then return GAME.hour, GAME.minute or 0 end end -- GAME.hour, GAME.minute: the hour of the game's day
  function GetLocale() return GAME.locale or "enUS" end -- the language of the game, as the game is installed
  function GetPhysicalScreenSize() return GAME.width, GAME.height end
  function GetZoneText() return GAME.zone end
  function GetSubZoneText() return GAME.sub end
  function GetPlayerFacing() return GAME.facing end
  function IsIndoors() return GAME.indoors == true end
  -- GAME.run: how fast the character runs, as the game tells it; GAME.mount on a mount.
  function GetUnitSpeed() return GAME.speed or 0, GAME.run, 0, 0 end -- GAME.speed: how fast it goes now
  function IsMounted() return GAME.mount == true end
  -- GAME.swim, GAME.taxi; GAME.form: the number of the form. GAME.riding: the mount of the journal in use, of GAME.mounts = { [id] = look }.
  -- GAME.body = { look, file }: what a model of the character tells; GAME.seen = { [slot] = look }: what the wardrobe shows it in.
  function IsSwimming() return GAME.swim == true end
  function UnitOnTaxi() return GAME.taxi == true end
  function GetShapeshiftFormID() return GAME.form end
  JOURNAL = 0 -- how many mounts were asked about
  C_MountJournal = {
    GetMountIDs = function() local ids = {} for id in pairs(GAME.mounts or {}) do ids[#ids + 1] = id end table.sort(ids) return ids end,
    GetMountInfoByID = function(id) JOURNAL = JOURNAL + 1 return "A mount", 458, 1, id == GAME.riding end,
    GetMountInfoExtraByID = function(id) return GAME.mounts[id], "", "" end,
  }
  -- GAME.instance = { name, kind, id } inside a dungeon; GAME.north, GAME.west where the game tells the place in yards.
  function GetInstanceInfo()
    local i = GAME.instance
    if i then return i.name, i.kind, 1, "Normal", 5, 0, false, i.id end
    return "Eastern Kingdoms", "none", 0, "", 0, 0, false, 0
  end
  function UnitPosition()
    if GAME.north then return GAME.north, GAME.west, 0, GAME.instance and GAME.instance.id or 0 end
  end
  function InCombatLockdown() return GAME.combat == true end
  -- The group: GAME.party = { party1 = { name, second, class, role, map, x, y } }, GAME.raid when it is a raid.
  -- SENT: the messages the addon gave the game for the other addons, "prefix|text|channel".
  SENT = {}
  function IsInGroup() return GAME.party ~= nil end
  function IsInRaid() return GAME.raid == true end
  function UnitExists(unit) return unit == "player" or (GAME.party ~= nil and GAME.party[unit] ~= nil) end
  function UnitIsUnit(a, b) return a == b end
  -- GAME.creatures[guid] = { name, level, classification, reaction, type, faction, controlled }: what the game tells of a
  -- creature targeted, under the mouse or whose window is open ("npc"). GAME.merchant = { { item, price, quantity, available }, ... }:
  -- the vendor's window. GAME.gossip = { available = { quest, ... }, active = { quest, ... } }. GAME.quest: the quest of the quest window.
  local function creature(unit)
    if unit ~= "npc" and unit ~= "target" and unit ~= "mouseover" then return nil end
    return GAME.creatures and GAME.creatures[UnitGUID(unit) or ""]
  end
  CREATURE_OF = creature
  function UnitName(unit)
    local c = creature(unit)
    if c then return c.name end
    local other = GAME.party and GAME.party[unit]
    if other then return other.name, other.second end
    return "Catubbio", "Sucameli"
  end
  function UnitClass(unit)
    local ids = { WARRIOR = 1, PALADIN = 2, HUNTER = 3, ROGUE = 4, PRIEST = 5, SHAMAN = 7, MAGE = 8, WARLOCK = 9, DRUID = 11 }
    if unit == "player" then return GAME.class, GAME.class, ids[GAME.class] end
    local other = GAME.party and GAME.party[unit]
    return other and other.class, other and other.class
  end
  -- The sheet, once GAME.surname is set (the full name is the key of a sheet). GAME.race and GAME.class as the game's tokens, GAME.money in copper,
  -- GAME.bags[container] = { size = n, items = { [slot] = { item, count } } } (6 to 12: the bank),
  -- GAME.worn[slot] = { item, durability, most }.
  -- The numbers of the containers as Forever has them: four bags and the reagent bag, the keyring -1,
  -- no BANK_CONTAINER nor NUM_BANKBAGSLOTS (the bank is 6, its bags after).
  BACKPACK_CONTAINER, KEYRING_CONTAINER, NUM_BAG_SLOTS, NUM_TOTAL_EQUIPPED_BAG_SLOTS = 0, -1, 4, 5
  function UnitFullName(unit) if unit == "player" and GAME.surname then return "Catubbio", GAME.surname end end
  function UnitRace(unit) if unit == "player" then return GAME.race, GAME.race end end
  function UnitSex(unit) if unit == "player" then return GAME.sex or 2 end end
  function GetMoney() return GAME.money end
  C_Container = {
    GetContainerNumSlots = function(bag) local c = GAME.bags and GAME.bags[bag] return c and c.size or 0 end,
    GetContainerItemInfo = function(bag, slot)
      local c = GAME.bags and GAME.bags[bag]
      local it = c and c.items[slot]
      if it then return { itemID = it[1], stackCount = it[2], hyperlink = it[3] or ("|cffffffff|Hitem:" .. it[1] .. "::::::::" .. (GAME.level or 1) .. ":::::|h[x]|h|r") } end
    end,
    -- GAME.cooldowns[item] = { start, duration }, start on the clock of GetTime.
    GetItemCooldown = function(item) local c = GAME.cooldowns and GAME.cooldowns[item] if c then return c[1], c[2], 1 end return 0, 0, 1 end,
  }
  C_Item = {
    GetItemCount = function(item)
      local n = 0
      for _, c in pairs(GAME.bags or {}) do for _, it in pairs(c.items) do if it[1] == item then n = n + (it[2] or 1) end end end
      return n
    end,
    -- GAME.unloadedItems[item]: the game has not loaded it, until it is asked for.
    IsItemDataCachedByID = function(item) return not (GAME.unloadedItems and GAME.unloadedItems[item]) end,
    RequestLoadItemDataByID = function(item) if GAME.unloadedItems then GAME.unloadedItems[item] = nil end end,
  }
  -- The server's clock, in seconds since 1970, a whole second: GAME.serverOffset seconds ahead of GetTime.
  function GetServerTime() return math.floor(now + (GAME.serverOffset or 1700000000)) end
  function time() return math.floor(now + (GAME.clockOffset or 1700000000)) end -- the PC's clock
  -- GAME.bind: where the hearthstone is bound. GAME.known: the spells the character has, by number, as IsPlayerSpell tells.
  function GetBindLocation() return GAME.bind end
  function IsPlayerSpell(spell) return GAME.known ~= nil and GAME.known[spell] == true end
  -- An open flight master's map: GAME.taxi = { map = continent map, nodes = { { nodeID, slot, type }, ... } }, type as
  -- TaxiNodeGetType tells it ("CURRENT", "REACHABLE", "DISTANT", "NONE"). The new query lists every node of the continent.
  function GetTaxiMapID() return GAME.taxi and GAME.taxi.map end
  C_TaxiMap = {
    GetAllTaxiNodes = function(map)
      local out = {}
      if GAME.taxi and GAME.taxi.map == map then for _, n in ipairs(GAME.taxi.nodes) do out[#out + 1] = { nodeID = n[1], slotIndex = n[2], name = "Node " .. n[1] } end end
      return out
    end,
  }
  function TaxiNodeGetType(slot)
    for _, n in ipairs(GAME.taxi and GAME.taxi.nodes or {}) do if n[2] == slot then return n[3] end end
    return "NONE"
  end
  -- The game's tooltip of an item: GAME.tips[item] = { { left, "rrggbb", right, "rrggbb" }, ... }; GAME.tipReads counts the reads.
  local function tipOf(item)
    local lines = {}
    for _, l in ipairs(GAME.tips and GAME.tips[item] or {}) do
      local function colour(hex) if hex and #hex == 6 then return { r = tonumber(hex:sub(1, 2), 16) / 255, g = tonumber(hex:sub(3, 4), 16) / 255, b = tonumber(hex:sub(5, 6), 16) / 255 } end end
      lines[#lines + 1] = { leftText = l[1], leftColor = colour(l[2]) or { r = 1, g = 1, b = 1 }, rightText = l[3], rightColor = colour(l[4]) }
    end
    lines[#lines + 1] = { type = 11 } -- a line with no text, as the sell price is
    GAME.tipReads = (GAME.tipReads or 0) + 1
    return { lines = lines }
  end
  -- The tooltips of spells and talents: GAME.spellTips[spell] and GAME.talentTips[node][rank], lines as GAME.tips. A spell in
  -- GAME.unloaded is one the game has not loaded yet: its tooltip comes without its last line (the description), until it
  -- is asked for (C_Spell.RequestLoadSpellData), which loads it.
  local function linesOf(list, spell)
    local lines = {}
    for i, l in ipairs(list or {}) do
      if not (spell and GAME.unloaded and GAME.unloaded[spell] and i == #list) then
        local function colour(hex) if hex and #hex == 6 then return { r = tonumber(hex:sub(1, 2), 16) / 255, g = tonumber(hex:sub(3, 4), 16) / 255, b = tonumber(hex:sub(5, 6), 16) / 255 } end end
        lines[#lines + 1] = { leftText = l[1], leftColor = colour(l[2]) or { r = 1, g = 1, b = 1 }, rightText = l[3], rightColor = colour(l[4]) }
      end
    end
    GAME.spellReads = (GAME.spellReads or 0) + 1
    return { lines = lines }
  end
  C_TooltipInfo = {
    GetBagItem = function(bag, slot) local c = GAME.bags and GAME.bags[bag] local it = c and c.items[slot] return it and tipOf(it[1]) end,
    GetInventoryItem = function(_, slot) local w = GAME.worn and GAME.worn[slot] return w and tipOf(w[1]) end,
    -- An item never met, by number and by link (GAME.tips by the whole link): GAME.asked lists the reads.
    GetItemByID = function(item) GAME.asked = GAME.asked or {} table.insert(GAME.asked, item) return tipOf(item) end,
    GetHyperlink = function(link) GAME.asked = GAME.asked or {} table.insert(GAME.asked, link) return tipOf(link) end,
    GetSpellByID = function(spell) return linesOf(GAME.spellTips and GAME.spellTips[spell], spell) end,
    GetTraitEntry = function(entry, rank)
      local node = entry // 10
      return linesOf(GAME.talentTips and GAME.talentTips[node] and GAME.talentTips[node][rank], GAME.talents[node] and GAME.talents[node][2])
    end,
  }
  C_Spell = {
    IsSpellDataCached = function(spell) return not (GAME.unloaded and GAME.unloaded[spell]) end,
    RequestLoadSpellData = function(spell) if GAME.unloaded then GAME.unloaded[spell] = nil end end,
  }
  function GetInventoryItemLink(_, slot) local w = GAME.worn and GAME.worn[slot] return w and (w[4] or ("|cffffffff|Hitem:" .. w[1] .. "::::::::" .. (GAME.level or 1) .. ":::::|h[x]|h|r")) end
  -- Skills, spells, talents and recipes, as Forever has them. GAME.skills = { { skill, rank, most, header } },
  -- GAME.spells = { { spell, notYet, passive } } in one tab, General, GAME.pet = { { name, words, picture, passive } } the pet's,
  -- GAME.talents = { [node] = { rank, spell, most } } with GAME.free points,
  -- GAME.trade = { profession = n, recipes = { [spell] = learned }, linked = true }: the window of a profession.
  Enum = { SpellBookSpellBank = { Player = 0, Pet = 1 }, SpellBookItemType = { Spell = 1, FutureSpell = 2 } }
  C_SkillInfo = {
    GetNumSkillLines = function() return GAME.skills and #GAME.skills or 0 end,
    GetSkillLineInfo = function(i) local l = GAME.skills[i] return l and { skillID = l[1], rank = l[2], maxRank = l[3], isHeader = l[4] == true } end,
  }
  C_SpellBook = {
    GetNumSpellBookSkillLines = function() return GAME.spells and 1 or 0 end,
    GetSpellBookSkillLineInfo = function() return { name = "General", iconID = 136830, itemIndexOffset = 0, numSpellBookItems = #GAME.spells } end,
    GetSpellBookItemInfo = function(i, bank)
      if bank == 1 then local p = GAME.pet and GAME.pet[i] return p and { name = p[1], subName = p[2], iconID = p[3], isPassive = p[4] == true, itemType = 3 } end
      local sp = GAME.spells[i] return sp and { spellID = sp[1], itemType = sp[2] and 2 or 1, isPassive = sp[3] == true }
    end,
    HasPetSpells = function() return GAME.pet and #GAME.pet or nil end,
  }
  C_ClassTalents = { GetActiveConfigID = function() return GAME.talents and 7 end }
  C_Traits = {
    GetConfigInfo = function() return { treeIDs = { 1 } } end,
    GetTreeNodes = function() local out = {} for node in pairs(GAME.talents) do out[#out + 1] = node end table.sort(out) return out end,
    GetNodeInfo = function(_, node) return { currentRank = GAME.talents[node][1], maxRanks = GAME.talents[node][3], entryIDs = { node * 10 } } end,
    GetEntryInfo = function(_, entry) return { definitionID = entry } end,
    GetDefinitionInfo = function(definition) local t = GAME.talents[definition // 10] return { spellID = t and t[2] } end,
    GetTreeCurrencyInfo = function() return { { quantity = GAME.free or 0 } } end,
  }
  function UnitCharacterPoints() return 0 end
  -- An open trainer: GAME.trainer = { npc = 5174, trade = true, lines = { { name, kind, spell, cost, level, skill, filter }, ... } },
  -- filter "available", "unavailable" or "used"; the window shows a line only while its filter is on (GAME.filters, the
  -- game's own choice: available only). The spell is told only by a tooltip set on the line.
  -- GAME.target, GAME.mouseover: the GUID of what is targeted or under the mouse. GAME.loot: the GUIDs the loot window says it comes from.
  -- GAME.npc: the GUID of the NPC whose window is open (gossip, vendor, quest...); an open trainer is one too.
  -- GAME.region: what GetCurrentRegionName says ("EU"). GAME.presence: what Battle.net tells friends of the
  -- character ("Forever - Normal - Stormwind City"), found by GAME.guid. GAME.areas: the game's names of its areas, by number.
  function GetCurrentRegionName() return GAME.region end
  C_BattleNet = { GetGameAccountInfoByGUID = function(guid) if guid and guid == GAME.guid and GAME.presence then return { richPresence = GAME.presence } end end }
  function UnitGUID(unit)
    if unit == "player" then return GAME.guid end
    if unit == "npc" and GAME.npc then return GAME.npc end
    if unit == "npc" and GAME.trainer then return "Creature-0-5250-0-11-" .. GAME.trainer.npc .. "-0000ABCDEF" end
    if unit == "target" or unit == "mouseover" then return GAME[unit] end
  end
  function UnitIsDead(unit) local p = GAME.party and GAME.party[unit] if p then return p.dead == true end return unit == "target" and GAME.target ~= nil and GAME.dead == true end
  function UnitClassification(unit) local c = CREATURE_OF(unit) if c then return c.classification end if unit == "target" and GAME.target then return GAME.classification or "normal" end end
  function GetNumLootItems() return GAME.loot and #GAME.loot or 0 end
  function GetLootSourceInfo(slot) if GAME.loot and GAME.loot[slot] then return GAME.loot[slot], 1 end end
  function GetLootSlotLink(slot) return GAME.lootItems and GAME.lootItems[slot] end
  function IsFishingLoot() return GAME.fishing == true end
  local function shown()
    local out = {}
    for _, l in ipairs(GAME.trainer and GAME.trainer.lines or {}) do if (GAME.filters or { available = true })[l[7]] then out[#out + 1] = l end end
    return out
  end
  function GetNumTrainerServices() return #shown() end
  function GetTrainerServiceInfo(i) local l = shown()[i] if l then return l[1], nil, l[2] end end
  function GetTrainerServiceCost(i) local l = shown()[i] return l and l[4] or 0 end
  function GetTrainerServiceLevelReq(i) local l = shown()[i] return l and l[5] or 0 end
  function GetTrainerServiceSkillReq(i) local l = shown()[i] if l and l[6] then return "Engineering", l[6], true end end
  function GetTrainerServiceTypeFilter(f) return (GAME.filters or { available = true })[f] == true end
  function SetTrainerServiceTypeFilter(f, on)
    if on ~= true and on ~= false then error("Missing on/off parameter") end
    GAME.filters = GAME.filters or { available = true }
    GAME.filters[f] = on or nil
  end
  function IsTradeskillTrainer() return GAME.trainer and GAME.trainer.trade == true end
  function UnitReaction(unit)
    local c = creature(unit)
    if c then return c.reaction end
    if unit == "npc" and GAME.trainer then return GAME.trainer.standing or 4 end
  end
  function UnitCreatureType(unit) local c = creature(unit) return c and c.type end
  function UnitPlayerControlled(unit) local c = creature(unit) return c ~= nil and c.controlled == true end
  function GetMerchantNumItems() return GAME.merchant and #GAME.merchant or 0 end
  function GetMerchantItemID(i) local m = GAME.merchant and GAME.merchant[i] return m and m[1] end
  function GetMerchantItemInfo(i) local m = GAME.merchant and GAME.merchant[i] if m then return "Item " .. m[1], 0, m[2], m[3], m[4], true, true, 0 end end
  C_GossipInfo = {
    GetAvailableQuests = function() local out = {} for _, q in ipairs(GAME.gossip and GAME.gossip.available or {}) do out[#out + 1] = { questID = q } end return out end,
    GetActiveQuests = function() local out = {} for _, q in ipairs(GAME.gossip and GAME.gossip.active or {}) do out[#out + 1] = { questID = q } end return out end,
  }
  function GetQuestID() return GAME.quest or 0 end
  C_TradeSkillUI = {
    GetAllRecipeIDs = function() local out = {} for id in pairs(GAME.trade and GAME.trade.recipes or {}) do out[#out + 1] = id end table.sort(out) return out end,
    GetRecipeInfo = function(id) return { learned = GAME.trade.recipes[id], categoryID = GAME.trade.cats and GAME.trade.cats[id] } end,
    GetCategoryInfo = function(id) local c = GAME.trade and GAME.trade.names and GAME.trade.names[id] if c then return { categoryID = id, name = c[1], uiOrder = c[2] } end end,
    IsTradeSkillLinked = function() return GAME.trade and GAME.trade.linked == true end,
    GetBaseProfessionInfo = function() return { professionID = GAME.trade and GAME.trade.profession } end,
  }
  function GetInventoryItemID(_, slot) local w = GAME.worn and GAME.worn[slot] return w and w[1] end
  function GetInventoryItemDurability(slot) local w = GAME.worn and GAME.worn[slot] if w then return w[2], w[3] end end
  function UnitGroupRolesAssigned(unit)
    local other = GAME.party and GAME.party[unit]
    return other and other.role or "NONE"
  end
  C_ChatInfo = {
    RegisterAddonMessagePrefix = function(prefix) PREFIX_KNOWN = prefix return 0 end,
    SendAddonMessage = function(prefix, text, channel) SENT[#SENT + 1] = prefix .. "|" .. text .. "|" .. channel return 0 end,
  }
  -- GAME.level, GAME.xp, GAME.xpMax, GAME.rested: unset, the game tells nothing of the character.
  -- GAME.dead, GAME.ghost: the character is dead, and released. GAME.corpse = { map, x, y }: where the game shows the corpse,
  -- on that map only. GAME.parents[map]: the map around a map, and GAME.continents[map] when that one is a continent.
  function UnitIsDeadOrGhost() return GAME.dead == true or GAME.ghost == true end
  function UnitIsGhost(unit) local p = GAME.party and GAME.party[unit] if p then return p.ghost == true end return GAME.ghost == true end
  function UnitIsConnected(unit) local p = GAME.party and GAME.party[unit] return not (p and p.offline) end
  function UnitIsFeignDeath(unit) local p = GAME.party and GAME.party[unit] return p ~= nil and p.feign == true end
  function GetRaidRosterInfo(i) local p = GAME.raid and GAME.party["raid" .. i] if p then return p.name, 0, p.sub end end
  -- A battleground: GAME.pois = { { id, name, x, y, texture } } the points of the map the character is on,
  -- GAME.flags = { { x, y, picture } } its flags, x nil for one the game does not show.
  C_AreaPoiInfo = {
    GetAreaPOIForMap = function(map)
      local ids = {}
      for i, p in ipairs(map == GAME.map and GAME.pois or {}) do ids[i] = p[1] end
      return ids
    end,
    GetAreaPOIInfo = function(_, id)
      for _, p in ipairs(GAME.pois or {}) do
        if p[1] == id then return { areaPoiID = id, name = p[2], position = CreateVector2D(p[3], p[4]), textureIndex = p[5] } end
      end
    end,
  }
  function GetNumBattlefieldFlagPositions() return GAME.flags and #GAME.flags or 0 end
  C_PvP = { GetBattlefieldFlagPosition = function(i, map) local f = GAME.flags and GAME.flags[i] if f and map == GAME.map then return f[1], f[2], f[3] end end }
  C_DeathInfo = { GetCorpseMapPosition = function(map) local c = GAME.corpse return c and c.map == map and CreateVector2D(c.x, c.y) or nil end }
  function UnitLevel(unit) local p = GAME.party and GAME.party[unit] if p then return p.level or 0 end local c = CREATURE_OF(unit) if c then return c.level end return GAME.level end
  function UnitXP() return GAME.xp end
  function UnitXPMax() return GAME.xpMax end
  function GetXPExhaustion() return GAME.rested end
  function IsResting() return GAME.resting == true end
  function UnitFactionGroup(unit) local c = CREATURE_OF(unit) if c then return c.faction end return GAME.faction end -- "Alliance", "Horde"; unset, the game does not tell
  Settings = {
    RegisterCanvasLayoutCategory = function(panel, name) return { panel = panel, name = name } end,
    RegisterAddOnCategory = function(category) SETTINGS_CATEGORY = category end,
    RegisterCanvasLayoutSubcategory = function(parent, panel, name) SETTINGS_SUBCATEGORY = { panel = panel, name = name, parent = parent } return SETTINGS_SUBCATEGORY end,
  }
  -- The game's own map pin: WAYPOINT is where it stands, TRACKED whether it is followed on screen.
  -- GAME.noPinMap: a map the game allows no pin on.
  C_Map = {
    GetBestMapForUnit = function(unit)
      local other = GAME.party and GAME.party[unit]
      if other then return other.map end
      return GAME.map
    end,
    GetMapInfo = function(map) return { mapID = map, name = GAME.zone, parentMapID = GAME.parents and GAME.parents[map] or 0, mapType = GAME.continents and GAME.continents[map] and 2 or 3 } end,
    -- The world of the stand-in: every zone map is 2000 yards a side, its middle (map - 1429) times
    -- 5000 yards north of Elwynn's and as far west as it. GAME.noWorld: a map the game tells no place of.
    GetWorldPosFromMapPos = function(map, at)
      if map == GAME.noWorld then return end
      return 0, CreateVector2D((map - 1429) * 5000 + (0.5 - at.y) * 2000, (0.5 - at.x) * 2000)
    end,
    GetMapPosFromWorldPos = function(_, world, map)
      map = map or GAME.map -- asked for no map, the game chooses the one the place is on
      return map, CreateVector2D(0.5 - world.y / 2000, 0.5 - (world.x - (map - 1429) * 5000) / 2000)
    end,
    -- The place on a map is told only for the map the character is on.
    GetPlayerMapPosition = function(map, unit)
      local other = GAME.party and GAME.party[unit]
      if other then return other.x and map == other.map and { x = other.x, y = other.y } or nil end
      return GAME.x and (map == nil or map == GAME.map) and { x = GAME.x, y = GAME.y } or nil
    end,
    GetAreaInfo = function(area) return GAME.areas and GAME.areas[area] end,
    CanSetUserWaypointOnMap = function(map) return map ~= GAME.noPinMap end,
    SetUserWaypoint = function(point) WAYPOINT = point end,
    ClearUserWaypoint = function() WAYPOINT, TRACKED = nil, nil end,
    GetUserWaypoint = function() if WAYPOINT then return { uiMapID = WAYPOINT.m, position = CreateVector2D(WAYPOINT.x, WAYPOINT.y) } end end,
    -- The zones of Azeroth's map: Elwynn, Westfall, Durotar.
    GetMapChildrenInfo = function(map, kind, all)
      if map == 947 and kind == 3 and all then return { { mapID = 1429 }, { mapID = 1436 }, { mapID = 1411 } } end
      return {}
    end,
  }
  -- GAME.explored = { [map] = { { x, y, mouse }, ... } }: the pieces of each zone explored, where they sit; mouse, one shown only under the mouse.
  C_MapExplorationInfo = {
    GetExploredMapTextures = function(map)
      local pieces = GAME.explored and GAME.explored[map]
      if not pieces then return nil end
      local out = {}
      for i, p in ipairs(pieces) do out[i] = { textureWidth = 256, textureHeight = 128, offsetX = p[1], offsetY = p[2], isShownByMouseOver = p[3] == true, fileDataIDs = { 1 } } end
      return out
    end,
  }
  function CreateVector2D(x, y) return { x = x, y = y, GetXY = function(self) return self.x, self.y end } end
  C_Minimap = { GetViewRadius = function() return GAME.miniRadius end }
  function GetCVar(name) return GAME.cvars and GAME.cvars[name] end
  UiMapPoint = { CreateFromCoordinates = function(map, x, y) return { m = map, x = x, y = y } end }
  -- The super-track: PINNED = { kind, id } the map pin followed, QUEST the quest. GAME.far = { x, y, z } the character's
  -- place in yards of the instance: the distance to the flight master pinned, told as the game tells it, the
  -- one pinned before for the first 50 ms after a switch. GAME.secret: the distance is a secret value.
  C_SuperTrack = {
    SetSuperTrackedUserWaypoint = function(on) TRACKED = on end,
    IsSuperTrackingUserWaypoint = function() return TRACKED == true end,
    SetSuperTrackedMapPin = function(kind, id) PINNED_BEFORE, PINNED, PINNED_AT, PINNED_FRAME = PINNED, { kind, id }, now, FRAME end,
    GetSuperTrackedMapPin = function() if PINNED then return PINNED[1], PINNED[2] end end,
    ClearSuperTrackedMapPin = function() PINNED = nil end,
    SetSuperTrackedQuestID = function(quest) QUEST = quest end,
    GetSuperTrackedQuestID = function() return QUEST or 0 end,
  }
  C_Navigation = {
    GetDistance = function()
      -- Since build 71309 the distance is hidden inside instances; with nothing tracked there is no distance to hide.
      if GAME.secret then return (PINNED or (QUEST or 0) ~= 0 or TRACKED) and SECRET or 0 end
      local pin = PINNED and now - (PINNED_AT or 0) < 0.05 and PINNED_BEFORE or PINNED
      if not (GAME.far and pin) then return (QUEST or 0) ~= 0 and 50 or 0 end -- a quest tracked: its distance
      for _, n in ipairs(FLIGHT_MASTERS or {}) do
        if n[1] == pin[2] then return math.sqrt((GAME.far.x - n[2]) ^ 2 + (GAME.far.y - n[3]) ^ 2 + (GAME.far.z - n[4]) ^ 2) end
      end
      return 0
    end,
  }
  -- The camera, for the mark the game draws on the screen for the pin super-tracked: GAME.cam = { yaw, pitch, zoom,
  -- fov, jitter } behind the character at GAME.far (yaw from north toward west and pitch up, in radians; zoom the
  -- boom in yards; fov the setting cameraFov; jitter the pixels the mark may be off, at random), as MapUtils models
  -- the game's camera. The screen is 768 pixels of the interface high. The mark stays on the pin pinned before
  -- during the frame of a switch, and is held 20 pixels in from the edge of the screen when its pin is out of view.
  -- GAME.camSecret, GAME.camFails: "center", "valid", "clamped" or "zoom" hidden, or failing.
  FRAME = 0
  local function camRead(name, v)
    if GAME.camFails == name then error("closed") end
    if GAME.camSecret == name then return SECRET end
    return v
  end
  function GetScreenHeight() return 768 end
  function GetScreenWidth() return 768 * GAME.width / GAME.height end
  function GetCameraZoom() return camRead("zoom", GAME.cam and GAME.cam.zoom or 15) end
  C_CVar = { GetCVar = function(name) if name == "cameraFov" then return tostring(GAME.cam and GAME.cam.fov or 90) end end }
  local seed = 1
  local function jitter()
    seed = (seed * 16807) % 2147483647
    return (seed / 2147483647 * 2 - 1) * (GAME.cam.jitter or 0)
  end
  local function pinPlace(pin)
    for _, n in ipairs(pin[1] == 2 and FLIGHT_MASTERS or pin[1] == 0 and AREA_POIS or {}) do
      if n[1] == pin[2] then return n[2], n[3], n[4] end
    end
  end
  local function mark()
    local pin = PINNED and PINNED_FRAME == FRAME and PINNED_BEFORE or PINNED
    local c, at = GAME.cam, GAME.far
    if not (pin and c and at) then return end
    local x, y, z = pinPlace(pin)
    if not x then return end
    local cp, sp, cy, sy = math.cos(c.pitch), math.sin(c.pitch), math.cos(c.yaw), math.sin(c.yaw)
    local dx, dy, dz = x - (at.x - c.zoom * cp * cy), y - (at.y - c.zoom * cp * sy), z - (at.z - c.zoom * sp)
    local df = dx * cp * cy + dy * cp * sy + dz * sp
    local dr, du = dx * sy - dy * cy, -dx * sp * cy - dy * sp * sy + dz * cp
    local h, w = GetScreenHeight(), GetScreenWidth()
    local f = h / (2 * math.tan(math.rad((c.fov or 90) * 0.6) / 2))
    if df > 5 and math.abs(f * dr / df) < w / 2 - 20 and math.abs(f * du / df) < h / 2 - 20 then
      return w / 2 + f * dr / df + jitter(), h / 2 + f * du / df + jitter(), false
    end
    local k = math.min((w / 2 - 20) / math.max(math.abs(dr), 1e-9), (h / 2 - 20) / math.max(math.abs(du), 1e-9))
    return w / 2 + dr * k, h / 2 + du * k, true
  end
  NAVFRAME = { GetCenter = function() local u, v = mark() return camRead("center", u), camRead("center", v) end }
  C_Navigation.GetFrame = function() return NAVFRAME end
  C_Navigation.HasValidScreenPosition = function() return camRead("valid", mark() ~= nil) end
  C_Navigation.WasClampedToScreen = function() return camRead("clamped", select(3, mark()) == true) end
  SECRET = setmetatable({}, { __tostring = function() return "secret" end })
  function issecretvalue(v) return v == SECRET end
  SuperTrackedFrame = { alpha = 1, SetAlpha = function(self, a) self.alpha = a end }
  LEVELS = {} -- every channel value a texture was given, as a key
  LINES = {}
  function UnitOnTaxi() return GAME.taxi == true end -- GAME.taxi: on a flight
  function GetMinimapShape() return GAME.miniShape or "ROUND" end
  -- The game's world map: GAME.mapOpen, and GAME.shown the map on it. Its canvas is 1000 by 600.
  function hooksecurefunc() end
  function IsAltKeyDown() return GAME.alt == true end
  WorldMapFrame = { OnMapChanged = true }
  function WorldMapFrame:HookScript() end
  function WorldMapFrame:AddCanvasClickHandler(handler) MAP_CLICK = handler end
  function WorldMapFrame:IsShown() return GAME.mapOpen == true end
  function WorldMapFrame:GetMapID() return GAME.shown end
  function WorldMapFrame:GetCanvasScale() return GAME.canvasScale or 1 end
  function WorldMapFrame:GetCanvas()
    if not CANVAS then
      CANVAS = CreateFrame("Frame")
      function CANVAS:GetWidth() return 1000 end
      function CANVAS:GetHeight() return 600 end
      function CANVAS:GetFrameLevel() return 1 end
    end
    return CANVAS
  end

  -- Frames and textures answer every method; only what a test looks at does something.
  local function noop() end
  local Widget = { __index = function() return noop end }
  -- Fonts as measured in the game: a new name says no once and loads late, then stays cached with
  -- what the file said, through /reload. Until then the text measures the font it had. A width
  -- comes back to the whole pixel, 0.064 pixels a unit, with the trailing letter C in it.
  local fontCache, slots = {}, {}
  UIParent = {}
  function UIParent:CreateFontString()
    local s = setmetatable({ widths = false, text = "" }, Widget)
    function s:SetFont(path)
      if path:find("FRIZQT") then self.widths = false return true end
      if fontCache[path] == nil then fontCache[path] = false return false end
      fontCache[path] = fontCache[path] or T_fontWidths(path) or false
      if not fontCache[path] then return false end
      self.widths = fontCache[path]
      return true
    end
    function s:SetText(text) self.text = text end
    function s:GetStringWidth()
      if not self.widths then return 90 end
      local a, b, c = self.text:byte(1, 3)
      local glyph = #self.text == 2 and a - 64 or 4 + (a - 0xE0) * 4096 + (b - 0x80) * 64 + (c - 0x80) - 0xE000
      local hi, lo = self.widths:byte(1 + 4 * glyph, 2 + 4 * glyph)
      -- GAME.fontPx: the pixels of the screen the font is drawn at, 64 where the interface is not
      -- scaled. Each letter is as wide as a whole number of them, as in the game.
      local px = GAME.fontPx or 64
      local function whole(units) return math.floor(units * px / 1000 + 0.5) end
      return (whole(500) + whole(hi and hi * 256 + lo or 0)) * 64 / px
    end
    return s
  end
  C_EncodingUtil = { DeserializeJSON = function(text) return load(T_jsonAsLua(text))() end }
  -- The slots the app wrote, loaded as the game does: once each, until the interface is reloaded.
  C_AddOns = {
    IsAddOnLoaded = function(name) return slots[name] == true or GAME.addons ~= nil and GAME.addons[name] ~= nil and not (GAME.off and GAME.off[name]) end,
    -- GAME.addons[folder] = the title in its .toc: the addons there are, by their folder or their place. GAME.off[folder]: not loaded.
    GetNumAddOns = function()
      local n = 0
      for _ in pairs(GAME.addons or {}) do n = n + 1 end
      return n
    end,
    GetAddOnInfo = function(name)
      if type(name) == "number" then
        local all = {}
        for folder in pairs(GAME.addons or {}) do all[#all + 1] = folder end
        table.sort(all)
        name = all[name]
      end
      local title = GAME.addons and GAME.addons[name]
      if not title then return name, nil, nil, false, "MISSING" end
      return name, title, "", true, ""
    end,
    LoadAddOn = function(name)
      local source = not GAME.slotsOff and T_slotSource(name)
      if not source then return false, "MISSING" end
      slots[name] = true
      assert(load(source, "=" .. name))()
      return true
    end,
  }
  function T_slots()
    local n = 0
    for _ in pairs(slots) do n = n + 1 end
    return n
  end

  function CreateFrame(kind, name)
    local f, cells = setmetatable({ events = {} }, Widget), {}
    function f:SetTrainerService(i) self.service = i end
    if kind == "PlayerModel" then
      function f:GetDisplayInfo() return GAME.body and GAME.body[1] or 0 end
      function f:GetModelFileID() return GAME.body and GAME.body[2] end
    elseif kind == "DressUpModel" then
      function f:SetUnit() DRESSED = (DRESSED or 0) + 1 end
      function f:GetItemTransmogInfoList()
        if not GAME.seen then return {} end
        local list = {}
        for slot = 1, 19 do list[slot] = { appearanceID = GAME.seen[slot] or 0 } end
        return list
      end
    end
    function f:GetSpell() local l = shown()[self.service] if l then return l[1], l[3] end end
    if name then _G[name] = f end
    function f:RegisterEvent(e) self.events[e] = true end
    function f:SetScript(kind, fn) self[kind] = fn end
    function f:SetPoint(point, _, _, x, y) self.point, self.x, self.y = point, x, y end
    function f:Hide() self.shown = false end
    function f:Show() self.shown = true end
    function f:SetScale(scale) self.scale = scale end
    function f:SetText(text) self.text = text end
    function f:SetChecked(on) self.checked = on end
    function f:GetChecked() return self.checked end
    function f:CreateFontString()
      local s = setmetatable({}, Widget)
      function s:SetText(text) self.text = text end
      return s
    end
    -- A line keeps where it starts and ends, how thick it is, its colour, and whether it is shown; its frame is shown
    -- when the frame is. Every line made is in LINES, for T_lines.
    function f:CreateLine()
      local line = setmetatable({ frame = self }, Widget)
      function line:SetStartPoint(_, _, x, y) self.sx, self.sy = x, y end
      function line:SetEndPoint(_, _, x, y) self.ex, self.ey = x, y end
      function line:SetShown(on) self.on = on end
      function line:SetThickness(t) self.thick = t end
      function line:SetColorTexture(r, g, b, a) self.rgba = ("%.2f %.2f %.2f %.2f"):format(r, g, b, a or 1) end
      LINES[#LINES + 1] = line
      return line
    end
    function f:SetShown(on) self.shown = on end
    function f:SetParent(parent) self.parent = parent end
    function f:GetParent() return self.parent end
    function f:CreateTexture()
      local t = setmetatable({}, Widget)
      function t:SetColorTexture(r, g, b)
        self.r, self.g, self.b = r, g, b
        LEVELS[r], LEVELS[g], LEVELS[b] = true, true, true
        PAINTS = (PAINTS or 0) + 1
      end
      function t:Show() self.shown = true end
      function t:Hide() self.shown = false end
      -- The arrow's art: whether it shows, how far it is turned and its tint. Apart from shown, so the strip never reads it.
      function t:SetShown(on) self.on = on end
      function t:SetRotation(turn) self.turn = turn end
      function t:SetVertexColor(r, g, b) self.tint = ("%.2f %.2f %.2f"):format(r, g, b) end
      -- Where it starts on the row, and whether it runs from there to the end of the row. A strip on a side is a
      -- column, its cells going down from its top: the same string of cells, as long as the window is high.
      function t:SetPoint(point, _, _, x, y)
        if point == "TOPLEFT" then self.x, self.down = x - (y or 0), (y or 0) ~= 0 elseif point == "BOTTOMRIGHT" then self.fill = true end
      end
      cells[#cells + 1] = t
      return t
    end
    -- A frame with textures is a strip: showing it records the row of cells on screen.
    function f:Show()
      self.shown = true
      -- A channel is on above the middle of the darkest and the brightest on the row, as the app reads
      -- it: a cell left at the levels of before spoils the whole row. GAME.threshold: a test's own.
      local lo, hi = 1, 0
      for _, t in ipairs(cells) do
        if t.shown == true then -- only a cell that was shown: a texture never shown answers anything
          lo, hi = math.min(lo, t.r, t.g, t.b), math.max(hi, t.r, t.g, t.b)
        end
      end
      local th = GAME.threshold or (lo + hi) / 2
      local row = {}
      for _, t in ipairs(cells) do
        if t.shown == true then
          local v = (t.r > th and 4 or 0) + (t.g > th and 2 or 0) + (t.b > th and 1 or 0)
          if t.fill == true then
            for i = t.x + 1, t.down and GAME.height or GAME.width do row[i] = v end
          else
            row[type(t.x) == "number" and t.x + 1 or #row + 1] = v
          end
        end
      end
      if #row > 0 then strips[#strips + 1] = table.concat(row) end
    end
    frames[#frames + 1] = f
    return f
  end

  -- What the test drives.
  local ns = {}
  function T_load(name, source, chunk) return assert(load(source, "@" .. chunk))(name, ns) end
  -- /reload: the interface starts over, the saved variables and the fonts already read stay.
  function T_reload() frames, slots, ns, SlashCmdList, TwinmapForeverArrow, LINES = {}, {}, {}, {}, nil, {} end
  function T_fire(event, ...)
    for _, f in ipairs(frames) do
      local fn = rawget(f, "OnEvent")
      if f.events[event] and fn then fn(f, event, ...) end
    end
  end
  function T_run(seconds)
    local step = 1 / 60
    for _ = 1, math.floor(tonumber(seconds) / step + 0.5) do
      now, FRAME = now + step, FRAME + 1
      for _, f in ipairs(frames) do
        local fn = rawget(f, "OnUpdate")
        if fn then fn(f, step) end
      end
    end
  end
  function T_strips() return table.concat(strips, "\\n") end
  function T_lua(code) return assert(load(code))(ns) end -- the code reads the addon's table as ...
  function T_slash(text)
    local command, rest = text:match("^(%S+)%s*(.*)$")
    for key, fn in pairs(SlashCmdList) do
      local i = 1
      while _G["SLASH_" .. key .. i] do
        if _G["SLASH_" .. key .. i] == command then return fn(rest) end
        i = i + 1
      end
    end
    error("no such slash command: " .. text)
  end
  -- The flags of ours on the world map, in order of name: "name x y", in pixels of the canvas from its top left.
  function T_flags()
    local out = {}
    for _, f in ipairs(frames) do
      if rawget(f, "part") ~= nil and f.shown then out[#out + 1] = ("%s %.0f %.0f"):format(f.name, f.x * (f.scale or 1), -f.y * (f.scale or 1)) end
    end
    table.sort(out)
    return table.concat(out, "; ")
  end
  -- The flags of ours on the minimap, in order of name: "name x y", in pixels right and up from its middle.
  function T_miniFlags()
    local out = {}
    for _, f in ipairs(frames) do
      if rawget(f, "mini") and f.shown then out[#out + 1] = ("%s %d %d"):format(f.name, math.floor(f.x * (f.scale or 1) + 0.5), math.floor(f.y * (f.scale or 1) + 0.5)) end
    end
    table.sort(out)
    return table.concat(out, "; ")
  end
  -- The arrow of ours: "name | how far | where its tip is, in pixels right and up from its middle", or nothing when it is not shown.
  -- The tip is 26 pixels up from the middle of the art, turned with it; "gold" after it when it is tinted gold.
  function T_arrow()
    local a = TwinmapForeverArrow
    if not (a and a.shown) then return nil end
    local art = a.art
    if not art.on then return ("%s | %s | no tip"):format(a.name.text, a.far.text) end
    local x, y = -26 * math.sin(art.turn), 26 * math.cos(art.turn)
    return ("%s | %s | %d %d%s"):format(a.name.text, a.far.text, math.floor(x + 0.5), math.floor(y + 0.5), art.tint == "1.00 0.82 0.00" and " gold" or "")
  end
  -- The cores of the lines of ours on show on a frame ("map" the world map's canvas, "mini" the minimap), in the order
  -- they were made: "x0 y0 x1 y1 r g b a", in units of that frame (the world map's from its top left, y down; the
  -- minimap's from its middle, y up).
  function T_lines(where)
    local out = {}
    for _, line in ipairs(LINES) do
      local f = line.frame
      local on = where == "map" and f.parent == CANVAS or where == "mini" and f.parent == Minimap
      if on and f.shown ~= false and line.on and line.thick == 3 then
        local flip = where == "map" and -1 or 1
        out[#out + 1] = ("%.0f %.0f %.0f %.0f %s"):format(line.sx, flip * line.sy, line.ex, flip * line.ey, line.rgba)
      end
    end
    return table.concat(out, ";")
  end
  function T_arrowClick(button) return rawget(TwinmapForeverArrow, "OnMouseUp")(TwinmapForeverArrow, button) end
  -- A click on the world map, at a place 0 to 1 from its top left: gives back whether an addon took it.
  function T_mapClick(button, x, y) return tostring(MAP_CLICK ~= nil and MAP_CLICK(WorldMapFrame, button, tonumber(x), tonumber(y))) end
  -- A click on the flag of that name, with a button of the mouse.
  function T_flagClick(name, button)
    for _, f in ipairs(frames) do
      if rawget(f, "part") ~= nil and f.shown and f.name == name then return rawget(f, "OnMouseUp")(f, button) end
    end
    error("no flag on the map: " .. name)
  end
  function T_click(name) return rawget(_G[name], "OnClick")(_G[name]) end
  -- The saved settings as the game writes them to their file, at logout or /reload.
  local function saved(v, pad)
    if type(v) == "string" then return (string.format("%q", v):gsub("\\\\\\n", "\\\\n")) end
    if type(v) ~= "table" then return tostring(v) end
    local out, n = {}, #v
    for i = 1, n do out[#out + 1] = pad .. "\\t" .. saved(v[i], pad .. "\\t") .. ", -- [" .. i .. "]" end
    for k, x in pairs(v) do
      if not (math.type(k) == "integer" and k >= 1 and k <= n) then
        out[#out + 1] = pad .. "\\t[" .. (type(k) == "string" and string.format("%q", k) or tostring(k)) .. "] = " .. saved(x, pad .. "\\t") .. ","
      end
    end
    return "{\\n" .. table.concat(out, "\\n") .. (#out > 0 and "\\n" or "") .. pad .. "}"
  end
  function T_saved() return "\\nTwinmapForeverDB = " .. saved(TwinmapForeverDB, "") .. "\\n" end
  function T_printed() return table.concat(printed, "\\n") end
  function T_ns(key) return tostring(ns[key]) end
`;

// Reads a .toc: its "## Key: value" lines and the files it lists, in order.
function readToc(file) {
  const meta = {}, files = [];
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^##\s*([^:]+):\s*(.*)$/.exec(line);
    if (m) meta[m[1].trim()] = m[2].trim();
    else if (line.trim() && !line.startsWith('#')) files.push(line.trim().replace(/\\/g, '/'));
  }
  return { meta, files };
}

// addons: the AddOns folder the fonts and the slots are read from, as the app wrote them; without it there are none.
// locale: the language of the game (GetLocale()), enUS without it.
// before: Lua run before the addon is, for what of the game it looks for as it loads.
function loadAddon(dir, { addons, locale, before } = {}) {
  const name = path.basename(dir), toc = readToc(path.join(dir, name + '.toc'));
  const L = lauxlib.luaL_newstate();
  lualib.luaL_openlibs(L);

  // Calls a global Lua function with string arguments and returns its first result as a string.
  const call = (fn, ...args) => {
    lua.lua_getglobal(L, to_luastring(fn));
    for (const a of args) lua.lua_pushstring(L, to_luastring(a));
    if (lua.lua_pcall(L, args.length, 1, 0) !== lua.LUA_OK) throw new Error(to_jsstring(lua.lua_tostring(L, -1)));
    const out = lua.lua_isnil(L, -1) ? null : to_jsstring(lauxlib.luaL_tolstring(L, -1));
    lua.lua_settop(L, 0);
    return out;
  };

  const inAddons = (...parts) => (addons ? path.join(addons, ...parts) : null);
  const register = (name, fn) => lua.lua_register(L, to_luastring(name), (l) => {
    const out = fn(to_jsstring(lauxlib.luaL_checkstring(l, 1)));
    if (out === null) return 0;
    lua.lua_pushstring(l, typeof out === 'string' ? to_luastring(out) : out);
    return 1;
  });
  // The widths of a font of the bank, 4 bytes a letter, as they are in the file; nothing for a file that is not there.
  register('T_fontWidths', (name) => {
    const file = inAddons(...name.split('\\').slice(2));
    if (!file || !fs.existsSync(file)) return null;
    const font = fs.readFileSync(file);
    for (let i = 0; i < font.readUInt16BE(4); i++) {
      const at = 12 + i * 16;
      if (font.toString('latin1', at, at + 4) === 'hmtx') return Uint8Array.from(font.subarray(font.readUInt32BE(at + 8), font.readUInt32BE(at + 8) + font.readUInt32BE(at + 12)));
    }
    return null;
  });
  // The game's own JSON reader, as Lua source for this one.
  const luaOf = (v) => (v === null ? 'nil' : Array.isArray(v) ? '{' + v.map(luaOf).join(',') + '}'
    : typeof v === 'object' ? '{' + Object.entries(v).map(([k, x]) => `[${JSON.stringify(k)}]=${luaOf(x)}`).join(',') + '}' : JSON.stringify(v));
  register('T_jsonAsLua', (text) => 'return ' + luaOf(JSON.parse(text)));
  register('T_slotSource', (name) => {
    const file = inAddons(name, 'Inbox.lua');
    return file && fs.existsSync(file) ? Uint8Array.from(fs.readFileSync(file)) : null;
  });

  if (lauxlib.luaL_dostring(L, to_luastring(STUB)) !== lua.LUA_OK) throw new Error(to_jsstring(lua.lua_tostring(L, -1)));
  // The game draws its random numbers anew at each start; this VM would give the same ones every time.
  lauxlib.luaL_dostring(L, to_luastring(`math.randomseed(${Date.now() % 2 ** 31 ^ (Math.random() * 2 ** 31)})`));
  if (locale) lauxlib.luaL_dostring(L, to_luastring(`GAME.locale = ${JSON.stringify(locale)}`));
  if (before && lauxlib.luaL_dostring(L, to_luastring(before)) !== lua.LUA_OK) throw new Error(to_jsstring(lua.lua_tostring(L, -1)));
  const run = () => {
    for (const f of toc.files) call('T_load', name, fs.readFileSync(path.join(dir, f), 'utf8'), f);
  };
  run();

  return {
    meta: toc.meta,
    fire: (event, ...args) => call('T_fire', event, ...args),
    // /reload: the addon is loaded again, with what it saved.
    reload: () => {
      call('T_reload');
      run();
    },
    // How many slots were loaded since the last reload.
    slots: () => Number(call('T_slots')),
    slash: (text) => call('T_slash', text),
    printed: () => call('T_printed'),
    // The file of saved settings the game would write now.
    saved: () => call('T_saved'),
    ns: (key) => call('T_ns', key),
    lua: (code) => call('T_lua', code),
    click: (name) => call('T_click', name),
    flags: () => call('T_flags') || '',
    flagClick: (name, button) => call('T_flagClick', name, button),
    miniFlags: () => call('T_miniFlags') || '',
    arrow: () => call('T_arrow'),
    arrowClick: (button) => call('T_arrowClick', button),
    // The dashes of ours on the world map or the minimap: [x0, y0, x1, y1, colour] each.
    lines: (where) => (call('T_lines', where) || '').split(';').filter(Boolean).map((l) => { const v = l.split(' '); return [...v.slice(0, 4).map(Number), v.slice(4).join(' ')]; }),
    mapClick: (button, x, y) => call('T_mapClick', button, String(x), String(y)) === 'true',
    run: (seconds) => call('T_run', String(seconds)),
    // Every strip drawn so far, oldest first, each a string of cells 0 to 7. The even line between blocks, one
    // cell, is left out; rests: true keeps it.
    strips: ({ rests = false } = {}) => (call('T_strips') || '').split('\n').filter((s) => s.length > (rests ? 0 : 1)),
    // The strips drawn as the blocks are, the negative of each left out.
    plain: () => (call('T_strips') || '').split('\n').filter((s) => s.length > 1 && !decodeStrip(s)?.negative),
  };
}

module.exports = { loadAddon };
