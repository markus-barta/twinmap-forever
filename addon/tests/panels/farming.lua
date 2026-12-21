-- 2. A farming session: gold an hour, what was looted, the best places. And the same as a feed, one line.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end
local me, why = api.Register("MyFarm", { title = "My Farm" })
if not me then return print(why) end

local session = { since = GetTime() - 5400, copper = 276750, kills = 412, loot = {} }
for i = 1, 40 do session.loot[i] = { item = 4305 + i, count = 41 - i, copper = 9250 - i * 120 } end
local function Hourly() return math.floor(session.copper / (GetTime() - session.since) * 3600) end

local panel = me:Panel("session", {
  title = "Farming",
  build = function()
    local loot = {}
    for i, l in ipairs(session.loot) do loot[i] = { key = l.item, what = { item = l.item }, count = l.count, value = { money = l.copper } } end
    return {
      { type = "stats", items = {
        { label = "Session", value = { since = session.since } },
        { label = "Gold", value = { rate = { money = Hourly() }, per = "hour" }, tone = "accent", note = "best 22g" },
        { label = "Looted", value = { money = session.copper } },
        { label = "Kills", value = { rate = session.kills, per = "hour" } },
      } },
      { type = "list", key = "loot", title = "Loot", rows = loot, empty = "Nothing looted yet." },
      { type = "table", key = "spots", title = "Best places", columns = { { title = "Place" }, { title = "An hour" }, { title = "Time there" } }, rows = {
        { key = "a", cells = { { place = { map = 1417, x = 0.462, y = 0.471 }, text = "Boulder'gor" }, { money = 221000 }, { seconds = 3600 } } },
        { key = "b", cells = { { place = { map = 1424, x = 0.31, y = 0.60 } }, { money = 184500 }, { seconds = 5400 } }, tone = "dim" },
      } },
    }
  end,
})
me:Feed("hourly", { title = "Gold an hour", read = function() return { value = { rate = { money = Hourly() }, per = "hour" }, lines = { "412 kills", { money = session.copper } } } end })

function CRAFTED() session.loot[3].count, session.copper = session.loot[3].count + 1, session.copper + 250 panel:Changed() end
