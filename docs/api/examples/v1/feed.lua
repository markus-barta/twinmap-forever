-- Two feeds: one with all it may have, one with a value alone. Examples of a version that is out are never changed.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end

local me, why = api.Register("MyFeed")
if not me then return print(why) end

local gold = 0
local feed = me:Feed("gold-hour", {
  title = "Gold an hour",
  about = "What this session brings in.",
  read = function()
    return {
      value = { rate = { money = gold }, per = "hour" },
      note = "since the last /reload",
      tone = gold < 10000 and "warn",
      lines = { "Best: Elwynn Forest", { money = 52000 }, { since = GetTime() - 600 } },
    }
  end,
})

local count = me:Feed("count", {
  title = "Things",
  read = function() return { value = 12 } end,
})

gold = 8400
feed:Changed()
count:Changed()
