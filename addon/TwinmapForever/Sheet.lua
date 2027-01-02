-- The character sheet, for the app to keep: who the character is, money, bags, bank, what is
-- worn, skills, spells, talents and recipes. Each piece carries the revision of its last change, saved with the character
-- (TwinmapForeverSheet). The app tells back, as its part "sheet", the code and revision it holds
-- for each character; whatever changed after that goes out on the strip, and again every so often,
-- until the app says it has it. So what changed while the app was closed reaches it when it opens.
-- The code is drawn once, with the sheet: a sheet started again (its saved file lost) has another
-- one, and the app then takes it whole. An app ahead of the sheet (the game closed before it
-- saved) is sent everything again, under a revision past the app's.
-- Section "sheet": { key = full name, code, rev, p = { piece = data, ... } }, only the pieces newer
-- than what the app holds; nothing at all when it holds everything.
--   who   { name, race, class, level, sex }   race and class as the game's tokens ("Gnome", "WARLOCK"); sex as UnitSex
--         numbers it, 2 male and 3 female
--   money copper
--   bags  { { b = container, n = slots, s = { { slot, item, count, key }, ... } }, ... } backpack, bags, reagent bag, keyring
--   bank  the same for the bank and its bags, as they were when last open
--   gear  { { slot, item, durability, most, key }, ... } durability missing for what does not wear (0 and 0 before a key)
--         key: the item's link (below) when it is more than "item:ID", as one with a suffix ("of the Bear") or an enchant
--   shown { { slot, item, look }, ... } how each piece worn looks, as the wardrobe has it: a row of the client's
--         ItemModifiedAppearance, beside the item it is of (Moves.lua). Missing until the game has told it
--   tips  { [key] = { { left, colour, right, colour }, ... } } the lines of the game's own tooltips (C_TooltipInfo), sent
--         until the app holds them, then no more: the app keeps them all. Those of items never met too, when the app asks
--         for them (its part "tips", a list of keys). Colour "rrggbb", "" for white; right and its
--         colour only where the line has a right side. Keys: "item:..." each item met, read once (lines the game adds
--         itself, as the sell price, are not among them); "spell:ID" each spell of the book and "talent:node:rank" each
--         talent at its rank and at the next, read again when they change. At most BATCH bytes of them in one sheet.
--   skills  { { skill, rank, most }, ... } every skill line by the game's number: professions, weapons, languages
--   spells  { spell, ... } the spells in the spellbook, those not learned yet left out
--   book    { { name, picture, { spell, ... }, { passive spell, ... } }, ... } the tabs of the spellbook as the game shows
--           them, in its order: the tab's name and picture, then its spells and its passive ones, each in the book's order;
--           last the pet's tab (picture 0), its entries { name, words under it, picture } as the game words them
--   talents { free = points not spent, t = { { node, rank, spell }, ... } } the talents taken
--   recipes { known = { spell, ... }, seen = { profession, ... }, listed = { spell, ... }, cats = { { category, name, order }, ... } }
--           the recipes a profession's window showed learned, and those learned since; seen: the professions whose window
--           was opened; listed: every recipe such a window listed, learned or not; cats: the headings it groups them
--           under, by the game's number, with its order
--   stats   { { category, { { label, value, colour }, ... } }, ... } the statistics of the game's character window, as it
--           words them and in its order; colour "rrggbb" where the game colours the value (green for one raised), else missing
--   trainers { { n = npc, c = class token of a class trainer, s = { { spell, cost, level, skill }, ... } }, ... }
--           what each trainer seen teaches, all of it, learned or not: copper, level and skill it asks
--   flights { node, ... } the flight points the character knows, by the game's number (TaxiNodes): those a flight
--           master's map showed it has, kept from one opening to the next
--   run, runs   the run in a dungeon or a raid under way, and those that are over (Runs.lua)
--   travel  { bind, stone, fast } bind: where the hearthstone is bound, as GetBindLocation names it; stone: missing with
--           no hearthstone in the bags, else the second of the server (GetServerTime) it is ready at, 0 when ready;
--           fast: true when the character has the ability of the faster flights
--   explored { [zone's map] = { "x:y", ... } } the pieces of each zone's map the character has explored, as the game's map
--           lights them: where each sits on the zone's picture (offsetX and offsetY of GetExploredMapTextures, which are
--           columns 4 and 5 of the client's WorldMapOverlay). A zone with nothing explored is left out
--   library { quest, ... } the library books of Forever handed in, by the quest of each (LIBRARY below); missing until one is
--   auctions { [house] = { at, h, a = { { id, item, quantity, buyout, seconds, key }, ... } }, ... } the character's auctions
--           on sale, as the game listed them when the auction house was last open, one entry for each house ("A", "H" or
--           "N" for the neutral one): at, the second of the server they were read at; h, what tells the house (region,
--           rs, side, nh, as the part char); buyout, the price of the whole lot in copper; seconds, left then; key as for gear
local _, ns = ...

-- The containers by the game's own numbers, as Bagnon takes them. On Forever (in the game, 17
-- November 2026) the bags go up to the reagent bag (5), the keyring is -1, and the bank has no -1:
-- it is 6, its bags 7 and after. Where the game still has a bank of its own number, it comes first.
local WORN_BAGS = NUM_TOTAL_EQUIPPED_BAG_SLOTS or NUM_BAG_SLOTS or 4
local BANK_BAGS = math.max(7, NUM_BANKBAGSLOTS or Constants and Constants.InventoryConstants and Constants.InventoryConstants.NumCharacterBankSlots or 0)
local BAGS, BANK = {}, {}
for bag = BACKPACK_CONTAINER or 0, WORN_BAGS do BAGS[#BAGS + 1] = bag end
if KEYRING_CONTAINER then BAGS[#BAGS + 1] = KEYRING_CONTAINER end
if BANK_CONTAINER and BANK_CONTAINER ~= KEYRING_CONTAINER then BANK[1] = BANK_CONTAINER end
for bag = WORN_BAGS + 1, WORN_BAGS + BANK_BAGS do BANK[#BANK + 1] = bag end
local WORN = 19 -- equipment slots, head to tabard

local Ok, Try, IsSecret, Num = ns.Ok, ns.Try, ns.IsSecret, ns.Num
local function Str(v) if type(v) == "string" and not IsSecret(v) and v ~= "" then return v end end

-- On Forever a character has a name and a surname, in the two values the game gives.
local function Key()
  local name, surname = Try(UnitFullName, "player")
  name, surname = Str(name), Str(surname)
  return name and (surname and name .. " " .. surname or name)
end
ns.Key = Key -- Portrait.lua says whose picture it is by the same name

-- Whether two pieces hold the same: what their JSON would tell, without writing it.
local function Same(a, b)
  if a == b then return true end
  if type(a) ~= "table" or type(b) ~= "table" then return false end
  for k, v in pairs(a) do
    if not Same(v, b[k]) then return false end
  end
  for k in pairs(b) do
    if a[k] == nil then return false end
  end
  return true
end

-- An item's key: its link as "item:ID:enchant:...", with the level and the specialisation of whoever
-- holds it left out, so that it stays the same as the character grows, and no empty fields at the end.
-- Worked out once a session for each link.
local keys = {}
local function KeyOf(link)
  if not Str(link) then return nil end
  if keys[link] == nil then
    local s, key = link:match("|H(item:[^|]+)|h"), false
    if s then
      local f = {}
      for v in (s .. ":"):gmatch("([^:]*):") do f[#f + 1] = v end
      f[10], f[11] = "", "" -- "item", id, enchant, four gems, suffix, unique, level, specialisation, ...
      key = (table.concat(f, ":"):gsub(":+$", ""))
    end
    keys[link] = key
  end
  return keys[link] or nil
end

local function Hex(c)
  if type(c) ~= "table" or not Num(c.r) or not Num(c.g) or not Num(c.b) then return "" end
  local hex = string.format("%02x%02x%02x", math.floor(c.r * 255 + 0.5), math.floor(c.g * 255 + 0.5), math.floor(c.b * 255 + 0.5))
  return hex == "ffffff" and "" or hex
end

-- The tooltips read since the last send, by key: those of items not met before (Tips, below).
local tipsHave, tipsNew = {}, {}

-- The lines of a tooltip as C_TooltipInfo gives it; nothing where it gives none.
local function Lines(data)
  if type(data) ~= "table" or type(data.lines) ~= "table" then return nil end
  local lines = {}
  for _, l in ipairs(data.lines) do
    local left = type(l) == "table" and Str(l.leftText)
    if left then
      local line = { left, Hex(l.leftColor) }
      local right = Str(l.rightText)
      if right then line[3], line[4] = right, Hex(l.rightColor) end
      lines[#lines + 1] = line
    end
  end
  return #lines > 0 and lines or nil
end

local function Meet(key, read, a, b)
  if not key or tipsHave[key] or tipsNew[key] or not read then return end
  local lines = Lines(Try(read, a, b))
  if lines then tipsNew[key] = lines else tipsHave[key] = true end -- one with no lines is not asked again this session
end

-- What a container holds, slot by slot; nothing for a container that is not there.
local function Container(bag)
  local size = C_Container and Num(Try(C_Container.GetContainerNumSlots, bag)) or 0
  if size <= 0 then return nil end
  local held = {}
  for slot = 1, size do
    local info = Try(C_Container.GetContainerItemInfo, bag, slot)
    local item = type(info) == "table" and Num(info.itemID)
    if item then
      local key = KeyOf(info.hyperlink)
      Meet(key, C_TooltipInfo and C_TooltipInfo.GetBagItem, bag, slot)
      held[#held + 1] = { slot, item, Num(info.stackCount) or 1, key ~= "item:" .. item and key or nil }
    end
  end
  return { b = bag, n = size, s = held }
end

local function Containers(list)
  local out = {}
  for _, bag in ipairs(list) do out[#out + 1] = Container(bag) end
  return out
end

local function Worn()
  local out = {}
  for slot = 1, WORN do
    local item = Num(Try(GetInventoryItemID, "player", slot))
    if item then
      local now, most = Try(GetInventoryItemDurability, slot)
      local key = KeyOf(Try(GetInventoryItemLink, "player", slot))
      Meet(key, C_TooltipInfo and C_TooltipInfo.GetInventoryItem, "player", slot)
      if key and key ~= "item:" .. item then
        out[#out + 1] = { slot, item, Num(now) or 0, Num(most) or 0, key }
      else
        out[#out + 1] = { slot, item, Num(now), Num(most) }
      end
    end
  end
  return out
end

-- Forever's own ways: the old GetNumSpellTabs and GetTalentInfo are not there (wow-state, in the game).
local function Skills()
  local out = {}
  for i = 1, C_SkillInfo and Num(Try(C_SkillInfo.GetNumSkillLines)) or 0 do
    local line = Try(C_SkillInfo.GetSkillLineInfo, i)
    if type(line) == "table" and not line.isHeader and Num(line.skillID) then
      out[#out + 1] = { line.skillID, Num(line.rank) or 0, Num(line.maxRank) or 0 }
    end
  end
  table.sort(out, function(a, b) return a[1] < b[1] end)
  return out
end

-- The spells, by number, and the book as the game shows it: its tabs in order, each with its name and picture, the
-- spells it shows and then the passive ones, in its order.
local function Spells()
  local out, have, tabs = {}, {}, {}
  local book = C_SpellBook
  if not (book and book.GetNumSpellBookSkillLines) then return out, tabs end
  local bank = Enum and Enum.SpellBookSpellBank and Enum.SpellBookSpellBank.Player or 0
  local future = Enum and Enum.SpellBookItemType and Enum.SpellBookItemType.FutureSpell
  for line = 1, Num(Try(book.GetNumSpellBookSkillLines)) or 0 do
    local info = Try(book.GetSpellBookSkillLineInfo, line)
    local first = type(info) == "table" and Num(info.itemIndexOffset) or 0
    local active, passive = {}, {}
    for i = first + 1, first + (type(info) == "table" and Num(info.numSpellBookItems) or 0) do
      local item = Try(book.GetSpellBookItemInfo, i, bank)
      local spell = type(item) == "table" and item.itemType ~= future and Num(item.spellID)
      if spell then
        if not have[spell] then have[spell], out[#out + 1] = true, spell end
        local list = item.isPassive and passive or active
        list[#list + 1] = spell
      end
    end
    if #active + #passive > 0 then tabs[#tabs + 1] = { Str(info.name) or "", Num(info.iconID) or 0, active, passive } end
  end
  -- The pet's tab, of the pet summoned last: its commands and stances are no spells the app can name, so each of its
  -- entries goes as the game words it, { name, words under it, picture }.
  local pets = Enum and Enum.SpellBookSpellBank and Enum.SpellBookSpellBank.Pet
  local count = pets and book.HasPetSpells and Num(Try(book.HasPetSpells))
  if count and count > 0 then
    local active, passive = {}, {}
    for i = 1, count do
      local item = Try(book.GetSpellBookItemInfo, i, pets)
      if type(item) == "table" and Str(item.name) then
        local list = item.isPassive and passive or active
        list[#list + 1] = { item.name, Str(item.subName) or "", Num(item.iconID) or 0 }
      end
    end
    if #active + #passive > 0 then tabs[#tabs + 1] = { Str(PET) or "Pet", 0, active, passive } end
  end
  table.sort(out)
  return out, tabs
end

-- The tooltips of the spells of the book and of the talents (M20-F16), as the game shows them: the game's files hold
-- them with placeholders that hang on rank, level and talents. Read again when the book, the talents or the level change,
-- PER_FRAME a frame and never in a fight (0.1 ms a read in the game, 25 November 2026). A spell the game has not loaded
-- yet gives its tooltip without its description: it is asked for and read again a second later, a few times at most.
local PER_FRAME, TRIES = 4, 10
local spellJobs, spellLater, spellsDue, spellAt = {}, {}, true, 0

-- The talent trees of the active set, as wow-state reads them in the game: each node shown, with its entry, its rank,
-- its most ranks and its spell, and the points not spent. Walked once for the sheet and the tooltips both.
local function Tree()
  local config = C_ClassTalents and Try(C_ClassTalents.GetActiveConfigID)
  local info = config and C_Traits and Try(C_Traits.GetConfigInfo, config)
  if type(info) ~= "table" or type(info.treeIDs) ~= "table" then return nil end
  local nodes, spare = {}, 0
  for _, tree in ipairs(info.treeIDs) do
    for _, node in ipairs(Try(C_Traits.GetTreeNodes, tree) or {}) do
      local n = Try(C_Traits.GetNodeInfo, config, node)
      if type(n) == "table" and n.isVisible ~= false then
        local entry = (type(n.activeEntry) == "table" and n.activeEntry.entryID) or (type(n.entryIDs) == "table" and n.entryIDs[1])
        local e = entry and Try(C_Traits.GetEntryInfo, config, entry)
        local d = type(e) == "table" and e.definitionID and Try(C_Traits.GetDefinitionInfo, e.definitionID)
        -- currentRank first: ranksPurchased is 0 on a rank given for free.
        nodes[#nodes + 1] = { node = node, entry = entry, rank = Num(n.currentRank or n.ranksPurchased) or 0, most = Num(n.maxRanks) or 1,
          spell = type(d) == "table" and Num(d.spellID or d.overriddenSpellID) or nil }
      end
    end
    for _, c in ipairs(Try(C_Traits.GetTreeCurrencyInfo, config, tree, false) or {}) do
      spare = math.max(spare, type(c) == "table" and Num(c.quantity) or 0)
    end
  end
  return { nodes = nodes, spare = spare }
end

-- Skills, spells, talents and statistics change seldom and take longer to read: again when the game
-- says they changed, and every half minute besides. The book and the trees are read once for the sheet
-- and the tooltips: again when the game says they changed (bookAt nil), or after half a minute.
local AGAIN = 30
local slow, slowAt, bookAt = {}, 0, nil

local function Book(now)
  if bookAt and now - bookAt < AGAIN then return end
  slow.spells, slow.book = Spells()
  slow.tree, bookAt = Tree(), now
end

local function SpellJobs(now)
  local T, jobs = C_TooltipInfo, {}
  if not T then return jobs end
  Book(now)
  for _, spell in ipairs(slow.spells) do
    if T.GetSpellByID then jobs[#jobs + 1] = { key = "spell:" .. spell, spell = spell, read = function() return T.GetSpellByID(spell) end } end
  end
  if not (T.GetTraitEntry and slow.tree) then return jobs end
  for _, n in ipairs(slow.tree.nodes) do
    local entry = n.entry
    if entry then
      for r = math.max(n.rank, 1), math.min(n.rank + 1, n.most) do
        jobs[#jobs + 1] = { key = "talent:" .. n.node .. ":" .. r, spell = n.spell, read = function() return T.GetTraitEntry(entry, r) end }
      end
    end
  end
  return jobs
end

local function Loaded(spell)
  local S = C_Spell
  if not (spell and S and S.IsSpellDataCached) or Try(S.IsSpellDataCached, spell) then return true end
  Try(S.RequestLoadSpellData, spell)
  return false
end

local function ReadSpells(now)
  if not spellsDue and #spellJobs == 0 and #spellLater == 0 then return end
  if InCombatLockdown() then return end
  if spellsDue and ns.ready and now >= spellAt then
    spellsDue, spellJobs, spellLater = false, SpellJobs(now), {}
  end
  if #spellJobs == 0 and #spellLater > 0 and now >= spellAt then spellJobs, spellLater = spellLater, {} end
  for _ = 1, PER_FRAME do
    local job = table.remove(spellJobs, 1)
    if not job then return end
    if Loaded(job.spell) or job.tries == TRIES then
      tipsNew[job.key] = Lines(Try(job.read)) or tipsNew[job.key]
    else
      job.tries = (job.tries or 0) + 1
      spellLater[#spellLater + 1] = job
      spellAt = now + 1
    end
  end
end

-- The tooltips the app asks for (its part "tips", M10-F21): a list of keys, of items a popup of the app showed and no
-- character has met. Each is asked of the game once a session, one a frame and never in a fight. An item the game has not
-- loaded is asked for and looked at again a second later, a few times at most. The first read only has the game load the
-- words of its effects ("Use: ..."), which come late: the one a second later is kept.
local asked, askedOnce = {}, {}
ns.receivers.tips = function(value)
  for _, key in ipairs(type(value) == "table" and value or {}) do
    local item = type(key) == "string" and #key <= 160 and tonumber(key:match("^item:(%d+)[%d:%-]*$"))
    if item and not askedOnce[key] then
      askedOnce[key] = true
      asked[#asked + 1] = { key = key, item = item, at = 0, tries = 0 }
    end
  end
end

local function ReadAsked(now)
  local job, T, I = asked[1], C_TooltipInfo, C_Item
  if not job or now < job.at or InCombatLockdown() then return end
  table.remove(asked, 1)
  if not T then return end
  if I and I.IsItemDataCachedByID and not Try(I.IsItemDataCachedByID, job.item) then
    Try(I.RequestLoadItemDataByID, job.item)
  else
    local plain = job.key == "item:" .. job.item
    local lines = Lines(Try(plain and T.GetItemByID or T.GetHyperlink, plain and job.item or job.key))
    if job.read then
      if lines then tipsNew[job.key] = lines end
      return
    end
    job.read = true
  end
  job.tries = job.tries + 1
  if job.tries <= TRIES then
    job.at = now + 1
    asked[#asked + 1] = job
  end
end

-- The talents taken, from the trees.
local function Talents(tree)
  if not tree then return nil end
  local taken = {}
  for _, n in ipairs(tree.nodes) do
    if n.rank > 0 then taken[#taken + 1] = { n.node, n.rank, n.spell } end
  end
  table.sort(taken, function(a, b) return a[1] < b[1] end)
  local points = Num(Try(UnitCharacterPoints, "player")) or 0
  return { free = points > 0 and points or tree.spare, t = taken }
end

-- The statistics of the character window, worked out by the game itself: its own list of categories
-- (PAPERDOLL_STATCATEGORIES) and, for each line, its own function, which writes the label and the value
-- on the row it is given. Here the row is a stand-in that only keeps what it is told. A line the game
-- hides is left out: one it writes nothing on, one whose showFunc says no, one at its hideAt value.
-- Then the resistances, which the window adds by itself. Nothing where the game has no such list.
local function Row()
  local got = {}
  -- Whatever else the game asks of the row is there, as something it can call or empty.
  local any
  any = setmetatable({}, { __call = function() end, __index = function() return any end })
  local function Text(key)
    return setmetatable({}, { __index = function(_, method)
      if method == "SetText" then return function(_, text) got[key] = text end end
      if method == "SetFormattedText" then return function(_, ...) got[key] = Ok(pcall(string.format, ...)) end end
      return any
    end })
  end
  return setmetatable({ Label = Text("label"), Value = Text("value") }, { __index = function() return any end }), got
end

local SCHOOLS = { { 6, "Arcane" }, { 2, "Fire" }, { 4, "Frost" }, { 3, "Nature" }, { 5, "Shadow" } }

local function Stats()
  if type(PAPERDOLL_STATCATEGORIES) ~= "table" or type(PAPERDOLL_STATINFO) ~= "table" then return nil end
  local out = {}
  for _, cat in ipairs(PAPERDOLL_STATCATEGORIES) do
    if type(cat) == "table" and cat.unit == "player" and type(cat.stats) == "table" then
      local rows = {}
      for _, stat in ipairs(cat.stats) do
        local info = type(stat) == "table" and PAPERDOLL_STATINFO[stat.stat]
        if type(info) == "table" and info.updateFunc and (not stat.showFunc or Try(stat.showFunc)) then
          local row, got = Row()
          pcall(info.updateFunc, row, "player")
          local label, value = got.label, got.value
          -- A value hidden from addons (in a fight): the statistics stay as they were.
          if IsSecret(label) or IsSecret(value) or IsSecret(rawget(row, "numericValue")) then return nil end
          label, value = Str(label), Str(value)
          if label and value then
            local colour, plain = value:match("^|c%x%x(%x%x%x%x%x%x)(.-)|r$")
            if plain then value, colour = plain, colour:lower() end
            local number = Num(rawget(row, "numericValue")) or tonumber((value:gsub("[%%,]", "")))
            if stat.hideAt == nil or number ~= stat.hideAt then
              rows[#rows + 1] = { (label:gsub(":%s*$", "")), value, colour }
            end
          end
        end
      end
      if #rows > 0 then out[#out + 1] = { Str(cat.categoryName) or "", rows } end
    end
  end
  local resist = {}
  for _, school in ipairs(SCHOOLS) do
    local _, total = Try(UnitResistance, "player", school[1])
    if IsSecret(total) then return nil end
    if Num(total) then resist[#resist + 1] = { Str(_G["SPELL_SCHOOL" .. school[1] .. "_CAP"]) or school[2], tostring(total) } end
  end
  if #resist > 0 then out[#out + 1] = { Str(RESISTANCE_LABEL) or "Resistances", resist } end
  return #out > 0 and out or nil
end

-- Recipes: the window of a profession lists all its recipes, learned or not, and each one learned
-- since the game tells as it happens. Kept in the saved sheet, so a window opened once is enough.
local known, seen, listed, cats -- spell -> true, profession -> true, spell -> true, category -> { name, order }
local scanDue, learned = false, {}
local recipes -- the piece as last made: made again only when a window was read or a recipe learned

local function ScanWindow()
  local T = C_TradeSkillUI
  if not (T and T.GetAllRecipeIDs) then return end
  -- Someone else's recipes, shown through a link or by an NPC, are not this character's.
  if Try(T.IsTradeSkillLinked) or Try(T.IsTradeSkillGuild) or Try(T.IsNPCCrafting) then return end
  local ids = Try(T.GetAllRecipeIDs)
  if type(ids) ~= "table" or #ids == 0 then return end
  local now, under, heads = {}, {}, 0
  for _, id in ipairs(ids) do
    local info = Try(T.GetRecipeInfo, id)
    -- A recipe not told learned or not is still loading: the window's next update has it.
    if type(info) ~= "table" or type(info.learned) ~= "boolean" or not Num(id) then return end
    now[id] = info.learned
    if Num(info.categoryID) and not under[info.categoryID] then heads = heads + 1 under[info.categoryID] = heads end
  end
  for id, yes in pairs(now) do known[id], listed[id] = yes or nil, true end
  -- The headings, in the window's order: the game's own where it gives one, else as they first came.
  for category, first in pairs(under) do
    local info = T.GetCategoryInfo and Try(T.GetCategoryInfo, category)
    local name = type(info) == "table" and Str(info.name)
    if name then cats[category] = { name, Num(info.uiOrder) or first } end
  end
  local base = Try(T.GetBaseProfessionInfo)
  if type(base) == "table" and Num(base.professionID) then seen[base.professionID] = true end
end

local function Recipes(s)
  if not known then
    known, seen, listed, cats = {}, {}, {}, {}
    local held = s.pieces.recipes and s.pieces.recipes.data
    held = type(held) == "table" and held or {}
    for _, id in ipairs(type(held.known) == "table" and held.known or {}) do known[id] = true end
    for _, id in ipairs(type(held.seen) == "table" and held.seen or {}) do seen[id] = true end
    for _, id in ipairs(type(held.listed) == "table" and held.listed or {}) do listed[id] = true end
    for _, c in ipairs(type(held.cats) == "table" and held.cats or {}) do
      if type(c) == "table" and Num(c[1]) and Str(c[2]) then cats[c[1]] = { c[2], Num(c[3]) or 0 } end
    end
  end
  if scanDue then scanDue, recipes = false, nil ScanWindow() end
  if #learned > 0 then
    for _, id in ipairs(learned) do known[id] = true end
    learned, recipes = {}, nil
  end
  if recipes then return recipes end
  local out = { known = {}, seen = {}, listed = {}, cats = {} }
  recipes = out
  for id in pairs(known) do out.known[#out.known + 1] = id end
  for id in pairs(seen) do out.seen[#out.seen + 1] = id end
  for id in pairs(listed) do out.listed[#out.listed + 1] = id end
  for id, c in pairs(cats) do out.cats[#out.cats + 1] = { id, c[1], c[2] } end
  table.sort(out.known)
  table.sort(out.seen)
  table.sort(out.listed)
  table.sort(out.cats, function(a, b) return a[1] < b[1] end)
  return out
end

-- Trainers: read once a visit, with every filter of the window on, then the filters set back (One for
-- All does the same on Forever, UI/TrainerSpells.lua). The game names no spell: a hidden tooltip does.
local trainers -- npc -> { n, c, s }
local trainersOut -- the piece as last made: made again only when a trainer was read
local read = {} -- npc -> { n, c, s }: the trainers read since the sheet last took them in
local trainerDue = false
local logged = {} -- npc -> true: the trainers already in this session of the log
local tip

local function ServiceSpell(i)
  tip = tip or CreateFrame("GameTooltip", "TwinmapForeverTrainerTip", nil, "GameTooltipTemplate")
  local id
  pcall(function()
    tip:SetOwner(UIParent, "ANCHOR_NONE")
    tip:SetTrainerService(i)
    id = select(2, tip:GetSpell())
    tip:Hide()
  end)
  return Num(id)
end

local FILTERS = { "available", "unavailable", "used" }

-- Beast Training (spell 5149) opens the hunter's own window of pet skills as a trainer's, with no trainer: the game still
-- calls the last NPC talked to "npc" (a flight master, a quest giver), and the costs are training points. A trainer's
-- window that opens within a few seconds of the spell is that one, and is not read (Finds.lua asks too).
local BEAST_TRAINING, beastAt = 5149, nil
function ns.BeastTraining() return beastAt ~= nil and GetTime() - beastAt < 5 end

local function ReadTrainer()
  if ns.BeastTraining() then return true end
  local guid = Str(Try(UnitGUID, "npc"))
  local npc = guid and tonumber(guid:match("^Creature%-%d+%-%d+%-%d+%-%d+%-(%d+)%-"))
  if not npc or (Num(Try(GetNumTrainerServices)) or 0) == 0 then return false end
  local on = {}
  for _, f in ipairs(FILTERS) do
    if not Try(GetTrainerServiceTypeFilter, f) and SetTrainerServiceTypeFilter and pcall(SetTrainerServiceTypeFilter, f, true) then on[#on + 1] = f end
  end
  local lines = {}
  for i = 1, Num(Try(GetNumTrainerServices)) or 0 do
    local name, _, kind = Try(GetTrainerServiceInfo, i)
    local spell = Str(name) and kind ~= "header" and ServiceSpell(i)
    if spell then
      local _, skill = Try(GetTrainerServiceSkillReq, i)
      lines[#lines + 1] = { spell, Num(Try(GetTrainerServiceCost, i)) or 0, Num(Try(GetTrainerServiceLevelReq, i)) or 0, tonumber(skill) or 0 }
    end
  end
  for _, f in ipairs(on) do pcall(SetTrainerServiceTypeFilter, f, false) end
  if #lines == 0 then return false end
  table.sort(lines, function(a, b) return a[1] < b[1] end)
  local _, class, classId = Try(UnitClass, "player")
  local trade = Try(IsTradeskillTrainer)
  read[npc] = { n = npc, c = not trade and Str(class) or nil, s = lines }
  -- The log (Log.lua), once a session for each trainer. Entry "trainer": the NPC, the class's number
  -- for a class trainer (0 for a profession), how its faction stands to the character (UnitReaction,
  -- 4 neutral to 8 exalted: a good standing lowers the costs), then a line: spell, copper, level, skill.
  if not logged[npc] and ns.Logging() then
    logged[npc] = true
    local standing = Num(Try(UnitReaction, "npc", "player")) or 0
    for _, l in ipairs(lines) do ns.Log("trainer", npc, trade and 0 or Num(classId) or 0, standing, l[1], l[2], l[3], l[4]) end
  end
  return true
end

local function Trainers(s)
  if not trainers then
    trainers = {}
    local held = s.pieces.trainers and s.pieces.trainers.data
    for _, t in ipairs(type(held) == "table" and held or {}) do
      if type(t) == "table" and Num(t.n) then trainers[t.n] = t end
    end
  end
  for npc, t in pairs(read) do trainers[npc], trainersOut = t, nil end
  read = {}
  if trainersOut then return trainersOut end
  trainersOut = {}
  for _, t in pairs(trainers) do trainersOut[#trainersOut + 1] = t end
  table.sort(trainersOut, function(a, b) return a.n < b.n end)
  return trainersOut
end

-- Flight points: a flight master's map lists every point of its continent, and those the character has are CURRENT
-- (where it stands) or REACHABLE; DISTANT is one not learned, or one learned on a network this master does not reach
-- (the rule Shortest Path Forever found on Forever, Transport/Taxi.lua). Read at each opening of the map, while it is
-- open, and kept in the saved sheet: away from a flight master the game does not tell them. None is ever forgotten:
-- a flight point is not unlearned.
local flights, taxiSeen, taxiOpen = nil, {}, false -- node -> true: known, and seen on the map since the sheet last read
local flightsOut -- the piece as last made: made again only when a point is new

local function ScanTaxi()
  local map = Num(Try(GetTaxiMapID))
  local nodes = map and C_TaxiMap and Try(C_TaxiMap.GetAllTaxiNodes, map)
  for _, node in ipairs(type(nodes) == "table" and nodes or {}) do
    local slot = type(node) == "table" and Num(node.slotIndex)
    local kind = slot and Try(TaxiNodeGetType, slot)
    if slot and Num(node.nodeID) and (kind == "CURRENT" or kind == "REACHABLE") then taxiSeen[node.nodeID] = true end
  end
end

local function Flights(s)
  if not flights then
    flights = {}
    local held = s.pieces.flights and s.pieces.flights.data
    for _, id in ipairs(type(held) == "table" and held or {}) do if Num(id) then flights[id] = true end end
  end
  if taxiOpen then ScanTaxi() end
  for id in pairs(taxiSeen) do
    if not flights[id] then flights[id], flightsOut = true, nil end
  end
  taxiSeen = {}
  if flightsOut then return flightsOut end
  flightsOut = {}
  for id in pairs(flights) do flightsOut[#flightsOut + 1] = id end
  table.sort(flightsOut)
  return flightsOut
end

-- The hearthstone and the ability that makes flights faster, for the app to plan a journey with. The second the stone
-- is ready at is worked out once for each use: worked out again every read it would wobble by a second.
local HEARTHSTONE, FASTER_FLIGHTS = 6948, 1225490
local stoneFrom, stoneReady -- the start of the cooldown last read, and the second of the server it ends at
local function Travel()
  local out = { bind = Str(Try(GetBindLocation)) }
  local count = Num(Try(C_Item and C_Item.GetItemCount or GetItemCount, HEARTHSTONE))
  if count and count > 0 then
    out.stone = 0
    local start, duration = Try(C_Container.GetItemCooldown, HEARTHSTONE)
    start, duration = Num(start), Num(duration)
    -- A second and a half is the global cooldown of a spell just cast, not the stone's.
    if start and duration and start > 0 and duration > 2 then
      if start ~= stoneFrom then
        local server = Num(Try(GetServerTime))
        stoneFrom, stoneReady = start, server and math.floor(server + start + duration - GetTime() + 0.5)
      end
      out.stone = stoneReady or 0
    end
  end
  if Try(IsPlayerSpell, FASTER_FLIGHTS) == true then out.fast = true end
  return out
end

-- The explored pieces of every zone of Azeroth's map (947), keyed as MapUtils keys them (reveal.lua): by their place
-- alone. Pieces shown only under the mouse are left out. Read again when the game says the exploring changed, and every
-- EXPLORE_AGAIN seconds: at login the game tells it late (OpenMap, design map-look.md). A read that finds nothing at all
-- is one made too early, and keeps what was read before.
local EXPLORE_AGAIN, AZEROTH, ZONE = 30, 947, 3
local zones, exploredOut, exploredAt = nil, nil, 0

local function Explored(now)
  if now < exploredAt or not (C_Map and C_MapExplorationInfo) then return exploredOut end
  exploredAt = now + EXPLORE_AGAIN
  if not zones then
    local list = Try(C_Map.GetMapChildrenInfo, AZEROTH, ZONE, true)
    if type(list) ~= "table" then return exploredOut end
    zones = {}
    for _, m in ipairs(list) do
      if type(m) == "table" and Num(m.mapID) then zones[#zones + 1] = m.mapID end
    end
  end
  local out, any = {}, false
  for _, map in ipairs(zones) do
    local here = {}
    local textures = Try(C_MapExplorationInfo.GetExploredMapTextures, map) -- nil where nothing is explored
    for _, t in ipairs(type(textures) == "table" and textures or {}) do
      if type(t) == "table" and Num(t.offsetX) and Num(t.offsetY) and t.isShownByMouseOver ~= true then
        here[#here + 1] = string.format("%d:%d", t.offsetX, t.offsetY)
      end
    end
    if #here > 0 then
      table.sort(here)
      out[tostring(map)], any = here, true
    end
  end
  if any then exploredOut = out end
  return exploredOut
end

-- The library books of Forever (39 lie about the world, each brought once to a librarian), by the quest of each: those
-- done, asked of the game when a quest is handed in and every LIBRARY_AGAIN seconds. One handed in stays so: at login the
-- game may tell its quests late, and what was read before is kept.
local LIBRARY_AGAIN = 60
local LIBRARY = { 78124, 78127, 78142, 78143, 78145, 78146, 78147, 78148, 78149, 79091, 79092, 79093, 79094, 79095, 79096, 79097, 79535, 79947, 79948,
  79949, 79950, 79951, 79952, 79953, 81947, 81949, 81952, 81953, 81954, 81955, 81956, 84395, 84396, 84397, 84398, 84399, 84400, 84401, 84402 }
local libraryOut, libraryAt = nil, 0

local function Library(s, now)
  if now < libraryAt then return libraryOut end
  libraryAt = now + LIBRARY_AGAIN
  local done, held, out = {}, s.pieces.library and s.pieces.library.data, {}
  for _, quest in ipairs(type(held) == "table" and held or {}) do done[quest] = true end
  for _, quest in ipairs(LIBRARY) do
    if done[quest] or Try(C_QuestLog and C_QuestLog.IsQuestFlaggedCompleted or IsQuestFlaggedCompleted, quest) == true then out[#out + 1] = quest end
  end
  if #out > 0 then libraryOut = out end
  return libraryOut
end

-- The character's auctions (C_AuctionHouse on Forever, in the game on 4 December 2026): the game asks for them itself when
-- the auction house opens and tells it with OWNED_AUCTIONS_UPDATED, often twice, the first time empty. Read at each one;
-- the house read last time is kept beside the others. Should none come 3 seconds after the opening, they are asked for once.
local auctionsDue, auctionsAt, askAt = false, 0, nil -- askAt: when to ask, if none came since the opening
local function Auctions(s)
  if not auctionsDue then return end -- nil: the saved piece stays as it is
  auctionsDue = false
  local list, hints = C_AuctionHouse and Try(C_AuctionHouse.GetOwnedAuctions), ns.HouseHints and ns.HouseHints()
  if type(list) ~= "table" or not hints or not (hints.nh or hints.side) then return end
  local a = {}
  for _, it in ipairs(list) do
    local item = type(it) == "table" and type(it.itemKey) == "table" and Num(it.itemKey.itemID)
    if item and Num(it.status) == 0 and Num(it.buyoutAmount) and Num(it.quantity) then
      local key = KeyOf(it.itemLink)
      a[#a + 1] = { Num(it.auctionID) or 0, item, it.quantity, it.buyoutAmount, Num(it.timeLeftSeconds) or 0, key ~= "item:" .. item and key or nil }
    end
  end
  local held, out = s.pieces.auctions, {}
  for house, read in pairs(held and type(held.data) == "table" and held.data or {}) do out[house] = read end
  out[hints.nh and "N" or hints.side] = { at = Num(Try(GetServerTime)) or 0, h = hints, a = a }
  return out
end

local bankOpen = false

-- The pieces as the game tells them now. The bank only while it is open: the game tells it no other time.
local function Read(s)
  local _, race = Try(UnitRace, "player")
  local _, class = Try(UnitClass, "player")
  local pieces = {
    who = { name = Key(), race = Str(race), class = Str(class), level = Num(Try(UnitLevel, "player")), sex = Num(Try(UnitSex, "player")) },
    money = Num(Try(GetMoney)),
    bags = Containers(BAGS),
    gear = Worn(),
  }
  pieces.shown = ns.Shown(pieces.gear)
  if bankOpen then pieces.bank = Containers(BANK) end
  local now = GetTime()
  if now >= slowAt then
    Book(now)
    slow.skills, slow.talents, slow.stats, slowAt = Skills(), Talents(slow.tree), Stats() or slow.stats, now + AGAIN
  end
  pieces.skills, pieces.spells, pieces.book, pieces.talents, pieces.stats = slow.skills, slow.spells, slow.book, slow.talents, slow.stats
  pieces.recipes = Recipes(s)
  pieces.trainers = Trainers(s)
  pieces.flights = Flights(s)
  pieces.travel = Travel()
  pieces.explored = Explored(now)
  pieces.library = Library(s, now)
  pieces.auctions = Auctions(s)
  pieces.run, pieces.runs = ns.Runs()
  return pieces
end

local function NewCode() return string.format("%04x%04x", math.random(0, 0xffff), math.random(0, 0xffff)) end

-- The saved sheet, made right if it is missing or not ours.
local function Saved()
  local s = TwinmapForeverSheet
  if type(s) ~= "table" or type(s.code) ~= "string" or not Num(s.rev) or type(s.pieces) ~= "table" then
    s = { code = NewCode(), rev = 0, pieces = {} }
    TwinmapForeverSheet = s
  end
  return s
end
ns.SavedSheet = Saved -- Runs.lua keeps its log there

-- A piece that changed takes the next revision.
local function Update(s)
  for name, data in pairs(Read(s)) do
    local held = s.pieces[name]
    if not held or not Same(held.data, data) then
      s.rev = s.rev + 1
      s.pieces[name] = { rev = s.rev, data = data }
    end
  end
end

-- The app's word: { [key] = { code, rev } }, what it holds of each character's sheet.
-- heard: an app told it in this session of the interface, not only the word saved from an earlier one.
local told, heard = {}, false
ns.receivers.sheet = function(value, _, again)
  told = type(value) == "table" and value or {}
  if not again then heard = true end
end

-- The tooltips the app does not hold yet: each one is kept with the revision it went out at, and goes out while the
-- app's revision is older. Once it holds them the piece is empty, and stays so. A sheet that changes while a long one is
-- on its way starts again (the app takes a section only whole), so at most BATCH bytes of tooltips go in one: the others
-- wait, and the next batch goes once the app holds this one. A tooltip whose lines changed waits to go again; one that waits
-- again because it did not fit (to an app that holds less than it was sent at, as at a login before the app's word comes)
-- keeps the revision it went out at, and needs no more sending once the app holds that.
local BATCH = 6000
local sizes = setmetatable({}, { __mode = "k" }) -- lines -> the length of their JSON, worked out once
-- key -> true: the tooltips the app may not hold yet, gathered from them all once a session and again when the app's
-- revision goes back (another code); the others are not looked at again.
local pending, pendingSince
local pruned = false

-- The keys of the items in the bags, the bank and the gear, as the sheet holds them.
local function Carried(s)
  local out = {}
  local function Add(item, key) if Num(item) then out[key or "item:" .. item] = true end end
  for _, name in ipairs({ "bags", "bank" }) do
    local p = s.pieces[name]
    for _, c in ipairs(p and type(p.data) == "table" and p.data or {}) do
      for _, it in ipairs(type(c) == "table" and type(c.s) == "table" and c.s or {}) do
        if type(it) == "table" then Add(it[2], it[4]) end
      end
    end
  end
  local g = s.pieces.gear
  for _, it in ipairs(g and type(g.data) == "table" and g.data or {}) do
    if type(it) == "table" then Add(it[2], it[5]) end
  end
  return out
end

local function Tips(s, since)
  s.tips = type(s.tips) == "table" and s.tips or {}
  -- Once a session, when the app has told what it holds: the tooltips of items no longer carried that it holds are
  -- dropped, so the saved sheet does not keep every item ever met. One met again is read again, and goes again.
  if since > 0 and not pruned then
    pruned = true
    local carried = Carried(s)
    for key, t in pairs(s.tips) do
      if type(key) == "string" and key:match("^item:") and not carried[key] and type(t) == "table" and not t.wait and (Num(t.at) or 0) <= since then
        s.tips[key], tipsHave[key] = nil, nil
      end
    end
  end
  for key, lines in pairs(tipsNew) do
    local t = s.tips[key]
    if type(t) ~= "table" or not Same(t.lines, lines) then
      s.tips[key] = { lines = lines, wait = true }
      if pending then pending[key] = true end
    end
    tipsHave[key] = true
  end
  tipsNew = {}
  if not pending or since < pendingSince then
    pending = {}
    for key in pairs(s.tips) do tipsHave[key], pending[key] = true, true end
  end
  pendingSince = since
  local out, size, going, waiting = {}, 0, {}, {}
  for key in pairs(pending) do
    local t = s.tips[key]
    -- One that waits again after it went out once is held already if the app holds what it went out with.
    if type(t) == "table" and t.wait and Num(t.at) and t.at <= since then t.wait = nil end
    if type(t) ~= "table" then pending[key] = nil
    elseif t.wait then waiting[#waiting + 1] = key
    elseif Num(t.at) and t.at > since then going[#going + 1] = key
    else pending[key] = nil end -- the app holds it
  end
  local function Take(key)
    local lines = s.tips[key].lines
    sizes[lines] = sizes[lines] or #ns.Json(lines)
    local n = sizes[lines]
    if size > 0 and size + n > BATCH then return false end
    size, out[key] = size + n, s.tips[key].lines
    return true
  end
  table.sort(going, function(a, b) return s.tips[a].at < s.tips[b].at or (s.tips[a].at == s.tips[b].at and a < b) end)
  for _, key in ipairs(going) do
    if not Take(key) then s.tips[key].wait = true end
  end
  if #going == 0 then
    table.sort(waiting)
    for _, key in ipairs(waiting) do
      if not Take(key) then break end
      s.tips[key].at, s.tips[key].wait = s.rev + 1, nil
    end
  end
  local held = s.pieces.tips
  if not held or not Same(held.data, out) then
    s.rev = s.rev + 1
    s.pieces.tips = { rev = s.rev, data = out }
  end
end

-- The sheet goes to the strip only when it changed, when the strip asks for everything again (it forgets its last
-- text), or when it is due again: every half minute, as every section (REFRESH in Strip.lua), so a block missed is
-- sent again; every QUIET seconds while no app has told its word in this session and the inbox reads, as when no app
-- is open: one that opens asks for everything (Inbox.lua, receivers.sync) and tells its word, and from then on it is
-- every half minute again. In between the strip writes no JSON of it.
local SECTION = { name = "sheet", period = 2 }
local REFRESH, QUIET = 30, 300
local built -- the sheet last given to the strip

local function Build()
  local key = ns.ready and Key()
  if not key then return end
  local s = Saved()
  Update(s)
  local word = told[key]
  local since = 0
  if type(word) == "table" and word.code == s.code and Num(word.rev) then
    if word.rev > s.rev then
      -- The app has more than this sheet remembers: everything again, past the app's revision.
      s.rev = word.rev + 1
      for _, piece in pairs(s.pieces) do piece.rev = s.rev end
    else
      since = word.rev
    end
  end
  Tips(s, since)
  if s.rev <= since then return end
  SECTION.refresh = not heard and ns.signal == "reading" and QUIET or REFRESH
  if built and built.key == key and built.code == s.code and built.rev == s.rev and built.since == since then
    if SECTION.json and GetTime() < (SECTION.sentAt or 0) + SECTION.refresh then return end
    return built.sheet
  end
  local p = {}
  for name, piece in pairs(s.pieces) do
    if piece.rev > since then p[name] = piece.data end
  end
  built = { key = key, code = s.code, rev = s.rev, since = since, sheet = { key = key, code = s.code, rev = s.rev, p = p } }
  return built.sheet
end
SECTION.build = Build

local frame = CreateFrame("Frame")
frame:RegisterEvent("BANKFRAME_OPENED")
frame:RegisterEvent("BANKFRAME_CLOSED")
frame:RegisterEvent("TRAINER_SHOW")
frame:RegisterEvent("TRAINER_CLOSED")
frame:RegisterEvent("TAXIMAP_OPENED")
frame:RegisterEvent("TAXIMAP_CLOSED")
frame:RegisterEvent("UNIT_SPELLCAST_SENT")
frame:RegisterEvent("UNIT_SPELLCAST_SUCCEEDED")
for _, event in ipairs({ "SPELLS_CHANGED", "LEARNED_SPELL_IN_TAB", "SKILL_LINES_CHANGED", "CHAT_MSG_SKILL", "TRAIT_CONFIG_UPDATED",
  "CHARACTER_POINTS_CHANGED", "PLAYER_LEVEL_UP", "PLAYER_EQUIPMENT_CHANGED", "TRADE_SKILL_SHOW", "TRADE_SKILL_LIST_UPDATE", "TRADE_SKILL_DATA_SOURCE_CHANGED", "NEW_RECIPE_LEARNED", "TAXI_NODE_STATUS_CHANGED", "QUEST_TURNED_IN", "MAP_EXPLORATION_UPDATED", "AUCTION_HOUSE_SHOW", "OWNED_AUCTIONS_UPDATED" }) do
  pcall(frame.RegisterEvent, frame, event) -- one the game does not have is left out
end
-- A trainer's window is read on its own clock, not the strip's: paused, the strip takes no sheet, and
-- the log (Log.lua) still has the trainer. The window may still be empty when it opens: read again,
-- twice a second, until it is not.
local trainerAt = 0
frame:SetScript("OnUpdate", function()
  if not (trainerDue or spellsDue or askAt or #spellJobs > 0 or #spellLater > 0 or #asked > 0) then return end -- nothing to read: the game is not asked
  local now = GetTime()
  if askAt and now >= askAt then
    if auctionsAt < askAt - 3 and C_AuctionHouse and C_AuctionHouse.QueryOwnedAuctions then pcall(C_AuctionHouse.QueryOwnedAuctions, {}) end
    askAt = nil
  end
  ReadSpells(now)
  ReadAsked(now)
  if not trainerDue then return end
  if now < trainerAt then return end
  trainerAt = now + 0.5
  if ReadTrainer() then trainerDue = false end
end)
frame:SetScript("OnEvent", function(_, event, recipe, ...)
  if event == "UNIT_SPELLCAST_SENT" or event == "UNIT_SPELLCAST_SUCCEEDED" then
    -- The player's casts only: SENT says (unit, target, cast, spell), SUCCEEDED (unit, cast, spell).
    if recipe == "player" and Num(select(event == "UNIT_SPELLCAST_SENT" and 3 or 2, ...)) == BEAST_TRAINING then beastAt = GetTime() end
  elseif event == "OWNED_AUCTIONS_UPDATED" then
    auctionsDue, auctionsAt = true, GetTime()
  elseif event == "AUCTION_HOUSE_SHOW" then
    askAt = GetTime() + 3
  elseif event == "MAP_EXPLORATION_UPDATED" then
    exploredAt = 0
  elseif event == "QUEST_TURNED_IN" then
    libraryAt = 0
  elseif event == "BANKFRAME_OPENED" or event == "BANKFRAME_CLOSED" then
    bankOpen = event == "BANKFRAME_OPENED"
  elseif event == "TAXIMAP_OPENED" or event == "TAXIMAP_CLOSED" or event == "TAXI_NODE_STATUS_CHANGED" then
    -- Read at once too: a player who picks a flight at once has closed the map before the sheet reads it.
    -- A status that changes away from a flight master (a new zone, a reload) tells of no map.
    if event ~= "TAXI_NODE_STATUS_CHANGED" then taxiOpen = event == "TAXIMAP_OPENED" end
    if taxiOpen then ScanTaxi() end
  elseif event == "TRAINER_SHOW" or event == "TRAINER_CLOSED" then
    trainerDue = event == "TRAINER_SHOW"
  elseif event == "NEW_RECIPE_LEARNED" then
    if Num(recipe) then learned[#learned + 1] = recipe end
  elseif event:match("^TRADE_SKILL") then
    scanDue = true
  elseif event == "CHAT_MSG_SKILL" or event == "SKILL_LINES_CHANGED" then
    -- A skill's rank changes no tooltip of a spell or a talent: the skills are read again, nothing more.
    slowAt = 0
  else
    -- The book, the talents, the level or what is worn changed: read again, and the tooltips a little later, once.
    slowAt, bookAt, spellsDue, spellAt = 0, nil, true, GetTime() + 2
  end
end)

ns.sections[#ns.sections + 1] = SECTION
