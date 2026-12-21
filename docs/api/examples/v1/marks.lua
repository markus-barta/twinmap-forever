-- A set of marks on the map: built for each map Twinmap has in sight. Examples of a version that is out are never changed.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end
if not api.Has("marks") then return end

local me, why = api.Register("MyMarks")
if not me then return print(why) end

-- Where the marks are, by the game's map: a zone, as C_Map.GetBestMapForUnit gives it.
local CHESTS = {
  [1429] = { -- Elwynn Forest
    { id = 1, x = 0.395, y = 0.802, name = "Old chest", where = "Behind the farm" },
    { id = 2, x = 0.612, y = 0.534 },
  },
  [1453] = { -- Stormwind City
    { id = 3, x = 0.702, y = 0.451, name = "Lost crate", icon = 136207 },
  },
}

local found = {}
local chests = me:Marks("chests", {
  title = "Chests",
  icon = 134400, -- a picture of the game: the number of its file, or its path
  about = "Chests not opened yet.",
  build = function(map)
    local out = {}
    for _, c in ipairs(CHESTS[map] or {}) do
      if not found[c.id] then
        out[#out + 1] = { key = c.id, x = c.x, y = c.y, title = c.name, note = c.where, icon = c.icon }
      end
    end
    return out -- a new table every time; nil or {} for none on this map
  end,
})

found[2] = true
chests:Changed()
