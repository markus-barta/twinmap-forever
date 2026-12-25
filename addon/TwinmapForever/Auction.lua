-- The scan of the auction house, for the Chinese servers alone: Blizzard tells their prices to nobody, so the players
-- who said yes in Twinmap collect them. When the auction house opens, an empty search is asked and every page of it read:
-- the game gives a row for each kind of item, with its lowest price and how many are on sale. It reads and nothing else:
-- it buys, sells and posts nothing, and no name of anyone is in what it keeps.
--
-- The yes comes from the app (the part "scan" of the inbox, kept with the rest of it, as "log" is). Without it, or out of
-- China, nothing is asked, and at a no what was kept is thrown away.
--
-- The last whole scan of each house is kept in the saved settings, TwinmapForeverDB.scans, by house:
--   { at = the second of the server it ended at, pages = how many it had, text = the JSON the app reads }
--   text: {"scan":1,"v":"version of the addon","at":seconds,"region":"CN","rs":"ruleset, in the game's language","side":"A","items":"..."}
--   side: "A", "H", or "N" for the neutral house. rs is left out when the game does not tell it.
--   items: "6567 0:100,3 12718:250,2;2589 0:12,400": an item, then each kind of it as bonus:lowest price in copper,how many.
--   Bonus 0 is the item alone; with the item's number the others make the key of the server's prices ("6567:12718").
local _, ns = ...

local AGAIN = 15 * 60       -- seconds from the end of a scan to the next one of the same house
local DELAY = 3             -- seconds from the opening: the favorites the game searches by itself come first
local WAIT = 30             -- seconds without a page: given up
local ROWS_A_FRAME = 100    -- rows read, or kinds written, in one frame at most: 0.4 ms (500 took 2 in the game, 23 December 2026)
local LARGEST = 1000000     -- bytes of all the scans kept: past them the oldest goes
local EMPTY = { searchString = "", sorts = {}, filters = {}, itemClassFilters = {} }
local LIST = { "AUCTION_HOUSE_BROWSE_RESULTS_UPDATED", "AUCTION_HOUSE_BROWSE_RESULTS_ADDED", "AUCTION_HOUSE_BROWSE_FAILURE" }

local Try, Num, Str = ns.Try, ns.Num, ns.Str

local run    -- the scan under way
local mine   -- a request of ours is being sent, not one of the player
local held   -- the game's list, while it does not hear the results
local line   -- the text under the auction house
local hooked

local function Agreed()
  local inbox = ns.db and ns.db.inbox
  return type(inbox) == "table" and type(inbox.parts) == "table" and inbox.parts.scan == true
end
local function InChina() return Str(Try(GetCurrentRegionName)) == "CN" end

-- The game's list shows the results of whoever asks. While ours come it does not hear them, and stays as it was. It hears
-- again when the player searches or closes the house, not when the scan ends: looking at an item makes the game tell the
-- results again, and the list would fill with all of ours.
local function Still(on)
  if on == (held ~= nil) then return end
  local list = held or AuctionHouseFrame and AuctionHouseFrame.BrowseResultsFrame
  if not list then return end
  for _, event in ipairs(LIST) do
    if on then list:UnregisterEvent(event) else list:RegisterEvent(event) end
  end
  held = on and list or nil
end

local function Line(text)
  if not line then
    if not (text and AuctionHouseFrame) then return end
    line = AuctionHouseFrame:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    line:SetPoint("TOPRIGHT", AuctionHouseFrame, "BOTTOMRIGHT", -8, -8)
  end
  line:SetText(text or "")
end

local function Stop()
  run = nil
  Line()
end

-- The bonus of a kind, as the server's prices tell it, from the suffix of the search (AuctionBonus.lua). nil for a suffix
-- not known: its row is left out, because under the item alone it would give the item a price that is not its own.
local others -- by item, its bonuses where they are not the usual ones
local function BonusOf(item, suffix)
  if suffix == 0 then return 0 end
  if not others then
    others = {}
    for items, bonuses in pairs(ns.AUCTION_BONUS_OF) do
      for id in items:gmatch("%d+") do others[tonumber(id)] = bonuses end
    end
  end
  return others[item] and others[item][suffix] or ns.AUCTION_BONUS[suffix]
