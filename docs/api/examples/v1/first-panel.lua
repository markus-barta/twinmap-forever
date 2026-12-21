-- The first panel of docs/api.md. Examples of a version that is out are never changed: every Twinmap to come must take them.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end

local me, why = api.Register("MyAddon")
if not me then return print(why) end

local kills = 0
local panel = me:Panel("kills", {
  title = "Kills today",
  build = function()
    return {
      { type = "stats", items = { { label = "Kills", value = kills } } },
    }
  end,
})

kills = kills + 1
panel:Changed()
