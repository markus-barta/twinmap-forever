-- 1. A crafting queue: what is left to make, what it needs, how long the cast on now takes.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end
local me, why = api.Register("MyCrafter")
if not me then return print(why) end

local queue = {
  { id = 1, item = 2862, name = "Rough Sharpening Stone", want = 20, made = 8, skill = "Blacksmithing" },
  { id = 2, item = 2851, name = "Copper Chain Belt", want = 5, made = 0, skill = "Blacksmithing", missing = "10 Copper Bar" },
  { id = 3, item = 2996, name = "Bolt of Linen Cloth", want = 12, made = 12, skill = "Tailoring" },
}
local needs = { { item = 2835, have = 14, want = 24 }, { item = 2840, have = 20, want = 30, cost = 95 }, { item = 2589, have = 24, want = 24 } }
local cast = { from = GetTime() - 1, ends = GetTime() + 2 }

local panel = me:Panel("queue", {
  title = "Crafting queue",
  about = "What is left to craft and what it needs.",
  empty = "Nothing in the queue.",
  build = function()
    if #queue == 0 then return {} end
    local rows, left = {}, 0
    for i, q in ipairs(queue) do
      left = left + q.want - q.made
      rows[i] = { key = q.id, what = { item = q.item, text = q.name }, progress = { q.made, q.want }, group = q.skill,
        note = q.missing and "Missing " .. q.missing, tone = q.missing and "warn", done = q.made == q.want }
    end
    local mats = {}
    for i, n in ipairs(needs) do
      mats[i] = { key = n.item, what = { item = n.item }, progress = { n.have, n.want }, value = n.cost and { money = n.cost * (n.want - n.have) } }
    end
    return {
      { type = "progress", what = { item = 2862 }, progress = cast, note = "Crafting" },
      { type = "stats", items = { { label = "Left", value = left }, { label = "To buy", value = { money = 950 } }, { label = "Done in", value = { seconds = 95 } } } },
      { type = "list", key = "queue", title = "Queue", rows = rows },
      { type = "list", key = "materials", title = "Materials", rows = mats },
    }
  end,
})

-- The addon's own events call this: one more made, one added, one taken out.
function CRAFTED() queue[1].made = queue[1].made + 1 panel:Changed() end
