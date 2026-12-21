-- A guide in Twinmap's Guide panel, with every field it may have. Examples of a version that is out are never changed.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end
if not api.Has("guide") then return end

local me, why = api.Register("MyGuide")
if not me then return print(why) end

local on = 2 -- the step the player is on
local guide

local function States()
  local out = {}
  for i = 1, 3 do out[i] = i < on and "done" or i == on and "current" or "next" end
  return out
end

guide = me:Guide("cooking", {
  title = "Cooking",
  about = "Cooking from 1 to 75.",
  guide = function()
    return { id = "cooking-1-75", title = "Cooking 1-75", group = "Professions", steps = {
      { title = "Learn Cooking", lines = { { kind = "train", text = "Apprentice Cooking", done = true } },
        place = { map = 1453, x = 0.76, y = 0.37 } },
      { n = 2, title = "Spiced Wolf Meat to 40", note = "Wolves near Goldshire.", chapter = "Apprentice", lines = {
        { kind = "collect", text = "Tough Wolf Meat", progress = { 4, 40 } },
        { kind = "vendor", text = "Mild Spices" },
        { kind = "use", text = "Cook Spiced Wolf Meat" } } },
      { title = "Boiled Clams to 75", why = "From level 10.", level = 10, lines = { { kind = "kill", text = "Murlocs", quest = 127 } } },
    } }
  end,
  live = function()
    return { id = "cooking-1-75", current = on, states = States(),
      lines = { [2] = { { progress = { 12, 40 } }, { done = true }, {} } },
      target = { map = 1429, x = 0.45, y = 0.40, label = "Young Wolf", kind = "kill" } }
  end,
  guides = function()
    return { { id = "cooking-1-75", title = "Cooking 1-75", group = "Professions", levels = { 1, 20 } } }
  end,
  commands = {
    prev = function() on = math.max(1, on - 1) guide:Changed() end,
    next = function() on = math.min(3, on + 1) guide:Changed() end,
    skip = function() on = math.min(3, on + 1) guide:Changed() end,
    ["goto"] = function(n) on = n guide:Changed() end,
    guide = function(id) guide:Changed("guide") end,
  },
})
guide:Changed("guides")
