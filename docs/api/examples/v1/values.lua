-- Every value of v1, in a list. Examples of a version that is out are never changed.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end

local me, why = api.Register("MyValues")
if not me then return print(why) end

local VALUES = {
  { "A text", "Some words" },
  { "A number", 1234.5 },
  { "An item", { item = 2589 } },
  { "An item and its name", { item = 2589, text = "Linen Cloth" } },
  { "A spell", { spell = 3273, text = "First Aid" } },
  { "A quest", { quest = 33, text = "Wolves Across the Border" } },
  { "An NPC", { npc = 5511, text = "Therum Deepforge" } },
  { "An object", { object = 1731, text = "Copper Vein" } },
  { "Money", { money = 48200 } },
  { "A percent", { percent = 87.5 } },
  { "A length of time", { seconds = 95 } },
  { "Counting down", { ends = GetTime() + 95 } },
  { "Counting up", { since = GetTime() - 30 } },
  { "Money an hour", { rate = { money = 184500 }, per = "hour" } },
  { "Kills a minute", { rate = 3.5, per = "minute" } },
  { "A place", { place = { map = 1453, x = 0.568, y = 0.162 }, text = "Stormwind" } },
  { "A class", { class = "PRIEST" } },
}

local panel = me:Panel("values", {
  title = "Every value",
  build = function()
    local rows = {}
    for i, v in ipairs(VALUES) do
      rows[i] = { key = i, what = v[1], value = v[2] }
    end
    return {
      { type = "list", key = "values", rows = rows },
      { type = "stats", items = { { label = "An item", value = { item = 2589 } }, { label = "A rate", value = { rate = { percent = 2 }, per = "day" } } } },
      { type = "table", key = "cells", columns = { { title = "What" }, { title = "Value" } }, rows = {
        { key = "money", cells = { "Money", { money = 99 } } },
        { key = "time", cells = { { npc = 6, text = "Kobold Vermin" }, { ends = GetTime() + 300 } } },
      } },
    }
  end,
})
panel:Changed()
