-- The friends online in Forever, for the app's panel: those of the game and those of Battle.net who play it now.
-- Section "friends": { list = { { n = the character's name, c = class token, v = level, z = zone, s = "A" away or "B" busy }, ... } },
-- by name. Never who they are: no BattleTag, no real name, no note, and nothing of who is offline or in another game.
-- Read and sent only while a workspace of the app has the panel (its part "friends"), and out of a fight. The game tells
-- where a friend is only when asked: once a minute.
local _, ns = ...

local Try, Num, Str = ns.Try, ns.Num, ns.Str
local ASK_EVERY, LOOK_EVERY = 60, 30 -- seconds
local A_FRAME = 20 -- friends read in one frame

local wanted, dirty, askAt, lookAt = false, true, 0, 0
ns.receivers.friends = function(value) wanted, dirty = value == true, true end

-- The token of a class by its name in the game's language: a friend of the game has only the name.
local tokens
local function Token(name)
  if not tokens then
    tokens = {}
    for _, names in ipairs({ LOCALIZED_CLASS_NAMES_MALE or {}, LOCALIZED_CLASS_NAMES_FEMALE or {} }) do
      for token, word in pairs(names) do tokens[word] = token end
    end
  end
  return name and tokens[name]
end

-- Kept by name: a friend of both kinds is one. away and busy as the game tells them, each true or not.
local function Add(all, name, class, level, zone, away, busy)
  name = Str(name)
  if not name or name == "" then return end
  zone, level = Str(zone), Num(level)
  -- Forever's names have two parts: with a space, wherever the game puts a hyphen.
  name = name:gsub("%-", " ")
  all[name] = { n = name, c = Str(class), v = level and level > 0 and level or nil, z = zone ~= "" and zone or nil, s = busy == true and "B" or away == true and "A" or nil }
end

local function Build()
  local now = GetTime()
  if now >= askAt then
    askAt = now + ASK_EVERY
    Try(C_FriendList and C_FriendList.ShowFriends) -- answered by FRIENDLIST_UPDATE
  end
  dirty, lookAt = false, now + LOOK_EVERY
  local all, list = {}, {}
  for i = 1, Num(Try(BNGetNumFriends)) or 0 do
    local account = Try(C_BattleNet and C_BattleNet.GetFriendAccountInfo, i)
    local g = type(account) == "table" and account.gameAccountInfo
    if type(g) == "table" and g.isOnline == true and g.clientProgram == (BNET_CLIENT_WOW or "WoW") and (g.wowProjectID == nil or g.wowProjectID == WOW_PROJECT_ID) then
      Add(all, g.characterName, g.classFilename, g.characterLevel, g.areaName, g.isGameAFK or account.isAFK, g.isGameBusy or account.isDND)
    end
    if i % A_FRAME == 0 then coroutine.yield() end
  end
  for i = 1, Num(Try(C_FriendList and C_FriendList.GetNumOnlineFriends)) or 0 do -- the game lists those online first
    local f = Try(C_FriendList.GetFriendInfoByIndex, i)
    if type(f) == "table" and f.connected == true then Add(all, f.name, Token(Str(f.className)), f.level, f.area, f.afk, f.dnd) end
    if i % A_FRAME == 0 then coroutine.yield() end
  end
  for _, friend in pairs(all) do list[#list + 1] = friend end
  table.sort(list, function(a, b) return a.n < b.n end)
  return { list = list }
end

local frame = CreateFrame("Frame")
for _, event in ipairs({ "FRIENDLIST_UPDATE", "BN_FRIEND_INFO_CHANGED", "BN_FRIEND_ACCOUNT_ONLINE", "BN_FRIEND_ACCOUNT_OFFLINE", "BN_FRIEND_LIST_SIZE_CHANGED", "BN_CONNECTED", "BN_DISCONNECTED" }) do
  pcall(frame.RegisterEvent, frame, event) -- not every game has every event
end
frame:SetScript("OnEvent", function() dirty = true end)

local section = { name = "friends", period = 2, build = Build, spread = true }
-- Nothing changed and not due: no list is read. s.json is nil when the app asked for everything again (ns.ResendAll).
section.idle = function() return not wanted or not (dirty or section.json == nil or GetTime() >= lookAt) end
ns.sections[#ns.sections + 1] = section
