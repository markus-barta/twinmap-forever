-- Groups the player folds with a click on their title, of blocks of any kind. Examples of a version that is out are never changed.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end

local me, why = api.Register("MyFarm")
if not me then return print(why) end

local panel = me:Panel("farm", {
  title = "Farming",
  build = function()
    return {
      { type = "text", text = "In Tanaris" }, -- above the first group: always there
      { type = "heading", key = "now", text = "This session", fold = true },
      { type = "stats", items = { { label = "Looted", value = { money = 1204500 } } } },
      { type = "progress", what = "Bags", progress = { 61, 80 } },
      { type = "heading", key = "past", text = "Past sessions", fold = true },
      { type = "table", key = "runs", columns = { { title = "Zone" }, { title = "Gold" } }, rows = {
        { key = 1, cells = { "Felwood", { money = 982000 } } },
        { key = 2, cells = { "Tanaris", { money = 611000 } } },
      } },
      { type = "heading", text = "Tips" }, -- no fold: ends the group above, and does not fold
      { type = "text", text = "Dunemaul Compound is quiet at night." },
    }
  end,
})
