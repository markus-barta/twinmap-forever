-- Rows the player selects in the app, and buttons for the one selected. Examples of a version that is out are never changed.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end
if not api.Has("select") then return end -- without it the buttons would come with no row

local me, why = api.Register("MyAlts")
if not me then return print(why) end

local alts = {
  { name = "Brannoc", class = "WARRIOR", money = 3124500, bags = { { item = 2589, count = 84 } } },
  { name = "Ysolde", class = "PRIEST", money = 842300, bags = { { item = 2592, count = 31 }, { item = 2772, count = 12 } } },
}
local open -- the character whose bags are shown

local panel = me:Panel("alts", {
  title = "Alt manager",
  build = function()
    local rows, held = {}, {}
    for i, a in ipairs(alts) do rows[i] = { key = a.name, what = { class = a.class, text = a.name }, value = { money = a.money } } end
    for i, b in ipairs(open and open.bags or {}) do held[i] = { key = b.item, what = { item = b.item }, count = b.count } end
    return {
      { type = "list", key = "alts", title = "Characters", rows = rows, select = true },
      { type = "actions", row = "alts", items = { { key = "bags", label = "Bags" }, { key = "forget", label = "Forget" } } },
      { type = "list", key = "bags", title = open and "Bags of " .. open.name or "Bags", rows = held, empty = "Select a character, then Bags." },
    }
  end,
  -- row: the key of the row selected, as a text. Selecting one calls nothing: only a button does.
  act = function(key, on, row)
    for i, a in ipairs(alts) do
      if a.name == row then
        if key == "bags" then open = a
        elseif key == "forget" then
          table.remove(alts, i)
          if open == a then open = nil end
        end
        return
      end
    end
  end,
})
