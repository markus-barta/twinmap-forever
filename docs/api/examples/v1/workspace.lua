-- A workspace suggested to the player, who adds it with a click. Examples of a version that is out are never changed.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end

local me, why = api.Register("MyWorkspace")
if not me then return print(why) end

me:Panel("planner", {
  title = "Planner",
  build = function() return { { type = "text", text = "What to do next." } } end,
})

if api.Has("workspace") then
  local questing = me:Workspace("questing", {
    title = "Questing",
    about = "The planner and the guide beside the map",
    columns = {                                      -- from left to right
      { "map", width = 65 },                         -- one panel, 65% of the width
      {                                              -- two, one over the other
        { "next", height = 25 },
        { "my:planner", "guide" },                   -- two tabs in one place, the planner in front
      },
    },
  })
  questing:SetTitle("Questing with a plan")
  questing:SetAvailable(true)
end
