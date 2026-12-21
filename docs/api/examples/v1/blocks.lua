-- Every block of v1 with every field it may have. Examples of a version that is out are never changed.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end

local me, why = api.Register("MyBlocks", { title = "My Blocks" })
if not me then return print(why) end

local panel = me:Panel("all", {
  title = "Every block",
  about = "Each block of v1 with each of its fields.",
  empty = "Nothing to show.",
  build = function()
    local low = true
    return {
      { type = "heading", text = "A heading" },
      { type = "text", text = "A text of two lines.\nThe second line.", tone = "accent" },
      { type = "stats", items = {
        { label = "Gold", value = { money = 123456 }, note = "in the bags", tone = "good" },
        { label = "Kills", value = 42 },
        { label = "Left", value = "a text", tone = low and "bad" },
      } },
      { type = "progress", what = "Bags", progress = { 12, 16 }, note = "4 free", tone = "warn" },
      { type = "progress", what = { spell = 2259, text = "Alchemy" }, progress = { from = GetTime() - 1, ends = GetTime() + 2 } },
      { type = "list", key = "rows", title = "A list", empty = "Nothing in it.", rows = {
        { key = 2589, what = { item = 2589, text = "Linen Cloth" }, count = 20, value = { money = 260 }, note = "a note", tone = "good", group = "Cloth" },
        { key = "wool", what = { item = 2592 }, count = 3, progress = { 3, 10 }, tone = "bad", group = "Cloth" },
        { key = "cast", what = "A cast", progress = { from = GetTime(), ends = GetTime() + 3 } },
        { key = "done", what = "A text row", done = true, tone = "dim" },
        { key = "there", what = "A row with a place", place = { map = 1429, x = 0.42, y = 0.65 }, tone = not low and "good" },
      } },
      { type = "list", key = "none", rows = {}, empty = "An empty list says this." },
      { type = "table", key = "grid", title = "A table", empty = "Nothing in it.",
        columns = { { title = "Name" }, { title = "Count" }, { title = "Worth" } }, rows = {
          { key = 1, cells = { "Copper Ore", 12, { money = 300 } }, tone = "warn" },
          { key = 2, cells = { { item = 2771, text = "Tin Ore" }, 3, { money = 450 } } },
        } },
      -- A type this Twinmap does not have: the fallback is drawn in its place.
      { type = "not-in-v1", key = "later", fallback = { type = "text", text = "Drawn instead of a block of a later version." } },
    }
  end,
})
panel:Changed()