end

local function Row(r, row)
  local key = type(row) == "table" and row.itemKey
  local item = type(key) == "table" and Num(key.itemID)
  local price, count = item and Num(row.minPrice), item and Num(row.totalQuantity)
  local bonus = item and BonusOf(item, Num(key.itemSuffix) or 0)
  if not (price and count and bonus) or price <= 0 or count <= 0 then return end
  local prices, counts = r.prices[item], r.counts[item]
  if not prices then
    prices, counts = {}, {}
    r.prices[item], r.counts[item] = prices, counts
  end
  prices[bonus] = math.min(prices[bonus] or price, price)
  counts[bonus] = (counts[bonus] or 0) + count
end

-- What tells the house, as in the text: the side and the ruleset. The ruleset is a word of the game's, never anything else.
local function House()
  local hints = ns.HouseHints()
  local side = hints.nh and "N" or hints.side
  local rs = hints.rs
  if rs and (#rs > 64 or rs:find('[%c"\\]')) then rs = nil end
  return side, rs, side and side .. (rs and " " .. rs or "")
end

local function Keep(r, items)
  local _, rs = House()
  rs = r.rs or rs
  local house, at, scans = r.side .. (rs and " " .. rs or ""), GetServerTime(), type(ns.db.scans) == "table" and ns.db.scans or {}
  scans[house] = { at = at, pages = r.pages, text = ('{"scan":1,"v":"%s","at":%.0f,"region":"%s",%s"side":"%s","items":"%s"}'):format(
    ns.VERSION, at, Str(Try(GetCurrentRegionName)) or "", rs and '"rs":"' .. rs .. '",' or "", r.side, items) }
  ns.db.scans = scans
  while true do
    local total, oldest = 0, nil
    for name, scan in pairs(scans) do
      total = total + #scan.text
      if name ~= house and (not oldest or scan.at < scans[oldest].at) then oldest = name end
    end
    if total <= LARGEST or not oldest then return end
    scans[oldest] = nil
  end
end

-- The work of a scan, in a coroutine: ROWS_A_FRAME rows a frame as the pages come, then the text written the same way.
local function Work(r)
  local n = 0
  local function Pause()
    n = n + 1
    if n % ROWS_A_FRAME == 0 then coroutine.yield() end
  end
  while true do
    local page = table.remove(r.queue, 1)
    if page then
      for _, row in ipairs(page) do
        Row(r, row)
        Pause()
      end
    elseif r.full then break
    else coroutine.yield() end
  end
  local out, part = {}, {}
  for item, prices in pairs(r.prices) do
    local kinds = { tostring(item) }
    for bonus, price in pairs(prices) do
      kinds[#kinds + 1] = ("%d:%.0f,%.0f"):format(bonus, price, r.counts[item][bonus])
      Pause()
    end
    part[#part + 1] = table.concat(kinds, " ")
    if #part == 500 then out[#out + 1], part = table.concat(part, ";"), {} end
  end
  if #part > 0 then out[#out + 1] = table.concat(part, ";") end
  coroutine.yield()
  if #out > 0 then Keep(r, table.concat(out, ";")) end
end

-- The search, then each page after it, asked when the game takes a request: it holds the player's own the same way.
local function Ask(r)
  local first = r.pages == 0
  if first then
    Still(true)
    Line(ns.L["auction.reading"])
  end
  mine = true
  local ok = pcall(first and C_AuctionHouse.SendBrowseQuery or C_AuctionHouse.RequestMoreBrowseResults, first and EMPTY or nil)
  mine = false
  r.asked = true
  if not ok then Stop() end
end

local function Page(r, rows)
  r.queue[#r.queue + 1] = rows
  r.pages, r.asked, r.since = r.pages + 1, false, GetTime()
  r.full = C_AuctionHouse.HasFullBrowseResults()
  if r.before and not r.full then
    Line(ns.T("auction.readingPercent", { percent = math.min(99, math.floor(r.pages / r.before * 100)) }))
  end
end

-- Every row is here. A house that ends within its first page is believed only after a while: the short list may be the answer
-- to the favorites, come late, and ours is then told after it.
local function Whole(r) return r.full and (r.pages > 1 or GetTime() - r.since >= DELAY) end

local function Tick()
  local r, now = run, GetTime()
  if not r or now < r.start or r.full and not Whole(r) then return end
  if not r.full then
    if now - r.since > WAIT then return Stop() end
    if not r.asked and C_AuctionHouse.IsThrottledMessageSystemReady() then Ask(r) end
    if run ~= r then return end
  end
  local ok = coroutine.resume(r.work, r)
  if not ok then return Stop() end
  if coroutine.status(r.work) == "dead" then
    run = nil
    if r.open then Line(ns.L["auction.read"]) end
  end
end

-- A search that is not ours, seen as it leaves. It goes before ours: the scan stops, keeps nothing and starts again the next
-- time the house opens. Before ours has left, the favorites are the game's own search at the opening: ours waits for them.
-- ponytail: an addon that took these functions for itself before this hook is not seen, and its search would leave the
-- scan short. The server throws away a scan with too few items; count the rows at the end if that happens.
local function Searched(favorites)
  if mine then return end
  Still(false)
  if not run then return Line() end
  if Whole(run) then return end -- all of ours is here: what is left is only writing it
  if run.pages == 0 and not run.asked then
    if favorites then run.start = GetTime() + DELAY run.since = run.start else Stop() end
    return
  end
  Stop()
  print(ns.L["auction.stopped"])
end

local function Opened()
  if run or not (C_AuctionHouse and Agreed() and InChina()) then return end
  local side, rs, house = House()
  if not side then return end
  local last = type(ns.db.scans) == "table" and ns.db.scans[house]
  local ago = last and GetServerTime() - last.at
  if ago and ago >= 0 and ago < AGAIN then return end
  if not hooked then
    hooked = true
    hooksecurefunc(C_AuctionHouse, "SendBrowseQuery", function() Searched() end)
    hooksecurefunc(C_AuctionHouse, "SearchForItemKeys", function() Searched() end)
    hooksecurefunc(C_AuctionHouse, "SearchForFavorites", function() Searched(true) end)
  end
  local start = GetTime() + DELAY
  run = { open = true, side = side, rs = rs, before = last and last.pages, start = start, since = start, pages = 0, queue = {}, prices = {}, counts = {},
    work = coroutine.create(Work) }
end

-- A no, or a yes never heard: a scan under way stops, and nothing stays in the saved settings.
ns.receivers.scan = function()
  if Agreed() then return end
  if run then Stop() end
  if ns.db then ns.db.scans = nil end
end

local frame = CreateFrame("Frame")
for _, event in ipairs({ "AUCTION_HOUSE_SHOW", "AUCTION_HOUSE_CLOSED", "AUCTION_HOUSE_THROTTLED_MESSAGE_DROPPED", unpack(LIST) }) do pcall(frame.RegisterEvent, frame, event) end
frame:SetScript("OnUpdate", Tick)
frame:SetScript("OnEvent", function(_, event, rows)
  if event == "AUCTION_HOUSE_SHOW" then return Opened() end
  if event == "AUCTION_HOUSE_CLOSED" then
    Still(false)
    Line()
    if run and Whole(run) then run.open = false else run = nil end
    return
  end
  local r = run
  if not r or Whole(r) or not (r.asked or r.pages > 0) then return end
  if event == "AUCTION_HOUSE_BROWSE_RESULTS_UPDATED" then
    -- A list told from its start. Past our first page it is ours told again, because an item was looked at: nothing to do.
    -- Until then it may be the first that is really ours, and is read in place of the one before.
    if r.pages > 1 then return end
    r.pages, r.queue, r.prices, r.counts = 0, {}, {}, {}
    r.work = coroutine.create(Work)
    Page(r, C_AuctionHouse.GetBrowseResults())
  elseif event == "AUCTION_HOUSE_BROWSE_RESULTS_ADDED" then
    -- Every page counts, also one the game's list asked for because the player got to its end.
    if r.pages > 0 and type(rows) == "table" then Page(r, rows) end
  else
    r.asked = false -- refused or dropped: asked again
  end
end)
