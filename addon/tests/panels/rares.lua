-- 4. The rares of the zone: seen when, where, killed or not, back when.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end
local me, why = api.Register("MyRares")
if not me then return print(why) end

local rares = {
  { npc = 2603, name = "Kovork", x = 0.29, y = 0.45, seen = GetTime() - 240 },
  { npc = 2604, name = "Molok the Crusher", x = 0.53, y = 0.81, killed = GetTime() - 600, back = GetTime() + 12000 },
  { npc = 2600, name = "Singer", x = 0.84, y = 0.31 },
}

local panel = me:Panel("zone", {
  title = "Rares here",
  build = function()
    local rows = {}
    for i, r in ipairs(rares) do
      rows[i] = { key = r.npc, what = { npc = r.npc, text = r.name }, place = { map = 1417, x = r.x, y = r.y }, done = r.killed ~= nil,
        value = r.back and { ends = r.back } or r.seen and { since = r.seen }, note = r.killed and "Back in" or r.seen and "Seen" or "Not seen yet",
        tone = r.seen and "good" or not r.killed and "dim" }
    end
    return { { type = "list", key = "rares", rows = rows, empty = "No rares in this zone." } }
  end,
})

function CRAFTED() rares[3].seen = GetTime() panel:Changed() end
